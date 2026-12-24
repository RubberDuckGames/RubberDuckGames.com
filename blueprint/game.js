// Blueprint (working title), Trello #66: a kid tester's idea, a game about
// designing and building buildings. Version 1, built 12 Dec. Randi's answers
// for the tester the same day: switch between a top-down plan to design and
// a side view to decorate; clients ask for a building; it has to stand up;
// rooms inside.
//
// How it's its own game next to its cousins (Zoo Doom's builder and exhibit
// designer, Conquest's map maker, the Free build card #6): the building has
// floors, and the two views are one building. The floor plan is one floor at
// a time, seen from above as a blueprint. Decorate is a dollhouse cut open at
// the front, showing the front room of each column; Further back looks one
// row deeper. A room is a patch of one kind of floor, so its walls and doors
// draw themselves.
//
// What stands up is real and never said up front: a square needs a square
// under it, or one beside it that has one (a one-square overhang, like a
// balcony), and each floor needs stairs from the floor below. The shake test
// shows it: whatever has nothing holding it falls, comes back marked, and
// stays marked until it's fixed. Nobody loses.
//
// Full screen with zoom, and Walk through (12 Dec): Randi wants the games
// full screen with zoom, and a kid tester asked to walk through the house in
// first person. The floor plan and Decorate now fill the window, the panel
// floats over them, and Walk through is a third view: a raycaster on the
// same grid (`renderWalk`), where the walls between rooms are the cell
// edges the plan draws, doorways are open, and stairs go up and down.
//
// The yard (12 Dec, Randi's ask: landscape the grounds round the house):
// on the plan's ground floor, the lot's empty squares take a path,
// flowers, a bush, a tree, a pond or a fence (`YARD`, `b.yard`). Room
// squares are never yard; drawing a room over yard clears it. The side view
// shows what's in front of the house, and whatever has no house behind it.
//
// Hidden corgis (12 Dec, a kid tester's ask: "it's not a game of mine
// without them"): three on every lot, never mentioned in the game. One
// peeks over a bush in the side view, one hides behind a piece of
// furniture with its tail and ears showing, and one is a chalk doodle on
// the street of the floor plan. Tap one (or Space with the cursor on it)
// and it barks and sits out in the open. They're Bread and Crumb from Bread
// the Corgi, copied as Feed the Fart copied them.
//
// Drawn like the other pixel games (RDG.sprite, RDG.tile, smoothing off).
// The clients are animals. Every number is ours, in TUNE, ITEMS and JOBS.
// Every string is in STR.

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- Words ----------
const STR = {
  title: 'Blueprint',
  // the home card's line, which lives on the title screen now (23 Dec)
  titleText: 'Design homes for picky clients. Draw the floor plan from above, then look from the side to put beds, stoves and windows in every room. Give the house a shake: anything with nothing under it falls down. Then walk through it in first person. A kid tester\'s idea.',
  play: 'Play', allGames: '← All games', back: 'Back',
  pickFile: 'Pick a file',
  fileNew: 'Nobody has moved in yet',
  fileSum: '{n} of {of} clients moved in · {s} ★',
  canvas: 'The building',
  views: { plan: 'Floor plan', side: 'Decorate', walk: 'Walk through' },
  upstairs: 'Upstairs', downstairs: 'Downstairs',
  walkEmpty: 'Draw some rooms first, then walk through them.',
  walkWhere: 'Floor {n}',
  floor: 'Floor {n}',
  up: 'Up a floor', down: 'Down a floor',
  rowFront: 'Front rooms',
  rowBack: '{n} rows back',
  rowBack1: '1 row back',
  nearer: 'Nearer', further: 'Further back',
  rooms: { l: 'Living room', k: 'Kitchen', b: 'Bedroom', t: 'Bathroom', h: 'Hallway', s: 'Stairs', p: 'Shop' },
  erase: 'Erase', takeOut: 'Take out',
  yardT: 'Yard',
  yard: { p: 'Path', f: 'Flowers', b: 'Bush', t: 'Tree', w: 'Pond', n: 'Fence' },
  yardOnly: 'The yard goes on the ground floor.',
  items: { bed: 'Bed', sofa: 'Sofa', stove: 'Stove', fridge: 'Fridge', table: 'Table', toilet: 'Toilet', tub: 'Bathtub', counter: 'Counter', shelf: 'Bread shelf', plant: 'Plant', lamp: 'Lamp', window: 'Window', picture: 'Picture' },
  paint: { roof: 'Roof', walls: 'Walls' },
  colors: { red: 'Red', blue: 'Blue', green: 'Green', brown: 'Brown', grey: 'Grey', white: 'White', yellow: 'Yellow', brick: 'Brick', sky: 'Blue', pink: 'Pink' },
  costEach: '${c}',
  test: 'Shake test',
  show: 'Show the client',
  spent: 'Spent ${s} of ${b}',
  spentFree: 'Spent ${s}',
  wantsT: 'What {who} wants',
  want: { floors: 'Floors', stairs: 'Stairs up', roof: '{c} roof', room: '{r}', item: '{i}' },
  needRoom: 'Build a room here first, on the floor plan.',
  noRoomFloor: 'Draw a room on this floor first.',
  wrongRoom: 'That counts in a {r}.',
  fellOne: 'A piece fell down!',
  fell: '{n} pieces fell down!',
  fellWhy: 'They had nothing under them.',
  stands: 'It stands up!',
  empty: 'Draw some rooms first.',
  topLot: 'That\'s as high as this lot goes.',
  almostT: 'Almost!',
  almost: 'I still need these:',
  wobblyT: 'It fell down!',
  wobbly: 'Pieces fell off. The red ones need something under them.',
  keep: 'Keep building',
  movedT: '{who} moved in!',
  starDone: 'Built it',
  starStood: 'Stood up the first time',
  starBudget: 'On budget',
  nextClient: 'Next client',
  stay: 'Keep decorating',
  clientsT: 'Clients',
  clients: 'Clients',
  free: 'Free build',
  freeLine: 'Build anything. No client, no budget.',
  locked: 'After {who}',
  newClient: 'New',
  startBuilding: 'Start building',
  others: 'Other clients',
  lot: 'Lot: {w} × {d} squares',
  plotT: 'Pick a lot',
  plots: { small: 'Small', medium: 'Medium', big: 'Big', ranch: 'Ranch' },
  plotNow: 'This one',
  plotTooSmall: 'Too small for what\'s built',
  budget: 'Budget: ${b}',
  corgi: ['Woof! A corgi was hiding there!', 'Woof! You found a corgi!', 'Yip! Found one!'],
  corgisFound: 'Corgis found: {n} of {of}',
  zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  helpTitle: 'How it works',
  closeHelp: 'Close help',
  who: {
    bunny: { name: 'Bunny', ask: 'I need a little home: a bedroom with a bed, a kitchen with a stove, and a bathroom with a toilet.', thanks: 'It\'s perfect! Hop hop!' },
    turtle: { name: 'Turtle', ask: 'A house all on one floor, please, with a living room and a bathtub, a green roof, and a pond to swim in!', thanks: 'Worth the wait.' },
    bears: { name: 'The Bears', ask: 'Two floors, with two bedrooms and three beds: big, middle and little.', thanks: 'And every bed is just right.' },
    cat: { name: 'Cat the baker', ask: 'A bakery with a counter and a bread shelf, and my home with it. Two floors!', thanks: 'Fresh bread for everyone!' },
    giraffe: { name: 'Giraffe', ask: 'My lot is tiny, so build up! Four floors, and lots of windows to look out of.', thanks: 'What a view!' },
    owl: { name: 'The Owls', ask: 'A tall tower for the whole family: five floors, three bedrooms and a blue roof.', thanks: 'Whoo! It\'s wonderful.' },
  },
  help: [
    '<b>Floor plan:</b> pick a room, then drag a box on the lot to draw it. Squares of one kind that touch are one room, and the walls and doors draw themselves.',
    'A <b>hallway</b> joins rooms: it gets a doorway into every room it touches.',
    '<b>Up a floor</b> and <b>Down a floor</b> change which floor you draw. The floor below shows faintly.',
    'Every floor needs <b>stairs</b> from the floor below.',
    '<b>Yard:</b> on Floor 1, drag paths, flowers, bushes, trees, a pond or a fence onto the empty part of the lot.',
    '<b>Decorate:</b> look from the side and put things in the rooms. A thing counts in its own room: a bed in a bedroom, a stove in a kitchen.',
    '<b>Further back</b> shows the rooms behind the front ones.',
    '<b>Walk through:</b> walk around inside the house. The arrow keys or the stick walk and turn. On stairs, Upstairs and Downstairs take you to the next floor.',
    '<b>Shake test:</b> anything with nothing under it falls. One square can stick out past the square below it.',
    '<b>Show the client</b> when it\'s done. Stars: built it, stood up the first time, on budget.',
    '<b>+</b> and <b>−</b> zoom in and out. Pinch zooms too, and two fingers move the view.',
    'Keys: arrows move, Space draws or places, V switches the view, [ and ] change the floor or the row, T is the shake test, + and - zoom, H is help.',
  ],
  book: {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How to play',
    start: 'Start playing',
    welcomeT: 'Welcome!',
    welcome: 'New here? How to play is {n} short pictures.',
    client: ['A client', 'Someone needs a home. Their bubble shows what they want.'],
    plan: ['Floor plan', 'Drag a box to draw each room from above.'],
    decorate: ['Decorate', 'Look from the side and put things in the rooms.'],
    up: ['Going up', 'Stairs go up from the floor below.'],
    shake: ['Shake test', 'Anything with nothing under it falls.'],
    walk: ['Walk through', 'Walk around inside the house you built.'],
    move: ['Move in', 'Show the client. If it\'s all there, they move in!'],
  },
};
const t = (key, v = {}) => {
  let s = key.split('.').reduce((o, k) => o?.[k], STR);
  if (Array.isArray(s)) s = pick(s);
  if (typeof s !== 'string') return key;
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
};

// ---------- Tuning ----------
const TUNE = {
  room: 5,       // a square of room on the plan
  stairs: 10,    // a square of stairs
};
const T = 16;        // a square on the plan, a column in the side view
// rows from the back of a lot to the front, for builds from before lots had
// their own depth (`b.dp`, 12 Dec) and the picture book's little house
const DEPTH = 6;
const MAXF = 6;      // floors a lot can hold
const FH = 32;       // a floor's height in the side view

// Room kinds: the plan's floor and the side view's back wall
const ROOMS = {
  l: { icon: 'sofa', wall: '#ecd8b0', floor: '#b0864e' },
  k: { icon: 'stove', wall: '#f4e8a4', floor: '#e2e2d8' },
  b: { icon: 'bed', wall: '#d2c4ee', floor: '#9c7cc0' },
  t: { icon: 'tub', wall: '#c4e6f2', floor: '#e2eef2' },
  p: { icon: 'counter', wall: '#f6cccc', floor: '#c07050' },
  // a hallway (12 Dec, a kid tester's ask): a room that joins rooms, with a
  // doorway into each room it touches, the same as any two rooms that touch
  h: { icon: 'hall', wall: '#e8e2d4', floor: '#a8784a' },
  s: { icon: 'stairs', wall: '#d8d0c2', floor: '#8a7a68' },
};
const ROOM_KEYS = ['l', 'k', 'b', 't', 'p', 'h', 's'];
// the yard: what can go on an empty square of the lot, on the ground floor
const YARD = { p: { cost: 2 }, f: { cost: 2 }, b: { cost: 3 }, t: { cost: 4 }, w: { cost: 3 }, n: { cost: 2 } };
const YARD_KEYS = Object.keys(YARD);
// Things for the rooms. room: the kind it counts in (none: anywhere);
// wall: hangs on the back wall, so a room has one floor thing and one wall
// thing in each square.
const ITEMS = {
  bed: { room: 'b', cost: 15 }, sofa: { room: 'l', cost: 15 }, lamp: { cost: 5 }, plant: { cost: 5 },
  stove: { room: 'k', cost: 15 }, fridge: { room: 'k', cost: 10 }, table: { cost: 10 },
  toilet: { room: 't', cost: 10 }, tub: { room: 't', cost: 15 },
  counter: { room: 'p', cost: 15 }, shelf: { room: 'p', cost: 10 },
  window: { wall: true, cost: 10 }, picture: { wall: true, cost: 5 },
};
const ITEM_KEYS = Object.keys(ITEMS);
const ROOF = { red: '#c8402e', blue: '#3a62b8', green: '#3f8a3a', brown: '#7a4a26', grey: '#6b6e74' };
const WALLS = { white: '#f2eee4', yellow: '#f0d070', brick: '#b85a3a', sky: '#8fb8e0', pink: '#f0a8c0' };

// The clients, in order; each opens once the one before has moved in.
// w: the lot's width in squares. Budgets are ours, about a tidy build plus a
// little room.
const JOBS = [
  { id: 'bunny', dp: 12, w: 8, floors: 1, budget: 200, rooms: { b: 1, k: 1, t: 1 }, items: { bed: 1, stove: 1, toilet: 1 } },
  { id: 'turtle', dp: 12, w: 10, floors: 1, budget: 320, rooms: { l: 1, b: 1, k: 1, t: 1 }, items: { sofa: 1, bed: 1, stove: 1, tub: 1 }, roof: 'green', yard: { w: 1 } },
  { id: 'bears', dp: 12, w: 8, floors: 2, budget: 450, rooms: { b: 2, k: 1, l: 1, t: 1 }, items: { bed: 3, stove: 1, sofa: 1, toilet: 1 } },
  { id: 'cat', dp: 12, w: 6, floors: 2, budget: 400, rooms: { p: 1, k: 1, b: 1, t: 1 }, items: { counter: 1, shelf: 1, stove: 1, bed: 1, toilet: 1 } },
  { id: 'giraffe', dp: 6, w: 4, floors: 4, budget: 450, rooms: { l: 1, k: 1, b: 1, t: 1 }, items: { window: 4, bed: 1, stove: 1, sofa: 1, tub: 1 } },
  { id: 'owl', dp: 12, w: 6, floors: 5, budget: 700, rooms: { b: 3, k: 1, l: 1, t: 1 }, items: { bed: 3, window: 5, stove: 1, toilet: 1, sofa: 1 }, roof: 'blue' },
];
// Free build's lot is picked (12 Dec, a kid tester: the lots were small
// next to the land he lives on). The ranch is 48 x 32 squares; zoom and
// scrolling get round it.
const PLOTS = { small: { w: 12, dp: 8 }, medium: { w: 20, dp: 14 }, big: { w: 32, dp: 20 }, ranch: { w: 48, dp: 32 } };
const FREE = { id: 'free', w: 12, dp: 8, free: true };
const jobById = id => id === 'free' ? FREE : JOBS.find(j => j.id === id);

