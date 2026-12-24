'use strict';
// Coasters of Chaos (Trello #70), Randi's idea, 20 Dec: build a working
// amusement park out of coasters and steam trains while funny things keep
// going wrong. Zoo Doom's feel (mishap cards with silly fixes, visitors who
// pay, get hungry, need the restroom and rate the park, land to buy), The
// Flip Shop's rent, goals, helpers and a rival, Steam Line's track and the
// oldest kid tester's train drawings. For the kid testers and grown-ups both,
// with very few words, so the middle kid tester can play it.
//
// How coasters are built (decided 20 Dec, after a test page with two views,
// tests/coasters/views.html): from above you lay where the track goes, like
// Bread and Pepper's tile worlds; then Hills unrolls the whole ride into one
// side picture, station to station, and you draw the drops on it with a
// finger. Side view alone could only run the track away from the station,
// and top-down alone showed hills one post at a time. Randi asked for both,
// for more detail (ties, rails, a train with riders) and for zoom.
//
// This file: the park, building, track, Hills, test runs and the day with
// its visitors. chaos.js: mishaps, helpers, the rival, goals, trophies and
// rent. ride.js: riding your own coaster in first person. book.js: How to
// play, and the start.

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- words ----------
// Every visible string, by key (the parent rules: no hard-coded strings in a
// new product). Few and short: pictures carry the rest.
const STR = {
  title: 'Coasters of Chaos',
  // the home card's line, which lives on the title screen now (23 Dec)
  titleText: 'Lay coaster track round your park, draw the hills and drops, and test it with a little car. Then open the gates. The coaster cars turn into bathtubs, a goat drives the steam train, and the snack stand erupts. Fix it, or make it sillier. Then ride your coaster yourself.',
  allGames: '← All games',
  pickFile: 'Pick a file',
  fileSum: 'Day {d} · ⭐ {s}', fileNew: 'New park',
  t: { rides: 'Rides', coaster: 'Coaster', train: 'Train', path: 'Path', stands: 'Food', snack: 'Snacks', drink: 'Drinks', loo: 'Restroom', decor: 'Pretty', tree: 'Tree', flowers: 'Flowers', bench: 'Bench', fountain: 'Fountain', helpers: 'Helpers', doze: 'Remove', track: 'Track', undo: 'Undo', hills: 'Hills', test: 'Test', done: 'Done', draw: 'Draw', loop: 'Loop', flat: 'Flat', map: 'Map', stop: 'Stop', open: 'Open', closeEarly: 'Close', look: 'Look' },
  zoomIn: 'Zoom in', zoomOut: 'Zoom out', help: 'How to play', sound: 'Sound',
  money: 'Money', day: 'Day', stars: 'Park stars', goals: 'Goals', trophies: 'Trophies',
  ride: { title: '{n}', closed: 'Test it first', test: 'Test', edit: 'Track', hills: 'Hills', ridebtn: 'Ride it', price: 'Ticket', remove: 'Remove', engine: 'Engine', noDoor: 'Needs a path here', removeAsk: 'Remove this ride? You get half back.', keep: 'Keep', yes: 'Remove' },
  names: ['Twister', 'Screamer', 'Loop-de-Loo', 'Rattler', 'Zoomer', 'Thunder', 'Whoosh', 'Big Dipper', 'Comet', 'Wild Goose'],
  trainNames: ['Choo Choo', 'Puffer', 'Old Smoky', 'Chuffer', 'Park Express'],
  stand: { snack: 'Snacks', drink: 'Drinks', loo: 'Restroom', sold: 'Sold today: {n}', remove: 'Remove' },
  test: { pass: 'It works! Open for riders.', fail: 'Stuck! Make that hill smaller, or the drop before it bigger.', loop: 'Too slow for the loop! Make the drop before it bigger.', open: 'The track has to come back to the station.', short: 'Lay some track first.' },
  say: { noDoor: 'Put a path by the station door.', tooPoor: 'Not enough money.', notYours: 'Buy this land first.', blocked: 'Something is in the way.', placed: '', noRide: 'Build a ride first!', testFirst: 'Test your rides first!', noPathGate: 'Connect a path to the gate.', land: 'Buy it for ${c}?' },
  land: { title: 'More land', buy: 'Buy ${c}', keep: 'Not now' },
  day: { open: 'Open', end: 'Day {d} is over', visitors: 'Visitors', happy: 'Happy', sick: 'Sick', grumpy: 'Grumpy', money: 'Money', wages: 'Helpers', next: 'Next day', rival: 'Gloom Park' },
  rentT: { title: 'Rent day!', due: 'Rent ${r}', pay: 'Pay ${r}', short: 'Pay ${m} now, ${r} later', paid: 'Paid!', late: 'Late fee +${f}' },
  closeEarlyAsk: 'Close the park now?',
  keep: 'Keep going', yes: 'Yes', close: 'Close', back: 'Back', play: 'Play', start: 'Start playing',
  welcome: { title: 'Welcome!', text: 'Your own park! Want to see how it works?' },
  book: { open: '📖 How to play', labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' } },
};
function t(key, v = {}) {
  let s = key.split('.').reduce((o, k) => o && o[k], STR);
  if (typeof s !== 'string') s = key;
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
}

// ---------- numbers ----------
// Every number is ours (nobody else gave any yet): costs, the day's length,
// how quickly visitors get hungry. Kept here so they can be tuned in one place.
const TUNE = {
  start: 700,
  gate: 4,                        // a visitor pays this to come in
  item: 3,                        // a snack or a drink
  station: { coaster: 60, train: 40 },
  track: { coaster: 3, train: 2 },
  loop: 20, path: 2, stand: 40, loo: 40,
  decor: { tree: 5, flowers: 3, bench: 6, fountain: 20 },
  dayLen: 100,                    // seconds of play from Open to closing
  rentEvery: 5, rent: 350, rentUp: 60, late: 20,   // a day earns about $200 once a ride and stands are up
  hunger: 1.1, thirst: 1.4, need: 1.0, // how fast each need rises, a second
  walk: 22,                       // a visitor walks this many px a second
  cap: { coaster: 6, train: 8 },
  trainSpeed: 40,
};
const T = 16, W = 40, H = 28, ROAD = 26;      // tiles; the road is the bottom two rows
const WW = W * T, WH = H * T;
const GATE = [{ x: 19, y: 25 }, { x: 20, y: 25 }];
const RIVAL = { x: 32, w: 6 };                // Gloom Park's gate on the far side of the road
// The land: a plot you start with, three to buy (Zoo Doom's way: each costs
// more, and only land you own can be built on).
const LAND = {
  start: { x: 10, y: 6, w: 20, h: 20, cost: 0 },
  north: { x: 10, y: 0, w: 20, h: 6, cost: 150 },
  west: { x: 0, y: 0, w: 10, h: 26, cost: 250 },
  east: { x: 30, y: 0, w: 10, h: 26, cost: 250 },
};

// ---------- saves ----------
// Three save files from version 1 (shared/files.js, the rule for every new
// game). A file is the park; sound, zoom and the welcome card are the device's.
const KEY = 'coasters-of-chaos';
const DEF = () => ({ day: 1, money: TUNE.start, stars: 0, land: ['start'], path: starterPath(), things: [], rides: [], uid: 1, staff: [], rent: { next: TUNE.rentEvery, amt: TUNE.rent, owe: 0 }, rival: { stars: 2 }, goals: [], best: {}, recent: [], gators: 0, mishaps: {} });
const DEV = { sound: true, seenWelcome: false, zoom: 0 };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign(DEF(), DEV, store.settings());
let me = null;
function save() { if (me) store.save(me, S); }
const newId = () => S.uid++;
function starterPath() { const p = Array(W * H).fill('0'); for (let y = 21; y <= 25; y++) { p[y * W + 19] = '1'; p[y * W + 20] = '1'; } return p.join(''); }

const tone = RDG.sound({ on: () => S.sound, type: 'square', vol: .045 });
const SFX = {
  place: () => { tone(520, .06); tone(780, .08, 'square', .06); },
  coin: () => { tone(990, .05, 'square', 0, .03); tone(1320, .08, 'square', .05, .03); },
  no: () => tone(140, .18, 'sawtooth', 0, .04),
  laugh: () => [660, 760, 880].forEach((f, i) => tone(f, .05, 'square', i * .06, .03)),
  yay: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', i * .1, .04)),
  click: () => tone(330, .03, 'square', 0, .02),
  whistle: () => { tone(880, .25, 'sine', 0, .05); tone(1175, .3, 'sine', .25, .05); },
  polka: () => [392, 523, 392, 523, 440, 587, 440, 523].forEach((f, i) => tone(f, .09, 'square', i * .12, .04)),
  bleh: () => tone(200, .4, 'sawtooth', 0, .04, 70),
};

// ---------- sprites ----------
// Rows of letters, one a pixel (RDG.sprite gives them the black outline).
const PIC = {};
const CAR = ['..hh..hh....', '..ss..ss....', 'r.ss.rss.r..', 'rrrrrrrrrrr.', 'ryyyyyyyyyrr', 'rrrrrrrrrrrr', '.kk.....kk..'];
const CAR_UP = ['.s..s.s..s..', '.shhs.shhs..', '..ss..ss....', 'rrrrrrrrrrr.', 'ryyyyyyyyyrr', 'rrrrrrrrrrrr', '.kk.....kk..'];
const CAR_EMPTY = ['rrrrrrrrrrr.', 'ryyyyyyyyyrr', 'rrrrrrrrrrrr', '.kk.....kk..'];
const CAR_BACK = ['.hh..hh.', '.hh..hh.', 'rrrrrrrr', 'ryyyyyyr', 'rrrrrrrr', 'k......k'];
const TUB = ['..hh..hh....', '..ss..ss....', 'wwwwwwwwwwww', 'wbbbbbbbbbbw', '.wwwwwwwwww.', '.f........f.'];
const CARC = { h: '#5a3a1c', s: '#f0c8a0', r: '#c8372d', y: '#f2c14e', k: '#222' };
const SICKC = { ...CARC, s: '#8fd16a' };
const TUBC = { ...CARC, w: '#f4f4f4', b: '#9fd3f0', f: '#c9a24a' };
const PERSON = ['.hhh.', '.sss.', '.sss.', 'ttttt', 's.t.s', '.ttt.', '.p.p.', '.p.p.'];
const PERSON_UP = ['s.h.s', 's.hhs', '.sss.', 'ttttt', '.ttt.', '.ttt.', '.p.p.', '.p.p.'];
const VCOL = [
  { h: '#5a3a1c', s: '#f0c8a0', t: '#3b5fa8', p: '#2b2b3a' }, { h: '#1d1410', s: '#8a5a3c', t: '#e07ab0', p: '#3a3a4a' },
  { h: '#d9a441', s: '#f5d2b0', t: '#2f7d4f', p: '#5a4630' }, { h: '#8a2b1c', s: '#f0c8a0', t: '#f2c14e', p: '#2b2b3a' },
  { h: '#2a1a10', s: '#c08660', t: '#c8372d', p: '#3a4a6a' }, { h: '#bbb', s: '#f0c8a0', t: '#7a4ac8', p: '#2b2b3a' },
  { h: '#1d1410', s: '#5c3a26', t: '#f08a24', p: '#2b2b3a' }, { h: '#6a4a2a', s: '#f5d2b0', t: '#40b0b8', p: '#4a3020' },
];
const STAFFC = {
  mech: { h: '#3b5fa8', s: '#f0c8a0', t: '#3b5fa8', p: '#2b3b5a' },
  jan: { h: '#2f7d4f', s: '#c08660', t: '#2f7d4f', p: '#2f5d3f' },
  clown: { h: '#e83a3a', s: '#fff', t: '#f2c14e', p: '#3b5fa8' },
};
const GOAT = ['.....hh.', 'w...wwwk', 'wwwwwww.', 'wwwwww..', 'w.w.w.w.', 'k.k.k.k.'];
const GOATC = { w: '#efe8dc', k: '#4a3a30', h: '#8a7a6a' };
const GATOR = ['.........gg.', 'gggggggggwgg', 'gGgGgGgggggg', '.g.g...g.g..'];
const GATORC = { g: '#4f8a3a', G: '#2f5a24', w: '#fff' };
const ENGINE = ['....ss......', '...ssss.....', 'cc.kkkkkkkb.', 'ccckkkkkkkkb', 'cccrrrrrrrrr', '.k.k..k..k..'];
const ENGC = { s: '#ddd', c: '#c8372d', k: '#2b2b2b', b: '#f2c14e', r: '#7a1f18' };
const DIZZY = ['.x.x.', '..x..', '.x.x.'], DZC = { x: '#fff' };
const FLAME = ['..r..', '.ryr.', 'ryyyr', 'ryyyr', '.rrr.'], FLAMEC = { r: '#e8502a', y: '#f2c14e' };
const BUBBLE = ['.bb.', 'b.wb', 'b..b', '.bb.'], BUBC = { b: '#9fd3f0', w: '#fff' };
const ICON = {
  snack: [['.yyy.', 'yyyyy', 'rrrrr', 'ggggg', 'yyyyy'], { y: '#e0a040', r: '#8a3a1c', g: '#5aa047' }],
  drink: [['.ww.', 'rrrr', 'rwwr', 'rwwr', 'rrrr'], { w: '#fff', r: '#3b5fa8' }],
  loo: [['.b.', 'bbb', '.b.', 'b.b'], { b: '#3b5fa8' }],
  heart: [['.r.r.', 'rrrrr', '.rrr.', '..r..'], { r: '#e83a5a' }],
};
const sprite = (rows, col, o) => RDG.sprite(rows, col, o);
// a sprite as a picture for a card or a button, kept
function picSrc(k, rows, col, scale = 4) {
  if (PIC[k]) return PIC[k];
  const s = sprite(rows, col), c = document.createElement('canvas');
  c.width = s.width * scale; c.height = s.height * scale;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height);
  return PIC[k] = c.toDataURL();
}

