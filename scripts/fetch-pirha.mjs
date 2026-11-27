// Pirkanmaan turvallisuuskysely, kuntakohtaiset tulokset → data/pirha.json
// Lähde: Pirkanmaan hyvinvointialueen julkinen tulosraportti (PDF). Kunnittain poimitaan
// "Elämäni on turvallista: xx,x %" ja "Asuinalueeni on turvallinen: xx,x %" sekä kyselyvuosi raportin kannesta.
// Jos kunnan arvoa ei löydy yksiselitteisesti, sitä ei tallenneta ja tieto merkitään tarkistettavaksi.
import { fileURLToPath } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readConfig, writeMerged } from './lib.mjs';

const PDF = 'https://www.pirha.fi/documents/d/guest/pirkanmaan_turvallisuuskysely_tulokset';
const VARS = {
  'elama-turvallista': { label: 'Elämäni on turvallista', title: 'Kokee oman elämänsä turvalliseksi, %' },
  'asuinalue-turvallinen': { label: 'Asuinalueeni on turvallinen', title: 'Kokee asuinalueensa turvalliseksi, %' }
};
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function fetchPirha() {
  const config = await readConfig();
  const res = await fetch(PDF);
  if (!res.ok) throw new Error(`Pirha PDF HTTP ${res.status}`);
  const doc = await getDocument({ data: new Uint8Array(await res.arrayBuffer()), verbosity: 0 }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) pages.push((await (await doc.getPage(p)).getTextContent()).items.map(i => i.str).join(' ').replace(/\s+/g, ' '));
  const text = pages.join(' ');
  const yearM = pages[0].match(/tuloksia vuodelta\s+(\d{4})/i);
  const year = yearM?.[1];

  const result = { source: 'Pirkanmaan hyvinvointialue, Pirkanmaan turvallisuuskysely', url: PDF, fetched: new Date().toISOString(), indicators: {} };
  const problems = [];
  for (const [key, v] of Object.entries(VARS)) {
    const entry = { title: v.title, unit: '%', values: {} };
    result.indicators[key] = entry;
    if (!year) { entry.status = 'tarkistettava'; entry.note = 'Kyselyvuotta ei löytynyt raportista.'; continue; }
    for (const name of config.municipalities) {
      // Kunnan nimi, sen jälkeen saman kunnan luettelo ennen seuraavaa kuntaa
      const re = new RegExp(`(?:^|\\s)${esc(name)}\\s+•\\s+Elämäni on turvallista:[^•]*•\\s+Asuinalueeni on turvallinen:[^•]*?(?=\\s[A-ZÅÄÖ][a-zåäö]|$)`, 'g');
      const blocks = [...text.matchAll(re)].map(m => m[0]);
      const vm = blocks.map(b => b.match(new RegExp(`${esc(v.label)}:\\s*([\\d]+,[\\d])\\s*%`))).filter(Boolean);
      if (vm.length !== 1) { problems.push(`${name}: ${v.label}`); continue; }
      entry.values[name] = { [year]: Number(vm[0][1].replace(',', '.')) };
    }
    if (!entry.values[config.home]) { entry.status = 'tarkistettava'; entry.note = `${config.home}-arvoa ei löytynyt yksiselitteisesti raportista.`; }
    else entry.note = `Pirkanmaan turvallisuuskysely ${year}, kuntakohtaiset tulokset (vastanneiden osuus).`;
  }
  await writeMerged('data/pirha.json', result);
  console.log(`Pirha ${year}: ${Object.entries(result.indicators).map(([k, e]) => `${k} ${config.home}=${e.values[config.home]?.[year] ?? '–'}`).join(', ')}`);
  if (problems.length) console.log(`  Huom: ei yksiselitteistä arvoa: ${problems.join('; ')}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchPirha().catch(err => { console.error(err); process.exit(1); });
}
