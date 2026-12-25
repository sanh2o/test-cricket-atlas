/* Test Cricket Atlas — Generalized Interactive Dense Test Card Engine
   Extends Iteration 6's 5b_testcard.js for 3–6 day Tests (incl. washouts), 2–4 innings,
   wins / draws / Tied Tests, and optional wall vs match summary footer. */
(() => {
  'use strict';

  function cardTest(M) {
    if (M.C) return M.C;
    const O = M.overs || [];
    const D = M.days || [];
    const nd = Math.max(1, D.length);
    const rh = Math.min(134, Math.floor(668 / nd));
    const stripScale = Math.min(1, rh / 134);
    const topOff = Math.round(42 * stripScale);
    const C = (M.C = { y0: 288, rh, nd, stripScale, topOff });

    C.X = (g) => {
      if (!O.length) return 22;
      const idx = Math.max(0, Math.min(O.length - 1, Math.floor(g)));
      const o = O[idx];
      return 22 + ((o.x + (g - Math.floor(g)) * M.tw) * 1036) / 926;
    };

    // Bowlers by end: spells are runs of alternating overs within an innings/day
    C.sp = [];
    [0, 1].forEach((z) => {
      let c = null;
      O.forEach((o) => {
        if (o.o % 2 !== z) return;
        if (!o.w) { c = null; return; } // bowler of this over is not recorded
        const dObj = D[o.day - 1];
        const r = dObj && dObj.rain;
        const brk =
          r &&
          o.slot >= Math.floor(r[0]) &&
          c &&
          c.day === o.day &&
          c.z <= o.g - 1 &&
          O[c.z] &&
          O[c.z].slot < Math.floor(r[0]);
        const wk = (o.k || []).filter((q) => q[2] !== 'run out').length;
        if (c && c.w === o.w && c.day === o.day && c.i === o.i && !brk) {
          c.z = o.g;
          c.r += o.r;
          c.k += wk;
          c.n++;
        } else {
          C.sp.push(
            (c = {
              w: o.w,
              day: o.day,
              i: o.i,
              sd: 1 - o.sd,
              e: z,
              a: o.g,
              z: o.g,
              r: o.r,
              k: wk,
              n: 1
            })
          );
        }
      });
    });

    // Batter stays sliced at stumps (safely skips washout days with 0 overs!)
    C.st = [];
    (M.stay || []).forEach((q) => {
      D.forEach((d, n) => {
        const firstOv = O.find((o) => o.day === n + 1);
        if (!firstOv || !d.overs) return;
        const f = firstOv.g;
        const l = f + d.overs;
        const x = Math.max(q.a, f);
        const z = Math.min(q.z, l);
        if (z > x) {
          C.st.push({ q, day: n + 1, x, z, first: x === q.a, last: z === q.z });
        }
      });
    });

    // Top 5 turning-point overs
    const P = (k) => (k ? O[k - 1].p : M.p0 || [0.35, 0.3, 0.35]);
    C.big = O.map((o, k) => ({
      o,
      a: P(k),
      z: o.p || [0.33, 0.34, 0.33],
      d: Math.max(...[0, 1, 2].map((j) => Math.abs((o.p ? o.p[j] : 0.33) - P(k)[j])))
    }))
      .sort((a, b) => b.d - a.d)
      .slice(0, 5)
      .sort((a, b) => a.o.g - b.o.g);

    return C;
  }

  function howT(k, q) {
    const bw = (q && q[0]) || '';
    const fl = (q && q[1]) || '';
    const map = {
      caught: fl === '' ? `c b ${bw}` : `c ${fl} b ${bw}`,
      'caught and bowled': `c & b ${bw}`,
      lbw: `lbw ${bw}`,
      bowled: `b ${bw}`,
      stumped: `st ${fl} b ${bw}`,
      'run out': fl ? `run out ${fl}` : 'run out',
      'hit wicket': `hit wkt b ${bw}`
    };
    return map[k] || k || '';
  }

  function drawCardTest(M, t, ce) {
    const K = window.TCA;
    const { ease, mixC, state, FT, CAP, text, fit, box, tipbar, RED, DRAW_GREY, SEL, bowl } = K;
    const G = state.G;
    const C = cardTest(M);
    const tt = t - M.cardAt;
    const cl = (k) => ease((tt - 1.55 - k * 0.15) / 0.5);
    const O = M.overs || [];
    const TC = [M.col[0], DRAW_GREY, M.col[1]];
    const cs = [mixC('#FFFFFF', M.col[0], 0.24), mixC('#FFFFFF', M.col[1], 0.22)];
    const dm = SEL.p ? (q) => (q === SEL.p ? 1 : 0.22) : () => 1;

    // Header
    const h = cl(0);
    fit(`${M.event}, ${M.place}, ${M.date}`, 22, 48, FT(23, 500), state.SOFT, 'left', 1036, h);
    const headline =
      M.resultHeadline ||
      (M.outcomeType === 'tie' ? 'TIED' : M.outcomeType === 'draw' ? 'DRAWN' : CAP((M.winner || '') + ' WIN'));
    const headCol =
      M.outcomeType === 'win' && (M.winnerIdx === 0 || M.winnerIdx === 1)
        ? M.txt[M.winnerIdx]
        : M.outcomeType === 'tie'
        ? RED
        : state.INK;
    const dw = fit(CAP(headline), 21, 104, FT(50, 700), headCol, 'left', 440, h);
    const ts = (s) =>
      (M.inn || [])
        .filter((q) => q.sd === s)
        .map((q) => q.R + (q.W < 10 ? '/' + q.W : '') + (q.dec ? ' dec' : ''))
        .join(' & ');
    fit(CAP(M.teams[0]) + ' ' + ts(0), 42 + dw, 80, FT(22.5, 700), M.txt[0], 'left', 1016 - dw, h);
    fit(CAP(M.teams[1]) + ' ' + ts(1), 42 + dw, 106, FT(22.5, 700), M.txt[1], 'left', 1016 - dw, h);

    // Top 5 turning-point overs
    fit(
      `The five overs that moved it most. ${M.teams[0]} win, draw, ${M.teams[1]} win — before and after.`,
      22,
      142,
      FT(19.5, 500),
      state.SOFT,
      'left',
      1036,
      h
    );
    C.big.forEach((b, k) => {
      const x = 22 + k * 208;
      const o = b.o;
      G.save();
      G.globalAlpha = h;
      tipbar(x, 162, 184, [
        b.a.map((v, j) => [v, TC[j]]),
        b.z.map((v, j) => [v, TC[j]])
      ]);
      const wLabel =
        o.k && o.k[0]
          ? o.k.map((q) => q[0]).join(', ') + ' out'
          : o.r === 0
          ? 'maiden'
          : o.r === 1
          ? '1 run'
          : o.r + ' runs';
      fit('Day ' + o.day + ', ' + wLabel, x, 213, FT(17.5, 700), state.INK, 'left', 196);
      const j = [0, 1, 2].sort((p, q) => Math.abs(b.z[q] - b.a[q]) - Math.abs(b.z[p] - b.a[p]))[0];
      fit(
        [M.teams[0] + ' win', 'Draw', M.teams[1] + ' win'][j] +
          ' ' +
          Math.round(b.a[j] * 100) +
          '% to ' +
          Math.round(b.z[j] * 100) +
          '%',
        x,
        234,
        FT(15.5, 500),
        state.SOFT,
        'left',
        196
      );
      G.restore();
    });

    // Day strips: odds ribbon + batter stays + bowling spells
    const stripScale = C.stripScale || Math.min(1, C.rh / 134);
    (M.days || []).forEach((d, n) => {
      const y = C.y0 + n * C.rh + C.topOff;
      const L = O.filter((o) => o.day === n + 1);
      if (!L.length) return;
      const kw = (M.tw * 1036) / 926;

      let a = cl(1);
      G.save();
      G.globalAlpha = a;
      const barH = 15.5 * stripScale;
      L.forEach((o) => {
        let yy = y + 5;
        (o.p || [0.33, 0.34, 0.33]).forEach((v, j) => {
          const x = C.X(o.g);
          const hh = v * barH;
          if (hh > 0.05) box(x, yy, kw + 0.4, hh + 0.3, TC[j]);
          yy += hh;
        });
      });
      G.restore();

      a = cl(2);
      G.save();
      G.globalAlpha = a;
      const stH = 12.5 * stripScale;
      const stStep = 14 * stripScale;
      const stBase = y + 7 + barH + 2;
      C.st
        .filter((q) => q.day === n + 1)
        .forEach((s) => {
          const x = C.X(s.x);
          const z = s.z === Math.floor(s.z) ? C.X(s.z - 1e-6) : C.X(s.z);
          const w = Math.max(2, z - x - 1.5);
          const yy = stBase + s.q.l * stStep;
          G.save();
          G.globalAlpha *= dm(s.q.p);
          box(x, yy, w, stH, cs[s.q.sd]);
          if (s.last && s.q.out) box(x + w - 2.6, yy, 2.6, stH, RED);
          const lb = s.q.p + (s.last ? ' ' + s.q.r + (s.q.out ? '' : '*') + ' (' + s.q.b + ')' : '');
          if (w > 26) fit(w > 70 || !s.last ? lb : s.q.p, x + 3, yy + stH * 0.8, FT(11 * stripScale, 600), state.INK, 'left', w - 7);
          G.restore();
        });

      const spBase = stBase + stStep * 2 + 2;
      const spH = 10.5 * stripScale;
      const spStep = 12 * stripScale;
      if (n === 0 && M.source === 'scorecard-reconstructed') {
        fit('Bowling order over by over is not on the scorecard, so no spells are drawn.', 25, spBase + spH, FT(12 * stripScale, 500), state.SOFT, 'left', 700);
      }
      C.sp
        .filter((s) => s.day === n + 1)
        .forEach((s) => {
          const x = C.X(s.a);
          const w = Math.max(2, C.X(s.z) - x + kw - 1.5);
          const yy = spBase + s.e * spStep;
          G.save();
          G.globalAlpha *= dm(s.w);
          const bw = ((M.bowlers && M.bowlers[s.sd]) || []).find((q) => q[0] === s.w);
          const c = bowl.STYLE[bw ? bw[2] : 'other'].col;
          box(x, yy, w, spH, mixC('#FFFFFF', c, 0.36));
          box(x, yy, Math.min(2, w), spH, c);
          const f = s.w + ' ' + s.n + '-' + s.k + '-' + s.r;
          G.font = FT(9.8 * stripScale, 500);
          if (M.source === 'scorecard-reconstructed') fit(s.w + ' ' + (O[s.a].k || []).length + ' for ' + s.r, x + w + 4, yy + spH * 0.84, FT(11 * stripScale, 600), state.INK, x > 940 ? 'right' : 'left', 0);
          else if (w > 18) fit(w > G.measureText(f).width * 0.8 + 6 ? f : s.w, x + 3, yy + spH * 0.84, FT(9.8 * stripScale, 500), state.INK, 'left', w - 6);
          G.restore();
        });
      G.restore();
    });

    // Special overs, named above the letters
    (M.strips || []).forEach((S) => {
      const y = C.y0 + (S.day - 1) * C.rh + C.topOff;
      S.inn.x.forEach(([k, w, hat]) => {
        if (k < S.from || k >= S.to) return;
        const x = C.X(S.L[k].g) + (M.tw * 1036) / 1852;
        const s = hat ? 'HAT-TRICK' : w > 2 ? w + ' in the over' : String(w);
        text(s, Math.min(x, 1052), y - 26, FT(w > 2 || hat ? 13 : 11.5, 700), RED, w > 2 && x > 960 ? 'right' : 'center', cl(1));
      });
    });

    // Highlight selected over/spell
    if (SEL.a !== null && O[SEL.a] && O[SEL.z]) {
      const q = Math.min(SEL.a, SEL.z);
      const z = Math.max(SEL.a, SEL.z);
      const n = O[q].day - 1;
      const x = C.X(q);
      const y = C.y0 + n * C.rh + 4;
      G.save();
      G.globalAlpha = 0.16;
      box(x - 1, y, Math.max(8, C.X(z) - x + (M.tw * 1036) / 926 + 2), C.rh - 10, state.INK);
      G.restore();
    }

    // Scorecards (2 to 4 innings in 2x2 grid)
    const HT = (C.hit = []);
    const yT = [992, 1324];
    (M.inn || []).forEach((q, i) => {
      const a = cl(3);
      if (a <= 0) return;
      const x = i % 2 ? 566 : 22;
      const W = 492;
      const y0 = yT[i > 1 ? 1 : 0];
      const batList = (M.bat && M.bat[i]) || [];
      const bowlList = (M.bowl && M.bowl[i]) || [];
      const bt = batList.filter((b) => b[1] !== null);
      const dn = batList.filter((b) => b[1] === null).map((b) => b[0]);
      const totalRows = bt.length + (dn.length ? 1 : 0) + bowlList.length + 2;
      const RH = Math.min(15.4, Math.floor(310 / Math.max(12, totalRows)));

      let y = y0;
      G.save();
      G.globalAlpha = a;
      const HD = FT(12, 700);
      const nTxt = (s, xx, yy, w = 500, c = state.INK) => text('' + s, x + xx, yy, FT(13.5, w), c, 'right');
      fit(
        CAP(M.teams[q.sd]) + ' ' + q.R + (q.W < 10 ? '/' + q.W : '') + (q.dec ? ' DEC' : '') + (q.fo ? ' (F/O)' : ''),
        x,
        y,
        FT(15, 700),
        M.txt[q.sd],
        'left',
        335
      );
      ['R', 'B', '4S', '6S', 'SR'].forEach((s, k) => text(s, x + [372, 404, 432, 458, W][k], y, HD, state.SOFT, 'right'));
      box(x, y + 4, W, 1.4, state.INK);
      y += RH + 2;

      bt.forEach((b) => {
        HT.push([x, y, b[0]]);
        G.save();
        G.globalAlpha = a * dm(b[0]);
        fit(b[0], x, y, FT(13.5, 600), state.INK, 'left', 120);
        fit(b[5] ? howT(b[5], b[6]) : 'not out', x + 124, y, FT(12.5, 500), state.SOFT, 'left', 206);
        nTxt(b[1], 372, y, 700);
        nTxt(b[2], 404, y);
        nTxt(b[3] || '-', 432, y);
        nTxt(b[4] || '-', 458, y);
        nTxt(b[2] ? Math.round((b[1] / b[2]) * 100) : '-', W, y);
        G.restore();
        y += RH;
      });
      if (dn.length) {
        fit('Did not bat: ' + dn.join(', '), x, y, FT(12.5, 500), state.SOFT, 'left', W);
        y += RH;
      }
      y += 6;
      ['O', 'M', 'R', 'W', 'ECON'].forEach((s, k) => text(s, x + [330, 366, 404, 436, W][k], y, HD, state.SOFT, 'right'));
      text(CAP(M.teams[1 - q.sd]) + ' BOWLING', x, y, HD, state.SOFT);
      box(x, y + 4, W, 1.4, state.INK);
      y += RH + 2;
      bowlList.forEach((b) => {
        HT.push([x, y, b[0]]);
        G.save();
        G.globalAlpha = a * dm(b[0]);
        fit(b[0], x, y, FT(13.5, 600), state.INK, 'left', 260);
        nTxt(Math.floor(b[1] / 6) + (b[1] % 6 ? '.' + (b[1] % 6) : ''), 330, y);
        nTxt(b[4] || '-', 366, y);
        nTxt(b[2], 404, y);
        nTxt(b[3] || '-', 436, y, 700);
        nTxt(b[1] ? ((b[2] / b[1]) * 6).toFixed(1) : '-', W, y);
        G.restore();
        y += RH;
      });
      G.restore();
    });

    // Bottom section: THE WALL (when wallMode === 'wall') OR Match Summary Card (when wallMode === 'none')
    const a = cl(4);
    if (a > 0) {
      G.save();
      G.globalAlpha = a;
      if (M.hasWall) {
        const x = 672;
        text(M.wallTitle || 'THE WALL', x, 1668, FT(25, 700), state.INK);
        const notes = M.wallNotes && M.wallNotes.length ? M.wallNotes : [
          'The last ' + Math.floor(M.legal / 6) + '.' + (M.legal % 6) + ' overs. A brick is a ball.',
          'Pale: a run. White: four. Red edge: dropped.'
        ];
        notes.slice(0, 6).forEach((s, k) => fit(s, x, 1700 + k * 28, FT(19, 500), k < 2 ? state.INK : state.SOFT, 'left', 386));
      } else {
        box(22, 1664, 1036, 1.4, state.INK);
        const title = M.outcomeType === 'tie' ? 'DEAD-EVEN FINISH' : M.outcomeType === 'draw' ? 'MATCH SUMMARY' : CAP(M.result || 'MATCH SUMMARY');
        fit(title, 22, 1704, FT(26, 700), headCol, 'left', 1036);
        const line1 = (M.end && M.end[0]) || M.result || '';
        fit(line1, 22, 1742, FT(21, 600), state.INK, 'left', 1036);
        const line2 = M.sourceNote || (M.source === 'cricsheet' ? 'Source: Cricsheet ball-by-ball JSON.' : 'Source: Scorecard-reconstructed pre-Cricsheet classic.');
        fit(line2, 22, 1778, FT(17.5, 500), state.SOFT, 'left', 1036);
        fit('Interactive card: tap any over, drag across a day for a spell, or tap any batter/bowler name.', 22, 1816, FT(17.5, 600), state.INK, 'left', 1036);
      }
      G.restore();
    }
  }

  window.TCA = window.TCA || {};
  window.TCA.cardTest = cardTest;
  window.TCA.howT = howT;
  window.TCA.drawCardTest = drawCardTest;
})();
