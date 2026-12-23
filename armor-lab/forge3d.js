// Armor Lab's part creator in 3D (round 2, 23 Dec): forge.js's shell and
// pieces turned into three.js models, with the surfaces that make them look
// built: every plate has a bevelled edge worn a little brighter than its
// face, a dark seam round it where it meets the shell, and brushed metal,
// carbon weave, leather grain or foam pores in its skin, all made in code.
import * as THREE from 'three';
import { lit as shine } from './lights3d.js';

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
const DART = new T.MeshStandardMaterial({ color: '#f08a1e', roughness: .8 });   // a foam dart's tip
const mats = new Map(), RUST = new T.Color('#7d3f1e');
export function forgeLook(pc, role, power) {
  const m = D.mat(pc.mat), paint = D.PAINTS.find(p => p.id === pc.paint) || D.PAINTS[0], light = (D.LIGHTS.find(l => l.id === pc.light) || D.LIGHTS[0]).c;
  const lit = role === 'l' || role === 'g', key = [role, pc.mat, pc.paint, pc.wear, lit ? light + Math.round(power * 10) + (role === 'l' && pc.beat || '') : ''].join('|');
  if (mats.has(key)) return mats.get(key);
  let mat;
  if (role === 'o') return DART;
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
  if (lit) { shine(mat, role === 'l' ? pc.beat : 'steady'); mat.userData.glass = role === 'g'; } mats.set(key, mat); return mat;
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

// The shell, and a rolled edge round each opening. fine: 1 in the creator;
// less on the suit, or while a finger is pushing (drawn again every frame).
// a shield: its outline (square to round by p, drawn in to a point below by
// cut) filled with rings from the middle, a rolled edge, and a flat back
function slabEdge(b, i, n) {
  const t = i / n * Math.PI * 2, C = Math.cos(t), S = Math.sin(t), q = 2 / (b.p || 2), y = Math.sign(S) * Math.pow(Math.abs(S), q);
  let x = Math.sign(C) * Math.pow(Math.abs(C), q); if (b.cut && y < .1) x *= 1 - b.cut * Math.pow((.1 - y) / 1.1, 1.7);
  return [x * b.w, y * b.h];
}
function slabGeo(c, fine) {
  const b = c.base, n = Math.round(112 * fine / 4) * 4, V = Math.round(34 * fine), t = tris(), back = tris(), rim = tris(), E = Array.from({ length: n }, (_, i) => slabEdge(b, i, n)), rows = [];
  for (let j = 0; j <= V; j++) { const k = j / V; rows.push(E.map(([x, y]) => { const X = x * k, Y = y * k; return t.add(F.point(c, [X / F.R0, Y / F.R0, 1]), [X * 10, Y * 10]); })); }
  for (let j = 0; j < V; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; t.face(rows[j][i], rows[j + 1][i], rows[j + 1][m]); t.face(rows[j][i], rows[j + 1][m], rows[j][m]); }
  // the back follows the front, so a domed shield is hollow behind
  const o = back.add([0, 0, F.point(c, [0, 0, 1])[2] - b.d], [0, 0], .6), mid = E.map(([x, y]) => { const v = F.point(c, [x * .5 / F.R0, y * .5 / F.R0, 1]); return back.add([v[0], v[1], v[2] - b.d], [x * 5, y * 5], .6); }), out = E.map(([x, y]) => { const v = F.point(c, [x / F.R0, y / F.R0, 1]); return back.add([v[0], v[1], v[2] - b.d], [x * 10, y * 10], .6); });
  for (let i = 0; i < n; i++) { const m = (i + 1) % n; back.face(o, mid[m], mid[i]); back.face(mid[i], out[m], out[i]); back.face(mid[i], mid[m], out[m]); }
  const loop = (k, h) => E.map(([x, y]) => { const l = Math.hypot(x, y) || 1, v = F.point(c, [x / F.R0, y / F.R0, 1]); return [v[0] + x / l * k, v[1] + y / l * k, v[2] + h]; }), u = v => E.map((_, i) => [i / n * 14, v]), L = [loop(-.012, .001), loop(-.004, .006), loop(.004, .002), loop(.005, -b.d * .6), loop(-.002, -b.d - .003), loop(-.012, -b.d)];
  for (let i = 0; i < 5; i++) rim.band(L[i + 1], L[i], u(i * .1 + .1), u(i * .1), i === 1 ? 1.3 : 1, i === 1 ? 1.3 : 1);
  return { shell: t.geo(), rim: rim.geo(), back: back.geo() };
}
// a closed tube: the sides, and both ends
function capGeo(c, fine) {
  const b = c.base, NU = Math.round(96 * fine / 4) * 4, ups = [...Array.from({ length: 6 }, (_, i) => -200 + i * 19.6), ...Array.from({ length: Math.max(4, Math.round(30 * fine)) + 1 }, (_, i, a) => -99.99 + 199.98 * i / Math.max(4, Math.round(30 * fine))), ...Array.from({ length: 6 }, (_, i) => 102 + i * 19.6)], g = [tris(), tris(), tris()], R = F.nom(b);
  // three strips, so the edge of each end is crisp
  const put = (T_, list) => { const rows = list.map(e => Array.from({ length: NU + 1 }, (_, i) => { const a = i / NU * 360 - 180; return T_.add(F.point(c, F.dirOf(a, e, b)), Math.abs(e) >= 100 ? [Math.sin(a * F.DEG) * R * (2 - Math.abs(e) / 100) * 10, Math.cos(a * F.DEG) * R * (2 - Math.abs(e) / 100) * 10] : [a * F.DEG * R * 10, e / 100 * b.h * 10], Math.abs(Math.abs(e) - 100) < 1 ? 1.25 : 1); })); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < NU; i++) { const A = rows[j][i], B = rows[j][i + 1], P = rows[j + 1][i], Q = rows[j + 1][i + 1]; T_.face(A, B, Q); T_.face(A, Q, P); } };
  put(g[0], [...ups.filter(e => e < -100), -100.001]); put(g[1], ups.filter(e => Math.abs(e) < 100)); put(g[2], [100.001, ...ups.filter(e => e > 100), 199.9]);
  return { shell: g[1].geo(), ends: [g[0].geo(), g[2].geo()] };
}
function shellGeo(c, neck, fine) {
  if (F.isSlab(c.base)) return slabGeo(c, fine);
  if (c.base.cap) return capGeo(c, fine);
  const tube = F.isTube(c.base), NU = Math.round(128 * fine / 4) * 4, NV = Math.round((tube ? 56 : 72) * fine), t = tris(), rows = [], lo = tube ? -100 : neck;
  const R = F.nom(c.base), closed = !tube && neck <= -89;
  for (let j = 0; j <= NV; j++) {
    const e = lo + ((tube ? 100 : 90) - lo) * j / NV, row = [];
    for (let i = 0; i <= NU; i++) { const a = i / NU * 360 - 180, d = F.dirOf(a, tube ? e : Math.max(-89.9, Math.min(e, 89.9)), c.base); row.push(t.add(F.point(c, d), [a * F.DEG * R * 10, tube ? e / 100 * c.base.h * 10 : e * F.DEG * R * 10], j < 2 && !closed ? .75 : 1)); }
    rows.push(row);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = rows[j][i], b = rows[j][i + 1], p = rows[j + 1][i], q = rows[j + 1][i + 1]; t.face(a, b, q); t.face(a, q, p); }
  const g = t.geo(), n = g.attributes.normal;
  // the back seam's two edges share their light, or it shows as a line
  for (const row of rows) { const a = row[0], b = row[NU], x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  if (closed) return { shell: g, rim: null };
  const rim = tris(), k = Math.min(1, R / .13), step = tube ? .6 * F.R0 / c.base.h : 1;   // degrees on a ball, percent up on a tube
  for (const [end, s] of tube ? [[-100, 1], [100, -1]] : [[neck, 1]]) {
    const loop = (dr, de) => Array.from({ length: NU }, (_, i) => F.point(c, F.dirOf(i / NU * 360, end + de * s * step * k, c.base), dr * k)), u = Array.from({ length: NU }, (_, i) => [i / NU * 9, 0]);
    const L = [loop(-.006, -1), loop(.001, -2.6), loop(.006, -1.6), loop(.006, 1.4), loop(-.001, 2.4)]; if (s < 0) L.reverse();
    for (let i = 0; i < 4; i++) rim.band(L[i], L[i + 1], u, u.map(q => [q[0], .1 * (i + 1)]), 1.1, 1.1);
  }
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
function plateGeo(c, p, flip, fine) {
  const f = F.frame(p, c.base), P = F.outline(p), seen = d => flip ? [-d[0], d[1], d[2]] : d;
  // on the far side the shell may differ, so it's measured there and mirrored
  const place = (q, h) => { const d = seen(F.toDir(f, q[0], q[1])), v = F.point(c, d, p.lift + h); return flip ? [-v[0], v[1], v[2]] : v; };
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
  const g = fill(top, fine < .4 ? .22 : fine < 1 ? .13 : .07), ids = g.pts.map(q => body.add(place(q, p.t), uv(q)));
  g.tr.forEach(t => body.face(ids[t[0]], ids[t[1]], ids[t[2]]));
  return { body: body.geo(), seam: thin ? null : seam.geo() };
}
function lineGeo(c, p, flip, fine) {
  const f = F.frame(p, c.base), P = F.outline(p).map(q => { const d = F.toDir(f, q[0], q[1]), v = F.point(c, flip ? [-d[0], d[1], d[2]] : d, p.lift + p.t * .35); return new T.Vector3(flip ? -v[0] : v[0], v[1], v[2]); });
  return shade(new T.TubeGeometry(new T.CatmullRomCurve3(P), Math.max(8, Math.round(P.length * (fine < 1 ? 1 : 2))), p.t, fine < 1 ? 6 : 8, false));
}
// texture places in decimetres, for shapes that come with other ones
function grain(g, x, y = x) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * x, u.getY(i) * y); return g; }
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
  return shade(grain(g, 10));
}
const cut = (pts, d, bev = .0025) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return shade(grain(g, 10)); };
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
  // lights to put on (23 Dec): a strip, a ring, three bars, a row of dots
  strip: () => [['d', slab(.014, .12, .006, .006)], ['l', mv(slab(.006, .108, .005, .003), 0, 0, .005)]],
  halo: () => [['d', new T.TorusGeometry(.032, .0055, 10, 40)], ['l', mv(new T.TorusGeometry(.032, .0036, 10, 40), 0, 0, .004)]],
  bars: () => [['d', slab(.07, .058, .005, .008)], ...[-1, 0, 1].map(i => ['l', mv(slab(.054, .008, .005, .003), 0, i * .016, .005)])],
  dots: () => [['d', slab(.016, .12, .005, .007)], ...[-2, -1, 0, 1, 2].map(i => ['l', mv(new T.SphereGeometry(.0056, 14, 8, 0, 6.3, 0, UP), 0, i * .0225, .003, UP)])],
  eye: () => [['d', slab(.056, .024, .004, .01)], ['l', mv(cut([[-.022, -.004], [.02, -.007], [.024, .006], [-.004, .006]], .004, .001), 0, 0, .004)]],
  pod: () => [['m', mv(Cyl(.034, .038, .014, 36), 0, 0, .007, UP)], ['t', mv(new T.TorusGeometry(.031, .004, 10, 36), 0, 0, .014)], ['d', mv(Cyl(.024, .024, .004, 30), 0, 0, .014, UP)], ...[0, 1, 2, 3, 4, 5].map(i => ['t', mv(new T.BoxGeometry(.004, .017, .004), Math.sin(i * 1.047) * .0135, Math.cos(i * 1.047) * .0135, .017, 0, 0, -i * 1.047)]), ['m', mv(Cyl(.007, .008, .008), 0, 0, .017, UP)]],
  rivet: () => [['m', mv(new T.SphereGeometry(.0052, 14, 8, 0, 6.3, 0, UP).scale(1, .7, 1), 0, 0, 0, UP)]],
  strap: () => [['m', slab(.022, .07, .005, .003)], ['t', slab(.031, .004, .009, .001).translate(0, .012, 0)], ['t', slab(.031, .004, .009, .001).translate(0, -.012, 0)], ['t', slab(.004, .028, .009, .001).translate(-.0145, 0, 0)], ['t', slab(.004, .028, .009, .001).translate(.0145, 0, 0)], ['t', mv(Cyl(.0015, .0015, .022, 8), .001, .001, .0085, 0, 0, UP)]],
  hose: () => [['t', mv(Cyl(.0125, .0125, .012), 0, 0, .006, UP)], ['m', taper([[0, 0, .004], [.004, -.004, .024], [.03, -.012, .032], [.06, -.01, .016], [.072, 0, -.012]], .008, .008, 26)], ['t', mv(Cyl(.0125, .0125, .01), .068, -.001, -.003, UP)]],
  antenna: () => [['m', mv(Cyl(.008, .01, .014), 0, 0, .007, UP)], ['t', taper([[0, 0, .01], [0, .02, .02], [-.004, .13, .012]], .0028, .0012)], ['l', mv(new T.SphereGeometry(.0045, 12, 8), -.004, .132, .012)]],
  ear: () => [['m', mv(cut([[-.034, 0], [.034, 0], [.012, .066], [0, .078], [-.012, .062]], .012, .005), 0, 0, -.004, UP)], ['t', mv(cut([[-.018, .006], [.018, .006], [.004, .052], [-.004, .052]], .004, .002), 0, .009, 0, UP)]],
  barrel: () => [['t', mv(Cyl(.014, .016, .02), 0, 0, .01, UP)], ['m', mv(new T.LatheGeometry([[.0105, .015], [.0105, .06], [.0125, .062], [.0125, .07], [.0105, .072], [.0105, .124], [.015, .127], [.015, .148], [.0135, .15], [.0085, .15], [.0085, .12]].map(p => new T.Vector2(...p)), 22), 0, 0, 0, UP)], ['d', mv(new T.CircleGeometry(.0085, 16), 0, 0, .135)], ...[0, 1, 2, 3].map(i => ['d', mv(new T.BoxGeometry(.0035, .0035, .012), Math.sin(i * 1.571) * .0142, Math.cos(i * 1.571) * .0142, .137)])],
  laser: () => [['t', mv(Cyl(.018, .021, .018), 0, 0, .009, UP)], ['m', mv(Cyl(.012, .015, .06), 0, 0, .045, UP)], ...[.03, .046, .062].map(z => ['l', mv(new T.TorusGeometry(.0155, .0026, 8, 24), 0, 0, z)]), ['m', mv(Cyl(.02, .013, .03, 8), 0, 0, .09, UP)], ['t', mv(new T.TorusGeometry(.0185, .003, 8, 8), 0, 0, .106)], ['l', mv(new T.SphereGeometry(.013, 16, 10), 0, 0, .104)], ...[0, 1, 2].map(i => ['t', mv(new T.BoxGeometry(.004, .006, .05), Math.sin(i * 2.094) * .021, Math.cos(i * 2.094) * .021, .092, 0, 0, -i * 2.094)])],
  dart: () => [['m', mv(Cyl(.013, .014, .06), 0, 0, .03, UP)], ['d', mv(new T.CircleGeometry(.0095, 18), 0, 0, .0605)], ['o', mv(new T.CapsuleGeometry(.0065, .03, 4, 10), 0, 0, .062, UP)]],
  mortar: () => [['t', mv(Cyl(.036, .04, .02), 0, 0, .01, UP)], ['m', mv(new T.LatheGeometry([[.03, .015], [.032, .08], [.038, .09], [.038, .118], [.034, .124], [.026, .124], [.026, .06]].map(p => new T.Vector2(...p)), 28), 0, 0, 0, UP)], ['d', mv(new T.CircleGeometry(.026, 24), 0, 0, .09)], ['t', mv(new T.TorusGeometry(.033, .003, 8, 28), 0, 0, .05)]],
  toot: () => [['t', mv(Cyl(.014, .018, .02), 0, 0, .01, UP)], ['m', mv(new T.LatheGeometry([[.01, .012], [.011, .05], [.016, .075], [.03, .1], [.052, .122], [.05, .124], [.028, .103], [.012, .075]].map(p => new T.Vector2(...p)), 32), 0, 0, 0, UP)], ['t', mv(new T.TorusGeometry(.051, .003, 8, 32), 0, 0, .123)], ['d', mv(new T.CircleGeometry(.013, 20), 0, 0, .078)]],
  sword: () => { const e = [[-.027, 0], [.027, 0], [.025, .5], [.017, .62], [0, .7], [-.017, .62], [-.025, .5]]; return [['m', mv(cut(e, .003, .0075), 0, 0, 0, UP)], ['t', mv(cut([[-.006, .02], [.006, .02], [.004, .5], [0, .54], [-.004, .5]], .0135, .0012), 0, 0, 0, UP)]]; },
  axe: () => [['t', mv(Cyl(.024, .024, .07, 8), 0, 0, -.006)], ['m', mv(cut([[.012, .03], [.05, .035], [.1, .085], [.14, .1], [.155, .05], [.158, 0], [.155, -.05], [.14, -.1], [.1, -.085], [.05, -.035], [.012, -.03]], .006, .008), 0, 0, 0, 0, -UP)], ['t', mv(cut([[.05, .02], [.1, .05], [.1, -.05], [.05, -.02]], .02, .002), 0, 0, 0, 0, -UP)]],
  hammer: () => [['t', mv(Cyl(.03, .03, .06, 8), 0, 0, -.004)], ['m', slab(.09, .09, .1, .014).translate(0, 0, .022)], ['t', slab(.102, .102, .02, .012).translate(0, 0, .105)], ['t', slab(.1, .1, .012, .012).translate(0, 0, .03)]],
  point: () => [['t', mv(Cyl(.013, .016, .05), 0, 0, .02, UP)], ['m', mv(cut([[-.008, .035], [-.032, .08], [-.024, .11], [0, .2], [.024, .11], [.032, .08], [.008, .035]], .003, .006), 0, 0, 0, UP)]],
  grip: () => { const g = mv(cut([[-.018, 0], [.02, 0], [.012, .04], [.016, .085], [-.012, .094], [-.022, .05]], .02, .006), 0, 0, 0, UP, 0, UP); return [['m', g], ['t', mv(new T.TorusGeometry(.02, .003, 8, 20, 3.3), 0, .042, .004, 0, UP, 0)]]; },
  stock: () => [['m', mv(cut([[-.014, 0], [.02, 0], [.018, .06], [.04, .12], [.042, .19], [-.028, .19], [-.022, .1]], .024, .006), 0, 0, 0, UP, 0, UP)], ['t', slab(.035, .078, .012, .006).translate(0, -.008, .186)]],
  scope: () => [['t', mv(new T.BoxGeometry(.014, .05, .018), 0, 0, .008)], ['m', mv(Cyl(.015, .015, .09), 0, 0, .03)], ['m', mv(Cyl(.021, .016, .025), 0, .052, .03)], ['m', mv(Cyl(.016, .019, .02), 0, -.05, .03)], ['g', mv(new T.SphereGeometry(.0185, 18, 8, 0, 6.3, 0, UP).scale(1, .35, 1), 0, .064, .03)], ['t', mv(Cyl(.007, .007, .014), 0, .005, .046, UP)]],
  drum: () => [['m', mv(Cyl(.042, .042, .034, 30), 0, 0, .04, 0, 0, UP)], ['t', mv(new T.TorusGeometry(.036, .003, 8, 30), .0175, 0, .04, 0, UP)], ['t', mv(new T.TorusGeometry(.036, .003, 8, 30), -.0175, 0, .04, 0, UP)], ['d', mv(Cyl(.012, .012, .038, 16), 0, 0, .04, 0, 0, UP)], ['t', slab(.034, .034, .014)]],
  core: () => [['t', mv(Cyl(.046, .05, .012, 6), 0, 0, .006, UP)], ['m', mv(new T.TorusGeometry(.036, .006, 10, 6), 0, 0, .013)], ['l', mv(Cyl(.03, .033, .012, 6), 0, 0, .009, UP)], ...[0, 1, 2].map(i => ['t', mv(new T.BoxGeometry(.06, .003, .003), 0, 0, .0155, 0, 0, i * 1.047 + .52)])],
  jet: () => [['t', mv(Cyl(.02, .024, .014), 0, 0, .007, UP)], ['m', mv(new T.LatheGeometry([[.014, .01], [.016, .022], [.024, .036], [.03, .054], [.027, .054], [.02, .034], [.012, .022]].map(p => new T.Vector2(...p)), 26), 0, 0, 0, UP)], ['d', mv(new T.CircleGeometry(.02, 20), 0, 0, .03)], ['l', mv(new T.TorusGeometry(.0245, .0022, 8, 26), 0, 0, .046)]],
  wing: () => [['t', mv(Cyl(.018, .022, .02), 0, 0, .01, UP)], ['m', taper([[0, 0, .01], [.05, .09, .05], [.16, .19, .06], [.36, .2, .05]], .012, .004)], ...[[.05, .07, -.12, .3], [.12, .15, -.16, .36], [.21, .185, -.13, .33], [.3, .195, -.08, .26]].map(([x, y, dx, l], i) => ['m', mv(cut([[0, 0], [.055, .004], [.03 - dx * .2, -l * .8], [-.012 - dx * .2, -l]], .003, .0012), x, y, .054 - i * .002)]), ...[[.09, .11, .22], [.17, .17, .22], [.26, .19, .18]].map(([x, y, l]) => ['t', mv(cut([[0, 0], [.05, .003], [.036, -l]], .002, .001), x, y, .05)])],
  blade: () => [['t', slab(.02, .05, .008)], ['m', mv(cut([[-.006, 0], [.006, 0], [.004, .1], [-.002, .15], [-.007, .09]], .002, .0016), 0, -.01, .014, .35)]],
  // plane parts: the wing spans out along z, its front edge up
  aero: () => { const out = (p, d, z = 0) => mv(cut(p, d, d * .3), z, 0, 0, 0, -UP); return [['m', out([[-.02, -.1], [-.02, .12], [.42, .055], [.53, .03], [.55, .005], [.53, -.035], [.4, -.05]], .02)], ['t', out([[.06, -.1], [.06, -.075], [.4, -.03], [.4, -.052]], .026)], ['t', out([[0, .1], [0, .126], [.42, .062], [.42, .046]], .025)], ['d', out([[.2, -.07], [.2, .085], [.204, .085], [.204, -.07]], .0275)], ['l', mv(new T.SphereGeometry(.011, 14, 10), 0, 0, .548)]]; },
  tail: () => { const f = s => mv(cut([[0, .01], [.15 * s, -.055], [.15 * s, -.09], [0, -.1]], .009, .003), 0, -.24, .045); return [['m', taper([[0, .05, .025], [0, -.1, .05], [0, -.35, .045]], .036, .012)], ['m', f(1)], ['m', f(-1)], ['m', mv(cut([[0, .02], [.14, -.07], [.15, -.11], [0, -.11]], .009, .003), 0, -.23, .045, 0, -UP)], ['l', mv(new T.SphereGeometry(.009, 12, 8), 0, -.355, .045)]]; },
  prop: () => [['t', mv(Cyl(.03, .034, .012), 0, 0, .006, UP)], ['m', mv(new T.SphereGeometry(.026, 22, 12, 0, 6.3, 0, UP).scale(1, 2, 1), 0, 0, .022, UP)], ...[0, 1, 2].map(i => ['m', mv(cut([[-.011, .01], [.012, .01], [.023, .09], [.012, .165], [-.006, .17], [-.016, .09]], .004, .0015).rotateY(.35), 0, 0, .03, 0, 0, i * 2.0944)]), ...[0, 1, 2].map(i => ['l', mv(new T.BoxGeometry(.017, .008, .0075), -Math.sin(i * 2.0944) * .158, Math.cos(i * 2.0944) * .158, .03, 0, 0, i * 2.0944)])],
  engine: () => [['t', slab(.03, .13, .02)], ['m', shade(grain(new T.LatheGeometry([[.03, -.12], [.041, -.075], [.05, -.01], [.052, .06], [.047, .1], [.041, .1], [.04, .07]].map(p => new T.Vector2(...p)), 32), 6, 3)).translate(0, 0, .055)], ['d', mv(new T.CircleGeometry(.041, 28), 0, .075, .055, -UP)], ...[0, 1, 2, 3, 4, 5].map(i => ['t', mv(new T.BoxGeometry(.008, .003, .038), Math.sin(i * 1.047) * .02, .079, .055 + Math.cos(i * 1.047) * .02, 0, i * 1.047)]), ['t', mv(new T.SphereGeometry(.01, 14, 8), 0, .08, .055)], ['l', mv(new T.TorusGeometry(.029, .004, 8, 28), 0, -.12, .055, UP)]],
  cape: () => { const g = new T.PlaneGeometry(.4, .92, 24, 30), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), k = .5 - a.getY(i) / .92; a.setXYZ(i, x * (.75 + k * .55), -k * .92 + .02, .02 + Math.cos(x * 34) * .013 * (.3 + k) + k * .1 - k * k * .06); } g.computeVertexNormals(); return [['m', shade(grain(g, 4, 9))], ['t', mv(new T.SphereGeometry(.018, 16, 10), -.14, .012, .024)], ['t', mv(new T.SphereGeometry(.018, 16, 10), .14, .012, .024)]]; },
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