// ---------- the oldest kid tester's trains ----------
// The train ride pulls his engines and cars, cut from his drawing sheet for
// Steam Line (steam-train/his/*.png, seen from above, facing along the track).
// Each is [file, length, width]; the engine, then its tender.
const HIS = {
  farmer: [['farmer-0', 30, 11], ['farmer-1', 20, 11]],
  p680: [['p680-0', 42, 10], ['p680-1', 20, 10]],
  ad9lumber: [['ad9lumber-0', 47, 11], ['ad9lumber-1', 25, 11]],
  ad9express: [['ad9express-0', 53, 12], ['ad9express-1', 25, 12]],
  bigboy: [['bigboy-0', 85, 14], ['bigboy-1', 27, 14]],
};
const HIS_CARS = [['car-brown', 29, 10], ['car-red', 29, 10], ['car-blue', 24, 10]];
const HIS_IMG = {};
for (const [n] of [...Object.values(HIS).flat(), ...HIS_CARS]) { const im = new Image(); im.src = '../steam-train/his/' + n + '.png'; HIS_IMG[n] = im; }
const hisImg = part => { const im = part && HIS_IMG[part[0]]; return im && im.complete && im.naturalWidth ? im : null; };
const ENGINES = ['farmer', 'p680', 'ad9lumber', 'ad9express', 'bigboy'];

// ---------- the land and the grid ----------
const owns = (x, y) => S.land.some(k => { const L = LAND[k]; return x >= L.x && x < L.x + L.w && y >= L.y && y < L.y + L.h; });
const plotAt = (x, y) => Object.keys(LAND).find(k => { const L = LAND[k]; return x >= L.x && x < L.x + L.w && y >= L.y && y < L.y + L.h; });
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const isGate = (x, y) => GATE.some(g => g.x === x && g.y === y);
const pathAt = (x, y) => inMap(x, y) && S.path[y * W + x] === '1';
function setPath(x, y, on) { const i = y * W + x; S.path = S.path.slice(0, i) + (on ? '1' : '0') + S.path.slice(i + 1); groundDirty = true; }
// occ: what stands on each tile (a thing, or a ride's track), made again on change
let occ = [];
function rebuildOcc() {
  occ = Array(W * H).fill(null);
  for (const o of S.things) { const s = sizeOf(o.k); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) occ[(o.y + y) * W + o.x + x] = { o }; }
  for (const r of S.rides) r.path.forEach((p, i) => { occ[p.y * W + p.x] = { r, i }; });
}
const occAt = (x, y) => inMap(x, y) ? occ[y * W + x] : null;
const sizeOf = k => ['snack', 'drink', 'loo'].includes(k) ? 2 : 1;
const freeFor = (x, y, s = 1) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const X = x + i, Y = y + j; if (!inMap(X, Y) || !owns(X, Y) || Y >= ROAD - 0 || occAt(X, Y) || pathAt(X, Y)) return false; } return true; };

// ---------- rides ----------
// A ride is its station (three tiles, facing right) and the track laid from
// it: path[i] = { x, y, h }, h the track's height in px. A circuit comes back
// into the station from the left.
const closedR = r => { const L = r.path[r.path.length - 1], s = r.path[0]; return r.path.length > 4 && L.x === s.x - 1 && L.y === s.y; };
function newRide(k, x, y) {
  const used = S.rides.filter(r => r.k === k).length, names = STR[k === 'train' ? 'trainNames' : 'names'];
  const r = { id: newId(), k, path: [0, 1, 2].map(i => ({ x: x + i, y, h: 0 })), loops: [], tested: false, stats: null, price: 3, name: used % names.length, eng: ENGINES[used % ENGINES.length] };
  S.rides.push(r); rebuildOcc(); return r;
}
// the door: the path tile under the station's middle, or over it
function rideDoor(r) { const m = r.path[1]; if (pathAt(m.x, m.y + 1)) return { x: m.x, y: m.y + 1 }; if (pathAt(m.x, m.y - 1)) return { x: m.x, y: m.y - 1 }; return null; }
const rideName = r => STR[r.k === 'train' ? 'trainNames' : 'names'][r.name % 10] || '';
function untest(r) { r.tested = false; r.stats = null; r._pts = null; }

// The centre line, three points a tile (in, middle, out); u is how far
// along the tiles a point is, so the Hills picture can place the same point.
function pointsOf(r) {
  if (r._pts && r._ver === r.path.length + ':' + r.path.map(p => p.h).join(',') + r.loops.join(',')) return r._pts;
  const P = r.path, pts = [], cl = closedR(r);
  for (let i = 0; i < P.length; i++) {
    const p = P[i], cx = p.x * T + 8, cy = p.y * T + 8, prev = P[i - 1], next = P[i + 1];
    const [dx, dy] = prev ? [p.x - prev.x, p.y - prev.y] : [1, 0];
    pts.push({ x: cx - dx * 8, y: cy - dy * 8, z: prev ? (p.h + prev.h) / 2 : p.h, u: i - .5, stn: i < 3 });
    const m = { x: cx, y: cy, z: p.h, u: i, tile: i, stn: i < 3 };
    if (r.loops.includes(i)) m.loop = true;
    pts.push(m);
    if (!next) {
      const [ox, oy] = cl ? [P[0].x - p.x, P[0].y - p.y] : [dx, dy];
      pts.push({ x: cx + ox * 8, y: cy + oy * 8, z: cl ? p.h / 2 : p.h, u: i + .5 });
    }
  }
  if (cl) {
    pts.push({ x: P[0].x * T + 8, y: P[0].y * T + 8, z: 0, u: P.length, stn: true, home: true });
    pts.forEach(p => { if (p.u >= P.length - 2) p.brake = true; });
  }
  // the first climb out of the station is the chain lift
  let i = 0; while (i < pts.length - 1 && pts[i].stn) i++;
  while (i < pts.length - 1 && pts[i + 1].z >= pts[i].z) { if (pts[i + 1].z > pts[i].z) pts[i].chain = true; i++; }
  let d = 0;
  pts.forEach((p, k) => { if (k) { const q = pts[k - 1]; d += Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); } p.d = d; });
  r._pts = pts; r._ver = r.path.length + ':' + r.path.map(p => p.h).join(',') + r.loops.join(',');
  return pts;
}
function at(pts, d) {
  let lo = 1, hi = pts.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m].d < d) lo = m + 1; else hi = m; }
  const i = lo, a = pts[i - 1], b = pts[i], f = clamp((d - a.d) / ((b.d - a.d) || 1), 0, 1);
  const L = k => a[k] + (b[k] - a[k]) * f;
  return { x: L('x'), y: L('y'), z: L('z'), u: L('u'), i: i - 1, a, b };
}

// ---------- a run of the train round the track ----------
// Gravity does it, the same for a test, a day's rides and riding it yourself:
// down speeds the car up, up slows it, a little drag, the chain pulls it up
// the first climb and the station's tyres push it out. A steam train just
// chuffs round at its own speed. Too slow for a hill or a loop: stuck.
const GRAV = 220, FRICT = 5, CHAIN = 30, NEED = 95;
function newRun(r) { return { r, pts: pointsOf(r), d: 0, v: 20, top: 0, drop: 0, loops: 0, loopsDone: new Set(), left: false, t: 0 }; }
function runStep(run, dt) {
  const P = run.pts, last = P[P.length - 1].d;
  if (run.r.k === 'train') {
    run.v = here(run).a.stn && run.d > 30 && closedR(run.r) && run.d > last - 24 ? Math.max(12, run.v - 60 * dt) : Math.min(TUNE.trainSpeed, run.v + 30 * dt);
    run.d += run.v * dt; run.top = Math.max(run.top, run.v);
    if (run.d >= last) { run.d = last; run.done = true; }
    return;
  }
  const h = here(run), seg = h.b.d - h.a.d || 1, slope = (h.b.z - h.a.z) / seg;
  if (run.inLoop) { run.loopT += dt * run.v / (2 * Math.PI * 12); if (run.loopT >= 1) { run.inLoop = null; run.d += .5; } return; }
  if (h.a.loop && !run.loopsDone.has(h.i)) {
    run.loopsDone.add(h.i);
    if (run.v < NEED) { run.fail = 'loop'; return; }
    run.inLoop = h.a; run.loopT = 0; run.loops++; return;
  }
  if (h.a.stn && !run.left) { run.v = Math.max(run.v, 25); run.d += run.v * dt; return; }
  if (!h.a.stn) run.left = true;
  const chain = h.a.chain && slope > 0;
  run.v += (-GRAV * slope - FRICT - run.v * .12) * dt;
  if (chain && run.v < CHAIN) { run.v = CHAIN; run.onChain = true; } else run.onChain = false;
  if ((h.a.brake || h.a.stn) && run.left && run.v > 25) run.v = Math.max(25, run.v - 400 * dt);
  if (run.v <= 0) { run.fail = 'hill'; return; }
  run.top = Math.max(run.top, run.v); if (!chain) run.drop = Math.max(run.drop, -slope);
  run.d += run.v * dt;
  if (run.d >= last) { run.d = last; run.done = true; }
}
const here = run => at(run.pts, run.d);
const stepRun = (run, dt) => { for (let k = 0; k < 6 && !run.done && !run.fail; k++) runStep(run, dt / 6); };
// what a ride is like, once tested: for riders, the trophies and the card
function statsOf(r, run) {
  const tall = Math.max(...r.path.map(p => p.h));
  const st = { top: Math.round(run.top * .6), len: r.path.length, tall: Math.round(tall / 4), loops: r.loops.length, drop: Math.round(Math.atan(run.drop) * 180 / Math.PI) };
  st.thrill = r.k === 'train' ? 1 : clamp(Math.round(st.top / 25 + st.loops + st.drop / 35), 1, 10);
  return st;
}

