// Armor Lab's bad guys in 3D (23 Dec; the rules are foes.js). Six robots
// from the same family as the first yellow one: chunky, glowing eyes, every
// part a piece of its own under the same six names, so any of them comes
// apart the way the first did.
import * as T from 'three';

const D = AL_DATA, dark = new T.MeshStandardMaterial({ color: 0x22262d, metalness: .6, roughness: .4 }), steel = new T.MeshStandardMaterial({ color: 0x9aa3ae, metalness: .9, roughness: .3 });
const EYE = { walker: 0x6dff9a, flyer: 0xffd34a, tank: 0xff6a3a, runner: 0x4fe3ff, digger: 0xffb02e, shadow: 0xff3b5c };
const bx = (w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const cy = (a, b, h, m, x = 0, y = 0, z = 0, rx = 0, rz = 0, n = 18) => { const o = new T.Mesh(new T.CylinderGeometry(a, b, h, n), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); return o; };
const grp = (at, ...l) => { const g = new T.Group(); g.add(...l); g.position.set(...at); return g; };
const Q = Math.PI / 2;

// each kind's six parts. c its colour, k the dark parts, e the eyes
const MADE = {
  walker: (c, k, e) => ({
    chest: grp([0, 1.35, 0], bx(.75, .6, .5, c), ...[0, 1, 2].map(i => bx(.77, .07, .52, k, 0, -.2 + i * .2))), head: grp([0, 1.85, 0], bx(.42, .32, .38, c), bx(.3, .07, .02, e, 0, .02, .2)),
    arm: s => grp([.5 * s, 1.55, 0], bx(.18, .5, .18, k, 0, -.2), cy(.08, .08, .3, c, 0, -.45, .12, Q)), leg: s => grp([.2 * s, 1.05, 0], bx(.22, .8, .24, k, 0, -.4), bx(.26, .12, .38, c, 0, -.8, .06)),
  }),
  // a drone: wings where the legs would be, two spinning blades, a beak
  flyer: (c, k, e) => ({
    chest: grp([0, .75, 0], cy(.3, .18, .5, c, 0, 0, 0, 0, 0, 8), cy(.31, .31, .08, k, 0, .1, 0, 0, 0, 8), cy(.1, .16, .16, e, 0, -.32, 0)), head: grp([0, 1.13, .08], bx(.34, .24, .34, c), cy(.0, .09, .22, k, 0, -.04, .27, Q, 0, 4), bx(.09, .07, .02, e, .1, .04, .18), bx(.09, .07, .02, e, -.1, .04, .18)),
    arm: s => grp([.3 * s, .7, .12], cy(.06, .06, .42, k, 0, -.12, .12, Q)),
    leg: s => { const w = grp([.3 * s, .95, -.05], bx(.6, .05, .3, c, .34 * s, .04, 0, 0, 0, .18 * s), bx(.2, .04, .2, k, .7 * s, .12, 0, 0, 0, .3 * s)), r = grp([.62 * s, .22, 0], bx(.62, .015, .06, steel), bx(.06, .015, .62, steel)); w.add(cy(.03, .03, .12, k, .62 * s, .16, 0), r); w.userData.spin = r; return w; },
  }),
  tank: (c, k, e) => ({
    chest: grp([0, 1.3, 0], bx(1.05, .8, .7, c), bx(1.1, .12, .74, k, 0, -.3), bx(.5, .3, .06, k, 0, .1, .36), ...[-1, 1].map(s => bx(.3, .22, .5, c, .5 * s, .45, 0, 0, 0, -.25 * s))), head: grp([0, 1.9, .05], cy(.26, .32, .28, c, 0, 0, 0, 0, 0, 10), bx(.36, .06, .04, e, 0, .02, .29)),
    arm: s => grp([.66 * s, 1.5, 0], bx(.26, .55, .28, k, 0, -.2), s > 0 ? cy(.13, .16, .5, steel, 0, -.45, .2, Q) : bx(.3, .26, .34, c, 0, -.5, .06)), leg: s => grp([.3 * s, .92, 0], bx(.36, .6, .4, k, 0, -.3), bx(.44, .3, .62, c, 0, -.75, .06)),
  }),
  runner: (c, k, e) => ({
    chest: grp([0, 1.15, .1], bx(.46, .5, .32, c, 0, 0, 0, .35), bx(.48, .06, .34, k, 0, .05, 0, .35)), head: grp([0, 1.52, .3], bx(.28, .2, .42, c, 0, 0, 0, .1), bx(.24, .05, .02, e, 0, .02, .215), bx(.03, .22, .3, k, 0, .16, -.1, -.3)),
    arm: s => grp([.32 * s, 1.32, .12], bx(.1, .42, .1, k, 0, -.16, 0, -.4), cy(.0, .05, .4, steel, 0, -.36, .24, 1.9, 0, 5)), leg: s => grp([.16 * s, .92, 0], bx(.14, .48, .16, c, 0, -.2, .06, -.45), bx(.1, .5, .1, k, 0, -.55, .04, .5), bx(.14, .06, .34, steel, 0, -.86, .02)),
  }),
  digger: (c, k, e) => { const drill = (r, l) => { const g = new T.Group(); g.add(cy(0, r, l, steel, 0, 0, 0, Q, 0, 10)); for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.TorusGeometry(r * (.95 - i * .22), r * .1, 6, 14), k); t.position.z = -l * .42 + i * l * .22; g.add(t); } return g; };
    return {
      chest: grp([0, 1.2, 0], cy(.42, .5, .75, c, 0, 0, 0, 0, 0, 12), cy(.51, .51, .1, k, 0, -.2, 0, 0, 0, 12), cy(.45, .45, .06, steel, 0, .3, 0, 0, 0, 12)),
      head: (() => { const d = drill(.24, .5), g = grp([0, 1.66, 0], cy(.3, .34, .16, c, 0, 0, 0, 0, 0, 12), bx(.12, .08, .04, e, .12, 0, .31), bx(.12, .08, .04, e, -.12, 0, .31)); d.rotation.x = -Q; d.position.y = .33; g.add(d); g.userData.spin = d; g.userData.axis = 'y'; return g; })(),
      arm: s => { const d = drill(.15, .4), g = grp([.52 * s, 1.35, 0], bx(.2, .44, .2, k, 0, -.14)); d.position.set(0, -.36, .24); g.add(d); g.userData.spin = d; g.userData.axis = 'z'; return g; }, leg: s => grp([.24 * s, .84, 0], bx(.26, .5, .28, k, 0, -.25), bx(.32, .3, .5, c, 0, -.68, .06)),
    }; },
  // tall and thin, a cloak and nothing much under it
  shadow: (c, k, e) => ({
    chest: grp([0, 1.3, 0], cy(.24, .44, .95, c, 0, -.12, 0, 0, 0, 7), ...[-1, 1].map(s => bx(.34, .1, .3, c, .27 * s, .34, 0, 0, 0, -.35 * s))), head: grp([0, 1.88, 0], cy(.06, .24, .46, c, 0, .05, -.03, 0, 0, 7), bx(.1, .035, .03, e, .075, -.03, .19, 0, 0, .35), bx(.1, .035, .03, e, -.075, -.03, .19, 0, 0, -.35)),
    arm: s => grp([.42 * s, 1.55, 0], bx(.09, .66, .1, k, 0, -.28), ...[-1, 0, 1].map(i => cy(0, .02, .22, steel, i * .035, -.68, .03, Math.PI, 0, 5))), leg: s => grp([.13 * s, .85, 0], cy(.1, .02, .8, k, 0, -.42, 0, 0, 0, 6)),
  }),
};

