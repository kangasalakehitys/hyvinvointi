// Hakee Tilastokeskuksen väestöennusteen 2024 (14wx) ikäryhmittäin → data/ennuste.json
// Rajapinta: https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaenn/14wx.px (maksuton)
// Ikäryhmät: koko väestö, 0–17, 18–64 ja 65+. Kaikki ennustevuodet; sivu näyttää ennusteena vain
// toteutuneen väestön (11re) jälkeiset vuodet.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readConfig, fetchAgeTable, AGE_GROUPS, ROOT } from './lib.mjs';

const TABLE = 'https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaenn/14wx.px';

export async function fetchEnnuste() {
  const config = await readConfig();
  const { values, years } = await fetchAgeTable(TABLE, '14wx', config);
  const result = {
    source: 'Tilastokeskus, Väestöennuste 2024 (14wx)', url: 'https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__vaenn/statfin_vaenn_pxt_14wx.px/',
    fetched: new Date().toISOString(), years: years.map(Number), groups: AGE_GROUPS.map(({ id, label }) => ({ id, label })), values
  };
  await writeFile(new URL('data/ennuste.json', ROOT), JSON.stringify(result));
  const y = years.at(-1), r = values[config.home][y];
  console.log(`14wx: ${config.home} ${y}: ${r.yhteensa} asukasta (0–17: ${r['0-17']}, 18–64: ${r['18-64']}, 65+: ${r['65-']})`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchEnnuste().catch(err => { console.error(err); process.exit(1); });
}
