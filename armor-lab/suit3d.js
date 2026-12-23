// Armor Lab: a suit as a three.js model (22 Dec). buildSuit(suit) makes a
// mannequin with joints (the rig) and puts every piece on its bone, each
// piece made of a few plates, shells, tubes and caps. The shapes are drawn
// fresh in code for this game: the middle kid tester's own suits (boxes,
// foam tubes, a slab chest, a box helmet with a cross slit) were looked at
// for what pieces a suit has, and his style is one set among five, the
// foam one. No film suit was the model for any shape.
//
// The model faces +z, y is up, the feet stand on y 0, and 1 is a metre. The
// wearer's right is -x.
import * as THREE from 'three';
import M3D from '../shared/model3d.js';
import { wornForge, dispose } from './forge3d.js';
import { LOOSE, lit as shine, tick, wire } from './lights3d.js';

// data.js is a classic script; its const is in the page's global scope, which modules can read
const D = AL_DATA;
const T = THREE;

// ---------- Materials ----------
// One material per look, kept: a suit is rebuilt each time a piece changes,
// and the same steel is used dozens of times.
const mats = new Map();
const col = c => new T.Color(c);
const RUST = col('#7d3f1e');
function look(pc, role, power) {
  const m = D.mat(pc.mat), paint = D.PAINTS.find(p => p.id === pc.paint) || D.PAINTS[0];
  const light = (D.LIGHTS.find(l => l.id === pc.light) || D.LIGHTS[0]).c;
  const key = [role, pc.mat, pc.paint, pc.wear, role === 'l' || role === 'g' ? light + Math.round(power * 10) + (role === 'l' && pc.beat || '') : ''].join('|');
  if (mats.has(key)) return mats.get(key);
  let mat;
  if (role === 'l') {
    // a light: it glows only as much as the suit has power for
    mat = new T.MeshStandardMaterial({ color: col(light).multiplyScalar(.25 + .2 * power), emissive: col(light), emissiveIntensity: .15 + 2.6 * power, roughness: .4, metalness: 0 });
  } else if (role === 'g') {
    // a visor: dark glass with a hint of the light colour behind it
    mat = new T.MeshStandardMaterial({ color: col('#0b1220'), emissive: col(light), emissiveIntensity: .12 + .35 * power, roughness: .05, metalness: .9 });
  } else if (role === 'd') {
    mat = new T.MeshStandardMaterial({ color: col('#1b1d22'), roughness: .75, metalness: .2 });
  } else {
    const painted = paint.c && role === 'm';
    const c = col(painted ? paint.c : m.look.c);
    let metal = painted ? Math.min(.55, m.look.m) : m.look.m, rough = painted ? .38 : m.look.r;
    if (role === 't') { c.multiplyScalar(painted ? 1 : .62); if (paint.c) { c.copy(col(m.look.c)); metal = m.look.m; rough = m.look.r; } }
    if (pc.wear === 'worn') { rough = Math.min(1, rough + .25); c.multiplyScalar(.85); }
    if (pc.wear === 'rusty') { c.lerp(RUST, .5); metal *= .45; rough = .85; }
    mat = new T.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, side: T.DoubleSide });
  }
  if (role === 'l' || role === 'g') { shine(mat, role === 'l' ? pc.beat : 'steady'); mat.userData.glass = role === 'g'; }
  mats.set(key, mat);
  return mat;
}
const BLUEPRINT = new T.MeshBasicMaterial({ color: 0x4fe3ff, wireframe: true, transparent: true, opacity: .55 });
const BLUEPRINT_FILL = new T.MeshBasicMaterial({ color: 0x1a6f9a, transparent: true, opacity: .12, depthWrite: false });
const SKIN = new T.MeshStandardMaterial({ color: 0x2c323c, roughness: .65, metalness: .25 });
const FIXED = {
  o: new T.MeshStandardMaterial({ color: 0xf08a1e, roughness: .45, metalness: .1 }),
  wh: new T.MeshStandardMaterial({ color: 0xf6f1e6, roughness: .7 }),
  pk: new T.MeshStandardMaterial({ color: 0xe9a0a0, roughness: .7 }),
  ey: new T.MeshStandardMaterial({ color: 0x111111, roughness: .2 }),
};

// a soft round glow for every light, drawn on top of the bloom we don't have
let glowTex = null;
function glow(c, size, beat) {
  if (!glowTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowTex = new T.CanvasTexture(cv);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col(c), blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  s.scale.setScalar(size); s.userData.noPick = true; s.userData.glow = size; s.userData.beat = beat || 'steady';
  return s;
}

// ---------- Shapes ----------
// Geometries are kept by their numbers too.
const geos = new Map();
const kept = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
const G = {
  box: (w, h, d) => kept(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)),
  // a plate with rounded corners and soft edges: most armor is this
  plate: (w, h, d, r = Math.min(w, h) * .25) => kept(`p${w},${h},${d},${r}`, () => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2 - .001, h / 2 - .001);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const bev = Math.min(d * .4, .012);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 5 });
    g.center(); g.computeVertexNormals();
    return g;
  }),
  cyl: (rt, rb, h, seg = 18) => kept(`c${rt},${rb},${h},${seg}`, () => new T.CylinderGeometry(rt, rb, h, seg)),
  // part of a tube: a curved plate round a limb. start 0 is the front (+z)
  shell: (rt, rb, h, start = -Math.PI * .8, len = Math.PI * 1.6) => kept(`s${rt},${rb},${h},${start},${len}`, () => new T.CylinderGeometry(rt, rb, h, 20, 1, true, start, len)),
  ball: (r, ws = 20, hs = 14, ts = 0, tl = Math.PI) => kept(`o${r},${ws},${hs},${ts},${tl}`, () => new T.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts, tl)),
  ring: (R, r) => kept(`r${R},${r}`, () => new T.TorusGeometry(R, r, 10, 28)),
  cone: (r, h, seg = 16) => kept(`k${r},${h},${seg}`, () => new T.ConeGeometry(r, h, seg)),
  caps: (r, len) => kept(`a${r},${len}`, () => new T.CapsuleGeometry(r, len, 6, 14)),
  flat: (key, draw, d) => kept(`f${key},${d}`, () => {
    let s = new T.Shape(); const many = draw(s); if (many) s = many;
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 8 });
    g.center(); return g;
  }),
};
// flat outlines: emblems, the kite shield, wings
const OUT = {
  star: s => { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .4 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
  bolt: s => { [[.2, 1], [-.5, -.1], [0, -.1], [-.25, -1], [.55, .2], [.05, .2], [.3, 1]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); },
  cross: s => { [[-.25, 1], [.25, 1], [.25, .3], [.85, .3], [.85, -.2], [.25, -.2], [.25, -1], [-.25, -1], [-.25, -.2], [-.85, -.2], [-.85, .3], [-.25, .3]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); },
  wing: s => { s.moveTo(0, .3); s.quadraticCurveTo(.6, .9, 1, .7); s.lineTo(.8, .4); s.lineTo(.95, .3); s.lineTo(.7, .05); s.lineTo(.8, -.05); s.quadraticCurveTo(.4, -.1, 0, -.3); s.quadraticCurveTo(-.4, -.1, -.8, -.05); s.lineTo(-.7, .05); s.lineTo(-.95, .3); s.lineTo(-.8, .4); s.lineTo(-1, .7); s.quadraticCurveTo(-.6, .9, 0, .3); },
  crest: s => { s.moveTo(-.8, 1); s.lineTo(.8, 1); s.lineTo(.8, 0); s.quadraticCurveTo(.7, -.7, 0, -1); s.quadraticCurveTo(-.7, -.7, -.8, 0); s.lineTo(-.8, 1); },
  ring: s => { s.absarc(0, 0, 1, 0, Math.PI * 2, false); const h = new T.Path(); h.absarc(0, 0, .62, 0, Math.PI * 2, true); s.holes.push(h); },
  hex: s => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a), Math.sin(a)); } },
  diamond: s => { s.moveTo(0, 1); s.lineTo(.6, 0); s.lineTo(0, -1); s.lineTo(-.6, 0); s.lineTo(0, 1); },
  paw: () => { const c = (x, y, r, ry = r) => { const s = new T.Shape(); s.absellipse(x, y, r, ry, 0, Math.PI * 2, false); return s; };
    return [c(0, -.35, .55, .45), c(-.62, .28, .2, .26), c(-.22, .62, .2, .26), c(.22, .62, .2, .26), c(.62, .28, .2, .26)]; },
  duck: () => { const b = new T.Shape(); b.absellipse(-.1, -.35, .75, .45, 0, Math.PI * 2, false); const h = new T.Shape(); h.absellipse(.3, .35, .35, .35, 0, Math.PI * 2, false);
    const k = new T.Shape(); k.moveTo(.55, .38); k.lineTo(1, .3); k.lineTo(.55, .18); const t = new T.Shape(); t.moveTo(-.8, -.2); t.lineTo(-1, .15); t.lineTo(-.6, -.05); return [b, h, k, t]; },
  kite: s => { s.moveTo(-.55, .9); s.quadraticCurveTo(0, 1.05, .55, .9); s.quadraticCurveTo(.6, -.1, 0, -1.1); s.quadraticCurveTo(-.6, -.1, -.55, .9); },
  bigwing: s => { s.moveTo(0, 0); s.quadraticCurveTo(.5, .55, 1.25, .5); s.lineTo(1.05, .3); s.lineTo(1.2, .2); s.lineTo(.95, .02); s.lineTo(1.05, -.08); s.quadraticCurveTo(.5, -.2, 0, -.12); s.lineTo(0, 0); },
};
const outline = (k, d = .012) => G.flat(k, OUT[k], d);