// buildFoe(design): { g, parts, guard, mats, eye, kind }. Its feet are at 0
// and it's built facing +z, at its own size.
export function buildFoe(d) {
  const paint = D.PAINTS.find(p => p.id === d.color)?.c || '#f0b429', c = new T.MeshStandardMaterial({ color: paint, metalness: .3, roughness: .45 }), k = dark.clone(), e = new T.MeshStandardMaterial({ color: 0x111111, emissive: EYE[d.kind], emissiveIntensity: 2 });
  if (d.kind === 'shadow') { c.metalness = 0; c.roughness = 1; k.color.set(0x0a0a10); }
  const m = MADE[d.kind](c, k, e), parts = { chest: m.chest, head: m.head, armL: m.arm(1), armR: m.arm(-1), legL: m.leg(1), legR: m.leg(-1) }, g = new T.Group(), inner = new T.Group(); g.add(inner);
  for (const p of Object.values(parts)) inner.add(p);
  // tougher ones wear a plate for each step of armor
  for (let i = 1; i < (d.armor || 1); i++) parts.chest.add(bx(.3 + i * .09, .07, .06, steel, 0, .24 - i * .11, (d.kind === 'tank' ? .4 : d.kind === 'digger' ? .5 : .29) + i * .008));
  let guard = null;
  if (d.kind === 'tank') { guard = grp([-.12, 1.15, .78], bx(1.3, 1.6, .1, steel), bx(1.1, 1.4, .06, c, 0, 0, .05), bx(1.32, .1, .16, k, 0, .5), bx(1.32, .1, .16, k, 0, -.5), bx(.5, .1, .04, e, 0, .28, .09)); inner.add(guard); }
  if (d.kind === 'digger' || d.kind === 'shadow') g.userData.sinks = true;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(d.size || 1);
  const eyes = []; g.traverse(o => { if (o.isMesh && o.material === e) eyes.push(o); });
  return { g, inner, parts, guard, mats: [c, k], eye: e, eyes, kind: d.kind };
}
// the ground it leaves: a mound and cracks for a digger under the floor, a
// dark pool for a shadow
const crackTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let a = i * .698 + .2, x = 0, y = 0; g.strokeStyle = 'rgba(12,10,8,.95)'; for (let s = 0; s < 4; s++) { g.lineWidth = 7 - s * 1.7; g.beginPath(); g.moveTo(x, y); a += Math.sin(i * 7 + s * 3) * .5; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); g.stroke(); } } return new T.CanvasTexture(c); })();
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(4,2,12,.95)'); r.addColorStop(.6, 'rgba(4,2,12,.75)'); r.addColorStop(1, 'rgba(4,2,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export function foeGround(kind) {
  if (kind !== 'digger' && kind !== 'shadow') return null;
  const g = new T.Group(), f = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: kind === 'digger' ? crackTex : poolTex, transparent: true, depthWrite: false })); f.rotation.x = -Q; f.position.y = .02; g.add(f); g.userData.flat = f;
  if (kind === 'digger') { const rock = new T.MeshStandardMaterial({ color: 0x5a6068, roughness: 1 }), rocks = Array.from({ length: 9 }, (_, i) => { const m = new T.Mesh(new T.DodecahedronGeometry(.12 + (i * 37 % 10) * .012), rock); m.position.set(Math.cos(i * 2.4) * (.15 + i * .05), .03, Math.sin(i * 2.4) * (.15 + i * .05)); m.castShadow = true; g.add(m); return m; }); g.userData.rocks = rocks; }
  return g;
}
// everything about how it looks this moment
export function poseFoe(v, r, now, ground) {
  const t = r.t, P = v.parts, go = r.mode === 'go' || r.mode === 'away', S = r.size || 1; v.g.visible = !r.gone;
  for (const k in P) P[k].visible = r.parts.includes(k); if (v.guard) v.guard.visible = r.guard > 0 && !r.down;
  v.g.position.set(r.x, r.y, r.z); v.g.rotation.set(0, r.yaw, 0); v.inner.position.set(0, 0, 0); v.inner.rotation.set(0, 0, 0);
  const st = Math.sin(t * (v.kind === 'runner' ? 13 : 7)); if (v.kind !== 'flyer') { const w = go ? .45 : .08; P.legL.rotation.x = st * w; P.legR.rotation.x = -st * w; P.armL.rotation.x = -st * w * .5; P.armR.rotation.x = st * w * .5; if (go) v.inner.position.y = Math.abs(st) * .04; }
  for (const p of Object.values(P)) if (p.userData.spin) { const q = p.userData.spin, a = now * .02 * (r.mode === 'wind' || r.mode === 'sink' ? 2 : 1); if (v.kind === 'flyer') q.rotation.y = a * 2; else if (p.userData.axis === 'y') { q.rotation.set(-Q, 0, a); } else q.rotation.z = a; }
  if (v.kind === 'flyer') { v.inner.rotation.x = r.mode === 'dive' ? 1.1 : r.mode === 'wind' ? -.5 : .12; if (r.mode === 'wind') v.inner.position.x = Math.sin(now * .05) * .06; }
  if (v.kind === 'runner') v.inner.rotation.x = r.mode === 'wind' ? -.35 : r.mode === 'leap' ? .6 : .15;
  // a hit flashes; a warning makes the eyes blaze (a swell, not a flicker)
  v.mats[0].emissive.setRGB(r.hurt || 0, (r.hurt || 0) * .8, (r.hurt || 0) * .6); v.eye.emissiveIntensity = ['wind', 'eyes'].includes(r.mode) ? 3 + 5 * Math.min(1, r.mt * 1.6) : 2;
  if (v.kind === 'digger') { v.inner.position.y -= r.hide * 2.7; if (r.mode === 'pop') v.inner.position.y += Math.sin(Math.min(1, r.mt / .3) * Math.PI) * .5; }
  if (v.kind === 'shadow') { const see = r.down ? 1 : 1 - r.hide; for (const m of v.eyes) m.scale.setScalar(r.mode === 'eyes' ? 2.1 : 1); v.eyes.forEach(m => m.scale.setScalar(r.mode === 'eyes' ? 2.1 : 1)); for (const m of v.mats) { m.transparent = true; m.opacity = see; m.depthWrite = see > .5; } v.eye.transparent = true; v.eye.opacity = r.mode === 'gone' ? 0 : r.mode === 'fade' ? Math.max(0, 1 - r.mt * 2.2) : 1; steelFade(v, see); }
  if (ground) {
    ground.visible = !r.down && (v.kind === 'digger' ? r.hide > .05 : r.mode !== 'gone' && r.hide > .02); ground.position.set(r.x, 0, r.z); const f = ground.userData.flat;
    if (v.kind === 'digger') { const shake = r.mode === 'wind' ? 1 : .35, big = r.mode === 'wind' ? .8 + Math.min(1, r.mt / .8) * .8 : .7; f.scale.setScalar(big * S); ground.userData.rocks.forEach((m, i) => { m.position.y = .03 + Math.abs(Math.sin(now * .02 + i * 1.7)) * .16 * shake; m.scale.setScalar(S); }); } else f.scale.setScalar(S * (.5 + r.hide * .5));
  }
}
function steelFade(v, see) { v.g.traverse(o => { if (o.isMesh && (o.material === steel || o.material.userData.fade)) { if (o.material === steel) { o.material = steel.clone(); o.material.userData.fade = true; } o.material.transparent = true; o.material.opacity = see; } if (o.isMesh) o.castShadow = see > .4; }); }
