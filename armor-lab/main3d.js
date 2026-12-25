// Armor Lab in 3D (22 Dec): one renderer, two places. The lab is a dark
// workshop with the suit on a glowing stand, a hologram table and a robot
// arm that fits each piece; the test hall is a big lit room with targets
// and a practice robot. game.js runs everything else and calls in here
// through window.AL3D, the way Frost Runes' game.js calls its 3D modules.
//
// Look (Randi, 22 Dec): smooth, lit and glowing, not the pixel look of the
// other games. There's no bloom add-on in shared/three, so lights glow with
// soft additive sprites (suit3d.js) and the metal reflects a room made here
// for it (envMap), so steel, gold and titanium look like what they are.
import * as THREE from 'three';
import M3D from '../shared/model3d.js';
import { buildSuit, pose, arms, steady, thumb, setGlow, picture, dispose } from './suit3d.js';
import { buildBuddy, buddyPose, buildDuck } from './dog3d.js';
import { roomEnv } from '../shared/env3d.js';
import { makeCreator } from './creator3d.js';
import { buildPart, grains, wornForge } from './forge3d.js';
import { flare, powerUp, still, tick } from './lights3d.js';
import { buildFoe, foeGround, poseFoe } from './foes3d.js';
import { buildZombie, poseZombie } from './zombies3d.js';
import { warm } from '../shared/stuff3d.js';
import { buildCourse, buildFlag, buildPad, wave } from './courses3d.js';

const T = THREE;
const AL3D = { ok: false };
window.AL3D = AL3D;

let renderer = null;
try {
  if (document.createElement('canvas').getContext('webgl2')) {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  }
} catch (e) { renderer = null; }
if (renderer) start();
dispatchEvent(new Event('al3d'));

