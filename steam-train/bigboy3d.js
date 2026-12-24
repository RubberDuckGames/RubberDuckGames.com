// BIG BOY in 3D: the oldest kid tester's drawing, built at its own
// measurements (23 Dec, #67). He drew it from above, so the tops are his: the
// nose, the big ring, the yellow domes, the ribbed roof, the coal box, the
// lines on the cars. tests/steam-train/trains.html lays his drawing over the
// model to check. The sides are our guess until he says.
//
// Numbers in X() and Z() are dots on his drawing, nose up, 102 across with
// the middle at 50.5. A dot is K metres. In the model x runs forward, z to
// the right and y up from the top of the rails.
import * as T from 'three';
import { bag, metal } from '../shared/metal3d.js';

export const K = .034;
const TAU = Math.PI * 2, Q = Math.PI / 2, X = y => (300 - y) * K, Z = x => (x - 50.5) * K, LX = [0, 0, Q], LZ = [Q, 0, 0], FLAT = [-Q, 0, 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
// his colours. They chip a little; the grey comes out his grey in the sun
export const PAINT = { K: ['#0e0f11', .3, .3, .1], G: ['#8b8d90', .3, .4, .25], Y: ['#f2bf22', .35, .22, .12], W: ['#d6d6d6', .1, .45, .3], R: ['#e94e3d', .1, .5, .6], B: ['#2860f0', .1, .5, .6], N: ['#5a3200', 0, .8, .1], X: ['#7f5f00', 0, .75, .1], g: ['#ffd98a', 0, .2, 0] };
export const MET = metal({ grime: .9 });
// his cars: how long, and where he drew the black lines
const CARS = { brown: [240, []], red: [240, [19, 31.5, 47.5, 59.5, 75.5, 91.5, 103.5, 118.5, 130.5, 143.5, 157, 170.5, 180, 192.5, 205.5, 217.5]], blue: [194, [19.5, 31.5, 48.5, 60.5, 76, 91.5, 104.5, 118.5, 131.5, 144.5, 158, 171.5, 180]] };
export const CAR_LONG = Object.fromEntries(Object.entries(CARS).map(([k, [l]]) => [k, l * K]));

// Every BIG BOY is the same, so the pieces are worked out once: the second
// time round a stand-in is handed out that does no work, and mesh() gives
// back the shape made the first time.
let kept = [], n = 0, ghost = null; const nothing = new Proxy(function () { }, { get: () => nothing, apply: () => nothing });
const B = seed => ghost ? nothing : bag('#000', seed, PAINT);
const mesh = b => { const g = ghost ? kept[n] : b.done(); if (!ghost) kept[n] = g; n++; const m = new T.Mesh(g, MET); m.castShadow = m.receiveShadow = true; return m; };
const made = {}; function once(key, fn) { const was = [kept, n, ghost]; if (made[key]) { kept = made[key]; ghost = true; } else { kept = []; ghost = null; } n = 0; const r = fn(); made[key] = kept; [kept, n, ghost] = was; return r; }
const oblong = (w, h, r, n = 7) => { const l = []; for (const [cx, cy, a] of [[w - r, h - r, 0], [-w + r, h - r, 1], [-w + r, -h + r, 2], [w - r, -h + r, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Q; l.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return l; };
let heap = null; function coal() { if (heap) { const m = heap.clone(); return m; } let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, O = new T.Object3D(), n = 260, m = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 0), new T.MeshStandardMaterial({ color: '#17181b', roughness: .45, metalness: .25, flatShading: true }), n); for (let k = 0; k < n; k++) { const x = (rnd() * 2 - 1) * 62 * K, z = (rnd() * 2 - 1) * 23 * K; O.position.set((698 - 716.5) * K + x, 3.48 + .34 * (1 - (x / 2.2) ** 2) * (1 - (z / .9) ** 2) + rnd() * .08, z); O.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); O.scale.setScalar(.6 + rnd() * .8); O.updateMatrix(); m.setMatrixAt(k, O.matrix); } m.castShadow = m.receiveShadow = true; heap = m; return m.clone(); }

const wheelset = (r, big) => { const b = B(3); for (const s of [-1, 1]) { const z = s * .77; b.turn('s', [[r - .07, -.07], [r + .004, -.07], [r + .004, .045], [r + .035, .05], [r + .035, .075], [r - .07, .075], [r - .07, -.07]], [0, 0, z], [s > 0 ? -Q : Q, 0, 0], 36); b.turn('K', [[r - .16, -.05], [r - .06, -.05], [r - .06, .05], [r - .16, .05], [r - .16, -.05]], [0, 0, z], LZ, 32); b.cyl('K', r * .25, .2, [0, 0, z], LZ); const n = big ? 14 : 9; for (let i = 0; i < n; i++) { const a = i / n * TAU; b.rod('K', big ? .032 : .024, [Math.cos(a) * r * .2, Math.sin(a) * r * .2, z], [Math.cos(a) * (r - .1), Math.sin(a) * (r - .1), z], 6); }
    if (big) { const ph = s > 0 ? Q : 0, c = []; for (let i = 0; i <= 8; i++) { const t = ph + Math.PI - .62 + i / 8 * 1.24; c.push([Math.cos(t) * (r - .1), Math.sin(t) * (r - .1)]); } b.slab('K', [...c, ...[...c].reverse().map(([x, y]) => [x * .62, y * .62])], .12, [0, 0, z], [0, 0, 0]); b.cyl('s', .085, .3, [Math.cos(ph) * r * .45, Math.sin(ph) * r * .45, z + s * .13], LZ); } } b.cyl('k', .09, 1.6, [0, 0, 0], LZ); return mesh(b); };
const axle = (g, x, r, big, spin) => { const w = wheelset(r, big); w.position.set(x, r, 0); g.add(w); spin.push([w, r]); return w; };
const bogie = (g, x, spin) => { for (const e of [-1, 1]) axle(g, x + e * .85, .43, false, spin); const b = B(30); for (const s of [-1, 1]) { b.box('K', 2.3, .22, .1, [x, .62, s * .95]); for (const e of [-1, 1]) { b.cyl('k', .13, .16, [x + e * .85, .43, s * .97], LZ); b.box('K', .3, .4, .12, [x + e * .85, .5, s * .95]); } for (const e of [-.18, 0, .18]) b.cyl('s', .06, .3, [x + e, .55, s * .97]); } b.box('K', .4, .24, 1.9, [x, .75, 0]); return mesh(b); };

// a whole engine and tender: { engine, sets, tender, turn(metres) }
export function bigBoy() { return once('boy', () => {
const spin = [];   // [wheels, radius]


const dome = (r, h) => { const g = new T.SphereGeometry(1, 40, 14, 0, TAU, 0, Q); g.scale(r, h, r); const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) { const x = p.getX(i) / r / r, y = p.getY(i) / h / h, z = p.getZ(i) / r / r, l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return g; };
const engine = new T.Group();
{
  const b = B(1), CY = 2.62, R = .95;
  // boiler: black, with bands
  b.turn('K', [[0, X(405)], [R, X(405)], [R, X(150)], [R - .05, X(150) + .01], [R - .05, X(72)], [R - .13, X(64)], [0, X(64)]].map(([r, x]) => [r, x]), [0, CY, 0], [0, 0, -Q], 44);
  for (const y of [150, 194, 234, 280, 360, 398]) b.turn('k', [[R, -.035], [R + .014, -.03], [R + .014, .03], [R, .035]], [X(y), CY, 0], [0, 0, -Q], 44);
  // smokebox door, its ring of bolts, headlamp and number plate
  b.turn('K', [[.8, 0], [.8, .05], [.62, .1], [.3, .16], [0, .17]], [X(64), CY, 0], [0, 0, -Q], 32); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.bolt([X(64) + .01, CY + Math.cos(a) * .72, Math.sin(a) * .72], LX, .03); }
  b.turn('G', [[.02, -.3], [.2, -.3], [.25, -.05], [.25, .06], [.21, .06], [.21, 0]], [X(60) + .1, CY + .42, 0], [0, 0, -Q], 28); b.cyl('g', .205, .02, [X(60) + .13, CY + .42, 0], LX);
  // running boards with his white lines, 22 and 78 across
  for (const s of [-1, 1]) { b.box('K', X(66) - X(405), .07, .34, [(X(66) + X(405)) / 2, 2.02, s * 1.06], [0, 0, 0], .01); b.box('W', X(70) - X(404), .02, .07, [(X(70) + X(404)) / 2, 2.07, s * .985], [0, 0, 0], .005, .004); b.box('W', X(66) - X(405), .1, .02, [(X(66) + X(405)) / 2, 2.02, s * 1.235], [0, 0, 0], .005, .004);
    b.rod('s', .022, [X(80), 3.02, s * 1.0], [X(402), 3.02, s * 1.0], 8); for (const y of [90, 140, 200, 260, 320, 380]) b.rod('s', .018, [X(y), 2.95, s * .86], [X(y), 3.02, s * 1.0], 6); b.cable(.045, [[X(110), 2.2, s * .97], [X(180), 2.25, s * 1.0], [X(300), 2.22, s * 1.0], [X(402), 2.35, s * .98]], 'u'); }
  // the grey boxes down the sides
  for (const [x0, x1, l] of [[10, 15, [[142, 173], [204, 234], [259, 290], [323, 354]]], [86, 92, [[144, 175], [205, 235], [259, 290], [320, 350]]]]) for (const [a, c] of l) { const s = x0 < 50 ? -1 : 1; b.box('G', (c - a) * K, .42, .3, [X((a + c) / 2), 1.8, s * 1.28], [0, 0, 0], .04); for (const e of [-1, 1]) b.bolt([X((a + c) / 2) + e * .38, 1.9, s * 1.435], LZ, .022); }
  // chimney: his big grey ring at 97, 27 out and 18 in
  b.turn('K', [[.72, -.35], [.62, -.05], [.55, .3], [.6, .75], [.84, 1.02]], [X(97), CY + .72, 0], [0, 0, 0], 40); b.turn('G', [[.83, 0], [27 * K, .06], [27 * K, .2], [24 * K, .24], [18 * K, .24], [18 * K, 0]], [X(97), CY + 1.72, 0], [0, 0, 0], 44); b.cyl('r', 18.2 * K, .03, [X(97), CY + 1.68, 0]);
  // three yellow domes, grey at the rim
  for (const y of [175, 214, 254]) { b.turn('G', [[.5, 0], [17.5 * K, .34], [17.5 * K, .6], [16 * K, .66]], [X(y), CY + .72, 0], [0, 0, 0], 36); b.put('Y', dome(15.6 * K, .5), [X(y), CY + 1.37, 0]); }
  // the oval with a yellow middle
  b.slab('G', Array.from({ length: 80 }, (_, i) => [Math.cos(i / 80 * TAU) * 26 * K, Math.sin(i / 80 * TAU) * 20 * K]), .75, [X(328), CY + 1.0, 0], FLAT, .06); b.cyl('K', 15 * K, .1, [X(328), CY + 1.4, 0]); b.put('Y', dome(12.6 * K, .36), [X(328), CY + 1.44, 0]);
  // two little yellow valves and a whistle
  for (const x of [42, 59]) { b.cyl('Y', 7.6 * K, .36, [X(394), CY + 1.0, Z(x)]); b.put('Y', dome(7.6 * K, .2), [X(394), CY + 1.17, Z(x)]); } b.cyl('u', .05, .4, [X(372), CY + 1.12, .3]); b.cyl('u', .08, .16, [X(372), CY + 1.36, .3]);
  // the nose: grey slats, black between
  const tip = X(5), back = X(64), half = 33.5 * K; for (let i = -4; i <= 4; i++) { const z = i / 4 * half * .94, f = tip - Math.abs(z) / half * (tip - back) - .04, p = []; for (let j = 0; j <= 8; j++) { const t = j / 8; p.push([mix(f, back - .02, t), .24 + Math.pow(t, 1.5) * 1.55]); } p.push([back - .02, .24]); b.slab('G', p, half * .94 / 4 - .035, [0, 0, z], [0, 0, 0], .012); if (Math.abs(i) < 4) b.slab('K', p.map(([x, y]) => [x - .04, y - .03]), .16, [0, 0, z + half * .94 / 8], [0, 0, 0], .005); }
  b.put('K', new T.CylinderGeometry(.03, half, tip - back - .06, 3, 1).rotateY(Q).rotateZ(-Q).scale(1, .8, 1), [(tip + back) / 2 - .04, .72, 0]); b.slab('K', [[back, -half], [tip - .1, 0], [back, half]], .1, [0, .24, 0], FLAT, .02); b.box('K', .25, .5, 2.5, [back - .1, 1.6, 0]);
  // cab: ribbed roof at his size, corners rounded, walls and windows
  const cx = X(503.5), hl = 98.5 * K, hw = 46 * K; b.slab('G', oblong(hl, hw, 18 * K), .14, [cx, 4.2, 0], FLAT, .04); b.slab('G', oblong(hl - .12, hw - .16, 16 * K), .1, [cx, 4.3, 0], FLAT, .04); for (const x of [19, 27, 35, 43, 51, 59, 67, 75, 83]) b.box('b', hl * 2 - (x < 24 || x > 78 ? .75 : .4), .035, .05, [cx, 4.36, Z(x)], [0, 0, 0], .008, .006);
  for (const s of [-1, 1]) { b.box('G', hl * 2 - .5, 1.35, .08, [cx, 2.1, s * (hw - .12)]); b.box('G', hl * 2 - .5, .3, .08, [cx, 4.02, s * (hw - .12)]); const n = 5, w = (hl * 2 - .5) / n; for (let i = 0; i <= n; i++) b.box('G', .22, 1.2, .08, [cx - hl + .25 + clamp(i * w, .1, hl * 2 - .6), 3.32, s * (hw - .12)]); b.box('Y', hl * 2 - .5, .05, .02, [cx, 2.66, s * (hw - .07)], [0, 0, 0], .005, .004); b.box('K', hl * 2 - .5, .12, .1, [cx, 1.42, s * (hw - .12)]); for (let i = 0; i < 24; i++) b.bolt([cx - hl + .4 + i / 23 * (hl * 2 - .8), 2.5, s * (hw - .07)], LZ, .017); }
  for (const e of [-1, 1]) { b.box('G', .08, 1.6, hw * 2 - .3, [cx + e * (hl - .28), 2.2, 0]); for (const z of [-1.2, 1.2]) b.box('G', .08, 1.3, .4, [cx + e * (hl - .28), 3.5, z]); b.box('G', .08, .3, hw * 2 - .3, [cx + e * (hl - .28), 4.02, 0]); } b.box('K', hl * 2 - .4, .1, hw * 2 - .3, [cx, 1.45, 0]);
  // firebox end inside the cab
  b.cyl('K', .85, .5, [X(424), CY, 0], LX); b.cyl('g', .2, .06, [X(432) - .02, 2.25, 0], LX); for (const [y, z, r] of [[3.1, .3, .11], [3.12, -.25, .14], [2.85, .5, .08], [2.8, -.52, .08]]) { b.cyl('Y', r, .05, [X(432), y, z], LX); b.cyl('w', r * .82, .06, [X(432) - .005, y, z], LX); }
  b.box('K', X(80) - X(600), .3, .9, [(X(80) + X(600)) / 2, 1.28, 0]); engine.add(mesh(b));
  const glass = new T.Mesh(new T.BoxGeometry(hl * 2 - .6, 1.1, .02), new T.MeshStandardMaterial({ color: '#1d2a33', metalness: .6, roughness: .08, transparent: true, opacity: .45 })); for (const s of [-1, 1]) { const m = glass.clone(); m.position.set(cx, 3.3, s * (hw - .13)); engine.add(m); }
}
// running gear: two sets of eight, each turning on its own under the boiler
const sets = [[98, [150, 200, 250, 300], [[84, .42], [116, .42]]], [336, [372, 422, 472, 522], [[560, .45], [592, .45]]]].map(([cyl, drv, small], n) => {
  const g = new T.Group(), mid = X((drv[0] + drv[3]) / 2), r = .76, c = r * .45, L = 2.25; g.userData.mid = mid; for (const y of drv) axle(g, X(y) - mid, r, true, spin); if (n === 0) for (const [y, sr] of small) axle(g, X(y) - mid, sr, false, spin);
  const b = B(5 + n); b.box('K', (drv[3] - drv[0]) * K + 1.9, .28, .7, [0, 1.0, 0]); const a = (n ? .72 : 47 * K), x = X(cyl) - mid; for (const s of [-1, 1]) { b.cyl('G', .4, a, [x, 1.0, s * 1.22], LX, .4, 30); for (const e of [-1, 1]) { b.cyl('K', .43, .07, [x + e * a / 2, 1.0, s * 1.22], LX, .43, 30); for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; b.bolt([x + e * (a / 2 + .04), 1.0 + Math.cos(t) * .35, s * 1.22 + Math.sin(t) * .35], LX, .025); } } b.box('G', a * .9, .34, .4, [x, 1.5, s * 1.2]); b.box('s', 1.5, .06, .1, [X(drv[0]) - mid + .15, 1.2, s * 1.22]); b.box('K', a * .7, .3, 2.3, [x, 1.0, 0]); }
  g.add(mesh(b));
  const rods = [-1, 1].map(s => { const cb = B(9), w = 150 * K; cb.box('s', w, .15, .05, [0, 0, 0], [0, 0, 0], .02); for (let i = 0; i < 4; i++) cb.cyl('s', .15, .08, [w / 2 - i * 50 * K, 0, 0], LZ); const cr = mesh(cb), mb = B(11); mb.slab('s', [[0, -.11], [L, -.07], [L, .07], [0, .11]], .06, [0, 0, 0], [0, 0, 0]); mb.cyl('s', .17, .1, [0, 0, 0], LZ); const mr = mesh(mb), pb = B(12); pb.box('k', .34, .3, .16, [0, 0, 0]); pb.rod('s', .045, [0, 0, 0], [1.5, 0, 0]); const pr = mesh(pb); g.add(cr, mr, pr); return s2 => { const t = -s2 / r + (s > 0 ? Q : 0), px = Math.cos(t) * c, py = Math.sin(t) * c; cr.position.set(px, r + py, s * 1.0); const bx = X(drv[1]) - mid + px, dy = 1.0 - (r + py), dx = Math.sqrt(L * L - dy * dy); mr.position.set(bx, r + py, s * 1.1); mr.rotation.z = Math.atan2(dy, dx); pr.position.set(bx + dx, 1.0, s * 1.22); }; });
  g.userData.move = d => rods.forEach(f => f(d)); return g;
});
const rear = new T.Group(); rear.userData.mid = X(576); for (const y of [560, 592]) axle(rear, X(y) - X(576), .45, false, spin); { const b = B(21); b.box('K', 1.7, .3, 1.1, [0, .75, 0]); rear.add(mesh(b)); } sets.push(rear);

const tender = new T.Group();
{ // his: 11 to 91 across, 602 to 794 along
  const b = B(40), h = 192 * K / 2, w = 40 * K, U = y => (698 - y) * K; b.box('K', h * 2 - .1, 2.2, w * 2, [0, 2.2, 0], [0, 0, 0], .05); b.box('K', h * 2, .3, w * 2 - .3, [0, 1.05, 0]);
  b.box('G', 20 * K, .3, 57 * K, [U(620), 3.42, 0]); const o = oblong(73.5 * K, 34.5 * K, 14 * K), i = oblong(63.5 * K, 24 * K, 10 * K); const s = new T.Shape(o.map(p => new T.Vector2(...p))); s.holes.push(new T.Path(i.map(p => new T.Vector2(...p)))); b.put('G', new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }), [U(716.5), 3.25, 0], FLAT, () => .2);
  for (const e of [-1, 1]) { b.box('G', h * 2 - .1, .07, .02, [0, 3.12, e * (w + .005)], [0, 0, 0], .005, .004); b.box('G', h * 2 - .1, .07, .02, [0, 1.35, e * (w + .005)], [0, 0, 0], .005, .004); for (let k = 0; k < 9; k++) for (const y of [1.6, 2.0, 2.4, 2.8]) b.bolt([-h + .3 + k * (h * 2 - .6) / 8, y, e * w], LZ, .02, 'k'); } b.box('k', .5, .2, .24, [h + .1, .95, 0]); b.box('k', .5, .2, .24, [-h - .1, .95, 0]); tender.add(mesh(b), bogie(tender, 1.9, spin), bogie(tender, -1.9, spin));
  tender.add(coal()); }