// a strap all the way round an arm, a leg or the waist, with its buckle
function bandGeo(c, p) {
  const g = tris(), n = 72, half = 11 * p.s[1] * .15 / c.base.h * .9, th = .005 * p.t, loop = (de, h) => Array.from({ length: n }, (_, i) => F.point(c, F.dirOf(i / n * 360, p.at[1] + de, c.base), p.lift + h)), u = v => Array.from({ length: n }, (_, i) => [i / n * 9 * F.nom(c.base) / .15, v]);
  const L = [loop(half, 0), loop(half, th * .7), loop(half * .8, th), loop(-half * .8, th), loop(-half, th * .7), loop(-half, 0)];
  for (let i = 0; i < 5; i++) g.band(L[i + 1], L[i], u(i * .1 + .1), u(i * .1), i === 1 || i === 3 ? 1.3 : 1, i === 1 || i === 3 ? 1.3 : 1);
  return [['m', g.geo()]];
}
// plates hanging from the bottom of a breastplate, each over the next
function skirtGeo(c, p) {
  const out = { m: tris(), t: tris() }, N = 10, len = .15 * p.s[1], open = .045 * p.s[0], th = .004 * p.t, b = c.base, y0 = p.at[1];
  for (let i = 0; i < N; i++) {
    const a0 = i * 360 / N - 20, a1 = (i + 1) * 360 / N - 12 + 18, up = i % 2 ? .006 : 0, U = 6, V = 6;
    for (const [role, inn, h0] of [['t', 0, 0], ['m', .1, th * .8]]) {
      const G = out[role], rows = [];
      for (let k = 0; k <= V; k++) { const v = inn * .4 + (1 - inn) * k / V, row = []; for (let m = 0; m <= U; m++) { const w = inn + (1 - 2 * inn) * m / U, a = a0 + (a1 - a0) * w, d = F.dirOf(a, y0, b), r = F.radius(c, d) + .008 + up + h0 + open * v; row.push(G.add([d[0] * r, d[1] * F.R0 - len * v * (1 - .16 * Math.pow(Math.abs(w * 2 - 1), 3) * v), d[2] * r], [a / 60, v], m === 0 || m === U || k === V ? 1.35 : 1)); } rows.push(row); }
      for (let k = 0; k < V; k++) for (let m = 0; m < U; m++) { G.face(rows[k][m], rows[k + 1][m], rows[k + 1][m + 1]); G.face(rows[k][m], rows[k + 1][m + 1], rows[k][m + 1]); }
    }
  }
  return [['t', out.t.geo()], ['m', out.m.geo()]];
}
const WOOD = new Set();   // parts of an add-on that are wrapped in leather whatever its finish
// a sword's crossguard, from either side of the handle
function guardGeo(c, p) {
  const y = p.at[1] / 100 * c.base.h, w = .1 * p.s[0], g = [['m', taper([[-w, y + .016, 0], [-w * .5, y, 0], [0, y - .002, 0], [w * .5, y, 0], [w, y + .016, 0]], .011 * p.t, .011 * p.t)], ...[-1, 1].map(s => ['t', shade(new T.SphereGeometry(.015 * p.t, 16, 10).translate(s * w, y + .016, 0))]), ['t', shade(new T.BoxGeometry(.045 * p.t, .024, .04 * p.t).translate(0, y, 0))]];
  return g;
}
const WRAP = { guard: guardGeo, crest: crestGeo, brim: brimGeo, band: bandGeo, skirt: skirtGeo };

