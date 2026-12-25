// Armor Lab's sidekicks and the rubber duck (22 Dec). Randi: a game here
// isn't one without a corgi or a rubber duck, then "so dog armor?", then
// "can they pick their side animal?" (black cats, a dino). Each suit has a
// buddy: a corgi, a black cat, a little dino or a duck (or none). It sits by
// the stand and wears its own four pieces of armor in the suit's chest
// finish, and follows the suit round the test hall, flying with jets. The
// studio's rubber duck also sits on the hologram table and hides once in
// the hall. All drawn here, fresh, from simple solids; each faces +z.
import * as THREE from 'three';
import { look, G, glow, outline } from './suit3d.js';
import { wire } from './lights3d.js';
import { wornForge } from './forge3d.js';

const T = THREE;
const D = AL_DATA;
const mat = (c, r = .75) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
const M = {
  fur: mat(0xd98a3a), white: mat(0xf6f1e6), black: new T.MeshStandardMaterial({ color: 0x111111, roughness: .25 }), pink: mat(0xe9a0a0),
  cat: mat(0x1c1c22, .6), catEye: new T.MeshStandardMaterial({ color: 0x2a5a10, emissive: 0x6fe03a, emissiveIntensity: .6, roughness: .2 }),
  dino: mat(0x3f9a52, .55), dinoBelly: mat(0xc9e08a, .6), dinoSpike: mat(0xf08a1e, .5),
  duck: new T.MeshStandardMaterial({ color: 0xf5cc2a, roughness: .35 }), bill: new T.MeshStandardMaterial({ color: 0xf08a1e, roughness: .4 }),
};

const mesh = (parent, geo, m, pos, rot, scl) => {
  const o = new T.Mesh(geo, m); o.position.set(...pos);
  if (rot) o.rotation.set(...rot); if (scl) o.scale.set(...scl);
  o.castShadow = true; parent.add(o); return o;
};

