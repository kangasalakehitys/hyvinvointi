// Kuntaliiton Hyvinvointi-indikaattori → data/kuntaliitto.json
// Kuntaliiton sivulla oleva visualisointi on julkinen Power BI -raportti. Arvot luetaan saman raportin
// kyselyrajapinnasta (querydata): kunnan nimi × tilastovuosi × Hyvinvointi-indeksi (kokonaispiste).
// Raportin tunnisteet poimitaan joka kerta Kuntaliiton sivulta. Jos raportin rakenne muuttuu, tieto merkitään
// tarkistettavaksi eikä arvoja arvioida.
import { fileURLToPath } from 'node:url';
import { readConfig, getJson, writeMerged } from './lib.mjs';

const PAGE = 'https://www.kuntaliitto.fi/hyvinvointi-ja-sivistys/hyvinvoinnin-ja-terveyden-edistaminen/hyvinvointi-indikaattori';
const CLUSTER = 'https://wabi-west-europe-f-primary-api.analysis.windows.net';
const KEY = 'hyvinvointi-indeksi';

const col = (s, p) => ({ Column: { Expression: { SourceRef: { Source: s } }, Property: p } });

// Power BI DSR -tiivistetyn vastauksen purku (R = toistuvat sarakkeet edellisestä rivistä)
function decodeRows(ds, nCols) {
  const rows = []; let prev = new Array(nCols).fill(null);
  for (const row of ds.PH[0].DM0) {
    const repeat = row.R || 0; const vals = [...row.C]; const cur = [];
    for (let i = 0; i < nCols; i++) cur[i] = (repeat & (1 << i)) ? prev[i] : vals.shift();
    rows.push(cur); prev = cur;
  }
  return rows;
}

async function reportKeys() {
  const html = await (await fetch(PAGE)).text();
  const keys = [...html.matchAll(/app\.powerbi\.com\/view\?r=([A-Za-z0-9=_-]+)/g)].map(m => JSON.parse(Buffer.from(m[1], 'base64').toString()).k);
  if (!keys.length) throw new Error('Kuntaliiton sivulta ei löytynyt Power BI -raporttia');
  return [...new Set(keys)];
}

export async function fetchKuntaliitto() {
  const config = await readConfig();
  const entry = { title: 'Hyvinvointi-indikaattori, kunnan kokonaispiste (Hyvinvointi-indeksi)', unit: '', values: {} };
  const result = { source: 'Kuntaliitto, Hyvinvointi-indikaattori', url: PAGE, fetched: new Date().toISOString(), indicators: { [KEY]: entry } };
  try {
    let found = null;
    for (const k of await reportKeys()) {
      const m = await getJson(`${CLUSTER}/public/reports/${k}/modelsAndExploration?preferReadOnlySession=true`, { headers: { 'X-PowerBI-ResourceKey': k } });
      const ok = m.exploration.sections.some(s => s.visualContainers.some(vc => /Hyvinvointi-indeksi/.test(vc.config) && /D_KUNTA/.test(vc.config)));
      if (ok) { found = { k, model: m.models[0] }; break; }
    }
    if (!found) throw new Error('Power BI -raportista ei löytynyt Hyvinvointi-indeksiä kunnittain');
    const q = {
      version: '1.0.0', cancelQueries: [], modelId: found.model.id,
      queries: [{ Query: { Commands: [{ SemanticQueryDataShapeCommand: {
        Query: { Version: 2, From: [{ Name: 'd', Entity: 'D_KUNTA', Type: 0 }, { Name: 'b', Entity: 'BM_F_HYVINVOINTI_OSAKOKONAISUUS', Type: 0 }],
          Select: [{ ...col('d', 'Kunnan nimi'), Name: 'k' }, { ...col('d', 'D_TILASTOKAUSI_DVKEY'), Name: 'y' },
            { Aggregation: { Expression: col('b', 'Hyvinvointi-indeksi'), Function: 1 }, Name: 'v' }],
          Where: [{ Condition: { In: { Expressions: [col('d', 'Kunnan nimi')], Values: config.municipalities.map(n => [{ Literal: { Value: `'${n}'` } }]) } } }] },
        Binding: { Primary: { Groupings: [{ Projections: [0, 1, 2] }] }, DataReduction: { DataVolume: 3, Primary: { Window: { Count: 1000 } } }, Version: 1 } } }] },
        QueryId: '', ApplicationContext: { DatasetId: found.model.dbName, Sources: [{ ReportId: '' }] } }]
    };
    const r = await getJson(`${CLUSTER}/public/reports/querydata?synchronous=true`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PowerBI-ResourceKey': found.k }, body: JSON.stringify(q) });
    const dsr = r.results[0].result.data.dsr.DS[0];
    const dict = dsr.ValueDicts;
    for (const [ki, yi, v] of decodeRows(dsr, 3)) {
      const name = typeof ki === 'number' ? dict.D0[ki] : ki, year = typeof yi === 'number' ? dict.D1[yi] : yi;
      if (config.municipalities.includes(name) && v != null) (entry.values[name] ??= {})[year] = Math.round(Number(v) * 10) / 10;
    }
    if (!entry.values[config.home]) throw new Error(`${config.home}-arvoa ei löytynyt`);
    entry.note = 'Luettu Kuntaliiton julkisen Power BI -visualisoinnin tiedoista (Hyvinvointi-indeksi, kunnan kokonaispiste).';
  } catch (err) {
    entry.status = 'tarkistettava';
    entry.note = `Kuntaliiton visualisoinnista ei saatu luotettavasti arvoa: ${err.message}`;
  }
  await writeMerged('data/kuntaliitto.json', result);
  const s = entry.values[config.home] || {}; const y = Object.keys(s).sort().at(-1);
  console.log(`Kuntaliitto: ${entry.status || 'ok'}${y ? `, ${config.home} ${y}: ${s[y]}` : ''}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchKuntaliitto().catch(err => { console.error(err); process.exit(1); });
}