// ---------- The rig ----------
// Lengths in metres: a suit for someone about 1.65 m tall.
function rig() {
  const b = name => { const g = new T.Group(); g.name = name; return g; };
  const R = { root: b('suit') };
  R.pelvis = b('pelvis'); R.pelvis.position.set(0, .95, 0); R.root.add(R.pelvis);
  R.torso = b('torso'); R.torso.position.set(0, .05, 0); R.pelvis.add(R.torso);
  R.head = b('head'); R.head.position.set(0, .56, 0); R.torso.add(R.head);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const sh = R['arm' + k] = b('arm' + k); sh.position.set(.22 * s, .44, 0); sh.rotation.z = .12 * s; R.torso.add(sh);
    const el = R['fore' + k] = b('fore' + k); el.position.set(0, -.29, 0); sh.add(el);
    const hd = R['hand' + k] = b('hand' + k); hd.position.set(0, -.26, 0); el.add(hd);
    const hp = R['leg' + k] = b('leg' + k); hp.position.set(.095 * s, 0, 0); R.pelvis.add(hp);
    const kn = R['shin' + k] = b('shin' + k); kn.position.set(0, -.42, 0); hp.add(kn);
    const ft = R['foot' + k] = b('foot' + k); ft.position.set(0, -.43, 0); kn.add(ft);
  }
  return R;
}
// the wearer, a dark lab mannequin: what shows where there's no armor
// slim: under a made chest, whose waist is narrower than he was, or he
// showed through at the sides
const SLIM = [.8, .84];
function mannequin(R, slim) {
  const add = (bone, g, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new T.Mesh(g, SKIN); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.userData.noPick = m.userData.wearer = true; bone.add(m); };
  add(R.torso, G.caps(.14, .26), 0, .27, 0, 1.25 * (slim ? SLIM[0] : 1), 1, .78 * (slim ? SLIM[1] : 1));
  add(R.pelvis, G.caps(.12, .06), 0, .02, 0, 1.25, 1, .8);
  add(R.head, G.ball(.105), 0, .12, .005, 1, 1.12, 1.05);
  add(R.head, G.cyl(.05, .055, .1), 0, 0, 0);
  for (const k of ['L', 'R']) {
    add(R['arm' + k], G.caps(.052, .2), 0, -.14, 0);
    add(R['arm' + k], G.ball(.065), 0, 0, 0);
    add(R['fore' + k], G.caps(.046, .19), 0, -.13, 0);
    add(R['hand' + k], G.box(.07, .09, .035), 0, -.05, 0);
    add(R['leg' + k], G.caps(.068, .3), 0, -.21, 0);
    add(R['shin' + k], G.caps(.056, .32), 0, -.21, 0);
    add(R['foot' + k], G.box(.09, .07, .22), 0, -.065, .05);
  }
}

