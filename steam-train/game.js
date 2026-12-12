// Steam Line (working title), Trello #67, Randi's idea (12 Dec): lay track
// across the land and through it, pick which steam engines run, organize the
// cargo, and link up with a port where trains meet ships.
//
// Randi's answers before version 1 (12 Dec): it's for both her and the kid
// testers; Orders and Free build are both there, picked for each file; trains
// run on their own and you can also hop in and drive one; and it's 8-bit and
// seen from above, the way Tugboat Deliveries is.
//
// Version 1, foundation first: one map of 40 x 24 tiles of 16 px, drawn like
// Tugboat and Zoo Doom (painted ground through RDG.tile, sprites from rows of
// letters through RDG.sprite, smoothing off). The screen is Zoo Doom's: the
// map fills the window, the bar and the tool panel float over it, a drag
// looks around, and + and − zoom.
//
// How track works: a tile of track joins some of its four sides. Two sides is
// a straight or a curve, one is the end of the line (a buffer stop), four is a
// crossing (trains go straight over), and three is a switch: a tap changes
// which way it sends trains. Track over hills is a tunnel and over the river
// a bridge, and both cost more. Nothing has to be set up as a route: a train
// follows the track, takes each switch the way it's set, stops at any place
// it passes, and turns back at the end of the line. So a line is just track
// with two places on it, and switches are how one train serves more.
//
// Places make one kind of cargo and want some others. A train's cars each
// carry one kind; at a place it unloads what the place wants and loads what
// it makes. The port's crates come in on a ship (with a tugboat drawn from
// Tugboat Deliveries), and the ship takes away the coal and logs trains bring.
//
// Every number is ours, in TUNE, COST and ENGINES. Every string is in STR.

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Words ----------
const STR = {
  title: 'Steam Line',
  intro: 'Lay track over hills and rivers, pick your steam engines, and carry cargo between the towns, the farm, the mine and the port.',
  pickFile: 'Pick a file', close: 'Close', back: 'Back',
  fileSum: '{s} stars · {c} coins', fileFree: 'Free build', fileNew: 'A new line',
  modeT: 'How do you want to play?',
  modes: {
    orders: ['Orders', 'Towns and the port ask for cargo. Deliver it to earn coins for more track and trains.'],
    free: ['Free build', 'Build anything you like. Track and trains are free.'],
  },
  book: {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How to play', start: 'Start playing',
    welcomeT: 'All aboard', welcome: 'Want a quick look at how it works first? It\'s {n} short pages, and How to play is in the ? help any time.',
    track: ['Lay track', 'Pick Track, then drag across the land from one place to another.'],
    trains: ['Trains', 'Put a train on the track. It runs by itself and turns back at the end.'],
    cargo: ['Cargo', 'Places make cargo. A train takes it to a place that wants it.'],
    land: ['Hills and rivers', 'Track goes through a hill in a tunnel and over the river on a bridge. They cost more.'],
    switch: ['Switches', 'Where tracks meet, tap the switch to change the way trains go.'],
    port: ['The port', 'Ships bring crates to the port and take coal and logs away.'],
    drive: ['Drive', 'Tap a train, then Drive it. Go faster or slower, and pick the way at switches.'],
  },
  tools: { look: 'Look', track: 'Track', up: 'Take up', trains: 'Trains' },
  toolSay: {
    look: 'Tap a train, a switch or a place. Drag to look around.',
    track: 'Drag across the land to lay track.',
    up: 'Drag over track to take it up.',
  },
  coins: '{c} coins', stars: '★ {s}',
  ordersT: 'Orders', order: '{p}: {k}', orderLine: '{p} wants {n} {k}',
  orderDone: '{p} got all its {k}! +{b} coins and a star.',
  places: { mine: 'Mine', lumber: 'Lumber camp', farm: 'Farm', oak: 'Oakville', bay: 'Bayside', port: 'Port' },
  signs: { mine: 'MINE', lumber: 'LUMBER CAMP', farm: 'FARM', oak: 'OAKVILLE', bay: 'BAYSIDE', port: 'PORT' },
  cargo: { coal: 'coal', logs: 'logs', grain: 'grain', goods: 'crates', people: 'people' },
  cargoCap: { coal: 'Coal', logs: 'Logs', grain: 'Grain', goods: 'Crates', people: 'People' },
  makes: 'Makes', wants: 'Wants', waiting: '{n} waiting', nothing: 'Nothing',
  portNote: 'Ships bring the crates. Coal and logs go out on the next ship.',
  townNote: 'People ride to the other town.',
  engines: {
    tank: ['Tank engine', 'Small and cheap.'],
    mogul: ['Big Mogul', 'Slow, but pulls the most cars.'],
    express: ['Express', 'The fastest engine on the line.'],
  },
  speed: 'Speed', pulls: 'Pulls', pullsN: '{n} cars', cost: '{c} coins', free: 'Free',
  shopT: 'Pick an engine', shopNote: 'Then tap a track to put it on.',
  carsT: 'Cars', carsNote: 'Tap a car to change what it carries.', noCar: 'No car', loaded: 'Full', empty: 'Empty',
  driveIt: 'Drive it', takeOff: 'Take it off', takeOffBack: 'Take it off · +{c}',
  placeTrain: 'Tap a track to put the {e} on it.', placed: 'The {e} is on the line!',
  noTrack: 'Put it on a track.', trainThere: 'A train is already there.', tooMany: 'That\'s all the trains the line can hold.',
  poor: 'Not enough coins. Deliver cargo to earn more.', cantBuild: 'Track can\'t go there.', trainOn: 'A train is on that track.',
  lastTrain: 'Keep one train until you have coins for another.',
  drive: { title: 'Driving the {e}', faster: 'Faster', slower: 'Slower', backUp: 'Back up', whistle: 'Whistle', left: '◀ Switch', right: 'Switch ▶', out: 'Hop out', speedL: 'Speed' },
  driving: 'You\'re driving! Up and down change speed, left and right set the next switch.',
  end: 'End of the line. Back up to go the other way.', ahead: 'A train is in the way.',
  noSwitch: 'No switch ahead.', switchSet: 'The next switch is set.',
  ship: 'A ship is coming into the port!',
  helpTitle: 'How to play',
  help: [
    'Pick Track and drag across the land to lay it. Track through a hill is a tunnel and over the river is a bridge. They cost more.',
    'Where three tracks meet there is a switch. Tap it to change the way trains go. The yellow mark shows the way.',
    'Pick Trains to buy an engine, then tap a track to put it on. It runs by itself and turns back at the end of the line.',
    'A train stops at every place it passes. It unloads what the place wants and loads what the place makes.',
    'Tap a train to pick what each car carries, to drive it, or to take it off the line.',
    'Tap a place to see what it makes and what it wants.',
    'Orders: deliver what the orders ask for to earn a star and extra coins.',
    'Take up gives back half of what the track cost.',
    'Keys: arrows move the cursor, Space taps, 1 to 4 pick a tool. With Track, Space starts and stops laying as the cursor moves. H opens this.',
    'Driving: up and down change speed, left and right set the next switch, Space whistles, Esc hops out.',
    'Controller: the cross pad moves, A taps, X picks the next tool, B puts it down.',
  ],
  map: 'The railway map. Arrow keys move, Space taps. Drag to look around.',
  helpBtn: 'How to play', closeHelp: 'Close help', zoomIn: 'Zoom in', zoomOut: 'Zoom out', soundBtn: 'Sounds on or off',
};
const t = (path, v = {}) => {
  const s = path.split('.').reduce((o, k) => o?.[k], STR);
  if (s == null) return path;
  return String(s).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
};

// ---------- Numbers (all ours) ----------
const TUNE = {
  start: 150,          // coins a new Orders line starts with
  pay: 4, payPer: 3,   // a delivery pays 4, plus 1 for every 3 tiles it came
  stockMax: 6,         // how much a place piles up
  stop: 1.6,           // seconds a train stops at a place
  stopLoad: 4,         // and how long it waits for cargo it has room for
  endWait: .8,         // at the end of the line
  blockWait: 2.5,      // a train stuck behind another turns back after this
  accel: 1.6,          // tiles a second, each second
  shipEvery: 50, shipStay: 8, shipGoods: 4, goodsMax: 8,
  maxTrains: 10, refund: .5,
  orders: 3, orderN: [3, 6], orderBonus: 12,
};
const COST = { '.': 2, b: 2, t: 3, h: 8, w: 8 };   // grass, beach, forest (clearing it), tunnel, bridge
const ENGINES = {
  tank: { cost: 60, speed: 2.2, pull: 2, boiler: '#3f8a4a', cab: '#d0453a' },
  mogul: { cost: 110, speed: 1.7, pull: 5, boiler: '#3a3a46', cab: '#8e2a22' },
  express: { cost: 160, speed: 3.6, pull: 3, boiler: '#3a6fd0', cab: '#f2c230' },
};
const ENGINE_KEYS = Object.keys(ENGINES);
const CARGO = ['coal', 'logs', 'grain', 'goods', 'people'];

// ---------- The map ----------
const T = 16, W = 40, H = 24, LW = W * T, LH = H * T;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // N E S W
const opp = d => (d + 2) % 4;
const idx = (x, y) => y * W + x, tx = i => i % W, ty = i => Math.floor(i / W);
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function nb(i, d) { const x = tx(i) + DX[d], y = ty(i) + DY[d]; return inMap(x, y) ? idx(x, y) : -1; }
const conns = m => [0, 1, 2, 3].filter(d => m & (1 << d));

// The places, each 2 x 2 tiles. They make one kind of cargo (every `every`
// seconds, piling up to TUNE.stockMax) and want others.
const PLACES = [
  { id: 'mine', x: 4, y: 3, makes: 'coal', every: 6, wants: [] },
  { id: 'lumber', x: 5, y: 17, makes: 'logs', every: 7, wants: [] },
  { id: 'farm', x: 17, y: 14, makes: 'grain', every: 6, wants: [] },
  { id: 'oak', x: 14, y: 5, makes: 'people', every: 9, wants: ['grain', 'goods', 'coal', 'people'] },
  { id: 'bay', x: 27, y: 16, makes: 'people', every: 9, wants: ['grain', 'goods', 'coal', 'people'] },
  { id: 'port', x: 32, y: 7, makes: 'goods', ship: true, wants: ['coal', 'logs'] },
];
const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));
const DOCK = [[34, 8], [35, 8], [36, 8]];   // the pier out from the port
const SHIP_AT = 35.3;                         // where a ship ties up, in tiles

