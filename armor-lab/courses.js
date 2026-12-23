// Armor Lab's courses (23 Dec; Randi: "different arnas like paint ball
// courses and games"). A course is data, as Conquest's maps are: boxes and
// round drums that stop suits and shots and can be stood on, where players
// start, and where the two flags are. courses3d.js draws them; this file has
// no drawing, so it runs under node (tests/armor-lab/courses.test.js).
//
// Every course is the same seen from either end (a half turn), so neither
// team has the better side: only one half is written down.
const COURSES = (() => {
  // { x, z, w, d, h, y: how high its bottom is, r: a drum's radius, k: look }
  const box = (x, z, w, d, h, k, y = 0) => ({ x, z, w, d, h, y, k }), drum = (x, z, r, h, k) => ({ x, z, w: r * 2, d: r * 2, r, h, y: 0, k });
  const turned = b => ({ ...b, x: -b.x, z: -b.z, far: true }), both = l => [...l, ...l.filter(b => b.x || b.z).map(turned)];
  // steps up to a platform, each low enough to walk up
  const stairs = (x, z, dx, dz, n, k, w = 1.6) => Array.from({ length: n }, (_, i) => box(x + dx * i * .55, z + dz * i * .55, dx ? .56 : w, dz ? .56 : w, .4 * (i + 1), k));
  const L = {
    // the test hall as it always was: nothing to hide behind
    hall: { look: 'hall', boxes: [], spots: [[0, 9], [0, -9], [9, 0], [-9, 0]], flags: [[0, 14], [0, -14]] },
    // a paintball field: blow-up walls, drums and a long low snake
    paintball: { look: 'field', boxes: both([
      box(0, 0, 3.4, 1.1, 1.9, 'puff'), box(-5.2, 1.2, 1.1, 3.2, 1.7, 'puff'), drum(3.4, 3.8, .75, 1.6, 'puff'), drum(-2.6, 5.2, .75, 1.6, 'puff'), box(6.8, 7.2, 3, 1, 1.5, 'puff'), box(-8.6, 7.8, 1, 3, 1.5, 'puff'), box(0, 9.2, 4.2, .9, 1.4, 'puff'),
      box(12.4, 2.4, .9, 7.6, .85, 'puff'), drum(9.6, 11.6, .8, 1.6, 'puff'), drum(-12.8, 11.8, .8, 1.6, 'puff'), box(-13, 3.8, 2.4, 1, 1.7, 'puff'),
    ]), spots: [[-2, 14.6], [2, -14.6], [5, 14.6], [-5, -14.6]], flags: [[0, 12.6], [0, -12.6]] },
    // two castles and a wall between them with three gates; stairs up to a
    // walk along each castle's wall
    castle: { look: 'yard', boxes: both([
      box(0, 0, 2.4, 1.2, 2.6, 'stone'), box(6.6, 0, 5, 1, 2.4, 'stone'), box(14.6, 0, 5, 1, 2.4, 'stone'),
      // a castle: front walls with a gate, a walk behind them
      box(-6.2, 8, 6.4, .7, 3, 'stone'), box(6.2, 8, 6.4, .7, 3, 'stone'), box(-6.2, 8.95, 6.4, 1.2, 2, 'plank'), box(6.2, 8.95, 6.4, 1.2, 2, 'plank'),
      drum(-10, 8.3, 1.15, 3.6, 'stone'), drum(10, 8.3, 1.15, 3.6, 'stone'), ...stairs(-4.2, 12.35, 0, -1, 5, 'stone'), ...stairs(4.2, 12.35, 0, -1, 5, 'stone'),
      box(4.4, 4.2, 1.3, 1.3, 1.3, 'crate'), box(-5.6, 4.4, 1.3, 1.3, 1.3, 'crate'), box(11.6, 4.6, 2.2, 1, 1.4, 'hay'), drum(-12.4, 4.2, .6, 1.2, 'barrel'),
    ]), spots: [[-8, 14.6], [8, -14.6], [8, 14.6], [-8, -14.6]], flags: [[0, 14.4], [0, -14.4]] },
    // a warehouse: crates to climb, shelves in rows, long gaps to run
    warehouse: { look: 'store', boxes: both([
      box(0, 0, 2.6, 2.6, 1.2, 'crate'), box(0, 0, 1.3, 1.3, 1.1, 'crate', 1.2), box(1.95, 0, 1.3, 1.6, .6, 'crate'), box(6.4, 1.6, 1.1, 7.4, 2.7, 'shelf'), box(-11.6, 3, 1.1, 8, 2.7, 'shelf'),
      box(-4.4, 5.2, 2.4, 1.3, 1.3, 'crate'), box(-3.1, 6.6, 1.3, 1.3, 2.4, 'crate'), box(-1.8, 6.6, 1.3, 1.3, 1.2, 'crate'), box(-.65, 6.6, 1, 1.3, .6, 'crate'),
      box(3, 9.6, 3.2, 1.2, 1.4, 'crate'), drum(9.4, 8.6, .55, 1.15, 'barrel'), drum(10.5, 9.2, .55, 1.15, 'barrel'), drum(-8, 10.6, .55, 1.15, 'barrel'), box(12.8, 12, 2.2, 2.2, 2.2, 'crate'), box(-13.6, 12.4, 1.3, 1.3, 1.3, 'crate'),
    ]), spots: [[-5, 14.4], [5, -14.4], [6, 14.4], [-6, -14.4]], flags: [[0, 14.2], [0, -14.2]] },
  };
  const IDS = Object.keys(L), get = id => Object.hasOwn(L, id) ? L[id] : L.hall;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), top = b => b.y + b.h;
  // which way to the middle of the hall, for whoever starts at a spot
  const facing = ([x, z]) => Math.atan2(-x, -z);

  // how far a point is from a box's side, and the way out: over what's
  // nearest. r: how wide the thing is
  function out(b, x, z, r) {
    if (b.r) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), m = b.r + r - d; return m > 0 ? { m, x: d ? dx / d : 1, z: d ? dz / d : 0 } : null; }
    const nx = clamp(x, b.x - b.w / 2, b.x + b.w / 2), nz = clamp(z, b.z - b.d / 2, b.z + b.d / 2), dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
    if (d >= r) return null; if (d > 1e-6) return { m: r - d, x: dx / d, z: dz / d };
    const ex = b.w / 2 - Math.abs(x - b.x), ez = b.d / 2 - Math.abs(z - b.z); return ex < ez ? { m: ex + r, x: Math.sign(x - b.x) || 1, z: 0 } : { m: ez + r, x: 0, z: Math.sign(z - b.z) || 1 };
  }
  // the highest thing under a point that isn't above its feet by more than up
  function floor(boxes, x, z, y, up = .05, r = .2) { let f = 0; for (const b of boxes) if (top(b) <= y + up && top(b) > f && out(b, x, z, r)) f = top(b); return f; }
  // A suit (or a robot) after it has moved: stands on what it's over, walks
  // up steps, stops at walls, bumps its head. step: the highest it walks up
  function solid(b, boxes, { r = .38, tall = 1.8, step = .45 } = {}, ev) {
    const was = b.y - b.vy / 120;   // where its feet were a step ago
    for (const q of boxes) {
      const t = top(q); if (b.y >= t - 1e-6 || b.y + tall <= q.y) continue; const o = out(q, b.x, b.z, r); if (!o) continue;
      // come down on it, or a step up from the ground
      if ((was >= t - .06 && b.vy <= 0) || (b.ground && t - b.y <= step && b.vy <= 0)) { if (!b.ground && ev) { if (b.vy < -9) ev.push('thud'); else if (b.vy < -1) ev.push('land'); } b.y = t; b.vy = 0; b.ground = true; continue; }
      if (b.y < q.y && b.vy > 0 && b.y + tall - q.y < .3) { b.y = q.y - tall; b.vy = 0; continue; }
      b.x += o.x * o.m; b.z += o.z * o.m; const v = b.vx * o.x + b.vz * o.z; if (v < 0) { b.vx -= o.x * v; b.vz -= o.z * v; }
    }
    // walked off the edge
    if (b.ground && b.y > 0) { const f = floor(boxes, b.x, b.z, b.y, .05, r * .7); if (f < b.y - .02) { if (b.y - f <= step) b.y = f; else b.ground = false; } }
  }
  // where a line from a to b first meets cover, 0 to 1, or null
  function cut(a, b, boxes, fat = 0) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; let best = null;
    for (const q of boxes) {
      let t0 = 0, t1 = 1; const slab = (p, d, lo, hi) => { if (Math.abs(d) < 1e-9) return p > lo && p < hi; let m = (lo - p) / d, n = (hi - p) / d; if (m > n) [m, n] = [n, m]; t0 = Math.max(t0, m); t1 = Math.min(t1, n); return t0 < t1; };
      if (!slab(a.y, dy, q.y - fat, top(q) + fat)) continue;
      if (q.r) { const px = a.x - q.x, pz = a.z - q.z, R = q.r + fat, A = dx * dx + dz * dz, B = px * dx + pz * dz, C = px * px + pz * pz - R * R; if (A < 1e-9) { if (C >= 0) continue; } else { const D = B * B - A * C; if (D <= 0) continue; const s = Math.sqrt(D); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); if (t0 >= t1) continue; } }
      else if (!slab(a.x, dx, q.x - q.w / 2 - fat, q.x + q.w / 2 + fat) || !slab(a.z, dz, q.z - q.d / 2 - fat, q.z + q.d / 2 + fat)) continue;
      if (best === null || t0 < best) best = t0;
    }
    return best;
  }
  // ---- finding the way round: the open ground as a grid, and how many
  // steps each square is from where they want to be, worked out again when
  // that square changes
  const N = 50, STEP = 34.8 / N, cell = v => clamp(Math.floor((v + 17.4) / STEP), 0, N - 1), mid = i => (i + .5) * STEP - 17.4, grids = new WeakMap();
  // (wide: a tank needs more room than a runner, so it has a map of its own)
  function steps(boxes, x, z, wide) {
    const both = grids.get(boxes) || {}; grids.set(boxes, both); let g = both[wide]; if (!g) { const open = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) open[j * N + i] = boxes.some(b => b.y < 1.7 && out(b, mid(i), mid(j), wide ? .95 : .62)) ? 0 : 1; both[wide] = g = { open, at: -1, far: null }; }
    const at = cell(z) * N + cell(x); if (g.at === at) return g.far; const far = new Int16Array(N * N).fill(-1), q = [at]; far[at] = 0;
    for (let h = 0; h < q.length; h++) { const c = q[h], i = c % N; for (const n of [i ? c - 1 : -1, i < N - 1 ? c + 1 : -1, c - N, c + N]) if (n >= 0 && n < N * N && far[n] < 0 && (g.open[n] || far[c] === 0)) { far[n] = far[c] + 1; q.push(n); } }
    g.at = at; g.far = far; return far;
  }
  // the next step of the way from a to b: a direction, or null
  function way(boxes, a, b, r = .5) {
    if (!boxes?.length) return null; const far = steps(boxes, b.x, b.z, r > .62 ? 1 : 0), ci = cell(a.x), cj = cell(a.z); let best = 1e9, to = null;
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) { if (i < 0 || j < 0 || i >= N || j >= N || far[j * N + i] < 0) continue; const x = mid(i), z = mid(j), d = Math.hypot(x - a.x, z - a.z); if (d < .15 || cut({ x: a.x, y: .6, z: a.z }, { x, y: .6, z }, boxes, .3) !== null && d > STEP) continue; const s = far[j * N + i] + d / STEP * .5; if (s < best) { best = s; to = { x: (x - a.x) / d, z: (z - a.z) / d }; } }
    return to;
  }
  const covered = (x, z, boxes, r = .5) => boxes.some(b => b.y < .1 && out(b, x, z, r));
  // a little map of it, seen from above, for picking one
  const TINT = { hall: '#4a515c', field: '#5f9446', yard: '#8f9462', store: '#6a6d70' }, INK = { stone: '#c9ccd0', crate: '#a97a45', plank: '#7e5a32', hay: '#e0c06a', barrel: '#5b8fd8', shelf: '#38546f' };
  const map = id => { const c = get(id), col = b => b.k === 'puff' ? Math.abs(b.z) < .1 ? '#f0c419' : b.z > 0 ? '#2f6fd1' : '#d33a2c' : INK[b.k] || '#999'; return `<svg viewBox="-18 -18 36 36" aria-hidden="true"><rect x="-18" y="-18" width="36" height="36" fill="${TINT[c.look]}"/>${c.look === 'hall' ? '<circle r="2.7" fill="none" stroke="#f0c419" stroke-width=".4"/>' : ''}${c.boxes.map(b => b.r ? `<circle cx="${b.x}" cy="${b.z}" r="${b.r}" fill="${col(b)}"/>` : `<rect x="${b.x - b.w / 2}" y="${b.z - b.d / 2}" width="${b.w}" height="${b.d}" fill="${col(b)}"/>`).join('')}</svg>`; };
  return { map, IDS, get, box, drum, out, floor, solid, cut, way, covered, facing, top };
})();
if (typeof module === 'object') module.exports = COURSES;