// ---------- The pieces ----------
// Each shape: fn(ctx), where ctx.add(bone, geometry, role, [x, y, z],
// [rx, ry, rz], [sx, sy, sz]) puts a part of it on a bone, x already
// mirrored for the side. role: m main, t trim, d dark, l light, g glass.
// ctx.s is 1 for the left, -1 for the right (left and right pieces).
const SH = {
  // --- Head, under ---
  coif: c => { c.add('head', G.ball(.122, 20, 14, 0, Math.PI * .62), 'm', [0, .125, -.005], 0, [1, 1.1, 1.05]); c.add('head', G.cyl(.075, .105, .12, 18), 'm', [0, .0, 0]); },
  cap: c => { c.add('head', G.ball(.118, 20, 10, 0, Math.PI * .5), 'm', [0, .14, 0], 0, [1, .7, 1.05]); c.add('head', G.box(.13, .01, .07), 'm', [0, .16, .12], [-.2, 0, 0]); },
  flighthood: c => { c.add('head', G.ball(.116, 20, 14, 0, Math.PI * .7), 'm', [0, .125, -.01], 0, [1, 1.1, 1.05]); c.add('head', G.cyl(.06, .07, .1), 'm', [0, 0, 0]); },
  padhood: c => { c.add('head', G.ball(.118, 20, 14, 0, Math.PI * .65), 'm', [0, .125, -.01], 0, [1.02, 1.1, 1.05]); c.add('head', G.cyl(.065, .08, .1), 'm', [0, 0, 0]); },

  // --- Helmets ---
  greathelm: c => {
    c.add('head', G.cyl(.14, .145, .29, 24), 'm', [0, .13, 0], 0, [1, 1, 1.08]);
    c.add('head', G.cyl(.14, .14, .02, 24), 't', [0, .285, 0], 0, [1, 1, 1.08]);
    c.add('head', G.box(.2, .018, .02), 'd', [0, .16, .152]);
    c.add('head', G.box(.02, .22, .02), 't', [0, .12, .155]);
    for (let i = 0; i < 4; i++) c.add('head', G.box(.012, .012, .02), 'd', [.05 + i * .014, .07, .15]);
  },
  visorhelm: c => {
    c.add('head', G.ball(.14, 24, 16), 'm', [0, .14, -.01], 0, [1, 1.08, 1.1]);
    c.add('head', G.cone(.1, .16, 20), 'm', [0, .1, .13], [Math.PI / 2, 0, 0], [1.1, 1, .7]);
    c.add('head', G.box(.17, .014, .05), 'd', [0, .165, .145]);
    c.add('head', G.ring(.142, .008), 't', [0, .14, -.01], [Math.PI / 2, 0, 0]);
  },
  tinhat: c => {
    c.add('head', G.ball(.135, 24, 12, 0, Math.PI * .5), 'm', [0, .16, 0], 0, [1, .8, 1.05]);
    c.add('head', G.cyl(.195, .2, .012, 28), 'm', [0, .16, 0], 0, [1, 1, 1.05]);
    c.add('head', G.box(.012, .13, .012), 'd', [.13, .1, 0]); c.add('head', G.box(.012, .13, .012), 'd', [-.13, .1, 0]);
  },
  domehelm: c => {
    c.add('head', G.ball(.148, 24, 18), 'm', [0, .14, -.005], 0, [1, 1.05, 1.08]);
    c.add('head', G.shell(.152, .15, .075, -1.1, 2.2), 'g', [0, .15, -.005], 0, [1, 1, 1.08]);
    c.add('head', G.plate(.06, .08, .05, .02), 't', [.14, .08, .02], [0, .3, 0]); c.add('head', G.plate(.06, .08, .05, .02), 't', [-.14, .08, .02], [0, -.3, 0]);
    c.add('head', G.box(.03, .05, .02), 'd', [0, .035, .15]);
  },
  facehelm: c => {
    c.add('head', G.plate(.24, .27, .27, .1), 'm', [0, .13, 0]);
    c.add('head', G.plate(.2, .13, .04, .04), 't', [0, .1, .13], [.1, 0, 0]);
    c.add('head', G.box(.24, .03, .24), 't', [0, .225, 0]);
    c.add('head', G.cyl(.022, .022, .012, 16), 'l', [.05, .16, .138], [Math.PI / 2, 0, 0]);
    c.add('head', G.cyl(.022, .022, .012, 16), 'l', [-.05, .16, .138], [Math.PI / 2, 0, 0]);
    c.glow('head', [.05, .16, .15], .09); c.glow('head', [-.05, .16, .15], .09);
    for (let i = 0; i < 3; i++) { c.add('head', G.box(.04, .006, .01), 'd', [.07, .07 + i * .014, .15]); c.add('head', G.box(.04, .006, .01), 'd', [-.07, .07 + i * .014, .15]); }
  },
  visorpod: c => {
    c.add('head', G.ball(.14, 24, 18), 'm', [0, .14, -.01], 0, [1, 1.12, 1.15]);
    c.add('head', G.shell(.146, .14, .04, -1, 2), 'l', [0, .155, -.01], 0, [1, 1, 1.15]);
    c.glow('head', [0, .155, .16], .2);
    c.add('head', G.box(.012, .06, .25), 't', [0, .3, -.02]);
  },
  boxhelm: c => {
    c.add('head', G.box(.27, .28, .27), 'm', [0, .13, 0]);
    c.add('head', G.box(.15, .022, .01), 'd', [0, .16, .137]);
    c.add('head', G.box(.022, .12, .01), 'd', [0, .13, .137]);
  },
  bikehelm: c => {
    c.add('head', G.ball(.15, 24, 12, 0, Math.PI * .55), 'm', [0, .14, -.01], 0, [1, 1, 1.15]);
    for (const x of [-.06, 0, .06]) c.add('head', G.box(.018, .02, .2), 'd', [x, .275, -.01]);
    c.add('head', G.shell(.158, .16, .13, -1.15, 2.3), 'g', [0, .1, -.005], 0, [1, 1, 1.12]);
  },
  // --- Crests ---
  plume: c => { for (let i = 0; i < 5; i++) c.add('head', G.ball(.045 - i * .004), 'm', [0, .31 + i * .02, .02 - i * .04], 0, [.6, 1, 1.4]); },
  horns: c => { for (const s of [1, -1]) c.add('head', G.cone(.03, .17, 12), 't', [.15 * s, .24, 0], [0, 0, -.7 * s]); },
  headlamp: c => { c.add('head', G.cyl(.03, .03, .04, 14), 'd', [0, .24, .12], [Math.PI / 2 - .3, 0, 0]); c.add('head', G.cyl(.024, .024, .01, 14), 'l', [0, .246, .142], [Math.PI / 2 - .3, 0, 0]); c.glow('head', [0, .25, .155], .12); },
  antenna: c => { c.add('head', G.cyl(.005, .007, .22), 'd', [.11, .3, -.06], [-.2, 0, -.15]); c.add('head', G.ball(.014), 'l', [.13, .41, -.08]); c.glow('head', [.13, .41, -.08], .08); },
  fin: c => { c.add('head', G.plate(.016, .08, .28, .03), 't', [0, .3, -.02]); },
  // the corgi skin's big pointed ears, the duck skin's bill
  ears: c => { for (const s of [1, -1]) { c.add('head', G.cone(.06, .16, 4), 'm', [.085 * s, .33, -.01], [0, Math.PI / 4, -.28 * s], [1, 1, .45]); c.add('head', G.cone(.04, .11, 4), 'pk', [.085 * s, .315, .006], [0, Math.PI / 4, -.28 * s], [1, 1, .3]); } },
  bill: c => { c.add('head', G.ball(.09, 18, 10), 'o', [0, .085, .16], 0, [1, .32, 1]); c.add('head', G.ball(.085, 18, 10), 'o', [0, .06, .15], 0, [.95, .25, .9]); for (const s of [1, -1]) c.add('head', G.ball(.022, 12, 8), 'ey', [.075 * s, .19, .13]); },

  // --- Chest, under ---
  gambeson: c => { under(c, 1.12, true); for (let i = 0; i < 5; i++) c.add('torso', G.ring(.17, .006), 'm', [0, .1 + i * .08, 0], [Math.PI / 2, 0, 0], [1.08, .78, 1]); },
  chainmail: c => under(c, 1.1, true),
  fatigues: c => { under(c, 1.08, true); c.add('torso', G.box(.06, .05, .02), 't', [.08, .36, .125]); c.add('torso', G.box(.06, .05, .02), 't', [-.08, .36, .125]); },
  bodysuit: c => under(c, 1.06, true),
  flightsuit: c => { under(c, 1.07, true); c.add('torso', G.box(.01, .4, .01), 't', [0, .25, .115]); },

  // --- Chest, armor ---
  breastplate: c => {
    c.add('torso', G.ball(1, 26, 18), 'm', [0, .28, .0], 0, [.205, .25, .158]);
    c.add('torso', G.box(.012, .3, .02), 't', [0, .3, .15], [.1, 0, 0]);
    for (let i = 0; i < 3; i++) c.add('pelvis', G.shell(.2 + i * .01, .21 + i * .01, .055, -Math.PI, Math.PI * 2), i % 2 ? 't' : 'm', [0, .04 - i * .045, 0], 0, [1, 1, .78]);
  },
  flakvest: c => {
    c.add('torso', G.plate(.36, .36, .07, .06), 'm', [0, .26, .1]);
    c.add('torso', G.plate(.36, .36, .07, .06), 'm', [0, .26, -.1]);
    c.add('torso', G.box(.08, .07, .04), 't', [.09, .16, .145]); c.add('torso', G.box(.08, .07, .04), 't', [-.09, .16, .145]);
    c.add('torso', G.ring(.11, .025), 'm', [0, .47, 0], [Math.PI / 2, 0, 0]);
  },
  trooperplate: c => {
    c.add('torso', G.plate(.34, .2, .06, .05), 'm', [0, .37, .11], [-.08, 0, 0]);
    for (let i = 0; i < 3; i++) c.add('torso', G.plate(.22 - i * .02, .055, .04, .015), i % 2 ? 't' : 'm', [0, .2 - i * .065, .12]);
    c.add('torso', G.plate(.34, .38, .07, .06), 'm', [0, .27, -.1]);
    c.add('torso', G.box(.38, .03, .26), 'd', [0, .47, 0]);
  },
  coreplate: c => {
    c.add('torso', G.plate(.38, .34, .1, .06), 'm', [0, .3, .09], [-.06, 0, 0]);
    c.add('torso', G.plate(.36, .38, .08, .06), 'm', [0, .27, -.1]);
    c.add('torso', G.plate(.22, .1, .05, .02), 't', [0, .1, .12]);
    c.add('torso', outline('hex', .02), 'd', [0, .32, .145], 0, [.06, .06, 1]);
    c.add('torso', outline('hex', .02), 'l', [0, .32, .152], 0, [.045, .045, 1]);
    c.glow('torso', [0, .32, .17], .28);
    for (const s of [1, -1]) c.add('torso', G.box(.008, .14, .01), 'l', [.13 * s, .3, .14], [0, 0, .25 * s]);
  },
  ribplate: c => {
    for (let i = 0; i < 5; i++) c.add('torso', G.plate(.36 - Math.abs(i - 2) * .03, .055, .08, .02), i % 2 ? 't' : 'm', [0, .14 + i * .075, .09]);
    c.add('torso', G.plate(.36, .38, .08, .06), 'm', [0, .27, -.1]);
    c.add('torso', outline('diamond', .02), 'l', [0, .3, .145], 0, [.04, .07, 1]);
    c.glow('torso', [0, .3, .16], .24);
  },
  foamslab: c => { c.add('torso', G.box(.38, .46, .04), 'm', [0, .26, .14]); c.add('torso', G.box(.38, .46, .04), 'm', [0, .26, -.13]); },

  // --- Belts ---
  swordbelt: c => { c.add('pelvis', G.ring(.18, .015), 'd', [0, .02, 0], [Math.PI / 2, 0, 0], [1.05, .8, 1]); c.add('pelvis', G.box(.05, .04, .015), 't', [0, .02, .145]); },
  webbing: c => {
    c.add('pelvis', G.ring(.18, .018), 'm', [0, .03, 0], [Math.PI / 2, 0, 0], [1.08, .82, 1]);
    for (const x of [-.13, -.06, .06, .13]) c.add('pelvis', G.plate(.055, .06, .035, .01), 'm', [x, .0, .145]);
    for (const s of [1, -1]) c.add('torso', G.box(.03, .5, .012), 'm', [.06 * s, .27, .125], [0, 0, .32 * s]);
  },
  utilbelt: c => { c.add('pelvis', G.ring(.18, .016), 'd', [0, .03, 0], [Math.PI / 2, 0, 0], [1.06, .8, 1]); for (const x of [-.12, -.04, .04, .12]) c.add('pelvis', G.caps(.018, .03), 'm', [x, .02, .145]); },
  powerbelt: c => { c.add('pelvis', G.ring(.18, .02), 'm', [0, .03, 0], [Math.PI / 2, 0, 0], [1.06, .8, 1]); c.add('pelvis', G.plate(.08, .05, .02, .015), 'l', [0, .03, .15]); c.glow('pelvis', [0, .03, .17], .12); },

  // --- Emblems (on the chest, in the trim colour) ---
  star: c => emblem(c, 'star'), ring: c => emblem(c, 'ring'), bolt: c => emblem(c, 'bolt'),
  cross: c => emblem(c, 'cross'), wing: c => emblem(c, 'wing'), crest: c => emblem(c, 'crest'),
  paw: c => emblem(c, 'paw'), duck: c => emblem(c, 'duck'),

  // --- Shoulders (left and right) ---
  pauldron: c => { c.add('arm', G.ball(.11, 20, 12, 0, Math.PI * .5), 'm', [.02 * c.s, .03, 0], [0, 0, -.35 * c.s], [1.2, .9, 1.15]); for (let i = 0; i < 2; i++) c.add('arm', G.shell(.085 - i * .006, .09 - i * .006, .04, -Math.PI, Math.PI * 2), 't', [.0, -.03 - i * .035, 0], [0, 0, -.2 * c.s]); },
  epaulet: c => c.add('arm', G.plate(.1, .03, .1, .02), 'm', [.0, .07, 0], [0, 0, -.25 * c.s]),
  bells: c => c.add('arm', G.ball(.1, 20, 12, 0, Math.PI * .55), 'm', [.01 * c.s, .02, 0], [0, 0, -.3 * c.s], [1.1, 1, 1.1]),
  pods: c => { c.add('arm', G.plate(.15, .1, .16, .04), 'm', [.03 * c.s, .05, 0], [0, 0, -.3 * c.s]); c.add('arm', G.box(.012, .012, .12), 'l', [.1 * c.s, .03, 0], [0, 0, -.3 * c.s]); c.glow('arm', [.1 * c.s, .03, .06], .06); },
  blocks: c => c.add('arm', G.box(.15, .15, .16), 'm', [.02 * c.s, .03, 0]),

  // --- Arms ---
  rerebrace: c => c.add('arm', G.shell(.068, .062, .2, -Math.PI, Math.PI * 2), 'm', [0, -.14, 0]),
  armband: c => c.add('arm', G.cyl(.06, .06, .05), 'm', [0, -.08, 0]),
  tarm: c => c.add('arm', G.shell(.066, .06, .17, -1.9, 3.8), 'm', [0, -.14, 0]),
  parm: c => { c.add('arm', G.plate(.13, .2, .12, .04), 'm', [0, -.14, 0]); c.add('arm', G.box(.008, .14, .01), 'l', [.0, -.14, .062]); c.glow('arm', [0, -.14, .07], .07); },
  tube: c => c.add('arm', G.cyl(.075, .075, .22, 20), 'm', [0, -.14, 0]),
  couter: c => { c.add('fore', G.ball(.06, 16, 10, 0, Math.PI * .6), 'm', [0, 0, -.03], [-Math.PI / 2, 0, 0]); c.add('fore', G.cyl(.05, .05, .01, 18), 't', [.04 * c.s, 0, -.02], [0, 0, Math.PI / 2]); },
  elbowpad: c => c.add('fore', G.ball(.055, 14, 10, 0, Math.PI * .5), 'd', [0, 0, -.03], [-Math.PI / 2, 0, 0]),
  telbow: c => c.add('fore', G.ball(.056, 14, 10, 0, Math.PI * .5), 'm', [0, 0, -.03], [-Math.PI / 2, 0, 0]),
  pelbow: c => c.add('fore', G.plate(.08, .07, .06, .02), 't', [0, 0, -.04]),
  vambrace: c => { c.add('fore', G.shell(.058, .068, .21, -Math.PI, Math.PI * 2), 'm', [0, -.13, 0]); c.add('fore', G.ring(.068, .006), 't', [0, -.235, 0], [Math.PI / 2, 0, 0]); },
  bracer: c => c.add('fore', G.cyl(.055, .06, .12), 'm', [0, -.18, 0]),
  tfore: c => c.add('fore', G.shell(.058, .064, .18, -1.8, 3.6), 'm', [0, -.14, 0]),
  pfore: c => { c.add('fore', G.plate(.12, .2, .12, .04), 'm', [0, -.14, 0]); c.add('fore', G.box(.06, .008, .01), 'l', [0, -.1, .062]); c.add('fore', G.box(.06, .008, .01), 'l', [0, -.17, .062]); c.glow('fore', [0, -.14, .075], .07); },
  ftube: c => c.add('fore', G.cyl(.072, .072, .2, 20), 'm', [0, -.14, 0]),

  // --- Hands ---
  gauntlet: c => { c.add('hand', G.cone(.07, .08, 18), 'm', [0, .0, 0], [Math.PI, 0, 0]); c.add('hand', G.plate(.08, .07, .05, .02), 'm', [0, -.05, 0]); for (let i = 0; i < 3; i++) c.add('hand', G.box(.075, .014, .045), 't', [0, -.09 - i * .016, .0]); },
  workglove: c => c.add('hand', G.plate(.08, .11, .045, .02), 'm', [0, -.05, 0]),
  tglove: c => { c.add('hand', G.plate(.08, .11, .045, .02), 'd', [0, -.05, 0]); c.add('hand', G.plate(.075, .05, .02, .01), 'm', [0, -.04, -.025]); },
  palmjet: c => {
    c.add('hand', G.plate(.085, .11, .05, .02), 'm', [0, -.05, 0]);
    c.add('hand', G.cyl(.06, .055, .05, 18), 't', [0, .0, 0]);
    c.add('hand', G.cyl(.022, .022, .008, 16), 'l', [.0, -.05, .027], [Math.PI / 2, 0, 0]);
    c.glow('hand', [0, -.05, .04], .07, 'palm');
  },
  fingers: c => { c.add('hand', G.box(.085, .07, .05), 'm', [0, -.04, 0]); for (let i = 0; i < 4; i++) c.add('hand', G.box(.016, .06, .02), 'm', [-.03 + i * .02, -.1, .01]); },

  // --- Legs ---
  cuisse: c => c.add('leg', G.shell(.085, .074, .3, -1.7, 3.4), 'm', [0, -.18, .005]),
  cargo: c => { c.add('leg', G.cyl(.08, .074, .34), 'm', [0, -.2, 0]); c.add('leg', G.box(.04, .08, .07), 't', [.08 * c.s, -.2, 0]); },
  tthigh: c => c.add('leg', G.shell(.082, .074, .26, -1.6, 3.2), 'm', [0, -.18, .005]),
  pthigh: c => { c.add('leg', G.plate(.16, .3, .16, .05), 'm', [0, -.18, 0]); c.add('leg', G.box(.008, .2, .01), 'l', [.07 * c.s, -.18, .07]); c.glow('leg', [.07 * c.s, -.18, .08], .07); },
  fthigh: c => c.add('leg', G.cyl(.088, .085, .28, 20), 'm', [0, -.18, 0]),
  poleyn: c => { c.add('shin', G.ball(.06, 16, 10, 0, Math.PI * .55), 'm', [0, 0, .04], [Math.PI / 2, 0, 0]); c.add('shin', G.cyl(.05, .05, .01, 18), 't', [.05 * c.s, 0, .03], [0, 0, Math.PI / 2]); },
  kneepad: c => c.add('shin', G.ball(.058, 14, 10, 0, Math.PI * .5), 'd', [0, 0, .04], [Math.PI / 2, 0, 0]),
  tknee: c => c.add('shin', G.plate(.08, .08, .04, .02), 'm', [0, 0, .06]),
  pknee: c => c.add('shin', G.plate(.09, .09, .05, .02), 't', [0, 0, .06], [.2, 0, 0]),
  greave: c => c.add('shin', G.shell(.064, .072, .33, -Math.PI, Math.PI * 2), 'm', [0, -.2, .005]),
  gaiter: c => c.add('shin', G.cyl(.068, .066, .16), 'm', [0, -.33, 0]),
  tshin: c => c.add('shin', G.shell(.066, .07, .3, -1.7, 3.4), 'm', [0, -.2, .005]),
  pshin: c => { c.add('shin', G.plate(.14, .32, .14, .05), 'm', [0, -.2, 0]); c.add('shin', G.box(.04, .008, .01), 'l', [0, -.12, .072]); c.add('shin', G.box(.04, .008, .01), 'l', [0, -.15, .072]); c.glow('shin', [0, -.13, .08], .07); },
  fshin: c => c.add('shin', G.cyl(.08, .08, .3, 20), 'm', [0, -.21, 0]),

  // --- Feet ---
  sabaton: c => { for (let i = 0; i < 4; i++) c.add('foot', G.plate(.105, .04, .07, .015), i % 2 ? 't' : 'm', [0, -.05 + i * .008, .05 + i * .05], [-.15 * i, 0, 0]); c.add('foot', G.box(.1, .06, .1), 'm', [0, -.06, -.02]); },
  combat: c => { c.add('foot', G.plate(.105, .1, .25, .03), 'm', [0, -.055, .05]); c.add('foot', G.cyl(.065, .062, .14), 'm', [0, .03, 0]); c.add('foot', G.box(.11, .02, .26), 'd', [0, -.1, .05]); },
  tboot: c => { c.add('foot', G.plate(.105, .1, .24, .04), 'm', [0, -.055, .05]); c.add('foot', G.cyl(.066, .064, .14), 'm', [0, .04, 0]); },
  jetboot: c => {
    c.add('foot', G.plate(.12, .11, .26, .04), 'm', [0, -.05, .05]);
    c.add('foot', G.cyl(.07, .068, .16), 'm', [0, .05, 0]);
    c.add('foot', G.cyl(.04, .05, .03, 16), 'd', [0, -.11, -.02]);
    c.add('foot', G.cyl(.032, .032, .006, 16), 'l', [0, -.127, -.02]);
    c.glow('foot', [0, -.13, -.02], .08, 'jet');
  },
  boxboot: c => { c.add('foot', G.box(.12, .14, .27), 'm', [0, -.04, .04]); c.add('foot', G.box(.12, .05, .06), 't', [0, -.08, .19]); },

  // --- Back ---
  cape: c => { const g = kept('cape', () => { const p = new T.PlaneGeometry(.42, .95, 6, 10); const a = p.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); a.setZ(i, -Math.cos(x * 6) * .02 - (.475 - y) * .12); } p.computeVertexNormals(); return p; }); c.add('torso', g, 'm', [0, .0, -.16]); },
  radio: c => { c.add('torso', G.plate(.24, .3, .14, .03), 'm', [0, .27, -.2]); c.add('torso', G.cyl(.004, .006, .45), 'd', [.08, .6, -.22]); c.add('torso', G.box(.025, .015, .01), 'l', [-.06, .37, -.13]); c.glow('torso', [-.06, .37, -.12], .05); },
  tpack: c => { c.add('torso', G.plate(.28, .26, .1, .05), 'm', [0, .3, -.17]); for (const s of [1, -1]) c.add('torso', G.caps(.035, .16), 't', [.1 * s, .3, -.23]); },
  jetpack: c => {
    c.add('torso', G.plate(.22, .3, .08, .04), 'm', [0, .3, -.16]);
    for (const s of [1, -1]) {
      c.add('torso', G.caps(.055, .22), 'm', [.08 * s, .29, -.22]);
      c.add('torso', G.cyl(.04, .055, .06, 16), 'd', [.08 * s, .12, -.22]);
      c.add('torso', G.ring(.042, .006), 'l', [.08 * s, .09, -.22], [Math.PI / 2, 0, 0]);
      c.glow('torso', [.08 * s, .07, -.22], .1, 'jet');
    }
  },
  wings: c => { for (const s of [1, -1]) c.add('torso', outline('bigwing', .015), 'm', [.12 * s + .3 * s, .38, -.2], [0, s > 0 ? -.3 : Math.PI + .3, 0], [.55, .55, 1]); c.add('torso', G.plate(.14, .2, .06, .03), 't', [0, .33, -.16]); },
  boxpack: c => c.add('torso', G.box(.3, .34, .16), 'm', [0, .28, -.2]),
  // a fluffy corgi tail on the back of the belt
  tail: c => { c.add('pelvis', G.ball(.09, 16, 12), 'm', [0, .02, -.2], 0, [1, .85, 1.2]); c.add('pelvis', G.ball(.06, 14, 10), 'wh', [0, .03, -.28]); },
};
// the under layer: the mannequin's shape, a little bigger, in cloth or mail
function under(c, k, limbs) {
  const slim = c.suit.pieces.chest?.shape === 'custom' ? SLIM : [1, 1];
  c.add('torso', G.caps(.14, .26), 'm', [0, .27, 0], 0, [1.25 * k * slim[0], k, .78 * k * slim[1]]);
  c.add('pelvis', G.caps(.12, .06), 'm', [0, .02, 0], 0, [1.25 * k, k, .8 * k]);
  if (!limbs) return;
  // just over the body under it, and thin enough to stay inside the plates
  k = 1.05;
  for (const s of [1, -1]) {
    c.addTo('arm', s, G.caps(.052 * k, .2), 'm', [0, -.14, 0]);
    c.addTo('fore', s, G.caps(.046 * k, .17), 'm', [0, -.12, 0]);
    c.addTo('leg', s, G.caps(.068 * k, .3), 'm', [0, -.21, 0]);
    c.addTo('shin', s, G.caps(.056 * k, .3), 'm', [0, -.2, 0]);
  }
}
function emblem(c, k) {
  const mc = c.suit.pieces.chest.shape === 'custom' && c.suit.pieces.chest.custom;
  // on a made chest it lies on the shell, over whatever plate is there
  if (mc) { const d = FORGE.dirOf(0, 52, mc.base); c.add('torso', outline(k, .012), 'm', [0, MAKE.chest.pos[1] + d[1] * FORGE.R0, FORGE.point(mc, d)[2] + .024], 0, [.036, .036, 1]); return; }
  const chest = c.suit.pieces.chest.shape, z = { none: .12, breastplate: .16, flakvest: .14, trooperplate: .145, coreplate: .148, ribplate: .135, foamslab: .165 }[chest] || .13;
  // the core sits where an emblem would; it goes higher, over it
  const y = chest === 'coreplate' || chest === 'ribplate' ? .43 : .32;
  c.add('torso', outline(k, .012), 'm', [0, y, z], 0, [.055, .055, 1]);
}