// ================= drawing =================
const world = document.createElement('canvas'); world.width = WW; world.height = WH;
const w = world.getContext('2d');
const px = (c, x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
let groundDirty = true, ground = null;
const grassTile = v => RDG.tile('cg' + v, T, T, (set, fill, rnd) => {
  fill(0, 0, T, T, '#5d9c4a');
  for (let i = 0; i < 16; i++) set(rnd() * T | 0, rnd() * T | 0, rnd() < .5 ? '#6fb055' : '#4e8a3e');
  if (rnd() < .3) { const x = 2 + rnd() * 11 | 0, y = 3 + rnd() * 10 | 0, c = ['#f2e86d', '#f0f0f0', '#e07ab0'][rnd() * 3 | 0]; set(x, y, c); }
});
const pathTile = RDG.tile('cpath', T, T, (set, fill, rnd) => { fill(0, 0, T, T, '#d8c18f'); for (let i = 0; i < 22; i++) set(rnd() * T | 0, rnd() * T | 0, rnd() < .5 ? '#c7ad78' : '#e6d3a6'); });
const roadTile = RDG.tile('croad', T, T, (set, fill, rnd) => { fill(0, 0, T, T, '#55585c'); for (let i = 0; i < 14; i++) set(rnd() * T | 0, rnd() * T | 0, '#4a4d50'); });
function drawGround() {
  if (!ground) { ground = document.createElement('canvas'); ground.width = WW; ground.height = WH; }
  const g = ground.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y >= ROAD) { g.drawImage(roadTile, x * T, y * T); continue; }
    g.drawImage(grassTile((x * 7 + y * 13) % 6), x * T, y * T);
    if (pathAt(x, y)) {
      g.drawImage(pathTile, x * T, y * T);
      // a grassy lip where the path meets grass
      g.fillStyle = '#b9a272';
      if (!pathAt(x, y - 1)) g.fillRect(x * T, y * T, T, 1);
      if (!pathAt(x - 1, y)) g.fillRect(x * T, y * T, 1, T);
      if (!pathAt(x + 1, y)) g.fillRect(x * T + T - 1, y * T, 1, T);
      if (!pathAt(x, y + 1) && y + 1 < ROAD) g.fillRect(x * T, y * T + T - 1, T, 1);
    }
  }
  // the road's dashed line, and the kerb
  g.fillStyle = '#9a9a92'; g.fillRect(0, ROAD * T, WW, 2);
  g.fillStyle = '#e8e0b0'; for (let x = 4; x < WW; x += 20) g.fillRect(x, ROAD * T + T + 7, 10, 2);
  // land not yet bought is shaded, with a FOR SALE sign in its middle
  for (const k in LAND) if (!S.land.includes(k)) {
    const L = LAND[k]; g.fillStyle = 'rgba(30,20,40,.45)'; g.fillRect(L.x * T, L.y * T, L.w * T, L.h * T);
    const sx = (L.x + L.w / 2) * T - 14, sy = (L.y + L.h / 2) * T - 8;
    g.fillStyle = '#5a3a1c'; g.fillRect(sx + 13, sy + 10, 3, 10);
    g.fillStyle = '#fff8ec'; g.fillRect(sx, sy, 29, 12); g.fillStyle = '#c8372d'; g.fillRect(sx, sy, 29, 1); g.fillRect(sx, sy + 11, 29, 1);
    RDG.text(g, '$' + L.cost, sx + 3, sy + 4, '#c8372d');
  }
  // the fence round what's yours
  g.fillStyle = '#8a5a34';
  for (let y = 0; y < ROAD; y++) for (let x = 0; x < W; x++) {
    if (!owns(x, y)) continue;
    if (!owns(x, y - 1) && y > 0) g.fillRect(x * T, y * T, T, 2);
    if (!owns(x - 1, y) && x > 0) g.fillRect(x * T, y * T, 2, T);
    if (!owns(x + 1, y) && x < W - 1) g.fillRect(x * T + T - 2, y * T, 2, T);
    if (!owns(x, y + 1) && y + 1 < ROAD && !isGate(x, y)) g.fillRect(x * T, y * T + T - 2, T, 2);
  }
  groundDirty = false;
}

// one step of track at (x, y), going (dx, dy) on the ground: a wooden tie
// across every 4 px, two steel rails, and the chain up the middle of a lift
function stamp(c, x, y, dx, dy, s, kind) {
  const nx = -dy, ny = dx;
  if (s % 4 < 2) for (let k = -3; k <= 3; k++) px(c, x + nx * k, y + ny * k, Math.abs(k) === 3 ? '#4a2c14' : kind === 'train' ? '#6b4a2a' : '#8a5a34');
  const rail = kind === 'train' ? '#a8aeb4' : '#dfe5ea';
  px(c, x + nx * 2, y + ny * 2, rail); px(c, x - nx * 2, y - ny * 2, rail);
  if (kind === 'chain') px(c, x, y, s % 2 ? '#2b2b2b' : '#9aa0a6');
  else if (kind === 'stn') px(c, x, y, s % 4 < 2 ? '#c8372d' : '#f2c14e');
}
function trackPiece(c, a, b, toScreen, kind, s0) {
  const [x1, y1] = toScreen(a), [x2, y2] = toScreen(b), n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  const gx = b.x - a.x, gy = b.y - a.y, gl = Math.hypot(gx, gy) || 1;
  for (let k = 0; k < n; k++) stamp(c, x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n, gx / gl, gy / gl, s0 + k, kind);
}
function posts(c, x, y, hz) {
  if (hz < 1) return;
  const top = y - hz;
  for (const ox of [-3, 2]) { c.fillStyle = '#4a2c14'; c.fillRect(Math.round(x + ox), Math.round(top), 2, Math.round(hz)); c.fillStyle = '#9a6a3e'; c.fillRect(Math.round(x + ox), Math.round(top), 1, Math.round(hz)); }
  for (let yy = 6; yy < hz - 2; yy += 8) { px(c, x - 1, y - yy, '#7a4a26'); px(c, x, y - yy - 1, '#7a4a26'); px(c, x + 1, y - yy - 2, '#7a4a26'); }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(Math.round(x - 4), Math.round(y), 8, 2);
}
function ring(c, cx, cy, r, flip) {
  for (let a = 0, s = 0; a < Math.PI * 2; a += 1 / r, s++) {
    const ox = Math.sin(a), oy = -Math.cos(a);
    if (s % 4 < 2) for (let k = -1; k <= 1; k++) px(c, cx + ox * (r + k), cy + oy * (r + k), flip ? '#7a1f18' : '#8a5a34');
    px(c, cx + ox * (r - 2), cy + oy * (r - 2), '#dfe5ea'); px(c, cx + ox * (r + 2), cy + oy * (r + 2), '#dfe5ea');
  }
}
const VS = .5;                                     // a hill h px tall stands up h * VS on the map
const topScreen = p => [p.x, p.y - p.z * VS];
function tree(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x - 6, y - 1, 13, 3);
  c.fillStyle = '#5a3a1c'; c.fillRect(x - 1, y - 7, 3, 7);
  c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(x, y - 12, 7.5, 0, 7); c.fill();
  c.fillStyle = '#3f7d34'; c.beginPath(); c.arc(x, y - 12, 6.5, 0, 7); c.fill();
  c.fillStyle = '#5aa047'; c.beginPath(); c.arc(x - 2, y - 14, 3, 0, 7); c.fill();
}
// the things you build, drawn on the ground at (x, y) tile
function drawThing(c, o, now = 0) {
  const X = o.x * T, Y = o.y * T;
  if (o.k === 'tree') return tree(c, X + 8, Y + 14);
  if (o.k === 'flowers') { for (let i = 0; i < 9; i++) { const fx = X + 2 + (i * 5) % 12, fy = Y + 3 + (i * 7) % 11; px(c, fx, fy + 1, '#3f7d34'); px(c, fx, fy, ['#e07ab0', '#f2e86d', '#fff', '#e8502a'][i % 4]); } return; }
  if (o.k === 'bench') { c.fillStyle = '#4a2c14'; c.fillRect(X + 2, Y + 6, 12, 2); c.fillRect(X + 2, Y + 9, 12, 3); c.fillStyle = '#9a6a3e'; c.fillRect(X + 2, Y + 9, 12, 1); c.fillStyle = '#2b2b2b'; c.fillRect(X + 3, Y + 12, 1, 3); c.fillRect(X + 12, Y + 12, 1, 3); return; }
  if (o.k === 'fountain') {
    c.fillStyle = '#9aa0a6'; c.beginPath(); c.ellipse(X + 8, Y + 11, 7, 4, 0, 0, 7); c.fill(); c.fillStyle = '#5aa8e0'; c.beginPath(); c.ellipse(X + 8, Y + 11, 5.5, 2.8, 0, 0, 7); c.fill();
    const jh = 6 + Math.sin(now / 200) * 1.5; c.fillStyle = '#cfeaff'; c.fillRect(X + 7, Y + 10 - jh, 2, jh); px(c, X + 6, Y + 10 - jh, '#cfeaff'); px(c, X + 9, Y + 10 - jh, '#cfeaff'); return;
  }
  // stands are 2 x 2: a counter, a striped awning, a sign of what it sells
  const awn = { snack: ['#c8372d', '#fff'], drink: ['#3b5fa8', '#fff'], loo: ['#7a8a9a', '#a8b4c0'] }[o.k];
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X + 2, Y + 29, 28, 3);
  if (o.k === 'loo') {
    c.fillStyle = '#d8d0c0'; c.fillRect(X + 3, Y + 8, 26, 21); c.fillStyle = '#7a8a9a'; c.fillRect(X + 1, Y + 4, 30, 5);
    c.fillStyle = '#3b5fa8'; c.fillRect(X + 6, Y + 15, 7, 14); c.fillStyle = '#c8372d'; c.fillRect(X + 19, Y + 15, 7, 14);
    c.drawImage(sprite(...ICON.loo), X + 14, Y + 10); return;
  }
  const lava = D && D.fx.volcano === o.id;
  c.fillStyle = lava ? '#5a3020' : '#8a5a34'; c.fillRect(X + 3, Y + 14, 26, 15); c.fillStyle = lava ? '#3a1a10' : '#6b4424'; c.fillRect(X + 3, Y + 14, 26, 3);
  for (let i = 0; i < 30; i++) { c.fillStyle = awn[(i >> 2) % 2]; c.fillRect(X + 1 + i, Y + 6, 1, 7); }
  c.fillStyle = '#4a2c14'; c.fillRect(X + 3, Y + 13, 2, 16); c.fillRect(X + 27, Y + 13, 2, 16);
  c.drawImage(sprite(...ICON[o.k]), X + 13, Y - 1);
  if (lava) { const f = sprite(FLAME, FLAMEC); for (let i = 0; i < 3; i++) c.drawImage(f, X + 5 + i * 9, Y + 6 - ((now / 120 + i * 3) % 6)); }
}

// three cars of a coaster (or his engine and cars) along a run
function trainParts(run) {
  const r = run.r;
  if (r.k === 'train') {
    const E = HIS[r.eng] || HIS.farmer, parts = [E[0], E[1], ...[0, 1, 2].map(i => HIS_CARS[i])], out = [];
    let back = 0;
    for (const p of parts) { out.push({ part: p, d: run.d - back - p[1] / 2 }); back += p[1] + 2; }
    return out;
  }
  return [0, 1, 2].map(n => ({ n, d: run.d - n * 11 }));
}
function drawRun(c, run, how, riders) {
  const r = run.r, list = trainParts(run).reverse();
  for (const v of list) {
    const p = at(run.pts, Math.max(0, v.d));
    let x, y, ang = 0, img;
    const up = p.b.z - p.a.z, gx = p.b.x - p.a.x, gy = p.b.y - p.a.y;
    if (v.part) {
      const im = hisImg(v.part); [x, y] = topScreen(p); ang = Math.atan2(gy, gx);
      c.save(); c.translate(x, y); c.rotate(ang);
      if (im) c.drawImage(im, -v.part[1] / 2, -v.part[2] / 2, v.part[1], v.part[2]);
      else { c.drawImage(sprite(ENGINE, ENGC), -6, -4); }
      c.restore();
      // a goat at the controls of the first one
      if (D && D.fx.goat === r.id && v === list[list.length - 1]) c.drawImage(sprite(GOAT, GOATC), Math.round(x - 4), Math.round(y - 12));
      continue;
    }
    const full = riders == null || v.n < Math.ceil(riders / 2);
    const tub = D && D.fx.bath === r.id, sick = run.fail;
    const rows = tub ? TUB : !full ? CAR_EMPTY : !sick && up < -2 ? CAR_UP : CAR, col = tub ? TUBC : sick ? SICKC : CARC;
    if (how === 'top') {
      [x, y] = topScreen(p);
      if (Math.abs(gx) >= Math.abs(gy) || tub) { img = sprite(rows, col, { flip: gx < 0 }); ang = Math.atan2(-up * VS, Math.abs(gx) || 1) * Math.sign(gx || 1); }
      else img = sprite(full ? CAR_BACK : CAR_EMPTY, col);
      if (run.inLoop && v.n === 0) { const a = run.loopT * Math.PI * 2, sg = gx < 0 ? -1 : 1; x = run.inLoop.x + Math.sin(a) * 12 * sg; y = run.inLoop.y - run.inLoop.z * VS - 12 + Math.cos(a) * 12; ang = -a * sg; }
    } else {
      x = hillX(p.u); y = HG - p.z;
      ang = Math.atan2(-up, (p.b.u - p.a.u) * T || 1); img = sprite(rows, col);
      if (run.inLoop && v.n === 0) { const a = run.loopT * Math.PI * 2; x = hillX(run.inLoop.u) + Math.sin(a) * 16; y = HG - run.inLoop.z - 16 + Math.cos(a) * 16; ang = -a; }
    }
    c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(ang); c.drawImage(img, -img.width / 2 | 0, -img.height + 2); c.restore();
    if (tub && v.n === 0) c.drawImage(sprite(BUBBLE, BUBC), Math.round(x) - 2, Math.round(y) - 14 - (performance.now() / 90 % 8));
    if (D && D.fx.gators === r.id && v.n === 1) c.drawImage(sprite(GATOR, GATORC), Math.round(x) - 6, Math.round(y) - 9);
    if (sick && v.n === 0) c.drawImage(sprite(DIZZY, DZC), Math.round(x) - 3, Math.round(y) - 16);
  }
}