// ---------- The animals ----------
// Each builds onto { body, head, tail, legs } and says how big it is, so the
// armor can be fitted: hs (head size), bs (body size, across and along),
// headTop, backTop (how high above the head's and body's middles they reach).
function rig() {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const head = new T.Group(); body.add(head);
  const tail = new T.Group(); body.add(tail);
  return { root, body, head, tail, legs: [] };
}
const leg = (R, x, z, len, r, fur, paw) => {
  const l = new T.Group(); l.position.set(x, -.05, z); R.body.add(l);
  mesh(l, G.cyl(r, r * .92, len), fur, [0, -len / 2, 0]);
  if (paw) mesh(l, G.ball(r * 1.05), paw, [0, -len, .01], 0, [1, .7, 1.2]);
  l.userData.len = len; l.userData.r = r;
  R.legs.push(l); return l;
};
const BUDDY = {
  corgi() {
    const R = rig(); R.body.position.y = .2;
    mesh(R.body, G.caps(.11, .3), M.fur, [0, 0, 0], [Math.PI / 2, 0, 0], [1.05, 1, .95]);
    mesh(R.body, G.ball(.1), M.white, [0, -.035, .12], 0, [.95, .8, 1]);
    R.head.position.set(0, .13, .25);
    mesh(R.head, G.ball(.095), M.fur, [0, 0, 0], 0, [1, .95, 1]);
    mesh(R.head, G.ball(.06), M.white, [0, -.03, .07], 0, [1, .8, 1.2]);
    mesh(R.head, G.ball(.018), M.black, [0, -.01, .145]);
    for (const s of [1, -1]) {
      mesh(R.head, G.ball(.014), M.black, [.045 * s, .03, .08]);
      mesh(R.head, G.cone(.045, .12, 4), M.fur, [.06 * s, .11, -.01], [0, Math.PI / 4, -.3 * s], [1, 1, .45]);
      mesh(R.head, G.cone(.03, .08, 4), M.pink, [.06 * s, .1, .004], [0, Math.PI / 4, -.3 * s], [1, 1, .3]);
    }
    for (const [x, z] of [[.065, .13], [-.065, .13], [.065, -.13], [-.065, -.13]]) leg(R, x, z, .12, .032, M.fur, M.white);
    R.tail.position.set(0, .04, -.2);
    mesh(R.tail, G.ball(.05), M.fur, [0, .02, -.02]); mesh(R.tail, G.ball(.03), M.white, [0, .04, -.06]);
    return Object.assign(R, { hs: 1, bs: [1, 1], legY: .2 });
  },
  cat() {
    const R = rig(); R.body.position.y = .24;
    mesh(R.body, G.caps(.085, .3), M.cat, [0, 0, 0], [Math.PI / 2, 0, 0]);
    R.head.position.set(0, .12, .24);
    mesh(R.head, G.ball(.08), M.cat, [0, 0, 0], 0, [1.05, .95, 1]);
    mesh(R.head, G.ball(.012), M.pink, [0, -.015, .078]);
    for (const s of [1, -1]) {
      mesh(R.head, G.ball(.017), M.catEye, [.033 * s, .015, .066], 0, [1, 1.2, .6]);
      mesh(R.head, G.cone(.035, .08, 4), M.cat, [.05 * s, .08, -.005], [0, Math.PI / 4, -.25 * s], [1, 1, .5]);
      mesh(R.head, G.cone(.022, .05, 4), M.pink, [.05 * s, .074, .01], [0, Math.PI / 4, -.25 * s], [1, 1, .3]);
      for (const y of [-.01, -.025]) mesh(R.head, G.box(.07, .002, .002), M.white, [.06 * s, y, .06], [0, 0, y * 4 * s]);
    }
    for (const [x, z] of [[.05, .14], [-.05, .14], [.05, -.14], [-.05, -.14]]) leg(R, x, z, .17, .022, M.cat, M.cat);
    // the long tail curls up
    R.tail.position.set(0, .03, -.22);
    for (let i = 0; i < 7; i++) mesh(R.tail, G.ball(.022), M.cat, [0, i * .035 + Math.sin(i * .5) * .01, -Math.sin(i * .35) * .06]);
    return Object.assign(R, { hs: .85, bs: [.78, 1], legY: .24 });
  },
  dino() {
    // a little dinosaur on two strong legs, leaning forward, tail out behind
    const R = rig(); R.body.position.y = .34;
    mesh(R.body, G.caps(.14, .22), M.dino, [0, 0, 0], [Math.PI / 2 - .25, 0, 0]);
    mesh(R.body, G.ball(.12), M.dinoBelly, [0, -.06, .06], 0, [.9, .8, 1.1]);
    R.head.position.set(0, .2, .25);
    mesh(R.head, G.ball(.11), M.dino, [0, 0, 0], 0, [.95, .9, 1.15]);
    mesh(R.head, G.box(.13, .06, .14), M.dino, [0, -.05, .07]);
    for (let i = 0; i < 4; i++) mesh(R.head, G.cone(.008, .02, 6), M.white, [-.045 + i * .03, -.075, .13], [Math.PI, 0, 0]);
    for (const s of [1, -1]) { mesh(R.head, G.ball(.022), M.white, [.06 * s, .04, .07]); mesh(R.head, G.ball(.012), M.black, [.068 * s, .042, .085]); }
    for (let i = 0; i < 5; i++) mesh(R.body, G.cone(.03, .06, 4), M.dinoSpike, [0, .15 - i * .01, .1 - i * .07], [-.3, 0, 0]);
    for (const s of [1, -1]) mesh(R.body, G.caps(.018, .06), M.dino, [.09 * s, -.02, .15], [-.9, 0, 0]);
    leg(R, .08, -.02, .22, .045, M.dino, M.dino); leg(R, -.08, -.02, .22, .045, M.dino, M.dino);
    R.tail.position.set(0, -.02, -.18);
    for (let i = 0; i < 5; i++) mesh(R.tail, G.ball(.1 - i * .017), M.dino, [0, -i * .015, -i * .07]);
    return Object.assign(R, { hs: 1.15, bs: [1.25, .9], legY: .34 });
  },
  duck() {
    const R = rig(); R.body.position.y = .16;
    mesh(R.body, G.ball(.13, 20, 14), M.duck, [0, 0, 0], 0, [1, .85, 1.3]);
    R.head.position.set(0, .16, .1);
    mesh(R.head, G.ball(.085, 18, 12), M.duck, [0, 0, 0]);
    mesh(R.head, G.ball(.05, 14, 10), M.bill, [0, -.02, .09], 0, [1.1, .4, 1.1]);
    for (const s of [1, -1]) mesh(R.head, G.ball(.015), M.black, [.05 * s, .025, .06]);
    leg(R, .05, 0, .07, .015, M.bill, null).children[0].scale.set(1, 1, 1);
    leg(R, -.05, 0, .07, .015, M.bill, null);
    for (const l of R.legs) mesh(l, G.box(.06, .01, .07), M.bill, [0, -.075, .02]);
    R.tail.position.set(0, .05, -.16); mesh(R.tail, G.cone(.04, .08, 8), M.duck, [0, .02, 0], [-1.1, 0, 0]);
    return Object.assign(R, { hs: .9, bs: [1.1, .85], legY: .16 });
  },
};

