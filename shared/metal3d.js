// Metalwork, first for Armor Lab's robots, and shared since Steam Line's
// trains needed it the same day (23 Dec; Randi picked "Realistic bad
// guys" after the zombies): plates with cut edges, turned parts, pistons,
// cables and bolts, melted into one mesh a limb so a robot of fifty pieces
// draws as cheaply as six.
//
// The paint wears off in the shader, not on the corners: a flat plate has
// only four corners, too few to paint a chip on. Each corner says how metal,
// how rough, how near an edge and how painted it is, and one shared picture of
// scuffs decides where the paint has gone and bare steel shows.
import * as T from 'three';

const TAU = Math.PI * 2, N = 256;
const h2 = (x, y, m, s) => { x = ((x % m) + m) % m; y = ((y % m) + m) % m; const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
// noise that meets itself at the picture's sides
const soft = (x, y, m, s) => { const X = Math.floor(x), Y = Math.floor(y), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), a = h2(X, Y, m, s), b = h2(X + 1, Y, m, s), c = h2(X, Y + 1, m, s), d = h2(X + 1, Y + 1, m, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
// red: where paint chips. green: scratches. blue: grime. alpha stays solid
const scuffs = (() => {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const x = h2(i, 1, 999, 3) * N, y = h2(i, 2, 999, 3) * N, a = h2(i, 3, 999, 3) * 1.1 - .55 + (i % 3 ? 0 : 1.5), l = 5 + h2(i, 4, 999, 3) ** 3 * 46; g.strokeStyle = `rgba(255,255,255,${.35 + h2(i, 5, 999, 3) * .65})`; g.lineWidth = i % 7 ? .8 : 1.6; for (const ox of [-N, 0, N]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  const m = g.getImageData(0, 0, N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, chip = soft(x / 16, y / 16, 16, 1) * .5 + soft(x / 6.4, y / 6.4, 40, 2) * .32 + soft(x / 3.2, y / 3.2, 80, 3) * .18, grime = soft(x / 32, y / 64, 8, 4) * .5 + soft(x / 5.12, y / 32, 50, 5) * .3 + soft(x / 8, y / 8, 32, 6) * .2; m.data[i + 1] = m.data[i]; m.data[i] = chip * 255; m.data[i + 2] = grime * 255; } g.putImageData(m, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
})();
export function metal({ grime = .5 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, side: T.DoubleSide }); m.customProgramCacheKey = () => 'metal3d';
  m.onBeforeCompile = s => {
    s.uniforms.scuffs = { value: scuffs }; s.uniforms.dull = { value: grime };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 what; attribute vec2 place; varying vec4 vWhat; varying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhat = what; vPlace = place;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D scuffs; uniform float dull; varying vec4 vWhat; varying vec2 vPlace;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 sc = texture2D(scuffs, vPlace); float bare = clamp(smoothstep(.98, 1.04, sc.r + vWhat.z * .52) + smoothstep(.79, .83, sc.r) + sc.g * .75, 0., 1.) * vWhat.w;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .37, .385), bare); float grime = smoothstep(.42, .78, sc.b); diffuseColor.rgb *= mix(1., dull, grime * (1. - bare * .6));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(vWhat.y, .38, bare) + grime * .22 + (sc.r - .5) * .16, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(vWhat.x, .95, bare);');
  };
  return m;
}
// what things are made of: colour, how metal, how rough, painted or not
const STUFF = { c: [null, .22, .42, 1], k: ['#444a52', .82, .44, 0], s: ['#aeb5bd', 1, .27, 0], r: ['#1d2023', 0, .82, 0], u: ['#b87a45', .95, .34, 0], h: ['#d9a21b', .2, .5, 1], b: ['#22252a', .2, .5, 1], w: ['#d8d4c8', .15, .5, 1], v: [null, 0, .97, 0] };
const M4 = new T.Matrix4(), QU = new T.Quaternion(), EU = new T.Euler(), V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);

