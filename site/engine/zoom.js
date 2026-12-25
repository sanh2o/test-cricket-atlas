/* Test Cricket Atlas — Zoom and pan for a canvas, shared by the atlas and the lab pages */
(() => {
  'use strict';
  const C = window.TCA;
  const $ = (q) => document.querySelector(q);

  /* Zoom: the canvas keeps its size and the picture is redrawn at the new scale, so small print
     becomes readable print. Buttons, + / - keys, double-click, pinch or Ctrl+wheel; drag to move. */
  function makeZoom(canvas, prefix, getH, redraw, busy, getRows) {
    const v = { s: 1, x: 0, y: 0 };
    const MAX = 8;
    const ptrs = new Map();
    let moved = false;
    let last = null;
    const label = $(`#${prefix}-zoom-reset`);
    const hint = $(`#${prefix}-zoom-hint`);

    function settle() {
      const H = getH();
      v.x = C.clamp(v.x, 0, C.PW - C.PW / v.s);
      v.y = C.clamp(v.y, 0, H - H / v.s);
      canvas.classList.toggle('is-zoomed', v.s > 1);
      label.textContent = (v.s < 10 && v.s % 1 ? v.s.toFixed(1) : Math.round(v.s)) + '×';
      hint.textContent = v.s > 1 ? 'Drag to move around' : 'Zoom in to read the bowlers';
      redraw();
    }
    // Fraction of the canvas under a screen point
    const frac = (cx, cy) => {
      const r = canvas.getBoundingClientRect();
      return [(cx - r.left) / r.width, (cy - r.top) / r.height, r];
    };
    const toLogical = (cx, cy) => {
      const [fx, fy, r] = frac(cx, cy);
      return [v.x + (fx * C.PW) / v.s, v.y + (fy * getH()) / v.s, r];
    };
    const toScreen = (x, y, r) => [((x - v.x) * v.s * r.width) / C.PW, ((y - v.y) * v.s * r.height) / getH()];
    function zoomAt(s, cx, cy) {
      const [fx, fy] = frac(cx, cy);
      const [lx, ly] = toLogical(cx, cy);
      v.s = C.clamp(s, 1, MAX);
      if (v.s < 1.02) v.s = 1;
      v.x = lx - (fx * C.PW) / v.s;
      v.y = ly - (fy * getH()) / v.s;
      settle();
    }
    /* Buttons and keys keep to the left edge, where innings begin, until the reader moves away from it.
       The first step takes the innings nearest the middle of the screen, close enough to read initials. */
    function step(f) {
      const r = canvas.getBoundingClientRect();
      const top = Math.max(r.top, 0);
      const bot = Math.min(r.bottom, window.innerHeight);
      const cx = v.x < 40 ? r.left : r.left + r.width / 2;
      let cy = (top + bot) / 2;
      if (v.s === 1 && f > 1) {
        const rows = getRows().map((y) => r.top + (y / getH()) * r.height);
        if (rows.length) cy = rows.reduce((a, b) => (Math.abs(b - cy) < Math.abs(a - cy) ? b : a));
        f = C.clamp(1480 / r.width, f, 4);
      }
      zoomAt(v.s * f, cx, cy);
    }
    const reset = () => {
      v.s = 1;
      v.x = v.y = 0;
      settle();
    };

    $(`#${prefix}-zoom-in`).addEventListener('click', () => step(1.6));
    $(`#${prefix}-zoom-out`).addEventListener('click', () => step(1 / 1.6));
    label.addEventListener('click', reset);
    canvas.addEventListener('dblclick', (e) => zoomAt(v.s > 1 ? 1 : 3, e.clientX, e.clientY));
    canvas.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAt(v.s * Math.exp(-e.deltaY * 0.006), e.clientX, e.clientY);
    }, { passive: false });
    // Two fingers on the canvas zoom the picture, not the page
    canvas.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || v.s > 1) e.preventDefault(); }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      if (!ptrs.size) moved = false;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      last = null;
    });
    window.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      const was = ptrs.get(e.pointerId);
      const now = [e.clientX, e.clientY];
      if (ptrs.size >= 2) {
        ptrs.set(e.pointerId, now);
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;
        if (last) zoomAt((v.s * d) / Math.max(1, last), mx, my);
        last = d;
        moved = true;
        return;
      }
      if (v.s === 1 || busy()) return;
      if (!moved && Math.hypot(now[0] - was[0], now[1] - was[1]) < 5) return;
      moved = true;
      ptrs.set(e.pointerId, now);
      const r = canvas.getBoundingClientRect();
      v.x -= ((now[0] - was[0]) / r.width) * (C.PW / v.s);
      const perPx = getH() / v.s / r.height;
      const want = v.y - (now[1] - was[1]) * perPx;
      v.y = want;
      settle();
      // At the top or bottom of the picture a finger goes on to scroll the page
      if (e.pointerType === 'touch') window.scrollBy(0, (want - v.y) / perPx);
    });
    ['pointerup', 'pointercancel'].forEach((n) =>
      window.addEventListener(n, (e) => {
        ptrs.delete(e.pointerId);
        last = null;
      })
    );
    // A drag or pinch ends in a click event: swallow it so it does not also pause or select
    canvas.addEventListener('click', (e) => {
      if (moved) e.stopImmediatePropagation();
      moved = false;
    }, true);

    return { view: v, reset, step, toLogical, toScreen };
  }

  C.makeZoom = makeZoom;
})();
