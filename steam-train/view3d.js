// Steam Line in 3D (23 Dec, #67; steam-train/DESIGN-3d.md): the scene, the
// camera, and what's under a finger. The land, the track and the trains are
// in files of their own. The rules know nothing of any of it: they talk to
// VIEW, as they do to the flat map in view2d.js.
//
// The game's own script is a plain one, and a module can see what it
// declares (G, W, H, TER, S...), so nothing is handed over.
//
// A square is 7.2 m, and the middle of the map is the middle of the world: x
// runs east, z south, y up. North is up when the map opens.
import * as T3 from 'three';
import { roomEnv } from '../shared/env3d.js';
import { buildSky } from '../shared/stuff3d.js';
import { U, SUN, wx, wz } from './place3d.js';
import { makeLand } from './land3d.js';
import { makeTrack } from './track3d.js';
import { makeTrains } from './trains3d.js';

const RAD = Math.PI / 180, FOV = 32, mix = (a, b, k) => a + (b - a) * k, V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);

export async function open() {
  const gl = $('#gl'), renderer = new T3.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(FOV, 1, .5, 2000);
  scene.fog = new T3.Fog('#c3d4e2', 300, 1400);
  const env = () => { scene.environment = roomEnv(renderer, '#86aede', '#4c5636', [[9, 15, 8, 5, 5, '#fff2d6', 9], [0, 17, -4, 16, 7, '#ffffff', 1.1]]); }; env(); scene.environmentIntensity = .75;
  const sun = new T3.DirectionalLight('#ffe6bd', 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .08; scene.add(sun, sun.target, new T3.HemisphereLight('#cfe0ff', '#5c6240', .7));
  const sky = buildSky({ sun: SUN, clouds: .42 }), su = sky.mesh.material.uniforms; su.top.value.set('#3f7fc4'); su.low.value.set('#c3d4e2'); su.glow.value.set('#ffe9c4'); sky.mesh.scale.setScalar(15); sky.mesh.frustumCulled = false; scene.add(sky.mesh);

  // How much it draws. On a slow device things give way one step at a time:
  // shadows first, then sharpness, then how many trains are in full. Smooth
  // movement is kept longest. Down a step after a second and a half of slow
  // frames; up again after ten quick seconds, but not to a step it has had to
  // leave twice.
  const STEPS = [{ every: 2, sharp: 1.4, full: true, shadow: true }, { every: 5, sharp: 1.4, full: true, shadow: true }, { every: 9, sharp: 1.4, full: true, shadow: false }, { every: 9, sharp: 1, full: true, shadow: false }, { every: 9, sharp: .75, full: false, shadow: false }];
  const q = { level: 0, ...STEPS[0] }, left = [0, 0, 0, 0, 0]; let pace = 16, slow = 0, quick = 0, seenAt = 0;
  const setLevel = n => { if (n > q.level) left[q.level]++; Object.assign(q, STEPS[n], { level: n }); slow = quick = 0; resize(); };
  function keepUp(now) {
    const ms = now - seenAt; seenAt = now; if (ms > 250 || ms <= 0) return;   // the tab was away
    pace += (ms - pace) * .06; slow = pace > 36 ? slow + ms : 0; quick = pace < 22 ? quick + ms : 0;
    if (slow > 1500 && q.level < STEPS.length - 1) setLevel(q.level + 1); else if (quick > 10000 && q.level && left[q.level - 1] < 2) setLevel(q.level - 1);
  }
  const at = { x: 32, y: 21 }, IN3 = { t: 0, r: 0, b: 0 }; let facing = 0, iw = innerWidth, ih = innerHeight;
  const zoom = () => S.zoom || 1;

  // ---------- The camera ----------
  // A square comes out about as big on the screen as on the flat map, so the
  // zoom means the same. It looks down steeply from far off and lower close to.
  const ZOOM3 = { min: .22, max: 8, steps: [.22, .35, .5, .75, 1, 1.5, 2, 3, 5, 8] };
  function pose() {
    const px = Math.max(32, Math.min(iw, ih) / 14) * zoom() / U, dist = ih / 2 / Math.tan(FOV * RAD / 2) / px;
    const k = Math.log(zoom() / ZOOM3.min) / Math.log(ZOOM3.max / ZOOM3.min), tilt = mix(62, 28, clamp(k, 0, 1)) * RAD;
    return { dist, tilt };
  }
  const eye = V(), aim = V();
  function aimCam() {
    const { dist, tilt } = pose(); aim.set(wx(at.x), 0, wz(at.y)); eye.set(aim.x + Math.sin(facing) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, aim.z + Math.cos(facing) * Math.cos(tilt) * dist);
    eye.y = Math.max(eye.y, land.heightAt(eye.x, eye.z) + 3); setCam(dist);
  }
  function setCam(dist, fov = FOV) {
    cam.fov = fov; cam.near = Math.max(.3, dist * .03); cam.far = dist + 1600; cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); cam.aspect = iw / ih;
    cam.setViewOffset(iw, ih, IN3.r / 2, (IN3.b - IN3.t) / 2, iw, ih); cam.updateMatrixWorld();
  }
  const ray = new T3.Raycaster(), nd = new T3.Vector2();
  // the point on the level ground under a place on the screen, in squares
  function ground(sx, sy, c = cam) {
    ray.setFromCamera(nd.set(sx / iw * 2 - 1, 1 - sy / ih * 2), c); const o = ray.ray.origin, d = ray.ray.direction, t = d.y < -.02 ? -o.y / d.y : 4000;
    return { x: (o.x + d.x * t) / U + W / 2, y: (o.z + d.z * t) / U + H / 2 };
  }
  // the same, but stopping at a hill
  function landed(sx, sy) {
    const flat = ground(sx, sy), o = ray.ray.origin, d = ray.ray.direction; if (d.y >= -.02) return flat;
    let t = Math.max(0, (o.y - 30) / -d.y); const end = (o.y + 8) / -d.y, step = Math.max(.4, (end - t) / 160); let was = t;
    for (; t < end; t += step) { if (o.y + d.y * t < land.heightAt(o.x + d.x * t, o.z + d.z * t)) { for (let a = was, b = t, k = 0; k < 8; k++) { t = (a + b) / 2; if (o.y + d.y * t < land.heightAt(o.x + d.x * t, o.z + d.z * t)) b = t; else a = t; } return { x: (o.x + d.x * t) / U + W / 2, y: (o.z + d.z * t) / U + H / 2 }; } was = t; }
    return flat;
  }
  const pv = V();
  // where a point of the map is on the screen, `up` metres off the ground
  function project(x, y, up = 0) { pv.set(wx(x), up, wz(y)).project(cam); return pv.z > 1 || pv.z < -1 ? null : [(pv.x + 1) / 2 * iw, (1 - pv.y) / 2 * ih]; }
  const hold = () => { at.x = clamp(at.x, 0, W); at.y = clamp(at.y, 0, H); aimCam(); };

  const land = makeLand(scene, q), track = makeTrack(scene, land, q), trains = makeTrains(scene, land, track, q);
  let all = true; const some = new Set();
  function rebuild() {
    if (!all && !some.size) return;
    track.plan(all ? null : some); land.build(all ? null : some); track.build(all ? null : some); all = false; some.clear(); shade = 9;
  }

  // ---------- Drawing ----------
  let shade = 9, mode = 'map';
  function light() {
    const { dist } = pose(), half = mode === 'map' ? clamp(dist * .62, 45, 260) : 70, c = sun.shadow.camera, s = half * 2 / 2048 * 4;
    sun.castShadow = q.shadow; if (c.right !== half) { Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 700 }); c.updateProjectionMatrix(); }
    // it moves in whole steps, or the edges of the shadows crawl
    sun.target.position.set(Math.round(aim.x / s) * s, 0, Math.round(aim.z / s) * s); sun.position.set(...SUN).multiplyScalar(3).add(sun.target.position);
  }
  function draw(now, dt) {
    rebuild(); track.update(dt, mode === 'map' ? pose().dist : 30); trains.see(eye); trains.update(now, dt);
    const tr = driving && G && G.trains.find(x => x.id === driving);
    if (tr && trains.ride(tr, eye, aim, dt)) { mode = 'ride'; eye.y = Math.max(eye.y, .8); setCam(20, 52); }
    else { mode = 'map'; aimCam(); }
    land.update(now, cam, mode === 'map' ? pose().dist : 40); light(); { const d = mode === 'map' ? pose().dist : 0; scene.fog.near = d * 1.25 + 160; scene.fog.far = d * 1.25 + 1100; } sky.mesh.position.set(eye.x, -20, eye.z);
    if (q.shadow && ++shade >= q.every) { shade = 0; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, cam); drawWords(now);
  }
  // the flat words and marks go on the canvas over the top (labels.js)
  function drawWords(now) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); drawLabels(now, (x, y, up = 0) => { const p = project(x, y, up); return p && [p[0] / PX, p[1] / PX]; }, { high: land.corner, body: tr => trains.bodyAt(tr), at, dist: mode === 'map' ? pose().dist : 0, w: iw / PX, h: ih / PX }); }
  const PX = 2;   // screen pixels to one of the words' own
  function resize() {
    iw = innerWidth; ih = innerHeight; S.zoom = clamp(zoom(), ZOOM3.min, ZOOM3.max);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.sharp)); renderer.setSize(iw, ih, false);
    cv.width = Math.ceil(iw / PX); cv.height = Math.ceil(ih / PX); cv.style.width = cv.width * PX + 'px'; cv.style.height = cv.height * PX + 'px'; cx.imageSmoothingEnabled = false; insets();
  }
  function insets() {
    const bar = $('.bar').getBoundingClientRect(), pn = $('#panel'); IN3.t = bar.bottom; IN3.r = IN3.b = 0;
    if (!pn.hidden) { const r = pn.getBoundingClientRect(); if (r.left > iw / 3) IN3.r = iw - r.left; else IN3.b = ih - r.top; }
    aimCam();
  }

  // ---------- Under a finger ----------
  function pick(sx, sy, exact) {
    const g = landed(sx, sy); if (exact || !G) return { fx: g.x, fy: g.y };
    const train = trains.under(sx, sy, project); if (train) return { fx: g.x, fy: g.y, train };
    // a town, a slide or its sign, where they're seen: they stand up, so the
    // ground behind them is some way off
    const P = 6, over = (p, w, h) => p && sx > p[0] - w / 2 - P && sx < p[0] + w / 2 + P && sy > p[1] - h - P && sy < p[1] + P, at2 = i => ({ fx: tx(i) + .5, fy: ty(i) + .5, train: null });
    for (const b of G.blocks) { const p = project(tx(b.i) + .5, ty(b.i) + .5), q = project(tx(b.i) + .5, ty(b.i) + .5, 7); if (p && q && over(p, 30, p[1] - q[1] + 20)) return at2(b.i); }
    let hit = null; for (const p of PLACES) { const a = project(p.x + p.w / 2, p.y + p.h * .75), b = a && project(p.x + p.w / 2, p.y + p.h * .75, p.h * U); if (!b) continue; const h = a[1] - b[1], w = h * p.w / p.h, n = p.h * U + 1.5, s = project(p.x + p.w / 2, p.y + p.h * .75, n), sign = RDG.textWidth(signOf(p)) * PX + 8; if ((over(a, w - P * 2, h) || s && over([s[0], s[1] + 8], sign, 22)) && (!hit || a[1] > hit.y)) hit = { y: a[1], p }; }
    const n0 = track.line && track.line.near(g.x, g.y);
    // but track in front of it is nearer the eye
    if (hit && !(n0 && n0.d < .3 && project(g.x, g.y)?.[1] > hit.y)) return at2(idx(hit.p.x, hit.p.y));
    // track drawn over the next square still counts as its own
    const i = inMap(Math.floor(g.x), Math.floor(g.y)) ? idx(Math.floor(g.x), Math.floor(g.y)) : -1, n = track.line && track.line.near(g.x, g.y);
    if (n && n.d < (i >= 0 && OCC[i] ? .2 : .6)) return { fx: tx(n.i) + .5, fy: ty(n.i) + .5, train: null };
    return { fx: g.x, fy: g.y, train: null };
  }

  const view = {
    kind: '3d', zooms: ZOOM3, lost: false, draw, resize, insets, pick, project, ground,
    changed(i) {
      if (i == null) { all = true; return; }
      // a road or a town with no track near is only its own picture (land3d.js, stand)
      for (let y = Math.max(0, ty(i) - 3); y <= Math.min(H - 1, ty(i) + 3); y++) for (let x = Math.max(0, tx(i) - 3); x <= Math.min(W - 1, tx(i) + 3); x++) if (maskAt(idx(x, y)) || track.line.spread[idx(x, y)] != null) { some.add(i); return; }
    },
    grab(sx, sy) {
      const c = cam.clone(), from = ground(sx, sy, c), x = at.x, y = at.y;
      return (a, b) => { const p = ground(a, b, c), far = Math.hypot(p.x - from.x, p.y - from.y), k = far > 80 ? 80 / far : 1; at.x = x + (from.x - p.x) * k; at.y = y + (from.y - p.y) * k; hold(); };
    },
    slide(dx, dy) { const c = Math.cos(facing), s = Math.sin(facing); at.x += (dx * c + dy * s) / T; at.y += (dy * c - dx * s) / T; hold(); },
    zoomTo(z, sx, sy) { if (Math.abs(z - zoom()) < .001) return; aimCam(); const a = ground(sx, sy); S.zoom = z; aimCam(); const b = ground(sx, sy); at.x += clamp(a.x - b.x, -20, 20); at.y += clamp(a.y - b.y, -20, 20); hold(); zoomButtons(); },
    focus(x, y) { at.x = x / T; at.y = y / T; hold(); },
    keep(x, y) {
      const p = project(x + .5, y + .5); if (!p) { at.x = x; at.y = y; hold(); return; }
      const m = 70, X = clamp(p[0], m, iw - IN3.r - m), Y = clamp(p[1], IN3.t + m, ih - IN3.b - m); if (X === p[0] && Y === p[1]) return;
      const a = ground(p[0], p[1]), b = ground(X, Y); at.x += a.x - b.x; at.y += a.y - b.y; hold();
    },
    seen(x, y) { const p = project(x / T, y / T); return !!p && p[0] > -30 && p[0] < iw + 30 && p[1] > -30 && p[1] < ih + 30; },
    middle: () => ({ x: Math.floor(at.x), y: Math.floor(at.y) }),
    ride(tr) { const e = placeVehicles(tr)[0]; at.x = e.x / T; at.y = e.y / T; },
    // turning goes in eighths, easing round; a twist follows the fingers
    turn(d) { const to = Math.round((goal ?? facing) / (Math.PI / 4) + d) * Math.PI / 4; goal = to; },
    twist(a0) { const f = facing; let on = 0; return (a, sx, sy) => { let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (!on) { if (Math.abs(d) < .22) return; on = Math.sign(d) * .22; } d -= on;   // a plain pinch doesn't turn it
      const p = ground(sx, sy); facing = f + d; goal = null; aimCam(); const n = ground(sx, sy); at.x += clamp(p.x - n.x, -20, 20); at.y += clamp(p.y - n.y, -20, 20); hold(); }; },
    look: v => trains.look(v), lens: trains.lens, backBy: (tr, px) => track.backBy(tr, px),
    // an arrow key as it looks on a turned map, to the nearest quarter
    arrow(d) { const n = ((Math.round(facing / (Math.PI / 2)) % 4) + 4) % 4; let [x, y] = d; for (let k = 0; k < n; k++) [x, y] = [y, -x]; return [x, y]; },
    ready() { rebuild(); },
    show() { gl.hidden = false; for (const k of ['turnL', 'turnR']) { const b = $('#' + k); b.hidden = false; b.setAttribute('aria-label', t(k)); } },
    hide() { gl.hidden = true; $('#turnL').hidden = $('#turnR').hidden = true; cv.style.width = cv.style.height = ''; },
    test: { renderer, scene, cam, q, setLevel, get pace() { return pace; }, at, land, track, trains, get facing() { return facing; }, set facing(v) { facing = v; goal = null; aimCam(); }, project, ground },
  };
  let goal = null; const easeTurn = dt => { if (goal == null) return; const d = goal - facing; if (Math.abs(d) < .002) { facing = goal; goal = null; } else facing += d * (1 - Math.exp(-dt * 9)); };
  view.draw = (now, dt) => { keepUp(now); easeTurn(dt); draw(now, dt); };
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); view.lost = true; });
  gl.addEventListener('webglcontextrestored', () => { env(); all = true; view.lost = false; });
  return view;
}