// a number from 0 to 1 that's always the same for a tile
function hash(x, y) { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
// The land, one letter a tile: '.' grass, 't' trees, 'h' hill, 'w' river,
// 's' sea, 'b' beach. Drawn from shapes rather than typed out, so the
// coast and the hills stay round when a number changes.
const TER = Array(W * H).fill('.');
const OCC = Array(W * H).fill(null);   // a place's id, or 'dock'
const ADJ = Array(W * H).fill(null);   // the place a track tile is a station for
const STARTER = [];                    // the first line, Oakville to the farm
(function buildMap() {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = '.';
    if ((x - 6) ** 2 / 42 + (y - 18.5) ** 2 / 14 < 1 || hash(x, y) < .07) c = 't';
    if ((x - 6) ** 2 / 31 + (y - 4) ** 2 / 12.5 < 1) c = 'h';
    if (y >= 9 && y <= 10 && x >= 10 && x <= 20) c = 'h';
    if ((x - 29) ** 2 / 12 + (y - 21) ** 2 / 2.6 < 1) c = 'h';
    if ((x === 22 && y <= 11) || (y === 11 && x >= 22)) c = 'w';
    if (x === 34 || (y >= 20 && x === 33)) c = 'b';
    if (x >= 35 || (y >= 20 && x >= 34)) c = 's';
    TER[idx(x, y)] = c;
  }
  for (let y = 5; y <= 15; y++) STARTER.push(idx(16, y));
  for (const p of PLACES) for (let y = p.y - 1; y <= p.y + 2; y++) for (let x = p.x - 1; x <= p.x + 2; x++) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (TER[i] === 't') TER[i] = '.';
    if (x >= p.x && x < p.x + 2 && y >= p.y && y < p.y + 2) { OCC[i] = p.id; TER[i] = '.'; }
  }
  for (const i of STARTER) if (TER[i] === 't') TER[i] = '.';
  for (const [x, y] of DOCK) OCC[idx(x, y)] = 'dock';
  for (const p of PLACES) for (let y = p.y - 1; y <= p.y + 2; y++) for (let x = p.x - 1; x <= p.x + 2; x++) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y), edge = (x === p.x - 1 || x === p.x + 2) !== (y === p.y - 1 || y === p.y + 2);
    if (edge && !OCC[i] && TER[i] !== 's') ADJ[i] = p;
  }
})();
const buildable = i => i >= 0 && !OCC[i] && TER[i] !== 's';
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// ---------- Saved progress ----------
// Three save files (shared/files.js). A file holds two lines, one for each
// way to play (Randi, 12 Dec: both, picked at the start), so switching
// between Orders and Free build never throws a railway away. Sound, the zoom
// and having seen How to play are the device's.
const KEY = 'steam-train';
const DEV = { sound: true, seenBook: false, zoom: 1 };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign({ worlds: {}, mode: null }, DEV, store.settings());
let me = null, G = null;   // the open file, and the line being played (S.worlds[S.mode])
function save() { if (me) store.save(me, S); }
const free = () => S.mode === 'free';

function newWorld(mode) {
  const w = { mode, coins: TUNE.start, stars: 0, track: {}, sw: {}, trains: [], stock: {}, pile: 0, orders: [], uid: 1, delivered: 0 };
  for (const p of PLACES) w.stock[p.id] = p.ship ? 4 : 2;
  // the first line: a tank engine already running grain from the farm to Oakville
  STARTER.forEach((i, n) => { w.track[i] = (n ? 1 : 0) | (n < STARTER.length - 1 ? 4 : 0); });
  const keep = G; G = w;
  const tr = newTrain('tank', STARTER[6]);
  tr.cars = [{ k: 'grain', load: null }, { k: 'grain', load: null }];
  backfill(tr); load(tr, PLACE.farm); w.trains.push(tr);
  if (mode === 'orders') { w.orders.push({ p: 'oak', k: 'grain', n: 4, got: 0 }); while (w.orders.length < TUNE.orders) w.orders.push(newOrder(w)); }
  G = keep;
  return w;
}
function newOrder(w = G) {
  for (let tries = 0; tries < 40; tries++) {
    const p = pick(PLACES.filter(q => q.wants.length)), k = pick(p.wants);
    if (w.orders.some(o => o.p === p.id && o.k === k)) continue;
    const n = TUNE.orderN[0] + Math.floor(Math.random() * (TUNE.orderN[1] - TUNE.orderN[0] + 1));
    return { p: p.id, k, n, got: 0 };
  }
  return { p: 'bay', k: 'goods', n: 3, got: 0 };
}

// ---------- Sounds ----------
const tone = RDG.sound({ on: () => S.sound, type: 'square', vol: .045 });
const SFX = {
  lay: () => tone(330, .04, 'square', 0, .03),
  up: () => tone(220, .05, 'square', 0, .03, 160),
  click: () => { tone(880, .03, 'square', 0, .04); tone(660, .04, 'square', .04, .04); },
  coin: () => { tone(988, .06, 'square', 0, .035); tone(1319, .12, 'square', .06, .035); },
  star: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .1, 'square', i * .08, .04)),
  whistle: () => { tone(740, .45, 'triangle', 0, .07, 760); tone(932, .45, 'triangle', 0, .05, 950); },
  chuff: () => tone(70, .06, 'square', 0, .03, 50),
  horn: () => { tone(110, .6, 'sawtooth', 0, .035); tone(98, .7, 'sawtooth', .62, .035); },
  thunk: () => tone(150, .08, 'triangle', 0, .05, 120),
  place: () => [392, 523, 659].forEach((f, i) => tone(f, .07, 'square', i * .06, .04)),
};

// ---------- Pixel art ----------
const C = {
  k: '#1d1a16', D: '#2b2b33', h: '#ffffff', r: '#d0453a', R: '#8e2a22', y: '#f2c230', Y: '#b88a10', g: '#9a9aa2', G: '#5e5e66',
  n: '#8a5a2e', N: '#5a3818', o: '#d9a866', b: '#3a6fd0', B: '#22407a', e: '#5aa83a', E: '#2f6b22', s: '#f0c8a0', l: '#bfe8ff',
  f: '#f6dfa6', F: '#d39a4c', w: '#e8e0d0', u: '#3a8fc0', x: '#ffe680',
};
const ART = {
  coal: ['...DD....', '..DDDD.D.', '.DDGDDDDD', 'DDDDDDGDD', 'DGDDDDDDD', 'DDDDDDDDD'],
  logs: ['FnnnnnnnF.', 'onnNnnnno.', 'FnnnnnnnF.', '.FnnnnnnnF', '.onnnNnnno', '.FnnnnnnnF'],
  grain: ['...y...', '..YyY..', '.fffff.', 'fffffff', 'ffYffff', 'fffffff', '.fffff.'],
  goods: ['FFFFFFFF', 'FffFfffF', 'FffFfffF', 'FFFFFFFF', 'FfffFffF', 'FFFFFFFF'],
  people: ['.ss...ss.', 'ssss.ssss', '.ss...ss.', '.bb...rr.', 'bbbb.rrrr', 'bbbb.rrrr', '.b.b..r.r'],
  star: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yYy..', '.yy.yy.', 'yy...yy'],
  // an engine from the side, facing left: smokestack, boiler, cab (the
  // boiler and cab colours change per engine)
  engine: [
    '..DD..................',
    '..DD........cccccccc..',
    '.DDDD..yy...cllcllcc..',
    '.BBBBBBBBBBBcllcllcc..',
    'BBBBBBBBBBBBcccccccc..',
    'BBBByBBBBBBBcccccccc..',
    'yBBBBBBBBBBBccccccccD.',
    '.DDDDDDDDDDDDDDDDDDDDD',
    '..DgD.DgD.DgD...DggD..',
    '...D...D...D.....DD...',
  ],
  // the ship, facing right: funnel, cabin, crates on deck, hull
  ship: [
    '...........................rr...............',
    '...........................DD...............',
    '...........................DD...............',
    '.....................hhhhhhhhhhhh...........',
    '.....................hlhlhlhlhlhh...........',
    '..FFfFFfF..FFfF......hhhhhhhhhhhh...........',
    '..FfffFff..FfffF.....hhhhhhhhhhhh......D....',
    'DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD',
    '.DDDDhDDDDDDhDDDDDDDhDDDDDDDhDDDDDDDhDDDDDDD',
    '..DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD.',
    '...rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr..',
    '....RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR...',
  ],
  // the tugboat from Tugboat Deliveries (tugboat/game.js, TUG), facing right
  tug: ['..............DD........', '..............DD........', '..............rr........', '..............DD........', '..........hhhhhhhhh.....', '..........hllhllhlh.....', '..........hllhllhlh.....', '..........hhhhhhhhh.....', '.rrrrrrrrrrrrrrrrrrrrrr.', '..rrrgrrrrgrrrrgrrrrrrrr', '..rrrrrrrrrrrrrrrrrrrrr.', '...RRRRRRRRRRRRRRRRRRR..'],
  look: ['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwkwwkwk', 'kwkwwkwk', 'kwwkkwwk', '.kwwwwk.', '..kkkk..'],
};
const engColors = {};
for (const k of ENGINE_KEYS) engColors[k] = { ...C, B: ENGINES[k].boiler, c: ENGINES[k].cab };
const spr = (k, o = {}) => RDG.sprite(ART[k], o.colors || C, { flip: !!o.flip });
const engSpr = (k, flip) => RDG.sprite(ART.engine, engColors[k], { flip });
function picSrc(img) {
  const c = document.createElement('canvas'), n = Math.max(img.width, img.height) + 2;
  c.width = n; c.height = Math.round(n * .8); c.getContext('2d').drawImage(img, (n - img.width) >> 1, (c.height - img.height) >> 1);
  return c.toDataURL();
}
const PIC = {};
const pic = (k, maker) => PIC[k] || (PIC[k] = picSrc(maker()));
const cargoPic = k => pic('c' + k, () => spr(k));
const engPic = k => pic('e' + k, () => engSpr(k));
// the tool icons, drawn small
function toolPic(k) {
  return pic('t' + k, () => {
    const c = document.createElement('canvas'); c.width = 20; c.height = 16; const g = c.getContext('2d');
    if (k === 'track' || k === 'up') {
      g.drawImage(trackTile(5 << 0 | 0), 2, 0);
      g.drawImage(trackTile(10), 2, 0);
      if (k === 'up') { g.strokeStyle = C.r; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 2); g.lineTo(17, 14); g.moveTo(17, 2); g.lineTo(3, 14); g.stroke(); }
    } else if (k === 'trains') g.drawImage(engSpr('tank'), -1, 3);
    else g.drawImage(spr('look'), 5, 3);
    return c;
  });
}

