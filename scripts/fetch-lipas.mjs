// LIPAS API v2: liikuntareittien pituus km yhteensä → data/lipas.json
// Haku: kuntakoodi (Kangasala 211 ja vertailukunnat), tila = active (toiminnassa), kaikki reittimäiset
// tyypit (geometry-type = LineString). Pituus lasketaan LineString-geometrioista (linnuntie pisteiden välillä, WGS84).
// Rajapinta kertoo vain nykytilan, joten jokainen ajo tallentaa hakuvuoden arvon ja vanhat vuodet säilyvät.
import { fileURLToPath } from 'node:url';
import { readConfig, getJson, writeMerged } from './lib.mjs';

const API = 'https://api.lipas.fi/v2';

const R = 6371.0088; // km
const rad = d => d * Math.PI / 180;
function lineKm(coords) {
  let km = 0;
  for (let i = 1; i < coords.length; i++) {
    const [lon1, lat1] = coords[i - 1], [lon2, lat2] = coords[i];
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
    km += 2 * R * Math.asin(Math.sqrt(a));
  }
  return km;
}
function geometryKm(g) {
  if (!g) return 0;
  if (g.type === 'LineString') return lineKm(g.coordinates);
  if (g.type === 'MultiLineString') return g.coordinates.reduce((s, c) => s + lineKm(c), 0);
  return 0;
}

export async function fetchLipas() {
  const config = await readConfig();
  const types = (await getJson(`${API}/sports-site-categories`)).filter(t => t['geometry-type'] === 'LineString');
  const typeCodes = types.map(t => t['type-code']).sort((a, b) => a - b);
  const date = new Date();
  const year = String(date.getFullYear());
  const values = {};
  for (const [name, code] of Object.entries(config.municipalityCodes)) {
    let page = 1, pages = 1, km = 0, n = 0;
    do {
      const url = `${API}/sports-sites?city-codes=${+code}&statuses=active&type-codes=${typeCodes.join(',')}&page-size=100&page=${page}`;
      const d = await getJson(url);
      pages = d.pagination['total-pages'];
      for (const site of d.items) {
        if (site.status !== 'active') continue;
        for (const f of site.location?.geometries?.features || []) km += geometryKm(f.geometry);
        n++;
      }
      page++;
    } while (page <= pages);
    values[name] = { [year]: Math.round(km * 10) / 10 };
    console.log(`  LIPAS ${name}: ${n} reittiä, ${values[name][year]} km`);
  }
  const result = {
    source: 'LIPAS API v2', url: API, fetched: date.toISOString(),
    indicators: {
      'reitit-km': {
        title: 'Liikuntareittien pituus kilometreinä yhteensä', unit: 'km', values,
        note: `Haettu ${date.toLocaleDateString('fi-FI')}. Tyyppikoodit: ${typeCodes.join(', ')}. Pituus laskettu LineString-geometrioista.`
      }
    }
  };
  await writeMerged('data/lipas.json', result);
  console.log(`LIPAS: ${config.home} ${year}: ${values[config.home][year]} km (tyyppikoodit ${typeCodes.join(', ')})`);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchLipas().catch(err => { console.error(err); process.exit(1); });
}
