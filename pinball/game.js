// Pinball, Trello #61, the oldest kid tester's idea: tables you pick from,
// each upright like a real cabinet. Two flippers, a plunger, three pop
// bumpers, two slingshots, two banks of three drop targets with a secret hole
// behind each, three top lanes for the bonus multiplier, a ramp, a barn whose
// tunnel runs under the top corner past lost things, a mode hole, a spinner
// and a backbox. Score, three balls, a best score per table per save file,
// and a high score table per table for the device.
//
// How it got here, 26 and 27 Nov: the first draft was one plain table in a
// bubble bath, with the card's ramps left for later. Randi asked for
// "something a bit more elaborate" (pinball as she remembers it, "complicated
// with secret holes and spaces and ramps and tracks"), then for The Mighty
// Pepper's ranch, then "into the barn ... under the house deck and past the
// lost shoes and socks", then a second table, Zombies of Tomorrow. Both
// tables play on the one layout; what makes each its own is in its file
// (table-pepper.js, table-zombies.js), added to TABLES below. The rest of the
// card's Later list came on 28 Nov: multiball, the tilt and missions.
//
// The table is drawn 180 x 320 pixels on a small canvas and the backbox
// 180 x 64 on another, scaled up with smoothing off, like Bread. Everything
// is measured in those pixels: the ball's radius is 4 and gravity is in
// pixels a second squared.
//
// Physics: a fixed step of 1/480 s, as many steps a frame as the time that
// passed (capped, so a slow frame doesn't fling the ball). The ball's top
// speed is TUNE.maxSpeed, about 2 pixels a step, under half its radius, so it
// can't pass through a wall or a flipper between two steps. A flipper hit uses
// the flipper's own speed where the ball touches it: a ball caught near the tip
// while the flipper is still swinging goes fastest, one met by a flipper that
// has already stopped only bounces. On the ramp and in the tunnel the ball
// leaves the physics and follows a path. Every number here is ours.
const $ = q => document.querySelector(q);

// ---------- Strings ----------
// Every visible string is here by key (the parent rule for a new product).
// A table's own words (its name, its targets, its mode) are in its file and
// read first; these are the words every table shares.
const STR = {
  title: 'Pinball',
  pickTable: 'Pick a table',
  tableTop: 'Top score: {best} {i}',
  tableNone: 'No scores yet.',
  howH: 'How to play',
  // Pick a table's one line of keys (23 Dec: the rules list it had went
  // into the picture book, book.js; the keys are listed nowhere else)
  howKeys: 'Keys: ← → flip, hold Space to shoot, ↑ nudges. Controller: L R flip, A shoots, X nudges.',
  howBalls: 'You get 3 balls.',
  // the picture book (book.js): a title and a line a page
  bkPage: 'Page {n} of {of}', bkNext: 'Next', bkDone: 'Done', bkClose: 'Close',
  bkShootT: 'Shoot', bkShoot: 'Hold the right side, then let go. Or hold Space.',
  bkFlipT: 'Flip', bkFlip: 'Tap the left or right side to flip. Keys ← →, controller L R.',
  bkRampT: 'Ramp', bkRamp: 'Shoot up the fence ramp. Again soon pays more.',
  bkBarnT: 'Barn', bkBarn: 'Shoot into the barn. The ball finds a lost shoe or sock.',
  bkMissionT: 'Missions', bkMission: 'NEW MISSION on the score screen: do it before time runs out.',
  bkNudgeT: 'Nudge', bkNudge: 'Swipe up fast to nudge the table. Keys ↑, controller X.',
  bkTiltT: 'Tilt', bkTilt: 'Nudge too much and the table tilts. The flippers stop.',
  bkRocketT: 'Rocket', bkRocket: 'Zombies table: light all three portholes, then shoot the hatch.',
  bkMultiT: 'Multiball', bkMulti: 'Zombies table: shoot the crate three times. Three balls at once!',
  bkHighT: 'High score', bkHigh: 'A top-ten score? Tap ▲ and ▼ for your initials, then Save.',
  play: 'Play {table}',
  again: 'Play again',
  changeTable: 'Change table',
  allGames: '← All games',
  // the title screen's line, the home card's (its "best score for each table
  // on each save file" went with the save files on 18 Dec)
  titleText: 'Two pinball tables: The Mighty Pepper\'s ranch and Zombies of Tomorrow. Ride the ramp, find the lost things under the house, and knock down the targets to reach the secret holes. Three balls, and a high score list for each table. Our oldest kid tester asked for this one.',
  titlePlay: 'Play',
  back: 'Back',
  overH: 'Game over',
  toBeat: 'Score to beat: {best}',
  liveBall: 'Ball {n} of 3',
  liveSaved: 'Ball saved',
  liveRamp: 'Ramp, {v} points',
  liveOver: 'Game over. Score {score}.',
  canvas: 'Pinball table: {table}',
  soundOn: '🔊', soundOff: '🔇',
  soundOnL: 'Sound on', soundOffL: 'Sound off',
  // on the score screen (the 3 x 5 pixel font: capitals, numbers, a few marks)
  dBall: 'BALL {n}',
  dReady: 'PULL PLUNGER',
  dRamp: 'RAMP {v}',
  dSaved: 'BALL SAVED',
  dWarn: 'TILT WARNING',
  dWarnLast: 'LAST WARNING',
  dTilt: 'TILT',
  liveWarn: 'Tilt warning {n} of {of}',
  liveTilt: 'Tilt. The flippers are off until the next ball.',
  // missions: the tables give each its name on the score screen (mis_<id>)
  // and a sentence for screen readers (goal_<id>, {n} is how many)
  dMission: 'NEW MISSION',
  dMisDone: 'MISSION {v}',
  dMisAll: 'ALL MISSIONS {v}',
  dMisOut: 'OUT OF TIME',
  dMisT: '{m} {got}/{need}  {s}',
  liveMission: 'New mission, {s} seconds: {goal}.',
  liveMisDone: 'Mission done, {v} points.',
  liveMisAll: 'Every mission done, {v} points more.',
  liveMisOut: 'Out of time for that mission.',
  // the high score table: one a table for the whole device, like a cabinet
  hsH: 'High scores',
  hsNone: 'No high scores yet.',
  hsRow: '{i} {s}',
  hsNew: 'New',
  hsEnterH: 'New high score!',
  hsEnter: 'Number {rank}. Your initials:',
  hsUp: 'Letter {n}, next',
  hsDown: 'Letter {n}, back',
  hsNow: 'Your initials: {i}',
  hsSave: 'Save my score',
  dHigh: 'HIGH SCORES',
  dHs: '{r} {i}',
  dBonus: 'BONUS {b}',
  dBonusX: 'BONUS {b} X{m}',
  dOver: 'GAME OVER',
  dTitle: 'PINBALL',
  dSave: 'SAVE',
  // the rocket, on a layout that has one
  dFuel: 'FUEL {n}/{of}',
  dRocketReady: 'ROCKET READY!',
  dLiftOff: 'LIFT OFF!',
  dOrbit: 'ORBIT {v}',
  dTouchdown: 'TOUCHDOWN',
  liveFuel: 'Fuel {n} of {of}',
  liveRocketReady: 'The rocket is fuelled: shoot its hatch',
  liveLiftOff: 'Lift off',
  liveOrbit: 'In orbit, {v} points',
  liveTouchdown: 'Touchdown',
  // multiball, on a layout that has it
  dLock: 'BALL LOCKED {n}/{of}',
  dMulti: 'MULTIBALL!',
  dJackpot: 'JACKPOT {v}',
  dMultiT: 'RAMP = {v}',
  liveLock: 'Ball locked, {n} of {of}',
  liveMulti: 'Multiball: three balls. The ramp is the jackpot',
  liveJackpot: 'Jackpot, {v} points',
  liveMultiOver: 'Multiball over',
};
const t = (k, v = {}) => ((TB && TB.str[k]) ?? STR[k]).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const fmt = n => Math.round(n).toLocaleString('en-US');

// ---------- Save data ----------
// Decided 18 Dec (Randi): Pinball works like an old cabinet, with a top score
// list and nothing else. It had the three save files from 26 Nov, each with
// its own best score and running counts, and the list was added on 28 Nov so
// the files could see each other's scores; the list turned out to be the
// part that mattered. What is kept: the list, the last initials entered on
// this device, and sound. S counts things for the game being played.
const SOUND = 'pinball-sound', INI_KEY = 'pinball-ini';
const DEF = { ramps: 0, stash: 0, stashes: 0, secrets: 0, frenzies: 0, ducks: 0, rows: 0, tubs: 0, flights: 0, multis: 0, jackpots: 0, missions: 0 };
const SND = { on: (() => { try { return localStorage.getItem(SOUND) !== 'off'; } catch (e) { return true; } })() };
let S = { ...DEF };
const lastIni = () => { try { const i = localStorage.getItem(INI_KEY); return /^[A-Z]{3}$/.test(i) ? i : 'AAA'; } catch (e) { return 'AAA'; } };

// The high score table (28 Nov, Randi's ask): one list per table for the
// device, the way an arcade cabinet keeps one for everyone who plays it.
// Ten places since 18 Dec (five at first, ours; ten gives a whole family
// room), three initials each, A to Z, kept under `pinball-scores` as
// `{ pepper: [{ i, s }], zombies: [...] }`, highest first; a tie goes under
// the score already there.
const HS_KEY = 'pinball-scores', HS_N = 10, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
let HS = (() => { try { return JSON.parse(localStorage.getItem(HS_KEY)) || {}; } catch (e) { return {}; } })();
const highs = id => (Array.isArray(HS[id]) ? HS[id] : []).filter(h => h && typeof h.s === 'number' && /^[A-Z]{3}$/.test(h.i));
// where a score would go on the list (1 to HS_N), or 0 if it doesn't make it
function hsRank(id, score) {
  if (score <= 0) return 0;
  const list = highs(id), at = list.findIndex(h => score > h.s);
  const r = (at < 0 ? list.length : at) + 1;
  return r <= HS_N ? r : 0;
}
function hsAdd(id, i, score) {
  const list = highs(id), r = hsRank(id, score);
  if (!r) return 0;
  list.splice(r - 1, 0, { i, s: Math.round(score) });
  HS[id] = list.slice(0, HS_N);
  try { localStorage.setItem(HS_KEY, JSON.stringify(HS)); } catch (e) { }
  return r;
}
// The save files' best scores go onto the list once, so nobody's best was
// lost when the files went: each file's best on each table, under the
// initials that file last entered (else AAA), unless that very score is on
// the list already. The old saves are left where they are.
function foldOldFiles() {
  try {
    if (localStorage.getItem('pinball-folded')) return;
    for (let n = 1; n <= 3; n++) {
      const d = JSON.parse(localStorage.getItem(`pinball:file${n}`) || 'null'); if (!d) continue;
      const f = 'best' in d ? { pepper: d } : d, ini = /^[A-Z]{3}$/.test(d.ini) ? d.ini : 'AAA';
      for (const id of Object.keys(TABLES)) {
        const best = f[id] && f[id].best;
        if (best > 0 && !highs(id).some(h => h.s === Math.round(best))) hsAdd(id, ini, best);
      }
    }
    localStorage.setItem('pinball-folded', '1');
  } catch (e) { }
}
const saveSound = () => { try { localStorage.setItem(SOUND, SND.on ? 'on' : 'off'); } catch (e) { } };
function showSound() {
  const b = $('#soundBtn');
  b.textContent = SND.on ? STR.soundOn : STR.soundOff;
  b.setAttribute('aria-label', SND.on ? STR.soundOnL : STR.soundOffL);
}

