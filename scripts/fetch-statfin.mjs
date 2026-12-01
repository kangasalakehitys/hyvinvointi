// Hakee Tilastokeskuksen taulusta 11re väestön ikäryhmittäin → data/vaesto.json
// Rajapinta: https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11re.px (maksuton)
// Ikäryhmät: koko väestö, 0–17, 18–64 ja 65+ (lukumäärä; osuus lasketaan sivulla). Kaikki vuodet.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readConfig, fetchAgeTable, AGE_GROUPS, ROOT } from './lib.mjs';

const TABLE = 'https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11re.px';

export async function fetchStatfin() {
  const config = await readConfig();
  const { values, years } = await fetchAgeTable(TABLE, '11re', config);
  const latestYear = years.at(-1);
  const result = {
    source: 'Tilastokeskus, Väestörakenne (11re)', url: 'https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__vaerak/statfin_vaerak_pxt_11re.px/',
    fetched: new Date().toISOString(), latestYear, groups: AGE_GROUPS.map(({ id, label }) => ({ id, label })), values
  };
  await writeFile(new URL('data/vaesto.json', ROOT), JSON.stringify(result));
  const r = values[config.home][latestYear];
  console.log(`11re: ${config.home} ${latestYear}: ${r.yhteensa} asukasta (0–17: ${r['0-17']}, 18–64: ${r['18-64']}, 65+: ${r['65-']})`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchStatfin().catch(err => { console.error(err); process.exit(1); });
}