// ---------- The whole part ----------
// buildForge(custom, pc, power, glow): a group; every piece's meshes carry
// userData.part, its place in the list (-1 the shell), so a tap finds it.
const NECKS = c => c.neck ?? F.NECK;
export function buildShell(c, pc, power, fine = 1) {
  const g = new T.Group(), s = shellGeo(c, NECKS(c), fine), sp = { ...pc, ...(c.fin || {}) };
  for (const [geo, role] of [[s.shell, 'm'], [s.rim, 't'], [s.back, 't'], ...(s.ends || []).map(q => [q, 'm'])]) { if (!geo) continue; const m = new T.Mesh(geo, forgeLook(sp, role, power)); m.userData.part = -1; m.userData.own = true; g.add(m); }
  return g;
}
export function buildPart(c, p, i, pc, power, glow, fine = 1) {
  const g = new T.Group(), fin = { ...pc, ...(p.fin || {}) }, lights = [], jets = [], spins = [];
  const put = (parent, geo, role, own) => { const m = new T.Mesh(geo, forgeLook(fin, role, power)); m.userData.part = i; m.userData.own = own; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  for (const side of p.both ? [1, -1] : [1]) {
    const h = new T.Group(); h.scale.x = side; g.add(h);
    if (p.k === 'plate') { const q = plateGeo(c, p, side < 0, fine); put(h, q.body, p.role, true); if (q.seam) put(h, q.seam, 'd', true); }
    else if (p.k === 'line') put(h, lineGeo(c, p, side < 0, fine), p.role, true);
    else if (WRAP[p.k]) for (const [role, geo] of WRAP[p.k](c, p)) { const m = put(h, geo, role === 'm' ? p.role : role, true); if (p.k === 'crest' && role === 't') m.material = forgeLook(pc, 't', power); }
    else {
      const q = F.stand(c, p, side), k = new T.Group(), [X, Y, Z, at] = [q.X, q.Y, q.Z, q.at].map(v => new T.Vector3(...v));
      k.matrixAutoUpdate = false; k.matrix.makeBasis(X.multiplyScalar(p.s[0]), Y.multiplyScalar(p.s[1]), Z.multiplyScalar(p.t)).setPosition(at);
      h.add(k); const r = F.KIT[p.k]?.spin ? new T.Group() : k; if (r !== k) { k.add(r); spins.push(r); }   // a propeller turns by itself
      for (const [role, geo] of kitGeo(p.k)) { if (WOOD.has(geo)) { const m = put(r, geo, 'm', false); m.material = forgeLook({ mat: 'leather', paint: 'none', wear: pc.wear }, 'm', power); continue; } put(r, geo, role === 'm' ? p.role : role, false); }
    }
    const K = F.KIT[p.k];
    if (glow && p.k !== 'line' && (p.role === 'l' || K?.draw || K?.lit)) {
      const lc = (D.LIGHTS.find(l => l.id === fin.light) || D.LIGHTS[0]).c, d = F.frame(p, c.base).c, v = F.point(c, side < 0 ? [-d[0], d[1], d[2]] : d, p.lift + (K?.jet ? .06 * p.t : .02)), w = K?.glowAt && F.stand(c, p, side), s = glow(lc, K?.lit ? .2 : K?.jet ? .09 * p.s[0] : Math.min(.1, F.nom(c.base) * .6), fin.beat); s.position.set(side < 0 ? -v[0] : v[0], v[1], v[2]); if (w) s.position.set(...[0, 1, 2].map(i => (w.at[i] + w.X[i] * K.glowAt[0] * p.s[0] + w.Y[i] * K.glowAt[1] * p.s[1] + w.Z[i] * K.glowAt[2] * p.t) * (i || side > 0 ? 1 : -1))); s.material.opacity = Math.min(1, .1 + power * .6); h.add(s); (K?.jet ? jets : lights).push(s);
    }
  }
  return { group: g, lights, jets, spins };
}
export function buildForge(c, pc, power, glow, fine = 1) {
  const g = new T.Group(), lights = [], jets = [];
  g.add(buildShell(c, pc, power, fine));
  c.parts.forEach((p, i) => { const b = buildPart(c, p, i, pc, power, glow, fine); g.add(b.group); lights.push(...b.lights); jets.push(...b.jets); });
  return { group: g, lights, jets };
}

// ---------- On the suit ----------
// A whole suit is a dozen and a half made parts of up to forty pieces each:
// as it is, over a thousand separate things to draw, twice with shadows. On
// the suit each part is melted into one mesh a material, and kept until the
// part or its finish changes, so changing one thing doesn't build them all.
function melt(root) {
  root.updateMatrixWorld(true);
  const by = new Map(), v = new T.Vector3(), nm = new T.Matrix3();
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!by.has(o.material)) by.set(o.material, { p: [], n: [], u: [], c: [], i: [] });
    const B = by.get(o.material), g = o.geometry, a = g.attributes, base = B.p.length / 3, turned = o.matrixWorld.determinant() < 0; nm.getNormalMatrix(o.matrixWorld);
    for (let k = 0; k < a.position.count; k++) { v.fromBufferAttribute(a.position, k).applyMatrix4(o.matrixWorld); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, k).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(a.uv ? a.uv.getX(k) : 0, a.uv ? a.uv.getY(k) : 0); if (a.color) B.c.push(a.color.getX(k), a.color.getY(k), a.color.getZ(k)); else B.c.push(1, 1, 1); }
    const n = g.index ? g.index.count : a.position.count, at = k => base + (g.index ? g.index.getX(k) : k);
    for (let k = 0; k < n; k += 3) turned ? B.i.push(at(k), at(k + 2), at(k + 1)) : B.i.push(at(k), at(k + 1), at(k + 2));
  });
  const out = new T.Group();
  for (const [m, B] of by) { const g = new T.BufferGeometry(); for (const [k, l, n] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.u, 2], ['color', B.c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(l, n)); g.setIndex(B.i); const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; out.add(q); }
  return out;
}
const kept = new WeakMap();
// One made part for the suit: { group, lights, jets }, a fresh copy each time.
export function wornForge(c, pc, power, glow, fine) {
  const key = [c.rev || 0, c.parts.length, pc.mat, pc.paint, pc.wear, pc.light, pc.beat || '', Math.round(power * 10), fine].join('|');
  let k = kept.get(c);
  if (!k || k.key !== key) {
    if (k) k.mesh.children.forEach(m => m.geometry.dispose());
    const b = buildForge(c.parts.some(p => F.KIT[p.k]?.spin) ? { ...c, parts: c.parts.filter(p => !F.KIT[p.k]?.spin) } : c, pc, power, glow, fine || (F.nom(c.base) > .12 ? .5 : .32)),   // an arm is a few dozen pixels wide out there
      sprites = [...b.lights.map(s => [s, 0]), ...b.jets.map(s => [s, 1])];
    b.group.updateMatrixWorld(true);
    k = { key, mesh: melt(b.group), glows: sprites.map(([s, jet]) => ({ s, jet, at: s.getWorldPosition(new T.Vector3()) })) };
    dispose(b.group); kept.set(c, k);
  }
  const group = new T.Group(), lights = [], jets = [], spins = [];
  // what turns can't be melted in with the rest
  c.parts.forEach((p, i) => { if (!F.KIT[p.k]?.spin) return; const q = buildPart(c, p, i, pc, power, null, .5); group.add(q.group); spins.push(...q.spins); });
  for (const m of k.mesh.children) { const q = new T.Mesh(m.geometry, m.material); q.castShadow = q.receiveShadow = true; group.add(q); }
  for (const { s, jet, at } of k.glows) { const q = s.clone(); q.material = s.material.clone(); q.position.copy(at); group.add(q); (jet ? jets : lights).push(q); }
  return { group, lights, jets, spins };
}
// each metal's grain, to be made ahead
export const grains = () => [...new Set(['metal', ...Object.values(KIND)])].map(k => () => { skin(k); });
export const dispose = o => o.traverse(m => { if (m.userData.own) m.geometry.dispose(); if (m.material?.userData?.mine) m.material.dispose(); });
