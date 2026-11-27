// Hakee config/indicators.json-tiedoston Sotkanet-indikaattorit → data/sotkanet.json
// Rajapinta: https://sotkanet.fi/rest/1.1 (avoin, ei kirjautumista). Sukupuoli: yhteensä. Kaikki vuodet.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, getJson, writeMerged } from './lib.mjs';

const API = 'https://sotkanet.fi/rest/1.1';
const FIRST_YEAR = 1990;

async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; await fn(items[i], i); }
  }));
}

export async function fetchSotkanet() {
  const config = await readConfig();
  const wanted = [...config.municipalities, ...config.references];

  // Alueet nimen ja tyypin perusteella (kunta, maakunta, maa)
  const regions = await getJson(`${API}/regions`);
  const regionName = {};
  for (const r of regions) {
    const n = r.title.fi;
    const ok = (r.category === 'KUNTA' && config.municipalities.includes(n))
      || (r.category === 'MAAKUNTA' && n === 'Pirkanmaa')
      || (r.category === 'MAA' && n === 'Koko maa');
    if (ok) regionName[r.id] = n;
  }
  const missing = wanted.filter(n => !Object.values(regionName).includes(n));
  if (missing.length) throw new Error(`Sotkanet-alueita ei löytynyt: ${missing.join(', ')}`);

  const ids = keysFor(config, 'sotkanet');
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, k) => `years=${FIRST_YEAR + k}`).join('&');

  const result = { source: 'Sotkanet, THL', url: 'https://sotkanet.fi', fetched: new Date().toISOString(), indicators: {} };
  const empty = [];
  await pool(ids, 4, async id => {
    const [meta, rows] = await Promise.all([
      getJson(`${API}/indicators/${id}`),
      getJson(`${API}/json?indicator=${id}&${years}&genders=total`)
    ]);
    const values = {};
    for (const row of rows) {
      if (row.value == null || row.gender !== 'total') continue;
      const name = regionName[row.region];
      if (name) (values[name] ??= {})[row.year] = row.value;
    }
    const entry = {
      title: meta.title?.fi,
      organization: meta.organization?.title?.fi ?? null,
      decimals: meta.decimals ?? null,
      updated: meta['data-updated'] ?? null,
      values
    };
    if (!values[config.home]) { empty.push(id); entry.status = 'puuttuu'; entry.note = `Sotkanetissa ei ole ${config.home}-arvoja tälle indikaattorille.`; }
    result.indicators[id] = entry;
    process.stdout.write('.');
  });
  process.stdout.write('\n');

  await writeMerged('data/sotkanet.json', result);
  console.log(`Sotkanet: ${ids.length} indikaattoria tallennettu data/sotkanet.json`);
  if (empty.length) console.log(`  Huom: ei ${config.home}-arvoja: ${empty.join(', ')}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchSotkanet().catch(err => { console.error(err); process.exit(1); });
}