// ---------- The save ----------
const KEY = 'blueprint';
const DEF = () => ({ at: 'bunny', builds: {}, stars: {}, corgis: {} });
const DEV = { sound: true, seenHelp: false, zoom: 1 };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign(DEF(), DEV, store.settings());
let me = null;
function save() { store.save(me, S); }
const newBuild = (w, dp = DEPTH) => ({ w, dp, floors: Array(MAXF).fill('.'.repeat(w * dp)), yard: '.'.repeat(w * dp), items: [], roof: 'red', walls: 'white', fell: false, wobbly: [], moved: false });
// A lot keeps its own size once it's started (Free build's is picked). A
// client's lot from before lots got roomier (12 Dec) grows at the back, so
// what was built stays the same distance from the street.
const buildFor = job => {
  let b = S.builds[job.id];
  if (!b || !b.w || b.floors?.length !== MAXF) b = S.builds[job.id] = newBuild(job.w, job.dp);
  if (!b.dp) b.dp = DEPTH;
  if (b.yard?.length !== b.w * b.dp) b.yard = '.'.repeat(b.w * b.dp);   // a build from before the yard
  if (!job.free && (b.dp < job.dp || b.w < job.w)) resizeBuild(b, Math.max(b.w, job.w), Math.max(b.dp, job.dp));
  return b;
};
// Make a lot w x dp: squares keep their place across, and their distance
// from the street. False (and nothing changes) if anything built would end
// up outside it.
const canResize = (b, w, dp) => { const c = structuredClone(b); return resizeBuild(c, w, dp); };
function resizeBuild(b, w, dp) {
  const shift = dp - b.dp, moved = (x, d) => ({ x, d: d + shift });
  const fits = (x, d) => { const m = moved(x, d); return m.x < w && m.d >= 0 && m.d < dp; };
  for (let f = 0; f < MAXF; f++) for (let i = 0; i < b.floors[f].length; i++) if (b.floors[f][i] !== '.' && !fits(i % b.w, i / b.w | 0)) return false;
  for (let i = 0; i < b.yard.length; i++) if (b.yard[i] !== '.' && !fits(i % b.w, i / b.w | 0)) return false;
  const remap = str => { const out = Array(w * dp).fill('.'); for (let i = 0; i < str.length; i++) if (str[i] !== '.') { const m = moved(i % b.w, i / b.w | 0); out[m.d * w + m.x] = str[i]; } return out.join(''); };
  b.floors = b.floors.map(remap); b.yard = remap(b.yard);
  for (const it of b.items) it.d += shift;
  b.wobbly = (b.wobbly || []).map(p => ({ ...p, d: p.d + shift }));
  b.w = w; b.dp = dp;
  return true;
}
const unlocked = i => i === 0 || !!S.stars[JOBS[i - 1].id];

// ---------- Sound ----------
const tone = RDG.sound({ on: () => S.sound, type: 'square', vol: .045 });
const SFX = {
  place: () => tone(660, .05),
  erase: () => tone(300, .06, 'triangle'),
  pick: () => tone(880, .04),
  thud: () => tone(110, .25, 'triangle', 0, .08, 50),
  rumble: () => { for (let i = 0; i < 8; i++) tone(70 + (i % 2) * 20, .1, 'sawtooth', i * .09, .03); },
  fall: () => tone(520, .45, 'square', 0, .04, 90),
  yay: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', i * .11)),
  no: () => tone(220, .2, 'triangle'),
  bark: () => { tone(620, .06, 'square', 0, .06, 820); tone(700, .08, 'square', .12, .06, 940); },
};

// ---------- Pixel art ----------
const C = {
  k: '#1b1410', w: '#fbf8ef', W: '#cfcac0', g: '#a4a9ae', G: '#62676d', h: '#8a5a2e', H: '#5e3a1a',
  b: '#4a7fd0', B: '#2f5aa0', r: '#d0453a', R: '#8e2a22', y: '#f2c230', Y: '#c8961a', e: '#5aa83a', E: '#2f6b22',
  q: '#9be0f0', o: '#f08a24', p: '#f0a0b8', P: '#c06a8a', t: '#f0d8a0', n: '#c8843a', s: '#f0c8a0', u: '#d9b070',
};
const ART = {
  bed: ['hh............', 'hH............', 'hHww..........', 'hHwwbbbbbbbbbb', 'hHbbbbbbbbbbbb', 'hHBBBBBBBBBBBB', 'hhhhhhhhhhhhhh', 'H............H'],
  sofa: ['..rrrrrrrrrr..', '.rrrrrrrrrrrr.', '.rrrrrrrrrrrr.', 'rrRRRRRRRRRRrr', 'rrrrrrrrrrrrrr', 'RRRRRRRRRRRRRR', 'H............H'],
  stove: ['GGGGGGGGGGGG', 'GkkGGGGGGkkG', 'GGGGGGGGGGGG', 'gggggggggggg', 'gyyyyyyyyyyg', 'gykkkkkkkkyg', 'gykkooookkyg', 'gykkkkkkkkyg', 'gyyyyyyyyyyg', 'gggggggggggg', 'G..........G'],
  fridge: ['wwwwwwwww', 'wwwwwwwgw', 'wwwwwwwgw', 'wwwwwwwww', 'WWWWWWWWW', 'wwwwwwwww', 'wwwwwwwgw', 'wwwwwwwgw', 'wwwwwwwgw', 'wwwwwwwww', 'wwwwwwwww', 'wwwwwwwww', 'wwwwwwwww', 'WWWWWWWWW'],
  toilet: ['wwww.....', 'wwww.....', 'WWWW.....', 'wwww.....', 'wwwwwwwww', 'wWWWWWWWw', '.wwwwwww.', '..wwwww..', '..wwwww..', '..WWWWW..'],
  tub: ['G.............', 'GG............', '.G............', 'wwwwwwwwwwwwww', 'wqqqqqqqqqqqqw', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', '.WWWWWWWWWWWW.', '.y..........y.'],
  table: ['hhhhhhhhhhhh', 'HHHHHHHHHHHH', '.h........h.', '.h........h.', '.h........h.', '.h........h.'],
  plant: ['...e....', '.e.ee.e.', '.eeEee..', 'eeEeeEe.', '.eeEee.e', '..eEe...', '...E....', '.oooooo.', '.oooooo.', '..oooo..', '..oooo..'],
  lamp: ['..yyy..', '.yyyyy.', 'yyyyyyy', 'YYYYYYY', '...G...', '...G...', '...G...', '...G...', '...G...', '...G...', '...G...', '.GGGGG.'],
  counter: ['.......GGGG...', '.......GqqG...', '.......GGGG...', '......GGGGGG..', 'hhhhhhhhhhhhhh', 'HHHHHHHHHHHHHH', 'hhhhhhhhhhhhhh', 'hhpphhpphhpphh', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', 'HHHHHHHHHHHHHH'],
  shelf: ['hhhhhhhhhhhh', 'h..........h', 'h.ttn..tnn.h', 'hhhhhhhhhhhh', 'h..........h', 'h.nnt.nntt.h', 'hhhhhhhhhhhh', 'h..........h', 'h.tnn..ntn.h', 'hhhhhhhhhhhh', 'h..........h', 'hhhhhhhhhhhh'],
  window: ['wwwwwwwwwwww', 'wqqqqqwqqqqw', 'wqwqqqwqqqqw', 'wqqwqqwqqqqw', 'wqqqqqwqqqqw', 'wwwwwwwwwwww', 'wqqqqqwqqqqw', 'wqqqqqwqwqqw', 'wqqqqqwqqwqw', 'wqqqqqwqqqqw', 'wwwwwwwwwwww'],
  picture: ['yyyyyyyyyy', 'yqqqqqqqqy', 'yqqqqyqqqy', 'yqqqyyyqqy', 'yqeeyyyeey', 'yeeeeeeeey', 'yyyyyyyyyy'],
  hall: ['.hhhhhhhh.', '.hHHHHHHh.', '.hHhhhhHh.', '.hHhhhhHh.', '.hHhhhhHh.', '.hHhhhyHh.', '.hHhhhhHh.', '.hHhhhhHh.', '.hHHHHHHh.', 'rrrrrrrrrr', 'rRrRrRrRrr'],
  stairs: ['.........hhh', '.........hHh', '......hhhhHh', '......hHHHHh', '...hhhhHHHHh', '...hHHHHHHHh', 'hhhhHHHHHHHh', 'hHHHHHHHHHHh', 'hhhhhhhhhhhh'],
  erase: ['....wwwwwww', '...wppppppw', '..wppppppwW', '.wppppppwWW', 'wwwwwwwwWW.', 'wWWWWWWWW..'],
  takeOut: ['.....s.....', '..s.ss.s...', '..ssssss.s.', '..sssssssss', '.sssssssss.', 'sssssssss..', '.ssssssss..', '..ssssss...'],
  floors: ['.....rr.....', '...rrrrrr...', '.rrrrrrrrrr.', 'rrrrrrrrrrrr', '.wwwwwwwwww.', '.wqqwwwwqqw.', '.wqqwwwwqqw.', '.wwwwwwwwww.', '.WWWWWWWWWW.', '.wqqwwwwqqw.', '.wqqwhhwqqw.', '.wwwwhhwwww.'],
  roof: ['.....rr.....', '...rrrrrr...', '.rrRRRRRRrr.', 'rrrrrrrrrrrr', 'RRRRRRRRRRRR'],
  star: ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
  bunny: ['.ww.ww..', '.wp.wp..', '.wp.wp..', '.wp.wp..', 'wwwwwww.', 'wkwwwkw.', 'wwwpwww.', '.wwwww..', 'wwwwwwww', 'wwwwwww.', '.wwwww..', '.w...w..'],
  turtle: ['....hhhh....', '...hHhhHh...', '..hhhHHhhh..', 'eehHhhhhHhh.', 'ekeHhhhhhHh.', 'eeehhhhhhhh.', '..eeeeeeeee.', '..ee....ee..'],
  bears: ['.hh.....hh.', 'hHhhhhhhhHh', '.hhhhhhhhh.', '.hkhhhhhkh.', '.hhhtttthh.', '..hhtktth..', '...hhhhh...', '.hhhhhhhhh.', 'hhhhttthhhh', 'hhhhttthhhh', '.hhhhhhhhh.', '.hh.....hh.'],
  cat: ['o......o..', 'oo....oo..', 'oooooooo..', 'okoooook..', 'oooppooo..', '.oooooo...', '..wwww....', '.owwwwo...', 'owwwwwwo..', '.wwwwww..o', '.o....o.oo'],
  giraffe: ['..n.n.......', '..yyy.......', '.yykyy......', 'yyyyyy......', '..yyy.......', '..yny.......', '..yyy.......', '..yny.......', '..yyy.......', '..yyyyyyyy..', '..ynyynyyny.', '..yyyyyyyyyy', '..yyynyyyny.', '..y.y...y.y.', '..y.y...y.y.', '..n.n...n.n.'],
  owl: ['h........h', 'hh......hh', 'hhhhhhhhhh', 'hwwwhhwwwh', 'hwkwhhwkwh', 'hwwwyywwwh', 'hhhhyyhhhh', 'hutututuhh', '.utututuh.', '.hhhhhhhh.', '..y....y..'],
};
// Bread and Crumb, from Bread the Corgi (by way of Feed the Fart's copies,
// which already carry their own outline), and Bread as a chalk doodle: only
// her outline, in white
const CORGI = {
  bread: { rows: ['.............k....k....', '............kok..kok...', '............kookkook...', '............kopoopok...', '...........koooowoook..', '...........koooowoook..', '.kk........koooowwnook.', 'kwok.kkkkkkkoooowwwwwnk', 'koookoooooooooowwwwwwwk', '.kkoooooooooowwwwwwokk.', '.kooooooooooowwwwkkk...', '.kddooooooooowwwwk.....', '..kdddooowwwwwwwwk.....', '...kdddwwwwwwwwwk......', '...kddkkkkkkkook.......', '...kddk.....kook.......', '...kffk.....kffk.......', '....kk.......kk........'],
    pal: { k: '#1b1410', o: '#e8913a', d: '#c46a1f', w: '#fff6ea', p: '#f4a6a0', n: '#1d1410', f: '#fff6ea' } },
  crumb: { rows: ['..........k..k.....', '.........kDkkDk....', '.........kDDkDDk...', '.........kDpDDpDk..', '........kDDDsDDDk..', '.k......kDDDhDsssk.', 'kDk.kkkkkDDDDssssnk', 'kDDkDDDDDDDDDssskk.', '.kDDDDDDDDDDsssk...', '.kDDDDDDDDDDssk....', '..kDDDDDDDDssk.....', '..ksDkkkkkssk......', '..kssk...kssk......', '...kk.....kk.......'],
    pal: { D: '#2b2b33', p: '#f4a6a0', s: '#b8773a', h: '#ffffff', n: '#1d1410', k: '#0e0e12' } },
};
const DOODLE = { k: '#eef4ff' };
const corgiSpr = (k, doodle) => RDG.sprite(CORGI[k].rows, doodle ? DOODLE : CORGI[k].pal, { outline: false });
const spr = (k, colors = C) => CORGI[k] ? corgiSpr(k) : RDG.sprite(ART[k], colors);
const pics = new Map();
// 'room:k' is a room's picture: a square of its floor with its furniture on
// it, so a room never looks like the thing that goes in it
function picSrc(k, colors = C) {
  const key = k + (colors === C ? '' : '|' + (colors.r || ''));
  if (!pics.has(key)) {
    let c;
    if (k.startsWith('yard:')) {
      c = document.createElement('canvas'); c.width = T; c.height = T;
      c.getContext('2d').drawImage(YARD_TILE[k[5]](), 0, 0);
    } else if (k.startsWith('room:')) {
      const ch = k[5], s = spr(ROOMS[ch].icon), z = 20;
      c = document.createElement('canvas'); c.width = z; c.height = z;
      const g = c.getContext('2d');
      g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, z, z);
      g.drawImage(ROOM_TILE[ch](), 2, 2); g.drawImage(ROOM_TILE[ch](), 2, 4);
      const kk = Math.min(1, 14 / s.width);
      g.drawImage(s, (z - s.width * kk) / 2 | 0, (z - s.height * kk) / 2 | 0, s.width * kk | 0, s.height * kk | 0);
    } else c = spr(k, colors);
    pics.set(key, c.toDataURL());
  }
  return pics.get(key);
}
const ROOF_C = Object.fromEntries(Object.entries(ROOF).map(([k, v]) => [k, { ...C, r: v, R: shade(v, -40) }]));
function shade(hex, n) {
  const v = parseInt(hex.slice(1), 16), f = x => clamp(x + n, 0, 255);
  return '#' + [f(v >> 16), f(v >> 8 & 255), f(v & 255)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Plan tiles: each kind of room's floor, pale, on the blueprint
const ROOM_TILE = {
  l: () => RDG.tile('pl', T, T, (set, fill, r) => { fill(0, 0, T, T, '#ecd6a8'); for (let y = 3; y < T; y += 4) fill(0, y, T, 1, '#d6b880'); for (let i = 0; i < 6; i++) set(r() * T | 0, r() * T | 0, '#c8a670'); }),
  k: () => RDG.tile('pk', T, T, (set, fill) => { fill(0, 0, T, T, '#f6f2e2'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) fill(x * 4, y * 4, 4, 4, '#c8d8e4'); }),
  b: () => RDG.tile('pb', T, T, (set, fill, r) => { fill(0, 0, T, T, '#d4c6ee'); for (let i = 0; i < 22; i++) set(r() * T | 0, r() * T | 0, r() < .5 ? '#c2b0e2' : '#e2d8f6'); }),
  t: () => RDG.tile('pt', T, T, (set, fill) => { fill(0, 0, T, T, '#cdeaf4'); for (let i = 0; i < T; i += 4) { fill(i, 0, 1, T, '#a6d4e4'); fill(0, i, T, 1, '#a6d4e4'); } }),
  p: () => RDG.tile('pp', T, T, (set, fill) => { fill(0, 0, T, T, '#f8dada'); for (let x = 0; x < T; x += 8) fill(x, 0, 4, T, '#eebcbc'); }),
  h: () => RDG.tile('ph', T, T, (set, fill) => { fill(0, 0, T, T, '#e2c89c'); for (let y = 3; y < T; y += 4) fill(0, y, T, 1, '#ccae7c'); fill(4, 0, 8, T, '#d0566a'); fill(5, 0, 1, T, '#f2c230'); fill(10, 0, 1, T, '#f2c230'); }),
  // the runner goes the way the hallway runs
  hh: () => RDG.tile('phh', T, T, (set, fill) => { fill(0, 0, T, T, '#e2c89c'); for (let x = 3; x < T; x += 4) fill(x, 0, 1, T, '#ccae7c'); fill(0, 4, T, 8, '#d0566a'); fill(0, 5, T, 1, '#f2c230'); fill(0, 10, T, 1, '#f2c230'); }),
  s: () => RDG.tile('ps', T, T, (set, fill) => { fill(0, 0, T, T, '#ddd6c8'); for (let y = 1; y < T; y += 3) fill(0, y, T, 1, '#9a8c78'); }),
};
// The yard from above, pale like the rooms, on the blueprint
const YARD_TILE = {
  p: () => RDG.tile('yp', T, T, (set, fill, r) => { fill(0, 0, T, T, '#e4d2a4'); for (let i = 0; i < 7; i++) { const x = r() * 12 | 0, y = r() * 12 | 0; fill(x, y, 4, 3, '#cdb886'); } }),
  f: () => RDG.tile('yf', T, T, (set, fill, r) => { fill(0, 0, T, T, '#a8d48a'); for (let i = 0; i < 9; i++) { const x = 1 + r() * 13 | 0, y = 1 + r() * 13 | 0; fill(x, y, 2, 2, ['#e8455a', '#f2c230', '#f0a0c8', '#fbf8ef'][i % 4]); } }),
  b: () => RDG.tile('yb', T, T, (set, fill, r) => { fill(0, 0, T, T, '#a8d48a'); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const dx = x - 7.5, dy = y - 7.5; if (dx * dx + dy * dy < 40) set(x, y, r() < .3 ? '#2f6b22' : '#4e8a36'); } }),
  t: () => RDG.tile('yt', T, T, (set, fill, r) => { fill(0, 0, T, T, '#a8d48a'); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const dx = x - 7.5, dy = y - 7.5; if (dx * dx + dy * dy < 56) set(x, y, r() < .3 ? '#1f5a1a' : r() < .5 ? '#3f8a3a' : '#2f6b22'); } fill(7, 7, 2, 2, '#6b4226'); }),
  w: () => RDG.tile('yw', T, T, (set, fill, r) => { fill(0, 0, T, T, '#6cbce8'); fill(3, 4, 4, 1, '#bfe6fa'); fill(9, 10, 4, 1, '#bfe6fa'); fill(0, 0, T, 1, '#4a98c8'); }),
  n: () => RDG.tile('yn', T, T, (set, fill) => { fill(0, 0, T, T, '#a8d48a'); fill(0, 6, T, 2, '#8a5a2e'); fill(0, 10, T, 2, '#8a5a2e'); for (let x = 1; x < T; x += 5) fill(x, 3, 2, 11, '#c8964e'); }),
};
// The yard from the side, standing on the ground
const YARD_SIDE = {
  t: ['.....eeeee.....', '...eeeEeeeee....', '..eeeeeeeEeee...', '.eeEeeeeeeeeee..', '.eeeeeEeeeeEee..', 'eeeeeeeeeEeeeee.', 'eeEeeeeeeeeeeEe.', 'eeeeeEeeeeeeeee.', '.eeeeeeeEeeeee..', '.eeEeeeeeeeEee..', '..eeeeeEeeeee...', '....eeeeeee.....', '......hhh.......', '......hhh.......', '......hhh.......', '......hhh.......', '......hhh.......', '......hhh.......', '.....hhhhh......', '....hh...hh.....'],
  b: ['...eeeee....', '.eeeEeeeee..', 'eeEeeeeeEee.', 'eeeeeeEeeeee', '.eeeeeeeeee.'],
  f: ['.r..y..p..r.', 'rer.yey.pep.', '.e...e...e..', '.e...e...e..'],
  n: ['.w..w..w..w.', 'wwwwwwwwwwww', '.w..w..w..w.', 'wwwwwwwwwwww', '.w..w..w..w.', '.w..w..w..w.'],
};
const YARD_C = { ...C, e: '#4e9a3a', E: '#2f6b22', r: '#e8455a', p: '#f0a0c8', w: '#fbf8ef' };
// Side view back walls: the room's wallpaper, one per room and depth
// back: how many rows behind the front the room is (the shade stops at 5)
function wallTile(ch, back) {
  const k = Math.min(5, back);
  return RDG.tile('w' + ch + k, T, FH, (set, fill, r) => {
    const base = shade(ROOMS[ch].wall, -k * 10);
    fill(0, 0, T, FH, base);
    const dot = shade(base, -18);
    if (ch === 'b') for (let y = 2; y < FH; y += 6) for (let x = (y / 6 & 1) * 4; x < T; x += 8) set(x + 2, y, dot);
    if (ch === 'l') for (let x = 3; x < T; x += 8) fill(x, 0, 1, FH, dot);
    if (ch === 'k' || ch === 't') for (let y = 14; y < FH - 4; y += 4) for (let x = 0; x < T; x += 4) { fill(x, y, 4, 1, dot); fill(x, y, 1, 4, dot); }
    if (ch === 'p') for (let x = 0; x < T; x += 8) fill(x, 0, 4, 6, shade(base, -30));
    fill(0, FH - 6, T, 2, shade(ROOMS[ch].floor, -k * 6));
  });
}

// ---------- The building ----------
// b.floors[f] is a string of w x dp letters, row by row from the back
// (row 0) to the front (row dp-1, by the street); '.' is empty.
let job = JOBS[0], B = null;
const W = () => B.w;
const cellOf = (b, f, x, d) => (f < 0 || f >= MAXF || x < 0 || x >= b.w || d < 0 || d >= b.dp) ? '.' : b.floors[f][d * b.w + x];
// what's growing on a square of the lot ('.' grass)
const yardAt = (b, x, d) => (x < 0 || x >= b.w || d < 0 || d >= b.dp || !b.yard) ? '.' : b.yard[d * b.w + x];
function setYard(b, x, d, ch) {
  const i = d * b.w + x;
  if (b.yard[i] === ch || (ch !== '.' && b.floors[0][i] !== '.')) return false;
  b.yard = b.yard.slice(0, i) + ch + b.yard.slice(i + 1);
  return true;
}
function setCell(b, f, x, d, ch) {
  const i = d * b.w + x, row = b.floors[f];
  if (f === 0 && ch !== '.' && b.yard) setYard(b, x, d, '.');
  if (row[i] === ch) return false;
  b.floors[f] = row.slice(0, i) + ch + row.slice(i + 1);
  if (ch === '.') b.items = b.items.filter(it => !(it.f === f && it.x === x && it.d === d));
  return true;
}
const built = (b, f) => b.floors[f] && /[^.]/.test(b.floors[f]);
function topFloor(b) { for (let f = MAXF - 1; f >= 0; f--) if (built(b, f)) return f; return -1; }
const floorsUsed = b => b.floors.filter(r => /[^.]/.test(r)).length;

// rooms: squares of one kind that touch, per floor (kept while the floor's
// string is the same)
const regionCache = new Map();
function regions(b, f) {
  const row = b.floors[f], key = b.w + '|' + row;
  if (regionCache.has(key)) return regionCache.get(key);
  const w = b.w, id = new Array(row.length).fill(-1), list = [];
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '.' || id[i] >= 0) continue;
    const r = { ch: row[i], cells: [] }, n = list.length, todo = [i]; id[i] = n;
    while (todo.length) {
      const j = todo.pop(); r.cells.push(j);
      const x = j % w, d = j / w | 0;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + a, D = d + c, k = D * w + X;
        if (X >= 0 && X < w && D >= 0 && D < b.dp && id[k] < 0 && row[k] === r.ch) { id[k] = n; todo.push(k); }
      }
    }
    list.push(r);
  }
  const out = { id, list };
  if (regionCache.size > 400) regionCache.clear();
  regionCache.set(key, out);
  return out;
}

