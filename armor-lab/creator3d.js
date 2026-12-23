// Armor Lab's part creator on screen in 3D (round 2, 23 Dec): one part by
// itself in the middle of the lab's light, big enough to work on. creator.js
// says what to do; this draws it and turns a finger on the glass into a
// place on the part. Randi: "it should only show that element and let them
// drag or draw on it and shape the elements, zoom in and out".
import * as THREE from 'three';
import M3D from '../shared/model3d.js';
import { loose } from './lights3d.js';
import { buildShell, buildPart, dispose } from './forge3d.js';

const T = THREE, F = FORGE;

export function makeCreator(renderer, cv, env, size, enabled) {
  const sc = new T.Scene(); sc.background = new T.Color('#0a0f18'); sc.environment = env;
  const cam = new T.PerspectiveCamera(30, 1, .02, 20);
  sc.add(new T.HemisphereLight(0xc4d8f4, 0x12161e, .75));
  // the lights ride with the camera, so what he's working on is always lit
  const rigL = new T.Group(); sc.add(rigL);
  const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(.5, .8, .9); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -.32, right: .32, top: .32, bottom: -.32, near: .1, far: 3 }); key.shadow.bias = -.001; key.shadow.normalBias = .003;
  const rim = new T.DirectionalLight(0x4fe3ff, 1.5); rim.position.set(-.9, .4, -1); rigL.add(key, key.target, rim, rim.target);
  // a ring of light under it, the stand's own
  const ring = new T.Mesh(new T.TorusGeometry(.24, .003, 8, 90), new T.MeshBasicMaterial({ color: 0x4fe3ff })); ring.rotation.x = Math.PI / 2; ring.position.y = -.24; sc.add(ring);
  const disc = new T.Mesh(new T.CircleGeometry(.24, 60), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .06, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = -.24; sc.add(disc);

  // the stage lies the way the part does on him: a gun along, not on end
  const stage = new T.Group(); sc.add(stage);
  const root = new T.Group(); stage.add(root);
  let c = null, pc = null, power = 1, shell = null, parts = [], sel = null, view = 1.15;
  const PICKED = new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide });
  const drop = o => { if (o) { root.remove(o); dispose(o); } };
  const mark = g => g.traverse(o => { if (o.isMesh && !o.userData.mark) { const m = new T.Mesh(o.geometry, PICKED); m.userData.mark = true; m.raycast = () => { }; o.add(m); } });
  function part(i) {
    drop(parts[i]); const b = buildPart(c, c.parts[i], i, pc, power); parts[i] = b.group; root.add(b.group);
    if (sel === i) mark(b.group);
  }
  function drawShell(coarse) { drop(shell); shell = buildShell(c, pc, power, coarse); root.add(shell); shell.traverse(o => { o.castShadow = o.receiveShadow = true; }); }
  function all() { drawShell(); parts.forEach(drop); parts = []; c.parts.forEach((_, i) => part(i)); dots(); }

  // ---------- The dots that shape a drawn piece ----------
  const dotG = new T.Group(); stage.add(dotG);
  const dotTex = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'); g.fillStyle = '#04121a'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 22, 0, 7); g.fill(); return new T.CanvasTexture(k); })();
  function dots() {
    dotG.clear(); const p = c && c.parts[sel]; if (!p || !F.isDrawn(p)) return;
    const f = F.frame(p, c.base);
    p.pts.forEach((q, i) => { const d = F.toDir(f, q[0] * p.s[0], q[1] * p.s[1]), s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.setScalar(.026); s.position.set(...F.point(c, d, p.lift + p.t)); s.userData.out = new T.Vector3(...F.stand(c, { ...p, at: F.aeOf(d, c.base) }).Z); s.renderOrder = 9; s.userData.i = i; dotG.add(s); });
  }
  const v = new T.Vector3(), v2 = new T.Vector3(), flat = o => { o.getWorldPosition(v).project(cam); const { W, H } = size(); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  // the dot under a finger, on the near side only
  function dotAt(x, y, reach) {
    let best = null, far = reach;
    for (const s of dotG.children) { if (v.copy(cam.position).sub(s.getWorldPosition(v2)).dot(v2.copy(s.userData.out).applyQuaternion(stage.quaternion)) < 0) continue; const p = flat(s), k = Math.hypot(p.x - x, p.y - y); if (k < far) { far = k; best = s.userData.i; } }
    return best;
  }

  // ---------- Where a finger is ----------
  const ray = new T.Raycaster(), p2 = new T.Vector2();
  const aim = (x, y) => { const { W, H } = size(); p2.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(p2, cam); };
  function at(x, y) {
    aim(x, y); const h = ray.intersectObject(root, true).find(k => k.object.userData.part !== undefined);
    if (!h) return null;
    const q = F.fromPoint(c, stage.worldToLocal(h.point.clone()).toArray());
    return { part: h.object.userData.part, dir: q.dir, lift: Math.max(0, q.out - F.radius(c, q.dir)) };
  }
  // the same, but through whatever stands on the shell, for dragging along it
  function onShell(x, y) { aim(x, y); const h = shell && ray.intersectObject(shell, true)[0]; return h ? F.fromPoint(c, stage.worldToLocal(h.point.clone()).toArray()).dir : null; }

  // ---------- The finger's own marks ----------
  let ink = null;
  const INK = new T.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  const INK2 = new T.LineBasicMaterial({ color: 0x4fe3ff, depthTest: false, transparent: true, opacity: .6 });
  function draw(list, both) {
    if (ink) { stage.remove(ink); ink.children.forEach(l => l.geometry.dispose()); ink = null; }
    if (!list || list.length < 2) return;
    ink = new T.Group(); ink.renderOrder = 8;
    for (const s of both ? [1, -1] : [1]) { const g = new T.BufferGeometry().setFromPoints(list.map(q => { const m = F.point(c, q.dir, q.lift + .004); return new T.Vector3(m[0] * s, m[1], m[2]); })); ink.add(new T.Line(g, s > 0 ? INK : INK2)); }
    stage.add(ink);
  }
  const brush = new T.Mesh(new T.TorusGeometry(1, .02, 6, 60), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .8, depthTest: false })); brush.visible = false; brush.renderOrder = 9; stage.add(brush);
  function ringAt(hit, wide) {
    brush.visible = !!hit; if (!hit) return;
    const q = F.stand(c, { at: F.aeOf(hit.dir, c.base), lift: .004 }), round = !F.isTube(c.base) && !F.isSlab(c.base); brush.position.set(...q.at); brush.quaternion.setFromUnitVectors(v2.set(0, 0, 1), v.set(...q.Z)); brush.scale.setScalar((round ? F.radius(c, hit.dir) : F.R0) * wide * F.DEG * .8);
  }

  const tool = { down: () => false, move() { }, up() { }, cancel() { } };
  const tt = M3D.turntable(cv, { yaw: .55, pitch: .08, dist: 1.15, min: .38, max: 2.2, pitchMin: -1.2, pitchMax: 1.35, enabled, tool, onTap: (x, y) => api.onTap?.(x, y) });
  const zero = new T.Vector3(0, .005, 0);
  let camTo = null;
  function inset() {
    // the part sits in the middle of what the panel and the tools leave
    const { W, H } = size(), r = document.getElementById('fPanel')?.getBoundingClientRect(); let x = 0, y = 0;
    if (r && r.width) { if (r.left > W * .45) x = (W - r.left) / 2; else y = (H - r.top) / 2; }
    if (x || y) cam.setViewOffset(W, H, x, y, W, H); else cam.clearViewOffset();
  }
  const api = {
    sc, cam, tt, tool, at, onShell, dotAt, draw, ring: ringAt,
    // open a part: custom, its finish and the suit's power; far: how far
    // off it's looked at, so a hand fills the screen as well as a chest does
    set(custom, finish, pw, far, lie) {
      c = custom; pc = finish; power = pw; sel = null; camTo = null; if (lie) { stage.rotation.set(...lie); stage.updateMatrixWorld(true); }
      if (far) { view = far; tt.limits(far * .33, far * 2); tt.dist = far; ring.scale.setScalar(far / 1.15); ring.position.y = disc.position.y = -.24 * far / 1.15; disc.scale.setScalar(far / 1.15); key.position.set(.5, .8, .9).multiplyScalar(far); const k = key.shadow.camera, w = .3 * far; k.left = k.bottom = -w; k.right = k.top = w; k.far = 3 * far; k.updateProjectionMatrix(); }
      all();
      // a sword is mostly blade, so it's looked at round its own middle
      zero.set(0, .005, 0); if (far && lie && lie[0]) { const b = new T.Box3().setFromObject(root), z = b.getCenter(v); zero.set(0, 0, z.z); view = Math.max(far * .7, b.getSize(v2).length() * 2.1); tt.limits(view * .25, view * 2); tt.dist = view; }
    },
    rebuild: all, part, dots,
    // the shell moved: everything on it moves too. quick: just the shell,
    // while a finger is still down
    shell(quick) { drawShell(quick ? .56 : 1); if (!quick) { parts.forEach((_, i) => part(i)); dots(); } },
    select(i) { sel = i; parts.forEach((_, k) => part(k)); if (i === -1) { drawShell(); mark(shell); } else drawShell(); dots(); },
    // turn to face a direction
    face(p) { v.set(...F.stand(c, p).Z).applyQuaternion(stage.quaternion); let k = Math.atan2(v.x, v.z) + (Math.abs(v.y) > .9 || !stage.rotation.x ? 0 : .5) - tt.yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); camTo = { yaw: tt.yaw + (Math.abs(v.y) > .9 ? 0 : k), pitch: Math.max(-.6, Math.min(1, Math.asin(Math.max(-1, Math.min(1, v.y))) * .7)) }; },
    // step back if what's been added needs the room
    room(far) { if (far <= view * 1.05) return; view = far; tt.limits(far * .2, far * 2); tt.dist = Math.max(tt.dist, far); },
    get far() { return view; },
    frame(dt) {
      const { W, H } = size(); cam.aspect = W / H; cam.updateProjectionMatrix();
      if (tt.held) camTo = null;
      if (camTo) { const k = 1 - Math.exp(-7 * dt); tt.yaw += (camTo.yaw - tt.yaw) * k; tt.pitch += (camTo.pitch - tt.pitch) * k; if (Math.abs(camTo.yaw - tt.yaw) < .005) camTo = null; }
      tt.update(dt); const d = tt.dist; tt.dist = d * (W < H ? Math.min(1.7, H / W * .72) : 1); tt.place(cam, zero); tt.dist = d; inset();
      rigL.rotation.y = tt.yaw; ring.rotation.z += dt * .3;
      loose(performance.now()); renderer.render(sc, cam);
    },
  };
  return api;
}