// a ride on the map: posts, track and its station, back to front
function rideItems(r, items) {
  const pts = pointsOf(r), kind0 = r.k === 'train' ? 'train' : '';
  let s = 0;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], kind = a.stn && b.stn ? 'stn' : a.chain ? 'chain' : kind0;
    const s0 = s; s += Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
    items.push({ y: Math.max(a.y, b.y) + .1, f: () => { if (a.tile != null) posts(w, a.x, a.y, a.z * VS); trackPiece(w, a, b, topScreen, kind, s0); } });
  }
  for (const i of r.loops) { const p = pts.find(q => q.tile === i); if (p) items.push({ y: p.y + .2, f: () => ring(w, p.x, p.y - p.z * VS - 12, 12, D && D.fx.flip === r.id) }); }
  // the station's roof, in the ride's colour, and a flag: green open, red not tested
  const p0 = r.path[0], sx = p0.x * T, sy = p0.y * T;
  items.push({
    y: sy + 15, f: () => {
      w.fillStyle = '#4a2c14'; w.fillRect(sx + 1, sy - 6, 2, 10); w.fillRect(sx + 3 * T - 3, sy - 6, 2, 10);
      const c1 = r.k === 'train' ? '#2f7d4f' : '#c8372d';
      for (let i = 0; i < 3 * T + 4; i++) { w.fillStyle = (i >> 2) % 2 ? '#fff' : c1; w.fillRect(sx - 2 + i, sy - 11, 1, 5); }
      w.fillStyle = '#2b2b2b'; w.fillRect(sx + 3 * T + 1, sy - 19, 1, 9);
      w.fillStyle = r.tested ? '#3fbf5a' : '#e83a3a'; w.fillRect(sx + 3 * T + 2, sy - 19, 5, 4);
      if (D && D.fx.broken === r.id) RDG.text(w, '!', sx + 22, sy - 20, (performance.now() / 250 | 0) % 2 ? '#e83a3a' : '#fff');
      const door = rideDoor(r);
      if (door) { w.fillStyle = '#f2c14e'; w.fillRect(door.x * T + 6, door.y * T + (door.y > p0.y ? 1 : 12), 4, 3); }
    },
  });
}

// ---------- visitors and helpers on the map ----------
function drawPerson(c, v, now) {
  const col = v.col, up = v.cheer > 0, rows = up ? PERSON_UP : PERSON;
  const bob = v.moving ? ((now / 120 + v.id) | 0) % 2 : 0;
  c.drawImage(sprite(rows, col, { flip: v.dir < 0 }), Math.round(v.x - 3), Math.round(v.y - 10 - bob));
  if (v.dance) { c.drawImage(sprite(rows, col, { flip: (now / 150 | 0) % 2 === 0 }), Math.round(v.x - 3), Math.round(v.y - 10 - bob)); }
  if (v.word && v.wordT > 0) {
    const tw = RDG.textWidth(v.word, 1);
    c.fillStyle = '#fff'; c.fillRect(Math.round(v.x - tw / 2 - 2), Math.round(v.y - 21), tw + 4, 8);
    c.fillStyle = '#2a1a10'; c.fillRect(Math.round(v.x - 1), Math.round(v.y - 13), 2, 1);
    RDG.text(c, v.word, Math.round(v.x - tw / 2), Math.round(v.y - 19), v.wordC || '#2a1a10');
  } else if (v.want && v.state !== 'ride') {
    c.fillStyle = '#fff'; c.fillRect(Math.round(v.x - 4), Math.round(v.y - 20), 9, 8);
    c.drawImage(sprite(...ICON[v.want]), Math.round(v.x - 3), Math.round(v.y - 19), 7, 6);
  }
}

// ================= the whole park, every frame =================
function drawWorld(now) {
  if (groundDirty) drawGround();
  w.drawImage(ground, 0, 0);
  // the gate: two posts and a sign over the path
  w.fillStyle = '#c8372d'; w.fillRect(GATE[0].x * T - 2, GATE[0].y * T - 14, 3, 28); w.fillRect(GATE[1].x * T + T - 1, GATE[0].y * T - 14, 3, 28);
  w.fillStyle = '#f2c14e'; w.fillRect(GATE[0].x * T - 3, GATE[0].y * T - 18, 2 * T + 6, 6);
  const sleepy = D && D.fx.sleepy;
  // the ticket booth beside it (its helper naps through the sleepy mishap)
  w.fillStyle = '#fff8ec'; w.fillRect(GATE[1].x * T + T + 4, GATE[0].y * T - 4, 12, 14); w.fillStyle = '#c8372d'; w.fillRect(GATE[1].x * T + T + 2, GATE[0].y * T - 7, 16, 4);
  if (sleepy) RDG.text(w, 'ZZ', GATE[1].x * T + T + 6, GATE[0].y * T - 14 - (now / 300 % 4), '#fff');
  drawRival(w, now);
  // shadows of the tracks on the grass
  w.fillStyle = 'rgba(0,0,0,.16)';
  for (const r of S.rides) { const pts = pointsOf(r); for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; if (a.z < 1 && b.z < 1) continue; const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); for (let j = 0; j < n; j++) w.fillRect(Math.round(a.x + (b.x - a.x) * j / n) - 2, Math.round(a.y + (b.y - a.y) * j / n) + 1, 5, 2); } }
  if (D) for (const p of D.puke) { w.fillStyle = '#8fd16a'; w.fillRect(p.x - 3, p.y - 1, 7, 3); w.fillStyle = '#6aa84a'; w.fillRect(p.x - 1, p.y, 3, 1); }
  const items = [];
  for (const o of S.things) items.push({ y: (o.y + sizeOf(o.k)) * T - 1, f: () => drawThing(w, o, now) });
  for (const r of S.rides) rideItems(r, items);
  if (D) {
    for (const v of D.vis) if (v.state !== 'ride' && v.state !== 'loo' && !v.gone) items.push({ y: v.y, f: () => drawPerson(w, v, now) });
    for (const c of D.crew) items.push({ y: c.y, f: () => drawPerson(w, c, now) });
    for (const id in D.ops) { const op = D.ops[id]; if (op.run && S.rides.includes(op.r)) items.push({ y: 9998, f: () => drawRun(w, op.run, 'top', op.riders.length) }); }
    for (const k of D.taps) items.push({ y: k.y + 1, f: () => drawTap(w, k, now) });
  }
  if (test && test.view === 'top') items.push({ y: 9999, f: () => drawRun(w, test.run, 'top', 6) });
  items.sort((a, b) => a.y - b.y).forEach(it => it.f());
  // where the track goes on from, while laying it
  if (edit && tool === 'track' && !closedR(edit) && !test && (now / 300 | 0) % 2) {
    const L = edit.path[edit.path.length - 1]; w.strokeStyle = '#fff'; w.lineWidth = 1; w.strokeRect(L.x * T + .5, L.y * T + .5 - L.h * VS, T - 1, T - 1);
  }
  // the keyboard cursor, and a ghost of what the tool would put there
  if (mode === 'build' && cur.on) {
    const s = tool && TOOL_SIZE[tool] || 1;
    const ok = tool && placeOk(tool, cur.x, cur.y);
    w.strokeStyle = tool ? (ok ? '#fff' : '#e83a3a') : '#f2c14e'; w.lineWidth = 1;
    w.strokeRect(cur.x * T + .5, cur.y * T + .5, s * T - 1, s * T - 1);
  }
}

// ================= Hills: the ride unrolled =================
// A tile of track is T px across, left to right from the station, height
// drawn 1 to 1. Draw the hills on it with a finger.
const HG = 150, HPAD = 40, HH = 190, HMAX = 112;
let hill = null;
const hillX = u => HPAD + (u + .5) * T;
function drawHills(r) {
  const pts = pointsOf(r), HW = HPAD * 2 + (r.path.length + 1) * T;
  if (!hill || hill.width !== HW) { hill = document.createElement('canvas'); hill.width = HW; hill.height = HH; }
  const c = hill.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, HG); sky.addColorStop(0, '#7cc4f0'); sky.addColorStop(1, '#d4eef8');
  c.fillStyle = sky; c.fillRect(0, 0, HW, HH);
  c.fillStyle = '#9cc98a'; for (let x = 0; x < HW; x += 2) { const hh = 22 + Math.sin(x / 50) * 10 + Math.sin(x / 17) * 3; c.fillRect(x, HG - hh, 2, hh); }
  c.fillStyle = '#5d9c4a'; c.fillRect(0, HG, HW, HH - HG);
  c.fillStyle = '#4e8a3e'; for (let x = 0; x < HW; x += 6) c.fillRect(x, HG + 2 + (x % 12 ? 0 : 2), 3, 1);
  // a mark under each tile, gold where the track turns on the map
  for (let i = 0; i < r.path.length; i++) {
    const a = r.path[i - 1], b = r.path[i + 1], turn = a && b && a.x !== b.x && a.y !== b.y;
    c.fillStyle = turn ? '#f2c14e' : '#3c6b30'; c.fillRect(hillX(i) - 1, HG + 6, 3, 3);
  }
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k]; if (p.z < 2 || p.tile == null) continue;
    const x = Math.round(hillX(p.u));
    c.fillStyle = '#4a2c14'; c.fillRect(x - 1, HG - p.z, 2, p.z); c.fillStyle = '#9a6a3e'; c.fillRect(x - 1, HG - p.z, 1, p.z);
    const q = pts[k + 3];
    if (q && q.z > 4) for (let y = 4; y < Math.min(p.z, q.z) - 6; y += 12) for (let j = 0; j < T; j++) px(c, x + j, HG - y - j * .6, '#7a4a26');
  }
  const stn = x => { c.fillStyle = '#6b4424'; c.fillRect(x, HG - 2, 3 * T, 6); c.fillStyle = '#4a2c14'; c.fillRect(x + 1, HG - 24, 2, 22); c.fillRect(x + 3 * T - 3, HG - 24, 2, 22); for (let i = 0; i < 3 * T + 4; i++) { c.fillStyle = (i >> 2) % 2 ? '#fff' : '#c8372d'; c.fillRect(x - 2 + i, HG - 29, 1, 5); } };
  stn(HPAD); if (closedR(r)) stn(hillX(r.path.length) - 8);
  for (let k = 1, s = 0; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], x1 = hillX(a.u), x2 = hillX(b.u), n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, b.z - a.z)));
    for (let j = 0; j < n; j++, s++) {
      const x = x1 + (x2 - x1) * j / n, y = HG - (a.z + (b.z - a.z) * j / n);
      if (s % 4 < 2) { px(c, x, y + 1, '#8a5a34'); px(c, x, y + 2, '#4a2c14'); }
      px(c, x, y, '#dfe5ea'); px(c, x, y - 1, a.chain ? (s % 2 ? '#2b2b2b' : '#9aa0a6') : '#2a1a10');
    }
  }
  for (const i of r.loops) { const p = pts.find(q => q.tile === i); if (p) ring(c, hillX(i), HG - p.z - 16, 16); }
  if (test && test.view === 'hill') drawRun(c, test.run, 'hill', 6);
}
function hillDraw(r, wx, wy) {
  const i = Math.round((wx - HPAD) / T - .5), z = clamp(Math.round(HG - wy), 0, HMAX);
  if (i < 0 || i >= r.path.length) return;
  const from = hillLast ?? i, fz = hillLast == null ? z : r.path[from].h;
  for (let k = Math.min(from, i); k <= Math.max(from, i); k++) if (k >= 3) r.path[k].h = Math.round(from === i ? z : fz + (z - fz) * (k - from) / (i - from));
  hillLast = i; untest(r);
  if (Math.random() < .3) tone(200 + z * 4, .03, 'square', 0, .02);
}
let hillLast = null;

