/* Test Cricket Atlas — Pulse: a Test match as a heartbeat (Tests with ball-by-ball data)
   Above, the monitor: one beat is one ball. Below, the match: one bar is one over.
   It folds into the scorecard, where one player, one pair or a stretch of overs can be picked out. */
(() => {
  'use strict';
  const C = window.TCA;
  const { clamp, lerp, ease, FT, CAP, text, fit, box, disc, line, mixC, tipbar, state: S } = C;

  const H = 1840;
  const NIGHT = '#11161D';
  const INK = '#F1EDE2';
  const SOFT = '#9AA3AB';
  const RED = '#FF4D57';
  const RAIN = '#7FB4DC';
  const DRAW = '#6F7780';
  const LIGHT = { Australia: '#F0B02E', India: '#5B9DFF', England: '#A9C3E8', 'South Africa': '#4FBE7F', 'Sri Lanka': '#6C9BF2', 'New Zealand': '#D3DAE2', 'West Indies': '#E8A0B8', Pakistan: '#5CC98B', Bangladesh: '#5CC98B' };
  // England's pale blue sits too close to these two
  const VERSUS = { India: '#E4EBF5', 'New Zealand': '#5E92E8' };
  const LANE = { seam: '#2FA7AE', spin: '#B07BDA', other: '#8C8779' };
  const SLOTS = 60; // balls across the monitor
  const MON = { x: 64, w: 920, y: 655, per: [4, 36, 64, 90, 128, 150, 176] };
  const ODDS = { x: 1022, w: 30, y: 470, h: 1090 };

  let M = null; // the Test being drawn
  let TEAM = [];
  let sel = null; // {p, v} a player, and maybe one opponent, or {a, z} a stretch of overs

  // One row per delivery in the data
  const TOT = 0, BAT = 1, WKT = 2, ILL = 3, STR = 4, NON = 5, BWL = 6, OUT = 7, CON = 8;

  /* ---------- timing: quiet balls hurry, events take their time, the finish slows down ---------- */
  function prep(m) {
    if (m.pulse) return m;
    M = m;
    M.pulse = true;
    M.fmt = 'Test';
    M.events = M.events || [];
    M.night = M.light || M.teams.map((n, s) => (n === 'England' && VERSUS[M.teams[1 - s]]) || LIGHT[n] || mixC(M.col[s], '#FFFFFF', 0.5));
    M.inns = M.rows === 'innings'; // when the ends of the days are not known, a row is an innings
    M.span = Math.max(60, ...M.days.map((d) => d.overs + (d.rain ? d.rain[1] : 0)));
    M.pitch = Math.min(178, 750 / M.days.length);
    M.tw = 926 / M.span;
    M.overs.forEach((o) => {
      const r = M.days[o.day - 1].rain;
      o.sx = o.slot + (r && o.slot >= Math.floor(r[0]) ? r[1] : 0);
      o.x = o.sx * M.tw;
    });
    const who = (k) => (k < 0 ? '' : M.people[k]);
    const wallAt = M.wall && M.wall.length ? M.wall[0].g : Infinity;
    let t = 2.2;
    let last = null;
    const wk = {};
    const B = (M.B = []);
    M.overs.forEach((o, g) => {
      if (last && o.i !== last.i) t += 1.5;
      else if (last && o.day !== last.day) t += 0.9;
      if (!last || o.i !== last.i) wk[o.i] = 0;
      let R = last && last.i === o.i ? last.R : 0;
      let W = last && last.i === o.i ? last.W : 0;
      const late = g >= wallAt ? 1.9 : g >= M.overs.length - 5 ? 6 : g >= M.overs.length - 12 ? 3 : 1;
      o.b0 = B.length;
      o.t0 = t;
      let sum = 0;
      M.balls[g].forEach((q, j) => {
        R += q[TOT];
        W += q[WKT];
        sum += q[TOT];
        const out = who(q[OUT]);
        const kind = out ? (o.k.find((z) => z[0] === out) || [])[2] : '';
        B.push({
          g, j, i: o.i, sd: o.sd, r: q[TOT], rb: q[BAT], k: q[WKT], ill: q[ILL], con: q[CON], bat: who(q[STR]), non: who(q[NON]), bowl: who(q[BWL]),
          out, kind, cred: out && !['run out', 'retired out', 'obstructing the field', 'timed out'].includes(kind) ? 1 : 0,
          R, W, t, sum, n: wk[o.i]++, of: M.balls[g].length, x: B.length
        });
        t += q[WKT] ? 0.75 : (q[BAT] === 6 ? 0.16 : q[BAT] === 4 ? 0.1 : q[TOT] ? 0.042 : 0.03) * late;
      });
      o.t1 = t;
      last = o;
    });
    M.done = t;
    // A sentence arrives with the wicket it speaks of, or once its over is finished, and stays long enough to read
    M.say = (M.caps || []).map((q) => {
      const o = M.overs[q[0]];
      const L = B.filter((b) => b.g === o.g);
      const w = q[2] === 'end' ? null : L.find((b) => b.k);
      return { t: q[0] ? (w || L[L.length - 1]).t + 0.12 : o.t0, s: q[1] };
    });
    if (M.wall && M.wall.length) {
      const L = B.filter((b) => b.g === wallAt);
      const x0 = L[L.length - 1].x + 1 - M.wall.filter((z) => z.g === wallAt).length;
      (M.wallcaps || []).forEach((q) => { if (B[x0 + q[0]]) M.say.push({ t: B[x0 + q[0]].t, s: q[1] }); });
    }
    if (M.end && M.end[0] && !M.say.some((q) => q.t > B[B.length - 1].t)) M.say.push({ t: t + 0.1, s: M.end[0] });
    M.say.sort((p, q) => p.t - q.t);
    M.say.forEach((q, j) => { if (j) q.t = Math.max(q.t, M.say[j - 1].t + 1.2); });
    M.cardAt = t + 2.6;
    M.dur = M.cardAt + 3.4;
    // Running scores of the two at the crease, for the line under the total
    const at = {};
    B.forEach((b) => {
      const key = b.i + b.bat;
      at[key] = (at[key] || 0) + b.rb;
      b.score = at[key];
    });
    M.names = M.days.map((_, d) => {
      const rows = [0, 0, 0];
      const placed = M.overs.filter((o) => o.day === d + 1).flatMap((o) => o.k.map((k) => ({ o, s: `${k[0]} ${k[1]}`, x: 64 + o.x + M.tw / 2, t: M.B.find((b) => b.g === o.g && b.out === k[0]).t }))).map((q) => {
        S.G.font = FT(17, 500);
        const w = S.G.measureText(q.s).width + 12;
        let x = clamp(q.x, 64 + w / 2, 990 - w / 2);
        let r = rows.findIndex((z) => z <= x - w / 2);
        if (r < 0) {
          r = rows.indexOf(Math.min(...rows));
          x = rows[r] + w / 2;
        }
        // The third line shares its height with the next day's innings label
        const next = r === 2 && M.overs.find((z) => z.day === d + 2 && z.o === 0 && z.slot);
        if (next && x + w / 2 > 58 + next.x && x - w / 2 < 160 + next.x) x = 160 + next.x + w / 2;
        if (r === 2 && d + 1 < M.days.length && x - w / 2 < 122) x = 122 + w / 2;
        rows[r] = x + w / 2;
        return { ...q, x, r, w };
      });
      // A line that runs past the edge is pushed back from the right
      const edge = [996, 996, 996];
      placed.slice().reverse().forEach((q) => {
        q.x = Math.min(q.x, edge[q.r] - q.w / 2);
        edge[q.r] = q.x - q.w / 2;
      });
      return placed;
    });
    const K = C.cardTest(M);
    const top = Math.max(...M.overs.map((o) => o.r));
    K.top = top;
    K.rh = Math.min(166, 668 / M.days.length);
    K.stripScale = Math.min(1, K.rh / 134);
    K.topOff = Math.round(K.rh - 92 * K.stripScale);
    K.per = Math.min(3, (K.topOff - 4) / top);
    // Lanes: same bowler, same end, over after over, cut at the close of play
    M.spells = [];
    M.inn.forEach((_, i) => {
      const L = M.overs.filter((o) => o.i === i + 1);
      const cuts = L.map((o, k) => (k && (o.day !== L[k - 1].day || o.sx - L[k - 1].sx > 1.01) ? k : 0)).filter(Boolean);
      C.bowl.spellsOf(L.map((o) => o.w), cuts).forEach((s) => {
        const w = M.bowlers[1 - L[0].sd].find((q) => q[0] === s.b) || [s.b, '', 'other'];
        const Q = L.slice(s.a, s.z + 1).filter((o) => o.w === s.b && (o.o - s.a) % 2 === 0);
        M.spells.push({ a: L[s.a], z: L[s.z], end: s.end, w, n: Q.length, r: Q.reduce((p, o) => p + o.r, 0), k: Q.reduce((p, o) => p + o.k.filter((q) => q[2] !== 'run out').length, 0), last: L[Math.min(L.length - 1, s.z + 1)] });
      });
    });
    return M;
  }

  // Index of the last ball bowled at time t
  function ballAt(t) {
    const B = M.B;
    let a = 0;
    let z = B.length;
    while (a < z) {
      const m = (a + z) >> 1;
      if (B[m].t <= t) a = m + 1;
      else z = m;
    }
    return a - 1;
  }

  // A beat: up fast, past the mark, settle
  const spring = (u) => (u <= 0 ? 0 : u > 0.9 ? 1 : 1 - Math.exp(-8.5 * u) * Math.cos(15 * u));
  const colOf = (sd) => TEAM[sd];

  /* ---------- the monitor ---------- */
  function drawMonitor(t, n, a) {
    if (a <= 0) return;
    const G = S.G;
    const B = M.B;
    const sw = MON.w / SLOTS;
    const y0 = MON.y;
    const b = B[Math.max(0, n)];
    const page = Math.floor(b.n / SLOTS) * SLOTS;
    const head = n < 0 ? -1 : b.n - page;
    const X = (k) => MON.x + (k + 0.5) * sw;
    G.save();
    G.globalAlpha = a;

    // Still line, with a shiver that runs back from the last big ball
    let hit = null;
    for (let j = n; j >= 0 && j > n - 12; j--) if (B[j].rb >= 4 || B[j].k) { hit = B[j]; break; }
    const hx = hit && hit.n >= page && hit.i === b.i ? X(hit.n - page) : 0;
    const hu = hit ? t - hit.t : 9;
    const shiver = (x) => {
      const d = Math.abs(x - hx);
      return hx && hu < 1.2 ? Math.sin(d * 0.16 - hu * 26) * Math.exp(-d / 46 - hu * 4.2) * 11 : 0;
    };
    line(MON.x, y0, MON.x + MON.w, y0, mixC(NIGHT, INK, 0.16), 1.2);

    // The last sweep stays, faint, until the new one reaches it
    const beat = (q, k, al) => {
      const u = spring(t - q.t);
      const x = X(k);
      const c = colOf(q.sd);
      G.save();
      G.globalAlpha = a * al;
      if (q.j === 0) {
        line(x - sw / 2, y0 + 26, x - sw / 2, y0 + 40, mixC(NIGHT, INK, 0.3), 1.2);
        if (al > 0.5 && k < SLOTS - 2) text(M.overs[q.g].o + 1, x - sw / 2 + 5, y0 + 40, FT(15, 500), SOFT);
      }
      if (q.r) {
        const h = (MON.per[Math.min(6, q.r)] || 0) * u;
        box(x - 5.8, y0 - h, 11.6, h, q.rb >= 4 ? c : mixC(NIGHT, c, 0.6));
        if (q.rb >= 4) text(q.rb, x, y0 - h - 9, FT(20, 700), c, 'center');
      } else if (!q.k) {
        if (al < 1) disc(x, y0, 2, mixC(NIGHT, INK, 0.62));
      }
      if (q.k) {
        const h = 86 * u;
        box(x - 5.8, y0, 11.6, h, RED);
        // Keep clear of the edge, and of another wicket that follows close behind
        const soon = al === 1 && B.slice(n - head + k + 1, Math.min(n, n - head + k + 13) + 1).some((z) => z.k);
        const right = soon || x > MON.x + MON.w - 210;
        // Names that would share a place go down a step
        let down = 0;
        if (al === 1 && right) for (let j = Math.max(0, n - head + k - 12); j < n - head + k; j++) if (B[j].k && B[j].n >= page && B[j].i === q.i) down++;
        text(q.out, x + (right ? -13 : 13), y0 + 84 + Math.min(3, down) * 27, FT(27, 700), RED, right ? 'right' : 'left', al * clamp((t - q.t) / 0.15));
      }
      G.restore();
    };
    const first = n - (n < 0 ? 0 : head);
    for (let k = 0; k < SLOTS; k++) {
      if (k <= head) beat(B[first + k], k, 1);
      else if (k > head + 5 && page > 0) beat(B[first - SLOTS + k], k, 0.26);
    }

    // The pulse itself: up through every scoring ball, a small dip after it, and down for a wicket
    if (n >= 0) {
      G.beginPath();
      G.moveTo(MON.x, y0);
      for (let k = 0; k <= head; k++) {
        const q = B[first + k];
        const u = spring(t - q.t);
        const x = X(k);
        const h = q.k ? -86 * u : (MON.per[Math.min(6, q.r)] || 0) * u;
        if (h) {
          G.lineTo(x - 6.5, y0 + shiver(x - 6.5));
          G.lineTo(x - 3.5, y0 + (q.k ? -9 : 0.05 * h));
          G.lineTo(x, y0 - h);
          G.lineTo(x + 3.8, y0 + (q.k ? -13 : 0.17 * h));
          G.lineTo(x + 7, y0 + shiver(x + 7));
        } else [-5, 0, 5].forEach((d) => G.lineTo(x + d, y0 + shiver(x + d)));
      }
      G.strokeStyle = INK;
      G.lineWidth = 1.9;
      G.lineJoin = 'round';
      G.stroke();
      if (t < M.done) disc(X(head) + sw / 2, y0 + shiver(X(head) + sw / 2), 5.5, INK);
    }
    G.restore();
  }

  /* ---------- the match: one bar per over ---------- */
  const rowY = (d, ce) => lerp(872 + d * M.pitch, M.C.y0 + d * M.C.rh + M.C.topOff, ce);
  const ovX = (o, ce) => lerp(64 + o.x, 22 + (o.x * 1036) / 926, ce);
  // An end is idle every other over: a spell is drawn up to the next change, not across a break in play
  const tail = (s) => (s.last.day === s.z.day && s.last.i === s.z.i && s.last.sx - s.z.sx < 1.01 ? s.last : s.z);
  const ovW = (ce) => lerp(M.tw, (M.tw * 1036) / 926, ce);

  function drawDays(t, n, ce) {
    const G = S.G;
    const per = lerp(Math.min((4.7 * M.pitch) / 150, (M.pitch - 62) / M.C.top), M.C.per, ce);
    const F = focus();
    const w = ovW(ce);
    const cur = n < 0 ? 0 : M.B[n].g;
    M.days.forEach((d, k) => {
      const y = rowY(k, ce);
      const L = M.overs.filter((o) => o.day === k + 1);
      const on = clamp((t - L[0].t0 + 0.5) / 0.5);
      const xa = lerp(64, 22, ce);
      const xz = xa + M.span * w;
      line(xa, y + 0.7, xz, y + 0.7, mixC(NIGHT, INK, 0.2), 1.2);
      // Labels sit above the bars under them, as far as the row has room
      const lift = (x0, x1) => {
        const top = Math.max(0, ...L.filter((o) => ovX(o, ce) + w > x0 && ovX(o, ce) < x1).map((o) => o.r * per + (o.k.length ? 5 + 10.5 * o.k.length : 0)));
        return lerp(clamp(top + 9, 62, Math.max(62, M.pitch - 92)), clamp(top + 5, 27, Math.max(27, M.C.topOff - 8)), ce);
      };
      text(M.inns ? d.label.slice(0, 3) : (d.label || `DAY ${k + 1}`).replace(' (RES)', ''), xa, y - lift(xa, xa + 130), FT(lerp(18, 14, ce), 700), on ? SOFT : mixC(NIGHT, INK, 0.3));
      // Play lost: at the end of a day, or a gap inside it
      const wet = (x0, x1, why) => {
        for (let x = x0 + 8; x < x1 - 4; x += 13) line(x + 4, y - lerp(25, 17, ce), x, y - lerp(9, 5, ce), mixC(NIGHT, RAIN, 0.55), 1.6);
        fit(why, x0 + 10, y + lerp(24, 16, ce), FT(lerp(17, 13, ce), 700), RAIN, 'left', x1 - x0 - 12);
      };
      if (d.early && t > L[L.length - 1].t1) wet(ovX(L[L.length - 1], ce) + w, xz, d.early);
      if (d.rain && on) {
        const back = L.find((o) => o.slot >= Math.floor(d.rain[0]));
        if (t >= back.t0 - 0.5) wet(ovX(back, ce) - d.rain[1] * w, ovX(back, ce), 'RAIN');
      }
      L.forEach((o) => {
        if (o.g > cur || n < 0) return;
        const x = ovX(o, ce);
        const c = colOf(o.sd);
        let r = o.r;
        let big = o.f * 4 + o.s * 6;
        let outs = o.k.length;
        if (o.g === cur) {
          const b = M.B[n];
          r = b.sum - b.r + b.r * spring(t - b.t);
          big = 0;
          outs = 0;
          for (let j = o.b0; j <= n; j++) {
            if (M.B[j].rb >= 4) big += M.B[j].rb;
            outs += M.B[j].k;
          }
        }
        big = Math.min(big, r);
        const ww = w - 1.8;
        const rad = Math.min(4.6, w * 0.5);
        const f = F && F.over[o.g];
        if (F) {
          // Someone is picked out: their share stands up, the rest steps back
          box(x + 0.9, y - r * per, ww, r * per, mixC(NIGHT, c, f && F.range ? 0.6 : 0.2));
          if (f && F.range && big) box(x + 0.9, y - big * per, ww, big * per, c);
          if (f && !F.range) {
            if (f.bat) box(x + 0.9, y - f.bat * per, ww, f.bat * per, c);
            if (f.con) box(x + 0.9, y - f.con * per, ww, f.con * per, LANE[f.style]);
            box(x, y + 0.5, w, 3, f.style ? LANE[f.style] : c);
          }
        } else {
          box(x + 0.9, y - r * per, ww, r * per, mixC(NIGHT, c, 0.56));
          if (big) box(x + 0.9, y - big * per, ww, big * per, c);
        }
        for (let j = 0; j < outs; j++) {
          const his = !F || (f && (F.range || (f.k && f.k.includes(j))));
          disc(x + w / 2, y - r * per - 7 - j * 10.5, his && F && !F.range ? rad * 1.35 : rad, his ? RED : mixC(NIGHT, RED, 0.3));
        }
        if (o.o === 0) {
          const q = M.inn[o.i - 1];
          const done = t >= M.overs[o.g + q.n - 1].t1;
          const s = M.codes[o.sd] + (done ? ` ${q.R}${q.W < 10 ? '/' + q.W : ''}` : '');
          text(s, o.sx ? x : xa + lerp(66, 52, ce), y - (o.sx ? lift(x, x + 75) : lift(xa, xa + 130)), FT(lerp(18, 14, ce), 700), c);
        }
      });
      // Bowling lanes
      G.save();
      const LH = lerp(10, 10.5 * M.C.stripScale, ce);
      const ly = lerp(y + 9, y + 7 + 15.5 * M.C.stripScale + 2 + 28 * M.C.stripScale + 2, ce);
      const upto = n < 0 ? 0 : cur + (M.B[n].j + 1) / M.B[n].of;
      M.spells.forEach((s) => {
        if (s.a.day !== k + 1 || s.a.g >= upto) return;
        const x = ovX(s.a, ce);
        const zEnd = tail(s);
        const now = M.overs[cur];
        const x1 = Math.min(ovX(zEnd, ce) + w, now.day === k + 1 ? ovX(now, ce) + (upto - cur) * w : 1e4);
        const yy = ly + s.end * (LH + 1.4);
        const c = LANE[s.w[2]];
        const W = Math.max(1.5, x1 - x - 1.2);
        G.globalAlpha = F ? (F.range ? (s.z.g >= sel.a && s.a.g <= sel.z ? 1 : 0.3) : s.w[0] === sel.p || s.w[0] === sel.v ? 1 : 0.3) : 1;
        box(x, yy, W, LH, mixC(NIGHT, c, 0.42));
        box(x, yy, Math.min(2, W), LH, c);
        const full = `${s.w[0]} ${s.n}-${s.k}-${s.r}`;
        G.font = FT(LH * 0.95, 600);
        const label = ce > 0.5 ? (G.measureText(full).width * 0.8 < W - 6 ? full : G.measureText(s.w[0]).width * 0.8 < W - 6 ? s.w[0] : s.w[1]) : s.w[1];
        if (W > 9) fit(label, x + 3.4, yy + LH * 0.84, FT(LH * 0.95, 600), INK, 'left', W - 5);
      });
      G.globalAlpha = 1;
      // New ball at the start of an innings; hollow when the next one falls due
      L.forEach((o) => {
        if (o.g > cur || n < 0) return;
        if (o.o && !M.events.some((v) => v[0] === 'ball' && v[1] === o.g)) return;
        const x = ovX(o, ce);
        for (let j = 0; j < 15 && o.g + j <= cur && M.overs[o.g + j] && M.overs[o.g + j].i === o.i && M.overs[o.g + j].day === o.day; j++) {
          G.globalAlpha = 1 - j / 15;
          box(ovX(M.overs[o.g + j], ce), y + 3.6, w * (o.o && C.bowl.isDue(M, M.events.find((v) => v[0] === 'ball' && v[1] === o.g)) ? 0.55 : 1.02), 2.2, RED);
        }
        G.globalAlpha = 1;
        const due = o.o && C.bowl.isDue(M, M.events.find((v) => v[0] === 'ball' && v[1] === o.g));
        if (due) disc(x, y + 4.6, 3.6, NIGHT, RED, 1.6);
        else disc(x, y + 4.6, 4, RED);
      });
      G.restore();
      // Dropped catches (hollow) and knocks, where someone wrote them down
      M.events.forEach((v) => {
        const o = M.overs[v[1]];
        if ((v[0] !== 'drop' && v[0] !== 'hurt') || !o || o.day !== k + 1 || o.g > cur || n < 0 || v[3] === 'warm-up') return;
        const x = ovX(o, ce) + w / 2;
        const yy = y - o.r * per - 9 - o.k.length * 10.5;
        if (v[0] === 'drop') disc(x, yy, 4, null, RED, 1.7);
        else C.plaster(x, yy - 3, 6.5);
      });
      // Who was out
      if (ce < 1) M.names[k].forEach((q) => text(q.s, q.x, ly + 41 + q.r * 18.5, FT(17, 500), INK, 'center', (1 - ce) * clamp((t - q.t) / 0.25)));
    });
  }

  /* ---------- score, odds, totals, words ---------- */
  function oddsAt(n) {
    if (n < 0) return M.p0;
    const b = M.B[n];
    const p = b.g ? M.overs[b.g - 1].p : M.p0;
    return M.overs[b.g].p.map((v, j) => lerp(p[j], v, (b.j + 1) / b.of));
  }

  function drawFilm(t, n, a) {
    if (a <= 0) return;
    const G = S.G;
    const b = M.B[Math.max(0, n)];
    const o = M.overs[b.g];
    G.save();
    G.globalAlpha = a;
    fit(`${M.event}, ${M.place}, ${M.date}`, 60, 84, FT(28, 500), SOFT, 'left', 960);
    const over = t >= M.done;
    const second = M.overs.findIndex((q) => q.sd === b.sd) !== M.overs.findIndex((q) => q.i === b.i);
    fit(over ? CAP(M.result) : `${CAP(M.teams[b.sd])}, ${second ? 'SECOND' : 'FIRST'} INNINGS`, 60, 148, FT(35, 700), over ? winCol() : colOf(b.sd), 'left', 930);
    // The total beats with the boundaries and stops for a wicket
    let hit = null;
    for (let j = n; j >= 0 && j > n - 14; j--) if (M.B[j].rb >= 4 || M.B[j].k) { hit = M.B[j]; break; }
    const u = hit ? t - hit.t : 9;
    const k = hit && !hit.k ? 1 + 0.045 * Math.exp(-7 * u) * Math.cos(9 * u) : 1;
    const score = n < 0 ? '0/0' : `${b.R}/${b.W}`;
    G.save();
    G.translate(56, 330);
    G.scale(k, k);
    const w = text(score, 0, 0, FT(196, 700), hit && hit.k && u < 0.6 ? mixC(RED, INK, ease(u / 0.6)) : INK);
    G.restore();
    const tot = [0, 0];
    M.inn.forEach((q, j) => { if (j < b.i - 1) tot[q.sd] += q.R; });
    tot[b.sd] += n < 0 ? 0 : b.R;
    const lead = tot[b.sd] - tot[1 - b.sd];
    const say = b.i === 1 ? '' : b.i === 4 ? (lead > 0 ? '' : `${1 - lead} TO WIN`) : lead < 0 ? `${-lead} BEHIND` : lead ? `${lead} AHEAD` : 'LEVEL';
    fit(say, 56 + w + 26, 330, FT(46, 600), INK, 'left', 990 - w - 82);
    if (n >= 0) {
      const who = [b.bat, b.non];
      who.sort();
      who.forEach((p, j) => {
        const q = lastOf(p, b.i, n);
        fit(`${CAP(p)} ${q ? q.score : 0}`, 60 + j * 340, 396, FT(31, 600), outBy(p, b.i, t) ? RED : INK, 'left', 320);
      });
      fit(b.bowl, 990, 396, FT(31, 500), SOFT, 'right', 240);
    }

    // Odds, always in the same place
    const P = oddsAt(n);
    let y = ODDS.y;
    text(M.codes[0], ODDS.x + 15, y - 14, FT(21, 700), TEAM[0], 'center');
    P.forEach((v, j) => {
      const h = v * ODDS.h;
      box(ODDS.x, y, ODDS.w, h, [TEAM[0], DRAW, TEAM[1]][j]);
      if (h > 34) text(Math.round(v * 100), ODDS.x + 15, y + h / 2 + 7, FT(v > 0.995 ? 17 : 20, 700), j === 1 ? INK : NIGHT, 'center');
      y += h;
      if (j < 2) box(ODDS.x - 5, y - 1.5, ODDS.w + 10, 3, INK);
    });
    text(M.codes[1], ODDS.x + 15, ODDS.y + ODDS.h + 26, FT(21, 700), TEAM[1], 'center');

    // Totals so far, and the mark to pass
    const full = Math.max(...[0, 1].map((s) => M.inn.filter((q) => q.sd === s).reduce((p, q) => p + q.R, 0)));
    [0, 1].forEach((s) => {
      const yy = 1590 + s * 33;
      let x = 64;
      M.inn.forEach((q, j) => {
        if (q.sd !== s || j > b.i - 1 || n < 0) return;
        const r = j === b.i - 1 ? b.R : q.R;
        const ww = (r / full) * 790;
        box(x, yy, Math.max(0, ww - 2), 27, mixC(NIGHT, TEAM[s], j > 1 ? 0.62 : 0.95));
        x += ww;
      });
      const mark = 64 + ((tot[1 - b.sd] + 1) / full) * 790;
      if (b.i === 4 && s === b.sd && x > mark - 100 && t < M.done) x = mark + 2;
      text(`${M.codes[s]} ${tot[s]}`, x + 8, yy + 21, FT(22, 700), TEAM[s]);
    });
    if (b.i === 4 && t < M.done) {
      const x = 64 + ((tot[1 - b.sd] + 1) / full) * 790;
      line(x, 1619, x, 1656, INK, 3);
    }

    // One sentence at a time
    let cap = null;
    M.say.forEach((q) => { if (q.t <= t) cap = q; });
    const words = cap ? cap.s : (M.open && M.open[0]) || '';
    G.font = FT(47, 700);
    const wide = G.measureText(words).width;
    fit(words, 60, 1732, FT(Math.max(31, Math.min(47, (47 * 990) / wide)), 700), INK, 'left', 990, clamp((cap ? t - cap.t : t) / 0.3));
    fit(`Above, a beat is a ball. Below, ${M.inns ? 'a row is an innings and ' : ''}a bar is an over, bright where it was fours and sixes. Red is a wicket.`, 60, 1796, FT(21, 500), SOFT, 'left', 990);
    G.restore();
  }
  const winCol = () => (M.winnerIdx >= 0 ? TEAM[M.winnerIdx] : INK);
  const outBy = (p, i, t) => M.B.some((q) => q.i === i && q.out === p && q.t <= t);
  function lastOf(p, i, n) {
    for (let j = n; j >= 0 && M.B[j].i === i; j--) if (M.B[j].bat === p) return M.B[j];
    return null;
  }

  /* ---------- the scorecard: same order and places as the atlas card ---------- */
  function drawCard(t, ce) {
    if (ce <= 0) return;
    const G = S.G;
    const K = M.C;
    const h = ease((ce - 0.35) / 0.65);
    const picked = sel && sel.p;
    const dim = (p, q) => (!picked || p === sel.p || p === sel.v || (q && !sel.v && q.includes(sel.p)) ? 1 : 0.25);
    const TC = [TEAM[0], DRAW, TEAM[1]];
    G.save();
    G.globalAlpha = h;
    fit(`${M.event}, ${M.place}, ${M.date}`, 22, 48, FT(23, 500), SOFT, 'left', 1036);
    const w = text(M.resultHeadline, 21, 104, FT(50, 700), winCol());
    [0, 1].forEach((s) => fit(`${CAP(M.teams[s])} ${M.inn.filter((q) => q.sd === s).map((q) => q.R + (q.W < 10 ? '/' + q.W : '') + (q.dec ? ' dec' : '')).join(' & ')}`, 42 + w, 80 + s * 26, FT(22.5, 700), TEAM[s], 'left', 1000 - w));
    fit(`The five overs that moved it most. ${M.teams[0]} win, draw, ${M.teams[1]} win: before and after.`, 22, 142, FT(19.5, 500), SOFT, 'left', 1036);
    K.big.forEach((b, k) => {
      const x = 22 + k * 208;
      const q = b.o;
      tipbar(x, 162, 184, [b.a, b.z].map((p) => p.map((v, j) => [v, TC[j]])));
      fit(`${dayName(q.day)}, ${q.k.length ? q.k.map((z) => z[0]).join(', ') + ' out' : q.r === 1 ? '1 run' : q.r ? q.r + ' runs' : 'maiden'}`, x, 213, FT(17.5, 700), INK, 'left', 196);
      const j = [0, 1, 2].sort((p, z) => Math.abs(b.z[z] - b.a[z]) - Math.abs(b.z[p] - b.a[p]))[0];
      fit(`${[M.teams[0] + ' win', 'Draw', M.teams[1] + ' win'][j]} ${Math.round(b.a[j] * 100)}% to ${Math.round(b.z[j] * 100)}%`, x, 234, FT(15.5, 500), SOFT, 'left', 196);
    });

    // Under each day: the odds, then who batted
    const sc = K.stripScale;
    const kw = ovW(1);
    M.overs.forEach((o) => {
      let y = rowY(o.day - 1, 1) + 7;
      o.p.forEach((v, j) => {
        box(ovX(o, 1), y, kw + 0.4, v * 13 * sc + 0.3, TC[j]);
        y += v * 13 * sc;
      });
    });
    K.st.forEach((s) => {
      const x = K.X(s.x);
      const W = Math.max(2, (s.z === Math.floor(s.z) ? K.X(s.z - 1e-6) : K.X(s.z)) - x - 1.5);
      const y = rowY(s.day - 1, 1) + 7 + 15.5 * sc + 1 + s.q.l * 14 * sc;
      G.globalAlpha = h * dim(s.q.p);
      box(x, y, W, 12.5 * sc, mixC(NIGHT, TEAM[s.q.sd], 0.3));
      if (s.last && s.q.out) box(x + W - 2.6, y, 2.6, 12.5 * sc, RED);
      if (W > 26) fit(W > 70 || !s.last ? s.q.p + (s.last ? ` ${s.q.r}${s.q.out ? '' : '*'} (${s.q.b})` : '') : s.q.p, x + 3, y + 10 * sc, FT(11 * sc, 600), INK, 'left', W - 7);
    });
    G.globalAlpha = h;

    // Batting and bowling, two by two
    K.hit = [];
    M.inn.forEach((q, i) => {
      const x = i % 2 ? 566 : 22;
      const W = 492;
      let y = i > 1 ? 1328 : 992;
      const bt = M.bat[i].filter((b) => b[1] !== null);
      const dn = M.bat[i].filter((b) => b[1] === null).map((b) => b[0]);
      const RH = Math.min(15.4, 318 / (bt.length + (dn.length ? 1 : 0) + M.bowl[i].length + 2));
      const hd = (s, xx) => text(s, x + xx, y, FT(12, 700), SOFT, 'right');
      const num = (s, xx, wt = 500) => text(String(s), x + xx, y, FT(13.5, wt), INK, 'right');
      const wT = fit(`${CAP(M.teams[q.sd])} ${q.R}${q.W < 10 ? '/' + q.W : ''}${q.dec ? ' DEC' : ''}`, x, y, FT(15, 700), TEAM[q.sd], 'left', 335);
      fit(`extras ${q.R - bt.reduce((p, b) => p + b[1], 0)}, ${(q.R / (M.B.filter((b) => b.i === i + 1 && !b.ill).length / 6)).toFixed(2)} an over`, x + wT + 9, y, FT(12.5, 500), SOFT, 'left', 330 - wT);
      ['R', 'B', '4S', '6S', 'SR'].forEach((s, k) => hd(s, [372, 404, 432, 458, W][k]));
      box(x, y + 4, W, 1.2, SOFT);
      y += RH + 2;
      bt.forEach((b) => {
        K.hit.push([x, y, b[0]]);
        G.globalAlpha = h * dim(b[0], b[6]);
        if (picked && b[0] === sel.p) box(x - 5, y - 11.5, W + 10, RH, mixC(NIGHT, TEAM[q.sd], 0.24));
        fit(b[0], x, y, FT(13.5, 600), INK, 'left', 120);
        fit(b[5] ? C.howT(b[5], b[6]) : 'not out', x + 124, y, FT(12.5, 500), SOFT, 'left', 206);
        num(b[1], 372, 700);
        num(b[2], 404);
        num(b[3] || '-', 432);
        num(b[4] || '-', 458);
        num(b[2] ? Math.round((b[1] / b[2]) * 100) : '-', W);
        y += RH;
      });
      G.globalAlpha = h;
      if (dn.length) {
        fit('Did not bat: ' + dn.join(', '), x, y, FT(12.5, 500), SOFT, 'left', W);
        y += RH;
      }
      y += 6;
      text(CAP(M.teams[1 - q.sd]) + ' BOWLING', x, y, FT(12, 700), SOFT);
      ['O', 'M', 'R', 'W', 'ECON'].forEach((s, k) => hd(s, [330, 366, 404, 436, W][k]));
      box(x, y + 4, W, 1.2, SOFT);
      y += RH + 2;
      M.bowl[i].forEach((b) => {
        K.hit.push([x, y, b[0]]);
        G.globalAlpha = h * dim(b[0]);
        if (picked && b[0] === sel.p) box(x - 5, y - 11.5, W + 10, RH, mixC(NIGHT, TEAM[1 - q.sd], 0.24));
        fit(b[0], x, y, FT(13.5, 600), INK, 'left', 260);
        num(Math.floor(b[1] / 6) + (b[1] % 6 ? '.' + (b[1] % 6) : ''), 330);
        num(b[4] || '-', 366);
        num(b[2], 404);
        num(b[3] || '-', 436, 700);
        num(((b[2] / b[1]) * 6).toFixed(1), W);
        y += RH;
      });
      G.globalAlpha = h;
    });
    box(22, 1684, 1036, 1.2, SOFT);
    fit(CAP(M.result), 22, 1722, FT(26, 700), winCol(), 'left', 1036);
    fit((M.end && M.end[0]) || '', 22, 1756, FT(21, 600), INK, 'left', 1036);
    fit(`${M.sourceNote} Win odds are the atlas model. Bowling styles are ${M.light ? 'from Wikipedia and ' : ''}a hand-made table.`, 22, 1790, FT(17.5, 500), SOFT, 'left', 1036);
    fit(`Tap a player to follow them through the match. Tap an over, or drag across ${M.inns ? 'an innings' : 'a day'}, for that stretch.`, 22, 1820, FT(17.5, 600), INK, 'left', 1036);
    G.restore();
  }

  const cardness = (t) => ease((t - M.cardAt) / 1.5);
  const use = (m) => { M = m; TEAM = m.night; };

  function draw(ctx, m, t, pick) {
    use(m);
    sel = pick && (pick.p || pick.a !== undefined) ? pick : null;
    C.resetTheme(ctx);
    S.BG = S.PAPER = NIGHT;
    S.INK = INK;
    S.SOFT = SOFT;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    C.baseTransform(ctx, H);
    const n = ballAt(t);
    const ce = cardness(t);
    const film = 1 - ease(ce * 2.2);
    drawFilm(t, n, film);
    drawMonitor(t, n, film);
    drawDays(t, n, ce);
    drawCard(t, ce);
  }

  /* What is under a point: a player, or an over */
  function hit(m, t, x, y) {
    use(m);
    const ce = cardness(t);
    const n = ballAt(t);
    if (n < 0) return null;
    const card = ce > 0.99;
    if (card) {
      const q = M.C.hit.find((z) => x >= z[0] - 4 && x < z[0] + 496 && y > z[1] - 12.5 && y < z[1] + 4);
      if (q) return { p: q[2] };
    }
    const k = M.days.findIndex((_, d) => y > rowY(d, ce) - (card ? M.C.topOff : 88) && y < rowY(d, ce) + (card ? 86 * M.C.stripScale : 34));
    if (k < 0) return null;
    const dy = y - rowY(k, ce);
    const w = ovW(ce);
    const o = M.overs.find((q) => q.day === k + 1 && q.g <= M.B[n].g && x >= ovX(q, ce) && x < ovX(q, ce) + w);
    const sc = M.C.stripScale;
    const lanes = card ? 7 + 45.5 * sc : 8;
    if (dy > lanes) {
      const end = dy > lanes + (card ? 12 * sc : 11.5) ? 1 : 0;
      const s = M.spells.find((q) => q.a.day === k + 1 && q.end === end && x >= ovX(q.a, ce) && x < ovX(tail(q), ce) + w && q.a.g <= M.B[n].g);
      return s ? { p: s.w[0] } : null;
    }
    if (card && dy > 7 + 15.5 * sc) {
      const l = dy > 7 + 15.5 * sc + 14 * sc ? 1 : 0;
      const s = M.C.st.find((q) => q.day === k + 1 && q.q.l === l && x >= M.C.X(q.x) && x < M.C.X(q.z - 1e-6) + 2);
      return s ? { p: s.q.p } : null;
    }
    return o ? { o: o.g } : null;
  }

  /* Overs touched by the player picked out, and what they did in each */
  let memo = null;
  function focus() {
    if (!sel) return null;
    const key = [M.id, sel.p, sel.v, sel.a, sel.z].join('|');
    if (memo && memo.key === key) return memo.F;
    const over = {};
    if (sel.p) {
      const st = (p) => ((M.bowlers[0].concat(M.bowlers[1]).find((q) => q[0] === p) || [])[2]) || 'other';
      let wk = 0;
      M.B.forEach((b) => {
        if (!b.j) wk = 0;
        const bats = b.bat === sel.p && (!sel.v || b.bowl === sel.v);
        const bowls = b.bowl === sel.p && (!sel.v || b.bat === sel.v);
        const gone = b.out === sel.p && (!sel.v || b.bowl === sel.v);
        const held = !sel.v && b.out && fielder(b) === sel.p;
        if (bats || bowls || gone || held) {
          const f = (over[b.g] = over[b.g] || { bat: 0, con: 0, k: [] });
          if (bats) f.bat += b.rb;
          if (bowls) { f.con += b.con; f.style = st(sel.p); }
          if (b.out && (gone || held || (bowls && b.cred))) f.k.push(wk);
        }
        wk += b.k;
      });
    } else for (let g = sel.a; g <= sel.z; g++) over[g] = {};
    memo = { key, F: { over, range: !sel.p } };
    return memo.F;
  }
  const fielder = (b) => {
    const q = M.bat[b.i - 1].find((z) => z[0] === b.out);
    return q && q[6] ? q[6][1] : '';
  };
  const dayName = (d) => {
    const s = M.days[d - 1].label;
    return s ? s[0] + s.slice(1).toLowerCase().replace(' (res)', '') : 'Day ' + d;
  };

  /* Where to hang a note for an over */
  function spot(m, t, g) {
    use(m);
    const ce = cardness(t);
    return [ovX(M.overs[g], ce) + ovW(ce) / 2, rowY(M.overs[g].day - 1, ce) + 10];
  }

  /* Sound: a heart. Two soft knocks for a boundary, one deep one for a wicket. Follows any speed. */
  function knock(ac, f0, f1, g, len, at = 0) {
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const v = ac.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(g, t + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v).connect(ac.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  function listen(m, ac, t0, t1) {
    use(m);
    const from = ballAt(t0);
    const to = ballAt(t1);
    for (let j = from + 1; j <= to && j - from < 12; j++) {
      const b = M.B[j];
      if (b.k) knock(ac, 120, 34, 0.7, 0.75);
      else if (b.rb >= 4) { knock(ac, 92, 52, 0.4, 0.16); knock(ac, 76, 44, 0.3, 0.18, 0.13); }
      else if (b.r) knock(ac, 170, 120, 0.05, 0.05);
    }
  }

  C.pulse = {
    H, NIGHT, INK, SOFT, RED, LANE, prep, draw, hit, spot, listen, fielder: (m, b) => { use(m); return fielder(b); },
    dayName: (m, d) => { use(m); return dayName(d); },
    rows: (m, t) => { use(m); return M.days.map((_, d) => rowY(d, cardness(t))); },
    isCard: (m, t) => { use(m); return cardness(t) > 0.99; }
  };
})();
