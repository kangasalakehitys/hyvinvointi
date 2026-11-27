// Hakuskriptien yhteiset apufunktiot
import { readFile, writeFile } from 'node:fs/promises';

export const ROOT = new URL('../', import.meta.url);

export async function readConfig() {
  return JSON.parse(await readFile(new URL('config/indicators.json', ROOT), 'utf8'));
}

// Kaikki configin indikaattorit litteänä listana (yläluokka ja alateema mukana)
export function allIndicators(config) {
  const out = [];
  for (const cat of config.categories) for (const sec of cat.sections) for (const ind of sec.indicators || []) {
    out.push({ ...ind, category: cat.id, section: sec.title });
  }
  return out;
}

// Lähteen kaikki varianttiavaimet configista, esim. sotkanet → [3113, 3093, …]
export function keysFor(config, source) {
  return [...new Set(allIndicators(config).filter(i => i.source === source).flatMap(i => i.variants.map(v => v.id)))];
}

export async function getJson(url, opts = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { ...opts, headers: { Accept: 'application/json', 'Accept-Language': 'fi', ...(opts.headers || {}) } });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.json();
    } catch (err) {
      if (i >= tries) throw err;
      await new Promise(r => setTimeout(r, 1000 * i));
    }
  }
}

export async function readData(file) {
  try { return JSON.parse(await readFile(new URL(file, ROOT), 'utf8')); } catch { return null; }
}

/* Kirjoittaa lähteen tiedoston ja säilyttää aiempien vuosien arvot:
   uusi haku korvaa samat vuodet, mutta vanhat vuodet jäävät aikasarjaan.
   result = { source, url, fetched, indicators: { key: { title, unit, values:{alue:{vuosi:arvo}}, status?, note? } } } */
export async function writeMerged(file, result) {
  const old = await readData(file);
  for (const [key, ind] of Object.entries(result.indicators)) {
    const prev = old?.indicators?.[key]?.values;
    if (!prev) continue;
    const merged = {};
    for (const [region, ys] of Object.entries(prev)) merged[region] = { ...ys };
    for (const [region, ys] of Object.entries(ind.values || {})) merged[region] = { ...(merged[region] || {}), ...ys };
    ind.values = merged;
  }
  await writeFile(new URL(file, ROOT), JSON.stringify(result));
  return result;
}

// Kuntakoodi → nimi configin municipalityCodes-kartasta
export const codeToName = (config) => Object.fromEntries(Object.entries(config.municipalityCodes).map(([n, c]) => [c, n]));