// ================= view, camera, zoom =================
const cv = $('#cv'), g = cv.getContext('2d');
let SW = 0, SH = 0;
let mode = 'title';       // title, build, hills, day, ride
let tool = null, group = null, edit = null, test = null, D = null;
const cur = { x: 19, y: 22, on: false };
const cam = { map: { x: WW / 2, y: WH - 160, z: 2 }, hill: { x: 0, y: 100, z: 3 } };
const C = () => cam[mode === 'hills' ? 'hill' : 'map'];
// what the bar and panel cover, so the camera can show the map's edges from under them
function cover() {
  const p = $('#panel'), r = p.hidden ? null : p.getBoundingClientRect();
  if (!r) return { l: 0, r: 0, t: 56, b: 0 };
  return r.width > SW * .6 ? { l: 0, r: 0, t: 56, b: SH - r.top } : { l: 0, r: SW - r.left, t: 56, b: 0 };
}
function clampCam() {
  const c = C(), [ww, wh] = mode === 'hills' ? [hill ? hill.width : 400, HH] : [WW, WH];
  const k = cover(), vw = (SW - k.l - k.r) / c.z, vh = (SH - k.t - k.b) / c.z;
  // the middle of the part of the screen left free
  const mx = (k.l + (SW - k.r)) / 2, my = (k.t + (SH - k.b)) / 2;
  c.ox = mx - SW / 2; c.oy = my - SH / 2;
  c.x = ww < vw ? ww / 2 : clamp(c.x, vw / 2, ww - vw / 2);
  c.y = wh < vh ? wh / 2 : clamp(c.y, vh / 2, wh - vh / 2);
}
const toWorld = (sx, sy) => { const c = C(); return [c.x + (sx - SW / 2 - (c.ox || 0)) / c.z, c.y + (sy - SH / 2 - (c.oy || 0)) / c.z]; };
function resize() {
  SW = cv.width = innerWidth; SH = cv.height = innerHeight;
  if (!S.zoom) S.zoom = clamp(Math.round(Math.min(SW, SH) / (18 * T)), 1, 4);
  cam.map.z = S.zoom; clampCam();
}
addEventListener('resize', resize);
const zoomer = RDG.zoom({
  steps: [1, 2, 3, 4, 6, 8], buttons: ['#zoomIn', '#zoomOut'], on: cv,
  active: () => mode !== 'title' && mode !== 'ride',
  get: () => C().z,
  set: (z, sx = SW / 2, sy = SH / 2) => { const [wx, wy] = toWorld(sx, sy), c = C(); c.z = Math.max(1, Math.round(z)); if (mode !== 'hills') { S.zoom = c.z; save(); } clampCam(); const [nx, ny] = toWorld(sx, sy); c.x += wx - nx; c.y += wy - ny; clampCam(); },
  onPinch: () => { drag = null; },
});
function camOn(x, y) { const c = cam.map; c.x = x; c.y = y; clampCam(); }

// ================= tools =================
// A tool group shows its kinds in a row under it (Zoo Doom's way).
const GROUPS = [
  { id: 'rides', ic: '🎢', kinds: ['coaster', 'train'] },
  { id: 'path', ic: '🟫', kinds: null },
  { id: 'stands', ic: '🍔', kinds: ['snack', 'drink', 'loo'] },
  { id: 'decor', ic: '🌳', kinds: ['tree', 'flowers', 'bench', 'fountain'] },
  { id: 'helpers', ic: '👷', kinds: null },
  { id: 'doze', ic: '🧹', kinds: null },
];
const KIND_IC = { coaster: '🎢', train: '🚂', snack: '🍔', drink: '🥤', loo: '🚻', tree: '🌳', flowers: '🌷', bench: '🪑', fountain: '⛲' };
const TOOL_SIZE = { snack: 2, drink: 2, loo: 2, coaster: 1, train: 1 };
const costOf = k => k === 'coaster' || k === 'train' ? TUNE.station[k] : k === 'path' ? TUNE.path : k === 'snack' || k === 'drink' ? TUNE.stand : k === 'loo' ? TUNE.loo : TUNE.decor[k] || 0;
function placeOk(k, x, y) {
  if (k === 'path') return inMap(x, y) && owns(x, y) && y < ROAD && !pathAt(x, y) && !(occAt(x, y) && occAt(x, y).o);
  if (k === 'doze') return true;
  if (k === 'coaster' || k === 'train') return [0, 1, 2].every(i => freeFor(x + i, y));
  if (k === 'track') return true;
  return freeFor(x, y, sizeOf(k));
}

function buildPanel() {
  const P = $('#panel'), tools = $('#tools'), kinds = $('#kinds'), acts = $('#acts');
  P.hidden = mode === 'title' || mode === 'ride';
  $('#dayinfo').hidden = mode !== 'day';
  const b = (act, ic, label, opt = {}) => `<button class="tool" type="button" data-tool="${act}" aria-pressed="${!!opt.on}"${opt.dis ? ' disabled' : ''}><span class="ic" aria-hidden="true">${ic}</span>${esc(label)}${opt.cost != null ? `<span class="cost">$${opt.cost}</span>` : ''}</button>`;
  kinds.hidden = true;
  if (mode === 'hills') {
    tools.innerHTML = b('draw', '✏️', t('t.draw'), { on: tool === 'draw' }) + b('loop', '🔁', t('t.loop'), { on: tool === 'loop', cost: TUNE.loop }) + b('flat', '▁', t('t.flat')) + b('look', '✋', t('t.look'), { on: tool === 'look' }) + b('hillTest', test ? '■' : '▶', test ? t('t.stop') : t('t.test')) + b('map', '🗺', t('t.map'));
    acts.innerHTML = '';
  } else if (mode === 'build' && edit) {
    tools.innerHTML = b('track', '🛤', t('t.track'), { on: tool === 'track', cost: TUNE.track[edit.k] }) + b('undo', '↶', t('t.undo')) + (edit.k === 'coaster' ? b('hills', '⛰', t('t.hills')) : '') + b('look', '✋', t('t.look'), { on: tool === 'look' }) + b('mapTest', test ? '■' : '▶', test ? t('t.stop') : t('t.test'));
    acts.innerHTML = `<button class="btn go" type="button" data-tool="editDone">✔ ${t('t.done')}</button>`;
  } else if (mode === 'build') {
    tools.innerHTML = GROUPS.map(gp => b('g:' + gp.id, gp.ic, t('t.' + gp.id), { on: group === gp.id })).join('');
    const gp = GROUPS.find(x => x.id === group);
    if (gp && gp.kinds) { kinds.hidden = false; kinds.innerHTML = gp.kinds.map(k => b('k:' + k, KIND_IC[k], t('t.' + k), { on: tool === k, cost: costOf(k) })).join(''); }
    acts.innerHTML = `<button class="btn go" type="button" data-tool="open">▶ ${t('t.open')}</button>`;
  } else if (mode === 'day') {
    tools.innerHTML = ''; acts.innerHTML = `<button class="btn" type="button" data-tool="closeEarly">⏩ ${t('t.closeEarly')}</button>`;
  }
  $('#zoom').hidden = P.hidden;
  clampCam();
}
function setTool(k) { tool = k; buildPanel(); }
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (!b || b.disabled) return;
  const a = b.dataset.tool; SFX.click();
  if (a.startsWith('g:')) {
    const id = a.slice(2);
    if (id === 'helpers') return helpersCard();
    // Path and Remove are tools themselves; the others open their kinds
    if (id === 'path' || id === 'doze') { const on = tool === id; group = on ? null : id; tool = on ? null : id; }
    else { group = group === id ? null : id; tool = null; }
    return buildPanel();
  }
  if (a.startsWith('k:')) return setTool(tool === a.slice(2) ? null : a.slice(2));
  if (a === 'open') return openGates();
  if (a === 'closeEarly') return askCloseEarly();
  if (a === 'track' || a === 'draw' || a === 'loop' || a === 'look') return setTool(tool === a && a === 'look' ? (mode === 'hills' ? 'draw' : 'track') : a);
  if (a === 'undo') { if (edit.path.length > 3) { const i = edit.path.length - 1; edit.loops = edit.loops.filter(x => x !== i); edit.path.pop(); S.money += TUNE.track[edit.k]; untest(edit); rebuildOcc(); save(); hud(); } return; }
  if (a === 'hills') return goHills(edit);
  if (a === 'map') return leaveHills();
  if (a === 'flat') { edit.path.forEach(p => p.h = 0); S.money += edit.loops.length * TUNE.loop; edit.loops = []; untest(edit); save(); hud(); return; }
  if (a === 'mapTest' || a === 'hillTest') return test ? stopTest() : startTest(edit, mode === 'hills' ? 'hill' : 'top');
  if (a === 'editDone') return doneEditing();
});

// ---------- building ----------
function spend(c) { if (S.money < c) { say(t('say.tooPoor')); SFX.no(); return false; } S.money -= c; hud(); return true; }
function tapBuild(x, y, first) {
  if (!inMap(x, y)) return;
  if (edit && tool === 'track') return layTo(edit, x, y);
  if (!tool) {
    if (!first) return;
    const o = occAt(x, y);
    if (o && o.r) return rideCard(o.r);
    if (o && o.o && sizeOf(o.o.k) === 2) return standCard(o.o);
    const plot = plotAt(x, y); if (plot && !S.land.includes(plot)) return landCard(plot);
    return;
  }
  if (!owns(x, y) && tool !== 'doze') { if (first) { const plot = plotAt(x, y); if (plot) landCard(plot); else say(t('say.notYours')); } return; }
  if (tool === 'path') { if (!placeOk('path', x, y)) return; if (!spend(TUNE.path)) return; setPath(x, y, true); SFX.click(); save(); return; }
  if (tool === 'doze') return doze(x, y, first);
  if (!first) return;
  if (!placeOk(tool, x, y)) { say(t('say.blocked')); SFX.no(); return; }
  if (!spend(costOf(tool))) return;
  SFX.place();
  if (tool === 'coaster' || tool === 'train') { const r = newRide(tool, x, y); save(); startEdit(r); return; }
  S.things.push({ id: newId(), k: tool, x, y, sold: 0 }); rebuildOcc(); save();
}
function doze(x, y, first) {
  if (isGate(x, y)) return;
  const o = occAt(x, y);
  if (o && o.r) { if (first) rideCard(o.r); return; }
  if (o && o.o) { S.things = S.things.filter(t => t !== o.o); S.money += Math.floor(costOf(o.o.k) / 2); rebuildOcc(); SFX.click(); save(); hud(); return; }
  if (pathAt(x, y)) { setPath(x, y, false); SFX.click(); save(); }
}

// ---------- laying track ----------
// From above: drag from the end of the track. A fast drag skips tiles, so it
// walks from the track's end to the finger a tile at a time, the longer way
// first, stopping at anything in the way. A finger on the station joins up.
function layTo(r, tx, ty) {
  if (closedR(r)) return;
  const s0 = r.path[0];
  if (ty === s0.y && tx >= s0.x && tx < s0.x + 3) { tx = s0.x - 1; ty = s0.y; }
  for (let n = 0; n < 60 && !closedR(r); n++) {
    const L = r.path[r.path.length - 1], dx = tx - L.x, dy = ty - L.y;
    if (!dx && !dy) break;
    const s = Math.abs(dx) >= Math.abs(dy) ? { x: L.x + Math.sign(dx), y: L.y } : { x: L.x, y: L.y + Math.sign(dy) };
    const o = occAt(s.x, s.y);
    if (!inMap(s.x, s.y) || !owns(s.x, s.y) || s.y >= ROAD || (o && !(o.r === r && false)) || isGate(s.x, s.y)) break;
    if (S.money < TUNE.track[r.k]) { say(t('say.tooPoor')); SFX.no(); break; }
    S.money -= TUNE.track[r.k];
    r.path.push({ ...s, h: r.k === 'train' ? 0 : L.h }); untest(r); rebuildOcc();
    tone(330 + (r.path.length % 20) * 12, .04, 'square', 0, .03);
    if (closedR(r)) SFX.yay();
  }
  hud(); save();
}
function startEdit(r) { edit = r; group = null; setTool('track'); const p = r.path[r.path.length - 1]; camOn(p.x * T + 8, p.y * T); }
function doneEditing() { stopTest(); edit = null; setTool(null); save(); }
function goHills(r) {
  stopTest(); mode = 'hills'; edit = r; drawHills(r);
  cam.hill.z = clamp(cam.map.z + 1, 2, 6); cam.hill.x = 0; cam.hill.y = HG - 40; setTool('draw'); clampCam();
}
function leaveHills() { stopTest(); mode = 'build'; setTool('track'); clampCam(); }

