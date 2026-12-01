// THL Kouluterveyskyselyn tulospalvelu (Tableau, julkinen CSV-vienti) → data/thl-ktk.json
// Näkymä: https://raportointi.thl.fi/t/public/views/KTK_public_fi/Indikaattorienvertailu
// Suodattimet annetaan osoitteessa: Indikaattori, Kouluaste (yksi kerrallaan), Alue ja Vuosi (pilkulla erotettuina).
// Jokaiselta riviltä tarkistetaan indikaattori, kouluaste, sukupuoli (Yhteensä) ja taustatekijä (Kaikki vastaajat).
// Osuus luetaan sarakkeesta P (0–1). Tyhjä P tarkoittaa peitettyä tietoa (liian vähän vastaajia), eikä sitä tallenneta.
import { fileURLToPath } from 'node:url';
import { readConfig, keysFor, writeMerged } from './lib.mjs';

const VIEW = 'https://raportointi.thl.fi/t/public/views/KTK_public_fi/Indikaattorienvertailu';
const SLEEP = 'Nukkuu arkisin vähintään 8 tuntia (summaindikaattori)';
const KEYS = {
  'nukkuu-8h-perusopetus': { indicator: SLEEP, level: 'Perusopetus 8. ja 9. lk' },
  'nukkuu-8h-ammatillinen': { indicator: SLEEP, level: 'Ammatillinen oppilaitos' },
  'nukkuu-8h-lukio': { indicator: SLEEP, level: 'Lukio' }
};
// Palvelun aluenimi → sivuston aluenimi
const AREA_NAMES = { 'Pirkanmaan hyvinvointialue': 'Pirkanmaa' };
const FIRST_YEAR = 2013;

// CSV, jossa lainausmerkeissä voi olla pilkkuja, rivinvaihtoja ja kahdennettuja lainausmerkkejä
function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  const src = text.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

export async function fetchThlKtk() {
  const config = await readConfig();
  const areas = [...config.municipalities, ...Object.keys(AREA_NAMES), 'Koko maa'];
  const years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, k) => FIRST_YEAR + k);
  const result = { source: 'THL, Kouluterveyskyselyn tulospalvelu', url: VIEW, fetched: new Date().toISOString(), indicators: {} };
  for (const key of keysFor(config, 'thl-ktk')) {
    const k = KEYS[key];
    if (!k) { result.indicators[key] = { title: key, unit: '%', values: {}, status: 'tarkistettava', note: `Tunnistetta ${key} ei ole määritelty hakuskriptissä.` }; continue; }
    const params = { Indikaattori: k.indicator, Kouluaste: k.level, Alue: areas.join(','), Vuosi: years.join(',') };
    const url = `${VIEW}.csv?` + Object.entries(params).map(([n, v]) => `${encodeURIComponent(n)}=${encodeURIComponent(v)}`).join('&');
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'fi' } });
    if (!res.ok) throw new Error(`THL KTK HTTP ${res.status}`);
    const rows = parseCsv(await res.text())
      .filter(r => r.Indikaattori === k.indicator && r.Kouluaste === k.level && r.Sukupuoli === 'Yhteensä' && r['Taustatekijä'] === 'Kaikki vastaajat');
    // Tyhjä vastaus on hakuvirhe: heitetään poikkeus, jolloin vanha tiedosto jää ennalleen
    if (!rows.length) throw new Error(`Kouluterveyskyselyn tulospalvelu ei palauttanut tietoja: "${k.indicator}", ${k.level}`);
    const entry = { title: `${k.indicator}, ${k.level}`, unit: '%', decimals: 1, values: {}, note: `${k.level}. Pirkanmaa = Pirkanmaan hyvinvointialue.` };
    for (const r of rows) {
      const p = Number(String(r.P).replace(',', '.'));
      if (!r.P || !Number.isFinite(p) || p < 0 || p > 1) continue;
      (entry.values[AREA_NAMES[r.Alue] || r.Alue] ??= {})[r.Vuosi] = Math.round(p * 1000) / 10;
    }
    if (!entry.values[config.home]) { entry.status = 'puuttuu'; entry.note = `Tulospalvelussa ei ole ${config.home}-arvoja (${k.level}).`; }
    result.indicators[key] = entry;
  }
  await writeMerged('data/thl-ktk.json', result);
  for (const [key, e] of Object.entries(result.indicators)) console.log(`THL KTK ${key}: ${e.status || 'ok'} ${JSON.stringify(e.values[config.home] || {})}`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchThlKtk().catch(err => { console.error(err); process.exit(1); });
}
