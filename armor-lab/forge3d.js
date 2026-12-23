// Armor Lab's part creator in 3D (round 2, 23 Dec): forge.js's shell and
// pieces turned into three.js models, with the surfaces that make them look
// built: every plate has a bevelled edge worn a little brighter than its
// face, a dark seam round it where it meets the shell, and brushed metal,
// carbon weave, leather grain or foam pores in its skin, all made in code.
import * as THREE from 'three';

const T = THREE, F = FORGE, D = AL_DATA;

// ---------- Surfaces ----------
// A height picture made once per kind, turned into a normal map and a
// roughness map. They tile; the models' uvs are in decimetres.
const N = 256, skins = new Map();
function skin(kind) {
  if (skins.has(kind)) return skins.get(kind);
  const h = new Float32Array(N * N), at = (x, y) => ((y + N) % N) * N + (x + N) % N;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const line = (x, y, dx, dy, n, k) => { for (let i = 0; i < n; i++) h[at(Math.round(x + dx * i), Math.round(y + dy * i))] += k; };
  if (kind === 'carbon') {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = 16, i = x / c | 0, j = y / c | 0, over = (i + j) % 4 < 2, u = (over ? y : x) % c / c; h[at(x, y)] = Math.sin(u * Math.PI) * 1.6 + (over ? .4 : 0); }
  } else if (kind === 'leather') {
    const pts = Array.from({ length: 420 }, () => [rnd() * N, rnd() * N]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 99, b = 99;
      for (const [px, py] of pts) { let dx = Math.abs(px - x), dy = Math.abs(py - y); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; if (dx > 24 || dy > 24) continue; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      h[at(x, y)] = Math.min(3, (b - a) * .7);
    }
  } else if (kind === 'foam') {
    for (let i = 0; i < 2600; i++) { const x = rnd() * N | 0, y = rnd() * N | 0, r = 1 + rnd() * 2; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) if (Math.hypot(j, k) < r) h[at(x + j, y + k)] -= .5; }
  } else {
    // metal: fine cast grain, a few long scratches and dings
    for (let i = 0; i < N * N; i++) h[i] = rnd() * .22;
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283; line(rnd() * N, rnd() * N, Math.cos(a), Math.sin(a), 20 + rnd() * 70, -.35 - rnd() * .5); }
    for (let i = 0; i < 26; i++) { const x = rnd() * N | 0, y = rnd() * N | 0, r = 2 + rnd() * 4; for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) { const d = Math.hypot(j, k) / r; if (d < 1) h[at(x + j, y + k)] -= (1 - d * d) * .8; } }
  }
  const pic = fn => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = fn(x, y), i = (y * N + x) * 4; im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const out = {
    normal: pic((x, y) => { const dx = h[at(x + 1, y)] - h[at(x - 1, y)], dy = h[at(x, y + 1)] - h[at(x, y - 1)], l = Math.hypot(dx, dy, 2); return [128 - dx / l * 127, 128 + dy / l * 127, 128 + 2 / l * 127]; }),
    rough: pic((x, y) => { const v = Math.max(120, Math.min(255, 225 - h[at(x, y)] * 45)); return [v, v, v]; }),
  };
  skins.set(kind, out); return out;
}
const KIND = { carbon: 'carbon', leather: 'leather', foam: 'foam' };
const DEPTH = { metal: .35, carbon: .5, leather: .9, foam: .8 };

