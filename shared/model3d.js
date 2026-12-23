// Model 3D: turning a model, flying it apart into labelled parts, and
// picking a part with a tap. Written 22 Dec for Armor Lab (#72), shared
// from the start because The Workshop (#71, a 3D take-apart and repair
// game) needs the same three things; whichever game came first was to set
// them up for the other.
//
//   import M3D from '../shared/model3d.js';
//   const tt = M3D.turntable(canvas, { yaw: .4, pitch: .15, dist: 4, min: 2, max: 8, onTap(x, y) { ... } });
//   M3D.part(mesh, { id: 'helmet', label: 'Helmet', dir: [0, 1, 0], far: .8 });
//   M3D.explode(root, k);                 // 0 together, 1 apart
//   M3D.labels(root, camera, w, h);       // [{ id, label, x, y, ax, ay }] on screen
//   M3D.pick(root, camera, x, y, w, h);   // the part id under a point, or null
//   tt.update(dt); tt.place(camera, target);
//
// A part is any Object3D. carried: true in its userData.m3d (set by the
// caller) marks a piece of a part that hangs on another bone: it flies, unlabelled.
// A part is any Object3D. It keeps where it sat (its home); explode moves it
// along its own direction, given in the model's own space, so a part on a
// turned arm still flies straight out from the model. Nothing here knows
// what the model is.
import * as THREE from 'three';

const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// ---------- Turning ----------
// Drag turns it (and tilts a little), with a little glide after letting go;
// two fingers pinch, the mouse wheel zooms; a press that barely moves is a
// tap. The caller says how big a zoom step is and where the limits are.
function turntable(el, opt = {}) {
  const o = { yaw: 0, pitch: .15, dist: 4, min: 1.5, max: 10, pitchMin: -.35, pitchMax: .9, onTap: null, enabled: () => true, ...opt };
  const t = { yaw: o.yaw, pitch: o.pitch, dist: o.dist, spin: 0, held: false };
  const fingers = new Map();
  let start = null, last = null, pinch = null;
  // tool: { down(x, y, e), move(x, y), up(x, y), cancel() }. down may take the
  // finger (returns true) to draw or drag on the model; otherwise it turns
  // it. A second finger always takes over to pinch, and the tool lets go.
  let tooling = false;
  const ok = () => o.enabled();
  el.addEventListener('pointerdown', e => {
    if (!ok()) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { el.setPointerCapture(e.pointerId); } catch (err) { }
    if (fingers.size === 1 && o.tool && o.tool.down(e.clientX, e.clientY, e)) { tooling = true; t.spin = 0; return; }
    if (fingers.size === 2 && tooling) { tooling = false; o.tool.cancel(); }
    if (fingers.size === 1) { start = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false }; last = { x: e.clientX, y: e.clientY, at: performance.now() }; t.held = true; t.spin = 0; }
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, dist: t.dist }; if (start) start.moved = true; }
  });
  el.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (tooling) { for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) o.tool.move(c.clientX, c.clientY); return; }
    if (pinch && fingers.size >= 2) {
      const [a, b] = [...fingers.values()];
      t.dist = Math.max(o.min, Math.min(o.max, pinch.dist * pinch.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1)));
      return;
    }
    if (!last) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y, now = performance.now();
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.moved = true;
    if (start && !start.moved) return;
    const k = 4 / Math.max(300, el.clientWidth);
    t.yaw -= dx * k * 1.6; t.pitch = Math.max(o.pitchMin, Math.min(o.pitchMax, t.pitch + dy * k));
    const gap = Math.max(1, now - last.at);
    t.spin = -dx * k * 1.6 / gap * 1000;
    last = { x: e.clientX, y: e.clientY, at: now };
  });
  const up = e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.delete(e.pointerId);
    if (fingers.size < 2) pinch = null;
    if (fingers.size) return;
    if (tooling) { tooling = false; if (e.type === 'pointercancel') o.tool.cancel(); else o.tool.up(e.clientX, e.clientY); return; }
    t.held = false;
    if (start && !start.moved && performance.now() - start.at < 400 && o.onTap) o.onTap(e.clientX, e.clientY);
    if (last && performance.now() - last.at > 80) t.spin = 0;
    start = last = null;
  };
  ['pointerup', 'pointercancel'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('wheel', e => { if (!ok()) return; e.preventDefault(); t.zoom(Math.exp(e.deltaY * .0015)); }, { passive: false });
  t.zoom = f => { t.dist = Math.max(o.min, Math.min(o.max, t.dist * f)); };
  t.turn = d => { t.yaw += d; };
  t.limits = (min, max) => { o.min = min; o.max = max; t.dist = Math.max(min, Math.min(max, t.dist)); };
  t.update = dt => {
    if (t.held) return;
    t.yaw += t.spin * dt;
    t.spin *= Math.exp(-3 * dt);
    if (Math.abs(t.spin) < .01) t.spin = 0;
  };
  // the camera on a sphere round the target
  t.place = (camera, target) => {
    const c = Math.cos(t.pitch);
    camera.position.set(target.x + Math.sin(t.yaw) * c * t.dist, target.y + Math.sin(t.pitch) * t.dist, target.z + Math.cos(t.yaw) * c * t.dist);
    camera.lookAt(target);
  };
  return t;
}