// What stands up: a square on the ground does; above it, a square with a
// square under it that stands, or one beside a square like that (one square
// can stick out). Everything else falls, and so does what's on top of it.
function unsupported(b) {
  const w = b.w, n = w * b.dp, out = [];
  let below = null;
  for (let f = 0; f < MAXF; f++) {
    const row = b.floors[f], direct = new Set();
    for (let i = 0; i < n; i++) if (row[i] !== '.' && (f === 0 || below.has(i))) direct.add(i);
    const ok = new Set(direct);
    if (f > 0) for (let i = 0; i < n; i++) {
      if (row[i] === '.' || ok.has(i)) continue;
      const x = i % w, d = i / w | 0;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => { const X = x + a, D = d + c; return X >= 0 && X < w && D >= 0 && D < b.dp && direct.has(D * w + X); })) ok.add(i);
    }
    for (let i = 0; i < n; i++) if (row[i] !== '.' && !ok.has(i)) out.push({ f, x: i % w, d: i / w | 0, ch: row[i] });
    below = ok;
  }
  return out;
}
// a floor above the ground needs stairs on the floor below, under one of its squares
const stairsTo = (b, f) => [...b.floors[f]].some((c, i) => c !== '.' && b.floors[f - 1][i] === 's');
const stairsOk = b => { for (let f = 1; f < MAXF; f++) if (built(b, f) && !stairsTo(b, f)) return false; return true; };

function cost(b) {
  let c = 0;
  for (const row of b.floors) for (const ch of row) if (ch !== '.') c += ch === 's' ? TUNE.stairs : TUNE.room;
  for (const it of b.items) c += ITEMS[it.k].cost;
  for (const ch of b.yard || '') if (ch !== '.') c += YARD[ch].cost;
  return c;
}
// what counts: a thing only counts in its own kind of room
const counts = (b, it) => !ITEMS[it.k].room || cellOf(b, it.f, it.x, it.d) === ITEMS[it.k].room;
function checks(j, b) {
  if (j.free) return [];
  const out = [], fu = floorsUsed(b);
  out.push({ k: 'floors', pic: 'floors', label: t('want.floors'), need: j.floors, have: fu, ok: fu >= j.floors });
  const rooms = {};
  for (let f = 0; f < MAXF; f++) for (const r of regions(b, f).list) rooms[r.ch] = (rooms[r.ch] || 0) + 1;
  for (const [ch, n] of Object.entries(j.rooms)) out.push({ k: 'room', ch, pic: 'room:' + ch, label: STR.rooms[ch], need: n, have: rooms[ch] || 0, ok: (rooms[ch] || 0) >= n });
  if (j.floors > 1 || fu > 1) { const ok = fu > 1 && stairsOk(b); out.push({ k: 'stairs', pic: 'stairs', label: t('want.stairs'), need: 1, have: ok ? 1 : 0, ok }); }
  const items = {};
  for (const it of b.items) if (counts(b, it)) items[it.k] = (items[it.k] || 0) + 1;
  for (const [k, n] of Object.entries(j.items)) out.push({ k: 'item', it: k, pic: k, label: STR.items[k], need: n, have: items[k] || 0, ok: (items[k] || 0) >= n });
  for (const [ch, n] of Object.entries(j.yard || {})) { const have = [...(b.yard || '')].filter(c => c === ch).length; out.push({ k: 'yard', ch, pic: 'yard:' + ch, label: STR.yard[ch], need: n, have, ok: have >= n }); }
  if (j.roof) out.push({ k: 'roof', pic: 'roof', colors: ROOF_C[j.roof], label: t('want.roof', { c: STR.colors[j.roof] }), need: 1, have: b.roof === j.roof ? 1 : 0, ok: b.roof === j.roof });
  return out;
}