// ---------- Sound ----------
const tone = RDG.sound({ on: () => SND.on, vol: .04 });
const sfx = {
  flip() { tone(180, .04, 'square', 0, .025, 110); },
  bumper() { tone(620, .07, 'square', 0, .045, 1100); },
  sling() { tone(300, .05, 'triangle', 0, .07, 180); },
  duck() { tone(1250, .07, 'square', 0, .035, 700); tone(950, .06, 'square', .07, .03, 600); },
  row() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .1, 'square', i * .07, .04)); },
  lane() { tone(880, .06, 'triangle', 0, .06); },
  tub() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .09, 'triangle', i * .06, .07)); },
  launch(p) { tone(110, .2, 'sawtooth', 0, .04, 300 + 500 * p); },
  rampUp() { tone(200, .35, 'square', 0, .025, 700); },
  ramp(n) { [659, 784, 988, 1175].slice(0, 2 + Math.min(n, 2)).forEach((f, i) => tone(f, .08, 'square', i * .06, .04)); },
  spin() { tone(1500, .015, 'square', 0, .02); },
  plop() { tone(260, .12, 'triangle', 0, .08, 90); },
  gurgle() { for (let i = 0; i < 5; i++) tone(140 + Math.random() * 120, .06, 'triangle', i * .09, .05, 90); },
  pop() { tone(300, .1, 'square', 0, .05, 900); },
  secret() { [523, 784, 659, 1047, 1319].forEach((f, i) => tone(f, .12, 'square', i * .09, .045)); },
  frenzy() { [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone(f, .08, 'triangle', i * .07, .07)); },
  drain() { tone(420, .55, 'triangle', 0, .07, 70); },
  saved() { [659, 784, 988].forEach((f, i) => tone(f, .09, 'square', i * .08, .04)); },
  over() { [523, 440, 349, 262].forEach((f, i) => tone(f, .22, 'triangle', i * .2, .07)); },
  fuel() { tone(440, .07, 'square', 0, .04); tone(660, .09, 'square', .08, .04); },
  fuelFull() { [440, 554, 659, 880, 1109].forEach((f, i) => tone(f, .1, 'square', i * .07, .045)); },
  count() { tone(660, .1, 'square', 0, .05); },
  liftOff() { tone(80, 1.8, 'sawtooth', 0, .07, 30); for (let i = 0; i < 14; i++) tone(90 + Math.random() * 160, .09, 'square', i * .08, .025, 45); },
  orbit() { [784, 988, 1319, 1568].forEach((f, i) => tone(f, .12, 'triangle', i * .09, .06)); },
  descent() { tone(900, 2.2, 'triangle', 0, .035, 160); },
  land() { tone(110, .35, 'sawtooth', 0, .08, 40); tone(70, .3, 'square', .05, .05, 35); },
  lock() { tone(220, .12, 'square', 0, .06, 110); [330, 440].forEach((f, i) => tone(f, .1, 'square', .14 + i * .09, .045)); },
  multi() { [392, 523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .1, 'square', i * .08, .05)); },
  jackpot() { [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone(f, .1, 'square', i * .07, .05)); },
  clack() { tone(1800, .02, 'square', 0, .02); },
  nudge() { tone(90, .06, 'square', 0, .05, 60); },
  warn() { tone(330, .14, 'square', 0, .06); tone(330, .14, 'square', .2, .06); },
  tilt() { tone(140, 1.1, 'sawtooth', 0, .07, 60); },
  mission() { [523, 659, 523, 784].forEach((f, i) => tone(f, .09, 'square', i * .09, .045)); },
  misDone() { [659, 784, 1047, 1319, 1047, 1319].forEach((f, i) => tone(f, .09, 'square', i * .07, .05)); },
  misOut() { [392, 330].forEach((f, i) => tone(f, .16, 'triangle', i * .16, .06)); },
};

// ---------- The table ----------
const W = 180, TH = 320, BOX = 64, DMD = 22;   // the table; the backbox, its score screen at the bottom
const TUNE = {
  r: 4,                 // the ball
  gravity: 560,         // down the table, pixels a second squared
  maxSpeed: 980,        // pixels a second; about 2 a step, so nothing is skipped
  step: 1 / 480,
  maxFrame: 1 / 20,     // a slower frame than this is played as this
  wall: .45, rubber: .7, post: .55,   // how much bounce each keeps
  slide: .995,          // a little speed lost along any surface it touches
  flipLen: 26, flipR: 3.4, flipTip: 2.2,
  flipRest: .5, flipUp: -.44,         // radians below and above flat (left flipper)
  flipSpeedUp: 34, flipSpeedDown: 18, // radians a second
  flipBounce: .3,
  bumperKick: 360, slingKick: 330,
  plungerMin: 300, plungerMax: 960, plungerFill: 1.1,   // seconds to pull all the way
  plungerY: 309, plungerDrop: 10,
  ballSave: 6,          // seconds after a launch in which a drained ball comes back
  stuck: 4,             // seconds nearly still away from the flippers before a nudge
  // Nudging (28 Nov, Randi: "add a tilt warning"; nothing could tilt without
  // a nudge, so the nudge came with it). A nudge bumps every ball on the
  // table up by `nudge` and a little to one side, and adds 1 to the shake,
  // which wears off at `shakeFade` a second. Over `shakeMax` is a tilt
  // warning (the shake drops back to `shakeAfter`); a third is the tilt. So
  // a nudge every 2 seconds never warns, about 4 a second-and-a-half apart
  // do, and 3 in quick succession do. All ours.
  nudge: 150, nudgeSide: 60, nudgeGap: .2,
  shakeFade: .6, shakeMax: 2.5, shakeAfter: .5, warns: 2,
  rampClimb: 30,        // pixels of slope at the ramp's mouth
  rampMin: 480,         // the speed that just makes it up the slope
  rampRide: [260, 600], // slowest and fastest along the top
  rampCombo: 10,        // seconds to make the next ramp for more
  holeGrab: 800,        // a ball slower than this drops into a squirrel hole
  bowlGrab: 340,        // and into the barn or the dinner bowl, out in the open
  tunnel: 230,          // pixels a second under the yard
  frenzy: 15,           // seconds of the Dinner Bell; the bowl again adds 10
  open: 8,              // seconds a squirrel hole stays open after a squirrel row
  fuelFull: 3,          // fuel the rocket needs before its hatch opens
  // Fuel already in it when a game starts, so the first flight is one shot
  // away. A bot flipping 80% of the time (balls of about 12 seconds) makes
  // about 1.6 fuel a game from the shots and 2 from the asteroids; starting
  // with 1, it flew in a fifth of its games.
  fuelStart: 2,
  rockFuel: 5,          // asteroid hits that make one fuel
  flight: 10000,        // a flight scores this, times how many this game (up to 5)
  // seconds of each part of a flight: the countdown, going up, away off the
  // screen, coming down, and sitting on the pad before the hatch opens
  fly: { count: 1.5, up: 2.2, away: 1.1, down: 2.4, sit: .5 },
  landSave: 3,          // seconds of ball save after the rocket lets the ball out
  locks: 2,             // balls locked in the crate before the next catch starts multiball
  mbSave: 10,           // seconds at the start of multiball when a drained ball comes back
  mbOut: [.9, 1.6],     // seconds after the start that the two extra balls leave the crate
  jackpot: 25000,       // the first jackpot of a multiball; each one after is jackpotUp more
  jackpotUp: 5000,
  ballBounce: .9,       // ball on ball
  // Missions (MISSIONS below): the first comes misFirst seconds into a
  // ball, the next misGap after one ends. One done pays misPay, misUp more
  // for each before it this game, up to misMax; all six in a game, misAll.
  misFirst: 3, misGap: 6, misPay: 10000, misUp: 5000, misMax: 35000, misAll: 50000,
};
const R = TUNE.r;
const mirror = x => 166 - x;   // the field runs from 6 to 160; its middle is 83

// The cabinet every table shares: the round top, the side walls, the plunger
// lane and its gate, the guides, the slingshots, the top lanes and the
// flippers. What stands inside it is the table's layout (LAYOUTS, below).
// static walls: segments a-b with a half thickness and a bounce
const walls = [];
const wall = (ax, ay, bx, by, o = {}) => { const w = { ax, ay, bx, by, r: 1.5, e: TUNE.wall, ...o }; walls.push(w); return w; };
// the round top, center (90, 86), radius 84, from the left wall over to the right
const ARC = { x: 90, y: 86, r: 84 };
{
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + Math.PI * i / n, a1 = Math.PI + Math.PI * (i + 1) / n;
    wall(ARC.x + ARC.r * Math.cos(a0), ARC.y + ARC.r * Math.sin(a0), ARC.x + ARC.r * Math.cos(a1), ARC.y + ARC.r * Math.sin(a1));
  }
}
wall(6, 86, 6, 240);              // left wall
wall(174, 86, 174, 330);          // right wall, the outside of the plunger lane
wall(160, 110, 160, 330);         // the inside of the plunger lane
wall(6, 240, 49, 279);            // the guides down to the flippers
wall(160, 240, 117, 279);
// the gate at the top of the plunger lane lets the ball out and not back in;
// it slopes into the field, so a ball that lands on it rolls off
wall(174, 92, 160, 104, { oneWay: true });
// top lanes: four short dividers with round tops
const LANE_X = [63, 83, 103];
[53, 73, 93, 113].forEach(x => wall(x, 26, x, 44, { r: 1.5 }));
// slingshots: the long side kicks
const SLING = [{ ax: 18, ay: 200, bx: 38, by: 253 }, { ax: mirror(18), ay: 200, bx: mirror(38), by: 253 }];
SLING.forEach(s => {
  s.flash = 0; s.cool = 0;
  wall(s.ax, s.ay, s.bx, s.by, { r: 1.5, e: TUNE.rubber, sling: s });
  wall(s.ax, s.ay, s.ax, 234, { r: 1.5 });
  wall(s.ax, 234, s.bx, s.by, { r: 1.5 });
});
const CAB_WALLS = walls.length;   // the layout's walls go after these
const LANE_POSTS = [53, 73, 93, 113].map(x => ({ x, y: 26, r: 2 }));
// flippers
const FLIPS = [
  { side: 0, x: 52, y: 282, rest: TUNE.flipRest, up: TUNE.flipUp, a: TUNE.flipRest, w: 0, held: false },
  { side: 1, x: 114, y: 282, rest: Math.PI - TUNE.flipRest, up: Math.PI - TUNE.flipUp, a: Math.PI - TUNE.flipRest, w: 0, held: false },
];

// A path the ball follows instead of the physics: a list of points, with the
// distance along it to each one worked out once.
function path(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, len: at[at.length - 1] };
}
// where on the path, and which way it runs there
function along(p, s) {
  s = Math.max(0, Math.min(p.len, s));
  let i = 1;
  while (i < p.pts.length - 1 && p.at[i] < s) i++;
  const [ax, ay] = p.pts[i - 1], [bx, by] = p.pts[i], L = p.at[i] - p.at[i - 1] || 1, k = (s - p.at[i - 1]) / L;
  return [ax + (bx - ax) * k, ay + (by - ay) * k, (bx - ax) / L, (by - ay) / L];
}

// ---------- Layouts ----------
// Until 28 Nov both tables stood on the ranch layout, the Zombies table only
// painted differently. Randi asked for the Zombies table to have "its own
// layout with more pizazz! maybe a rocket shoots off the machine and lands
// back, it's virtual, let's use the fact that we don't have to keep to the
// bounds of an actual machine". So a table names its layout (`TB.layout`),
// and buildLayout puts it up inside the cabinet when the table is picked.
//
// The ranch, the first layout. The fence ramp's mouth is on the left above
// the slingshot, facing the right flipper; it climbs, runs over the top of
// the table above the lanes, down the right side over the squirrel bank, and
// drops the ball into the right inlane, so it comes back to the right
// flipper. It's two rails, so everything under it still shows. A ball too
// slow for the slope rolls back out.
const RANCH_RAMP = [[44, 188], [36, 177], [32, 160], [32, 110], [36, 64], [52, 32], [72, 18], [90, 14], [110, 18], [130, 30], [142, 52], [146, 84], [156, 118], [156, 200], [154, 232]];
const LAYOUTS = {
  ranch: {
    bumpers: [[58, 104], [108, 104], [83, 134]],
    spin: [118, 134, 80],
    ramp: RANCH_RAMP,
    // the way in, from the flipper: d, and n across the mouth
    mouth: { x: 44, y: 188, dx: -.61, dy: -.79, nx: .79, ny: -.61, half: 7 },
    // The house's porch fills the top left corner (Randi, 27 Nov: "under the
    // house deck and past the lost shoes and socks"). It's solid to the ball
    // on the table. Under its deck is a dark crawl space behind the lattice,
    // where Pepper's lost things lie; only the barn's tunnel gets in there.
    // Its edge was at x 46 at first, which left a gap narrower than the ball
    // beside the first lane post, where a ball could sit wedged; at 40 the
    // ball fits through.
    porch: { x0: 6, x1: 40, y1: 100, under: 86, house: 50 },
    // The barn, right of the middle, its door open at the bottom toward the
    // left flipper. Shot through the door, the ball drops into the hayloft
    // hole. The first barn was 22 wide with a flat roof: in bot play balls
    // sat on the roof, and in the gap between it and the squirrels, narrower
    // than the ball. Now the roof peaks and the barn is 18 wide, so a ball
    // rolls off and through.
    barn: { x0: 116, x1: 134, y0: 170, y1: 192, peak: 165 },
    // Every hole drains into a squirrel tunnel under the yard. The bowl's and
    // the squirrel holes' come back up at the mound below the lanes (POP), so
    // the ball goes back into the tumbleweeds; the barn's runs under the
    // porch, past the lost things, and lets the ball out at its left end,
    // onto the squirrel bank's roof (13, 106).
    pop: [83, 72],
    holes: [
      { id: 'barn', x: 125, y: 183, r: 6, way: [[125, 183], [112, 150], [80, 124], [50, 100], [40, 93], [8, 93], [13, 106]] },
      { id: 'dish', x: 56, y: 150, r: 6, way: [[56, 150], [66, 120], [76, 92], [83, 72]] },
      // A squirrel hole is in the pocket's back corner, where the sloping
      // floor takes the ball. Halfway up the pocket at first, balls in bot
      // play sat in the corner under it until the stuck-ball nudge.
      { id: 'secret', bank: 0, x: 12, y: 162, r: 5, way: [[12, 162], [13, 143], [26, 118], [44, 96], [66, 80], [83, 72]] },
      { id: 'secret', bank: 1, x: 154, y: 162, r: 5, way: [[154, 162], [153, 143], [140, 118], [122, 96], [100, 80], [83, 72]] },
    ],
    // lit arrows on the field: where each shot is
    arrows: [['ramp', 56, 205, -.61, -.79], ['barn', 123, 206, .1, -.99], ['dish', 66, 166, -.5, -.87]],
    mult: [74, 168],
  },
  // The launch pad, the Zombies table's own (28 Nov). Ship Seven stands in
  // the middle where the ranch has its third bumper, and the asteroids sit
  // higher, round its nose. The launch rail is the fence ramp mirrored: in on
  // the right, facing the left flipper, out into the left inlane. No house
  // in the corner and no silo; the Jackpot crate is where the ramp's mouth
  // is on the ranch, the spinner is across the left orbit, and the holes'
  // tunnels come up on the right, under the arc. Fill the rocket's fuel (the launch
  // rail, a bud row, Z A P, a secret hatch, the Jackpot crate, every fifth
  // asteroid: one each) and its hatch opens;
  // shoot it in and the rocket takes the ball up off the table, past the
  // edge of the screen, to the colony and back (rocketStep).
  launch: {
    bumpers: [[48, 98], [118, 98], [83, 70]],
    spin: [8, 26, 74],
    ramp: RANCH_RAMP.map(([x, y]) => [mirror(x), y]),
    mouth: { x: mirror(44), y: 188, dx: .61, dy: -.79, nx: -.79, ny: -.61, half: 7 },
    // The tunnels come up on the right, under the arc. By the left wall at
    // first (28, 96), a ball let out there rolled straight down into the
    // Jackpot crate, round and round: in bot play the crate caught nearly
    // five times a ball.
    pop: [140, 70],
    // the rocket's sprite stands with its top left here; its walls are below
    rocket: { x: 76, y: 96 },
    holes: [
      { id: 'dish', x: 42, y: 183, r: 6, way: [[42, 183], [50, 150], [66, 116], [104, 112], [128, 96], [140, 70]] },
      { id: 'secret', bank: 0, x: 12, y: 162, r: 5, way: [[12, 162], [14, 132], [34, 114], [66, 116], [104, 112], [128, 96], [140, 70]] },
      { id: 'secret', bank: 1, x: 154, y: 162, r: 5, way: [[154, 162], [152, 124], [146, 96], [140, 70]] },
      // The hatch takes a ball anywhere along the rocket's foot (grab), not
      // only one in the middle of it: with the hole's own 5, a bot flipping
      // 80% of the time flew in 18 of 80 games, and with 8 in 30 of 80 (one
      // flipping 95%, 30 of 40).
      { id: 'rocket', x: 83, y: 137, r: 6, grab: 8 },
    ],
    arrows: [['ramp', 110, 205, .61, -.79], ['dish', 47, 204, -.1, -.99], ['rocket', 83, 158, 0, -1]],
    mult: [74, 172],
    // the Jackpot crate locks balls; where its two lock lights are
    multiball: { lights: [[30, 177], [30, 188]] },
  },
};

