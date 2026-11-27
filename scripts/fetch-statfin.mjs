// Hakee Tilastokeskuksen taulusta 11re väestön ikäryhmittäin → data/vaesto.json
// Rajapinta: https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11re.px (maksuton)
// Ikäryhmät: koko väestö, 0–17, 18–64 ja 65+ (lukumäärä; osuus lasketaan sivulla). Kaikki vuodet.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readConfig, ROOT } from './lib.mjs';

const TABLE = 'https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11re.px';
const CHUNK = 15; // vuotta per kysely (solurajan vuoksi)
const GROUPS = [
  { id: 'yhteensa', label: 'Koko väestö', from: 0, to: 999 },
  { id: '0-17', label: '0–17-vuotiaat', from: 0, to: 17 },
  { id: '18-64', label: '18–64-vuotiaat', from: 18, to: 64 },
  { id: '65-', label: '65 vuotta täyttäneet', from: 65, to: 999 }
];

export async function fetchStatfin() {
  const config = await readConfig();
  const meta = await (await fetch(TABLE)).json();
  const v = code => meta.variables.find(x => x.code.startsWith(code));
  const area = v('alue'), age = v('ikaryhma'), sex = v('sukupuoli'), year = v('timeperiod');

  const wanted = [...config.municipalities, 'KOKO MAA'];
  const areaCodes = wanted.map(n => {
    const i = area.valueTexts.findIndex(t => t.toUpperCase() === n.toUpperCase());
    if (i < 0) throw new Error(`11re: aluetta ${n} ei löytynyt`);
    return area.values[i];
  });
  const ageCodes = age.values.filter(c => c !== 'SSS');
  const out = {};

  for (let k = 0; k < year.values.length; k += CHUNK) {
    const years = year.values.slice(k, k + CHUNK);
    const query = {
      query: [
        { code: area.code, selection: { filter: 'item', values: areaCodes } },
        { code: age.code, selection: { filter: 'item', values: ageCodes } },
        { code: sex.code, selection: { filter: 'item', values: ['SSS'] } },
        { code: year.code, selection: { filter: 'item', values: years } }
      ],
      response: { format: 'json-stat2' }
    };
    const res = await fetch(TABLE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(query) });
    if (!res.ok) throw new Error(`11re HTTP ${res.status}: ${await res.text()}`);
    const js = await res.json();

    // json-stat2: arvot rivinä dimensioiden järjestyksessä
    const dims = js.id, sizes = js.size;
    const keys = Object.fromEntries(dims.map(d => {
      const idx = js.dimension[d].category.index;
      const arr = []; for (const [code, pos] of Object.entries(idx)) arr[pos] = code; return [d, arr];
    }));
    js.value.forEach((val, flat) => {
      let rem = flat; const pos = {};
      for (let d = dims.length - 1; d >= 0; d--) { pos[dims[d]] = rem % sizes[d]; rem = Math.floor(rem / sizes[d]); }
      const n = wanted[areaCodes.indexOf(keys[area.code][pos[area.code]])];
      const name = n === 'KOKO MAA' ? 'Koko maa' : n;
      const y = keys[year.code][pos[year.code]];
      const ageNum = parseInt(keys[age.code][pos[age.code]], 10);
      const rec = ((out[name] ??= {})[y] ??= Object.fromEntries(GROUPS.map(g => [g.id, 0])));
      for (const g of GROUPS) if (ageNum >= g.from && ageNum <= g.to) rec[g.id] += val ?? 0;
    });
  }

  const latestYear = year.values.at(-1);
  const result = {
    source: 'Tilastokeskus, Väestörakenne (11re)', url: 'https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__vaerak/statfin_vaerak_pxt_11re.px/',
    fetched: new Date().toISOString(), latestYear, groups: GROUPS.map(({ id, label }) => ({ id, label })), values: out
  };
  await writeFile(new URL('data/vaesto.json', ROOT), JSON.stringify(result));
  const r = out[config.home][latestYear];
  console.log(`11re: ${config.home} ${latestYear}: ${r.yhteensa} asukasta (0–17: ${r['0-17']}, 18–64: ${r['18-64']}, 65+: ${r['65-']})`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchStatfin().catch(err => { console.error(err); process.exit(1); });
}
