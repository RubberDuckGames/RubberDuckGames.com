// Steam Line's land in 3D: ground, water, trees, tunnel mouths and bridges.
// How high it all is comes from lie.js. The ground is in blocks of 8 squares
// by 8, so laying track makes only the ones it touches again.
import * as T3 from 'three';
import { U, wx, wz } from './place3d.js';
import { ground, real, stuff, leaves, bothSides } from '../shared/stuff3d.js';

const B = 8, SUB = 4, Q = Math.PI / 2, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), FOOT = { foot: 0, vary: .25 };
const mixed = (x, y, s) => LIE.rough(x, y, s);

export function makeLand(scene, q) {
  const root = new T3.Group(); scene.add(root); let lie = null, blocks = [], bw = 0, bh = 0, mapOf = null, plan = null, mat = null, water = null, trees = [], stones = new T3.Group(), cards = new T3.Group(), dotsFor = null; root.add(stones, cards);
  const heightAt = (x, z) => lie ? lie.height(x / U + W / 2, z / U + H / 2) : 0;

  // what the ground's made of, a dot a quarter square: red is worn to dirt,
  // green is shade (land not bought yet), blue is sand
  const EDGE = 12;   // squares of land past the map's edge
  function paint(squares) {
    const n = plan.n, d = plan.image.data; const one = (x, y) => {
      const i = (y * n + x) * 4, X = (x + .5) / n * plan.size / U - plan.size / U / 2 + W / 2, Y = (y + .5) / n * plan.size / U - plan.size / U / 2 + H / 2, u = clamp(Math.floor(X), 0, W - 1), v = clamp(Math.floor(Y), 0, H - 1), k = idx(u, v), c = TER[k];
      const near = c === 'b' ? 1 : c === 's' || c === 'w' ? .8 : 0, rock = c === 'h' ? .25 : c === 'm' || c === 'c' ? 1 : 0;
      d[i] = 255 * Math.max(rock, maskAt(k) && !tunnel(c) ? .45 : 0, c === 'w' ? .8 : 0); d[i + 1] = G && !owned(k) ? 150 : 0; d[i + 2] = 255 * near; d[i + 3] = 255;
    };
    if (!squares) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) one(x, y);
    else for (const k of squares) { const f = plan.n / plan.size * U, x0 = ((tx(k) - W / 2) * U + plan.size / 2) * n / plan.size, y0 = ((ty(k) - H / 2) * U + plan.size / 2) * n / plan.size; for (let y = Math.floor(y0); y < y0 + f; y++) for (let x = Math.floor(x0); x < x0 + f; x++) if (x >= 0 && y >= 0 && x < n && y < n) one(x, y); }
    plan.needsUpdate = true;
  }

  // one block of ground
  const Z = new Float32Array((B * SUB + 3) ** 2);
  function block(b) {
    const { X, Y, w, h, lod } = b, s = SUB / lod, nx = w * s, ny = h * s, pos = [], nor = [], col = [], idxs = [], st = 1 / s, row = nx + 3;
    for (let j = -1; j <= ny + 1; j++) for (let i = -1; i <= nx + 1; i++) Z[(j + 1) * row + i + 1] = lie.height(X + i * st, Y + j * st);
    const n = V();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = (j + 1) * row + i + 1, z = Z[k], x = X + i * st, y = Y + j * st; pos.push(wx(x), z, wz(y)); n.set(Z[k - 1] - Z[k + 1], 2 * st * U, Z[k - row] - Z[k + row]).normalize(); nor.push(n.x, n.y, n.z);
      // rock greys as it climbs and steepens, and snow lies on the tops
      const c = TER[idx(clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(y), 0, H - 1))], hard = c === 'm' || c === 'c' ? 1 : 0, snow = clamp((z - 24 - mixed(i + X * 9, j + Y * 9, 3) * 4) / 4, 0, 1) * clamp((n.y - .45) * 3, 0, 1), r = hard ? [1.35, 1.5, 1.75] : [1, 1, 1];
      col.push(r[0] + snow * 4.2, r[1] + snow * 4.6, r[2] + snow * 5);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, l = [pos[a * 3 + 1], pos[a * 3 + 4], pos[(a + nx + 1) * 3 + 1], pos[(a + nx + 2) * 3 + 1]], lo = Math.min(...l), hi = Math.max(...l);
      // no curtain of earth across a tunnel's mouth: there the hill starts at
      // the top of the stone
      if (hi - lo > 4 && lo < .5 && b.mouths.some(m => Math.hypot(m[0] - (X + (i + .5) * st), m[1] - (Y + (j + .5) * st)) < .62)) {
        const o = pos.length / 3; for (const v of [a, a + 1, a + nx + 1, a + nx + 2]) { pos.push(pos[v * 3], Math.max(7.7, pos[v * 3 + 1]), pos[v * 3 + 2]); nor.push(0, 1, 0); col.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); }
        idxs.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); continue;
      }
      idxs.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
    const g = new T3.BufferGeometry(); for (const [k, v, m] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3]]) g.setAttribute(k, new T3.Float32BufferAttribute(v, m)); g.setAttribute('uv', new T3.Float32BufferAttribute(pos.flatMap((_, i) => i % 3 ? [] : [pos[i] / 3, -pos[i + 2] / 3]), 2)); g.setIndex(idxs);
    if (b.mesh) { b.mesh.geometry.dispose(); b.mesh.geometry = g; } else { b.mesh = new T3.Mesh(g, mat); b.mesh.receiveShadow = true; b.mesh.castShadow = b.high; root.add(b.mesh); }
  }
  const mouthsNear = b => lie.mouths.map(m => { const x = tx(m.i) + .5 + DX[m.side] * .5, y = ty(m.i) + .5 + DY[m.side] * .5; return [x, y]; }).filter(([x, y]) => x > b.X - 1 && y > b.Y - 1 && x < b.X + b.w + 1 && y < b.Y + b.h + 1);

  // a new map: everything over again
  function fresh(line) {
    for (const b of blocks) { b.mesh?.geometry.dispose(); root.remove(b.mesh); } blocks = [];
    lie = LIE.make({ w: W, h: H, ter: TER, track: G ? G.track : {}, line, occ: OCC }); mapOf = TER; dotsFor = null;
    const size = (Math.max(W, H) + EDGE * 2) * U; plan?.dispose(); { const n = 1024; plan = new T3.DataTexture(new Uint8Array(n * n * 4), n, n); plan.magFilter = plan.minFilter = T3.LinearFilter; plan.n = n; plan.size = size; }
    mat?.dispose(); mat = ground('grass', 'dirt', plan, { per: 3, size, line: '#d8c08a', wearLine: -.6, tint: '#dfe6cf' }); mat.vertexColors = true; paint(null);
    for (let Y = -EDGE; Y < H + EDGE; Y += B) for (let X = -EDGE; X < W + EDGE; X += B) { const w = Math.min(B, W + EDGE - X), h = Math.min(B, H + EDGE - Y); let high = false; for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) if ('hmc'.includes(TER[idx(clamp(x, 0, W - 1), clamp(y, 0, H - 1))])) high = true; blocks.push({ X, Y, w, h, high, lod: 1, mouths: [] }); }
    if (!water) { water = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Q), new T3.MeshStandardMaterial({ color: '#2c6478', roughness: .1, metalness: .25, normalMap: ripples(), normalScale: new T3.Vector2(.16, .16), transparent: true, opacity: .9 })); water.receiveShadow = true; root.add(water); }
    water.scale.set((W + EDGE * 2) * U, 1, (H + EDGE * 2) * U); water.position.y = LIE.WATER; water.material.normalMap.repeat.set((W + 12) * U / 11, (H + 12) * U / 11);
  }
  function build(squares, line) {
    if (!lie || mapOf !== TER || lie.track !== (G ? G.track : null)) { fresh(line); lie.track = G ? G.track : null; squares = null; } else if (!squares) { lie.setLine(line); lie.refresh(); }
    const hit = squares && new Set([...squares].flatMap(i => lie.touch(i))); if (squares) { lie.setLine(line); lie.refresh(hit); } let made = 0;
    if (squares) paint(squares); else paint(null);
    for (const b of blocks) { if (hit && ![...hit].some(i => tx(i) >= b.X - 1 && tx(i) <= b.X + b.w && ty(i) >= b.Y - 1 && ty(i) <= b.Y + b.h)) continue; b.mouths = mouthsNear(b); block(b); made++; }
    plant(hit); works(); stood = '?'; if (hit && high) for (const i of hit) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) high[(ty(i) + b) * (W + 1) + tx(i) + a] = NaN; else high = null; return made;
  }

  // ---------- Trees: Armor Lab's, cards with leaves drawn on ----------
  const kinds = [true, false].map(pine => {
    let s = pine ? 5 : 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pos = [], nor = [], uv = [], ix = [], card = (c, a, b, w, h, lf) => { const o = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 1, 2].map(i => c[i] + a[i] * (pine ? u * w : (u - .5) * w) + b[i] * (v - .5) * h); pos.push(...p); const l = Math.hypot(p[0], p[2]) || 1; nor.push(p[0] / l * .6, .75 + lf, p[2] / l * .6); uv.push(u, v); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    if (pine) for (let k = 0; k < 7; k++) { const y = .16 + k * .118, n = 6 - (k >> 1), w = .37 * (1.02 - k * .125); for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 1.3, dr = -.34 - rnd() * .16; card([0, y, 0], [Math.cos(a) * .94, dr, Math.sin(a) * .94], [-Math.sin(a), .12, Math.cos(a)], w, w * .85, 0); } }
    else for (let i = 0; i < 20; i++) { const t = rnd() * TAU, f = rnd() * 2 - 1, r = .27 * Math.cbrt(.35 + rnd() * .65), g = Math.sqrt(1 - f * f), a = rnd() * TAU; card([Math.cos(t) * g * r, .66 + f * r * .95, Math.sin(t) * g * r], [Math.cos(a), .2 * (rnd() - .5), Math.sin(a)], [-Math.sin(a) * .4, .9, Math.cos(a) * .4], .42, .42, f * .4); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  });
  const bark = new T3.MeshStandardMaterial({ color: 0x5a4532, roughness: 1 }), leafy = [true, false].map(p => bothSides(new T3.MeshStandardMaterial({ map: leaves(p), alphaTest: .42, roughness: 1 }))), trunk = [.6, .96].map(h => new T3.CylinderGeometry(.008, .026, h, 5).translate(0, h / 2, 0));
  // each square's trees are kept, and only the patches with a change are made
  // again: working out where every tree stands took longer than the ground
  let stands = [], woods = new Map();
  function plant(hit) {
    if (!hit) { stands = []; for (const l of woods.values()) for (const m of l) { root.remove(m); m.dispose(); } woods = new Map(); }
    const redo = hit && new Set([...hit].map(i => Math.floor(tx(i) / 12) * 100 + Math.floor(ty(i) / 12))); const spots = new Map(), into = (i, p) => { const k = (Math.floor(tx(i) / 12) * 100 + Math.floor(ty(i) / 12)) * 2 + p; if (!spots.has(k)) spots.set(k, []); return spots.get(k); };
    for (let i = 0; i < TER.length; i++) { if (redo && !redo.has(Math.floor(tx(i) / 12) * 100 + Math.floor(ty(i) / 12))) continue; if (stands[i] && !(hit && hit.has(i))) { for (const [p, t] of stands[i]) into(i, p).push(t); continue; } stands[i] = []; const c = TER[i], X = tx(i), Y = ty(i), n = c === 't' ? 3 : (c === '.' || c === 'h') && !OCC[i] && mixed(X, Y, 11) < (c === 'h' ? .12 : .035) ? 1 : 0; for (let k = 0; k < n; k++) { const x = X + .12 + mixed(X * 7 + k, Y, 12) * .76, y = Y + .12 + mixed(X, Y * 7 + k, 13) * .76; if (maskAt(i) && !tunnel(c) || clear(x, y) < 4.6) continue; const p = mixed(X + k, Y - k, 14) < .4 ? 0 : 1, one = [wx(x), lie.height(x, y) - .15, wz(y), 5.2 + mixed(X + k * 3, Y, 15) * 4.2, mixed(X, Y + k, 16)]; stands[i].push([p, one]); into(i, p).push(one); } }
    const O = new T3.Object3D(), c = new T3.Color(); if (redo) for (const [k, l] of woods) if (redo.has(k >> 1)) { for (const m of l) { root.remove(m); m.dispose(); } woods.delete(k); }
    spots.forEach((l, k) => { const p = k % 2, a = new T3.InstancedMesh(kinds[p], leafy[p], l.length), b = new T3.InstancedMesh(trunk[p], bark, l.length); l.forEach(([x, y, z, s, r], i) => { O.position.set(x, y, z); O.rotation.set(0, r * TAU, 0); O.scale.setScalar(s * (p ? .92 : 1.05)); O.updateMatrix(); a.setMatrixAt(i, O.matrix); b.setMatrixAt(i, O.matrix); a.setColorAt(i, c.setHSL(.2 + r * .06, .16, .74 + mixed(i, 3, 17) * .24)); }); a.castShadow = true; a.computeBoundingSphere(); b.computeBoundingSphere(); root.add(a, b); woods.set(k, [a, b]); }); trees = [...woods.values()].flat();
  }
  // metres from a spot to the nearest drawn track
  let clear = () => 99;

  // ---------- Tunnel mouths and bridges ----------
  const stone = bothSides(real('stone', {}, FOOT)), dark = bothSides(real('stone', { color: 0x4a4641 }, FOOT)), cap = real('concrete', { color: 0xb9b2a6 }, FOOT);
  const arch = (w, h, n = 12, low = -.8) => { const l = [[-w, low], [-w, h - w]]; for (let i = 1; i < n; i++) { const a = Math.PI - i / n * Math.PI; l.push([Math.cos(a) * w, h - w + Math.sin(a) * w]); } l.push([w, h - w], [w, low]); return l; }, shape = l => new T3.Shape(l.map(p => new T3.Vector2(...p)));
  const scaled = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; };
  const mouthGeo = (() => { const s = shape([[-7.2, -1.2], [-7.2, 2.4], [-4.6, 8.1], [4.6, 8.1], [7.2, 2.4], [7.2, -1.2]]); s.holes.push(new T3.Path(arch(2.6, 6.2).map(p => new T3.Vector2(...p)))); const face = scaled(new T3.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.35), 1 / 2.2);
    const l = arch(2.6, 6.2, 12), pos = [], uv = [], ix = []; let run = 0; l.forEach(([x, y], i) => { if (i) run += Math.hypot(x - l[i - 1][0], y - l[i - 1][1]); for (const z of [0, -5.4]) { pos.push(x, y, z); uv.push(z / 2.2, run / 2.2); } if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1); } }); const tube = new T3.BufferGeometry(); tube.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); tube.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); tube.setIndex(ix); tube.computeVertexNormals();
    const end = new T3.PlaneGeometry(5.3, 7).translate(0, 2.8, -5.3); return { face, tube, end }; })();
  const black = new T3.MeshBasicMaterial({ color: '#0b0a09', fog: false }), archGeo = new Map();
  function span(l) { const k = Math.round(l * 10); if (archGeo.has(k)) return archGeo.get(k); const r = l / 2 - .7, s = shape([[-l / 2, -7.5], [-r, -7.5], ...arch(r, 0, 12, 0).slice(1, -1).map(([x, y]) => [x, y * .62 - 1.2 + r * .0]), [r, -7.5], [l / 2, -7.5], [l / 2, -.35], [-l / 2, -.35]]); const g = scaled(new T3.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false }).translate(0, 0, -2.8), 1 / 2.4); archGeo.set(k, g); return g; }
  function works() {
    stones.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); stones.clear(); const put = (g, m, p, cast = true) => { const o = new T3.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
    for (const m of lie.mouths) { const g = new T3.Group(), dx = DX[m.side], dy = DY[m.side]; put(mouthGeo.face, stone, g); put(mouthGeo.tube, dark, g, false); put(mouthGeo.end, black, g, false); put(new T3.BoxGeometry(9.8, .45, 1.5), cap, g).position.set(0, 8.25, .15); g.children.at(-1).userData.own = true; g.position.set(wx(tx(m.i) + .5 + dx * .5), 0, wz(ty(m.i) + .5 + dy * .5)); g.rotation.y = Math.atan2(dx, dy); stones.add(g); }
    // a bridge is an arch to each square, with a bit of bank at the ends
    for (const run of lie.bridges) for (const i of run) { const c = conns(maskAt(i)), g = new T3.Group(), along = c.some(d => d % 2) && !c.some(d => !(d % 2)), l = U + .06; for (const turn of along ? [0] : c.every(d => !(d % 2)) ? [1] : [0, 1]) { const s = new T3.Group(); put(span(l), stone, s); for (const e of [-1, 1]) { if (c.length > 2 || along === false && c.some(d => d % 2)) break; const w = put(new T3.BoxGeometry(l, .75, .4), cap, s); w.position.set(0, .02, e * 2.75); w.userData.own = true; } s.rotation.y = turn * Q; g.add(s); } g.position.set(wx(tx(i) + .5), 0, wz(ty(i) + .5)); stones.add(g); }
  }

  // ---------- Not built yet: the flat map's pictures, stood up on cards ----------
  // Places, sheds, slides, the ship and the trucks get their own 3D in later
  // rounds (PLAN-3d-1.md); till then nothing the rules know about is missing
  const pics = new Map(), pictured = (key, w, h, fn) => { let t = pics.get(key); if (!t) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.magFilter = T3.NearestFilter; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; pics.set(key, t); } return t; };
  // one paint a picture, kept: throwing them away made the browser build the
  // paint again each time, a hitch at every square laid
  const inks = new Map(), ink = tex => { let m = inks.get(tex); if (!m) inks.set(tex, m = new T3.SpriteMaterial({ map: tex, alphaTest: .5, fog: true })); return m; }, plank = real('wood', { color: 0xb07a46 }, FOOT), tar = new T3.MeshStandardMaterial({ color: '#6f6a60', roughness: .95, side: T3.DoubleSide });
  const card = (tex, w, h) => { const s = new T3.Sprite(ink(tex)); s.center.set(.5, 0); s.scale.set(w, h, 1); return s; }, M = U / T;
  let stood = '', moving = new Map(), roads = null, dock = null;
  function stand() {
    const key = !G ? '' : [G.city?.level, G.sheds.join(), G.blocks.map(b => b.i + b.kind).join(), Object.keys(G.rival?.roads || {}).length, G.uid, PLACES.length, W].join('|'); if (key !== stood) {
      stood = key; cards.clear(); moving = new Map(); if (roads) { roads.geometry.dispose(); root.remove(roads); roads = null; } if (dock) { root.remove(dock); dock.traverse(o => o.geometry?.dispose()); dock = null; }
      for (const p of PLACES) { const lv = p.city ? G?.city?.level || 1 : 1, s = card(pictured(p.art + lv, p.w * T, p.h * T, g => drawPlace(g, p.art, 0, 0, lv)), p.w * U, p.h * U); s.position.set(wx(p.x + p.w / 2), 0, wz(p.y + p.h * .75)); cards.add(s); }
      if (DOCK.length) { dock = new T3.Group(); for (const [x, y] of DOCK) { const m = new T3.Mesh(new T3.BoxGeometry(U, .4, U * .62), plank); m.position.set(wx(x + .5), 0, wz(y + .5)); m.castShadow = m.receiveShadow = true; dock.add(m); for (const e of [-1, 1]) { const l = new T3.Mesh(new T3.CylinderGeometry(.2, .2, 7, 6), bark); l.position.set(wx(x + .5), -3.4, wz(y + .5 + e * .28)); dock.add(l); } } root.add(dock); }
      if (G) {
        for (const i of G.sheds) { const s = card(pictured('shed' + maskAt(i), T, T, g => drawShed(g, 0, 0, maskAt(i))), U, U); s.position.set(wx(tx(i) + .5), 0, wz(ty(i) + .5)); cards.add(s); }
        for (const b of G.blocks) { const im = troubleSprite(b.kind), s = card(pictured('tr' + b.kind, im.width, im.height, g => g.drawImage(im, 0, 0)), im.width * M, im.height * M); s.position.set(wx(tx(b.i) + .5), 0, wz(ty(b.i) + .5)); cards.add(s); }
        roadsOf(G.rival?.roads || {});
      }
    }
    // the ones that move
    const seen = new Set(), go = (id, tex, w, h, x, y, z) => { let s = moving.get(id); if (!s) { s = card(tex, w, h); cards.add(s); moving.set(id, s); } s.material = ink(tex); s.position.set(x, y, z); s.visible = true; seen.add(id); };
    if (G && L.ship.state !== 'wait') { const im = spr('ship', { flip: true }), tug = spr('tug', { flip: L.ship.state === 'out' }), X = wx(L.ship.x) + im.width * M / 2; go('ship', pictured('ship', im.width, im.height, g => g.drawImage(im, 0, 0)), im.width * M, im.height * M, X, LIE.WATER - .4, wz(SHIP_Y + .4)); if (SHIP_SAILS) go('tug', pictured('tug' + L.ship.state, tug.width, tug.height, g => g.drawImage(tug, 0, 0)), tug.width * M, tug.height * M, X + (L.ship.state === 'out' ? -1 : 1) * (im.width + tug.width) * M / 2, LIE.WATER - .3, wz(SHIP_Y + .5)); }
    if (G && G.rival && !G.rival.gone) G.rival.trucks.forEach((tk, n) => { const a = truckAt(tk); if (!a) return; go('truck' + n, pictured('truck' + tk.load, 13, 8, g => drawTruck(g, 6.5, 4, 0, tk.load)), 13 * .36, 8 * .36, wx(a.x / T), heightAt(wx(a.x / T), wz(a.y / T)) + .2, wz(a.y / T)); });
    for (const [id, s] of moving) if (!seen.has(id)) s.visible = false;
  }
  // the rival's roads, laid over the ground as it lies
  function roadsOf(r) {
    const pos = [], nor = [], ix = [], quad = (x0, y0, x1, y1, w, up) => { const n = 6, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), px = -dy / l * w / 2, py = dx / l * w / 2; for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const x = x0 + dx * k / n + px * s, y = y0 + dy * k / n + py * s; pos.push(wx(x), lie.height(x, y) + up, wz(y)); nor.push(0, 1, 0); if (k && s > 0) { const o = pos.length / 3 - 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } };
    for (const k in r) { const i = +k, x = tx(i) + .5, y = ty(i) + .5, up = maskAt(i) ? .75 : .38; let any = false; for (let d = 0; d < 4; d++) { const n = nb(i, d); if (n >= 0 && r[n]) { quad(x - DX[d] * .3, y - DY[d] * .3, x + DX[d] * .5, y + DY[d] * .5, .6, up); any = true; } } if (!any) quad(x - .3, y, x + .3, y, .6, up); }
    if (!pos.length) return; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setIndex(ix); roads = new T3.Mesh(g, tar); roads.receiveShadow = true; root.add(roads);
  }
  // the ground's height at the corner of a square, for the squares drawn over it
  let high = null; const corner = (x, y) => { if (!lie) return 0; const k = y * (W + 1) + x; if (!high || high.length !== (W + 1) * (H + 1)) high = new Float32Array((W + 1) * (H + 1)).fill(NaN); if (Number.isNaN(high[k])) high[k] = Math.max(LIE.WATER, lie.height(x, y)); return high[k]; };

  function update(now, cam, dist) { stand(); if (water) { water.material.normalMap.offset.set(now * .000012, now * .00003); } }
  const land = { root, cards, heightAt, corner, update, get lie() { return lie; }, build: (squares) => build(squares, land.line), set clear(f) { clear = f; }, get clear() { return clear; }, get blocks() { return blocks; }, get trees() { return trees; }, line: null };
  return land;
}
// soft ripples that meet at the sides
function ripples() {
  const n = 128, d = new Uint8Array(n * n * 4), f = (x, y, k, s) => { const X = x / n * k, Y = y / n * k, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, e = t => t * t * (3 - 2 * t), g = (i, j) => LIE.rough((a + i) % k, (b + j) % k, s); return (g(0, 0) * (1 - e(u)) + g(1, 0) * e(u)) * (1 - e(v)) + (g(0, 1) * (1 - e(u)) + g(1, 1) * e(u)) * e(v); }, h = (x, y) => { x = (x + n) % n; y = (y + n) % n; return f(x, y, 8, 1) * 3 + f(x, y, 16, 2) * 1.6 + f(x, y, 32, 3) * .8; };
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const a = (h(x - 1, y) - h(x + 1, y)) * 3, b = (h(x, y - 1) - h(x, y + 1)) * 3, l = Math.hypot(a, b, 1); d[i] = (a / l * .5 + .5) * 255; d[i + 1] = (b / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new T3.DataTexture(d, n, n); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
