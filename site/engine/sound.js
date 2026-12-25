/* Test Cricket Atlas — Procedural Web Audio Sound Engine (ported & generalized from Iteration 6 6_sound.js)
   Runs are plucked strings, wickets are low drums, wall blocks are knocks of wood, rain is soft noise. */
(() => {
  'use strict';

  function buildSoundEvents(M) {
    const { lerp, TCOLS } = window.TCA;
    const E = [];
    if (M.fmt === 'Series') {
      (M.tests || []).forEach((q) =>
        (q.inn || []).forEach((i) =>
          (i.o || []).forEach((o, k) => {
            const len = Math.max(1, i.o.length);
            const t = lerp(i.t0, i.t1, k / len);
            if (o.k) E.push({ t, k: 'out', g: 0.36 });
            else if (k % 6 === 0 && o.r) E.push({ t, k: 'run', n: Math.min(3, 1 + (o.r >> 2)), d: 5 + (k % 5), g: 0.15, pan: i.sd ? 0.4 : -0.4 });
          })
        )
      );
      return E;
    }

    if (M.fmt === 'Test') {
      const from = M.hasWall && M.wall && M.wall.length ? M.wall[0].g : Infinity;
      const lastDay = (M.days || []).length;
      (M.overs || []).forEach((o) => {
        if (o.g >= from || o.t0 === undefined || o.t1 === undefined) return;
        const t = lerp(o.t0, o.t1, 0.5);
        const pan = o.sd ? 0.4 : -0.4;
        const ten = o.day === lastDay ? 1 : 0;
        if (o.k && o.k.length) E.push({ t, k: 'out', g: 0.56 });
        else if (o.s) E.push({ t, k: 'six', d: 5 + (o.o % 5), g: 0.19, pan, ten });
        else if (o.f) E.push({ t, k: 'four', d: 5 + ((o.o * 2) % 5), g: 0.19, pan, ten });
        else if (o.r && o.g % 2 === 0) E.push({ t, k: 'run', n: 1, d: 5 + ((o.o * 2) % 5), g: 0.15, pan, ten });
      });

      if (M.hasWall && M.wall) {
        M.wall.forEach((b, j) =>
          E.push(
            b.r
              ? { t: b.t + 0.05, k: b.rb >= 4 ? 'four' : 'run', n: Math.max(1, b.rb), d: 5 + (j % 5), g: 0.22, pan: 0.4, ten: 1 }
              : { t: b.t + 0.72, k: 'wood', n: j, g: 0.18, pan: ((b.lg % TCOLS) / TCOLS - 0.5) * 1.1 }
          )
        );
      }
      if (M.rainWin) {
        Object.values(M.rainWin).forEach(([r0, r1]) => {
          if (r0 !== undefined && r1 !== undefined) E.push({ t: r0 + 0.1, z: r1, k: 'rain', g: 0.05 });
        });
      }
      if (M.done) E.push({ t: M.done, k: 'six', d: 5, g: 0.3, pan: 0 });
    }
    return E;
  }

  // speed: same notes, closer together or further apart, never higher or lower
  function synthAudio(M, sr = 24000, speed = 1) {
    const { ease, rnd } = window.TCA;
    const N = Math.max(sr, Math.ceil(((M.dur || 10) / speed) * sr));
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    let sd = 7;
    const rn = () => {
      sd = (sd * 16807) % 2147483647;
      return sd / 1073741823.5 - 1;
    };

    const pluck = (t, f, g, pan, dec = 0.9962) => {
      const P = sr / f;
      const n = Math.max(2, Math.floor(P));
      const fr = P - n;
      const buf = new Float32Array(n + 2);
      let lp = 0;
      for (let i = 0; i <= n + 1; i++) {
        lp += (rn() - lp) * 0.42;
        buf[i] = lp;
      }
      const s0 = Math.floor(t * sr);
      const len = Math.min(N - s0, Math.floor(sr * 1.6));
      let k = 0;
      const gl = g * Math.cos(((pan + 1) * Math.PI) / 4);
      const gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
      for (let i = 0; i < len; i++) {
        const a = buf[k];
        const b = buf[(k + 1) % n];
        const y = a * (1 - fr * 0.5) + b * fr * 0.5;
        buf[k] = dec * (0.5 * a + 0.5 * b);
        const at = Math.min(1, i / 24);
        const fd = i > len - 700 ? (len - i) / 700 : 1;
        if (s0 + i >= 0 && s0 + i < N) {
          L[s0 + i] += y * gl * at * fd;
          R[s0 + i] += y * gr * at * fd;
        }
        k = (k + 1) % n;
      }
    };

    const drum = (t, g, f0 = 128, f1 = 52) => {
      const s0 = Math.floor(t * sr);
      const len = Math.min(N - s0, Math.floor(sr * 0.7));
      let ph = 0;
      for (let i = 0; i < len; i++) {
        const u = i / sr;
        const f = f1 + (f0 - f1) * Math.exp(-u * 17);
        ph += (2 * Math.PI * f) / sr;
        const y = Math.sin(ph) * g * Math.exp(-u * 5.6) * Math.min(1, i / 50);
        if (s0 + i >= 0 && s0 + i < N) {
          L[s0 + i] += y;
          R[s0 + i] += y;
        }
      }
    };

    const wood = (t, n, g, pan) => {
      const s0 = Math.floor(t * sr);
      const len = Math.min(N - s0, Math.floor(sr * 0.09));
      const f = 430 + 60 * rnd(n);
      let ph = 0;
      let q = 0;
      for (let i = 0; i < len; i++) {
        const u = i / sr;
        ph += (2 * Math.PI * f) / sr;
        q += (rn() - q) * 0.3;
        const y =
          (Math.sin(ph) * 0.7 + Math.sin(ph * 2.43) * 0.3 + q * 0.5 * Math.exp(-u * 300)) *
          Math.exp(-u * 62) *
          Math.min(1, i / 18) *
          g;
        if (s0 + i >= 0 && s0 + i < N) {
          L[s0 + i] += y * (1 - pan) * 0.7;
          R[s0 + i] += y * (1 + pan) * 0.7;
        }
      }
    };

    const rainS = (a, z, g) => {
      let q = 0;
      let w = 0;
      const start = Math.max(0, Math.floor(a * sr));
      const end = Math.min(N, Math.floor((z + 0.7) * sr));
      for (let i = start; i < end; i++) {
        const t = i / sr;
        const e = ease((t - a) / 0.5) * (1 - ease((t - z) / 0.7));
        q += (rn() - q) * 0.35;
        w += (rn() - w) * 0.35;
        L[i] += q * g * e;
        R[i] += w * g * e;
      }
    };

    const Sa = 146.83;
    const CALM = [0, 2, 4, 7, 9];
    const TENSE = [0, 3, 5, 8, 10];
    const hz = (sc, d) => Sa * Math.pow(2, (sc[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);

    buildSoundEvents(M).forEach((e) => {
      e.t /= speed;
      if (e.z !== undefined) e.z /= speed;
      const sc = e.ten ? TENSE : CALM;
      if (e.k === 'out') drum(e.t, e.g);
      else if (e.k === 'wood') wood(e.t, e.n, e.g, e.pan);
      else if (e.k === 'rain') rainS(e.t, e.z, e.g);
      else if (e.k === 'six') [0, 2, 4, 5].forEach((d, k) => pluck(e.t + k * 0.07, hz(sc, e.d + d + 3), e.g * 1.05, e.pan));
      else if (e.k === 'four') {
        pluck(e.t, hz(sc, e.d + 5), e.g * 1.15, e.pan);
        pluck(e.t + 0.045, hz(sc, e.d + 2), e.g * 0.8, e.pan);
      } else {
        for (let k = 0; k < (e.n || 1); k++) pluck(e.t + k * (e.sp || 0.07), hz(sc, e.d + k), e.g * 0.78, e.pan);
      }
    });

    // Subtle tension drone
    const ph = [0, 0, 0, 0];
    let lv = 0;
    const fs = [Sa, Sa * 1.0016, Sa * 1.5, Sa * 2];
    const wake = M.wake || new Float32Array([0.3]);
    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = wake[Math.min(wake.length - 1, Math.floor(t * speed * 30))];
      const tg = (0.01 + 0.02 * w) * Math.min(1, t / 1.5) * Math.min(1, ((M.dur || 10) / speed - t) / 1.5);
      lv += (tg - lv) * 0.00006;
      let y = 0;
      for (let k = 0; k < 4; k++) {
        ph[k] += (2 * Math.PI * fs[k]) / sr;
        y += (Math.sin(ph[k]) + 0.35 * Math.sin(2 * ph[k]) + 0.16 * Math.sin(3 * ph[k])) * [1, 0.8, 0.42 * (1 - w), 0.3][k];
      }
      y *= lv;
      L[i] += y;
      R[i] += y;
    }

    let pk = 0.0001;
    for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    const g = 1.75 / pk;
    for (let i = 0; i < N; i++) {
      L[i] = Math.tanh(L[i] * g) * 0.84;
      R[i] = Math.tanh(R[i] * g) * 0.84;
    }
    return { L, R, sr };
  }

  window.TCA = window.TCA || {};
  window.TCA.synthAudio = synthAudio;
})();