// ---------- Painted ground ----------
const grassTile = v => RDG.tile('grass' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, '#8fd17a');
  for (let i = 0; i < 5; i++) { const x = r() * 15 | 0, y = r() * 14 | 0; set(x, y, '#79bd66'); set(x + 1, y + 1, '#79bd66'); }
  for (let i = 0; i < 4 + v; i++) set(r() * 16 | 0, r() * 16 | 0, '#a8e08f');
});
const forestTile = v => RDG.tile('trees' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, '#7cc268');
  const blob = (cx, cy, rad) => { for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = x * x + y * y; if (d <= rad * rad) set(cx + x, cy + y, d > (rad - 1) * (rad - 1) ? '#24521c' : (x + y < -rad / 2 ? '#5aa83a' : '#3f8a3c')); } };
  const spots = [[4 + v, 5, 4], [11, 4 + v, 4], [8, 11, 5]];
  for (const [x, y, rad] of spots) { fill(x - 1, y + rad - 1, 3, 3, '#5a3818'); blob(x, y, rad); }
});
const hillTile = v => RDG.tile('hill' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, '#a8b86a');
  for (let i = 0; i < 18; i++) set(r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#bccb82' : '#96a65c');
  const x = 3 + v * 4, y = 4 + v * 3; fill(x, y, 4, 3, '#9a9088'); fill(x, y, 3, 1, '#c8c0b4'); fill(x + 1, y + 3, 4, 1, '#7a8a46');
});
const waterTile = RDG.tile('water', T, T, (set, fill) => { fill(0, 0, T, T, '#5bb8e8'); });
const beachTile = RDG.tile('beach', T, T, (set, fill, r) => { fill(0, 0, T, T, '#ecd6a0'); for (let i = 0; i < 10; i++) set(r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#d8bf84' : '#f6e6bc'); });
function terrainTile(ch, x, y) {
  const v = (x * 7 + y * 13) % 3;
  return ch === 't' ? forestTile(v) : ch === 'h' ? hillTile(v) : ch === 'w' || ch === 's' ? waterTile : ch === 'b' ? beachTile : grassTile(v);
}
// A tile of track: gravel, sleepers and two rails along every way through it.
// Painted pixel by pixel from how far each pixel is from the middle of the
// line, so a curve comes out as round as a straight is straight.
const EDGE = [[8, 0], [16, 8], [8, 16], [0, 8]];
function trackTile(mask) {
  return RDG.tile('trk' + mask, T, T, (set, fill, r) => {
    const cs = conns(mask), paths = [];
    if (cs.length === 1) paths.push({ stub: cs[0] });
    else if (cs.length === 4) paths.push({ a: 0, b: 2 }, { a: 1, b: 3 });
    else for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) paths.push({ a: cs[i], b: cs[j] });
    for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
      const x = px + .5, y = py + .5;
      let lvl = 0;
      for (const p of paths) {
        let d, s;
        if (p.stub != null) {
          const ns = p.stub % 2 === 0;
          d = ns ? Math.abs(x - 8) : Math.abs(y - 8); s = ns ? y : x;
          const ok = p.stub === 0 ? y <= 11 : p.stub === 2 ? y >= 5 : p.stub === 1 ? x >= 5 : x <= 11;
          if (!ok) continue;
        } else if (p.b === opp(p.a)) { d = p.a % 2 === 0 ? Math.abs(x - 8) : Math.abs(y - 8); s = p.a % 2 === 0 ? y : x; }
        else {
          const cx = EDGE[p.a][0] + EDGE[p.b][0] - 8, cy = EDGE[p.a][1] + EDGE[p.b][1] - 8;
          const rr = Math.hypot(x - cx, y - cy); d = Math.abs(rr - 8); s = Math.atan2(y - cy, x - cx) * 8 + 40;
        }
        const l = d >= 2.4 && d < 3.6 ? 3 : d <= 5 && (s % 4 + 4) % 4 < 1.6 ? 2 : d <= 5 ? 1 : 0;
        lvl = Math.max(lvl, l);
      }
      if (lvl) set(px, py, lvl === 3 ? '#c8ccd4' : lvl === 2 ? '#6b4423' : (r() < .3 ? '#968866' : '#a89a7a'));
    }
    if (cs.length === 1) {   // the buffer stop at the end of the line
      const d = cs[0];
      if (d === 0) fill(4, 10, 8, 2, C.r); else if (d === 2) fill(4, 4, 8, 2, C.r); else if (d === 1) fill(4, 4, 2, 8, C.r); else fill(10, 4, 2, 8, C.r);
    }
  });
}
// one tile of the map: the land, then the river's banks or a hill's edge,
// then a bridge deck or a tunnel, then the track. nbr(d) is the land next to
// it that way (null off the map). The book's little scenes use it too.
function paintCell(g, X, Y, ch, mask, nbr) {
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  g.drawImage(terrainTile(ch === 't' && mask ? '.' : ch, X / T | 0, Y / T | 0), X, Y);
  const wet = c => c === 'w' || c === 's';
  if (wet(ch)) for (let d = 0; d < 4; d++) {
    const n = nbr(d); if (!n || wet(n)) continue;
    if (d === 0) { f(0, 0, 16, 2, '#ecd6a0'); f(0, 2, 16, 1, '#3a8fc0'); } else if (d === 2) { f(0, 14, 16, 2, '#ecd6a0'); f(0, 13, 16, 1, '#3a8fc0'); }
    else if (d === 1) { f(14, 0, 2, 16, '#ecd6a0'); f(13, 0, 1, 16, '#3a8fc0'); } else { f(0, 0, 2, 16, '#ecd6a0'); f(2, 0, 1, 16, '#3a8fc0'); }
  }
  if (ch === 'h') for (let d = 0; d < 4; d++) {
    const n = nbr(d); if (!n || n === 'h') continue;
    if (d === 2) f(0, 13, 16, 3, '#7a8a46'); else if (d === 1) f(14, 0, 2, 16, '#8c9c52'); else if (d === 0) f(0, 0, 16, 1, '#c8d496'); else f(0, 0, 1, 16, '#c8d496');
  }
  if (!mask) return;
  if (ch === 'w') {   // a bridge: planks across, a rail along each open side
    f(0, 0, 16, 16, '#9a6a3a');
    const ns = mask === 5, ew = mask === 10;
    for (let i = 1; i < 16; i += 3) ns ? f(0, i, 16, 1, '#7a4a20') : f(i, 0, 1, 16, '#7a4a20');
    if (ns) { f(0, 0, 1, 16, C.N); f(15, 0, 1, 16, C.N); } else if (ew) { f(0, 0, 16, 1, C.N); f(0, 15, 16, 1, C.N); }
    g.drawImage(trackTile(mask), X, Y);
  } else if (ch === 'h') {   // a tunnel: the track shows faintly under the hill, with a stone mouth where it comes out
    g.globalAlpha = .3; g.drawImage(trackTile(mask), X, Y); g.globalAlpha = 1;
    for (const d of conns(mask)) {
      const n = nbr(d); if (!n || n === 'h') continue;
      if (d === 0) { f(2, 0, 12, 6, '#7a7268'); f(4, 0, 8, 5, C.k); } else if (d === 2) { f(2, 10, 12, 6, '#7a7268'); f(4, 11, 8, 5, C.k); }
      else if (d === 1) { f(10, 2, 6, 12, '#7a7268'); f(11, 4, 5, 8, C.k); } else { f(0, 2, 6, 12, '#7a7268'); f(0, 4, 5, 8, C.k); }
    }
  } else g.drawImage(trackTile(mask), X, Y);
}
// the places, 32 x 32, drawn in code
function drawPlace(g, id, X, Y) {
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  if (id === 'mine') {
    f(0, 6, 32, 24, '#7a7268'); f(2, 3, 28, 22, '#9a948a'); f(7, 0, 18, 8, '#b0aca4'); f(9, 1, 8, 3, '#c8c0b4'); f(4, 8, 6, 3, '#b0aca4');
    f(9, 14, 14, 16, C.n); f(11, 16, 10, 14, C.k); f(8, 13, 16, 2, C.N);
    f(23, 24, 8, 6, C.k); f(25, 22, 4, 3, C.D); f(26, 25, 2, 1, C.G);
  } else if (id === 'lumber') {
    f(1, 2, 20, 4, '#6b4a2a'); f(0, 5, 22, 3, '#5a3818');
    f(2, 8, 18, 14, '#a8703a'); for (let y = 10; y < 22; y += 3) f(2, y, 18, 1, '#8a5a2e');
    f(9, 14, 5, 8, C.N); f(4, 11, 3, 3, C.l);
    for (const [x, y] of [[22, 22], [27, 22], [24.5, 18], [22, 26], [27, 26]]) { f(x, y, 5, 4, '#c08a50'); f(x + 1, y + 1, 3, 2, '#e0b070'); f(x, y, 5, 1, '#8a5a2e'); }
    f(2, 24, 16, 6, '#c08a50'); f(2, 24, 16, 1, C.n); f(2, 27, 16, 1, '#a8703a');
  } else if (id === 'farm') {
    f(0, 0, 15, 32, '#c89a30'); for (let x = 1; x < 15; x += 3) f(x, 0, 2, 32, '#e8c860');
    f(16, 6, 16, 6, '#8e2a22'); f(17, 3, 14, 4, '#a8302f');
    f(16, 12, 16, 18, C.r); f(20, 18, 8, 12, '#f0e6d0'); f(21, 19, 6, 10, '#a8302f');
    g.strokeStyle = '#f0e6d0'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 21, Y + 19); g.lineTo(X + 27, Y + 29); g.moveTo(X + 27, Y + 19); g.lineTo(X + 21, Y + 29); g.stroke();
    f(22, 13, 4, 3, '#f0e6d0');
  } else if (id === 'oak' || id === 'bay') {
    const roofs = id === 'oak' ? ['#a8302f', '#3a6fd0', '#2f6b22', '#d08a20'] : ['#3a6fd0', '#d0453a', '#7a4aa0', '#2f8a8a'];
    f(0, 14, 32, 4, '#d8c8a0');
    [[1, 1], [17, 1], [1, 18], [17, 18]].forEach(([x, y], i) => {
      f(x, y + 4, 14, 9, '#f0e6d0'); f(x - 1, y, 16, 5, roofs[i]); f(x, y + 4, 14, 1, '#c8b890');
      f(x + 2, y + 7, 3, 3, C.l); f(x + 9, y + 7, 3, 3, C.l); f(x + 6, y + 8, 3, 5, C.n);
    });
  } else if (id === 'port') {
    f(0, 4, 24, 26, '#b07a46'); f(0, 0, 24, 6, '#7a4a20'); for (let x = 2; x < 24; x += 4) f(x, 0, 1, 6, '#5a3818');
    f(6, 16, 12, 14, '#5a3818'); f(7, 17, 10, 13, '#3a2410');
    f(26, 2, 4, 28, C.y); f(27, 2, 2, 28, C.Y); f(18, 0, 14, 3, C.y); f(18, 3, 1, 8, C.D);
  }
}

// ---------- The world ----------
const maskAt = i => (G && G.track[i]) || 0;
let ground = null, groundDirty = true;
function paintGround() {
  ground = ground || document.createElement('canvas'); ground.width = LW; ground.height = LH;
  const g = ground.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    paintCell(g, x * T, y * T, TER[i], maskAt(i), d => { const n = nb(i, d); return n < 0 ? null : TER[n]; });
  }
  // the pier, Tugboat's planks
  for (const [x, y] of DOCK) { const X = x * T, Y = y * T; g.fillStyle = '#b07a46'; g.fillRect(X, Y + 3, T, 10); g.fillStyle = '#8d5c30'; for (let i = 1; i < T; i += 4) g.fillRect(X + i, Y + 3, 1, 10); g.fillStyle = C.k; g.fillRect(X, Y + 3, T, 1); g.fillRect(X, Y + 12, T, 1); g.fillRect(X + 3, Y + 13, 2, 3); g.fillRect(X + 11, Y + 13, 2, 3); }
  for (const p of PLACES) drawPlace(g, p.id, p.x * T, p.y * T);
  for (const p of PLACES) {   // the signs
    const s = t('signs.' + p.id), w = RDG.textWidth(s), X = Math.round(p.x * T + 16 - w / 2);
    g.fillStyle = C.k; g.fillRect(X - 2, p.y * T - 8, w + 4, 8); RDG.text(g, s, X, p.y * T - 6, '#f6dfa6');
  }
  groundDirty = false;
}

