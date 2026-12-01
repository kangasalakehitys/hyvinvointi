// Hakuskriptien yhteiset apufunktiot
import { readFile, writeFile } from 'node:fs/promises';

export const ROOT = new URL('../', import.meta.url);

export async function readConfig() {
  return JSON.parse(await readFile(new URL('config/indicators.json', ROOT), 'utf8'));
}

// Kaikki configin indikaattorit litteänä listana (yläluokka ja alateema mukana)
export function allIndicators(config) {
  const out = [];
  for (const cat of config.categories) for (const sec of cat.sections) for (const ind of sec.indicators || []) {
    out.push({ ...ind, category: cat.id, section: sec.title });
  }
  return out;
}

// Lähteen kaikki varianttiavaimet configista, esim. sotkanet → [3113, 3093, …]
export function keysFor(config, source) {
  return [...new Set(allIndicators(config).filter(i => i.source === source).flatMap(i => i.variants.map(v => v.id)))];
}

export async function getJson(url, opts = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { ...opts, headers: { Accept: 'application/json', 'Accept-Language': 'fi', ...(opts.headers || {}) } });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.json();
    } catch (err) {
      if (i >= tries) throw err;
      await new Promise(r => setTimeout(r, 1000 * i));
    }
  }
}

export async function readData(file) {
  try { return JSON.parse(await readFile(new URL(file, ROOT), 'utf8')); } catch { return null; }
}

/* Kirjoittaa lähteen tiedoston ja säilyttää aiempien vuosien arvot:
   uusi haku korvaa samat vuodet, mutta vanhat vuodet jäävät aikasarjaan.
   result = { source, url, fetched, indicators: { key: { title, unit, values:{alue:{vuosi:arvo}}, status?, note? } } } */
export async function writeMerged(file, result) {
  const old = await readData(file);
  for (const [key, ind] of Object.entries(result.indicators)) {
    const prev = old?.indicators?.[key]?.values;
    if (!prev) continue;
    const merged = {};
    for (const [region, ys] of Object.entries(prev)) merged[region] = { ...ys };
    for (const [region, ys] of Object.entries(ind.values || {})) merged[region] = { ...(merged[region] || {}), ...ys };
    ind.values = merged;
  }
  await writeFile(new URL(file, ROOT), JSON.stringify(result));
  return result;
}

// Kuntakoodi → nimi configin municipalityCodes-kartasta
export const codeToName = (config) => Object.fromEntries(Object.entries(config.municipalityCodes).map(([n, c]) => [c, n]));

// Väestötietojen (11re) ja väestöennusteen (14wx) yhteiset ikäryhmät
export const AGE_GROUPS = [
  { id: 'yhteensa', label: 'Koko väestö', from: 0, to: 999 },
  { id: '0-17', label: '0–17-vuotiaat', from: 0, to: 17 },
  { id: '18-64', label: '18–64-vuotiaat', from: 18, to: 64 },
  { id: '65-', label: '65 vuotta täyttäneet', from: 65, to: 999 }
];

/* Hakee PxWeb-taulusta väestön kunnittain (config.municipalities + koko maa) ja ikäryhmittäin (AGE_GROUPS).
   Palauttaa { values: { alue: { vuosi: { ryhmä: lkm } } }, years }. */
export async function fetchAgeTable(table, name, config) {
  const CHUNK = 15; // vuotta per kysely (solurajan vuoksi)
  const meta = await getJson(table);
  const find = code => meta.variables.find(x => x.code.startsWith(code));
  const area = find('alue'), age = find('ikaryhma'), sex = find('sukupuoli'), year = find('timeperiod');
  const wanted = [...config.municipalities, 'KOKO MAA'];
  const areaCodes = wanted.map(n => {
    const i = area.valueTexts.findIndex(t => t.toUpperCase() === n.toUpperCase());
    if (i < 0) throw new Error(`${name}: aluetta ${n} ei löytynyt`);
    return area.values[i];
  });
  const ageCodes = age.values.filter(c => c !== 'SSS');
  const years = year.values, values = {};
  for (let k = 0; k < years.length; k += CHUNK) {
    const query = {
      query: [
        { code: area.code, selection: { filter: 'item', values: areaCodes } },
        { code: age.code, selection: { filter: 'item', values: ageCodes } },
        { code: sex.code, selection: { filter: 'item', values: ['SSS'] } },
        { code: year.code, selection: { filter: 'item', values: years.slice(k, k + CHUNK) } }
      ],
      response: { format: 'json-stat2' }
    };
    const js = await getJson(table, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(query) });
    // json-stat2: arvot rivinä dimensioiden järjestyksessä
    const dims = js.id, sizes = js.size;
    const keys = Object.fromEntries(dims.map(d => {
      const arr = []; for (const [code, pos] of Object.entries(js.dimension[d].category.index)) arr[pos] = code; return [d, arr];
    }));
    js.value.forEach((val, flat) => {
      let rem = flat; const pos = {};
      for (let d = dims.length - 1; d >= 0; d--) { pos[dims[d]] = rem % sizes[d]; rem = Math.floor(rem / sizes[d]); }
      const n = wanted[areaCodes.indexOf(keys[area.code][pos[area.code]])];
      const region = n === 'KOKO MAA' ? 'Koko maa' : n;
      const y = keys[year.code][pos[year.code]];
      const ageNum = parseInt(keys[age.code][pos[age.code]], 10);
      const rec = ((values[region] ??= {})[y] ??= Object.fromEntries(AGE_GROUPS.map(g => [g.id, 0])));
      for (const g of AGE_GROUPS) if (ageNum >= g.from && ageNum <= g.to) rec[g.id] += val ?? 0;
    });
  }
  return { values, years };
}
