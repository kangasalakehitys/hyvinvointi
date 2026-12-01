/* Palvelun materiaali PowerPointiksi (PptxGenJS). Ulkoasu: pptx_template.md / brand_overview.md
   Rakenne: kansi → saate ja väestö → yläluokittain väliotsikko, yhteenveto ja alateemojen diat → loppudia. */
(function (HY) {
  const BG = 'assets/brand/pptx/';
  const SUB_BGS = ['head_blue_bg.jpg', 'head_cyan_bg.jpg', 'head_grey_bg.jpg', 'head_orange_bg.jpg', 'head_yellow_bg.jpg'];
  const END_BGS = ['head_pic_1_bg.jpg', 'head_pic_2_bg.jpg', 'head_pic_3_bg.jpg', 'head_pic_4_bg.jpg', 'head_pic_5_bg.jpg', 'head_pic_6_bg.jpg'];
  const FONT = 'Century Gothic';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const strip = (h) => String(h).replace(/<[^>]+>/g, '');

  async function toDataUrl(url) {
    const blob = await (await fetch(url)).blob();
    return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  }

  HY.exportPptx = async function (store) {
    const { cfg, items, vaesto } = store;
    const bg = {};
    for (const f of ['front_bg_red.jpg', 'txt_bg_white.jpg', ...SUB_BGS, ...END_BGS]) bg[f] = await toDataUrl(BG + f);

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
    pptx.title = 'Kangasalan hyvinvointityön indikaattorit';
    pptx.company = 'Kangasalan kaupunki';
    const W = 13.33;
    // Taustat diapohjiin, jolloin kukin kuva tallentuu tiedostoon vain kerran
    for (const f of Object.keys(bg)) pptx.defineSlideMaster({ title: f, background: { data: bg[f] } });
    const slideWith = (f) => pptx.addSlide({ masterName: f });
    const date = new Date().toLocaleDateString('fi-FI');

    const footer = (s, text) => s.addText(text, { x: 0.6, y: 6.95, w: 12, h: 0.35, fontFace: FONT, fontSize: 10, color: '6B6B75', fit: 'shrink' });
    const contentSlide = (title) => {
      const s = slideWith('txt_bg_white.jpg');
      s.addText(title, { x: 0.6, y: 0.35, w: W - 1.6, h: 0.95, fontFace: FONT, fontSize: 26, bold: true, color: 'E01F27', fit: 'shrink', valign: 'top' });
      return s;
    };
    const subtitleSlide = (title, intro) => {
      const s = slideWith(pick(SUB_BGS));
      s.addText(title, { x: 0.8, y: 2.1, w: 9.6, h: 1.6, fontFace: FONT, fontSize: 36, bold: true, color: 'FFFFFF', fit: 'shrink' });
      if (intro) s.addText(intro, { x: 0.8, y: 3.8, w: 8.8, h: 1.6, fontFace: FONT, fontSize: 18, color: 'FFFFFF', valign: 'top' });
      return s;
    };
    const chartImg = (opt, w = 960, h = 540) => HY.renderImage(opt, { type: 'jpg', width: w, height: h, bg: '#ffffff', pixelRatio: 1.6 });

    // 1. Kansi
    let s = slideWith('front_bg_red.jpg');
    s.addText('Hyvinvoinnin ja terveyden edistäminen', { x: 2.2, y: 2.3, w: 10.3, h: 1.7, fontFace: FONT, fontSize: 48, bold: true, color: 'FFFFFF' });
    s.addText('Kangasalan hyvinvointityön indikaattorit', { x: 2.2, y: 4.0, w: 10, h: 0.6, fontFace: FONT, fontSize: 24, color: 'FFFFFF' });
    s.addText(`${date} · Hyvinvointikoordinaattori Marjut Hietaniemi`, { x: 2.2, y: 4.7, w: 10, h: 0.5, fontFace: FONT, fontSize: 16, color: 'FFFFFF' });

    // 2. Saate ja väestö
    const y = vaesto.latestYear, r = vaesto.values[cfg.home][y];
    s = contentSlide('Miten kangasalaiset voivat ja miten hyvinvointi kehittyy?');
    s.addText([
      { text: 'Tälle sivustolle on koottu keskeisiä indikaattoreita, joiden avulla voidaan seurata asukkaiden hyvinvointia, terveyttä ja arjen olosuhteita.', options: { breakLine: true } },
      { text: ' ', options: { breakLine: true } },
      { text: 'Indikaattorit ovat osa Kangasalan kaupungin lakisääteistä hyvinvoinnin ja terveyden edistämisen raportointia. Tietoa hyödynnetään kaupungin hyvinvointityön suunnittelussa, seurannassa ja arvioinnissa.', options: { breakLine: true } },
      { text: ' ', options: { breakLine: true } },
      { text: 'Tuloksia voi tarkastella eri vuosilta ja soveltuvin osin verrata Kangasalan tilannetta Tampereen kaupunkiseudun muihin kuntiin.' }
    ], { x: 0.6, y: 1.4, w: 5.6, h: 3.2, fontFace: FONT, fontSize: 14, color: '000000', valign: 'top', fit: 'shrink' });
    vaesto.groups.forEach((g, i) => {
      const v = r[g.id], c = ['DE232F', 'FCB316', '28336C', '00ADC5'][i];
      const x = 6.6 + (i % 2) * 2.9, yy = 1.5 + Math.floor(i / 2) * 1.75;
      s.addShape(pptx.ShapeType.rect, { x, y: yy, w: 2.7, h: 1.55, fill: { color: 'FFFFFF' }, line: { color: 'E4E4E8' } });
      s.addShape(pptx.ShapeType.rect, { x, y: yy, w: 2.7, h: 0.09, fill: { color: c }, line: { color: c } });
      s.addText(g.label, { x: x + 0.15, y: yy + 0.15, w: 2.4, h: 0.35, fontFace: FONT, fontSize: 12, color: '5C5C66' });
      s.addText(v.toLocaleString('fi-FI'), { x: x + 0.15, y: yy + 0.5, w: 2.4, h: 0.55, fontFace: FONT, fontSize: 26, bold: true, color: '000000' });
      s.addText(g.id === 'yhteensa' ? `asukasta ${y}` : `${HY.fmt(v / r.yhteensa * 100, null, { minDec: 1 })} % väestöstä`, { x: x + 0.15, y: yy + 1.05, w: 2.4, h: 0.35, fontFace: FONT, fontSize: 12, color: '000000' });
    });
    s.addImage({ data: chartImg(HY.optAgeStructure(vaesto, cfg), 760, 312), x: 0.6, y: 4.6, w: 5.6, h: 2.3 });
    footer(s, `Lähde: ${vaesto.source}`);

    const summarySlide = (title, list) => {
      const sum = HY.summarise(list, cfg);
      const sl = contentSlide(title);
      const tiles = [['Myönteinen muutos', sum.counts.good, '009651'], ['Kielteinen muutos', sum.counts.bad, 'DE232F'], ['Ennallaan / ei arvotusta', sum.counts.neutral, '28336C'], ['Tieto puuttuu / tarkistettava', sum.counts.none, '6B6B75']];
      tiles.forEach(([l, n, c], i) => {
        sl.addShape(pptx.ShapeType.roundRect, { x: 0.6 + i * 3.05, y: 1.5, w: 2.85, h: 1.3, fill: { color: c }, line: { color: c }, rectRadius: 0.1 });
        sl.addText([{ text: String(n), options: { fontSize: 32, bold: true, breakLine: true } }, { text: l, options: { fontSize: 12 } }], { x: 0.6 + i * 3.05, y: 1.5, w: 2.85, h: 1.3, fontFace: FONT, color: 'FFFFFF', align: 'center', valign: 'middle' });
      });
      const bullets = [];
      if (sum.goods.length) bullets.push({ text: 'Myönteinen muutos: ' + sum.goods.slice(0, 6).join('; '), options: { bullet: true, breakLine: true } });
      if (sum.bads.length) bullets.push({ text: 'Kielteinen muutos: ' + sum.bads.slice(0, 6).join('; '), options: { bullet: true, breakLine: true } });
      if (!bullets.length) bullets.push({ text: 'Arvotettavissa indikaattoreissa ei ole muutosta edelliseen tietovuoteen tai aikasarjaa ei vielä ole.', options: { bullet: true } });
      sl.addText(bullets, { x: 0.6, y: 3.1, w: 12, h: 3.5, fontFace: FONT, fontSize: 15, color: '000000', valign: 'top', fit: 'shrink' });
      footer(sl, 'Muutos Kangasalan viimeisimmästä ja sitä edeltävästä tietovuodesta. Muutoksen suunta ei kerro syistä.');
    };

    // 3. Yläluokat ja alateemat
    for (const cat of cfg.categories) {
      const catItems = items.filter(i => i.category === cat.id);
      subtitleSlide(cat.title, cat.intro);
      summarySlide(`${cat.short || cat.title}: yhteenveto`, catItems);
      for (const sec of cat.sections) {
        const secItems = catItems.filter(i => i.section === sec.title);
        if (sec.type === 'population') {
          s = contentSlide(`Väestö: Kangasalan väkiluku oli ${r.yhteensa.toLocaleString('fi-FI')} vuonna ${y}`);
          s.addImage({ data: chartImg(HY.optPopulation(vaesto, cfg), 740, 416), x: 0.6, y: 1.4, w: 7.4, h: 4.16 });
          s.addImage({ data: chartImg(HY.optAgeStructure(vaesto, cfg), 560, 470), x: 8.2, y: 1.4, w: 4.5, h: 3.8 });
          footer(s, `Lähde: ${vaesto.source}`);
          const end = HY.populationRows(store, cfg.home).filter(x => x.forecast).at(-1);
          if (end) {
            s = contentSlide(`Väestöennuste: Kangasalan väkiluku on ${end.yhteensa.toLocaleString('fi-FI')} vuonna ${end.year}`);
            s.addImage({ data: chartImg(HY.optForecast(store), 840, 510), x: 0.6, y: 1.4, w: 8.4, h: 5.1 });
            const share = (o, g) => HY.fmt(o[g.id] / o.yhteensa * 100, null, { minDec: 1 });
            s.addText([{ text: `Ikäryhmät ${y} → ${end.year}`, options: { bold: true, color: '28336C', breakLine: true } },
              ...vaesto.groups.map(g => ({ text: `${g.label}: ${r[g.id].toLocaleString('fi-FI')} → ${end[g.id].toLocaleString('fi-FI')}${g.id === 'yhteensa' ? '' : ` (${share(r, g)} % → ${share(end, g)} %)`}`, options: { breakLine: true, paraSpaceBefore: 8 } }))],
            { x: 9.2, y: 1.5, w: 3.7, h: 4, fontFace: FONT, fontSize: 14, color: '000000', valign: 'top', fit: 'shrink' });
            footer(s, `Lähde: ${vaesto.source}, ${store.ennuste.source}`);
          }
        }
        if (sec.type === 'tea') {
          s = contentSlide('TEAviisarin pisteet toimialoittain: Kangasala ja koko maa');
          s.addImage({ data: chartImg(HY.optTea(secItems, cfg), 860, 440), x: 0.6, y: 1.4, w: 10.4, h: 5.3 });
          footer(s, 'Lähde: THL, TEAviisari (Sotkanet)');
        }
        if (sec.type === 'process') {
          for (const group of [...new Set(secItems.map(i => i.group || sec.title))]) {
          const gItems = secItems.filter(i => (i.group || sec.title) === group);
          const yrs = HY.years(Object.assign({}, ...gItems.map(it => ({ [it.id]: it.variants[0].series[cfg.home] || {} })))); 
          // Sama oletusvuosi kuin sivulla: viimeisin vuosi, jolta vähintään puolet indikaattoreista on julkaistu
          const py = yrs.slice().reverse().find(yy => gItems.filter(it => it.variants[0].series[cfg.home]?.[yy] != null).length >= gItems.length / 2) ?? yrs.at(-1);
          s = contentSlide(`Prosessi-indikaattorit, ${group} ${py ?? ''}`);
          const head = [{ text: 'Prosessi-indikaattori', options: { bold: true, color: 'FFFFFF', fill: { color: '28336C' } } },
            ...cfg.municipalities.map(m => ({ text: m, options: { bold: true, color: 'FFFFFF', fill: { color: '28336C' }, align: 'center' } }))];
          const body = gItems.map(it => [{ text: it.title }, ...cfg.municipalities.map(m => { const v = it.variants[0].series[m]?.[py]; return { text: v == null ? '–' : String(v), options: { align: 'center', bold: m === cfg.home, color: v === 0 ? 'DE232F' : '000000' } }; })]);
          s.addTable([head, ...body], { x: 0.4, y: 1.3, w: 12.5, colW: [4.9, ...cfg.municipalities.map(() => 7.6 / cfg.municipalities.length)], fontFace: FONT, fontSize: 10, border: { type: 'solid', color: 'E4E4E8', pt: 0.5 }, autoPage: false });
          footer(s, 'Lähde: Sotkanet / THL. Pisteet 0–100.');
          }
          continue;
        }
        // Indikaattorikohtaiset diat
        for (const it of secItems) {
          const v = it.variants.find(x => x.status === 'ok');
          s = contentSlide(`${sec.title}: ${it.title}`);
          if (!v) {
            const nv = it.variants[0];
            s.addText([{ text: HY.statusText[nv.status], options: { bold: true, fontSize: 20, color: '28336C', breakLine: true } }, { text: nv.note || '', options: { fontSize: 14 } }], { x: 0.6, y: 1.6, w: 11.5, h: 2.5, fontFace: FONT, color: '000000', valign: 'top' });
            footer(s, `Lähde: ${it.sourceText || it.source}`);
            continue;
          }
          const vi = HY.vItem(it, v);
          const a = HY.analyse(it, v, cfg);
          const regional = !v.fallback && cfg.municipalities.filter(m => v.series[m]).length > 1;
          const opt = regional ? HY.optRegionBar(vi, v, a.latestYear, cfg) : HY.optTrend(vi, v, cfg);
          s.addImage({ data: chartImg(opt, 680, 470), x: 0.6, y: 1.4, w: 7.4, h: 5.1 });
          const lines = [{ text: regional ? `Seutuvertailu ${a.latestYear}${v.label ? ', ' + v.label : ''}` : `${v.fallback ? HY.genitive(v.focus) + ' tieto' : 'Kehitys'}${v.label ? ', ' + v.label : ''}`, options: { bold: true, color: '28336C', breakLine: true } }];
          for (const vv of it.variants) {
            const aa = HY.analyse(it, vv, cfg);
            const mark = aa.status === 'good' ? '▲ ' : aa.status === 'bad' ? '▼ ' : aa.status === 'none' ? '– ' : '● ';
            lines.push({ text: (it.variants.length > 1 ? `${mark}${vv.label}: ` : mark) + strip(aa.html), options: { bullet: false, breakLine: true, paraSpaceBefore: 8 } });
          }
          s.addText(lines, { x: 8.3, y: 1.45, w: 4.5, h: 5.2, fontFace: FONT, fontSize: 13, color: '000000', valign: 'top', fit: 'shrink' });
          footer(s, `Lähde: ${it.sourceText || it.source}${it.updated ? ', päivitetty ' + new Date(it.updated).toLocaleDateString('fi-FI') : ''}`);
        }
      }
    }

    // Loppudia
    s = slideWith(pick(END_BGS));
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 5.2, w: W, h: 2.3, fill: { color: '000000', transparency: 45 }, line: { color: '000000', transparency: 100 } });
    s.addText('Kiitos!', { x: 0.8, y: 5.35, w: 8, h: 1.0, fontFace: FONT, fontSize: 48, bold: true, color: 'FFFFFF' });
    s.addText('Hyvinvointikoordinaattori Marjut Hietaniemi · kangasala.fi/koe-viihdy-ja-ela/hyvinvoinnin-ja-terveyden-edistaminen', { x: 0.8, y: 6.4, w: 11.5, h: 0.6, fontFace: FONT, fontSize: 16, color: 'FFFFFF' });

    await pptx.writeFile({ fileName: `kangasala-hyvinvointityon-indikaattorit-${new Date().toISOString().slice(0, 10)}.pptx` });
  };
})(window.HY);
