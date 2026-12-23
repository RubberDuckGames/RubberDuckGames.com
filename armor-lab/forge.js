// Armor Lab's part creator, the rules (round 2, 23 Dec). The kid testers
// loved version 1 and wanted to shape the armor themselves, not only pick it:
// draw on a part, push and pull it, add and take off pieces, for real
// looking, layered armor. The helmet is the first part made this way.
//
// A made part is a `custom`: a shell plus a list of pieces on it.
//   { base, clay, parts: [...] }
// The shell is how far out the surface is in every direction from the
// middle (radius), so anything on it is just a direction: a drawn plate is
// an outline of directions, and it wraps over whatever the shell has become.
// That is also what makes push and pull simple (clay: a grid of small
// changes to that distance), and a drawn outline is flat already, which the
// foam patterns will need.
//
// No drawing here (forge3d.js does that), so it runs under node. Angles in
// saved parts are degrees: a round from the front (0) to the wearer's left
// (90), e up from level. Lengths are metres.
const FORGE = (() => {
  const DEG = Math.PI / 180, R0 = .15;     // R0: a usual shell size, for turning lengths into angles
  const NA = 72, NE = 37;                  // the clay grid: every 5 degrees
  const NECK = -58, MIN_R = .118;          // the opening at the bottom; the head inside
  const MAX_PARTS = 60, MAX_PTS = 40;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Directions ----------
  const dirOf = (a, e) => { a *= DEG; e *= DEG; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
  const aeOf = d => [Math.atan2(d[0], d[2]) / DEG, Math.asin(clamp(d[1], -1, 1)) / DEG];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // A piece's own flat sheet: c its middle, r its right, u its up, turned.
  function frame(p) {
    const a = p.at[0] * DEG, c = dirOf(...p.at), t = (p.turn || 0) * DEG;
    const r = [Math.cos(a), 0, -Math.sin(a)];
    const u = [c[1] * r[2] - c[2] * r[1], c[2] * r[0] - c[0] * r[2], c[0] * r[1] - c[1] * r[0]];
    const C = Math.cos(t), S = Math.sin(t);
    return { c, r: r.map((v, i) => v * C + u[i] * S), u: u.map((v, i) => v * C - r[i] * S) };
  }
  // From the flat sheet (x, y in radians) to a direction, and back. The
  // distance from the middle is kept, so a big plate wraps round the head
  // instead of stretching (a plain projection ran off to infinity at 90).
  function toDir(f, x, y) {
    const k = Math.hypot(x, y); if (k < 1e-9) return f.c.slice();
    const C = Math.cos(k), S = Math.sin(k) / k;
    return [0, 1, 2].map(i => f.c[i] * C + (f.r[i] * x + f.u[i] * y) * S);
  }
  function toLocal(f, d) {
    const k = Math.acos(clamp(dot(f.c, d), -1, 1)); if (k < 1e-9) return [0, 0];
    const x = dot(f.r, d), y = dot(f.u, d), l = Math.hypot(x, y) || 1;
    return [x / l * k, y / l * k];
  }

  // ---------- The shell ----------
  // base: { w, h, d: half sizes; p: how square seen from above, q: from the
  // side (2 round, 8 a box or a can); bumps: [[a, e, out, width in degrees]] }
  function baseRadius(b, d) {
    const p = b.p || 2, q = b.q || 2;
    const xz = Math.pow(Math.pow(Math.abs(d[0]) / b.w, p) + Math.pow(Math.abs(d[2]) / b.d, p), 1 / p);
    let r = Math.pow(Math.pow(xz, q) + Math.pow(Math.abs(d[1]) / b.h, q), -1 / q);
    for (const [a, e, out, wide] of b.bumps || []) { const g = Math.acos(clamp(dot(dirOf(a, e), d), -1, 1)) / (wide * DEG); r += out * Math.exp(-g * g); }
    return r;
  }
  const cell = (i, j) => clamp(j, 0, NE - 1) * NA + ((i % NA) + NA) % NA;
  function clayAt(clay, d) {
    if (!clay) return 0;
    const [a, e] = aeOf(d), x = (a + 360) % 360 / 5, y = (e + 90) / 5, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    // eased between the cells: straight blending showed the grid as facets
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), g = (m, n) => clay[cell(m, n)] || 0;
    return ((g(i, j) * (1 - sx) + g(i + 1, j) * sx) * (1 - sy) + (g(i, j + 1) * (1 - sx) + g(i + 1, j + 1) * sx) * sy) / 1e4;
  }
  const radius = (c, d) => Math.max(MIN_R, baseRadius(c.base, d) + clayAt(c.clay, d));
  const eachCell = fn => { for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) fn(dirOf(i * 5, j * 5 - 90), j * NA + i, i, j); };
  // Push (amount below 0) or pull the clay under a finger. wide: degrees.
  function sculpt(c, d, amount, wide, both) {
    if (!c.clay) c.clay = new Array(NA * NE).fill(0);
    const spots = both && Math.abs(d[0]) > .02 ? [d, [-d[0], d[1], d[2]]] : [d];
    eachCell((v, k) => {
      let f = 0;
      for (const s of spots) { const g = Math.acos(clamp(dot(s, v), -1, 1)) / (wide * DEG); if (g < 1) f = Math.max(f, Math.pow(1 - g * g, 2)); }
      if (f) c.clay[k] = Math.round(clamp(c.clay[k] + amount * f * 1e4, -700, 900));
    });
    return c;
  }
  function smooth(c, d, wide, both) {
    if (!c.clay) return c;
    const was = c.clay.slice(), spots = both ? [d, [-d[0], d[1], d[2]]] : [d];
    eachCell((v, k, i, j) => {
      const g = Math.min(...spots.map(s => Math.acos(clamp(dot(s, v), -1, 1)))) / (wide * DEG);
      if (g >= 1) return;
      const avg = (was[cell(i - 1, j)] + was[cell(i + 1, j)] + was[cell(i, j - 1)] + was[cell(i, j + 1)]) / 4;
      c.clay[k] = Math.round(was[k] + (avg - was[k]) * .6 * (1 - g * g));
    });
    return c;
  }

  // ---------- Drawn outlines ----------
  const area = pts => { let s = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s / 2; };
  // fewer points, keeping the shape (the farthest point from each line stays)
  function thin(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    let best = 0, at = 0;
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], k = l < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dx * (a[1] - p[1]) - (a[0] - p[0]) * dy) / l; if (k > best) { best = k; at = i; } }
    return best <= eps ? [a, b] : [...thin(pts.slice(0, at + 1), eps).slice(0, -1), ...thin(pts.slice(at), eps)];
  }
  function thinLoop(pts, eps) {
    let far = 0, at = 0;
    pts.forEach((p, i) => { const k = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (k > far) { far = k; at = i; } });
    let out, e = eps;
    do { out = [...thin(pts.slice(0, at + 1), e).slice(0, -1), ...thin([...pts.slice(at), pts[0]], e).slice(0, -1)]; e *= 1.4; } while (out.length > MAX_PTS);
    return out;
  }
  // A shape drawn across the middle with both sides on: keep its bigger half
  // and mirror that, so one wobbly stroke comes out even.
  function even(dirs) {
    const half = s => {
      const out = [];
      dirs.forEach((p, i) => {
        const q = dirs[(i + 1) % dirs.length], a = p[0] * s, b = q[0] * s;
        if (a >= 0) out.push([a, p[1], p[2]]);
        if ((a >= 0) !== (b >= 0)) { const k = a / (a - b), m = norm(p.map((v, n) => v + (q[n] - v) * k)); m[0] = 0; m.cross = true; out.push(m); }
      });
      return out;
    };
    const L = half(1), Rr = half(-1), h = L.length && spread(L) >= spread(Rr) ? L : Rr;
    const at = h.findIndex((p, i) => p.cross && h[(i + 1) % h.length].cross);
    if (at < 0 || h.filter(p => p.cross).length !== 2) return null;   // it crossed more than once: leave it as drawn
    const seq = [...h.slice(at + 1), ...h.slice(0, at + 1)].map(p => [p[0], p[1], p[2]]);
    return [...seq, ...seq.slice(1, -1).reverse().map(p => [-p[0], p[1], p[2]])];
  }
  const spread = l => l.reduce((m, p) => Math.max(m, Math.abs(p[0])), 0);
  const round = v => Math.round(v * 1e4) / 1e4 + 0;   // + 0: never -0, which a save turns into 0
  const PLATE_T = .011, LINE_T = .0035;
  // dirs: where the finger went, as directions. kind: 'plate', 'line', or
  // 'cut' (an opening: a plate drawn dark and flat). lift: how high what's
  // already there stands, so a plate drawn on a plate lies on top of it.
  function fromStroke(dirs, { kind = 'plate', both = true, lift = 0 } = {}) {
    if (dirs.length < 3) return null;
    const open = kind === 'line';
    let mirror = both;
    if (both) {
      const lo = Math.min(...dirs.map(d => d[0])), hi = Math.max(...dirs.map(d => d[0]));
      if (lo < -.02 && hi > .02) { mirror = false; if (!open) dirs = even(dirs) || dirs; }
    }
    const c = norm([0, 1, 2].map(i => dirs.reduce((s, d) => s + d[i], 0)));
    if (!mirror && both) { c[0] = 0; }
    const p = { k: open ? 'line' : 'plate', at: aeOf(norm(c)).map(v => Math.round(v * 10) / 10 + 0), turn: 0, s: [1, 1], t: open ? LINE_T : kind === 'cut' ? .001 : PLATE_T, lift: round(lift), role: open ? 't' : kind === 'cut' ? 'd' : 'm', both: mirror };
    const f = frame(p);
    let pts = dirs.map(d => toLocal(f, d));
    if (open) {
      let len = 0; pts.forEach((q, i) => { if (i) len += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); });
      if (len < .08) return null;
      let e = .015; do { p.pts = thin(pts, e); e *= 1.4; } while (p.pts.length > MAX_PTS);
    } else {
      if (Math.abs(area(pts)) < .006) return null;
      if (area(pts) < 0) pts.reverse();
      p.pts = thinLoop(pts, .015);
      if (p.pts.length < 3) return null;
    }
    p.pts = p.pts.map(q => q.map(round));
    return p;
  }
  // the outline as many short steps, stretched, for drawing. Curved unless
  // sharp; short steps either way, since it has to bend round the shell
  function outline(p) {
    const P = p.pts.map(q => [q[0] * p.s[0], q[1] * p.s[1]]), n = P.length, closed = p.k !== 'line', out = [];
    const at = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), steps = clamp(Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .045), 1, 24);
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        if (p.sharp) { out.push([b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t]); continue; }
        const g = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
        out.push([g(0), g(1)]);
      }
    }
    if (!closed) out.push(P[n - 1]);
    return out;
  }

  // ---------- Add-on parts ----------
  // kg and armor are for one in steel; draw: power, if it lights up.
  const KIT = {
    vent: { kg: .1, armor: 1 }, fin: { kg: .15, armor: 1 }, horn: { kg: .3, armor: 1 }, spike: { kg: .08, armor: .5 },
    crest: { kg: .4, armor: 1, solo: true }, brim: { kg: .5, armor: 3, solo: true }, lamp: { kg: .15, armor: 0, draw: 1 }, eye: { kg: .1, armor: 0, draw: 1 },
    pod: { kg: .3, armor: 2 }, rivet: { kg: .01, armor: .1 }, strap: { kg: .08, armor: .2 }, hose: { kg: .15, armor: 0 }, antenna: { kg: .05, armor: 0, draw: .5 },
    ear: { kg: .1, armor: 0 }, bill: { kg: .15, armor: 1, solo: true },
  };
  const KIT_AT = { vent: [45, -28], fin: [0, 78], horn: [62, 42], spike: [30, 60], crest: [0, 90], brim: [0, 18], lamp: [0, 45], eye: [22, 8], pod: [90, 0], rivet: [50, 35], strap: [90, -30], hose: [40, -35], antenna: [100, 35], ear: [38, 58], bill: [0, -12] };
  const addPart = (k, role = 'm') => ({ k, at: KIT_AT[k].slice(), turn: 0, s: [1, 1], t: 1, lift: 0, role, both: !KIT[k].solo && KIT_AT[k][0] !== 0 });
  const isDrawn = p => p.k === 'plate' || p.k === 'line';

  // ---------- What it weighs ----------
  // A plate's steel is its size times its thickness; the material's own
  // numbers (data.js) multiply after, piece by piece.
  function weigh(c, pc, matOf) {
    const shell = matOf(pc.mat);
    let kg = 1.7 * shell.kg, armor = 7 * shell.armor, draw = 0;
    for (const p of c.parts) {
      const m = matOf(p.fin?.mat || pc.mat), n = p.both ? 2 : 1;
      let k, a, d = 0;
      if (p.k === 'plate') { const vol = Math.abs(area(p.pts)) * p.s[0] * p.s[1] * R0 * R0 * p.t; k = vol * 2200; a = k * 5; if (p.role === 'l') d = 1; }
      else if (p.k === 'line') { k = .02; a = .1; if (p.role === 'l') d = .5; }
      else { const K = KIT[p.k], big = p.s[0] * p.s[1]; k = K.kg * big; a = K.armor * big; d = K.draw || 0; }
      kg += k * m.kg * n; armor += a * m.armor * n; draw += d * n;
    }
    return { kg, armor, draw };
  }

  // A loaded one is checked, so a damaged save can't stop the game.
  function clean(c) {
    if (!c || !c.base || !Array.isArray(c.parts)) return null;
    const n = v => typeof v === 'number' && isFinite(v);
    const b = c.base;
    if (![b.w, b.h, b.d].every(n)) return null;
    c.parts = c.parts.filter(p => p && Array.isArray(p.at) && p.at.every(n) && Array.isArray(p.s) && p.s.every(n) && (isDrawn(p) ? Array.isArray(p.pts) && p.pts.length > 1 && p.pts.every(q => q.every(n)) : KIT[p.k])).slice(0, MAX_PARTS);
    if (c.clay && (!Array.isArray(c.clay) || c.clay.length !== NA * NE || !c.clay.every(n))) delete c.clay;
    return c;
  }

  // ---------- Ready-made helmets ----------
  // Somewhere to start; every piece on them can be moved, changed or taken
  // off. Drawn for this game: layered plates, seams and trim the way real
  // built armor has them, no film's or game's own helmet.
  // abs: an outline in degrees on the head; half: its left half, from the
  // top middle to the bottom middle, mirrored into a whole one.
  const LIN = l => { const o = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; for (let k = 0; k < 3; k++) o.push([p[0] + (q[0] - p[0]) * k / 3, p[1] + (q[1] - p[1]) * k / 3]); }); return o; };
  function abs(list, o = {}) {
    const dirs = (o.k === 'line' ? list : LIN(list)).map(p => dirOf(...p));
    const p = { k: 'plate', turn: 0, s: [1, 1], t: PLATE_T, lift: 0, role: 'm', both: false, sharp: true, ...o };
    p.at = o.at || aeOf(norm([0, 1, 2].map(i => dirs.reduce((s, d) => s + d[i], 0))));
    const f = frame(p); let pts = dirs.map(d => toLocal(f, d));
    if (p.k === 'plate') { if (area(pts) < 0) pts.reverse(); pts = thinLoop(pts, .008); }
    p.pts = pts.map(q => q.map(round)); p.at = p.at.map(v => Math.round(v * 10) / 10 + 0);
    return p;
  }
  const half = (list, o = {}) => { const m = abs([...list, ...list.slice().reverse().filter(p => p[0] !== 0).map(p => [-p[0], p[1]])], o); m.at[0] = Math.abs(m.at[0]) > 90 ? 180 : 0; return m; };
  const pair = (list, o = {}) => abs(list, { both: true, ...o });
  const kit = (k, a, e, o = {}) => ({ ...addPart(k), at: [a, e], both: a !== 0 && a !== 180 && !KIT[k].solo, ...o });
  const PRESETS = {
    // a sealed space helmet: wide visor, brow, cheek guards, ear pods
    scout: () => ({ base: { w: .142, h: .165, d: .158, p: 2.5, q: 2.6, bumps: [[0, -38, .014, 26]] }, parts: [
      half([[0, 24], [40, 24], [66, 14], [58, -8], [26, -14], [0, -11]], { role: 'g', t: .004 }),
      half([[0, 46], [26, 46], [72, 30], [84, 12], [74, 6], [66, 19], [40, 30], [0, 30]], { t: .013 }),
      half([[0, 38], [20, 38], [14, 33], [0, 33]], { role: 't', t: .004, lift: .013 }),
      pair([[36, -17], [62, -11], [80, -4], [86, -26], [62, -50], [40, -46]], { t: .012 }),
      half([[0, -15], [24, -18], [32, -46], [14, -56], [0, -56]], { role: 't', t: .009 }),
      abs([[-9, 50], [9, 50], [14, 74], [0, 84], [-14, 74]], { t: .009 }),
      pair([[34, 52], [70, 38], [92, 34], [96, 56], [50, 72]], { t: .007 }),
      pair([[100, 30], [140, 34], [146, -8], [128, -30], [104, -22]], { t: .009 }),
      abs([[152, 50], [208, 50], [204, 4], [194, -6], [166, -6], [156, 4]], { t: .01 }), kit('vent', 180, 26, { s: [.9, .8], role: 'd', lift: .01 }),
      abs([[146, -14], [214, -14], [216, -46], [144, -46]], { t: .009, role: 't' }), kit('rivet', 152, -20, { lift: .009 }), kit('rivet', 152, -40, { lift: .009 }),
      kit('pod', 90, 2), kit('vent', 10, -34, { s: [.55, .8], role: 'd', lift: .009 }), kit('lamp', 78, 24, { s: [.5, .5], lift: .013 }),
      kit('rivet', 72, -14, { lift: .012 }), kit('rivet', 58, -42, { lift: .012 }), kit('rivet', 108, 24, { lift: .009 }), kit('rivet', 132, -20, { lift: .009 }),
    ] }),
    // a crested bronze-age helmet with long cheek plates
    hoplite: () => ({ base: { w: .138, h: .172, d: .16, p: 2.1, q: 2.2, bumps: [[0, -30, .012, 24], [0, 25, .006, 14]] }, parts: [
      half([[0, 12], [10, 16], [34, 18], [46, 8], [36, -4], [16, -4], [9, -12], [8, -56], [0, -56]], { role: 'd', t: .001 }),
      half([[0, 36], [30, 40], [62, 26], [56, 16], [34, 24], [9, 21], [5, -16], [0, -20]], { t: .011 }),
      pair([[14, -10], [40, -10], [58, 6], [76, 4], [74, -30], [44, -58], [12, -58]], { t: .009 }),
      pair([[20, -18], [38, -18], [54, -6], [64, -10], [62, -28], [42, -48], [20, -48]], { t: .005, lift: .009, role: 't' }),
      { k: 'crest', at: [180, 70], turn: 0, s: [1, 1], t: 1, lift: 0, role: 'm', fin: { mat: 'leather', paint: 'red' }, both: false },
      pair([[84, 10], [120, 20], [170, 12], [170, -34], [120, -30], [84, -26]], { t: .007 }),
      abs([[-88, 28], [-60, 38], [-30, 47], [0, 49], [30, 47], [60, 38], [88, 28]], { k: 'line', at: [0, 42], t: .004, role: 't', sharp: false }),
      kit('rivet', 66, 20, { lift: .004 }), kit('rivet', 70, -2, { lift: .009 }), kit('rivet', 68, -26, { lift: .009 }), kit('rivet', 44, -52, { lift: .009 }),
    ] }),
    // a great helm: a can with a cross of trim, a slit and rivets all round
    knight: () => ({ base: { w: .146, h: .17, d: .158, p: 2.2, q: 7, bumps: [[0, 0, .01, 22]] }, parts: [
      half([[0, 15], [60, 13], [60, 8], [0, 9]], { role: 'd', t: .001 }),
      half([[0, 22], [66, 20], [70, 4], [7, 3], [7, 8.5], [60, 8], [60, 13], [7, 15.5], [0, 15.5]], { role: 't', t: .007 }),
      abs([[-7, 48], [7, 48], [6, -48], [-6, -48]], { role: 't', t: .008 }),
      pair([[12, -2], [68, 0], [66, -46], [12, -48]], { t: .005 }),
      pair([[78, 40], [176, 40], [176, -44], [78, -44]], { t: .005 }),
      half([[0, 42], [90, 40], [180, 42], [180, 48], [90, 47], [0, 49]].slice(0, 2).concat([[88, 47], [0, 50]]), { role: 't', t: .005, lift: .002 }),
      ...[[18, -14], [30, -14], [42, -14], [18, -24], [30, -24], [42, -24], [24, -34], [36, -34]].map(([a, e]) => kit('rivet', a, e, { role: 'd', s: [1.1, 1.1], t: .4, lift: .004 })),
      kit('rivet', 60, 16, { lift: .007 }), kit('rivet', 34, 18, { lift: .007 }), kit('rivet', 60, -40, { lift: .005 }), kit('rivet', 84, 34, { lift: .005 }), kit('rivet', 84, -38, { lift: .005 }), kit('rivet', 130, 34, { lift: .005 }), kit('rivet', 130, -38, { lift: .005 }),
    ] }),
    // scales, horns and a snout: the dragon
    dragon: () => ({ base: { w: .136, h: .16, d: .16, p: 2, q: 2.1, bumps: [[0, -18, .035, 24], [35, 20, .01, 16], [-35, 20, .01, 16]] }, parts: [
      pair([[12, 8], [28, 17], [48, 18], [38, 5], [20, 1]], { role: 'l', t: .003 }),
      half([[0, 34], [18, 28], [54, 32], [68, 22], [48, 23], [28, 21], [8, 8], [0, -8]], { t: .014 }),
      half([[0, -10], [14, -4], [30, -10], [26, -24], [0, -22]], { t: .011 }),
      pair([[34, 0], [66, 14], [86, 4], [88, -30], [58, -52], [34, -30]], { t: .009 }),
      pair([[44, -6], [68, 4], [80, -4], [78, -24], [58, -38], [44, -24]], { t: .006, lift: .009, role: 't' }),
      half([[0, -28], [24, -28], [30, -50], [0, -58]], { t: .009, role: 't' }),
      half([[0, 62], [24, 58], [40, 44], [16, 40], [0, 46]], { t: .011 }), half([[0, 82], [40, 74], [50, 58], [22, 62], [0, 68]], { t: .009 }),
      pair([[54, 50], [92, 46], [96, 22], [72, 28]], { t: .011 }), pair([[98, 48], [136, 48], [140, 18], [100, 18]], { t: .009 }), pair([[96, 12], [138, 12], [134, -28], [96, -28]], { t: .007 }),
      abs([[150, 62], [210, 62], [200, 34], [180, 26], [160, 34]], { t: .012 }), abs([[146, 30], [160, 28], [180, 20], [200, 28], [214, 30], [204, 2], [180, -8], [156, 2]], { t: .01 }), abs([[142, -4], [156, -4], [180, -14], [204, -4], [218, -4], [208, -36], [180, -46], [152, -36]], { t: .008 }),
      kit('horn', 52, 46, { s: [1.25, 1.25], lift: .008, role: 't' }), kit('spike', 78, 8, { s: [1, 1.2], turn: -80, lift: .008, role: 't' }), kit('spike', 74, -28, { turn: -110, lift: .008, role: 't' }),
      kit('fin', 0, 72, { s: [1.1, 1.3], lift: .008, role: 't' }), kit('rivet', 10, -16, { role: 'd', s: [1.6, 1.2], lift: .008 }),
    ] }),
    // the flying suit's own: smooth plates, two slanted eyes, a jaw
    ace: () => ({ base: { w: .134, h: .162, d: .154, p: 2.3, q: 2.3, bumps: [[0, -44, .012, 24]] }, parts: [
      half([[0, 32], [24, 30], [44, 18], [50, -6], [36, -34], [16, -46], [0, -48]], { t: .009, role: 't' }),
      pair([[8, 3], [28, 9], [38, 15], [36, 5], [22, -1], [9, -1]], { role: 'l', t: .003, lift: .009 }),
      pair([[7, 14], [26, 19], [42, 21], [41, 17], [27, 13], [8, 6.5]], { t: .008, lift: .009 }),
      half([[0, -18], [10, -20], [20, -34], [12, -46], [0, -47]], { t: .007, lift: .008 }),
      half([[0, 66], [30, 58], [56, 36], [66, 10], [56, 10], [46, 24], [26, 37], [0, 39]], { t: .013 }),
      pair([[58, 2], [72, 8], [78, -30], [52, -52], [32, -50], [46, -32]], { t: .012 }),
      pair([[78, 40], [118, 44], [124, 6], [104, -20], [84, -18]], { t: .009 }),
      abs([[-10, 72], [10, 72], [30, 88], [-30, 88]], { t: .008 }),
      pair([[126, 40], [174, 40], [174, -20], [126, -14]], { t: .007 }),
      abs([[160, 8], [200, 8], [190, -40], [170, -40]], { t: .008, lift: .006, role: 't' }), kit('lamp', 180, 24, { s: [.6, .6], lift: .006 }),
      kit('pod', 92, 0, { s: [.8, .8], lift: .006 }), kit('vent', 62, -30, { s: [.6, .6], turn: 12, role: 'd', lift: .012 }),
      pair([[60, 34], [76, 14], [80, -8]], { k: 'line', role: 'l', t: .002, lift: .013 }),
    ] }),
    // a field helmet: a steel pot with a rolled brim and its chin strap
    field: () => ({ base: { w: .146, h: .16, d: .166, p: 2, q: 2 }, neck: 6, parts: [
      kit('brim', 0, 8, { s: [1, 1] }), abs([[-179, 14], [-90, 14], [0, 14], [90, 14], [179, 14]], { k: 'line', at: [0, 90], t: .003, role: 'd', sharp: false }),
      kit('strap', 88, -14, { s: [1, 2.6], role: 'm', fin: { mat: 'leather', paint: 'none' } }), kit('rivet', 82, 22), kit('rivet', 98, 22), kit('rivet', 172, 22), kit('rivet', 10, 22),
      abs([[-12, 40], [12, 40], [12, 24], [0, 20], [-12, 24]], { t: .003, role: 't' }),
    ] }),
    // his own: a foam box with a cross cut in it
    box: () => ({ base: { w: .148, h: .155, d: .148, p: 9, q: 9 }, parts: [
      abs([[-28, 13], [28, 13], [28, 7], [-28, 7]], { role: 'd', t: .001 }), abs([[-3.5, 34], [3.5, 34], [3.5, -20], [-3.5, -20]], { role: 'd', t: .001 }),
      pair([[48, 40], [86, 44], [86, -40], [52, -36]], { t: .006 }),
    ] }),
    // an empty shell, to make the whole thing
    blank: () => ({ base: { w: .14, h: .165, d: .158, p: 2.2, q: 2.3 }, parts: [] }),
  };
  const preset = id => PRESETS[id]();
  // which ready-made one stands in for a version 1 helmet when he opens it
  const FROM_OLD = { greathelm: 'knight', visorhelm: 'knight', tinhat: 'field', domehelm: 'scout', facehelm: 'ace', visorpod: 'ace', boxhelm: 'box', bikehelm: 'scout', none: 'blank' };

  return { DEG, R0, NA, NE, NECK, MAX_PARTS, KIT, KIT_AT, PRESETS, FROM_OLD, clamp, norm, dot, dirOf, aeOf, frame, toDir, toLocal, radius, sculpt, smooth, area, outline, fromStroke, addPart, isDrawn, weigh, clean, preset };
})();
if (typeof module === 'object') module.exports = FORGE;
