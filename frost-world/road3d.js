// Frost Runes: the road drawn in 3D (2b build 2). The road stands in front
// of the tangle on the one shared stage (stage3d.js), seen side-on: the path
// is the top of the log; the back layers are moss shelves behind it, each a
// step up. The focus is on the layer you're on, and the others are soft. The
// tangle shows behind the path between its two openings. Everything that
// isn't a box is a picture from art.js that turns to face the camera.
// road.js plays; this file only draws, and hands its drawing in by drawWith.
import FWGL from './gl.js';
import STAGE from './stage3d.js';
import { dressEdge } from './dress3d.js';

const T = FWGL.THREE, V = VIEWS.road, W = FW_WORLD, R = W.ROAD, VW = 320, VH = 180;
const pic = (src, key) => FWGL.tex(src, key);
// how far the road sees: past both layers and the far trees (ours)
const VIEW = { fog: [7, 24], far: 32 };
const DEEP = 1.2;   // how far down the log's front and the layers' fronts go

// Two groups: what the road shares with the tangle (the path, the layers,
// the shafts), and what only the road's camera should see (the sky, the far
// trees, the near fronds, you, the beetle, the crystals). The second is
// hidden while the tangle draws (fp3d.js), since both views use one scene:
// the review (20 Dec) found a frozen copy of you on the path from inside the
// tangle, and the sky and trees standing in the clearing.
let scene = null, live = null;
const sprites = new Map();

function canvasOf(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c; }
function sprite(canvas, key, h) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: pic(canvas, key), alphaTest: .5 }));
  s.center.set(.5, 0); s.scale.set(h * canvas.width / canvas.height, h, 1);
  return s;
}
// a run of tile-wide boxes, moss on top and bark in front, from x0 to x1
function shelf(x0, x1, y, z, depth, tint) {
  const n = Math.round(x1 - x0) + 1, box = new T.BoxGeometry(1, DEEP, depth), at = new T.Matrix4();
  const moss = new T.MeshBasicMaterial({ map: pic(groundTile('m', 'frost', 15), 'moss'), color: tint });
  const bark = new T.MeshBasicMaterial({ map: pic(groundTile('b', 'frost', 15), 'bark'), color: tint });
  const dark = new T.MeshBasicMaterial({ color: 0x1a130e });
  // faces +x, -x, +y, -y, +z, -z: moss on top, bark facing the camera (-z)
  const m = new T.InstancedMesh(box, [dark, dark, moss, dark, dark, bark], n);
  for (let i = 0; i < n; i++) m.setMatrixAt(i, at.makeTranslation(x0 + i + .5, y - DEEP / 2, z));
  return m;
}