function start() {
  const stage = document.getElementById('stage');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.debug.checkShaderErrors = false;   // (asking for errors waits for the graphics card: see prep, below)
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const cv = renderer.domElement; cv.id = 'cv'; cv.tabIndex = 0; stage.append(cv);

  // ---------- The room the metal reflects ----------
  // A dark sphere with a few bright panels, blurred into a light probe.
  const labEnv = roomEnv(renderer);
  warm(() => AL3D.mode === 'hall', grains(), () => AL3D.warmed?.()); let outEnv = null; const hallEnv = roomEnv(renderer, '#5a6778', '#1a1d24', [[0, 16, 0, 20, 8, '#ffffff', 3.2], [-15, 6, 0, 3, 12, '#dfefff', 2], [15, 6, 0, 3, 12, '#dfefff', 2], [0, 6, 15, 12, 3, '#ffe2b0', 1.4]]);
  AL3D.env = labEnv;

  // sparks: one pool of glowing dots, shared by both places
  const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,220,140,.8)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  function sparkSystem(scene, max = 160, color = 0xffd08a, size = .06) {
    const pos = new Float32Array(max * 3), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ size, map: sparkTex, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
    pts.frustumCulled = false; scene.add(pts);
    const list = [];
    return {
      burst(p, n = 18, speed = 2.2, up = 1) {
        for (let i = 0; i < n && list.length < max; i++) list.push({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - .5) * speed, vy: Math.random() * speed * up, vz: (Math.random() - .5) * speed, life: .4 + Math.random() * .5 });
      },
      step(dt) {
        for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; s.vy -= 6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt; if (s.y < 0) { s.y = 0; s.vy *= -.3; } if (s.life <= 0) list.splice(i, 1); }
        for (let i = 0; i < max; i++) { const s = list[i]; pos[i * 3] = s ? s.x : 0; pos[i * 3 + 1] = s ? s.y : -99; pos[i * 3 + 2] = s ? s.z : 0; }
        geo.attributes.position.needsUpdate = true;
      },
    };
  }

  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H);
    for (const c of [lab.cam, hall.cam, creator.cam]) { c.aspect = W / H; c.updateProjectionMatrix(); }
  }

  // =================== The lab ===================
  const lab = (() => {
    const sc = new T.Scene();
    sc.background = new T.Color('#060a12'); sc.fog = new T.Fog('#060a12', 9, 22);
    sc.environment = labEnv;
    const cam = new T.PerspectiveCamera(32, 1, .05, 60);
    sc.add(new T.HemisphereLight(0x9fb8d8, 0x0a0d14, .55));
    const key = new T.SpotLight(0xffffff, 60, 14, .55, .5, 1.4); key.position.set(2.5, 5.5, 4.5); key.target.position.set(0, 1, 0);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; sc.add(key, key.target);
    const rim = new T.DirectionalLight(0x4fe3ff, 1.6); rim.position.set(-3, 3, -4); sc.add(rim);
    const fill = new T.DirectionalLight(0xffc89a, .5); fill.position.set(-4, 2, 3); sc.add(fill);
    const under = new T.PointLight(0x4fe3ff, 4, 3.5, 2); under.position.set(0, .3, 0); sc.add(under);

    // the floor: dark and matte, with a faint grid. A shiny one reflected the
    // lit panels of the room the metal reflects, and glowed pale blue all over
    const floor = new T.Mesh(new T.CircleGeometry(14, 64), new T.MeshLambertMaterial({ color: 0x0d121b }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    const grid = new T.GridHelper(24, 48, 0x1d4f66, 0x10263a); grid.position.y = .002; grid.material.transparent = true; grid.material.opacity = .45; sc.add(grid);

    // the stand: a round base with a glowing ring and a hologram band
    const standY = .14;
    const base = new T.Mesh(new T.CylinderGeometry(.72, .8, standY, 48), new T.MeshStandardMaterial({ color: 0x1a2130, metalness: .9, roughness: .3 }));
    base.position.y = standY / 2; base.receiveShadow = true; base.castShadow = true; sc.add(base);
    const ringMat = new T.MeshStandardMaterial({ color: 0x0a3340, emissive: 0x4fe3ff, emissiveIntensity: 2.2 });
    const ring = new T.Mesh(new T.TorusGeometry(.73, .012, 8, 80), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = standY; sc.add(ring);
    const disc = new T.Mesh(new T.CircleGeometry(.66, 48), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .12, blending: T.AdditiveBlending, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = standY + .003; sc.add(disc);
    const band = new T.Mesh(new T.CylinderGeometry(.75, .75, 2.1, 64, 1, true), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .05, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    band.position.y = standY + 1.05; sc.add(band);
    const ticks = new T.Group();
    for (let i = 0; i < 36; i++) { const m = new T.Mesh(new T.BoxGeometry(.006, i % 6 ? .03 : .07, .002), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .7 })); const a = i / 36 * Math.PI * 2; m.position.set(Math.sin(a) * .9, 0, Math.cos(a) * .9); m.rotation.y = a; ticks.add(m); }
    ticks.position.y = .5; sc.add(ticks);

    // the back of the workshop: benches with glowing strips, a hologram table
    const dark = new T.MeshStandardMaterial({ color: 0x141a24, metalness: .5, roughness: .6 });
    const strip = c => new T.MeshBasicMaterial({ color: c });
    for (const [x, z, r] of [[-3.6, -3.2, .5], [3.6, -3.2, -.5], [0, -4.6, 0]]) {
      const bench = new T.Group();
      const top = new T.Mesh(new T.BoxGeometry(2.4, .08, .9), dark); top.position.y = .95; bench.add(top);
      for (const sx of [-1.1, 1.1]) { const leg = new T.Mesh(new T.BoxGeometry(.08, .95, .8), dark); leg.position.set(sx, .47, 0); bench.add(leg); }
      const s = new T.Mesh(new T.BoxGeometry(2.4, .015, .015), strip(0x4fe3ff)); s.position.set(0, .9, .46); bench.add(s);
      const shelf = new T.Mesh(new T.BoxGeometry(2.4, 1.6, .1), dark); shelf.position.set(0, 1.9, -.4); bench.add(shelf);
      for (let i = 0; i < 4; i++) { const sc2 = new T.Mesh(new T.PlaneGeometry(.42, .3), new T.MeshBasicMaterial({ color: [0x123a52, 0x0f2f44, 0x1a4a3a, 0x3a2a12][i], transparent: true, opacity: .9 })); sc2.position.set(-.85 + i * .56, 1.95, -.34); bench.add(sc2); }
      bench.position.set(x, 0, z); bench.rotation.y = r; sc.add(bench);
    }
    const holo = new T.Group();
    const htable = new T.Mesh(new T.CylinderGeometry(.5, .55, .9, 32), dark); htable.position.y = .45; holo.add(htable);
    const hdisc = new T.Mesh(new T.CircleGeometry(.45, 32), new T.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .35, blending: T.AdditiveBlending })); hdisc.rotation.x = -Math.PI / 2; hdisc.position.y = .91; holo.add(hdisc);
    const hmodel = new T.Mesh(new T.IcosahedronGeometry(.22, 1), new T.MeshBasicMaterial({ color: 0x4fe3ff, wireframe: true, transparent: true, opacity: .7 })); hmodel.position.y = 1.3; holo.add(hmodel);
    holo.position.set(2.6, 0, .6); sc.add(holo);

    // the robot arm, hanging from the ceiling, that fits each piece
    const armMat = new T.MeshStandardMaterial({ color: 0xd9a63a, metalness: .6, roughness: .35 });
    const jointMat = new T.MeshStandardMaterial({ color: 0x20262f, metalness: .8, roughness: .3 });
    const armRoot = new T.Group(); armRoot.position.set(1.4, 3.4, .4); sc.add(armRoot);
    const mount = new T.Mesh(new T.CylinderGeometry(.18, .22, .14, 24), jointMat); armRoot.add(mount);
    const seg = (len) => { const g = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(.09, len, .09), armMat); m.position.y = -len / 2; m.castShadow = true; g.add(m); const j = new T.Mesh(new T.SphereGeometry(.07, 16, 12), jointMat); g.add(j); g.userData.len = len; return g; };
    const upperArm = seg(1.1), lowerArm = seg(1.0); armRoot.add(upperArm); lowerArm.position.y = -1.1; upperArm.add(lowerArm);
    const tip = new T.Group(); tip.position.y = -1.0; lowerArm.add(tip);
    const torch = new T.Mesh(new T.ConeGeometry(.035, .12, 12), jointMat); torch.rotation.x = Math.PI; torch.position.y = -.05; tip.add(torch);
    const torchGlow = new T.PointLight(0xffc070, 0, 1.6, 2); torchGlow.position.y = -.1; tip.add(torchGlow);
    let armAim = new T.Vector3(1.2, 2.4, .8), armGoal = armAim.clone();
    // two joints: turn the shoulder toward the goal, bend the elbow to reach
    function reach(dt) {
      armAim.lerp(armGoal, 1 - Math.exp(-6 * dt));
      // measured from the mount, not in the arm's own turned frame: the
      // first draft used worldToLocal, which includes the turn it was
      // setting, fed back on itself and went to NaN
      const local = armAim.clone().sub(armRoot.position);
      const d = Math.max(.2, Math.min(local.length(), 2.05)), a = 1.1, b = 1.0;
      armRoot.rotation.y = Math.atan2(local.x, local.z);
      // in the arm's plane: angles from straight down, toward the goal
      const down = Math.atan2(Math.hypot(local.x, local.z), -local.y);
      const A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
      const C = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))));
      upperArm.rotation.x = -(down + A);
      lowerArm.rotation.x = Math.PI - C;
    }

    const sparks = sparkSystem(sc);
    const gas = sparkSystem(sc, 120, 0x8fe04a, .14);
    const holder = new T.Group(); holder.position.y = standY; sc.add(holder);
    // the lab corgi, sitting by the stand, and the rubber duck on the table
    const dogSpot = new T.Group(); dogSpot.position.set(-1.05, 0, .65); dogSpot.rotation.y = .7; sc.add(dogSpot);
    // its own soft light, or a black cat vanishes into the dark floor
    const dogLamp = new T.SpotLight(0xffe2c0, 8, 4, .5, .6, 1.5); dogLamp.position.set(-1.05, 2.4, 1.4); dogLamp.target = dogSpot; sc.add(dogLamp);
    let dog = null, dogHop = 0;
    const duck = buildDuck(1.3); duck.position.set(2.85, .91, .85); duck.rotation.y = -2.2; sc.add(duck);
    let duckHop = 0;
    const hits = (obj, x, y) => { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), cam); return r.intersectObject(obj, true).length > 0; };
    let model = null, explodeK = 0, explodeTo = 0, target = new T.Vector3(0, 1.05, 0), targetTo = target.clone();
    const tt = M3D.turntable(cv, { yaw: .5, pitch: .12, dist: 4.2, min: 1.6, max: 8, enabled: () => AL3D.mode === 'lab' && !AL3D.busy?.(), onTap: (x, y) => AL3D.onTap?.(x, y) });
    let job = null;   // a piece being fitted: { id, t, done }
    // one part of the body by itself (round 2): the rest of the suit is
    // hidden and the camera comes in close on what's left
    let only = null, onlyPiece = null, near = 0, nearTo = 0;
    const areaOf = id => id.startsWith('w-') ? 'weapons' : AL_DATA.piece(id)?.area;
    function focus() {
      if (!model) return;
      model.root.traverse(o => {
        const id = o.userData.m3d?.id.split(':')[0];
        // the base layer shows only when it's the piece picked
        if (id) o.visible = !only || (areaOf(id) === only && (id !== 'body' || onlyPiece === 'body'));
        if (o.userData.wearer) o.visible = !only;
      });
      if (dog) dog.root.visible = !only || only === 'corgi';
      duck.visible = !only; armRoot.visible = !only;
      if (!only) { nearTo = 0; return; }
      if (only === 'corgi') { nearTo = .32; targetTo.set(dogSpot.position.x, .25, dogSpot.position.z); return; }
      const box = new T.Box3(); model.root.updateMatrixWorld(true);
      model.root.traverse(o => { if (!o.isMesh || o.userData.noPick) return; for (let q = o; q; q = q.parent) if (!q.visible) return; box.expandByObject(o); });
      if (box.isEmpty()) { nearTo = .4; targetTo.set(0, { head: 1.75, chest: 1.4, shoulders: 1.55, arms: 1.25, hands: 1, legs: .75, feet: .25, back: 1.45, weapons: 1.05 }[only], 0); return; }
      box.getCenter(targetTo); nearTo = Math.max(.24, Math.min(.9, box.getSize(new T.Vector3()).length() * .62));
    }
    let floatT = 0, litP = 1, footY = 0;

    // (a small phone cut the top off his helmet: the camera backs off till he fits)
    let free = 1;
    function offset() {
      const BAR = Math.max(54, document.querySelector('.bar').getBoundingClientRect().height - 8);   // taller under a clock
      const p = document.getElementById('panel'), r = p && !p.hidden ? p.getBoundingClientRect() : null;
      const x = r && r.left > W * .45 ? (W - r.left) / 2 : 0, under = r && r.top > H * .3 && r.width > W * .8, y = under ? (H - r.top - BAR) / 2 : 0;
      // what the panel and the bar leave him, of the whole height
      free = under ? (r.top - BAR) / H : 1;
      if (x || y) cam.setViewOffset(W, H, x, y, W, H); else cam.clearViewOffset();
    }
    return {
      sc, cam, tt,
      setSuit(suit, stats, blue, labels) {
        if (model) { holder.remove(model.root); dispose(model.root); }
        model = buildSuit(suit, { stats, blueprint: blue, labels });
        pose(model.rig, 'stand'); steady(model);
        model.root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
        holder.add(model.root);
        M3D.explode(model.root, explodeK);
        litP = stats.power; model.root.updateMatrixWorld(true); footY = model.root.getWorldPosition(new T.Vector3()).y; setGlow(model, litP, false, performance.now(), footY);
        if (dog) dogSpot.remove(dog.root);
        dog = buildBuddy(suit.buddy || 'corgi', suit, stats.power); if (dog) dogSpot.add(dog.root);
        ringMat.emissiveIntensity = .6 + 1.8 * stats.power;
        focus();
      },
      // one body area, or null for the whole suit
      only(a, id) { only = a; onlyPiece = id; if (!a) targetTo.set(0, 1.05, 0); else if (a === 'back') tt.yaw = Math.PI - .5; focus(); },
      explode(on) { explodeTo = on ? 1 : 0; },
      exploded: () => explodeTo > .5,
      // where the camera looks: a height on the suit, or the buddy beside it
      look(y, buddy) { targetTo.set(buddy ? dogSpot.position.x * .7 : 0, y, buddy ? dogSpot.position.z * .7 : 0); },
      // fit one piece: the arm swings to it, sparks fly, then done()
      fit(id, done) {
        if (!model) return done();
        let at = null;
        model.root.updateMatrixWorld(true);
        const box = new T.Box3();
        model.root.traverse(o => { if (o.userData.m3d && o.userData.m3d.id.split(':')[0] === id) box.expandByObject(o); });
        at = box.isEmpty() ? new T.Vector3(0, 1.2, 0) : box.getCenter(new T.Vector3());
        // reach from the front, a little out from the piece
        const out = at.clone(); out.z += .28; out.y += .05;
        armGoal.copy(out);
        job = { id, t: 0, at, done };
      },
      frame(dt, now) {
        tt.update(dt);
        target.lerp(targetTo, 1 - Math.exp(-4 * dt));
        // apart, the suit needs more room: the camera backs off with it
        near += (nearTo - near) * (1 - Math.exp(-5 * dt)); if (Math.abs(nearTo - near) < .002) near = nearTo;
        const d0 = tt.dist; tt.dist = d0 * (near ? 1 - (1 - near) * Math.min(1, near / (nearTo || 1)) : 1) * (1 + .55 * explodeK) * (W < H ? Math.max(Math.min(1.9, H / W * .85), .84 / free) : 1);   // upright, a narrow screen needs more room across
        tt.place(cam, target); tt.dist = d0;
        offset();
        explodeK += (explodeTo - explodeK) * Math.min(1, dt * 5);
        if (Math.abs(explodeTo - explodeK) < .002) explodeK = explodeTo;
        if (model) M3D.explode(model.root, explodeK);
        floatT += dt;
        ticks.rotation.y += dt * .25; hmodel.rotation.y += dt * .6; hmodel.rotation.x += dt * .2;
        band.material.opacity = .035 + .02 * Math.sin(now / 600);
        if (job) {
          job.t += dt;
          if (job.t > .32) { sparks.burst(job.at, 3, 1.6, .6); torchGlow.intensity = 3 + Math.random() * 4; }
          if (job.t > .7) { const d = job.done; torchGlow.intensity = 0; job = null; armGoal.set(1.2, 2.4, .8); d(); }
        }
        reach(dt);
        if (model) setGlow(model, litP, false, now, footY); if (dog) tick(dog.L, dog.lights, dogSpot.position.y, dog.power, now);
        if (dog) { buddyPose(dog, dogHop > 0 ? 'stand' : 'sit', now / 1000); dogHop = Math.max(0, dogHop - dt); dog.root.position.y = Math.sin(Math.min(1, dogHop / .5) * Math.PI) * .12; }
        duckHop = Math.max(0, duckHop - dt); duck.position.y = .91 + Math.sin(Math.min(1, duckHop / .4) * Math.PI) * .08; duck.rotation.z = Math.sin(duckHop * 30) * .15 * (duckHop > 0);
        sparks.step(dt); gas.step(dt);
        renderer.render(sc, cam);
      },
      // keep the suit in the middle of what the panel leaves: beside it on a
      // wide screen, above it on a phone held upright
      inset: { x: 0, y: 0 },
      labels() {
        if (!model || explodeK < .6) return [];
        const seen = new Set();
        return M3D.labels(model.root, cam, W, H).filter(l => { if (seen.has(l.id)) return false; seen.add(l.id); return true; });
      },
      pick(x, y) {
        if (dog && hits(dog.root, x, y)) { dogHop = .5; return 'dog'; }
        if (hits(duck, x, y)) { duckHop = .4; return 'duck'; }
        return model ? M3D.pick(model.root, cam, x, y, W, H) : null;
      },
      dogHop() { dogHop = .5; },
      // its lights come on, boots first. Returns how high each one is
      powerUp() { if (!model?.L.any) return []; powerUp(model.L); powerUp(dog?.L); return heights(model); },
      // the suit farts: a green puff out of the back of it
      puff() { gas.burst(new T.Vector3(0, standY + .95, -.22), 70, 1.2, .3); },
      // bored: shifting from foot to foot, k 0..1
      bored(k) { holder.rotation.z = Math.sin(performance.now() / 260) * .05 * k; },
      // a small picture of the suit for the rack
      snapshot() {
        const was = { yaw: tt.yaw, pitch: tt.pitch, dist: tt.dist }, k = explodeK, o = only; only = null; const at = targetTo.clone(); focus(); cam.clearViewOffset();
        tt.yaw = .45; tt.pitch = .1; tt.dist = 4.4; explodeK = 0; if (model) M3D.explode(model.root, 0);
        tt.place(cam, new T.Vector3(0, 1.05, 0)); if (model) still(model.L, model.lights, litP); renderer.render(sc, cam);
        const c = document.createElement('canvas'); c.width = 120; c.height = 150;
        const g = c.getContext('2d'), sw = cv.width, sh = cv.height, w = Math.min(sw, sh * .8), h = w * 1.25;
        g.drawImage(cv, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, 120, 150);
        Object.assign(tt, was); explodeK = k; only = o; targetTo.copy(at); focus();
        return c.toDataURL('image/jpeg', .7);
      },
    };
  })();

  const heights = m => [...new Set(m.lights.map(s => Math.round(s.userData.h * 12) / 12))].sort((a, b) => a - b);

  // =================== The test hall ===================
  const hall = (() => {
    const sc = new T.Scene();
    sc.background = new T.Color('#2a313c'); sc.fog = new T.Fog('#2a313c', 26, 60);
    sc.environment = hallEnv;
    const cam = new T.PerspectiveCamera(55, 1, .05, 120);
    const hemi = new T.HemisphereLight(0xdfe9ff, 0x2a2f38, 1.1); sc.add(hemi);
    const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(6, 16, 8);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 50 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    sc.add(sun);
    // a device that can't keep up gets a softer picture instead of a choppy one:
    // under 38 a second for two seconds, and it draws fewer dots, twice at most
    let calm = 0, sum = 0, n = 0, soft = 0; function keepUp(dt) { if (!dt) return; if (calm > 0) { calm -= dt; return; } sum += dt; if (++n < 80) return; const slow = sum / n > 1 / 38; sum = n = 0; if (slow && soft < 2) { soft++; calm = 1.5; renderer.setPixelRatio(Math.max(.8, renderer.getPixelRatio() * .72)); } }
    const S = 18, TOP = 14; let place = null, walls = [];
    // The first time something new is drawn, the graphics card has to build a
    // program for it, and everything stood still while it did: 2.5 seconds
    // going into the paintball field, long enough for friends in the arena to
    // drop out. So it's asked ahead and left to get on with it; the picture
    // waits, the game and the network don't.
    let stale = true, ready = true, turn = 0; function prep() { const me = ++turn, done = () => { if (me === turn) ready = true; }; stale = false; ready = false; renderer.compileAsync(sc, cam).then(done, done); setTimeout(done, 6000); }
      // where he is (courses3d.js draws it)

    const sparks = sparkSystem(sc, 300);
    const smoke = sparkSystem(sc, 200, 0x8fd8ff);
    const gas = sparkSystem(sc, 300, 0x8fe04a, .45);
    let model = null, dog = null, duckM = null, dark = false;
    // his lights fall on what's round him (not on a phone: one more to work out for every dot)
    const suitLamp = matchMedia('(pointer: coarse)').matches ? null : new T.PointLight(0xffffff, 0, 6, 1.7); if (suitLamp) sc.add(suitLamp);
    // and pool on the ground at his feet: in play he's seen from behind, and most of his lights are in front
    const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(), pools = new Map();
    function pool(M, x, y, z) { let m = pools.get(M); if (!m) { m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: poolTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); sc.add(m); pools.set(M, m); } const L = M.L, f = L.U.uF.value; m.visible = L.any && L.lum + f > .01; if (!m.visible) return; m.position.set(x, y + .02, z); m.scale.setScalar(2 + f * 1.7); m.material.color.copy(L.hue); m.material.opacity = Math.min(1, L.lum * (dark ? .3 : .12) + f * .75); }
    const dropPool = M => { const m = pools.get(M); if (m) { sc.remove(m); m.geometry.dispose(); m.material.dispose(); pools.delete(M); } };
    const suitG = new T.Group(); sc.add(suitG);
    const dogG = new T.Group(); sc.add(dogG);
    const shadowDisc = new T.Mesh(new T.CircleGeometry(.5, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35, depthWrite: false }));
    shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = .01; sc.add(shadowDisc);

    // ---- targets: a red and white disc on a post; high ones on the towers
    const tgtGeo = new T.CylinderGeometry(.42, .42, .06, 32);
    const tgtTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 5; i > 0; i--) { g.fillStyle = i % 2 ? '#d33a2c' : '#f6f1e6'; g.beginPath(); g.arc(64, 64, i * 12.5, 0, Math.PI * 2); g.fill(); } const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return tx; })();
    const tgtMats = [new T.MeshStandardMaterial({ color: 0xdddddd }), new T.MeshStandardMaterial({ map: tgtTex, roughness: .6 }), new T.MeshStandardMaterial({ map: tgtTex, roughness: .6 })];
    const postM = new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .6, roughness: .4 });
    const tgtMesh = new Map();
    function targetMesh(tg) {
      let g = tgtMesh.get(tg); if (g) return g;
      g = new T.Group();
      const post = new T.Mesh(new T.CylinderGeometry(.05, .07, tg.h - .4, 10), postM); post.position.y = (tg.h - .4) / 2; g.add(post);
      const pivot = new T.Group(); pivot.position.y = tg.h - .45; g.add(pivot);
      const board = new T.Mesh(tgtGeo, tgtMats); board.rotation.x = Math.PI / 2; board.position.y = .42; board.castShadow = true; pivot.add(board);
      g.userData.pivot = pivot;
      g.position.set(tg.x, tg.base || 0, tg.z); g.rotation.y = tg.face || 0;
      sc.add(g); tgtMesh.set(tg, g); return g;
    }

    // ---- the bad guys (foes3d.js)
    const foeMesh = new Map();
    function foeOf(r) {
      let v = foeMesh.get(r); if (v) return v;
      v = r.zombie ? buildZombie(r) : buildFoe(r); v.ground = foeGround(r.zombie ? 'digger' : r.kind); sc.add(v.g); if (v.ground) sc.add(v.ground); foeMesh.set(r, v); return v;
    }
    const dropFoe = v => { sc.remove(v.g); if (v.ground) sc.remove(v.ground); };
    const botY = new T.MeshStandardMaterial({ color: 0xf0b429, metalness: .3, roughness: .45 });

    // ---- shots and loose pieces
    const shotLook = {
      bot: [new T.SphereGeometry(.11, 12, 8), new T.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: .4, roughness: .7 })],
      me: [new T.CapsuleGeometry(.04, .22, 4, 8), new T.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffd34a, emissiveIntensity: 1.5 })],
      glow: [new T.CapsuleGeometry(.05, .35, 4, 8), new T.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x4fb8ff, emissiveIntensity: 3 })],
      dart: [new T.CapsuleGeometry(.035, .16, 4, 8), new T.MeshStandardMaterial({ color: 0x2f7dd1, roughness: .6 })],
      lob: [new T.SphereGeometry(.09, 12, 8), new T.MeshStandardMaterial({ color: 0x3d4a2e, roughness: .6 })],
    };
    const shotMesh = new Map();
    const looseMesh = new Map();

    // the camera sits behind the suit: at yaw camYaw from it, camYaw being the
    // suit's own turn plus a half turn (the suit starts facing -z, so 0)
    let camYaw = 0, camPos = new T.Vector3(0, 3, 12), shake = 0;
    // a suit where its body is, moving the way its body moves
    function poseSuit(M, g, b, st, now) {
      const name = b.ground ? (Math.hypot(b.vx, b.vz) > .4 ? 'walk' : 'stand') : b.jets || b.gliding ? 'fly' : 'jump';
      pose(M.rig, name, b.t, Math.min(1, Math.hypot(b.vx, b.vz) / 3));
      arms(M.rig, { shield: st.shield ? 1 : 0, swing: st.swing, aim: st.aim });
      steady(M, { swing: st.swing, shield: st.shield ? 1 : 0 });
      g.position.set(b.x, b.y, b.z);
      g.rotation.set(0, b.yaw, 0, 'XYZ');
      if (st.bored && b.ground) g.rotation.z = Math.sin(now / 260) * .05 * st.bored;
      if (b.down) { g.rotation.set(-1.45, b.yaw, 0, 'YXZ'); g.position.y = b.y + .25; }   // flat on his back, for repairs
      // flying leans into the way it goes; a weak lift wobbles
      if (!b.ground && b.jets) {
        const sp = Math.hypot(b.vx, b.vz);
        g.rotation.x = Math.min(.7, sp * .08);
        g.rotation.z = Math.sin(now / 70) * b.wob * .6;
      }
      // with plane wings he lies down into it and banks into a turn
      if (M.stats.plane) {
        const air = b.ground ? 0 : Math.min(1, Math.hypot(b.vx, b.vz) / 5), turn = Math.atan2(Math.sin(b.yaw - (M.yaw ?? b.yaw)), Math.cos(b.yaw - (M.yaw ?? b.yaw))); M.yaw = b.yaw;
        M.lean = (M.lean || 0) + (air * 1.3 - (M.lean || 0)) * .08; M.bank = (M.bank || 0) + (Math.max(-.8, Math.min(.8, -turn * 9)) * air - (M.bank || 0)) * .1;
        if (!b.down) { g.rotation.set(M.lean, b.yaw, M.bank, 'YXZ'); g.position.y = b.y + M.lean * .45; }
      }
      for (const s of M.spins) s.rotation.z += b.jets ? .75 : b.ground ? .12 : .4;
      setGlow(M, M.stats.power, !!b.jets, now, g.position.y);
      if (b.jets) for (const s of M.jets) { const p = s.getWorldPosition(new T.Vector3()); smoke.burst(p, 1, .6, -1); }
    }
    const rivals = new Map();
    function showDog(dog, g, d, now) {
      g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; buddyPose(dog, d.how, now / 1000, d.kick || 0); tick(dog.L, dog.lights, d.y, dog.power, now);
      for (const s of dog.jets) { s.material.opacity = d.how === 'fly' ? 1 : .2; s.scale.setScalar(s.userData.glow * (d.how === 'fly' ? 2 + Math.random() : 1)); }
    }
    // the arena's marks: a ring in his team's colour under each player with
    // his number over his head, the flags, and the middle
    const marks = new Map(), numTex = (n, c) => { const v = document.createElement('canvas'); v.width = v.height = 64; const g = v.getContext('2d'); g.fillStyle = c; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 36px Lexend, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 32, 35); const x = new T.CanvasTexture(v); x.colorSpace = T.SRGBColorSpace; return x; };
    function mark(key, make) { let m = marks.get(key); if (!m) { m = make(); sc.add(m); marks.set(key, m); } m.userData.used = true; return m; }
    function drawMarks(st, now) {
      for (const m of marks.values()) m.userData.used = false;
      for (const p of st.players || []) {
        const r = mark('r' + p.id + p.color, () => buildPad(p.color, .62)); r.position.set(p.x, COURSES.floor(walls, p.x, p.z, p.y, .05) + .035, p.z);
        if (p.n && !p.me && !p.help) { const n = mark('n' + p.id + p.color + p.n, () => new T.Sprite(new T.SpriteMaterial({ map: numTex(p.n, p.color), depthTest: true }))); n.scale.setScalar(.5); n.position.set(p.x, p.y + 2.45, p.z); }
        // down, and needs a friend: a ring to stand in, and a mark that shows through walls
        if (p.help) { const z = mark('h' + p.id, () => buildPad('#ffd23e', 1.9)); z.position.set(p.x, .045, p.z); z.material.opacity = .6 + Math.sin(now * .005) * .3; const n = mark('hn' + p.id, () => new T.Sprite(new T.SpriteMaterial({ map: numTex('!', '#d98a00'), depthTest: false, fog: false }))); n.scale.setScalar(p.me ? 0 : .8); n.position.set(p.x, 2.2 + Math.sin(now * .005) * .1, p.z); }
      }
      (st.flags || []).forEach((f, i) => {
        const pad = mark('fp' + i, () => buildPad(f.color, 1.3)); pad.position.set(f.home[0], .03, f.home[1]);
        const g = mark('f' + i, () => buildFlag(f.color)); g.position.set(f.x, f.y, f.z); g.rotation.set(0, f.held ? f.yaw : 0, f.down ? .9 : 0); wave(g.userData.cloth, now);
      });
      if (st.zone) { const z = mark('z' + st.zone.color, () => buildPad(st.zone.color, st.zone.r)); z.position.set(0, .04, 0); z.material.opacity = .55 + Math.sin(now * .004) * .25; }
      for (const [k, m] of marks) if (!m.userData.used) { sc.remove(m); marks.delete(k); }
    }
    return {
      sc, cam,
      // another player's suit in the hall, or (no suit) gone again
      setRival(id, suit, stats) {
        const old = rivals.get(id); if (old) { dropPool(old.model); sc.remove(old.g, old.disc, old.dogG); dispose(old.model.root); rivals.delete(id); }
        if (!suit) return;
        const model = buildSuit(suit, { stats, fine: .24 }), g = new T.Group(), disc = shadowDisc.clone(), dogG = new T.Group(), dog = buildBuddy(suit.buddy, suit, stats.power); model.stats = stats; if (dog) { dog.root.scale.setScalar(1.4); dogG.add(dog.root); }
        model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
        g.add(model.root); dogG.visible = g.visible = false; sc.add(g, disc, dogG); const show = () => { g.visible = dogG.visible = true; }; renderer.compileAsync(g, cam, sc).then(show, show); rivals.set(id, { model, g, disc, dog, dogG });
      },
      setSuit(suit, stats) {
        if (model) { dropPool(model); suitG.remove(model.root); dispose(model.root); }
        model = buildSuit(suit, { stats }); stale = true;
        model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
        suitG.add(model.root);
        model.stats = stats;
        if (dog) dogG.remove(dog.root);
        dog = buildBuddy(suit.buddy || 'corgi', suit, stats.power); if (dog) { dog.root.scale.setScalar(1.4); dogG.add(dog.root); }
      },
      reset() {
        for (const m of [...tgtMesh.values(), ...shotMesh.values(), ...looseMesh.values()]) sc.remove(m);
        tgtMesh.clear(); for (const v of foeMesh.values()) dropFoe(v); foeMesh.clear(); shotMesh.clear(); looseMesh.clear();
        if (duckM) { sc.remove(duckM); duckM = null; }
        for (const m of marks.values()) sc.remove(m); marks.clear();
        shake = 0; camYaw = 0; camPos.set(0, 3, 12);
      },
      // the course to play on (courses.js)
      // night: for the horde, moonlight and mist, so eyes and suit lights glow
      setCourse(id, night = false) {
        const c = buildCourse(id); if (place) sc.remove(place.g); place = c; sc.add(c.g); walls = COURSES.get(id).boxes; calm = 3; sum = n = 0; dark = night; stale = true; const L = c.light(night);
        sc.background = new T.Color(L.sky); sc.fog = new T.Fog(L.sky, ...L.fog); hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; sun.position.set(...L.sun[2]); sc.environment = c.out ? outEnv ||= roomEnv(renderer, '#86aede', '#4c5636', [[9, 15, 8, 5, 5, '#fff2d6', 9], [0, 17, -4, 16, 7, '#ffffff', 1.1], [-15, 7, -8, 9, 4, '#ffffff', .9]]) : hallEnv; sc.environmentIntensity = L.env;
      },
      // behind a suit that starts somewhere else, facing another way
      behind(b) {
        camYaw = b.yaw + Math.PI; camPos.set(b.x + Math.sin(camYaw) * 5, b.y + 3, b.z + Math.cos(camYaw) * 5);
      },
      // the lights jump: fire, hit or block. id: another player's suit. True
      // if it's a new flash (then it has a sound)
      flare(kind, id) { const v = id ? rivals.get(id) : { model, dog }; if (!v?.model) return false; const now = performance.now(); flare(v.dog?.L, kind, now); return flare(v.model.L, kind, now); },
      powerUp() { if (!model?.L.any) return []; powerUp(model.L); powerUp(dog?.L); return heights(model); },
      // nothing to wait for: it can be seen
      ready: () => ready,
      // while he's in the lab: the place he'd go to next
      ahead(id) { if (AL3D.mode === 'hall') return; this.setCourse(id); prep(); },
      shake(k) { shake = Math.max(shake, k); },
      burst(p, n, kind) { if (kind === 'gas') { gas.burst(p, n, 3.2, .35); return; } (kind === 'smoke' ? smoke : sparks).burst(p, n, kind === 'smoke' ? 1 : 3); },
      camYaw: () => camYaw,
      // st: everything the game knows this frame
      frame(dt, st, now) {
        const b = st.body;
        if (model) poseSuit(model, suitG, b, st, now);
        if (suitLamp && model) { const L = model.L, f = L.U.uF.value; suitLamp.position.set(b.x, b.y + .9, b.z); suitLamp.color.copy(L.hue); suitLamp.intensity = L.any ? L.lum * (dark ? 1.3 : .2) + f * 9 : 0; }
        // the other players' suits (the arena): { id, body, shield, swing, aim }
        for (const r of st.rivals || []) {
          const v = rivals.get(r.id); if (!v) continue;
          poseSuit(v.model, v.g, r.body, r, now); const fy = COURSES.floor(walls, r.body.x, r.body.z, r.body.y, .05); v.disc.position.set(r.body.x, fy + .01, r.body.z); pool(v.model, r.body.x, fy, r.body.z); if (v.dog && r.dog) showDog(v.dog, v.dogG, r.dog, now);
        }
        if (dog && st.dog) showDog(dog, dogG, st.dog, now);
        if (st.duck) {
          if (!duckM) { duckM = buildDuck(2.2); sc.add(duckM); }
          duckM.position.set(st.duck.x, st.duck.y - (st.duck.r || 0), st.duck.z); duckM.rotation.set(st.duck.rx || 0, (st.duck.ry || 0) + 2.3, st.duck.rz || 0);
        }
        const under = COURSES.floor(walls, b.x, b.z, b.y, .05); shadowDisc.position.set(b.x, under + .01, b.z); if (model) pool(model, b.x, under, b.z); shadowDisc.scale.setScalar(Math.max(.3, 1 - (b.y - under) * .06)); shadowDisc.material.opacity = .35 * Math.max(.1, 1 - (b.y - under) * .08);

        place?.tick(now); keepUp(dt); drawMarks(st, now);
        for (const tg of st.targets) {
          const g = targetMesh(tg);
          g.userData.pivot.rotation.x = tg.ang;
        }
        for (const r of st.robots) { const v = foeOf(r); r.zombie ? poseZombie(v, r, now, v.ground) : poseFoe(v, r, now, v.ground); if (r.mode === 'under' && Math.random() < .3) smoke.burst({ x: r.x, y: .1, z: r.z }, 1, .5); }
        for (const [r, v] of foeMesh) if (!st.robots.includes(r)) { dropFoe(v); foeMesh.delete(r); }
        const live = new Set();
        for (const s of st.shots) {
          live.add(s);
          let m = shotMesh.get(s);
          if (!m) { const [geo, mat] = shotLook[s.look || (s.from === 'bot' ? 'bot' : 'me')]; m = new T.Mesh(geo, mat); sc.add(m); shotMesh.set(s, m); }
          m.position.set(s.x, s.y, s.z); m.scale.setScalar(s.big || 1);
          const v = new T.Vector3(s.vx, s.vy, s.vz); if (v.lengthSq() > .01) m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
        }
        for (const [s, m] of shotMesh) if (!live.has(s)) { sc.remove(m); shotMesh.delete(s); }
        for (const o of st.loose) {
          let m = looseMesh.get(o);
          if (!m) {
            const from = o.foe && foeMesh.get(o.foe)?.parts[o.kind];
            m = from ? from.clone() : new T.Mesh(new T.BoxGeometry(.2, .2, .2), botY);
            // centre the part on its own middle so it tumbles about it
            m.visible = true; if (from) m.scale.setScalar(o.foe.size);
            const holder = new T.Group(); const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()); m.position.sub(c); holder.add(m);
            holder.traverse(x => { if (x.isMesh) x.castShadow = true; });
            m = holder; sc.add(m); looseMesh.set(o, m);
          }
          m.position.set(o.x, o.y, o.z); m.rotation.set(o.rx, o.ry, o.rz);
        }
        for (const [o, m] of looseMesh) if (!st.loose.includes(o)) { sc.remove(m); looseMesh.delete(o); }

        // the camera, behind and above, catching up with the suit's turn
        let d = b.yaw + Math.PI - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.hypot(b.vx, b.vz) > .5 || st.turnCam) camYaw += d * Math.min(1, dt * 2.2);
        camYaw += st.look * dt * 2.4;
        const narrow = W < H ? 1.35 : 1, back = (4.6 + Math.min(3, b.y * .15)) * narrow, up = (2.1 + b.y * .25) * narrow;
        const want = new T.Vector3(b.x + Math.sin(camYaw) * back, Math.max(.8, b.y + up), b.z + Math.cos(camYaw) * back);
        want.x = Math.max(-S + .6, Math.min(S - .6, want.x)); want.z = Math.max(-S + .6, Math.min(S - .6, want.z)); want.y = Math.min(TOP - .5, want.y);
        // cover between him and the camera: come in closer, so he's never hidden
        if (walls.length) { const eye = { x: b.x, y: b.y + 1.5, z: b.z }, k = COURSES.cut(eye, want, walls, .25); if (k !== null) { const q = Math.max(.12, k); want.set(eye.x + (want.x - eye.x) * q, eye.y + (want.y - eye.y) * q + (1 - q) * .7, eye.z + (want.z - eye.z) * q); } }
        camPos.lerp(want, 1 - Math.exp(-(walls.length ? 9 : 6) * dt));
        cam.position.copy(camPos);
        if (shake > 0) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * 1.5); }
        cam.lookAt(b.x, b.y + 1.25, b.z);
        sparks.step(dt); smoke.step(dt); gas.step(dt);
        if (stale) prep(); if (!ready) return;
        renderer.render(sc, cam);
      },
      // where a point on the floor plan is on the screen, for the hit words
      screen(x, y, z) { const v = new T.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, on: v.z < 1 }; },
    };
  })();

  // =================== The part creator ===================
  const creator = makeCreator(renderer, cv, labEnv, () => ({ W, H }), () => AL3D.mode === 'creator' && !AL3D.busy?.());
  // pictures of the ready-made helmets (in the finish they'd have) and of
  // the add-on parts, for the creator's trays; made once each
  const pics = new Map(), pic = (key, make) => { if (!pics.has(key)) pics.set(key, picture(make(), labEnv)); return pics.get(key); };

  Object.assign(AL3D, {
    ok: true, mode: 'lab', lab, hall, creator, canvas: cv,
    // a made weapon or buddy piece by itself, the way it's held
    madePic: (pid, pc, key) => pic(`made-${pid}|${key}|${pc.mat}|${pc.paint}|${pc.wear}|${pc.light}`, () => { const f = wornForge(pc.custom, pc, 1), g = new T.Group(); f.group.rotation.set(...MAKE.lie(pid, pc.custom)); g.add(f.group); g.rotation.y = MAKE[pid].weapon && !FORGE.isSlab(pc.custom.base) ? 1.15 : 0; return g; }),
    presetPic: (pid, id, pc) => thumb(pid, { ...pc, shape: 'custom', rev: 'p-' + id, custom: FORGE.preset(id, pid) }, labEnv),
    kitPic: k => pic('kit-' + k, () => { const c = k === 'guard' ? FORGE.preset('sword', 'w-right') : k === 'band' || k === 'skirt' ? FORGE.preset('blank', k === 'band' ? 'forearm' : 'chest') : { base: { w: .14, h: .16, d: .155, p: 2, q: 2 }, parts: [] }; return buildPart(c, { ...FORGE.addPart(k), both: false, at: k === 'guard' ? [0, 90] : k === 'skirt' ? [0, -100] : k === 'crest' ? [180, 80] : k === 'brim' ? [0, 10] : [0, k === 'fin' || k === 'ear' ? 40 : 0] }, 0, { mat: 'ceramic', paint: 'none', wear: 'shiny', light: 'cyan' }, 1).group; }),
    thumb: (pid, pc) => thumb(pid, pc, labEnv),
    // the corgi in one piece of armor, for the panel's tiles
    // a bad guy, for the picking screen
    hordePic: () => pic('horde', () => { const g = new T.Group(); [['shuffler', 0, 0, 2], ['sprinter', -.75, -.35, 4], ['shuffler', .78, -.4, 7]].forEach(([kind, x, z, seed], i) => { const r = { kind, seed, x: 0, y: 0, z: 0, yaw: i ? (i > 1 ? -.25 : .25) : 0, mode: 'go', mt: 1, t: 1 + i * .8, hide: 0, parts: HORDE.PARTS.slice() }, v = buildZombie(r); poseZombie(v, r, 0, null); v.g.position.set(x, 0, z); g.add(v.g); }); return g; }),
    foePic: d => pic('foe-' + JSON.stringify(d), () => { const v = buildFoe(d); if (v.guard) v.guard.position.x = -.5; return v.g; }),
    dogThumb: (() => { const kept = new Map(); return (kind, pid, shape, chest) => {
      const key = [kind, pid, shape, chest.mat, chest.paint, chest.wear, chest.light].join('|');
      if (!kept.has(key)) { const s = { pieces: { chest: { ...chest, shape: chest.shape === 'none' ? 'x' : chest.shape } }, dog: pid ? { [pid]: shape } : {} }; const d = buildBuddy(kind, s, 1); if (d) buddyPose(d, 'stand', 0); kept.set(key, d ? picture(d.root, labEnv, 0) : ''); }
      return kept.get(key);
    }; })(),
    resize,
    lost: false,
  });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); AL3D.lost = true; });
  cv.addEventListener('webglcontextrestored', () => { AL3D.lost = false; });
  addEventListener('resize', resize); resize();
}
