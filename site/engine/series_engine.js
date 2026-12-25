/* Test Cricket Atlas — Generalized Series Longhand Canvas Engine (2, 3, 4, or 5 Tests)
   Extends Iteration 6's 5c_series.js to support any two Test nations, dynamic canvas height,
   neutral drawn-series tint vs winner tint, follow-on tags, tied Tests, and subtle keen-eye motifs. */
(() => {
  'use strict';

  const NUM_WORDS = { 1: 'ONE TEST', 2: 'TWO TESTS', 3: 'THREE TESTS', 4: 'FOUR TESTS', 5: 'FIVE TESTS', 6: 'SIX TESTS' };

  function prepSeries(M) {
    const C = window.TCA;
    const { overPts, ensureMatchColors, bowl } = C;
    if (M.ready) return M;

    ensureMatchColors(M);
    M.fmt = 'Series';
    M.play = 0;
    M.sx = 154;

    const tests = M.tests || [];
    const nTests = tests.length || 1;
    const allOvers = tests.flatMap((q) => (q.inn || []).map((i) => (i.o ? i.o.length : 0)));
    const mx = Math.max(40, ...allOvers);
    M.tw = 764 / mx;

    // Dynamic vertical spacing so 2, 3, 4, or 5 Tests never collide with WHO PLAYED or adjacent six loops
    const innStep = nTests >= 5 ? 74 : 76; // letters, odds strip, bowling strip, marks
    const topPad = nTests >= 5 ? 72 : 76;
    const bottomPad = nTests >= 5 ? 14 : 16;
    M.kyLoop = nTests >= 5 ? 0.62 : 0.68;
    let curY = 218;
    let t = 0.45;

    tests.forEach((q) => {
      const innList = q.inn || [];
      q.y = curY;
      q.t = t;
      t += 0.32;
      innList.forEach((i, k) => {
        i.y = q.y + topPad + k * innStep;
        i.t0 = t;
        const nOv = (i.o && i.o.length) || 1;
        // Scale playback rate slightly for 5-Test series so total film stays brisk & engaging (~18-24s)
        const perOv = nTests >= 5 ? 0.0046 : nTests === 4 ? 0.0056 : 0.0066;
        t += 0.2 + perOv * nOv;
        i.t1 = t;
        (i.o || []).forEach((o) => {
          o.pts = overPts(o, M.tw);
        });
        i.x = i.x || [];
        i.b = i.b || (i.o || []).map(() => -1);
        i.B = {
          inn: i,
          b: i.b,
          bowlers: (M.bowlers && M.bowlers[1 - i.sd]) || [],
          tw: M.tw,
          from: 0,
          to: i.b.length,
          spells: bowl.spellsOf(i.b),
          tide: bowl.tideOf(i, (i.o || []).map((o) => o.r))
        };
      });
      q.h = topPad + Math.max(2, innList.length) * innStep + bottomPad;
      q.t1 = t;
      t += 0.46;
      curY += q.h + (nTests >= 5 ? 10 : 14);
    });

    M.whoY = curY + 46;
    const who0 = (M.who && M.who[0]) || [];
    const who1 = (M.who && M.who[1]) || [];
    const maxPlayers = Math.max(who0.length, who1.length, 11);
    M.whoRowH = maxPlayers > 21 ? 21.8 : 23.4;
    M.CH = Math.max(1920, Math.ceil(M.whoY + 14 + maxPlayers * M.whoRowH + 62));

    M.done = t;
    M.cardAt = t;
    M.tourAt = t + 1.1;
    M.barsAt = t + 2.6; // the handwriting is read first, then turns into bars
    M.dur = M.barsAt + 2.4;
    M.caps = [];
    M.board = [];
    const N = Math.ceil(M.dur * 30) + 2;
    M.wake = new Float32Array(N).fill(0.3);
    M.ready = true;
    return M;
  }

  function formatMargin(q) {
    if (q.w === -1) return '';
    if (q.w === -2) return 'SCORES LEVEL';
    const raw = String(q.res || '');
    const m = raw.match(/by\s+(.+)$/i);
    return m ? ('BY ' + m[1]).toUpperCase() : raw.toUpperCase();
  }

  function drawSeries(ctx, M, t, opts = {}) {
    const C = window.TCA;
    const {
      PW, clamp, lerp, ease, mixC, resetTheme, state,
      FT, CAP, code, text, fit, box, disc, overPath, RED, DRAW_GREY, bowl, ovs
    } = C;

    prepSeries(M);
    const CH = M.CH || 1920;
    t = clamp(t, 0, M.dur - 0.001);

    resetTheme(ctx);
    C.baseTransform(ctx, CH);
    ctx.globalAlpha = 1;
    box(0, 0, PW, CH, state.PAPER);
    state.BG = state.PAPER;

    // Determine winner index: 0, 1, or -1 (drawn)
    let wi = typeof M.winnerIdx === 'number' ? M.winnerIdx : -1;
    if (wi !== 0 && wi !== 1 && M.winner) {
      const idx = (M.teams || []).indexOf(M.winner);
      if (idx === 0 || idx === 1) wi = idx;
    }

    // Winner tint sweep OR neutral warm parchment wash for drawn series
    const fl = ease((t - M.done - 0.08) / 1.25);
    const drawnTint = '#E8E4DA';
    if (fl > 0) {
      const xStart = lerp(PW, 0, fl);
      const wash = wi >= 0 ? M.tint[wi] : drawnTint;
      box(xStart, 0, PW - xStart, CH, wash);
      if (wi < 0) {
        // Subtle twin-team accent bar across the very top edge on drawn series
        box(xStart, 0, (PW - xStart) * 0.5, 6, M.col[0]);
        box(xStart + (PW - xStart) * 0.5, 0, (PW - xStart) * 0.5, 6, M.col[1]);
      }
      if (fl > 0.55) state.BG = wash;
    }

    const TC = [M.col[0], DRAW_GREY, M.col[1]];
    // Handwriting to bars, over by over from the left
    const turn = (k) => ease((t - M.barsAt - (k * M.tw) / 764) / 0.9);
    const turned = ease((t - M.barsAt) / 1.9);
    const PER = 2.1;
    const c0 = (M.codes && M.codes[0]) || code(M.teams[0]);
    const c1 = (M.codes && M.codes[1]) || code(M.teams[1]);
    const nTests = (M.tests || []).length;

    // Header
    fit(`${M.event}, ${M.place}, ${M.date}`, 22, 48, FT(23, 500), state.SOFT, 'left', 1036);
    const end = ease((t - M.done - 0.16) / 0.4);
    const openH = M.openHeadline || `${CAP(M.teams[0])} V ${CAP(M.teams[1])}, ${NUM_WORDS[nTests] || nTests + ' TESTS'}`;
    const resH = M.resultHeadline || (wi >= 0 ? `${CAP(M.teams[wi])} WIN THE SERIES ${M.score ? M.score[wi] + '-' + M.score[1 - wi] : ''}` : CAP(M.result || 'SERIES DRAWN'));
    fit(openH, 21, 104, FT(52, 700), state.INK, 'left', 1036, 1 - end);
    fit(resH, 21, 104, FT(52, 700), wi >= 0 ? M.txt[wi] : state.INK, 'left', 1036, end);

    fit(
      `A line is an innings. A letter is an over. The strip under it is who was ahead: ${M.teams[0]}, draw, ${M.teams[1]}.`,
      22,
      142,
      FT(19.5, 500),
      state.SOFT,
      'left',
      1036,
      1 - ease(turned * 2)
    );
    const flat = M.tests.flatMap((q) => q.inn || []).filter((i) => i.rec).length;
    const all = flat === M.tests.flatMap((q) => q.inn || []).length;
    const bar = all ? 'A bar is an over, at the innings average: only the scorecard survives.' : `A bar is an over, darker where it was fours and sixes${flat ? '; level pale bars are an innings average' : ''}.`;
    fit(`A line is an innings. ${bar} The strip under it is who was ahead: ${M.teams[0]}, draw, ${M.teams[1]}.`, 22, 142, FT(19.5, 500), state.SOFT, 'left', 1036, ease(turned * 2 - 1));

    bowl.legend(22, 168, 15.5, 1 - turned);
    const labels = []; // drawn last, so the next innings never covers them

    // Tests
    (M.tests || []).forEach((q, n) => {
      const a = ease((t - q.t) / 0.35);
      if (a <= 0) return;

      ctx.save();
      ctx.globalAlpha = a;
      box(22, q.y - 12, 1036, 1.5, state.INK);
      const cityLabel = `${n + 1}. ${CAP(q.city)}`;
      const wCity = fit(cityLabel, 22, q.y + 18, FT(25, 700), state.INK, 'left', 220);
      if (q.toss && q.toss[0]) {
        const tossTxt = `${q.toss[0]} win toss, ${q.toss[1]}`;
        fit(tossTxt, 32 + wCity, q.y + 17, FT(17, 500), state.SOFT, 'left', Math.max(80, 412 - wCity));
      }
      if (q.open) text('Open match ›', 1058, q.y + 17, FT(16.5, 700), state.INK, 'right');
      ctx.restore();

      // Match summary caption & right-hand cumulative scoreline
      const z = ease((t - q.t1) / 0.35);
      if (z > 0) {
        fit(q.say || '', 458, q.y + 17, FT(20.5, 700), state.INK, 'left', q.open ? 490 : 600, z);

        const X = 1058;
        const midY = q.y + Math.min(q.h * 0.56, 148);
        // Cumulative series scoreline: Team0 - Team1
        const s0 = q.score ? q.score[0] : 0;
        const s1 = q.score ? q.score[1] : 0;
        let sx = X;
        [
          [String(s1), M.txt[1]],
          ['-', state.SOFT],
          [String(s0), M.txt[0]]
        ].forEach((p) => {
          sx -= text(p[0], sx, midY, FT(54, 700), p[1], 'right', z);
        });
        text(`${c0}–${c1}`, X, midY - 46, FT(13, 700), state.SOFT, 'right', z * 0.85);

        const winnerLabel = q.w === -1 ? 'DRAWN' : q.w === -2 ? 'TIED' : CAP(M.teams[q.w]);
        const winnerColor = q.w === -1 ? state.SOFT : q.w === -2 ? RED : M.txt[q.w];
        fit(winnerLabel, X, midY + 30, FT(16.5, 700), winnerColor, 'right', 135, z);
        const margin = formatMargin(q);
        if (margin) fit(margin, X, midY + 50, FT(14, 500), state.SOFT, 'right', 135, z);
      }

      // Innings lines
      (q.inn || []).forEach((i) => {
        if (t < i.t0) return;
        const overs = i.o || [];
        const L = Math.max(1, overs.length);
        const u = i.t1 > i.t0 ? ((t - i.t0) / (i.t1 - i.t0)) * L : L;
        const teamCode = i.sd === 0 ? c0 : c1;
        text(teamCode, 22, i.y - 3, FT(17.5, 700), M.txt[i.sd]);
        if (i.fo) {
          text('f/o', 66, i.y - 4, FT(12.5, 600), state.SOFT);
        }
        if (u >= L) {
          const scoreStr = i.R + (i.W < 10 ? '/' + i.W : '') + (i.dec ? 'd' : '');
          fit(scoreStr, 144, i.y - 3, FT(19, 700), state.INK, 'right', 82);
        }

        const bx = (k) => M.sx + k * M.tw;
        const by = i.y + 17.5;
        const bBot = by + bowl.lanesH();
        bowl.drawTide(i.B, bx, i.y - 2, u, 4.3, 1 - turned);
        bowl.drawColumns(i.B, bx, i.y - 28, bBot, u);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        overs.forEach((o, k) => {
          if (k > u) return;
          const x = M.sx + k * M.tw;
          const p = o.p || [0.33, 0.34, 0.33];
          const m = Math.max(p[0], p[1], p[2]);
          const j = p.indexOf(m);
          const sorted = [p[0], p[1], p[2]].sort((a1, b1) => b1 - a1);
          ctx.strokeStyle = j === 1 ? '#4A4A54' : mixC('#4A4A54', M.col[j ? 1 : 0], clamp((m - sorted[1]) / 0.14));
          ctx.lineWidth = 2.4;
          const v = turn(k);
          if (v < 1) {
            ctx.save();
            ctx.globalAlpha *= 1 - v;
            overPath(o, x, i.y - 2, 1, (M.kyLoop || 0.68) * (1 - 0.85 * v), clamp(u - k));
            ctx.restore();
          }
          if (v > 0) {
            // Where only the scorecard survives, every over gets the innings average, pale
            const r = i.rec ? (i.R / L) : o.r;
            const w = Math.max(1, M.tw - 1);
            const h = Math.min(21, r) * PER * v;
            const big = i.rec ? 0 : Math.min(o.r, (o.f || 0) * 4 + (o.s || 0) * 6) * PER * v;
            box(x + 0.5, i.y - 1 - h, w, h, mixC(state.BG, M.col[i.sd], i.rec ? 0.28 : 0.5));
            if (big) box(x + 0.5, i.y - 1 - Math.min(h, big), w, Math.min(h, big), M.col[i.sd]);
          }
          let yy = i.y + 4;
          p.forEach((v, cIdx) => {
            if (v > 0.001) box(x, yy, M.tw + 0.4, v * 8.6 + 0.3, TC[cIdx]);
            yy += v * 8.6;
          });
        });

        // Wicket red full stops
        overs.forEach((o, k) => {
          if (k + 0.6 > u || !o.k) return;
          for (let e = 0; e < o.k; e++) {
            const h = Math.min(21, i.rec ? i.R / L : o.r) * PER * turn(k);
            disc(M.sx + (k + 0.5) * M.tw, i.y - 3 - e * 8.5 - (h ? h + 3 * turn(k) : 0), lerp(4.1, 3.4, turn(k)), RED);
          }
        });

        bowl.drawLanes(i.B, bx, by, u);
        labels.push(() => bowl.drawMarks(i.B, bx, bBot, u, { xMax: 912 }));

        // Out for almost nothing: the empty paper beside the short line says it
        if (i.W >= 10 && i.R <= bowl.LOW && u >= L) {
          const xo = bx(L) + 24;
          const w = text('ALL OUT ' + i.R, xo, i.y + 4, FT(33, 700), RED);
          text('in ' + ovs(i.n) + ' overs', xo + w + 10, i.y + 4, FT(17, 500), state.SOFT);
        }
      });
    });

    labels.forEach((f) => f());

    // Subtle Keen-Eye Signature Motif (plus optional spotlight when spoiler toggled)
    if (C.drawSeriesMotif) {
      C.drawSeriesMotif(ctx, M, t, Boolean(opts.revealMotif));
    }

    // WHO PLAYED grid (dynamically positioned below the last Test, guaranteed zero overlap!)
    const y0 = M.whoY;
    const rowH = M.whoRowH || 23.4;
    text('WHO PLAYED', 22, y0 - 20, FT(26, 700), state.INK, 'left', ease(t / 0.4));
    fit('Runs, and wickets after the dot. A blank is a Test not played.', 190, y0 - 21, FT(17.5, 500), state.SOFT, 'left', 868, ease(t / 0.4));

    const nameColW = 128;
    const availGridW = 492 - nameColW - 4;
    const gap = 4;
    const cw2 = Math.min(92, Math.floor((availGridW - (nTests - 1) * gap) / Math.max(1, nTests)));
    const gridTotalW = nTests * cw2 + (nTests - 1) * gap;

    // Place winning team on left if decisive, or teams[0] left / teams[1] right consistently
    const order = [0, 1];
    order.forEach((s, colIdx) => {
      const x = colIdx ? 566 : 22;
      const L = (M.who && M.who[s]) || [];
      const xn = x + 492 - gridTotalW;
      const cellFont = nTests >= 5 ? FT(13.5, 600) : FT(14.5, 600);

      (M.tests || []).forEach((q, n) => {
        const hdr = CAP(q.city || '').slice(0, 3);
        text(hdr, xn + n * (cw2 + gap) + cw2 / 2, y0, FT(12.5, 700), state.SOFT, 'center', ease((t - q.t) / 0.3));
      });

      L.forEach((r, k) => {
        const y = y0 + 8 + k * rowH;
        const cells = r.slice(1);
        const fIdx = cells.findIndex((v) => v);
        const firstT = fIdx >= 0 && M.tests[fIdx] ? M.tests[fIdx].t : 0;
        const fa = ease((t - firstT) / 0.3);
        fit(r[0], x, y + rowH * 0.68, FT(15.5, 600), state.INK, 'left', xn - x - 6, fa);

        cells.forEach((v, n) => {
          if (!v || !M.tests[n]) return;
          const a = ease((t - M.tests[n].t - 0.018 * k) / 0.3);
          if (a <= 0) return;
          const X = xn + n * (cw2 + gap);
          ctx.save();
          ctx.globalAlpha = a;
          const weight = clamp((v[0] + v[1] * 22) / 190);
          box(X, y, cw2, rowH - 3, mixC(state.BG, M.col[s], 0.18 + 0.48 * weight));
          const label = (v[2] ? v[0] : '-') + (v[1] ? ' · ' + v[1] : '');
          fit(label, X + cw2 / 2, y + rowH * 0.66, cellFont, state.INK, 'center', cw2 - 6);
          ctx.restore();
        });
      });

      text(
        `${M.teams[s]} used ${L.length} players`,
        x,
        y0 + 10 + L.length * rowH + 20,
        FT(18, 700),
        M.txt[s],
        'left',
        ease((t - M.done) / 0.4)
      );
    });
  }

  window.TCA = window.TCA || {};
  window.TCA.prepSeries = prepSeries;
  window.TCA.drawSeries = drawSeries;
})();
