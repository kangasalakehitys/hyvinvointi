// Tieliikenneonnettomuustilasto, StatFin 12qh → data/tieliikenne.json
// Rajaus: Tielaji = Yhteensä, Osallinen = Yhteensä, vain kokonaiset vuodet (kuluva vuosi jätetään pois).
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, getJson, writeMerged } from './lib.mjs';

const TABLE = 'https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/ton/12qh.px';

export async function fetchTieliikenne() {
  const config = await readConfig();
  const contents = keysFor(config, 'tieliikenne'); // esim. ton-louk, ton-loukv, ton-kuol
  const meta = await getJson(TABLE);
  const v = code => meta.variables.find(x => x.code.startsWith(code));
  const area = v('alue'), road = v('tieluokka'), party = v('tienkayttaja'), cont = v('contentscode'), year = v('timeperiod');

  const wanted = [...config.municipalities, 'KOKO MAA'];
  const areaCodes = wanted.map(n => {
    const i = area.valueTexts.findIndex(t => t.toUpperCase() === n.toUpperCase());
    if (i < 0) throw new Error(`12qh: aluetta ${n} ei löytynyt`);
    return area.values[i];
  });
  for (const c of contents) if (!cont.values.includes(c)) throw new Error(`12qh: tietoa ${c} ei löytynyt`);
  const thisYear = new Date().getFullYear();
  const years = year.values.filter(y => +y < thisYear);

  const query = {
    query: [
      { code: area.code, selection: { filter: 'item', values: areaCodes } },
      { code: road.code, selection: { filter: 'item', values: ['SSS'] } },
      { code: party.code, selection: { filter: 'item', values: ['SSS'] } },
      { code: cont.code, selection: { filter: 'item', values: contents } },
      { code: year.code, selection: { filter: 'item', values: years } }
    ],
    response: { format: 'json-stat2' }
  };
  const js = await getJson(TABLE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(query) });
  const dims = js.id, sizes = js.size;
  const keys = Object.fromEntries(dims.map(d => {
    const arr = []; for (const [code, pos] of Object.entries(js.dimension[d].category.index)) arr[pos] = code; return [d, arr];
  }));

  const result = { source: 'Tilastokeskus, tieliikenneonnettomuustilasto (12qh)', url: TABLE, fetched: new Date().toISOString(), indicators: {} };
  for (const c of contents) result.indicators[c] = { title: cont.valueTexts[cont.values.indexOf(c)], unit: 'henkilöä', values: {} };
  js.value.forEach((val, flat) => {
    if (val == null) return;
    let rem = flat; const pos = {};
    for (let d = dims.length - 1; d >= 0; d--) { pos[dims[d]] = rem % sizes[d]; rem = Math.floor(rem / sizes[d]); }
    const n = wanted[areaCodes.indexOf(keys[area.code][pos[area.code]])];
    const name = n === 'KOKO MAA' ? 'Koko maa' : n;
    const c = keys[cont.code][pos[cont.code]], y = keys[year.code][pos[year.code]];
    (result.indicators[c].values[name] ??= {})[y] = val;
  });
  const prelim = year.valueTexts.filter(t => t.endsWith('*') && +t.slice(0, 4) < thisYear).map(t => t.slice(0, 4));
  for (const ind of Object.values(result.indicators)) if (prelim.length) ind.note = `Vuoden ${prelim.join(', ')} tieto on ennakkotieto.`;

  await writeMerged('data/tieliikenne.json', result);
  console.log(`12qh: ${contents.length} tietoa, ${config.home} ${years.at(-1)}: ${contents.map(c => `${c}=${result.indicators[c].values[config.home]?.[years.at(-1)]}`).join(', ')}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchTieliikenne().catch(err => { console.error(err); process.exit(1); });
}