return { engine, sets, tender, turn(d) { for (const [w, r] of spin) w.rotation.z = -d / r; for (const g of sets) g.userData.move?.(d); } };
}); }
// one of his cars: { body, turn }
export function hisCar(kind) { return once(kind, () => { const spin = [], body = car(kind); return { body, turn(d) { for (const [w, r] of spin) w.rotation.z = -d / r; } };
function car(kind) {
  const g = new T.Group(), [long, lines] = CARS[kind], h = long * K / 2, w = 40 * K; g.userData.half = h;
  { const b = B(50); b.box('k', h * 2 - .2, .26, w * 2 - .3, [0, 1.05, 0]); for (const e of [-1, 1]) { b.box('k', .5, .2, .24, [e * (h + .12), .95, 0]); b.box('k', .1, .3, w * 1.7, [e * h, 1.1, 0]); }
    if (kind === 'brown') { // planks, a brace corner to corner, grey ends
      const e0 = h - 8 * K; b.box('N', e0 * 2, 2.5, w * 2 - .06, [0, 2.45, 0], [0, 0, 0], .02); for (const s of [-1, 1]) { b.box('G', 8.5 * K, 2.62, w * 2, [s * (h - 4 * K), 2.45, 0]); for (let i = 0; i < 12; i++) b.box('b', e0 * 2, .018, .01, [0, 1.35 + i * .2, s * (w - .025)], [0, 0, 0], .002, .002); const a = Math.atan2(2.36, e0 * 2), l = Math.hypot(2.36, e0 * 2) - .1; for (const t of [-1, 1]) b.box('X', l, .13, .06, [0, 2.45, s * (w - .01 + (t > 0 ? .012 : 0))], [0, 0, t * a]); for (const y of [1.26, 3.64]) b.box('X', e0 * 2, .12, .07, [0, y, s * (w - .01)]); }
      const a = Math.atan2(w * 2 - .3, e0 * 2), l = Math.hypot(w * 2 - .3, e0 * 2); for (const t of [-1, 1]) b.box('X', l, .06, .1, [0, 3.73 + t * .006, 0], [0, t * a, 0], .01, .008); for (const s of [-1, 1]) b.box('X', e0 * 2, .06, .09, [0, 3.72, s * (w - .08)], [0, 0, 0], .01, .008);
    } else { const c = kind === 'red' ? 'R' : 'B'; b.box(c, h * 2, 2.6, w * 2 - .08, [0, 2.48, 0], [0, 0, 0], .03); for (const y of lines) { const x = h - y * K; b.box('b', .11, .05, w * 2, [x, 3.79, 0], [0, 0, 0], .01, .008); for (const s of [-1, 1]) b.box('b', .11, 2.5, .05, [x, 2.48, s * (w - .03)], [0, 0, 0], .01, .008); } for (const s of [-1, 1]) for (const y of [1.2, 3.74]) b.box(c, h * 2, .13, .1, [0, y, s * (w - .02)]); for (const e of [-1, 1]) for (const z of [-.7, -.25, .25, .7]) b.rod('s', .025, [e * (h + .04), 1.3, z], [e * (h + .04), 3.6, z], 6); }
    g.add(mesh(b)); }
  g.add(bogie(g, h - 1.5, spin), bogie(g, 1.5 - h, spin)); return g;
}
}); }