// ---------- Trains ----------
// A train is a path of steps along the track, oldest first: [tile, the side
// it came in, the side it goes out]. The front of the train is `p` of the way
// through the last step, and the engine and cars sit behind it a fixed
// distance apart. A step whose in and out are the same side is the end of
// the line. Turning back reverses the path, so what was the back is the
// front, and `rev` says the engine is now at the back, pushing.
const SP = .95, HALF = .45;   // tiles between vehicles, and from the front to the first one's middle
const vehicles = tr => 1 + tr.cars.filter(c => c.k).length;
const trainLen = tr => HALF * 2 + (vehicles(tr) - 1) * SP;
function newTrain(kind, i) {
  const cs = conns(maskAt(i)), b = cs[0];
  const a = cs.length > 1 ? (cs.includes(opp(b)) ? opp(b) : cs[1]) : opp(b);
  const tr = { id: G.uid++, kind, cars: [], path: [[i, a, b]], p: .5, rev: false, v: 0, wait: 0, block: 0, last: ADJ[i]?.id || null };
  return tr;
}
// fill in track behind a train just put down, so its cars aren't all in a heap
function backfill(tr) {
  let hd = tr.path.length - 1 + tr.p;
  while (hd < trainLen(tr) + .5) {
    const [ti, a] = tr.path[0];
    if (!(maskAt(ti) & (1 << a))) break;
    const P = nb(ti, a), b2 = opp(a);
    if (P < 0 || !(maskAt(P) & (1 << b2))) break;
    const ex = conns(maskAt(P)).filter(d => d !== b2);
    if (!ex.length) break;
    tr.path.unshift([P, ex.includes(a) ? a : ex[0], b2]); hd += 1;
  }
}
// which side a train leaves a tile by, coming in at side e
function exitFrom(i, e) {
  const ex = conns(maskAt(i)).filter(d => d !== e);
  if (!ex.length) return null;
  if (ex.length === 1) return ex[0];
  if (ex.length === 3) return opp(e);   // a crossing: straight over
  const s = G.sw[i];
  if (s != null && ex.includes(s)) return s;
  return ex.includes(opp(e)) ? opp(e) : ex[0];
}
// a point `f` of the way through a step, in map pixels, and which way it faces
function stepPoint(st, f) {
  const [i, a, b] = st, X = tx(i) * T, Y = ty(i) * T, A = EDGE[a], B = EDGE[b];
  let x, y, dx, dy;
  if (a === b) {
    if (f < .5) { const k = f * 2; x = A[0] + (8 - A[0]) * k; y = A[1] + (8 - A[1]) * k; dx = 8 - A[0]; dy = 8 - A[1]; }
    else { const k = (f - .5) * 2; x = 8 + (A[0] - 8) * k; y = 8 + (A[1] - 8) * k; dx = A[0] - 8; dy = A[1] - 8; }
  } else if (b === opp(a)) { x = A[0] + (B[0] - A[0]) * f; y = A[1] + (B[1] - A[1]) * f; dx = B[0] - A[0]; dy = B[1] - A[1]; }
  else {
    const u = 1 - f; x = u * u * A[0] + 2 * u * f * 8 + f * f * B[0]; y = u * u * A[1] + 2 * u * f * 8 + f * f * B[1];
    dx = 2 * u * (8 - A[0]) + 2 * f * (B[0] - 8); dy = 2 * u * (8 - A[1]) + 2 * f * (B[1] - 8);
  }
  return { x: X + x, y: Y + y, ang: Math.atan2(dy, dx), tile: i };
}
const headDist = tr => tr.path.length - 1 + tr.p;
function pointAt(tr, d) {
  d = clamp(d, 0, headDist(tr));
  const k = Math.min(tr.path.length - 1, Math.floor(d));
  return stepPoint(tr.path[k], d - k);
}
// every vehicle's place, front first: { x, y, ang, tile, eng (the engine), car }
function placeVehicles(tr) {
  const list = [{ eng: true }, ...tr.cars.filter(c => c.k).map(c => ({ car: c }))];
  if (tr.rev) list.reverse();
  const hd = headDist(tr);
  return list.map((v, k) => Object.assign(v, pointAt(tr, hd - HALF - k * SP)));
}
function reverseTrain(tr) {
  const P = tr.path.length, hd = headDist(tr), tail = Math.max(0, hd - trainLen(tr));
  tr.path = tr.path.reverse().map(([i, a, b]) => [i, b, a]);
  const nh = P - tail, k = Math.min(P - 1, Math.floor(nh));
  tr.p = nh - k; tr.path = tr.path.slice(0, k + 1); tr.rev = !tr.rev; tr.v = 0;
}
// move the front along the track by `d` tiles
function advance(tr, d) {
  while (d > 0) {
    const st = tr.path[tr.path.length - 1], dead = st[1] === st[2], end = dead ? .5 : 1, room = Math.max(0, end - tr.p), was = tr.p;
    const step = Math.min(d, room);
    tr.p += step; d -= step;
    if (was < .5 && tr.p >= .5) arrive(tr, st[0]);
    if (tr.wait > 0 && !tr.driven) return;
    if (tr.p < end - 1e-9) return;
    if (dead) { endOfLine(tr); return; }
    const n = nb(st[0], st[2]), e = opp(st[2]);
    if (n < 0 || !(maskAt(n) & (1 << e))) { endOfLine(tr); return; }
    const ex = exitFrom(n, e);
    tr.path.push([n, e, ex == null ? e : ex]); tr.p = 0;
    while (tr.path.length > 2 && headDist(tr) - 1 > trainLen(tr) + 1) tr.path.shift();
  }
}
function endOfLine(tr) {
  if (tr.driven) { if (tr.v > .2 || tr.throttle) say(t('end')); tr.v = 0; tr.throttle = 0; renderDrive(); return; }
  reverseTrain(tr); tr.wait = Math.max(tr.wait, TUNE.endWait);
}
// The front reaches the middle of a tile. A tile next to a place is that
// place's station: unload, load, and (unless someone's driving) wait a bit.
function arrive(tr, i) {
  const pl = ADJ[i];
  if (!pl) { tr.last = null; return; }
  if (pl.id === tr.last) return;
  tr.last = pl.id;
  unload(tr, pl); load(tr, pl);
  if (!tr.driven) { tr.wait = TUNE.stop; tr.at = pl.id; tr.waitMax = TUNE.stopLoad; tr.v = 0; }
}
function unload(tr, pl) {
  let paid = 0, n = 0;
  for (const c of tr.cars) {
    if (!c.load || c.load.from === pl.id || !pl.wants.includes(c.load.k)) continue;
    const from = PLACE[c.load.from], pay = TUNE.pay + Math.round((from ? dist(from, pl) : 0) / TUNE.payPer);
    paid += pay; n++;
    G.delivered++;
    if (pl.ship) G.pile++;
    if (!free()) countOrder(pl.id, c.load.k);
    c.load = null;
  }
  if (!n) return;
  const v = placeVehicles(tr)[0];
  if (!free()) { G.coins += paid; floater(v.x, v.y - 8, '+' + paid, C.y); hud(); }
  if (onScreen(v.x, v.y)) SFX.coin();
}
function load(tr, pl) {
  let got = 0;
  for (const c of tr.cars) {
    if (!c.k || c.load || c.k !== pl.makes || (G.stock[pl.id] || 0) < 1) continue;
    G.stock[pl.id]--; c.load = { k: c.k, from: pl.id }; got++;
  }
  return got;
}
const wantsMore = (tr, pl) => tr.cars.some(c => c.k && !c.load && c.k === pl.makes);
function countOrder(p, k) {
  const o = G.orders.find(o => o.p === p && o.k === k);
  if (!o) return;
  o.got++;
  if (o.got >= o.n) {
    const bonus = o.n * TUNE.orderBonus;
    G.coins += bonus; G.stars++;
    say(t('orderDone', { p: t('places.' + p), k: t('cargo.' + k), b: bonus }), cargoPic(k), 3600);
    SFX.star();
    G.orders.splice(G.orders.indexOf(o), 1, newOrder());
  }
  renderOrders(); hud();
}
// is there another train just ahead of this one's front?
function blocked(tr) {
  const hd = headDist(tr), h = pointAt(tr, hd), back = pointAt(tr, Math.max(0, hd - .3));
  const hx = h.x - back.x, hy = h.y - back.y, hl = Math.hypot(hx, hy) || 1;
  for (const o of G.trains) {
    if (o === tr) continue;
    for (const v of placeVehicles(o)) {
      // just ahead on the same line; a train on the track beside it is fine
      const dx = v.x - h.x, dy = v.y - h.y, along = (dx * hx + dy * hy) / hl, side = Math.abs(dx * hy - dy * hx) / hl;
      if (along > -2 && along < T * 1.05 && side < 7) return true;
    }
  }
  return false;
}
function stepTrain(tr, dt) {
  const E = ENGINES[tr.kind];
  if (tr.wait > 0) {
    tr.wait -= dt;
    const pl = tr.at && PLACE[tr.at];
    if (pl) { load(tr, pl); if (tr.wait <= 0 && wantsMore(tr, pl) && (tr.waitMax -= .5) > 0 && G.stock[pl.id] < 1) tr.wait = .5; }
    if (tr.wait > 0) return;
    tr.at = null;
  }
  const want = tr.driven ? E.speed * (tr.throttle || 0) / 3 : E.speed;
  if (want > 0 && blocked(tr)) {
    tr.v = 0;
    if (tr.driven) { if (!tr.saidBlock) { say(t('ahead')); tr.saidBlock = true; } return; }
    // a little longer for some trains than others, so two trains nose to
    // nose don't both turn back at the same moment and meet again
    tr.block += dt;
    if (tr.block > TUNE.blockWait + (tr.id % 3) * .7) { tr.block = 0; reverseTrain(tr); tr.wait = TUNE.endWait; }
    return;
  }
  tr.block = 0; tr.saidBlock = false;
  tr.v = tr.v < want ? Math.min(want, tr.v + TUNE.accel * dt) : Math.max(want, tr.v - TUNE.accel * 2 * dt);
  if (tr.v > 0) advance(tr, tr.v * dt);
}
const trainTiles = tr => new Set(tr.path.map(s => s[0]));
const trainOnTile = i => G.trains.some(tr => trainTiles(tr).has(i));
// a new train's cars: what the places along its line make and the others want
function defaultCars(tr) {
  const seen = new Set([tr.path[tr.path.length - 1][0]]), q = [...seen], at = new Set();
  while (q.length && seen.size < 400) {
    const i = q.shift(); if (ADJ[i]) at.add(ADJ[i]);
    for (const d of conns(maskAt(i))) { const n = nb(i, d); if (n >= 0 && !seen.has(n)) { seen.add(n); q.push(n); } }
  }
  const pl = [...at], good = [];
  for (const a of pl) if (pl.some(b => b !== a && b.wants.includes(a.makes)) && !good.includes(a.makes)) good.push(a.makes);
  const list = good.length ? good : pl.length ? [...new Set(pl.map(p => p.makes))] : ['goods'];
  tr.cars = Array.from({ length: ENGINES[tr.kind].pull }, (_, k) => ({ k: list[k % list.length], load: null }));
}

// ---------- Ships ----------
// Not saved: a ship comes in every TUNE.shipEvery seconds of play, pushed by
// a tugboat, ties up at the pier, unloads crates for the port, takes away the
// pile of coal and logs, and sails off.
const L = { ship: { state: 'wait', x: W + 3, t: 12, load: 0 }, fx: [], puffs: [] };
function stepShip(dt) {
  const s = L.ship;
  if (s.state === 'wait') { s.t -= dt; if (s.t <= 0) { s.state = 'in'; s.x = W + 2; if (onScreen(SHIP_AT * T, 9 * T)) say(t('ship'), pic('ship', () => spr('ship'))); } }
  else if (s.state === 'in') {
    s.x -= 1.6 * dt;
    if (s.x <= SHIP_AT) { s.x = SHIP_AT; s.state = 'dock'; s.t = TUNE.shipStay; G.stock.port = Math.min(TUNE.goodsMax, (G.stock.port || 0) + TUNE.shipGoods); s.load = G.pile; G.pile = 0; if (onScreen(s.x * T, 9 * T)) SFX.horn(); }
  } else if (s.state === 'dock') { s.t -= dt; if (s.t <= 0) s.state = 'out'; }
  else { s.x += 1.6 * dt; if (s.x > W + 3) { s.state = 'wait'; s.t = TUNE.shipEvery; s.load = 0; } }
}

