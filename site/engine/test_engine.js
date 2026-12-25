/* Test Cricket Atlas — Generalized Test Match Longhand Film Engine
   Extends Iteration 6's 5_test.js for 3–6 day Tests (including washout days),
   wins / draws / Tied Tests (dead-even 50/50 final bar!), and optional Day-5 brick wall. */
(() => {
  'use strict';

  function overAt(M, t) {
    const O = M.overs || [];
    let a = 0;
    let b = O.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (O[m].t1 !== undefined && O[m].t1 <= t) a = m + 1;
      else b = m;
    }
    return a ? O[a - 1] : null;
  }

  function inkT(M, o) {
    const { clamp, mixC, state } = window.TCA;
    const p = o.p || [0.33, 0.34, 0.33];
    const m = Math.max(p[0], p[1], p[2]);
    const k = p.indexOf(m);
    const s = [p[0], p[1], p[2]].sort((a, b) => b - a)[1];
    const c = k === 1 ? '#4A4A54' : mixC('#4A4A54', M.col[k ? 1 : 0], clamp((m - s) / 0.14));
    return mixC(c, state.PAPER, 0.5 * (o.age || 0));
  }

  function yF(M, d, e) {
    const { lerp } = window.TCA;
    const nd = Math.max(1, (M.days || []).length);
    const stepFull = nd <= 5 ? 172 : 146; // room for letters, bowling strip and names
    const stepSq = nd <= 5 ? 102 : 88;
    const startY = nd <= 5 ? 560 : 542;
    return startY + d * lerp(stepFull, stepSq, e);
  }

  function prepTest(M) {
    const C = window.TCA;
    const { clamp, overPts, ensureMatchColors, FT, T0X, bowl } = C;
    if (M.ready) return M;

    ensureMatchColors(M);
    M.fmt = 'Test';
    M.CH = 1920;
    M.tossed = 1;
    M.hasWall = M.wallMode === 'wall' && Array.isArray(M.wall) && M.wall.length > 0;

    const O = M.overs || [];
    const D = M.days || [];
    const mx = Math.max(
      60,
      ...D.map((d) => (d.overs || 0) + (d.rain ? d.rain[1] : 0))
    );
    M.tw = 926 / mx;
    M.events = M.events || [];

    const nb = M.events.filter((e) => e[0] === 'ball').map((e) => e[1]);
    let age = 0;
    O.forEach((o, k) => {
      const dObj = D[o.day - 1] || { overs: 90, rain: null, wear: 0 };
      const r = dObj.rain;
      o.sx = o.slot + (r && o.slot >= Math.floor(r[0]) ? r[1] : 0);
      o.x = o.sx * M.tw;
      age = !k || O[k - 1].i !== o.i || nb.includes(o.g) ? 0 : age + 1;
      o.age = clamp(age / 80);
      o.pts = overPts(o, M.tw, M.events.some((e) => e[0] === 'hurt' && e[1] === o.g));
    });

    // Bowling strip: spells restart after stumps and rain; a segment is one unbroken stretch of play
    M.strips = [];
    (M.inn || []).forEach((q, n) => {
      const L = O.filter((o) => o.i === n + 1);
      if (!L.length) return;
      q.x = q.x || [];
      const bowlers = (M.bowlers && M.bowlers[1 - q.sd]) || [];
      const b = L.map((o) => (o.w ? bowlers.findIndex((w) => w[0] === o.w) : -1));
      const cuts = [];
      L.forEach((o, k) => {
        if (k && (o.day !== L[k - 1].day || o.sx - L[k - 1].sx > 1.01)) cuts.push(k);
      });
      const base = { inn: q, b, bowlers, spells: bowl.spellsOf(b, cuts), tide: bowl.tideOf(q, L.map((o) => o.r)), L };
      [0, ...cuts].forEach((from, j) => {
        M.strips.push({ ...base, tw: M.tw, from, to: j < cuts.length ? cuts[j] : L.length, day: L[from].day });
      });
    });

    // Timing
    let t = 0;
    let capEnd = 0;
    const caps = [];
    const need = (s) => 0.82 + 0.036 * String(s).length;
    const say = (at, s) => {
      caps.push({ t: at, s });
      capEnd = at + need(s);
    };

    const from = M.hasWall ? M.wall[0].g : Infinity;
    const cp = new Map(M.caps0 || (M.caps0 = M.caps || []));
    const wt = (o) =>
      1 +
      3.0 * ((o.k && o.k.length) || 0) +
      0.16 * ((o.f || 0) + 2 * (o.s || 0)) +
      (M.events.some((e) => e[1] === o.g) ? 2.2 : 0);
    const preWallOvers = O.filter((o) => o.g < from);
    const sum = Math.max(1, preWallOvers.reduce((s, o) => s + wt(o), 0));
    const u = (M.hasWall ? 19.5 : 23.0) / sum;

    (M.open || [`${M.teams[0]} v ${M.teams[1]}.`]).forEach((s) => {
      say(t, s);
      t += 2.5;
    });
    M.play = t;
    M.dayT = new Array(D.length).fill(undefined);
    M.rainWin = {};

    // Helper to schedule washout days (days with 0 overs) cleanly in chronological order
    let nextDayToOpen = 0;
    const openDaysUpTo = (targetDayIdx) => {
      while (nextDayToOpen <= targetDayIdx && nextDayToOpen < D.length) {
        if (M.dayT[nextDayToOpen] === undefined) {
          if (nextDayToOpen > 0) t += 0.42;
          M.dayT[nextDayToOpen] = t;
          const dObj = D[nextDayToOpen];
          if ((dObj.overs || 0) === 0 && dObj.rain) {
            M.rainWin[nextDayToOpen] = [t, t + 1.35];
            t += 1.35;
          }
        }
        nextDayToOpen++;
      }
    };

    O.forEach((o, k) => {
      if (o.g > from) return;
      const pv = O[k - 1];
      const dayIdx = o.day - 1;
      if (!pv || pv.day !== o.day) {
        openDaysUpTo(dayIdx);
      } else if (pv.i !== o.i) {
        t += 0.5;
      }

      const dObj = D[dayIdx];
      const rn = dObj && dObj.rain;
      if (rn && dObj.overs > 0 && o.slot === Math.floor(rn[0]) && !M.rainWin[dayIdx]) {
        const s = cp.get(o.g);
        if (s) {
          t = Math.max(t, capEnd);
          say(t, s);
          cp.delete(o.g);
        }
        M.rainWin[dayIdx] = [t, t + 1.9];
        M.r0 = M.r0 === undefined ? t : M.r0;
        t += 1.9;
        M.r1 = t;
      }

      o.t0 = t;
      t += wt(o) * u;
      o.t1 = t;
      const s = cp.get(o.g);
      if (s) {
        if (t < capEnd - 0.05) {
          const d = capEnd - 0.05 - t;
          o.t1 += d;
          t += d;
        }
        say(o.t1, s);
      }
    });

    // Open any trailing days (e.g. final day washout)
    openDaysUpTo(D.length - 1);

    M.hurtAt = {};
    if (M.hasWall) {
      t += 0.2;
      M.sq = t;
      t += 1.0;
      const Wl = M.wall;
      const wc = new Map(M.wallcaps || []);
      const per = 11.4 / Math.max(1, Wl.length);
      let lg = 0;
      Wl.forEach((b, k) => {
        const s = wc.get(k + 1);
        if (s) {
          t = Math.max(t, capEnd - 0.1);
          say(t, s);
        }
        b.t = t;
        b.lg = lg;
        if (!b.ill) lg++;
        b.lgz = lg;
        t += per * (1 + (k < 10 ? 0.9 : 0) + (k > Wl.length - 10 ? 1.4 : 0));
      });
      M.legal = lg;
      M.sEnd = t;
      Wl.forEach((b) => { b.mk = 0; });
      M.events.forEach((v) => {
        if (v[0] === 'drop' && v[1] >= from) {
          const b = Wl.find((x) => x.g === v[1] && !x.r);
          if (b) b.mk = 1;
        }
      });
      O.filter((o) => o.g >= from).forEach((o) => {
        const L = Wl.filter((b) => b.g === o.g);
        if (!L.length) return;
        if (o.g > from) o.t0 = L[0].t;
        o.t1 = o.g === from ? o.t1 : L[L.length - 1].t + per;
      });
      // Determine wall batters dynamically from snap or wall deliveries
      const snapKeys = Object.keys(M.snap || {});
      const wallBats = snapKeys.length
        ? snapKeys.slice(0, 2)
        : [...new Set(Wl.map((b) => b.b))].slice(0, 2);
      M.wallBatters = wallBats;
      const rb = caps.find((c) => c.s && c.s.startsWith('Ashwin is hit'));
      if (rb) M.hurtAt['Ashwin, ribs'] = rb.t;
    } else {
      M.sq = 1e9;
      M.sEnd = t;
      M.legal = 0;
      M.wallBatters = [];
    }

    M.done = t + 0.7;
    if (M.end && M.end[0]) caps.push({ t: M.done + 0.25, s: M.end[0] });
    M.caps = caps;
    M.cardAt = M.done + 3.0;
    M.tourAt = M.cardAt + 2.5;
    M.dur = M.tourAt + 4.2;

    // Final odds vector: win [1,0,0]/[0,0,1], draw [0,1,0], tie [0.5,0,0.5]
    let finalOdds = M.finalOdds;
    if (!Array.isArray(finalOdds) || finalOdds.length !== 3) {
      if (M.outcomeType === 'tie' || M.winnerIdx === -2) finalOdds = [0.5, 0, 0.5];
      else if (M.outcomeType === 'win' && M.winnerIdx === 0) finalOdds = [1, 0, 0];
      else if (M.outcomeType === 'win' && M.winnerIdx === 1) finalOdds = [0, 0, 1];
      else finalOdds = [0, 1, 0];
    }
    M.finalOddsResolved = finalOdds;

    // Smooth odds & wake curves
    const HZ = 30;
    const N = Math.ceil(M.dur * HZ) + 2;
    M.wake = new Float32Array(N);
    M.sh = [0, 1, 2].map(() => new Float32Array(N));
    const p0 = M.p0 || [0.35, 0.3, 0.35];
    const p = p0.slice();
    let w = 0.2;
    const lastDayNum = D.length;
    for (let k = 0; k < N; k++) {
      const T = k / HZ;
      const o = overAt(M, T);
      const q = T >= M.done ? finalOdds : o ? o.p : p0;
      q.forEach((v, z) => {
        p[z] += ((v - p[z]) / HZ) / 0.45;
        M.sh[z][k] = p[z];
      });
      const e =
        (M.hasWall && T > M.sq && T < M.done)
          ? 0.85
          : o && o.k && o.k.length && T < o.t1 + 0.8
          ? 0.65
          : o && o.day === lastDayNum
          ? 0.46
          : 0.16;
      w += ((e - w) / HZ) / (e > w ? 0.8 : 2.4);
      M.wake[k] = w;
    }

    // Wicket batter labels positioned cleanly beneath each day line
    const tmpCtx = document.createElement('canvas').getContext('2d');
    M.names = [];
    D.forEach((_, d) => {
      const put = [];
      // Keep names clear of the hat-trick / three-in-the-over labels under the strip
      M.strips.filter((S) => S.day === d + 1).forEach((S) =>
        S.inn.x.forEach(([k, n, hat]) => {
          if ((n > 2 || hat) && k >= S.from && k < S.to) {
            const x = T0X + S.L[k].x + M.tw / 2;
            put.push([x - 66, 0, x + 66, 12]);
          }
        })
      );
      O.filter((o) => o.day === d + 1).forEach((o) => {
        (o.k || []).forEach((q) => {
          const s = q[0] + ' ' + q[1];
          tmpCtx.font = FT(17.5, 500);
          const wd = tmpCtx.measureText(s).width;
          const X = T0X + o.x + M.tw * 0.5;
          let best = 1e9;
          let r = null;
          for (let k = 0; k < 3; k++) {
            for (let z = -7; z <= 7; z++) {
              const x = clamp(X - wd / 2 + z * 12, T0X - 4, 1000 - wd);
              const R = [x - 5, k * 17, x + wd + 5, k * 17 + 16];
              let c = Math.abs(x + wd / 2 - X) + k * 15;
              put.forEach((pRect) => {
                c +=
                  Math.max(0, Math.min(R[2], pRect[2]) - Math.max(R[0], pRect[0])) *
                  Math.max(0, Math.min(R[3], pRect[3]) - Math.max(R[1], pRect[1])) *
                  4;
              });
              if (c < best) {
                best = c;
                r = R;
              }
            }
          }
          put.push(r);
          M.names.push({ o, s, q, x: r[0] + 5, dy: 57 + r[1] });
        });
      });
    });

    M.board = [];
    M.ready = true;
    return M;
  }

  function pitch(M, d, x0, x1, y, a, k = 1) {
    if (a <= 0) return;
    const { state, faint, rnd } = window.TCA;
    const G = state.G;
    const w = (M.days[d] && M.days[d].wear) || 0;
    G.save();
    G.globalAlpha *= a;
    G.strokeStyle = faint(0.3);
    G.lineWidth = 1.5;
    G.beginPath();
    let on = 0;
    for (let x = x0; x <= x1; x += 9) {
      const n = Math.round((x - x0) / 9) + d * 200;
      const gap = rnd(n) < w * 0.3;
      const Y = y + (rnd(n + 0.5) - 0.5) * w * 8 * k;
      if (gap) {
        on = 0;
        continue;
      }
      if (on) G.lineTo(x, Y);
      else G.moveTo(x, Y);
      on = 1;
    }
    G.stroke();
    G.strokeStyle = faint(0.42);
    G.lineWidth = 1.3;
    for (let x = x0 + 14; x < x1; x += 23) {
      const n = Math.round(x - x0) + d * 991;
      if (rnd(n) > w * 0.95) continue;
      let X = x;
      let Y = y;
      G.beginPath();
      G.moveTo(X, Y);
      for (let j = 0; j < 3; j++) {
        X += (rnd(n + j + 1) - 0.5) * 11;
        Y += (3 + 8 * w * rnd(n + j + 9)) * k;
        G.lineTo(X, Y);
      }
      G.stroke();
    }
    G.restore();
  }

  function rainWindow(t, r0, r1, x0, x1, y, h, a) {
    if (a <= 0 || r0 === undefined || t < r0) return;
    const { ease, lerp, rnd, state } = window.TCA;
    const G = state.G;
    const n = Math.min(110, Math.max(36, Math.round((x1 - x0) * 0.28)));
    const live = t < r1 + 0.6 ? ease((t - r0) / 0.5) : 0;
    const still = ease((t - r1 - 0.1) / 0.8);
    G.save();
    G.beginPath();
    G.rect(x0 - 2, y - h, x1 - x0 + 4, h + 4);
    G.clip();
    G.strokeStyle = '#5E8FBF';
    G.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const X = x0 + rnd(k) * (x1 - x0 + 30);
      const ln = 13 + 13 * rnd(k + 40);
      const ph = (t * 1.7 + rnd(k + 80)) % 1;
      const yy = lerp(ph * (h + 30) - 20, rnd(k + 120) * (h - 14), still);
      G.globalAlpha = a * (live * (1 - still) * 0.75 + still * 0.34);
      G.lineWidth = 2;
      G.beginPath();
      G.moveTo(X, y - h + yy);
      G.lineTo(X - ln * 0.32, y - h + yy + ln);
      G.stroke();
    }
    G.restore();
  }

  function brickAt(k, e) {
    const { lerp, TCOLS } = window.TCA;
    const row = Math.floor(k / TCOLS);
    const c = k % TCOLS;
    const w0 = 926 / (TCOLS + 0.5);
    const h0 = 23.2;
    const x = 64 + (c + (row % 2 ? 0.5 : 0)) * w0;
    const y = 1534 - (row + 1) * h0;
    const w1 = 620 / (TCOLS + 0.5);
    const h1 = 14.6;
    const X = 22 + (c + (row % 2 ? 0.5 : 0)) * w1;
    const Y = 1884 - (row + 1) * h1;
    return [lerp(x, X, e), lerp(y, Y, e), lerp(w0 - 3, w1 - 2, e), lerp(h0 - 3, h1 - 2, e)];
  }

  function wall(M, t, px, py, e) {
    const { clamp, ease, lerp, rnd, mixC, state, RED } = window.TCA;
    const G = state.G;
    const F = 0.78;
    const teamCol = M.col[1] || '#1F5FBF';
    const brickC = (b) => (b.rb >= 4 ? '#FFFFFF' : b.r ? mixC('#FFFFFF', teamCol, 0.45) : teamCol);
    M.wall.forEach((b, k) => {
      if (b.ill || t < b.t) return;
      const u = clamp((t - b.t) / F);
      const [x, y, w, h] = brickAt(b.lg, e);
      const v = ease(u);
      const sx = b.px === undefined ? px : b.px;
      const sy = py;
      const cx = lerp(sx - w / 2, x, v) + Math.sin(u * Math.PI) * 70 * (rnd(k) - 0.5);
      const cy = lerp(sy, y, v * v * 0.45 + v * 0.55) - Math.sin(u * Math.PI) * 46;
      const s = lerp(0.35, 1, ease(u * 1.6));
      const hit = u >= 1 ? Math.max(0, 1 - (t - b.t - F) / 0.16) : 0;
      G.save();
      G.translate(cx + w / 2, cy + h / 2 + hit * 2.4);
      G.rotate((1 - v) * (rnd(k + 7) - 0.5) * 3.4);
      G.scale(s * (1 + 0.05 * hit), s * (1 - 0.09 * hit));
      G.fillStyle = brickC(b);
      G.fillRect(-w / 2, -h / 2, w, h);
      if (b.rb >= 4) {
        G.strokeStyle = teamCol;
        G.lineWidth = 2.4;
        G.strokeRect(-w / 2 + 1.2, -h / 2 + 1.2, w - 2.4, h - 2.4);
      }
      if (b.mk) {
        G.strokeStyle = RED;
        G.lineWidth = 3;
        G.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3);
      }
      G.restore();
    });
  }

  function wallScore(M, t) {
    const L = (M.wall || []).filter((b) => t >= b.t);
    const b = L[L.length - 1];
    return b ? b.R + '/' + b.W : '';
  }

  function headT(M, t, on, pa, jo) {
    const { ease, state, FT, CAP, text, fit, RED } = window.TCA;
    const G = state.G;
    const O = M.overs || [];
    fit(`${M.event}, ${M.place}, ${M.date}`, 60, 112, FT(31, 500), state.SOFT, 'left', 950, pa);
    fit(CAP(M.teams[0]), 58, 250, FT(106, 700), M.txt[0], 'left', 940, 1 - on);
    fit(CAP('v ' + M.teams[1]), 58, 362, FT(106, 700), M.txt[1], 'left', 940, 1 - on);

    const end = ease((t - M.done - 0.2) / 0.45);
    const out = ease((t - M.done + 0.15) / 0.35);
    if (end > 0) {
      const sub = M.resultSubline || (M.outcomeType === 'tie' ? 'LEVEL AFTER FOUR INNINGS' : M.outcomeType === 'draw' ? 'NOBODY WINS' : CAP(M.result || ''));
      const head = M.resultHeadline || (M.outcomeType === 'tie' ? 'TIED' : M.outcomeType === 'draw' ? 'DRAWN' : CAP((M.winner || '') + ' WIN'));
      const headCol = M.outcomeType === 'win' && (M.winnerIdx === 0 || M.winnerIdx === 1) ? M.txt[M.winnerIdx] : M.outcomeType === 'tie' ? RED : state.INK;
      fit(CAP(sub), 60, 184, FT(38, 600), state.SOFT, 'left', 940, end * pa);
      fit(CAP(head), 56, 344, FT(156, 700), headCol, 'left', 940, end * pa);
    }

    if (on <= 0 || !O.length) return;
    const a = on * (1 - out);
    const wl = M.hasWall ? ease((t - M.sq - 0.3) / 0.5) : 0;
    const nx = O[Math.min(O.length - 1, (jo ? jo.g : -1) + 1)];
    const o = jo && jo.i === nx.i ? jo : null;
    const q = nx;
    const s = q.sd;
    const innNames = ['FIRST INNINGS', 'FIRST INNINGS', 'SECOND INNINGS', 'SECOND INNINGS'];
    const innLabel = (M.inn && M.inn[q.i - 1] && M.inn[q.i - 1].fo) ? 'SECOND INNINGS (F/O)' : (innNames[q.i - 1] || 'INNINGS ' + q.i);

    fit(
      CAP(M.teams[s]) + ', ' + innLabel + (wl > 0.5 && o ? '  ' + wallScore(M, t) : ''),
      60,
      184,
      FT(36, 700),
      M.txt[s],
      'left',
      940,
      a
    );

    const v = 1 - wl;
    let sub = '';
    if (q.i === 1) sub = o ? o.o + 1 + ' OVERS' : '';
    else if (o) {
      const l = o.lead || 0;
      if (q.i === 4 && M.target) {
        const needRuns = Math.max(0, M.target - o.R);
        sub = needRuns === 0 ? 'SCORES LEVEL' : needRuns + ' TO WIN';
      } else {
        sub = l < 0 ? 'TRAIL BY ' + -l : l ? 'LEAD BY ' + l : 'LEVEL';
      }
    }

    if (v > 0) {
      G.save();
      G.globalAlpha = a * v;
      const w = text(o ? o.R + '/' + o.W : '0/0', 52, 368, FT(192, 700), state.INK);
      fit(sub, w + 70, 368, FT(48, 600), state.INK, 'left', Math.max(120, 930 - w));
      G.restore();
      if (o && o.sc) {
        o.sc.forEach((z, k) => {
          if (z) fit(CAP(z[0]) + ' ' + z[1], 60 + k * 330, 424, FT(27, 600), state.INK, 'left', 310, a * v);
        });
      }
      if (o && o.w) fit(o.w, 990, 424, FT(27, 500), state.SOFT, 'right', 250, a * v);
    }

    if (wl > 0 && M.hasWall) {
      const n = M.wall.filter((b) => !b.ill && t >= b.t + 0.55).length;
      const l = Math.max(0, M.legal - n);
      G.save();
      G.globalAlpha = a * wl;
      const w = text(Math.floor(l / 6) + (l % 6 ? '.' + (l % 6) : ''), 52, 368, FT(192, 700), state.INK);
      text('OVERS', w + 70, 316, FT(48, 600), state.INK);
      text('TO SURVIVE', w + 70, 368, FT(48, 600), state.INK);
      G.restore();
      const L = M.wall.filter((b) => t >= b.t);
      (M.wallBatters || []).forEach((p, k) => {
        const z = (M.snap && M.snap[p]) || [0, 0];
        const c = L.filter((b) => b.b === p);
        fit(
          CAP(p) + ' ' + (z[0] + c.reduce((x, b) => x + b.rb, 0)) + ' (' + (z[1] + c.filter((b) => !b.wd).length) + ')',
          60 + k * 330,
          424,
          FT(27, 600),
          state.INK,
          'left',
          310,
          a * wl
        );
      });
      if (L.length) fit(L[L.length - 1].w, 990, 424, FT(27, 500), state.SOFT, 'right', 250, a * wl);
    }
  }

  function drawTest(ctx, M, t) {
    const C = window.TCA;
    const {
      PW, PH, SB, T0X, RED, DRAW_GREY,
      clamp, lerp, ease, easeOut, mixC, resetTheme, state,
      FT, code, text, fit, box, disc, streak, ballAt, seesaw, toss, plaster, overPath, passenger, words, bowl
    } = C;

    prepTest(M);
    t = clamp(t, 0, M.dur - 0.001);

    resetTheme(ctx);
    C.baseTransform(ctx, PH);
    ctx.globalAlpha = 1;
    box(0, 0, PW, PH, state.PAPER);
    state.BG = state.PAPER;

    const O = M.overs || [];
    const pa = 1 - ease((t - M.cardAt) / 0.7);
    const ce = ease((t - M.cardAt - 0.1) / 1.7);
    const e = M.hasWall ? ease((t - M.sq) / 1.1) : 0;
    const jo = overAt(M, t);
    const jn = jo ? jo.g : -1;
    const k = Math.min(M.wake.length - 1, Math.round(t * 30));
    const on = ease((t - M.play + 0.35) / 0.4);

    // Page tint wash at match finish: winner full wash, or clean split for draw/tie
    const fl = ease((t - M.done - 0.2) / 1.5);
    if (fl > 0) {
      const x = lerp(SB.x, 0, fl);
      if (M.outcomeType === 'win' && (M.winnerIdx === 0 || M.winnerIdx === 1)) {
        box(x, 0, PW - x, PH, M.tint[M.winnerIdx]);
        if (fl > 0.55) state.BG = M.tint[M.winnerIdx];
      } else {
        const hy = lerp(PH / 2, 974, ce);
        box(x, 0, PW - x, hy, M.tint[0]);
        box(x, hy, PW - x, PH - hy, M.tint[1]);
        if (M.outcomeType === 'tie' && pa > 0.05) {
          ctx.save();
          ctx.globalAlpha = fl * pa * 0.45;
          box(x, hy - 1.5, PW - x, 3, state.INK);
          ctx.restore();
        }
      }
    }

    headT(M, t, on, pa, jo);
    toss(M, Math.max(0, t - 0.35), 92, 520, (1 - on) * ease(t / 0.3) * pa);

    const cardObj = ce > 0 && C.cardTest ? C.cardTest(M) : null;
    const Y = (d) => (ce > 0 && cardObj ? lerp(yF(M, d, e), cardObj.y0 + d * cardObj.rh + cardObj.topOff, ce) : yF(M, d, e));
    const kx = ce > 0 ? lerp(1, 1036 / 926, ce) : 1;
    const ky = ce > 0 ? lerp(1, 0.72, ce) : 1;
    const X = (x) => (ce > 0 ? lerp(T0X + x, 22 + (x * 1036) / 926, ce) : T0X + x);

    // Days + pitch wear + rain curtains (including full washout days!)
    (M.days || []).forEach((d, n) => {
      const dayStart = M.dayT[n] === undefined ? 1e9 : M.dayT[n];
      const a = ease((t - dayStart + 0.3) / 0.4);
      if (a <= 0) return;
      const y = Y(n);
      const L = O.filter((o) => o.day === n + 1);
      const cur = O.length ? O[Math.min(O.length - 1, jn + 1)] : null;
      const z = L[L.length - 1];
      const reach =
        L.length === 0
          ? 926
          : t >= (z.t1 || 1e9)
          ? 926
          : cur && cur.day === n + 1
          ? cur.x + 14
          : cur && cur.day > n + 1
          ? 926
          : 0;

      pitch(M, n, X(0), X(Math.min(926, Math.max(20, reach))), y + 2, a, ky);
      const dayLabel = d.label || 'DAY ' + (n + 1);
      text(dayLabel, X(0), y - lerp(62, 31, ce), FT(lerp(18.5, 13.5, ce), 700), state.SOFT, 'left', a);

      if (d.rain) {
        const rw = M.rainWin[n] || [dayStart, dayStart + 1.5];
        const x0 = L.length === 0 ? X(0) : X((d.rain[0] + 0.15) * M.tw);
        const x1 = L.length === 0 ? X(926) : X((d.rain[0] + d.rain[1] - 0.3) * M.tw);
        rainWindow(t, rw[0], rw[1], x0, x1, y - 3, lerp(68, 28, ce), a);
        const rainTxt = L.length === 0 ? 'WASHED OUT' : Math.round(d.rain[1]) + ' OVERS LOST';
        text(
          rainTxt,
          (x0 + x1) / 2,
          y + lerp(22, -32, ce),
          FT(lerp(17, 11.5, ce), 700),
          '#4B7AA8',
          'center',
          ease((t - rw[0] - 0.4) / 0.45)
        );
      }
    });

    // Innings tags at their starting over
    const c0 = (M.codes && M.codes[0]) || code(M.teams[0]);
    const c1 = (M.codes && M.codes[1]) || code(M.teams[1]);
    (M.inn || []).forEach((q, i) => {
      const o = O.find((ov) => ov.i === i + 1);
      const z = O.filter((ov) => ov.i === i + 1).pop();
      if (!o || !z) return;
      const a = ease((t - o.t0 + 0.1) / 0.4);
      if (a <= 0) return;
      const tc = q.sd === 0 ? c0 : c1;
      const low = q.W >= 10 && q.R <= bowl.LOW;
      const s = tc + (z.t1 <= t ? ' ' + q.R + (q.W < 10 ? '/' + q.W : '') + (q.dec ? ' dec' : '') + (low ? ' ALL OUT' : '') : '');
      const baseOff = o.x < 78 ? lerp(78, 52, ce) : 0;
      text(s, Math.max(X(o.x), X(0) + baseOff), Y(o.day - 1) - lerp(62, 31, ce), FT(lerp(18.5, 13.5, ce), 700), low && z.t1 <= t ? RED : M.txt[q.sd], 'left', a);
    });

    // Run-rate tide and bowling strip (the card has its own spell rows, so the strip fades there)
    const upTo = (S) => {
      let n = S.from;
      while (n < S.to && S.L[n].t1 <= t) n++;
      const o = S.L[n];
      return n < S.to && o.t0 !== undefined && o.t0 < t ? n + clamp((t - o.t0) / Math.max(0.01, o.t1 - o.t0)) : n;
    };
    M.strips.forEach((S) => {
      const u = upTo(S);
      if (u <= S.from) return;
      const y = Y(S.day - 1);
      const sx = (k) => X(S.L[Math.min(k, S.L.length - 1)].x);
      S.tw = M.tw * kx;
      bowl.drawTide(S, sx, y - 1, u, 5.6 * ky);
      if (ce >= 1) return;
      const h = 9.6;
      const top = y + 11;
      const bot = top + bowl.lanesH(h);
      ctx.save();
      ctx.globalAlpha = 1 - ce;
      bowl.drawColumns(S, sx, y - 46, bot, u);
      bowl.drawLanes(S, sx, top, u, { h, r: 3.8, a: 1 - ce });
      bowl.drawMarks(S, sx, bot, u, { f: 9.4, xMax: 1000 });
      ctx.restore();
    });

    // Handwriting strokes
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let hd = null;
    const W = {};
    for (let i = Math.max(0, jn); i >= 0 && jn - i < 40; i--) {
      const o = O[i];
      if (!o || t - o.t1 > 1.4) break;
      if (o.k && o.k.length) (W[o.day] = W[o.day] || []).push([X(o.x + M.tw * 0.5), t - o.t1 + 0.12, 10 * ky]);
    }
    for (let i = 0; i < O.length; i++) {
      const o = O[i];
      if (o.t0 === undefined || o.t0 > t) break;
      const u = clamp((t - o.t0) / Math.max(0.01, o.t1 - o.t0));
      ctx.strokeStyle = inkT(M, o);
      ctx.lineWidth = lerp(4.4, 2.8, o.age) * lerp(1, 0.72, ce);
      hd = [overPath(o, X(o.x), Y(o.day - 1), kx, ky, u, W[o.day]), o];
    }

    // Wicket full stops
    O.forEach((o) => {
      if (!o.k || !o.k.length || t < o.t0) return;
      const a = t - lerp(o.t0, o.t1, 0.55);
      const x = X(o.x + M.tw * 0.5);
      const y = Y(o.day - 1) - 1;
      const v = clamp((a + 0.18) / 0.18);
      if (a < -0.18) return;
      const s = a > 0 ? 1 + 0.5 * Math.exp(-9 * a) * Math.cos(a * 22) : 1;
      ctx.save();
      ctx.translate(x, y - 120 * (1 - v * v) * (1 - ce));
      ctx.scale(s, 2 - s);
      disc(0, 0, lerp(7.2, 4.8, ce), RED);
      ctx.restore();
    });

    // Fours & Sixes ballistic streaks
    for (let i = jn + 1; i >= 0 && i > jn - 30; i--) {
      const o = O[i];
      if (!o || o.t0 === undefined || o.t0 > t) continue;
      const x0 = X(o.x + M.tw * 0.4);
      const y0 = Y(o.day - 1) - 52;
      if (o.s) {
        const a = (t - o.t0) / 1.0;
        if (a >= 0 && a < 1.2) {
          const P = (v) => {
            v = Math.max(0, v);
            return [lerp(x0, 1180, v), y0 - 130 * v - 4 * 150 * v * (1 - v)];
          };
          const q = [];
          for (let z = 0; z <= 12; z++) q.push(P(a - 0.34 * (1 - z / 12)));
          streak(q, M.col[o.sd], 7, 0.65 * pa);
          const p = P(a);
          ballAt(p[0], p[1], 5 + 6 * Math.sin(clamp(a) * Math.PI), 'red', o.age, pa);
        }
      } else if (o.f) {
        const a = (t - o.t0) / 0.45;
        if (a < 1) {
          const x1 = Math.min(1012, x0 + 230);
          const q = [];
          for (let z = 0; z <= 6; z++) q.push([lerp(x0, x1, easeOut(a - 0.4 * (1 - z / 6))), Y(o.day - 1) - 5]);
          streak(q, M.col[o.sd], 4, 0.5 * (1 - a) * pa);
        }
      }
    }

    // Match events (new ball, dropped catch, injury plaster)
    (M.events || []).forEach((v) => {
      const o = O[v[1]];
      if (!o || o.t0 === undefined) return;
      const a = t - ((v[0] === 'hurt' && M.hurtAt[v[2]]) || lerp(o.t0, o.t1, 0.5));
      if (a < -0.7) return;
      const x = X(o.x + M.tw * 0.6);
      const y = Y(o.day - 1);
      const s = lerp(1, 0.7, ce);
      if (v[0] === 'drop') {
        const u = clamp((a + 0.7) / 0.9);
        const h = 4 * 70 * u * (1 - u);
        if (u < 1) ballAt(x + 16 * u, y - 14 - h - 8 * (1 - u), 6.5, 'red', o.age, pa);
        disc(x + 16, y - 13 * s - (ce ? 6 : 0), 6 * s, null, RED, 2.2);
        const z = ease((a - 0.1) / 0.3) * (1 - ease((a - 2.6) / 0.6));
        const nx = M.events.find((w) => w[0] === 'drop' && w[1] > v[1] && w[1] - v[1] < 6 && w !== v);
        const pv = M.events.find((w) => w[0] === 'drop' && w[1] < v[1] && v[1] - w[1] < 6);
        const hu = M.events.some((w) => w[0] === 'hurt' && w[1] === v[1]);
        if (!nx && !hu) text(pv ? 'dropped twice' : 'dropped', x + 16, y - 34, FT(18.5, 600), RED, 'center', z * pa);
      } else if (v[0] === 'ball') {
        const z = clamp((a + 0.5) / 0.5);
        ctx.globalAlpha = z;
        const yy = y - lerp(170, 44, 1 - Math.pow(1 - z, 2)) * s;
        ballAt(x - M.tw * 0.6, yy, lerp(7.8, 5.2, ce), 'red', 0, 1);
        ctx.globalAlpha = 1;
        text(
          bowl.isDue(M, v) ? 'new ball due' : 'new ball',
          x - M.tw * 0.6 - 12,
          y - lerp(39, 24, ce),
          FT(lerp(17.5, 11.5, ce), 500),
          state.SOFT,
          'right',
          ease((a - 0.1) / 0.3) * (1 - ease((a - 3) / 0.6)) * pa
        );
      } else if (v[0] === 'hurt') {
        const z = ease((a + 0.1) / 0.3);
        plaster(x + 2, y - lerp(42, 24, ce), lerp(11, 7, ce), z);
        const nh = M.events.find((w) => w[0] === 'hurt' && w[1] > v[1] && O[w[1]] && O[w[1]].day === o.day);
        fit(
          v[2],
          x + lerp(18, 11, ce),
          y - lerp(37, 20, ce),
          FT(lerp(18, 11.5, ce), 600),
          state.INK,
          'left',
          nh ? Math.max(60, X(O[nh[1]].x) - x - lerp(38, 24, ce)) : 190,
          z,
          fl > 0.99 ? M.tint[0] : fl > 0 ? null : state.BG
        );
      }
    });

    // Wicket names
    M.names.forEach((q) => {
      const a = ease((t - q.o.t1 - 0.05) / 0.3) * pa;
      if (a > 0) fit(q.s, q.x, yF(M, q.o.day - 1, e) + q.dy, FT(17.5, 500), state.INK, 'left', 280, a * 0.92 * (1 - e), state.BG);
    });

    // Cumulative team runs bar below the final day line
    if (on * pa > 0) {
      const R = [0, 0];
      const S = [[], []];
      (M.inn || []).forEach((q, i) => {
        const L = O.filter((o) => o.i === i + 1 && o.t0 <= t);
        const z = L[L.length - 1];
        if (z) {
          const r = z.R - (t < z.t1 ? z.r * (1 - (t - z.t0) / Math.max(0.01, z.t1 - z.t0)) : 0);
          S[q.sd].push([R[q.sd], r, q, z]);
          R[q.sd] += r;
        }
      });
      const teamMax = [0, 1].map((sd) => (M.inn || []).filter((q) => q.sd === sd).reduce((acc, q) => acc + q.R, 0));
      const scaleDenom = Math.max(760, Math.max(teamMax[0], teamMax[1], M.target || 0) * 1.14);
      const yBar = yF(M, (M.days || []).length - 1, e) + lerp(120, 64, e);
      const kr = 926 / scaleDenom;

      ctx.save();
      ctx.globalAlpha = on * pa;
      S.forEach((L, s) =>
        L.forEach((q, n) => {
          const x = T0X + q[0] * kr + n * 3;
          box(x, yBar + s * 33, Math.max(0, q[1] * kr), 27, n ? mixC(state.PAPER, M.col[s], 0.62) : M.col[s]);
        })
      );
      [0, 1].forEach((s) => {
        if (S[s].length) {
          const xEnd = T0X + R[s] * kr;
          const inside = xEnd > 820;
          text(
            (s === 0 ? c0 : c1) + ' ' + Math.round(R[s]),
            xEnd + (inside ? -10 : 12),
            yBar + 21 + s * 33,
            FT(22, 700),
            inside ? '#FFFFFF' : M.txt[s],
            inside ? 'right' : 'left'
          );
        }
      });

      // Target marker when 4th innings begins
      if (M.target && M.inn && M.inn.length >= 4) {
        const d3 = O.filter((o) => o.i === 3).pop();
        if (d3) {
          const za = ease((t - d3.t1) / 0.5);
          const chaseSide = M.inn[3].sd;
          const firstInnSameSide = (M.inn || []).filter((q, idx) => idx < 3 && q.sd === chaseSide).reduce((acc, q) => acc + q.R, 0);
          const targetTotal = firstInnSameSide + M.target;
          if (za > 0) {
            const x = T0X + targetTotal * kr + 3;
            ctx.globalAlpha = on * pa * za;
            box(x, yBar + chaseSide * 33 - 6, 3.2, 39, state.INK);
            if (R[chaseSide] < targetTotal) text('to win', Math.min(x + 9, 930), yBar + chaseSide * 33 + 22, FT(18, 600), state.SOFT);
          }
        }
      }
      ctx.restore();
    }

    // Brick wall last stand (only when wallMode === 'wall')
    if (M.hasWall && t > M.sq && hd) {
      M.wall.forEach((b) => {
        if (b.px === undefined && t >= b.t) {
          const w = O[b.g];
          if (w) b.px = T0X + w.x + M.tw * 0.6;
        }
      });
      wall(M, t, hd[0][0], yF(M, (M.days || []).length - 1, 1), ce);
    }

    // Pen-ball tip
    if (hd && t < M.done + 0.1) {
      ballAt(hd[0][0], hd[0][1] - 1, 6.2, 'red', hd[1].age, 1);
    }

    // 3-part win/draw/win bar (ends dead-even 50/50 with tieLock for Tied Tests!)
    if (on * pa > 0) {
      let p = [0, 1, 2].map((z) => M.sh[z][k]);
      const isTieFinal = M.outcomeType === 'tie' && t >= M.done;
      if (isTieFinal && t >= M.done + 1.4) p = [0.5, 0, 0.5];
      const q = jo && t < M.done ? jo.p : t >= M.done ? M.finalOddsResolved : (M.p0 || [0.35, 0.3, 0.35]);
      const nLab = q.map((v, idx) => (isTieFinal && idx === 1 ? '' : Math.round(v * 100) + ''));
      seesaw(
        [
          [p[0], M.col[0]],
          [p[1], DRAW_GREY],
          [p[2], M.col[1]]
        ],
        [
          [c0, M.txt[0]],
          [c1, M.txt[1]]
        ],
        on * pa,
        0,
        nLab,
        isTieFinal
      );
      const ym = SB.y + SB.h * (p[0] + p[1] / 2);
      if (!isTieFinal && p[1] > 0.12) {
        ctx.save();
        ctx.globalAlpha = on * pa;
        ctx.translate(SB.x - 9, ym);
        ctx.rotate(-Math.PI / 2);
        text('DRAW', 0, 0, FT(17, 700), state.SOFT, 'center');
        ctx.restore();
      }
    }

    words(M, t, pa);
    if (pa > 0) {
      ctx.save();
      ctx.globalAlpha = pa;
      passenger(M, t, 960, 1806, 110, fl > 0.5 && M.outcomeType !== 'win' ? M.tint[1] : state.BG);
      ctx.restore();
    }

    if (t > M.cardAt && C.drawCardTest) {
      C.drawCardTest(M, t, ce);
    }
  }

  window.TCA = window.TCA || {};
  window.TCA.overAt = overAt;
  window.TCA.yF = yF;
  window.TCA.prepTest = prepTest;
  window.TCA.drawTest = drawTest;
  window.TCA.pitch = pitch;
  window.TCA.rainWindow = rainWindow;
})();