function build(sc) {
  scene = sc; sprites.clear();
  const g = new T.Group(); g.name = 'road';
  live = new T.Group(); live.name = 'roadOnly'; sc.add(live);
  // the path, the log's top
  g.add(shelf(R.from, R.to, 0, R.z, 1, 0xffffff));
  // the back layers, darker the deeper
  Object.values(R.layers).forEach(l => g.add(shelf(l.from, l.to, l.y, l.z, 1.6, l.z > 3 ? 0x8a8a8a : 0xb4b4b4)));
  // levels of plants and rocks (dress3d.js, Randi 20 Dec): low ones along
  // the path's back edge, and each layer backed by tall fronds and a dense
  // dark mass, so the road has depth from the path back to the far trees.
  // Between the tangle's openings the tangle's own walls stand behind.
  // Where a way goes in, the plants part (skip); and a layer with a deeper
  // one behind it has only its low plants there, or its fronds and dark mass
  // hid the deeper layer completely (22 Dec).
  const inAt = layer => R.ways.filter(w => w.a === layer).map(w => w.x), parts = xs => x => xs.some(w => Math.abs(x + .5 - w) < 1);
  const pathWays = parts(inAt('path'));
  dressEdge(g, R.from, 0, 0, R.z + .45, ['front'], 'm', pathWays);
  dressEdge(g, 32, R.to, 0, R.z + .45, ['front'], 'm', pathWays);
  Object.entries(R.layers).forEach(([id, l]) => {
    const behind = R.ways.filter(w => w.a === id).map(w => R.layers[w.b]), has = x => behind.some(b => x >= b.from - 1 && x <= b.to + 1);
    dressEdge(g, l.from, l.to + 1, l.y, l.z + .8, ['front'], 'm', parts(inAt(id)));
    dressEdge(g, l.from, l.to + 1, l.y, l.z + .8, ['mid', 'back'], 'm', has);
  });
  // a way is stepping stones up from one layer to the next, through a gap in
  // the plants (a dark gap and a thin root at first; nobody could read them)
  const stoneTop = new T.MeshBasicMaterial({ map: pic(canvasOf(16, 16, c => { const r = FW.rng(5); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); c.fillStyle = n < .12 ? '#dfeaf0' : n < .5 ? '#8f98a4' : '#7d8692'; c.fillRect(x, y, 1, 1); } }), 'stoneTop') });
  const stoneSide = new T.MeshBasicMaterial({ color: 0x4c5462 });
  R.ways.forEach(w => {
    const a = FW.roadSpan(R, w.a), b = FW.roadSpan(R, w.b), z0 = a.z + (w.a === 'path' ? .5 : .8), z1 = b.z - .8, n = Math.max(2, Math.round((z1 - z0) / .8));
    for (let i = 0; i < n; i++) {
      const k = (i + .5) / n, m = new T.Mesh(new T.BoxGeometry(.95 - (i % 2) * .15, .22, (z1 - z0) / n * .72), [stoneSide, stoneSide, stoneTop, stoneSide, stoneSide, stoneSide]);
      m.position.set(w.x + (i % 2 ? .1 : -.08), a.y + (b.y - a.y) * k - .11, z0 + (z1 - z0) * k); g.add(m);
    }
  });
  // shafts of light where the tangle opens onto the path (the tangle's own
  // shaft picture, two crossed planes)
  const shaftC = canvasOf(4, 32, c => { for (let y = 0; y < 32; y++) { c.fillStyle = `rgba(236,244,255,${(.5 * (1 - y / 32)).toFixed(3)})`; c.fillRect(0, y, 4, 1); } });
  const shaft = new T.MeshBasicMaterial({ map: pic(shaftC, 'shaft'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  R.shafts.forEach(s => { for (const rot of [Math.PI / 4, -Math.PI / 4]) { const m = new T.Mesh(new T.PlaneGeometry(.8, 2.2), shaft); m.position.set(s.x, 1.1, R.z); m.rotation.y = rot; g.add(m); } });
  // far trees, soft dark trunks well behind everything (ours)
  const rnd = FW.rng(7), trunk = new T.MeshBasicMaterial({ color: 0x1e2030 }), crown = new T.MeshBasicMaterial({ color: 0x272a3e });
  // (none over the tangle's tiles, x 0 to 31: its own walls stand there)
  for (let i = 0; i < 46; i++) {
    const x = R.from - 6 + i * 2.1 + rnd() * 1.5, z = 14 + rnd() * 6, h = 3 + rnd() * 4;
    if (x > -1.5 && x < 33.5) continue;
    const t = new T.Mesh(new T.BoxGeometry(.6 + rnd() * .5, h, .6), trunk); t.position.set(x, h / 2 - 1, z); live.add(t);
    const c = new T.Mesh(new T.BoxGeometry(1.4, .4, 1), crown); c.position.set(x, h - 1, z); live.add(c);
  }
  // the sky, far behind: night blue going to sunrise gold
  const skyC = canvasOf(4, 32, c => { const gr = c.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, '#141a2a'); gr.addColorStop(.6, '#46304f'); gr.addColorStop(1, '#e6a06e'); c.fillStyle = gr; c.fillRect(0, 0, 4, 32); });
  const sky = new T.Mesh(new T.PlaneGeometry(200, 26), new T.MeshBasicMaterial({ map: pic(skyC, 'roadsky'), fog: false }));
  sky.position.set((R.from + R.to) / 2, 8, 34); sky.rotation.y = Math.PI; live.add(sky);
  // near fronds between the camera and the path, sliding by as you walk
  for (let i = 0; i < 26; i++) {
    const x = R.from + i * 3.3 + (i % 3) * .7, h = .7 + (i % 4) * .15, c = layer('frond', 46 + (i * 13) % 30, false, i % 3);
    const s = sprite(c, 'nfrond:' + i % 3 + ':' + (46 + (i * 13) % 30), h); s.position.set(x, -.25, R.z - 2.4 - (i % 2) * .3); live.add(s);
  }
  // the peddler with its shell of wares, on the path
  const pd = sprite(spr('peddler'), 'peddler', .6); pd.position.set(R.trader, 0, R.z); g.add(pd);
  // the runes: a grey stone with the glyph cut in it, standing in its layer
  R.runes.forEach(r => {
    const l = FW.roadSpan(R, r.layer), m = new T.Mesh(new T.PlaneGeometry(.42, .42), new T.MeshBasicMaterial({ map: pic(PIX.rune(r.glyph), 'rune:' + r.glyph) }));
    m.position.set(r.x, l.y + .24, l.z - .3); m.rotation.y = Math.PI; g.add(m);
  });
  // the way to the hollow: a dark mouth under the bank at the back of the
  // deepest layer, frozen over (it opens with build 4)
  const hl = FW.roadSpan(R, R.hollow.layer), mouth = canvasOf(28, 22, c => { const r = FW.rng(23); for (let y = 0; y < 22; y++) for (let x = 0; x < 28; x++) { const d = Math.hypot((x - 13.5) / 13.5, (y - 21) / 20); if (d > 1) continue; const n = r(); c.fillStyle = d > .86 ? (n < .5 ? '#5b4535' : '#77583f') : n < .2 ? '#dff0fa' : n < .5 ? '#8fb8d2' : '#4d7391'; c.fillRect(x, y, 1, 1); } c.strokeStyle = '#eef8ff'; c.beginPath(); c.moveTo(9, 20); c.lineTo(13, 11); c.lineTo(11, 6); c.moveTo(13, 11); c.lineTo(19, 14); c.stroke(); });
  const hm = new T.Mesh(new T.PlaneGeometry(1.4, 1.1), new T.MeshBasicMaterial({ map: pic(mouth, 'hollow'), alphaTest: .5 })); hm.position.set(R.hollow.x, hl.y + .54, hl.z + .55); hm.rotation.y = Math.PI; g.add(hm);
  sc.add(g);
}

// ---------- Each frame ----------
const MEH = { x: 0, y: 0, z: 0 };
function at(o) { const l = FW.roadSpan(R, o.layer); return { x: o.x, y: l.y, z: l.z }; }
function syncThings(glows, tgt) {
  const seen = new Set(); let tgtRect = null;
  V.things().forEach(o => {
    if (o.kind === 'page') {
      seen.add(o.key); const p = at(o);
      let e = sprites.get(o.key); if (!e) { e = sprite(PIX.page(), 'page', .26); sprites.set(o.key, e); live.add(e); }
      e.position.set(p.x, p.y, p.z - .3);
      const r = STAGE.rect(p.x, p.y, p.z - .3, .24, .26);
      if (r) glows.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, r: 1.3 * r.h, rgb: '255,226,160', a: .35 });
      if (tgt && tgt.key === o.key) tgtRect = r;
      return;
    }
    if (o.kind !== 'item' && o.kind !== 'drop') return;
    seen.add(o.key);
    const it = W.ITEMS[o.id], p = at(o), h = .28;
    if (it.kind !== 'crystal') return;
    let e = sprites.get(o.key);
    // a drop's key is its place in the list, so taking the first makes the
    // next one take over its key: check the picture too (review, 22 Dec)
    if (!e || e.userData.color !== it.color) { if (e) { live.remove(e); e.material.dispose(); } e = sprite(crystalArt(it.color), 'crystal:' + it.color, h); e.userData.color = it.color; sprites.set(o.key, e); live.add(e); }
    e.position.set(p.x, p.y, p.z - .3);
    const r = STAGE.rect(p.x, p.y, p.z - .3, h * .6, h);
    if (r) glows.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, r: 1.2 * r.h, rgb: PAL.glow[it.color], a: .3 });
    if (tgt && tgt.key === o.key) tgtRect = r;
  });
  sprites.forEach((e, k) => { if ((k.startsWith('road:') || k.startsWith('drop:') || k.startsWith('page:')) && !seen.has(k)) { live.remove(e); sprites.delete(k); } });
  if (tgt && tgt.kind === 'rune') { const p = at(tgt); tgtRect = STAGE.rect(p.x, p.y + .03, p.z - .3, .42, .42); }
  if (tgt && tgt.kind === 'hollow') { const p = at(tgt); tgtRect = STAGE.rect(p.x, p.y, p.z + .5, 1.3, 1); }
  if (tgt && tgt.kind === 'trader') tgtRect = STAGE.rect(R.trader, 0, R.z, .55, .6);
  return tgtRect;
}
// you, a picture facing the camera, walking frames as in the old side view
function syncMe() {
  // P.face is the world's way (+x or -x); the picture faces the screen's,
  // and the road's camera sees +x on the left (V.SCREEN)
  const P = V.P, fr = V.moving && Math.floor(V.walkT / .18) % 2 ? 1 : 0, back = P.face * V.SCREEN < 0, key = 'forager_side' + fr + (back ? ':f' : '');
  let e = sprites.get('me');
  if (!e || e.userData.key !== key) {
    if (e) live.remove(e);
    e = sprite(spr('forager_side' + fr, { flip: back }), key, .42); e.userData.key = key; sprites.set('me', e); live.add(e);
  }
  const p = V.me(); e.position.set(p.x, p.y, p.z - .3);
  return p;
}