// ---------- Drawing: the floor plan ----------
// a blueprint: blue paper with a grid, the lot dashed in white, the street
// along the bottom, the floor below faintly, this floor's rooms in pale
// colours with white walls, and a doorway between rooms that touch
const planSize = b => ({ w: (Math.max(b.w, 8) + 2) * T, h: (b.dp + 3) * T });
// Where the lot sits in a scene of o.size (full screen: bigger than the
// lot needs), centred in the part o.inset leaves (what the bar and the
// panel cover), in scene pixels
const NO_INSET = { l: 0, t: 0, r: 0, b: 0 };
function planLayout(b, o = {}) {
  const need = planSize(b), size = o.size || need, ins = o.inset || NO_INSET;
  const fw = size.w - ins.l - ins.r, fh = size.h - ins.t - ins.b;
  return { PW: size.w, PH: size.h, LX: ins.l + Math.round((fw - b.w * T) / 2), LY: ins.t + Math.max(0, Math.round((fh - need.h) / 2)) + T };
}
function drawPlan(g, b, o = {}) {
  const { PW, PH, LX, LY } = planLayout(b, o), f = o.f || 0, w = b.w;
  g.fillStyle = '#24548f'; g.fillRect(0, 0, PW, PH);
  for (let x = 0; x < PW; x += 8) { g.fillStyle = x % 16 ? '#2b5e9c' : '#3468a8'; g.fillRect(x, 0, 1, PH); }
  for (let y = 0; y < PH; y += 8) { g.fillStyle = y % 16 ? '#2b5e9c' : '#3468a8'; g.fillRect(0, y, PW, 1); }
  // the street
  const SY = LY + b.dp * T + 6;
  g.fillStyle = '#c9d4e2'; g.fillRect(0, SY, PW, 4);
  g.fillStyle = '#56606e'; g.fillRect(0, SY + 4, PW, 24);
  g.fillStyle = '#e8d070'; for (let x = 4; x < PW; x += 16) g.fillRect(x, SY + 14, 8, 2);
  // the lot
  g.fillStyle = '#ffffff';
  for (let x = LX - 2; x < LX + w * T + 2; x += 4) { g.fillRect(x, LY - 2, 2, 1); g.fillRect(x, LY + b.dp * T + 1, 2, 1); }
  for (let y = LY - 2; y < LY + b.dp * T + 2; y += 4) { g.fillRect(LX - 2, y, 1, 2); g.fillRect(LX + w * T + 1, y, 1, 2); }
  // the yard, on the ground floor: the lot's empty squares are grass, so
  // it reads as land you can use (12 Dec: a kid tester didn't know the lot
  // round the house was yard), with what's been planted on top
  if (f === 0) for (let d = 0; d < b.dp; d++) for (let x = 0; x < w; x++) {
    if (b.floors[0][d * w + x] !== '.') continue;
    const y = yardAt(b, x, d);
    if (y !== '.') g.drawImage(YARD_TILE[y](), LX + x * T, LY + d * T);
    else { g.fillStyle = (x + d) % 2 ? 'rgba(140,210,120,.22)' : 'rgba(140,210,120,.17)'; g.fillRect(LX + x * T, LY + d * T, T, T); }
  }
  // the floor below, faintly
  if (f > 0) for (let d = 0; d < b.dp; d++) for (let x = 0; x < w; x++) {
    const ch = cellOf(b, f - 1, x, d); if (ch === '.') continue;
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(LX + x * T, LY + d * T, T, T);
    if (ch === 's') { g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 2; y < T; y += 4) g.fillRect(LX + x * T + 2, LY + d * T + y, T - 4, 1); }
  }
  const row = b.floors[f], { id, list } = regions(b, f);
  for (let d = 0; d < b.dp; d++) for (let x = 0; x < w; x++) {
    const ch = row[d * w + x]; if (ch === '.') continue;
    const across = ch === 'h' && hallAcross(b, f, x, d);
    g.drawImage(ROOM_TILE[across ? 'hh' : ch](), LX + x * T, LY + d * T);
  }
  // walls: thick outside, thin between rooms, with one doorway per pair of rooms that touch
  const doors = new Set(), pair = new Set();
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '.') continue;
    const x = i % w, d = i / w | 0;
    for (const [a, c, side] of [[1, 0, 'r'], [0, 1, 'b']]) {
      const X = x + a, D = d + c; if (X >= w || D >= b.dp) continue;
      const j = D * w + X; if (row[j] === '.' || id[j] === id[i]) continue;
      const k = Math.min(id[i], id[j]) + ':' + Math.max(id[i], id[j]);
      if (!pair.has(k)) { pair.add(k); doors.add(i + side); }
    }
  }
  g.fillStyle = '#f4f8ff';
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '.') continue;
    const x = i % w, d = i / w | 0, X = LX + x * T, Y = LY + d * T;
    const out = (a, c) => cellOf(b, f, x + a, d + c) === '.';
    const other = (a, c) => !out(a, c) && id[(d + c) * w + x + a] !== id[i];
    if (out(-1, 0)) g.fillRect(X - 1, Y - 1, 3, T + 2);
    if (out(1, 0)) g.fillRect(X + T - 2, Y - 1, 3, T + 2);
    if (out(0, -1)) g.fillRect(X - 1, Y - 1, T + 2, 3);
    if (out(0, 1)) g.fillRect(X - 1, Y + T - 2, T + 2, 3);
    if (other(1, 0)) { if (doors.has(i + 'r')) { g.fillRect(X + T - 1, Y, 2, 3); g.fillRect(X + T - 1, Y + T - 3, 2, 3); } else g.fillRect(X + T - 1, Y, 2, T); }
    if (other(0, 1)) { if (doors.has(i + 'b')) { g.fillRect(X, Y + T - 1, 3, 2); g.fillRect(X + T - 3, Y + T - 1, 3, 2); } else g.fillRect(X, Y + T - 1, T, 2); }
  }
  // a front door on the ground floor: the middle of the front wall
  if (f === 0) {
    const front = [...Array(w).keys()].filter(x => row[(b.dp - 1) * w + x] !== '.');
    const fx = front[front.length >> 1];
    if (fx != null) { g.fillStyle = '#8a5a2e'; g.fillRect(LX + fx * T + 4, LY + b.dp * T - 2, 8, 3); }
  }
  // each room's picture in its middle square
  for (const r of list) {
    if (r.ch === 's') continue;
    let sx = 0, sy = 0; for (const j of r.cells) { sx += j % w; sy += j / w | 0; }
    sx /= r.cells.length; sy /= r.cells.length;
    const c = r.cells.reduce((a, j) => Math.hypot(j % w - sx, (j / w | 0) - sy) < Math.hypot(a % w - sx, (a / w | 0) - sy) ? j : a);
    const s = spr(ROOMS[r.ch].icon), k = Math.min(1, 14 / s.width);
    g.globalAlpha = .85;
    g.drawImage(s, LX + (c % w) * T + (T - s.width * k) / 2 | 0, LY + (c / w | 0) * T + (T - s.height * k) / 2 | 0, s.width * k | 0, s.height * k | 0);
    g.globalAlpha = 1;
  }
  for (let i = 0; i < row.length; i++) if (row[i] === 's') { const s = spr('stairs'); g.globalAlpha = .7; g.drawImage(s, LX + (i % w) * T + 1, LY + (i / w | 0) * T + 3, 14, 11); g.globalAlpha = 1; }
  // what fell in the last test and still has nothing under it
  for (const p of b.wobbly) if (p.f === f) cross(g, LX + p.x * T, LY + p.d * T);
  // the chalk doodle corgi on the street
  if (o.corgis) {
    const got = o.corgis.found.has('doodle'), dx = LX + (seedOf(o.corgis.id) >> 3) % Math.max(1, w * T - 23), dy = SY + 5 - corgiHop('doodle', o.now);
    g.drawImage(corgiSpr('bread', !got), dx, dy);
    corgiHits.push({ key: 'doodle', found: got, x: dx, y: SY + 2, w: 23, h: 20 });
  }
  if (o.cursor) { g.strokeStyle = '#ffe680'; g.lineWidth = 1; g.strokeRect(LX + o.cursor.x * T + .5, LY + o.cursor.y * T + .5, T - 1, T - 1); }
  return { LX, LY };
}
// ---------- Hidden corgis ----------
// Where a lot's three corgis hide, the same every time for a client: which
// side the bush is on, how far along the street the doodle is, and which
// piece of furniture (it moves if the furniture changes, which is fine: it's
// a corgi). hits: what can be tapped, in scene pixels, filled in as drawn.
const CORGI_KEYS = ['bush', 'furn', 'doodle'];
const seedOf = id => [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0;
let corgiHits = [];
const foundAt = {};
function corgiSet(id) { return new Set(S.corgis?.[id] || []); }
function corgiHop(key, now) { const k = (now - (foundAt[key] || -1e9)) / 600; return k < 1 ? Math.round(Math.abs(Math.sin(k * Math.PI * 2)) * 5) : 0; }
function furnCorgiItem(b, id) {
  const tall = b.items.filter(it => !ITEMS[it.k].wall && spr(it.k).height >= 8);
  return tall.length ? tall[seedOf(id) % tall.length] : null;
}
function drawBush(g, X, GY) {
  g.drawImage(RDG.tile('bush', 22, 14, (set, fill, r) => {
    for (let y = 0; y < 14; y++) for (let x = 0; x < 22; x++) {
      const dx = (x - 11) / 11, dy = (y - 13) / 13;
      if (dx * dx + dy * dy < 1) set(x, y, r() < .25 ? '#2f6b22' : r() < .5 ? '#6cb04a' : '#4e8a36');
    }
    for (let i = 0; i < 5; i++) set(3 + r() * 16 | 0, 3 + r() * 8 | 0, '#d0453a');
  }), X, GY - 14);
}
function find(key, now = performance.now()) {
  const list = S.corgis[job.id] || (S.corgis[job.id] = []);
  if (list.includes(key)) return false;
  list.push(key); foundAt[key] = now; save();
  SFX.bark(); say(t('corgi'), picSrc('bread'), 2600);
  return true;
}
// a tap or Space: true if it found a corgi, so nothing else happens
function tapCorgi(x, y, w = 1, h = 1) {
  const hit = corgiHits.find(r => !r.found && x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
  return hit ? find(hit.key) : false;
}
function cross(g, X, Y) {
  g.fillStyle = '#ff4a3a';
  for (let i = 2; i < T - 2; i++) { g.fillRect(X + i, Y + i, 2, 1); g.fillRect(X + T - 1 - i, Y + i, 2, 1); }
}

// ---------- Drawing: the side view ----------
// a dollhouse with its front open: for each column and floor, the room
// nearest the front from the row picked (`cut`), deeper rooms a shade
// darker; the outside walls and floor edges in the building's colour; the
// roof over the top of each column; furniture standing in the rooms.
const shownFloors = b => Math.max(1, topFloor(b) + 1);
const sideSize = (b, nf = shownFloors(b)) => ({ w: (Math.max(b.w, 8) + 4) * T, h: 44 + nf * FH + 24 });
function visible(b, f, x, cut) {
  for (let d = b.dp - 1 - cut; d >= 0; d--) { const ch = cellOf(b, f, x, d); if (ch !== '.') return { d, ch }; }
  return null;
}
// the ground runs along the bottom of the free part, under the panel too
function sideLayout(b, nf, o = {}) {
  const size = o.size || sideSize(b, nf), ins = o.inset || NO_INSET;
  return { SW: size.w, SH: size.h, LX: ins.l + Math.round((size.w - ins.l - ins.r - b.w * T) / 2), GY: size.h - ins.b - 24, R: size.w - ins.r };
}
function drawSide(g, b, o = {}) {
  const nf = o.nf || shownFloors(b), w = b.w, cut = o.cut || 0;
  const { SW, SH, LX, GY, R } = sideLayout(b, nf, o), sx = o.shake ? Math.round(o.shake) : 0, hide = o.hide || new Set();
  // sky, sun and ground
  for (let y = 0; y < GY; y += 4) { g.fillStyle = y < GY * .5 ? '#9fd2f2' : y < GY * .8 ? '#b6dcf6' : '#cde8fa'; g.fillRect(0, y, SW, 4); }
  const sunY = (o.inset?.t || 0) + 8; g.fillStyle = '#fff3b0'; g.fillRect(R - 30, sunY + 2, 12, 12); g.fillRect(R - 32, sunY + 4, 16, 8); g.fillRect(R - 28, sunY, 8, 16);
  g.fillStyle = '#6cb04a'; g.fillRect(0, GY, SW, 4);
  g.fillStyle = '#4e8a36'; for (let x = 1; x < SW; x += 5) g.fillRect(x, GY, 1, 2);
  g.fillStyle = '#9a6a3a'; g.fillRect(0, GY + 4, SW, SH - GY - 4);
  g.fillStyle = '#c4c8cc'; g.fillRect(0, GY + 4, SW, 4);
  g.fillStyle = '#7a5030'; for (let x = 3; x < SW; x += 11) g.fillRect(x, GY + 12 + (x % 3) * 2, 2, 1);
  // the lot's corners
  g.fillStyle = '#fbf8ef'; g.fillRect(LX - 3, GY - 6, 2, 6); g.fillRect(LX + w * T + 1, GY - 6, 2, 6);
  const ext = WALLS[b.walls] || WALLS.white, extD = shade(ext, -50);
  const vis = [];
  for (let f = 0; f < nf; f++) { vis[f] = []; for (let x = 0; x < w; x++) { const v = visible(b, f, x, cut); vis[f][x] = v && !hide.has(f + ',' + x + ',' + v.d) ? v : null; } }
  // the roof over each run of columns that end on the same floor
  const tops = [...Array(w).keys()].map(x => { for (let f = nf - 1; f >= 0; f--) for (let d = 0; d < b.dp; d++) if (cellOf(b, f, x, d) !== '.' && !hide.has(f + ',' + x + ',' + d)) return f; return -1; });
  const rc = ROOF[b.roof] || ROOF.red, rcD = shade(rc, -40);
  for (let x = 0; x < w;) {
    const top = tops[x]; let e = x; while (e + 1 < w && tops[e + 1] === top) e++;
    if (top >= 0) {
      const X0 = LX + x * T - 3 + sx, X1 = LX + (e + 1) * T + 3 + sx, Y = GY - (top + 1) * FH, span = X1 - X0;
      const h = Math.max(6, Math.min(20, Math.round(span / 3)));
      for (let r = 0; r < h; r++) {
        const inset = Math.round((h - r) * (span / 2 - 2) / h);
        g.fillStyle = r % 4 === 3 ? rcD : rc; g.fillRect(X0 + inset, Y - h + r, span - inset * 2, 1);
      }
      g.fillStyle = rcD; g.fillRect(X0, Y - 1, span, 2);
    }
    x = e + 1;
  }
  for (let f = 0; f < nf; f++) for (let x = 0; x < w; x++) {
    const v = vis[f][x]; if (!v) continue;
    const X = LX + x * T + sx, Y = GY - (f + 1) * FH;
    g.drawImage(wallTile(v.ch, b.dp - 1 - cut - v.d), X, Y);
    if (v.ch === 's') { g.fillStyle = '#8a7a68'; for (let s = 0; s < 7; s++) g.fillRect(X + s * 2, Y + FH - 6 - (s + 1) * 4, T - s * 2, 4); g.fillStyle = '#6a5a48'; for (let s = 0; s < 7; s++) g.fillRect(X + s * 2, Y + FH - 6 - (s + 1) * 4, T - s * 2, 1); }
    // the floor's edge, in the outside colour
    g.fillStyle = ext; g.fillRect(X, Y + FH - 4, T, 4); g.fillStyle = extD; g.fillRect(X, Y + FH - 1, T, 1);
  }
  // walls: the outside at each end, and between columns showing different rooms
  for (let f = 0; f < nf; f++) for (let x = 0; x <= w; x++) {
    const a = x > 0 ? vis[f][x - 1] : null, c = x < w ? vis[f][x] : null;
    if (!a && !c) continue;
    const X = LX + x * T + sx, Y = GY - (f + 1) * FH;
    if (!a || !c) {
      g.fillStyle = ext; g.fillRect(X - 2, Y, 4, FH); g.fillStyle = extD; g.fillRect(a ? X + 1 : X - 2, Y, 1, FH);
      // the front door: into the ground floor from the left
      if (f === 0 && !a && x === firstCol(vis[0])) { g.fillStyle = '#8a5a2e'; g.fillRect(X - 2, Y + 8, 4, FH - 12); g.fillStyle = '#f2c230'; g.fillRect(X + 1, Y + 18, 1, 2); }
      continue;
    }
    const same = a.ch === c.ch && a.d === c.d && regions(b, f).id[a.d * w + x - 1] === regions(b, f).id[c.d * w + x];
    if (same) continue;
    g.fillStyle = '#e8e0d0'; g.fillRect(X - 1, Y, 2, a.d === c.d ? 14 : FH - 4);
    g.fillStyle = '#b8ae9c'; g.fillRect(X, Y, 1, a.d === c.d ? 14 : FH - 4);
  }
  // the corgis: one peeking over a bush beside the lot, one behind furniture
  const cg = o.corgis;
  let furn = null;
  if (cg) {
    const left = seedOf(cg.id) % 2, bx = (left ? LX - 26 : LX + w * T + 4) + sx, bread = corgiSpr('bread');
    const got = cg.found.has('bush');
    if (!got) { g.drawImage(bread, bx, GY - 16); corgiHits.push({ key: 'bush', found: false, x: bx - 2, y: GY - 18, w: 26, h: 18 }); }
    drawBush(g, bx, GY);
    if (got) g.drawImage(bread, bx, GY - bread.height - corgiHop('bush', cg.now));
    const it = furnCorgiItem(b, cg.id), v = it && vis[it.f]?.[it.x];
    if (v && v.d === it.d) {
      const s = spr(it.k), c = corgiSpr('crumb'), X = LX + it.x * T + sx + ((T - s.width) >> 1), floorY = GY - it.f * FH - 4;
      furn = { got: cg.found.has('furn'), X: X - 6, Y: floorY - c.height, c, side: X + s.width - 6 };
      if (!furn.got) { g.drawImage(c, furn.X, furn.Y); corgiHits.push({ key: 'furn', found: false, x: X - 7, y: floorY - c.height - 1, w: s.width + 8, h: c.height + 1 }); }
    }
  }
  // things in the rooms
  for (const it of b.items) {
    const v = vis[it.f]?.[it.x]; if (!v || v.d !== it.d) continue;
    const s = spr(it.k), X = LX + it.x * T + sx + ((T - s.width) >> 1), Y = GY - (it.f + 1) * FH;
    g.drawImage(s, X, ITEMS[it.k].wall ? Y + 9 - (s.height >> 1) : Y + FH - 4 - s.height);
  }
  if (furn?.got) g.drawImage(furn.c, furn.side, furn.Y - corgiHop('furn', cg.now));
  // the yard: in front of the house, or where there's no house behind it,
  // from the back row to the front
  if (b.yard) for (let d = 0; d <= b.dp - 1 - cut; d++) for (let x = 0; x < w; x++) {
    const y = yardAt(b, x, d); if (y === '.' || b.floors[0][d * w + x] !== '.') continue;
    const house = vis[0]?.[x]; if (house && house.d > d) continue;
    const X = LX + x * T + sx;
    if (y === 'p') { g.fillStyle = '#e4d2a4'; g.fillRect(X, GY, T, 3); }
    else if (y === 'w') { g.fillStyle = '#4a98c8'; g.fillRect(X, GY, T, 5); g.fillStyle = '#9fd6f4'; g.fillRect(X + 2, GY + 1, 6, 1); }
    else { const s = RDG.sprite(YARD_SIDE[y], YARD_C); g.drawImage(s, X + ((T - s.width) >> 1), GY - s.height + 1); }
  }
  for (const p of b.wobbly) { const v = vis[p.f]?.[p.x]; if (v && v.d === p.d && p.f < nf) cross(g, LX + p.x * T + sx, GY - (p.f + 1) * FH + (FH - T) / 2); }
  // pieces falling in a shake test
  for (const p of o.falls || []) {
    const X = LX + p.x * T + sx, Y = Math.min(GY - FH + 4, GY - (p.f + 1) * FH + p.y);
    g.globalAlpha = p.a ?? 1;
    g.drawImage(wallTile(p.ch, 0), X, Y);
    g.fillStyle = ext; g.fillRect(X, Y + FH - 4, T, 4);
    g.globalAlpha = 1;
  }
  if (o.walker) { const s = spr(o.walker.who); g.globalAlpha = o.walker.a ?? 1; g.drawImage(s, Math.round(o.walker.x - s.width / 2), Math.round(GY - s.height - (o.walker.hop || 0))); g.globalAlpha = 1; }
  if (o.cursor) { g.strokeStyle = '#ff3a8a'; g.lineWidth = 1; g.strokeRect(LX + o.cursor.x * T + .5, GY - (o.cursor.y + 1) * FH + .5, T - 1, FH - 1); }
  return { LX, GY };
}
const firstCol = row => row.findIndex(Boolean);

// a thought bubble with pictures, for the picture book
function bubble(g, x, y, keys) {
  const wdt = keys.length * 16 + 6;
  g.fillStyle = '#1b1410'; g.fillRect(x - 1, y - 1, wdt + 2, 20);
  g.fillStyle = '#fbf8ef'; g.fillRect(x, y, wdt, 18);
  g.fillRect(x + 6, y + 19, 4, 3); g.fillRect(x + 3, y + 23, 2, 2);
  keys.forEach((k, i) => { const s = spr(k); const kk = Math.min(1, 14 / Math.max(s.width, s.height)); g.drawImage(s, x + 4 + i * 16, y + 2, s.width * kk | 0, s.height * kk | 0); });
}

// ---------- The screen ----------
const cv = $('#cv');
const cx = cv.getContext('2d');
cv.setAttribute('aria-label', t('canvas'));
let mode = 'title';      // title, build, anim
let view = 'plan';       // plan or side
let floor = 0, cut = 0;  // the floor on the plan, the row in the side view
let tool = 'l';
const cur = { x: 0, y: 0, on: false };
let anim = null;
let scale = 2, box = { w: 1, h: 1 };
// The canvas is the scene's own size in pixels, scaled up to fill the space
// the bar and the panel leave (the stage), a whole number of times where
// there's room, then times the zoom (12 Dec, Randi's ask). Zoom 1 is the
// whole building fitting; past that the stage scrolls: the mouse wheel, a
// trackpad, two fingers, or the keyboard cursor pulling the view along.
const stage = $('#stage');
const ZOOM = [1, 1.5, 2, 3, 4];
// Full screen (12 Dec): the stage is the whole window and the scene is
// drawn big enough to cover it, so the blueprint paper or the sky runs
// under the bar and the panel; the lot is centred in the part they leave
// (`lay.inset`, in scene pixels). Zoomed in, the scene grows past the
// window and the stage scrolls. Walk through draws at a fixed pixel size
// in the free part (`lay.free`).
let lay = { size: { w: 1, h: 1 }, inset: NO_INSET, free: null };
function freeArea() {
  const bar = $('.bar').getBoundingClientRect(), pn = $('#panel');
  const a = { l: 0, t: bar.bottom, r: 0, b: 0 };
  if (!pn.hidden) { const r = pn.getBoundingClientRect(); if (r.left > innerWidth / 3) a.r = innerWidth - r.left + 6; else a.b = innerHeight - r.top + 4; }
  return a;
}
function fit() {
  if (!B) return;
  const a = freeArea(), W0 = innerWidth, H0 = innerHeight, fw = Math.max(50, W0 - a.l - a.r), fh = Math.max(50, H0 - a.t - a.b);
  if (view === 'walk') {
    scale = Math.max(2, Math.round(Math.min(fw, fh * 1.6) / 220));
    stage.scrollLeft = stage.scrollTop = 0;
  } else {
    const need = view === 'plan' ? planSize(B) : sideSize(B, sideFloors());
    scale = Math.min(fw / need.w, fh / need.h);
    if (scale >= 2) scale = Math.floor(scale);
    scale *= clamp(S.zoom || 1, ZOOM[0], ZOOM[ZOOM.length - 1]);
  }
  const ins = { l: a.l / scale, t: a.t / scale, r: a.r / scale, b: a.b / scale };
  const need = view === 'plan' ? planSize(B) : view === 'side' ? sideSize(B, sideFloors()) : { w: 1, h: 1 };
  const size = { w: Math.ceil(Math.max(need.w + ins.l + ins.r, W0 / scale)), h: Math.ceil(Math.max(need.h + ins.t + ins.b, H0 / scale)) };
  lay = { size, inset: ins, free: { x: Math.round(ins.l), y: Math.round(ins.t), w: Math.round(fw / scale), h: Math.round(fh / scale) } };
  box = size;
  if (cv.width !== size.w) cv.width = size.w;
  if (cv.height !== size.h) cv.height = size.h;
  cx.imageSmoothingEnabled = false;
  Object.assign(cv.style, { width: Math.round(size.w * scale) + 'px', height: Math.round(size.h * scale) + 'px' });
  $('#zoomIn').disabled = (S.zoom || 1) >= ZOOM[ZOOM.length - 1];
  $('#zoomOut').disabled = (S.zoom || 1) <= ZOOM[0];
  $('#zoom').hidden = mode === 'title' || view === 'walk';
  $('#pad').hidden = mode === 'title' || view !== 'walk';
  if ($('#pad').hidden) walkStick.letGo();
}
const sceneOpts = extra => ({ size: lay.size, inset: lay.inset, ...extra });
// zoom keeping the spot of the building under a point on the screen (the
// middle of the stage if none) where it was
function zoomTo(z, px, py, keep) {
  if (px == null) { const a = freeArea(); px = (a.l + innerWidth - a.r) / 2; py = (a.t + innerHeight - a.b) / 2; }
  const p = keep || toScene({ clientX: px, clientY: py });
  S.zoom = clamp(z, ZOOM[0], ZOOM[ZOOM.length - 1]); fit();
  const r = cv.getBoundingClientRect(), k = r.width / box.w;
  stage.scrollLeft += r.left + p.x * k - px;
  stage.scrollTop += r.top + p.y * k - py;
}
function zoomStep(dir) {
  const z = S.zoom || 1;
  zoomTo(dir > 0 ? ZOOM.find(v => v > z + .01) ?? ZOOM[ZOOM.length - 1] : [...ZOOM].reverse().find(v => v < z - .01) ?? ZOOM[0]);
  save();
}
$('#zoomIn').setAttribute('aria-label', t('zoomIn')); $('#zoomOut').setAttribute('aria-label', t('zoomOut'));
$('#zoomIn').addEventListener('click', () => zoomStep(1));
$('#zoomOut').addEventListener('click', () => zoomStep(-1));
stage.addEventListener('wheel', e => {
  if (!e.ctrlKey || mode !== 'build' || view === 'walk') return;   // a trackpad pinch arrives as the wheel with Ctrl
  e.preventDefault(); zoomTo((S.zoom || 1) * Math.exp(-e.deltaY * .01), e.clientX, e.clientY);
}, { passive: false });
let zoomSave = 0;
stage.addEventListener('wheel', () => { clearTimeout(zoomSave); zoomSave = setTimeout(save, 400); }, { passive: true });
// Two fingers: pinch zooms and moving them moves the view. A first finger
// may already have started a box on the plan; the second puts it back.
const fingers = new Map();
let pinch = null;
const gap = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
function pinchDown(e) {
  if (e.pointerType !== 'touch' || view === 'walk') return false;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size !== 2) return false;
  if (drawing) { B.floors[floor] = drawing.keep; B.items = drawing.items; B.yard = drawing.yard; drawing = null; }
  const m = gap(); pinch = { d0: m.d, z0: S.zoom || 1, p: toScene({ clientX: m.x, clientY: m.y }) };
  return true;
}
function pinchMove(e) {
  if (!fingers.has(e.pointerId)) return false;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!pinch || fingers.size < 2) return false;
  const m = gap(); zoomTo(pinch.z0 * m.d / pinch.d0, m.x, m.y, pinch.p);
  return true;
}
function pinchUp(e) {
  fingers.delete(e?.pointerId);
  if (pinch && fingers.size < 2) { pinch = null; save(); }
}
// the keyboard cursor pulls the view along when zoomed in
function keepInView() {
  const r = cv.getBoundingClientRect(), k = r.width / box.w, a = freeArea();
  const c = curRect(), w = c.w * k, h = c.h * k, X = r.left + c.x * k, Y = r.top + c.y * k;
  const L = a.l + 20, Tp = a.t + 20, R = innerWidth - a.r - 20, Bt = innerHeight - a.b - 20;
  if (X < L) stage.scrollLeft -= L - X; else if (X + w > R) stage.scrollLeft += X + w - R;
  if (Y < Tp) stage.scrollTop -= Tp - Y; else if (Y + h > Bt) stage.scrollTop += Y + h - Bt;
}
// Space on a corgi's square finds it
// the cursor's square, in scene pixels
function curRect() {
  if (view === 'plan') { const { LX, LY } = planLayout(B, sceneOpts()); return { x: LX + cur.x * T, y: LY + cur.y * T, w: T, h: T }; }
  const { LX, GY } = sideLayout(B, sideFloors(), sceneOpts()); return { x: LX + cur.x * T, y: GY - (cur.y + 1) * FH, w: T, h: FH };
}
function keyCorgi() { const c = curRect(); return tapCorgi(c.x, c.y, c.w, c.h); }
// the side view shows every floor built, and at least as many as the client asked for
const sideFloors = () => Math.max(shownFloors(B), job.floors || 1);
addEventListener('resize', fit);
new ResizeObserver(fit).observe($('#panel'));

