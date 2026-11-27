// THL:n Kouluterveyskyselyn tietokantakuutio (sampo.thl.fi, avoin rajapinta) → data/thl-ktk.json
// Hakuohje: "Nukkuu arkisin vähintään kahdeksan tuntia, %" Kangasalle, uusin vuosi, ryhmät 8.–9. lk, ammatillinen, lukio.
// Skripti etsii kuution mittareista täsmälleen vastaavan mittarin. Jos sitä ei löydy, tietoa ei johdeta muista
// mittareista (esim. 100 − "alle 8 tuntia"), vaan indikaattori merkitään tarkistettavaksi.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, writeMerged } from './lib.mjs';

const BASE = 'https://sampo.thl.fi/pivot/prod/fi/ktk';
const CUBE = 'ktk1/fact_ktk_ktk1';
const MEASURE = /^nukkuu arkisin (vähintään|ainakin) (8|kahdeksan) tuntia, %$/i;

const jsonp = (s) => JSON.parse(s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')));

export async function fetchThlKtk() {
  const config = await readConfig();
  const keys = keysFor(config, 'thl-ktk');
  const result = { source: 'THL, Kouluterveyskyselyn tietokantakuutio', url: `${BASE}/${CUBE}`, fetched: new Date().toISOString(), indicators: {} };
  const dims = jsonp(await (await fetch(`${BASE}/${CUBE}.dimensions.json`)).text());
  const labels = []; const walk = (n, d) => { for (const c of n.children || []) { labels.push({ dim: d, ...c }); walk(c, d); } };
  for (const d of dims) walk(d, d.id);
  const times = labels.filter(l => l.dim === 'time' && /^\d{4}$/.test(l.label)).map(l => l.label).sort();
  const measure = labels.find(l => l.dim === 'measure' && MEASURE.test(l.label.trim()));
  const near = labels.filter(l => l.dim === 'measure' && /nukkuu arkisin/i.test(l.label)).map(l => `"${l.label}"`);
  for (const key of keys) {
    result.indicators[key] = measure
      ? { title: measure.label, unit: '%', values: {}, status: 'tarkistettava', note: 'Mittari löytyi kuutiosta, mutta arvojen haku on toteuttamatta.' }
      : { title: key, unit: '%', values: {}, status: 'tarkistettava',
          note: `Kouluterveyskyselyn kuutiosta (${CUBE}, vuodet ${times[0]}–${times.at(-1)}) ei löydy mittaria "Nukkuu arkisin vähintään 8 tuntia". Lähimmät mittarit: ${near.join(', ') || '–'}. Arvoa ei johdeta muista mittareista.` };
  }
  await writeMerged('data/thl-ktk.json', result);
  console.log(`THL KTK: ${measure ? 'mittari löytyi: ' + measure.label : 'mittaria ei löytynyt'} (kuution vuodet ${times[0]}–${times.at(-1)})`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchThlKtk().catch(err => { console.error(err); process.exit(1); });
}