// the beetle: its side picture (which faces right, eye on the right),
// turned the way it walks on screen; frosted until it's
// freed
function syncBeetle(glows) {
  const b = V.beetle; let e = sprites.get('beetle');
  if (!b) { if (e) { live.remove(e); sprites.delete('beetle'); } return null; }
  const name = (b.plain ? 'beetle_' : 'beetle_frost_') + 'side', flip = Math.cos(b.ang) * V.SCREEN < 0, key = name + (flip ? ':f' : '');
  if (!e || e.userData.key !== key) { if (e) live.remove(e); e = sprite(spr(name, { flip }), key, .4); e.userData.key = key; sprites.set('beetle', e); live.add(e); }
  e.material.color.set(b.flash > 0 ? 0xffb0b0 : 0xffffff);
  const p = at(b); e.position.set(p.x, p.y, p.z - .25);
  const r = STAGE.rect(p.x, p.y, p.z - .25, .4, .4);
  if (r && !b.plain) glows.push({ x: r.x + r.w * (flip ? .2 : .8), y: r.y + r.h * .55, r: Math.max(3, r.h * .3), rgb: '126,240,255', a: .5 });
  return r;
}

// the moth: wings beating as it flies and slowly once it's settled; between
// layers it is where it is, not on one
function syncMoth(glows) {
  const m = V.moth; let e = sprites.get('moth');
  if (!m) { if (e) { live.remove(e); sprites.delete('moth'); } return null; }
  mothT += (m.landed > 0 ? .25 : m.hunt > 0 ? 1.6 : 1) / 60;
  const flip = m.face * V.SCREEN < 0, name = (m.plain ? 'moth_' : 'moth_frost_') + (Math.floor(mothT * (FX.reduce ? 3 : 9)) % 2 ? 'b' : 'a'), key = name + (flip ? ':f' : '');
  if (!e || e.userData.key !== key) { if (e) { live.remove(e); e.material.dispose(); } e = sprite(spr(name, { flip }), key, .42); e.userData.key = key; sprites.set('moth', e); live.add(e); }
  e.material.color.set(m.flash > 0 ? 0xffb0b0 : 0xffffff);
  const y = m.y + (m.landed > 0 || FX.reduce ? 0 : Math.sin(mothT * 5) * .06); e.position.set(m.x, y, m.z - .35);
  const r = STAGE.rect(m.x, y, m.z - .35, .5, .42);
  if (r && !m.plain) glows.push({ x: r.x + r.w / 2, y: r.y + r.h * .55, r: r.h * .9, rgb: '150,220,255', a: m.hunt > 0 ? .4 : .12 });
  return r;
}
let mothT = 0;
const freeRing = (g, b, r) => { if (!b || !(b.ring > 0) || !r) return; g.strokeStyle = '#f4fbff'; g.lineWidth = 1; g.beginPath(); g.arc(r.x + r.w / 2, r.y - 6, 5, -Math.PI / 2, -Math.PI / 2 + b.ring * Math.PI * 2); g.stroke(); };