// ---------- The screen ----------
const cv = $('#cv'), cx = cv.getContext('2d');
cv.setAttribute('aria-label', t('map'));
let VW = 20, VH = 13, SCALE = 2;
const cam = { x: 0, y: 0 }, IN = { t: 0, r: 0, b: 0 };
function camClamp() {
  const fit = (v, lo, hi) => hi < lo ? (lo + hi) / 2 : clamp(v, lo, hi);
  cam.x = Math.round(fit(cam.x, 0, LW - VW * T + IN.r));
  cam.y = Math.round(fit(cam.y, -IN.t, LH - VH * T + IN.b));
}
function camOn(x, y) { cam.x = x - (VW * T - IN.r) / 2; cam.y = y - (VH * T + IN.t - IN.b) / 2; camClamp(); }
function camKeep(x, y) {
  const m = 2 * T, X = x * T, Y = y * T;
  if (X < cam.x + m) cam.x = X - m; if (X + T > cam.x + VW * T - IN.r - m) cam.x = X + T - VW * T + IN.r + m;
  if (Y < cam.y + IN.t + m) cam.y = Y - IN.t - m; if (Y + T > cam.y + VH * T - IN.b - m) cam.y = Y + T - VH * T + IN.b + m;
  camClamp();
}
const onScreen = (x, y) => x > cam.x - T && x < cam.x + VW * T + T && y > cam.y - T && y < cam.y + VH * T + T;
// about 14 tiles across the short side of the window, never under 2 screen
// pixels a game pixel, times the zoom (Zoo Doom's rule)
const ZOOM = { min: .5, max: 3, steps: [.5, .75, 1, 1.5, 2, 3] };
function resize() {
  const w = innerWidth, h = innerHeight;
  SCALE = Math.max(1, Math.max(2, Math.min(w, h) / (14 * T)) * (S.zoom || 1));
  cv.width = Math.ceil(w / SCALE); cv.height = Math.ceil(h / SCALE);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  VW = cv.width / T; VH = cv.height / T; cx.imageSmoothingEnabled = false;
  insets();
}
function setZoom(z, sx = innerWidth / 2, sy = innerHeight / 2) {
  z = clamp(z, ZOOM.min, ZOOM.max);
  if (Math.abs(z - (S.zoom || 1)) < .001) return;
  const mx = cam.x + sx / SCALE, my = cam.y + sy / SCALE;
  S.zoom = z; resize();
  cam.x = mx - sx / SCALE; cam.y = my - sy / SCALE; camClamp();
  zoomButtons();
}
const zoomButtons = () => { $('#zoomIn').disabled = (S.zoom || 1) >= ZOOM.max; $('#zoomOut').disabled = (S.zoom || 1) <= ZOOM.min; };
const zoomStep = dir => { const z = S.zoom || 1, st = ZOOM.steps; setZoom(dir > 0 ? st.find(v => v > z + .01) ?? ZOOM.max : [...st].reverse().find(v => v < z - .01) ?? ZOOM.min); save(); };
function insets() {
  const bar = $('.bar').getBoundingClientRect(), pn = $('#panel');
  IN.t = bar.bottom / SCALE; IN.r = 0; IN.b = 0;
  if (!pn.hidden) {
    const r = pn.getBoundingClientRect();
    if (r.left > innerWidth / 3) IN.r = (innerWidth - r.left) / SCALE; else IN.b = (innerHeight - r.top) / SCALE;
  }
  camClamp();
}
addEventListener('resize', resize);
new ResizeObserver(insets).observe($('#panel'));

// ---------- Drawing ----------
// An engine or a car seen from above, turned to face `ang`. Drawn with plain
// rectangles turned on the small canvas, so the edges stay pixel-chunky once
// the whole picture is scaled up.
function drawVehicle(g, v, kind, now) {
  g.save(); g.translate(v.x, v.y); g.rotate(v.ang + (v.eng && v.back ? Math.PI : 0));
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (v.eng) {
    const E = ENGINES[kind];
    f(-7.5, -4.5, 15, 9, C.k);
    f(-7, -4, 4, 8, E.cab); f(-7, -4, 4, 1, 'rgba(255,255,255,.25)'); f(-6, -2, 2, 4, C.k);
    f(-3, -3, 9, 6, E.boiler); f(-3, -3, 9, 1, 'rgba(255,255,255,.3)'); f(1, -3, 1, 6, C.y);
    f(3.5, -1.5, 2.5, 3, C.k); f(6, -3, 1.5, 6, C.r);
  } else {
    const c = v.car, k = c.k, ld = c.load;
    f(-6.5, -4.5, 13, 9, C.k);
    if (k === 'coal') { f(-6, -4, 12, 8, '#5e5e66'); f(-5, -3, 10, 6, ld ? C.k : '#3a3a40'); if (ld) { f(-3, -2, 1, 1, C.G); f(1, 0, 1, 1, C.G); f(3, -2, 1, 1, C.G); } }
    else if (k === 'logs') { f(-6, -4, 12, 8, C.n); if (ld) { f(-6, -3, 12, 2, '#c08a50'); f(-6, -1, 12, 2, '#a8703a'); f(-6, 1, 12, 2, '#c08a50'); } else for (let x = -5; x < 6; x += 3) f(x, -4, 1, 8, C.N); f(-6, -4, 1, 1, C.k); f(5, 3, 1, 1, C.k); }
    else if (k === 'grain') { f(-6, -4, 12, 8, '#a07820'); f(-5, -3, 10, 6, ld ? '#f2d06a' : '#7a5a18'); if (ld) f(-3, -2, 6, 1, '#fff0a0'); }
    else if (k === 'goods') { f(-6, -4, 12, 8, C.n); if (ld) { f(-5, -3, 5, 6, C.F); f(-4, -2, 3, 4, C.f); f(1, -3, 4, 6, C.F); f(2, -2, 2, 4, C.f); } else for (let x = -5; x < 6; x += 3) f(x, -4, 1, 8, C.N); }
    else { f(-6, -4, 12, 8, '#2f6b22'); f(-6, -1, 12, 2, '#3f8a3c'); for (let x = -5; x < 6; x += 3) { f(x, -4, 2, 1, ld ? C.x : C.l); f(x, 3, 2, 1, ld ? C.x : C.l); } }
  }
  g.restore();
}
function drawTrain(tr, now) {
  const vs = placeVehicles(tr);
  for (const v of vs) {
    if (TER[v.tile] === 'h') continue;   // in a tunnel
    if (v.eng) v.back = tr.rev;
    drawVehicle(cx, v, tr.kind, now);
  }
  const e = vs.find(v => v.eng);
  if (e && TER[e.tile] !== 'h' && tr.v > .1 && now - (tr.puff || 0) > 220 / Math.max(.6, tr.v)) {
    tr.puff = now; const a = e.ang + (tr.rev ? Math.PI : 0);
    L.puffs.push({ x: e.x + Math.cos(a) * 4.5, y: e.y + Math.sin(a) * 4.5, t: 0 });
  }
  if (tr.driven && e) { cx.strokeStyle = C.y; cx.lineWidth = 1; cx.strokeRect(Math.round(e.x) - 9.5, Math.round(e.y) - 9.5, 19, 19); }
}
function floater(x, y, text, col) { L.fx.push({ x, y, text, col, t: 0 }); }
let msgUntil = 0;
function say(text, img, ms = 2800) {
  $('#msgText').textContent = text;
  const p = $('#msgPic'); if (img) { p.src = img; p.hidden = false; } else p.hidden = true;
  $('#msg').hidden = false; msgUntil = performance.now() + ms;
}
function draw(now, dt) {
  if (groundDirty) paintGround();
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#5d7f3a'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  cx.drawImage(ground, 0, 0);
  // ripples on the water, Tugboat's way
  cx.fillStyle = C.l;
  const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(W, Math.ceil((cam.x + VW * T) / T)), y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(H, Math.ceil((cam.y + VH * T) / T));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = idx(x, y); if ((TER[i] !== 's' && TER[i] !== 'w') || maskAt(i) || (x * 3 + y * 5) % 4) continue;
    const o = Math.floor(now / 500 + x + y) % 4; cx.fillRect(x * T + 4 + o, y * T + 8, 5, 1);
  }
  if (G) {
    // switches: a yellow mark on the way each one is set
    for (const k in G.track) {
      const i = +k, cs = conns(G.track[k]); if (cs.length !== 3) continue;
      const s = cs.includes(G.sw[i]) ? G.sw[i] : null, X = tx(i) * T, Y = ty(i) * T;
      cx.fillStyle = C.k; cx.fillRect(X + 6, Y + 6, 4, 4); cx.fillStyle = C.y; cx.fillRect(X + 7, Y + 7, 2, 2);
      if (s != null) { const [ex, ey] = EDGE[s]; cx.fillStyle = C.k; cx.fillRect(X + (ex + 8) / 2 - 2, Y + (ey + 8) / 2 - 2, 4, 4); cx.fillStyle = C.y; cx.fillRect(X + (ex + 8) / 2 - 1, Y + (ey + 8) / 2 - 1, 2, 2); }
    }
    // what each place has waiting, and a star on the places with an order
    for (const p of PLACES) {
      const n = G.stock[p.id] || 0, X = p.x * T, Y = p.y * T, s = spr(p.makes);
      cx.fillStyle = 'rgba(29,26,22,.85)'; cx.fillRect(X, Y + 23, 22, 9);
      cx.drawImage(s, X + 1, Y + 24 + Math.round((7 - s.height) / 2), Math.min(s.width, 11), Math.min(s.height, 8));
      RDG.text(cx, String(n), X + 14, Y + 25, n ? '#f6dfa6' : '#8a8478');
      if (!free() && G.orders.some(o => o.p === p.id)) { const st = spr('star'); cx.drawImage(st, X + 26, Y - 13 + Math.round(Math.sin(now / 300) * 1.5)); }
    }
    if (G.pile) for (let k = 0; k < Math.min(4, G.pile); k++) { const s = spr(k % 2 ? 'logs' : 'coal'); cx.drawImage(s, 34 * T + 1 + k * 4, 8 * T + 2 - (k % 2) * 3); }
    for (const tr of G.trains) drawTrain(tr, now);
  }
  // the ship and its tugboat
  const s = L.ship;
  if (s.state !== 'wait') {
    const img = spr('ship', { flip: true }), tug = spr('tug', { flip: s.state === 'out' });
    const bob = Math.round(Math.sin(now / 400)), X = Math.round(s.x * T), Y = 9 * T - 4 + bob;
    cx.drawImage(img, X, Y);
    if (s.state === 'dock' && s.load) RDG.text(cx, '+' + s.load, X + 4, Y - 7, '#fff');
    cx.drawImage(tug, s.state === 'out' ? X - tug.width - 2 : X + img.width + 1, Y + 2);
  }
  // steam, and coins floating up
  for (const p of L.puffs) { const r = 1.5 + p.t * 3; cx.fillStyle = `rgba(240,240,236,${Math.max(0, .85 - p.t)})`; cx.fillRect(Math.round(p.x - r + p.t * 3), Math.round(p.y - r - p.t * 4), Math.round(r * 2), Math.round(r * 2)); }
  for (const f of L.fx) { const w = RDG.textWidth(f.text); cx.fillStyle = C.k; cx.fillRect(Math.round(f.x - w / 2) - 1, Math.round(f.y - f.t * 10) - 1, w + 2, 7); RDG.text(cx, f.text, f.x - w / 2, f.y - f.t * 10, f.col); }
  drawCursor();
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawCursor() {
  const at = cur.on ? cur : hover; if (!at || screen !== 'play' || driving) return;
  const ok = tool === 'track' ? buildable(idx(at.x, at.y)) : tool === 'up' ? !!maskAt(idx(at.x, at.y)) : true;
  cx.strokeStyle = cur.lay ? C.r : ok ? C.y : '#8a8478'; cx.lineWidth = cur.on ? 2 : 1;
  cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2);
}

