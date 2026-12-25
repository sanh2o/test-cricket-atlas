/* Test Cricket Atlas — Visual Key Overlay (Series & Test Match Longhand) */
(() => {
  'use strict';

  function drawKey(ctx) {
    const C = window.TCA;
    const {
      PW, RED, GOLD, DRAW_GREY,
      lerp, mixC, resetTheme, state,
      FT, CAP, text, fit, box, disc, line, ballAt, plaster, overPts, overPath, pitch, rainWindow, bowl
    } = C;

    resetTheme(ctx);
    C.baseTransform(ctx, C.KEY_H);
    ctx.globalAlpha = 1;
    box(0, 0, PW, C.KEY_H, state.PAPER);

    const blue = '#1F5FBF';
    const gold = '#C98A00';
    const H = (s, y) => text(CAP(s), 60, y, FT(31, 700), state.INK);
    const cap = (s, x, y, al = 'left', mw = 230) => fit(s, x, y, FT(22, 500), state.SOFT, al, mw);
    const X = (k) => 60 + k * 246;
    const oSample = (r, f = 0, s = 0) => ({ r, f, s, pts: null });

    text('HOW TO READ LONGHAND', 58, 108, FT(68, 700), state.INK);
    fit('One continuous handwriting across 25 iconic Test series and standalone classics.', 60, 146, FT(23, 500), state.SOFT, 'left', 960);

    // 1. Over-as-letter
    H('1. An over is a letter. A day or innings is a line', 228);
    {
      const y = 342;
      const items = [
        [oSample(0), 'Maiden: flat'],
        [oSample(4), 'Runs: a hill'],
        [oSample(5, 1, 0), 'Four: tall loop'],
        [oSample(7, 0, 1), 'Six: taller loop']
      ];
      items.forEach(([ov, lbl], k) => {
        const x = X(k);
        ctx.strokeStyle = state.INK;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 5;
        ov.pts = overPts(ov, 130);
        overPath(ov, x, y, 1, 1, 1);
        cap(lbl, x, y + 40, 'left', 220);
      });
    }

    // 2. Wickets, odds ink, and the strip beneath
    H('2. Colour is who leads. Red full stops are wickets', 466);
    {
      const y = 576;
      const swatches = [
        [blue, 'Team A ahead'],
        ['#4A4A54', 'Level / Draw'],
        [gold, 'Team B ahead'],
        [RED, 'Wicket full stop']
      ];
      swatches.forEach(([col, lbl], k) => {
        const x = X(k);
        if (k < 3) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          const ov = oSample(6, 1, 0);
          ov.pts = overPts(ov, 120);
          overPath(ov, x, y, 1, 0.9, 1);
          box(x, y + 8, 120, 9, k === 1 ? DRAW_GREY : col);
        } else {
          ctx.strokeStyle = state.INK;
          ctx.lineWidth = 5;
          line(x, y, x + 120, y, state.INK, 4.5);
          disc(x + 48, y - 2, 8.5, RED);
          disc(x + 88, y - 2, 8.5, RED);
        }
        cap(lbl, x, y + 44, 'left', 220);
      });
    }

    // 3. Bowling strip, special overs, run-rate wash
    H('3. The strip: who bowled, age of the ball, run rate', 710);
    {
      const y = 812;
      const names = [['Bumrah', 'JB', 'seam'], ['Ashwin', 'RA', 'spin'], ['Tendulkar', 'ST', 'other'], ['Shami', 'MS', 'seam']];
      const b = Array.from({ length: 96 }, (_, k) => (k % 2 ? (k < 16 ? 3 : k < 58 ? 1 : k < 76 ? 0 : 1) : k < 20 ? 0 : k < 40 ? 3 : k < 52 ? 2 : k < 78 ? 1 : 0));
      const runs = b.map((_, k) => (k < 30 ? 2 + (k % 3) : k < 56 ? (k % 5 ? 0 : 1) : 6 + (k % 4)));
      const inn = { nb: [0, 80], x: [[34, 2, 0], [47, 3, 0], [70, 3, 1]] };
      const I = { inn, b, bowlers: names, tw: 10, from: 0, to: 96, spells: bowl.spellsOf(b), tide: bowl.tideOf(inn, runs) };
      const X0 = (k) => 60 + k * 10;
      bowl.drawTide(I, X0, y, 96, 5.6);
      bowl.drawColumns(I, X0, y - 46, y + 34, 96);
      ctx.strokeStyle = state.INK;
      ctx.lineWidth = 3;
      runs.forEach((r, k) => {
        const ov = { r, f: r > 7 ? 1 : 0, s: 0 };
        ov.pts = overPts(ov, 10);
        overPath(ov, X0(k), y, 1, 0.8, 1);
      });
      inn.x.forEach(([k, n]) => { for (let e = 0; e < n; e++) disc(X0(k) + 5, y - 1 - e * 10, 4.6, RED); });
      bowl.drawLanes(I, X0, y + 13, 96, { h: 11, r: 4.4 });
      bowl.drawMarks(I, X0, y + 36, 96, { f: 10.5 });
      const say = (s2, n) => fit(s2, 60, 888 + n * 27, FT(21, 500), state.SOFT, 'left', 960);
      say('One lane for each end. Teal is seam, purple is spin, grey is a bowler of mixed or rare style. Initials mark each change.', 0);
      say('Cherry ball and sheen: a new ball, shown for its first 15 overs. Hollow and dashed: the next one falls due after 80 overs', 1);
      say('(the data does not say when it was taken). Red below: 2 or 3 wickets in an over, or a named hat-trick.', 2);
      say('A red bracket is a collapse: 6 or more wickets for 20 runs or fewer. All out for 80 or fewer is written beside the line.', 3);
      say('The pale wash is the run rate over about 11 overs: it drains in a stall and swells under attack, darker above 5 an over.', 4);
    }

    ctx.save();
    ctx.translate(0, 364);
    // 3. Test-match elements
    H('4. Inside a Test match: pitch, ball age, rain & injuries', 710);
    {
      const y = 824;
      const dummyM = { days: [{ wear: 0.85 }] };
      // Rain
      rainWindow(10, 0, 2, X(0), X(0) + 190, y - 3, 62, 1);
      line(X(0), y, X(0) + 190, y, state.SOFT, 1.4);
      cap('Rain & lost overs', X(0), y + 40, 'left');

      // Ink fades, new ball sharpens
      [0, 0.45, 0.88].forEach((age, k) => {
        const ov = oSample(5, 1);
        ov.pts = overPts(ov, 42);
        ctx.strokeStyle = mixC('#4A4A54', state.PAPER, 0.5 * age);
        ctx.lineWidth = lerp(5, 3, age);
        overPath(ov, X(1) + k * 54, y, 1, 0.9, 1);
      });
      ballAt(X(1) + 188, y - 26, 9, 'red', 0);
      cap('Ink fades; new ball', X(1), y + 40, 'left');

      // Pitch cracks
      pitch(dummyM, 0, X(2), X(2) + 190, y - 10, 1);
      cap('Pitch wears & cracks', X(2), y + 40, 'left');

      // Hurt / Plaster & Drop
      const hOv = oSample(0);
      hOv.pts = overPts(hOv, 56, true);
      ctx.strokeStyle = state.INK;
      ctx.lineWidth = 4.5;
      overPath(hOv, X(3), y, 1, 0.9, 1);
      plaster(X(3) + 92, y - 20, 12, 1);
      disc(X(3) + 148, y - 20, 8.5, null, RED, 2.8);
      cap('Injury & dropped catch', X(3), y + 40, 'left', 210);
    }

    // 4. The 3-part odds bar (including Tied Tests!)
    H('5. The win / draw / win bar — and Tied Tests', 954);
    {
      const y = 1044;
      // Normal match
      [[0.42, blue], [0.36, DRAW_GREY], [0.22, gold]].reduce((x, q) => {
        box(x, y - 34, q[0] * 420, 32, q[1]);
        return x + q[0] * 420;
      }, 60);
      cap('Live Test: Team A win, Draw, Team B win', 60, y + 32, 'left', 450);

      // Tied Test dead-even 50/50
      box(560, y - 34, 210, 32, '#7A1F3D');
      box(770, y - 34, 210, 32, gold);
      box(768, y - 40, 4, 44, state.INK);
      cap('Tied Test: ends dead-even 50 / 50', 560, y + 32, 'left', 440);
    }

    // 5. Series page & Keen-Eye Motifs
    H('6. Series Longhand & Subtle Keen-Eye Motifs', 1178);
    {
      const y = 1286;
      // Follow-on golden thread
      line(X(0), y, X(0) + 185, y, state.INK, 3.2);
      line(X(0), y + 10, X(0) + 185, y + 10, GOLD, 2.8);
      disc(X(0), y + 10, 3.2, GOLD);
      disc(X(0) + 185, y + 10, 3.2, GOLD);
      cap('Follow-on golden thread', X(0), y + 44, 'left', 220);

      // Hat-trick ruby triad
      line(X(1), y, X(1) + 185, y, state.INK, 3.2);
      [-7, 0, 7].forEach((dx) => disc(X(1) + 92 + dx, y - 16, 4.2, RED));
      cap('Hat-trick ruby triad', X(1), y + 44, 'left', 220);

      // Brick wall
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 8; k++) {
          box(X(2) + k * 22 + (r ? 11 : 0), y - 24 + r * 13, 19, 10, k % 5 === 0 ? mixC('#FFFFFF', blue, 0.45) : blue);
        }
      }
      cap('Defensive brick wall', X(2), y + 44, 'left', 220);

      // 1-run hairline caliper
      line(X(3), y, X(3) + 140, y, state.INK, 3.2);
      line(X(3) + 144, y - 24, X(3) + 144, y + 16, RED, 2.2);
      line(X(3) + 138, y - 24, X(3) + 150, y - 24, RED, 1.8);
      line(X(3) + 138, y + 16, X(3) + 150, y + 16, RED, 1.8);
      cap('1-run hairline tick', X(3), y + 44, 'left', 210);
    }

    // 6. Interactive Test Card
    H('7. Folding into the Interactive Test Card', 1430);
    fit('At the end of every standalone Test film (or when you click "Card"), the five days fold into a dense,', 60, 1472, FT(23, 500), state.SOFT, 'left', 960);
    fit('interactive scorecard: odds ribbon, batter stays, bowling spells, and full four-innings tables on one clock.', 60, 1506, FT(23, 500), state.SOFT, 'left', 960);

    H('8. Data Honesty & Provenance', 1600);
    fit('Cricsheet Ball-by-Ball: recounted ball-for-ball directly from open Cricsheet JSON with zero discrepancies.', 60, 1642, FT(23, 500), state.SOFT, 'left', 960);
    fit('Scorecard-Reconstructed: pre-Cricsheet classics (1960, 1986, 2001) anchored to exact official totals & FOW. Order of bowlers is left blank.', 60, 1676, FT(23, 500), state.SOFT, 'left', 960);

    box(60, 1756, 960, 2, state.INK);
    fit('SHORTCUTS: SPACE = PLAY / PAUSE · LEFT / RIGHT = STEP · + / − = ZOOM · CLICK CARD = INSPECT OVER OR PLAYER', 60, 1806, FT(21, 700), state.INK, 'left', 960);
    text('TAP CANVAS OR CLICK CLOSE TO RETURN', 60, 1852, FT(21, 600), RED);
    ctx.restore();
  }

  window.TCA = window.TCA || {};
  window.TCA.drawKey = drawKey;
})();
