/* Palvelun materiaali PowerPointiksi (PptxGenJS). Ulkoasu: pptx_template.md / brand_overview.md
   Rakenne: kansi → saate ja väestö → yläluokittain väliotsikko, yhteenveto ja indikaattorit neljä per dia → loppudia. */
(function (HY) {
  const BG = 'assets/brand/pptx/';
  const SUB_BGS = ['head_blue_bg.jpg', 'head_cyan_bg.jpg', 'head_grey_bg.jpg', 'head_orange_bg.jpg', 'head_yellow_bg.jpg'];
  const END_BGS = ['head_pic_1_bg.jpg', 'head_pic_2_bg.jpg', 'head_pic_3_bg.jpg', 'head_pic_4_bg.jpg', 'head_pic_5_bg.jpg', 'head_pic_6_bg.jpg'];
  const FONT = 'Century Gothic';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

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
      s.addText(title, { x: 0.8, y: 1.7, w: 8.3, h: 2.0, valign: 'bottom', fontFace: FONT, fontSize: 36, bold: true, color: 'FFFFFF', fit: 'shrink' });
      if (intro) s.addText(intro, { x: 0.8, y: 3.8, w: 8.3, h: 1.6, fontFace: FONT, fontSize: 18, color: 'FFFFFF', valign: 'top' });
      return s;
    };
    const chartImg = (opt, w = 960, h = 540, pixelRatio = 1.6) => HY.renderImage(opt, { type: 'jpg', width: w, height: h, bg: '#ffffff', pixelRatio });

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

    // Indikaattorikortit: aina neljä samalle dialle (2 × 2), vajaa dia vain yläluokan lopussa
    const PER_SLIDE = 4;
    const MARK = { good: ['▲ ', '009651'], bad: ['▼ ', 'DE232F'], neutral: ['● ', '28336C'], none: ['– ', '6B6B75'] };
    // Kirjasinkoko tekstin määrän mukaan: suurin koko, jolla arvioitu rivimäärä mahtuu laatikkoon (tuumina)
    const fitSize = (texts, w, h, sizes) => sizes.find(pt => {
      const perLine = Math.max(1, Math.floor(w * 72 / (pt * 0.58)));
      const rows = texts.reduce((n, t) => n + Math.ceil(t.length / perLine), 0);
      return rows * pt * 1.22 + (texts.length - 1) * 3 <= h * 72;
    }) ?? sizes.at(-1);
    // Ryhmän tiedot lyhyesti: uusin arvo, edellinen arvo, koko maa ja (yksiryhmäisissä) sijoitus 1–4
    const valueLine = (it, vv) => {
      const a = HY.analyse(it, vv, cfg), vi = HY.vItem(it, vv), single = it.variants.length === 1;
      const label = vv.label ? `${vv.label}: ` : '';
      if (a.status === 'none') return { a, text: label + a.text, extra: [] };
      const prev = a.prevYear != null ? ` (${a.prevYear}: ${HY.fmt(a.prev, vi)})` : '';
      const nat = a.national != null ? `koko maa ${HY.fmt(a.national, vi)}` : '';
      const text = `${label}${HY.fmt(a.latest, vi)} vuonna ${a.latestYear}${prev}`;
      if (!single) return { a, text: text + (nat ? `, ${nat}` : ''), extra: [] };
      return { a, text, extra: [nat && 'K' + nat.slice(1), a.rankText && `Seudun ${a.rankOf} kunnan vertailussa ${a.rankText}`].filter(Boolean) };
    };
    const addCard = (sl, it, sec, x, y, w, h) => {
      const v = it.variants.find(q => q.status === 'ok');
      sl.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: 'FFFFFF' }, line: { color: 'D9D9E0', width: 0.75 } });
      sl.addShape(pptx.ShapeType.rect, { x, y, w: 0.06, h, fill: { color: 'DE232F' }, line: { color: 'DE232F' } });
      const ix = x + 0.16, iw = w - 0.26, box = { fontFace: FONT, margin: 0 };
      sl.addText(sec.title, { ...box, x: ix, y: y + 0.06, w: iw, h: 0.18, fontSize: 8, color: '5C5C66', valign: 'middle' });
      sl.addText(it.title, { ...box, x: ix, y: y + 0.25, w: iw, h: 0.4, fontSize: fitSize([it.title], iw, 0.4, [13, 12, 11, 10, 9]), bold: true, color: '000000', valign: 'middle' });
      const source = `Lähde: ${it.sourceText || it.source}${it.updated ? ', päivitetty ' + new Date(it.updated).toLocaleDateString('fi-FI') : ''}`;
      sl.addText(source, { ...box, x: ix, y: y + h - 0.24, w: iw, h: 0.22, fontSize: fitSize([source], iw, 0.16, [8, 7, 6]), color: '6B6B75', valign: 'middle' });
      const top = y + 0.7, bh = h - 0.95;
      if (!v) {
        const nv = it.variants[0];
        sl.addText([{ text: HY.statusText[nv.status], options: { bold: true, fontSize: 13, color: '28336C', breakLine: true } }, { text: nv.note || '', options: { fontSize: 11, color: '000000' } }],
          { ...box, x: ix, y: top, w: iw, h: bh, valign: 'top' });
        return;
      }
      const year = HY.analyse(it, v, cfg).latestYear;
      const regional = !v.fallback && cfg.municipalities.filter(m => v.series[m]).length > 1;
      const opt = regional ? HY.optRegionBar(HY.vItem(it, v), v, year, cfg) : HY.optTrend(HY.vItem(it, v), v, cfg);
      if (regional) opt.series[0].label.opacity = 1; // arvot luettavina myös vaaleissa pylväissä
      const cw = 3.5, tx = ix + cw + 0.1, tw = x + w - 0.08 - tx;
      sl.addImage({ data: chartImg(opt, 420, Math.round(420 * bh / cw), 2), x: ix, y: top, w: cw, h: bh, altText: `${it.title}: kaavio` });
      const head = `${regional ? `Seutuvertailu ${year}` : v.fallback ? HY.genitive(v.focus) + ' tieto' : HY.years(v.series).length > 1 ? 'Kehitys' : 'Uusin tieto'}${v.label ? ', ' + v.label : ''}`;
      const rows = it.variants.map(vv => valueLine(it, vv));
      const note = it.variants.some(q => q.fallback) ? `${HY.genitive(cfg.home)} tietoa ei ole saatavilla, joten näytetään ${HY.genitive(cfg.fallbackRegion)} tieto.` : '';
      const all = [head, ...rows.flatMap(q => ['– ' + q.text, ...q.extra]), ...(note ? [note] : [])];
      const runs = [{ text: head, options: { bold: true, color: '28336C', breakLine: true } }];
      for (const q of rows) {
        const [mark, color] = MARK[q.a.status];
        runs.push({ text: mark, options: { color, bold: true, paraSpaceBefore: 3 } }, { text: q.text, options: { color: '000000', bold: rows.length === 1, paraSpaceBefore: 3, breakLine: true } });
        for (const e of q.extra) runs.push({ text: e, options: { color: '000000', paraSpaceBefore: 3, breakLine: true } });
      }
      if (note) runs.push({ text: note, options: { color: '5C5C66', paraSpaceBefore: 3 } });
      sl.addText(runs, { ...box, x: tx, y: top, w: tw, h: bh, fontSize: fitSize(all, tw, bh, [12, 11, 10, 9, 8, 7]), valign: 'top' });
    };
    const cardSlides = (cat, cards) => {
      const pages = Math.ceil(cards.length / PER_SLIDE);
      for (let p = 0; p < pages; p++) {
        const part = cards.slice(p * PER_SLIDE, (p + 1) * PER_SLIDE);
        const title = [...new Set(part.map(c => c.sec.title))].join(' | ');
        const sl = slideWith('txt_bg_white.jpg');
        sl.addText(title, { x: 0.4, y: 0.2, w: W - 1.6, h: 0.75, fontFace: FONT, fontSize: fitSize([title], W - 1.8, 0.65, [26, 24, 22, 20, 18, 16, 14]), bold: true, color: 'E01F27', valign: 'middle' });
        part.forEach((c, i) => addCard(sl, c.it, c.sec, 0.5 + (i % 2) * 6.22, 1.05 + Math.floor(i / 2) * 2.95, 6.1, 2.83));
        footer(sl, `${cat.short || cat.title} ${p + 1}/${pages}. Muutos edellisestä tietovuodesta: ▲ myönteinen, ▼ kielteinen, ● ennallaan tai ei arvotusta.`);
      }
    };

    const teaSlide = (secItems) => {
      const sl = contentSlide('TEAviisarin pisteet toimialoittain: Kangasala ja koko maa');
      sl.addImage({ data: chartImg(HY.optTea(secItems, cfg), 860, 440), x: 0.6, y: 1.4, w: 10.4, h: 5.3 });
      footer(sl, 'Lähde: THL, TEAviisari (Sotkanet)');
    };
    const processSlides = (sec, secItems) => {
      for (const group of [...new Set(secItems.map(i => i.group || sec.title))]) {
        const gItems = secItems.filter(i => (i.group || sec.title) === group);
        const yrs = HY.years(Object.assign({}, ...gItems.map(it => ({ [it.id]: it.variants[0].series[cfg.home] || {} }))));
        // Sama oletusvuosi kuin sivulla: viimeisin vuosi, jolta vähintään puolet indikaattoreista on julkaistu
        const py = yrs.slice().reverse().find(yy => gItems.filter(it => it.variants[0].series[cfg.home]?.[yy] != null).length >= gItems.length / 2) ?? yrs.at(-1);
        const sl = contentSlide(`Prosessi-indikaattorit, ${group} ${py ?? ''}`);
        const headCell = { bold: true, color: 'FFFFFF', fill: { color: '28336C' } };
        const head = [{ text: 'Prosessi-indikaattori', options: headCell }, ...cfg.municipalities.map(m => ({ text: m, options: { ...headCell, align: 'center' } }))];
        const body = gItems.map(it => [{ text: it.title }, ...cfg.municipalities.map(m => { const v = it.variants[0].series[m]?.[py]; return { text: v == null ? '–' : String(v), options: { align: 'center', bold: m === cfg.home, color: v === 0 ? 'DE232F' : '000000' } }; })]);
        sl.addTable([head, ...body], { x: 0.4, y: 1.3, w: 12.5, colW: [4.9, ...cfg.municipalities.map(() => 7.6 / cfg.municipalities.length)], fontFace: FONT, fontSize: 10, border: { type: 'solid', color: 'E4E4E8', pt: 0.5 }, autoPage: false });
        footer(sl, 'Lähde: Sotkanet / THL. Pisteet 0–100.');
      }
    };

    // 3. Yläluokat ja alateemat
    for (const cat of cfg.categories) {
      const catItems = items.filter(i => i.category === cat.id);
      subtitleSlide(cat.title, cat.intro);
      summarySlide(`${cat.short || cat.title}: yhteenveto`, catItems);
      const cards = [];   // indikaattorit neljän ryhmiin yli alateemarajojen
      const closing = []; // koostediat (TEAviisari, prosessi-indikaattorit) korttien jälkeen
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
        if (sec.type === 'process') { closing.push(() => processSlides(sec, secItems)); continue; }
        if (sec.type === 'tea') closing.push(() => teaSlide(secItems));
        cards.push(...secItems.map(it => ({ it, sec })));
      }
      cardSlides(cat, cards);
      closing.forEach(f => f());
    }

    // Loppudia
    s = slideWith(pick(END_BGS));
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 5.2, w: W, h: 2.3, fill: { color: '000000', transparency: 45 }, line: { color: '000000', transparency: 100 } });
    s.addText('Kiitos!', { x: 0.8, y: 5.35, w: 8, h: 1.0, fontFace: FONT, fontSize: 48, bold: true, color: 'FFFFFF' });
    s.addText('Hyvinvointikoordinaattori Marjut Hietaniemi · kangasala.fi/koe-viihdy-ja-ela/hyvinvoinnin-ja-terveyden-edistaminen', { x: 0.8, y: 6.4, w: 11.5, h: 0.6, fontFace: FONT, fontSize: 16, color: 'FFFFFF' });

    await pptx.writeFile({ fileName: `kangasala-hyvinvointityon-indikaattorit-${new Date().toISOString().slice(0, 10)}.pptx` });
  };
})(window.HY);
