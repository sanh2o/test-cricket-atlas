/* Test Cricket Atlas — The scorecard's detail panel, for Tests with ball-by-ball data.
   Everything here is counted from the deliveries in the file; only "win chance" is a model.
   sel: null, {p, v} (a player and maybe one opponent), or {a, z} (a stretch of overs). */
(() => {
  'use strict';
  const C = window.TCA;
  const P = C.pulse;
  const E = C.escHtml;
  const pc = (v) => Math.round(v * 100) + '%';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const sum = (L, f) => L.reduce((s, q) => s + f(q), 0);
  const faced = (b) => b.ill !== 1; // a wide is not a ball faced
  const legal = (b) => !b.ill;
  const innName = (M, i) => {
    const sd = M.inn[i - 1].sd;
    return M.inn.slice(0, i).filter((q) => q.sd === sd).length > 1 ? 'Second innings' : 'First innings';
  };
  const how = (M, i, p) => {
    const b = M.bat[i - 1].find((q) => q[0] === p);
    return b && b[5] ? C.howT(b[5], b[6]) : 'not out';
  };
  const sideOf = (M, p) => (M.bat[M.inn.findIndex((q) => q.sd === 0)].some((q) => q[0] === p) ? 0 : 1);
  const chance = (M, x, sd) => {
    // Win chance before ball x: as it stood after the over before
    const g = M.B[x].g;
    return (g ? M.overs[g - 1].p : M.p0)[sd ? 2 : 0];
  };

  // The model starts afresh between innings, so an innings is judged up to its last over but one
  const after = (M, g, sd) => {
    const o = M.overs;
    const turn = g && o[g + 1] && o[g + 1].i !== o[g].i;
    return (turn ? o[g - 1] : o[g]).p[sd ? 2 : 0];
  };
  const at = (b) => (b.W === 10 ? `${b.R} all out` : `${b.R}/${b.W}`);

  /* Stands: from one wicket to the next */
  function stands(M) {
    if (M.stands) return M.stands;
    M.stands = [];
    M.inn.forEach((_, n) => {
      let c = null;
      M.B.filter((b) => b.i === n + 1).forEach((b) => {
        if (c && !(c.pair.includes(b.bat) && c.pair.includes(b.non))) c = null; // someone went off hurt
        if (!c) M.stands.push((c = { i: n + 1, sd: b.sd, x: b.x, w: b.W - b.k + 1, runs: 0, balls: 0, by: {}, pair: [b.bat, b.non] }));
        c.runs += b.r;
        c.balls += legal(b) ? 1 : 0;
        c.by[b.bat] = (c.by[b.bat] || 0) + b.rb;
        c.z = b.x;
        c.end = b.R;
        c.wk = b.W;
        c.out = b.out;
        if (b.k) c = null;
      });
    });
    return M.stands;
  }
  const standName = (s) => s.pair.map((p) => `${E(p)} ${s.by[p] || 0}`).join(', ');
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

  /* One line per opponent */
  function duels(L, key) {
    const m = new Map();
    L.forEach((b) => {
      const k = b[key];
      const q = m.get(k) || { p: k, balls: 0, runs: 0, out: 0, four: 0, dots: 0 };
      q.balls += faced(b) ? 1 : 0;
      q.runs += b.rb;
      q.four += b.rb >= 4 ? 1 : 0;
      q.dots += faced(b) && !b.rb ? 1 : 0;
      q.out += b.cred && b.out === b.bat ? 1 : 0;
      m.set(k, q);
    });
    return [...m.values()].sort((a, z) => z.balls - a.balls);
  }
  function duelTable(L, key, sel, cap) {
    const D = duels(L, key);
    const mx = Math.max(...D.map((d) => d.balls), 1);
    return `<table class="duels"><caption>${cap}</caption><thead><tr><th scope="col">${key === 'bowl' ? 'Bowler' : 'Batter'}</th><th scope="col">Balls</th><th scope="col">Runs</th><th scope="col">Out</th></tr></thead><tbody>${D.map((d) => `<tr class="${sel.v === d.p ? 'is-on' : ''}"><th scope="row"><button type="button" data-v="${E(d.p)}" aria-pressed="${sel.v === d.p}">${E(d.p)}</button><i style="--w:${((d.balls / mx) * 100).toFixed(0)}%"></i></th><td>${d.balls}</td><td>${d.runs}</td><td>${d.out || '-'}</td></tr>`).join('')}</tbody></table>`;
  }

  const strip = (kind, i) => `<canvas class="strip" data-strip="${kind}" data-i="${i}" height="70" aria-hidden="true"></canvas>`;

  function playerHtml(M, sel) {
    const p = sel.p;
    const sd = sideOf(M, p);
    const team = M.teams[sd];
    const faces = M.B.filter((b) => b.bat === p);
    const bowls = M.B.filter((b) => b.bowl === p);
    const held = M.B.filter((b) => b.out && P.fielder(M, b) === p);
    const runs = sum(faces, (b) => b.rb);
    const wk = sum(bowls, (b) => b.cred);
    const bits = [];
    if (M.inn.some((q, i) => q.sd === sd && M.bat[i].some((z) => z[0] === p && z[1] !== null))) bits.push(plural(runs, 'run'));
    if (bowls.length) bits.push(plural(wk, 'wicket'));
    if (held.length) bits.push(`${held.length} in the field`);
    let h = `<h3>${E((M.full && M.full[p]) || p)}</h3><p class="lead">${E(team)}. ${bits.join(', ') || 'Did not bat or bowl'}.</p>`;

    if (sel.v) {
      const v = sel.v;
      const A = M.B.filter((b) => b.bat === p && b.bowl === v);
      const Z = M.B.filter((b) => b.bat === v && b.bowl === p);
      const say = (L, bat, bowl) => {
        const d = duels(L, 'bat')[0];
        return `<p><b>${E(bat)} ${d.runs} off ${d.balls}</b> from ${E(bowl)}: ${plural(d.dots, 'dot')}, ${plural(d.four, 'boundary').replace('boundarys', 'boundaries')}, ${d.out ? 'out ' + (d.out === 1 ? 'once' : d.out === 2 ? 'twice' : d.out + ' times') : 'never out'}.</p>`;
      };
      h += `<div class="versus"><span>Against <b>${E(v)}</b> only</span><button type="button" data-v="${E(v)}">Show everyone</button></div>`;
      if (A.length) h += say(A, p, v);
      if (Z.length) h += say(Z, v, p);
    }

    M.inn.forEach((q, n) => {
      const i = n + 1;
      const L = faces.filter((b) => b.i === i);
      const stay = M.B.filter((b) => b.i === i && (b.bat === p || b.non === p));
      if (stay.length) {
        const row = M.bat[n].find((z) => z[0] === p);
        const a = stay[0];
        const z = stay[stay.length - 1];
        const gone = z.out === p;
        const off = /^retired/.test(row[5] || '');
        const before = M.B[a.x - 1];
        const inAt = before && before.i === i ? `${before.R}/${before.W}` : 'the start';
        const dots = L.filter((b) => faced(b) && !b.rb).length;
        h += `<section><h4>Batting, ${innName(M, i).toLowerCase()}</h4><p><b>${row[1]}${gone ? '' : '*'} off ${row[2]}</b>, ${E(how(M, i, p))}. ${row[3] ? plural(row[3], 'four') + ', ' : ''}${row[4] ? plural(row[4], 'six').replace('sixs', 'sixes') + ', ' : ''}${row[2] ? pc(dots / row[2]) : '0%'} dots.</p>${L.length ? strip('bat', i) : ''}<p>In at ${inAt}, ${gone ? 'out' : off ? 'went off' : 'still there'} at ${at(z)}. ${E(team)} ${plural(z.R - a.R + a.r, 'run')} in that time. Win chance ${pc(chance(M, a.x, sd))} to ${pc(after(M, z.g, sd))}.</p>`;
        const S = stands(M).filter((s) => s.i === i && s.pair.includes(p) && s.runs >= 10).sort((s, y) => y.runs - s.runs);
        if (S.length && !sel.v) h += `<ul class="rows">${S.slice(0, 4).map((s) => `<li><button type="button" data-a="${M.B[s.x].g}" data-z="${M.B[s.z].g}">${s.runs} with ${E(s.pair.find((k) => k !== p))}</button><span>${s.balls} balls</span></li>`).join('')}</ul>`;
        h += '</section>';
      }
      const W = bowls.filter((b) => b.i === i);
      if (W.length) {
        const row = M.bowl[n].find((z) => z[0] === p);
        const sp = M.spells.filter((s) => s.w[0] === p && s.a.i === i).length;
        const outs = W.filter((b) => b.cred);
        h += `<section><h4>Bowling, ${E(M.teams[q.sd])} ${innName(M, i).toLowerCase()}</h4><p><b>${row[3]} for ${row[2]}</b> in ${C.ovs(row[1])} overs, ${plural(row[4], 'maiden')}, ${plural(sp, 'spell')}, ${pc(W.filter((b) => legal(b) && !b.con).length / Math.max(1, W.filter(legal).length))} dots.</p>${strip('bowl', i)}`;
        if (outs.length) h += `<ul class="rows">${outs.map((b) => `<li><button type="button" data-a="${b.g}" data-z="${b.g}">${E(b.out)} ${M.bat[n].find((z) => z[0] === b.out)[1]}</button><span>over ${M.overs[b.g].o + 1}, ${at(b)}</span></li>`).join('')}</ul>`;
        h += '</section>';
      }
    });
    if (faces.length) h += duelTable(faces, 'bowl', sel, 'Bowlers faced: tap one for that contest');
    if (bowls.length) h += duelTable(bowls, 'bat', sel, 'Batters bowled to: tap one for that contest');
    if (held.length) h += `<section><h4>In the field</h4><ul class="rows">${held.map((b) => `<li><button type="button" data-a="${b.g}" data-z="${b.g}">${E(b.out)}, ${E(how(M, b.i, b.out))}</button><span>${at(b)}</span></li>`).join('')}</ul></section>`;
    return h;
  }

  function oddsBar(M, p) {
    return `<div class="odds" role="img" aria-label="${E(M.teams[0])} ${pc(p[0])}, draw ${pc(p[1])}, ${E(M.teams[1])} ${pc(p[2])}">${[M.night[0], '#6F7780', M.night[1]].map((c, j) => `<i style="width:${(p[j] * 100).toFixed(1)}%;background:${c}"></i>`).join('')}</div>`;
  }

  function rangeHtml(M, sel) {
    const { a, z } = sel;
    const L = M.B.filter((b) => b.g >= a && b.g <= z);
    const o0 = M.overs[a];
    const o1 = M.overs[z];
    const wk = L.filter((b) => b.out);
    const one = a === z;
    const sameInn = o0.i === o1.i;
    let h = `<h3>${E(P.dayName(M, o0.day))}${o1.day !== o0.day ? ' to ' + E(P.dayName(M, o1.day)).toLowerCase() : ''}, ${one ? 'over ' + (o0.o + 1) : `overs ${o0.o + 1} to ${o1.o + 1}`}</h3>`;
    h += `<p class="lead"><b>${sum(L, (b) => b.r)} for ${wk.length}</b>, ${plural(L.filter((b) => !b.r).length, 'dot ball')}. ${E(M.teams[o1.sd])} ${o1.R}/${o1.W}.</p>`;
    if (z - a < 4) {
      h += `<ol class="overs">${M.overs.slice(a, z + 1).map((o) => `<li><span>${E(o.w)}</span>${L.filter((b) => b.g === o.g).map((b) => `<b class="${b.k ? 'is-out' : b.rb >= 4 ? 'is-four' : ''}" title="${E(b.bowl)} to ${E(b.bat)}">${b.k ? 'W' : b.r || '·'}${b.ill === 1 ? '<sup>wd</sup>' : b.ill === 2 ? '<sup>nb</sup>' : ''}</b>`).join('')}</li>`).join('')}</ol>`;
    }
    if (wk.length) h += `<ul class="rows">${wk.map((b) => `<li><button type="button" data-p="${E(b.out)}">${E(b.out)} ${M.bat[b.i - 1].find((q) => q[0] === b.out)[1]}</button><span>${E(how(M, b.i, b.out))}</span></li>`).join('')}</ul>`;
    const list = (key, f) => {
      const m = new Map();
      L.forEach((b) => m.set(b[key], (m.get(b[key]) || []).concat(b)));
      return [...m].sort((p, q) => q[1].length - p[1].length).map(([p, Q]) => `<li><button type="button" data-p="${E(p)}">${E(p)}</button><span>${f(Q)}</span></li>`).join('');
    };
    h += `<div class="two"><section><h4>Batting</h4><ul class="rows">${list('bat', (Q) => `${sum(Q, (b) => b.rb)} off ${Q.filter(faced).length}`)}</ul></section><section><h4>Bowling</h4><ul class="rows">${list('bowl', (Q) => `${sum(Q, (b) => b.cred)} for ${sum(Q, (b) => b.con)}, ${C.ovs(Q.filter(legal).length)} ov`)}</ul></section></div>`;
    const p0 = a ? M.overs[a - 1].p : M.p0;
    h += `<p>Win chance before and after</p>${oddsBar(M, p0)}${oddsBar(M, o1.p)}<p>${E(M.teams[0])} ${pc(p0[0])} to ${pc(o1.p[0])}, draw ${pc(p0[1])} to ${pc(o1.p[1])}, ${E(M.teams[1])} ${pc(p0[2])} to ${pc(o1.p[2])}.</p>`;
    return sameInn ? h : h.replace('class="lead">', 'class="lead">Across two innings: ');
  }

  function lists(M, tab) {
    const tabs = [['players', 'Players'], ['stands', 'Partnerships'], ['wickets', 'Wickets']];
    let h = `<div class="tabs" role="group" aria-label="Detail">${tabs.map(([k, s]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${s}</button>`).join('')}</div>`;
    if (tab === 'players') {
      h += '<p>Pick a player to follow them through the match.</p>';
      h += [0, 1].map((s) => {
        const n0 = M.inn.findIndex((q) => q.sd === s);
        return `<h4>${E(M.teams[s])}</h4><div class="people">${M.bat[n0].map((q) => q[0]).map((p) => {
          const sc = M.inn.map((q, i) => (q.sd === s ? M.bat[i].find((z) => z[0] === p && z[1] !== null) : null)).filter(Boolean).map((z) => z[1] + (z[5] && !/^retired (hurt|not)/.test(z[5]) ? '' : '*'));
          const wk = sum(M.B, (b) => (b.bowl === p ? b.cred : 0));
          return `<button type="button" data-p="${E(p)}">${E(p)}<small>${[sc.join(' & '), wk ? wk + (wk === 1 ? ' wkt' : ' wkts') : ''].filter(Boolean).join(', ') || '-'}</small></button>`;
        }).join('')}</div>`;
      }).join('');
    } else M.inn.forEach((q, n) => {
      h += `<h4>${E(M.teams[q.sd])}, ${innName(M, n + 1).toLowerCase()}</h4>`;
      if (tab === 'stands') {
        const S = stands(M).filter((s) => s.i === n + 1);
        const mx = Math.max(...stands(M).map((s) => s.runs), 1);
        h += `<ul class="rows stands">${S.map((s) => `<li><button type="button" data-a="${M.B[s.x].g}" data-z="${M.B[s.z].g}"><small>${ORD[s.w]}</small> ${standName(s)}<i style="--w:${((s.runs / mx) * 100).toFixed(0)}%;--c:${M.night[q.sd]}"></i></button><span>${s.runs}${s.out ? '' : '*'} off ${s.balls}</span></li>`).join('')}</ul>`;
      } else h += `<ul class="rows">${M.B.filter((b) => b.i === n + 1 && b.out).map((b) => `<li><button type="button" data-a="${b.g}" data-z="${b.g}">${b.R}/${b.W} ${E(b.out)} ${M.bat[n].find((z) => z[0] === b.out)[1]}</button><span>${E(how(M, n + 1, b.out))}, over ${M.overs[b.g].o + 1}</span></li>`).join('')}</ul>`;
    });
    return h;
  }

  const key = (M) => `<h3>How to read the pulse</h3><ul class="key">
    <li><b>The line at the top</b> beats once for every ball. The taller the beat, the more runs. A wicket drops below the line. Dot balls leave it flat.</li>
    <li><b>Each bar below</b> is one over, as on TV. The bright part is fours and sixes. A red dot is a wicket, a hollow red ring a dropped catch.</li>
    <li><b>Each row</b> is ${M.inns ? 'an innings. The ball-by-ball record does not say when a day ended, so days are not marked' : 'a day'}.</li>
    <li><b>The two lanes under the bars</b> show who bowled from each end: <i class="sw is-seam"></i> seam, <i class="sw is-spin"></i> spin, <i class="sw is-other"></i> other. Initials mark each change.</li>
    <li><b>A solid red ball</b> is a new ball. A hollow one means the next was due.</li>
    <li><b>The column on the right</b> is each side's chance of winning, from the atlas model, with the draw in grey.</li>
    <li><b>On the scorecard</b>, tap a player to follow them. Tap an over, or drag across ${M.inns ? 'an innings' : 'a day'}, for that stretch.</li></ul>`;

  function html(M, sel, tab) {
    if (!sel) return lists(M, tab || 'players');
    return (sel.p ? playerHtml(M, sel) : rangeHtml(M, sel)) + '<button type="button" class="inspector-close" data-clear aria-label="Clear selection">×</button>';
  }

  /* A line for the bar under the picture on a phone */
  function short(M, sel) {
    if (sel.p) {
      const D = M.B.filter((b) => b.bat === sel.p && (!sel.v || b.bowl === sel.v));
      const W = M.B.filter((b) => b.bowl === sel.p && (!sel.v || b.bat === sel.v));
      return `${sel.p}${sel.v ? ' v ' + sel.v : ''}: ${[D.length ? `${sum(D, (b) => b.rb)} off ${D.filter(faced).length}` : '', W.length ? `${sum(W, (b) => b.cred)} for ${sum(W, (b) => b.con)}` : ''].filter(Boolean).join(', ') || 'in the field'}`;
    }
    const L = M.B.filter((b) => b.g >= sel.a && b.g <= sel.z);
    const o = M.overs;
    return `${sel.a === sel.z ? 'Over ' + (o[sel.a].o + 1) + ', ' + o[sel.a].w : `Overs ${o[sel.a].o + 1} to ${o[sel.z].o + 1}`}: ${sum(L, (b) => b.r)} for ${L.filter((b) => b.out).length}`;
  }

  /* Every ball someone faced or bowled, as a small pulse. The thin lane says who was at the other end. */
  function paint(root, M, sel) {
    root.querySelectorAll('canvas.strip').forEach((cv) => {
      const bat = cv.dataset.strip === 'bat';
      const i = +cv.dataset.i;
      const L = M.B.filter((b) => b.i === i && (bat ? b.bat === sel.p : b.bowl === sel.p));
      const w = cv.clientWidth || 320;
      const k = Math.min(3, window.devicePixelRatio || 1);
      const h = 70;
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      const G = cv.getContext('2d');
      G.scale(k, k);
      const s = Math.min(7, (w - 2) / L.length);
      const y = 46;
      const col = M.night[M.inn[i - 1].sd];
      const per = [2, 9, 16, 22, 31, 36, 42];
      const spin = {};
      M.bowlers.flat().forEach((q) => { spin[q[0]] = q[2]; });
      L.forEach((b, j) => {
        const on = !sel.v || (bat ? b.bowl : b.bat) === sel.v;
        const x = 1 + j * s;
        const r = bat ? b.rb : b.con;
        G.globalAlpha = on ? 1 : 0.18;
        G.fillStyle = r ? (b.rb >= 4 ? col : C.mixC(P.NIGHT, col, 0.68)) : C.mixC(P.NIGHT, P.INK, 0.5);
        const bh = per[Math.min(6, r)];
        G.fillRect(x, y - bh, Math.max(0.7, s * 0.74), bh);
        if (b.out && (bat ? b.out === sel.p : b.cred)) {
          G.fillStyle = P.RED;
          G.fillRect(x - 0.4, y, Math.max(2, s * 0.74), 14);
        }
        if (bat) {
          G.fillStyle = P.LANE[spin[b.bowl] || 'other'];
          G.fillRect(x, 64, s + 0.3, 4);
        } else if (!j || L[j - 1].g + 2 < b.g) {
          G.globalAlpha = 0.6; // a new spell starts here
          G.fillStyle = P.SOFT;
          G.fillRect(x - 0.5, 62, 1.2, 8);
        }
      });
      G.globalAlpha = 1;
    });
  }

  C.detail = { html, short, paint, key, stands };
})();