// What the open layout put up. buildLayout fills these in.
let LAY = null, BANKS = [], BUMPERS = [], SPIN = null, POSTS = [], RAMP = null, MOUTH = null;
let PORCH = null, BARN = null, POP = null, HOLES = [], ROCKET = null, MB = null;
// The squirrel banks: three drop targets each, with a pocket behind them
// against the side wall. The first draft had a backing wall right behind the
// targets; the squirrel holes need room, so the pocket runs back to the wall,
// closed top and bottom, and the squirrels are its door. (In the code a bank's
// targets are still `ducks`, from the bubble bath draft.) Both layouts have
// both banks.
const DUCK_Y = [128, 143, 158];
// Where the lost things lie under the porch, in the order the ball passes
// them; each trip from the barn finds the next one. What they are is the
// table's (TB.STASH).
const STASH_X = [35, 29, 22, 16, 12, 7];
function buildLayout(id) {
  const L = LAY = LAYOUTS[id] || LAYOUTS.ranch;
  walls.length = CAB_WALLS;
  BANKS = [0, 1].map(side => {
    const fx = side ? 146 : 20, wx = side ? 160 : 6;
    wall(fx, 120, wx, 114);
    wall(fx, 166, wx, 173);
    return {
      side, fx, x0: Math.min(fx, wx), x1: Math.max(fx, wx), open: 0, reset: 0,
      ducks: DUCK_Y.map(y => ({ y, down: false, seg: { ax: fx, ay: y - 6, bx: fx, by: y + 6, r: 1.5, e: TUNE.post } })),
    };
  });
  // pop bumpers
  BUMPERS = L.bumpers.map(([x, y]) => ({ x, y, r: 9, flash: 0, cool: 0 }));
  // the spinner: a blade on a wire between two posts, that the ball passes under
  SPIN = { ax: L.spin[0], bx: L.spin[1], y: L.spin[2], a: 0, w: 0, acc: 0 };
  // round tops on the lane dividers, and the spinner's posts
  POSTS = LANE_POSTS.concat([{ x: SPIN.ax, y: SPIN.y, r: 2 }, { x: SPIN.bx, y: SPIN.y, r: 2 }]);
  RAMP = path(L.ramp);
  MOUTH = L.mouth;
  // rails either side of the mouth, reaching back toward the flipper
  [1, -1].forEach(k => {
    const x = MOUTH.x + 8 * k * MOUTH.nx, y = MOUTH.y + 8 * k * MOUTH.ny;
    wall(x, y, x - 12 * MOUTH.dx, y - 12 * MOUTH.dy, { r: 1.5 });
  });
  PORCH = L.porch || null;
  if (PORCH) { wall(PORCH.x0, PORCH.y1, PORCH.x1, PORCH.y1); wall(PORCH.x1, PORCH.y1, PORCH.x1, 16); }
  BARN = L.barn || null;
  if (BARN) {
    wall(BARN.x0, BARN.y0 + 2, (BARN.x0 + BARN.x1) / 2, BARN.peak);
    wall((BARN.x0 + BARN.x1) / 2, BARN.peak, BARN.x1, BARN.y0 + 2);
    wall(BARN.x0, BARN.y0 + 2, BARN.x0, BARN.y1);
    wall(BARN.x1, BARN.y0 + 2, BARN.x1, BARN.y1);
  }
  // Ship Seven on its pad: 15 pixels wide and 35 tall (the sprite, before its
  // outline), the body 7 wide in the middle and fins at the foot. Its walls
  // follow that shape, so the ball bounces off the nose, the sides and the
  // fins; the hatch at its foot is the hole.
  ROCKET = L.rocket ? { ...L.rocket } : null;
  if (ROCKET) {
    // (not drawn as rails: the sprite is the rocket, and while it's away
    // there's nothing there to see)
    const x = ROCKET.x, y = ROCKET.y, l = x + 4, r = x + 10, mid = x + 7, o = { unseen: true };
    ROCKET.tail = [mid, y + 35];
    wall(l, y + 5, mid, y, o);
    wall(mid, y, r, y + 5, o);
    wall(l, y + 5, l, y + 29, o);
    wall(r, y + 5, r, y + 29, o);
    wall(l, y + 29, x, y + 34, o);
    wall(r, y + 29, x + 14, y + 34, o);
    wall(x, y + 35, x + 14, y + 35, o);
  }
  POP = { x: L.pop[0], y: L.pop[1], flash: 0 };
  MB = L.multiball || null;
  HOLES = L.holes.map(h => ({ ...h, way: h.way && path(h.way), cool: 0, flash: 0 }));
}

// ---------- Game state ----------
// G is one game; BALLS the balls in play, and B the one being stepped or
// drawn (every ball function works on B, so multiball steps each in turn).
// state: 'menu' (a card is up), 'play', 'over'. B.mode is null on the table,
// 'ramp' on the wire, 'hole' sitting in a hole, 'tunnel' under the yard,
// 'rocket' riding Ship Seven.
let state = 'menu', G = null, B = null, BALLS = [];
// the picture book is up (book.js): a game under it stands still and takes no keys
let bookOn = false;
const LANES = [false, false, false];
function newGame() {
  RK = null; SMOKE.length = 0; MISSIONS = TB.missions;
  G = { fuel: TUNE.fuelStart, flights: 0, rocks: 0, score: 0, ball: 1, mult: 1, bonus: 0, saveT: 0, saved: false, pull: 0, pulling: false, msg: null, msgT: 0, stillT: 0, combo: 0, comboT: 0, frenzy: 0, stash: [], locks: 0, multi: false, jackpot: 0, shake: 0, warns: 0, tilted: false, nudgeT: 0, shakeT: 0, mis: null, misNext: 0, misWait: 0, misN: 0, misDone: [] };
  LANES.fill(false);
  BANKS.forEach(b => { b.ducks.forEach(d => d.down = false); b.reset = 0; b.open = 0; });
  newBall();
}
const ballAt = (x, y) => ({ x, y, vx: 0, vy: 0, live: true, launched: false, mode: null, stillT: 0 });
function newBall() {
  B = ballAt(167, TUNE.plungerY - R); BALLS = [B];
  G.mult = 1; G.bonus = 0; G.saved = false; G.saveT = 0; G.pull = 0; G.pulling = false; G.combo = 0; G.comboT = 0; G.frenzy = 0;
  if (G.tilted) { G.msg = null; G.msgT = 0; }   // TILT stays up until the next ball
  G.shake = 0; G.warns = 0; G.tilted = false;
  if (!G.mis) G.misWait = TUNE.misFirst;
  live(t('liveBall', { n: G.ball }));
}
// tilted, nothing scores and TILT stays on the score screen
const add = n => { if (!G.tilted) G.score += n; };
function say(text, secs = 1.6) { if (G.tilted && text !== t('dTilt')) return; G.msg = text; G.msgT = secs; }
const live = s => { $('#live').textContent = s; };

// ---------- Collisions ----------
// The ball against a point (a circle of radius rad round cx, cy). u is the
// surface's own velocity there (a moving flipper), kick a speed added along
// the normal (bumpers, slingshots). Returns how hard it hit, or 0.
function hitAt(cx, cy, rad, e, ux = 0, uy = 0, kick = 0) {
  const dx = B.x - cx, dy = B.y - cy, d2 = dx * dx + dy * dy, min = rad + R;
  if (d2 >= min * min || d2 === 0) return 0;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
  B.x = cx + nx * min; B.y = cy + ny * min;
  let rx = B.vx - ux, ry = B.vy - uy;
  const vn = rx * nx + ry * ny;
  if (vn >= 0) return 0;
  rx -= (1 + e) * vn * nx; ry -= (1 + e) * vn * ny;
  rx *= TUNE.slide; ry *= TUNE.slide;
  if (kick) { const now = rx * nx + ry * ny; if (now < kick) { rx += (kick - now) * nx; ry += (kick - now) * ny; } }
  B.vx = rx + ux; B.vy = ry + uy;
  return -vn;
}
function nearest(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let k = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  k = Math.max(0, Math.min(1, k));
  return [ax + k * dx, ay + k * dy, k];
}
function hitSeg(s, kick = 0) {
  if (s.oneWay) {
    // only from above: a ball whose middle is under the gate (on its way up
    // the lane) passes through. The first try also let through any ball
    // moving up, and balls riding the arc round to the right slipped back
    // down the lane.
    const side = (s.bx - s.ax) * (B.y - s.ay) - (s.by - s.ay) * (B.x - s.ax);
    if (side < 0) return 0;
  }
  const [cx, cy] = nearest(B.x, B.y, s.ax, s.ay, s.bx, s.by);
  return hitAt(cx, cy, s.r, s.e, 0, 0, kick);
}
function hitFlipper(f) {
  const tx = f.x + TUNE.flipLen * Math.cos(f.a), ty = f.y + TUNE.flipLen * Math.sin(f.a);
  const [cx, cy, k] = nearest(B.x, B.y, f.x, f.y, tx, ty);
  const rad = TUNE.flipR + (TUNE.flipTip - TUNE.flipR) * k;
  // the flipper's surface moves at w times the distance from the pivot
  return hitAt(cx, cy, rad, TUNE.flipBounce, -f.w * (cy - f.y), f.w * (cx - f.x));
}
const mouthAlong = () => (B.x - MOUTH.x) * MOUTH.dx + (B.y - MOUTH.y) * MOUTH.dy;
const inPocket = bank => BALLS.some(b => b.live && !b.mode && b.x > bank.x0 - 2 && b.x < bank.x1 + 2 && b.y > 116 && b.y < 172);