// role: m the piece's own finish, t trim (its bare metal, darker), d a dark
// opening, g glass, l light. pc: the finish; one kept per look.
const mats = new Map(), RUST = new T.Color('#7d3f1e');
export function forgeLook(pc, role, power) {
  const m = D.mat(pc.mat), paint = D.PAINTS.find(p => p.id === pc.paint) || D.PAINTS[0], light = (D.LIGHTS.find(l => l.id === pc.light) || D.LIGHTS[0]).c;
  const lit = role === 'l' || role === 'g', key = [role, pc.mat, pc.paint, pc.wear, lit ? light + Math.round(power * 10) : ''].join('|');
  if (mats.has(key)) return mats.get(key);
  let mat;
  if (role === 'l') mat = new T.MeshStandardMaterial({ color: new T.Color(light).multiplyScalar(.45), emissive: light, emissiveIntensity: .15 + 2.4 * power, roughness: .35 });
  else if (role === 'g') mat = new T.MeshStandardMaterial({ color: new T.Color(light).lerp(new T.Color('#05070c'), .72), emissive: light, emissiveIntensity: .05 + .1 * power, roughness: .06, metalness: .95 });
  else if (role === 'd') mat = new T.MeshStandardMaterial({ color: '#0b0c0f', roughness: .85, metalness: .1 });
  else {
    const kind = KIND[pc.mat] || 'metal', s = skin(kind), painted = !!paint.c && role === 'm', c = new T.Color(painted ? paint.c : m.look.c);
    let metal = painted ? Math.min(.45, m.look.m) : m.look.m, rough = painted ? .42 : m.look.r + .08;
    if (role === 't') c.multiplyScalar(paint.c ? .8 : .5);
    if (pc.wear === 'worn') { rough = Math.min(1, rough + .22); c.multiplyScalar(.8); }
    if (pc.wear === 'rusty') { c.lerp(RUST, .5); metal *= .45; rough = .9; }
    const deep = DEPTH[kind] * (pc.wear === 'shiny' ? 1 : 2);
    mat = new T.MeshStandardMaterial({ color: c, metalness: metal, roughness: Math.min(1, rough * 1.15), normalMap: s.normal, normalScale: new T.Vector2(deep, deep), roughnessMap: s.rough, vertexColors: true, side: T.DoubleSide });
  }
  mats.set(key, mat); return mat;
}

// ---------- Building meshes ----------
// tris gathers triangles; each strip keeps its own corners, so an edge
// between two strips is crisp and inside one is smooth.
function tris() {
  const pos = [], uv = [], col = [], idx = [];
  const add = (p, u, c = 1) => { pos.push(...p); uv.push(u[0], u[1]); col.push(c, c, c); return pos.length / 3 - 1; };
  return {
    add, face: (a, b, c) => idx.push(a, b, c),
    // two loops of the same length joined by a band; shade: each edge's brightness
    band(A, B, uA, uB, sA = 1, sB = 1, closed = true) {
      const n = A.length, a = A.map((p, i) => add(p, uA[i], sA)), b = B.map((p, i) => add(p, uB[i], sB));
      for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; idx.push(a[i], a[j], b[j], a[i], b[j], b[i]); }
    },
    geo() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    },
  };
}
const scl = (d, r) => [d[0] * r, d[1] * r, d[2] * r];

