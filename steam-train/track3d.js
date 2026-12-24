// Steam Line's rails in 3D, along the line line.js works out.
import * as T3 from 'three';
import { U, wx, wz } from './place3d.js';
import { real } from '../shared/stuff3d.js';

const V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), FINE = 5;
// what a square can't move over, and which have to stay straight
const roadAt = i => !!(G && G.rival && G.rival.roads && G.rival.roads[i]);
const solid = i => { const x = i % W, y = Math.floor(i / W); return !inMap(x, y) || !!OCC[i] || 'wsc'.includes(TER[i]) || !owned(i) || roadAt(i); };
function straight(i) {
  const m = maskAt(i); if (m !== 5 && m !== 10) return false;
  if (ADJ[i] || TER[i] === 'w' || roadAt(i) || G.sheds.includes(i)) return true;
  const u = tunnel(TER[i]); return conns(m).some(d => { const n = nb(i, d); return n >= 0 && maskAt(n) && tunnel(TER[n]) !== u; });
}

export function makeTrack(scene, land, q) {
  const root = new T3.Group(); scene.add(root); let line = LINE.make({ w: W, h: H, track: {} }), made = 0, laid = new Map(), redo = null;
  const steel = new T3.MeshStandardMaterial({ color: '#9aa0a8', metalness: .95, roughness: .3, side: T3.DoubleSide }), wood = real('wood', { color: 0x7d6a58 }, { foot: 0, vary: .25 }), stones = gravel(), stops = (() => { const m = new T3.InstancedMesh(new T3.BoxGeometry(.35, 1.1, 2.4).translate(0, .75, 0), new T3.MeshStandardMaterial({ color: '#c23a30', roughness: .6 }), 200); m.count = 0; m.castShadow = true; m.frustumCulled = false; root.add(m); return m; })(), box = new T3.BoxGeometry(.24, .16, 2.5);

  function plan(squares) {
    const old = line, was = laid.size && squares ? old.spread : null; line = LINE.make({ w: W, h: H, track: G ? G.track : {}, straight, solid, near: was && squares, was: old }); made++; land.line = line; api.line = line;
    // the patches to lay again: near what changed, or where the curve did
    redo = null; if (was) { redo = new Set(); const near = (i, r) => { for (const x of [tx(i) - r, tx(i), tx(i) + r]) for (const y of [ty(i) - r, ty(i), ty(i) + r]) redo.add(Math.floor(clamp(x, 0, W - 1) / 12) * 100 + Math.floor(clamp(y, 0, H - 1) / 12)); }; for (const i of squares) near(i, 6); for (const k in line.spread) if (line.spread[k] !== was[k]) near(+k, 5); }
    // metres from a spot to track, for keeping trees off it
    const pts = new Map(), of = i => { let l = pts.get(i); if (!l) { l = []; for (const c of line.ways(i)) for (const f of [0, .33, .66, 1]) l.push(line.at(c, f)); pts.set(i, l); } return l; };
    land.clear = (x, y) => { let b = 99; const X = Math.floor(x), Y = Math.floor(y); for (let v = Math.max(0, Y - 2); v <= Math.min(H - 1, Y + 2); v++) for (let u = Math.max(0, X - 2); u <= Math.min(W - 1, X + 2); u++) if (maskAt(v * W + u)) for (const p of of(v * W + u)) b = Math.min(b, Math.hypot(p[0] - x, p[1] - y) * U); return b; };
  }
  // the drawn line through a square, as points with a direction: [x, z, dx, dz].
  // The way it points comes from the points either side, but at the ends from
  // a hair inside, so it meets the next square facing the same way
  function run(c) {
    const plain = c.every(s => !s || s[2] === opp(s[1])), n = plain ? 1 : FINE, q = []; for (let k = 0; k <= n; k++) q.push(line.at(c, k / n));
    const first = line.at(c, .03), last = line.at(c, .97); return q.map(([x, y], k) => { const a = k === 0 ? q[0] : k === n ? last : q[k - 1], b = k === 0 ? first : k === n ? q[n] : q[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [wx(x), wz(y), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  }
  function build() {
    const again = k => !redo || redo.has(k); for (const [k, l] of laid) if (again(k)) { for (const m of l) { root.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); } laid.delete(k); } const ends = []; if (!G) { stops.count = 0; return; }
    // in patches of 12 squares, so the ones out of sight aren't drawn
    const patches = new Map(), keyOf = i => Math.floor(tx(i) / 12) * 100 + Math.floor(ty(i) / 12), patch = i => { const k = keyOf(i); if (!patches.has(k)) patches.set(k, { R: { p: [], n: [], u: [], i: [] }, Bd: { p: [], n: [], u: [], i: [] }, ties: [] }); return patches.get(k); };
    // a strip along a run: from, to are [across, up]
    const strip = (o, p, a, b, flat) => { const s = o.p.length / 3, nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1; p.forEach(([x, z, dx, dz], k) => { for (const [w, y] of [a, b]) { const X = x - dz * w, Z = z + dx * w; o.p.push(X, y, Z); o.n.push(-dz * nx / l, ny / l, dx * nx / l); o.u.push(X / 1.3, Z / 1.3 + (flat ? 0 : y / 1.3)); } if (k) { const j = s + k * 2; o.i.push(j - 2, j - 1, j, j - 1, j + 1, j); } }); };
    const seen = new Set();
    for (const k in G.track) for (const c of again(keyOf(+k)) || conns(maskAt(+k)).length === 1 ? line.ways(+k) : []) {
      const m = c[LINE.R]; if (!m || tunnel(TER[+k]) && !conns(maskAt(+k)).some(d => { const n = nb(+k, d); return n >= 0 && !tunnel(TER[n]); })) continue;
      let p = run(c); if (m[1] === m[2]) p = p.slice(0, 3).map((v, i, a) => i < 2 ? v : [...line.at(c, .5).map((n, j) => j ? wz(n) : wx(n)), a[1][2], a[1][3]]);
      if (m[1] === m[2]) ends.push(p.at(-1)); if (!again(keyOf(+k))) continue; const { R, Bd, ties } = patch(+k);
      const key = [0, p.length >> 1, p.length - 1].map(j => Math.round(p[j][0] * 20) + ',' + Math.round(p[j][1] * 20)).sort().join(); if (seen.has(key)) continue; seen.add(key);
      strip(Bd, p, [-1.75, -.2], [1.75, -.2], true); strip(Bd, p, [-2.6, -.8], [-1.75, -.2]); strip(Bd, p, [1.75, -.2], [2.6, -.8]);
      for (const s of [-.7175, .7175]) { strip(R, p, [s - .036, 0], [s + .036, 0]); strip(R, p, [s - .036, -.16], [s - .036, 0]); strip(R, p, [s + .036, 0], [s + .036, -.16]); }
      let l = 0; for (let j = 1; j < p.length; j++) l += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); const n = Math.max(1, Math.round(l / .68)); for (let j = 0; j < n; j++) { const f = (j + .5) / n * (p.length - 1), a = Math.floor(f), e = f - a, A = p[a], C = p[Math.min(p.length - 1, a + 1)]; ties.push([A[0] + (C[0] - A[0]) * e, A[1] + (C[1] - A[1]) * e, Math.atan2(-(A[3] + (C[3] - A[3]) * e), A[2] + (C[2] - A[2]) * e)]); }
    }
    const geo = o => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); return g; };
    for (const [k, { R, Bd, ties }] of patches) {
      const a = new T3.Mesh(geo(R), steel), b = new T3.Mesh(geo(Bd), stones), c = new T3.InstancedMesh(box, wood, ties.length); a.receiveShadow = b.receiveShadow = c.receiveShadow = true;
      ties.forEach(([x, z, r], i) => { O.position.set(x, -.22, z); O.rotation.set(0, r, 0); O.scale.setScalar(1); O.updateMatrix(); c.setMatrixAt(i, O.matrix); }); c.computeBoundingSphere(); root.add(a, b, c); laid.set(k, [a, b, c]);
    }
    stops.count = Math.min(200, ends.length); ends.slice(0, 200).forEach(([x, z, dx, dz], i) => { O.position.set(x + dx * .4, 0, z + dz * .4); O.rotation.set(0, Math.atan2(-dz, dx), 0); O.scale.setScalar(1); O.updateMatrix(); stops.setMatrixAt(i, O.matrix); }); stops.instanceMatrix.needsUpdate = true;
  }
  // ---------- Switches ----------
  // A yellow arrow on the ground the way each one is set, and a lever beside
  // it. From far off the arrow is drawn bigger, so it can be seen and tapped
  const arrowG = (() => { const s = new T3.Shape([[-1.5, -.32], [.2, -.32], [.2, -.95], [1.7, 0], [.2, .95], [.2, .32], [-1.5, .32]].map(p => new T3.Vector2(...p))); return new T3.ShapeGeometry(s).rotateX(-Math.PI / 2); })(), arrows = [0, 1].map(k => { const m = new T3.InstancedMesh(arrowG, new T3.MeshBasicMaterial({ color: k ? '#f2c230' : '#1d1a16', depthTest: true, polygonOffset: true, polygonOffsetFactor: -2 - k * 2, polygonOffsetUnits: -2 - k * 2 }), 400); m.frustumCulled = false; m.count = 0; root.add(m); return m; });
  const lever = new T3.InstancedMesh(new T3.CylinderGeometry(.06, .06, 1.7, 6).translate(0, .85, 0), new T3.MeshStandardMaterial({ color: '#b8302f', roughness: .5 }), 400); lever.frustumCulled = false; lever.castShadow = true; lever.count = 0; root.add(lever);
  const O = new T3.Object3D(), lean = new Map();
  function update(dt, dist) {
    let n = 0; const big = Math.max(1, Math.min(4, dist / 150));
    if (G) for (const k in G.track) {
      const i = +k, m = G.track[k]; if (m !== 7 && m !== 11 && m !== 13 && m !== 14 || n >= 400 || tunnel(TER[i])) continue; const c = conns(m), s = c.includes(G.sw[i]) ? G.sw[i] : c.find(d => !c.includes(opp(d))), to = Math.atan2(-DY[s], DX[s]); let r = lean.get(i); if (r == null) r = to; let d = to - r; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; r += d * (1 - Math.exp(-dt * 12)); lean.set(i, r);
      for (const j of [0, 1]) { O.position.set(wx(tx(i) + .5), .1 + j * .02, wz(ty(i) + .5)); O.rotation.set(0, r, 0); O.scale.setScalar(big * (j ? 1 : 1.22)); O.updateMatrix(); arrows[j].setMatrixAt(n, O.matrix); }
      const away = opp(c.find(d => !c.includes(opp(d)))); O.position.set(wx(tx(i) + .5 + DX[away] * .42), -.1, wz(ty(i) + .5 + DY[away] * .42)); O.rotation.set(0, r, -.5); O.scale.setScalar(Math.min(1.6, big)); O.updateMatrix(); lever.setMatrixAt(n, O.matrix); n++;
    }
    for (const m of [...arrows, lever]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }

  // ---------- Along a train's path ----------
  // The steps past a train's front: the one it's about to take, then the way
  // the switches are set. Looked at again now and then, as a switch may turn.
  function ahead(tr) {
    const last = tr.path[tr.path.length - 1], now = performance.now(); let a = tr.ahead3;
    if (a && a.last === last && a.line === line && now - a.at < 250) return a.steps;
    const steps = []; let s = last;
    for (let k = 0; k < LINE.R && s[1] !== s[2]; k++) { const n = nb(s[0], s[2]), e = opp(s[2]); if (n < 0 || !(maskAt(n) & (1 << e))) break; const x = k ? exitFrom(n, e) : (peekStep(tr) || [])[2]; s = [n, e, x == null ? e : x]; steps.push(s); }
    if (!a) { a = {}; Object.defineProperty(tr, 'ahead3', { value: a, configurable: true }); }   // not saved with the train
    a.last = last; a.line = line; a.at = now; a.steps = steps; const key = made + steps.join('|'); if (key !== a.key || a.of !== last) { a.key = key; a.of = last; a.long = []; } return steps;
  }
  // how many squares back from the front `px` map pixels of drawn track is.
  // A square's drawn length is spread evenly along it, near enough
  function backBy(tr, px) {
    const steps = ahead(tr), a = tr.ahead3, P = tr.path; let left = px / T, d = 0, f = P[P.length - 1][1] === P[P.length - 1][2] ? Math.min(tr.p, .5) : tr.p;
    for (let j = 0; j < P.length; j++, f = 1) { const l = a.long[j] ?? (a.long[j] = line.length(line.context(P, P.length - 1 - j, steps))), part = l * f; if (left <= part) return d + (tr.p - f) * (j ? 0 : 1) + left / Math.max(l, .05); left -= part; d += j ? f : tr.p; }
    return d + left;
  }
  // where on the ground the path is, `px` behind the front: [x, z]
  function spot(tr, px) { const P = tr.path, d = Math.max(0, P.length - 1 + tr.p - backBy(tr, px)), k = Math.min(P.length - 1, Math.floor(d)), [x, y] = line.at(line.context(P, k, ahead(tr)), d - k); return [wx(x), wz(y), P[k][0]]; }
  const api = { root, line, plan, build, update, backBy, spot, ahead };
  return api;
}
function gravel() {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, n = 512, mk = f => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, n, n); return [c, g]; }, [a, g] = mk('#4c4a47'), [b, h] = mk('#333');
  for (let i = 0; i < 4200; i++) { const x = rnd() * n, y = rnd() * n, r = 4 + rnd() * 7, t = rnd() * 6.3, e = .6 + rnd() * .4, v = 95 + rnd() * 95, w = rnd() * 14, up = 120 + i / 4200 * 120 | 0; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox < -12 || x + ox > n + 12 || y + oy < -12 || y + oy > n + 12) continue; for (const [k, c] of [[g, `rgb(${v + w},${v + w * .6},${v})`], [h, `rgb(${up},${up},${up})`]]) { k.fillStyle = c; k.beginPath(); for (let j = 0; j < 6; j++) { const q = t + j / 6 * 6.283, d = r * (.8 + ((i * 7 + j * 13) % 10) / 25); k.lineTo(x + ox + Math.cos(q) * d, y + oy + Math.sin(q) * d * e); } k.fill(); } } }
  const tex = c => { const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; }, m = tex(a); m.colorSpace = T3.SRGBColorSpace; return new T3.MeshStandardMaterial({ map: m, bumpMap: tex(b), bumpScale: 3, roughness: .95, side: T3.DoubleSide });
}