// ---------- One step ----------
function step(dt) {
  for (const f of FLIPS) {
    const want = f.held ? f.up : f.rest, gap = want - f.a;
    const most = (f.held ? TUNE.flipSpeedUp : TUNE.flipSpeedDown) * dt;
    const turn = Math.sign(gap) * Math.min(Math.abs(gap), most);
    f.a += turn; f.w = turn / dt;
  }
  if (G.pulling) G.pull = Math.min(1, G.pull + dt / TUNE.plungerFill);
  for (const b of BALLS) { B = b; if (B.live) stepBall(dt); }
  if (BALLS.length > 1) { knock(); BALLS = BALLS.filter(b => b.live); B = BALLS[0] || B; }
}
// two balls on the table bounce off each other, the same weight both
function knock() {
  for (let i = 0; i < BALLS.length; i++) for (let j = i + 1; j < BALLS.length; j++) {
    const a = BALLS[i], b = BALLS[j];
    if (!a.live || !b.live || a.mode || b.mode) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= 2 * R || d === 0) continue;
    const nx = dx / d, ny = dy / d, push = (2 * R - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn >= 0) continue;
    const k = (1 + TUNE.ballBounce) / 2 * vn;
    a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny;
    if (-vn > 60) sfx.clack();
  }
}
function stepBall(dt) {
  if (B.mode === 'ramp') return rampStep(dt);
  if (B.mode === 'hole') { if ((B.t -= dt) <= 0) { B.mode = 'tunnel'; B.s = 0; sfx.gurgle(); } return; }
  if (B.mode === 'tunnel') return tunnelStep(dt);
  if (B.mode === 'rocket') return rocketStep(dt);

  const px = B.x, py = B.y, before = mouthAlong();
  B.vy += TUNE.gravity * dt;
  const sp = Math.hypot(B.vx, B.vy);
  if (sp > TUNE.maxSpeed) { B.vx *= TUNE.maxSpeed / sp; B.vy *= TUNE.maxSpeed / sp; }
  B.x += B.vx * dt; B.y += B.vy * dt;

  for (const s of walls) {
    const armed = s.sling && s.sling.cool <= 0 && !G.tilted;
    const hit = hitSeg(s, armed ? TUNE.slingKick : 0);
    if (hit && armed && hit > 40) { s.sling.cool = .15; s.sling.flash = .1; add(10); sfx.sling(); }
  }
  for (const p of POSTS) hitAt(p.x, p.y, p.r, TUNE.post);
  for (const b of BUMPERS) {
    const hit = hitAt(b.x, b.y, b.r, TUNE.rubber, 0, 0, G.tilted ? 0 : TUNE.bumperKick);
    if (hit && b.cool <= 0 && !G.tilted) {
      b.cool = .08; b.flash = .1; add(G.frenzy > 0 ? 1000 : 100); sfx.bumper();
      if (ROCKET && ++G.rocks % TUNE.rockFuel === 0) fuel(0);
      mission('bumpers');
    }
  }
  for (const bank of BANKS) for (const d of bank.ducks) {
    if (d.down) continue;
    if (hitSeg(d.seg) > 30 && !G.tilted) duckDown(bank, d);
  }
  for (const f of FLIPS) hitFlipper(f);
  // the plunger's top, lower as it's pulled
  const plY = TUNE.plungerY + G.pull * TUNE.plungerDrop;
  if (B.x > 160 && B.y > plY - R) { B.y = plY - R; if (B.vy > 0) B.vy = -B.vy * .2; B.vx *= .9; }

  // into the ramp: across the mouth line from the front, inside its width
  const after = mouthAlong(), across = (B.x - MOUTH.x) * MOUTH.nx + (B.y - MOUTH.y) * MOUTH.ny;
  const into = B.vx * MOUTH.dx + B.vy * MOUTH.dy;
  if (before < 0 && after >= 0 && Math.abs(across) < MOUTH.half && into > 0 && !G.tilted) {
    B.mode = 'ramp'; B.s = 0; B.v = into; B.made = false; sfx.rampUp();
    return;
  }
  // the spinner: passing under its wire sets it turning, faster the faster
  // the ball was going
  if ((py - SPIN.y) * (B.y - SPIN.y) <= 0 && py !== B.y && B.x > SPIN.ax && B.x < SPIN.bx) {
    SPIN.w = Math.max(SPIN.w, Math.min(60, Math.max(8, Math.abs(B.vy) * .06)));
  }
  // the holes: a ball slow enough drops in; close to a squirrel hole it's
  // drawn toward the middle, the way a real ball rolls into a dip. The bowl
  // and the barn had the same pull at first and caught a ball about once a
  // ball each in bot play (the bell rang half the time, the stash filled in
  // a game), so they have none.
  for (const h of HOLES) {
    // A squirrel hole takes the ball once any squirrel in front of it is
    // down. It needed all three at first, but with two down and the middle
    // one up a ball can slip in through a gap, and it sat in the pocket
    // until the stuck-ball nudge.
    // The rocket's hatch is open only once it's fuelled, and then it pulls
    // like a squirrel hole: it's the shot the fuel was for.
    // tilted, nothing catches the ball: it rolls on down to the drain
    if (G.tilted || h.cool > 0 || (h.bank !== undefined && !BANKS[h.bank].ducks.some(d => d.down)) || (h.id === 'rocket' && !rocketReady())) continue;
    const pulls = h.bank !== undefined || h.id === 'rocket';
    const dx = h.x - B.x, dy = h.y - B.y, d = Math.hypot(dx, dy);
    const grab = h.grab || h.r - 1;
    if (pulls && d < grab + 4) { B.vx += dx * 40 * dt; B.vy += dy * 40 * dt; }
    if (d < grab && Math.hypot(B.vx, B.vy) < (pulls ? TUNE.holeGrab : TUNE.bowlGrab)) { intoHole(h); return; }
  }
  // top lanes: rolling through one lights its letter
  LANE_X.forEach((x, i) => {
    const inside = Math.abs(B.x - x) < 7 && Math.abs(B.y - 36) < 6;
    if (inside && !B['lane' + i] && !G.tilted) laneHit(i);
    B['lane' + i] = inside;
  });
  if (!B.launched && B.x < 160) { B.launched = true; G.saveT = TUNE.ballSave; }
  if (B.y > TH + 10) drain();
  void px;
}
function rampStep(dt) {
  if (B.s < TUNE.rampClimb) {
    // the slope at the mouth: it slows going up, and rolls back if it stops
    B.v -= TUNE.rampMin * TUNE.rampMin / (2 * TUNE.rampClimb) * dt;
  } else {
    if (!B.made) { B.made = true; rampMade(); }
    const [lo, hi] = TUNE.rampRide;
    B.v = Math.min(hi + (B.s > RAMP.at[11] ? 60 : 0), Math.max(lo, B.v + (B.s > RAMP.at[11] ? 300 * dt : 0)));
  }
  B.s += B.v * dt;
  if (B.s <= 0) {
    // back out of the mouth, the way it came
    B.mode = null;
    B.x = MOUTH.x - MOUTH.dx * 1.5; B.y = MOUTH.y - MOUTH.dy * 1.5;
    B.vx = MOUTH.dx * B.v; B.vy = MOUTH.dy * B.v;
    return;
  }
  const [x, y, ux, uy] = along(RAMP, B.s);
  B.x = x; B.y = y; B.vx = ux * B.v; B.vy = uy * B.v;
  if (B.s >= RAMP.len) { B.mode = null; B.vx *= .4; B.vy *= .7; }   // off the end into the inlane
}
function tunnelStep(dt) {
  const h = B.hole;
  B.s += TUNE.tunnel * dt;
  const [x, y] = along(h.way, B.s);
  B.x = x; B.y = y; B.vx = 0; B.vy = 0;
  // under the porch, the first lost thing the ball rolls past is found
  if (h.id === 'barn' && !B.found && y > PORCH.under) {
    const it = TB.STASH.find(i => !G.stash.includes(i.id));
    if (it && x <= STASH_X[TB.STASH.indexOf(it)] + 3) findThing(it);
  }
  if (h.id === 'barn' && B.s >= h.way.len) {
    B.mode = null; B.vx = 30; B.vy = 40;
    return;
  }
  if (B.s >= h.way.len) {
    // up out of the pop-up, with a little hop toward one side or the other
    B.mode = null; B.x = POP.x; B.y = POP.y;
    B.vx = (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 80); B.vy = -40;
    POP.flash = .3; sfx.pop();
  }
}
function findThing(it) {
  B.found = true; G.stash.push(it.id); S.stash++;
  add(5000); G.bonus += 1000;
  say(t('dFound', { thing: it.name })); live(t('liveFound', { thing: it.name.toLowerCase() })); sfx.secret();
  if (G.stash.length === TB.STASH.length) {
    // all six back: the stash is complete, and they're lost all over again
    setTimeout(() => {
      if (!G) return;
      add(25000); S.stashes++; G.stash = []; say(t('dStash'), 2.4); live(t('liveStash')); sfx.frenzy();
    }, 1500);
  }
}
function intoHole(h) {
  B.mode = 'hole'; B.hole = h; B.x = h.x; B.y = h.y; B.vx = B.vy = 0; B.t = .9; B.found = false;
  h.cool = 2; h.flash = .9; sfx.plop();
  if (h.id === 'rocket') return liftOff(h);
  if (h.id === 'barn') { add(1000); say(t('dBarn')); mission('barn'); return; }
  if (h.id === 'dish') {
    add(1500); mission('hole');
    if (MB && !G.multi) lockOrMulti(h);
    if (G.frenzy > 0) { G.frenzy += 10; say(t('dFrenzyMore')); }
    else { G.frenzy = TUNE.frenzy; S.frenzies++; say(t('dFrenzy'), 2); live(t('liveFrenzy')); setTimeout(sfx.frenzy, 150); }
    fuel(2.2);
  } else {
    add(10000); G.bonus += 2000; S.secrets++; say(t('dSecret'), 2); live(t('liveSecret')); B.t = 1.4; fuel(2.2);
    setTimeout(sfx.secret, 150);
    const bank = BANKS[h.bank]; bank.open = 0; bank.reset = 1.5;
  }
}
function rampMade() {
  if (G.comboT <= 0) G.combo = 0;
  const v = 2000 + 1000 * Math.min(G.combo, 5);
  G.combo++; G.comboT = TUNE.rampCombo; S.ramps++; G.bonus += 500; mission('ramps');
  add(v); say(t('dRamp', { v: fmt(v) })); live(t('liveRamp', { v: fmt(v) })); sfx.ramp(G.combo); fuel(1.7);
  if (G.multi) {
    const j = G.jackpot; G.jackpot += TUNE.jackpotUp; S.jackpots++;
    setTimeout(() => { if (!G || state !== 'play') return; add(j); say(t('dJackpot', { v: fmt(j) }), 1.8); live(t('liveJackpot', { v: fmt(j) })); sfx.jackpot(); }, 700);
  }
}
// ---------- Multiball ----------
// On a layout that has it (the launch pad, 28 Nov, Randi: "add a multiball
// to the zombies table"). The first two balls into the Jackpot crate are
// locked in it: the ball is gone and a new one comes to the plunger, the
// same ball of the three. The next one into the crate lets all three out:
// it comes up out of its tunnel as usual, and the two locked ones follow
// (TUNE.mbOut). While more than one is in play the launch rail is the
// jackpot, more each time, and for the first few seconds a drained ball
// comes back out of the crate. Down to one ball, multiball is over and the
// locks start again.
function lockOrMulti(h) {
  if (G.locks < TUNE.locks) {
    const n = ++G.locks;
    B.live = false; B.locked = true;
    say(t('dLock', { n, of: TUNE.locks }), 1.8); live(t('liveLock', { n, of: TUNE.locks })); sfx.lock();
    setTimeout(() => {
      if (!G || state !== 'play') return;
      const keep = { mult: G.mult, bonus: G.bonus, frenzy: G.frenzy, combo: G.combo, comboT: G.comboT, warns: G.warns, shake: G.shake };
      newBall(); Object.assign(G, keep);
    }, 1000);
    return;
  }
  G.locks = 0; G.multi = true; G.jackpot = TUNE.jackpot; S.multis++;
  G.saveT = Math.max(G.saveT, TUNE.mbSave); G.saved = false;
  TUNE.mbOut.forEach(s => crateOut(s));
  setTimeout(() => { if (!G || state !== 'play') return; say(t('dMulti'), 1.8); live(t('liveMulti')); sfx.multi(); }, 300);   // gone before the crate's fuel message at 2.2
}
// a ball out of the crate: it sits in the hole for `wait` seconds, then
// runs the crate's tunnel and comes up where every tunnel does
function crateOut(wait) {
  const h = HOLES.find(x => x.id === 'dish');
  const b = ballAt(h.x, h.y); b.mode = 'hole'; b.hole = h; b.t = wait; b.launched = true;
  BALLS.push(b);
}
// ---------- The rocket ----------
// On the launch pad layout (28 Nov, Randi: "maybe a rocket shoots off the
// machine and lands back ... let's use the fact that we don't have to keep to
// the bounds of an actual machine"). The launch rail, a bud row, Z A P, a
// secret hatch, the Jackpot crate and every fifth asteroid hit each put one
// fuel in Ship Seven, and a game starts with two of its three in it, so the
// first flight is a shot away (TUNE.fuelStart, rockFuel). Shot in,
// the ball rides it: a countdown, then the rocket leaves the table and flies up
// over everything, off the top of the screen (drawn on #sky, a see-through
// canvas over the whole page), is away long enough to deliver the next lost
// thing to the colony, and comes down tail first onto its pad, 1950s style.
// The hatch lets the ball out toward a flipper with a few seconds of ball save.
// With reduced motion the rocket only goes and comes back, without the flight.
let RK = null;   // the flight under way: { t, dir, v, h }
const SMOKE = [];   // flame and smoke, in #sky's pixels
const rocketReady = () => !!(ROCKET && G && G.fuel >= TUNE.fuelFull && !RK);
function flyTimes() { const F = TUNE.fly; return calm ? { ...F, up: .4, down: .4 } : F; }
function fuel(wait) {
  if (!ROCKET || !G || RK || G.fuel >= TUNE.fuelFull) return;
  const n = ++G.fuel, full = n >= TUNE.fuelFull;
  // after the shot's own message on the score screen
  setTimeout(() => {
    if (!G || state !== 'play' || RK) return;
    if (full) { say(t('dRocketReady'), 2); live(t('liveRocketReady')); sfx.fuelFull(); }
    else { say(t('dFuel', { n, of: TUNE.fuelFull })); live(t('liveFuel', { n, of: TUNE.fuelFull })); sfx.fuel(); }
  }, wait * 1000);
}
function liftOff(h) {
  B.mode = 'rocket';
  G.fuel = 0; G.flights++; S.flights++;
  RK = { t: 0, h, dir: skySide(), v: TUNE.flight * Math.min(G.flights, 5) };
  add(1000); say('3', .6); sfx.count();
}
function rocketStep(dt) {
  const F = flyTimes(), t0 = RK.t, t1 = (RK.t += dt);
  const up = F.count, away = up + F.up, down = away + F.away, land = down + F.down;
  const at = s => t0 < s && t1 >= s;
  if (at(F.count / 3)) { say('2', .6); sfx.count(); }
  if (at(F.count * 2 / 3)) { say('1', .6); sfx.count(); }
  if (at(up)) { say(t('dLiftOff'), F.up); live(t('liveLiftOff')); sfx.liftOff(); puff(28); }
  if (at(away)) { add(RK.v); say(t('dOrbit', { v: fmt(RK.v) }), F.away / 2); live(t('liveOrbit', { v: fmt(RK.v) })); sfx.orbit(); }
  // half way through being away, the next lost thing is delivered
  if (at(away + F.away / 2)) { const it = TB.STASH.find(i => !G.stash.includes(i.id)); if (it) findThing(it); }
  if (at(down)) sfx.descent();
  if (at(land)) { say(t('dTouchdown')); live(t('liveTouchdown')); sfx.land(); puff(36); }
  if (t1 >= land + F.sit) {
    // out of the hatch, down toward one flipper or the other
    const k = Math.random() < .5 ? -1 : 1;
    B.mode = null; B.x = ROCKET.tail[0]; B.y = ROCKET.tail[1] + 7;
    B.vx = k * (170 + Math.random() * 60); B.vy = 60;
    RK.h.cool = 1; RK = null;
    G.saveT = Math.max(G.saveT, TUNE.landSave); G.saved = false;
  }
}
// where the rocket is while it flies: its tail on #sky and which way its nose
// points; null while it's on the pad or out of sight
function rocketPose() {
  if (!RK || calm) return null;
  const F = flyTimes(), t = RK.t, up = F.count, away = up + F.up, down = away + F.away, land = down + F.down;
  if (t < up || (t >= away && t < down) || t >= land) return null;
  const [px, py] = toSky(ROCKET.tail[0], ROCKET.tail[1]);
  if (t < away) {
    // up and away along a curve, faster and faster, out past the top
    const u = (t - up) / F.up, e = u * u, d = RK.dir;
    const P = [[px, py], [px, py - .6 * (py + 90)], [px + d * 80, 0], [px + d * 110, -90]];
    const bez = (k, i) => (1 - k) ** 3 * P[0][i] + 3 * (1 - k) ** 2 * k * P[1][i] + 3 * (1 - k) * k * k * P[2][i] + k ** 3 * P[3][i];
    const x = bez(e, 0), y = bez(e, 1), x2 = bez(Math.min(1, e + .01), 0), y2 = bez(Math.min(1, e + .01), 1);
    return { x, y, a: Math.atan2(x2 - x, y - y2), burn: 1, up: true };
  }
  // straight back down onto the pad, slowing all the way, swaying a little
  const u = (t - down) / F.down, e = 1 - (1 - u) ** 2.2;
  return { x: px + Math.sin(u * Math.PI * 1.5) * 6 * (1 - u), y: -60 + (py + 60) * e, a: Math.cos(u * 9) * .06 * (1 - u), burn: .5 + u, up: false };
}
// how far through being away, 0 to 1, for the backbox; -1 when it isn't
function rocketAway() {
  if (!RK) return -1;
  const F = flyTimes(), a = F.count + F.up, u = (RK.t - a) / F.away;
  return u >= 0 && u < 1 ? u : -1;
}
const onPad = () => {
  if (!RK) return true;
  const F = flyTimes();
  return RK.t < F.count || RK.t >= F.count + F.up + F.away + F.down;
};
// a burst of smoke round the pad, at lift-off and landing
function puff(n) {
  if (calm) return;
  const [px, py] = toSky(ROCKET.tail[0], ROCKET.tail[1]);
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i / n) + Math.PI, s = 20 + Math.random() * 40;
    SMOKE.push({ x: px, y: py, vx: Math.cos(a) * s * 1.6, vy: Math.sin(a) * s * .4 - 5, life: 0, max: .9 + Math.random() * .8, smoke: true });
  }
}