// coarse: fewer steps, while a finger is pushing (it's redrawn every frame)
function shellGeo(c, neck, coarse) {
  const NU = coarse ? 72 : 128, NV = coarse ? 40 : 72, t = tris(), rows = [];
  for (let j = 0; j <= NV; j++) {
    const e = neck + (90 - neck) * j / NV, row = [];
    for (let i = 0; i <= NU; i++) { const a = i / NU * 360 - 180, d = F.dirOf(a, Math.min(e, 89.9)), r = F.radius(c, d); row.push(t.add(scl(d, r), [a / 360 * 9.4, e / 90 * 2.4], j < 3 ? .75 : 1)); }
    rows.push(row);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = rows[j][i], b = rows[j][i + 1], p = rows[j + 1][i], q = rows[j + 1][i + 1]; t.face(a, b, q); t.face(a, q, p); }
  const g = t.geo(), n = g.attributes.normal;
  // the back seam's two edges share their light, or it shows as a line
  for (const row of rows) { const a = row[0], b = row[NU], x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  // a rolled edge round the opening
  const rim = tris(), loop = (dr, de) => Array.from({ length: NU }, (_, i) => { const d = F.dirOf(i / NU * 360, neck + de); return scl(d, F.radius(c, d) + dr); }), u = Array.from({ length: NU }, (_, i) => [i / NU * 9, 0]);
  const L = [loop(-.006, -1), loop(.001, -2.6), loop(.006, -1.6), loop(.006, 1.4), loop(-.001, 2.4)];
  for (let i = 0; i < 4; i++) rim.band(L[i], L[i + 1], u, u.map(q => [q[0], .1 * (i + 1)]), i === 1 ? 1.2 : 1, i === 1 ? 1.2 : 1);
  return { shell: g, rim: rim.geo() };
}

// an outline moved in (k over 0) or out by k; tight corners held back
function inset(P, k) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1;
    const nx = -e[1] / le - f[1] / lf, ny = e[0] / le + f[0] / lf, l = Math.hypot(nx, ny);
    if (l < .3) return p.slice();
    const m = Math.min(2, 2 / l) * k / l; return [p[0] + nx * m, p[1] + ny * m];
  });
}
// The flat face cut into triangles, then every edge longer than `most`
// halved, on both its triangles at once, so it bends round the shell with
// no gaps.
function fill(P, most) {
  const pts = P.map(p => p.slice()); let tr = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(...p)), []).map(t => t.slice());
  for (let pass = 0; pass < 7; pass++) {
    const mid = new Map(), cut = (a, b) => {
      const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (mid.has(k)) return mid.get(k);
      let v = -1; if (Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) > most) { pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]); v = pts.length - 1; }
      mid.set(k, v); return v;
    };
    const next = []; let any = false;
    for (const [a, b, c] of tr) {
      const x = cut(a, b), y = cut(b, c), z = cut(c, a), n = (x >= 0) + (y >= 0) + (z >= 0); if (n) any = true;
      if (!n) next.push([a, b, c]);
      else if (n === 3) next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
      else if (n === 1) { if (x >= 0) next.push([a, x, c], [x, b, c]); else if (y >= 0) next.push([b, y, a], [y, c, a]); else next.push([c, z, b], [z, a, b]); }
      else if (x < 0) next.push([c, z, y], [z, a, b], [z, b, y]);
      else if (y < 0) next.push([a, x, z], [x, b, c], [x, c, z]);
      else next.push([b, y, x], [y, c, a], [y, a, x]);
    }
    tr = next; if (!any || pts.length > 6000) break;
  }
  return { pts, tr };
}
function plateGeo(c, p, flip) {
  const f = F.frame(p), P = F.outline(p), seen = d => flip ? [-d[0], d[1], d[2]] : d;
  const place = (q, h) => { const d = F.toDir(f, q[0], q[1]); return scl(d, F.radius(c, seen(d)) + p.lift + h); };
  const uv = q => [q[0] * 1.5, q[1] * 1.5], on = (Q, h) => Q.map(q => place(q, h));
  const thin = p.t < .002, body = tris(), seam = tris();
  const wide = P.reduce((m, q) => Math.max(m, Math.hypot(...q)), 0), b = Math.min(p.t * 4, wide * .16, .045);
  if (!thin) { const S1 = inset(P, -.018), S0 = inset(P, .004); seam.band(on(S1, .0006), on(S0, .0009), S1.map(uv), S0.map(uv)); }
  const top = thin ? P : inset(P, b), mid = thin ? P : inset(P, b * .28), u = P.map(uv);
  if (!thin) {
    // wall, then two bevels; the edge between them catches the light
    body.band(on(P, -.003), on(P, p.t * .55), u, u.map(q => [q[0], q[1] + .06]), .45, .95);
    body.band(on(P, p.t * .55), on(mid, p.t * .88), u, mid.map(uv), 1.35, 1.5);
    body.band(on(mid, p.t * .88), on(top, p.t), mid.map(uv), top.map(uv), 1.3, 1.04);
  }
  const g = fill(top, .07), ids = g.pts.map(q => body.add(place(q, p.t), uv(q)));
  g.tr.forEach(t => body.face(ids[t[0]], ids[t[1]], ids[t[2]]));
  return { body: body.geo(), seam: thin ? null : seam.geo() };
}
function lineGeo(c, p, flip) {
  const f = F.frame(p), P = F.outline(p).map(q => { const d = F.toDir(f, q[0], q[1]); return new T.Vector3(...scl(d, F.radius(c, flip ? [-d[0], d[1], d[2]] : d) + p.lift + p.t * .35)); });
  return shade(new T.TubeGeometry(new T.CatmullRomCurve3(P), Math.max(8, P.length * 2), p.t, 8, false));
}
// a plain geometry gets the all-one shades the surfaces expect
function shade(g, k = 1) { g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3)); return g; }

