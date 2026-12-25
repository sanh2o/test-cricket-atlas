/* Test Cricket Atlas — Core Canvas Primitives, Typography, Color Palettes & Shared Helpers */
(() => {
  'use strict';

  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = (u) => {
    u = clamp(u);
    return u * u * (3 - 2 * u);
  };
  const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);

  const PW = 1080;
  const PH = 1920;
  const RED = '#D8263A';
  const GOLD = '#C98A00';
  const DRAW_GREY = '#BDB9AE';
  const PAPER_LIGHT = '#F6F3EC';
  const INK_DARK = '#2A2A33';
  const SOFT_DARK = '#6C6A66';
  const SB = { x: 1022, w: 30, y: 470, h: 1090 };
  const T0X = 64;
  const TCOLS = 16;

  // Accessible team palettes: [shirtColor, contrastSafeTextColor, softPageTint, 3-letter code]
  const TEAM_PALETTE = {
    'India':        ['#1F5FBF', '#1B52A6', '#DCE9FA', 'IND'],
    'Australia':    ['#C98A00', '#8F6100', '#FAECD0', 'AUS'],
    'England':      ['#1D3557', '#1D3557', '#DCE4F0', 'ENG'],
    'South Africa': ['#1B7A43', '#156235', '#D9EFE2', 'SA'],
    'New Zealand':  ['#2F3542', '#262B36', '#E4E6EB', 'NZ'],
    'West Indies':  ['#7B1E3A', '#6E1933', '#F2DCE3', 'WI'],
    'Sri Lanka':    ['#0D47A1', '#0B3D8C', '#DCE6F7', 'SL'],
    'Pakistan':     ['#116D43', '#0D5735', '#D8ECE1', 'PAK'],
    'Bangladesh':   ['#006A4E', '#00563F', '#D6EBE4', 'BAN'],
    'Zimbabwe':     ['#B71C1C', '#981717', '#F6DCDC', 'ZIM'],
    'Afghanistan':  ['#1565C0', '#1253A0', '#DCE8F8', 'AFG'],
    'Ireland':      ['#2E7D32', '#236326', '#DFEFE0', 'IRE']
  };

  function hex(c) {
    if (!c) return [42, 42, 51];
    if (c[0] === '#') {
      const s = c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
      return [1, 3, 5].map((k) => parseInt(s.substr(k, 2), 16));
    }
    const m = c.match(/\d+/g);
    return m ? m.slice(0, 3).map(Number) : [42, 42, 51];
  }

  function mixC(a, b, u) {
    const p = hex(a);
    const q = hex(b);
    return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], u))).join(',')})`;
  }

  function lum(c) {
    const v = hex(c).map((x) => {
      x /= 255;
      return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }

  function contrastRatio(c1, c2) {
    const l1 = lum(c1);
    const l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function ensureReadableText(col, bg = PAPER_LIGHT) {
    if (contrastRatio(col, bg) >= 4.5) return col;
    for (let step = 0.15; step <= 0.85; step += 0.1) {
      const darker = mixC(col, '#111118', step);
      if (contrastRatio(darker, bg) >= 4.8) return darker;
    }
    return INK_DARK;
  }

  function resolveTeamStyle(teamName) {
    const p = TEAM_PALETTE[teamName];
    if (p) return { col: p[0], txt: p[1], tint: p[2], code: p[3] };
    return { col: '#3B4A6B', txt: '#2B3752', tint: '#E2E6F0', code: String(teamName || 'TM').toUpperCase().slice(0, 3) };
  }

  function ensureMatchColors(M) {
    const t0 = resolveTeamStyle(M.teams && M.teams[0]);
    const t1 = resolveTeamStyle(M.teams && M.teams[1]);
    // Disambiguate if both teams have very close blues (e.g., IND vs SL or IND vs ENG)
    let c0 = (M.col && M.col[0]) || t0.col;
    let c1 = (M.col && M.col[1]) || t1.col;
    let x0 = (M.txt && M.txt[0]) || t0.txt;
    let x1 = (M.txt && M.txt[1]) || t1.txt;
    let n0 = (M.tint && M.tint[0]) || t0.tint;
    let n1 = (M.tint && M.tint[1]) || t1.tint;

    const pair = new Set(M.teams || []);
    if (pair.has('India') && pair.has('Sri Lanka') && !M.col) {
      const idxSL = M.teams.indexOf('Sri Lanka');
      if (idxSL === 0) { c0 = '#C27400'; x0 = '#9A5B00'; n0 = '#FBE8C2'; }
      else { c1 = '#C27400'; x1 = '#9A5B00'; n1 = '#FBE8C2'; }
    }
    if (pair.has('South Africa') && pair.has('Pakistan') && !M.col) {
      const idxSA = M.teams.indexOf('South Africa');
      if (idxSA === 0) { c0 = '#1B7A43'; x0 = '#156235'; n0 = '#D9EFE2'; c1 = '#0D4F4A'; x1 = '#0A3E3A'; n1 = '#D6EAE8'; }
      else { c1 = '#1B7A43'; x1 = '#156235'; n1 = '#D9EFE2'; c0 = '#0D4F4A'; x0 = '#0A3E3A'; n0 = '#D6EAE8'; }
    }
    if (pair.has('South Africa') && pair.has('Bangladesh') && !M.col) {
      const idxBAN = M.teams.indexOf('Bangladesh');
      if (idxBAN === 0) { c0 = '#B8323B'; x0 = '#94242C'; n0 = '#F5DDE0'; }
      else { c1 = '#B8323B'; x1 = '#94242C'; n1 = '#F5DDE0'; }
    }

    M.col = [c0, c1];
    M.txt = [ensureReadableText(x0), ensureReadableText(x1)];
    M.tint = [n0, n1];
    return M;
  }

  const state = {
    G: null,
    INK: INK_DARK,
    SOFT: SOFT_DARK,
    PAPER: PAPER_LIGHT,
    BG: PAPER_LIGHT,
    view: null
  };

  /* Zoom window in logical units: scale s, top-left corner x,y. Everything is redrawn, never stretched. */
  const VIEW1 = { s: 1, x: 0, y: 0 };
  function baseTransform(ctx, H) {
    const v = state.view || VIEW1;
    const kx = (ctx.canvas.width / PW) * v.s;
    const ky = (ctx.canvas.height / H) * v.s;
    ctx.setTransform(kx, 0, 0, ky, -v.x * kx, -v.y * ky);
  }

  function resetTheme(ctx) {
    state.G = ctx;
    state.PAPER = PAPER_LIGHT;
    state.INK = INK_DARK;
    state.SOFT = SOFT_DARK;
    state.BG = PAPER_LIGHT;
  }

  const faint = (a) => `rgba(${hex(state.INK).join(',')},${a})`;
  const FT = (s, w = 500) => `${w} ${s}px "Anek Latin","Helvetica Neue",Arial,sans-serif`;
  const CAP = (s) => String(s || '').toUpperCase();
  const code = (t) => (TEAM_PALETTE[t] ? TEAM_PALETTE[t][3] : CAP(t).slice(0, 3));
  const rnd = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  function text(s, x, y, f, c, al = 'left', a = 1) {
    if (a <= 0 || s === undefined || s === null) return 0;
    const G = state.G;
    G.save();
    G.globalAlpha *= a;
    G.font = f;
    G.textAlign = al;
    G.textBaseline = 'alphabetic';
    G.fillStyle = c;
    G.fillText(String(s), x, y);
    const w = G.measureText(String(s)).width;
    G.restore();
    return w;
  }

  function fit(s, x, y, f, c, al, mw, a = 1, halo) {
    if (a <= 0 || s === undefined || s === null) return 0;
    const G = state.G;
    const str = String(s);
    G.save();
    G.globalAlpha *= a;
    G.font = f;
    G.textAlign = al || 'left';
    G.textBaseline = 'alphabetic';
    const w = G.measureText(str).width;
    G.translate(x, y);
    if (mw > 0 && w > mw) G.scale(mw / w, 1);
    if (halo) {
      G.strokeStyle = halo;
      G.lineWidth = 5;
      G.lineJoin = 'round';
      G.strokeText(str, 0, 0);
    }
    G.fillStyle = c;
    G.fillText(str, 0, 0);
    G.restore();
    return mw > 0 ? Math.min(w, mw) : w;
  }

  function box(x, y, w, h, c) {
    const G = state.G;
    G.fillStyle = c;
    G.fillRect(x, y, w, h);
  }

  function disc(x, y, r, c, s, lw) {
    const G = state.G;
    G.beginPath();
    G.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (c) {
      G.fillStyle = c;
      G.fill();
    }
    if (s) {
      G.strokeStyle = s;
      G.lineWidth = lw || 2;
      G.stroke();
    }
  }

  function line(x0, y0, x1, y1, c, w) {
    const G = state.G;
    G.strokeStyle = c;
    G.lineWidth = w;
    G.beginPath();
    G.moveTo(x0, y0);
    G.lineTo(x1, y1);
    G.stroke();
  }

  function streak(pts, c, w, a) {
    const G = state.G;
    const n = pts.length;
    G.save();
    G.lineCap = 'round';
    G.strokeStyle = c;
    for (let k = 1; k < n; k++) {
      G.globalAlpha = a * k / n;
      G.lineWidth = w * (0.25 + 0.75 * k / n);
      G.beginPath();
      G.moveTo(pts[k - 1][0], pts[k - 1][1]);
      G.lineTo(pts[k][0], pts[k][1]);
      G.stroke();
    }
    G.restore();
  }

  function stumps(x, y, h, rise, fly, seed, c) {
    const G = state.G;
    for (let k = 0; k < 3; k++) {
      const X = x + (k - 1) * h * 0.21;
      const v = fly * (0.8 + 0.5 * rnd(seed + k));
      const d = k - 1 + 0.35;
      G.save();
      G.translate(X + d * v * h * 1.5, y - Math.sin(Math.min(1, v) * Math.PI) * h * 0.75);
      G.rotate(d * v * 2.1);
      G.globalAlpha *= 1 - ease((fly - 0.45) / 0.55);
      box(-h * 0.045, -h * rise, h * 0.09, h * rise, c);
      G.restore();
    }
    [0, 1].forEach((k) => {
      const v = fly;
      G.save();
      G.translate(
        x + (k - 0.5) * h * 0.21 + (k - 0.3) * v * h * 1.6,
        y - h * rise - Math.sin(Math.min(1, v) * Math.PI * 0.8) * h * 1.5 + v * v * h * 0.9
      );
      G.rotate((k ? 1 : -1) * v * 5);
      G.globalAlpha *= (1 - ease((fly - 0.5) / 0.5)) * rise;
      box(-h * 0.1, -h * 0.03, h * 0.2, h * 0.06, c);
      G.restore();
    });
  }

  function ballAt(x, y, r, kind, age, a = 1) {
    if (a <= 0) return;
    const G = state.G;
    G.save();
    G.globalAlpha *= a;
    disc(
      x,
      y,
      r,
      kind === 'red' ? mixC('#C2182B', '#6E3A35', clamp(age)) : mixC('#FFFFFF', '#A39C8E', clamp(age)),
      kind === 'red' ? null : state.INK,
      r * 0.34
    );
    G.lineCap = 'round';
    G.strokeStyle = kind === 'red' ? 'rgba(255,255,255,.75)' : faint(0.45);
    G.lineWidth = Math.max(1, r * 0.16);
    G.beginPath();
    G.moveTo(x - r * 0.5, y + r * 0.42);
    G.lineTo(x + r * 0.5, y - r * 0.42);
    G.stroke();
    G.restore();
  }

  function seesaw(parts, labels, a, nx = 0, num, tieLock = false) {
    if (a <= 0) return;
    const G = state.G;
    G.save();
    G.globalAlpha *= a;
    G.translate(nx, 0);
    let y = SB.y;
    parts.forEach((q, k) => {
      const h = q[0] * SB.h;
      if (h > 0.01) {
        box(SB.x, y, SB.w, h + 0.5, q[1]);
      }
      if (k && (h > 0.01 || (tieLock && k === 2))) {
        box(SB.x - 6, y - 1.8, SB.w + 12, 3.6, state.INK);
      }
      if (num && num[k] && h > 40) {
        const ty = k ? (k === parts.length - 1 ? y + 27 : y + h / 2 + 7) : y + h - 10;
        text(num[k], SB.x + SB.w / 2, ty, FT(21, 700), lum(q[1]) > 0.4 ? '#24242C' : '#FFFFFF', 'center');
      }
      y += h;
    });
    if (tieLock) {
      const ym = SB.y + SB.h * 0.5;
      box(SB.x - 10, ym - 2.4, SB.w + 20, 4.8, state.INK);
      G.save();
      G.translate(SB.x - 14, ym);
      G.rotate(-Math.PI / 2);
      text('TIED 50/50', 0, 0, FT(16, 700), RED, 'center');
      G.restore();
    }
    text(labels[0][0], SB.x + SB.w / 2, SB.y - 13, FT(21, 700), labels[0][1], 'center');
    text(labels[1][0], SB.x + SB.w / 2, SB.y + SB.h + 29, FT(21, 700), labels[1][1], 'center');
    G.restore();
  }

  function toss(M, t, x, y, a) {
    if (a <= 0 || !M.toss || !M.toss[0]) return;
    const G = state.G;
    G.save();
    G.globalAlpha *= a;
    const n = M.tossed || 1;
    const one = 0.95;
    const k = Math.min(n - 1, Math.floor(t / one));
    const u = clamp((t - k * one) / (one * 0.82));
    const h = Math.sin(u * Math.PI) * 120;
    const f = Math.abs(Math.cos(u * Math.PI * 5)) * 0.94 + 0.06;
    const r = 30;
    G.translate(x, y - h);
    G.scale(1, f);
    disc(0, 0, r, '#D9B45A', '#8E6A1E', 4);
    disc(0, 0, r * 0.6, null, '#8E6A1E', 2.4);
    G.restore();
    const d = ease((t - n * one + 0.12) / 0.25);
    const decision = String(M.toss[1] || 'bat').toLowerCase().startsWith('b') && String(M.toss[1] || '').toLowerCase() !== 'bat' ? 'BOWL' : 'BAT';
    fit(CAP(M.toss[0]) + ' WIN THE TOSS AND ' + decision, x + 54, y + 10, FT(30, 700), state.INK, 'left', 880, a * d);
  }

  function tipbar(x, y, w, P) {
    const G = state.G;
    P.forEach((q, n) => {
      G.save();
      if (!n) G.globalAlpha *= 0.5;
      let X = x;
      q.forEach((z, k) => {
        if (z[0] > 0.001) box(X, y + (n ? 8 : 0), z[0] * w + 0.3, n ? 15 : 5, z[1]);
        if (k && n && z[0] > 0.001) box(X - 1.5, y + 5, 3, 21, state.INK);
        X += z[0] * w;
      });
      G.restore();
    });
  }

  function plaster(x, y, s, a = 1) {
    if (a <= 0) return;
    const G = state.G;
    G.save();
    G.globalAlpha *= a;
    G.translate(x, y);
    [0.75, -0.75].forEach((r) => {
      G.save();
      G.rotate(r);
      G.fillStyle = '#E3B98E';
      G.strokeStyle = '#9A6B3F';
      G.lineWidth = Math.max(1, s * 0.13);
      G.beginPath();
      if (G.roundRect) {
        G.roundRect(-s, -s * 0.36, 2 * s, s * 0.72, s * 0.34);
      } else {
        G.rect(-s, -s * 0.36, 2 * s, s * 0.72);
      }
      G.fill();
      G.stroke();
      G.restore();
    });
    G.restore();
  }

  const disp = (W, x) => {
    let d = 0;
    for (const [x0, a, A] of W) {
      const r = Math.abs(x - x0);
      if (r > a * 1100) continue;
      d += A * Math.exp(-3.1 * a) * Math.exp(-r / 300) * Math.sin(r / 27 - a * 21);
    }
    return d;
  };

  /* Letter geometry (over-as-letter) */
  const wideB = (b) => b.k === 'w' || b.k === 'n';
  const LET = { w: 23, hump: 23, four: 57, six: 93, gap: 19 };
  function letter(b) {
    const w = LET.w * (1 + 0.34 * (b.press || 0));
    const S = [];
    let x = 0;
    const c = (a, b1, c1, d, e, f, g, h) => S.push([a, b1, c1, d, e, f, g, h]);
    const hump = (W, h) => {
      c(x, 0, x + W * 0.22, 0, x + W * 0.2, h, x + W * 0.5, h);
      c(x + W * 0.5, h, x + W * 0.8, h, x + W * 0.78, 0, x + W, 0);
      x += W;
    };
    const loop = (W, h) => {
      c(x, 0, x + W * 0.62, 0, x + W * 1.02, h * 0.52, x + W * 0.82, h * 0.86);
      c(x + W * 0.82, h * 0.86, x + W * 0.68, h * 1.06, x + W * 0.3, h * 1.04, x + W * 0.3, h * 0.7);
      c(x + W * 0.3, h * 0.7, x + W * 0.3, h * 0.26, x + W * 0.52, 0, x + W, 0);
      x += W;
    };
    const flat = (W) => {
      c(x, 0, x + W * 0.33, 0, x + W * 0.66, 0, x + W, 0);
      x += W;
    };
    if (wideB(b)) {
      const W = w * 0.8;
      c(x, 0, x + W * 0.62, 0, x + W * 1.0, -13, x + W * 0.74, -20);
      c(x + W * 0.74, -20, x + W * 0.5, -25, x + W * 0.26, -20, x + W * 0.3, -13);
      c(x + W * 0.3, -13, x + W * 0.36, -4, x + W * 0.6, 0, x + W, 0);
      x += W;
    }
    let dot = 0;
    if (b.out) {
      flat(w * 0.4);
      dot = x + w * 0.55;
      return { adv: x + w * 1.15, S, dot };
    }
    if (b.rb === 6) loop(w * 1.75, LET.six);
    else if (b.rb === 4 || b.rb === 5) loop(w * 1.35, LET.four);
    else if (b.rb > 0) for (let k = 0; k < b.rb; k++) hump(b.rb === 1 ? w * 0.98 : w * 0.74, LET.hump);
    else if (b.r && !wideB(b)) {
      const n = b.r;
      for (let k = 0; k < Math.min(n, 4); k++) {
        const W = w * 0.8;
        c(x, 0, x + W * 0.22, 0, x + W * 0.2, -13, x + W * 0.5, -13);
        c(x + W * 0.5, -13, x + W * 0.8, -13, x + W * 0.78, 0, x + W, 0);
        x += W;
      }
    } else if (!wideB(b)) flat(w * 0.92);
    return { adv: x, S, dot };
  }

  const L4 = letter({ rb: 4, r: 4, k: '', press: 0 });
  const L6 = letter({ rb: 6, r: 6, k: '', press: 0 });

  function overPts(o, w, hurt) {
    const P = [];
    const n = (o.f || 0) + (o.s || 0);
    const seg = (L, x, lw, h, H) =>
      L.S.forEach((q, z) => {
        for (let u = z ? 1 : 0; u <= 6; u++) {
          const t = u / 6;
          const m = 1 - t;
          P.push([
            x + (lw / L.adv) * (m * m * m * q[0] + 3 * m * m * t * q[2] + 3 * m * t * t * q[4] + t * t * t * q[6]),
            (h / H) * (m * m * m * q[1] + 3 * m * m * t * q[3] + 3 * m * t * t * q[5] + t * t * t * q[7])
          ]);
        }
      });
    if (hurt) {
      [[0, 0], [0.18, 0], [0.3, 26], [0.46, -15], [0.62, 18], [0.76, 0], [1, 0]].forEach((q) =>
        P.push([q[0] * w * 1.6, q[1]])
      );
    } else if (n) {
      const capped = Math.min(n, 4);
      const lw = (w / capped) * 1.75;
      const sCount = Math.min(o.s || 0, capped);
      for (let j = 0; j < capped; j++) {
        const s6 = j < sCount;
        seg(s6 ? L6 : L4, (j * w) / capped - (j ? (w / capped) * 0.2 : 0), lw, s6 ? 52 : 34, s6 ? LET.six : LET.four);
      }
      P.push([Math.max(w, P[P.length - 1][0]), 0]);
    } else if (o.r) {
      const h = Math.min(44, 4 + 3.2 * o.r);
      for (let j = 0; j <= 8; j++) P.push([(w * j) / 8, h * Math.pow(Math.sin((Math.PI * j) / 8), 2)]);
    } else {
      P.push([0, 0], [w, 0]);
    }
    return P;
  }

  function overPath(o, X, Y, kx, ky, u, W) {
    const G = state.G;
    const n = o.pts.length;
    const to = u * (n - 1);
    G.beginPath();
    let hx = X;
    let hy = Y;
    for (let k = 0; k < n; k++) {
      if (k > to + 1) break;
      let p = o.pts[k];
      if (k > to) {
        const q = o.pts[k - 1];
        const f = to - (k - 1);
        p = [lerp(q[0], p[0], f), lerp(q[1], p[1], f)];
      }
      hx = X + p[0] * kx;
      hy = Y - p[1] * ky + (W && W.length ? disp(W, hx) : 0);
      if (k) G.lineTo(hx, hy);
      else G.moveTo(hx, hy);
    }
    G.stroke();
    return [hx, hy];
  }

  /* Passenger stick figure watcher */
  const SEQ = [
    { hp: [0, 34], ln: 0.32, hx: 9, f1: [24, 0], f2: [31, 0], h1: [20, 36], h2: [17, 35] },
    { hp: [0, 34], ln: 0.03, hx: 3, f1: [23, 0], f2: [31, 0], h1: [25, 60], h2: [22, 58] },
    { hp: [4, 34], ln: 0.36, hx: 3, f1: [20, 0], f2: [30, 0], h1: [34, 62], h2: [31, 60] },
    { hp: [17, 45], ln: 0.05, hx: 2, f1: [10, 0], f2: [25, 0], h1: [37, 72], h2: [34, 70] },
    { hp: [17, 45], ln: -0.03, hx: 0, f1: [9, 0], f2: [27, 0], h1: [28, 98], h2: [4, 98] }
  ];
  const WIN = { hp: [17, 46], ln: 0, hx: 0, f1: [8, 0], f2: [28, 0], h1: [52, 104], h2: [-18, 104] };
  const mixQ = (a, b, u) => {
    const m = (p, q) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    return {
      hp: m(a.hp, b.hp),
      ln: lerp(a.ln, b.ln, u),
      hx: lerp(a.hx, b.hx, u),
      f1: m(a.f1, b.f1),
      f2: m(a.f2, b.f2),
      h1: m(a.h1, b.h1),
      h2: m(a.h2, b.h2)
    };
  };
  function joint(x1, y1, x2, y2, l, d) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    let D = Math.hypot(dx, dy) || 0.01;
    if (D > 2 * l - 0.2) {
      x2 = x1 + (dx / D) * (2 * l - 0.2);
      y2 = y1 + (dy / D) * (2 * l - 0.2);
      D = 2 * l - 0.2;
    }
    const h = Math.sqrt(Math.max(0, l * l - (D * D) / 4));
    const ux = (x2 - x1) / D;
    const uy = (y2 - y1) / D;
    return [x1 + (ux * D) / 2 - uy * h * d, y1 + (uy * D) / 2 + ux * h * d, x2, y2];
  }
  function passenger(M, t, x, y, h, bg) {
    const G = state.G;
    if (!M.wake || !M.wake.length) return;
    const k = Math.min(M.wake.length - 1, Math.max(0, Math.round(t * 30)));
    const w = clamp(M.wake[k] * 1.02);
    const q = [[0, 0], [0.2, 1], [0.46, 2], [0.68, 3], [0.9, 4], [1.01, 4]];
    let a = 0;
    while (a < 4 && w >= q[a + 1][0]) a++;
    let p = mixQ(SEQ[q[a][1]], SEQ[q[a + 1][1]], ease((w - q[a][0]) / (q[a + 1][0] - q[a][0])));
    const e = t - M.done;
    if (e > -0.6) {
      const up = ease((e + 0.6) / 0.7);
      const dn = ease((e - 2.2) / 1.4);
      p = mixQ(p, WIN, up);
      p = mixQ(p, SEQ[1], dn);
      p = mixQ(p, SEQ[0], ease((e - 3.9) / 1.6));
    }
    const s = h / 120;
    G.save();
    G.translate(x, y);
    G.scale(s, -s);
    G.lineCap = G.lineJoin = 'round';
    G.strokeStyle = state.INK;
    G.lineWidth = 4.2;
    G.beginPath();
    G.moveTo(-34, 31);
    G.lineTo(14, 31);
    G.moveTo(-27, 31);
    G.lineTo(-27, 0);
    G.stroke();
    G.globalAlpha *= 0.25;
    G.beginPath();
    G.moveTo(-52, -3);
    G.lineTo(58, -3);
    G.stroke();
    G.globalAlpha = 1;
    const hip = p.hp;
    const sh = [hip[0] + Math.sin(p.ln) * 33, hip[1] + Math.cos(p.ln) * 33];
    const hd = [hip[0] + Math.sin(p.ln) * 51 + p.hx, hip[1] + Math.cos(p.ln) * 51 - p.hx * 0.5];
    const go = (pt, m) => {
      G.beginPath();
      G.moveTo(pt[0], pt[1]);
      G.lineTo(m[0], m[1]);
      G.lineTo(m[2], m[3]);
      G.stroke();
    };
    go(hip, joint(hip[0], hip[1], p.f1[0], p.f1[1], 23, 1));
    go(hip, joint(hip[0], hip[1], p.f2[0], p.f2[1], 23, 1));
    G.beginPath();
    G.moveTo(hip[0], hip[1]);
    G.lineTo(sh[0], sh[1]);
    G.stroke();
    go(sh, joint(sh[0], sh[1], p.h2[0], p.h2[1], 19, -1));
    const m = joint(sh[0], sh[1], p.h1[0], p.h1[1], 19, -1);
    go(sh, m);
    G.beginPath();
    G.arc(hd[0], hd[1], 12.5, 0, Math.PI * 2);
    G.fillStyle = bg;
    G.fill();
    G.stroke();
    G.restore();
  }

  function words(M, t, pa, y0 = 1650) {
    const G = state.G;
    if (!M.caps || !M.caps.length) return;
    let c = null;
    let ci = -1;
    M.caps.forEach((q, n) => {
      if (q.t <= t) {
        c = q;
        ci = n;
      }
    });
    if (!c) return;
    G.font = FT(54, 700);
    const o = [''];
    String(c.s)
      .split(' ')
      .forEach((w) => {
        const n = o[o.length - 1] + (o[o.length - 1] ? ' ' : '') + w;
        if (G.measureText(n).width > 790 && o[o.length - 1]) o.push(w);
        else o[o.length - 1] = n;
      });
    const nx = M.caps[ci + 1];
    const life = 1.9 + 0.034 * c.s.length;
    const gone = nx && nx.t - c.t > life + 0.9 ? ease((t - c.t - life) / 0.5) : 0;
    const a = ease((t - c.t) / 0.22) * (1 - gone) * pa;
    o.slice(0, 3).forEach((s, n) => text(s, 60, y0 + n * 62, FT(54, 700), state.INK, 'left', a));
  }

  const ovs = (n) => Math.floor(n / 6) + (n % 6 ? '.' + (n % 6) : '');
  const scr = (r, w) => (w >= 10 ? r + ' all out' : r + '/' + w);
  const bright = (c) => (lum(c) < 0.2 ? mixC(c, '#FFFFFF', 0.38) : c);
  const escHtml = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const SEL = { a: null, z: null, p: null };

  window.TCA = {
    clamp,
    lerp,
    ease,
    easeOut,
    PW,
    PH,
    RED,
    GOLD,
    DRAW_GREY,
    PAPER_LIGHT,
    INK_DARK,
    SOFT_DARK,
    SB,
    T0X,
    TCOLS,
    TEAM_PALETTE,
    hex,
    mixC,
    lum,
    contrastRatio,
    ensureReadableText,
    resolveTeamStyle,
    ensureMatchColors,
    state,
    resetTheme,
    baseTransform,
    KEY_H: 2264,
    faint,
    FT,
    CAP,
    code,
    rnd,
    text,
    fit,
    box,
    disc,
    line,
    streak,
    stumps,
    ballAt,
    seesaw,
    toss,
    tipbar,
    plaster,
    disp,
    wideB,
    LET,
    letter,
    L4,
    L6,
    overPts,
    overPath,
    passenger,
    words,
    ovs,
    scr,
    bright,
    escHtml,
    SEL
  };
})();