// ---------- Weapons ----------
// They take the suit's chest finish for the parts that are armor, and
// fixed looks for wood and grips. A round shield gets the chest's paint,
// rings in its trim, and the emblem on its boss.
const W = {
  sword: c => { c.add(G.box(.05, .8, .012), 'b', [0, -.04, .45], [Math.PI / 2, 0, 0]); c.add(G.box(.18, .025, .03), 't', [0, -.04, .04]); c.add(G.cyl(.016, .016, .12), 'w', [0, -.04, -.03], [Math.PI / 2, 0, 0]); c.add(G.ball(.025), 't', [0, -.04, -.1]); },
  axe: c => { c.add(G.cyl(.016, .018, .7), 'w', [0, -.04, .2], [Math.PI / 2, 0, 0]); c.add(G.plate(.03, .16, .14, .04), 'b', [0, .03, .5]); },
  spear: c => { c.add(G.cyl(.014, .014, 1.6), 'w', [0, -.04, .3], [Math.PI / 2, 0, 0]); c.add(G.cone(.03, .16, 12), 'b', [0, -.04, 1.18], [Math.PI / 2, 0, 0]); },
  kite: c => { c.add(outline('kite', .03), 'm', [-.08, -.1, .02], [0, Math.PI / 2, 0], [.3, .38, 1]); c.add(outline('cross', .01), 't', [-.1, -.06, .02], [0, Math.PI / 2, 0], [.12, .15, 1]); },
  round: c => { c.add(G.cyl(.26, .26, .025, 36), 'm', [-.08, -.1, .02], [0, 0, Math.PI / 2]); c.add(G.ring(.21, .012), 't', [-.095, -.1, .02], [0, Math.PI / 2, 0]); c.add(G.ring(.13, .012), 't', [-.095, -.1, .02], [0, Math.PI / 2, 0]); c.add(G.ball(.06, 16, 8, 0, Math.PI / 2), 't', [-.095, -.1, .02], [0, 0, Math.PI / 2]); const e = c.suit.pieces.emblem.shape; if (e !== 'none') c.add(outline(e, .01), 'l2', [-.11, -.1, .02], [0, Math.PI / 2, 0], [.05, .05, 1]); },
  rifle: c => { c.add(G.box(.04, .07, .55), 'w', [0, -.06, .18]); c.add(G.cyl(.012, .012, .45), 'k', [0, -.03, .62], [Math.PI / 2, 0, 0]); c.add(G.box(.03, .1, .04), 'k', [0, -.11, .12]); },
  grenade: c => { c.add(G.cyl(.03, .03, .08), 'k', [0, -.07, .03]); c.add(G.cyl(.01, .01, .12), 'w', [0, -.15, .03]); },
  shovel: c => { c.add(G.cyl(.015, .015, .6), 'w', [0, -.04, .15], [Math.PI / 2, 0, 0]); c.add(G.plate(.14, .18, .01, .05), 'b', [0, -.04, .52], [Math.PI / 2, 0, 0]); },
  riot: c => { c.add(G.plate(.03, .75, .45, .04), 'm', [-.08, -.05, .04]); c.add(G.box(.032, .12, .22), 'g', [-.085, .18, .04]); },
  blaster: c => { c.add(G.plate(.045, .07, .24, .015), 'k', [0, -.06, .1]); c.add(G.cyl(.014, .014, .1), 'k', [0, -.04, .27], [Math.PI / 2, 0, 0]); c.add(G.box(.03, .1, .035), 'k', [0, -.12, .02]); c.add(G.box(.01, .01, .1), 'l', [.024, -.05, .12]); },
  longblaster: c => { c.add(G.plate(.05, .08, .6, .02), 'k', [0, -.06, .22]); c.add(G.cyl(.018, .018, .3), 'k', [0, -.04, .6], [Math.PI / 2, 0, 0]); c.add(G.cyl(.02, .02, .14), 'd', [0, .0, .25], [Math.PI / 2, 0, 0]); c.add(G.box(.01, .01, .3), 'l', [.028, -.05, .25]); },
  energy: c => { c.add(outline('hex', .01), 'e', [-.1, -.08, .02], [0, Math.PI / 2, 0], [.3, .3, 1]); c.add(G.cyl(.05, .05, .04, 16), 'k', [-.05, -.08, .02], [0, 0, Math.PI / 2]); },
  darts: c => { c.add(G.plate(.08, .1, .2, .02), 'm', [0, .04, .05], 0, 1, 'fore'); for (const x of [-.02, .02]) for (const y of [.02, .06]) c.add(G.cyl(.012, .012, .2, 10), 'k', [x, y, .1], [Math.PI / 2, 0, 0], 1, 'fore'); },
  cannon: c => { c.add(G.plate(.1, .08, .14, .03), 'm', [0, .1, -.03], 0, 1, 'arm'); c.add(G.cyl(.035, .04, .3, 16), 'k', [0, .15, .1], [Math.PI / 2, 0, 0], 1, 'arm'); c.add(G.ring(.036, .006), 'l', [0, .15, .25], 0, 1, 'arm'); },
  // the fart cannon: a green tank on the shoulder with a horn pointing ahead
  toot: c => { c.add(G.caps(.05, .12), 'gr', [0, .12, -.04], [Math.PI / 2, 0, 0], 1, 'arm'); c.add(G.cone(.06, .12, 16), 'k', [0, .12, .1], [-Math.PI / 2, 0, 0], 1, 'arm'); c.add(G.ring(.05, .008), 'gr', [0, .12, .16], 0, 1, 'arm'); },
  armshield: c => { c.add(G.plate(.025, .32, .26, .06), 'm', [-.075, -.13, .0], 0, 1, 'fore'); c.add(G.box(.027, .28, .008), 'l', [-.08, -.13, .12], 0, 1, 'fore'); },
};
const WLOOK = {
  b: new T.MeshStandardMaterial({ color: 0xd6dde5, metalness: 1, roughness: .18 }),
  w: new T.MeshStandardMaterial({ color: 0x5e3a1f, metalness: 0, roughness: .8 }),
  k: new T.MeshStandardMaterial({ color: 0x2a2d33, metalness: .7, roughness: .4 }),
  gr: new T.MeshStandardMaterial({ color: 0x7bbf3a, metalness: .3, roughness: .5 }),
  e: new T.MeshStandardMaterial({ color: 0x4fa8ff, emissive: 0x4fa8ff, emissiveIntensity: 1.2, transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false }),
};