// a bag of pieces for one limb. at: where, rot: turned how
// extra: more things to be made of, as STUFF has them (23 Dec, Steam Line's own
// colours, which chip less than a robot's)
export function bag(paint, seed = 0, extra = null) {
  const KIND = extra ? { ...STUFF, ...extra } : STUFF;
  const P = [], NN = [], K = [], W = [], U = [], col = {}, me = {};
  for (const k in KIND) col[k] = new T.Color(KIND[k][0] || paint);
  // edge(normal, i): 0 to 1, how much the corner is on an edge
  function put(m, g, at = [0, 0, 0], rot = [0, 0, 0], edge = () => 0) {
    const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, n = f.attributes.normal, e = f.attributes.edge, S = KIND[m], c = col[m], el = []; for (let i = 0; i < p.count; i++) el.push(e ? e.getX(i) : edge(n.getX(i), n.getY(i), n.getZ(i)));
    M4.compose(V(...at), QU.setFromEuler(EU.set(...rot)), V(1, 1, 1)); p.applyMatrix4(M4); n.applyMatrix4(new T.Matrix4().extractRotation(M4));
    for (let i = 0; i < p.count; i += 3) {
      const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
      for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j); P.push(x, y, z); NN.push(n.getX(j), n.getY(j), n.getZ(j)); K.push(c.r, c.g, c.b); W.push(S[1], S[2], el[j], S[3]); const [a, b] = ax > ay && ax > az ? [z, y] : ay > az ? [x, z] : [x, y]; U.push(a * 1.35 + seed * .37, b * 1.35 + seed * .61); }
    }
    return me;
  }
  // a plate cut to an outline, its edges bevelled
  me.slab = (m, pts, d, at, rot, bev = .014) => { bev = Math.min(bev, d * .45); const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); return put(m, new T.ExtrudeGeometry(s, { depth: d - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, bev - d / 2), at, rot, (x, y, z) => { const a = Math.abs(z); return a > .15 && a < .95 ? 1 : 0; }); };
  // the same outline on the other side too
  me.pair = (m, pts, d, at, rot = [0, 0, 0], bev) => { me.slab(m, pts, d, at, rot, bev); return me.slab(m, pts.map(([x, y]) => [-x, y]).reverse(), d, [-at[0], at[1], at[2]], [rot[0], -rot[1], -rot[2]], bev); };
  me.box = (m, w, h, d, at, rot, cut = .025, bev) => { const x = w / 2, y = h / 2, c = Math.min(cut, x * .8, y * .8); return me.slab(m, [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]], d, at, rot, bev); };
  // turned on a lathe: [radius, height] from the bottom up, corners kept sharp
  me.turn = (m, prof, at, rot, n = 24) => {
    const pos = [], nor = [], ed = []; for (let i = 0; i < prof.length - 1; i++) { const [a, y0] = prof[i], [b, y1] = prof[i + 1], l = Math.hypot(b - a, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (a - b) / l, e = l < .024 ? 1 : 0; for (let j = 0; j < n; j++) { const t0 = j / n * TAU, t1 = (j + 1) / n * TAU, q = [[a, y0, t0], [a, y0, t1], [b, y1, t1], [b, y1, t0]]; for (const k of [0, 1, 2, 0, 2, 3]) { const [r, y, t] = q[k]; pos.push(Math.sin(t) * r, y, Math.cos(t) * r); nor.push(Math.sin(t) * nr, ny, Math.cos(t) * nr); ed.push(e); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(ed, 1)); return put(m, g, at, rot);
  };
  me.cyl = (m, r, h, at, rot, r2 = r, n = 22) => { const b = Math.min(.012, h * .3, r * .3), y = h / 2; return me.turn(m, [[0, -y], [r - b, -y], [r, -y + b], [r2, y - b], [Math.max(0, r2 - b), y], [0, y]], at, rot, n); };
  // a shell lofted through rounded-square slices: [height, half width, half depth, forward]
  me.shell = (m, list, sq = 3, at, rot, n = 22) => {
    const pos = [], idx = [], rows = []; for (let i = 0; i < list.length - 1; i++) { const p = list[Math.max(0, i - 1)], a = list[i], b = list[i + 1], q = list[Math.min(list.length - 1, i + 2)]; for (let k = 0; k < 3; k++) { const t = k / 3; rows.push([0, 1, 2, 3].map(j => { const A = p[j] || 0, B = a[j] || 0, C = b[j] || 0, D = q[j] || 0; return .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); })); } } rows.push([0, 1, 2, 3].map(j => list.at(-1)[j] || 0));
    for (const [y, w, d, z] of rows) for (let i = 0; i < n; i++) { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a), f = 2 / sq; pos.push(Math.sign(s) * Math.abs(s) ** f * w, y, Math.sign(c) * Math.abs(c) ** f * d + z); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
    for (const j of [0, rows.length - 1]) { const o = pos.length / 3; for (let i = 0; i < n; i++) pos.push(...pos.slice((j * n + i) * 3, (j * n + i) * 3 + 3)); const c = pos.length / 3; pos.push(0, rows[j][0], rows[j][3]); for (let i = 0; i < n; i++) j ? idx.push(c, o + i, o + (i + 1) % n) : idx.push(c, o + (i + 1) % n, o + i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return put(m, g, at, rot);
  };
  // armor cut from flat plate: slices with cut corners, straight between them
  // and sharp where they meet. [height, half width, half depth, forward]
  // (the first try was all smooth shells, and they looked blown up)
  me.armor = (m, list, cut = .028, at, rot) => {
    const e = .011, L = list.map(r => [r[0], r[1], r[2], r[3] || 0]), a = L[0], z = L.at(-1); L.unshift([a[0], a[1] - e, a[2] - e, a[3]]); L[1] = [a[0] + e, a[1], a[2], a[3]]; L.push([z[0], z[1] - e, z[2] - e, z[3]]); L[L.length - 2] = [z[0] - e, z[1], z[2], z[3]];
    const oct = ([y, w, d, f]) => { const c = Math.min(cut, w * .6, d * .6); return [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]].map(([x, z]) => V(x, y, z + f)); }, pos = [], nor = [], ed = [], A = V(0, 0, 0), B = V(0, 0, 0), tri = (p, q, r, k) => { const n = A.subVectors(q, p).cross(B.subVectors(r, p)).normalize(); for (const v of [p, q, r]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); ed.push(k); } };
    const S = L.map(oct); for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < 8; i++) { const h = (i + 1) % 8, k = j === 0 || j === S.length - 2 || (i % 2 && cut < .035) ? 1 : 0; tri(S[j][i], S[j + 1][h], S[j][h], k); tri(S[j][i], S[j + 1][i], S[j + 1][h], k); }
    for (let i = 1; i < 7; i++) { tri(S[0][0], S[0][i], S[0][i + 1], 0); tri(S.at(-1)[0], S.at(-1)[i + 1], S.at(-1)[i], 0); } for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(ed, 1)); for (let i = 0; i < pos.length; i += 9) { const P = g.attributes.position, n = g.attributes.normal, k = i / 3; const x = P.getX(k + 1), y = P.getY(k + 1), w = P.getZ(k + 1), nx = n.getX(k + 1), ny = n.getY(k + 1), nz = n.getZ(k + 1); P.setXYZ(k + 1, P.getX(k + 2), P.getY(k + 2), P.getZ(k + 2)); P.setXYZ(k + 2, x, y, w); } return put(m, g, at, rot);
  };
  // any surface: fn(u, v) gives a point, u all the way round
  me.surf = (m, fn, nu, nv, at, rot) => { const pos = [], idx = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return put(m, g, at, rot); };
  me.rod = (m, r, a, b, n = 12) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())), c = A.add(B).multiplyScalar(.5); return me.cyl(m, r, l, [c.x, c.y, c.z], [e.x, e.y, e.z], r, n); };
  me.cable = (r, pts, m = 'r') => put(m, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), pts.length * 5, r, 7));
  me.bolt = (at, rot = [Math.PI / 2, 0, 0], r = .014, m = 's') => me.cyl(m, r, .014, at, rot, r * .85, 6);
  me.piston = (a, b, r = .024) => { const at = k => a.map((v, i) => v + (b[i] - v) * k); me.rod('k', r, a, at(.58)); me.rod('s', r * .58, at(.5), b); me.rod('s', r * 1.12, at(.54), at(.6)); return me; };
  // a joint: a drum lying across, with a cap and bolts on each end
  me.joint = (r, w, at, m = 'k') => { me.cyl(m, r, w, at, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) { const x = at[0] + s * w / 2; me.cyl('s', r * .62, .02, [x, at[1], at[2]], [0, 0, Math.PI / 2]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; me.bolt([x + s * .004, at[1] + Math.cos(a) * r * .8, at[2] + Math.sin(a) * r * .8], [0, 0, Math.PI / 2], r * .11); } } return me; };
  // cooling slots
  me.vents = (n, w, gap, at, rot = [0, 0, 0]) => { for (let i = 0; i < n; i++) me.box('r', w, gap * .5, .02, [at[0], at[1] + (i - (n - 1) / 2) * gap, at[2]], rot, .005, .003); return me; };
  me.put = put;
  me.done = () => { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', NN, 3], ['color', K, 3], ['what', W, 4], ['place', U, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.computeBoundingSphere(); return g; };
  return me;
}
