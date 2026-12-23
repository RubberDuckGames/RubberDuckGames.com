// Armor Lab's courses in 3D (courses.js has where everything is). Each look
// is the ground, the sky or the walls round it, and what its cover is made
// of. Pictures are drawn here on small canvases; nothing is loaded.
import * as T from 'three';

const C = COURSES, S = 18;
function paint(n, fn, rx = 1, ry = rx) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const speck = (g, n, cols, k, w = 3) => { for (let i = 0; i < k; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(rnd() * n, rnd() * n, w * rnd() + 1, w * rnd() + 1); } };
const planks = (base, line) => (g, n) => { g.fillStyle = base; g.fillRect(0, 0, n, n); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(0,0,0,${.04 + rnd() * .12})`; g.fillRect(0, i * n / 5, n, n / 5); g.fillStyle = line; g.fillRect(0, i * n / 5, n, 3); } speck(g, n, ['rgba(0,0,0,.15)', 'rgba(255,255,255,.08)'], 90, 12); };
const blocks = (g, n) => { g.fillStyle = '#8b8d8a'; g.fillRect(0, 0, n, n); const h = n / 4; for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const v = 128 + rnd() * 34 | 0; g.fillStyle = `rgb(${v},${v},${v - 6})`; g.fillRect(i * n / 2 + (r % 2) * n / 4 + 2, r * h + 2, n / 2 - 4, h - 4); } speck(g, n, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)', 'rgba(70,100,50,.18)'], 160, 6); };
const M = (o, map) => new T.MeshStandardMaterial({ roughness: .85, ...o, map });

// a box with soft edges, for the blow-up walls
function soft(w, h, d, r) {
  r = Math.min(r, w / 2.2, d / 2.2, h / 2.2); const s = new T.Shape(), x = w / 2 - r, z = d / 2 - r, q = Math.min(r, x, z);
  s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z);
  const g = new T.ExtrudeGeometry(s, { depth: h - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 5, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, r, 0); return g;
}
// textured evenly whatever its size: one picture is `per` metres
function boxUV(g, w, h, d, per) { const u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)), Y = Math.abs(n.getY(i)); u.setXY(i, (X > .5 ? p.getZ(i) : p.getX(i)) / per, (Y > .5 ? p.getZ(i) : p.getY(i)) / per); } return g; }

const kept = new Map();
// the whole place, built once: { g, sky, room: keep the test hall's own room }
export function buildCourse(id) {
  if (kept.has(id)) return kept.get(id);
  const c = C.get(id), g = new T.Group(), look = c.look, add = (geo, mat, x, y, z, ry = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const flat = (w, d, mat, x, z, y = .006) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  const wood = look === 'hall' ? null : M({}, paint(128, planks('#9a7142', '#5b3f20'))), stone = look === 'yard' ? M({}, paint(128, blocks)) : null;
  const mats = { crate: wood, plank: wood, stone, hay: M({ color: 0xd9b659, roughness: 1 }), barrel: M({ color: look === 'store' ? 0x2f6fd1 : 0x7a4e2e, metalness: look === 'store' ? .5 : 0, roughness: .5 }), shelf: M({ color: 0x3c5a7a, metalness: .5, roughness: .5 }), hoop: M({ color: 0x3a3f46, metalness: .8, roughness: .4 }) };
  // each end's blow-ups in its team's colour, the middle ones yellow, with a
  // white band, so he can tell which way he's facing
  const puff = [0x2f6fd1, 0xd33a2c, 0xf0c419].map(x => new T.MeshStandardMaterial({ color: x, roughness: .28, metalness: 0 })), band = new T.MeshStandardMaterial({ color: 0xf6f1e6, roughness: .3 });
  for (const b of c.boxes) {
    const y = b.y, side = Math.abs(b.z) < .1 ? 2 : b.z > 0 ? 0 : 1;
    if (b.k === 'puff') { const m = puff[side]; if (b.r) { add(new T.CapsuleGeometry(b.r, b.h - b.r * .9, 6, 22).scale(1, 1, 1), m, b.x, b.h / 2 - b.r * .45, b.z); add(new T.CylinderGeometry(b.r * 1.012, b.r * 1.012, b.h * .16, 22, 1, true), band, b.x, b.h * .5, b.z); } else { add(soft(b.w, b.h, b.d, .28), m, b.x, 0, b.z); add(soft(b.w * 1.004 + .01, b.h * .16, b.d * 1.004 + .01, .05), band, b.x, b.h * .45, b.z); } continue; }
    if (b.r) {
      if (b.k === 'stone') { add(boxUV(new T.CylinderGeometry(b.r, b.r * 1.06, b.h, 20), 0, 0, 0, 1.8), stone, b.x, b.h / 2, b.z); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add(new T.BoxGeometry(.42, .4, .3), stone, b.x + Math.cos(a) * b.r * .86, b.h + .18, b.z + Math.sin(a) * b.r * .86, -a + Math.PI / 2); } }
      else { add(new T.CylinderGeometry(b.r * .92, b.r * .92, b.h, 18), mats.barrel, b.x, b.h / 2, b.z); for (const k of [.12, .5, .88]) add(new T.CylinderGeometry(b.r, b.r, .07, 18), mats.hoop, b.x, b.h * k, b.z); }
      continue;
    }
    if (b.k === 'shelf') { // racks: posts, boards and boxes on them
      const long = b.d > b.w; for (const e of [-1, 1]) for (const f of [-1, 1]) add(new T.BoxGeometry(.1, b.h, .1), mats.shelf, b.x + e * (b.w / 2 - .05), b.h / 2, b.z + f * (b.d / 2 - .05));
      for (let i = 0; i < 3; i++) { add(new T.BoxGeometry(b.w, .08, b.d), mats.shelf, b.x, .12 + i * .92, b.z); const n = Math.floor((long ? b.d : b.w) / 1.05); for (let k = 0; k < n; k++) { const o = (k + .5) / n - .5, s = .62 + rnd() * .26; add(boxUV(new T.BoxGeometry(b.w * .86, s, .92), 0, 0, 0, 1.2), wood, b.x, .16 + i * .92 + s / 2, b.z + o * b.d); } }
      add(new T.BoxGeometry(b.w * .5, b.h, b.d * .98), M({ color: 0x1c222b }), b.x, b.h / 2 - .02, b.z, 0, false); continue;
    }
    const m = mats[b.k] || wood; add(boxUV(new T.BoxGeometry(b.w, b.h, b.d), 0, 0, 0, b.k === 'stone' ? 1.8 : 1.3), m, b.x, y + b.h / 2, b.z);
    if (b.k === 'crate') for (const e of [-1, 1]) { add(new T.BoxGeometry(b.w + .03, .1, .1), mats.plank, b.x, y + (e > 0 ? b.h - .05 : .05), b.z + b.d / 2, 0, false); add(new T.BoxGeometry(b.w + .03, .1, .1), mats.plank, b.x, y + (e > 0 ? b.h - .05 : .05), b.z - b.d / 2, 0, false); }
    if (b.k === 'stone' && b.h > 2.2) { const long = b.w > b.d, n = Math.floor((long ? b.w : b.d) / .95); for (let k = 0; k < n; k++) { const o = ((k + .5) / n - .5) * (long ? b.w : b.d); add(new T.BoxGeometry(long ? .5 : b.w, .38, long ? b.d : .5), stone, b.x + (long ? o : 0), b.h + .18, b.z + (long ? 0 : o)); } }
  }
  let sky = '#2a313c', fog = [26, 60];
  if (look === 'field' || look === 'yard') {
    sky = look === 'field' ? '#9fcbea' : '#c3c9d6'; fog = [40, 110];
    const grass = paint(128, (h, n) => { h.fillStyle = look === 'field' ? '#5f9446' : '#8a8f5a'; h.fillRect(0, 0, n, n); speck(h, n, look === 'field' ? ['#558a3e', '#6ba351', '#4c7f38'] : ['#7f8450', '#969a66', '#77734a'], 420, 5); }, 9);
    const f = new T.Mesh(new T.CircleGeometry(90, 40), M({ roughness: 1 }, grass)); f.material.map.repeat.set(46, 46); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
    const line = new T.MeshBasicMaterial({ color: 0xf6f1e6, transparent: true, opacity: .7 }); flat(35, .14, line, 0, 0); for (const e of [-1, 1]) { flat(35, .14, line, 0, e * 17.3); flat(.14, 35, line, e * 17.3, 0); }
    // the edge: a net on posts round the field, a low wall round the yard;
    // hills and trees past it
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a);
      if (look === 'field') { const net = new T.Mesh(new T.PlaneGeometry(36, 3.4), new T.MeshBasicMaterial({ map: paint(32, (h, n) => { h.strokeStyle = '#1c2a22'; h.lineWidth = 2; h.strokeRect(0, 0, n, n); }, 90, 9), transparent: true, opacity: .55, side: T.DoubleSide, alphaTest: .1 })); net.position.set(sx * S, 1.7, cz * S); net.rotation.y = a; g.add(net); for (let j = -3; j <= 3; j++) add(new T.CylinderGeometry(.07, .07, 3.5, 8), mats.hoop, sx * S + cz * j * 6, 1.75, cz * S - sx * j * 6); }
      else add(boxUV(new T.BoxGeometry(37, 2.2, .8), 0, 0, 0, 1.8), stone, sx * (S + .4), 1.1, cz * (S + .4), a, false); }
    const hill = M({ color: look === 'field' ? 0x4d7d3f : 0x7d8a5e, roughness: 1 }), leaf = M({ color: 0x3c6b38, roughness: 1 }), trunk = M({ color: 0x5b4028, roughness: 1 });
    for (let i = 0; i < 11; i++) { const a = i * .571, R = 58 + rnd() * 12, m = new T.Mesh(new T.SphereGeometry(13 + rnd() * 9, 18, 8), hill); m.scale.y = .42; m.position.set(Math.cos(a) * R, -2, Math.sin(a) * R); g.add(m); }
    for (let i = 0; i < 26; i++) { const a = i * .2417 * Math.PI, R = 23 + rnd() * 16, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 2.6 + rnd() * 2.4; const t = new T.Mesh(new T.CylinderGeometry(.18, .26, h * .5, 7), trunk); t.position.set(x, h * .25, z); g.add(t); for (let k = 0; k < 2; k++) { const q = new T.Mesh(new T.ConeGeometry(1.35 - k * .35, h * .62, 9), leaf); q.position.set(x, h * (.62 + k * .34), z); g.add(q); } }
  }
  if (look === 'store') {
    sky = '#20262e'; const conc = paint(128, (h, n) => { h.fillStyle = '#6a6d70'; h.fillRect(0, 0, n, n); speck(h, n, ['#626568', '#747779', '#5c5f62'], 260, 7); }, 10), fl = flat(36, 36, M({ roughness: .8 }, conc), 0, 0, .004); void fl;
    const yel = new T.MeshBasicMaterial({ color: 0xd9a81c }); for (const e of [-1, 1]) { flat(.12, 34, yel, e * 9, 0, .01); flat(34, .12, yel, 0, e * 12, .01); }
  }
  const o = { g, sky, fog, room: look === 'hall' || look === 'store' }; kept.set(id, o); return o;
}
// a flag on its pole, on a pad: { g, cloth }
export function buildFlag(color) {
  const g = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(.035, .045, 2.6, 10), new T.MeshStandardMaterial({ color: 0xd7dde3, metalness: .7, roughness: .3 })), geo = new T.PlaneGeometry(1.15, .7, 10, 4); geo.translate(.6, 0, 0); pole.position.y = 1.3;
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .7, emissive: color, emissiveIntensity: .25 })); cloth.position.y = 2.2; cloth.userData.rest = geo.attributes.position.array.slice(); pole.castShadow = cloth.castShadow = true; g.add(pole, cloth); g.userData.cloth = cloth; return g;
}
export function wave(cloth, now) { const a = cloth.geometry.attributes.position, r = cloth.userData.rest; for (let i = 0; i < a.count; i++) { const x = r[i * 3]; a.setZ(i, Math.sin(now * .006 - x * 5) * .1 * x); } a.needsUpdate = true; }
export function buildPad(color, r) { const m = new T.Mesh(new T.RingGeometry(r * .86, r, 48), new T.MeshBasicMaterial({ color, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = .03; return m; }
