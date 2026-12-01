/* Kaikki indikaattoritulokset yhteen XLSX-tiedostoon (SheetJS). Vastuutaho-saraketta ei viedä.
   Jokaisella arvorivillä: yläluokka, alateema, indikaattori, ryhmä, alue, vuosi, arvo, yksikkö, tietolähde. */
(function (HY) {
  HY.exportXlsx = function (store) {
    const { cfg, items, vaesto } = store;
    const catTitle = Object.fromEntries(cfg.categories.map(c => [c.id, c.title]));
    const long = [], summary = [], quality = [];
    for (const it of items) {
      for (const v of it.variants) {
        const vi = HY.vItem(it, v);
        const base = { 'Yläluokka': catTitle[it.category], 'Alateema': it.section, 'Indikaattori': it.title, 'Ryhmä': v.label || '' };
        for (const [region, ys] of Object.entries(v.series)) {
          for (const [y, val] of Object.entries(ys)) {
            long.push({ ...base, 'Alue': region, 'Vuosi': +y, 'Arvo': val, 'Yksikkö': vi.unit || '', 'Tietolähde': it.source, 'Lähteen tunniste': String(v.key ?? ''), 'Lähdekuvaus': it.sourceText || '' });
          }
        }
        const a = HY.analyse(it, v, cfg);
        summary.push({ ...base, 'Tila': HY.statusText[v.status], 'Alue': v.status === 'ok' ? v.focus : cfg.home, 'Korvaava alue': v.status === 'ok' && v.fallback ? v.focus : '', 'Viimeisin vuosi': a.latestYear ?? '', 'Arvo': a.latest ?? '', 'Yksikkö': vi.unit || '', 'Edellinen vuosi': a.prevYear ?? '', 'Edellinen arvo': a.prev ?? '', 'Muutoksen suunta': HY.statusLabel[a.status], 'Yhteenveto': a.text, 'Tietolähde': it.source });
        quality.push({ ...base, 'Tila': HY.statusText[v.status], 'Tietolähde': it.source, 'Lähteen tunniste': String(v.key ?? ''), 'Huomio': v.status === 'ok' && v.fallback ? `${cfg.home}-tietoa ei ole saatavilla, näytetään ${v.focus}.` : (v.note || '') });
      }
    }
    const groups = vaesto.groups;
    const pop = [];
    for (const [region, ys] of Object.entries(vaesto.values)) for (const [y, r] of Object.entries(ys)) {
      for (const g of groups) {
        // Aikasarjat startYear → ; poikkeus: kotikunnan koko väestö kaikilta vuosilta
        if (+y < cfg.startYear && !(region === cfg.home && g.id === 'yhteensa')) continue;
        pop.push({ 'Yläluokka': catTitle[cfg.categories[0].id], 'Alateema': 'Väestö', 'Indikaattori': g.label, 'Alue': region, 'Vuosi': +y, 'Lukumäärä': r[g.id], 'Osuus väestöstä, %': +(r[g.id] / r.yhteensa * 100).toFixed(1), 'Tietolähde': vaesto.source });
      }
    }
    const fc = [];
    if (store.ennuste) for (const region of [...cfg.municipalities, 'Koko maa']) for (const r of HY.populationRows(store, region)) for (const g of groups) {
      fc.push({ 'Indikaattori': g.label, 'Alue': region, 'Vuosi': r.year, 'Tyyppi': r.forecast ? 'Ennuste' : 'Toteutunut', 'Lukumäärä': r[g.id], 'Osuus väestöstä, %': +(r[g.id] / r.yhteensa * 100).toFixed(1), 'Tietolähde': r.forecast ? store.ennuste.source : vaesto.source });
    }
    for (const u of store.unusedExcel) quality.push({ 'Yläluokka': '', 'Alateema': '', 'Indikaattori': u, 'Ryhmä': '', 'Tila': 'Ei käytössä', 'Tietolähde': cfg.sources.excel.name, 'Lähteen tunniste': u, 'Huomio': 'Excelin Alakategoria, jota Word-luokittelun indikaattorit eivät käytä.' });

    const wb = XLSX.utils.book_new();
    const add = (rows, name, widths) => { const ws = XLSX.utils.json_to_sheet(rows); ws['!cols'] = widths.map(w => ({ wch: w })); if (ws['!ref']) ws['!autofilter'] = { ref: ws['!ref'] }; XLSX.utils.book_append_sheet(wb, ws, name); };
    add(summary, 'Yhteenveto', [34, 30, 60, 16, 16, 12, 14, 12, 10, 10, 12, 12, 22, 110, 34]);
    add(long, 'Indikaattorit', [34, 30, 60, 16, 14, 8, 10, 10, 40, 22, 50]);
    add(pop, 'Väestö', [34, 10, 22, 14, 8, 12, 14, 34]);
    if (fc.length) add(fc, 'Väestöennuste', [22, 14, 8, 12, 12, 14, 40]);
    add(quality, 'Tietojen tila', [34, 30, 60, 16, 16, 40, 26, 110]);
    const info = [
      { 'Tieto': 'Raportti', 'Arvo': 'Kangasalan hyvinvointityön indikaattorit' },
      { 'Tieto': 'Luotu', 'Arvo': new Date().toLocaleString('fi-FI') },
      { 'Tieto': 'Rajapintatiedot päivitetty', 'Arvo': store.meta?.updated ? new Date(store.meta.updated).toLocaleString('fi-FI') : '' },
      { 'Tieto': 'Luokittelu', 'Arvo': 'HYTE-indikaattorit alateemoittain (Word-tiedosto)' },
      { 'Tieto': 'Lähteet', 'Arvo': [...Object.values(cfg.sources).map(s => s.name), vaesto.source, store.ennuste?.source].filter(Boolean).join('; ') }
    ];
    add(info, 'Tietoja', [28, 120]);
    XLSX.writeFile(wb, `kangasala-hyvinvointi-indikaattorit-${new Date().toISOString().slice(0, 10)}.xlsx`, { compression: true });
  };
})(window.HY);
