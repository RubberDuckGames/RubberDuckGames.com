// Armor Lab's zombies in 3D (23 Dec; horde.js has the rules). Randi: "we
// might need to go more realistisc", so these aren't blocks: a body built up
// from cross sections, a sculpted face, torn clothes, and joints that bend.
// Creepy, never gory: no blood, no wounds; a hit part just comes off.
//
// Everything's one shared picture and colours painted on the corners, each
// limb melted to a single mesh, so a dozen at once draw as cheaply as one
// block robot did. Six looks, made once each.
import * as T from 'three';

const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, k) => a + (b - a) * k, h = (i, j, k) => hash(X + i, Y + j, Z + k); return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); }
const C = h => new T.Color(h);

// a limb or a body from cross sections: [y, half width, half depth, z]
function sect(list, n = 14) {
  const pos = [], idx = [], fine = []; for (let i = 0; i < list.length - 1; i++) { const p = list[Math.max(0, i - 1)], a = list[i], b = list[i + 1], q = list[Math.min(list.length - 1, i + 2)]; for (let k = 0; k < 3; k++) { const t = k / 3; fine.push([0, 1, 2, 3].map(j => { const P = p[j] || 0, A = a[j] || 0, B = b[j] || 0, D = q[j] || 0; return .5 * (2 * A + (B - P) * t + (2 * P - 5 * A + 4 * B - D) * t * t + (3 * A - P - 3 * B + D) * t * t * t); })); } } fine.push(list[list.length - 1].slice());
  fine.forEach(([y, w, d, z = 0]) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; pos.push(Math.sin(a) * w, y, Math.cos(a) * d + z); } });
  const flip = list[0][0] > list[list.length - 1][0]; for (let j = 0; j < fine.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  for (const [j, up] of [[0, flip], [fine.length - 1, !flip]]) { const [y, , , z = 0] = fine[j], m = pos.length / 3; pos.push(0, y, z); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; up ? idx.push(m, a, b) : idx.push(m, b, a); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 10) => new T.SphereGeometry(r, n, Math.max(6, n - 3)).scale(sx, sy, sz).translate(x, y, z);
// push the surface about, so nothing's a perfect shape
function rough(g, amt, freq, s) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = (noise(p.getX(i) * freq + s, p.getY(i) * freq, p.getZ(i) * freq + s) - .5) * 2 * amt; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); return g; }
// colour every corner by where it is: fn(x, y, z) gives a T.Color
function tint(g, fn) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = typeof fn === 'function' ? fn(p.getX(i), p.getY(i), p.getZ(i)) : fn; c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
// many into one, with a place on the shared picture for each corner
function fuse(list) {
  const P = [], N = [], K = [], U = [], I = []; for (const g of list) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(c.getX(i), c.getY(i), c.getZ(i)); U.push((x + z) * 3.1, y * 3.1); } const q = g.index; for (let i = 0; i < (q ? q.count : p.count); i++) I.push(b + (q ? q.getX(i) : i)); }
  const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['uv', U, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(I); return g;
}
const bump = (() => { const c = document.createElement('canvas'), n = 128; c.width = c.height = n; const g = c.getContext('2d'), m = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = (noise(x / 9, y / 9, 1) * .5 + noise(x / 3, y / 3, 5) * .35 + Math.abs(Math.sin(x * .8 + noise(x / 20, y / 20, 9) * 9)) * .15) * 255; m.data.set([v, v, v, 255], (y * n + x) * 4); } g.putImageData(m, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();

const LOOKS = [
  { skin: '#8c9a78', shirt: '#55606e', pants: '#3a3f4a', hair: '#2b241d' }, { skin: '#93a088', shirt: '#8a7434', pants: '#4a4234', hair: '#56483a' }, { skin: '#7f9180', shirt: '#6d6a4b', pants: '#2f3947', hair: '#1c1a19' },
  { skin: '#a0a285', shirt: '#4c5b45', pants: '#51483f', hair: '#6d675d' }, { skin: '#879686', shirt: '#8b8678', pants: '#343a35', hair: '#3a2c22' }, { skin: '#929c7c', shirt: '#3f5266', pants: '#5a5648', hair: '#25211f' },
];
const kept = new Map();
// the pieces of one look, b: a brute (broader, no hair, shirt burst open)
function pieces(v, b) {
  const key = v + (b ? 'b' : ''); if (kept.has(key)) return kept.get(key);
  const L = LOOKS[v], skin = C(L.skin), deep = C(L.skin).multiplyScalar(.55), pale = C(L.skin).lerp(C('#d6d8b8'), .35), shirt = C(L.shirt), pants = C(L.pants), hair = C(L.hair), black = C('#14120f'), out = new T.Color(), s = v * 13.7, W = b ? 1.55 : 1, q = new T.Color();
  const flesh = (x, y, z) => { const n = noise(x * 13 + s, y * 13, z * 13), m = noise(x * 34, y * 34 + s, z * 34); return out.copy(skin).lerp(n > .5 ? pale : deep, Math.abs(n - .5) * 1.5).lerp(deep, m > .72 ? .5 : 0); };
  // cloth that's faded, stained and torn: where it's torn, what's under shows
  const cloth = (c, tear, edge) => (x, y, z) => { const n = noise(x * 9 + s, y * 9, z * 9 + s), f = noise(x * 24, y * 24 + s, z * 24); if (n > 1 - tear || (edge && edge(x, y, z) + (f - .5) * .09 < 0)) return flesh(x, y, z); if (n > 1 - tear - .045) return q.copy(c).multiplyScalar(.35); return q.copy(c).multiplyScalar(.62 + f * .55).lerp(C('#4a4231'), noise(x * 5, y * 5 + s, z * 5) > .6 ? .4 : 0); };
  const body = sect([[-.06, .13 * W, .1 * W], [.03, .158 * W, .115 * W], [.14, .15 * W, .108 * W, .006], [.28, .162 * W, .115 * W, .004], [.4, .192 * W, .122 * W, -.008], [.49, .2 * W, .108 * W, -.022], [.55, .14 * W, .085 * W, -.018], [.6, .066 * W, .062 * W, .004], [.68, .056 * W, .056 * W, .022]], 20); rough(body, .013 * W, 11, s);
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > .16 && y < .46 && z > .05) p.setZ(i, z - Math.max(0, Math.sin(y * 62)) * .006 * W); } body.computeVertexNormals();   // ribs, faintly
  const top = cloth(shirt, b ? .34 : .2, (x, y) => .56 - y); tint(body, (x, y, z) => y < .045 ? cloth(pants, .05)(x, y, z) : top(x, y, z));
  const rag = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, l = .07 + hash(i, v, 3) * .1, g = new T.PlaneGeometry(.1 * W, l, 2, 2).translate(0, -l / 2, 0); g.rotateY(a); g.translate(Math.sin(a) * .158 * W, .06, Math.cos(a) * .118 * W); rough(g, .02, 20, i); return tint(g, (x, y, z) => q.copy(shirt).multiplyScalar(.45 + noise(x * 20, y * 20, z * 20) * .4)); });   // the shirt's ragged hem
  // ---- the head: a ball pushed into a skull with a face on it
  const H = new T.SphereGeometry(.112, 34, 28), hp = H.attributes.position, near = (x, y, X, Y, r) => Math.max(0, 1 - Math.hypot(x - X, y - Y) / r), sm = k => k * k * (3 - 2 * k), dent = new Float32Array(hp.count), mouth = new Float32Array(hp.count);
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const front = clamp(z / .06, 0, 1), ax = Math.abs(x); x *= .9; y *= 1.16; z *= 1.06; if (y < -.02) { const k = clamp((-.02 - y) / .11, 0, 1); x *= 1 - k * .34; z = z * (1 - k * .16) + k * .022; }
    if (front) { const eye = sm(near(ax, y, .04, .014, .036)), cheek = sm(near(ax, y, .064, -.036, .038)), brow = sm(near(ax, y, .034, .05, .036)), nose = sm(near(x, y, 0, -.012, .024)), bridge = sm(near(x, y, 0, .018, .018)), m = sm(clamp(1 - Math.abs(y + .068) / .019, 0, 1) * clamp(1 - ax / .042, 0, 1) * 1.6 > 1 ? 1 : clamp(1 - Math.abs(y + .068) / .019, 0, 1) * clamp(1 - ax / .042, 0, 1) * 1.6); z += front * (-.03 * eye - .017 * cheek + .013 * brow + .02 * nose + .007 * bridge - .024 * m); dent[i] = Math.max(eye * .95, cheek * .45) * front; mouth[i] = m * front; } hp.setXYZ(i, x, y, z);
  }
  H.computeVertexNormals(); rough(H, .0035, 26, s); { let i = -1; tint(H, (x, y, z) => { i++; const c = flesh(x, y, z), h = noise(x * 26 + s, y * 26, z * 26); if (!b && y > .035 - (z < 0 ? .06 : 0) + (z > .05 ? .045 : 0) && h > .3) return q.copy(hair).multiplyScalar(.7 + h * .5); return q.copy(c).lerp(black, dent[i] * .72).lerp(black, mouth[i] * .95); }); }
  const teeth = Array.from({ length: 8 }, (_, i) => tint(new T.BoxGeometry(.0072, i === 2 || i === 5 ? .004 : .0095, .006).rotateZ((hash(i, v, 1) - .5) * .4).translate((i - 3.5) * .0088, (i % 2 ? -.0635 : -.0605), .0935 - Math.abs(i - 3.5) * .0032), C('#b9ae83').multiplyScalar(.7 + hash(i, v, 2) * .3)));
  const ears = [1, -1].map(e => tint(ball(.024, e * .1, -.004, -.004, .4, 1.15, .8), flesh)), strands = b ? [] : Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU + v, l = .05 + hash(i, v, 8) * .07, r = .1; return tint(new T.ConeGeometry(.012, l, 4).rotateX(Math.PI).translate(0, -l / 2, 0).rotateZ(-Math.sin(a) * .35).rotateX(Math.cos(a) * -.25).translate(Math.sin(a) * r * .88, .055 + Math.cos(a) * .022, Math.cos(a) * r * .8 - .02), q.copy(hair).multiplyScalar(.6 + hash(i, v, 4) * .6).clone()); });
  // ---- arms and legs, each in two, bending at the joint
  const X = b ? 1.7 : 1, arm = e => { const cut = .16 + hash(v, e + 2, 1) * .12, up = rough(sect([[.03, .05 * X, .052 * X], [-.03, .062 * X, .06 * X], [-.12, .05 * X, .049 * X], [-.22, .042 * X, .042 * X], [-.3, .04 * X, .042 * X]], 12), .005 * X, 20, s + e); return tint(up, cloth(shirt, .16, (x, y) => y + cut)); };
  const fore = e => { const g = [rough(sect([[.02, .039 * X, .041 * X], [-.06, .045 * X, .043 * X], [-.17, .033 * X, .031 * X], [-.25, .024 * X, .027 * X], [-.28, .026 * X, .032 * X]], 12), .004 * X, 24, s + e), ball(.036 * X, 0, -.315 * mix(1, X, .25), .004, .55, 1.1, 1)]; for (let i = 0; i < 5; i++) { const th = i === 4, a = th ? -.7 : 0, l = (th ? .045 : .062 + (i % 3) * .006) * X, f = new T.CapsuleGeometry(.0085 * X, l, 3, 7).translate(0, -l / 2, 0).rotateX(-.35 - i * .13).rotateX(a).translate(0, -.345 * mix(1, X, .3), (i - 1.5) * .0165 * X); if (th) f.translate(0, .035, .022 * X); g.push(f); } return fuse(g.map(k => tint(k, flesh))); };
  const thigh = e => tint(rough(sect([[.05, .086 * W, .092 * W], [-.06, .088 * W, .09 * W], [-.22, .068 * W, .07 * W], [-.4, .054 * W, .057 * W], [-.44, .052 * W, .056 * W]], 13), .007, 15, s + e), cloth(pants, .1));
  const shin = e => { const bare = (v + e) % 3 === 0, g = [tint(rough(sect([[.03, .052 * W, .055 * W], [-.09, .057 * W, .062 * W, -.008], [-.25, .043 * W, .046 * W], [-.36, .036 * W, .04 * W], [-.42, .037 * W, .045 * W]], 12), .006, 18, s + e), cloth(pants, .14, (x, y) => y + .3))]; const f = ball(.058 * mix(1, W, .7), 0, -.445, .05, .78, .58, 1.75, 14); const fp = f.attributes.position; for (let i = 0; i < fp.count; i++) if (fp.getY(i) < -.47) fp.setY(i, -.47); f.computeVertexNormals(); g.push(tint(f, bare ? flesh : C('#2a2420'))); return fuse(g); };
  const o = { body: fuse([body, ...rag]), head: fuse([H, ...teeth, ...ears, ...strands]), arm: [arm(0), arm(1)].map(g => fuse([g])), fore: [fore(0), fore(1)], thigh: [thigh(0), thigh(1)].map(g => fuse([g])), shin: [shin(0), shin(1)], W, X }; kept.set(key, o); return o;
}
const eyeGeo = new T.SphereGeometry(.0125, 12, 9);
// buildZombie(r): { g, parts, ... } the way foes3d.js's buildFoe gives one
export function buildZombie(r) {
  const brute = r.kind === 'brute', p = pieces(Math.floor(r.seed) % LOOKS.length, brute), m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, bumpMap: bump, bumpScale: 1.1, side: T.DoubleSide }), e = new T.MeshStandardMaterial({ color: 0x20200c, emissive: brute ? 0xff8a3a : r.kind === 'sprinter' ? 0xff6a5a : 0xd8f06a, emissiveIntensity: 2.2 });
  const mesh = (g, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; }, at = (x, y, z, ...k) => { const g = new T.Group(); g.position.set(x, y, z); g.add(...k); return g; };
  const chest = mesh(p.body), head = at(0, .7, .03, mesh(p.head)), W = p.W; for (const s of [1, -1]) { const o = new T.Mesh(eyeGeo, e); o.position.set(.037 * s, .013, .083); head.add(o); } head.children[0].position.y = .06; head.children.slice(1).forEach(o => { o.position.y += .06; }); if (brute) head.scale.setScalar(1.12);
  const arm = (s, i) => { const f = at(0, -.29 * (brute ? 1.25 : 1), 0, mesh(p.fore[i])), u = at(.2 * W * s, .47, -.02, mesh(p.arm[i]), f); if (brute) { u.children[0].scale.y = 1.25; f.scale.y = 1.2; } u.userData.f = f; return u; }, leg = (s, i) => { const f = at(0, -.43, 0, mesh(p.shin[i])), u = at(.085 * W * s, -.02, 0, mesh(p.thigh[i]), f); u.userData.f = f; return u; };
  const armL = arm(1, 0), armR = arm(-1, 1), legL = leg(1, 0), legR = leg(-1, 1), torso = at(0, 0, 0, chest, head, armL, armR), hips = at(0, .92, 0, torso, legL, legR), g = at(0, 0, 0, hips); if (brute) g.scale.setScalar(1.36); else g.scale.setScalar(.97 + (r.seed % 9) * .012);
  return { g, hips, torso, head, parts: { chest, head, armL, armR, legL, legR }, m, e, brute, zombie: true };
}
export function poseZombie(v, r, now, ground) {
  const { hips, torso, head } = v, P = v.parts, s = (r.seed % 7) / 7 - .5, t = r.t, crawl = r.kind === 'crawler' || !(r.parts.includes('legL') || r.parts.includes('legR')), run = r.kind === 'sprinter', w = r.mode === 'wind' ? ease(r.mt / (v.brute ? .8 : .4)) : 0, hit = r.mode === 'strike' ? 1 - ease(r.mt / .5) : 0, going = r.mode === 'go' ? 1 : .15;
  for (const k in P) P[k].visible = r.parts.includes(k); v.g.visible = r.parts.length > 0;
  v.g.position.set(r.x, r.y, r.z); v.g.rotation.set(0, r.yaw, 0); v.m.emissive.setRGB((r.hurt || 0) * .5, (r.hurt || 0) * .45, (r.hurt || 0) * .3); v.e.emissiveIntensity = 2.2 + w * 4;
  const f = run ? 9.5 : v.brute ? 3 : 3.1 * 1.35, a = Math.sin(t * f), c = Math.cos(t * f), sway = Math.sin(t * f * .5 + s * 5);
  const set = (o, x, y = 0, z = 0, bend = null) => { o.rotation.set(x, y, z); if (bend !== null && o.userData.f) o.userData.f.rotation.x = bend; };
  if (crawl) {   // on its belly, hauling itself along by its arms
    hips.position.y = .17; hips.rotation.set(0, sway * .16, a * .06); torso.rotation.set(1.32 - w * .5, 0, a * .08); head.rotation.set(-.95 + w * .3, s * .5, s * .5); set(P.armL, -2.5 + a * .55 * going - w * .5 + hit, 0, .22, -.3 - (a > 0 ? a * .7 : 0)); set(P.armR, -2.5 - a * .55 * going - w * .5 + hit, 0, -.22, -.3 - (a < 0 ? -a * .7 : 0)); set(P.legL, 1.5 + a * .12, 0, .12, .1); set(P.legR, 1.5 - a * .1, 0, -.12, .25);
  } else if (run) {
    hips.position.y = .9 + Math.abs(c) * .05 * going; hips.rotation.set(0, a * .14, a * .05); torso.rotation.set(.46 - w * .6 + hit * .5, -a * .2, 0); head.rotation.set(-.36, s * .5, s * .7); set(P.legL, -a * .95 * going, 0, 0, Math.max(0, c) * 1.25 * going + .1); set(P.legR, a * .95 * going, 0, 0, Math.max(0, -c) * 1.25 * going + .1); set(P.armL, -.95 + a * .75 * going - w * 1.6 + hit * .9, 0, .25, -.7 + w * .5); set(P.armR, -.95 - a * .75 * going - w * 1.6 + hit * .9, 0, -.25, -.7 + w * .5);
  } else {       // the shamble: one leg steps, the other drags; arms out ahead
    hips.position.y = .895 + Math.abs(c) * .02 * going; hips.rotation.set(0, a * .1 * going, a * .075 * going + s * .06); torso.rotation.set(.2 + sway * .05 - w * .42 + hit * .75, a * -.1, sway * .07 + s * .1); head.rotation.set(-.06 + Math.sin(t * 1.3 + s) * .08 - hit * .3, Math.sin(t * .7 + s * 9) * .22, s * .75); set(P.legL, -a * .5 * going, 0, .03, Math.max(0, c) * .75 * going + .06); set(P.legR, (a * .24 + .12) * going, .1, -.05, .12 + Math.max(0, -c) * .15 * going);
    const reach = v.brute ? .55 : 1; set(P.armL, -1.22 * reach + s * .3 + Math.sin(t * 1.7) * .1 - w * 1.5 + hit * .95, 0, .1 + w * .15, -.28 + Math.sin(t * 2.1) * .12); set(P.armR, -1.02 * reach - s * .35 + Math.sin(t * 1.5 + 2) * .12 - w * 1.65 + hit * .95, 0, -.1 - w * .15, -.45 + Math.sin(t * 1.9 + 1) * .12);
  }
  if (r.mode === 'rise') { const u = r.hide; v.g.position.y = r.y - u * (v.brute ? 2.7 : 1.95); if (!crawl) { torso.rotation.x = mix(torso.rotation.x, .15, u); set(P.armL, mix(P.armL.rotation.x, -2.75 + Math.sin(t * 6) * .25, ease(u * 1.6)), 0, .2, -.3); set(P.armR, mix(P.armR.rotation.x, -2.6 - Math.sin(t * 6) * .25, ease(u * 1.6)), 0, -.2, -.5); } }
  if (ground) { const on = r.mode === 'rise' && !r.down, k = clamp(r.mt / .5, 0, 1) * (v.brute ? 1.5 : 1); ground.visible = on || (r.mode === 'go' && r.mt < 1.2 && r.rose); if (on) r.rose = true; else if (r.mt > 1.2) r.rose = false; if (ground.visible) { if (on) ground.position.set(r.x, 0, r.z); ground.userData.flat.scale.setScalar(.62 * k); ground.userData.rocks.forEach((q, i) => { q.position.y = .02 + (on ? Math.abs(Math.sin(now * .02 + i * 1.7)) * .12 : 0); q.scale.setScalar(k * .8); }); } }
}