// ---------- Playing ----------
let screen = 'title', tool = 'look', placing = null, driving = null;
const cur = { x: 16, y: 10, on: false, lay: false };
let hover = null;
function hud() {
  const play = screen === 'play';
  $('#helpBtn').hidden = !play; $('#zoom').hidden = !play;
  $('#coinPill').hidden = !play || free(); $('#starPill').hidden = !play || free();
  if (G) { $('#coinPill').textContent = t('coins', { c: G.coins }); $('#starPill').textContent = t('stars', { s: G.stars }); }
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
}
const TOOLS = ['look', 'track', 'up', 'trains'];
function renderTools() {
  $('#tools').innerHTML = TOOLS.map(k => `<button class="tool" type="button" data-tool="${k}" aria-pressed="${k === tool || (k === 'trains' && tool === 'place')}"><img src="${toolPic(k)}" alt="">${t('tools.' + k)}</button>`).join('');
}
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
function setTool(k) {
  cur.lay = false;
  if (k === 'trains') { shopCard(); return; }
  tool = k; placing = null; renderTools();
  say(t('toolSay.' + k), toolPic(k), 2200);
}
function renderOrders() {
  const box = $('#orders');
  box.hidden = free() || !!driving || screen !== 'play';
  if (box.hidden || !G) return;
  box.innerHTML = `<h2>${t('ordersT')}</h2><ul>${G.orders.map(o => `<li class="order" aria-label="${esc(t('orderLine', { p: t('places.' + o.p), n: o.n, k: t('cargo.' + o.k) }))}"><img src="${cargoPic(o.k)}" alt=""><span>${esc(t('places.' + o.p))}</span><span class="n">${o.got}/${o.n}</span><span class="bar2"><i style="width:${Math.round(o.got / o.n * 100)}%"></i></span></li>`).join('')}</ul>`;
}
function renderDrive() {
  const box = $('#drive'), tr = driving && G.trains.find(x => x.id === driving);
  box.hidden = !tr; $('#tools').hidden = !!tr; renderOrders();
  if (!tr) return;
  const D = STR.drive, stopped = !(tr.throttle > 0) && tr.v < .05;
  box.innerHTML = `<h2>${esc(t('drive.title', { e: t('engines.' + tr.kind + '.0') }))}</h2>
    <div class="speed" role="meter" aria-label="${D.speedL}" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${tr.throttle || 0}"><i style="width:${(tr.throttle || 0) / 3 * 100}%"></i></div>
    <div class="grid2">
      <button class="btn go" type="button" data-drive="faster">${D.faster}</button>
      <button class="btn" type="button" data-drive="${stopped ? 'back' : 'slower'}">${stopped ? D.backUp : D.slower}</button>
      <button class="btn" type="button" data-drive="left">${D.left}</button>
      <button class="btn" type="button" data-drive="right">${D.right}</button>
      <button class="btn" type="button" data-drive="whistle">${D.whistle}</button>
      <button class="btn" type="button" data-drive="out">${D.out}</button>
    </div>`;
}
$('#drive').addEventListener('click', e => { const b = e.target.closest('[data-drive]'); if (b) driveAct(b.dataset.drive); });
function driveAct(a) {
  const tr = driving && G.trains.find(x => x.id === driving); if (!tr) return;
  if (a === 'faster') tr.throttle = Math.min(3, (tr.throttle || 0) + 1);
  else if (a === 'slower') tr.throttle = Math.max(0, (tr.throttle || 0) - 1);
  else if (a === 'back') { reverseTrain(tr); say(t('drive.backUp') + '!'); }
  else if (a === 'whistle') SFX.whistle();
  else if (a === 'left' || a === 'right') setNextSwitch(tr, a === 'left' ? -1 : 1);
  else if (a === 'out') { hopOut(); return; }
  const keep = document.activeElement?.dataset?.drive;
  renderDrive();
  const f = keep && $(`#drive [data-drive="${keep === 'slower' || keep === 'back' ? (tr.throttle > 0 || tr.v > .05 ? 'slower' : 'back') : keep}"]`); if (f) f.focus({ preventScroll: true });
}
function hopOut() {
  const tr = G.trains.find(x => x.id === driving);
  if (tr) { tr.driven = false; tr.throttle = 0; }
  driving = null; renderDrive(); renderTools(); save();
}
function driveTrain(tr) {
  for (const o of G.trains) o.driven = false;
  tr.driven = true; tr.throttle = 0; tr.wait = 0; driving = tr.id;
  closeCard(); renderDrive(); say(t('driving'), engPic(tr.kind), 4200);
  const f = $('#drive .go'); if (f) f.focus({ preventScroll: true });
}
// the next switch in front of a train, and the side it'd come in by
function nextSwitch(tr) {
  let [i, , b] = tr.path[tr.path.length - 1];
  for (let k = 0; k < 16; k++) {
    const n = nb(i, b), e = opp(b);
    if (n < 0 || !(maskAt(n) & (1 << e))) return null;
    if (conns(maskAt(n)).length === 3) return { i: n, e };
    const ex = exitFrom(n, e); if (ex == null) return null;
    i = n; b = ex;
  }
  return null;
}
function setNextSwitch(tr, side) {
  const s = nextSwitch(tr);
  if (!s) { say(t('noSwitch')); return; }
  const h = opp(s.e), want = side < 0 ? (h + 3) % 4 : (h + 1) % 4, ex = conns(maskAt(s.i)).filter(d => d !== s.e);
  G.sw[s.i] = ex.includes(want) ? want : ex.includes(h) ? h : ex[0];
  SFX.click(); say(t('switchSet'));
}
function flipSwitch(i) {
  const cs = conns(maskAt(i)); if (cs.length !== 3) return false;
  const now = cs.indexOf(G.sw[i]);
  G.sw[i] = cs[(now + 1) % cs.length]; SFX.click(); save();
  return true;
}

// Laying track: each step joins two tiles next to each other. A tile costs
// what its land costs the first time it gets track (COST), and nothing after.
function layStep(a, b) {
  if (!buildable(a) || !buildable(b)) { say(t('cantBuild')); return false; }
  const d = [0, 1, 2, 3].find(d => nb(a, d) === b); if (d == null) return false;
  if ((maskAt(a) & (1 << d)) && (maskAt(b) & (1 << opp(d)))) return true;
  const cost = free() ? 0 : (maskAt(a) ? 0 : COST[TER[a]]) + (maskAt(b) ? 0 : COST[TER[b]]);
  if (cost > G.coins) { say(t('poor')); SFX.thunk(); return false; }
  G.coins -= cost; G.track[a] = maskAt(a) | (1 << d); G.track[b] = maskAt(b) | (1 << opp(d));
  if (cost) floater(tx(b) * T + 8, ty(b) * T, '-' + cost, '#ffb0a0');
  groundDirty = true; SFX.lay(); hud();
  return true;
}
// a line from one tile to another, one tile at a time (across, then down)
function layTo(a, b) {
  let i = a;
  while (i !== b) {
    const dx = tx(b) - tx(i), dy = ty(b) - ty(i);
    const n = Math.abs(dx) >= Math.abs(dy) ? idx(tx(i) + Math.sign(dx), ty(i)) : idx(tx(i), ty(i) + Math.sign(dy));
    if (!layStep(i, n)) return i;
    i = n;
  }
  return i;
}
function takeUp(i) {
  const m = maskAt(i); if (!m) return;
  if (trainOnTile(i)) { say(t('trainOn')); return; }
  // a neighbour left joined to nothing goes too, and gives its half back
  const gone = [i];
  for (const d of conns(m)) { const n = nb(i, d); if (n >= 0 && G.track[n]) { G.track[n] &= ~(1 << opp(d)); if (!G.track[n]) { delete G.track[n]; gone.push(n); } } }
  delete G.track[i];
  for (const k in G.sw) if (conns(maskAt(+k)).length !== 3) delete G.sw[k];
  if (!free()) for (const j of gone) { const back = Math.floor(COST[TER[j]] * TUNE.refund); G.coins += back; if (back) floater(tx(j) * T + 8, ty(j) * T, '+' + back, C.y); }
  groundDirty = true; SFX.up(); hud();
}
function putTrain(i) {
  if (!maskAt(i)) { say(t('noTrack')); return; }
  if (G.trains.length >= TUNE.maxTrains) { say(t('tooMany')); return; }
  if (G.trains.some(tr => placeVehicles(tr).some(v => Math.hypot(v.x - tx(i) * T - 8, v.y - ty(i) * T - 8) < T * 1.5))) { say(t('trainThere')); return; }
  const E = ENGINES[placing], cost = free() ? 0 : E.cost;
  if (cost > G.coins) { say(t('poor')); return; }
  G.coins -= cost;
  const tr = newTrain(placing, i); defaultCars(tr); backfill(tr); G.trains.push(tr);
  say(t('placed', { e: t('engines.' + placing + '.0') }), engPic(placing)); SFX.whistle();
  placing = null; tool = 'look'; renderTools(); hud(); save();
}
function trainAt(px, py) {
  let best = null, bd = 11;
  for (const tr of G.trains) for (const v of placeVehicles(tr)) { const d = Math.hypot(v.x - px, v.y - py); if (d < bd) { bd = d; best = tr; } }
  return best;
}
// a tap on the map, at (fx, fy) in tiles
function tapMap(fx, fy) {
  const x = Math.floor(fx), y = Math.floor(fy); if (!inMap(x, y)) return;
  const i = idx(x, y);
  if (driving) { if (conns(maskAt(i)).length === 3) flipSwitch(i); return; }
  if (tool === 'place') { putTrain(i); return; }
  if (tool === 'up') { takeUp(i); save(); return; }
  if (tool === 'look') {
    const tr = trainAt(fx * T, fy * T); if (tr) { trainCard(tr); return; }
  }
  if (conns(maskAt(i)).length === 3) { flipSwitch(i); return; }
  if (tool === 'look' && OCC[i] && OCC[i] !== 'dock') placeCard(PLACE[OCC[i]]);
  else if (tool === 'look' && OCC[i] === 'dock') placeCard(PLACE.port);
}

// ---------- Cards ----------
let cardBack = null;
function openCard(html, focusSel) {
  $('#card').innerHTML = html; $('#cover').hidden = false; $('#card').scrollTop = 0;
  const f = $('#card').querySelector(focusSel || '.btn.go') || $('#card').querySelector('button'); if (f) f.focus();
}
function closeCard() { $('#cover').hidden = true; cv.focus({ preventScroll: true }); if (cardBack) { const f = cardBack; cardBack = null; f(); } }
const cardOpen = () => !$('#cover').hidden;
const meter = (v, max) => `<span class="meter" style="width:${Math.round(v / max * 6)}rem" aria-hidden="true"></span>`;
function shopCard() {
  const rows = ENGINE_KEYS.map(k => {
    const E = ENGINES[k], can = free() || G.coins >= E.cost;
    return `<button class="btn choice${k === 'tank' ? ' go' : ''}" type="button" data-act="buy" data-k="${k}"${can ? '' : ' disabled'}><img src="${engPic(k)}" alt=""><span>${esc(t('engines.' + k + '.0'))} · ${free() ? t('free') : t('cost', { c: E.cost })}<small>${esc(t('engines.' + k + '.1'))}</small><span class="stats"><span>${t('speed')}</span><span>${meter(E.speed, 3.6)}</span><span>${t('pulls')}</span><span>${t('pullsN', { n: E.pull })}</span></span></span></button>`;
  }).join('');
  openCard(`<h2 id="cardTitle">${t('shopT')}</h2><p>${t('shopNote')}</p><div class="choices">${rows}</div><div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button></div>`, '.choice:not(:disabled)');
}
const CYCLE = [...CARGO, null];
function trainCard(tr) {
  const cars = tr.cars.map((c, n) => `<button class="carbtn" type="button" data-act="car" data-n="${n}">${c.k ? `<img src="${cargoPic(c.k)}" alt="">${esc(t('cargoCap.' + c.k))}<small>${c.load ? t('loaded') : t('empty')}</small>` : `<span class="none"></span>${t('noCar')}`}</button>`).join('');
  const back = Math.floor(ENGINES[tr.kind].cost * TUNE.refund), canSell = free() || G.trains.length > 1 || G.coins + back >= ENGINES.tank.cost;
  openCard(`<h2 id="cardTitle">${esc(t('engines.' + tr.kind + '.0'))}</h2><img class="bigpic" src="${engPic(tr.kind)}" alt="">
    <h3>${t('carsT')}</h3><p class="soft">${t('carsNote')}</p><div class="cars" data-train="${tr.id}">${cars}</div>
    ${canSell ? '' : `<p class="soft">${t('lastTrain')}</p>`}
    <div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button><button class="btn" type="button" data-act="sell" data-id="${tr.id}"${canSell ? '' : ' disabled'}>${free() ? t('takeOff') : t('takeOffBack', { c: back })}</button><button class="btn go" type="button" data-act="drive" data-id="${tr.id}">${t('driveIt')}</button></div>`);
}
function placeCard(p) {
  const n = G.stock[p.id] || 0, ic = k => `<span><img src="${cargoPic(k)}" alt="">${esc(t('cargoCap.' + k))}</span>`;
  const img = pic('p' + p.id, () => { const c = document.createElement('canvas'); c.width = c.height = 32; drawPlace(c.getContext('2d'), p.id, 0, 0); return c; });
  openCard(`<h2 id="cardTitle">${esc(t('places.' + p.id))}</h2><img class="bigpic" src="${img}" alt="">
    <h3>${t('makes')}</h3><div class="icons">${ic(p.makes)}</div><p class="soft">${t('waiting', { n })}</p>
    <h3>${t('wants')}</h3><div class="icons">${p.wants.length ? p.wants.map(ic).join('') : `<span>${t('nothing')}</span>`}</div>
    ${p.ship ? `<p>${t('portNote')}</p>` : p.makes === 'people' ? `<p>${t('townNote')}</p>` : ''}
    <div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`);
}
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === 'close') closeCard();
  else if (a === 'buy') { placing = b.dataset.k; tool = 'place'; closeCard(); renderTools(); say(t('placeTrain', { e: t('engines.' + placing + '.0') }), engPic(placing), 3600); }
  else if (a === 'car') {
    const tr = G.trains.find(x => x.id === +b.closest('[data-train]').dataset.train), n = +b.dataset.n, c = tr.cars[n];
    const was = placeVehicles(tr);
    c.k = CYCLE[(CYCLE.indexOf(c.k) + 1) % CYCLE.length]; c.load = null;
    if (vehicles(tr) !== was.length) backfill(tr);
    save(); trainCard(tr); const f = $(`#card [data-act="car"][data-n="${n}"]`); if (f) f.focus();
  }
  else if (a === 'sell') {
    const tr = G.trains.find(x => x.id === +b.dataset.id); if (!tr) return;
    if (!free()) G.coins += Math.floor(ENGINES[tr.kind].cost * TUNE.refund);
    G.trains = G.trains.filter(x => x !== tr); SFX.up(); save(); hud(); closeCard();
  }
  else if (a === 'drive') { const tr = G.trains.find(x => x.id === +b.dataset.id); if (tr) driveTrain(tr); }
  else if (a === 'mode') startLine(b.dataset.k);
  else if (a === 'book') openBook('welcome');
  else if (a === 'titleBook') openBook('title');
  else if (a === 'files') pickCard();
});