// ---------- test runs ----------
function startTest(r, view) {
  if (r.path.length < 6) { say(t('test.short')); SFX.no(); return; }
  stopTest(); test = { r, view, run: newRun(r) }; SFX.whistle(); buildPanel();
}
function stopTest() { if (!test) return; test = null; buildPanel(); }
function testStep(dt) {
  const run = test.run;
  stepRun(run, dt);
  if (run.onChain && Math.random() < .1) tone(110, .03, 'square', 0, .02);
  const p = here(run), c = C();
  if (test.view === 'top') { c.x += (p.x - c.x) * .08; c.y += (p.y - p.z * VS - c.y) * .08; } else { c.x += (hillX(p.u) - c.x) * .1; c.y += (HG - p.z - 30 - c.y) * .05; }
  clampCam();
  if (run.fail) {
    SFX.bleh(); say(t(run.fail === 'loop' ? 'test.loop' : 'test.fail')); untest(test.r);
    const r = test.r; setTimeout(() => { if (test && test.r === r) stopTest(); }, 1800); test.run = { ...run, frozen: true }; test.done = true;
  } else if (run.done) {
    const r = test.r;
    if (!closedR(r)) { say(t('test.open')); SFX.no(); untest(r); }
    else { r.tested = true; r.stats = statsOf(r, run); SFX.yay(); say(t('test.pass')); trophiesFrom(r); checkGoals(); save(); }
    test.done = true; setTimeout(() => { if (test && test.r === r) stopTest(); }, 900);
  }
}

// ================= input =================
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (cardOpen() || zoomer.pinching()) return;
  cv.setPointerCapture(e.pointerId); cur.on = false;
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  drag = { sx: e.clientX, sy: e.clientY, moved: false, paint: false, cx: C().x, cy: C().y };
  if (mode === 'hills') {
    if (tool === 'draw' && !test) { hillLast = null; drag.paint = true; hillDraw(edit, wx, wy); }
    else if (tool === 'loop' && !test) { toggleLoop(edit, wx); drag = null; }
    return;
  }
  const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
  if (mode === 'build' && !test && (tool === 'path' || tool === 'doze' || (edit && tool === 'track'))) { drag.paint = true; tapBuild(tx, ty, true); }
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  if (zoomer.pinching()) { drag = null; return; }
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  if (drag.paint) {
    if (mode === 'hills') hillDraw(edit, wx, wy); else tapBuild(Math.floor(wx / T), Math.floor(wy / T), false);
    // painting near the edge slides the view along
    const c = C(), k = cover();
    if (e.clientX > SW - k.r - 50) c.x += 5 / c.z; if (e.clientX < k.l + 50) c.x -= 5 / c.z;
    if (mode !== 'hills') { if (e.clientY > SH - k.b - 50) c.y += 5 / c.z; if (e.clientY < k.t + 40) c.y -= 5 / c.z; }
    clampCam(); return;
  }
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
  if (drag.moved) { const c = C(); c.x = drag.cx - (e.clientX - drag.sx) / c.z; c.y = drag.cy - (e.clientY - drag.sy) / c.z; clampCam(); }
});
cv.addEventListener('pointerup', e => {
  const d = drag; drag = null; hillLast = null;
  if (!d || d.paint || d.moved || cardOpen()) return;
  const [wx, wy] = toWorld(e.clientX, e.clientY), tx = Math.floor(wx / T), ty = Math.floor(wy / T);
  tapAt(tx, ty, wx, wy);
});
function tapAt(tx, ty, wx, wy) {
  if (mode === 'day') return dayTap(wx, wy, tx, ty);
  if (mode === 'build' && !test) tapBuild(tx, ty, true);
}
cv.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); const c = C(); c.x += (e.deltaX || (mode === 'hills' ? e.deltaY : 0)) / c.z; if (mode !== 'hills') c.y += e.deltaY / c.z; clampCam(); }, { passive: false });
function toggleLoop(r, wx) {
  const i = Math.round((wx - HPAD) / T - .5);
  if (i < 4 || i >= r.path.length - 1) { SFX.no(); return; }
  const near = r.loops.find(k => Math.abs(k - i) < 2);
  if (near != null) { r.loops = r.loops.filter(k => k !== near); S.money += TUNE.loop; }
  else { if (!spend(TUNE.loop)) return; r.loops.push(i); }
  untest(r); tone(660, .08); save(); hud();
}
// keys: arrows move the cursor (and the view with it), Space taps there,
// Escape (a controller's B) puts the tool down, H is How to play
addEventListener('keydown', e => {
  if (cardOpen() || mode === 'title' || mode === 'ride') return;
  if (e.target.closest && e.target.closest('input')) return;
  const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (k) {
    e.preventDefault();
    if (mode === 'hills') { const c = C(); c.x += k[0] * 32 / c.z; clampCam(); return; }
    cur.on = true; cur.x = clamp(cur.x + k[0], 0, W - 1); cur.y = clamp(cur.y + k[1], 0, ROAD - 1);
    if (drag === null && (tool === 'path' || (edit && tool === 'track')) && e.shiftKey) tapBuild(cur.x, cur.y, false);
    const c = C(), cx = cur.x * T + 8, cy = cur.y * T + 8, k2 = cover(), vw = (SW - k2.r) / c.z / 2 - 24, vh = (SH - k2.t - k2.b) / c.z / 2 - 24;
    if (Math.abs(cx - c.x) > vw) c.x += cx - c.x - Math.sign(cx - c.x) * vw; if (Math.abs(cy - c.y) > vh) c.y += cy - c.y - Math.sign(cy - c.y) * vh; clampCam();
    return;
  }
  if (e.key === ' ' || e.key === 'Enter') {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement !== cv) return;
    e.preventDefault(); cur.on = true; tapAt(cur.x, cur.y, cur.x * T + 8, cur.y * T + 8);
  } else if (e.key === 'Escape' || e.key === 'x') {
    if (mode === 'hills') leaveHills(); else if (edit) doneEditing(); else if (tool || group) { group = null; setTool(null); }
  } else if (e.key === 'h' || e.key === 'H') openBook('help');
  else if ((e.key === 'g' || e.key === 'G') && mode === 'build' && !edit) openGates();
});

// ---------- the bar ----------
function hud() {
  const on = mode !== 'title';
  $('#moneyPill').hidden = !on; $('#moneyPill').textContent = '💰 $' + S.money;
  $('#dayPill').hidden = !on; $('#dayPill').textContent = `☀ ${S.day} · 🏠 ${Math.max(0, S.rent.next - S.day)}`;
  $('#dayPill').setAttribute('aria-label', `${t('day')} ${S.day}`);
  $('#starPill').hidden = !on; $('#starPill').textContent = '⭐ ' + (S.stars || '–'); $('#starPill').setAttribute('aria-label', t('stars'));
  $('#goalBtn').hidden = !on; $('#goalBtn').textContent = '🎯'; $('#goalBtn').setAttribute('aria-label', t('goals'));
  $('#trophyBtn').hidden = !on; $('#trophyBtn').textContent = '🏆'; $('#trophyBtn').setAttribute('aria-label', t('trophies'));
  $('#helpBtn').hidden = !on; $('#helpBtn').setAttribute('aria-label', t('help'));
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕'; $('#soundBtn').setAttribute('aria-label', t('sound'));
}
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });
let msgT = 0;
function say(s, ms = 2600) { if (!s) return; const m = $('#msg'); m.textContent = s; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, ms); }

// ================= cards =================
let cardBack = null;
const CARD = RDG.card({ onClose() { cv.focus({ preventScroll: true }); if (cardBack) { const f = cardBack; cardBack = null; f(); } } });
function openCard(html, focus, keep, escTo) { CARD.open(html, { focus, keep, esc: escTo }); }
function closeCard() { CARD.close(); }
const cardOpen = () => CARD.isOpen() || RDG.menuOpen();
const ACT = {};   // the card's buttons, by data-act, filled in here and in chaos.js
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (f) { SFX.click(); f(b.dataset, b); }
});
ACT.close = () => closeCard();

