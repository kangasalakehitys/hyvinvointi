/* Lyhyt aineistoon perustuva yhteenveto indikaattorille: uusin arvo, muutos edelliseen tietovuoteen,
   sijoitus seudun kunnissa ja ero koko maahan. Ei syy-seuraustulkintoja. Puuttuvaa Kangasalan tietoa
   ei korvata muiden alueiden tiedoilla. */
(function (HY) {
  const near = (a, b) => Math.abs(a - b) < 1e-9;

  // Palauttaa { status: good|bad|neutral|none, text, html, latestYear, latest, prevYear, prev }
  HY.analyse = function (item, variant, cfg) {
    const it = HY.vItem(item, variant);
    const s = variant.series[cfg.home];
    if (variant.status !== 'ok' || !s) {
      const msg = `${variant.status === 'tarkistettava' ? 'Tieto on tarkistettava' : 'Kangasalan tieto puuttuu'}. ${variant.note || ''}`.trim();
      return { status: 'none', html: HY.esc(msg), text: msg };
    }
    const ys = Object.keys(s).map(Number).sort((a, b) => a - b);
    const yL = ys.at(-1), vL = s[yL];
    const yP = ys.length > 1 ? ys.at(-2) : null, vP = yP != null ? s[yP] : null;
    const f = v => HY.fmt(v, it);
    const parts = [`${cfg.homeIn || cfg.home} arvo oli <b>${f(vL)}</b> vuonna ${yL}${yP != null ? ` (${yP}: ${f(vP)})` : ''}.`];

    let status = 'neutral';
    if (vP != null) {
      const diff = vL - vP;
      const amount = it.unit === '%' ? `${HY.fmt(Math.abs(diff), null)} prosenttiyksikköä` : (vP !== 0 ? `${HY.fmt(Math.abs(diff / vP * 100), null)} %` : HY.fmt(Math.abs(diff), it));
      if (near(diff, 0)) parts.push('Arvo pysyi ennallaan edelliseen tietovuoteen verrattuna.');
      else if (it.better) {
        const improved = it.better === 'lower' ? diff < 0 : diff > 0;
        status = improved ? 'good' : 'bad';
        parts.push(`Arvo ${diff > 0 ? 'nousi' : 'laski'} ${amount}, eli muutos on indikaattorin suunnan mukaan ${improved ? 'myönteinen' : 'kielteinen'}.`);
      } else parts.push(`Arvo ${diff > 0 ? 'nousi' : 'laski'} ${amount}.`);
    } else parts.push('Aikasarjassa on vain yksi tietovuosi.');

    // Sijoitus seudun kuntien joukossa samana vuonna
    if (it.better) {
      const vals = cfg.municipalities.map(m => [m, variant.series[m]?.[yL]]).filter(([, v]) => v != null);
      if (vals.length >= 3) {
        const better = (a, b) => it.better === 'lower' ? a < b : a > b;
        const rank = 1 + vals.filter(([, v]) => better(v, vL) && !near(v, vL)).length;
        const ties = vals.filter(([, v]) => near(v, vL)).length;
        const rankText = ties > 1 ? `jaetulla ${rank}. sijalla` : rank === 1 ? 'seudun paras' : rank === vals.length ? 'seudun heikoin' : `${rank}. paras`;
        parts.push(`Seudun ${vals.length} kunnan vertailussa vuonna ${yL} Kangasala on ${rankText}.`);
      }
    }
    const nat = variant.series['Koko maa']?.[yL];
    if (nat != null) {
      const d = vL - nat;
      let cmp = near(d, 0) ? 'samalla tasolla kuin' : (d > 0 ? 'korkeampi kuin' : 'matalampi kuin');
      if (it.better && !near(d, 0)) cmp = (it.better === 'lower' ? d < 0 : d > 0) ? 'parempi kuin' : 'heikompi kuin';
      parts.push(`Arvo on ${cmp} koko maassa (${f(nat)}).`);
    }
    const html = parts.join(' ');
    return { status, html, text: html.replace(/<[^>]+>/g, ''), latestYear: yL, latest: vL, prevYear: yP, prev: vP };
  };

  HY.statusLabel = { good: 'Myönteinen muutos', bad: 'Kielteinen muutos', neutral: 'Ennallaan / ei arvotusta', none: 'Ei tietoa' };

  // Yläluokan tai alateeman yhteenveto
  HY.summarise = function (items, cfg) {
    const counts = { good: 0, bad: 0, neutral: 0, none: 0 };
    const goods = [], bads = [];
    for (const it of items) {
      for (const v of it.variants) {
        const a = HY.analyse(it, v, cfg);
        counts[a.status]++;
        const name = it.title.replace(/,? ?%$/, '') + (v.label ? ` (${v.label})` : '');
        if (a.status === 'good') goods.push(name); if (a.status === 'bad') bads.push(name);
      }
    }
    return { counts, goods, bads };
  };
})(window.HY);
