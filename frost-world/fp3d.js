// Frost Runes: the tangle drawn in 3D (version 2b, build 1, 9 Dec).
// Slice 2a drew the tangle with a ray caster; Randi: "2D trying to be 3D".
// Here the same tile map (W.AREAS.tangle) becomes boxes, a floor and a
// canopy in three.js, and the things in it are pictures that turn to face
// you. It's drawn at the game's 320 x 180, through our blocky depth blur
// (gl.js), onto the game's own picture, so the faint corners, the glows,
// the sunrise bands and a sting's flash all keep working on top of it.
// fp.js plays; this file only draws, and hands its drawing in by drawWith.
import FWGL from './gl.js';
import STAGE from './stage3d.js';
import { faces, dressWalls } from './dress3d.js';

const T = FWGL.THREE, V = VIEWS.first, W = FW_WORLD, TUNE = W.TUNE, A = W.AREAS.tangle;
const VW = 320, VH = 180;
// your eye and the walls, in tiles: you're tiny, so walls tower over you
const EYE = .35, H = 1.4, FOG = 0x1e283e;
const isWall = ch => 'mljk'.includes(ch);
const tileAt = (x, y) => (x < 0 || y < 0 || x >= A.w || y >= A.h) ? 'm' : A.rows[y][x];
const R = A.room, inRoom = (x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
// a canopy gap about one corridor tile in seven (ours), never over the room
const gap = (x, y) => tileAt(x, y) === '.' && !inRoom(x, y) && FW.hash(x + ',' + y) % 7 === 0;

let scene = null, ice = null, iceHits = -1, prints = [], focus = 1.5;
const sprites = new Map();   // things by key, synced each frame
const beetleSprites = new Map(), spiderSprites = new Map();

// ---------- Pictures ----------
// art.js draws everything; here a canvas becomes a texture with hard pixels.
const pic = (src, key) => FWGL.tex(src, key);
function canvasOf(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c; }
// The floor of the whole tangle as one picture, 8 pixels a tile: the 2a
// floor's colours (bark brown, frost specks), with the canyon cut out.
function floorPicture() {
  const k = 8;
  return canvasOf(A.w * k, A.h * k, g => {
    const img = g.createImageData(A.w * k, A.h * k), a = img.data;
    for (let py = 0; py < A.h * k; py++) for (let px = 0; px < A.w * k; px++) {
      const ch = tileAt(Math.floor(px / k), Math.floor(py / k)), i = (py * A.w * k + px) * 4;
      if (ch === 'x') continue;
      const h = (((px * 73856093) ^ (py * 19349663)) >>> 0) % 97;
      const c = (ch === 'o' || ch === 'c') ? (h < 5 ? [214, 232, 240] : h % 3 ? [74, 54, 41] : [90, 68, 51]) : h < 4 ? [214, 232, 240] : h % 4 ? [82, 62, 48] : [92, 70, 54];
      a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
// The canopy seen from below: dark leaves with frost specks, see-through
// over the room (open sky) and the gaps.
function canopyPicture() {
  const k = 8;
  return canvasOf(A.w * k, A.h * k, g => {
    const img = g.createImageData(A.w * k, A.h * k), a = img.data;
    for (let py = 0; py < A.h * k; py++) for (let px = 0; px < A.w * k; px++) {
      const tx = Math.floor(px / k), ty = Math.floor(py / k), i = (py * A.w * k + px) * 4;
      if (inRoom(tx, ty) || gap(tx, ty)) continue;
      const h = (((px * 83492791) ^ (py * 19349663)) >>> 0) % 61, c = h < 2 ? [207, 227, 238] : h < 9 ? [34, 48, 24] : [20, 30, 18];
      a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
// A shaft of light down through a gap: pale, fading toward the floor.
const shaftPicture = () => canvasOf(4, 32, g => { for (let y = 0; y < 32; y++) { g.fillStyle = `rgba(236,244,255,${(.42 * (1 - y / 32)).toFixed(3)})`; g.fillRect(0, y, 4, 1); } });
// The sky over the room and the gaps: dusk blue going to sunrise.
const skyPicture = () => canvasOf(32, 32, g => { const gr = g.createRadialGradient(28, 4, 2, 28, 4, 40); gr.addColorStop(0, '#d29678'); gr.addColorStop(1, '#34405f'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });

// A picture standing up and always turned to face you, its feet on the spot.
function sprite(canvas, key, h) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: pic(canvas, key), alphaTest: .5 }));
  s.center.set(.5, 0); s.scale.set(h * canvas.width / canvas.height, h, 1);
  return s;
}

// ---------- Building the place ----------
// The tangle's things go onto the shared stage (stage3d.js) whenever it's built.
function build(sc) {
  scene = sc;
  // walls: not boxes since 2b build 2 (Randi: "paths that have depth and
  // dimention"), but levels of plants, rocks and shadow (dress3d.js). Build
  // 1 drew one instanced box per wall kind. The top edge faces the road.
  dressWalls(sc, faces(tileAt, isWall, A.w, A.h, { N: true }), H);
  // the canyon: a drop you see across but can't walk, bark sides, dark below
  const pitWall = new T.MeshBasicMaterial({ map: pic(wallTex('k'), 'wall:k'), color: 0x606060, side: T.BackSide });
  const pitFloor = new T.MeshBasicMaterial({ color: 0x0b0706, side: T.BackSide });
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (tileAt(x, y) === 'x') {
    const p = new T.Mesh(new T.BoxGeometry(1, 1, 1), [pitWall, pitWall, pitWall, pitFloor, pitWall, pitWall]);
    p.position.set(x + .5, -.5, y + .5); scene.add(p);
  }
  // the floor and the canopy, each one plane over the whole tangle
  const floor = new T.Mesh(new T.PlaneGeometry(A.w, A.h), new T.MeshBasicMaterial({ map: pic(floorPicture(), 'floor'), alphaTest: .5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(A.w / 2, 0, A.h / 2); scene.add(floor);
  const canopy = new T.Mesh(new T.PlaneGeometry(A.w, A.h), new T.MeshBasicMaterial({ map: pic(canopyPicture(), 'canopy'), alphaTest: .5, side: T.DoubleSide }));
  canopy.rotation.x = -Math.PI / 2; canopy.position.set(A.w / 2, H, A.h / 2); scene.add(canopy);
  // the sky, above the canopy: seen over the room and through the gaps
  const sky = new T.Mesh(new T.PlaneGeometry(A.w + 40, A.h + 40), new T.MeshBasicMaterial({ map: pic(skyPicture(), 'sky'), fog: false, side: T.DoubleSide }));
  sky.rotation.x = Math.PI / 2; sky.position.set(A.w / 2, H + 1.2, A.h / 2); scene.add(sky);
  // shafts of light down each gap: two crossed planes, added onto what's behind
  const shaft = new T.MeshBasicMaterial({ map: pic(shaftPicture(), 'shaft'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (gap(x, y)) for (const r of [Math.PI / 4, -Math.PI / 4]) {
    const s = new T.Mesh(new T.PlaneGeometry(.9, H), shaft); s.position.set(x + .5, H / 2, y + .5); s.rotation.y = r; scene.add(s);
  }
  // the marks: a root across overhead with the mark on its underside, or on the floor
  (A.marks || []).forEach(m => {
    if (m.on === 'roof') {
      const root = new T.Mesh(new T.BoxGeometry(1.2, .18, .3), new T.MeshBasicMaterial({ map: pic(groundTile('b', 'frost', 15), 'bark') }));
      root.position.set(m.x + .5, H - .09, m.y + .5); scene.add(root);
    }
    const d = new T.Mesh(new T.PlaneGeometry(.26, .26), new T.MeshBasicMaterial({ map: pic(PIX.mark(m.glyph || 0), 'mark:' + (m.glyph || 0)) }));
    d.rotation.x = m.on === 'roof' ? Math.PI / 2 : -Math.PI / 2;
    d.position.set(m.x + .5, m.on === 'roof' ? H - .181 : .004, m.y + .5); scene.add(d);
  });
  // the ice wall: its own box, its picture cracking with each hit
  ice = new T.Mesh(new T.BoxGeometry(1, H, 1), new T.MeshBasicMaterial({ color: 0xffffff })); ice.position.set(A.icewall.x + .5, H / 2, A.icewall.y + .5); scene.add(ice); iceHits = -1;
  // the 2a scenery: fronds, lichen, stalks and mounds on the floor, strands
  // hanging; a little shorter than 2a's, since the walls are lower here
  V.scenery().forEach(o => {
    const base = o.kind === 'hang' ? .9 : { frond: .9, lichen: .55, stalk: .7, mound: .2 }[o.kind], h = base * o.size * .7;
    const c = o.kind === 'hang' ? hangSprite(o.v) : layer(o.kind, Math.round(base * o.size * 60), false, o.v);
    const sp = sprite(c, 'scen:' + o.kind + ':' + Math.round(base * o.size * 60) + ':' + o.v, h);
    sp.position.set(o.x, o.kind === 'hang' ? H - h : 0, o.y); scene.add(sp);
  });
  // footprints: a pool, as many shown as there are
  const pm = new T.PlaneGeometry(.13, .17), pmat = () => new T.MeshBasicMaterial({ map: pic(PIX.print(), 'print'), transparent: true, depthWrite: false });
  prints = [];
  for (let i = 0; i < TUNE.printMax; i++) { const m = new T.Mesh(pm, pmat()); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); prints.push(m); }
  sprites.clear(); beetleSprites.clear(); spiderSprites.clear();
}

// ---------- What's here, each frame ----------
// a cache is a little heap of its crystal, three of them
const heaps = new Map(), heap = color => heaps.get(color) || heaps.set(color, heapOf(color)).get(color);
const heapOf = color => { const c = crystalArt(color), o = document.createElement('canvas'); o.width = c.width * 2 + 2; o.height = c.height + 3; const g = o.getContext('2d'); g.drawImage(c, 0, 3); g.drawImage(c, c.width + 2, 3); g.drawImage(c, Math.round(c.width / 2) + 1, 0); return o; };
function thingPicture(o) {
  if (o.kind === 'cache') { const it = W.ITEMS[o.idr]; return { c: heap(it.color), key: 'heap:' + it.color, h: .32, glow: it }; }
  if (o.kind === 'page') return { c: PIX.page(), key: 'page', h: .24, warm: true };
  if (o.kind === 'bridge') return { c: PIX.bridge(), key: 'bridge', h: .35, lift: -.05 };
  const id = o.c ? o.c.id : o.idr || o.d.id, it = W.ITEMS[id];
  if (it.kind === 'crystal') {
    const m = o.c && V.melts(id, o.c.x, o.c.y);
    return m ? { c: PIX.dew(), key: 'dew', h: .12 } : { c: crystalArt(it.color), key: 'crystal:' + it.color, h: .28, glow: it };
  }
  return { c: itemPic(id), key: 'item:' + id, h: .22 };
}
const thingKey = o => o.c ? o.c.key : o.key || o.d || o.kind;
const same = (a, b) => a && b && Math.abs(a.x - b.x) < .01 && Math.abs(a.y - b.y) < .01;
// glows only for things you could see: within the fog, with nothing tall
// between (FW.castRay, the same test the beetle sees by)
function inView(o) {
  const d = Math.hypot(o.x - V.P.x, o.y - V.P.y); if (d > TUNE.fog) return false;
  return !FW.castRay(A, S, V.P.x, V.P.y, Math.atan2(o.y - V.P.y, o.x - V.P.x), d).ch;
}
function syncThings(glows, tgt) {
  const seen = new Set(); let tgtRect = null;
  V.things().forEach(o => {
    const k = thingKey(o), p = thingPicture(o); seen.add(k);
    let e = sprites.get(k);
    if (!e || e.key !== p.key) { if (e) scene.remove(e.s); e = { s: sprite(p.c, p.key, p.h), key: p.key }; sprites.set(k, e); scene.add(e.s); }
    e.s.position.set(o.x, p.lift || 0, o.y);
    const hit = same(tgt, o);
    if (!p.glow && !p.warm && !hit) return;
    const r = STAGE.rect(o.x, p.lift || 0, o.y, p.h * .6, p.h);
    if (r && p.glow && inView(o)) glows.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, r: (p.glow.rarity === 'rainbow' ? 2.2 : 1.2) * r.h, rgb: PAL.glow[p.glow.color], a: p.glow.rarity === 'rainbow' ? .45 : .3 });
    if (r && p.warm && inView(o)) glows.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, r: 1.2 * r.h, rgb: '255,226,160', a: .3 });
    if (hit) tgtRect = r;
  });
  sprites.forEach((e, k) => { if (!seen.has(k)) { scene.remove(e.s); sprites.delete(k); } });
  return tgtRect;
}
// The beetle keeps its front, back and side pictures by which way it faces you.
function syncBeetles(glows, tgt) {
  const live = new Set(); let tgtRect = null;
  V.beetles.forEach(b => {
    live.add(b);
    let rel = Math.atan2(V.P.y - b.y, V.P.x - b.x) - b.ang; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    const view = Math.abs(rel) < Math.PI / 4 ? 'front' : Math.abs(rel) > 3 * Math.PI / 4 ? 'back' : 'side', flip = view === 'side' && rel > 0;
    const name = (b.plain ? 'beetle_' : 'beetle_frost_') + view, key = name + (flip ? ':f' : '');
    let e = beetleSprites.get(b);
    if (!e || e.key !== key) { if (e) scene.remove(e.s); e = { s: sprite(spr(name, { flip }), key, .5), key }; beetleSprites.set(b, e); scene.add(e.s); }
    e.s.position.set(b.x, 0, b.y);
    e.s.material.color.set(b.flash > 0 ? 0xffb0b0 : 0xffffff);
    const r = STAGE.rect(b.x, 0, b.y, .5, .5); e.rect = r;
    if (r && !b.plain && view === 'front' && inView(b)) {
      const d = Math.max(.3, Math.hypot(b.x - V.P.x, b.y - V.P.y));
      [-1, 1].forEach(s => glows.push({ x: r.x + r.w / 2 + s * r.h * .32, y: r.y + r.h * .55, r: Math.max(3, r.h * .25), rgb: '126,240,255', a: Math.min(.9, 1.4 / d) }));
    }
    if (tgt && tgt.b === b) tgtRect = r;
  });
  beetleSprites.forEach((e, b) => { if (!live.has(b)) { scene.remove(e.s); beetleSprites.delete(b); } });
  return tgtRect;
}
// The spider on its thread: s.h is its height, 1 at the roof and 0 on the
// floor. Its thread catches the light, which is what gives it away.
const SPIDER = .3, THREAD = new T.BoxGeometry(.012, 1, .012), THREADM = new T.MeshBasicMaterial({ color: 0xdff2ff });
function syncSpiders(glows, tgt) {
  const live = new Set(); let tgtRect = null;
  V.spiders.forEach(s => {
    live.add(s);
    const name = s.plain ? 'spider' : s.st === 'up' && s.shy > 0 ? 'spider_frost_shut' : 'spider_frost';
    let e = spiderSprites.get(s);
    if (!e) { e = { t: new T.Mesh(THREAD, THREADM) }; spiderSprites.set(s, e); scene.add(e.t); }
    if (e.key !== name) { if (e.s) { scene.remove(e.s); e.s.material.dispose(); } e.s = sprite(spr(name), name, SPIDER); e.key = name; scene.add(e.s); }
    const y = s.h * (H - SPIDER - .16), top = y + SPIDER * .9;
    e.s.position.set(s.x, y, s.y); e.s.material.color.set(s.flash > 0 ? 0xffb0b0 : 0xffffff);
    e.t.visible = s.st !== 'stunned'; e.t.scale.y = H - top; e.t.position.set(s.x, (H + top) / 2, s.y);
    const r = STAGE.rect(s.x, y, s.y, SPIDER * 1.1, SPIDER); e.rect = r;
    if (r && !s.plain && !(s.st === 'up' && s.shy > 0) && inView(s)) glows.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, r: r.h * .6, rgb: '126,240,255', a: .35 });
    if (tgt && tgt.b === s) tgtRect = r;
  });
  spiderSprites.forEach((e, s) => { if (!live.has(s)) { scene.remove(e.s); e.s.material.dispose(); scene.remove(e.t); spiderSprites.delete(s); } });
  return tgtRect;
}
function syncPrints() {
  const P = S.prints || [];
  prints.forEach((m, i) => {
    const p = P[i]; m.visible = !!p; if (!p) return;
    // laid flat, toes the way you were walking; newer ones a hair higher, so
    // two on the same spot don't flicker
    m.position.set(p.x, .003 + i * 1e-5, p.y); m.rotation.set(-Math.PI / 2, -p.a - Math.PI / 2, 0);
    m.material.opacity = .75 * FW.printAlpha(S, p);
  });
}

// ---------- Each frame ----------
// The camera at your eyes: P.ang 0 faces east (+x) and the map's y is
// three.js's z, so the yaw is turned a quarter from three.js's -z. The
// swing from the road (2b build 2) aims at this pose too.
export const tanglePose = (P, bob = 0) => ({ x: P.x, y: EYE + bob, z: P.y, yaw: -P.ang - Math.PI / 2, pitch: P.pitch || 0 });
// the tangle walls off in fog at about 4 tiles, as in 2a
const VIEW = { fog: [.5, TUNE.fog], far: TUNE.fog + 3 };
function draw3d(g) {
  const P = V.P, glows = [];
  if (STAGE.lost) { g.fillStyle = 'rgb(30,40,62)'; g.fillRect(0, 0, VW, VH); return V.overlay(glows); }
  const bob = !FX.reduce && V.walkT ? Math.sin(V.walkT * 9) * .012 : 0, pose = tanglePose(P, bob);
  // the road's own camera props stay out of the tangle (road3d.js)
  const ro = STAGE.scene.getObjectByName('roadOnly'); if (ro) ro.visible = false;
  STAGE.aim(pose, VIEW);
  // the ice wall
  const open = FW.isOpen(S, 'icewall'); ice.visible = !open;
  if (!open && iceHits !== V.wallHits) { iceHits = V.wallHits; ice.material.map = pic(wallTex('i', iceHits), 'ice:' + iceHits); ice.material.needsUpdate = true; }
  // what A acts on gets faint corners (2a's rule: no words)
  const tgt = V.reach();
  const r1 = syncThings(glows, tgt && tgt.kind !== 'icewall' && tgt.kind !== 'beetle' && tgt.kind !== 'spider' ? tgt : null);
  const r2 = syncBeetles(glows, tgt && tgt.kind === 'beetle' ? tgt : null);
  const r3 = syncSpiders(glows, tgt && tgt.kind === 'spider' ? tgt : null);
  syncPrints();
  // focus on what's in the middle of the view: the wall ahead, the canopy
  // above or the floor below, whichever is nearest; eased, so a turn
  // doesn't snap it
  const r = FW.castRay(A, S, P.x, P.y, P.ang, TUNE.fog), c = Math.cos(P.pitch), sn = Math.sin(P.pitch);
  let want = (r.ch ? r.d : TUNE.fog) / Math.max(.05, c);
  if (sn > .02 && !inRoom(Math.floor(P.x), Math.floor(P.y))) want = Math.min(want, (H - EYE) / sn); else if (sn < -.02) want = Math.min(want, EYE / -sn);
  focus += (Math.max(.3, want) - focus) * Math.min(1, 6 / 60);
  STAGE.render(g, pose, focus, VIEW);
  let rect = r1 || r2 || r3;
  if (rect) markCorners(g, Math.round(rect.x), Math.round(rect.y), Math.round(rect.w), Math.round(rect.h));
  // the freeing ring over a beetle, as in 2a, or a stunned spider
  [...V.beetles, ...V.spiders].forEach(b => { const e = beetleSprites.get(b) || spiderSprites.get(b); if (b.ring > 0 && e && e.rect) { g.strokeStyle = '#f4fbff'; g.lineWidth = 1; g.beginPath(); g.arc(e.rect.x + e.rect.w / 2, e.rect.y - 6, 5, -Math.PI / 2, -Math.PI / 2 + b.ring * Math.PI * 2); g.stroke(); } });
  return V.overlay(glows);
}

// ---------- Start ----------
// a renderer that fails to start leaves the drawing unset, and the door's
// 5 s wait shows the no-3D card
STAGE.onBuild(build);
if (STAGE.ok) V.drawWith(draw3d);
window.FP3D = { tanglePose, attach() { if (STAGE.ok) V.drawWith(draw3d); }, get scene() { return STAGE.scene; }, get camera() { return STAGE.camera; }, get renderer() { return STAGE.renderer; }, rebuild() { STAGE.rebuild(); }, get focus() { return focus; } };