function rideCard(r, keep) {
  const st = r.stats, door = rideDoor(r);
  const stats = st ? `<p class="stats"><span>⚡ ${st.top}</span><span>📏 ${st.len}</span><span>⛰ ${st.tall}</span>${st.loops ? `<span>🔁 ${st.loops}</span>` : ''}<span>${'🔥'.repeat(Math.ceil(st.thrill / 2))}</span></p>` : `<p class="big">🚧 ${t('ride.closed')}</p>`;
  const engs = r.k === 'train' ? `<h3>${t('ride.engine')}</h3><div class="grid">${ENGINES.map(k => `<button class="pick" type="button" data-act="eng" data-id="${r.id}" data-e="${k}" aria-pressed="${r.eng === k}"><img src="${hisPic(k)}" alt="">${esc(k === 'bigboy' ? 'BIG BOY' : k.replace('ad9', 'AD 9 ').replace('p680', '680p').replace('farmer', 'Farmer'))}</button>`).join('')}</div>` : '';
  openCard(`<h2 id="cardTitle">${r.k === 'train' ? '🚂' : '🎢'} ${esc(rideName(r))}</h2>${stats}
    ${door ? '' : `<p>🚶 ${t('ride.noDoor')} ⬇</p>`}
    <div class="price"><span>🎟</span><button class="btn" type="button" data-act="price" data-id="${r.id}" data-d="-1" aria-label="Less">−</button><span>$${r.price}</span><button class="btn" type="button" data-act="price" data-id="${r.id}" data-d="1" aria-label="More">+</button></div>
    ${engs}
    <div class="row"><button class="btn" type="button" data-act="rideOff" data-id="${r.id}">🧹 ${t('ride.remove')}</button>${mode === 'build' ? `<button class="btn" type="button" data-act="rideEdit" data-id="${r.id}">🛤 ${t('ride.edit')}</button>` : ''}${r.tested ? `<button class="btn" type="button" data-act="rideMe" data-id="${r.id}">🎢 ${t('ride.ridebtn')}</button>` : ''}${mode === 'build' ? `<button class="btn go" type="button" data-act="rideTest" data-id="${r.id}">▶ ${t('ride.test')}</button>` : `<button class="btn go" type="button" data-act="close">${t('close')}</button>`}</div>`, r.tested ? '[data-act=close],[data-act=rideMe]' : '.go', keep, 'close');
}
function hisPic(k) {
  if (PIC['his' + k]) return PIC['his' + k];
  const im = hisImg(HIS[k][0]); if (!im) return picSrc('engine', ENGINE, ENGC);
  const c = document.createElement('canvas'); c.width = HIS[k][0][1] * 2; c.height = HIS[k][0][2] * 2; const g2 = c.getContext('2d'); g2.imageSmoothingEnabled = false; g2.drawImage(im, 0, 0, c.width, c.height);
  return PIC['his' + k] = c.toDataURL();
}
const rideById = id => S.rides.find(r => r.id === +id);
ACT.price = d => { const r = rideById(d.id); r.price = clamp(r.price + +d.d, 0, 9); save(); rideCard(r, true); };
ACT.eng = d => { const r = rideById(d.id); r.eng = d.e; save(); rideCard(r, true); };
ACT.rideEdit = d => { closeCard(); startEdit(rideById(d.id)); };
ACT.rideTest = d => { const r = rideById(d.id); closeCard(); startEdit(r); startTest(r, 'top'); };
ACT.rideMe = d => { closeCard(); startRide(rideById(d.id)); };
ACT.rideOff = d => {
  const r = rideById(d.id);
  openCard(`<h2 id="cardTitle">🧹 ${esc(rideName(r))}</h2><p>${t('ride.removeAsk')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('ride.keep')}</button><button class="btn go" type="button" data-act="rideGone" data-id="${r.id}">${t('ride.yes')}</button></div>`, '[data-act=close]', false, 'close');
};
ACT.rideGone = d => {
  const r = rideById(d.id), back = Math.floor((TUNE.station[r.k] + (r.path.length - 3) * TUNE.track[r.k] + r.loops.length * TUNE.loop) / 2);
  S.rides = S.rides.filter(x => x !== r); S.money += back; if (edit === r) edit = null; if (D) delete D.ops[r.id];
  rebuildOcc(); save(); hud(); closeCard(); buildPanel(); SFX.coin();
};
function standCard(o) {
  openCard(`<h2 id="cardTitle">${KIND_IC[o.k]} ${t('stand.' + o.k)}</h2><p class="big">${o.k === 'loo' ? '🚻' : '💰 ' + t('stand.sold', { n: o.sold || 0 })}</p><div class="row"><button class="btn" type="button" data-act="standOff" data-id="${o.id}">🧹 ${t('stand.remove')}</button><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, '.go', false, 'close');
}
ACT.standOff = d => { const o = S.things.find(x => x.id === +d.id); if (mode === 'day') return; S.things = S.things.filter(x => x !== o); S.money += Math.floor(costOf(o.k) / 2); rebuildOcc(); save(); hud(); closeCard(); };
function landCard(k) {
  const L = LAND[k];
  openCard(`<h2 id="cardTitle">🗺 ${t('land.title')}</h2><p class="big">${L.w} × ${L.h}</p><div class="row"><button class="btn" type="button" data-act="close">${t('land.keep')}</button><button class="btn go" type="button" data-act="buyLand" data-k="${k}"${S.money < L.cost ? ' disabled' : ''}>${t('land.buy', { c: L.cost })}</button></div>`, '.go', false, 'close');
}
ACT.buyLand = d => { const L = LAND[d.k]; if (!spend(L.cost)) return; S.land.push(d.k); groundDirty = true; SFX.yay(); save(); closeCard(); checkGoals(); };

// ================= the day =================
// Open the gates: visitors walk in off the road, ride, eat, drink, need the
// restroom, and leave saying how they liked it. The clock stops while a card
// is up (a mishap, a ride's card).
function openGates() {
  if (!S.rides.length) { say(t('say.noRide')); SFX.no(); return; }
  if (!S.rides.some(r => r.tested)) { say(t('say.testFirst')); SFX.no(); return; }
  stopTest(); edit = null; group = null; tool = null;
  const open = S.rides.filter(r => r.tested && rideDoor(r)).length;
  let n = 6 + open * 5 + S.things.filter(o => o.k !== 'tree' && o.k !== 'flowers').length + (S.stars || 2) * 2;
  n = Math.round(n * (S.stars && S.stars < S.rival.stars ? .75 : 1.1));
  D = { t: 0, vis: [], crew: [], ops: {}, puke: [], taps: [], fx: {}, mish: [], toCome: clamp(n, 6, 70), spawned: 0, income: 0, happy: 0, sick: 0, grumpy: 0, laughs: 0, sold: 0, left: [], gatorsRiding: 0, rivalGone: 0 };
  for (const r of S.rides) if (r.tested) D.ops[r.id] = { r, queue: [], riders: [], t: 0, run: null };
  planMishaps(); spawnCrew();
  mode = 'day'; buildPanel(); hud(); SFX.whistle();
}
function walkable(x, y) { return inMap(x, y) && (pathAt(x, y) || y === ROAD); }
// shortest walk over the paths and the road, breadth first
function bfs(sx, sy) {
  const dist = new Int16Array(W * H).fill(-1), prev = new Int16Array(W * H).fill(-1), q = [sy * W + sx];
  dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = i / W | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy, j = Y * W + X;
      if (!walkable(X, Y) || dist[j] >= 0) continue;
      dist[j] = dist[i] + 1; prev[j] = i; q.push(j);
    }
  }
  return { dist, prev };
}
function routeTo(b, tx, ty) { const out = []; let i = ty * W + tx; if (b.dist[i] < 0) return null; while (b.dist[i] > 0) { out.push({ x: i % W, y: i / W | 0 }); i = b.prev[i]; } return out.reverse(); }
const doorsOf = o => { const s = sizeOf(o.k), out = []; for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) { if ((i === -1 || i === s) === (j === -1 || j === s)) continue; if (pathAt(o.x + i, o.y + j)) out.push({ x: o.x + i, y: o.y + j }); } return out; };
let vid = 1;
function spawnVisitor() {
  const left = Math.random() < .5, v = { id: vid++, x: left ? -8 : WW + 8, y: ROAD * T + 8, tx: 0, ty: 0, route: [], col: pick(VCOL), dir: left ? 1 : -1, state: 'arrive', hunger: Math.random() * 40, thirst: Math.random() * 40, need: Math.random() * 40, mood: 6, brave: 2 + Math.random() * 8, rode: new Set(), acts: 0, word: '', wordT: 0, cheer: 0, want: null };
  // some go across the road to the other park instead
  const rivalPull = S.stars && S.stars < S.rival.stars ? .35 : .12;
  if (Math.random() < rivalPull) { v.state = 'rival'; v.route = [{ x: RIVAL.x + 2, y: ROAD + 1 }]; D.rivalGone++; }
  else v.route = routeTo(bfs(left ? 0 : W - 1, ROAD), GATE[Math.random() < .5 ? 0 : 1].x, GATE[0].y) || [];
  v.tile = { x: left ? 0 : W - 1, y: ROAD };
  D.vis.push(v); D.spawned++;
}
function word(v, s, c, secs = 1.6) { v.word = s; v.wordC = c; v.wordT = secs; }
// what a visitor goes for next: the restroom, food, a drink, a ride they
// haven't been on, a wander, or home
function nextGoal(v) {
  const b = bfs(v.tile.x, v.tile.y);
  const best = cands => { let bestC = null, bd = 1e9; for (const c of cands) { const d = b.dist[c.y * W + c.x]; if (d >= 0 && d < bd) { bd = d; bestC = c; } } return bestC; };
  const standsOf = k => S.things.filter(o => o.k === k && !(k === 'snack' && D.fx.volcano === o.id && !D.fx.lavaCakes));
  const goStand = k => { const list = []; for (const o of standsOf(k)) for (const d of doorsOf(o)) list.push({ ...d, o }); const c = best(list); if (!c) return false; v.route = routeTo(b, c.x, c.y); v.goal = { k, o: c.o }; v.want = k; return true; };
  v.want = null;
  if (D.t > TUNE.dayLen * .92 || v.acts > 7 || v.mood < 1.5) return goHome(v, b);
  if (v.need > 70) { if (goStand('loo')) return; v.state = 'dance'; v.danceT = 3; v.dance = true; word(v, '!!', '#e83a3a'); v.mood -= 3; D.grumpy++; return; }
  if (v.hunger > 70) { if (goStand('snack')) return; v.hunger = 40; v.mood -= 1; word(v, 'GRR', '#c8372d'); }
  if (v.thirst > 70) { if (goStand('drink')) return; v.thirst = 40; v.mood -= 1; word(v, 'GRR', '#c8372d'); }
  const rides = Object.values(D.ops).filter(op => !v.rode.has(op.r.id) && rideDoor(op.r) && D.fx.broken !== op.r.id && op.queue.length < 12);
  const doors = rides.map(op => ({ ...rideDoor(op.r), op }));
  const c = best(doors);
  if (c) { v.route = routeTo(b, c.x, c.y); v.goal = { k: 'ride', op: c.op }; return; }
  // wander a little, then home
  if (v.acts > 3 && Math.random() < .5) return goHome(v, b);
  const tiles = []; for (let y = 0; y < ROAD; y++) for (let x = 0; x < W; x++) if (pathAt(x, y) && b.dist[y * W + x] > 0) tiles.push({ x, y });
  const tgt = tiles.length ? pick(tiles) : null;
  if (tgt) { v.route = routeTo(b, tgt.x, tgt.y); v.goal = { k: 'wander' }; v.acts += .5; } else goHome(v, b);
}
function goHome(v, b) { const ex = v.x < WW / 2 ? 0 : W - 1; v.route = routeTo(b, ex, ROAD) || []; v.goal = { k: 'home' }; v.state = 'walk'; }
function stepVisitor(v, dt) {
  v.hunger += TUNE.hunger * dt; v.thirst += TUNE.thirst * dt * (D.fx.hot ? 2 : 1); v.need += TUNE.need * dt;
  if (v.wordT > 0) v.wordT -= dt; if (v.cheer > 0) v.cheer -= dt;
  if (v.state === 'queue') {
    v.waited = (v.waited || 0) + dt;
    if (v.waited > 18 && !clownNear(v)) { v.mood -= .25 * dt; if (Math.random() < dt * .2) word(v, '...', '#5d4a55'); }
    if (v.waited > 40 || D.fx.broken === v.goal.op.r.id && v.waited > 8) { v.goal.op.queue = v.goal.op.queue.filter(x => x !== v); v.mood -= 1; word(v, 'GRR', '#c8372d'); v.state = 'walk'; nextGoal(v); }
    return;
  }
  if (v.state === 'ride' || v.state === 'gone') return;
  if (v.state === 'loo' || v.state === 'buy') { v.busy -= dt; if (v.busy <= 0) { v.state = 'walk'; nextGoal(v); } return; }
  if (v.state === 'dance') { v.danceT -= dt; if (v.danceT <= 0) { v.dance = false; v.need = 0; goHome(v, bfs(v.tile.x, v.tile.y)); } return; }
  // walking along the route, a tile centre at a time
  const nx = v.route[0];
  v.moving = !!nx;
  if (!nx) return arrive(v);
  const tx = nx.x * T + 8, ty = nx.y * T + 12, dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy), sp = TUNE.walk * (v.state === 'rival' ? 1.2 : 1) * dt;
  if (Math.abs(dx) > .5) v.dir = Math.sign(dx);
  if (d <= sp) { v.x = tx; v.y = ty; v.tile = nx; v.route.shift(); stepOnPuke(v); }
  else { v.x += dx / d * sp; v.y += dy / d * sp; }
}
function stepOnPuke(v) {
  const p = D.puke.find(p => Math.abs(p.x - v.x) < 6 && Math.abs(p.y - v.y) < 6);
  if (p && !v.sawPuke) { v.sawPuke = true; v.mood -= .8; word(v, 'EW', '#4f8a3a'); }
}
function arrive(v) {
  if (v.state === 'arrive') {
    // through the gate: pay, unless the ticket booth is asleep
    if (!D.fx.sleepy && !D.fx.free) { S.money += TUNE.gate; D.income += TUNE.gate; }
    v.state = 'walk'; return nextGoal(v);
  }
  if (v.state === 'rival') { v.state = 'gone'; v.gone = true; return; }
  const gl = v.goal || { k: 'wander' };
  if (gl.k === 'home') { v.state = 'gone'; v.gone = true; D.left.push(v.mood); return; }
  if (gl.k === 'ride') { v.state = 'queue'; v.waited = 0; gl.op.queue.push(v); placeInQueue(gl.op); return; }
  if (gl.k === 'loo') { v.state = 'loo'; v.busy = 2; v.need = 0; v.want = null; v.acts++; v.mood += .5; return; }
  if (gl.k === 'snack' || gl.k === 'drink') {
    const price = TUNE.item * (D.fx.lavaCakes && D.fx.volcano === gl.o.id ? 2 : 1);
    v[gl.k === 'snack' ? 'hunger' : 'thirst'] = 0; v.state = 'buy'; v.busy = 1.2; v.want = null; v.acts++;
    if (!D.fx.freeSnacks) { S.money += price; D.income += price; }
    gl.o.sold = (gl.o.sold || 0) + 1; D.sold++; v.mood += .8;
    if (D.fx.lavaCakes && D.fx.volcano === gl.o.id) { word(v, 'HOT!', '#e8502a'); D.laughs++; v.mood += .5; }
    return;
  }
  // a wander: pretty things nearby cheer people up a little
  v.acts += .5;
  const pretty = S.things.filter(o => ['tree', 'flowers', 'fountain', 'bench'].includes(o.k) && Math.abs(o.x - v.tile.x) < 3 && Math.abs(o.y - v.tile.y) < 3).length;
  if (pretty) { v.mood += .3 * Math.min(pretty, 3); if (pretty > 1 && Math.random() < .4) word(v, 'OOH', '#3b5fa8'); }
  v.state = 'walk'; nextGoal(v);
}
function placeInQueue(op) {
  const d = rideDoor(op.r); if (!d) return;
  op.queue.forEach((v, i) => { v.x = d.x * T + 3 + (i % 4) * 3.5; v.y = d.y * T + 6 + Math.floor(i / 4) * 4; v.moving = false; });
}
const cap = r => TUNE.cap[r.k];
// a ride's day: load riders from the queue, run, unload with a reaction
function stepOp(op, dt) {
  const r = op.r;
  if (D.fx.broken === r.id) return;
  if (!op.run) {
    op.t += dt;
    if (op.t > .6 && op.riders.length < cap(r) && op.queue.length) {
      const v = op.queue.shift(); op.riders.push(v); v.state = 'ride';
      if (!D.fx.free) { S.money += r.price; D.income += r.price; }
      placeInQueue(op);
    }
    if ((op.t > 2.5 && op.riders.length) || (r.k === 'train' && op.t > 4)) { op.run = newRun(r); op.t = 0; if (r.k === 'train') (D.fx.polka ? SFX.polka : SFX.whistle)(); }
    return;
  }
  stepRun(op.run, dt);
  if (op.run.fail || op.run.done) {
    const st = r.stats || { thrill: 3 }, sickNow = [];
    for (const v of op.riders) {
      v.state = 'walk'; v.rode.add(r.id); v.acts++;
      const d = rideDoor(r) || { x: r.path[1].x, y: r.path[1].y + 1 };
      v.x = d.x * T + 8; v.y = d.y * T + 12; v.tile = d;
      let thrill = st.thrill + (D.fx.flip === r.id ? 3 : 0) + (v.need > 60 ? 1 : 0);
      if (r.k === 'train') { v.mood += 2; v.cheer = 1.2; word(v, 'CHOO', '#2f7d4f'); D.happy++; }
      else if (thrill > v.brave + 3 || op.run.fail) { v.mood -= 2; sickNow.push(v); word(v, 'BLEH', '#4f8a3a', 2.4); D.sick++; if (Math.random() < .5 && D.puke.length < 30) D.puke.push({ x: v.x + (Math.random() * 10 - 5), y: v.y + 3 }); }
      else if (thrill >= v.brave - 3) { v.mood += 3; v.cheer = 1.5; word(v, 'WOW', '#c8372d'); D.happy++; }
      else { v.mood += .8; word(v, 'OK', '#5d4a55'); }
      // the funny ones: a laugh on top
      if (D.fx.bath === r.id || D.fx.goat === r.id || D.fx.polka && r.k === 'train' || D.fx.gators === r.id || D.fx.flip === r.id) { v.mood += 1.5; D.laughs++; if (Math.random() < .6) word(v, 'HAHA', '#c8372d'); }
      nextGoal(v);
    }
    if (sickNow.length) SFX.bleh();
    sillyCounts(r, op.riders.length, sickNow.length);
    op.riders = []; op.run = null; op.t = 0;
  }
}
const clownNear = v => D.crew.some(c => c.job === 'clown' && Math.abs(c.x - v.x) < 40 && Math.abs(c.y - v.y) < 40);
function stepDay(dt) {
  D.t += dt;
  // visitors come over the first two thirds of the day
  const want = Math.min(D.toCome, Math.floor(D.toCome * clamp(D.t / (TUNE.dayLen * .65), 0, 1)) + 1);
  while (D.spawned < want) spawnVisitor();
  for (const v of D.vis) stepVisitor(v, dt);
  for (const id in D.ops) stepOp(D.ops[id], dt);
  stepCrew(dt); stepMishaps(dt);
  D.vis = D.vis.filter(v => !v.gone);
  const fill = clamp(D.t / TUNE.dayLen * 100, 0, 100);
  $('#clockFill').style.width = fill + '%'; $('#clock').setAttribute('aria-valuenow', Math.round(fill));
  const inPark = D.vis.filter(v => !v.gone && v.state !== 'rival').length;
  $('#tally').innerHTML = `<span>🧍 ${inPark}</span><span>💰 +${D.income}</span><span>😄 ${D.happy}</span><span>🤢 ${D.sick}</span>`;
  if (D.t >= TUNE.dayLen) endDay();
  hud();
}
function askCloseEarly() {
  openCard(`<h2 id="cardTitle">⏩</h2><p class="big">${t('closeEarlyAsk')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('keep')}</button><button class="btn go" type="button" data-act="closeNow">${t('yes')}</button></div>`, '[data-act=close]', false, 'close');
}
ACT.closeNow = () => { closeCard(); endDay(); };
function endDay() {
  // everyone still here says how they liked it, then the stars
  const moods = [...D.left, ...D.vis.filter(v => !v.gone && v.state !== 'rival').map(v => v.mood)];
  const avg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0;
  const stars = moods.length ? clamp(Math.round(avg / 2), 1, 5) : 1;
  const wages = S.staff.reduce((a, s) => a + TUNE.wage[s.job], 0);
  S.money -= wages; S.stars = stars;
  const day = { n: moods.length, stars, happy: D.happy, sick: D.sick, grumpy: D.grumpy, laughs: D.laughs, income: D.income, wages, sold: D.sold, rivalGone: D.rivalGone };
  S.lastDay = day;
  bestOf('visitors', day.n); bestOf('laughs', day.laughs);
  const rivalWas = S.rival.stars;
  S.rival.stars = clamp(S.rival.stars + (Math.random() < .3 ? .5 : 0), 1, 4.5);   // half a star now and then: about one every three days
  mode = 'dayEnd'; D = null; buildPanel(); hud(); save();
  checkGoals(day);
  const v = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);
  openCard(`<h2 id="cardTitle">${t('day.end', { d: S.day })}</h2><p class="stars" aria-label="${stars} of 5">${v}</p>
    <p class="stats"><span title="${t('day.visitors')}">🧍 ${day.n}</span><span title="${t('day.happy')}">😄 ${day.happy}</span><span title="${t('day.sick')}">🤢 ${day.sick}</span><span title="${t('day.grumpy')}">😣 ${day.grumpy}</span>${day.laughs ? `<span>😂 ${day.laughs}</span>` : ''}</p>
    <p class="stats"><span>💰 +$${day.income}</span>${wages ? `<span>👷 −$${wages}</span>` : ''}</p>
    <div class="vs"><div>🎢 ${t('title')}<br>${'⭐'.repeat(stars)}</div><div>☁ ${t('day.rival')}<br>${'⭐'.repeat(Math.floor(rivalWas))}${rivalWas % 1 ? '½' : ''}${day.rivalGone ? `<br><small>🧍 ${day.rivalGone}</small>` : ''}</div></div>
    <div class="row"><button class="btn go" type="button" data-act="nextDay">☀ ${t('day.next')}</button></div>`, '.go', false, false);
  SFX.yay();
}
ACT.nextDay = () => { S.day++; save(); if (S.day >= S.rent.next) return rentCard(); morning(); };
function morning() { closeCard(); mode = 'build'; for (const o of S.things) o.sold = 0; buildPanel(); hud(); save(); }

// ================= Pick a file, the start =================
function fileSum(d) { return d.day ? t('fileSum', { d: d.day, s: d.stars || '–' }) : t('fileNew'); }
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  Object.assign(S, DEF(), DEV, store.load(n));
  for (const r of S.rides) { r._pts = null; }
  D = null; tool = null; edit = null; test = null; groundDirty = true; rebuildOcc();
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
// The game opens on the kit's title screen (23 Dec): what the game is, How
// to play and Play, then Pick a file. The intro and How to play used to sit
// on top of Pick a file.
function titleScreen() {
  mode = 'title'; hud(); buildPanel(); D = null;
  RDG.title(CARD, { name: t('title'), text: t('titleText'), onPlay: titleCard, onHowto: () => openBook('title'), labels: { play: t('play'), howto: t('book.open'), home: t('allGames') } });
}
function titleCard() {
  mode = 'title'; hud(); buildPanel(); D = null;
  openCard(`<h2 id="cardTitle">🎢 ${t('title')}</h2><img class="bigpic" src="${titlePic()}" alt=""><h3>${t('pickFile')}</h3><div id="who"></div><div class="row"><button class="btn" type="button" data-act="toTitle">${t('back')}</button></div>`, '#who button', false, 'toTitle');
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => { useFile(n, m); startBuild(); } });
}
ACT.toTitle = () => titleScreen();
$('#whoBtn').addEventListener('click', () => { if (mode === 'day') return; titleCard(); });
function titlePic() {
  if (PIC.title) return PIC.title;
  const c = document.createElement('canvas'); c.width = 72; c.height = 44; const g2 = c.getContext('2d');
  g2.fillStyle = '#7cc4f0'; g2.fillRect(0, 0, 72, 44); g2.fillStyle = '#5d9c4a'; g2.fillRect(0, 36, 72, 8);
  for (let x = 0; x < 72; x++) { const y = 36 - Math.max(0, Math.sin((x - 6) / 64 * Math.PI) * 30); g2.fillStyle = '#dfe5ea'; g2.fillRect(x, y, 1, 1); if (x % 6 === 0) { g2.fillStyle = '#6b4424'; g2.fillRect(x, y + 1, 1, 36 - y); } }
  g2.save(); g2.translate(46, 12); g2.rotate(.5); g2.drawImage(sprite(CAR_UP, CARC), -6, -8); g2.restore();
  const big = document.createElement('canvas'); big.width = 288; big.height = 176; const g3 = big.getContext('2d'); g3.imageSmoothingEnabled = false; g3.drawImage(c, 0, 0, 288, 176);
  return PIC.title = big.toDataURL();
}
function startBuild() {
  closeCard(); mode = 'build'; group = null; tool = null; edit = null;
  resize(); camOn(WW / 2, (GATE[0].y - 5) * T);
  buildPanel(); hud();
  if (!S.seenWelcome) { S.seenWelcome = true; save(); welcomeCard(); }
}
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('welcome.title')}</h2><img class="bigpic" src="${titlePic()}" alt=""><p class="big">${t('welcome.text')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('start')}</button><button class="btn go" type="button" data-act="welcomeBook">${t('book.open')}</button></div>`, '.go', false, 'close');
}
$('#helpBtn').addEventListener('click', () => openBook('help'));

