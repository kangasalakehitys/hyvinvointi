/* Datakerros: lukee config/indicators.json:n, lähteiden datatiedostot (config.sources) ja oman Excelin.
   Kaikki lähteet muunnetaan samaan muotoon:
   item = { id, category, section, sectionId, title, source, sourceName, better, unit,
            variants:[{ label, key, unit, better, decimals, series:{ alue:{ vuosi: arvo } }, focus, fallback, status, note }] }
   status: ok | puuttuu | tarkistettava. Sarjat rajataan vuodesta config.startYear alkaen.
   focus = alue, jonka tieto näytetään: kotikunta tai, jos sen tietoa ei ole, config.fallbackRegion (fallback: true). */
window.HY = window.HY || {};
(function (HY) {
  const fetchJson = async (url) => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    return r.json();
  };
  const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

  async function readOwnExcel(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`Excel ${url}: HTTP ${r.status}`);
    const wb = XLSX.read(await r.arrayBuffer(), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: null });
    // Vastuutaho-saraketta ei käytetä eikä näytetä (henkilötietoja)
    return rows
      .filter(r => r.Alakategoria && r.Vuosi != null && r.Arvo != null && r.Arvo !== '')
      .map(r => ({ kunta: String(r.Kunta || '').trim(), kategoria: String(r.Kategoria || '').trim(), alakategoria: String(r.Alakategoria).trim(), vuosi: Number(r.Vuosi), arvo: Number(r.Arvo) }))
      .filter(r => Number.isFinite(r.arvo) && Number.isFinite(r.vuosi));
  }

  const limitYears = (series, from) => {
    const out = {};
    for (const [region, ys] of Object.entries(series)) {
      const kept = Object.entries(ys).filter(([y, v]) => +y >= from && v != null);
      if (kept.length) out[region] = Object.fromEntries(kept);
    }
    return out;
  };

  // Lähdetyypit: (indikaattori, variantti, ympäristö) → { series, status, note, decimals, updated }
  const READERS = {
    excel(ind, v, env) {
      const rows = env.ownRows.filter(r => norm(r.alakategoria) === norm(v.excel));
      rows.forEach(r => env.usedExcel.add(norm(r.alakategoria)));
      const series = {};
      for (const r of rows) (series[r.kunta || env.cfg.home] ??= {})[r.vuosi] = r.arvo;
      if (env.ownError) return { series, status: 'puuttuu', note: `Omien tietojen Exceliä ei voitu lukea: ${env.ownError}` };
      return { series, note: rows.length ? '' : `Excelissä ei ole rivejä, joiden Alakategoria on "${v.excel}".` };
    },
    default(ind, v, env) {
      const file = env.data[ind.source];
      if (!file) return { series: {}, status: 'puuttuu', note: `Lähteen ${ind.source} datatiedostoa ei voitu lukea.` };
      const e = file.indicators?.[v.id];
      if (!e) return { series: {}, status: 'puuttuu', note: 'Tietoa ei ole vielä haettu (aja npm run update).' };
      return { series: e.values || {}, status: e.status, note: e.note || '', decimals: e.decimals ?? null, updated: e.updated || file.fetched || null };
    }
  };

  function buildItems(cfg, env) {
    const items = [];
    for (const cat of cfg.categories) for (const sec of cat.sections) for (const ind of sec.indicators || []) {
      const src = cfg.sources[ind.source] || { name: ind.source };
      const read = READERS[ind.source] || READERS.default;
      let updated = null;
      const variants = ind.variants.map(v => {
        const r = read(ind, v, env);
        updated = r.updated || updated;
        const series = limitYears(r.series, cfg.startYear);
        const fallback = !series[cfg.home] && !!series[cfg.fallbackRegion];
        const focus = fallback ? cfg.fallbackRegion : cfg.home;
        const status = r.status === 'tarkistettava' ? 'tarkistettava' : (series[focus] ? 'ok' : 'puuttuu');
        const older = Object.keys(r.series[cfg.home] || {}).sort().at(-1);
        const note = status === 'ok' ? (fallback ? '' : r.note || '')
          : older && status === 'puuttuu' ? `Vuodesta ${cfg.startYear} alkavaa tietoa ei ole julkaistu (uusin ${older}).`
          : (r.note || `${cfg.home}-tietoa ei ole saatavilla lähteestä.`);
        return { label: v.label || '', key: v.id ?? v.excel, unit: v.unit ?? ind.unit ?? '', better: v.better !== undefined ? v.better : (ind.better ?? null), decimals: r.decimals ?? null, series, focus, fallback, status, note };
      });
      items.push({
        ...ind, id: `${cat.id}--${ind.id}`, category: cat.id, section: sec.title, sectionId: HY.slug(sec.title), sectionType: sec.type || null,
        source: src.name, sourceKey: ind.source, sourceUrl: src.url || null, own: ind.source === 'excel', updated, variants,
        unit: ind.unit || '', status: variants.some(v => v.status === 'ok') ? 'ok' : (variants.some(v => v.status === 'tarkistettava') ? 'tarkistettava' : 'puuttuu')
      });
    }
    return items;
  }

  HY.load = async function () {
    const cfg = await fetchJson('config/indicators.json');
    const files = Object.entries(cfg.sources).filter(([, s]) => s.file);
    const [vaesto, ennuste, meta, ...datas] = await Promise.all([
      fetchJson('data/vaesto.json'), fetchJson('data/ennuste.json').catch(e => { console.error(e); return null; }), fetchJson('data/meta.json').catch(() => ({})),
      ...files.map(([, s]) => fetchJson(s.file).catch(e => { console.error(e); return null; }))
    ]);
    const data = Object.fromEntries(files.map(([k], i) => [k, datas[i]]));
    let ownRows = [], ownError = null;
    try { ownRows = await readOwnExcel(cfg.ownData.url); } catch (e) { ownError = e.message; console.error(e); }
    const env = { cfg, data, ownRows, ownError, usedExcel: new Set() };
    const items = buildItems(cfg, env);
    // Excel-rivit, joita mikään indikaattori ei käytä (ei Word-luokittelussa)
    const unused = [...new Set(ownRows.filter(r => !env.usedExcel.has(norm(r.alakategoria))).map(r => r.alakategoria))];
    HY.store = { cfg, data, vaesto, ennuste, meta, items, ownRows, ownError, unusedExcel: unused };
    return HY.store;
  };

  // Apuja
  HY.years = (series) => {
    const s = new Set();
    for (const r of Object.values(series || {})) Object.keys(r).forEach(y => s.add(+y));
    return [...s].sort((a, b) => a - b);
  };
  // Väestö: toteutuneet vuodet startYear → ja niitä seuraavat ennustevuodet. rows: [{ year, forecast, yhteensa, '0-17', … }]
  HY.populationRows = ({ vaesto, ennuste, cfg }, region) => {
    const pick = (src, forecast, ok) => Object.entries(src?.values?.[region] || {}).filter(([y]) => ok(+y)).map(([y, r]) => ({ year: +y, forecast, ...r }));
    return [...pick(vaesto, false, y => y >= cfg.startYear), ...pick(ennuste, true, y => y > +vaesto.latestYear)].sort((a, b) => a.year - b.year);
  };
  HY.regionsOf = (cfg) => [...cfg.municipalities, ...cfg.references];
  // Variantin muotoilutiedot (yksikkö, arvotus, desimaalit) yhdistettynä indikaattoriin
  HY.vItem = (item, v) => ({ ...item, unit: v.unit ?? item.unit, better: v.better, decimals: v.decimals });
  HY.fmt = (v, item, opts = {}) => {
    if (v == null || Number.isNaN(v)) return '–';
    const d = item && item.decimals != null ? item.decimals : (Math.abs(v) >= 1000 || Number.isInteger(v) ? 0 : 1);
    const s = v.toLocaleString('fi-FI', { minimumFractionDigits: opts.minDec ?? 0, maximumFractionDigits: Math.max(d, opts.minDec ?? 0) });
    if (opts.noUnit || !item || !item.unit) return s;
    return item.unit === '%' ? s + ' %' : s + ' ' + item.unit;
  };
  HY.slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  HY.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  HY.statusText = { ok: 'Tieto saatavilla', puuttuu: 'Tieto puuttuu', tarkistettava: 'Tarkistettava' };
})(window.HY);