let msgUntil = 0;
function say(text, face, ms = 2600) {
  $('#msgText').textContent = text;
  const im = $('#msgFace'); if (face) { im.src = face; im.hidden = false; } else im.hidden = true;
  $('#msg').hidden = false; msgUntil = performance.now() + ms;
}

function frame(now) {
  requestAnimationFrame(frame);
  try {
    if (msgUntil && now > msgUntil) { $('#msg').hidden = true; msgUntil = 0; }
    if (!B || mode === 'title') return;
    if (anim) { stepAnim(now); return; }
    const blink = Math.floor(now / 400) % 2 === 0, corgis = { id: job.id, found: corgiSet(job.id), now };
    corgiHits = [];
    if (view === 'walk') { stepWalk(now); drawWalkView(); }
    else if (view === 'plan') drawPlan(cx, B, sceneOpts({ f: floor, cursor: cur.on && blink ? cur : null, corgis }));
    else drawSide(cx, B, sceneOpts({ cut, nf: sideFloors(), cursor: cur.on && blink ? cur : null, corgis }));
  } catch (e) { console.error(e); }
}

// ---------- The panel ----------
function hud() {
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
  $('#soundBtn').setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off');
  const on = mode !== 'title';
  $('#jobBtn').hidden = !on; $('#helpBtn').hidden = !on;
  if (on) {
    $('#jobFace').src = job.free ? picSrc('floors') : picSrc(job.id);
    $('#jobName').textContent = job.free ? t('free') : t('who.' + job.id + '.name');
    $('#jobBtn').setAttribute('aria-label', (job.free ? t('free') : t('who.' + job.id + '.name')) + '. ' + t('clients'));
  }
}
const toolBtn = (k, pic, label, c, colors) => `<button class="tool" type="button" data-tool="${k}" aria-pressed="${tool === k}"><img src="${picSrc(pic, colors)}" alt="">${label}<span class="cost">${c ? t('costEach', { c }) : ''}</span></button>`;
function renderPanel() {
  if (mode === 'title') { $('#panel').hidden = true; return; }
  $('#panel').hidden = false;
  $('#views').innerHTML = ['plan', 'side', 'walk'].map(v => `<button class="view" type="button" data-view="${v}" aria-pressed="${view === v}">${t('views.' + v)}</button>`).join('');
  if (view === 'walk') {
    const up = canUp(), down = canDown();
    $('#stepper').className = 'stepper walk';
    $('#stepper').innerHTML = `<b class="wide">${t('walkWhere', { n: walk.f + 1 })}</b><button class="pill" type="button" data-stairs="-1"${down ? '' : ' disabled'}>▼ ${t('downstairs')}</button><button class="pill" type="button" data-stairs="1"${up ? '' : ' disabled'}>▲ ${t('upstairs')}</button>`;
    $('#tools').innerHTML = ''; $('#paints').innerHTML = '';
  } else if (view === 'plan') {
    $('#stepper').className = 'stepper';
    $('#stepper').innerHTML = `<button class="pill" type="button" data-step="-1" aria-label="${t('down')}"${floor ? '' : ' disabled'}>▼</button><b>${t('floor', { n: floor + 1 })}</b><button class="pill" type="button" data-step="1" aria-label="${t('up')}"${floor < MAXF - 1 ? '' : ' disabled'}>▲</button>`;
    $('#tools').innerHTML = ROOM_KEYS.map(k => toolBtn(k, 'room:' + k, STR.rooms[k], k === 's' ? TUNE.stairs : TUNE.room)).join('') + toolBtn('erase', 'erase', t('erase')) +
      (floor === 0 ? `<b class="toolhead">${t('yardT')}</b>` + YARD_KEYS.map(k => toolBtn('y' + k, 'yard:' + k, STR.yard[k], YARD[k].cost)).join('') : '');
    if (floor && tool[0] === 'y' && tool.length === 2) tool = 'l';
    $('#paints').innerHTML = '';
  } else {
    $('#stepper').className = 'stepper';
    $('#stepper').innerHTML = `<button class="pill" type="button" data-step="-1" aria-label="${t('nearer')}"${cut ? '' : ' disabled'}>◀</button><b>${cut > 1 ? t('rowBack', { n: cut }) : cut ? t('rowBack1') : t('rowFront')}</b><button class="pill" type="button" data-step="1" aria-label="${t('further')}"${cut < B.dp - 1 ? '' : ' disabled'}>▶</button>`;
    $('#tools').innerHTML = ITEM_KEYS.map(k => toolBtn(k, k, STR.items[k], ITEMS[k].cost)).join('') + toolBtn('takeOut', 'takeOut', t('takeOut'));
    const sw = (kind, set, k) => `<button class="sw sw-${k}" type="button" data-${kind}="${k}" aria-pressed="${set === k}" aria-label="${t('paint.' + kind)}: ${STR.colors[k]}"></button>`;
    $('#paints').innerHTML = `<div class="prow"><b>${t('paint.roof')}</b>${Object.keys(ROOF).map(k => sw('roof', B.roof, k)).join('')}</div><div class="prow"><b>${t('paint.walls')}</b>${Object.keys(WALLS).map(k => sw('walls', B.walls, k)).join('')}</div>`;
  }
  // walking, the checklist steps aside so the view is bigger
  if (view === 'walk') $('#wants').innerHTML = ''; else renderWants();
  $('#acts').innerHTML = `<button class="btn" type="button" data-act="test">${t('test')}</button>` + (job.free ? '' : `<button class="btn go" type="button" data-act="show">${t('show')}</button>`);
  fit();
}
function renderWants() {
  const list = checks(job, B), c = cost(B);
  const li = w => `<li class="${w.ok ? 'ok' : ''}"><img src="${picSrc(w.pic, w.colors)}" alt="">${w.label}<span class="n">${w.ok ? '✓ ' : ''}${w.k === 'stairs' || w.k === 'roof' ? (w.ok ? '' : '–') : `${Math.min(w.have, w.need)}/${w.need}`}</span></li>`;
  $('#wants').innerHTML = (list.length ? `<ul aria-label="${t('wantsT', { who: t('who.' + job.id + '.name') })}">${list.map(li).join('')}</ul>` : '') +
    `<p class="spent${!job.free && c > job.budget ? ' over' : ''}">${job.free ? t('spentFree', { s: c }) : t('spent', { s: c, b: job.budget })}</p>`;
}
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || anim) return;
  if (b.dataset.view) setView(b.dataset.view);
  else if (b.dataset.step) step(+b.dataset.step);
  else if (b.dataset.stairs) useStairs(+b.dataset.stairs);
  else if (b.dataset.tool) { tool = b.dataset.tool; SFX.pick(); for (const x of $('#tools').children) x.setAttribute('aria-pressed', x.dataset.tool === tool); }
  else if (b.dataset.roof) { B.roof = b.dataset.roof; SFX.place(); changed(); }
  else if (b.dataset.walls) { B.walls = b.dataset.walls; SFX.place(); changed(); }
  else if (b.dataset.act === 'test') shakeTest();
  else if (b.dataset.act === 'show') showClient();
});
function setView(v) {
  if (view === v) return;
  if (v === 'walk' && !walkStart()) { say(t('walkEmpty')); SFX.no(); return; }
  if (view === 'walk') walkKeys.clear();
  view = v; tool = v === 'plan' ? 'l' : 'bed'; cur.on = false;
  // the side view starts on the floor the plan was on
  renderPanel();
}
function step(n) {
  if (view === 'walk') return useStairs(n);
  if (view === 'plan') floor = clamp(floor + n, 0, MAXF - 1);
  else cut = clamp(cut + n, 0, B.dp - 1);
  SFX.pick(); renderPanel();
}
// after any change: save, the checklist, and what's still wobbly
function changed() {
  if (B.wobbly.length) { const u = unsupported(B); B.wobbly = B.wobbly.filter(p => u.some(q => q.f === p.f && q.x === p.x && q.d === p.d)); }
  save(); renderPanel();
}