// buildBuddy(kind, suit, power): { root, body, head, tail, legs, jets, lights }
export function buildBuddy(kind, suit, power = 1) {
  if (!BUDDY[kind]) return null;
  const R = BUDDY[kind]();
  const chest = suit.pieces.chest, pc = chest.shape !== 'none' ? chest : { mat: 'steel', paint: 'none', wear: 'shiny', light: chest.light || 'cyan', beat: chest.beat };
  const m = role => look(pc, role, power);
  const lc = (D.LIGHTS.find(l => l.id === pc.light) || D.LIGHTS[0]).c;
  const jets = [], lights = [];
  const dg = suit.dog || {};
  const lit = (parent, pos, size, jet) => { const s = glow(lc, size, pc.beat); s.position.set(...pos); parent.add(s); (jet ? jets : lights).push(s); };
  // the helmet and the body armor are made for the corgi and scaled to fit
  const hg = new T.Group(); hg.scale.setScalar(R.hs); R.head.add(hg);
  const bg = new T.Group(); bg.scale.set(R.bs[0], R.bs[0], R.bs[1]); R.body.add(bg);
  // Made pieces (round 4): the suit's own sets, scaled to the buddy, and
  // coarser, being half the size: at the suit's detail the dragon corgi was
  // 100,000 triangles by itself.
  const worn = (pid, parent, fix) => {
    const q = dg[pid] === 'custom' && suit.made?.[pid]; if (!q) return;
    const f = wornForge(q.custom, q, power, glow, pid === 'dboots' ? .16 : .26), P = MAKE[pid], h = new T.Group(); h.position.set(...P.pos); h.scale.setScalar(P.fit); f.group.rotation.set(...(P.rot || [0, 0, 0])); h.add(f.group); parent.add(h); fix?.(h); lights.push(...f.lights); jets.push(...f.jets);
  };
  worn('dhelm', hg); worn('dvest', bg, h => { if (kind === 'duck') h.scale.multiply(new T.Vector3(.95, .9, .76)); });   // a duck is an egg: a full-length tube stood off it like a barrel
  worn('dback', bg);
  for (const l of R.legs) worn('dboots', l, h => { const len = l.userData.len, w = l.userData.r / .032 * .5; h.position.y = -len * .55; h.scale.set(w, Math.min(.5, len * .42 / .155), w); });
  // its weapon, on a post over its back and clear of its head
  if (dg.dgun === 'custom' && suit.made?.dgun) {
    const q = suit.made.dgun, f = wornForge(q.custom, q, power, glow, .26), top = R.head.position.y + .2 * R.hs, foot = .09 * R.bs[0], h = new T.Group(), z = -.03;
    h.position.set(0, top, z); h.scale.setScalar(MAKE.dgun.fit); f.group.rotation.set(...MAKE.lie('dgun', q.custom)); h.add(f.group); R.body.add(h); lights.push(...f.lights); jets.push(...f.jets); R.gun = h;
    mesh(R.body, G.cyl(.012, .016, top - foot), m('d'), [0, (top + foot) / 2, z]); mesh(R.body, G.cyl(.035, .042, .02, 14), m('m'), [0, foot + .01, z]);
  }
  switch (dg.dhelm) {
    case 'dknight': mesh(hg, G.cyl(.1, .1, .14, 18), m('m'), [0, .02, .01]); mesh(hg, G.box(.12, .012, .02), m('d'), [0, .03, .105]); break;
    case 'dsteel': mesh(hg, G.ball(.105, 18, 10, 0, Math.PI / 2), m('m'), [0, .03, 0], 0, [1, .8, 1.05]); mesh(hg, G.cyl(.14, .14, .01, 20), m('m'), [0, .03, 0]); break;
    case 'ddome': mesh(hg, G.ball(.115, 18, 12), m('m'), [0, .02, 0], 0, [1, 1, 1.05]); mesh(hg, G.shell(.118, .116, .05, -1, 2), m('g'), [0, .02, 0]); break;
    case 'dpower': mesh(hg, G.plate(.19, .15, .2, .06), m('m'), [0, .03, 0]); for (const s of [1, -1]) mesh(hg, G.box(.03, .012, .01), m('l'), [.04 * s, .04, .1]); lit(hg, [0, .04, .12], .1); break;
  }
  switch (dg.dvest) {
    case 'dplate': mesh(bg, G.shell(.125, .125, .3, -Math.PI * .75, Math.PI * 1.5), m('m'), [0, .01, 0], [Math.PI / 2, 0, Math.PI]); break;
    case 'dflak': mesh(bg, G.plate(.22, .08, .28, .04), m('m'), [0, .07, 0]); break;
    case 'dtrooper': mesh(bg, G.shell(.122, .122, .28, -Math.PI * .7, Math.PI * 1.4), m('m'), [0, .01, 0], [Math.PI / 2, 0, Math.PI]); mesh(bg, G.box(.2, .02, .04), m('d'), [0, .1, .05]); break;
    case 'dcore': mesh(bg, G.plate(.22, .09, .3, .04), m('m'), [0, .07, 0]); mesh(bg, outline('hex', .01), m('l'), [0, .12, .03], [-Math.PI / 2, 0, 0], [.03, .03, 1]); lit(bg, [0, .13, .03], .14); break;
    case 'dfoam': mesh(bg, G.box(.24, .04, .3), m('m'), [0, .12, 0]); break;
  }
  for (const l of R.legs) {
    const len = l.userData.len, r = l.userData.r * 1.3;
    if (dg.dboots === 'dpaws') mesh(l, G.cyl(r, r * 1.05, .06, 12), m('m'), [0, -len + .02, 0]);
    if (dg.dboots === 'djets') { mesh(l, G.cyl(r, r * 1.1, .07, 12), m('m'), [0, -len + .02, 0]); lit(l, [0, -len - .03, 0], .06, true); }
  }
  switch (dg.dback) {
    case 'dcape': mesh(bg, G.box(.2, .005, .3), mat(0x8a2a22), [0, .125, -.04], [.05, 0, 0]); break;
    case 'djetpack': for (const s of [1, -1]) { mesh(bg, G.caps(.035, .1), m('m'), [.05 * s, .14, -.04], [Math.PI / 2, 0, 0]); lit(bg, [.05 * s, .14, -.15], .09, true); } break;
    case 'dwings': for (const s of [1, -1]) mesh(bg, outline('bigwing', .01), m('m'), [.06 * s, .14, -.02], [-Math.PI / 2, 0, s > 0 ? 0 : Math.PI], [.25, .25, 1]); break;
    case 'dradio': mesh(bg, G.plate(.12, .1, .1, .02), m('m'), [0, .15, -.06]); mesh(bg, G.cyl(.003, .004, .2), m('d'), [.04, .27, -.08]); break;
  }
  R.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return Object.assign(R, { kind, jets, lights, power, L: wire(R.root, lights, .8) });
}

