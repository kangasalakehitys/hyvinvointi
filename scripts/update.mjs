// npm run update — hakee kaikki rajapintatiedot, kirjoittaa data/meta.json ja data/quality.json
// Uusi tietolähde: tee scripts/fetch-<lähde>.mjs, joka vie funktion, ja lisää se SOURCES-listaan
// sekä config/indicators.json → sources-karttaan.
import { writeFile } from 'node:fs/promises';
import { readConfig, allIndicators, readData, ROOT } from './lib.mjs';
import { fetchSotkanet } from './fetch-sotkanet.mjs';
import { fetchStatfin } from './fetch-statfin.mjs';
import { fetchEnnuste } from './fetch-ennuste.mjs';
import { fetchTieliikenne } from './fetch-tieliikenne.mjs';
import { fetchLipas } from './fetch-lipas.mjs';
import { fetchLiiteri } from './fetch-liiteri.mjs';
import { fetchKuntaliitto } from './fetch-kuntaliitto.mjs';
import { fetchPirha } from './fetch-pirha.mjs';
import { fetchTeaviisari } from './fetch-teaviisari.mjs';
import { fetchThlKtk } from './fetch-thl-ktk.mjs';

const SOURCES = [
  { id: 'sotkanet', name: 'Sotkanet (THL)', run: fetchSotkanet },
  { id: 'vaesto', name: 'Tilastokeskus 11re', run: fetchStatfin },
  { id: 'ennuste', name: 'Tilastokeskus 14wx, väestöennuste', run: fetchEnnuste },
  { id: 'tieliikenne', name: 'Tilastokeskus 12qh', run: fetchTieliikenne },
  { id: 'lipas', name: 'LIPAS', run: fetchLipas },
  { id: 'liiteri', name: 'Liiteri (SYKE)', run: fetchLiiteri },
  { id: 'kuntaliitto', name: 'Kuntaliitto, Hyvinvointi-indikaattori', run: fetchKuntaliitto },
  { id: 'pirha', name: 'Pirkanmaan turvallisuuskysely', run: fetchPirha },
  { id: 'teaviisari', name: 'TEAviisari', run: fetchTeaviisari },
  { id: 'thl-ktk', name: 'THL Kouluterveyskyselyn tulospalvelu', run: fetchThlKtk }
];

const only = process.argv.slice(2);
const old = (await readData('data/meta.json')) || { sources: {} };
const meta = { updated: new Date().toISOString(), sources: { ...old.sources } };
let failed = false;
for (const s of SOURCES) {
  if (only.length && !only.includes(s.id)) continue;
  try {
    const r = await s.run();
    meta.sources[s.id] = { name: s.name, fetched: r.fetched, ok: true };
  } catch (err) {
    failed = true;
    console.error(`${s.name} epäonnistui:`, err.message);
    meta.sources[s.id] = { ...(old.sources?.[s.id] || {}), name: s.name, ok: false, error: err.message, failedAt: new Date().toISOString() };
  }
}
await writeFile(new URL('data/meta.json', ROOT), JSON.stringify(meta, null, 2));

// Laaturaportti: jokaisen rajapintaindikaattorin tila (Excel-tiedot tarkistetaan sivulla)
const config = await readConfig();
const quality = { generated: meta.updated, items: [] };
const files = {};
for (const ind of allIndicators(config)) {
  if (ind.source === 'excel') continue;
  const src = config.sources[ind.source];
  files[ind.source] ??= src?.file ? await readData(src.file) : null;
  for (const v of ind.variants) {
    const e = files[ind.source]?.indicators?.[v.id];
    // Sama logiikka kuin sivulla (assets/js/data.js): vuodet startYear →, muuten korvaavan alueen tieto
    const yearsOf = region => Object.keys(e?.values?.[region] || {}).filter(y => +y >= config.startYear).sort();
    const own = yearsOf(config.home), fb = yearsOf(config.fallbackRegion);
    const years = own.length ? own : fb;
    const status = !e ? 'puuttuu' : e.status === 'tarkistettava' ? 'tarkistettava' : own.length ? 'ok' : fb.length ? 'korvattu' : 'puuttuu';
    const older = Object.keys(e?.values?.[config.home] || {}).sort().at(-1);
    const note = status === 'ok' ? (e.note || '')
      : status === 'korvattu' ? `${config.home}-tietoa ei ole vuodesta ${config.startYear} alkaen, näytetään ${config.fallbackRegion}.`
      : status === 'puuttuu' && older ? `Vuodesta ${config.startYear} alkavaa tietoa ei ole julkaistu (uusin ${older}).`
      : (e?.note || 'Tietoa ei ole haettu tai lähde ei palauttanut arvoja.');
    quality.items.push({
      category: ind.category, section: ind.section, indicator: ind.title, group: v.label || '', source: ind.source, key: v.id,
      status, latestYear: years.at(-1) || null, note
    });
  }
}
await writeFile(new URL('data/quality.json', ROOT), JSON.stringify(quality, null, 2));
const count = s => quality.items.filter(i => i.status === s).length;
console.log(`Laatu: ok ${count('ok')}, korvattu ${count('korvattu')}, puuttuu ${count('puuttuu')}, tarkistettava ${count('tarkistettava')}`);
for (const i of quality.items.filter(i => i.status !== 'ok')) console.log(`  [${i.status}] ${i.indicator}${i.group ? ' (' + i.group + ')' : ''}: ${i.note}`);
console.log(failed ? 'Valmis virheiden kanssa. Epäonnistuneiden lähteiden vanhat tiedostot jäivät ennalleen.' : 'Valmis. Tarkista muutokset, tee commit ja push.');
process.exit(failed ? 1 : 0);
