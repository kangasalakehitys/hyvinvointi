// Liiteri (SYKE): Lähivirkistykseen soveltuvien alueiden saavutettavuus, prosentti, enintään 300 m → data/liiteri.json
// Liiterin tilastopalvelun rajapinta (sama, jota Liiteri-käyttöliittymä käyttää):
//   indicator_metadata → kuvaus ja vuodet, data → arvot kunnittain (alternativeId = kuntakoodi).
// Indikaattorin tunniste on configissa (variants[].id). Kuvaus tarkistetaan ennen tallennusta.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, getJson, writeMerged, codeToName } from './lib.mjs';

const API = 'https://liiteri.ymparisto.fi/action?action_route=GetSzopaData';
const EXPECT = /enintään 300 m.*virkistykseen soveltuvista alueista asuva väestön osuus/i;

export async function fetchLiiteri() {
  const config = await readConfig();
  const names = codeToName(config);
  const result = { source: 'Liiteri, Suomen ympäristökeskus SYKE', url: 'https://liiteri.ymparisto.fi', fetched: new Date().toISOString(), indicators: {} };
  for (const id of keysFor(config, 'liiteri')) {
    const meta = await getJson(`${API}&action=indicator_metadata&indicator=${id}&version=1.1`);
    const desc = meta.description?.fi || '';
    const entry = { title: desc, unit: meta.unit || '%', values: {} };
    result.indicators[id] = entry;
    if (!EXPECT.test(desc) || meta.unit !== '%') {
      entry.status = 'tarkistettava';
      entry.note = `Liiterin indikaattorin ${id} kuvaus ei vastaa hakuohjetta: "${desc}"`;
      continue;
    }
    for (const y of meta.years) {
      const rows = await getJson(`${API}&action=data&version=1.0&indicator=${id}&years=${y}&group=kunta`);
      for (const r of rows) {
        if (!String(r.region).startsWith('municipality:')) continue;
        const name = names[String(r.alternativeId).padStart(3, '0')];
        if (name && r['primary value'] != null) (entry.values[name] ??= {})[y] = Number(r['primary value']);
      }
    }
    entry.note = `Liiteri: ${meta.title?.fi?.trim()}, ${meta.unit}. ${meta.dataSources?.[0]?.name || ''}`.trim();
  }
  await writeMerged('data/liiteri.json', result);
  for (const [id, e] of Object.entries(result.indicators)) {
    const s = e.values[config.home] || {}; const y = Object.keys(s).sort().at(-1);
    console.log(`Liiteri ${id}: ${e.status || 'ok'}${y ? `, ${config.home} ${y}: ${s[y]} %` : ''}`);
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchLiiteri().catch(err => { console.error(err); process.exit(1); });
}
