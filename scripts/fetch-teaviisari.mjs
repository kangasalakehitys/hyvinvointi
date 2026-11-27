// THL TEAviisari, julkinen Tulokset-palvelu → data/teaviisari.json
// Rajapinta: https://teaviisari.fi/teaviisari/fi/api/<näkymä>?row=measure/R_TULOS&row=hpcb/<koodi>;&row=area/<alue>;&column=time/<vuodet>
// Configin variantin id on muotoa "<näkymä>:<koodi>", esim. "KES:KESOsa" (Kuntajohto, Osallisuus-ulottuvuus).
// Tunnisteet, joita ei ole varmistettu rajapinnasta (UNVERIFIED), merkitään tarkistettaviksi eikä niitä haeta.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, writeMerged } from './lib.mjs';

const API = 'https://teaviisari.fi/teaviisari/fi/api';
const KNOWN = {
  'KES:KESOsa': 'Kuntajohdon TEAviisari, Osallisuus-ulottuvuuden pistemäärä'
};
const UNVERIFIED = {
  'LII:kevyen-liikenteen-vaylat': 'TEAviisarin rajapinta ei palauta mittarien nimiä, joten tiedon "Kevyen liikenteen väyliä, metriä/asukas" tunnistetta ei voitu varmistaa. Hakuohjeen mukainen Excel-vienti vaatii selaimen istunnon.'
};

async function tea(view, code, area, years) {
  const url = `${API}/${view}?row=measure%2FR_TULOS&row=hpcb%2F${code}%3B&row=area%2F${area}%3B&column=time%2F${years.join(';')}`;
  const txt = await (await fetch(url, { headers: { 'Accept-Language': 'fi' } })).text();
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

export async function fetchTeaviisari() {
  const config = await readConfig();
  const result = { source: 'THL, TEAviisari', url: 'https://teaviisari.fi/teaviisari/fi/tulokset', fetched: new Date().toISOString(), indicators: {} };
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear - 2009 }, (_, k) => thisYear - k);
  for (const key of keysFor(config, 'teaviisari')) {
    if (UNVERIFIED[key] || !KNOWN[key]) {
      result.indicators[key] = { title: key, values: {}, status: 'tarkistettava', note: UNVERIFIED[key] || `Tunnistetta ${key} ei ole varmistettu TEAviisarin rajapinnasta.` };
      continue;
    }
    const [view, code] = key.split(':');
    const entry = { title: KNOWN[key], unit: 'pistettä', values: {} };
    const areas = { ...Object.fromEntries(Object.entries(config.municipalityCodes).map(([n, c]) => [n, 'KUNTA' + c])), 'Koko maa': 'KOKOMAA' };
    for (const [name, area] of Object.entries(areas)) {
      const v = await tea(view, code, area, years);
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
