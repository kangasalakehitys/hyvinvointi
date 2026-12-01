// THL TEAviisari, julkinen Tulokset-palvelu → data/teaviisari.json
// Rajapinta: https://teaviisari.fi/teaviisari/fi/api/<näkymä>?row=measure/<mittari>&row=hpcb/<koodi>;&row=area/<alue>;&column=time/<vuodet>
// Configin variantin id on muotoa "<näkymä>:<koodi>" (pisteet, R_TULOS) tai "<näkymä>:<koodi>:R_SELITENUMERO"
// (vastausarvo). R_SELITENUMERO on koodi, jonka selite luetaan tulossivun labels-kartasta, esim. r_3404024 = "2,4 m/asukas".
// Tunnisteet on varmistettu tulossivulta (currentViewDimension): LIIVoiD = Kevyen liikenteen väyliä, LIIVoiD003 = metriä/asukas.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, writeMerged } from './lib.mjs';

const BASE = 'https://teaviisari.fi/teaviisari/fi';
const KNOWN = {
  'KES:KESOsa': { title: 'Kuntajohdon TEAviisari, Osallisuus-ulottuvuuden pistemäärä' },
  'LII:LIIVoiD003': { title: 'Kevyen liikenteen väyliä, metriä/asukas: pisteet' },
  'LII:LIIVoiD003:R_SELITENUMERO': { title: 'Kevyen liikenteen väyliä, metriä/asukas', unit: 'm/asukas', decimals: 1, page: 'LIIVoiD', label: /^(\d+(?:,\d+)?) m\/asukas$/ }
};

const getText = async (url) => {
  const res = await fetch(url, { headers: { 'Accept-Language': 'fi', 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`TEAviisari HTTP ${res.status} ${url}`);
  return res.text();
};

async function tea(view, code, area, years, measure) {
  const txt = await getText(`${BASE}/api/${view}?row=measure%2F${measure}&row=hpcb%2F${code}%3B&row=area%2F${area}%3B&column=time%2F${years.join(';')}`);
  const m = txt.match(/fromJsonStat\(([\s\S]*)\);?\s*$/);
  if (!m) return {};
  const ds = JSON.parse(m[1]).dataset;
  const ids = ds.dimension.id, sizes = ds.dimension.size;
  const idx = d => { const arr = []; for (const [c, p] of Object.entries(ds.dimension[d].category.index)) arr[p] = c; return arr; };
  const times = idx('time'); const out = {};
  for (const [flat, val] of Object.entries(ds.value || {})) {
    let rem = +flat; const pos = {};
    for (let k = ids.length - 1; k >= 0; k--) { pos[ids[k]] = rem % sizes[k]; rem = Math.floor(rem / sizes[k]); }
    if (val != null) out[times[pos.time]] = val;
  }
  return out;
}

// Vastausarvojen selitteet tulossivulta: { r_3404024: '2,4 m/asukas', … }
async function answerLabels(page, homeCode) {
  const html = await getText(`${BASE}/tulokset?view=${page}&r=KUNTA${homeCode}`);
  return Object.fromEntries([...html.matchAll(/labels\['(r_[^']+)'\]\s*=\s*'([^']*)'/g)].map(m => [m[1], m[2]]));
}

export async function fetchTeaviisari() {
  const config = await readConfig();
  const result = { source: 'THL, TEAviisari', url: `${BASE}/tulokset`, fetched: new Date().toISOString(), indicators: {} };
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear - 2009 }, (_, k) => thisYear - k);
  const areas = { ...Object.fromEntries(Object.entries(config.municipalityCodes).map(([n, c]) => [n, 'KUNTA' + c])), 'Koko maa': 'KOKOMAA' };
  for (const key of keysFor(config, 'teaviisari')) {
    const known = KNOWN[key];
    if (!known) {
      result.indicators[key] = { title: key, values: {}, status: 'tarkistettava', note: `Tunnistetta ${key} ei ole varmistettu TEAviisarin rajapinnasta.` };
      continue;
    }
    const [view, code, measure = 'R_TULOS'] = key.split(':');
    const entry = { title: known.title, unit: known.unit || 'pistettä', decimals: known.decimals ?? null, values: {} };
    const labels = known.label ? await answerLabels(known.page, config.municipalityCodes[config.home]) : null;
    for (const [name, area] of Object.entries(areas)) {
      if (known.label && area === 'KOKOMAA') continue; // koko maalle ei ole vastausarvoa
      let v = await tea(view, code, area, years, measure);
      if (known.label) {
        v = Object.fromEntries(Object.entries(v).map(([y, n]) => [y, labels['r_' + n]?.match(known.label)?.[1]])
          .filter(([, t]) => t).map(([y, t]) => [y, Number(t.replace(',', '.'))]));
      }
      if (Object.keys(v).length) entry.values[name] = v;
    }
    if (!entry.values[config.home]) { entry.status = 'puuttuu'; entry.note = `TEAviisarista ei saatu ${config.home}-arvoja.`; }
    result.indicators[key] = entry;
  }
  await writeMerged('data/teaviisari.json', result);
  for (const [k, e] of Object.entries(result.indicators)) console.log(`TEAviisari ${k}: ${e.status || 'ok'} ${JSON.stringify(e.values[config.home] || {})}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchTeaviisari().catch(err => { console.error(err); process.exit(1); });
}