// ---------- Add-on parts ----------
// Built once each, standing on the sheet z = 0, x right, y up, z out.
const made = new Map();
const mv = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return shade(g); };
function slab(w, h, d, r = .004) {
  const s = new T.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x * .9, y * .9);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const b = Math.min(.0022, d * .3), g = new T.ExtrudeGeometry(s, { depth: d - b, bevelEnabled: true, bevelThickness: b, bevelSize: -b, bevelOffset: 0, bevelSegments: 2, curveSegments: 4 });
  return shade(g);
}
const cut = (pts, d, bev = .0025) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return shade(g); };
// a tube that narrows along a curve, with rings like a real horn's
function taper(pts, r0, r1, rings = 0) {
  const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 40, g = new T.TubeGeometry(cv, n, 1, 14, false), a = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i <= n; i++) { const m = cv.getPointAt(i / n), k = i / n, r = (r0 + (r1 - r0) * k) * (1 + (rings ? Math.pow(Math.abs(Math.sin(k * rings * Math.PI)), .6) * .1 : 0)); for (let j = 0; j <= 14; j++) { const q = i * 15 + j; v.fromBufferAttribute(a, q).sub(m).multiplyScalar(r).add(m); a.setXYZ(q, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return shade(g);
}
const Cyl = (a, b, h, n = 28) => new T.CylinderGeometry(a, b, h, n);
const UP = Math.PI / 2;
const KITS = {
  vent: () => [['m', slab(.056, .046, .009)], ['d', mv(new T.BoxGeometry(.046, .036, .002), 0, 0, .0092)], ...[-.0125, -.004, .0045, .013].map(y => ['m', mv(new T.BoxGeometry(.046, .0032, .009), 0, y, .011, .7)])],
  fin: () => [['m', mv(cut([[-.05, 0], [.055, 0], [.045, .012], [-.02, .05], [-.062, .066], [-.05, .02]], .004), 0, 0, -.002, UP, 0, UP)]],
  horn: () => [['t', mv(new T.TorusGeometry(.021, .005, 10, 28), 0, 0, .004)], ['m', taper([[0, 0, -.004], [.006, .004, .03], [.03, .03, .062], [.04, .078, .078], [.026, .13, .072]], .02, .0015, 11)]],
  spike: () => [['t', mv(Cyl(.013, .015, .006), 0, 0, .003, UP)], ['m', mv(new T.ConeGeometry(.0105, .05, 20), 0, 0, .03, UP)]],
  lamp: () => [['m', mv(Cyl(.021, .024, .016), 0, 0, .008, UP)], ['t', mv(new T.TorusGeometry(.019, .0035, 10, 30), 0, 0, .016)], ['l', mv(new T.SphereGeometry(.017, 20, 10, 0, 6.3, 0, UP), 0, 0, .012, UP)]],
  eye: () => [['d', slab(.056, .024, .004, .01)], ['l', mv(cut([[-.022, -.004], [.02, -.007], [.024, .006], [-.004, .006]], .004, .001), 0, 0, .004)]],
  pod: () => [['m', mv(Cyl(.034, .038, .014, 36), 0, 0, .007, UP)], ['t', mv(new T.TorusGeometry(.031, .004, 10, 36), 0, 0, .014)], ['d', mv(Cyl(.024, .024, .004, 30), 0, 0, .014, UP)], ...[0, 1, 2, 3, 4, 5].map(i => ['t', mv(new T.BoxGeometry(.004, .017, .004), Math.sin(i * 1.047) * .0135, Math.cos(i * 1.047) * .0135, .017, 0, 0, -i * 1.047)]), ['m', mv(Cyl(.007, .008, .008), 0, 0, .017, UP)]],
  rivet: () => [['m', mv(new T.SphereGeometry(.0052, 14, 8, 0, 6.3, 0, UP).scale(1, .7, 1), 0, 0, 0, UP)]],
  strap: () => [['m', slab(.022, .07, .005, .003)], ['t', slab(.031, .004, .009, .001).translate(0, .012, 0)], ['t', slab(.031, .004, .009, .001).translate(0, -.012, 0)], ['t', slab(.004, .028, .009, .001).translate(-.0145, 0, 0)], ['t', slab(.004, .028, .009, .001).translate(.0145, 0, 0)], ['t', mv(Cyl(.0015, .0015, .022, 8), .001, .001, .0085, 0, 0, UP)]],
  hose: () => [['t', mv(Cyl(.0125, .0125, .012), 0, 0, .006, UP)], ['m', taper([[0, 0, .004], [.004, -.004, .024], [.03, -.012, .032], [.06, -.01, .016], [.072, 0, -.012]], .008, .008, 26)], ['t', mv(Cyl(.0125, .0125, .01), .068, -.001, -.003, UP)]],
  antenna: () => [['m', mv(Cyl(.008, .01, .014), 0, 0, .007, UP)], ['t', taper([[0, 0, .01], [0, .02, .02], [-.004, .13, .012]], .0028, .0012)], ['l', mv(new T.SphereGeometry(.0045, 12, 8), -.004, .132, .012)]],
  ear: () => [['m', mv(cut([[-.034, 0], [.034, 0], [.012, .066], [0, .078], [-.012, .062]], .012, .005), 0, 0, -.004, UP)], ['t', mv(cut([[-.018, .006], [.018, .006], [.004, .052], [-.004, .052]], .004, .002), 0, .009, 0, UP)]],
  bill: () => [['m', mv(new T.SphereGeometry(.058, 28, 14).scale(1, .3, 1), 0, .008, .032, .12)], ['t', mv(new T.SphereGeometry(.052, 28, 14).scale(1, .22, .92), 0, -.012, .026, .3)]],
};
function kitGeo(k) { if (!made.has(k)) made.set(k, KITS[k]()); return made.get(k); }

// The two that wrap the whole head follow the shell, so they're made anew.
function crestGeo(c, p) {
  // a tall brush from the brow to the nape, in a holder
  const len = 74 * p.s[1], tall = .075 * p.t, wide = .013 * p.s[0], hold = tris(), hair = tris(), n = 46, tilt = (90 - p.at[1]) * (Math.abs(p.at[0]) > 90 ? 1 : -1);   // where its middle sits: over the top, or slid forward or back
  const row = i => { const a = (i / n * 2 - 1) * len + tilt, d = [0, Math.cos(a * F.DEG), -Math.sin(a * F.DEG)]; return { d, r: F.radius(c, d) + p.lift, k: Math.sqrt(Math.max(0, 1 - Math.pow(i / n * 2 - 1, 2) * .75)) }; };
  const L = Array.from({ length: n + 1 }, (_, i) => row(i)), at = (q, x, h) => [x, q.d[1] * (q.r + h), q.d[2] * (q.r + h)], u = (o) => L.map((_, i) => [i * .12, o]);
  const B = [[-wide * 1.5, -.004], [-wide * 1.5, .012], [-wide * .8, .017], [wide * .8, .017], [wide * 1.5, .012], [wide * 1.5, -.004]];
  for (let i = 0; i < 5; i++) hold.band(L.map(q => at(q, ...B[i])), L.map(q => at(q, ...B[i + 1])), u(0), u(.2), i === 1 ? 1.3 : 1, i === 1 ? 1.3 : 1, false);
  // the brush: many thin sheaves, each a little off, so it reads as bristles
  for (let i = 0; i < 150; i++) {
    const k = i / 149, a = (k * 2 - 1) * len * .985 + tilt, d = [0, Math.cos(a * F.DEG), -Math.sin(a * F.DEG)], r = F.radius(c, d) + p.lift, h = tall * Math.sqrt(Math.max(.1, 1 - Math.pow(k * 2 - 1, 2) * .7)) * (.95 + (i * 7 % 10) / 100), w = wide * (.75 + (i * 3 % 7) / 28), th = .0021;
    const s = [0, -d[2] * th, d[1] * th], z = i % 3 ? .75 : 1.1, q = [[-w, 0], [w, 0], [w * 1.25, 1], [-w * 1.25, 1]].map(([x, v]) => [x, d[1] * (r + .01 + h * v), d[2] * (r + .01 + h * v)]);
    for (const m of [1, -1]) { const v = q.map((e, j) => hair.add([e[0], e[1] + s[1] * m, e[2] + s[2] * m], [j, j], j > 1 ? z * 1.15 : z * .6)); hair.face(v[0], v[1], v[2]); hair.face(v[0], v[2], v[3]); }
    for (const [x, y] of [[0, 3], [1, 2], [3, 2]]) { const v = [q[x], q[y]].flatMap(e => [1, -1].map(m => hair.add([e[0], e[1] + s[1] * m, e[2] + s[2] * m], [0, 0], z))); hair.face(v[0], v[1], v[3]); hair.face(v[0], v[3], v[2]); }
  }
  return [['t', hold.geo(), { mat: null }], ['m', hair.geo()]];
}
function brimGeo(c, p) {
  const n = 96, g = tris(), e0 = p.at[1], out = .042 * p.s[0], loop = (o, dy) => Array.from({ length: n }, (_, i) => { const d = F.dirOf(i / n * 360, e0), r = F.radius(c, d) + p.lift, l = Math.hypot(d[0], d[2]) || 1; return [d[0] * r + d[0] / l * o, d[1] * r + dy, d[2] * r + d[2] / l * o]; });
  const u = v => Array.from({ length: n }, (_, i) => [i / n * 9, v]), drop = -.014 * p.s[1], th = .003 * p.t;
  const L = [loop(-.004, th), loop(out * .5, drop * .35 + th), loop(out, drop + th), loop(out + .003, drop + .0005), loop(out, drop - th), loop(-.004, -th)];
  for (let i = 0; i < 5; i++) g.band(L[i], L[i + 1], u(i * .15), u(i * .15 + .15), i === 2 ? 1.3 : i > 3 ? .6 : 1, i === 2 ? 1.3 : i > 3 ? .6 : 1);
  return [['m', g.geo()]];
}

// ---------- The whole part ----------
// buildForge(custom, pc, power, glow): a group; every piece's meshes carry
// userData.part, its place in the list (-1 the shell), so a tap finds it.
const NECKS = c => c.neck ?? F.NECK;
export function buildShell(c, pc, power, coarse) {
  const g = new T.Group(), s = shellGeo(c, NECKS(c), coarse), sp = { ...pc, ...(c.fin || {}) };
  for (const [geo, role] of [[s.shell, 'm'], [s.rim, 't']]) { const m = new T.Mesh(geo, forgeLook(sp, role, power)); m.userData.part = -1; m.userData.own = true; g.add(m); }
  return g;
}
export function buildPart(c, p, i, pc, power, glow) {
  const g = new T.Group(), fin = { ...pc, ...(p.fin || {}) }, lights = [];
  const put = (parent, geo, role, own) => { const m = new T.Mesh(geo, forgeLook(fin, role, power)); m.userData.part = i; m.userData.own = own; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  for (const side of p.both ? [1, -1] : [1]) {
    const h = new T.Group(); h.scale.x = side; g.add(h);
    if (p.k === 'plate') { const q = plateGeo(c, p, side < 0); put(h, q.body, p.role, true); if (q.seam) put(h, q.seam, 'd', true); }
    else if (p.k === 'line') put(h, lineGeo(c, p, side < 0), p.role, true);
    else if (p.k === 'crest' || p.k === 'brim') for (const [role, geo] of (p.k === 'crest' ? crestGeo : brimGeo)(c, p)) { const m = put(h, geo, role === 'm' ? p.role : role, true); if (p.k === 'crest' && role === 't') m.material = forgeLook(pc, 't', power); }
    else {
      const f = F.frame(p), d = side < 0 ? [-f.c[0], f.c[1], f.c[2]] : f.c, r = F.radius(c, d) + p.lift, k = new T.Group();
      // stands on the shell as it leans there, not straight out from the middle
      const e = .05, P = (x, y) => { const q = F.toDir(f, x, y); return new T.Vector3(...scl(q, F.radius(c, side < 0 ? [-q[0], q[1], q[2]] : q))); };
      const X = P(e, 0).sub(P(-e, 0)).normalize(), Y = P(0, e).sub(P(0, -e)), Z = X.clone().cross(Y).normalize(); Y.copy(Z).cross(X).normalize();
      k.matrixAutoUpdate = false; k.matrix.makeBasis(X.multiplyScalar(p.s[0]), Y.multiplyScalar(p.s[1]), Z.multiplyScalar(p.t)).setPosition(...scl(f.c, r));
      h.add(k);
      for (const [role, geo] of kitGeo(p.k)) { put(k, geo, role === 'm' ? p.role : role, false); }
    }
    if (glow && (p.role === 'l' || F.KIT[p.k]?.draw)) {
      const lc = (D.LIGHTS.find(l => l.id === fin.light) || D.LIGHTS[0]).c, f = F.frame(p), s = glow(lc, p.k === 'plate' ? .1 : .07); s.position.set(...scl(f.c, F.radius(c, f.c) + p.lift + .02)); s.material.opacity = Math.min(1, .1 + power * .6); h.add(s); lights.push(s);
    }
  }
  return { group: g, lights };
}
export function buildForge(c, pc, power, glow) {
  const g = new T.Group(), lights = [];
  g.add(buildShell(c, pc, power));
  c.parts.forEach((p, i) => { const b = buildPart(c, p, i, pc, power, glow); g.add(b.group); lights.push(...b.lights); });
  return { group: g, lights };
}
export const dispose = o => o.traverse(m => { if (m.userData.own) m.geometry.dispose(); });
