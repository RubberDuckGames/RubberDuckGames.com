// Frost Runes: walls of plants, rocks and shadow (2b build 2). Build 1 drew
// the tangle's walls as solid textured boxes; Randi, 20 Dec: "i dont want the
// walls to be solid like that, id like paths that have depth and dimention
// but still act like the maze paths that exist", "lots of levels of plants
// and rocks and shadows". So each side of a wall that faces open ground is
// three levels of pictures standing at different depths inside the wall's
// tile: in front, low plants, lichen and frosted rocks; behind them, tall
// fronds and spore stalks; at the back, a dense mass of leaves you can't see
// through, so no other corridor shows. Each level is darker than the one in
// front of it, a shadow lies on the ground along the foot of the wall, and
// the depth blur softens the levels behind. The tiles still block you
// exactly as before: that's rules.js, which this file doesn't touch.
// The road (road3d.js) uses the same levels along its path and layers.
import FWGL from './gl.js';

const T = FWGL.THREE, PX = 32;   // strip pixels a tile across
const pic = (src, key) => FWGL.tex(src, key);
function canvasOf(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(g); return c; }
const put = (g, img, x, bottom) => g.drawImage(img, Math.round(x - img.width / 2), bottom - img.height);

// The levels, front to back: how tall (in tiles), how far into the wall's
// tile (inset), how dark (tint), how many pictures to pick from. Ours.
export const LEVELS = [
  { id: 'front', h: .75, inset: .04, tint: 0xffffff, n: 6 },
  { id: 'mid', h: 1.25, inset: .2, tint: 0xa8b0a8, n: 6 },
  { id: 'back', h: 1.4, inset: .38, tint: 0x5f6a62, n: 4 },
];
// the back mass takes the wall's kind: moss, lichen, jelly fungus or bark
const BACK = {
  m: ['#1c2a10', '#24361a', '#2d3d18', '#3f5a1d'], l: ['#2c3530', '#46524a', '#6c7a6e', '#9fb2a2'],
  j: ['#2a160c', '#3a1e10', '#5e341b', '#7a4a28'], k: ['#24180f', '#2e2019', '#3a2a20', '#4a3629'],
};