// #sky: a canvas over the whole page, in the table's own pixel size, so the
// rocket stays the same pixels when it leaves the table
const sky = $('#sky'), sg = sky.getContext('2d');
let SCALE = 1, skyUsed = false;
function fitSky() {
  sky.width = Math.ceil(innerWidth / SCALE); sky.height = Math.ceil(innerHeight / SCALE);
  sky.style.width = sky.width * SCALE + 'px'; sky.style.height = sky.height * SCALE + 'px';
  sg.imageSmoothingEnabled = false;
}
function toSky(x, y) {
  const r = cv.getBoundingClientRect(), k = r.width / W;
  return [(r.left + x * k) / SCALE, (r.top + y * k) / SCALE];
}
// it flies out over the side of the screen with more room beside the table
function skySide() {
  const r = cv.getBoundingClientRect(), left = r.left, right = innerWidth - r.right;
  return Math.abs(left - right) < 20 ? (Math.random() < .5 ? -1 : 1) : right > left ? 1 : -1;
}
const FLAME = ['#fff4c2', '#e8b33c', '#d9822b', '#c8423b'];
function drawSky(dt) {
  const pose = rocketPose();
  if (!pose && !SMOKE.length) { if (skyUsed) { sg.clearRect(0, 0, sky.width, sky.height); skyUsed = false; } return; }
  skyUsed = true;
  sg.clearRect(0, 0, sky.width, sky.height);
  const img = TB.rocket[0];
  if (pose) {
    // flame from the tail, against the way the nose points
    const bx = -Math.sin(pose.a), by = Math.cos(pose.a);
    for (let i = 0; i < 3 * pose.burn; i++) {
      const s = 60 + Math.random() * 60;
      SMOKE.push({ x: pose.x + (Math.random() - .5) * 4, y: pose.y, vx: bx * s + (Math.random() - .5) * 20, vy: by * s, life: 0, max: .25 + Math.random() * .2 });
      if (Math.random() < .35) SMOKE.push({ x: pose.x, y: pose.y + 2, vx: bx * 20 + (Math.random() - .5) * 16, vy: by * 20, life: 0, max: 1 + Math.random(), smoke: true });
    }
  }
  for (let i = SMOKE.length - 1; i >= 0; i--) {
    const p = SMOKE[i];
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.smoke) { p.vx *= .97; p.vy = p.vy * .97 - 4 * dt; }
    if (p.life >= p.max) { SMOKE.splice(i, 1); continue; }
    const k = p.life / p.max;
    if (p.smoke) {
      const sz = 2 + Math.round(k * 4);
      sg.globalAlpha = .7 * (1 - k); sg.fillStyle = k < .4 ? '#c9ced6' : '#8b93a3';
      sg.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
    } else {
      sg.globalAlpha = 1; sg.fillStyle = FLAME[Math.min(3, k * 4 | 0)];
      const sz = k < .5 ? 2 : 1;
      sg.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
    }
  }
  sg.globalAlpha = 1;
  if (pose) {
    // turned in sixteenths of a half turn, so the pixels stay pixels
    const a = Math.round(pose.a / (Math.PI / 16)) * (Math.PI / 16);
    sg.save(); sg.translate(Math.round(pose.x), Math.round(pose.y)); sg.rotate(a);
    sg.drawImage(img, -(img.width >> 1), -img.height + 1);
    sg.restore();
  }
}
// Ship Seven on its pad, on the table: shaking in the countdown, its
// portholes lit one by one as it's fuelled
function drawRocket(now) {
  if (!ROCKET || !onPad()) return;
  const lit = RK ? TUNE.fuelFull : G ? G.fuel : 0, shake = RK && !calm ? (now / 40 | 0) % 2 : 0;
  g.drawImage(TB.rocket[Math.min(lit, TB.rocket.length - 1)], ROCKET.x - 1 + shake, ROCKET.y - 1);
}
function duckDown(bank, d) {
  if (G.mis && G.mis.id === 'order' && G.mis.lit === d) { G.mis.lit = null; mission('order'); }
  d.down = true; add(500); G.bonus += 200; S.ducks++; sfx.duck();
  if (bank.ducks.every(x => x.down)) {
    // all three down: the squirrel hole behind them is open for a while
    add(2500); S.rows++; bank.open = TUNE.open; say(t('dDuckRow')); setTimeout(sfx.row, 120);
    setTimeout(() => { if (G && bank.open > 0) say(t('dOpen')); }, 1600);
    fuel(3.2);
  }
}
function laneHit(i) {
  add(LANES[i] ? 50 : 250);
  if (LANES[i]) return;
  LANES[i] = true; G.bonus += 100; sfx.lane();
  if (LANES.every(Boolean)) {
    LANES.fill(false); add(1000); S.tubs++; mission('lanes');
    if (G.mult < 5) { G.mult++; say(t('dTub', { m: G.mult })); } else say(t('dTubMax'));
    sfx.tub(); fuel(1.7);
  }
}
// ---------- Missions ----------
// From the card's Later list: "Missions on the table: light the lanes, hit
// targets in order." 28 Nov (Randi: "add missions to pinball"). They come
// one after another while a ball is in play, in this order, each on its own
// clock: what to do and how long is on the score screen, under the score.
// The clock stops while no ball is on the table (between balls, in the
// rocket), so a mission carries on into the next ball. The first try ended
// it with the ball and brought it back on the next; with balls of about 20
// seconds, bots saw the first mission over and over and hardly ever the
// rest. Out of time, it's on to the next. In order:
// the target to hit next blinks with a light beside it, and hitting another
// is no harm, it just doesn't count. Each table picks six (TB.missions).
//
// The numbers are ours, set from bot play (40 games, a bot flipping 80% of
// the time with no aim, about 37 s of ball a game). Per 30 s of ball it hit
// 13 to 18 bumpers, knocked down 1.4 to 2.7 targets, made the ramp 0.1 to
// 0.3 times and the mode hole about once; the spinner turned 16 half turns
// on the launch pad layout and under 1 on the ranch, where it sits out of
// the way, so the ranch has the barn instead. The first numbers (20 bumpers
// in 25 s, 25 spins, 3 targets in order in 45 s) were never done once.
const MISSION = {
  lanes: { need: 1, time: 60 },      // light all three top lanes
  bumpers: { need: 10, time: 30 },
  ramps: { need: 1, time: 60 },      // the fence ramp, the launch rail
  order: { need: 2, time: 75 },      // drop targets, the lit one each time
  spin: { need: 12, time: 30 },      // half turns of the spinner
  barn: { need: 1, time: 60 },
  hole: { need: 1, time: 40 },       // the dinner bowl, the Jackpot crate
};
let MISSIONS = [];   // the open table's, set when a game starts
function missionClock(dt) {
  if (G.tilted || !BALLS.some(b => b.live && b.launched && b.mode !== 'rocket')) return;
  if (!G.mis) { if ((G.misWait -= dt) <= 0) startMission(); return; }
  if (G.mis.id === 'order' && !G.mis.lit) litNext();
  if ((G.mis.t -= dt) <= 0) {
    G.mis = null; G.misWait = TUNE.misGap; G.misNext = (G.misNext + 1) % MISSIONS.length;
    say(t('dMisOut')); live(t('liveMisOut')); sfx.misOut();
  }
}
function startMission() {
  const m = { id: MISSIONS[G.misNext], ...MISSION[MISSIONS[G.misNext]] };
  G.mis = { id: m.id, need: m.need, got: 0, t: m.time, lit: null };
  if (m.id === 'order') litNext();
  say(t('dMission')); live(t('liveMission', { goal: t('goal_' + m.id, { n: m.need }), s: m.time })); sfx.mission();
}
// the next target to hit, any one standing on either side
function litNext() {
  const up = [];
  BANKS.forEach(bank => bank.ducks.forEach(d => { if (!d.down && !bank.reset) up.push(d); }));
  G.mis.lit = up.length ? up[Math.random() * up.length | 0] : null;
}
function mission(id) {
  const m = G && G.mis;
  if (!m || m.id !== id || G.tilted) return;
  if (++m.got < m.need) { if (id === 'order') litNext(); return; }
  const v = Math.min(TUNE.misMax, TUNE.misPay + TUNE.misUp * G.misN);
  G.misN++; S.missions++; G.mis = null; G.misWait = TUNE.misGap;
  if (!G.misDone.includes(id)) G.misDone.push(id);
  G.misNext = (G.misNext + 1) % MISSIONS.length;
  const all = G.misDone.length === MISSIONS.length;
  if (all) G.misDone = [];
  // after the shot's own message on the score screen
  setTimeout(() => {
    if (!G || state !== 'play') return;
    add(v); say(t('dMisDone', { v: fmt(v) }), 1.8); live(t('liveMisDone', { v: fmt(v) })); sfx.misDone();
    if (all) setTimeout(() => { if (!G || state !== 'play') return; add(TUNE.misAll); say(t('dMisAll', { v: fmt(TUNE.misAll) }), 2); live(t('liveMisAll', { v: fmt(TUNE.misAll) })); sfx.frenzy(); }, 1900);
  }, 900);
  fuel(2.9);
}
// pressing a flipper moves the lit lanes along one, so a lane can be aimed for
function laneChange(dir) {
  if (state !== 'play') return;
  const l = [...LANES];
  for (let i = 0; i < 3; i++) LANES[(i + dir + 3) % 3] = l[i];
}
function drain() {
  B.live = false; sfx.drain();
  if (G.tilted) {
    // no ball save and no bonus; the next ball comes once the last is gone
    if (BALLS.some(b => b !== B && b.live)) return;
    G.multi = false;
    setTimeout(() => {
      if (state !== 'play') return;
      if (G.ball >= 3) { G.tilted = false; return gameOver(); }
      G.ball++; newBall();
    }, 2000);
    return;
  }
  if (BALLS.some(b => b !== B && b.live)) {
    // one of several: the others play on. Early in multiball it comes back
    // out of the crate.
    if (G.multi && G.saveT > 0) { crateOut(.6); say(STR.dSaved, 1); return; }
    if (BALLS.filter(b => b.live).length === 1 && G.multi) { G.multi = false; live(t('liveMultiOver')); }
    return;
  }
  G.multi = false;
  G.frenzy = 0;
  if (G.saveT > 0 && !G.saved) {
    say(STR.dSaved, 1.4); live(STR.liveSaved); sfx.saved();
    setTimeout(() => { if (state === 'play') { const keep = G.bonus, m = G.mult; newBall(); G.saved = true; G.bonus = keep; G.mult = m; } }, 900);
    return;
  }
  const b = G.bonus * G.mult;
  add(b);
  say(G.mult > 1 ? t('dBonusX', { b: fmt(G.bonus), m: G.mult }) : t('dBonus', { b: fmt(G.bonus) }), 2);
  setTimeout(() => {
    if (state !== 'play') return;
    if (G.ball >= 3) return gameOver();
    G.ball++; newBall();
  }, 2000);
}
function gameOver() {
  state = 'over';
  sfx.over(); say(STR.dOver, 1e9);
  live(t('liveOver', { score: fmt(G.score) }));
  letGoAll();
  const rank = hsRank(TB.id, G.score);
  setTimeout(() => rank ? showInitials(rank) : showOver(0), 1200);
}