// ---------- Building ----------
const isYardTool = k => k.length === 2 && k[0] === 'y' && YARD[k[1]];
// one square: a room, a piece of yard, or erase (the room first, then the yard)
function paintCell(x, d) {
  if (isYardTool(tool)) return floor === 0 && setYard(B, x, d, tool[1]);
  if (tool === 'erase') return setCell(B, floor, x, d, '.') || (floor === 0 && setYard(B, x, d, '.'));
  return setCell(B, floor, x, d, tool);
}
function paintAt(x, d) {
  if (x < 0 || x >= W() || d < 0 || d >= B.dp) return false;
  if (!paintCell(x, d)) return false;
  tool === 'erase' ? SFX.erase() : SFX.place();
  return true;
}
function placeAt(x, f) {
  if (x < 0 || x >= W() || f < 0 || f >= sideFloors()) return;
  const v = visible(B, f, x, cut);
  if (!v) { say(built(B, f) || f === 0 ? t('needRoom') : t('noRoomFloor'), picSrc('erase')); SFX.no(); return; }
  const at = it => it.f === f && it.x === x && it.d === v.d;
  if (tool === 'takeOut') {
    const here = B.items.filter(at); if (!here.length) return;
    const gone = here.find(it => !ITEMS[it.k].wall) || here[0];
    B.items = B.items.filter(it => it !== gone); SFX.erase(); changed(); return;
  }
  if (!ITEMS[tool]) return;
  const wall = !!ITEMS[tool].wall, same = B.items.find(it => at(it) && !!ITEMS[it.k].wall === wall);
  if (same) B.items = B.items.filter(it => it !== same);
  if (!same || same.k !== tool) {
    B.items.push({ k: tool, f, x, d: v.d }); SFX.place();
    const want = ITEMS[tool].room;
    if (want && v.ch !== want) say(t('wrongRoom', { r: STR.rooms[want].toLowerCase() }), picSrc('room:' + want));
  } else SFX.erase();
  changed();
}
// pointer: drawing on the plan follows the finger; the side view places on a tap
function toScene(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * box.w, y: (e.clientY - r.top) / r.height * box.h };
}
function planCell(p) { const { LX, LY } = planLayout(B, sceneOpts()); return { x: Math.floor((p.x - LX) / T), y: Math.floor((p.y - LY) / T) }; }
function sideCell(p) { const { LX, GY } = sideLayout(B, sideFloors(), sceneOpts()); return { x: Math.floor((p.x - LX) / T), y: Math.floor((GY - p.y) / FH) }; }
// Drawing on the plan is a box: press on one corner and let go on the
// other, and every square in between is that room (or erased). A tap is one
// square. The first draft drew a line under the finger, which left gaps on a
// fast drag and made a room a long scribble.
let drawing = null;
function boxTo(c) {
  const d = drawing;
  B.floors[floor] = d.keep; B.items = d.items.slice(); B.yard = d.yard;
  const x0 = clamp(Math.min(d.from.x, c.x), 0, W() - 1), x1 = clamp(Math.max(d.from.x, c.x), 0, W() - 1);
  const y0 = clamp(Math.min(d.from.y, c.y), 0, B.dp - 1), y1 = clamp(Math.max(d.from.y, c.y), 0, B.dp - 1);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) paintCell(x, y);
  const n = (x1 - x0 + 1) * (y1 - y0 + 1);
  if (n !== d.n) { d.n = n; tool === 'erase' ? SFX.erase() : SFX.place(); }
}
cv.addEventListener('pointerdown', e => {
  if (mode !== 'build' || anim || cardOpen()) return;
  e.preventDefault(); cur.on = false; cv.focus({ preventScroll: true });
  if (view === 'walk') return;
  if (pinchDown(e)) return;
  const p = toScene(e);
  if (tapCorgi(p.x - 1, p.y - 1, 2, 2)) return;
  if (view === 'plan') {
    const c = planCell(p);
    if (c.x < 0 || c.x >= W() || c.y < 0 || c.y >= B.dp) return;
    drawing = { from: c, keep: B.floors[floor], items: B.items.slice(), yard: B.yard, n: 0 };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
    boxTo(c);
  } else { const c = sideCell(p); placeAt(c.x, c.y); }
});
cv.addEventListener('pointermove', e => { if (pinchMove(e)) return; if (drawing) boxTo(planCell(toScene(e))); });
const endDraw = e => { pinchUp(e); if (drawing) { drawing = null; changed(); } };
['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, endDraw));
cv.addEventListener('lostpointercapture', () => { if (drawing && !pinch) { drawing = null; changed(); } });

// ---------- The shake test ----------
// The view goes to the side, the ground shakes, and whatever has nothing
// under it falls. Then it's put back, marked with a red cross, until it's
// fixed. then(fell) runs after.
function shakeTest(then) {
  if (anim) return;
  if (floorsUsed(B) === 0) { say(t('empty')); SFX.no(); return; }
  if (view !== 'side') { walkKeys.clear(); view = 'side'; tool = 'bed'; cut = 0; renderPanel(); }
  const u = unsupported(B);
  const hide = new Set(u.map(p => p.f + ',' + p.x + ',' + p.d));
  anim = { kind: 'shake', t0: performance.now(), u, hide, then, rumbled: false };
  SFX.rumble();
}
function shakeDone(a) {
  anim = null;
  const n = a.u.length;
  if (n) {
    B.fell = true; B.wobbly = a.u.map(({ f, x, d }) => ({ f, x, d }));
    say(n === 1 ? t('fellOne') : t('fell', { n }), picSrc('erase'), 3200);
  } else { B.wobbly = []; say(t('stands'), picSrc('star')); }
  save(); renderPanel();
  if (a.then) a.then(!n);
}
function stepAnim(now) {
  const a = anim, k = (now - a.t0) / 1000;
  if (a.kind === 'shake') {
    const shaking = k < 1.6, amp = shaking ? 2 * Math.sin(k * 40) * (1 - k / 1.8) : 0;
    const drop = Math.max(0, k - .6);
    // each falling square drops by its own column, as if it slid off
    const falls = k > .6 ? a.u.map(p => ({ ...p, y: 300 * drop * drop, a: k > 2 ? Math.max(0, 1 - (k - 2) * 2) : 1 })) : [];
    if (k > .6 && !a.thud && a.u.length) { a.thud = true; SFX.fall(); }
    drawSide(cx, B, sceneOpts({ cut, nf: sideFloors(), shake: amp, hide: k > .6 ? a.hide : null, falls }));
    if (k > (a.u.length ? 2.6 : 1.8)) shakeDone(a);
  } else if (a.kind === 'move') {
    const { LX } = sideLayout(B, sideFloors(), sceneOpts());
    const door = LX + firstColAll() * T - 2, from = LX - 5 * T, x = Math.min(door, from + k * 60), at = (door - from) / 60;
    const hop = x >= door ? 0 : Math.abs(Math.sin(k * 8)) * 3;
    drawSide(cx, B, sceneOpts({ cut, nf: sideFloors(), walker: { who: job.id, x, hop, a: x >= door ? Math.max(0, 1 - (k - at) * 2) : 1 } }));
    if (!a.yay && x >= door) { a.yay = true; SFX.yay(); }
    if (k > at + .8) { anim = null; starsCard(); }
  }
}
const firstColAll = () => { for (let x = 0; x < W(); x++) if (visible(B, 0, x, 0)) return x; return 0; };


// ---------- Walk through ----------
// First person inside the building (12 Dec, a kid tester's ask). A
// raycaster on the plan's own grid, one floor at a time: a square is a
// square of floor, and a wall stands on the edge between two squares when
// they're different rooms or one is outside, unless the plan put the
// doorway there (`doorsOf`, the same rule the plan draws with), which is
// open with a strip of wall over it. Windows show on a room's outside walls,
// pictures on its walls, the front door on the ground floor's front. The
// floor is each room's own floor, the ceiling plain; furniture stands in its
// square as a flat picture that faces you, behind walls where it should be.
// Standing on stairs, Upstairs goes to the floor above; standing on the
// square over stairs, Downstairs goes back down.
const walk = { f: 0, x: .5, z: .5, a: -Math.PI / 2 };
const walkKeys = new Set();
const walkStick = RDG.stick('#pad', '#knob');
const doorCache = new Map();
function doorsOf(b, f) {
  const row = b.floors[f], key = b.w + '|' + row;
  if (doorCache.has(key)) return doorCache.get(key);
  const { id } = regions(b, f), w = b.w, doors = new Set(), pair = new Set();
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '.') continue;
    const x = i % w, d = i / w | 0;
    for (const [a, c, side] of [[1, 0, 'r'], [0, 1, 'b']]) {
      const X = x + a, D = d + c; if (X >= w || D >= b.dp) continue;
      const j = D * w + X; if (row[j] === '.' || id[j] === id[i]) continue;
      const k = Math.min(id[i], id[j]) + ':' + Math.max(id[i], id[j]);
      if (!pair.has(k)) { pair.add(k); doors.add(i + side); }
    }
  }
  if (doorCache.size > 200) doorCache.clear();
  doorCache.set(key, doors);
  return doors;
}
const frontDoorX = b => { const w = b.w, row = b.floors[0], front = [...Array(w).keys()].filter(x => row[(b.dp - 1) * w + x] !== '.'); return front[front.length >> 1]; };
// what's on the edge from square (x, z) to the next square (nx, nz): open, door or wall
function edge(b, f, x, z, nx, nz) {
  const a = cellOf(b, f, x, z), c = cellOf(b, f, nx, nz);
  if (a === '.' || c === '.') return 'wall';
  const { id } = regions(b, f), w = b.w, i = z * w + x, j = nz * w + nx;
  if (id[i] === id[j]) return 'open';
  const lo = Math.min(i, j), side = nx !== x ? 'r' : 'b';
  return doorsOf(b, f).has(lo + side) ? 'door' : 'wall';
}
function walkStart() {
  if (!built(B, 0)) return false;
  const fx = frontDoorX(B), w = B.w;
  let x = fx, z = B.dp - 1;
  if (fx == null) { const i = B.floors[0].search(/[^.]/); x = i % w; z = i / w | 0; }
  Object.assign(walk, { f: 0, x: x + .5, z: z + .5, a: -Math.PI / 2 });
  return true;
}
const walkCell = () => ({ x: Math.floor(walk.x), z: Math.floor(walk.z) });
function canUp() { const c = walkCell(); return walk.f < MAXF - 1 && cellOf(B, walk.f, c.x, c.z) === 's' && cellOf(B, walk.f + 1, c.x, c.z) !== '.'; }
function canDown() { const c = walkCell(); return walk.f > 0 && cellOf(B, walk.f - 1, c.x, c.z) === 's'; }
function useStairs(n) {
  if (view !== 'walk' || !(n > 0 ? canUp() : canDown())) return;
  walk.f += n; SFX.place(); setTimeout(() => SFX.pick(), 90); renderPanel();
}
// walk and turn: the arrow keys or WASD, the touch stick, a controller's thumbstick
let walkLast = 0, walkWas = '';
function stepWalk(now) {
  const dt = Math.min(.05, (now - (walkLast || now)) / 1000); walkLast = now;
  let mv = 0, tn = 0;
  if (walkKeys.has('up')) mv += 1; if (walkKeys.has('down')) mv -= 1;
  if (walkKeys.has('left')) tn -= 1; if (walkKeys.has('right')) tn += 1;
  if (walkStick.on) { mv -= walkStick.y; tn += walkStick.x; }
  mv = clamp(mv, -1, 1); tn = clamp(tn, -1, 1);
  walk.a += tn * 2.4 * dt;
  if (mv) {
    const sp = 2.2 * mv * dt, dx = Math.cos(walk.a) * sp, dz = Math.sin(walk.a) * sp, r = .22;
    const cx0 = Math.floor(walk.x), cz0 = Math.floor(walk.z);
    // each way on its own, so you slide along a wall instead of sticking
    const px = walk.x + dx + Math.sign(dx) * r, nx = Math.floor(px);
    if (nx === cx0 || edge(B, walk.f, cx0, cz0, nx, cz0) !== 'wall') walk.x += dx;
    else walk.x = dx > 0 ? cx0 + 1 - r - .001 : cx0 + r + .001;
    const cx1 = Math.floor(walk.x), pz = walk.z + dz + Math.sign(dz) * r, nz = Math.floor(pz);
    if (nz === cz0 || edge(B, walk.f, cx1, cz0, cx1, nz) !== 'wall') walk.z += dz;
    else walk.z = dz > 0 ? cz0 + 1 - r - .001 : cz0 + r + .001;
  }
  const where = walkCell(), key = walk.f + ',' + where.x + ',' + where.z + canUp() + canDown();
  if (key !== walkWas) { walkWas = key; renderPanel(); }
}
function drawWalkView() {
  const fr = lay.free;
  cx.fillStyle = '#14243a'; cx.fillRect(0, 0, cv.width, cv.height);
  renderWalk(cx, fr.x, fr.y, fr.w, fr.h, B, walk);
}
const hexRGB = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
const FLOOR_RGB = {};
// a hallway's runner goes along it: `across` when the hall runs left and right
function floorColor(ch, fx, fz, across) {
  const c = FLOOR_RGB[ch] || (FLOOR_RGB[ch] = hexRGB(ROOMS[ch].floor));
  const u = fx - Math.floor(fx), v = fz - Math.floor(fz);
  let k = 1;
  if (ch === 'k' || ch === 't') k = ((u * 4 | 0) + (v * 4 | 0)) % 2 ? .82 : 1;
  else if (ch === 'l' || ch === 's' || ch === 'p') k = (v * 5 % 1) < .08 ? .78 : 1;
  else if (ch === 'h') { const a = across ? v : u; if (a > .28 && a < .72) return a < .33 || a > .67 ? [242, 194, 48] : [208, 86, 106]; k = ((across ? u : v) * 5 % 1) < .08 ? .78 : 1; }
  else if (ch === 'b') k = ((fx * 13.7 + fz * 7.3) * 31 % 1) < .2 ? .9 : 1;
  return [c[0] * k, c[1] * k, c[2] * k];
}
const hallAcross = (b, f, x, d) => (cellOf(b, f, x - 1, d) === 'h' || cellOf(b, f, x + 1, d) === 'h') && cellOf(b, f, x, d - 1) !== 'h' && cellOf(b, f, x, d + 1) !== 'h';
// renderWalk draws the view from st ({ f, x, z, a }) into the box X0, Y0, VW x VH of g
function renderWalk(g, X0, Y0, VW, VH, b, st) {
  VW = Math.max(8, VW | 0); VH = Math.max(8, VH | 0);
  const dirX = Math.cos(st.a), dirZ = Math.sin(st.a), plX = -dirZ * .7, plZ = dirX * .7, f = st.f, half = VH / 2;
  // floor and ceiling, a pixel at a time
  const img = g.createImageData(VW, VH), px = img.data;
  for (let y = 0; y < VH; y++) {
    const p = y - half + .5, floorRow = p > 0, dist = Math.abs(half / p);
    const fog = clamp(1 - dist * .09, .25, 1);
    if (!floorRow) {
      const c = 236 * fog;
      for (let x = 0; x < VW; x++) { const o = (y * VW + x) * 4; px[o] = c; px[o + 1] = c * .97; px[o + 2] = c * .92; px[o + 3] = 255; }
      continue;
    }
    const lx = st.x + dist * (dirX - plX), lz = st.z + dist * (dirZ - plZ), sx = dist * 2 * plX / VW, sz = dist * 2 * plZ / VW;
    for (let x = 0; x < VW; x++) {
      const fx = lx + sx * x, fz = lz + sz * x, ch = cellOf(b, f, Math.floor(fx), Math.floor(fz));
      const cxi = Math.floor(fx), czi = Math.floor(fz), c = ch === '.' ? [60, 70, 60] : floorColor(ch, fx, fz, ch === 'h' && hallAcross(b, f, cxi, czi)), o = (y * VW + x) * 4;
      px[o] = c[0] * fog; px[o + 1] = c[1] * fog; px[o + 2] = c[2] * fog; px[o + 3] = 255;
    }
  }
  g.putImageData(img, X0, Y0);
  // walls, a column at a time; each column remembers how far its wall is
  const zbuf = new Float32Array(VW), fdx = frontDoorX(b);
  for (let x = 0; x < VW; x++) {
    const cam = 2 * x / VW - 1, rx = dirX + plX * cam, rz = dirZ + plZ * cam;
    let mx = Math.floor(st.x), mz = Math.floor(st.z);
    const ddx = Math.abs(1 / rx), ddz = Math.abs(1 / rz), stx = rx < 0 ? -1 : 1, stz = rz < 0 ? -1 : 1;
    let sdx = (rx < 0 ? st.x - mx : mx + 1 - st.x) * ddx, sdz = (rz < 0 ? st.z - mz : mz + 1 - st.z) * ddz;
    const lintels = [];
    let hit = null;
    for (let n = 0; n < 64 && !hit; n++) {
      let nx = mx, nz = mz, side, dist;
      if (sdx < sdz) { dist = sdx; sdx += ddx; nx += stx; side = 0; } else { dist = sdz; sdz += ddz; nz += stz; side = 1; }
      const kind = edge(b, f, mx, mz, nx, nz);
      const wx = side === 0 ? st.z + dist * rz : st.x + dist * rx, u = wx - Math.floor(wx);
      if (kind === 'wall') hit = { dist, side, mx, mz, nx, nz, u, out: cellOf(b, f, nx, nz) === '.' };
      else { if (kind === 'door') lintels.push({ dist, side, mx, mz }); mx = nx; mz = nz; }
    }
    if (!hit) continue;
    zbuf[x] = hit.dist;
    const lh = VH / hit.dist, top = half - lh / 2, fog = clamp(1 - hit.dist * .09, .25, 1);
    const ch = cellOf(b, f, hit.mx, hit.mz), base = shade(ROOMS[ch].wall, hit.side ? -22 : 0);
    const col = (hex, k = fog) => { const [r, gg, bb] = hexRGB(hex); return `rgb(${r * k | 0},${gg * k | 0},${bb * k | 0})`; };
    g.fillStyle = col(base); g.fillRect(X0 + x, Y0 + top, 1, lh);
    g.fillStyle = col(shade(ROOMS[ch].floor, -30)); g.fillRect(X0 + x, Y0 + top + lh * .92, 1, lh * .08);
    const has = k => b.items.some(it => it.k === k && it.f === f && it.x === hit.mx && it.d === hit.mz);
    const front = f === 0 && hit.out && hit.mz === b.dp - 1 && hit.nz === b.dp && hit.mx === fdx;
    if (front && hit.u > .2 && hit.u < .8) { g.fillStyle = col('#8a5a2e'); g.fillRect(X0 + x, Y0 + top + lh * .12, 1, lh * .8); if (hit.u > .66 && hit.u < .72) { g.fillStyle = col('#f2c230'); g.fillRect(X0 + x, Y0 + top + lh * .5, 1, Math.max(1, lh * .05)); } }
    else if (hit.out && has('window') && hit.u > .2 && hit.u < .8) {
      const edgeU = hit.u < .25 || hit.u > .75 || Math.abs(hit.u - .5) < .03;
      g.fillStyle = col('#fbf8ef'); g.fillRect(X0 + x, Y0 + top + lh * .2, 1, lh * .4);
      if (!edgeU) { g.fillStyle = col('#9be0f0'); g.fillRect(X0 + x, Y0 + top + lh * .23, 1, lh * .16); g.fillRect(X0 + x, Y0 + top + lh * .42, 1, lh * .15); }
    } else if (has('picture') && hit.u > .32 && hit.u < .68) {
      g.fillStyle = col('#f2c230'); g.fillRect(X0 + x, Y0 + top + lh * .28, 1, lh * .22);
      if (hit.u > .35 && hit.u < .65) { g.fillStyle = col('#5aa83a'); g.fillRect(X0 + x, Y0 + top + lh * .36, 1, lh * .11); g.fillStyle = col('#9be0f0'); g.fillRect(X0 + x, Y0 + top + lh * .3, 1, lh * .06); }
    }
    // the strip of wall over each doorway, nearest last
    for (let i = lintels.length - 1; i >= 0; i--) {
      const L = lintels[i], h2 = VH / L.dist, t2 = half - h2 / 2, f2 = clamp(1 - L.dist * .09, .25, 1);
      g.fillStyle = col(shade(ROOMS[cellOf(b, f, L.mx, L.mz)].wall, L.side ? -22 : 0), f2); g.fillRect(X0 + x, Y0 + t2, 1, h2 * .2);
    }
  }
  // furniture, furthest first, behind walls where they're nearer
  const things = b.items.filter(it => it.f === f && !ITEMS[it.k].wall).map(it => {
    const ox = it.x + .5 - st.x, oz = it.d + .5 - st.z, inv = 1 / (plX * dirZ - dirX * plZ);
    return { it, tx: inv * (dirZ * ox - dirX * oz), tz: inv * (-plZ * ox + plX * oz) };
  }).filter(o => o.tz > .15).sort((a, c) => c.tz - a.tz);
  for (const o of things) {
    const s = spr(o.it.k), h = VH / o.tz * (s.height / 28), wd = h * s.width / s.height;
    const sxc = VW / 2 * (1 + o.tx / o.tz), floorY = half + half / o.tz, x0 = Math.round(sxc - wd / 2);
    for (let x = Math.max(0, x0); x < Math.min(VW, x0 + wd); x++) {
      if (o.tz >= zbuf[x] && zbuf[x]) continue;
      const u = Math.min(s.width - 1, Math.floor((x - x0) / wd * s.width));
      g.drawImage(s, u, 0, 1, s.height, X0 + x, Y0 + floorY - h, 1, h);
    }
  }
}