function strip(level, v, kind = 'm') {
  const r = FW.rng(1000 + v * 31 + level.id.length * 7 + kind.charCodeAt(0)), H = Math.round(level.h * PX);
  return canvasOf(PX, H, g => {
    if (level.id === 'front') {
      // low things at the foot: a moss cushion, lichen, a stone or two, a sprig
      put(g, layer('mound', 6 + Math.floor(r() * 4), false, v % 3), r() * PX, H);
      put(g, layer('lichen', 12 + Math.floor(r() * 8), false, v % 3), 4 + r() * 24, H);
      for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) put(g, rockArt(8 + Math.floor(r() * 7), 6 + Math.floor(r() * 4), (v + i) % 4), 3 + r() * 26, H);
      if (r() < .6) put(g, layer('frond', 14 + Math.floor(r() * 8), false, v % 3), r() * PX, H);
    } else if (level.id === 'mid') {
      // tall fronds and spore stalks, with gaps between
      for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) {
        const tall = H - Math.floor(r() * 12);
        put(g, r() < .7 ? layer('frond', tall, false, (v + i) % 3) : layer('stalk', tall - 6, false, (v + i) % 3), (i + .5) * PX / n + (r() - .5) * 6, H);
      }
      if (r() < .5) put(g, rockArt(10 + Math.floor(r() * 6), 7 + Math.floor(r() * 3), v % 4), r() * PX, H);
    } else {
      // the back: a dense mass, solid below and ragged along its top, with
      // leaf shapes and frost specks, so nothing behind shows through
      const c = BACK[kind] || BACK.m;
      let top = 2 + Math.floor(r() * 4);
      for (let x = 0; x < PX; x++) {
        top = Math.max(0, Math.min(8, top + (r() < .5 ? -1 : 1)));
        for (let y = top; y < H; y++) {
          const n = r(), sh = y / H;
          g.fillStyle = n < .04 ? '#cfe3ee' : c[Math.min(3, Math.floor((1 - sh) * 2.2 + n * 2))];
          g.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}
// the shadow on the ground at a wall's foot: dark at the wall, gone in half a tile
const shadowPic = () => canvasOf(4, 16, g => { for (let y = 0; y < 16; y++) { g.fillStyle = `rgba(6,10,8,${(.55 * (1 - y / 16)).toFixed(3)})`; g.fillRect(0, y, 4, 1); } });

// Each side of a wall tile that faces open ground. dir is the side the open
// ground is on: E (+x), W (-x), S (+y, three.js +z) or N (-y). outsideOpen
// counts the ground past one edge as open (the tangle's top edge faces the road).
export function faces(tileAt, isWall, w, h, outsideOpen = {}) {
  const out = [], open = (x, y) => {
    if (y < 0) return !!outsideOpen.N; if (y >= h) return !!outsideOpen.S; if (x < 0) return !!outsideOpen.W; if (x >= w) return !!outsideOpen.E;
    return !isWall(tileAt(x, y));
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = tileAt(x, y); if (!isWall(ch)) continue;
    if (open(x + 1, y)) out.push({ x, z: y, dir: 'E', kind: ch });
    if (open(x - 1, y)) out.push({ x, z: y, dir: 'W', kind: ch });
    if (open(x, y + 1)) out.push({ x, z: y, dir: 'S', kind: ch });
    if (open(x, y - 1)) out.push({ x, z: y, dir: 'N', kind: ch });
  }
  return out;
}
const YAW = { E: Math.PI / 2, W: -Math.PI / 2, S: 0, N: Math.PI };
// where a level stands for a face: the plane's middle and its turn
function place(f, inset, hh) {
  const p = { E: [f.x + 1 - inset, f.z + .5], W: [f.x + inset, f.z + .5], S: [f.x + .5, f.z + 1 - inset], N: [f.x + .5, f.z + inset] }[f.dir];
  return { x: p[0], y: hh / 2, z: p[1], yaw: YAW[f.dir] };
}
const hash = (f, k) => FW.hash(`${f.x},${f.z},${f.dir},${k}`);

// One instanced mesh per level, picture and kind: a handful of draws for the
// whole tangle. H is the walls' height; the back level reaches it.
export function dressWalls(scene, list, H) {
  const g = new T.Group(); g.name = 'walls';
  const dummy = new T.Object3D(), planes = {};
  LEVELS.forEach(L => {
    const hh = L.id === 'back' ? H : L.h;
    list.forEach(f => {
      const v = hash(f, L.id) % L.n, kind = L.id === 'back' ? f.kind : 'm', key = `${L.id}:${kind}:${v}`;
      (planes[key] = planes[key] || { L, v, kind, hh, at: [] }).at.push(place(f, L.inset, hh));
    });
  });
  Object.entries(planes).forEach(([key, p]) => {
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, p.hh), new T.MeshBasicMaterial({ map: pic(strip(p.L, p.v, p.kind), 'strip:' + key), alphaTest: .5, side: T.DoubleSide, color: p.L.tint }), p.at.length);
    p.at.forEach((a, i) => { dummy.position.set(a.x, a.y, a.z); dummy.rotation.set(0, a.yaw, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    g.add(m);
  });
  // shadows on the ground along each wall's foot
  const sm = new T.InstancedMesh(new T.PlaneGeometry(1, .6), new T.MeshBasicMaterial({ map: pic(shadowPic(), 'wallshadow'), transparent: true, depthWrite: false }), list.length);
  dummy.rotation.order = 'YXZ';
  list.forEach((f, i) => {
    const off = { E: [f.x + 1.3, f.z + .5], W: [f.x - .3, f.z + .5], S: [f.x + .5, f.z + 1.3], N: [f.x + .5, f.z - .3] }[f.dir];
    // the picture's dark top is toward the wall: turn it from facing -z
    dummy.position.set(off[0], .005, off[1]); dummy.rotation.set(-Math.PI / 2, { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[f.dir], 0); dummy.updateMatrix(); sm.setMatrixAt(i, dummy.matrix);
  });
  g.add(sm);
  scene.add(g);
  return g;
}

// The same levels along a straight edge of the road, from x0 to x1 at depth
// z and height y, facing the camera (-z). levels picks which (front, mid,
// back); the deeper ones stand further behind the edge. skip(x) leaves a
// tile bare, where a way goes through.
export function dressEdge(scene, x0, x1, y, z, levels = ['front', 'mid', 'back'], kind = 'm', skip = () => false) {
  const g = new T.Group(), dummy = new T.Object3D();
  LEVELS.filter(L => levels.includes(L.id)).forEach(L => {
    const by = {};
    for (let x = Math.floor(x0); x < x1; x++) { if (skip(x)) continue; const v = FW.hash(`edge${x},${z},${L.id}`) % L.n; (by[v] = by[v] || []).push(x); }
    Object.entries(by).forEach(([v, xs]) => {
      const key = `${L.id}:${kind}:${v}`;
      const m = new T.InstancedMesh(new T.PlaneGeometry(1, L.h), new T.MeshBasicMaterial({ map: pic(strip(L, +v, kind), 'strip:' + key), alphaTest: .5, side: T.DoubleSide, color: L.tint }), xs.length);
      xs.forEach((x, i) => { dummy.position.set(x + .5, y + L.h / 2, z + L.inset * 2); dummy.rotation.set(0, Math.PI, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      g.add(m);
    });
  });
  scene.add(g);
  return g;
}