// ---------- Per frame ----------
let acc = 0;
function frame(dt) {
  // the Menu dialog (shared/menu.js) stops the table while it asks
  const asking = $('#menuDlg') && $('#menuDlg').open;
  if (asking) letGoAll();
  const running = state === 'play' && G && !asking && !bookOn;
  if (running) {
    acc = Math.min(acc + dt, TUNE.maxFrame);
    while (acc >= TUNE.step) { step(TUNE.step); acc -= TUNE.step; }
    if (G.saveT > 0 && BALLS.some(b => b.live && !b.mode)) G.saveT -= dt;
    if (G.comboT > 0) G.comboT -= dt;
    if (G.nudgeT > 0) G.nudgeT -= dt;
    missionClock(dt);
    G.shake = Math.max(0, G.shake - TUNE.shakeFade * dt);
    if (G.frenzy > 0) G.frenzy = Math.max(0, G.frenzy - dt);
    // a ball sitting still away from the flippers and the plunger gets a nudge
    for (const b of BALLS) {
      const still = b.live && !b.mode && Math.hypot(b.vx, b.vy) < 8 && b.x < 160 && b.y < 262;
      b.stillT = still ? b.stillT + dt : 0;
      if (b.stillT > TUNE.stuck) { b.vx = (Math.random() - .5) * 200; b.vy = -160; b.stillT = 0; }
    }
    // a squirrel hole closes when its time is up, unless the ball is in the
    // pocket, where the squirrels popping up would shut it in
    for (const bank of BANKS) {
      if (bank.open > 0 && (bank.open -= dt) <= 0 && !inPocket(bank)) bank.reset = .01;
      if (bank.open <= 0 && bank.ducks.every(d => d.down) && !bank.reset && !inPocket(bank)) bank.reset = .01;
    }
  } else {
    // behind the cards the flippers still drop back
    for (const f of FLIPS) { f.held = false; f.a = f.rest; f.w = 0; }
  }
  // the spinner turns down; every half turn scores
  if (SPIN.w > 0) {
    SPIN.a += SPIN.w * dt; SPIN.acc += SPIN.w * dt;
    while (SPIN.acc >= Math.PI) { SPIN.acc -= Math.PI; if (running) { add(G.frenzy > 0 ? 200 : 50); sfx.spin(); if (!G.tilted) mission('spin'); } }
    SPIN.w *= Math.exp(-1.6 * dt);
    if (SPIN.w < 1.5) { SPIN.w = 0; SPIN.acc = 0; }
  }
  for (const b of BUMPERS) { b.flash -= dt; b.cool -= dt; }
  for (const s of SLING) { s.flash -= dt; s.cool -= dt; }
  for (const h of HOLES) { h.flash -= dt; h.cool -= dt; }
  POP.flash -= dt;
  for (const bank of BANKS) if (bank.reset > 0 && (bank.reset -= dt) <= 0) { bank.reset = 0; bank.open = 0; bank.ducks.forEach(d => d.down = false); }
  if (G && G.msgT > 0) G.msgT -= dt;
  // a nudge jolts the table up a few pixels on screen (not with reduced motion)
  const jolt = G && G.shakeT > 0 && !calm;
  if (G && G.shakeT > 0) G.shakeT -= dt;
  cv.style.translate = jolt ? '0 -3px' : '';
  if (!calm) motes.forEach(m => { m.y -= m.v * dt; m.x += Math.sin(m.y / 9 + m.p) * .15; if (m.y < -2) { m.y = TH + 2; m.x = 10 + Math.random() * 150; } });
}

// ---------- Controls ----------
// Each flipper and the plunger is held while any key, finger or button holds
// it, so letting go of one of two doesn't drop it.
const holds = { left: new Set(), right: new Set(), plunger: new Set() };
function press(what, src) {
  if (state !== 'play' || bookOn) return;
  const h = holds[what];
  if (h.has(src)) return;
  const was = h.size > 0;
  h.add(src);
  if (was) return;
  if (what === 'plunger') {
    if (ballReady()) { G.pulling = true; G.pull = 0; }
    return;
  }
  if (G.tilted) return;   // the flippers are off
  const f = FLIPS[what === 'left' ? 0 : 1];
  f.held = true; sfx.flip(); laneChange(what === 'left' ? -1 : 1);
}
function release(what, src) {
  const h = holds[what];
  if (!h.delete(src) || h.size) return;
  if (what === 'plunger') return shoot();
  FLIPS[what === 'left' ? 0 : 1].held = false;
}
function letGoAll() {
  Object.values(holds).forEach(h => h.clear());
  FLIPS.forEach(f => f.held = false);
  if (G) { G.pulling = false; G.pull = 0; }
}
// A nudge (TUNE.nudge): every ball loose on the table hops up a little,
// except the one waiting on the plunger. Too many too fast is a warning,
// and past the last warning, the tilt.
function nudge() {
  if (state !== 'play' || bookOn || !G || G.tilted || G.nudgeT > 0) return;
  G.nudgeT = TUNE.nudgeGap; G.shakeT = .12; sfx.nudge();
  const waiting = onPlunger();
  for (const b of BALLS) {
    if (!b.live || b.mode || b === waiting) continue;
    b.vy -= TUNE.nudge; b.vx += (Math.random() * 2 - 1) * TUNE.nudgeSide;
  }
  if ((G.shake += 1) > TUNE.shakeMax) warnOrTilt();
}
function warnOrTilt() {
  if (G.warns >= TUNE.warns) {
    G.tilted = true; G.saveT = 0; G.frenzy = 0; G.comboT = 0; G.multi = false; G.pulling = false; G.pull = 0; G.mis = null;
    FLIPS.forEach(f => f.held = false);
    say(t('dTilt'), 1e9); live(t('liveTilt')); sfx.tilt();
    return;
  }
  const n = ++G.warns;
  G.shake = TUNE.shakeAfter;
  say(t(n === TUNE.warns ? 'dWarnLast' : 'dWarn'), 1.6); live(t('liveWarn', { n, of: TUNE.warns })); sfx.warn();
}
// the ball sitting on the plunger, if one is
const onPlunger = () => BALLS.find(b => b.live && !b.mode && b.x > 160 && b.y > TUNE.plungerY - R - 3 && Math.abs(b.vy) < 40);
const ballReady = () => !!onPlunger();
function shoot() {
  if (!G || !G.pulling) return;
  const p = G.pull;
  G.pulling = false; G.pull = 0;
  const b = onPlunger();
  if (b) { b.vy = -(TUNE.plungerMin + (TUNE.plungerMax - TUNE.plungerMin) * p); sfx.launch(p); }
}

const KEYS = {
  ArrowLeft: 'left', z: 'left', Z: 'left', ShiftLeft: 'left',
  ArrowRight: 'right', '/': 'right', '?': 'right', ShiftRight: 'right',
  ' ': 'plunger', ArrowDown: 'plunger', Enter: 'plunger',
  ArrowUp: 'nudge', x: 'nudge', X: 'nudge',
};
const keyOf = e => (e.key === 'Shift' ? e.code : e.key);
addEventListener('keydown', e => {
  const what = KEYS[keyOf(e)];
  if (!what || state !== 'play' || bookOn || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  if (what === 'nudge') { if (!e.repeat) nudge(); return; }
  press(what, 'k' + keyOf(e));
});
addEventListener('keyup', e => {
  const what = KEYS[keyOf(e)];
  if (what && what !== 'nudge') release(what, 'k' + keyOf(e));
});
// the screen's two halves are the flippers; the right half pulls the plunger
// while the ball waits on it
const wrap = $('#wrap');
const touches = new Map();
// a finger that moves up the screen fast is a nudge, once per finger
const swipes = new Map();
wrap.addEventListener('pointermove', e => {
  const s = swipes.get(e.pointerId);
  if (!s) return;
  if (e.timeStamp - s.at > 300) { swipes.delete(e.pointerId); return; }
  if (s.y - e.clientY > 30) { swipes.delete(e.pointerId); nudge(); }
});
wrap.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  e.preventDefault();
  const what = e.clientX < innerWidth / 2 ? 'left' : 'right';
  touches.set(e.pointerId, what); swipes.set(e.pointerId, { y: e.clientY, at: e.timeStamp });
  try { wrap.setPointerCapture(e.pointerId); } catch (err) { }
  press(what, 'p' + e.pointerId);
  if (what === 'right' && ballReady()) press('plunger', 'p' + e.pointerId);
});
const lift = e => {
  const what = touches.get(e.pointerId);
  if (!what) return;
  touches.delete(e.pointerId); swipes.delete(e.pointerId);
  release(what, 'p' + e.pointerId);
  release('plunger', 'p' + e.pointerId);
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => wrap.addEventListener(ev, lift));
addEventListener('blur', letGoAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGoAll(); });
RDG.noZoom(() => state === 'play', ['#wrap']);
// a controller: the shoulder buttons flip, A (or B) pulls the plunger, X
// (or Y) nudges, and the cross pad's left and right flip too and up nudges
// (they're the arrow keys)
RDG.pad({ a: ' ', b: ' ', x: 'x', y: 'x', l: 'z', zl: 'z', r: '/', zr: '/', start: 'Enter' });

// ---------- Drawing ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = $('#cv'), box = $('#box');
cv.width = W; cv.height = TH; box.width = W; box.height = BOX;
const g = cv.getContext('2d'), bxg = box.getContext('2d');
bxg.imageSmoothingEnabled = false;
// colours every table starts from; a table's own C is laid over them
const BASE_C = { rail: '#e8d8b8', railDark: '#6b4426', dmd: '#160c06', dmdLit: '#ff8a1e', litOn: '#ffd23f', litOff: '#8a6a3a', hole: '#2a1a10', chrome: '#c8d0dc' };
const C = { ...BASE_C };
function disc(cx, cy, r, col, c2 = g) {
  c2.fillStyle = col;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y) + .35);
    c2.fillRect(Math.round(cx) - w, Math.round(cy) + y, 2 * w + 1, 1);
  }
}
function ring(cx, cy, r, col, c2 = g) {
  c2.fillStyle = col;
  for (let a = 0; a < 6.28; a += .5 / r) c2.fillRect(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), 1, 1);
}
function pline(x0, y0, x1, y1, w, col, c2 = g) {
  c2.fillStyle = col;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), o = Math.floor(w / 2);
  for (let i = 0; i <= n; i++) c2.fillRect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, w, w);
}
// a lit arrow on the playfield, pixel by pixel so its edges stay sharp
function arrow(cx, cy, dx, dy, len, col) {
  const nx = -dy, ny = dx;
  for (let y = -len; y <= len; y++) for (let x = -len; x <= len; x++) {
    const a = x * dx + y * dy, c = x * nx + y * ny;   // a along, c across
    const head = a >= 0 && Math.abs(c) <= (len - a) * .8;
    const tail = a < 0 && a > -len * .8 && Math.abs(c) <= 1;
    if (head || tail) { g.fillStyle = col; g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1); }
  }
}
const rail = s => { pline(s.ax, s.ay, s.bx, s.by, 3, C.railDark); pline(s.ax, s.ay, s.bx, s.by, 1, C.rail); };