// where a weapon sits: the hand bone, or what the weapon names
const HAND_BONE = { right: 'handR', left: 'handL', mount: 'handR' };
const DIRS = { head: [0, 1, .2], chest: [0, .2, 1], shoulders: [1, .7, 0], arms: [1, .1, .3], hands: [1, -.6, .4], legs: [1, -.3, .5], feet: [.5, -.6, .9], back: [0, .3, -1], weapons: [1, 0, .8] };
const FAR = { head: .55, chest: .55, shoulders: .5, arms: .6, hands: .75, legs: .5, feet: .55, back: .6, weapons: .9 };

// buildSuit(suit, { stats, blueprint: Set of piece ids still to build,
// labels: id -> word }). Returns the model and what the game moves and
// lights: { root, rig, parts: Map(partId -> group), lights: [], jets: [] }.
export function buildSuit(suit, opt = {}) {
  const R = rig(), power = opt.stats ? opt.stats.power : 1, blue = opt.blueprint || new Set();
  if (opt.mannequin !== false) mannequin(R, suit.pieces.chest?.shape === 'custom');
  const parts = new Map(), lights = [], jets = [], spins = [], fine = opt.fine;   // fine: coarser, for the other players' suits
  const chestPc = suit.pieces.chest;
  const put = (pid, side, boneKey, build, area, label) => {
    const g = new T.Group(), bone = R[boneKey];
    const partId = side ? `${pid}:${side > 0 ? 'L' : 'R'}` : pid;
    g.name = partId; bone.add(g);
    const dir = DIRS[area].slice(); if (side) dir[0] *= side; else if (area !== 'weapons') dir[0] = 0;
    M3D.part(g, { id: partId, label, dir, far: FAR[area] });
    parts.set(partId, g);
    build(g);
    if (blue.has(pid)) [g, ...(g.userData.holders || [])].forEach(h => h.traverse(o => {
      if (o.userData.glow) { o.visible = false; return; }
      if (o.isMesh && o.material !== BLUEPRINT_FILL) { o.material = BLUEPRINT; const f = new T.Mesh(o.geometry, BLUEPRINT_FILL); f.userData.noPick = true; o.add(f); }
    }));
    return g;
  };
  for (const p of D.PIECES) {
    const pc = suit.pieces[p.id]; if (!pc || pc.shape === 'none') continue;
    // a part made in the part creator (round 2)
    if (pc.shape === 'custom') {
      if (!pc.custom) continue;
      const M = MAKE[p.id], rot = M.rot || [0, 0, 0];
      for (const side of p.side ? [1, -1] : [0]) put(p.id, side, boneFor(p.id, side), g => {
        const f = wornForge(pc.custom, pc, power, glow, fine), h = new T.Group(), k = side < 0 ? -1 : 1;
        // the right one is the left one's mirror
        h.scale.x = k; h.position.set(M.pos[0] * k, M.pos[1], M.pos[2]);
        f.group.rotation.set(...rot); h.add(f.group); g.add(h); lights.push(...f.lights); jets.push(...f.jets); spins.push(...f.spins);
      }, p.area, opt.labels ? opt.labels[p.id] : p.id);
      continue;
    }
    if (!SH[pc.shape]) continue;
    const lit = D.shape(p.id, pc.shape).lights ? power : 0;
    for (const side of p.side ? [1, -1] : [0]) {
      put(p.id, side, boneFor(p.id, side), g => {
        const ctx = {
          s: side || 1, suit,
          // add on the piece's own bone (named without its side)
          add(bone, geo, role, pos = [0, 0, 0], rot = 0, scl = 1) { meshOn(g, R, bone, side, geo, FIXED[role] || look(pc, role, lit), pos, rot, scl); },
          // scl has to be 1 if it isn't given: without it the under layer's
          // sleeves and trouser legs had no size, and never showed in version 1
          addTo(bone, s, geo, role, pos = [0, 0, 0], rot = 0, scl = 1) { meshOn(g, R, bone + (s > 0 ? 'L' : 'R'), 0, geo, look(pc, role, lit), pos, rot, scl); },
          glow(bone, pos, size, kind) { const lc = (D.LIGHTS.find(l => l.id === pc.light) || D.LIGHTS[0]).c; const s = glow(lc, size, pc.beat); placeOn(g, R, bone, side, s, pos); s.material.opacity = Math.min(1, .15 + power); (kind === 'jet' || kind === 'palm' ? jets : lights).push(s); },
        };
        SH[pc.shape](ctx);
      }, p.area, opt.labels ? opt.labels[p.id] : p.id);
    }
  }
  // Made weapons (the weapon bench). Each hangs in a holder that keeps it
  // level whatever the arm does (steady, below).
  const heldUp = [];
  for (const h of D.HANDS) {
    const pc = suit.weapons[h] === 'custom' && suit.made?.['w-' + h]; if (!pc) continue;
    const c = pc.custom, tube = FORGE.isTube(c.base), slab = FORGE.isSlab(c.base), a = FORGE.arm(c), blade = a.dmg > 0 && !a.guns.length;
    put('w-' + h, 0, h === 'mount' ? 'armR' : HAND_BONE[h], g => {
      const f = wornForge(c, pc, power, glow, fine), lv = new T.Group(), M = MAKE['w-' + h];
      lv.position.set(M.pos[0] * (h === 'left' ? 1 : -1), M.pos[1], M.pos[2]); f.group.rotation.set(...MAKE.lie('w-' + h, c));
      // held by the grip, not the middle; a shield stands off the hand
      if (h !== 'mount' && tube) f.group.position.set(0, blade ? 0 : .055, c.base.h > .1 ? c.base.h * .5 : 0);
      if (slab) f.group.position.z = .05; if (!tube && !slab) f.group.position.z = .04;
      lv.add(f.group); g.add(lv); lights.push(...f.lights); jets.push(...f.jets); spins.push(...f.spins); heldUp.push({ lv, hand: h, slab, blade });
    }, 'weapons', opt.labels ? opt.labels['w-' + h] : 'w-' + h);
  }
  for (const h of D.HANDS) {
    const wid = suit.weapons[h], w = D.weapon(wid); if (!w || !W[wid]) continue;
    const pc = { ...chestPc, shape: 'x' };
    put('w-' + h, 0, HAND_BONE[h], g => {
      const ctx = {
        suit,
        add(geo, role, pos = [0, 0, 0], rot = 0, scl = 1, bone) {
          const mat = role === 'm' || role === 't' ? look(pc, role, power) : role === 'l' || role === 'l2' ? look(pc, 'l', power) : role === 'g' ? look(pc, 'g', power) : WLOOK[role] || WLOOK.k;
          const m = new T.Mesh(geo, mat);
          m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scl !== 1) m.scale.set(...(Array.isArray(scl) ? scl : [scl, scl, scl]));
          // a few weapons sit on the forearm or the upper arm, not the hand
          if (bone) { const b = R[bone + (h === 'left' ? 'L' : 'R')]; const holder = new T.Group(); holder.add(m); b.add(holder); (g.userData.holders = g.userData.holders || []).push(holder); M3D.part(holder, { id: 'w-' + h, label: opt.labels?.['w-' + h], dir: [h === 'left' ? 1 : -1, 0, .8], far: .9 }); }
          else g.add(m);
          // the left hand holds things mirrored
          if (h === 'left') m.position.x *= -1;
        },
      };
      W[wid](ctx);
    }, 'weapons', opt.labels ? opt.labels['w-' + h] : wid);
  }
  // (a picture of one piece has no wearer, and its lights just stay on)
  return { root: R.root, rig: R, parts, lights, jets, spins, held: heldUp, L: opt.mannequin === false ? null : wire(R.root, lights) };
}
// Weapons stay level and pointing ahead: arms swing as he walks and lift to
// aim, and version 1's weapons went with them, up into the air. A blade
// rests tilted up and comes down with a swing (0 to 1, or -1); a shield
// faces out at his side and turns to the front as it's raised.
const _p = new T.Quaternion(), _r = new T.Quaternion(), _e = new T.Euler(), _w = new T.Quaternion();
export function steady(m, { swing = -1, shield = 0 } = {}) {
  if (!m.held.length) return;
  m.root.updateMatrixWorld(true); m.root.getWorldQuaternion(_r);
  for (const { lv, hand, slab, blade } of m.held) {
    let x = 0, y = 0;
    if (slab) y = hand === 'left' ? 1.57 * (1 - shield) : -1.57;
    if (blade) x = hand === 'right' && swing >= 0 ? swing < .3 ? -1 - swing * 3 : -1.9 + Math.min(1, (swing - .3) / .35) * 2.5 : -.75;
    lv.parent.getWorldQuaternion(_p).invert(); _w.setFromEuler(_e.set(x, y, 0)); lv.quaternion.copy(_p).multiply(_r).multiply(_w);
  }
}
function boneFor(pid, side) {
  const s = side > 0 ? 'L' : 'R';
  return { hood: 'head', helmet: 'head', crest: 'head', body: 'torso', chest: 'torso', belt: 'pelvis', emblem: 'torso', back: 'torso',
    shoulders: 'arm' + s, upper: 'arm' + s, elbow: 'fore' + s, forearm: 'fore' + s, gloves: 'hand' + s, thigh: 'leg' + s, knee: 'shin' + s, shin: 'shin' + s, boots: 'foot' + s }[pid];
}
// A part of a piece goes on its bone. The piece's group sits on its main
// bone; a part on another bone (the under layer's sleeves) is carried in a
// holder there, so it still moves with its limb and flies with the piece.
function meshOn(g, R, bone, side, geo, mat, pos, rot, scl) {
  const m = new T.Mesh(geo, mat);
  m.position.set(side ? pos[0] * side : pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], side < 0 ? -rot[1] : rot[1], side < 0 ? -rot[2] : rot[2]);
  if (scl !== 1) m.scale.set(...(Array.isArray(scl) ? scl : [scl, scl, scl]));
  m.castShadow = true;
  placeOn(g, R, bone, side, m);
}
function placeOn(g, R, bone, side, obj, pos) {
  if (pos) obj.position.set(side ? pos[0] * side : pos[0], pos[1], pos[2]);
  const key = side ? bone + (side > 0 ? 'L' : 'R') : bone;
  const target = R[key] || R[bone];
  if (!target || target === g.parent) { g.add(obj); return; }
  const holder = new T.Group(); holder.add(obj); target.add(holder);
  // the holder flies with the piece in the exploded view
  holder.userData.m3d = { ...g.userData.m3d, home: holder.position.clone(), carried: true };
  (g.userData.holders = g.userData.holders || []).push(holder);
}

