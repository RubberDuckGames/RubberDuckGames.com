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

  // Two kinds of shell. A ball (helmet, shoulders, hands, boots, pack) is
  // measured out from its middle. A tube (chest, arms, legs) is measured out
  // from a line up its middle, so a place on it is a turn and a height; its
  // "direction" is [sin turn, height / R0, cos turn], which mirrors the same
  // way a ball's does (the first number's sign), so everything built on
  // directions works on both. Its at[1] is percent of the way up (100) or
  // down (-100). A tube's sheet is truly flat, as a foam pattern will be.
  // A tube with cap: true is closed (a gun's body, a handle): past 100 percent
  // a place moves in over the end, so a barrel put there points along it.
  // A slab (a shield) is the flat front of a plate: its "direction" is
  // [across / R0, up / R0, 1], and its radius is how far the front stands out.
  const isTube = b => !!b && b.form === 'tube', isSlab = b => !!b && b.form === 'slab', nom = b => isSlab(b) ? R0 : (b.w + b.d) / 2;

  // On a closed tube 100 percent is the edge of the end and 200 its middle.
  const upOf = (e, b) => b.cap && Math.abs(e) > 100 ? Math.sign(e) * (b.h + (Math.abs(e) - 100) / 100 * nom(b)) : e / 100 * b.h;
  const pctOf = (y, b) => b.cap && Math.abs(y) > b.h ? Math.sign(y) * (100 + (Math.abs(y) - b.h) / nom(b) * 100) : y / b.h * 100;

  // ---------- Directions ----------
  const dirOf = (a, e, b) => { if (isSlab(b)) return [a / 100 * b.w / R0, e / 100 * b.h / R0, 1]; a *= DEG; if (isTube(b)) return [Math.sin(a), upOf(e, b) / R0, Math.cos(a)]; e *= DEG; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
  const aeOf = (d, b) => isSlab(b) ? [d[0] * R0 / b.w * 100, d[1] * R0 / b.h * 100] : [Math.atan2(d[0], d[2]) / DEG, isTube(b) ? pctOf(d[1] * R0, b) : Math.asin(clamp(d[1], -1, 1)) / DEG];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // back onto the shell's kind of direction after averaging or blending
  const fix = (v, b) => { if (isSlab(b)) return [v[0], v[1], 1]; if (!isTube(b)) return norm(v); const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, v[1], v[2] / l]; };
  const mean = (l, b) => fix([0, 1, 2].map(i => l.reduce((s, d) => s + d[i], 0) / l.length), b);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // how far apart two places are, in the sheet's own units
  const gap = (p, q, b) => isSlab(b) ? Math.hypot(p[0] - q[0], p[1] - q[1]) : isTube(b) ? Math.hypot(wrap(Math.atan2(p[0], p[2]) - Math.atan2(q[0], q[2])) * nom(b) / R0, p[1] - q[1]) : Math.acos(clamp(dot(p, q), -1, 1));
  // A piece's own flat sheet: c its middle, r its right, u its up, turned.
  function frame(p, b) {
    if (isSlab(b)) { const t = (p.turn || 0) * DEG; return { slab: true, c: dirOf(p.at[0], p.at[1], b), C: Math.cos(t), S: Math.sin(t) }; }
    if (isTube(b)) { const t = (p.turn || 0) * DEG, c = dirOf(p.at[0], p.at[1], b); return { tube: true, c, a: p.at[0] * DEG, y: c[1], k: R0 / nom(b), C: Math.cos(t), S: Math.sin(t) }; }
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
    if (f.slab) return [f.c[0] + x * f.C - y * f.S, f.c[1] + x * f.S + y * f.C, 1];
    if (f.tube) { const a = f.a + (x * f.C - y * f.S) * f.k; return [Math.sin(a), f.y + x * f.S + y * f.C, Math.cos(a)]; }
    const k = Math.hypot(x, y); if (k < 1e-9) return f.c.slice();
    const C = Math.cos(k), S = Math.sin(k) / k;
    return [0, 1, 2].map(i => f.c[i] * C + (f.r[i] * x + f.u[i] * y) * S);
  }
  function toLocal(f, d) {
    if (f.slab) { const X = d[0] - f.c[0], Y = d[1] - f.c[1]; return [X * f.C + Y * f.S, Y * f.C - X * f.S]; }
    if (f.tube) { const X = wrap(Math.atan2(d[0], d[2]) - f.a) / f.k, Y = d[1] - f.y; return [X * f.C + Y * f.S, Y * f.C - X * f.S]; }
    const k = Math.acos(clamp(dot(f.c, d), -1, 1)); if (k < 1e-9) return [0, 0];
    const x = dot(f.r, d), y = dot(f.u, d), l = Math.hypot(x, y) || 1;
    return [x / l * k, y / l * k];
  }

  // ---------- The shell ----------
  // base: { w, h, d: half sizes; p: how square seen from above, q: from the
  // side (2 round, 8 a box or a can); bumps: [[a, e, out, width in degrees]] }
  // a tube: { form: 'tube', w, d: half sizes, h: half its height, p,
  // prof: [[how far up, -100..100, wide, deep], ...] multipliers, bumps }
  function baseRadius(b, d) {
    const p = b.p || 2, q = b.q || 2;
    // a slab: { form: 'slab', w, h, d: how thick, dome: how far the middle
    // bulges, p: how square, cut: how far it narrows to a point below }
    if (isSlab(b)) { const x = d[0] * R0 / b.w, y = d[1] * R0 / b.h; return b.d + (b.dome || 0) * Math.max(0, 1 - Math.min(1, (x * x + y * y) / 1.3)); }
    if (isTube(b)) {
      const v = aeOf(d, b)[1], P = b.prof || [[0, 1, 1]]; let i = 0; while (i < P.length - 1 && v > P[i + 1][0]) i++;
      const m = P[i], n = P[Math.min(i + 1, P.length - 1)], t = n === m ? 0 : clamp((v - m[0]) / (n[0] - m[0]), 0, 1), k = t * t * (3 - 2 * t), w = b.w * (m[1] + (n[1] - m[1]) * k), z = b.d * (m[2] + (n[2] - m[2]) * k);
      let r = Math.pow(Math.pow(Math.abs(d[0]) / w, p) + Math.pow(Math.abs(d[2]) / z, p), -1 / p);
      for (const [a, e, out, wide] of b.bumps || []) { const g = gap(dirOf(a, e, b), d, b) / (wide * DEG); r += out * Math.exp(-g * g); }
      return r;
    }
    const xz = Math.pow(Math.pow(Math.abs(d[0]) / b.w, p) + Math.pow(Math.abs(d[2]) / b.d, p), 1 / p);
    let r = Math.pow(Math.pow(xz, q) + Math.pow(Math.abs(d[1]) / b.h, q), -1 / q);
    for (const [a, e, out, wide] of b.bumps || []) { const g = Math.acos(clamp(dot(dirOf(a, e), d), -1, 1)) / (wide * DEG); r += out * Math.exp(-g * g); }
    return r;
  }
  const cell = (i, j) => clamp(j, 0, NE - 1) * NA + ((i % NA) + NA) % NA;
  function clayAt(clay, d, b) {
    if (!clay) return 0;
    const [a, e] = aeOf(d, b), x = isSlab(b) ? clamp((a + 100) / 200, 0, 1) * (NA - 1) : (a + 360) % 360 / 5, y = isTube(b) || isSlab(b) ? clamp((e + 100) / 200, 0, 1) * (NE - 1) : (e + 90) / 5, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    // eased between the cells: straight blending showed the grid as facets
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), g = (m, n) => clay[cell(m, n)] || 0;
    return ((g(i, j) * (1 - sx) + g(i + 1, j) * sx) * (1 - sy) + (g(i, j + 1) * (1 - sx) + g(i + 1, j + 1) * sx) * sy) / 1e4;
  }
  const radius = (c, d) => Math.max(c.base.min || MIN_R, baseRadius(c.base, d) + clayAt(c.clay, d, c.base));
  // a place on the shell, h above it; and a point in space back to a place
  // (dir) and how far out it is
  function point(c, d, h = 0) {
    const b = c.base, r = radius(c, d) + h;
    if (isSlab(b)) return [d[0] * R0, d[1] * R0, r];
    // over the end of a closed tube: in toward the middle, and h goes out along it
    if (b.cap) { const y = d[1] * R0, over = Math.abs(y) - b.h; if (over > 0) { const k = Math.max(.02, 1 - over / nom(b)), q = (r - h) * k, s = Math.sign(y); return [d[0] * q, s * (b.h + h), d[2] * q]; } }
    return isTube(c.base) ? [d[0] * r, d[1] * R0, d[2] * r] : [d[0] * r, d[1] * r, d[2] * r];
  }
  function fromPoint(c, v) {
    const b = c.base;
    if (isSlab(b)) return { dir: [v[0] / R0, v[1] / R0, 1], out: v[2] };
    if (b.cap && Math.abs(v[1]) >= b.h - 1e-6) { const r = Math.hypot(v[0], v[2]) || 1e-9, s = Math.sign(v[1]), d = [v[0] / r, s * b.h / R0, v[2] / r], R = radius(c, d); if (r <= R + 1e-6) return { dir: [d[0], s * (b.h + (1 - r / R) * nom(b)) / R0, d[2]], out: radius(c, d) + Math.abs(v[1]) - b.h }; }
    if (!isTube(c.base)) { const r = Math.hypot(...v); return { dir: v.map(k => k / r), out: r }; } const r = Math.hypot(v[0], v[2]) || 1e-9; return { dir: [v[0] / r, v[1] / R0, v[2] / r], out: r }; }
  // How an add-on stands on the shell: where, and which way is right, up and
  // out for it, all of unit length. Worked out from the shell's own slope,
  // but on the end of a closed tube it's simply along it.
  function stand(c, p, side = 1) {
    const b = c.base, f = frame(p, b), flip = v => side < 0 ? [-v[0], v[1], v[2]] : v, at = (x, y, h = 0) => flip(point(c, flip(toDir(f, x, y)), h)), sub = (m, n) => m.map((v, i) => v - n[i]), cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]];
    let X, Y, Z;
    if (b.cap && Math.abs(p.at[1]) > 100) { const s = Math.sign(p.at[1]), a = p.at[0] * DEG, t = (p.turn || 0) * DEG, x = [Math.cos(a), 0, -Math.sin(a)], y = [-Math.sin(a) * s, 0, -Math.cos(a) * s]; X = x.map((v, i) => v * Math.cos(t) + y[i] * Math.sin(t)); Y = y.map((v, i) => v * Math.cos(t) - x[i] * Math.sin(t)); Z = cross(X, Y); }
    else { const e = .05; X = norm(sub(at(e, 0), at(-e, 0))); Z = norm(cross(X, sub(at(0, e), at(0, -e)))); Y = cross(Z, X); }
    const o = at(0, 0); return { X, Y, Z, at: o.map((v, i) => v + Z[i] * p.lift) };
  }
  const eachCell = (b, fn) => { for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) fn(dirOf(isSlab(b) ? i / (NA - 1) * 200 - 100 : i * 5, isTube(b) || isSlab(b) ? j / (NE - 1) * 200 - 100 : j * 5 - 90, b), j * NA + i, i, j); };
  // Push (amount below 0) or pull the clay under a finger. wide: degrees.
  function sculpt(c, d, amount, wide, both) {
    if (!c.clay) c.clay = new Array(NA * NE).fill(0);
    const spots = both && Math.abs(d[0]) > .02 ? [d, [-d[0], d[1], d[2]]] : [d];
    eachCell(c.base, (v, k) => {
      let f = 0;
      for (const s of spots) { const g = gap(s, v, c.base) / (wide * DEG); if (g < 1) f = Math.max(f, Math.pow(1 - g * g, 2)); }
      if (f) c.clay[k] = Math.round(clamp(c.clay[k] + amount * f * 1e4, -700, 900));
    });
    return c;
  }
  function smooth(c, d, wide, both) {
    if (!c.clay) return c;
    const was = c.clay.slice(), spots = both ? [d, [-d[0], d[1], d[2]]] : [d];
    eachCell(c.base, (v, k, i, j) => {
      const g = Math.min(...spots.map(s => gap(s, v, c.base))) / (wide * DEG);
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
  function even(dirs, b) {
    const half = s => {
      const out = [];
      dirs.forEach((p, i) => {
        const q = dirs[(i + 1) % dirs.length], a = p[0] * s, e = q[0] * s;
        if (a >= 0) out.push([a, p[1], p[2]]);
        if ((a >= 0) !== (e >= 0)) { const k = a / (a - e), m = fix(p.map((v, n) => v + (q[n] - v) * k), b); m[0] = 0; m.cross = true; out.push(m); }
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
  function fromStroke(dirs, { kind = 'plate', both = true, lift = 0, base } = {}) {
    if (dirs.length < 3) return null;
    const open = kind === 'line';
    let mirror = both;
    if (both) {
      const lo = Math.min(...dirs.map(d => d[0])), hi = Math.max(...dirs.map(d => d[0]));
      if (lo < -.02 && hi > .02) { mirror = false; if (!open) dirs = even(dirs, base) || dirs; }
    }
    const c = mean(dirs, base);
    if (!mirror && both) { c[0] = 0; }
    const p = { k: open ? 'line' : 'plate', at: aeOf(fix(c, base), base).map(v => Math.round(v * 10) / 10 + 0), turn: 0, s: [1, 1], t: open ? LINE_T : kind === 'cut' ? .001 : PLATE_T, lift: round(lift), role: open ? 't' : kind === 'cut' ? 'd' : 'm', both: mirror };
    const f = frame(p, base);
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
    crest: { kg: .4, armor: 1, solo: true }, brim: { kg: .5, armor: 3, solo: true }, lamp: { kg: .15, armor: 0, draw: 1 }, eye: { kg: .1, armor: 0, draw: 1 }, strip: { kg: .05, armor: 0, draw: 1 }, halo: { kg: .06, armor: 0, draw: 1 }, bars: { kg: .08, armor: 0, draw: 1 }, dots: { kg: .06, armor: 0, draw: 1 },
    pod: { kg: .3, armor: 2 }, rivet: { kg: .01, armor: .1 }, strap: { kg: .08, armor: .2 }, hose: { kg: .15, armor: 0 }, antenna: { kg: .05, armor: 0 },
    ear: { kg: .1, armor: 0 }, bill: { kg: .15, armor: 1, solo: true },
    // what makes a suit go: a core makes power, a jet pushes (newtons), a
    // wing glides. As many as he likes; they all weigh, and jets drink power.
    core: { kg: .8, armor: 1, supply: 100, lit: true }, jet: { kg: .5, armor: 0, thrust: 100, draw: 10, jet: true }, wing: { kg: .8, armor: 1, glide: true },
    band: { kg: .15, armor: .5, solo: true },
    // Plane parts (23 Dec). A kid tester wanted a suit with plane wings and
    // tried to pull them out of the body; the clay swells, it doesn't go
    // flat, so he got a fat man instead. A plane wing stands straight out
    // from wherever it's put (its Deep is how far). It flies head first, so
    // the front of the wing is up, and the tail points down.
    aero: { kg: .9, armor: 1, glide: true, plane: true }, tail: { kg: .7, armor: .5, solo: true },
    prop: { kg: .5, armor: 0, thrust: 60, draw: 5, spin: true }, engine: { kg: 1.2, armor: .5, thrust: 210, draw: 20, jet: true, glowAt: [0, -.13, .055] },
    // the weapon bench: what fires (gun), what hits (hits: how far it
    // reaches and how hard), and what's only for looks. A gun's numbers:
    // speed, grav (how much it arcs), dmg, every (seconds), kick (how hard it
    // shoves him back)
    barrel: { kg: .5, armor: 0, len: .15, gun: { speed: 34, grav: .1, dmg: 1, every: .5, kick: 9, look: 'me' } }, laser: { kg: .4, armor: 0, draw: 4, lit: true, len: .13, gun: { speed: 42, grav: 0, dmg: 1, every: .32, kick: 2, look: 'glow' } },
    dart: { kg: .2, armor: 0, len: .09, gun: { speed: 24, grav: .3, dmg: 1, every: .25, kick: 2, look: 'dart' } }, mortar: { kg: 1.2, armor: 0, len: .13, gun: { speed: 12, grav: 1, dmg: 2, every: 1.2, kick: 30, look: 'lob', lob: true } },
    toot: { kg: .5, armor: 0, len: .12, gun: { gas: true, radius: 2.2, range: 3, dmg: 1, every: 1.3, kick: 12 } },
    sword: { kg: 1.2, armor: 0, hits: { reach: .72, dmg: 1 } }, axe: { kg: 1.6, armor: 0, hits: { reach: .2, dmg: 2 } }, hammer: { kg: 2.4, armor: 0, hits: { reach: .16, dmg: 3 } }, point: { kg: .4, armor: 0, hits: { reach: .2, dmg: 1 } },
    grip: { kg: .2, armor: 0 }, stock: { kg: .6, armor: 0 }, scope: { kg: .3, armor: 0 }, drum: { kg: .6, armor: 0 }, guard: { kg: .3, armor: 0, solo: true }, skirt: { kg: 1.2, armor: 5, solo: true }, cape: { kg: .5, armor: 0, solo: true }, blade: { kg: .2, armor: 1 },
  };
  // which parts go on what: h the helmet, c the chest, b the back, l the arms
  // and legs (tubes); not listed, it goes anywhere
  const KIT_ON = { crest: 'h', brim: 'h', ear: 'h', bill: 'h', eye: 'h', core: 'cb', skirt: 'c', band: 'clw', cape: 'b', wing: 'bh', aero: 'cbhl', tail: 'bc', prop: 'cbhs', engine: 'cbls', barrel: 'w', laser: 'w', dart: 'w', mortar: 'w', toot: 'w', sword: 'w', axe: 'w', hammer: 'w', point: 'w', grip: 'w', stock: 'w', scope: 'w', drum: 'w', guard: 'w' };
  // on a weapon only: these too, and first
  const NOT_W = ['vent', 'hose', 'eye', 'antenna', 'strap'];
  // the buddy's armor is worn where the suit's is
  const kindOf = pid => pid.startsWith('w-') || pid === 'dgun' ? 'w' : pid === 'dhelm' ? 'h' : pid === 'dback' ? 'b' : pid === 'dvest' || pid === 'dboots' ? 'l' : pid === 'helmet' ? 'h' : pid === 'chest' ? 'c' : pid === 'back' ? 'b' : ['upper', 'forearm', 'thigh', 'shin'].includes(pid) ? 'l' : 's';
  const kitsFor = pid => { const w = kindOf(pid), l = Object.keys(KIT).filter(k => KIT_ON[k] ? KIT_ON[k].includes(w) : w !== 'w' || !NOT_W.includes(k)).filter(k => pid !== 'dgun' || !(KIT[k].hits || k === 'guard')); return w === 'w' ? l.sort((a, b) => (KIT_ON[a] === 'w' ? 0 : 1) - (KIT_ON[b] === 'w' ? 0 : 1)) : l; };
  const KIT_AT = { vent: [45, -28], fin: [0, 78], horn: [62, 42], spike: [30, 60], crest: [0, 90], brim: [0, 18], lamp: [0, 45], eye: [22, 8], pod: [90, 0], rivet: [50, 35], strap: [90, -30], hose: [40, -35], antenna: [100, 35], ear: [38, 58], bill: [0, -12] };
  // off the helmet a part starts where it can be seen: up front on the
  // chest and pack, on the outside of an arm or leg, and smaller there
  const ELSE_AT = { h: null, c: [38, 30], b: [35, 10], l: [60, 20], s: [30, 25] }, SPECIAL = { core: [0, 30], band: [0, -20], skirt: [0, -100], cape: [0, 60], wing: [40, 30], jet: [35, -45], aero: [90, 25], tail: [180, -55], prop: [0, 35], engine: [60, -20] };
  // (the light parts are thin, and sank out of sight under a chest's plates)
  const LIGHTS_ON = ['strip', 'halo', 'bars', 'dots'];
  function addPart(k, role = 'm', pid = 'helmet', base = null) {
    // on a weapon: guns and blades on the front end, the rest on top or under
    if (kindOf(pid) === 'w') { const at = base && isSlab(base) ? [0, 20] : base && !isTube(base) ? [20, 10] : ({ grip: [180, -30], drum: [180, 20], stock: [0, -196], scope: [0, 0], guard: [0, 60] }[k] || (KIT[k].gun || KIT[k].hits && k !== 'axe' && k !== 'hammer' ? [0, 196] : [90, 40])).slice(); return { k, at, turn: 0, s: [1, 1], t: 1, lift: 0, role, both: false }; }
    // a pack's front is his back, so its tail goes on the front; on the head a propeller goes on top
    const w = kindOf(pid), at = (w === 'h' && KIT_AT[k] || (k === 'tail' && w === 'b' && [0, -55]) || (k === 'prop' && w === 'h' && [0, 88]) || SPECIAL[k] || ELSE_AT[w] || [40, 20]).slice(), n = w === 'l' || w === 's' ? .7 : 1;
    return { k, at, turn: 0, s: [n, n], t: n, lift: LIGHTS_ON.includes(k) && w !== 'h' ? .014 : 0, role, both: !KIT[k].solo && at[0] !== 0 && (w === 'h' || w === 'c' || w === 'b') };
  }
  // Somewhere free for a new part, so five barrels in a row are five
  // barrels: its usual place, then round the end of a gun and along its
  // sides, or evenly all over a ball.
  function free(c, p) {
    const b = c.base, taken = c.parts.filter(q => !isDrawn(q) && !KIT[q.k].solo).flatMap(q => { const d = dirOf(q.at[0], q.at[1], b); return q.both ? [d, [-d[0], d[1], d[2]]] : [d]; });
    if (KIT[p.k].solo) return p;
    const first = p.at.slice(), room = Math.min(.3, .12 + nom(b) * 1.2);
    for (let k = 0; k < 60; k++) {
      let at = first;
      if (k) at = b.cap ? k <= 6 ? [k * 60, 134] : [k * 60 + (k / 6 | 0) * 30, 80 - ((k / 6 | 0) - 1) * 22] : isTube(b) ? [first[0] + k * 50, first[1] - (k / 7 | 0) * 28] : isSlab(b) ? [Math.sin(k * 2.4) * 11 * Math.sqrt(k), 10 + Math.cos(k * 2.4) * 11 * Math.sqrt(k)] : [first[0] + k * 137.5, Math.asin(clamp(((k * .381 + .2) % 1) * 1.8 - .9, -.9, .9)) / DEG];
      at = [((at[0] + 540) % 360) - 180, at[1]]; if (isTube(b) && at[1] < -95) at[1] = -90;
      const d = dirOf(at[0], at[1], b); if (taken.every(q => gap(q, d, b) > room)) { p.at = at.map(v => Math.round(v * 10) / 10 + 0); return p; }
    }
    return p;
  }
  const isDrawn = p => p.k === 'plate' || p.k === 'line';

  // ---------- What it weighs ----------
  // A plate's steel is its size times its thickness; the material's own
  // numbers (data.js) multiply after, piece by piece.
  function weigh(c, pc, matOf) {
    const shell = matOf(pc.mat);
    const size = c.base.size || 1;   // against a helmet's shell
    let kg = 1.7 * size * shell.kg, armor = 7 * size * shell.armor, draw = 0, supply = 0, thrust = 0, glide = false, plane = false;
    for (const p of c.parts) {
      const m = matOf(p.fin?.mat || pc.mat), n = p.both ? 2 : 1;
      let k, a, d = 0;
      const K0 = KIT[p.k], bigness = p.s[0] * p.s[1];
      if (K0) { supply += (K0.supply || 0) * bigness * n; thrust += (K0.thrust || 0) * bigness * n; if (K0.glide) glide = true; if (K0.plane) plane = true; if (K0.jet && c.fuel) supply += K0.draw * bigness * n; }   // a pack carries its own fuel
      if (p.k === 'plate') { const vol = Math.abs(area(p.pts)) * p.s[0] * p.s[1] * R0 * R0 * p.t; k = vol * 2200; a = k * 5; if (p.role === 'l') d = 1; }
      else if (p.k === 'line') { k = .02; a = .1; if (p.role === 'l') d = .5; }
      else { const K = KIT[p.k], big = p.s[0] * p.s[1]; k = K.kg * big; a = K.armor * big; d = (K.draw || 0) * (K.jet ? big : 1); }
      kg += k * m.kg * n; armor += a * m.armor * n; draw += d * n;
    }
    return { kg, armor, draw, supply, thrust, glide, plane };
  }

  // ---------- What a weapon does ----------
  // Every gun part fires the way it points: out from the shell where it
  // sits. A ball with barrels all round shoots all round. guns: [{ at, dir,
  // gun, big }] in the weapon's own space; both-sided ones count twice.
  // MAX_GUNS is all a weapon can fire at once, so it can't stall the game.
  const MAX_GUNS = 24;
  function arm(c) {
    const guns = []; let reach = 0, dmg = 0, length = 0;
    for (const p of c.parts) {
      const K = KIT[p.k]; if (!K || !(K.gun || K.hits)) continue;
      const q = stand(c, p), dir = q.Z, o = q.at;
      if (K.gun) for (const s of p.both ? [1, -1] : [1]) if (guns.length < MAX_GUNS) guns.push({ at: o.map((v, i) => (v + dir[i] * K.len * p.t) * (i ? 1 : s)), dir: [dir[0] * s, dir[1], dir[2]], gun: K.gun, big: Math.sqrt(p.s[0] * p.s[1]) });
      if (K.hits) { reach = Math.max(reach, Math.hypot(...o) + K.hits.reach * p.t); dmg = Math.max(dmg, K.hits.dmg + (p.t > 1.5 ? 1 : 0)); }
    }
    if (isTube(c.base)) length = c.base.h * 2;
    return { guns, reach: dmg ? .7 + reach : 0, dmg, shield: isSlab(c.base) ? 6 + weigh(c, { mat: 'steel' }, () => ({ kg: 1, armor: 1 })).armor * .3 : 0, length };
  }
  // a weapon in numbers, for the creator: power (damage a second, everything
  // it has going at once), rate (shots or swings a second), reach (metres),
  // kick (one volley's), kg
  function tally(c, kg) {
    const a = arm(c), every = .32 + kg * .05, hard = g => g.gun.dmg + (!g.gun.gas && g.big > 1.4 ? 1 : 0);
    return { power: a.guns.reduce((n, g) => n + hard(g) / g.gun.every, 0) + (a.dmg ? a.dmg / every : 0), rate: a.guns.length ? a.guns.reduce((n, g) => n + 1 / g.gun.every, 0) : a.dmg ? 1 / every : 0, reach: a.reach, kick: Math.hypot(...[0, 1, 2].map(i => a.guns.reduce((n, g) => n + g.dir[i] * g.gun.kick * g.big * g.big, 0))), shield: a.shield, kg, guns: a.guns.length };
  }
  const gunCount = c => c.parts.reduce((n, p) => n + (KIT[p.k]?.gun ? p.both ? 2 : 1 : 0), 0);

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
  // b: the shell it's for, when that's a tube
  function abs(list, o = {}, b = null) {
    const dirs = (o.k === 'line' ? list : LIN(list)).map(p => dirOf(...p, b));
    const p = { k: 'plate', turn: 0, s: [1, 1], t: PLATE_T, lift: 0, role: 'm', both: false, sharp: true, ...o };
    p.at = o.at || aeOf(mean(dirs, b), b);
    const f = frame(p, b); let pts = dirs.map(d => toLocal(f, d));
    if (p.k === 'plate') { if (area(pts) < 0) pts.reverse(); pts = thinLoop(pts, .008); }
    p.pts = pts.map(q => q.map(round)); p.at = p.at.map(v => Math.round(v * 10) / 10 + 0);
    return p;
  }
  const half = (list, o = {}, b = null) => { const m = abs([...list, ...list.slice().reverse().filter(p => p[0] !== 0).map(p => [-p[0], p[1]])], o, b); m.at[0] = Math.abs(m.at[0]) > 90 ? 180 : 0; return m; };
  const pair = (list, o = {}, b = null) => abs(list, { both: true, ...o }, b);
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
  // the other parts' ready-made ones are in sets.js, by the same names
  const SETS = {};
  const preset = (id, pid = 'helmet') => pid === 'helmet' ? PRESETS[id]() : SETS[pid](id);
  // which ready-made one stands in for a version 1 helmet when he opens it
  const FROM_OLD = { greathelm: 'knight', visorhelm: 'knight', tinhat: 'field', domehelm: 'scout', facehelm: 'ace', visorpod: 'ace', boxhelm: 'box', bikehelm: 'scout', none: 'blank' };

  return { isTube, isSlab, stand, arm, free, gunCount, MAX_GUNS, tally, nom, fix, mean, gap, point, fromPoint, kitsFor, kindOf, SETS, abs, half, pair, kit, DEG, R0, NA, NE, NECK, MAX_PARTS, KIT, KIT_AT, PRESETS, FROM_OLD, clamp, norm, dot, dirOf, aeOf, frame, toDir, toLocal, radius, sculpt, smooth, area, outline, fromStroke, addPart, isDrawn, weigh, clean, preset };
})();
if (typeof module === 'object') module.exports = FORGE;
