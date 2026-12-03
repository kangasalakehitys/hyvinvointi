/* Sivujen renderöinti: ylätunniste, yläluokkavalikko, etusivu ja yläluokkasivut alateemoittain. */
(function (HY) {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => HY.esc(s);
  // Valokuvatiili; kuvaaja (config.photoCredits) näytetään pienellä kuvan alla
  const photoTile = (file, style = '') => {
    const credit = HY.store?.cfg?.photoCredits?.[file];
    return `<figure class="photo-tile${credit ? ' has-credit' : ''}"${style ? ` style="${style}"` : ''}><img src="assets/img/${esc(file)}" alt="" loading="lazy">${credit ? `<figcaption class="credit">Kuva: <b>${esc(credit)}</b></figcaption>` : ''}</figure>`;
  };

  const ICONS = {
    home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    pptx: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    xlsx: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>'
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  HY.icon = icon;

  const pct = (a, b) => HY.fmt(a / b * 100, null, { minDec: 1 });
  const nfmt = (v) => v.toLocaleString('fi-FI');
  const dlButtons = (id) => `<span class="dl" role="group" aria-label="Lataa kaavio">${['png', 'jpg', 'svg', 'csv'].map(t => `<button data-dl="${id}" data-type="${t}" title="Lataa ${t.toUpperCase()}">${t.toUpperCase()}</button>`).join('')}</span>`;
  const fallbackBadge = (v) => v.fallback ? ` <span class="badge region">${HY.genitive(v.focus)} tieto</span>` : '';
  const statusBadge = (st) => st === 'ok' ? '' : `<span class="badge ${st === 'tarkistettava' ? 'check' : 'missing'}">${HY.statusText[st]}</span>`;

  function renderChrome(store, current) {
    const { cfg } = store;
    $('#site-header').innerHTML = `
      <div class="wrap">
        <a class="brand" href="index.html"><img src="assets/brand/Kangasala_logo_RGB_color.svg" alt="Kangasala"><span><strong>Hyvinvointityön indikaattorit</strong>Hyvinvoinnin ja terveyden edistäminen</span></a>
        <div class="header-actions">
          <button class="btn btn-ghost" data-export="xlsx" title="Lataa kaikki indikaattoritulokset Excel-muodossa">${icon('xlsx')}<span>Lataa XLSX</span></button>
          <button class="btn btn-primary" data-export="pptx" title="Lataa palvelun materiaali PowerPoint-muodossa">${icon('pptx')}<span>Lataa PPTX</span></button>
        </div>
      </div>`;
    const curTitle = current === 'home' ? 'Etusivu' : (cfg.categories.find(c => c.id === current)?.short || '');
    $('#catnav').classList.remove('open');
    $('#catnav').innerHTML = `<div class="bar"><span class="current">${esc(curTitle)}</span><button type="button" aria-expanded="false" aria-controls="catnav-list">Yläluokat ▾</button></div>
    <ul id="catnav-list">
      <li><a href="index.html" ${current === 'home' ? 'aria-current="page"' : ''}>${icon('home')}Etusivu</a></li>
      ${cfg.categories.map(c => `<li><a href="indikaattorit.html#${c.id}" title="${esc(c.title)}" ${current === c.id ? 'aria-current="page"' : ''}>${esc(c.short || c.title)}</a></li>`).join('')}
    </ul>`;
    const nav = $('#catnav'), toggle = nav.querySelector('.bar button');
    toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', open); toggle.textContent = open ? 'Sulje ✕' : 'Yläluokat ▾'; });
    nav.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
    const m = store.meta?.updated ? new Date(store.meta.updated).toLocaleDateString('fi-FI') : '–';
    const srcNames = [...Object.values(cfg.sources).filter(s => s.file).map(s => s.name), 'Tilastokeskus (11re, 14wx)', cfg.sources.excel.name];
    $('#site-footer').innerHTML = `<div class="wrap">
      <img src="assets/brand/Kangasala_logo_slogan_RGB_white.svg" alt="Kangasala – Oksalla ylimmällä">
      <div>Lähteet: ${srcNames.map(esc).join(' · ')}. Rajapintatiedot päivitetty ${m}.<br>
      <a href="https://www.kangasala.fi/koe-viihdy-ja-ela/hyvinvoinnin-ja-terveyden-edistaminen/">Hyvinvoinnin ja terveyden edistäminen kangasala.fi-sivustolla</a></div>
      <div>Hyvinvointikoordinaattori<br><b>Marjut Hietaniemi</b></div></div>`;
    document.querySelectorAll('[data-export]').forEach(b => b.addEventListener('click', async () => {
      const label = b.querySelector('span')?.textContent; b.disabled = true;
      if (b.querySelector('span')) b.querySelector('span').textContent = 'Luodaan…';
      try { b.dataset.export === 'xlsx' ? HY.exportXlsx(store) : await HY.exportPptx(store); }
      catch (e) { console.error(e); alert('Lataus epäonnistui: ' + e.message); }
      finally { b.disabled = false; if (b.querySelector('span')) b.querySelector('span').textContent = label; }
    }));
  }

  // ---------- Väestö (11re) ----------
  function populationKpis(store) {
    const { vaesto, cfg } = store;
    const y = vaesto.latestYear, prev = String(+y - 1);
    const r = vaesto.values[cfg.home][y], p = vaesto.values[cfg.home][prev];
    const colors = ['var(--red)', 'var(--yellow)', 'var(--navy)', 'var(--cyan)'];
    return `<div class="kpis">${vaesto.groups.map((g, i) => {
      const v = r[g.id], d = p ? v - p[g.id] : null;
      return `<div class="kpi" style="--c:${colors[i]}"><div class="label">${esc(g.label)} ${y}</div>
        <div class="value">${nfmt(v)}</div>
        <div class="sub">${g.id === 'yhteensa' ? 'asukasta' : pct(v, r.yhteensa) + ' % väestöstä'}
        ${d != null ? ` · <span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${nfmt(Math.abs(d))}</span> vs. ${prev}` : ''}</div></div>`;
    }).join('')}</div>`;
  }

  function populationTable(store) {
    const { vaesto, cfg } = store; const y = vaesto.latestYear, prev = String(+y - 1);
    const groups = vaesto.groups.filter(g => g.id !== 'yhteensa');
    const rows = [...cfg.municipalities, 'Koko maa'].map(n => {
      const r = vaesto.values[n][y], p = vaesto.values[n][prev];
      const ch = p ? (r.yhteensa - p.yhteensa) / p.yhteensa * 100 : null;
      return `<tr class="${n === cfg.home ? 'home' : ''}"><td>${n}</td><td data-v="${r.yhteensa}">${nfmt(r.yhteensa)}</td>
        <td data-v="${ch}" class="${ch >= 0 ? 'pos' : 'neg'}">${ch == null ? '–' : (ch >= 0 ? '+' : '') + HY.fmt(ch, null, { minDec: 1 })} %</td>
        ${groups.map(g => `<td data-v="${r[g.id]}">${nfmt(r[g.id])} (${pct(r[g.id], r.yhteensa)} %)</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="data sortable"><thead><tr><th>Alue</th><th>Väkiluku ${y}</th><th>Muutos ${prev}–${y}</th>${groups.map(g => `<th>${esc(g.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderPopulation(store, host) {
    const { vaesto, cfg } = store;
    const y = vaesto.latestYear, r = vaesto.values[cfg.home][y];
    const ys = Object.keys(vaesto.values[cfg.home]).sort(), first = ys[0], r0 = vaesto.values[cfg.home][first];
    const nat = vaesto.values['Koko maa'][y];
    host.insertAdjacentHTML('beforeend', `
      ${populationKpis(store)}
      <p class="analysis" style="margin-top:14px">${esc(cfg.homeIn)} oli vuoden ${y} lopussa <b>${nfmt(r.yhteensa)}</b> asukasta, mikä on ${HY.fmt((r.yhteensa - r0.yhteensa) / r0.yhteensa * 100, null, { minDec: 1 })} % enemmän kuin vuonna ${first}.
        0–17-vuotiaiden osuus väestöstä on ${pct(r['0-17'], r.yhteensa)} % (koko maa ${pct(nat['0-17'], nat.yhteensa)} %), 18–64-vuotiaiden ${pct(r['18-64'], r.yhteensa)} % (${pct(nat['18-64'], nat.yhteensa)} %) ja 65 vuotta täyttäneiden ${pct(r['65-'], r.yhteensa)} % (${pct(nat['65-'], nat.yhteensa)} %).</p>
      <div class="grid" style="margin-top:20px">
        <article class="card span-2"><h3>Ikärakenne seudun kunnissa ${y}</h3><div class="chart tall" id="chart-ikarakenne"></div>
          <div class="card-foot"><span class="src">Lähde: ${esc(vaesto.source)}</span>${dlButtons('chart-ikarakenne')}</div></article>
        ${photoTile('areena.jpg')}
        <article class="card span-all"><h3>Kangasalan väkiluku ${first}–${y}</h3><div class="chart" id="chart-vakiluku"></div>
          <div class="card-foot"><span class="src">Lähde: ${esc(vaesto.source)}</span>${dlButtons('chart-vakiluku')}</div></article>
        <article class="card span-all"><h3>Väestö seudun kunnissa ${y}</h3>${populationTable(store)}
          <div class="card-foot"><span class="src">Lähde: ${esc(vaesto.source)}. Taulukon voi järjestää sarakeotsikkoa napsauttamalla.</span></div></article>
      </div>`);
    const csvAge = () => ['Alue;Vuosi;' + vaesto.groups.map(g => g.label).join(';'), ...[...cfg.municipalities, 'Koko maa'].flatMap(n => Object.entries(vaesto.values[n]).filter(([yy]) => +yy >= cfg.startYear).map(([yy, v]) => [n, yy, ...vaesto.groups.map(g => v[g.id])].join(';')))].join('\n');
    const csvPop = () => ['Alue;Vuosi;Koko väestö', ...Object.entries(vaesto.values[cfg.home]).map(([yy, v]) => [cfg.home, yy, v.yhteensa].join(';'))].join('\n');
    HY.mountChart($('#chart-ikarakenne'), HY.optAgeStructure(vaesto, cfg), { title: `Ikärakenne seudun kunnissa ${y}`, filename: 'ikarakenne', csv: csvAge });
    HY.mountChart($('#chart-vakiluku'), HY.optPopulation(vaesto, cfg), { title: `Kangasalan väkiluku`, filename: 'vakiluku', csv: csvPop });
    if (store.ennuste) renderForecast(store, host);
  }

  // ---------- Väestöennuste (14wx) ----------
  function renderForecast(store, host) {
    const { vaesto, ennuste, cfg } = store;
    const rows = HY.populationRows(store, cfg.home);
    const now = rows.filter(r => !r.forecast).at(-1), end = rows.filter(r => r.forecast).at(-1);
    if (!now || !end) return;
    const groups = vaesto.groups;
    const colors = ['var(--red)', 'var(--yellow)', 'var(--navy)', 'var(--cyan)'];
    const signed = (d) => (d > 0 ? '+' : d < 0 ? '−' : '±') + nfmt(Math.abs(d));
    const kpis = groups.map((g, i) => {
      const d = end[g.id] - now[g.id];
      return `<div class="kpi" style="--c:${colors[i]}"><div class="label">${esc(g.label)}, ennuste ${end.year}</div><div class="value">${nfmt(end[g.id])}</div>
        <div class="sub">${g.id === 'yhteensa' ? 'asukasta' : pct(end[g.id], end.yhteensa) + ' % väestöstä'} · <span class="${d >= 0 ? 'up' : 'down'}">${signed(d)}</span> vs. ${now.year}</div></div>`;
    }).join('');
    const marks = [2030, 2035, 2040, end.year].filter((y, i, a) => y > now.year && y <= end.year && a.indexOf(y) === i);
    const body = [...cfg.municipalities, 'Koko maa'].map(n => {
      const rs = HY.populationRows(store, n), at = (y) => rs.find(r => r.year === y);
      const a = at(now.year), z = at(end.year), ch = (z.yhteensa - a.yhteensa) / a.yhteensa * 100;
      return `<tr class="${n === cfg.home ? 'home' : ''}"><td>${n}</td><td data-v="${a.yhteensa}">${nfmt(a.yhteensa)}</td>
        ${marks.map(y => `<td data-v="${at(y).yhteensa}">${nfmt(at(y).yhteensa)}</td>`).join('')}
        <td data-v="${ch}" class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '+' : '−'}${HY.fmt(Math.abs(ch), null, { minDec: 1 })} %</td>
        ${groups.slice(1).map(g => `<td data-v="${z[g.id]}">${nfmt(z[g.id])} (${pct(z[g.id], z.yhteensa)} %)</td>`).join('')}</tr>`;
    }).join('');
    const total = end.yhteensa - now.yhteensa;
    const change = groups.slice(1).map(g => { const d = end[g.id] - now[g.id]; return `${g.label.replace('vuotiaat', 'vuotiaiden').replace('täyttäneet', 'täyttäneiden')} määrä ${d > 0 ? 'kasvaa' : d < 0 ? 'vähenee' : 'pysyy ennallaan'}${d ? ` ${nfmt(Math.abs(d))} henkilöllä` : ''} (osuus ${pct(now[g.id], now.yhteensa)} % → ${pct(end[g.id], end.yhteensa)} %)`; }).join(', ');
    host.insertAdjacentHTML('beforeend', `
      <h3 class="sub-title">Väestöennuste ${now.year + 1}–${end.year}</h3>
      <div class="kpis">${kpis}</div>
      <p class="analysis" style="margin-top:14px">Tilastokeskuksen väestöennusteen mukaan ${esc(cfg.homeIn)} on <b>${nfmt(end.yhteensa)}</b> asukasta vuonna ${end.year}, mikä on ${nfmt(Math.abs(total))} (${HY.fmt(Math.abs(total) / now.yhteensa * 100, null, { minDec: 1 })} %) ${total >= 0 ? 'enemmän' : 'vähemmän'} kuin vuonna ${now.year}. Ennusteessa ${change}.</p>
      <div class="grid" style="margin:20px 0">
        <article class="card span-all"><h3>Kangasalan väestö ja väestöennuste ikäryhmittäin ${rows[0].year}–${end.year}</h3><div class="chart tall" id="chart-ennuste"></div>
          <div class="card-foot"><span class="src">Lähde: ${esc(vaesto.source)}, ${esc(ennuste.source)}. Vuodet ${rows[0].year}–${now.year} toteutuneita, ${now.year + 1}–${end.year} ennuste.</span>${dlButtons('chart-ennuste')}</div></article>
        <article class="card span-all"><h3>Väestöennuste seudun kunnissa</h3><div class="table-wrap"><table class="data sortable"><thead><tr><th>Alue</th><th>${now.year}</th>${marks.map(y => `<th>Ennuste ${y}</th>`).join('')}<th>Muutos ${now.year}–${end.year}</th>${groups.slice(1).map(g => `<th>${esc(g.label)} ${end.year}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
          <div class="card-foot"><span class="src">Lähde: ${esc(ennuste.source)}. Taulukon voi järjestää sarakeotsikkoa napsauttamalla.</span></div></article>
      </div>`);
    const csv = () => ['Alue;Vuosi;Tyyppi;' + groups.map(g => g.label).join(';'), ...[...cfg.municipalities, 'Koko maa'].flatMap(n => HY.populationRows(store, n).map(r => [n, r.year, r.forecast ? 'Ennuste' : 'Toteutunut', ...groups.map(g => r[g.id])].join(';')))].join('\n');
    HY.mountChart($('#chart-ennuste'), HY.optForecast(store), { title: `Kangasalan väestö ja väestöennuste ${rows[0].year}–${end.year}`, filename: 'vaestoennuste', csv });
  }

  // ---------- Alateeman yhteenvetotaulukko ----------
  function sectionTable(items, store) {
    const { cfg } = store;
    const rows = items.flatMap(it => it.variants.map(v => {
      const vi = HY.vItem(it, v), a = HY.analyse(it, v, cfg);
      const nat = a.latestYear != null ? v.series['Koko maa']?.[a.latestYear] : null;
      const ch = a.prev != null ? a.latest - a.prev : null;
      const name = `${esc(it.title)}${v.label ? ` <span class="grp">${esc(v.label)}</span>` : ''}${fallbackBadge(v)}`;
      if (v.status !== 'ok') return `<tr><td><a href="#card-${it.id}">${name}</a></td><td colspan="4">${statusBadge(v.status)}</td></tr>`;
      return `<tr><td><a href="#card-${it.id}">${name}</a></td><td data-v="${a.latest}"><b>${HY.fmt(a.latest, vi)}</b></td><td>${a.latestYear}</td>
        <td data-v="${ch ?? ''}" class="${a.status === 'good' ? 'pos' : a.status === 'bad' ? 'neg' : ''}">${ch == null ? '–' : (ch > 0 ? '+' : ch < 0 ? '−' : '±') + HY.fmt(Math.abs(ch), vi, { noUnit: true })}${a.prevYear ? ` <small>(vs. ${a.prevYear})</small>` : ''}</td>
        <td data-v="${nat ?? ''}">${HY.fmt(nat, vi)}</td></tr>`;
    })).join('');
    return `<div class="table-wrap"><table class="data sortable sec-table"><thead><tr><th>Indikaattori</th><th>${items.every(it => it.variants.every(v => v.fallback)) ? esc(cfg.fallbackRegion) : 'Kangasala'}</th><th>Vuosi</th><th>Muutos</th><th>Koko maa</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  // ---------- Indikaattorikortti ----------
  const regionCount = (v, cfg) => cfg.municipalities.filter(m => v.series[m] && Object.keys(v.series[m]).length).length;

  function cardHtml(item, store) {
    const { cfg } = store;
    const vi0 = Math.max(0, item.variants.findIndex(v => v.status === 'ok'));
    const chartId = 'chart-' + item.id;
    const variantSeg = item.variants.length > 1 ? `<div class="seg" data-role="variant">${item.variants.map((v, i) => `<button data-i="${i}" aria-pressed="${i === vi0}">${esc(v.label)}</button>`).join('')}</div>` : '';
    const viewSeg = `<div class="seg" data-role="view"><button data-v="region" aria-pressed="true">Seutuvertailu</button><button data-v="trend" aria-pressed="false">Kehitys</button></div>`;
    return `<article class="card" id="card-${item.id}">
      <h3>${esc(item.title)}</h3>
      <div class="meta-line"><span class="badge neutral" data-role="badge"></span><span data-role="fallback"></span>${item.own ? '<span class="badge own">Oma tieto</span>' : ''}</div>
      <div class="controls">${variantSeg}${viewSeg}<select class="year" data-role="year" aria-label="Vuosi"></select></div>
      <div class="chart" id="${chartId}" role="img" aria-label="${esc(item.title)}"></div>
      <div class="missing-box" data-role="missing" hidden></div>
      <p class="analysis" data-role="analysis"></p>
      <div class="card-foot"><span class="src">Lähde: ${esc(item.sourceText || item.source)}${item.updated ? ` · päivitetty ${new Date(item.updated).toLocaleDateString('fi-FI')}` : ''}<span data-role="note"></span></span>${dlButtons(chartId)}</div>
    </article>`;
  }

  function bindCard(el, item, store) {
    const { cfg } = store;
    const st = { vi: Math.max(0, item.variants.findIndex(v => v.status === 'ok')), view: null, year: null };
    const sel = el.querySelector('[data-role="year"]'), chartEl = el.querySelector('.chart'), missing = el.querySelector('[data-role="missing"]');
    const viewSeg = el.querySelector('[data-role="view"]'), dl = el.querySelector('.dl');
    const draw = () => {
      const v = item.variants[st.vi], vi = HY.vItem(item, v);
      const ok = v.status === 'ok';
      const regional = ok && !v.fallback && regionCount(v, cfg) > 1;
      const ys = HY.years(Object.fromEntries(cfg.municipalities.filter(m => v.series[m]).map(m => [m, v.series[m]])));
      const view = regional ? (st.view || 'region') : 'trend';
      viewSeg.hidden = !regional; dl.hidden = !ok;
      if (regional) {
        if (!ys.includes(st.year)) st.year = ys.at(-1);
        sel.innerHTML = ys.slice().reverse().map(y => `<option ${y === st.year ? 'selected' : ''}>${y}</option>`).join('');
      }
      sel.hidden = !(regional && view === 'region');
      viewSeg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === view));
      chartEl.hidden = !ok; missing.hidden = ok;
      const a = HY.analyse(item, v, cfg);
      if (ok) {
        const label = item.title + (v.label ? ` – ${v.label}` : '');
        const opt = view === 'region' ? HY.optRegionBar(vi, v, st.year, cfg) : HY.optTrend(vi, v, cfg);
        HY.mountChart(chartEl, opt, { title: label + (view === 'region' ? ` (${st.year})` : ''), filename: HY.slug(label).slice(0, 60), csv: () => HY.seriesCsv(item, v) });
        HY.charts.get(chartEl.id)?.chart.resize();
      } else {
        missing.innerHTML = `<strong>${HY.statusText[v.status]}</strong><span>${esc(v.note)}</span>`;
      }
      el.querySelector('[data-role="analysis"]').innerHTML = ok ? a.html : '';
      el.querySelector('[data-role="analysis"]').hidden = !ok;
      el.querySelector('[data-role="note"]').textContent = ok && v.note ? ` · ${v.note}` : '';
      el.querySelector('[data-role="fallback"]').innerHTML = ok ? fallbackBadge(v) : '';
      const b = el.querySelector('[data-role="badge"]');
      b.hidden = ok && v.fallback;
      b.className = 'badge ' + (ok ? (a.status === 'none' ? 'neutral' : a.status) : (v.status === 'tarkistettava' ? 'check' : 'missing'));
      b.textContent = ok ? HY.statusLabel[a.status] : HY.statusText[v.status];
    };
    el.querySelectorAll('[data-role="variant"] button').forEach(b => b.addEventListener('click', () => {
      st.vi = +b.dataset.i; el.querySelectorAll('[data-role="variant"] button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw();
    }));
    viewSeg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { st.view = b.dataset.v; draw(); }));
    sel.addEventListener('change', () => { st.year = +sel.value; draw(); });
    draw();
  }

  // ---------- Erityisosiot ----------
  function hyteKpis(items, store) {
    const { cfg } = store; const colors = ['var(--red)', 'var(--yellow)', 'var(--navy)', 'var(--orange)', 'var(--cyan)'];
    return `<div class="kpis five" style="margin-bottom:20px">${items.map((it, i) => {
      const v = it.variants[0], vi = HY.vItem(it, v);
      const s = v.series[cfg.home] || {}; const ys = Object.keys(s).sort(); const y = ys.at(-1), p = ys.at(-2);
      const d = p ? s[y] - s[p] : null;
      return `<div class="kpi" style="--c:${colors[i % 5]}"><div class="label">${esc(it.title)}</div><div class="value">${HY.fmt(s[y], vi)}</div>
        <div class="sub">${y || 'Tieto puuttuu'}${d != null ? ` · <span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${HY.fmt(Math.abs(d), vi, { noUnit: true })}</span> vs. ${p}` : ''}</div></div>`;
    }).join('')}</div>`;
  }

  // Prosessi-indikaattorit ryhmitellään config-indikaattorin group-kentän mukaan (Kuntajohto, Liikunta, …)
  function processSection(items, store, host, sec) {
    for (const group of [...new Set(items.map(i => i.group || sec.title))]) {
      host.insertAdjacentHTML('beforeend', `<div class="process-group"><h3 class="sub-title">${esc(group)}</h3><div></div></div>`);
      processGroup(items.filter(i => (i.group || sec.title) === group), store, host.lastElementChild.lastElementChild, { title: group, image: sec.groupImages?.[group] });
    }
  }

  function processGroup(items, store, host, sec) {
    const { cfg } = store;
    const sid = HY.slug(sec.title);
    const years = HY.years(Object.assign({}, ...items.map(it => ({ [it.id]: it.variants[0].series[cfg.home] || {} }))));
    // Oletusvuosi: viimeisin vuosi, jolta vähintään puolet indikaattoreista on julkaistu
    const covered = y => items.filter(it => it.variants[0].series[cfg.home]?.[y] != null).length;
    let year = years.slice().reverse().find(y => covered(y) >= items.length / 2) ?? years.at(-1);
    const chartId = 'chart-prosessi-' + sid;
    host.innerHTML = `<div class="grid">
      <article class="card span-2"><h3>${esc(sec.title)}: Kangasala ja seudun kunnat</h3>
        <div class="controls"><select class="year" aria-label="Vuosi">${years.slice().reverse().map(y => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
        <div class="chart" id="${chartId}" style="height:${Math.max(300, items.length * 70 + 60)}px"></div>
        <p class="analysis" data-role="analysis"></p>
        <div class="card-foot"><span class="src">Lähde: Sotkanet / THL (TEAviisari, HYTE-kerroin). Pisteet 0–100.</span>${dlButtons(chartId)}</div></article>
      ${photoTile(sec.image || 'kulttuurijahyvinvointitori-1.jpg', 'align-self:stretch')}
      <article class="card span-all"><h3>${esc(sec.title)}: pisteet kunnittain</h3><div class="table-wrap" data-role="table"></div>
        <div class="card-foot"><span class="src">Lähde: Sotkanet / THL. Järjestä taulukko napsauttamalla sarakeotsikkoa.</span></div></article></div>`;
    const draw = () => {
      HY.mountChart(host.querySelector('#' + chartId), HY.optDotPlot(items, cfg, it => it.title.length > 70 ? it.title.slice(0, 68) + '…' : it.title, year),
        { title: `HYTE-kertoimen prosessi-indikaattorit, ${sec.title} ${year}`, filename: 'hyte-prosessi-' + sid, csv: () => processCsv(items, cfg) });
      const vals = items.map(it => [it, it.variants[0].series[cfg.home]?.[year]]).filter(([, v]) => v != null);
      const full = vals.filter(([, v]) => v === 100).length;
      const zero = vals.filter(([, v]) => v === 0).map(([it]) => it.title);
      host.querySelector('[data-role="analysis"]').innerHTML = vals.length
        ? `Vuonna ${year} Kangasalalla on tieto ${vals.length}/${items.length} indikaattorista. Täydet 100 pistettä: ${full} indikaattoria.` + (zero.length ? ` 0 pistettä: ${zero.map(esc).join('; ')}.` : '')
        : `Vuodelta ${year} ei ole Kangasalan tietoa.`;
      const th = `<tr><th>Prosessi-indikaattori</th>${cfg.municipalities.map(m => `<th class="${m === cfg.home ? 'home' : ''}">${m}</th>`).join('')}</tr>`;
      const tr = items.map(it => `<tr><td style="text-align:left">${esc(it.title)}</td>${cfg.municipalities.map(m => { const v = it.variants[0].series[m]?.[year]; return `<td data-v="${v ?? ''}" class="${m === cfg.home ? 'home' : ''} ${v === 0 ? 'neg' : ''}">${v ?? '–'}</td>`; }).join('')}</tr>`).join('');
      host.querySelector('[data-role="table"]').innerHTML = `<table class="data sortable"><thead>${th}</thead><tbody>${tr}</tbody></table>`;
      bindTables(host);
    };
    host.querySelector('select').addEventListener('change', e => { year = +e.target.value; draw(); });
    draw();
  }
  const processCsv = (items, cfg) => {
    const ys = HY.years(Object.assign({}, ...items.map(it => ({ [it.id]: it.variants[0].series[cfg.home] || {} }))));
    const out = ['Indikaattori;Alue;' + ys.join(';')];
    for (const it of items) for (const m of cfg.municipalities) out.push([`"${it.title}"`, m, ...ys.map(y => it.variants[0].series[m]?.[y] ?? '')].join(';'));
    return out.join('\n');
  };

  function teaOverview(items, store, host) {
    const { cfg } = store;
    host.insertAdjacentHTML('beforeend', `<div class="grid" style="margin-bottom:20px"><article class="card span-2"><h3>TEAviisarin pisteet toimialoittain: Kangasala ja koko maa</h3>
      <div class="chart tall" id="chart-tea"></div><p class="analysis" id="tea-analysis"></p>
      <div class="card-foot"><span class="src">Lähde: THL, TEAviisari (Sotkanet). Kunkin toimialan viimeisin tiedonkeruuvuosi. Koko maan arvo näytetään, jos lähde julkaisee sen.</span>${dlButtons('chart-tea')}</div></article>
      ${photoTile('kulttuurijahyvinvointitori-2.jpg')}</div>`);
    HY.mountChart($('#chart-tea'), HY.optTea(items, cfg), { title: 'TEAviisarin pisteet toimialoittain', filename: 'teaviisari', csv: () => items.map(it => HY.seriesCsv(it, it.variants[0])).join('\n\n') });
    const better = [], worse = [], noNat = [];
    for (const it of items) {
      const s = it.variants[0].series; const y = Object.keys(s[cfg.home] || {}).sort().at(-1); const h = s[cfg.home]?.[y], n = s['Koko maa']?.[y];
      if (h == null) continue; if (n == null) { noNat.push(it.tea); continue; }
      (h >= n ? better : worse).push(`${it.tea} ${y} (${h} / ${n})`);
    }
    $('#tea-analysis').innerHTML = `Koko maan tasolla tai sen yläpuolella: <b>${better.map(esc).join(', ') || '–'}</b>. Koko maan tason alapuolella: <b>${worse.map(esc).join(', ') || '–'}</b>. Suluissa Kangasala / koko maa.` +
      (noNat.length ? ` Koko maan arvoa ei ole julkaistu: ${noNat.map(esc).join(', ')}.` : '');
  }

  // ---------- Yläluokkasivu ----------
  function summaryBox(title, sum, extra = '') {
    return `<div class="summary"><h2>${esc(title)}</h2>
      <div class="chips"><span class="chip good"><span class="sym">▲</span> Myönteinen muutos ${sum.counts.good}</span><span class="chip bad"><span class="sym">▼</span> Kielteinen muutos ${sum.counts.bad}</span><span class="chip neutral"><span class="sym">●</span> Ennallaan / ei arvotusta ${sum.counts.neutral}</span>${sum.counts.fallback ? `<span class="chip missing">${HY.genitive(HY.store.cfg.fallbackRegion)} tieto ${sum.counts.fallback}</span>` : ''}${sum.counts.none ? `<span class="chip missing">Tieto puuttuu / tarkistettava ${sum.counts.none}</span>` : ''}</div>
      <p>${sum.goods.length ? `<b>Myönteinen muutos edelliseen tietovuoteen:</b> ${sum.goods.slice(0, 5).map(esc).join('; ')}${sum.goods.length > 5 ? ' ym.' : '.'} ` : ''}
      ${sum.bads.length ? `<b>Kielteinen muutos edelliseen tietovuoteen:</b> ${sum.bads.slice(0, 5).map(esc).join('; ')}${sum.bads.length > 5 ? ' ym.' : '.'}` : ''}
      ${!sum.goods.length && !sum.bads.length ? 'Arvotettavissa indikaattoreissa ei ole muutosta edelliseen tietovuoteen tai aikasarjaa ei vielä ole.' : ''}</p>
      <p class="notice">Muutos lasketaan Kangasalan viimeisimmästä ja sitä edeltävästä tietovuodesta. Muutoksen suunta kertoo vain arvon muutoksesta, ei sen syistä. Vertailukunnat: ${esc(HY.store.cfg.municipalities.filter(m => m !== HY.store.cfg.home).join(', '))}.${extra}</p></div>`;
  }

  function renderCategory(store, catId) {
    const { cfg, items } = store;
    const cat = cfg.categories.find(c => c.id === catId || c.aliases?.includes(catId)) || cfg.categories[0]; // aliases = vanhat osoitteet
    document.title = `${cat.title} – Kangasalan hyvinvointityön indikaattorit`;
    renderChrome(store, cat.id);
    $('#page-head').innerHTML = `<div class="hero-img" style="background-image:url('assets/img/${cat.image}')"></div>
      <div class="wrap"><div class="eyebrow">Hyvinvointityön indikaattorit</div><h1>${esc(cat.title)}</h1><p>${esc(cat.intro)}</p>
      <nav class="sec-links" aria-label="Alateemat">${cat.sections.map(s => `<a href="#sec-${HY.slug(s.title)}">${esc(s.title)}</a>`).join('')}</nav></div>`;
    const root = $('#content'); root.innerHTML = '';
    HY.charts.forEach(r => r.chart.dispose()); HY.charts.clear();

    const catItems = items.filter(i => i.category === cat.id);
    root.insertAdjacentHTML('beforeend', summaryBox(`Yhteenveto: ${cat.short || cat.title}`, HY.summarise(catItems, cfg)));

    const photos = [...cat.photos];
    for (const sec of cat.sections) {
      const sid = HY.slug(sec.title);
      const secItems = catItems.filter(i => i.section === sec.title);
      const n = secItems.length + (sec.type === 'population' ? (store.ennuste ? 3 : 2) : 0);
      root.insertAdjacentHTML('beforeend', `<section class="section" id="sec-${sid}"><h2 class="section-title">${esc(sec.title)}<small>${n} indikaattoria${secItems.some(i => i.own) ? ' · sisältää kaupungin omia tietoja' : ''}</small></h2><div class="host"></div></section>`);
      const host = $(`#sec-${sid} .host`);
      if (sec.type === 'process') { processSection(secItems, store, host, sec); continue; }
      if (sec.type === 'population') renderPopulation(store, host);
      if (sec.type === 'tea') teaOverview(secItems, store, host);
      let pre = '';
      if (sec.type === 'kpi') pre = hyteKpis(secItems, store);
      pre += `<details class="sec-summary" ${secItems.length > 1 && window.matchMedia('(min-width: 760px)').matches ? 'open' : ''}><summary>Alateeman tulokset taulukkona</summary>${sectionTable(secItems, store)}</details>`;
      const cards = secItems.map(it => cardHtml(it, store));
      // Valokuva korttien väliin, jotta sivu ei ole pelkkiä kaavioita
      if (photos.length && cards.length >= 2) cards.splice(2, 0, photoTile(photos.shift()));
      host.insertAdjacentHTML('beforeend', pre + `<div class="grid" style="margin-top:18px">${cards.join('')}</div>`);
      secItems.forEach(it => bindCard($(`#card-${CSS.escape(it.id)}`), it, store));
    }
    bindTables(root);
  }

  // ---------- Etusivu ----------
  function qualityList(store) {
    const { cfg, items } = store;
    const rows = items.flatMap(it => it.variants.filter(v => v.status !== 'ok').map(v => ({ it, v })));
    const seen = new Set();
    const fb = [...new Set(items.flatMap(it => it.variants.filter(v => v.status === 'ok' && v.fallback).map(v => `${it.title}${v.label ? ` (${v.label})` : ''}`)))];
    const fbHtml = fb.length ? `<p class="notice">${HY.genitive(cfg.fallbackRegion)} tieto näytetään, koska Kangasalan tietoa ei ole: ${fb.map(esc).join('; ')}.</p>` : '';
    const li = rows.filter(({ it, v }) => { const k = it.title + v.label; if (seen.has(k)) return false; seen.add(k); return true; })
      .map(({ it, v }) => `<li>${statusBadge(v.status)} <a href="indikaattorit.html#${it.category}"><b>${esc(it.title)}</b>${v.label ? ` (${esc(v.label)})` : ''}</a><br><span class="notice">${esc(it.sourceText || it.source)}: ${esc(v.note)}</span></li>`).join('');
    const unused = store.unusedExcel.length ? `<p class="notice">Excelissä on ${store.unusedExcel.length} Alakategoriaa, joita Word-luokittelun indikaattorit eivät käytä, joten niitä ei näytetä: ${store.unusedExcel.map(esc).join('; ')}.</p>` : '';
    return `<section class="section" id="tietojen-tila"><h2 class="section-title">Tietojen tila<small>${fb.length} Pirkanmaan tiedolla korvattua, ${seen.size} puuttuvaa tai tarkistettavaa indikaattoria tai kohderyhmää</small></h2>
      <p>Aikasarjat näytetään vuodesta ${cfg.startYear} alkaen. Jos Kangasalan tietoa ei ole saatavilla, näytetään ${HY.genitive(cfg.fallbackRegion)} tieto, ja se on merkitty näkyviin. Jos sitäkään ei ole, indikaattori on merkitty puuttuvaksi tai tarkistettavaksi. Tietoja ei arvioida.</p>
      <details class="sec-summary"><summary>Näytä puuttuvat ja tarkistettavat tiedot</summary><ul class="quality">${li}</ul>${fbHtml}${unused}</details></section>`;
  }

  function renderHome(store) {
    const { cfg, items } = store;
    renderChrome(store, 'home');
    const count = (id) => items.filter(i => i.category === id).length + (cfg.categories.find(c => c.id === id).sections.some(s => s.type === 'population') ? (store.ennuste ? 3 : 2) : 0);
    const all = HY.summarise(items.filter(i => i.sectionType !== 'process' && i.sectionType !== 'kpi'), cfg);
    $('#content').innerHTML = `
      <section class="section split">
        <div><h2 class="section-title">Hyvinvointityön seuranta</h2>
          <p class="lead">Indikaattorit ovat osa Kangasalan kaupungin lakisääteistä hyvinvoinnin ja terveyden edistämisen raportointia. Tietoa hyödynnetään kaupungin hyvinvointityön suunnittelussa, seurannassa ja arvioinnissa.</p>
          <p>Tuloksia voi tarkastella eri vuosilta ja soveltuvin osin verrata Kangasalan tilannetta Tampereen kaupunkiseudun muihin kuntiin: ${esc(cfg.municipalities.filter(m => m !== cfg.home).join(', '))}.</p>
          <div class="chips" style="margin-top:12px"><span class="chip good"><span class="sym">▲</span> Myönteinen muutos ${all.counts.good}</span><span class="chip bad"><span class="sym">▼</span> Kielteinen muutos ${all.counts.bad}</span><span class="chip neutral"><span class="sym">●</span> Ennallaan / ei arvotusta ${all.counts.neutral}</span></div>
          <p class="notice">Muutos edelliseen tietovuoteen kaikissa indikaattoreissa ja kohderyhmissä.</p></div>
        <div><h2 class="section-title">Väestö ${store.vaesto.latestYear}<small>Tilastokeskus, 11re</small></h2>${populationKpis(store)}</div>
      </section>
      <section class="section"><h2 class="section-title">Indikaattorit yläluokittain</h2>
        <div class="cat-grid">${cfg.categories.map(c => `<a class="cat-card" href="indikaattorit.html#${c.id}"><img src="assets/img/${c.image}" alt="" loading="lazy">
          <span class="count">${count(c.id)} indikaattoria</span><div class="inner"><h3>${esc(c.title)}</h3><p>${esc(c.intro)}</p></div></a>`).join('')}</div></section>
      <section class="section split">
        <img src="assets/img/harjufest.jpg" alt="" loading="lazy" style="max-height:440px;object-fit:cover;width:100%">
        <div><h2 class="section-title">Lataa aineisto</h2><p>Voit ladata palvelun materiaalin PowerPoint-esityksenä, jossa on kaaviot ja yhteenvedot yläluokittain ja alateemoittain. Kaikki indikaattoritulokset saat Excel-tiedostona, jossa on indikaattorin nimi, arvo, yksikkö, vuosi, alue ja tietolähde.</p>
          <div class="chips"><button class="btn btn-primary" data-export2="pptx">${icon('pptx')}Lataa PPTX</button><button class="btn btn-ghost" data-export2="xlsx">${icon('xlsx')}Lataa XLSX</button></div></div>
      </section>
      ${qualityList(store)}`;
    document.querySelectorAll('[data-export2]').forEach(b => b.addEventListener('click', () => document.querySelector(`[data-export="${b.dataset.export2}"]`).click()));
  }

  // Taulukoiden järjestäminen
  function bindTables(root) {
    root.querySelectorAll('table.sortable').forEach(t => {
      if (t.dataset.bound) return; t.dataset.bound = 1;
      t.querySelectorAll('th').forEach((th, ci) => th.addEventListener('click', () => {
        const asc = !th.classList.contains('sorted-asc');
        t.querySelectorAll('th').forEach(x => x.classList.remove('sorted-asc', 'sorted-desc')); th.classList.add(asc ? 'sorted-asc' : 'sorted-desc');
        const rows = [...t.tBodies[0].rows];
        const key = r => { const c = r.cells[ci]; if (!c) return ''; const v = c.dataset.v; return v !== undefined && v !== '' && !isNaN(+v) ? +v : c.textContent.trim(); };
        rows.sort((a, b) => { const x = key(a), y = key(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fi')) * (asc ? 1 : -1); });
        rows.forEach(r => t.tBodies[0].appendChild(r));
      }));
    });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dl]'); if (b) HY.exportChart(b.dataset.dl, b.dataset.type);
    // Sivun sisäiset linkit (alateemat, kortit) vierittävät, eivätkä vaihda yläluokan osoitetta
    const a = e.target.closest('a[href^="#sec-"], a[href^="#card-"]');
    if (a) { e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  HY.start = async function (page) {
    try {
      const store = await HY.load();
      if (page === 'home') renderHome(store);
      else {
        const go = () => { renderCategory(store, location.hash.slice(1) || store.cfg.categories[0].id); window.scrollTo({ top: 0 }); };
        window.addEventListener('hashchange', go); go();
      }
    } catch (e) {
      console.error(e);
      document.querySelector('#content').innerHTML = `<p class="loading">Tietojen lataus epäonnistui: ${esc(e.message)}</p>`;
    }
  };
})(window.HY);
