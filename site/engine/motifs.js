/* Test Cricket Atlas — Subtle "Keen-Eye" Signature Motif Renderers
   Supports all 14 contract motif types + optional secondary motif.
   Subtle by default so casual viewers see crisp handwriting; when spoiler spotlight is opened,
   a gentle dashed ellipse + short label shows exactly where the motif lives. */
(() => {
  'use strict';

  function renderSingleMotif(ctx, M, t, spec, revealSpotlight, labelText) {
    const C = window.TCA;
    const { clamp, lerp, ease, mixC, box, disc, line, fit, plaster, FT, RED, GOLD, state } = C;
    const tests = M.tests || [];
    const ti = clamp(typeof spec.testIdx === 'number' ? spec.testIdx : 0, 0, Math.max(0, tests.length - 1));
    const q = tests[ti];
    if (!q || !q.inn || !q.inn.length) return;

    const ii = clamp(typeof spec.innIdx === 'number' ? spec.innIdx : q.inn.length - 1, 0, q.inn.length - 1);
    const inn = q.inn[ii];
    if (!inn || !inn.o || !inn.o.length) return;

    const len = inn.o.length;
    const os = clamp(typeof spec.overStart === 'number' ? spec.overStart : 0, 0, len - 1);
    const oe = clamp(typeof spec.overEnd === 'number' ? spec.overEnd : Math.min(len - 1, os + 8), os, len - 1);

    const prog = inn.t1 > inn.t0 ? clamp(((t - inn.t0) / (inn.t1 - inn.t0)) * len, 0, len) : (t >= inn.t0 ? len : 0);
    if (prog < os + 0.25) return;
    const vis = ease((prog - os) / Math.max(2, Math.min(10, oe - os + 2)));

    const x0 = M.sx + os * M.tw;
    const x1 = M.sx + Math.min(prog, oe + 1) * M.tw;
    const xFull1 = M.sx + (oe + 1) * M.tw;
    const xm = (x0 + xFull1) / 2;
    const y = inn.y;
    const yu = y + (inn.z ? 34 : 24); // underlines sit below the bowling strip
    const spanW = Math.max(8, x1 - x0);
    const fullW = Math.max(12, xFull1 - x0);
    const type = String(spec.type || '').toLowerCase();

    ctx.save();
    let spotX = xm;
    let spotY = y - 2;
    let spotRx = Math.max(20, fullW / 2 + 10);
    let spotRy = 18;

    switch (type) {
      case 'follow_on_band': {
        // Faint golden unbroken horizontal thread across the follow-on stand
        ctx.globalAlpha = 0.82 * vis;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, yu + 14.5);
        ctx.lineTo(x1, yu + 14.5);
        ctx.stroke();
        disc(x0, yu + 14.5, 2.7, GOLD);
        if (prog >= oe + 0.4) disc(xFull1, yu + 14.5, 2.7, GOLD);
        spotY = yu + 14;
        break;
      }
      case 'ankle_plaster': {
        // Small subtle crossed bandage plaster at overStart + hairline margin bracket
        plaster(x0 + 9, y - 15, 7.2, 0.9 * vis);
        ctx.globalAlpha = 0.72 * vis;
        line(xFull1 + 2, y - 12, xFull1 + 2, y + 11, RED, 1.5);
        spotX = x0 + 9;
        spotY = y - 14;
        spotRx = 22;
        break;
      }
      case 'reverse_swing_ink': {
        // Subtle warm copper sheen undulating beneath the reverse-swing spell
        ctx.globalAlpha = 0.78 * vis;
        ctx.strokeStyle = '#B85D2A';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        const steps = Math.max(8, Math.round(spanW / 3.2));
        for (let k = 0; k <= steps; k++) {
          const px = lerp(x0, x1, k / steps);
          const py = yu + 15 + Math.sin(k * 1.15) * 2.4;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        spotY = yu + 15;
        break;
      }
      case 'chase_surge': {
        // Faint ascending dotted arc across the decisive chase passage
        ctx.globalAlpha = 0.75 * vis;
        ctx.strokeStyle = M.txt[inn.sd] || state.INK;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([3, 3.5]);
        ctx.beginPath();
        ctx.moveTo(x0, y + 13);
        ctx.quadraticCurveTo(xm, y - 21, x1, y - 9);
        ctx.stroke();
        ctx.setLineDash([]);
        if (prog >= oe + 0.4) disc(xFull1, y - 9, 2.8, M.txt[inn.sd] || state.INK);
        spotY = y - 6;
        break;
      }
      case 'brick_wall': {
        // Tiny pale-ink brick hatch tucked beneath the defensive wall
        const brickW = 6.2;
        const brickH = 3.1;
        const cols = Math.max(4, Math.floor(spanW / (brickW + 1.3)));
        const col = M.col[inn.sd] || '#1F5FBF';
        ctx.globalAlpha = 0.72 * vis;
        for (let r = 0; r < 2; r++) {
          for (let k = 0; k < cols; k++) {
            const bx = x0 + k * (brickW + 1.3) + (r ? brickW * 0.5 : 0);
            if (bx + brickW > x1 + 2) break;
            box(bx, yu + 14 + r * (brickH + 1.1), brickW, brickH, (k + r) % 6 === 0 ? mixC('#FFFFFF', col, 0.48) : col);
          }
        }
        spotY = yu + 16;
        break;
      }
      case 'collapse_fracture': {
        // Hairline fracture notch + ruby tick marking a dramatic collapse
        ctx.globalAlpha = 0.85 * vis;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(xFull1 + 2, y - 14);
        ctx.lineTo(xFull1 + 7, y - 6);
        ctx.lineTo(xFull1 + 3, y + 1);
        ctx.lineTo(xFull1 + 8, y + 8);
        ctx.lineTo(xFull1 + 4, y + 14);
        ctx.stroke();
        // Subtle dashed underline under the collapsed innings
        if (!inn.z) {
          ctx.globalAlpha = 0.45 * vis;
          ctx.setLineDash([2.5, 2.5]);
          line(x0, yu + 14.5, x1, yu + 14.5, RED, 1.3);
          ctx.setLineDash([]);
        }
        spotX = xFull1 + 4;
        spotY = y;
        spotRx = Math.max(20, fullW / 2 + 8);
        break;
      }
      case 'hat_trick_dots': {
        // Three tight ruby dots with a fine connecting arc above overStart
        const cx = x0 + M.tw * 0.5;
        ctx.globalAlpha = 0.9 * vis;
        [-4.8, 0, 4.8].forEach((dx) => disc(cx + dx, y - 13, 2.9, RED));
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(cx, y - 9.5, 7.0, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        spotX = cx;
        spotY = y - 13;
        spotRx = 20;
        break;
      }
      case 'one_run_hairline': {
        // Razor-thin vertical caliper tick right at overEnd
        const tx = xFull1 + 2.5;
        ctx.globalAlpha = 0.88 * vis;
        line(tx, y - 17, tx, y + 15, RED, 1.5);
        line(tx - 3.5, y - 17, tx + 3.5, y - 17, RED, 1.3);
        line(tx - 3.5, y + 15, tx + 3.5, y + 15, RED, 1.3);
        spotX = tx;
        spotY = y - 1;
        spotRx = 18;
        break;
      }
      case 'concussion_pulse': {
        // Faint double concentric pulse ring at overStart
        const cx = x0 + M.tw * 0.5;
        const cy = y - 11;
        ctx.globalAlpha = 0.78 * vis;
        disc(cx, cy, 4.8, null, RED, 1.5);
        ctx.globalAlpha = 0.42 * vis;
        disc(cx, cy, 9.5, null, RED, 1.2);
        ctx.globalAlpha = 0.2 * vis;
        disc(cx, cy, 14.2, null, RED, 1.0);
        spotX = cx;
        spotY = cy;
        spotRx = 22;
        break;
      }
      case 'spin_spiral': {
        // Delicate tiny ink whorl / curved spin-drift ticks along [overStart, overEnd]
        ctx.globalAlpha = 0.72 * vis;
        ctx.strokeStyle = '#8B5A2B';
        ctx.lineWidth = 1.4;
        const step = Math.max(8, Math.min(14, fullW / 6));
        for (let px = x0 + 4; px <= x1 - 2; px += step) {
          ctx.beginPath();
          ctx.arc(px, yu + 14.5, 3.4, 0.25, Math.PI * 1.35);
          ctx.stroke();
        }
        spotY = yu + 14;
        break;
      }
      case 'marathon_ribbon': {
        // Subtle double baseline underline across a marathon stand/innings
        ctx.globalAlpha = 0.74 * vis;
        const col = M.txt[inn.sd] || GOLD;
        line(x0, yu + 14.2, x1, yu + 14.2, col, 1.4);
        line(x0 + 3, yu + 17.2, Math.max(x0 + 3, x1 - 3), yu + 17.2, col, 1.1);
        spotY = yu + 15.5;
        break;
      }
      case 'rain_curtain': {
        // Faint diagonal blue-grey rain hatch across [overStart, overEnd]
        ctx.globalAlpha = 0.48 * vis;
        ctx.strokeStyle = '#5382B0';
        ctx.lineWidth = 1.3;
        for (let rx = x0; rx <= x1; rx += 5.2) {
          ctx.beginPath();
          ctx.moveTo(rx + 3, y - 16);
          ctx.lineTo(rx - 2, y + 4);
          ctx.stroke();
        }
        spotY = y - 6;
        break;
      }
      case 'pace_thunderbolt': {
        // Crisp tiny jagged ink streak across [overStart, overEnd]
        ctx.globalAlpha = 0.84 * vis;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        const mid = (x0 + x1) * 0.5;
        ctx.moveTo(x0, y - 12);
        ctx.lineTo(mid - 3, y - 16);
        ctx.lineTo(mid + 1, y - 9);
        ctx.lineTo(x1, y - 15);
        ctx.stroke();
        spotY = y - 13;
        break;
      }
      case 'debut_star': {
        // Tiny subtle 4-point ink star at overStart
        const cx = x0 + Math.max(M.tw * 0.5, 5);
        const cy = y - 14;
        const r1 = 6.4;
        const r2 = 2.0;
        ctx.globalAlpha = 0.86 * vis;
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? r1 : r2;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.55 * vis;
        line(x0, yu + 14.5, x1, yu + 14.5, GOLD, 1.3);
        spotX = cx;
        spotY = cy;
        spotRx = 20;
        break;
      }
      default: {
        ctx.globalAlpha = 0.72 * vis;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.6;
        line(x0, yu + 14.5, x1, yu + 14.5, GOLD, 1.6);
        disc(xm, yu + 14.5, 2.5, RED);
        spotY = yu + 14.5;
      }
    }

    if (revealSpotlight) {
      ctx.save();
      ctx.globalAlpha = 0.92 * vis;
      ctx.strokeStyle = RED;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const rx = Math.min(spotRx, 145);
      if (ctx.ellipse) {
        ctx.ellipse(spotX, spotY, rx, spotRy, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(spotX, spotY, Math.max(rx, spotRy), 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (labelText) {
        const fontStr = FT(14, 700);
        ctx.font = fontStr;
        const maxLabelW = 286;
        const rawW = ctx.measureText(labelText).width;
        const labelW = Math.min(rawW, maxLabelW);
        const padX = 10;
        const pillW = labelW + padX * 2;
        const pillH = 24;
        const tx = clamp(spotX, 28 + pillW / 2, 1052 - pillW / 2);
        const pillBottom = Math.max(178, Math.min(spotY - spotRy - 8, y - 34));
        const pillTop = pillBottom - pillH;

        // Tiny connector stem from pill down to spotlight ring
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(clamp(spotX, tx - pillW / 2 + 8, tx + pillW / 2 - 8), pillBottom);
        ctx.lineTo(clamp(spotX, tx - pillW / 2 + 8, tx + pillW / 2 - 8), spotY - spotRy);
        ctx.stroke();

        // Warm-paper opaque pill behind label so text never collides with longhand loops
        ctx.fillStyle = '#FBF9F4';
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(tx - pillW / 2, pillTop, pillW, pillH, 6);
        } else {
          ctx.rect(tx - pillW / 2, pillTop, pillW, pillH);
        }
        ctx.fill();
        ctx.stroke();

        fit(labelText, tx, pillTop + 16.5, fontStr, RED, 'center', maxLabelW, 1);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSeriesMotif(ctx, M, t, revealSpotlight) {
    if (!M || !M.motif) return;
    renderSingleMotif(ctx, M, t, M.motif, revealSpotlight, M.motif.label || '');
    if (M.motif.secondary) {
      renderSingleMotif(ctx, M, t, M.motif.secondary, revealSpotlight, '');
    }
  }

  window.TCA = window.TCA || {};
  window.TCA.drawSeriesMotif = drawSeriesMotif;
})();