function draw3d(g) {
  const glows = [];
  if (STAGE.lost) { g.fillStyle = 'rgb(30,40,62)'; g.fillRect(0, 0, VW, VH); return { lens: 'gentle', glows, motes: true, at: () => 9 }; }
  V.follow(1 / 60);
  // mid-swing the fog and the focus slide toward the tangle's
  const pose = V.pose(), sw = V.swingState(), k = sw.toTangle, TF = FW_WORLD.TUNE.fog;
  const view = k ? { fog: [VIEW.fog[0] + (.5 - VIEW.fog[0]) * k, VIEW.fog[1] + (TF - VIEW.fog[1]) * k], far: VIEW.far + (TF + 3 - VIEW.far) * k } : VIEW;
  STAGE.aim(pose, view);   // (builds the stage the first time)
  live.visible = true;
  const tgt = V.reach(), r1 = syncThings(glows, tgt), rb = syncBeetle(glows), rm = syncMoth(glows);
  const me = syncMe();
  STAGE.render(g, pose, V.focus + (1.5 - V.focus) * k, view);
  if (sw.fade) { g.fillStyle = `rgba(30,40,62,${sw.fade.toFixed(2)})`; g.fillRect(0, 0, VW, VH); }
  if (V.swinging) return { lens: 'gentle', glows: [], motes: false, at: () => 9 };
  const tr = !tgt ? null : tgt.kind === 'beetle' ? rb : tgt.kind === 'moth' ? rm : r1;
  if (tr) markCorners(g, Math.round(tr.x), Math.round(tr.y), Math.round(tr.w), Math.round(tr.h));
  // the freeing ring over the beetle or the moth, as in the tangle
  freeRing(g, V.beetle, rb); freeRing(g, V.moth, rm);
  // a sting is a red flash at the edges, as in the tangle
  if (V.sting > 0) { const gr = g.createRadialGradient(160, 90, 40, 160, 90, 190); gr.addColorStop(0, 'rgba(200,30,40,0)'); gr.addColorStop(1, `rgba(200,30,40,${(V.sting / .4 * .55).toFixed(2)})`); g.fillStyle = gr; g.fillRect(0, 0, 320, 180); }
  // a way or a shaft you stand on gets faint corners too
  const on = V.standingOn();
  if (on && !tgt) { const r = STAGE.rect(me.x, me.y, me.z - .3, .5, .5); if (r) markCorners(g, Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)); }
  // the sunrise bands as on the old walk: the light comes in from the top right
  const p = FW.sun(S), at2 = (sx, sy) => (1 - sx / 320) * .55 + (sy / 180) * .45;
  FX.sunBands(px, p, at2);
  return { lens: 'gentle', glows, motes: true, at: at2 };
}

STAGE.onBuild(build);
if (STAGE.ok) V.drawWith(draw3d);
window.ROAD3D = { attach() { if (STAGE.ok) V.drawWith(draw3d); } };