// ---------- Poses ----------
// t: seconds, for the swing of walking. A pose is joint angles, eased by the
// caller (the game blends from one to the next).
export function pose(R, name, t = 0, k = 1) {
  const sw = Math.sin(t * 7) * k;
  const set = (b, x = 0, y = 0, z = 0) => { R[b].rotation.x = x; R[b].rotation.y = y; R[b].rotation.z = z; };
  set('pelvis'); R.pelvis.position.y = .95; set('torso'); set('head');
  set('armL', 0, 0, .12); set('armR', 0, 0, -.12); set('foreL'); set('foreR'); set('handL'); set('handR');
  set('legL'); set('legR'); set('shinL'); set('shinR'); set('footL'); set('footR');
  if (name === 'stand') { set('armL', 0, 0, .22); set('armR', 0, 0, -.22); set('foreL', -.15); set('foreR', -.15); }
  if (name === 'walk') {
    set('legL', -sw * .5); set('legR', sw * .5); set('shinL', Math.max(0, sw) * .7); set('shinR', Math.max(0, -sw) * .7);
    set('armL', sw * .45, 0, .14); set('armR', -sw * .45, 0, -.14); set('foreL', -.3); set('foreR', -.3);
    R.pelvis.position.y = .95 - Math.abs(sw) * .025;
  }
  if (name === 'fly') {
    set('torso', .1); set('armL', .25, 0, .35); set('armR', .25, 0, -.35); set('foreL', -.15); set('foreR', -.15);
    set('handL', -1.2); set('handR', -1.2);
    set('legL', .08 + sw * .04); set('legR', .08 - sw * .04); set('shinL', .15); set('shinR', .15);
  }
  if (name === 'jump') { set('legL', -.6); set('legR', .1); set('shinL', .9); set('shinR', .4); set('armL', -.5, 0, .3); set('armR', -.5, 0, -.3); }
  if (name === 'build') { set('armL', 0, 0, 1.25); set('armR', 0, 0, -1.25); set('foreL', 0, 0, .1); set('foreR', 0, 0, -.1); set('legL', 0, 0, .12); set('legR', 0, 0, -.12); }
  return R;
}
// on top of a pose: the shield arm up in front, and the weapon arm's swing
// (k 0..1 through it) or aim
export function arms(R, { shield = 0, swing = -1, aim = 0 } = {}) {
  if (shield) { R.armL.rotation.x = -1.3 * shield; R.armL.rotation.z = .1; R.foreL.rotation.x = -.9 * shield; R.foreL.rotation.y = .6 * shield; }
  if (swing >= 0) { const a = swing < .35 ? swing / .35 : 1 - (swing - .35) / .65; R.armR.rotation.x = -2.2 * a + .9 * (1 - a) * (swing >= .35 ? 1 : 0); R.armR.rotation.z = -.4; R.foreR.rotation.x = -.5; }
  if (aim) { R.armR.rotation.x = -1.5 * aim; R.armR.rotation.z = -.05; R.foreR.rotation.x = -.1 * aim; }
}

