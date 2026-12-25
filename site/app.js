/* Test Cricket Atlas — Application Controller (Strict CSP, Zero Inline Handlers) */
(() => {
  'use strict';

  const C = window.TCA;
  const $ = (s) => document.querySelector(s);

  // Conditional ← FrontDoor link ONLY on Tailnet or localhost (hidden on public GitHub Pages)
  const fdLink = $('#frontdoor-link');
  if (fdLink) {
    const h = window.location.hostname;
    if (h.startsWith('100.') || h === 'localhost' || h === '127.0.0.1') {
      fdLink.hidden = false;
    }
  }

  // App State
  const state = {
    activeTab: 'series',
    seriesCatalog: [],
    filteredSeries: [],
    testsCatalog: [],
    seriesCache: new Map(),
    testCache: new Map(),
    testSet: 'classics', // the list in the match rail: 'classics', 'tier2', 'library' or a series id

    // Series Player
    curSeriesMeta: null,
    curSeries: null,
    sTime: 0,
    sPlay: true,
    sDirty: true,
    sKeyOn: false,
    sRevealMotif: false,
    sSnd: false,

    // Test Player
    curTestMeta: null,
    curTest: null,
    tTime: 0,
    tPlay: true,
    tDirty: true,
    tKeyOn: false,
    tSnd: false,
    tDrag: null,
    tHi: 0,
    pick: null, // on a pulse Test: {p, v} or {a, z}
    pickTab: 'players',
    speed: 1,
    seriesReq: 0,
    testReq: 0,

    // Shared AudioContext
    ac: null,
    src: null,
    lastFrame: 0
  };

  // DOM References
  const sCanvas = $('#series-canvas');
  const sCtx = sCanvas.getContext('2d');
  const sSeek = $('#series-seek');
  const sPP = $('#series-pp');
  const sSndBtn = $('#series-snd');
  const sKeyBtn = $('#series-key');
  const sLoading = $('#series-loading');
  const sTip = $('#series-tip');

  const tCanvas = $('#test-canvas');
  const tCtx = tCanvas.getContext('2d');
  const tSeek = $('#test-seek');
  const tPP = $('#test-pp');
  const tSndBtn = $('#test-snd');
  const tKeyBtn = $('#test-keyb');
  const tTip = $('#test-tip');
  const tInspector = $('#test-inspector');
  const tHint = $('#test-hint');
  const tLoading = $('#test-loading');

  // Audio helpers
  function stopAudio() {
    if (state.src) {
      try {
        state.src.stop();
      } catch (_) {}
      state.src = null;
    }
  }

  function syncAudio(M, enabled, playing, timeSec) {
    stopAudio();
    if (M && M.pulse) return; // its sounds are made ball by ball, in tick()
    if (!enabled || !playing || !M || !state.ac) return;
    if (!M._audioBuf || M._audioSpeed !== state.speed) {
      const s = C.synthAudio(M, undefined, state.speed);
      M._audioSpeed = state.speed;
      M._audioBuf = state.ac.createBuffer(2, s.L.length, s.sr);
      M._audioBuf.copyToChannel(s.L, 0);
      M._audioBuf.copyToChannel(s.R, 1);
    }
    const src = state.ac.createBufferSource();
    src.buffer = M._audioBuf;
    src.connect(state.ac.destination);
    src.start(0, Math.max(0, Math.min(timeSec / state.speed, M._audioBuf.duration - 0.05)));
    state.src = src;
  }

  function ensureAudioContext() {
    if (!state.ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.ac = new AC();
    }
    if (state.ac && state.ac.state === 'suspended') {
      state.ac.resume().catch(() => {});
    }
  }

  // Canvas high-DPI sizing
  function fitCanvas(canvas, logicalH) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const cssW = Math.max(280, Math.floor(rect.width || 720));
    const ch = logicalH || C.PH;
    const cssH = Math.round((cssW * ch) / C.PW);
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const backW = Math.max(C.PW, Math.round(cssW * dpr));
    const backH = Math.round((backW * ch) / C.PW);
    if (canvas.width !== backW || canvas.height !== backH) {
      canvas.width = backW;
      canvas.height = backH;
    }
    canvas.style.height = cssH + 'px';
  }

  const sZoom = C.makeZoom(sCanvas, 'series', () => (state.sKeyOn || !state.curSeries ? C.KEY_H : state.curSeries.CH), () => {
    state.sDirty = true;
    sTip.hidden = true;
  }, () => false, () => (state.sKeyOn || !state.curSeries ? [] : state.curSeries.tests.flatMap((q) => q.inn.map((i) => i.y))));
  const testH = () => (isPulse() ? C.pulse.H : state.tKeyOn ? C.KEY_H : C.PH);
  const tZoom = C.makeZoom(tCanvas, 'test', testH, () => {
    state.tDirty = true;
    tTip.hidden = true;
  }, () => Boolean(state.tDrag), () => {
    const M = state.curTest;
    if (!M) return [];
    if (M.pulse) return C.pulse.rows(M, state.tTime);
    if (state.tKeyOn) return [];
    const card = inTestCard();
    return Array.from({ length: M.days.length }, (_, d) => (card ? M.C.y0 + d * M.C.rh + M.C.topOff : C.yF(M, d, M.hasWall ? C.ease((state.tTime - M.sq) / 1.1) : 0)));
  });

  function isPulse() {
    return Boolean(state.curTest && state.curTest.pulse);
  }

  // Beside the picture on a wide screen; under it, always in reach, on a phone or tablet
  const oneColumn = window.matchMedia('(max-width: 1060px)');
  function placePlayers() {
    ['series', 'test'].forEach((p) => {
      const box = $(`#${p}-player`);
      if (oneColumn.matches) $(`#${p}-stage`).append(box);
      else $(`#panel-${p === 'test' ? 'tests' : p} .transport-box`).prepend(box);
    });
  }
  oneColumn.addEventListener('change', placePlayers);
  placePlayers();

  function placeTip(tip, stage, r, x, y) {
    tip.hidden = false;
    const st = stage.getBoundingClientRect();
    const w = tip.offsetWidth || 220;
    const left = C.clamp(r.left - st.left + x - w / 2, 8, st.width - w - 8);
    const top = Math.min(r.top - st.top + y + 14, st.height - (tip.offsetHeight || 70) - 8);
    tip.style.left = left + 'px';
    tip.style.top = Math.max(8, top) + 'px';
  }

  // Initials used on the strip, spelt out
  function renderBowlers(el, M) {
    const E = C.escHtml;
    const lists = (M && M.bowlers) || [];
    const rec = M && M.source !== 'cricsheet';
    let h = '';
    lists.forEach((L, sd) => {
      if (!L.length) return;
      h += `<h3>${E(M.teams[sd])} bowlers</h3>`;
      h += L.map((w) => `<span><b class="is-${w[2]}" title="${w[2]}">${E(w[1])}</b> ${E(w[0])}</span>`).join('');
    });
    if (rec) h += '<p>For scorecard Tests the order of bowlers is not known, so only documented overs are named.</p>';
    el.innerHTML = h;
  }

  // Tabs
  function switchTab(tab, autoload = true) {
    if (!['series', 'tests', 'archive'].includes(tab)) return;
    stopAudio();
    state.activeTab = tab;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const on = btn.dataset.tab === tab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    $('#panel-series').hidden = tab !== 'series';
    $('#panel-tests').hidden = tab !== 'tests';
    $('#panel-archive').hidden = tab !== 'archive';

    if (tab === 'series') {
      if (state.curSeries) {
        fitCanvas(sCanvas, state.sKeyOn ? C.KEY_H : state.curSeries.CH);
        state.sDirty = true;
      }
    } else if (tab === 'tests') {
      if (!autoload) return;
      if (!state.curTest && state.testsCatalog.length) {
        loadTest(state.testsCatalog[0].id, false);
      } else if (state.curTest) {
        fitCanvas(tCanvas, testH());
        state.tDirty = true;
      }
    }
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
      const at = { series: state.curSeriesMeta && '#series/' + state.curSeriesMeta.id, tests: state.curTestMeta && '#test/' + state.curTestMeta.id, archive: '#archive' }[btn.dataset.tab];
      if (at) window.history.replaceState(null, '', at);
    });
  });

  // ==================== FROM A SERIES TO ONE MATCH, AND BACK ====================

  const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

  // The series a match belongs to, and which Test it is
  function homeOf(id) {
    for (const s of state.seriesCatalog) {
      const k = (s.matches || []).findIndex((m) => m.id === id);
      if (k >= 0) return { s, k, m: s.matches[k] };
    }
    return null;
  }
  function findTest(id) {
    const own = state.testsCatalog.find((t) => t.id === id);
    if (own) return own;
    // A Test of the local library (main/web/lab/library, not on the public site)
    if (/^library\/[a-z0-9-]+$/.test(id || '')) return { id, file: `lab/${id}.json`, label: '', source: 'cricsheet', category: 'more-test' };
    const h = id && homeOf(id);
    return h && { id, file: `data/tests/${id}.json`, label: `${h.m.city} ${h.m.year}`, teams: h.s.teams, codes: h.s.codes, source: 'cricsheet', category: 'series-test' };
  }
  // The matches of the catalogue that a list shows, or nothing when the list is a series
  const ownTests = (set) => (set === 'classics' || set === 'tier2' ? state.testsCatalog.filter((t) => (t.tier === 2) === (set === 'tier2')) : null);
  function setHas(set, id) {
    if (set === 'library') return id.startsWith('library/');
    const own = ownTests(set);
    if (own) return own.some((t) => t.id === id);
    const h = homeOf(id);
    return Boolean(h) && h.s.id === set;
  }
  const setFor = (id) => ['library', 'classics', 'tier2'].find((q) => setHas(q, id)) || homeOf(id).s.id;

  // A step the browser's Back button can undo
  function step(hash) {
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    window.scrollTo(0, 0);
  }
  function openMatch(id, card = false) {
    const h = homeOf(id);
    if (h) state.testSet = h.s.id;
    step('#test/' + id);
    switchTab('tests', false);
    return loadTest(id, card);
  }
  function openSeries(id) {
    step('#series/' + id);
    const same = state.curSeries && state.curSeriesMeta.id === id;
    switchTab('series');
    if (!same) loadSeries(id, true);
  }
  async function route() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#test/')) {
      const id = findTest(hash.slice(6)) ? hash.slice(6) : state.testsCatalog[0].id;
      const same = state.curTest && state.curTestMeta.id === id;
      switchTab('tests', false);
      if (same) switchTab('tests');
      else await loadTest(id);
    } else if (hash === '#archive') switchTab('archive');
    else {
      const id = (state.seriesCatalog.find((s) => '#series/' + s.id === hash) || state.seriesCatalog[0]).id;
      const same = state.curSeries && state.curSeriesMeta.id === id;
      switchTab('series');
      if (!same) await loadSeries(id, false);
    }
  }
  window.addEventListener('popstate', route);

  // Provenance badge helper
  function setSourceBadge(el, source) {
    if (!el) return;
    if (source === 'cricsheet') {
      el.textContent = 'Cricsheet Ball-by-Ball';
      el.className = 'source-badge is-cricsheet';
    } else if (source === 'mixed') {
      el.textContent = 'Cricsheet + Scorecard';
      el.className = 'source-badge is-mixed';
    } else {
      el.textContent = 'Scorecard-Reconstructed';
      el.className = 'source-badge is-reconstructed';
    }
  }

  // ==================== SERIES TAB ====================

  function populateTeamFilter() {
    const sel = $('#filter-team');
    const teams = new Set();
    state.seriesCatalog.forEach((s) => (s.teams || []).forEach((t) => teams.add(t)));
    [...teams].sort().forEach((team) => {
      const opt = document.createElement('option');
      opt.value = team;
      opt.textContent = team;
      sel.appendChild(opt);
    });
  }

  function applySeriesFilters() {
    const team = $('#filter-team').value;
    const decade = $('#filter-decade').value;
    const result = $('#filter-result').value;

    state.filteredSeries = state.seriesCatalog.filter((s) => {
      if (team !== 'all' && !(s.teams || []).includes(team)) return false;
      if (decade !== 'all' && s.decade !== decade) return false;
      if (result !== 'all' && s.resultType !== result) return false;
      return true;
    });

    $('#filter-count').textContent = `${state.filteredSeries.length} of ${state.seriesCatalog.length} series`;
    renderTimelineRail();

    if (state.filteredSeries.length > 0) {
      const stillIn = state.curSeriesMeta && state.filteredSeries.some((s) => s.id === state.curSeriesMeta.id);
      if (!stillIn) {
        loadSeries(state.filteredSeries[0].id);
      } else {
        updateSeriesNavButtons();
      }
    } else {
      updateSeriesNavButtons();
    }
  }

  function renderTimelineRail() {
    const rail = $('#timeline-rail');
    rail.innerHTML = '';
    if (!state.filteredSeries.length) {
      const msg = document.createElement('span');
      msg.className = 'selector-sub';
      msg.textContent = 'No series match the active filters.';
      rail.appendChild(msg);
      return;
    }

    state.filteredSeries.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tl-pill' + (state.curSeriesMeta && state.curSeriesMeta.id === s.id ? ' is-active' : '');
      btn.dataset.id = s.id;
      btn.title = `${s.label} — ${s.result}`;

      const top = document.createElement('span');
      top.className = 'tl-top';
      top.textContent = `#${String(s.order).padStart(2, '0')} · ${s.year}`;

      const match = document.createElement('span');
      match.className = 'tl-match';
      const c0 = (s.codes && s.codes[0]) || C.code(s.teams[0]);
      const c1 = (s.codes && s.codes[1]) || C.code(s.teams[1]);
      match.textContent = `${c0} v ${c1}`;

      const dots = document.createElement('span');
      dots.className = 'tl-dots';
      (s.testResults || []).forEach((r) => {
        const dot = document.createElement('span');
        dot.className = 'tl-dot';
        dot.style.background = r === 0 ? s.col[0] : r === 1 ? s.col[1] : r === -2 ? C.RED : '#A8A398';
        dots.appendChild(dot);
      });

      btn.append(top, match, dots);
      btn.addEventListener('click', () => loadSeries(s.id));
      rail.appendChild(btn);
    });
  }

  function updateSeriesNavButtons() {
    const list = state.filteredSeries.length ? state.filteredSeries : state.seriesCatalog;
    const idx = state.curSeriesMeta ? list.findIndex((s) => s.id === state.curSeriesMeta.id) : -1;
    $('#series-prev').disabled = idx <= 0;
    $('#series-next').disabled = idx < 0 || idx >= list.length - 1;
    if (state.curSeriesMeta) {
      $('#series-index-badge').textContent = `#${String(state.curSeriesMeta.order).padStart(2, '0')} / ${state.seriesCatalog.length}`;
    }
    document.querySelectorAll('.tl-pill').forEach((el) => {
      const active = state.curSeriesMeta && el.dataset.id === state.curSeriesMeta.id;
      el.classList.toggle('is-active', active);
      if (active) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  }

  function setMotifOpen(open) {
    state.sRevealMotif = open;
    $('#motif-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    $('#motif-content').hidden = !open;
    state.sDirty = true;
  }

  function renderSeriesMeta(meta, data) {
    $('#series-title').textContent = meta.label;
    $('#series-subtitle').textContent = `${meta.event} · ${meta.place} · ${meta.date}`;
    $('#series-score-pill').textContent = meta.result;
    setSourceBadge($('#series-source-badge'), meta.source);
    $('#series-tagline').textContent = meta.tagline || '';
    $('#series-source-note').textContent = (data && data.sourceNote) || meta.sourceNote || '';

    // Per-Test summary rows
    const listEl = $('#series-tests-summary');
    listEl.innerHTML = '';
    ((data && data.tests) || []).forEach((q, idx) => {
      const open = q.open;
      const row = document.createElement(open ? 'button' : 'div');
      row.className = 'mini-test-row';
      if (open) {
        row.type = 'button';
        row.title = `Open the ${q.city} Test`;
        row.addEventListener('click', () => openMatch(open));
      } else row.title = 'Only the scorecard survives, so there is no ball-by-ball film';
      const left = document.createElement('span');
      left.className = 'mini-test-city';
      left.textContent = `${idx + 1}. ${q.city}`;
      const right = document.createElement('span');
      right.className = 'mini-test-res';
      right.textContent = (q.res || (q.w === -1 ? 'Drawn' : 'Tied')) + (open ? ' ›' : '');
      if (q.w === 0) right.style.color = data.txt[0];
      else if (q.w === 1) right.style.color = data.txt[1];
      else if (q.w === -2) right.style.color = C.RED;
      else right.style.color = '#63605B';
      row.append(left, right);
      listEl.appendChild(row);
    });

    // Keen-Eye Motif spoiler content (always starts collapsed on new series)
    setMotifOpen(false);
    const motif = (data && data.motif) || meta.motif || {};
    $('#motif-label').textContent = motif.label || 'Signature motif';
    $('#motif-clue').textContent = motif.clue || '';
    $('#motif-reveal').textContent = motif.revealText || '';
  }

  function setSeriesPlaying(p) {
    state.sPlay = p;
    if (p) sTip.hidden = true;
    sPP.textContent = p ? 'Pause' : state.curSeries && state.sTime >= state.curSeries.dur - 0.05 ? 'Again' : 'Play';
    state.sDirty = true;
    syncAudio(state.curSeries, state.sSnd, state.sPlay && !state.sKeyOn, state.sTime);
  }

  function setSeriesKey(v) {
    state.sKeyOn = v;
    if (v) setSeriesPlaying(false);
    sKeyBtn.textContent = v ? 'Close Key' : 'How to Read';
    sKeyBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
    if (state.curSeries) fitCanvas(sCanvas, v ? C.KEY_H : state.curSeries.CH);
    sZoom.reset();
    state.sDirty = true;
  }

  async function loadSeries(id, jumpToFinal = false) {
    const meta = state.seriesCatalog.find((s) => s.id === id);
    if (!meta) return;
    stopAudio();
    const req = ++state.seriesReq; // only the latest request may draw
    state.curSeriesMeta = meta;
    updateSeriesNavButtons();
    sLoading.hidden = false;

    try {
      let data = state.seriesCache.get(id);
      if (!data) {
        const res = await fetch(meta.file);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
        C.prepSeries(data);
        data.tests.forEach((q, k) => { q.open = (meta.matches[k] || {}).id; });
        state.seriesCache.set(id, data);
      }
      if (req !== state.seriesReq) return;
      state.curSeries = data;
      state.sKeyOn = false;
      sKeyBtn.textContent = 'How to Read';
      sKeyBtn.setAttribute('aria-pressed', 'false');

      renderSeriesMeta(meta, data);
      sSeek.max = String(data.dur);
      fitCanvas(sCanvas, data.CH);
      sZoom.reset();
      renderBowlers($('#series-bowlers'), data);

      if (jumpToFinal) {
        state.sTime = data.dur - 0.02;
        setSeriesPlaying(false);
      } else {
        state.sTime = 0;
        setSeriesPlaying(true);
      }
      sSeek.value = String(state.sTime);
      state.sDirty = true;
      if (state.activeTab === 'series') window.history.replaceState(null, '', '#series/' + id);
    } catch (err) {
      $('#series-title').textContent = 'Unable to load series';
      $('#series-tagline').textContent = String(err.message || err);
    } finally {
      sLoading.hidden = true;
    }
  }

  // Series controls
  $('#filter-team').addEventListener('change', applySeriesFilters);
  $('#filter-decade').addEventListener('change', applySeriesFilters);
  $('#filter-result').addEventListener('change', applySeriesFilters);
  $('#filter-reset').addEventListener('click', () => {
    $('#filter-team').value = 'all';
    $('#filter-decade').value = 'all';
    $('#filter-result').value = 'all';
    applySeriesFilters();
  });

  $('#series-prev').addEventListener('click', () => {
    const list = state.filteredSeries.length ? state.filteredSeries : state.seriesCatalog;
    const idx = state.curSeriesMeta ? list.findIndex((s) => s.id === state.curSeriesMeta.id) : -1;
    if (idx > 0) loadSeries(list[idx - 1].id);
  });

  $('#series-next').addEventListener('click', () => {
    const list = state.filteredSeries.length ? state.filteredSeries : state.seriesCatalog;
    const idx = state.curSeriesMeta ? list.findIndex((s) => s.id === state.curSeriesMeta.id) : -1;
    if (idx >= 0 && idx < list.length - 1) loadSeries(list[idx + 1].id);
  });

  sPP.addEventListener('click', () => {
    if (!state.curSeries) return;
    if (state.sKeyOn) setSeriesKey(false);
    if (!state.sPlay && state.sTime >= state.curSeries.dur - 0.05) state.sTime = 0;
    setSeriesPlaying(!state.sPlay);
  });

  $('#series-restart').addEventListener('click', () => {
    if (!state.curSeries) return;
    if (state.sKeyOn) setSeriesKey(false);
    state.sTime = 0;
    sSeek.value = '0';
    setSeriesPlaying(true);
  });

  $('#series-final').addEventListener('click', () => {
    if (!state.curSeries) return;
    if (state.sKeyOn) setSeriesKey(false);
    state.sTime = state.curSeries.dur - 0.02;
    sSeek.value = String(state.sTime);
    setSeriesPlaying(false);
  });

  sSeek.addEventListener('input', () => {
    if (!state.curSeries) return;
    if (state.sKeyOn) setSeriesKey(false);
    state.sTime = C.clamp(+sSeek.value, 0, state.curSeries.dur - 0.01);
    state.sDirty = true;
    syncAudio(state.curSeries, state.sSnd, state.sPlay, state.sTime);
  });

  sSndBtn.addEventListener('click', () => {
    state.sSnd = !state.sSnd;
    sSndBtn.textContent = state.sSnd ? 'Sound On' : 'Sound Off';
    sSndBtn.setAttribute('aria-pressed', state.sSnd ? 'true' : 'false');
    if (state.sSnd) ensureAudioContext();
    syncAudio(state.curSeries, state.sSnd, state.sPlay && !state.sKeyOn, state.sTime);
  });

  sKeyBtn.addEventListener('click', () => setSeriesKey(!state.sKeyOn));

  // Playback speed, shared by both players
  const SPEEDS = [1, 2, 4, 0.5];
  const speedBtns = [$('#series-speed'), $('#test-speed')];
  speedBtns.forEach((btn) => btn.addEventListener('click', () => {
    state.speed = SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length];
    const s = (state.speed === 0.5 ? '½' : state.speed) + '×';
    speedBtns.forEach((q) => {
      q.textContent = s;
      q.setAttribute('aria-label', `Playback speed: ${s}. Tap to change`);
    });
    if (state.activeTab === 'tests') syncAudio(state.curTest, state.tSnd, state.tPlay && !state.tKeyOn, state.tTime);
    else syncAudio(state.curSeries, state.sSnd, state.sPlay && !state.sKeyOn, state.sTime);
  }));

  sCanvas.addEventListener('click', (e) => {
    if (state.sKeyOn) {
      setSeriesKey(false);
      return;
    }
    const head = headingAt(e);
    if (head) return openMatch(head.open);
    // Zoomed in, a tap that misses an over should not restart the film
    if (!showSeriesTip(e) && sZoom.view.s === 1) sPP.click();
  });

  // The heading of a Test in the series picture opens that match
  function headingAt(e) {
    const M = state.curSeries;
    if (!M || state.sKeyOn) return null;
    const [, y] = sZoom.toLogical(e.clientX, e.clientY);
    return M.tests.find((q) => q.open && state.sTime > q.t && y > q.y - 14 && y < q.y + 32) || null;
  }

  // Tap an over (or hover while paused): who bowled it, ball age, run rate
  function showSeriesTip(e) {
    const M = state.curSeries;
    sTip.hidden = true;
    if (!M || state.sKeyOn) return false;
    const [x, y, r] = sZoom.toLogical(e.clientX, e.clientY);
    let hit = null;
    M.tests.forEach((q) =>
      q.inn.forEach((i, n) => {
        const k = Math.floor((x - M.sx) / M.tw);
        const shown = i.t1 > i.t0 ? ((state.sTime - i.t0) / (i.t1 - i.t0)) * i.o.length : 0;
        if (y > i.y - 34 && y < i.y + 40 && k >= 0 && k < i.o.length && k < shown) hit = { q, i, n, k };
      })
    );
    if (!hit) return false;
    if (state.sPlay) setSeriesPlaying(false);
    const { q, i, n, k } = hit;
    const E = C.escHtml;
    const o = i.o[k];
    const runs = o.r ? `${o.r} run${o.r > 1 ? 's' : ''}` : 'no run';
    const first = i.B.inn.rec
      ? 'Runs in this over are not recorded'
      : runs + (o.k ? `, ${o.k} wicket${o.k > 1 ? 's' : ''}` : '');
    sTip.innerHTML = `<b>${first}</b><br>${E(q.city)}, ${E(M.teams[i.sd])} (innings ${n + 1}), over ${k + 1}<br>${C.bowl.describe(i.B, k).join('<br>')}`;
    placeTip(sTip, $('#series-stage'), r, ...sZoom.toScreen(M.sx + (k + 0.5) * M.tw, i.y + 38, r));
    return true;
  }

  sCanvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    sCanvas.classList.toggle('is-link', Boolean(headingAt(e)));
    if (!state.sPlay) showSeriesTip(e);
  });
  sCanvas.addEventListener('pointerleave', () => { sTip.hidden = true; });

  $('#motif-toggle').addEventListener('click', () => {
    setMotifOpen(!state.sRevealMotif);
  });

  $('#motif-jump').addEventListener('click', () => {
    if (!state.curSeries) return;
    if (state.sKeyOn) setSeriesKey(false);
    state.sTime = state.curSeries.dur - 0.02;
    sSeek.value = String(state.sTime);
    setSeriesPlaying(false);
    setMotifOpen(true);
  });

  // ==================== WTC & CLASSIC TESTS TAB ====================

  function renderTestsPillRail() {
    const rail = $('#tests-pill-rail');
    rail.innerHTML = '';
    const sets = $('#test-set');
    if (state.testSet === 'library' && !sets.querySelector('[value=library]')) sets.append(new Option('Local library', 'library'));
    sets.value = state.testSet;
    const own = ownTests(state.testSet);
    if (!own) {
      const pill = (cat, name, sub, go, id) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'test-pill' + (id && state.curTestMeta && state.curTestMeta.id === id ? ' is-active' : '');
        if (id) btn.dataset.id = id;
        [['tp-cat', cat], ['tp-name', name], ['tp-teams', sub]].forEach(([c, x]) => {
          const el = document.createElement('span');
          el.className = c;
          el.textContent = x;
          btn.append(el);
        });
        if (go) btn.addEventListener('click', go);
        else btn.disabled = true;
        rail.append(btn);
      };
      if (state.testSet === 'library') {
        pill('Every other Test', '‹ Library list', 'Search and choose', () => window.location.assign('lab/library/index.html'));
        return;
      }
      const s = state.seriesCatalog.find((q) => q.id === state.testSet);
      pill('All Tests together', '‹ Whole series', s.result, () => openSeries(s.id));
      s.matches.forEach((m, k) => pill(`${ORD[k]} Test · ${m.year}`, m.city, m.id ? m.res : 'Scorecard only, no film', m.id && (() => loadTest(m.id, false)), m.id));
      return;
    }
    own.forEach((tm) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'test-pill' + (state.curTestMeta && state.curTestMeta.id === tm.id ? ' is-active' : '');
      btn.dataset.id = tm.id;

      const cat = document.createElement('span');
      cat.className = 'tp-cat';
      cat.textContent = `${tm.categoryLabel || tm.category} · ${tm.year}`;

      const name = document.createElement('span');
      name.className = 'tp-name';
      name.textContent = tm.label;

      const teams = document.createElement('span');
      teams.className = 'tp-teams';
      const c0 = (tm.codes && tm.codes[0]) || C.code(tm.teams[0]);
      const c1 = (tm.codes && tm.codes[1]) || C.code(tm.teams[1]);
      teams.textContent = `${c0} v ${c1} · ${tm.result}`;

      btn.append(cat, name, teams);
      btn.addEventListener('click', () => loadTest(tm.id, false));
      rail.appendChild(btn);
    });
  }

  $('#test-set').addEventListener('change', (e) => {
    state.testSet = e.target.value;
    renderTestsPillRail();
    if (state.testSet === 'library') return;
    const list = ownTests(state.testSet) || state.seriesCatalog.find((s) => s.id === state.testSet).matches;
    loadTest(list.find((m) => m.id).id, false);
  });
  function fillTestSets() {
    const sel = $('#test-set');
    const group = (label, options) => {
      const g = document.createElement('optgroup');
      g.label = label;
      g.append(...options);
      sel.append(g);
    };
    group('Tier 1', [new Option('WTC finals and classics', 'classics')]);
    if (ownTests('tier2').length) group('Tier 2', [new Option('Close finishes and tense draws', 'tier2')]);
    group('Tier 1, a series', state.seriesCatalog.map((s) => new Option(s.label, s.id)));
  }
  $('#test-to-series').addEventListener('click', () => {
    const h = homeOf(state.curTestMeta.id);
    if (h) openSeries(h.s.id);
  });

  /* Pulse Tests: who or what is picked out, on the picture and in the panel */
  function setPick(pick, tab) {
    const M = state.curTest;
    if (tab) state.pickTab = tab;
    state.pick = pick;
    tTip.hidden = true;
    tInspector.innerHTML = state.tKeyOn ? C.detail.key(M) : C.detail.html(M, pick, state.pickTab);
    if (pick && pick.p) C.detail.paint(tInspector, M, pick);
    $('#test-pick').hidden = !pick;
    if (pick && !oneColumn.matches) {
      const col = tInspector.closest('.inspector-column');
      col.scrollTop = tInspector.offsetTop - 8;
    }
    if (pick) $('#test-pick-text').textContent = C.detail.short(M, pick);
    state.tDirty = true;
  }
  function toTestCard() {
    if (state.tPlay) setTestPlaying(false);
    if (C.pulse.isCard(state.curTest, state.tTime)) return;
    state.tTime = state.curTest.dur;
    tSeek.value = String(state.tTime);
    tPP.textContent = 'Again';
  }
  tInspector.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !isPulse()) return;
    const d = b.dataset;
    if (d.tab) {
      setPick(null, d.tab);
      tInspector.querySelector(`[data-tab="${d.tab}"]`).focus({ preventScroll: true });
      return;
    }
    if (d.clear !== undefined) return setPick(null);
    toTestCard();
    const was = state.pick || {};
    if (d.p) setPick({ p: d.p });
    else if (d.v) setPick({ p: was.p, v: was.v === d.v ? undefined : d.v });
    else if (d.a) setPick({ a: +d.a, z: +d.z });
    if (oneColumn.matches && tInspector.getBoundingClientRect().top < 0) tInspector.scrollIntoView({ block: 'start' });
  });
  $('#test-pick-clear').addEventListener('click', () => setPick(null));
  $('#test-pick-more').addEventListener('click', () => tInspector.scrollIntoView({ behavior: 'smooth', block: 'start' }));

  function inTestCard() {
    return !state.tKeyOn && !state.tPlay && state.curTest && state.tTime >= state.curTest.tourAt - 0.25;
  }

  function resetTestInspector() {
    if (isPulse()) return setPick(null);
    C.SEL.a = C.SEL.z = C.SEL.p = null;
    tInspector.innerHTML =
      '<h3>Ask the Test Card</h3><p>Click <strong>Card</strong> (or wait for the film to fold), then tap any over, drag across a day for a bowling spell, or tap any batter or bowler name.</p>';
    state.tDirty = true;
  }

  function renderTestInspector() {
    const M = state.curTest;
    if (!M) return;
    const E = C.escHtml;
    const O = M.overs || [];
    let h = '';

    if (C.SEL.p) {
      const p = C.SEL.p;
      h = `<h3>${E((M.full && M.full[p]) || p)}</h3>`;
      (M.inn || []).forEach((q, i) => {
        const b = ((M.bat && M.bat[i]) || []).find((z) => z[0] === p && z[1] !== null);
        const w = ((M.bowl && M.bowl[i]) || []).find((z) => z[0] === p);
        const nm = i < 2 ? 'First innings' : 'Second innings';
        if (b) {
          h += `<p><b>${b[1]}${b[5] ? '' : '*'}</b> off ${b[2]} balls — ${nm}, ${E(b[5] ? C.howT(b[5], b[6]) : 'not out')}</p>`;
        }
        if (w) {
          h += `<p><b>${w[3]} for ${w[2]}</b> in ${C.ovs(w[1])} overs, ${w[4]} maiden${w[4] === 1 ? '' : 's'} (${nm})</p>`;
        }
      });
      (M.events || [])
        .filter((v) => v[0] === 'hurt' && String(v[2] || '').startsWith(p))
        .forEach((v) => {
          const ov = O[v[1]];
          h += `<p>Hurt on day ${ov ? ov.day : '?'}: ${E(String(v[2]).split(', ')[1] || v[2])}.</p>`;
        });
    } else if (C.SEL.a !== null && C.SEL.z !== null) {
      const a = Math.min(C.SEL.a, C.SEL.z);
      const z = Math.max(C.SEL.a, C.SEL.z);
      const L = O.slice(a, z + 1);
      const e = O[z];
      if (!e || !L.length) return;
      const p0 = a && O[a - 1] ? O[a - 1].p : M.p0 || [0.35, 0.3, 0.35];
      const sum = (f) => L.reduce((s, o) => s + f(o), 0);
      const k = L.flatMap((o) => (o.k || []).map((q) => q[0] + ' ' + q[1]));
      const bw = [...new Set(L.map((o) => o.w).filter(Boolean))];
      const ev = (M.events || [])
        .filter((v) => v[1] >= a && v[1] <= z)
        .map((v) => (v[0] === 'ball' ? (C.bowl.isDue(M, v) ? 'New ball due' : 'New ball') : v[0] === 'drop' ? 'Dropped by ' + v[2] : v[2]));
      const P = (v) => v.map((x) => Math.round(x * 100)).join(' / ');
      const br = (v, y, hh, op) => {
        let x = 0;
        return v
          .map((q, j) => {
            const fill = [C.bright(M.col[0]), C.DRAW_GREY, C.bright(M.col[1])][j];
            const rect = `<rect x="${x.toFixed(1)}" y="${y}" width="${(q * 300).toFixed(1)}" height="${hh}" fill="${fill}" opacity="${op}"/>`;
            x += q * 300;
            return rect;
          })
          .join('');
      };
      const ovRange = a === z ? 'over ' + (e.o + 1) : 'overs ' + (O[a].o + 1) + ' to ' + (e.o + 1);
      h = `<h3>Day ${e.day}. ${E(M.teams[e.sd])}, ${ovRange}</h3>`;
      h += `<p><b>${sum((o) => o.r)} for ${k.length}</b> · ${sum((o) => o.d)} dot ball${sum((o) => o.d) === 1 ? '' : 's'} · ${C.scr(e.R, e.W)}</p>`;
      h += `<p>${bw.length ? (bw.length < 4 ? E(bw.join(', ')) : bw.length + ' bowlers') : 'Bowlers not recorded over by over'}${k.length ? '. Out: ' + E(k.join(', ')) : ''}${ev.length ? '. ' + E(ev.join('. ')) : ''}</p>`;
      h += `<svg viewBox="0 0 300 26" aria-hidden="true">${br(p0, 0, 6, 0.6)}${br(e.p, 9, 17, 1)}</svg>`;
      h += `<p>${E(M.teams[0])} / Draw / ${E(M.teams[1])}: ${P(p0)} → ${P(e.p)}</p>`;
    }

    if (h) {
      tInspector.innerHTML = h + '<button type="button" id="inspector-close" class="inspector-close" aria-label="Clear selection">×</button>';
      const closeBtn = $('#inspector-close');
      if (closeBtn) closeBtn.addEventListener('click', resetTestInspector);
    }
    state.tDirty = true;
  }

  function setTestPlaying(p) {
    state.tPlay = p;
    if (p) {
      tTip.hidden = true;
      if (!isPulse() || state.pick) resetTestInspector();
    }
    tPP.textContent = p ? 'Pause' : state.curTest && state.tTime >= state.curTest.dur - 0.05 ? 'Again' : 'Play';
    state.tDirty = true;
    syncAudio(state.curTest, state.tSnd, state.tPlay && !state.tKeyOn, state.tTime);
  }

  function setTestKey(v) {
    if (isPulse()) {
      if (state.tKeyOn === v) return;
      state.tKeyOn = v;
      tKeyBtn.textContent = v ? 'Close' : 'Key';
      tKeyBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
      setPick(null);
      if (v) tInspector.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    state.tKeyOn = v;
    if (v) {
      setTestPlaying(false);
      tTip.hidden = true;
    }
    tKeyBtn.textContent = v ? 'Close' : 'Key';
    tKeyBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
    fitCanvas(tCanvas, v ? C.KEY_H : C.PH);
    tZoom.reset();
  }

  async function loadTest(id, openCardImmediately = false) {
    const meta = findTest(id);
    if (!meta) return;
    if (!setHas(state.testSet, id)) state.testSet = setFor(id);
    stopAudio();
    const req = ++state.testReq;
    state.curTestMeta = meta;
    tLoading.hidden = false;
    tTip.hidden = true;

    renderTestsPillRail();
    const pill = $('.test-pill.is-active');
    if (pill) {
      const rail = $('#tests-pill-rail');
      rail.scrollTo({ left: pill.offsetLeft - rail.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2 });
    }
    const home = homeOf(id);
    $('#test-to-series').hidden = !home;
    if (home) $('#test-to-series').textContent = `‹ ${home.s.label}`;

    try {
      let data = state.testCache.get(id);
      if (!data) {
        const res = await fetch(meta.file);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
        if (data.balls) {
          C.state.G = tCtx;
          C.pulse.prep(data);
        } else {
          C.prepTest(data);
          C.cardTest(data);
        }
        state.testCache.set(id, data);
      }
      if (req !== state.testReq) return;
      if (id.startsWith('library/')) meta.label = data.label;
      if (data.category === 'series-test' || id.startsWith('library/')) ['event', 'date', 'result', 'summary', 'categoryLabel', 'teams'].forEach((f) => { meta[f] = data[f]; });
      state.curTest = data;
      state.tKeyOn = false;
      state.pick = null;
      $('#test-pick').hidden = true;
      $('#test-stage').classList.toggle('is-night', Boolean(data.pulse));
      tInspector.classList.toggle('is-night', Boolean(data.pulse));
      tKeyBtn.textContent = 'Key';
      tKeyBtn.setAttribute('aria-pressed', 'false');

      const catBadge = $('#test-cat-badge');
      catBadge.textContent = meta.categoryLabel || meta.category;
      catBadge.className = 'cat-badge ' + (meta.category === 'wtc-final' ? 'is-wtc' : meta.category === 'tied-test' ? 'is-tie' : '');
      setSourceBadge($('#test-source-badge'), meta.source);
      $('#test-title').textContent = `${meta.label} — ${meta.teams[0]} v ${meta.teams[1]}`;
      $('#test-subtitle').textContent = `${meta.event} · ${meta.date}`;
      $('#test-summary').textContent = meta.summary || meta.result;
      $('#test-source-note').textContent = data.sourceNote || '';

      tSeek.max = String(data.dur);
      fitCanvas(tCanvas, testH());
      tZoom.reset();
      renderBowlers($('#test-bowlers'), data);
      resetTestInspector();

      if (openCardImmediately) {
        state.tTime = data.dur - 0.02;
        setTestPlaying(false);
      } else {
        state.tTime = 0;
        setTestPlaying(true);
      }
      tSeek.value = String(state.tTime);
      state.tDirty = true;
      if (state.activeTab === 'tests') window.history.replaceState(null, '', '#test/' + id);
    } catch (err) {
      $('#test-title').textContent = 'Unable to load Test';
      $('#test-summary').textContent = String(err.message || err);
    } finally {
      tLoading.hidden = true;
    }
  }

  // Test Canvas Pointer / Click Interactivity (Over, Spell drag, Batter/Bowler Name)
  function testCanvasCoords(e) {
    return tZoom.toLogical(e.clientX, e.clientY);
  }

  function testRowAt(y, free, x) {
    const M = state.curTest;
    if (!M || !M.C) return null;
    const K = M.C;
    const nd = (M.days || []).length;
    const L = free && C.SEL.a !== null && M.overs[C.SEL.a] ? M.overs[C.SEL.a].day - 1 : Math.floor((y - K.y0 - 2) / K.rh);
    if (L < 0 || L >= nd || (!free && y > K.y0 + nd * K.rh)) return null;
    const D = (M.overs || []).filter((o) => o.day === L + 1);
    if (!D.length) return null;
    let best = D[0];
    let minD = 1e9;
    D.forEach((o) => {
      const d = Math.abs(K.X(o.g) + 5 - x);
      if (d < minD) {
        minD = d;
        best = o;
      }
    });
    return minD < 44 || free ? best.g : null;
  }

  function testNameAt(x, y) {
    const M = state.curTest;
    if (!M || !M.C) return null;
    const K = M.C;
    const nd = (M.days || []).length;
    const stripScale = K.stripScale || Math.min(1, K.rh / 134);
    const n = Math.floor((y - K.y0) / K.rh);
    const q = y - K.y0 - n * K.rh;
    if (n >= 0 && n < nd) {
      const stTop = K.topOff + 7 + 15.5 * stripScale + 2;
      const stBot = stTop + 28 * stripScale;
      const spBot = stBot + 25 * stripScale;
      if (q >= stTop && q < stBot) {
        const l = q < stTop + 14 * stripScale ? 0 : 1;
        const s = K.st.find((it) => it.day === n + 1 && it.q.l === l && x >= K.X(it.x) - 2 && x <= K.X(it.z - 1e-6) + 12);
        return s && s.q.p;
      }
      if (q >= stBot && q <= spBot) {
        const e = q < stBot + 12 * stripScale ? 0 : 1;
        const s = K.sp.find((it) => it.day === n + 1 && it.e === e && x >= K.X(it.a) - 2 && x <= K.X(it.z) + 12);
        return s && s.w;
      }
      return null;
    }
    const h = (K.hit || []).find((it) => x >= it[0] && x <= it[0] + 492 && Math.abs(y - 5 - it[1]) < 9);
    return h && h[2];
  }

  // The over nearest to x on the day where a drag began
  function overAlong(x, y, day) {
    const M = state.curTest;
    let best = null;
    M.overs.forEach((o) => {
      if (day && o.day !== day) return;
      const d = Math.abs(C.pulse.spot(M, state.tTime, o.g)[0] - x);
      if (!best || d < best.d) best = { d, g: o.g };
    });
    return best.g;
  }

  tCanvas.addEventListener('pointerdown', (e) => {
    if (isPulse()) {
      if (!e.isPrimary || state.tPlay || tZoom.view.s > 1 || !C.pulse.isCard(state.curTest, state.tTime)) return;
      const [x, y] = testCanvasCoords(e);
      const q = C.pulse.hit(state.curTest, state.tTime, x, y);
      if (q && q.o !== undefined) state.tDrag = { o: q.o, day: state.curTest.overs[q.o].day, id: e.pointerId, x: e.clientX };
      return;
    }
    if (!inTestCard() || !e.isPrimary || !state.curTest) return;
    const [x, y] = testCanvasCoords(e);
    const K = state.curTest.C;
    const nd = (state.curTest.days || []).length;
    const q = (y - K.y0) % K.rh;
    const overBandEnd = K.topOff + 7 + 15.5 * (K.stripScale || 1);
    if (y > K.y0 && y < K.y0 + nd * K.rh && q < overBandEnd) {
      const o = testRowAt(y, false, x);
      if (o !== null) {
        state.tDrag = { o, was: C.SEL.a === o && C.SEL.z === o, id: e.pointerId };
        C.SEL.p = null;
        C.SEL.a = C.SEL.z = o;
        renderTestInspector();
        try {
          tCanvas.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    }
  });

  tCanvas.addEventListener('pointermove', (e) => {
    if (!state.tDrag || e.pointerId !== state.tDrag.id) return;
    const [x, y] = testCanvasCoords(e);
    if (isPulse()) {
      if (!state.tDrag.moved && Math.abs(e.clientX - state.tDrag.x) < 6) return;
      state.tDrag.moved = true;
      const g = overAlong(x, y, state.tDrag.day);
      const pick = { a: Math.min(g, state.tDrag.o), z: Math.max(g, state.tDrag.o) };
      if (!state.pick || state.pick.a !== pick.a || state.pick.z !== pick.z) setPick(pick);
      return;
    }
    const o = testRowAt(y, true, x);
    if (o !== null && o !== C.SEL.z) {
      C.SEL.z = o;
      state.tDrag.was = false;
      renderTestInspector();
    }
  });

  ['pointerup', 'pointercancel'].forEach((evName) => {
    tCanvas.addEventListener(evName, () => {
      if (state.tDrag && isPulse()) {
        if (state.tDrag.moved) state.tHi = performance.now();
        state.tDrag = null;
      } else if (state.tDrag) {
        if (state.tDrag.was) resetTestInspector();
        state.tDrag = null;
        state.tHi = performance.now();
      }
    });
  });

  function pulseClick(e) {
    const M = state.curTest;
    if (performance.now() - state.tHi < 80) return;
    const [x, y, r] = testCanvasCoords(e);
    const card = C.pulse.isCard(M, state.tTime);
    const q = C.pulse.hit(M, state.tTime, x, y);
    if (!q) {
      if (state.pick || !tTip.hidden) setPick(null);
      else if (!card && tZoom.view.s === 1) tPP.click();
      return;
    }
    if (state.tPlay) setTestPlaying(false);
    if (state.tKeyOn) setTestKey(false);
    const was = state.pick || {};
    if (q.p) return setPick(was.p === q.p && !was.v ? null : { p: q.p });
    if (card) return setPick(was.a === q.o && was.z === q.o ? null : { a: q.o, z: q.o });
    // In the film an over answers on the spot
    const E = C.escHtml;
    const o = M.overs[q.o];
    const L = M.B.filter((b) => b.g === q.o);
    const style = (M.bowlers[1 - o.sd].find((w) => w[0] === o.w) || [])[2];
    tTip.innerHTML = `<b>${L.map((b) => (b.k ? 'W' : b.r || '·')).join(' ')}</b>${o.k.length ? '<br>' + E(o.k.map((w) => `${w[0]} ${w[1]}`).join(', ')) + ' out' : ''}<br>${E(C.pulse.dayName(M, o.day))}, over ${o.o + 1}: ${E(o.w)} (${style})<br>${E(M.teams[o.sd])} ${o.R}/${o.W}<br>${E(M.teams[0])} ${Math.round(o.p[0] * 100)}%, draw ${Math.round(o.p[1] * 100)}%, ${E(M.teams[1])} ${Math.round(o.p[2] * 100)}%`;
    placeTip(tTip, $('#test-stage'), r, ...tZoom.toScreen(...C.pulse.spot(M, state.tTime, q.o), r));
  }

  tCanvas.addEventListener('click', (e) => {
    if (isPulse()) return pulseClick(e);
    if (state.tKeyOn) {
      setTestKey(false);
      return;
    }
    const M = state.curTest;
    if (!M) return;
    const [x, y, r] = testCanvasCoords(e);
    if (inTestCard()) {
      if (performance.now() - state.tHi < 80) return;
      const p = testNameAt(x, y);
      if (p && p !== C.SEL.p) {
        C.SEL.a = C.SEL.z = null;
        C.SEL.p = p;
        renderTestInspector();
      } else {
        resetTestInspector();
      }
      return;
    }

    if (state.tTime > M.done) {
      if (tZoom.view.s === 1) tPP.click();
      return;
    }

    // During film: tap an over to show tooltip
    let hit = null;
    let minD = 36;
    const ey = M.hasWall ? C.ease((state.tTime - M.sq) / 1.1) : 0;
    (M.overs || []).forEach((o) => {
      if (o.t0 === undefined || o.t0 > state.tTime) return;
      const Y = C.yF(M, o.day - 1, ey);
      if (y < Y - 70 || y > Y + 36) return;
      const d = Math.abs(C.T0X + o.x + M.tw / 2 - x);
      if (d < minD) {
        minD = d;
        hit = o;
      }
    });
    if (!hit) {
      tTip.hidden = true;
      if (tZoom.view.s === 1) tPP.click();
      return;
    }
    if (state.tPlay) setTestPlaying(false);
    const E = C.escHtml;
    const S = M.strips.find((q) => q.L.includes(hit));
    const k = S.L.indexOf(hit);
    const wkStr = hit.k && hit.k.length ? ', ' + E(hit.k.map((q) => q[0]).join(', ')) + ' out' : '';
    tTip.innerHTML = `<b>${hit.r ? hit.r + ' run' + (hit.r > 1 ? 's' : '') : 'Maiden'}${wkStr}</b><br>Day ${hit.day}, over ${hit.o + 1}<br>${C.bowl.describe(S, k).join('<br>')}<br>${S.inn.rec ? 'Runs per over estimated from the scorecard<br>' : ''}${hit.R}/${hit.W}. ${E(M.teams[0])} ${Math.round(hit.p[0] * 100)}%, draw ${Math.round(hit.p[1] * 100)}%, ${E(M.teams[1])} ${Math.round(hit.p[2] * 100)}%`;
    placeTip(tTip, $('#test-stage'), r, ...tZoom.toScreen(C.T0X + hit.x + M.tw / 2, C.yF(M, hit.day - 1, ey) + 32, r));
  });

  tPP.addEventListener('click', () => {
    if (!state.curTest) return;
    if (state.tKeyOn) setTestKey(false);
    if (!state.tPlay && state.tTime >= state.curTest.dur - 0.05) state.tTime = 0;
    setTestPlaying(!state.tPlay);
  });

  $('#test-restart').addEventListener('click', () => {
    if (!state.curTest) return;
    if (state.tKeyOn) setTestKey(false);
    state.tTime = 0;
    tSeek.value = '0';
    setTestPlaying(true);
  });

  $('#test-cardb').addEventListener('click', () => {
    if (!state.curTest) return;
    if (state.tKeyOn) setTestKey(false);
    tTip.hidden = true;
    state.tTime = state.curTest.dur - 0.02;
    tSeek.value = String(state.tTime);
    setTestPlaying(false);
  });

  tSeek.addEventListener('input', () => {
    if (!state.curTest) return;
    if (state.tKeyOn) setTestKey(false);
    tTip.hidden = true;
    state.tTime = C.clamp(+tSeek.value, 0, state.curTest.dur - 0.01);
    state.tDirty = true;
    syncAudio(state.curTest, state.tSnd, state.tPlay, state.tTime);
  });

  tSndBtn.addEventListener('click', () => {
    state.tSnd = !state.tSnd;
    tSndBtn.textContent = state.tSnd ? 'Sound On' : 'Sound Off';
    tSndBtn.setAttribute('aria-pressed', state.tSnd ? 'true' : 'false');
    if (state.tSnd) ensureAudioContext();
    syncAudio(state.curTest, state.tSnd, state.tPlay && !state.tKeyOn, state.tTime);
  });

  tKeyBtn.addEventListener('click', () => setTestKey(!state.tKeyOn));

  // ==================== ARCHIVE OVERVIEW / MATRIX TAB ====================

  function renderArchive(query = '') {
    const q = query.trim().toLowerCase();
    const statsEl = $('#archive-stats');
    const cricSeries = state.seriesCatalog.filter((s) => s.source === 'cricsheet').length;
    const mixedSeries = state.seriesCatalog.filter((s) => s.source === 'mixed').length;
    const cricTests = state.testsCatalog.filter((t) => t.source === 'cricsheet').length;
    const reconTotal = state.seriesCatalog.length + state.testsCatalog.length - cricSeries - mixedSeries - cricTests;
    statsEl.innerHTML = '';
    [
      `${state.seriesCatalog.length} Iconic Series`,
      `${ownTests('classics').length} WTC & Classic Tests`,
      `${ownTests('tier2').length} Close Finishes`,
      `${new Set(state.seriesCatalog.flatMap((s) => s.matches.map((m) => m.id)).concat(state.testsCatalog.map((t) => t.id)).filter(Boolean)).size} Tests open on their own`,
      `${cricSeries + cricTests} Cricsheet${mixedSeries ? ` · ${mixedSeries} Mixed` : ''} · ${reconTotal} Reconstructed`
    ].forEach((txt) => {
      const chip = document.createElement('span');
      chip.className = 'stat-chip';
      chip.textContent = txt;
      statsEl.appendChild(chip);
    });

    // Series Grid
    const sGrid = $('#archive-series-grid');
    sGrid.innerHTML = '';
    const tier = $('#archive-tier').value; // the series are all Tier 1
    $('#archive-series').hidden = tier === '2';
    $('#archive-tests-title').textContent = { 1: 'WTC Finals & Iconic Standalone Tests', 2: 'Close Finishes & Tense Draws', all: 'Single Tests' }[tier];
    const filteredS = state.seriesCatalog.filter((s) => {
      if (!q) return true;
      const hay = [s.label, s.event, s.place, s.year, s.result, s.tagline, ...(s.teams || []), ...s.matches.map((m) => m.city), s.motif && s.motif.label].join(' ').toLowerCase();
      return hay.includes(q);
    });

    filteredS.forEach((s) => {
      const card = document.createElement('article');
      card.className = 'arch-card';

      const top = document.createElement('div');
      top.className = 'arch-top';
      const ord = document.createElement('span');
      ord.textContent = `#${String(s.order).padStart(2, '0')} · ${s.year} · ${s.numTests} Tests`;
      const badge = document.createElement('span');
      setSourceBadge(badge, s.source);
      top.append(ord, badge);

      const title = document.createElement('h4');
      title.className = 'arch-title';
      title.textContent = s.label;

      const teams = document.createElement('div');
      teams.className = 'arch-teams';
      const matchup = document.createElement('span');
      matchup.textContent = `${s.teams[0]} v ${s.teams[1]}`;
      const resTxt = document.createElement('span');
      resTxt.textContent = s.result;
      resTxt.style.color = s.winnerIdx === 0 ? s.txt[0] : s.winnerIdx === 1 ? s.txt[1] : '#2A2A33';
      teams.append(matchup, resTxt);

      // Per-Test result chips
      const chips = document.createElement('div');
      chips.className = 'arch-chips';
      const c0 = (s.codes && s.codes[0]) || C.code(s.teams[0]);
      const c1 = (s.codes && s.codes[1]) || C.code(s.teams[1]);
      (s.testResults || []).forEach((r, k) => {
        const m = s.matches[k];
        const ch = document.createElement(m.id ? 'button' : 'span');
        if (m.id) {
          ch.type = 'button';
          ch.title = `${m.city}: ${m.res}. Open this match`;
          ch.setAttribute('aria-label', ch.title);
          ch.addEventListener('click', () => openMatch(m.id));
        }
        ch.className = 'res-chip' + (r === -1 ? ' is-draw' : r === -2 ? ' is-tie' : '');
        if (r === 0) {
          ch.textContent = c0;
          ch.style.background = s.col[0];
        } else if (r === 1) {
          ch.textContent = c1;
          ch.style.background = s.col[1];
        } else if (r === -2) {
          ch.textContent = 'TIE';
        } else {
          ch.textContent = 'DRW';
        }
        chips.appendChild(ch);
      });

      const motifP = document.createElement('p');
      motifP.className = 'arch-motif';
      motifP.textContent = s.motif && s.motif.label ? `Motif: ${s.motif.label}` : s.tagline;

      const actions = document.createElement('div');
      actions.className = 'arch-actions';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn-primary btn-sm';
      openBtn.textContent = 'Watch Series';
      openBtn.addEventListener('click', () => {
        step('#series/' + s.id);
        switchTab('series');
        loadSeries(s.id, false);
      });
      const finalBtn = document.createElement('button');
      finalBtn.type = 'button';
      finalBtn.className = 'btn-outline btn-sm';
      finalBtn.textContent = 'Final Frame';
      finalBtn.addEventListener('click', () => {
        step('#series/' + s.id);
        switchTab('series');
        loadSeries(s.id, true);
      });
      actions.append(openBtn, finalBtn);

      card.append(top, title, teams, chips, motifP, actions);
      sGrid.appendChild(card);
    });

    // Standalone Tests Grid
    const tGrid = $('#archive-tests-grid');
    tGrid.innerHTML = '';
    const filteredT = state.testsCatalog.filter((tm) => {
      if (tier !== 'all' && String(tm.tier) !== tier) return false;
      if (!q) return true;
      const hay = [tm.label, tm.event, tm.place, tm.year, tm.result, tm.summary, tm.categoryLabel, ...(tm.teams || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });

    filteredT.forEach((tm) => {
      const card = document.createElement('article');
      card.className = 'arch-card';

      const top = document.createElement('div');
      top.className = 'arch-top';
      const cat = document.createElement('span');
      cat.className = 'cat-badge ' + (tm.category === 'wtc-final' ? 'is-wtc' : tm.category === 'tied-test' ? 'is-tie' : '');
      cat.textContent = `${tm.categoryLabel || tm.category} · ${tm.year}`;
      const badge = document.createElement('span');
      setSourceBadge(badge, tm.source);
      top.append(cat, badge);

      const title = document.createElement('h4');
      title.className = 'arch-title';
      title.textContent = `${tm.label} — ${tm.teams[0]} v ${tm.teams[1]}`;

      const resP = document.createElement('div');
      resP.className = 'arch-teams';
      const evSpan = document.createElement('span');
      evSpan.textContent = tm.event;
      const rSpan = document.createElement('span');
      rSpan.textContent = tm.result;
      rSpan.style.color = tm.winnerIdx === 0 ? tm.txt[0] : tm.winnerIdx === 1 ? tm.txt[1] : tm.outcomeType === 'tie' ? C.RED : '#2A2A33';
      resP.append(evSpan, rSpan);

      const sumP = document.createElement('p');
      sumP.className = 'arch-motif';
      sumP.textContent = tm.summary;

      const actions = document.createElement('div');
      actions.className = 'arch-actions';
      const filmBtn = document.createElement('button');
      filmBtn.type = 'button';
      filmBtn.className = 'btn-primary btn-sm';
      filmBtn.textContent = 'Watch Film';
      filmBtn.addEventListener('click', () => {
        step('#test/' + tm.id);
        switchTab('tests', false);
        loadTest(tm.id, false);
      });
      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'btn-outline btn-sm';
      cardBtn.textContent = 'Open Card';
      cardBtn.addEventListener('click', () => {
        step('#test/' + tm.id);
        switchTab('tests', false);
        loadTest(tm.id, true);
      });
      actions.append(filmBtn, cardBtn);

      card.append(top, title, resP, sumP, actions);
      tGrid.appendChild(card);
    });
  }

  $('#archive-search').addEventListener('input', (e) => renderArchive(e.target.value));
  $('#archive-tier').addEventListener('change', () => renderArchive($('#archive-search').value));

  // ==================== KEYBOARD SHORTCUTS ====================

  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' && e.target.type !== 'range') return;
    if (tag === 'SELECT' || tag === 'TEXTAREA') return;

    const zoom = state.activeTab === 'series' ? sZoom : state.activeTab === 'tests' ? tZoom : null;
    if (zoom && !e.ctrlKey && !e.metaKey && ['+', '=', '-', '0'].includes(e.key)) {
      e.preventDefault();
      if (e.key === '0') zoom.reset();
      else zoom.step(e.key === '-' ? 1 / 1.6 : 1.6);
      return;
    }

    if (e.code === 'Escape') {
      if (state.activeTab === 'series' && state.sKeyOn) setSeriesKey(false);
      else if (state.activeTab === 'tests') {
        if (state.tKeyOn) setTestKey(false);
        else resetTestInspector();
      }
      return;
    }

    if (e.code === 'Space' && tag !== 'BUTTON') {
      e.preventDefault();
      if (state.activeTab === 'series') sPP.click();
      else if (state.activeTab === 'tests') tPP.click();
      return;
    }

    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      if (state.activeTab === 'series') {
        e.preventDefault();
        if (e.code === 'ArrowLeft') $('#series-prev').click();
        else $('#series-next').click();
      } else if (state.activeTab === 'tests' && state.curTest) {
        e.preventDefault();
        if (state.tPlay) setTestPlaying(false);
        const O = state.curTest.overs || [];
        if (!O.length) return;
        let j = -1;
        while (j + 1 < O.length && O[j + 1].t1 <= state.tTime) j++;
        j = C.clamp(j + (e.code === 'ArrowRight' ? 1 : -1), 0, O.length - 1);
        state.tTime = C.clamp((O[j].t1 || 0) + 0.02, 0, state.curTest.dur - 0.01);
        tSeek.value = String(state.tTime);
        tTip.hidden = true;
        state.tDirty = true;
      }
    }
  });

  window.addEventListener('resize', () => {
    if (state.activeTab === 'series' && state.curSeries) {
      fitCanvas(sCanvas, state.sKeyOn ? C.KEY_H : state.curSeries.CH);
      state.sDirty = true;
    } else if (state.activeTab === 'tests' && state.curTest) {
      fitCanvas(tCanvas, testH());
      if (state.pick && state.pick.p) C.detail.paint(tInspector, state.curTest, state.pick);
      state.tDirty = true;
    }
  });

  // ==================== ANIMATION LOOP ====================

  function tick(now) {
    const dt = state.lastFrame ? Math.min(0.1, (now - state.lastFrame) / 1000) : 0.016;
    state.lastFrame = now;

    if (state.activeTab === 'series' && state.curSeries) {
      if (state.sPlay && !state.sKeyOn) {
        state.sTime += dt * state.speed;
        if (state.sTime >= state.curSeries.dur - 0.02) {
          state.sTime = state.curSeries.dur - 0.02;
          setSeriesPlaying(false);
        }
        sSeek.value = String(state.sTime);
        state.sDirty = true;
      }
      if (state.sDirty) {
        C.state.view = sZoom.view;
        if (state.sKeyOn) C.drawKey(sCtx);
        else C.drawSeries(sCtx, state.curSeries, state.sTime, { revealMotif: state.sRevealMotif });
        state.sDirty = false;
      }
    } else if (state.activeTab === 'tests' && state.curTest) {
      if (state.tPlay && (!state.tKeyOn || isPulse())) {
        const t0 = state.tTime;
        state.tTime += dt * state.speed;
        if (isPulse() && state.tSnd && state.ac) C.pulse.listen(state.curTest, state.ac, t0, state.tTime);
        if (state.tTime >= state.curTest.dur - 0.02) {
          state.tTime = state.curTest.dur - 0.02;
          setTestPlaying(false);
        }
        tSeek.value = String(state.tTime);
        state.tDirty = true;
      }
      if (tHint) {
        const msg = isPulse()
          ? C.pulse.isCard(state.curTest, state.tTime)
            ? `Tap a player or an over, or drag across ${state.curTest.inns ? 'an innings' : 'a day'}.`
            : 'Tap an over to see its balls, or Card for the scorecard.'
          : state.tKeyOn
          ? 'Tap canvas or click Close to return.'
          : inTestCard()
          ? 'Card open: tap an over, drag for a spell, or tap any player name.'
          : 'Tap any over to inspect it, or click Card to jump to the scorecard.';
        if (tHint.textContent !== msg) tHint.textContent = msg;
      }
      if (state.tDirty) {
        C.state.view = tZoom.view;
        if (isPulse()) C.pulse.draw(tCtx, state.curTest, state.tTime, state.pick);
        else if (state.tKeyOn) C.drawKey(tCtx);
        else C.drawTest(tCtx, state.curTest, state.tTime);
        state.tDirty = false;
      }
    }

    window.requestAnimationFrame(tick);
  }

  // ==================== BOOTSTRAP ====================

  async function init() {
    try {
      await Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 32px "Anek Latin"`))).catch(() => {});
      const [sRes, tRes] = await Promise.all([fetch('data/series_catalog.json'), fetch('data/tests_catalog.json')]);
      if (!sRes.ok || !tRes.ok) throw new Error('Failed to load atlas catalogs.');
      const sJson = await sRes.json();
      const tJson = await tRes.json();

      state.seriesCatalog = sJson.series || [];
      state.testsCatalog = tJson.tests || [];
      state.filteredSeries = state.seriesCatalog.slice();

      populateTeamFilter();
      renderTimelineRail();
      fillTestSets();
      renderTestsPillRail();
      renderArchive();

      await route();

      window.requestAnimationFrame(tick);
    } catch (err) {
      $('#series-title').textContent = 'Atlas data not loaded yet';
      $('#series-tagline').textContent = String(err.message || err);
    }
  }

  init();
})();