// ---------- The client ----------
function showClient() {
  if (anim) return;
  if (floorsUsed(B) === 0) { say(t('empty')); SFX.no(); return; }
  shakeTest(ok => {
    if (!ok) { openCard(`<h2 id="cardTitle">${t('wobblyT')}</h2><img class="bigpic" src="${picSrc(job.id)}" alt=""><p>${t('wobbly')}</p><div class="row"><button class="btn go" type="button" data-act="close">${t('keep')}</button></div>`); return; }
    const miss = checks(job, B).filter(w => !w.ok);
    if (miss.length) {
      SFX.no();
      openCard(`<h2 id="cardTitle">${t('almostT')}</h2><img class="bigpic" src="${picSrc(job.id)}" alt=""><p class="ask">${t('almost')}</p><div class="grid">${miss.map(w => `<div class="pick miss"><img src="${picSrc(w.pic, w.colors)}" alt="">${w.label}<span class="n">${w.k === 'stairs' || w.k === 'roof' ? '' : `${w.have}/${w.need}`}</span></div>`).join('')}</div><div class="row"><button class="btn go" type="button" data-act="close">${t('keep')}</button></div>`);
      return;
    }
    cut = 0; mode = 'anim';
    anim = { kind: 'move', t0: performance.now() };
  });
}
function starsCard() {
  mode = 'build';
  const got = [true, !B.fell, cost(B) <= job.budget], n = got.filter(Boolean).length;
  S.stars[job.id] = Math.max(S.stars[job.id] || 0, n); B.moved = true;
  const i = JOBS.indexOf(job), next = JOBS.slice(i + 1).find(j => !S.stars[j.id]) || JOBS.find(j => !S.stars[j.id]);
  if (next) S.at = next.id;
  save();
  const names = [t('starDone'), t('starStood'), t('starBudget')];
  openCard(`<h2 id="cardTitle">${t('movedT', { who: t('who.' + job.id + '.name') })}</h2><img class="bigpic" src="${picSrc(job.id)}" alt=""><p class="ask">${t('who.' + job.id + '.thanks')}</p><p class="stars" aria-label="${n} of 3 stars">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</p><ul class="starlist">${names.map((s, j) => `<li class="${got[j] ? '' : 'no'}">${got[j] ? '★' : '☆'} ${s}</li>`).join('')}</ul>${corgiLine(job.id)}<div class="row"><button class="btn" type="button" data-act="close">${t('stay')}</button>${next ? `<button class="btn go" type="button" data-act="job" data-job="${next.id}">${t('nextClient')}</button>` : `<button class="btn go" type="button" data-act="board">${t('clients')}</button>`}</div>`);
  renderPanel();
}
const corgiLine = id => `<p class="corgis"><img src="${picSrc('bread')}" alt="">${t('corgisFound', { n: corgiSet(id).size, of: CORGI_KEYS.length })}</p>`;
function wantGrid(j) {
  return `<div class="grid">${checks(j, newBuild(j.w, j.dp)).map(w => `<div class="pick"><img src="${picSrc(w.pic, w.colors)}" alt="">${w.label}<span class="n">${w.k === 'stairs' || w.k === 'roof' ? '' : '×' + w.need}</span></div>`).join('')}</div>`;
}
function clientCard(j) {
  if (j.free) {
    const b = buildFor(j), plot = k => {
      const P = PLOTS[k], now = P.w === b.w && P.dp === b.dp, fits = now || canResize(b, P.w, P.dp);
      return `<button class="btn plot" type="button" data-act="plot" data-k="${k}"${fits && !now ? '' : ' disabled'} aria-pressed="${now}">${t('plots.' + k)}<small>${t('lot', { w: P.w, d: P.dp })}</small>${now ? `<small>${t('plotNow')}</small>` : fits ? '' : `<small>${t('plotTooSmall')}</small>`}</button>`;
    };
    openCard(`<h2 id="cardTitle">${t('free')}</h2><img class="bigpic" src="${picSrc('floors')}" alt=""><p>${t('freeLine')}</p><h3>${t('plotT')}</h3><div class="plots">${Object.keys(PLOTS).map(plot).join('')}</div><div class="row"><button class="btn" type="button" data-act="board">${t('others')}</button><button class="btn go" type="button" data-act="close">${t('startBuilding')}</button></div>`);
    return;
  }
  openCard(`<h2 id="cardTitle">${t('who.' + j.id + '.name')}</h2><img class="bigpic" src="${picSrc(j.id)}" alt=""><p class="ask">${t('who.' + j.id + '.ask')}</p>${wantGrid(j)}<p class="soft">${t('lot', { w: buildFor(j).w, d: buildFor(j).dp })} · ${t('budget', { b: j.budget })}</p><div class="row"><button class="btn" type="button" data-act="board">${t('others')}</button><button class="btn go" type="button" data-act="close">${t('startBuilding')}</button></div>`);
}
function boardCard() {
  const tile = (j, i) => {
    const ok = unlocked(i), s = S.stars[j.id] || 0;
    return `<button class="btn client" type="button" data-act="job" data-job="${j.id}"${ok ? '' : ' disabled'}><img src="${picSrc(j.id)}" alt="">${t('who.' + j.id + '.name')}<span class="stars" aria-label="${s} of 3 stars">${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''}</span>${ok ? (s ? '' : `<small>${t('newClient')}</small>`) : `<small>${t('locked', { who: t('who.' + JOBS[i - 1].id + '.name') })}</small>`}${corgiSet(j.id).size ? `<small class="cfound"><img src="${picSrc('bread')}" alt="">${corgiSet(j.id).size}/${CORGI_KEYS.length}</small>` : ''}</button>`;
  };
  openCard(`<h2 id="cardTitle">${t('clientsT')}</h2><div class="board">${JOBS.map(tile).join('')}<button class="btn client" type="button" data-act="job" data-job="free"><img src="${picSrc('floors')}" alt="">${t('free')}<small>${t('freeLine')}</small></button></div><div class="row"><button class="btn" type="button" data-act="close">${t('keep')}</button></div>`, '.client:not(:disabled)');
}
function startJob(id, card = true) {
  job = jobById(id) || JOBS[0];
  if (!job.free) S.at = job.id;
  B = buildFor(job); floor = 0; cut = 0; view = 'plan'; walkKeys.clear(); tool = 'l'; cur.on = false; anim = null;
  mode = 'build'; stage.hidden = false; $('#zoom').hidden = false; save(); hud(); renderPanel();
  if (card) clientCard(job);
}