// The tables. Each table file (table-pepper.js, table-zombies.js) adds one
// here: its words (`str`, read before STR by t()), colours (`C`), sprites,
// lost things (`STASH`) and the painters for what's its own: the field
// (`paint`), the top corner (`corner`), what's drawn over the ball
// (`front`), the rim lights or fence (`rim`) and the backbox (`box`).
// Everything else on the table is drawn here from those colours.
const TABLES = {};
let TB = null;
const bg = document.createElement('canvas');
bg.width = W; bg.height = TH;
function useTable(id) {
  TB = TABLES[id] || TABLES.pepper;
  buildLayout(TB.layout);
  Object.keys(C).forEach(k => delete C[k]);
  Object.assign(C, BASE_C, TB.C);
  TB.paint(bg.getContext('2d'));
  document.documentElement.dataset.table = TB.id;
}
const BALL = RDG.sprite(['..bbb..', '.bwwbc.', 'bwwbbbc', 'bbbbbcc', 'bbbbccc', '.bcccd.', '..ccc..'],
  { w: '#ffffff', b: '#c8d0dc', c: '#8a96a8', d: '#5c6678' }, { line: '#1d2330' });
// dust or stars drifting up the table, for the look only
const motes = Array.from({ length: 12 }, (_, i) => ({ x: 10 + Math.random() * 150, y: Math.random() * TH, v: 5 + Math.random() * 8, p: i }));

// helpers the tables paint with
function fieldPath(b) { b.beginPath(); b.moveTo(6, 86); b.arc(ARC.x, ARC.y, ARC.r, Math.PI, 2 * Math.PI); b.lineTo(174, TH); b.lineTo(6, TH); b.closePath(); }
// the tunnels show faintly through the field, from each hole to where it comes up
function paintTunnels(b) { HOLES.forEach(h => { if (!h.way) return; for (let s = 0; s < h.way.len; s += 3) { const [x, y] = along(h.way, s); disc(x, y, 1, C.tunnel, b); } }); }
// the aprons under the guides, in planks or plates
function paintAprons(b, fill, line) {
  b.fillStyle = fill;
  b.beginPath(); b.moveTo(6, 240); b.lineTo(49, 279); b.lineTo(49, TH); b.lineTo(6, TH); b.fill();
  b.beginPath(); b.moveTo(160, 240); b.lineTo(117, 279); b.lineTo(117, TH); b.lineTo(160, TH); b.fill();
  b.fillStyle = line;
  for (let y = 250; y < TH; y += 6) { b.fillRect(6, y, 43, 1); b.fillRect(117, y, 43, 1); }
}
function cornerClip() {
  if (!PORCH) return;
  g.beginPath(); g.moveTo(6, 86); g.arc(ARC.x, ARC.y, ARC.r, Math.PI, 1.5 * Math.PI); g.lineTo(PORCH.x1, 0); g.lineTo(PORCH.x1, PORCH.y1); g.lineTo(6, PORCH.y1); g.closePath(); g.clip();
}
// what's been found this game, in a pile on the corner's middle band
function drawFound() {
  if (G) G.stash.forEach((id, i) => { const it = TB.STASH.find(x => x.id === id); g.drawImage(it.img, 8 + (i % 3) * 10, PORCH.house + 3 + (i / 3 | 0) * 11); });
}
// the things still lost, under the corner where the barn's tunnel runs
function drawLost() {
  TB.STASH.forEach((it, k) => { if (!G || !G.stash.includes(it.id)) g.drawImage(it.img, STASH_X[k] - (it.img.width >> 1), PORCH.y1 - it.img.height - 1); });
}
function marqueeTitle(b, dx, y, col, shadow) {
  const title = t('mTitle'), tw = RDG.textWidth(title, 2), tx = Math.round((W - tw) / 2) + dx;
  RDG.text(b, title, tx + 1, y + 1, shadow, 2);
  RDG.text(b, title, tx, y, col, 2);
}
// The ramp: two rails with ties across, drawn over the table, so everything
// under it still shows between the rails.
function drawRamp() {
  const side = (s, k) => { const [x, y, ux, uy] = along(RAMP, s); return [x - uy * k, y + ux * k]; };
  for (let s = 0; s < RAMP.len; s += 8) { const [ax, ay] = side(s, 5), [bx, by] = side(s, -5); pline(ax, ay, bx, by, 1, C.rampDark); }
  for (const k of [5, -5]) {
    let [lx, ly] = side(0, k);
    for (let s = 2; s <= RAMP.len + 1; s += 2) { const [x, y] = side(s, k); pline(lx, ly, x, y, 2, C.rampDark); lx = x; ly = y; }
    [lx, ly] = side(0, k);
    for (let s = 2; s <= RAMP.len + 1; s += 2) { const [x, y] = side(s, k); pline(lx, ly, x, y, 1, C.rampLine); lx = x; ly = y; }
  }
  const a = MOUTH;
  pline(a.x + 7 * a.nx, a.y + 7 * a.ny, a.x - 7 * a.nx, a.y - 7 * a.ny, 2, C.rampLine);
}
function drawStatic() {
  let i = 0;
  for (let x = 14; x < 168; x += 7) { const a = Math.acos(Math.max(-1, Math.min(1, (x - ARC.x) / ARC.r))); TB.rim(x, Math.round(ARC.y - ARC.r * Math.sin(a)), i++); }
  walls.forEach(s => { if (!s.sling && !s.unseen) rail(s); });
  POSTS.forEach(p => { disc(p.x, p.y, 2, C.railDark); disc(p.x, p.y, 1, C.rail); });
  // the slingshots, with the rubber along the kicking side
  SLING.forEach(s => {
    g.fillStyle = s.flash > 0 ? '#ffffff' : C.sling;
    g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.ax, 234); g.lineTo(s.bx, s.by); g.closePath(); g.fill();
    pline(s.ax, s.ay, s.bx, s.by, 3, C.rubber);
  });
}
const blink = (now, ms) => (now / ms | 0) % 2 === 0;
// the parts that change, every frame
let lastDraw = 0;
function drawTable(now) {
  const dt = Math.min(.1, (now - (lastDraw || now)) / 1000); lastDraw = now;
  g.drawImage(bg, 0, 0);
  motes.forEach(m => { g.fillStyle = C.mote; g.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); });
  drawStatic();
  // lane letters and their lights
  t('lanes').split('').forEach((ch, i) => {
    const lit = LANES[i];
    disc(LANE_X[i], 50, 2, lit ? C.litOn : C.litOff);
    RDG.text(g, ch, LANE_X[i] - 1, 54, lit ? C.litOn : C.text);
  });
  // the bonus multiplier lights under the bumpers
  [2, 3, 4, 5].forEach((m, i) => RDG.text(g, m + 'X', LAY.mult[0] + i * 10, LAY.mult[1], G && G.mult >= m ? C.litOn : C.text));
  // The arrows. The ramp's blinks fast while a ramp now is worth more; the
  // barn's blinks; the mode hole's is on while its mode is running; the
  // rocket's is dark until it's fuelled, then blinks fast.
  const combo = G && G.comboT > 0, fr = G && G.frenzy > 0;
  LAY.arrows.forEach(([kind, x, y, dx, dy]) => {
    const on = kind === 'ramp' ? blink(now, combo ? 120 : 600) : kind === 'barn' ? blink(now, 520) : kind === 'dish' ? fr || blink(now, 450) : rocketReady() && blink(now, 140);
    arrow(x, y, dx, dy, 5, on ? C.litOn : C.litOff);
  });
  // ball save, between the flippers
  if (G && G.saveT > 0 && BALLS.some(b => b.launched) && blink(now, 250)) RDG.text(g, STR.dSave, 76, 300, C.litOn);
  if (G && G.tilted && blink(now, 400)) RDG.text(g, t('dTilt'), 76, 300, C.litOn);
  if (TB.corner) TB.corner();
  // The holes. A secret hole is only a dent until one of the targets in
  // front of it is down, then a dark hole with a rim that blinks. The mode
  // hole has a bowl or crate round it.
  HOLES.forEach(h => {
    if (h.id === 'barn') { disc(h.x, h.y, h.r, h.flash > 0 ? C.litOn : C.barnHole); disc(h.x, h.y, h.r - 1, C.hole); return; }
    // the rocket's hatch: shut, then open with a blinking rim once fuelled
    if (h.id === 'rocket') {
      if (!rocketReady()) { disc(h.x, h.y, h.r - 1, C.hatch); ring(h.x, h.y, h.r - 1, C.hatchRim); return; }
      disc(h.x, h.y, h.r + 1, blink(now, 160) ? C.litOn : C.secretRim);
      disc(h.x, h.y, h.r - 1, C.hole);
      return;
    }
    if (h.bank !== undefined) {
      if (!BANKS[h.bank].ducks.some(d => d.down)) { disc(h.x, h.y, 2, C.dent); return; }
      disc(h.x, h.y, h.r + 1, blink(now, 200) || h.flash > 0 ? C.litOn : C.secretRim);
    } else {
      disc(h.x, h.y, h.r + 2, h.flash > 0 ? '#ffffff' : C.bowl);
      ring(h.x, h.y, h.r + 2, C.bowlRim);
    }
    disc(h.x, h.y, h.r - 1, C.hole);
  });
  // the crate's lock lights: lit for each ball locked, all blinking in multiball
  if (MB) MB.lights.forEach(([x, y], i) => {
    disc(x, y, 3, C.bowlRim);
    disc(x, y, 2, G && (G.multi ? blink(now, 150) : G.locks > i) ? C.litOn : C.hole);
  });
  // where the tunnels come up
  disc(POP.x, POP.y, 5, POP.flash > 0 ? C.litOn : C.mound); disc(POP.x, POP.y, 2, C.hole);
  // the bumpers, each on a rubber ring that turns gold while the mode runs
  BUMPERS.forEach(b => {
    const f = b.flash > 0;
    disc(b.x, b.y, b.r + (f ? 1 : 0), fr ? C.frenzyRing : C.ring);
    disc(b.x, b.y, b.r - 1, f ? C.baseHi : C.base);
    g.drawImage(TB.bumper, Math.round(b.x) + TB.bumperAt[0] + (f ? 1 : 0), Math.round(b.y) + TB.bumperAt[1]);
  });
  drawRocket(now);
  // the drop targets; a knocked-down one leaves its slot
  BANKS.forEach(bank => bank.ducks.forEach(d => {
    if (d.down) { pline(bank.fx, d.y - 5, bank.fx, d.y + 5, 2, C.slot); return; }
    g.drawImage(TB.target[bank.side], bank.fx + TB.targetAt[bank.side], d.y + TB.targetAt[2]);
    // In order: the one to hit next has a light beside it, on the side the
    // ball comes from, a yellow ring that blinks filled and hollow (a dark
    // ring was lost on the Zombies table's space)
    if (G && G.mis && G.mis.lit === d) { const lx = bank.fx + (bank.side ? -12 : 12); disc(lx, d.y, 2, C.litOn); if (blink(now, 220)) disc(lx, d.y, 1, C.hole); }
  }));
  // the spinner: seen from above, the blade looks wide flat and thin edge on
  const sw = Math.max(1, Math.round(Math.abs(Math.cos(SPIN.a)) * 4));
  g.fillStyle = C.litOn; g.fillRect(SPIN.ax + 2, SPIN.y - (sw >> 1), SPIN.bx - SPIN.ax - 3, sw);
  g.fillStyle = C.railDark; g.fillRect(SPIN.ax + 2, SPIN.y, SPIN.bx - SPIN.ax - 3, 1);
  // flippers, with a rubber edge and a dark pivot
  FLIPS.forEach(f => {
    const tx = f.x + TUNE.flipLen * Math.cos(f.a), ty = f.y + TUNE.flipLen * Math.sin(f.a);
    for (const [r0, col] of [[1, C.rubber], [0, C.flip]]) {
      for (let i = 0; i <= 26; i++) {
        const k = i / 26, r = Math.round(TUNE.flipR + (TUNE.flipTip - TUNE.flipR) * k) + r0 - (r0 ? 0 : 1);
        disc(f.x + (tx - f.x) * k, f.y + (ty - f.y) * k, r, col);
      }
    }
    disc(f.x, f.y, 1, C.railDark);
  });
  // the plunger: a knob on a spring, lower the harder it's pulled
  const pull = G ? G.pull : 0, py = TUNE.plungerY + pull * TUNE.plungerDrop;
  g.fillStyle = C.rubber; g.fillRect(162, py, 11, 3);
  g.fillStyle = C.chrome;
  for (let y = py + 4; y < TH; y += 3 - pull) g.fillRect(163, Math.round(y), 9, 1);
  // the ball: on the table, sunk in a hole, a bump moving under the field in
  // a tunnel (under the corner, the ball itself), then the ramp over the top,
  // then the ball on the ramp with its shadow below
  for (const b of BALLS) {
    if (!b.live) continue;
    const bx = Math.round(b.x), by = Math.round(b.y);
    if (!b.mode) g.drawImage(BALL, bx - 4, by - 4);
    if (b.mode === 'hole') { g.globalAlpha = .6; g.drawImage(BALL, bx - 4, by - 4); g.globalAlpha = 1; }
    if (b.mode === 'tunnel') {
      if (PORCH && b.hole.id === 'barn' && by > PORCH.under && bx < PORCH.x1 + 2) g.drawImage(BALL, bx - 4, by - 4);
      else { disc(bx, by, 3, C.bump); disc(bx, by - 1, 2, C.bumpHi); }
    }
  }
  if (TB.front) TB.front();
  drawRamp();
  for (const b of BALLS) {
    if (!b.live || b.mode !== 'ramp') continue;
    const bx = Math.round(b.x), by = Math.round(b.y);
    g.globalAlpha = .3; disc(bx + 3, by + 4, 3, C.hole); g.globalAlpha = 1;
    g.drawImage(BALL, bx - 4, by - 5);
  }
  drawBox(now, dt);
}
// The backbox: the table's own scene, chasing lights round the edge (faster
// while the mode runs), then the score screen.
function drawBox(now, dt) {
  const b = bxg, M = BOX - DMD, fr = G && G.frenzy > 0;
  TB.box(b, now, M, fr, dt);
  const stepN = (now / (fr ? 60 : 160)) | 0;
  let i = 0;
  const bulb = (x, y) => { const on = (i++ + stepN) % 3 === 0; b.fillStyle = on ? C.litOn : C.bulbOff; b.fillRect(x, y, 2, 2); };
  for (let x = 1; x < W - 2; x += 6) bulb(x, 0);
  for (let y = 6; y < M - 2; y += 6) bulb(W - 2, y);
  for (let x = W - 3; x > 1; x -= 6) bulb(x, M - 2);
  for (let y = M - 8; y > 3; y -= 6) bulb(0, y);
  drawDMD(b, M);
}
// the score screen: dot-matrix orange, the 3 x 5 font at double size
function drawDMD(b, top) {
  b.save(); b.translate(0, top);
  b.fillStyle = C.dmd; b.fillRect(0, 0, W, DMD);
  let big = '0', small = '';
  if (!G) {
    // between games the score screen takes turns, like a cabinet waiting for
    // a player: the title, HIGH SCORES, then each place, two seconds each
    const list = highs(TB.id), k = (performance.now() / 2000 | 0) % (list.length ? list.length + 2 : 1);
    if (k === 0) big = STR.dTitle;
    else if (k === 1) big = STR.dHigh;
    else { const h = list[k - 2]; small = t('dHs', { r: k - 1, i: h.i }); big = fmt(h.s); }
  }
  else if (G.msgT > 0) big = G.msg;
  else {
    big = fmt(G.score);
    const pb = onPlunger();
    // a mission shares the line with multiball's jackpot, two seconds each
    const m = G.mis, misT = m && t('dMisT', { m: t('mis_' + m.id), got: m.got, need: m.need, s: Math.max(0, Math.ceil(m.t)) });
    const turn = (performance.now() / 2000 | 0) % 2;
    small = pb && !pb.launched && !G.pulling ? STR.dReady : G.multi ? (misT && turn ? misT : t('dMultiT', { v: fmt(G.jackpot) })) : misT || (G.frenzy > 0 ? t('dFrenzyT', { s: Math.ceil(G.frenzy) }) : t('dBall', { n: G.ball }));
  }
  if (small) {
    RDG.text(b, small, 4, 3, C.dmdLit);
    RDG.text(b, big, W - 4 - RDG.textWidth(big, 2), 9, C.dmdLit, 2);
  } else {
    const k = RDG.textWidth(big, 2) <= W - 8 ? 2 : 1;
    RDG.text(b, big, (W - RDG.textWidth(big, k)) / 2, k === 2 ? 6 : 9, C.dmdLit, k);
  }
  // the dots: a dark line between every lit pixel
  b.fillStyle = 'rgba(22,12,6,.55)';
  for (let x = 1; x < W; x += 2) b.fillRect(x, 0, 1, DMD);
  for (let y = 1; y < DMD; y += 2) b.fillRect(0, y, W, 1);
  b.restore();
}