// sit, stand, run, fly. t: seconds
export function buddyPose(d, how, t, kick = 0) {
  if (d.gun) d.gun.position.z = -.03 - kick * .035;
  const sit = how === 'sit';
  d.tail.rotation.y = Math.sin(t * (sit ? (d.kind === 'cat' ? 2 : 9) : 14)) * (d.kind === 'dino' ? .25 : .5);
  d.head.rotation.z = sit ? Math.sin(t * .7) * .12 : 0;
  const run = how === 'run' ? Math.sin(t * 16) : 0;
  const n = d.legs.length;
  d.legs.forEach((l, i) => { l.rotation.x = how === 'fly' ? (n === 2 ? .3 : i < 2 ? -.8 : .8) : run * (i % 2 ? -.7 : .7) * (n === 2 || i < 2 ? 1 : -1); });
  // only a four-legged buddy sits back on its haunches
  const sits = sit && n === 4;
  d.body.rotation.x = sits ? -.35 : 0;
  d.body.position.y = d.legY + (sits ? .03 : Math.abs(run) * .02);
  if (sits) { d.legs[2].rotation.x = d.legs[3].rotation.x = -1.2; }
  if (d.kind === 'duck' && sit) d.body.rotation.z = Math.sin(t * 2) * .06;
}

// the studio's rubber duck, about 0.16 m long
export function buildDuck(s = 1) {
  const g = new T.Group();
  mesh(g, G.ball(.07, 20, 14), M.duck, [0, .055, 0], 0, [1.25, .85, 1]);
  mesh(g, G.ball(.045, 18, 12), M.duck, [.055, .12, 0]);
  mesh(g, G.ball(.03, 14, 10), M.bill, [.1, .11, 0], 0, [1.2, .45, 1]);
  mesh(g, G.cone(.03, .05, 10), M.duck, [-.09, .09, 0], [0, 0, .9]);
  for (const z of [.03, -.03]) mesh(g, G.ball(.009), M.black, [.085, .135, z]);
  g.scale.setScalar(s);
  return g;
}
export const BUDDIES = Object.keys(BUDDY);