// ---------- Cards ----------
// The card itself is the kit's (RDG.card, #68); this game used to hold its own copy.
// esc: the button Escape (a controller's B) presses, where it isn't Close
let cardBack = null;
const CARD = RDG.card({ onClose() { cv.focus({ preventScroll: true }); if (cardBack) { const f = cardBack; cardBack = null; f(); } } });
function openCard(html, focusSel, esc) { CARD.open(html, { focus: focusSel, esc }); }
function closeCard() { CARD.close(); }
// the Menu card (shared/menu.js) stops the game and its keys the way a card does
const cardOpen = () => CARD.isOpen() || RDG.menuOpen();
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === 'close') closeCard();
  else if (a === 'board') boardCard();
  else if (a === 'job') startJob(b.dataset.job);
  else if (a === 'book') openBook('welcome');
  else if (a === 'toTitle') titleScreen();
  else if (a === 'plot') { const P = PLOTS[b.dataset.k]; if (P && resizeBuild(B, P.w, P.dp)) { SFX.place(); floor = 0; cut = 0; save(); renderPanel(); clientCard(job); } }
});

// ---------- Pick a file, title, help ----------
function fileSum(d) {
  const n = d.stars ? Object.keys(d.stars).length : 0;
  return n ? t('fileSum', { n, of: JOBS.length, s: Object.values(d.stars).reduce((a, b) => a + b, 0) }) : t('fileNew');
}
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  Object.assign(S, DEF(), DEV, store.load(n));
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
// The game opens on the kit's title screen (23 Dec): what the game is, How
// to play and Play, then Pick a file. The intro and How to play used to sit
// on top of Pick a file.
function titleOff() {
  mode = 'title'; B = null; hud(); renderPanel(); toggleHelp(false);
  stage.hidden = true; $('#zoom').hidden = true; $('#pad').hidden = true;
}
function titleScreen() {
  if (anim) return;
  titleOff();
  RDG.title(CARD, { name: t('title'), text: t('titleText'), onPlay: pickCard, onHowto: () => openBook('title'), labels: { play: t('play'), howto: t('book.open'), home: t('allGames') } });
}
function pickCard() {
  if (anim) return;
  titleOff();
  openCard(`<h2 id="cardTitle">${t('title')}</h2><img class="bigpic" src="${picSrc('floors')}" alt=""><h3>${t('pickFile')}</h3><div id="who"></div><div class="row"><button class="btn" type="button" data-act="toTitle">${t('back')}</button></div>`, null, 'toTitle');
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => {
    useFile(n, m);
    startJob(S.at, false);
    if (!S.seenHelp) { S.seenHelp = true; save(); cardBack = () => clientCard(job); welcomeCard(); }
    else clientCard(job);
  } });
  const f = $('#who button'); if (f) f.focus();
}
$('#whoBtn').addEventListener('click', pickCard);
$('#jobBtn').addEventListener('click', () => { if (!anim) boardCard(); });
function toggleHelp(open = $('#help').hidden) {
  $('#help').hidden = !open; $('#helpBtn').setAttribute('aria-expanded', open);
  if (open) { $('#helpTitle').textContent = t('helpTitle'); $('#helpList').innerHTML = STR.help.map(l => `<li>${l}</li>`).join(''); $('#helpClose').focus(); }
}
$('#helpBtn').addEventListener('click', () => toggleHelp());
$('#helpBook').textContent = t('book.open');
$('#helpBook').addEventListener('click', () => { toggleHelp(false); openBook('help'); });
$('#helpClose').addEventListener('click', () => { toggleHelp(false); cv.focus(); });
$('#helpClose').setAttribute('aria-label', t('closeHelp'));
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });

// ---------- How to play: the picture book ----------
// The 6 Dec standard (RDG.book). Each page is a little scene drawn with the
// game's own drawPlan and drawSide on a small made-up building.
const BKW = 192, BKH = 144;
const demo = (rows, w = 6) => { const b = newBuild(w); rows.forEach((r, f) => { b.floors[f] = r; }); return b; };
// the ground floor of the demo house, row by row from the back: bedroom and bathroom, then the kitchen at the front
const G0 = '......' + '......' + 'bbbttt' + 'bbbttt' + 'kkkkks' + 'kkkkks';
const G1 = '......' + '......' + '......' + '......' + 'bbbbbb' + 'bbbbbb';
function inSide(g, b, o, now) {
  const s = sideSize(b, o.nf || shownFloors(b));
  g.fillStyle = '#9fd2f2'; g.fillRect(0, 0, BKW, BKH);
  g.save(); g.translate((BKW - s.w) / 2 | 0, BKH - s.h); drawSide(g, b, o); g.restore();
}
const BOOK = [
  { key: 'client', loop: 4, draw(g, k) {
    const b = demo([]);
    const x = 96 + Math.round(Math.sin(k * 1.6) * 10);
    inSide(g, b, { walker: { who: 'bunny', x: x - 0, hop: Math.abs(Math.sin(k * 6)) * 2 } });
    const icons = ['bed', 'stove', 'toilet'].slice(0, Math.min(3, Math.floor(k / .6)));
    if (icons.length) bubble(g, x + 4, BKH - 62, icons);
  } },
  { key: 'plan', loop: 5, draw(g, k) {
    const cells = [...G0].map((c, i) => [c, i]).filter(([c]) => c !== '.');
    const n = Math.min(cells.length, Math.floor(k / 3.6 * cells.length));
    const row = Array(36).fill('.'); cells.slice(0, n).forEach(([c, i]) => { row[i] = c; });
    const b = demo([row.join('')]);
    g.fillStyle = '#24548f'; g.fillRect(0, 0, BKW, BKH);
    g.save(); g.translate(16, 0); drawPlan(g, b, { f: 0, cursor: n < cells.length ? { x: cells[n][1] % 6, y: cells[n][1] / 6 | 0 } : null }); g.restore();
  } },
  { key: 'decorate', loop: 5, draw(g, k) {
    const b = demo([G0]);
    const put = [{ k: 'stove', f: 0, x: 1, d: 5 }, { k: 'fridge', f: 0, x: 3, d: 5 }, { k: 'window', f: 0, x: 2, d: 5 }, { k: 'plant', f: 0, x: 4, d: 5 }];
    b.items = put.slice(0, Math.floor(k / 1));
    inSide(g, b, { nf: 2 });
  } },
  { key: 'up', loop: 5, draw(g, k) {
    const row = [...G1], n = Math.min(12, Math.floor(k / 3 * 12)), up = Array(36).fill('.');
    for (let i = 0; i < n; i++) up[24 + (i % 2 ? 6 : 0) + (i >> 1)] = row[24];
    const b = demo([G0, up.join('')]);
    b.items = [{ k: 'stove', f: 0, x: 1, d: 5 }, { k: 'bed', f: 1, x: 2, d: 5 }].filter(it => it.f === 0 || n >= 12);
    inSide(g, b, { nf: 2 });
  } },
  { key: 'shake', loop: 4.5, draw(g, k) {
    // the upstairs sticks out two squares past the downstairs: the far one falls
    const b = demo([], 8);
    b.floors[0] = '........' + '........' + 'bbbttt..' + 'bbbttt..' + 'kkkkks..' + 'kkkkks..';
    b.floors[1] = '........' + '........' + '........' + '........' + '..bbbbbb' + '..bbbbbb';
    const u = unsupported(b), hide = new Set(u.map(p => p.f + ',' + p.x + ',' + p.d));
    const amp = k < 1.6 ? 2 * Math.sin(k * 40) : 0, drop = Math.max(0, k - .6);
    if (k < .6) inSide(g, b, { nf: 2, shake: amp });
    else if (k < 3) inSide(g, b, { nf: 2, shake: amp, hide, falls: u.map(p => ({ ...p, y: 300 * drop * drop, a: k > 2 ? Math.max(0, 1 - (k - 2) * 2) : 1 })) });
    else { b.wobbly = u; inSide(g, b, { nf: 2 }); }
  } },
  { key: 'walk', loop: 6, draw(g, k) {
    const b = demo([G0]);
    b.items = [{ k: 'stove', f: 0, x: 1, d: 5 }, { k: 'fridge', f: 0, x: 3, d: 4 }, { k: 'bed', f: 0, x: 2, d: 2 }, { k: 'plant', f: 0, x: 0, d: 2 }, { k: 'tub', f: 0, x: 4, d: 2 }, { k: 'window', f: 0, x: 1, d: 2 }, { k: 'picture', f: 0, x: 2, d: 3 }];
    // from the kitchen through the doorway into the bedroom, then a look round
    const z = 5.4 - Math.min(2, k * .8), a = -Math.PI / 2 + (k > 2.6 ? Math.min(1, (k - 2.6) * .8) * 1.2 : 0);
    renderWalk(g, 0, 0, BKW, BKH, b, { f: 0, x: .55, z, a });
  } },
  { key: 'move', loop: 5, draw(g, k) {
    const b = demo([G0]);
    b.items = [{ k: 'stove', f: 0, x: 1, d: 5 }, { k: 'window', f: 0, x: 3, d: 5 }];
    const s = sideSize(b, 1), door = (s.w - 6 * T) / 2 - 2, x = Math.min(door, -10 + k * 60);
    inSide(g, b, { nf: 1, walker: { who: 'bunny', x, hop: x >= door ? 0 : Math.abs(Math.sin(k * 8)) * 3, a: x >= door ? Math.max(0, 1 - (k - 2.2) * 2) : 1 } });
    if (k > 2.8) { const st = spr('star'); for (let i = 0; i < 3; i++) if (k > 2.8 + i * .4) g.drawImage(st, 70 + i * 18, 20); }
  } },
].map(p => ({ title: STR.book[p.key][0], text: STR.book[p.key][1], loop: p.loop, draw: (g, k) => p.draw(g, k) }));
let bookFrom = null;
const book = RDG.book({ w: BKW, h: BKH, pages: BOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? titleScreen() : closeCard() });
function openBook(from) { bookFrom = from; openCard('<div id="book"></div>'); book.show($('#book'), 0); }
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('book.welcomeT')}</h2><p>${t('book.welcome', { n: BOOK.length })}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="book">${t('book.open')}</button></div>`);
}

// ---------- Keys and controller ----------
addEventListener('keydown', e => {
  if (cardOpen() || e.target.closest?.('input')) return;
  const k = e.key;
  if (k === 'h' || k === 'H') { if (mode !== 'title') toggleHelp(); return; }
  if (!$('#help').hidden && k === 'Escape') { toggleHelp(false); return; }
  if (mode !== 'build' || anim) return;
  const onCanvas = document.activeElement === cv || document.activeElement === document.body;
  if (view === 'walk') {
    const w = WALK_KEYS[k.length === 1 ? k.toLowerCase() : k];
    if (w && (onCanvas || !e.target.closest?.('button'))) { e.preventDefault(); walkKeys.add(w); return; }
    if (k === 'v' || k === 'V') { setView('plan'); return; }
    if (k === '[' || k === 'PageDown') { useStairs(-1); return; }
    if (k === ']' || k === 'PageUp') { useStairs(1); return; }
    if (k === 't' || k === 'T') shakeTest();
    return;
  }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (d && onCanvas) {
    e.preventDefault();
    const maxY = view === 'plan' ? B.dp - 1 : sideFloors() - 1;
    // in the side view up is up a floor
    // the cursor reaches one square past the lot, where the corgis hide: the
    // street on the plan, the bushes beside the house in the side view
    if (cur.on) {
      if (view === 'plan') { cur.x = clamp(cur.x + d[0], 0, W() - 1); cur.y = clamp(cur.y + d[1], 0, B.dp); }
      else { cur.y = clamp(cur.y - d[1], 0, maxY); cur.x = clamp(cur.x + d[0], cur.y ? 0 : -1, cur.y ? W() - 1 : W()); }
    } else { cur.x = W() >> 1; cur.y = view === 'plan' ? B.dp - 1 : 0; }
    cur.on = true; keepInView();
    if (view === 'plan' && e.shiftKey) { if (paintAt(cur.x, cur.y)) changed(); }
    return;
  }
  if ((k === ' ' || k === 'Enter') && onCanvas) {
    e.preventDefault();
    if (!cur.on) { cur.on = true; cur.x = W() >> 1; cur.y = view === 'plan' ? B.dp - 1 : 0; return; }
    if (keyCorgi()) return;
    if (view === 'plan') { if (paintAt(cur.x, cur.y)) changed(); } else placeAt(cur.x, cur.y);
    return;
  }
  if (k === 'v' || k === 'V') { setView(view === 'plan' ? 'side' : 'walk'); return; }
  if (k === '[' || k === 'PageDown') { step(view === 'plan' ? -1 : -1); return; }
  if (k === ']' || k === 'PageUp') { step(1); return; }
  if (k === 't' || k === 'T') { shakeTest(); return; }
  if (k === '+' || k === '=') { zoomStep(1); return; }
  if (k === '-' || k === '_') { zoomStep(-1); return; }
  if (/^[1-9]$/.test(k)) {
    const list = view === 'plan' ? planTools() : [...ITEM_KEYS, 'takeOut'];
    const nk = list[+k - 1]; if (nk) { tool = nk; SFX.pick(); renderPanel(); say(toolName(nk), picSrc(view === 'plan' ? (ROOMS[nk] ? 'room:' + nk : isYardTool(nk) ? 'yard:' + nk[1] : 'erase') : nk), 1200); }
    return;
  }
  // a controller has no number keys: the shoulder buttons step through the tools
  const stepT = { q: -1, e: 1 }[k.toLowerCase()];
  if (stepT) {
    const list = view === 'plan' ? planTools() : [...ITEM_KEYS, 'takeOut'];
    tool = list[(list.indexOf(tool) + stepT + list.length) % list.length]; SFX.pick(); renderPanel();
    say(toolName(tool), null, 1000);
  }
});
const planTools = () => [...ROOM_KEYS, 'erase', ...(floor === 0 ? YARD_KEYS.map(k => 'y' + k) : [])];
const toolName = k => STR.rooms[k] || (isYardTool(k) ? STR.yard[k[1]] : STR.items[k]) || (k === 'erase' ? t('erase') : t('takeOut'));
const WALK_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
addEventListener('keyup', e => { const w = WALK_KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (w) walkKeys.delete(w); });
addEventListener('blur', () => walkKeys.clear());
RDG.noZoom(() => mode === 'build' && !cardOpen(), ['#cv', '#pad']);
RDG.pad({ a: ' ', b: 'Escape', x: 'v', y: 'h', select: 'h', l: '[', r: ']', zl: 'q', zr: 'e', start: 't', stick: walkStick });

// ---------- Start ----------
hud(); titleScreen();
requestAnimationFrame(frame);