// ---------- Parts ----------
// dir: where it flies, in the model's space (normalised here); far: how far
// at k = 1, in the model's units.
function part(obj, { id, label, dir = [0, 1, 0], far = .6 } = {}) {
  obj.userData.m3d = { id, label, dir: new THREE.Vector3(...dir).normalize(), far, home: obj.position.clone() };
  return obj;
}
const partsOf = root => { const out = []; root.traverse(o => { if (o.userData.m3d) out.push(o); }); return out; };

const _q = new THREE.Quaternion(), _rq = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
// Moves every part from its home along its direction by k (eased here).
// The direction is in the root's space; each part's parent may be turned or
// scaled, so it's turned into the parent's own space first.
function explode(root, k) {
  const e = ease(Math.max(0, Math.min(1, k)));
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(_rq);
  for (const p of partsOf(root)) {
    const m = p.userData.m3d;
    p.position.copy(m.home);
    if (!e) continue;
    p.parent.getWorldQuaternion(_q); p.parent.getWorldScale(_s);
    _v.copy(m.dir).applyQuaternion(_rq).applyQuaternion(_q.invert()).multiplyScalar(m.far * e);
    _v.set(_v.x / _s.x, _v.y / _s.y, _v.z / _s.z);
    p.position.add(_v);
  }
}

// Where each part and its home are on a w x h screen. ax, ay: the home, for
// a line from the label to where the part belongs. Behind the camera: left out.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _box = new THREE.Box3();
function labels(root, camera, w, h) {
  root.updateMatrixWorld(true);
  const out = [];
  for (const p of partsOf(root)) {
    const m = p.userData.m3d;
    // a part carried on another bone (a sleeve of a suit's under layer)
    // flies with its part but gets no label of its own
    if (m.carried) continue;
    _box.setFromObject(p); if (_box.isEmpty()) continue;
    _box.getCenter(_a);
    _b.copy(m.home); p.parent.localToWorld(_b);
    _b.add(_a).sub(p.getWorldPosition(_v));   // the same point on the part, at home
    _a.project(camera); _b.project(camera);
    if (_a.z > 1 || _a.z < -1) continue;
    out.push({ id: m.id, label: m.label, x: (_a.x + 1) / 2 * w, y: (1 - _a.y) / 2 * h, ax: (_b.x + 1) / 2 * w, ay: (1 - _b.y) / 2 * h, depth: _a.z });
  }
  return out;
}

const ray = new THREE.Raycaster(), _p = new THREE.Vector2();
function pick(root, camera, x, y, w, h) {
  _p.set(x / w * 2 - 1, -(y / h) * 2 + 1);
  ray.setFromCamera(_p, camera);
  for (const hit of ray.intersectObject(root, true)) {
    let o = hit.object;
    if (!o.visible || o.userData.noPick) continue;
    while (o && !o.userData.m3d) o = o.parent;
    if (o) return o.userData.m3d.id;
  }
  return null;
}

export default { turntable, part, explode, labels, pick, ease };