// ---------- Pick a file, the way to play, help ----------
function fileSum(d) {
  const o = d.worlds?.orders;
  return o ? t('fileSum', { s: o.stars, c: o.coins }) : d.worlds?.free ? t('fileFree') : t('fileNew');
}
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  Object.assign(S, { worlds: {}, mode: null }, DEV, store.load(n));
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
function pickCard() {
  if (driving) hopOut();
  save();
  screen = 'title'; G = null; groundDirty = true; $('#panel').hidden = true; toggleHelp(false); hud();
  openCard(`<h2 id="cardTitle">${t('title')}</h2><img class="bigpic" src="${engPic('express')}" alt=""><p>${t('intro')}</p><div class="row"><button class="btn" type="button" data-act="titleBook">${t('book.open')}</button></div><h3>${t('pickFile')}</h3><div id="who"></div>`);
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => { useFile(n, m); modeCard(); } });
  const f = $('#who button'); if (f) f.focus();
}
$('#whoBtn').addEventListener('click', pickCard);
function modeCard() {
  const row = k => `<button class="btn choice${k === (S.mode || 'orders') ? ' go' : ''}" type="button" data-act="mode" data-k="${k}"><img src="${k === 'orders' ? cargoPic('goods') : engPic('tank')}" alt=""><span>${t('modes.' + k + '.0')}<small>${t('modes.' + k + '.1')}</small></span></button>`;
  openCard(`<h2 id="cardTitle">${t('modeT')}</h2><div class="choices">${row('orders')}${row('free')}</div><div class="row"><button class="btn" type="button" data-act="files">${t('pickFile')}</button></div>`);
}
function startLine(mode) {
  S.mode = mode;
  if (!S.worlds[mode]) S.worlds[mode] = newWorld(mode);
  G = S.worlds[mode];
  for (const tr of G.trains) { tr.driven = false; tr.throttle = 0; tr.at = null; tr.wait = 0; }
  save();
  screen = 'play'; tool = 'look'; placing = null; driving = null; groundDirty = true;
  L.ship = { state: 'wait', x: W + 3, t: 12, load: 0 }; L.fx = []; L.puffs = []; makeT = {};
  closeCard(); $('#panel').hidden = false; renderTools(); renderDrive(); renderOrders(); hud();
  resize(); camOn(16 * T, 10 * T);
  if (!S.seenBook) { S.seenBook = true; save(); welcomeCard(); }
}
function toggleHelp(open = $('#help').hidden) {
  $('#help').hidden = !open; $('#helpBtn').setAttribute('aria-expanded', open);
  if (open) { $('#helpTitle').textContent = t('helpTitle'); $('#helpList').innerHTML = STR.help.map(l => `<li>${esc(l)}</li>`).join(''); $('#helpClose').focus(); }
}
$('#helpBtn').addEventListener('click', () => toggleHelp());
$('#helpBtn').setAttribute('aria-label', t('helpBtn'));
$('#helpBook').textContent = t('book.open');
$('#helpBook').addEventListener('click', () => { toggleHelp(false); openBook('help'); });
$('#helpClose').addEventListener('click', () => { toggleHelp(false); cv.focus(); });
$('#helpClose').setAttribute('aria-label', t('closeHelp'));
$('#zoomIn').setAttribute('aria-label', t('zoomIn')); $('#zoomOut').setAttribute('aria-label', t('zoomOut'));
$('#soundBtn').setAttribute('aria-label', t('soundBtn'));
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });

// ---------- How to play, the picture book ----------
// Each page is a little scene of 10 x 6 tiles drawn with the game's own
// painters: the land and track (paintCell), the places (drawPlace) and the
// trains (drawVehicle). The trains in it are moved by the page's clock, not
// by the real track code, so a scene always plays out the same way.
const BW = 10, BH = 6;
function bScene(g, rows, track = {}) {
  const at = (x, y) => (rows[y] || '')[x] || null;
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const ch = at(x, y) === 'P' ? '.' : at(x, y) || '.';
    paintCell(g, x * T, y * T, ch, track[x + ',' + y] || 0, d => { const c = at(x + DX[d], y + DY[d]); return c === 'P' ? '.' : c; });
  }
}
// a straight line of track along row y, from x0 to x1, with buffer stops
function bLine(y, x0, x1, into = {}) { for (let x = x0; x <= x1; x++) into[x + ',' + y] = (x > x0 ? 8 : 0) | (x < x1 ? 2 : 0); return into; }
// a train facing right (dir 1) or left, its front at x tiles along row y
// (back: the engine faces the other way, pushing, as it does after turning back)
function bTrain(g, kind, x, y, dir, cars, hide, back) {
  const vs = [{ eng: true, back }, ...cars.map(c => ({ car: c }))];
  if (back) vs.reverse();
  vs.forEach((v, k) => {
    v.x = (x - dir * (HALF + k * SP)) * T; v.y = y * T + 8; v.ang = dir > 0 ? 0 : Math.PI;
    if (!hide || !hide(v.x / T)) drawVehicle(g, v, kind);
  });
}
const pingpong = (k, a, b) => { const u = k % 2 < 1 ? k % 1 : 1 - k % 1; return a + (b - a) * (u < .1 ? 0 : u > .9 ? 1 : (u - .1) / .8); };
const B6 = ['..........', '..........', '..........', '..........', '..........', '..........'];
const BOOK = [
  { title: STR.book.track[0], text: STR.book.track[1], loop: 5, draw(g, k) {
    const n = Math.min(6, Math.floor(k / 3.6 * 7)), tr = {};
    for (let x = 2; x < 2 + n; x++) tr[x + ',3'] = (x > 2 ? 8 : 0) | (x < 1 + n ? 2 : 0);
    bScene(g, B6, tr); drawPlace(g, 'farm', 0, 32); drawPlace(g, 'oak', 128, 32);
    const cx0 = (1 + Math.max(1, n)) * T; g.strokeStyle = C.y; g.lineWidth = 2; g.strokeRect(cx0 + 1, 3 * T + 1, T - 2, T - 2);
  } },
  { title: STR.book.trains[0], text: STR.book.trains[1], loop: 6, draw(g, k) {
    bScene(g, B6, bLine(3, 2, 7)); drawPlace(g, 'farm', 0, 32); drawPlace(g, 'oak', 128, 32);
    const u = (k / 6) * 2, x = pingpong(u, 4.4, 8);
    if (u < 1) bTrain(g, 'tank', x, 3, 1, [{ k: 'grain' }]);
    else bTrain(g, 'tank', x - trainLen({ cars: [{ k: 'grain' }] }), 3, -1, [{ k: 'grain' }], null, true);
  } },
  { title: STR.book.cargo[0], text: STR.book.cargo[1], loop: 6, draw(g, k) {
    bScene(g, B6, bLine(3, 2, 7)); drawPlace(g, 'farm', 0, 32); drawPlace(g, 'oak', 128, 32);
    const x = 4.4 + clamp((k - 1) / 3, 0, 1) * 3.6, full = k < 4.2;
    bTrain(g, 'tank', x, 3, 1, [{ k: 'grain', load: full ? 1 : null }]);
    const st = k < 1 ? 3 : 2, s = spr('grain'); g.fillStyle = 'rgba(29,26,22,.85)'; g.fillRect(0, 55, 22, 9); g.drawImage(s, 1, 56); RDG.text(g, String(st), 14, 57, '#f6dfa6');
    if (k > 4.2) { const up = (k - 4.2) * 8, txt = '+' + (TUNE.pay + 3); g.fillStyle = C.k; g.fillRect(118, 40 - up, RDG.textWidth(txt) + 2, 7); RDG.text(g, txt, 119, 41 - up, C.y); }
  } },
  { title: STR.book.land[0], text: STR.book.land[1], loop: 6, draw(g, k) {
    const rows = ['...hh.w...', '...hh.w...', '...hh.w...', '...hh.w...', '...hh.w...', '...hh.w...'];
    bScene(g, rows, bLine(2, 0, 9));
    const x = -1 + k / 6 * 12;
    bTrain(g, 'express', x, 2, 1, [{ k: 'people', load: 1 }, { k: 'people', load: 1 }], fx => fx >= 3 && fx < 5);
  } },
  { title: STR.book.switch[0], text: STR.book.switch[1], loop: 8, draw(g, k) {
    // a T at (5,1): track from the left, on to the right, and down
    const tr = bLine(1, 0, 9); tr['5,1'] = 2 | 4 | 8; for (let y = 2; y <= 5; y++) tr['5,' + y] = 1 | (y < 5 ? 4 : 0);
    bScene(g, B6, tr);
    const down = k >= 4, kk = k % 4, X = 5 * T, Y = T;
    g.fillStyle = C.k; g.fillRect(X + 6, Y + 6, 4, 4); g.fillStyle = C.y; g.fillRect(X + 7, Y + 7, 2, 2);
    const m = down ? [8, 12] : [12, 8]; g.fillStyle = C.k; g.fillRect(X + m[0] - 2, Y + m[1] - 2, 4, 4); g.fillStyle = C.y; g.fillRect(X + m[0] - 1, Y + m[1] - 1, 2, 2);
    const s = kk / 4 * 7.5;   // tiles travelled from x = 0
    if (!down || s < 5.5) bTrain(g, 'tank', s, 1, 1, [{ k: 'coal', load: 1 }]);
    else { const along = s - 5.5; const v = [{ eng: true, x: X + 8, y: Y + 8 + along * T, ang: Math.PI / 2 }, { car: { k: 'coal', load: 1 }, x: X + 8, y: Y + 8 + (along - SP) * T, ang: Math.PI / 2 }]; for (const q of v) if (q.y > Y + 8) drawVehicle(g, q, 'tank'); else drawVehicle(g, { ...q, x: X + 8 - (Y + 8 - q.y), y: Y + 8, ang: 0 }, 'tank'); }
    if (kk < .6) { g.strokeStyle = C.y; g.lineWidth = 1; g.strokeRect(X + .5, Y + .5, T - 1, T - 1); }
  } },
  { title: STR.book.port[0], text: STR.book.port[1], loop: 8, draw(g, k, now) {
    const rows = ['......bsss', '......bsss', '......bsss', '......bsss', '......bsss', '......bsss'];
    bScene(g, rows, bLine(2, 0, 5));
    drawPlace(g, 'port', 4 * T, 0);
    for (let x = 6; x <= 8; x++) { g.fillStyle = '#b07a46'; g.fillRect(x * T, 1 * T + 3, T, 10); g.fillStyle = C.k; g.fillRect(x * T, T + 12, T, 1); }
    const sx = k < 3 ? 10.5 - k / 3 * 3 : k < 6 ? 7.5 : 7.5 + (k - 6) * 2, img = spr('ship', { flip: true });
    g.drawImage(img, Math.round(sx * T - 8), 2 * T - 1 + Math.round(Math.sin(now / 400)));
    const crates = k >= 3 ? 2 : 0, s = spr('goods'); for (let c = 0; c < crates; c++) g.drawImage(s, 6 * T + 2 + c * 9, T + 4);
    bTrain(g, 'mogul', 3.4 - clamp((k - 4) / 3, 0, 1) * 3, 2, -1, [{ k: 'goods', load: k > 4 ? 1 : null }, { k: 'coal' }]);
  } },
  { title: STR.book.drive[0], text: STR.book.drive[1], loop: 6, draw(g, k) {
    bScene(g, B6, bLine(3, 0, 9));
    const x = -1 + (k / 6) ** 2 * 12;
    bTrain(g, 'express', x, 3, 1, [{ k: 'people', load: 1 }]);
    for (let i = 0; i < 4; i++) { const px = (x - .2 - i * .4) * T, r = 1.5 + i; g.fillStyle = `rgba(240,240,236,${.8 - i * .18})`; g.fillRect(Math.round(px - r), Math.round(3 * T + 8 - r - i * 3), Math.round(r * 2), Math.round(r * 2)); }
    const lvl = Math.min(3, Math.floor(k / 1.6)); g.fillStyle = C.k; g.fillRect(4, 4, 40, 8); g.fillStyle = C.r; g.fillRect(5, 5, lvl / 3 * 38, 6);
  } },
];
let bookFrom = 'help';
const book = RDG.book({ w: BW * T, h: BH * T, pages: BOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? pickCard() : closeCard() });
function openBook(from) { bookFrom = from; openCard('<div id="book"></div>'); book.show($('#book'), 0); }
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('book.welcomeT')}</h2><p>${t('book.welcome', { n: BOOK.length })}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="book">${t('book.open')}</button></div>`);
}

// ---------- The loop ----------
let makeT = {}, last = 0, saveT = 0;
function step(dt) {
  for (const p of PLACES) {
    if (p.ship) continue;
    makeT[p.id] = (makeT[p.id] || 0) + dt;
    if (makeT[p.id] >= p.every) { makeT[p.id] = 0; G.stock[p.id] = Math.min(TUNE.stockMax, (G.stock[p.id] || 0) + 1); }
  }
  for (const tr of G.trains) stepTrain(tr, dt);
  stepShip(dt);
  const dr = driving && G.trains.find(x => x.id === driving);
  if (dr) {
    const e = placeVehicles(dr)[0]; camOn(e.x, e.y);
    if (dr.v > .1 && performance.now() - (dr.chuff || 0) > 600 / dr.v) { dr.chuff = performance.now(); SFX.chuff(); }
    const stopped = !(dr.throttle > 0) && dr.v < .05, b = $('#drive [data-drive="slower"], #drive [data-drive="back"]');
    if (b && (b.dataset.drive === 'back') !== stopped) renderDrive();
    const m = $('#drive .speed i'); if (m) m.style.width = (dr.v / ENGINES[dr.kind].speed * 100) + '%';
  }
  if ((saveT += dt) > 4) { saveT = 0; save(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  const running = screen === 'play' && G && !cardOpen() && $('#help').hidden;
  if (running) { try { step(dt); } catch (e) { console.error(e); } }
  for (const p of L.puffs) p.t += dt;
  L.puffs = L.puffs.filter(p => p.t < .85).slice(-80);
  for (const f of L.fx) f.t += dt;
  L.fx = L.fx.filter(f => f.t < 1.4);
  if (!$('#msg').hidden && now > msgUntil) $('#msg').hidden = true;
  try { draw(now, dt); } catch (e) { console.error(e); }
}

// ---------- Input ----------
// Zoo Doom's: a drag looks around and a tap acts when the finger comes up,
// except with Track and Take up, where a drag lays or lifts track as it goes
// and the view slides along near the edges. Two fingers pinch to zoom.
const tileAt = e => { const r = cv.getBoundingClientRect(); return { fx: (e.clientX - r.left) / r.width * VW + cam.x / T, fy: (e.clientY - r.top) / r.height * VH + cam.y / T }; };
let painting = null, drag = null, pinch = null;
const fingers = new Map();
const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
cv.addEventListener('pointerdown', e => {
  if (cardOpen() || screen !== 'play') return;
  if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size >= 2) { drag = null; painting = null; pinch = { d0: spread().d, z0: S.zoom || 1 }; return; }
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  cur.on = false; cur.lay = false; cv.focus({ preventScroll: true });
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  if (!driving && (tool === 'track' || tool === 'up') && inMap(x, y)) {
    painting = { id: e.pointerId, at: idx(x, y), moved: false };
    if (tool === 'up') { takeUp(idx(x, y)); painting.moved = true; }
    return;
  }
  drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
});
cv.addEventListener('pointermove', e => {
  if (cardOpen()) { painting = null; drag = null; return; }
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && fingers.size >= 2) { const p = spread(); setZoom(pinch.z0 * p.d / pinch.d0, p.x, p.y); return; }
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  if (e.pointerType === 'mouse') hover = inMap(x, y) ? { x, y } : null;
  if (drag && drag.id === e.pointerId) {
    const k = cv.width / cv.clientWidth, dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved && !driving) { cam.x = drag.cx - dx * k; cam.y = drag.cy - dy * k; camClamp(); }
    return;
  }
  if (painting && painting.id === e.pointerId && inMap(x, y)) {
    const r = cv.getBoundingClientRect(), ex = (e.clientX - r.left) / r.width, ey = (e.clientY - r.top) / r.height, s = 3;
    if (ex < .06) cam.x -= s; if (ex > .94) cam.x += s; if (ey < .06) cam.y -= s; if (ey > .94) cam.y += s; camClamp();
    const i = idx(x, y); if (i === painting.at) return;
    painting.moved = true;
    if (tool === 'track') { const got = layTo(painting.at, i); painting.at = got; if (got !== i) painting = null; }
    else { takeUp(i); painting.at = i; }
  }
});
cv.addEventListener('pointerup', e => {
  fingers.delete(e.pointerId);
  if (pinch) { if (fingers.size < 2) { pinch = null; save(); } return; }
  if (painting && painting.id === e.pointerId) {
    const p = painting; painting = null;
    if (!p.moved) tapMap(tx(p.at) + .5, ty(p.at) + .5);
    save(); return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag; drag = null;
  if (d.moved || cardOpen()) return;
  const { fx, fy } = tileAt(e); tapMap(fx, fy);
});
cv.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); drag = null; painting = null; pinch = null; });
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('wheel', e => { if (screen !== 'play') return; e.preventDefault(); if (e.ctrlKey) { setZoom((S.zoom || 1) * Math.exp(-e.deltaY / 100), e.clientX, e.clientY); return; } if (driving) return; cam.x += e.deltaX || (e.shiftKey ? e.deltaY : 0); cam.y += e.shiftKey ? 0 : e.deltaY; camClamp(); }, { passive: false });
$('#zoomIn').addEventListener('click', () => zoomStep(1));
$('#zoomOut').addEventListener('click', () => zoomStep(-1));
addEventListener('keydown', e => {
  if (cardOpen() || e.target.closest?.('input')) return;
  const k = e.key;
  if (screen !== 'play') return;
  if (k === 'h' || k === 'H') { toggleHelp(); return; }
  if (!$('#help').hidden) { if (k === 'Escape') toggleHelp(false); return; }
  if (k === '+' || k === '=') { zoomStep(1); return; }
  if (k === '-' || k === '_') { zoomStep(-1); return; }
  const onMap = document.activeElement === cv || document.activeElement === document.body || !!driving;
  if (driving) {
    const dr = G.trains.find(x => x.id === driving), stopped = dr && !(dr.throttle > 0) && dr.v < .05;
    const act = { ArrowUp: 'faster', ArrowDown: stopped ? 'back' : 'slower', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'whistle', Escape: 'out' }[k];
    if (act && (onMap || k === 'Escape' || k.startsWith('Arrow'))) { e.preventDefault(); driveAct(act); }
    return;
  }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (d && onMap) {
    e.preventDefault();
    if (cur.on) {
      const was = idx(cur.x, cur.y); cur.x = clamp(cur.x + d[0], 0, W - 1); cur.y = clamp(cur.y + d[1], 0, H - 1);
      const now = idx(cur.x, cur.y);
      if (cur.lay && tool === 'track' && now !== was && !layStep(was, now)) cur.lay = false;
      if (cur.lay && tool === 'up') takeUp(now);
    } else { cur.x = clamp(Math.floor(cam.x / T + (VW - IN.r / T) / 2), 0, W - 1); cur.y = clamp(Math.floor(cam.y / T + VH / 2), 0, H - 1); }
    cur.on = true; camKeep(cur.x, cur.y); return;
  }
  if ((k === ' ' || k === 'Enter') && onMap) {
    e.preventDefault();
    if (!cur.on) { cur.on = true; cur.x = clamp(Math.floor(cam.x / T + (VW - IN.r / T) / 2), 0, W - 1); cur.y = clamp(Math.floor(cam.y / T + VH / 2), 0, H - 1); return; }
    const i = idx(cur.x, cur.y);
    if (tool === 'track') { if (!cur.lay && conns(maskAt(i)).length === 3) { flipSwitch(i); return; } cur.lay = !cur.lay; if (!cur.lay) save(); return; }
    if (tool === 'up') { cur.lay = !cur.lay; if (cur.lay) takeUp(i); else save(); return; }
    tapMap(cur.x + .5, cur.y + .5); return;
  }
  if (k === 'Escape') { if (tool !== 'look') setTool('look'); cur.lay = false; return; }
  if (/^[1-4]$/.test(k)) { setTool(TOOLS[+k - 1]); return; }
  if (k === 't' || k === 'T') { const n = (TOOLS.indexOf(tool === 'place' ? 'trains' : tool) + 1) % TOOLS.length; setTool(TOOLS[n]); }
});
RDG.noZoom(() => screen === 'play' && !cardOpen(), ['#cv']);
RDG.pad({ a: ' ', b: 'Escape', x: 't', y: 'h', select: 'h', start: 'Enter' });

// the line is saved every few seconds while it runs, and when the page goes away
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// ---------- Start ----------
hud(); resize(); pickCard();
requestAnimationFrame(frame);