// ---------- From far off ----------
// The same outline and colours in a few hundred triangles, one shape each,
// so every one on the map can be drawn at once
const box = (b, m, w, h, d, at, rot) => b.put(m, new T.BoxGeometry(w, h, d), at, rot), tube = (b, m, r, h, at, rot, r2 = r, n = 10) => b.put(m, new T.CylinderGeometry(r2, r, h, n), at, rot);
const cap = (b, m, r, h, at, n = 8) => { const g = new T.SphereGeometry(1, n, 3, 0, TAU, 0, Q); g.scale(r, h, r); b.put(m, g, at); };
const wheels = (b, x0, x1, r, n) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) tube(b, 'k', r, .12, [mix(x0, x1, n > 1 ? i / (n - 1) : .5), r, s * .78], LZ, r, 8); };
export const LIGHT = {
  boy() { const b = bag('#000', 1, PAINT), CY = 2.62; tube(b, 'K', .95, X(64) - X(405), [(X(64) + X(405)) / 2, CY, 0], LX, .95, 12); box(b, 'K', X(66) - X(405), .5, 2.46, [(X(66) + X(405)) / 2, 1.8, 0]); for (const s of [-1, 1]) { box(b, 'W', X(66) - X(405), .06, .09, [(X(66) + X(405)) / 2, 2.07, s * 1.0]); box(b, 'G', 1.6, .9, .5, [X(98), 1.0, s * 1.3]); for (const y of [158, 219, 275, 337]) box(b, 'G', 31 * K, .42, .3, [X(y), 1.8, s * 1.28]); }
    tube(b, 'K', .6, 1.1, [X(97), CY + 1.2, 0], undefined, .84); tube(b, 'G', .92, .24, [X(97), CY + 1.84, 0], undefined, .92, 14); tube(b, 'r', .6, .03, [X(97), CY + 1.97, 0], undefined, .6, 12); for (const y of [175, 214, 254]) { tube(b, 'G', .58, .5, [X(y), CY + 1.12, 0]); cap(b, 'Y', .54, .5, [X(y), CY + 1.37, 0]); } tube(b, 'G', .78, .7, [X(328), CY + 1.0, 0]); cap(b, 'Y', .43, .4, [X(328), CY + 1.35, 0]); for (const x of [42, 59]) cap(b, 'Y', .27, .5, [X(394), CY + .8, Z(x)], 6);
    b.put('G', new T.CylinderGeometry(.05, 1.16, 2.0, 3, 1).rotateY(Q).rotateZ(-Q).scale(1, .9, 1), [X(35), 1.0, 0]); const cx = X(503.5), hl = 98.5 * K, hw = 46 * K; box(b, 'G', hl * 2, .22, hw * 2 - .3, [cx, 4.25, 0]); box(b, 'G', hl * 2 - 1, .22, hw * 2, [cx, 4.24, 0]); for (const x of [27, 43, 59, 75]) box(b, 'b', hl * 2 - .4, .03, .06, [cx, 4.38, Z(x)]); box(b, 'G', hl * 2 - .5, 1.45, hw * 2 - .3, [cx, 2.15, 0]); box(b, 'b', hl * 2 - .7, 1.3, hw * 2 - .5, [cx, 3.5, 0]); for (let i = 0; i < 6; i++) box(b, 'G', .22, 1.3, hw * 2 - .28, [cx - hl + .4 + i * (hl * 2 - .8) / 5, 3.5, 0]);
    wheels(b, X(150), X(300), .76, 4); wheels(b, X(372), X(522), .76, 4); wheels(b, X(84), X(116), .42, 2); wheels(b, X(560), X(592), .45, 2); for (const s of [-1, 1]) for (const y of [225, 447]) box(b, 's', 150 * K, .14, .05, [X(y), .7, s * 1.0]); return b.done(); },
  boyTender() { const b = bag('#000', 1, PAINT), h = 96 * K, w = 40 * K; box(b, 'K', h * 2 - .1, 2.3, w * 2, [0, 2.2, 0]); box(b, 'G', 20 * K, .3, 57 * K, [(698 - 620) * K, 3.42, 0]); for (const s of [-1, 1]) { box(b, 'G', 147 * K, .55, 10 * K, [(698 - 716.5) * K, 3.5, s * 29.5 * K]); box(b, 'G', 10 * K, .55, 60 * K, [(698 - 716.5 + s * 68) * K, 3.5, 0]); } box(b, 'r', 126 * K, .5, 48 * K, [(698 - 716.5) * K, 3.42, 0]); wheels(b, 1.05, 2.75, .43, 2); wheels(b, -2.75, -1.05, .43, 2); return b.done(); },
  car(kind) { const [long, lines] = CARS[kind], b = bag('#000', 1, PAINT), h = long * K / 2, w = 40 * K, c = { brown: 'N', red: 'R', blue: 'B' }[kind]; box(b, c, h * 2, 2.6, w * 2 - .06, [0, 2.48, 0]); if (kind === 'brown') { for (const s of [-1, 1]) box(b, 'G', .28, 2.64, w * 2, [s * (h - .13), 2.48, 0]); const l = Math.hypot(w * 2, h * 2 - .5), a = Math.atan2(w * 2 - .2, h * 2 - .5); for (const t of [-1, 1]) { box(b, 'X', l - .2, .05, .12, [0, 3.81, 0], [0, t * a, 0]); for (const s of [-1, 1]) box(b, 'X', l - .2, .13, .05, [0, 2.48, s * w], [0, 0, t * a]); } } else for (const y of lines) box(b, 'b', .11, 2.62, w * 2, [h - y * K, 2.5, 0]); wheels(b, h - 2.35, h - .65, .43, 2); wheels(b, .65 - h, 2.35 - h, .43, 2); return b.done(); },
  // everything not built yet: a plain engine of its own length and colours
  plain(long, boiler, cab, nose, open) { const b = bag('#000', 1, { ...PAINT, A: [boiler, .25, .4, .2], C: [cab, .1, .5, .2], D: [nose, .3, .4, .2] }), h = long / 2, c = Math.min(2.6, long * .32); if (open) { box(b, 'C', long, .3, 2.4, [0, 1.3, 0]); for (const s of [-1, 1]) { box(b, 'A', long, .12, .12, [0, 2.4, s * 1.1]); for (const x of [-h + .2, 0, h - .2]) box(b, 'A', .12, 1.2, .12, [x, 1.9, s * 1.1]); box(b, 'D', 1.7, .8, .55, [s * .3 + .4, 2.4, s * .5]); box(b, 'D', .5, .9, .4, [s * .3 + 1.5, 3.0, s * .5]); } } else { tube(b, 'A', .85, long - c, [c / 2, 2.35, 0], LX, .85, 12); box(b, 'K', long, .4, 2.2, [0, 1.35, 0]); box(b, 'C', c, 2.1, 2.5, [-h + c / 2, 2.6, 0]); box(b, 'K', c + .4, .15, 2.8, [-h + c / 2, 3.72, 0]); tube(b, 'K', .26, 1.1, [h - .9, 3.6, 0], undefined, .42); cap(b, 'Y', .4, .5, [h - .9 - (long - c) * .4, 3.1, 0]); b.put('D', new T.CylinderGeometry(.05, 1.0, .9, 3, 1).rotateY(Q).rotateZ(-Q), [h + .2, .9, 0]); } wheels(b, -h + .7, h - .9, .6, Math.max(2, Math.round(long / 2))); return b.done(); },
  tender(long, col) { const b = bag('#000', 1, { ...PAINT, A: [col, .2, .45, .2] }); box(b, 'A', long, 1.7, 2.4, [0, 1.95, 0]); box(b, 'r', long * .7, .3, 1.7, [0, 2.85, 0]); wheels(b, -long * .32, long * .32, .43, 2); return b.done(); },
  wagon(long) { const b = bag('#000', 1, PAINT); box(b, 'k', long, .2, 2.4, [0, 1.05, 0]); for (const s of [-1, 1]) { box(b, 'N', long, 1.1, .12, [0, 1.65, s * 1.16]); box(b, 'N', .12, 1.1, 2.4, [s * (long / 2 - .06), 1.65, 0]); } wheels(b, -long * .3, long * .3, .43, 2); return b.done(); },
  load(long, wide) { const b = bag('#fff', 1, { V: ['#ffffff', 0, .9, 0] }); b.put('V', new T.BoxGeometry(long, .5, wide, 3, 1, 1), [0, 0, 0]); return b.done(); },
};
