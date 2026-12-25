/* Test Cricket Atlas — Bowling strip, special overs and run-rate tide
   Shared by the Series and Test engines. One innings (or one day of it) at a time:
     lanes  : who bowled, one lane per end. Tint = seam / spin / other, initials at each change.
     ball   : a cherry ball where a new ball starts, with a sheen that wears off over 15 overs.
     marks  : 2 wickets in an over (quiet), 3 (louder), hat-trick (named), collapse (bracket).
     tide   : pale wash behind the letters, as high as the run rate around that over. */
(() => {
  'use strict';

  const STYLE = {
    seam: { col: '#0F8088', name: 'seam' },
    spin: { col: '#8A4FB0', name: 'spin' },
    other: { col: '#7D786D', name: 'other' }
  };
  const CHERRY = '#A3142A';
  const SHINE = 15; // overs a new ball is shown as new
  const LOW = 80; // all out for this or fewer is called out beside the line
  const LANE = { h: 8.6, gap: 1 };
  const lanesH = (h = LANE.h) => 2 * h + LANE.gap;

  /* Run rate around each over: mean of up to 11 overs centred on it, as runs per six balls.
     Reconstructed innings have invented over-by-over runs, so they get their true flat average. */
  function tideOf(inn, runs) {
    const n = runs.length;
    const k6 = 6 / (inn.bpo || 6);
    if (inn.rec) {
      const mean = (runs.reduce((a, b) => a + b, 0) / Math.max(1, n)) * k6;
      return runs.map(() => mean);
    }
    return runs.map((_, k) => {
      const a = Math.max(0, k - 5);
      const b = Math.min(n, k + 6);
      let s = 0;
      for (let j = a; j < b; j++) s += runs[j];
      return s / (b - a);
    });
  }

  /* Spells: same bowler, same end, over after over. `cuts` are overs where play restarted. */
  function spellsOf(b, cuts = []) {
    const out = [];
    [0, 1].forEach((end) => {
      let c = null;
      for (let k = end; k < b.length; k += 2) {
        const broke = c && cuts.some((q) => q > c.z && q <= k);
        if (c && c.b === b[k] && !broke) c.z = k;
        else out.push((c = { b: b[k], end, a: k, z: k }));
      }
    });
    return out;
  }

  const ballAge = (inn, k) => {
    let s = 0;
    (inn.nb || [0]).forEach((q) => { if (q <= k) s = q; });
    return k - s;
  };

  /* A 'ball' event is certain when reported or at the start of an innings; otherwise it was only due. */
  const isDue = (M, v) => v[3] !== 'reported' && !(M.overs[v[1]] && M.overs[v[1]].o === 0);

  function drawTide(I, X, y, upto, perRun, a = 1) {
    const { state, clamp, faint } = window.TCA;
    const G = state.G;
    const T = I.tide;
    const end = Math.min(T.length, upto);
    if (end <= I.from || a <= 0) return;
    const H = (k) => Math.min(9, T[clamp(k, I.from, I.to - 1)]) * perRun;
    const last = Math.min(I.to, Math.ceil(end));
    const path = () => {
      G.beginPath();
      G.moveTo(X(I.from), y);
      G.lineTo(X(I.from), y - H(I.from));
      for (let k = I.from; k < last; k++) G.lineTo(X(k) + I.tw / 2, y - H(k));
      const xe = Math.min(X(last - 1) + I.tw, X(I.from) + (end - I.from) * I.tw);
      G.lineTo(xe, y - H(last - 1));
      G.lineTo(xe, y);
      G.closePath();
    };
    G.save();
    G.globalAlpha *= a;
    path();
    G.fillStyle = faint(0.085);
    G.fill();
    // Above five an over the crest darkens a little: that is attack, not just scoring
    G.beginPath();
    G.rect(X(I.from) - 2, y - 400, X(last - 1) + I.tw - X(I.from) + 4, 400 - 5 * perRun);
    G.clip();
    path();
    G.fillStyle = faint(0.13);
    G.fill();
    G.restore();
  }

  function pill(s, x, y, size, col, ink, place) {
    const { state, FT, text } = window.TCA;
    const G = state.G;
    G.font = FT(size, 700);
    const w = G.measureText(s).width + size * 0.7;
    x = place ? place(w) : x;
    G.fillStyle = col;
    G.beginPath();
    if (G.roundRect) G.roundRect(x - w / 2, y - size * 0.92, w, size * 1.22, size * 0.3);
    else G.rect(x - w / 2, y - size * 0.92, w, size * 1.22);
    G.fill();
    text(s, x, y, FT(size, 700), ink, 'center');
    return w;
  }

  /* I: {inn, b, bowlers, tw, from, to, spells}; X(k): left edge of over k; y: top of the lanes. */
  function drawLanes(I, X, y, upto, opt = {}) {
    const { state, mixC, FT, fit, box, line, disc, clamp } = window.TCA;
    const G = state.G;
    const h = opt.h || LANE.h;
    const end = Math.min(I.to, upto);
    if (end <= I.from) return;
    const xEnd = X(I.from) + (end - I.from) * I.tw;
    G.save();
    I.spells.forEach((s) => {
      if (s.z < I.from || s.a >= end) return;
      const x0 = X(s.a);
      // The same end is idle every other over: run the block up to the next change
      const x1 = Math.min(X(s.z) + 2 * I.tw, xEnd);
      if (x1 <= x0) return;
      const yy = y + s.end * (h + LANE.gap);
      if (s.b < 0) {
        G.save();
        G.beginPath();
        G.rect(x0, yy, x1 - x0, h);
        G.clip();
        G.globalAlpha *= 0.34;
        for (let x = x0 - h; x < x1; x += 6) line(x, yy + h, x + h, yy, state.SOFT, 0.8);
        G.restore();
        return;
      }
      const w = I.bowlers[s.b];
      const c = STYLE[w[2]].col;
      box(x0 + 0.35, yy, Math.max(0.8, x1 - x0 - 0.7), h, mixC(state.BG, c, 0.4));
      box(x0 + 0.35, yy, Math.min(1.5, x1 - x0), h, c);
      const room = x1 - x0 - 2.9;
      if (room > 2.4) fit(w[1], x0 + 2.5, yy + h * 0.83, FT(h * 0.98, 700), mixC(c, '#14141C', 0.62), 'left', room);
    });

    if (I.inn.rec && I.from === 0 && end > 30) {
      fit('bowling order not on the scorecard', X(0) + 14, y + h + 3.4, FT(h * 1.12, 500), state.SOFT, 'left', 0, 1, state.BG);
    }

    // New ball: sheen on the top edge of the lanes, gone after 15 overs. Hollow when only "due"
    (I.inn.nb || []).forEach((q) => {
      const a = Math.max(q, I.from);
      const b = Math.min(q + SHINE, I.to, Math.ceil(end));
      for (let k = a; k < b; k++) {
        G.globalAlpha = (opt.a === undefined ? 1 : opt.a) * (1 - (k - q) / SHINE) * 0.95;
        box(X(k), y - 2.6, I.tw * (q ? 0.62 : 1.02), 1.9, CHERRY);
      }
      G.globalAlpha = opt.a === undefined ? 1 : opt.a;
      if (q >= I.from && q < end) {
        const r = opt.r || 3.1;
        if (q) disc(X(q), y - 1.7, r - 0.4, state.BG, CHERRY, 1.3);
        else disc(X(q), y - 1.7, r, CHERRY);
      }
    });
    G.restore();
  }

  /* Behind the letters: a faint column through every special over, so the eye finds it when zoomed. */
  function drawColumns(I, X, yTop, yBot, upto) {
    const { box, faint } = window.TCA;
    I.inn.x.forEach(([k, n, hat]) => {
      if (k < I.from || k >= I.to || k + 0.8 > upto) return;
      const w = Math.max(I.tw, 4);
      box(X(k) + I.tw / 2 - w / 2, yTop, w, yBot - yTop, hat || n > 2 ? 'rgba(216,38,58,.26)' : 'rgba(216,38,58,.13)');
    });
  }

  function drawMarks(I, X, y, upto, opt = {}) {
    const { state, RED, FT, fit, line } = window.TCA;
    const G = state.G;
    const f = opt.f || 8.6;
    const z = I.inn.z;
    if (z && z[1] >= I.from && z[0] < I.to && upto > z[0]) {
      const x0 = X(Math.max(z[0], I.from));
      const done = upto >= z[1] + 1;
      const x1 = X(Math.min(z[1], I.to - 1, Math.floor(upto - 0.001))) + I.tw;
      line(x0, y + 2.6, x1, y + 2.6, RED, 1.5);
      line(x0, y - 0.4, x0, y + 3.3, RED, 1.5);
      if (done && z[1] < I.to) {
        line(x1, y - 0.4, x1, y + 3.3, RED, 1.5);
        const s = z[2] + ' wickets for ' + z[3] + ' runs';
        const right = x1 + 135 < (opt.xMax || 1000);
        fit(s, right ? x1 + 5 : x0 - 5, y + 6.2, FT(f * 1.3, 700), RED, right ? 'left' : 'right', 150);
      }
    }
    I.inn.x.forEach(([k, n, hat]) => {
      if (k < I.from || k >= I.to || k + 0.8 > upto) return;
      const x = X(k) + I.tw / 2;
      const by = y + f + 1.6;
      // Slide a label aside when the next special over would sit under it
      const place = (w) => {
        let c = x;
        I.inn.x.forEach(([j]) => {
          const xj = X(j) + I.tw / 2;
          if (j > k && xj - 5 < c + w / 2) c = Math.max(x - w / 2 + 3, xj - 5 - w / 2);
          if (j < k && xj + 5 > c - w / 2) c = Math.min(x + w / 2 - 3, xj + 5 + w / 2);
        });
        return c;
      };
      if (hat) {
        const w = I.b[k] >= 0 ? I.bowlers[I.b[k]][0].toUpperCase() + ' ' : '';
        pill(w + 'HAT-TRICK', x, by + 1.6, f * 1.22, RED, '#FFFFFF', place);
      } else if (n > 2) pill(n + ' IN THE OVER', x, by + 1, f * 1.05, RED, '#FFFFFF', place);
      else fit(String(n), x, by, FT(f, 700), RED, 'center', 0);
    });
  }

  function legend(x, y, size = 15.5, wash = 1) {
    const { state, FT, text, box, disc, mixC } = window.TCA;
    const G = state.G;
    let X = x;
    const say = (s, c) => { X += text(s, X, y, FT(size, 500), c || state.SOFT); };
    say('Below that, who bowled from each end: ');
    ['seam', 'spin', 'other'].forEach((k) => {
      const c = STYLE[k].col;
      box(X, y - size * 0.68, 20, size * 0.78, mixC(state.BG, c, 0.4));
      box(X, y - size * 0.68, 2, size * 0.78, c);
      X += 25;
      say(k + '   ', mixC(c, '#14141C', 0.35));
    });
    disc(X + 4, y - size * 0.3, 3.6, CHERRY);
    G.globalAlpha *= 1;
    X += 12;
    say('new ball   ');
    disc(X + 4, y - size * 0.3, 3.2, state.BG, CHERRY, 1.4);
    X += 12;
    say('next one due   ');
    text('Wash behind the letters: run rate.', X, y, FT(size, 500), state.SOFT, 'left', wash);
  }

  /* Plain-text summary of one over, for the tap / hover note. */
  function describe(I, k) {
    const { escHtml } = window.TCA;
    const w = I.b[k] >= 0 ? I.bowlers[I.b[k]] : null;
    const age = ballAge(I.inn, k);
    const out = [w ? `${escHtml(w[0])} (${STYLE[w[2]].name})` : 'Bowler not recorded'];
    if (!I.inn.rec) {
      out.push(`run rate around here ${I.tide[k].toFixed(1)}`);
      out.push(age < 80 && k < 80 ? `ball ${age + 1} over${age ? 's' : ''} old` : `new ball due ${age} over${age === 1 ? '' : 's'} ago`);
    }
    const m = I.inn.x.find((q) => q[0] === k);
    if (m) out.push(m[2] ? 'hat-trick' : `${m[1]} wickets in the over`);
    return out;
  }

  window.TCA = window.TCA || {};
  window.TCA.bowl = { STYLE, CHERRY, SHINE, LOW, LANE, lanesH, tideOf, spellsOf, ballAge, isDue, drawTide, drawLanes, drawColumns, drawMarks, legend, describe };
})();