// ---------- Fitting the screen ----------
// As big as fits. Upright, the backbox sits on top of the table and the bar
// takes its own room above both; on a wide screen the backbox stands beside
// the table, so the table gets the whole height, and the bar floats over.
function fit() {
  const bar = $('#bar').offsetHeight, wide = innerWidth > innerHeight * .9;
  wrap.classList.toggle('wide', wide);
  const s = wide ? Math.min(innerWidth * .96 / (2 * W), innerHeight / TH) : Math.min(innerWidth / W, (innerHeight - bar) / (TH + BOX));
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(TH * s) + 'px';
  box.style.width = Math.floor(W * s) + 'px'; box.style.height = Math.floor(BOX * s) + 'px';
  wrap.style.paddingTop = wide ? '0' : bar + 'px';
  SCALE = Math.max(1, s); fitSky();
}
addEventListener('resize', fit);

// ---------- Cards ----------
const card = $('#card'), cover = $('#cover');
let onCard = '';   // which card is up: 'title', 'tables', or another
function showCard(html, which = '') {
  onCard = which;
  card.innerHTML = html;
  cover.hidden = false;
  const first = card.querySelector('.btn.go') || card.querySelector('button');
  if (first) first.focus();
}
const home = () => `<p class="home"><a href="../">${STR.allGames}</a></p>`;
const tableName = id => TABLES[id].str.name;
// The title screen (decided 23 Dec, #68): the game opens on its name, its
// home card picture and line, then Play goes on to Pick a table. Pinball's
// cards aren't on RDG.card, so this is RDG.title's markup in the game's own
// card (the same classes, so base.css lays it out the same). How to play
// (23 Dec) opens the picture book, book.js, over the card.
function showTitle() {
  menuState();
  showCard(`<div class="rdg-title"><h2 id="cardTitle">${STR.title}</h2><img class="rdg-title-art" src="card.png" alt=""><p class="rdg-title-text">${STR.titleText}</p>
    <div class="row"><a class="btn rdg-title-home" href="../">${STR.allGames}</a><button class="btn" type="button" data-do="howto">${STR.howH}</button><button class="btn go" type="button" data-do="tables">${STR.titlePlay}</button></div></div>`, 'title');
}
const menuState = () => { state = 'menu'; G = null; B = null; BALLS = []; RK = null; SMOKE.length = 0; letGoAll(); };
// Pick a table, after the title: each is a big button with its name, a few
// words about it and the top score on its list
function showTables() {
  menuState();
  const btns = Object.keys(TABLES).map(id => {
    const top = highs(id)[0], tb = TABLES[id].str;
    return `<button class="btn table go" type="button" data-do="play" data-table="${id}"><span class="tname">${tb.name}</span><span class="tblurb">${tb.blurb}</span><span class="tbest">${top ? t('tableTop', { best: fmt(top.s), i: top.i }) : STR.tableNone}</span></button>`;
  }).join('');
  // Few words (Randi, 18 Dec: "so many words on that screen"): it had an
  // intro line, four lines about each table and the whole rules list. The
  // rules are behind How to play, as on the game over card. Since 23 Dec
  // How to play is the picture book, and the keys are one line under it.
  showCard(`<h2 id="cardTitle">${STR.pickTable}</h2><div class="tables">${btns}</div>
    <details><summary>${STR.hsH}</summary>${Object.keys(TABLES).map(id => `<h3>${tableName(id)}</h3>${hsList(id, 0)}`).join('')}</details>
    <p class="soft keys">${STR.howKeys}</p>
    <div class="row"><button class="btn" type="button" data-do="title">${STR.back}</button><button class="btn" type="button" data-do="howto">${STR.howH}</button></div>`, 'tables');
}
// Escape on Pick a table goes back to the title, like Back
addEventListener('keydown', e => {
  // (not the Escape that closed the picture book over it, which the book stops)
  if (e.key === 'Escape' && !e.defaultPrevented && !bookOn && !cover.hidden && onCard === 'tables' && !document.querySelector('dialog[open]')) { e.preventDefault(); showTitle(); }
});
// three letter wheels: ▲ and ▼ under each (a controller's cross pad moves
// between the buttons and A presses), or type the letters; Backspace goes
// back one. The last initials entered on this device come up first, else AAA.
function showInitials(rank) {
  const ini = lastIni().split('');
  let at = 0;
  const wheel = n => `<div class="wheel"><button class="btn arrow" type="button" data-hs="up" data-n="${n}" aria-label="${t('hsUp', { n: n + 1 })}">▲</button><span class="letter" data-l="${n}" aria-hidden="true">${ini[n]}</span><button class="btn arrow" type="button" data-hs="down" data-n="${n}" aria-label="${t('hsDown', { n: n + 1 })}">▼</button></div>`;
  showCard(`<h2 id="cardTitle">${STR.hsEnterH}</h2>
    <p class="big">${fmt(G.score)}</p>
    <p>${t('hsEnter', { rank, table: t('name') })}</p>
    <div class="wheels">${[0, 1, 2].map(wheel).join('')}</div>
    <p class="sr" id="hsNow" role="status" aria-live="polite"></p>
    <div class="row"><button class="btn go" type="button" data-hs="save">${STR.hsSave}</button></div>`);
  const show = () => {
    card.querySelectorAll('[data-l]').forEach(el => { el.textContent = ini[+el.dataset.l]; el.classList.toggle('on', +el.dataset.l === at); });
    $('#hsNow').textContent = t('hsNow', { i: ini.join(' ') });
  };
  const turn = (n, d) => { ini[n] = ABC[(ABC.indexOf(ini[n]) + d + 26) % 26]; at = n; sfx.flip(); show(); };
  const done = () => {
    removeEventListener('keydown', typed, true);
    const mine = ini.join('');
    try { localStorage.setItem(INI_KEY, mine); } catch (e) { }
    showOver(hsAdd(TB.id, mine, G.score));
  };
  // typed letters fill the wheels in turn (caught before the card's own keys)
  const typed = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); ini[at] = e.key.toUpperCase(); at = Math.min(2, at + 1); sfx.flip(); show(); }
    else if (e.key === 'Backspace') { e.preventDefault(); at = Math.max(0, at - 1); show(); }
  };
  addEventListener('keydown', typed, true);
  card.onclick = e => {
    const el = e.target.closest('[data-hs]');
    if (!el) return;
    if (el.dataset.hs === 'save') { card.onclick = null; done(); }
    else turn(+el.dataset.n, el.dataset.hs === 'up' ? 1 : -1);
  };
  show();
}
// the list, the new score marked in words as well as colour
function hsList(id, mine) {
  const list = highs(id);
  if (!list.length) return `<p class="soft">${STR.hsNone}</p>`;
  return `<ol class="highs">${list.map((h, k) => `<li${k + 1 === mine ? ' class="mine"' : ''}><span class="hi">${h.i}</span><span class="hs">${fmt(h.s)}</span>${k + 1 === mine ? `<span class="hnew">${STR.hsNew}</span>` : ''}</li>`).join('')}</ol>`;
}
// Game over: the score, then the list (yours marked New if it made it). A
// score that missed the list is shown the one to beat, the last place.
function showOver(mine) {
  const list = highs(TB.id), last = list.length >= HS_N ? list[list.length - 1] : null;
  showCard(`<h2 id="cardTitle">${STR.overH}</h2>
    <p class="big">${fmt(G.score)}</p>
    ${!mine && last ? `<p>${t('toBeat', { best: fmt(last.s) })}</p>` : ''}
    <h3>${STR.hsH}</h3>${hsList(TB.id, mine)}
    <details><summary>${STR.howH}</summary><p>${t('howBalls')}</p></details>
    <div class="row"><button class="btn" type="button" data-do="tables">${STR.changeTable}</button><button class="btn go" type="button" data-do="play" data-table="${TB.id}">${STR.again}</button></div>${home()}`);
}
card.addEventListener('click', e => {
  const el = e.target.closest('[data-do]'), d = el && el.dataset.do;
  if (d === 'tables') showTables();
  if (d === 'title') showTitle();
  if (d === 'play') startGame(el.dataset.table);
  if (d === 'howto') openBook();
});
function startGame(id) {
  useTable(id); S = { ...DEF };
  cv.setAttribute('aria-label', t('canvas', { table: t('name') }));
  cover.hidden = true; card.innerHTML = '';
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  newGame(); state = 'play'; acc = 0;
}
$('#soundBtn').onclick = e => { SND.on = !SND.on; saveSound(); showSound(); e.currentTarget.blur(); };

// ---------- Loop ----------
let last = 0;
function loop(now) {
  requestAnimationFrame(loop);   // first, so one bad frame can't stop the game
  const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
  frame(dt);
  drawTable(now);
  drawSky(dt);
}
// the table files load after this one, so start once they're in
addEventListener('DOMContentLoaded', () => {
  useTable('pepper');
  showSound();
  fit();
  foldOldFiles();
  showTitle();
  requestAnimationFrame(loop);
});