// ---------- Thumbnails ----------
// The panel's shape tiles: each shape drawn by itself, in the piece's own
// finish, from a front three-quarter view. A second small renderer does it
// and the pictures are kept.
let tr = null, tscene = null, tcam = null;
const thumbs = new Map();
export function thumb(pid, pc, env) {
  const key = [pid, pc.shape, pc.mat, pc.paint, pc.wear, pc.light, pc.beat || '', pc.rev || ''].join('|');
  if (thumbs.has(key)) return thumbs.get(key);
  const isW = pid.startsWith('w-');
  const s = { pieces: {}, weapons: { right: 'none', left: 'none', mount: 'none' }, n: 0 };
  D.PIECES.forEach(p => { s.pieces[p.id] = { shape: 'none', mat: 'steel', paint: 'none', wear: 'shiny', light: 'cyan' }; });
  s.pieces.chest = { ...s.pieces.chest, ...(isW ? pc : {}), shape: 'none' };
  if (isW) s.weapons[pid.slice(2)] = pc.shape; else s.pieces[pid] = { ...pc };
  if (!isW && pc.shape === 'none') { thumbs.set(key, ''); return ''; }
  const m = buildSuit(s, { mannequin: false, stats: { power: 1 } });
  pose(m.rig, 'stand');
  // a pair shows only its left one
  m.root.traverse(o => { if (o.userData.m3d && o.userData.m3d.id?.endsWith(':R')) o.visible = false; });
  const url = picture(m.root, env);
  thumbs.set(key, url);
  return url;
}
// Any model as a small picture, framed on what shows of it. side: from the
// front three-quarters (1) or the side (0, for the corgi).
export function picture(root, env, side = 1, size = 96) {
  if (!tr) {
    tr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    tr.setPixelRatio(1); tr.setSize(size, size, false); tr.outputColorSpace = T.SRGBColorSpace; tr.toneMapping = T.ACESFilmicToneMapping;
    tscene = new T.Scene();
    tscene.add(new T.HemisphereLight(0xcfe6ff, 0x39434f, 2.6));
    const key2 = new T.DirectionalLight(0xffffff, 3.6); key2.position.set(2, 3, 4); tscene.add(key2);
    tcam = new T.PerspectiveCamera(30, 1, .01, 20);
  }
  tscene.environment = env || null;
  let url = '';
  tscene.add(root); root.updateMatrixWorld(true);
  const box = new T.Box3(); root.traverse(o => { if (o.isMesh && !o.userData.noPick) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (v) box.expandByObject(o); } });
  if (!box.isEmpty()) {
    const c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2;
    const d = r / Math.tan(15 * Math.PI / 180) * 1.05;
    if (side) tcam.position.set(c.x + d * .45, c.y + d * .25, c.z + d * .86);
    else tcam.position.set(c.x + d * .92, c.y + d * .3, c.z + d * .25);
    tcam.lookAt(c);
    const live = LOOSE.uLive.value; LOOSE.uLive.value = 0; tr.render(tscene, tcam); LOOSE.uLive.value = live;
    url = tr.domElement.toDataURL();
  }
  tscene.remove(root); dispose(root);
  return url;
}

// the light pieces' glow follows the suit's power, and jets flare when firing
// (lights3d.js does the rest). y: where its feet are
export function setGlow(m, power, jets, now = 0, y = 0) {
  if (m.L) tick(m.L, m.lights, y, power, now);
  for (const s of m.jets) { const f = jets ? 2.6 + Math.random() * .8 : 1; s.scale.setScalar(s.userData.glow * f); s.material.opacity = jets ? 1 : Math.min(1, .1 + power * .9); }
}
export { SH, W, look, G, glow, outline, dispose };