// ================= the frame =================
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  try {
    const paused = cardOpen() || document.hidden;
    if (!paused) {
      if (test && !test.done) testStep(dt);
      if (mode === 'day' && D) stepDay(dt);
    }
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#1d2a1f'; g.fillRect(0, 0, SW, SH);
    if (mode === 'ride') return;
    let src;
    if (mode === 'hills' && edit) { drawHills(edit); src = hill; } else { drawWorld(now); src = world; }
    const c = C();
    g.drawImage(src, Math.round(SW / 2 + (c.ox || 0) - c.x * c.z), Math.round(SH / 2 + (c.oy || 0) - c.y * c.z), src.width * c.z, src.height * c.z);
    if (mode === 'hills' && edit) miniMap(edit);
    else if (edit && mode === 'build') hillStrip(edit);
  } catch (e) { console.error(e); }
}
// in Hills, a little map of the park with the ride on it, and where the train is
function miniMap(r) {
  const s = Math.max(1, Math.min(4, Math.floor(Math.min(SW * .22 / W, SH * .25 / H)))), k = cover(), ox = 10, oy = k.t + 6;
  g.fillStyle = 'rgba(30,10,20,.8)'; g.fillRect(ox - 3, oy - 3, W * s + 6, ROAD * s + 6);
  g.fillStyle = '#5d9c4a'; g.fillRect(ox, oy, W * s, ROAD * s);
  r.path.forEach((p, i) => { g.fillStyle = i < 3 ? '#c8372d' : '#dfe5ea'; g.fillRect(ox + p.x * s, oy + p.y * s, s, s); });
  if (test) { const p = r.path[clamp(Math.round(here(test.run).u), 0, r.path.length - 1)]; g.fillStyle = '#f2c14e'; g.fillRect(ox + p.x * s - 1, oy + p.y * s - 1, s + 2, s + 2); }
}
// on the map while laying track, the ride's hills small along the bottom
function hillStrip(r) {
  if (r.k !== 'coaster' || r.path.length < 5) return;
  const n = r.path.length, k = cover(), sw = Math.min((SW - k.r) * .5, n * 6), sh = 32, ox = ((SW - k.r) - sw) / 2, oy = SH - k.b - sh - 14;
  g.fillStyle = 'rgba(30,10,20,.8)'; g.fillRect(ox - 5, oy - 5, sw + 10, sh + 10);
  g.fillStyle = '#7cc4f0'; g.fillRect(ox, oy, sw, sh); g.fillStyle = '#5d9c4a'; g.fillRect(ox, oy + sh - 3, sw, 3);
  g.fillStyle = '#2a1a10'; r.path.forEach((p, i) => g.fillRect(ox + i / n * sw, oy + sh - 4 - p.h / HMAX * (sh - 6), Math.max(2, Math.ceil(sw / n)), 2));
}
