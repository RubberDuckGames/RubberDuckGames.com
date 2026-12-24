'use strict';
// Mission Directive (working title), Trello #51. Designed by the oldest kid
// tester, 15 Nov: he drew the units, weapons, vehicles and buildings with their
// stats, and a map on graph paper. His flow: the game starts, you get a mission
// folder with a map and a directive, you pick your weapons, you fly in on the
// helicopter (or defend the base), hit the target or complete the mission, and
// fly out. You don't bring vehicles in; you find them inside the mission.
// Decided 15 Nov: single player, and (his ask) the game starts at
// headquarters, seen from above: get the folder from the desk, pick weapons
// off the wall, walk out to the copter. This first pass is the foundation: one
// mission, one target, his blue NA side against his red DE side. He's sending
// example missions and the story that joins them; those come next.

// ---- His numbers, from his drawings (15 Nov). Tune them here. ----
// ASK marks a number he hasn't given yet; the game uses the TUNE value until
// he does. Speeds are read as tiles a second and ranges as tiles (ASK).
const ASK = null;
const STATS = {
  troop: {
    NA: { hp: 100, speed: 3, detect: 9 },
    DE: { hp: 100, speed: 4, detect: 8 },
  },
  juggernaut: {
    NA: { hp: 350, speed: 2, detect: 8 },
    DE: { hp: 350, speed: 2, detect: 8 },
  },
  // "NE" on his weapon sheet is the NA side.
  guns: {
    // his second weapon sheet (16 Nov, late): rifles 4 shots a second, heavy
    // rifles 3 and cost 15, and the pump action, which fires like a shotgun:
    // 3 pellets of 20, one straight ahead and one to each side (he said 30 to
    // 45 degrees; `spread` is ours, in between)
    NA: {
      rifle:   { dmg: 5, mag: 20,  range: 8, rate: 4 },
      minigun: { dmg: 4, mag: 150, range: 6, rate: 20 },
      heavy:   { dmg: 8, mag: 15,  range: 6, rate: 3, cost: 15 },
      pump:    { dmg: 20, mag: 6,  range: 4, rate: 4, cost: 20, pellets: 3, spread: 35 },
    },
    DE: {
      rifle:   { dmg: 6, mag: 15,  range: 7, rate: 4 },
      minigun: { dmg: 4, mag: 150, range: 6, rate: 20 },
      heavy:   { dmg: 8, mag: 15,  range: 6, rate: 3, cost: 15 },
      pump:    { dmg: 20, mag: 6,  range: 4, rate: 4, cost: 20, pellets: 3, spread: 35 },
    },
  },
  // timer in seconds, splash in tiles
  boom: {
    nuke:   { timer: 45, dmg: 6000, splash: 40 },   // 6000 his answer, 20 Nov (his sheet said 3500)
    strike: { timer: 10, dmg: 500,  splash: 8 },
    c4:     { timer: 20, dmg: 600,  splash: 10 },
  },
  copter: { hp: 580, speed: 6, detect: 8, gun: { dmg: 4, mag: 100, range: 6, rate: 20 } },
  // 16 Nov: the plane can't be shot down. Either side can fly one.
  plane:  { hp: Infinity, speed: ASK, gatling: { dmg: 58, splash: 2 }, rocket: { dmg: 80, splash: 4 } },
  // 16 Nov: enemy gunships have about a tank's HP.
  gunship: { hp: 1000 },
  tank:   { hp: 1000, speed: 1, detect: 10, cannon: { dmg: 100, splash: 2 }, rocket: { dmg: 80, splash: 4 } },
  barracks:     { hp: 400,  detect: 2 },
  tankBarracks: { hp: 400,  detect: 2 },
  bunker:       { hp: 5000, detect: 2 },
  artillery:    { hp: 800,  speed: 0, detect: 80 },
  // 16 Nov: shoot a guard and don't take them down within about 30 seconds,
  // and they sound the alarm. Every enemy in the base then heads to you.
  alarm: { after: 30 },
  // his escort mission: the general plants the blue star flag and you have 45 seconds
  flag: { timer: 45 },
  // his rule: $5 for every mission you finish, spent on guns that cost money
  money: { perMission: 5 },
};
// Numbers the game needs. Reload and carry are his (16 Nov); the rest are ours.
const TUNE = {
  reload: 2,        // seconds to change a mag; he says 2 to 5. Mags never run out; you reload (his answer, 20 Nov)
  carry: 2,         // explosives you carry in; he says two C4s
  react: 0.4,       // seconds before a guard who spots you starts shooting
  forget: 4,        // seconds a guard keeps hunting after losing sight of you
  patrol: 0.5,      // guards walk their rounds at this share of their speed
  alarmPace: 0.6,   // after the alarm, enemies head to you at this share of their speed ("slowly")
  view: 340,        // about how many tiles show on screen
  youDamage: 2,     // 16 Nov, his ask: your guns do double his damage numbers
  sight: 40,        // degrees each side of where a guard faces that it can see (the yellow cone)
  close: 1.2,       // tiles: this close, a guard notices you even from behind
  lookAround: 0.7,  // radians a guard standing still turns its head each way
  lookTime: 7,      // seconds for one look left and right
  copterBack: 10,   // 16 Nov, his number: seconds for the copter to fly back in on a normal mission
  copterWait: 1.5,  // seconds the copter sits after you get out, before it leaves
  throwAt: 6,       // tiles: an explosive lands on the nearest enemy you can see this close
  throwAhead: 3,    // tiles: otherwise it lands this far ahead of you (short of a wall)
  pickUp: 1.1,      // tiles: how close you stand to a dropped gun to take it
  pilotLeaves: 2,   // his number: on the nuke mission the pilot leaves with this many seconds left
  nestHp: 400,      // a trench gun's HP (his answer, 20 Nov)
  labHp: 2000,      // the lab's HP (his answer, 20 Nov)
  hack: 3,          // seconds standing at an artillery gun to hack it
  bonus: 4,         // $ for each extra building blown up and each side objective (his answer, 20 Nov)
  barrelHp: 20, barrelBlast: { dmg: 150, splash: 3 },  // oil barrels (ours)
  // the hold-the-trench mission (19 Nov, his idea). 20 Nov he settled 5 minutes
  // and $1 a soldier; the rest of these are ours
  holdTime: 300,    // seconds to hold
  waveEvery: 25,    // seconds between enemy waves (30 at first; 20 Nov he found it easy)
  firstWave: 6,     // seconds before the first wave
  perSoldier: 1,    // $ for each of our soldiers you get out alive (his OK, 20 Nov)
  cover: 0.5,       // on the hold mission, shots from outside the trench do this share of damage to anyone in it (the sandbags)
  heal: 8, healAfter: 3,
  escortAfter: 3,   // the escort mission comes once you've done this many missions (ours)
  escortSquad: 4,   // our soldiers flying in with the general (ours)
  generalHp: 200,   // the general's HP (ours; ask him)
  // his steal-from-the-lab mission (22 Dec): 3 cases is his; the rest are ours
  cases: 3,         // cases of supplies and tools by the lab
  carrySlow: 0.7,   // you walk at this share of your speed carrying one
  casePay: 2,       // $ a case, on top of his $5 once all of them are out
  checkEvery: 12,   // seconds between supply checks once a case is gone
  notice: 0.2, noticeEach: 0.2,  // the chance a check finds it missing: this, plus this a missing case
  helpers: 2, helpersEach: 2, helpersPerDown: 4, helpersMax: 10,  // more guards on the alarm: 2, +2 a missing case, +1 for every 4 down
  heliAt: 2, heliDown: 6,        // an enemy helicopter comes with 2 cases gone, or 6 of them down
  heliOrbit: 5, heliBurst: [1, 3],  // it circles this far out and fires 1 s on, 3 s off
  heliAim: 0.3,     // share of its shots that hit: his copter gun at full rate took 100 HP in one burst
  // 20 Nov, his ask: enemies felt dead, like robots. They have characters now
  // (`CHARACTERS`), talk, hear you, run away and give up. These are ours.
  speedVary: 0.15,  // each enemy walks up to this much faster or slower than his number
  hear: 3,          // tiles: a guard hears you this close behind him and turns round
  surrender: 0.3,   // chance an enemy gives up when he drops under half his HP (double if nervous)
  fleeFor: 8,       // seconds an enemy runs away before he comes back
  prisonerPay: 3,   // $ for each prisoner you get to the copter, on top of his gun
  chat: [20, 45],   // seconds between bored chatter from a guard on duty
  // 20 Nov, his ask: they fear for their lives when things get bad. Fear runs
  // 0 to 1 (`g.fear`); these are ours.
  fearHit: 0.8,     // fear from losing all his HP (a hit adds its share of that)
  fearFriend: 0.3,  // a friend going down close by
  fearBlast: 0.4,   // an explosion close by
  fearBase: 0.5,    // fear nobody gets under once the whole base is down (half of that at half down)
  fearFade: 0.03,   // fear a second that wears off
  scared: 0.5,      // over this he shakes, begs and shoots slower
  panic: 0.85,      // over this he runs for it or gives up  // on the hold mission you and our soldiers heal this many HP a second, this many seconds after the last hit
};

// ---- Words on screen ----
const STR = {
  title: 'Mission Directive',
  titleText: 'Start at headquarters. Get the mission folder from the desk, pick your weapons off the wall, fly in by helicopter, blow up the target and fly back out. Designed by our oldest kid tester, who drew every soldier, weapon and building.',
  play: 'Play', allGames: '← All games', backBtn: 'Back',
  pickFile: 'Pick a file',
  fileSum: '${money} · Missions: {n}',
  folderTab: 'Mission {n}',
  directiveHead: 'Directive',
  directive_barracks: 'Fly in by helicopter. Blow up the DE barracks circled on the map. Fly back out.',
  directive_bunker: 'Fly in by helicopter. Take the nuke to the DE bunker and plant it. The pilot waits, but only until the last two seconds. Get out before it blows.',
  directive_hold: 'Our soldiers are trapped in the trench. Fly in and hold it for {t} until the copter comes back for everyone. You can order a retreat, but the more soldiers who get out, the better.',
  directiveSide: 'Extra: blow up other buildings, hack an artillery gun, blow up the oil barrels.',
  mapHold: 'Hold',
  dirHold: 'Hold the trench: {s}',
  dirAllAboard: 'Everyone to the copter: {n} of {m} aboard',
  retreat: 'Retreat',
  retreatKey: 'Retreat (Q)',
  retreatTitle: 'Retreat?',
  retreatText: 'Everyone runs to the copter and you fly out before the time is up. The more soldiers who get out, the better.',
  keepHolding: 'Keep holding',
  soldiers: 'Soldiers {n}',
  pilotRetreat: 'Retreat! Coming in to pick everyone up!',
  pilotHeld: 'You held the trench! Coming in to pick everyone up!',
  wonHeld: 'You held the trench and got {n} of {m} soldiers out.',
  retreatedTitle: 'Retreated',
  wonRetreat: 'You pulled out early with {n} of {m} soldiers.',
  saved: 'Soldiers out',
  directive_escort: 'One time only. Fly in with the general and his soldiers. Take him to the DE bunker so he can plant the blue star flag, then you have {s} seconds to get everyone back to the copter.',
  dirEscort: 'Take the general to the DE bunker',
  directive_lab: 'Fly in. Steal {n} cases of supplies and tools from the DE lab and carry them to the copter, one at a time. Put a case down to shoot. Once one is missing they may notice, unless they put it down to their own mistake.',
  dirLab: 'Steal the cases from the lab: {n} of {m} out',
  dirCarry: 'Take the case to the copter',
  dirLabDone: 'All the cases are out. Get in the copter',
  caseKey: 'Pick up (Space)', caseTouch: 'Pick up',
  dropKey: 'Put down (Space)', dropTouch: 'Put down',
  stowKey: 'Load it (Space)', stowTouch: 'Load it',
  cases: 'Cases {n}/{m}',
  pilotLab: 'I\'ll keep her running. Bring those cases straight to me.',
  wonLab: 'You got {n} of {m} cases out of the DE lab.',
  casesOut: 'Cases out',
  heliDown: 'DOWN',
  dirFlag: 'Flag\'s up! Everyone to the copter: {s}',
  pilotEscort: 'Bring the general back safe, commandos. I\'ll be right here.',
  pilotFlag: 'The flag is up! You have {s} seconds, everyone back to the copter!',
  lostGeneral: 'The general went down.',
  generalOut: 'General',
  wonEscort: 'The blue star flag is up on the DE bunker, and the general made it out with {n} of {m} soldiers.',
  prisonerKey: 'Take prisoner (Space)', prisonerTouch: 'Take prisoner',
  prisoners: 'Prisoners',
  newGun: 'New gun: {gun}',
  mapAlt: 'The mission map: the trench along the top, roads, hills and buildings with their letters. The target is circled.',
  mapLz: 'Land here',
  mapTarget: 'Target',
  close: 'Close',
  pickTitle: 'Weapons wall',
  gunLegend: 'Gun',
  boomLegend: 'Explosive',
  rifle: 'Rifle', minigun: 'Minigun', heavy: 'Heavy rifle', c4: 'C4', strike: 'Strike',
  gunLine: 'Damage {dmg} · Mag {mag} · Range {range} · {rate} shots a second',
  boomLine: 'Timer {timer} s · Damage {dmg} · Splash {splash} tiles · You carry {n}',
  picked: 'Picked',
  pump: 'Pump action',
  money: 'Money: ${n}',
  cost: 'Costs ${n}',
  buy: 'Buy {gun} for ${n}',
  moneyWon: '+${n}',
  keysDesk: 'Move: arrows or WASD · Use: Space · Fire: X · Explosive: C · Reload: R · Retreat: Q',
  keysTouch: 'Move with the stick. Green uses what you are next to, red fires, blue drops your explosive.',
  fire: 'Fire', use: 'Use',
  dirDesk: 'Get the mission folder from the desk',
  dirWall: 'Pick weapons at the wall, then get in the copter',
  dirTakeOff: 'Taking off…',
  useKey: 'Use (Space)',
  useTouch: 'Use',
  dirFlyIn: 'Flying in…',
  dirGo: 'Blow up the DE barracks',
  dirGo_bunker: 'Plant the nuke at the DE bunker',
  dirNuke: 'Nuke planted! Get to the copter: {s}',
  plantKey: 'Plant nuke (Space)', plantTouch: 'Plant nuke',
  hackKey: 'Hack (Space)', hackTouch: 'Hack',
  hacked: 'HACKED',
  nuke: 'Nuke',
  pilotWait: 'I\'ll wait right here, commandos. Plant that nuke and get back fast!',
  pilotLeave: 'Sorry, got to leave. Too dangerous for me!',
  pilotBack: 'On my way back to the landing zone!',
  extras: 'Extras',
  lostNuke: 'The nuke went off before you got out.',
  lostLeft: 'The copter had to leave without you.',
  dirClear: 'Get clear! {s}',
  dirBack: 'Back to the copter',
  dirFlyOut: 'Flying out…',
  dirCopterComing: 'The copter is on its way: {s}',
  dirRestock: 'Get more {name} at the copter',
  dirRestockComing: 'Out of {name}. The copter brings more: {s}',
  takeKey: 'Take {gun} (Space)', takeTouch: 'Take {gun}',
  alarm: 'ALARM!',
  alarmPill: 'Alarm! The base is coming',
  hp: 'HP {n}',
  ammo: 'Ammo {n}/{m}',
  reloading: 'Reloading',
  boomLeft: '{name} {n}',
  wonTitle: 'Mission complete',
  wonText: 'The DE barracks is down and you made it out.',
  wonText_bunker: 'The bunker is gone and you made it out.',
  time: 'Time', down: 'Enemies down', best: 'Best time',
  lostTitle: 'Mission failed',
  lostShot: 'The DE guards got you. The medics carried you back to the copter.',
  lostBlast: 'You were too close to the blast. Get at least {n} tiles away.',
  lostNoBoom: 'You ran out of explosives and the barracks is still standing.',
  tryAgain: 'Try again',
  toHq: 'Back to HQ',
  boom: 'BOOM',
  // How to play (book.js) and the ? help, 23 Dec
  howTo: 'How to play',
  welcome: 'Want to see how it works?',
  welcomeGo: 'Start playing',
  helpTitle: 'Help',
  closeHelp: 'Close help',
  help: [
    'Walk: the stick, the arrow keys or WASD.',
    'Use (A): Space or E. It shows when something is in reach.',
    'Fire (B): hold X.',
    'C4 or Strike (X): C.',
    'Reload: R, or a shoulder button on a controller.',
    'Retreat, on the hold the trench mission: Q, or a trigger.',
    'Menu: Start on a controller. Help: H.',
  ],
};
const t = (k, v = {}) => STR[k].replace(/\{(\w+)\}/g, (_, n) => v[n]);
// What enemies say, picked at random. Cartoony, no real people.
const SAY = {
  spot: ['There!', 'Over there!', 'Intruder!', 'I see him!', 'Get him!'],
  hit: ['Ow!', 'I\'m hit!', 'Hey!', 'Ouch!', 'Not cool!'],
  down: ['Man down!', 'We lost one!', 'Watch out!'],
  flee: ['I\'m out of here!', 'Run!', 'Nope!', 'Too much for me!'],
  back: ['OK, I\'m back.', 'Where did he go?'],
  give: ['I give up!', 'Don\'t shoot!', 'OK, OK, you win!'],
  follow: ['Fine, I\'m coming.', 'Do they have snacks?'],
  huh: ['Huh?', 'Did you hear that?', 'Who\'s there?'],
  idle: ['So bored...', 'Is it lunch yet?', 'My feet hurt.', 'Quiet night.', 'I miss my mom.', 'Nice weather.', 'Why do I always get guard duty?'],
  hot: ['Come here!', 'Charge!', 'You can\'t hide!'],
  thief: ['He\'s stealing the supplies!', 'Thief!', 'Drop that case!'],
  missing: ['Hey, a case is missing!', 'Who took the supplies?!', 'We\'ve been robbed!'],
  miscount: ['Huh, must\'ve counted wrong.', 'Eh, someone moved it.', 'Paperwork mix-up, probably.'],
  scared: ['I want to go home!', 'This is bad, this is bad!', 'We\'re losing!', 'Mommy!', 'Please don\'t get me!', 'I\'m too young for this!', 'Somebody help!'],
};
// 20 Nov, his ask: each enemy has a character instead of all acting the same.
// share: how many of them; speed: on top of his number; flee: runs when hurt.
const CHARACTERS = {
  steady:  { share: .4,  speed: 1 },
  nervous: { share: .25, speed: 1.05, flee: true },
  slow:    { share: .2,  speed: .75 },
  hothead: { share: .15, speed: 1.1, charge: true },
};
function giveCharacter(g) {
  if (g.heavy || g.nest) { g.trait = 'steady'; return g; }
  let r = Math.random(), k = 'steady';
  for (const [name, c] of Object.entries(CHARACTERS)) { if (r < c.share) { k = name; break; } r -= c.share; }
  g.trait = k;
  g.speed *= CHARACTERS[k].speed * (1 + (Math.random() * 2 - 1) * TUNE.speedVary);
  g.chat = TUNE.chat[0] * Math.random() + 5;
  return g;
}

// ---- His colours ----
const C = {
  NA: '#2b5ce6', DE: '#e2483a', star: '#f5c938', grey: '#c0c0c0', dark: '#5c5c5c',
  sky: '#5bc0f0', ink: '#1a1a1a', glove: '#3a3a36', folder: '#e6c77a', grass: '#5f9a3e', road: '#c9b27c', rock: '#8c867c',
};

// ---- The map: his graph-paper drawing, about one of his squares to a tile ----
// Read again from his clearer map (17 Nov). Red pencil is road, grey pencil is
// hills, the double line along the top is the trench (with a gap in the
// middle where the road comes up, and a gun post on its right), boxes are
// buildings and circles with an H are helipads. His letters: B barracks,
// TB tank barracks (BT on his first list), A artillery, BK bunker, LAB lab.
// Decided 18 Nov, his test: the big box on the left says LAB (it had been
// read as the bunker); the bunker is the BK box on the right; the circle on
// the left is a helipad, not artillery; the artillery is bigger. The small red
// pen marks are where enemies start and the thin red pen lines are patrols.
// The folder map writes a letter on every building for him to check.
const W = 56, H = 37;
const loop = (cx, cy, rx, ry) => { const p = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
const ROADS = [
  [[30.5, 5], [30, 12], [29, 20]],
  [[29, 20], [18, 24], [0, 25]],
  [[29, 20], [31, 24], [31, 32], [35, 35], [44, 35.5], [50, 33], [52, 27], [51, 21]],
  loop(14, 10.5, 11, 5),
  loop(45, 11.5, 11, 5.5),
];
const HILLS = [
  { x: 13, y: 10, rx: 8, ry: 3, s: 1 },
  { x: 45, y: 11.5, rx: 8, ry: 3.3, s: 2 },
  { x: 17, y: 32.5, rx: 13, ry: 4, s: 3 },
  { x: 42, y: 26.5, rx: 6.5, ry: 4.5, s: 4 },
];
// the trench: floor rows and the gap in its south wall where the road comes up
const TRENCH = { top: 2, bottom: 4, gap: [29, 32] };
const PADS = [[5, 7.4], [22, 9.8], [41.6, 19.4], [3.5, 19.7], [52.6, 7.6]];
const LZ = { x: 22, y: 9.8 };
// x, y, w, h in tiles; letter is his label for it
const BUILDINGS = [
  { x: 45.4, y: 17.3, w: 5, h: 4.5, kind: 'bunker', letter: 'BK' },
  { x: 7, y: 16.8, w: 11.5, h: 6.2, kind: 'lab', letter: 'LAB' },
  { x: 34.5, y: 14.3, w: 4.5, h: 2.1, kind: 'barracks', letter: 'B' },
  { x: 22.4, y: 24.8, w: 2.8, h: 2.2, kind: 'barracks', letter: 'B' },
  { x: 53.2, y: 25.4, w: 2.5, h: 4.4, kind: 'barracks', letter: 'B' },
  { x: 53.2, y: 30.8, w: 2.5, h: 5, kind: 'barracks', letter: 'B' },
  { x: 34.5, y: 17, w: 4.5, h: 2.8, kind: 'tankBarracks', letter: 'TB' },
  { x: 0.6, y: 27.8, w: 2.6, h: 3.8, kind: 'tankBarracks', letter: 'TB' },
  { x: 45.4, y: 5.8, w: 4.2, h: 3.4, kind: 'artillery', letter: 'A' },
  { x: 0.4, y: 6, w: 3.6, h: 3.4, kind: 'artillery', letter: 'A' },
];
// guns on sandbags in the trench (his "trench with guns"); they turn but don't walk
const NESTS = [{ x: 20, y: 3.4 }, { x: 46.5, y: 3.4 }];
// oil barrels by the lab, a side objective (his ask): shoot them and they blow up
const BARRELS = [[19.3, 17.6], [20.1, 18.1], [19.4, 18.7], [20.2, 19.3]];
// Enemies come in groups of 2 to 4 (16 Nov, his rule), standing side by side
// or walking a patrol path together. heavy: true puts a heavy (shoulder
// plates, minigun, his juggernaut numbers) in the middle of the group.
// face: where a standing group looks (radians; 0 east, PI west, PI/2 south).
// The trench has more enemies than anywhere else (his rule).
// Decided 18 Nov: each group starts on one of his red pen marks. His two red
// stars are read as the big groups (4 with a heavy): one walks the trench end
// to end, the main group walks the roads through the middle of the base and
// round the south (his "walks all over the base"). A patrol walks its path in
// order and loops, so a path that comes back the same way lists the way back.
const MAIN_ROUTE = [[30.5, 6], [30.6, 12], [29.4, 19.5], [31, 24], [31, 32], [35, 35], [44, 35.4], [50, 33], [52, 27], [51.6, 22.8]];
const GROUPS = [
  { x: 35.7, y: 3.3, face: Math.PI / 2, n: 3 },
  { x: 41.2, y: 3.3, n: 4, heavy: true, heavyGun: 'pump', path: [[41.2, 3.3], [54, 3.3], [41.2, 3.3], [18, 3.3]] },
  { x: 32.2, y: 26.4, n: 4, heavy: true, path: MAIN_ROUTE.slice(3).concat(MAIN_ROUTE.slice(1, -1).reverse(), MAIN_ROUTE.slice(0, 3)) },
  // these two stand near the landing pad, so they face the trench (north):
  // facing the pad they shot you before you were out of the copter (18 Nov)
  { x: 23.3, y: 6.7, face: -Math.PI / 2, n: 2 },
  { x: 27.7, y: 7.5, face: -Math.PI / 2, n: 2 },
  { x: 6.7, y: 15.6, face: -Math.PI / 2, n: 2 },
  { x: 33, y: 15.6, n: 3, path: [[33, 15.6], [33, 10.5], [38, 7], [43, 7.2], [38, 7], [33, 10.5]] },
  { x: 43.4, y: 17.6, face: Math.PI, n: 2 },
  { x: 47.3, y: 23.5, face: Math.PI / 2, n: 2 },
  { x: 51.6, y: 28.9, face: Math.PI, n: 2 },
  { x: 33.9, y: 29.5, face: 0, n: 2 },
  { x: 29.6, y: 29.5, face: Math.PI, n: 2 },
  { x: 22.1, y: 36.4, face: -Math.PI / 2, n: 2 },
];
const GAP = .9;  // tiles between soldiers in a group
function spawnGroups() {
  const out = [];
  GROUPS.forEach((o, gi) => {
    const d = o.path ? Math.atan2(o.path[1][1] - o.path[0][1], o.path[1][0] - o.path[0][0]) : o.face;
    const sx = -Math.sin(d), sy = Math.cos(d), mid = (o.n - 1) / 2;
    for (let i = 0; i < o.n; i++) {
      const k = (i - mid) * GAP;
      // a standing group stands side by side; a patrol walks in single file
      let x = o.path ? o.x - Math.cos(d) * i * GAP : o.x + sx * k, y = o.path ? o.y - Math.sin(d) * i * GAP : o.y + sy * k;
      if (isSolid(x, y)) { x = o.x; y = o.y; }
      const heavy = o.heavy && i === Math.round(mid);
      // his rule (16 Nov, late): troopers carry rifles and sometimes heavy
      // rifles; heavies carry miniguns or pump actions
      const n = out.length, gun = heavy ? (o.heavyGun || 'minigun') : n % 4 === 3 ? 'heavy' : 'rifle';
      out.push({ x, y, face: o.face, group: gi, heavy, gun, order: i, path: o.path });
    }
  });
  return out;
}

const solid = new Uint8Array(W * H);  // 1 hill, 2 building
const road = new Uint8Array(W * H);
function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  let u = l ? ((px - a[0]) * dx + (py - a[1]) * dy) / l : 0; u = Math.max(0, Math.min(1, u));
  return Math.hypot(px - a[0] - u * dx, py - a[1] - u * dy);
}
function buildMap() {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = x + .5, cy = y + .5, i = y * W + x;
    for (const r of ROADS) for (let k = 1; k < r.length; k++) if (segDist(cx, cy, r[k - 1], r[k]) < 1.05) road[i] = 1;
    if (road[i]) continue;
    for (const h of HILLS) {
      const dx = (cx - h.x) / h.rx, dy = (cy - h.y) / h.ry, a = Math.atan2(dy, dx);
      const edge = 1 + .14 * Math.sin(3 * a + h.s) + .08 * Math.sin(5 * a + h.s * 2);
      if (Math.hypot(dx, dy) < edge) solid[i] = 1;
    }
  }
  // trench: floor rows open, sandbag rows above and below it (3: blocks walking, not seeing)
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < TRENCH.top; y++) solid[y * W + x] = 3;
    for (let y = TRENCH.top; y <= TRENCH.bottom; y++) solid[y * W + x] = 0;
    if (x < TRENCH.gap[0] || x > TRENCH.gap[1]) solid[(TRENCH.bottom + 1) * W + x] = 3;
  }
  for (const b of BUILDINGS) for (let y = Math.floor(b.y); y < Math.ceil(b.y + b.h); y++) for (let x = Math.floor(b.x); x < Math.ceil(b.x + b.w); x++) solid[y * W + x] = 2;
  for (const [px, py] of PADS) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i = (Math.floor(py) + y) * W + Math.floor(px) + x; if (solid[i] === 1) solid[i] = 0; }
}
// The level you're standing in: headquarters or the mission map.
const MAPL = { w: W, h: H, solid, ground: null };
let L = MAPL;
const isSolid = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h || L.solid[Math.floor(y) * L.w + Math.floor(x)] > 0;
// sandbags stop you walking but you can see and shoot over them
const blocksSight = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h || (L.solid[Math.floor(y) * L.w + Math.floor(x)] || 3) !== 3;

// ---- Headquarters (decided 15 Nov, his ask) ----
// The game starts here, seen from above like the mission. Walk to the desk to
// get the mission folder, to the weapons wall to pick a gun and an explosive,
// then out the door to the copter on its pad. 1 is wall, 2 is furniture.
const HQL = { w: 24, h: 14, solid: new Uint8Array(24 * 14), ground: null };
const DESK = { x: 3, y: 6, w: 4, h: 2 };
const RACK = { x: 7, y: 1, w: 8, h: 1 };
const HQ_PAD = { x: 20.5, y: 7 };
const HQ_START = { x: 3.5, y: 10.5 };
function buildHq() {
  const s = HQL.solid, w = HQL.w;
  for (let y = 0; y < HQL.h; y++) for (let x = 0; x < w; x++) {
    const wall = (x <= 16 && (y === 0 || y === 13)) || ((x === 0 || x === 16) && y <= 13);
    if (wall && !(x === 16 && (y === 6 || y === 7))) s[y * w + x] = 1;   // the door is the gap at 16, 6-7
  }
  for (const r of [DESK, RACK]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) s[y * w + x] = 2;
}
function paintHq() {
  const c = HQL.ground = document.createElement('canvas'); c.width = HQL.w * P; c.height = HQL.h * P;
  const g = c.getContext('2d');
  for (let y = 0; y < HQL.h; y++) for (let x = 0; x < HQL.w; x++) {
    const r = rnd(y * 31 + x);
    if (x > 16) { g.fillStyle = r < .5 ? '#5f9a3e' : '#5a9439'; g.fillRect(x * P, y * P, P, P); }
    else { g.fillStyle = (x + y) % 2 ? '#9a9e90' : '#949889'; g.fillRect(x * P, y * P, P, P); }
  }
  // the NA star painted on the floor
  g.save(); g.translate(9 * P, 8.5 * P); g.scale(P, P);
  ell(g, 0, 0, 2.6, 1.7, C.NA, .06); star(g, 0, 0, 1.3); g.restore();
  g.fillStyle = '#b9b9b4'; g.beginPath(); g.arc(HQ_PAD.x * P, HQ_PAD.y * P, 2.2 * P, 0, 7); g.fill();
  g.strokeStyle = '#f4f4ee'; g.lineWidth = 4; g.beginPath(); g.arc(HQ_PAD.x * P, HQ_PAD.y * P, 1.9 * P, 0, 7); g.stroke();
  g.fillStyle = '#f4f4ee'; g.font = `bold ${P * 1.6}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', HQ_PAD.x * P, HQ_PAD.y * P + 2);
  for (let y = 0; y < HQL.h; y++) for (let x = 0; x < HQL.w; x++) if (HQL.solid[y * HQL.w + x] === 1) {
    g.fillStyle = '#3e443a'; g.fillRect(x * P, y * P, P, P);
    g.fillStyle = '#596152'; g.fillRect(x * P + 2, y * P + 2, P - 4, P - 8);
  }
}
// the desk, the folder on it until you take it, and the weapons wall
function drawHq(g) {
  const d = DESK;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(d.x + .15, d.y + .2, d.w, d.h);
  rr(g, d.x, d.y, d.w, d.h, .08, '#8a5f36', .05);
  rr(g, d.x + .15, d.y + .15, d.w - .3, d.h - .3, .05, '#9c6c3e', 0);
  ell(g, d.x + 3.4, d.y + .55, .3, .3, '#f5e6a8');
  if (!G.folder) {
    g.save(); g.translate(d.x + 1.6, d.y + 1); g.rotate(-.12);
    rr(g, -.7, -.55, .55, .2, .03, C.folder);
    rr(g, -.8, -.45, 1.6, 1.05, .04, C.folder);
    g.restore();
  }
  const r = RACK;
  rr(g, r.x, r.y, r.w, r.h, 0, '#8a6b45', .05);
  const items = ['rifle', 'minigun', 'heavy', 'pump', 'c4', 'strike'];
  items.forEach((k, i) => {
    const x = r.x + .7 + i * 1.32, y = r.y + .5, gun = !['c4', 'strike'].includes(k);
    if (pick.gun === k || pick.boom === k) { g.strokeStyle = C.star; g.lineWidth = .1; g.strokeRect(x - .58, y - .45, 1.16, .9); }
    if (gun && STATS.guns.NA[k].cost && !owns(k)) g.globalAlpha = .35;
    g.save(); g.translate(x, y); g.rotate(Math.PI / 2);
    if (gun) g.scale(.2, .2); else g.scale(.7, .7);
    drawGunIcon(g, k, 'NA'); g.restore(); g.globalAlpha = 1;
  });
}
function nearHq(p) {
  if (rectDist(DESK, p) < 1) return 'desk';
  if (rectDist(RACK, p) < 1) return 'rack';
  if (dist(p, HQ_PAD) < 2.6) return 'copter';
  return null;
}
const blocked = (x, y, r) => isSolid(x - r, y - r) || isSolid(x + r, y - r) || isSolid(x - r, y + r) || isSolid(x + r, y + r);
function los(a, b) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / .25);
  for (let i = 1; i < n; i++) if (blocksSight(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  return true;
}
// how far a shot goes before it hits a hill or a wall
function rayEnd(x, y, a, range) {
  for (let d = .25; d <= range; d += .25) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (blocksSight(px, py)) return { x: px, y: py }; }
  return { x: x + Math.cos(a) * range, y: y + Math.sin(a) * range };
}

// ---- The ground, painted once ----
const P = 24, ground = document.createElement('canvas');
function rnd(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function paintGround() {
  ground.width = W * P; ground.height = H * P;
  const g = ground.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, r = rnd(i);
    g.fillStyle = r < .33 ? '#5f9a3e' : r < .66 ? '#5a9439' : '#64a043';
    g.fillRect(x * P, y * P, P, P);
    if (r > .7) { g.fillStyle = '#4c8130'; g.fillRect(x * P + r * 14, y * P + 6 + r * 8, 3, 6); g.fillRect(x * P + r * 14 + 4, y * P + 4 + r * 8, 3, 8); }
  }
  // Roads are painted along his lines, not tile by tile: filled in whole
  // tiles they came out as staircases (15 Nov).
  g.lineCap = g.lineJoin = 'round';
  for (const [w, col] of [[2.2, '#9f8a58'], [1.9, '#c9b27c']]) {
    g.lineWidth = w * P; g.strokeStyle = col;
    for (const r of ROADS) { g.beginPath(); r.forEach(([x, y], i) => i ? g.lineTo(x * P, y * P) : g.moveTo(x * P, y * P)); g.stroke(); }
  }
  for (const [px, py] of PADS) {
    g.fillStyle = '#b9b9b4'; g.beginPath(); g.arc(px * P, py * P, 1.4 * P, 0, 7); g.fill();
    g.strokeStyle = '#f4f4ee'; g.lineWidth = 3; g.beginPath(); g.arc(px * P, py * P, 1.15 * P, 0, 7); g.stroke();
    g.fillStyle = '#f4f4ee'; g.font = `bold ${P * 1.2}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', px * P, py * P + 2);
  }
  // the trench: a dug floor with planks, sandbag walls along both sides
  g.fillStyle = '#6b5436'; g.fillRect(0, TRENCH.top * P, W * P, (TRENCH.bottom - TRENCH.top + 1) * P);
  g.fillStyle = '#7d6440';
  for (let x = 0; x < W; x += 2) g.fillRect(x * P + 3, (TRENCH.top + 1.2) * P, P * 1.6, P * .5);
  const bags = (y, gap) => {
    for (let x = 0; x < W; x++) {
      if (gap && x >= TRENCH.gap[0] && x <= TRENCH.gap[1]) continue;
      for (let k = 0; k < 2; k++) for (let r = 0; r < 2; r++) {
        g.fillStyle = (x + k + r) % 2 ? '#b59a63' : '#a68b55';
        g.beginPath(); g.ellipse(x * P + (k + .5 + r * .5) * P / 2, y * P + (r + .5) * P / 2, P / 4.2, P / 5, 0, 0, 7); g.fill();
        g.strokeStyle = '#6e5a35'; g.lineWidth = 1; g.stroke();
      }
    }
  };
  g.fillStyle = '#4f6b34'; g.fillRect(0, 0, W * P, (TRENCH.top - 1) * P);
  bags(TRENCH.top - 1, false); bags(TRENCH.bottom + 1, true);
  // hills: grey rock with bumps, a dark rim where they meet the ground
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid[y * W + x] === 1) {
    const r = rnd(y * W + x + 9);
    g.fillStyle = C.rock; g.fillRect(x * P, y * P, P, P);
    g.fillStyle = '#a29c90'; g.beginPath(); g.arc(x * P + 6 + r * 10, y * P + 7 + r * 6, 5 + r * 3, 0, 7); g.fill();
    g.fillStyle = '#76716a'; g.beginPath(); g.arc(x * P + 16 - r * 6, y * P + 17, 3 + r * 2, 0, 7); g.fill();
  }
  g.fillStyle = '#4f4a43';
  const hill = (x, y) => x >= 0 && y >= 0 && x < W && y < H && solid[y * W + x] === 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hill(x, y)) {
    if (!hill(x - 1, y)) g.fillRect(x * P, y * P, 3, P);
    if (!hill(x + 1, y)) g.fillRect(x * P + P - 3, y * P, 3, P);
    if (!hill(x, y - 1)) g.fillRect(x * P, y * P, P, 3);
    if (!hill(x, y + 1)) g.fillRect(x * P, y * P + P - 3, P, 4);
  }
}

// ---- His drawings, drawn in code. Each faces up (-y) and is about 1 tile. ----
function star(g, x, y, r, col = C.star) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = col; g.fill();
}
function rr(g, x, y, w, h, r, fill, line = .04) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = C.ink; g.stroke(); }
}
function ell(g, x, y, rx, ry, fill, line = .04) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = C.ink; g.stroke(); }
}
// His troop, look A (picked 16 Nov): a team-colour body with no shoulder
// plates (plates mean heavy infantry, the juggernaut), a grey helmet with the
// team stripe and his star, and the gun it carries resting on its left
// shoulder, drawn from the weapons wall icons so a minigun looks like one.
function gunOf(gun) {
  for (const sd of ['NA', 'DE']) for (const k in STATS.guns[sd]) if (STATS.guns[sd][k] === gun) return { side: sd, kind: k };
  return { side: 'NA', kind: 'rifle' };
}
// 16 Nov, his rule: shoulder plates mean a heavy; a trooper has none
function drawTroop(g, side, gun, heavy) {
  const team = C[side], gi = gunOf(gun);
  rr(g, -.44, -.16, .88, .44, .2, team);
  if (heavy) for (const x of [-.62, .34]) { rr(g, x, -.2, .28, .36, .06, C.grey); rr(g, x + .04, -.17, .2, .06, .02, C.star, 0); }
  ell(g, .2, -.2, .09, .09, C.glove);
  g.save(); g.translate(heavy ? -.46 : -.34, -.42); g.scale(.25, .25); drawGunIcon(g, gi.kind, gi.side); g.restore();
  ell(g, -.3, -.16, .09, .09, C.glove);
  ell(g, 0, .02, .26, .26, C.grey);
  rr(g, -.26, -.04, .52, .12, .02, team, .02);
  star(g, 0, .02, .11);
}
// given up: no gun, both hands up beside the helmet
function drawHandsUp(g, side) {
  rr(g, -.44, -.16, .88, .44, .2, C[side]);
  ell(g, -.42, -.42, .11, .11, C.glove); ell(g, .42, -.42, .11, .11, C.glove);
  g.strokeStyle = C[side]; g.lineWidth = .12; g.beginPath(); g.moveTo(-.34, -.1); g.lineTo(-.42, -.36); g.moveTo(.34, -.1); g.lineTo(.42, -.36); g.stroke();
  ell(g, 0, .02, .26, .26, C.grey);
  rr(g, -.26, -.04, .52, .12, .02, C[side], .02);
  star(g, 0, .02, .11);
}
// His helicopter, from above: star on the nose, light-blue canopy, blue window,
// engine pods, side guns, the long tail with two blue ovals, and the rotor.
// The black X over his drawing is the rotor blades (decided 16 Nov).
function drawCopter(g, rotor, side = 'NA') {
  const team = C[side];
  rr(g, -.14, .3, .28, 1.9, .06, C.grey);
  rr(g, -.55, 2.05, 1.1, .32, .14, C.grey);
  ell(g, -.27, 2.21, .17, .1, team); ell(g, .27, 2.21, .17, .1, team);
  rr(g, -.66, .05, .26, .8, .1, C.dark); rr(g, .4, .05, .26, .8, .1, C.dark);
  g.save(); g.translate(-.62, -.35); g.rotate(-.6); rr(g, -.06, -.3, .12, .5, .03, '#9a9a9a'); g.restore();
  g.save(); g.translate(.62, -.35); g.rotate(.6); rr(g, -.06, -.3, .12, .5, .03, '#9a9a9a'); g.restore();
  rr(g, -.06, -1.55, .12, .35, .02, '#9a9a9a');
  g.beginPath(); g.moveTo(-.5, .6); g.lineTo(-.5, -.8); g.quadraticCurveTo(-.5, -1.3, 0, -1.3); g.quadraticCurveTo(.5, -1.3, .5, -.8); g.lineTo(.5, .6); g.closePath();
  g.fillStyle = C.grey; g.fill(); g.lineWidth = .04; g.strokeStyle = C.ink; g.stroke();
  g.beginPath(); g.moveTo(-.46, -.7); g.quadraticCurveTo(0, -1.02, .46, -.7); g.lineTo(.46, -.6); g.quadraticCurveTo(0, -.86, -.46, -.6); g.closePath(); g.fillStyle = C.sky; g.fill(); g.stroke();
  rr(g, -.24, -.5, .48, .95, .2, team);
  ell(g, 0, -1.05, .22, .12, team); star(g, 0, -1.05, .1);
  g.save(); g.translate(0, -.15); g.rotate(rotor); g.strokeStyle = C.ink; g.lineWidth = .09; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-1.7, -1.7 * .55); g.lineTo(1.7, 1.7 * .55); g.moveTo(-1.7, 1.7 * .55); g.lineTo(1.7, -1.7 * .55); g.stroke();
  ell(g, 0, 0, .1, .1, C.dark, .03); g.restore();
}
// His barracks: a grey block with a square on the roof, a small hatch, and a
// big door in the team colour (blue on his sheet; red for DE).
function drawBuilding(g, b) {
  const { x, y, w, h } = b, team = C[b.side || 'DE'];
  if (b.hp !== undefined && b.hp <= 0) {
    g.fillStyle = '#6a6a66'; g.fillRect(x, y, w, h);
    for (let i = 0; i < 9 + w * h; i++) { const r = rnd(i + x * 7); g.fillStyle = i % 2 ? '#55554f' : '#8d8d86'; g.fillRect(x + r * (w - .6), y + rnd(i + 3 + y) * (h - .5), .6, .45); }
    g.fillStyle = 'rgba(40,40,40,.5)'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w * .35, h * .35, 0, 0, 7); g.fill();
    return;
  }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + .2, y + .25, w, h);
  if (b.kind === 'bunker') {
    // thick concrete, sandbags along the front, firing slits, a blast door, his star
    rr(g, x, y, w, h, .6, '#9b9a92', .08);
    rr(g, x + .4, y + .4, w - .8, h - .8, .4, '#b3b2a9', .04);
    for (let i = 0; i < 4; i++) rr(g, x + 1 + i * (w - 2) / 4, y + .55, (w - 2) / 4 - .5, .25, .05, '#2a2a2a', 0);
    rr(g, x + w / 2 - 1, y + h - .9, 2, .9, .1, '#5c5c55', .05);
    for (let i = 0; i < 5; i++) { g.fillStyle = '#b59a63'; g.beginPath(); g.ellipse(x + 1 + i * .55, y + h + .2, .3, .2, 0, 0, 7); g.fill(); }
    ell(g, x + w / 2, y + h / 2 - .2, .9, .9, team, .05); star(g, x + w / 2, y + h / 2 - .2, .6);
  } else if (b.kind === 'tankBarracks') {
    // a garage: grey roof, big striped door on the side that faces the road
    rr(g, x, y, w, h, .1, '#8f8f88', .06);
    rr(g, x + .2, y + .2, w - .4, h - .4, .05, '#a5a59e', .03);
    const dw = w * .8;
    rr(g, x - .05, y + h * .25, .5, h * .5, 0, '#2a2a2a', .03);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f5c938' : '#2a2a2a'; g.fillRect(x + .05, y + h * .25 + i * h * .125, .35, h * .125); }
    rr(g, x + w / 2 - .3, y + .5, .6, .3, .05, team, .02);
    void dw;
  } else if (b.kind === 'lab') {
    // a white lab: flat roof, green-lit skylights, vents, a flask sign
    rr(g, x, y, w, h, .15, '#c9cdc6', .07);
    rr(g, x + .3, y + .3, w - .6, h - .6, .1, '#dde0da', .03);
    for (let i = 0; i < 3; i++) rr(g, x + .9 + i * (w - 1.8) / 3, y + h * .55, (w - 1.8) / 3 - .6, h * .22, .08, '#7fe08a', .04);
    for (let i = 0; i < 2; i++) ell(g, x + w - 1 - i * .9, y + .9, .3, .3, '#8a8f88', .04);
    rr(g, x, y + h - .35, w, .35, 0, team, .03);
    const fx = x + 1.2, fy = y + 1.1;
    g.fillStyle = '#7fe08a'; g.strokeStyle = C.ink; g.lineWidth = .05;
    g.beginPath(); g.moveTo(fx - .15, fy - .45); g.lineTo(fx + .15, fy - .45); g.lineTo(fx + .15, fy - .1); g.lineTo(fx + .45, fy + .45); g.lineTo(fx - .45, fy + .45); g.lineTo(fx - .15, fy - .1); g.closePath(); g.fill(); g.stroke();
  } else if (b.kind === 'artillery') {
    // a big gun on a ring of sandbags
    const cx = x + w / 2, cy = y + h / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = i % 2 ? '#b59a63' : '#a68b55'; g.beginPath(); g.ellipse(cx + Math.cos(a) * w * .42, cy + Math.sin(a) * h * .42, .3, .22, a, 0, 7); g.fill(); }
    // decided 18 Nov, his ask: bigger, so the gun grows with the emplacement
    const z = Math.min(w, h) / 2.4;
    ell(g, cx, cy, .55 * z, .55 * z, b.hacked ? C.NA : '#6b6b63', .05);
    g.save(); g.translate(cx, cy); g.rotate(b.aim || -Math.PI / 2 - .6);
    rr(g, -.15 * z, -.55 * z, .3 * z, .5 * z, .04, '#5a5a53', .04);
    rr(g, -.12 * z, -1.6 * z, .24 * z, 1.6 * z, .04, '#4a4a44', .04); g.restore();
    star(g, cx, cy, .3 * z);
  } else {
    // barracks: a long roof with a ridge, team stripe, door and windows
    const long = w >= h;
    rr(g, x, y, w, h, .08, '#7a7f6a', .06);
    g.strokeStyle = '#5c604f'; g.lineWidth = .08; g.beginPath();
    if (long) { g.moveTo(x + .2, y + h / 2); g.lineTo(x + w - .2, y + h / 2); } else { g.moveTo(x + w / 2, y + .2); g.lineTo(x + w / 2, y + h - .2); }
    g.stroke();
    if (long) rr(g, x, y + h - .35, w, .35, 0, team, .03); else rr(g, x, y, .35, h, 0, team, .03);
    star(g, x + w * (long ? .2 : .65), y + h * (long ? .3 : .2), .3);
  }
  if (b.target && !G?.targetDown) { g.strokeStyle = 'rgba(226,72,58,.8)'; g.lineWidth = .12; g.setLineDash([.5, .3]); g.strokeRect(x - .3, y - .3, w + .6, h + .6); g.setLineDash([]); }
}
// A trench gun: a minigun on a ring of sandbags.
function drawNest(g, u) {
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.fillStyle = i % 2 ? '#b59a63' : '#a68b55'; g.beginPath(); g.ellipse(Math.cos(a) * .55, Math.sin(a) * .55, .26, .2, a, 0, 7); g.fill(); }
  g.save(); g.rotate(u.a + Math.PI / 2); g.scale(.3, .3); drawGunIcon(g, 'minigun', u.side); g.restore();
}
// a case from the lab: supplies are an olive crate with a white cross, tools a grey case with a red stripe
function drawCase(g, x, y, kind) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-.32, -.14, .7, .46);
  if (kind === 'tools') { rr(g, -.36, -.22, .72, .44, .06, '#8a8f96', .05); g.fillStyle = '#c0392b'; g.fillRect(-.36, -.03, .72, .08); rr(g, -.12, -.32, .24, .1, .03, C.dark, .03); }
  else { rr(g, -.36, -.22, .72, .44, .03, '#6b7a3a', .05); g.fillStyle = '#f4f1e4'; g.fillRect(-.04, -.15, .08, .3); g.fillRect(-.15, -.04, .3, .08); }
  g.restore();
}
function drawBarrel(g, b) {
  ell(g, b.x, b.y, .32, .32, '#c0392b', .05); ell(g, b.x, b.y, .2, .2, '#e15b4b', .03);
  g.fillStyle = C.star; g.fillRect(b.x - .32, b.y - .05, .64, .1);
}
// His C4: a grey block in four panels. His strike: a red circle.
function drawBoomIcon(g, kind) {
  if (kind === 'c4') {
    rr(g, -.4, -.45, .8, .9, 0, '#2a2a2a', .04);
    for (const [px, py] of [[-.33, -.38], [.03, -.38], [-.33, .03], [.03, .03]]) rr(g, px, py, .3, .35, 0, C.grey, .02);
  } else if (kind === 'nuke') {
    // his nuke model (weapon sheet): a grey case in a black frame, the
    // radiation sign in the big panel, a blue screen, a slot, a small red sign
    const z = 1.2, L = -.5 * z, T = -.5 * z, W = z, vx = L + W * .66, hy = T + W * .64, line = .07 * z;
    rr(g, L, T, W, W, 0, C.grey, line);
    g.fillStyle = C.ink; g.fillRect(vx - line / 2, T, line, W); g.fillRect(L, hy - line / 2, W, line);
    trefoil(g, L + W * .33, T + W * .32, W * .27, C.ink);
    rr(g, vx + W * .05, T + W * .07, W * .17, W * .28, 0, C.sky, .03 * z);
    rr(g, L + W * .06, hy + W * .1, W * .52, W * .14, 0, C.grey, .03 * z);
    trefoil(g, vx + W * .17, hy + W * .18, W * .14, C.DE);
  } else ell(g, 0, 0, .42, .42, C.DE, 0);
}
// the radiation sign: a ring, three blades and a dot
function trefoil(g, x, y, r, col) {
  g.strokeStyle = col; g.lineWidth = r * .1; g.beginPath(); g.arc(x, y, r * .92, 0, 7); g.stroke();
  g.fillStyle = col;
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 3 - Math.PI / 3;
    g.beginPath(); g.arc(x, y, r * .78, a - .5, a + .5); g.arc(x, y, r * .26, a + .5, a - .5, true); g.closePath(); g.fill();
  }
  g.beginPath(); g.arc(x, y, r * .16, 0, 7); g.fill();
}
// Small upright weapon pictures for the pick card, like his weapon sheet.
function drawGunIcon(g, kind, side) {
  const team = C[side];
  if (kind === 'rifle') {
    rr(g, -.08, -2, .16, 3.6, .03, C.grey); rr(g, -.12, -1, .24, 1.1, .03, team); rr(g, -.1, 1.3, .2, .6, .03, C.ink);
  } else if (kind === 'heavy') {
    rr(g, -.07, -2.3, .14, 4.2, .03, C.grey); rr(g, -.13, -1.3, .26, 1.6, .03, team); rr(g, -.12, 1.4, .24, .5, .03, C.ink);
  } else if (kind === 'pump') {
    rr(g, -.07, -2.2, .14, 2.7, .03, C.grey); rr(g, -.17, -1.75, .34, .55, .04, C.ink);
    rr(g, -.12, -.9, .24, 1.1, .03, team); rr(g, -.1, .2, .2, 1.3, .03, C.grey); rr(g, -.13, 1.45, .26, .35, .03, team);
  } else if (kind === 'minigun') {
    for (const dx of [-.3, -.1, .1, .3]) rr(g, dx - .06, -2, .12, 2, .02, C.grey);
    rr(g, -.42, -1.95, .84, .2, .03, '#a8a8a8'); rr(g, -.42, -1.1, .84, .16, .03, '#a8a8a8');
    rr(g, -.45, 0, .9, 1.2, .3, team); rr(g, .3, .2, .35, .9, .15, C.ink); rr(g, -.15, 1.05, .3, .5, .1, C.grey);
  } else drawBoomIcon(g, kind);
}

// ---- Game state ----
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
// Decided 26 Nov: three save files, like Bread (shared/files.js). Everything
// here is a player's progress (money, guns bought, best time, which missions
// are done), so it all goes in the file; there's no sound or help setting to
// keep per computer. The old one-save key becomes File 1 the first time.
const KEY = 'mission-directive';
const DEF = { best: null, money: 0, owned: {} };
let S = structuredClone(DEF);
let me = null;   // the open file's number; nothing is saved until one is picked
function useFile(n, m) {
  me = n; S = Object.assign(structuredClone(DEF), SaveFiles.load(KEY, n) || {});
  next = null; pick = { gun: 'rifle', boom: 'c4' };   // the last file's folder and guns
  SaveFiles.badge(whoBtn, n, m); whoBtn.hidden = true;
}
const save = () => { if (me) SaveFiles.save(KEY, me, S); };
// what belongs to the device, not a file: the welcome card has been shown
const DEV_KEY = KEY + '-device';
const DEV = (() => { try { return Object.assign({ seenHelp: false }, JSON.parse(localStorage.getItem(DEV_KEY)) || {}); } catch (e) { return { seenHelp: false }; } })();
const saveDev = () => { try { localStorage.setItem(DEV_KEY, JSON.stringify(DEV)); } catch (e) { /* private mode: it asks again next time */ } };
let pick = { gun: 'rifle', boom: 'c4' };
// 17 Nov, his rules: any barracks can be the target; the bunker takes the
// nuke, which that mission gives you; never the same mission 3 times running.
let next = null;
function chooseMission() {
  // the lab mission opens once the escort is done (his rule, 20 Nov)
  const recent = S.recent || [], kinds = ['barracks', 'bunker', 'hold'].concat(S.escortDone ? ['lab'] : []);
  const ok = kinds.filter(k => !(recent.length >= 2 && recent[recent.length - 1] === k && recent[recent.length - 2] === k));
  // a new kind of mission comes first, so he gets to try it
  // the escort is his one-time story mission: it comes once you've done a few, until it's done
  const kind = !S.triedHold ? 'hold' : (S.count || 0) >= TUNE.escortAfter && !S.escortDone ? 'escort' : S.escortDone && !S.triedLab ? 'lab' : ok[Math.floor(Math.random() * ok.length)];
  let target = BUILDINGS.findIndex(b => b.kind === 'bunker');
  if (kind === 'hold') target = -1;
  if (kind === 'lab') target = BUILDINGS.findIndex(b => b.kind === 'lab');
  if (kind === 'barracks') {
    const all = BUILDINGS.map((b, i) => b.kind === 'barracks' ? i : -1).filter(i => i >= 0 && i !== S.lastTarget);
    target = all[Math.floor(Math.random() * all.length)];
  }
  next = { kind, target };
}
const owns = k => !STATS.guns.NA[k].cost || !!(S.owned && S.owned[k]);
let G = null;   // the mission in play
let phase = 'title';
let cam = { x: 28, y: 18 }, shake = 0;

function newMission() {
  if (!owns(pick.gun)) pick.gun = 'rifle';
  if (!next) chooseMission();
  const side = 'NA', foe = 'DE';
  const mk = (o, s) => {
    const kind = o.heavy ? STATS.juggernaut[s] : STATS.troop[s], gun = STATS.guns[s][o.gun || 'rifle'];
    return { x: o.x, y: o.y, a: o.face ?? Math.PI / 2, side: s, heavy: !!o.heavy, group: o.group, hp: kind.hp, max: kind.hp, hitT: 0, speed: kind.speed, detect: kind.detect,
      gun, ammo: gun.mag, cool: 0, reload: 0, state: 'patrol', path: o.path, order: o.order, pi: 1, home: { x: o.x, y: o.y }, face: o.face ?? Math.PI / 2, downT: 0 };
  };
  G = {
    side, foe, t: 0,
    // beside the copter, not under its nose or rotor
    player: Object.assign(mk({ x: LZ.x + 1.8, y: LZ.y + 1 }, side), { gun: STATS.guns[side][pick.gun], ammo: STATS.guns[side][pick.gun].mag, a: 0 }),
    guards: (() => {
      // the hold mission: the base doesn't stand guard, it attacks in waves (stepWaves)
      if (next.kind === 'hold') return [];
      const gs = spawnGroups().map(o => mk(o, foe));
      gs.forEach(giveCharacter);
      for (const g of gs) g.pace = Math.min(...gs.filter(m => m.group === g.group).map(m => m.speed));
      // trench guns: they turn and shoot but never walk
      for (const n of NESTS) gs.push(Object.assign(mk({ x: n.x, y: n.y, face: Math.PI / 2, gun: 'minigun' }, foe), { nest: true, hp: TUNE.nestHp, speed: 0, pace: 0 }));
      return gs;
    })(),
    // 19 Nov, his hold-the-trench idea: our soldiers are trapped in the trench,
    // standing where the trench groups stand on the other missions, and the
    // two trench guns are ours. They stay put and shoot what they can see.
    allies: (() => {
      // the escort: the general (a gold helmet, `drawGeneral`) and his squad, around you at the pad
      if (next.kind === 'escort') {
        const as = [Object.assign(mk({ x: LZ.x + 1, y: LZ.y + 2 }, side), { ally: true, general: true, hp: TUNE.generalHp, max: TUNE.generalHp })];
        for (let i = 0; i < TUNE.escortSquad; i++) as.push(Object.assign(mk({ x: LZ.x - 1 + i * .9, y: LZ.y + 3.2, gun: i === 2 ? 'heavy' : 'rifle' }, side), { ally: true }));
        return as;
      }
      if (next.kind !== 'hold') return [];
      const as = spawnGroups().filter(o => o.y < TRENCH.bottom + 1).map(o => Object.assign(mk(Object.assign({}, o, { path: null, face: Math.PI / 2 }), side), { ally: true }));
      for (const n of NESTS) as.push(Object.assign(mk({ x: n.x, y: n.y, face: Math.PI / 2, gun: 'minigun' }, side), { ally: true, nest: true, hp: TUNE.nestHp, speed: 0 }));
      return as;
    })(),
    hold: TUNE.holdTime, wave: TUNE.firstWave, waves: 0, retreat: false, held: false, saved: 0,
    drops: [],
    buildings: BUILDINGS.map((b, i) => Object.assign({}, b, { side: 'DE', hp: b.kind === 'lab' ? TUNE.labHp : STATS[b.kind].hp, target: i === next.target })),
    mission: next, nuke: next.kind === 'bunker' ? 1 : 0, hack: null, extras: 0,
    barrels: BARRELS.map(([x, y]) => ({ x, y, hp: TUNE.barrelHp, barrel: true })),
    booms: [], fx: [], tracers: [],
    left: TUNE.carry, down: 0, hit: 0, outside: true,
    copter: { x: -14, y: 13, a: 0, alt: 1, rotor: 0, mode: 'in', wait: 0, back: 0, cool: 0 },
    targetDown: false, lostWhy: null,
  };
  // on the lab mission the lab is circled on the folder map, but it isn't something to blow up
  G.target = next.kind === 'lab' ? null : G.buildings.find(b => b.target) || null;
  // the cases wait in a row along the lab's south wall (`CASE_AT`)
  G.cases = next.kind === 'lab' ? CASE_AT.slice(0, TUNE.cases).map(([x, y], i) => ({ x, y, home: { x, y }, kind: i % 2 ? 'tools' : 'supplies', state: 'there' })) : [];
  G.stowed = 0; G.check = TUNE.checkEvery;
  if (next.kind === 'hold') G.alarm = { x: 0, y: 0, t: 99 };   // the whole base already knows
  G.copter.a = Math.atan2(LZ.y - G.copter.y, LZ.x - G.copter.x);
}

// the lab's cases, along its south wall between the wall and the road
const CASE_AT = [[10, 23.6], [12.6, 23.6], [15.2, 23.6], [8, 23.6], [17, 23.6]];

// ---- Input ----
const keys = new Set();
// The controls standard (#68, 22 Dec): A is the gentle button, B the forceful
// one, X the one special. Here A is Use (Space, with E and Enter still
// working), B is Fire (X, held) and the special is the explosive (C). Until
// then Space fired and Use did two jobs: whatever was in reach, or else it
// dropped the explosive, so a press meant for a dropped gun a step too far
// away threw a C4 instead. Reload is still R and Retreat Q.
addEventListener('keydown', e => {
  // on a card, E (Use in play) presses the card's main button too
  if (!cover.hidden) {
    if (e.key.toLowerCase() === 'e' && !e.repeat) { const b = card.querySelector('.row .btn:last-child'); if (b && !b.disabled) b.click(); }
    // Escape on Pick a file goes back to the title screen (a controller's B
    // is Escape through RDG.pad); no other card here answers Escape yet
    if (e.key === 'Escape' && !e.repeat) { const b = document.getElementById('toTitle'); if (b) b.click(); }
    return;
  }
  if (RDG.menuOpen()) return;
  const k = e.key.toLowerCase();
  // the ? help stops the game; Escape or H puts it away
  if (!helpEl.hidden) { if ((k === 'escape' || k === 'h') && !e.repeat) toggleHelp(false); return; }
  if (k === 'h' && !e.repeat && !helpBtn.hidden) { toggleHelp(true); return; }
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  keys.add(k);
  if ((k === ' ' || k === 'e' || k === 'enter') && !e.repeat) use();
  if (k === 'c' && !e.repeat) throwBoom();
  if (k === 'r') reload(G && G.player);
  if (k === 'q' && !e.repeat) askRetreat();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); });
const stick = RDG.stick('#stick', '#knob', { reach: .5, travel: 1 });
// a game controller, on the standard: A Use, B Fire, X the explosive, Start
// the Menu; the shoulder buttons reload and the triggers ask to retreat
// (X and Y did those until 22 Dec; no game has a fourth action button)
RDG.pad({ standard: true, l: 'r', r: 'r', zl: 'q', zr: 'q', stick });
// The round touch buttons are the kit's: they press Space, X and C, and a
// held one holds its key, which is how Fire keeps firing. Until 22 Dec they
// were two of this game's own, Use and a big Fire.
const BTNS = RDG.buttons({ host: '#acts' });
let shownBtns = '';
function showBtns() {
  const play = phase === 'play' && G && G.kind !== 'hq';
  const a = useNow() ? t('use') : '', b = play && !G.player.carry ? t('fire') : '', x = play && canThrow() ? t(pick.boom) : '';
  const k = a + '|' + b + '|' + x;
  if (k !== shownBtns) { shownBtns = k; BTNS.label('a', a); BTNS.label('b', b); BTNS.label('x', x); }
}
// Let go of the stick and the keys, so a finger still down when a card opens
// (you went down mid-fight) can't keep hold of them under the card.
function letGo() { stick.letGo(); keys.clear(); }
document.getElementById('bRetreat').addEventListener('click', askRetreat);

// ---- Play ----
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rectDist = (b, p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));
function tryMove(u, mx, my) {
  let moved = false;
  if (!blocked(u.x + mx, u.y, .32)) { u.x += mx; moved = moved || mx !== 0; }
  if (!blocked(u.x, u.y + my, .32)) { u.y += my; moved = moved || my !== 0; }
  return moved;
}
function moveToward(u, tg, speed, dt) {
  const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy);
  if (d < .1) return true;
  const s = Math.min(d, speed * dt), nx = dx / d, ny = dy / d;
  u.a = Math.atan2(ny, nx);
  if (!tryMove(u, nx * s, ny * s)) {
    // stuck on a corner: step sideways for a moment
    u.side2 = u.side2 || 1;
    if (!tryMove(u, -ny * s * u.side2, nx * s * u.side2)) u.side2 *= -1;
  }
  return false;
}
// Walking around hills and buildings: a step-count map out from the target's
// tile, and the guard steps to whichever next tile is fewer steps away.
// One map per target tile, kept while it's in use (many guards chasing
// different spots would otherwise rebuild it every frame).
const flows = new Map();
function flowTo(tx, ty) {
  const W = L.w, H = L.h, key = (L === HQL ? 'hq' : 'm') + ':' + (ty * W + tx), at = ty * W + tx;
  if (flows.has(key)) return flows.get(key);
  if (flows.size > 24) flows.clear();
  const d = new Int32Array(W * H).fill(-1), q = [at];
  d[at] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || d[n] >= 0 || L.solid[n] > 0) continue;
      d[n] = d[c] + 1; q.push(n);
    }
  }
  flows.set(key, d);
  return d;
}
function chase(u, to, speed, dt) {
  const W = L.w, d = flowTo(Math.floor(to.x), Math.floor(to.y));
  const ux = Math.floor(u.x), uy = Math.floor(u.y), here = d[uy * W + ux];
  if (here <= 1) return moveToward(u, to, speed, dt);
  let best = here, bx = 0, by = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = ux + dx, ny = uy + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= L.h) continue;
    // a diagonal step only when both side tiles are open, so no corner-cutting
    if (dx && dy && (L.solid[uy * W + nx] > 0 || L.solid[ny * W + ux] > 0)) continue;
    const v = d[ny * W + nx];
    if (v >= 0 && v < best) { best = v; bx = nx; by = ny; }
  }
  if (best === here) return moveToward(u, to, speed, dt);
  moveToward(u, { x: bx + .5, y: by + .5 }, speed, dt);
  return false;
}
function reload(u) { if (u && !u.reload && u.ammo < u.gun.mag && u.hp > 0) u.reload = TUNE.reload; }
function shoot(u, dt, foes) {
  u.cool -= dt;
  if (u.reload > 0) { u.reload -= dt; if (u.reload <= 0) { u.reload = 0; u.ammo = u.gun.mag; } return; }
  if (u.ammo <= 0) { reload(u); return; }
  if (u.cool > 0) return;
  // aim at the nearest foe in range you can see; otherwise shoot straight ahead
  let tg = null, best = 1e9;
  for (const f of foes) if (f.hp > 0 && !f.gone && f.state !== 'surrender') { const d = dist(u, f); if (d <= u.gun.range && d < best && los(u, f)) { best = d; tg = f; } }
  if (!tg && u === G.player && G.barrels) for (const f of G.barrels) if (f.hp > 0) { const d = dist(u, f); if (d <= u.gun.range && d < best && los(u, f)) { best = d; tg = f; } }
  u.cool = 1 / u.gun.rate * ((u.fear || 0) >= TUNE.scared ? 1.6 : 1); u.ammo--;
  const dmg = u.gun.dmg * (u === G.player ? TUNE.youDamage : 1);
  if (u.gun.pellets > 1) {
    // a shotgun: pellets fan out from where it aims; each hits the nearest foe close to its line
    const aim = tg ? Math.atan2(tg.y - u.y, tg.x - u.x) : u.a, sp = u.gun.spread * Math.PI / 180;
    u.a = aim;
    for (let i = 0; i < u.gun.pellets; i++) {
      const a = aim + (u.gun.pellets === 1 ? 0 : (i / (u.gun.pellets - 1) - .5) * 2 * sp);
      let hit = null, hd = 1e9;
      for (const f of foes) if (f.hp > 0 && !f.gone && f.state !== 'surrender') {
        const d = dist(u, f), off = Math.abs(((Math.atan2(f.y - u.y, f.x - u.x) - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
        if (d <= u.gun.range && d < hd && Math.sin(off) * d < .45 && Math.cos(off) > 0 && los(u, f)) { hd = d; hit = f; }
      }
      const e = hit ? hit : rayEnd(u.x, u.y, a, u.gun.range);
      G.tracers.push({ x1: u.x, y1: u.y, x2: e.x, y2: e.y, t: .07 });
      if (hit) hurt(hit, dmg, 'shot', u);
    }
    return;
  }
  if (tg) {
    u.a = Math.atan2(tg.y - u.y, tg.x - u.x);
    G.tracers.push({ x1: u.x, y1: u.y, x2: tg.x, y2: tg.y, t: .07 });
    hurt(tg, dmg, 'shot', u);
  } else {
    const e = rayEnd(u.x, u.y, u.a, u.gun.range);
    G.tracers.push({ x1: u.x, y1: u.y, x2: e.x, y2: e.y, t: .07 });
  }
}
const inTrench = u => u.y >= TRENCH.top && u.y < TRENCH.bottom + 1;
function hurt(u, dmg, why, from) {
  if (u.hp <= 0) return;
  if (from && G.mission && G.mission.kind === 'hold' && inTrench(u) && !inTrench(from)) dmg *= TUNE.cover;
  if (u.heli) {
    u.hp -= dmg; u.flash = .12;
    if (u.hp <= 0) { u.hp = 0; G.down++; G.extras += TUNE.bonus; G.fx.push({ x: u.x, y: u.y, r: 3, t: 0 }); G.fx.push({ x: u.x, y: u.y - 1, r: 0, t: 0, word: t('heliDown') }); shake = .6; }
    return;
  }
  if (u.barrel) {
    u.hp -= dmg;
    if (u.hp <= 0) { u.hp = 0; blast({ x: u.x, y: u.y, kind: 'barrel', dmg: TUNE.barrelBlast.dmg, splash: TUNE.barrelBlast.splash }); if (!G.barrelsDone && G.barrels.every(b => b.hp <= 0)) { G.barrelsDone = true; G.extras += TUNE.bonus; } }
    return;
  }
  u.hp -= dmg; u.flash = .12; u.hitT = 0;
  if (u.ally) { if (u.hp <= 0) u.hp = 0; return; }
  if (u === G.player) {
    if (u.hp <= 0) { u.hp = 0; lose(why === 'shot' ? 'shot' : why); }
  } else {
    if (u.state !== 'alert' && u.state !== 'flee' && u.state !== 'surrender') { u.state = 'alert'; u.react = TUNE.react; }
    u.lastSeen = { x: G.player.x, y: G.player.y }; u.lost = 0;
    if (u.hp <= 0) {
      u.hp = 0; G.down++; u.bubble = null;
      if (!u.nest && !u.gave) G.drops.push({ x: u.x, y: u.y, gun: u.gun, a: u.a + .8 });
      // his group notices: one says so, and the nervous ones may run
      const mates = G.guards.filter(m => m.group === u.group && m !== u && m.hp > 0 && m.state !== 'surrender');
      if (mates.length) say(pickOne(mates), 'down');
      for (const m of G.guards) if (m !== u && m.hp > 0 && dist(m, u) < 8) scare(m, TUNE.fearFriend * (m.group === u.group ? 1.3 : 1));
      for (const m of mates) if (m.trait === 'nervous' && Math.random() < .5) flee(m);
      return;
    }
    if (u.state === 'surrender') return;
    if (u.max) scare(u, TUNE.fearHit * dmg / u.max);
    if (u.hurtT == null && u.state !== 'flee') u.hurtT = 0; // the count to the alarm starts
    say(u, 'hit');
    // under half his HP an enemy may give up, or run (heavies and guns never do)
    if (!u.heavy && !u.nest && u.max && u.hp < u.max / 2 && !u.shaken) {
      u.shaken = true;
      if (Math.random() < TUNE.surrender * (u.trait === 'nervous' ? 2 : 1)) surrender(u);
      else if (u.trait === 'nervous' || Math.random() < .25) flee(u);
    }
  }
}
// A word bubble over an enemy. Each one waits a few seconds between lines,
// and only a few talk at once so the screen doesn't fill up.
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function say(u, kind, force) {
  if (!u || u.hp <= 0 || (!force && (u.sayCool > 0 || G.guards.filter(m => m.bubble).length >= 3))) return;
  u.bubble = { text: pickOne(SAY[kind]), t: 2.4 };
  u.sayCool = 4 + Math.random() * 3;
}
// Fear (his ask, 20 Nov): how scared an enemy is. Heavies hardly scare,
// nervous ones scare easily. Over TUNE.panic he runs or gives up, once.
function scare(g, n) {
  if (g.hp <= 0 || g.nest || g.state === 'surrender') return;
  g.fear = Math.min(1, (g.fear || 0) + n * (g.heavy ? .4 : g.trait === 'nervous' ? 1.5 : g.trait === 'hothead' ? .7 : 1));
}
function baseFear() {
  const all = G.guards.filter(m => !m.nest).length;
  return all ? TUNE.fearBase * G.down / all : 0;
}
// somewhere away from you to run to: the start point (his red pen marks, or
// where the waves come in) farthest from you
function fleeFrom(g) {
  const p = G.player, spots = GROUPS.map(o => [o.x, o.y]).concat(WAVE_FROM);
  let best = null, bd = -1;
  for (const [x, y] of spots) { const d = Math.hypot(x - p.x, y - p.y); if (d > bd) { bd = d; best = { x, y }; } }
  return best;
}
function flee(g) {
  if (g.state === 'flee' || g.state === 'surrender' || g.nest) return;
  g.state = 'flee'; g.fleeT = TUNE.fleeFor * (.75 + Math.random() * .5); g.fleeTo = fleeFrom(g);
  g.hurtT = null;   // too busy running to sound the alarm
  say(g, 'flee', true);
}
function deliver(g) {
  g.gone = true; g.delivered = true; g.bubble = null;
  G.prisoners = (G.prisoners || 0) + 1;
  G.extras += TUNE.prisonerPay;
  // his rule: you get his weapon. A gun you'd have to buy is yours to keep.
  const k = gunOf(g.gave || g.gun).kind;
  if (STATS.guns.NA[k] && STATS.guns.NA[k].cost && !owns(k) && !(G.newGuns || []).includes(k)) G.newGuns = (G.newGuns || []).concat(k);
}
const nearPrisoner = p => G.guards.find(g => g.state === 'surrender' && !g.prisoner && g.hp > 0 && !g.gone && dist(g, p) < 1.4);
function surrender(g) {
  g.state = 'surrender'; g.hurtT = null; g.sees = false;
  G.drops.push({ x: g.x + .4, y: g.y + .3, gun: g.gun, a: g.a + .8 });
  g.gave = g.gun;
  say(g, 'give', true);
}
function stepGuard(g, dt) {
  if (g.hp <= 0) { g.downT += dt; if (g.downT > 1.6 && !g.nest) g.gone = true; return; }
  if (g.flash) g.flash = Math.max(0, g.flash - dt);
  if (g.bubble) { g.bubble.t -= dt; if (g.bubble.t <= 0) g.bubble = null; }
  if (g.sayCool > 0) g.sayCool -= dt;
  if (g.gone) return;
  // given up: hands up, waits; once you take him he follows you to the copter
  if (g.state === 'surrender') {
    g.sees = false;
    if (g.prisoner && phase === 'play') {
      const p = G.player;
      if (copterReady() && dist(g, LZ) < 2.8) { deliver(g); return; }
      if (!p.gone && dist(g, p) > 1.3) chase(g, p, Math.max(g.speed, STATS.troop.NA.speed), dt);
    }
    return;
  }
  // running away: off to the far side, then back into the fight
  if (g.state === 'flee') {
    g.sees = false; g.fleeT -= dt;
    if (g.fleeT <= 0 || dist(g, g.fleeTo) < 1) { g.state = 'alert'; g.react = TUNE.react; g.lastSeen = { x: G.player.x, y: G.player.y }; g.lost = 0; say(g, 'back'); }
    else { chase(g, g.fleeTo, g.speed * 1.1, dt); return; }
  }
  if (!g.nest) {
    const floor = baseFear();
    g.fear = Math.max(floor, (g.fear || 0) - TUNE.fearFade * dt);
    if (g.fear >= TUNE.scared && Math.random() < dt / 5) say(g, 'scared');
    if (g.fear >= TUNE.panic && !g.panicked && !g.heavy) {
      g.panicked = true;
      if (Math.random() < .4) { surrender(g); return; }
      flee(g); g.fleeT *= 1.5; return;
    }
  }
  // a guard sees inside its yellow cone (or right next to it), not behind it
  const canSee = u => {
    if (phase !== 'play' || u.hp <= 0 || u.gone) return false;
    const d = dist(g, u), off = Math.abs(((Math.atan2(u.y - g.y, u.x - g.x) - g.a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    return d <= g.detect && (d <= TUNE.close || off <= TUNE.sight * Math.PI / 180) && los(g, u);
  };
  // who it's after: you, or on the hold mission the nearest of our soldiers it can see
  let p = G.player, sees = canSee(p), d = dist(g, p);
  for (const a of G.allies) if (canSee(a) && (!sees || dist(g, a) < d)) { p = a; sees = true; d = dist(g, a); }
  g.sees = sees;   // the landed copter covers you (and our soldiers) from guards who can see you
  if (sees && g.state !== 'alert') say(g, p === G.player && G.player.carry ? 'thief' : g.trait === 'hothead' ? 'hot' : 'spot', true);
  // spotted with a case in your hands, it's the alarm straight away (his rule)
  if (sees && p === G.player && G.player.carry && !G.alarm && phase === 'play') soundAlarm(g);
  // 20 Nov, his ask that they react: a guard hears you close behind him,
  // says so, and turns round (then his cone sees you if you stay)
  const me = G.player;
  if (!sees && g.state !== 'alert' && phase === 'play' && !me.gone && me.hp > 0 && dist(g, me) < TUNE.hear && los(g, me)) {
    if (!g.heard) { g.heard = true; say(g, 'huh', true); }
    const want = Math.atan2(me.y - g.y, me.x - g.x), da = ((want - g.a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    g.a += Math.sign(da) * Math.min(Math.abs(da), 2.2 * dt);
    g.look = 0; g.face = g.a;
    return;
  } else if (g.heard && dist(g, me) > TUNE.hear + 2) g.heard = false;
  if (sees) {
    // a group goes on alert together
    for (const m of G.guards) if (m.hp > 0 && (m === g || (m.group === g.group && m.group != null))) {
      if (m.state !== 'alert') { m.state = 'alert'; m.react = TUNE.react; }
      m.lastSeen = { x: p.x, y: p.y }; m.lost = 0;
    }
  }
  else if (g.state === 'alert') { g.lost += dt; if (g.lost > TUNE.forget) g.state = 'patrol'; }
  if (g.hurtT != null && !G.alarm && phase === 'play') { g.hurtT += dt; if (g.hurtT >= STATS.alarm.after) soundAlarm(g); }
  // after the alarm, everyone knows where you are and keeps coming
  if (G.alarm && phase === 'play') {
    g.state = 'alert'; g.lost = 0;
    let to = G.player.gone ? null : G.player;
    for (const a of G.allies) if (a.hp > 0 && !a.gone && (!to || dist(g, a) < dist(g, to))) to = a;
    if (to) g.lastSeen = { x: to.x, y: to.y };
  }
  if (g.reload > 0) { g.reload -= dt; if (g.reload <= 0) { g.reload = 0; g.ammo = g.gun.mag; } }
  if (g.state === 'alert') {
    if (sees && d <= g.gun.range) {
      g.a = Math.atan2(p.y - g.y, p.x - g.x);
      g.react -= dt;
      if (g.react <= 0) shoot(g, dt, [p]);
      // a hothead doesn't stand back at the edge of his range, he comes at you
      if (g.trait === 'hothead' && d > 2.5) { chase(g, p, g.speed * .6, dt); g.a = Math.atan2(p.y - g.y, p.x - g.x); }
    } else chase(g, sees ? p : g.lastSeen, g.speed * (G.alarm && !sees ? TUNE.alarmPace : 1), dt);
  } else if (g.path) {
    // Decided 18 Nov: a patrol walks in single file behind its leader. Each
    // one used to walk its own copy of the path moved sideways, and on a long
    // path through the base those copies ran into hills and the group split
    // up and got stuck. The leader walks round hills to each point (chase).
    let ahead = null;
    for (const m of G.guards) if (m.group === g.group && m.hp > 0 && m.order < g.order && (!ahead || m.order > ahead.order)) ahead = m;
    const pace = (g.pace || g.speed) * TUNE.patrol;
    if (ahead && ahead.state !== 'alert') {
      if (dist(g, ahead) > GAP * 1.1) moveToward(g, ahead, pace * 1.15, dt); else g.a = ahead.a;
      g.pi = ahead.pi;
    } else {
      const [px, py] = g.path[g.pi];
      if (dist(g, { x: px, y: py }) < .6 || chase(g, { x: px, y: py }, pace, dt) === true) g.pi = (g.pi + 1) % g.path.length;
    }
  } else if (dist(g, g.home) > .3) moveToward(g, g.home, g.speed * TUNE.patrol, dt);
  else {
    // standing guard: looks slowly left and right, and gets bored
    g.chat = (g.chat ?? TUNE.chat[0]) - dt;
    if (g.chat <= 0) { g.chat = TUNE.chat[0] + Math.random() * (TUNE.chat[1] - TUNE.chat[0]); if (phase === 'play') say(g, 'idle'); }
    g.look = (g.look || 0) + dt;
    g.a = g.face + Math.sin(g.look / TUNE.lookTime * 2 * Math.PI) * TUNE.lookAround;
  }
}
// Our soldiers on the hold mission. They hold their spot in the trench and
// shoot the nearest enemy they can see; after the retreat order (or once the
// time is up) they run to the copter, shooting on the way, and get in.
function stepAlly(a, dt) {
  if (a.hp <= 0) { a.downT += dt; if (a.downT > 1.6 && !a.nest) a.gone = true; return; }
  if (a.gone) return;
  if (a.flash) a.flash = Math.max(0, a.flash - dt);
  if (a.reload > 0) { a.reload -= dt; if (a.reload <= 0) { a.reload = 0; a.ammo = a.gun.mag; } }
  let tg = null, best = a.gun.range;
  for (const g of G.guards) if (g.hp > 0 && !g.gone && g.state !== 'surrender') { const d = dist(a, g); if (d <= best && los(a, g)) { best = d; tg = g; } }
  if (tg) shoot(a, dt, [tg]); else a.cool -= dt;
  // they stay behind the sandbags until the copter is nearly down: running out
  // to the pad while it was still away lost soldiers on the way
  if (G.retreat && !a.nest && (copterReady() || G.copter.mode === 'coming')) {
    if (copterReady() && dist(a, LZ) < 1.6) { a.gone = true; a.aboard = true; if (a.general) G.generalOut = true; else G.saved++; return; }
    chase(a, LZ, a.speed, dt);
  } else if (G.mission.kind === 'escort') {
    // the general follows you, his soldiers follow him; he plants the flag at the bunker
    const gen = G.allies.find(m => m.general), lead = a.general || !gen || gen.hp <= 0 ? G.player : gen;
    const bk = BUILDINGS.find(b => b.kind === 'bunker');
    if (a.general && !G.flag && rectDist(bk, a) < 2.6) { plantFlag(a); return; }   // 2.6: he walks a step behind you
    const gapTo = a.general ? 1.4 : 1.2 + (G.allies.indexOf(a) % 3) * .5;
    if (dist(a, lead) > gapTo) chase(a, lead, a.speed * (dist(a, lead) > 4 ? 1.15 : 1), dt);
  } else if (!tg && dist(a, a.home) > .3) moveToward(a, a.home, a.speed, dt);
  else if (!tg) a.a = a.face;
}
// The enemy waves: a group walks in from the south or the sides every
// TUNE.waveEvery seconds, a little bigger every third wave, with a heavy in
// the middle of every other wave from the fourth on. (20 Nov: he found the
// first waves easy; they were 2 to 4 every 30 seconds, heavies from the sixth.) They head for the nearest of us (the alarm).
const WAVE_FROM = [[31, 33], [44, 35.4], [52, 27], [1.5, 25]];
function stepWaves(dt) {
  G.wave -= dt;
  if (G.wave > 0 || G.retreat) return;
  G.wave = TUNE.waveEvery;
  const [sx, sy] = WAVE_FROM[G.waves % WAVE_FROM.length], n = Math.min(6, 3 + Math.floor(G.waves / 3)), gi = 100 + G.waves;
  for (let i = 0; i < n; i++) {
    const heavy = G.waves >= 3 && G.waves % 2 === 1 && i === Math.floor(n / 2), kind = heavy ? STATS.juggernaut.DE : STATS.troop.DE;
    const gun = STATS.guns.DE[heavy ? (G.waves % 4 === 1 ? 'pump' : 'minigun') : i === 3 ? 'heavy' : 'rifle'];
    let x = sx + (i - (n - 1) / 2) * GAP, y = sy;
    if (isSolid(x, y)) { x = sx; y = sy; }
    G.guards.push(giveCharacter({ x, y, a: -Math.PI / 2, side: 'DE', heavy, group: gi, hp: kind.hp, max: kind.hp, hitT: 0, speed: kind.speed, detect: kind.detect, pace: STATS.troop.DE.speed,
      gun, ammo: gun.mag, cool: 0, reload: 0, state: 'alert', react: TUNE.react, lost: 0, lastSeen: { x: sx, y: sy }, home: { x, y }, face: -Math.PI / 2, downT: 0 }));
  }
  G.waves++;
}
// a group of n DE soldiers walking in from (sx, sy), already on alert
function spawnGroupAt([sx, sy], n, gi, heavyMid) {
  for (let i = 0; i < n; i++) {
    const heavy = heavyMid && i === Math.floor(n / 2), kind = heavy ? STATS.juggernaut.DE : STATS.troop.DE;
    const gun = STATS.guns.DE[heavy ? 'minigun' : i === 3 ? 'heavy' : 'rifle'];
    let x = sx + (i - (n - 1) / 2) * GAP, y = sy;
    if (isSolid(x, y)) { x = sx; y = sy; }
    G.guards.push(giveCharacter({ x, y, a: -Math.PI / 2, side: 'DE', heavy, group: gi, hp: kind.hp, max: kind.hp, hitT: 0, speed: kind.speed, detect: kind.detect, pace: STATS.troop.DE.speed,
      gun, ammo: gun.mag, cool: 0, reload: 0, state: 'alert', react: TUNE.react, lost: 0, lastSeen: { x: sx, y: sy }, home: { x, y }, face: -Math.PI / 2, downT: 0 }));
  }
}
// the retreat order, or the time running out: the copter comes for everyone
function callRetreat(held) {
  if (G.retreat) return;
  G.retreat = true; G.held = held;
  talk(t(held ? 'pilotHeld' : 'pilotRetreat'));
  hud();
}
function askRetreat() {
  if (phase !== 'play' || !G || G.mission.kind !== 'hold' || G.retreat) return;
  showCard(`<h2 id="cardTitle">${t('retreatTitle')}</h2><p>${t('retreatText')}</p><div class="row">${btn('stay', t('keepHolding'), true)}${btn('go', t('retreat'))}</div>`);
  on('stay', hideCard); on('go', () => { hideCard(); callRetreat(false); });
}
// his escort mission: the general plants the blue star flag on the bunker,
// the base goes on alarm, and his 45 seconds start
function plantFlag(gen) {
  const bk = BUILDINGS.find(b => b.kind === 'bunker');
  G.flag = { x: Math.max(bk.x, Math.min(bk.x + bk.w, gen.x)), y: Math.max(bk.y, Math.min(bk.y + bk.h, gen.y)), t: STATS.flag.timer };
  G.retreat = true;
  if (!G.alarm) soundAlarm(gen);
  talk(t('pilotFlag', { s: STATS.flag.timer }));
}
const soldiersLeft = () => G.allies.filter(a => !a.nest && a.hp > 0 && !a.aboard).length;
// The ally pilot, from his drawing: grey helmet, blue oval and yellow star, a
// light blue visor, and a face.
let talkTimer = 0;
function talk(text) {
  const el = document.getElementById('talk'), c = document.getElementById('talkFace'), g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96); g.setTransform(40, 0, 0, 40, 48, 52);
  ell(g, 0, .25, .78, .72, '#f0c49a', .05);              // face
  ell(g, 0, -.25, .95, .62, C.grey, .05);                // helmet
  ell(g, 0, -.45, .55, .3, C.NA, .04); star(g, 0, -.45, .22);
  rr(g, -.55, -.02, 1.1, .3, .15, '#8fd0f5', .04);       // visor
  g.strokeStyle = C.ink; g.lineWidth = .06; g.beginPath(); g.arc(0, .55, .25, .2, Math.PI - .2); g.stroke();
  document.getElementById('talkText').textContent = text;
  el.hidden = false;
  clearTimeout(talkTimer); talkTimer = setTimeout(() => { el.hidden = true; }, 5000);
}
function soundAlarm(g) {
  G.alarm = { x: g.x, y: g.y, t: 0 };
  labResponse();
  shake = Math.max(shake, .3);
  hud();
}
// what Use would do where the soldier stands, or null: the word drawn over
// him and whether the A button is there both come from this
function useNow() {
  const p = G && G.player;
  if (!p || !cover.hidden) return null;
  if (phase === 'hq') { const n = nearHq(p); return n && !(n === 'copter' && !G.folder) ? { n } : null; }
  if (phase !== 'play' || G.kind === 'hq') return null;
  // carrying a case, Use only loads it at the copter or puts it down
  if (p.carry) return copterReady() && dist(p, LZ) < 2.6 ? { n: 'stow' } : { n: 'drop' };
  const cs = nearCase(p); if (cs) return { n: 'case', cs };
  const pr = nearPrisoner(p); if (pr) return { n: 'prisoner', pr };
  const dr = nearDrop(p); if (dr) return { n: 'gun', dr };
  const th = nearThing(p); if (th) return { n: th === 'plant' ? 'plant' : 'hack', th };
  if ((G.targetDown || G.nukeSet || G.retreat || G.stowed > 0) && copterReady() && dist(p, LZ) < 2.6) return { n: 'copter' };
  return null;
}
function use() {
  const u = useNow(), p = G && G.player;
  if (!u) return;
  if (phase === 'hq') { if (u.n === 'desk') folderCard(); else if (u.n === 'rack') wallCard(); else leaveHq(); return; }
  if (u.n === 'case') { u.cs.state = 'carried'; p.carry = u.cs; return; }
  if (u.n === 'drop') { const c = p.carry; c.state = 'down'; c.x = p.x; c.y = p.y + .2; p.carry = null; return; }
  if (u.n === 'stow') { stow(); return; }
  if (u.n === 'prisoner') { u.pr.prisoner = true; say(u.pr, 'follow', true); return; }
  if (u.n === 'gun') return takeGun(u.dr);
  if (u.n === 'plant') {
    const b = STATS.boom.nuke; G.nuke = 0;
    G.booms.push({ kind: 'nuke', x: p.x, y: p.y, t: b.timer, dmg: b.dmg, splash: b.splash });
    G.nukeSet = G.booms[G.booms.length - 1];
    return;
  }
  if (u.n === 'hack') { G.hack = { b: u.th, t: 0 }; return; }
  if (G.mission.kind !== 'escort' || G.generalOut) board();
}
// the explosive, the X special: not once the target is down or the copter is called
function canThrow() { return phase === 'play' && G && G.kind !== 'hq' && cover.hidden && !(G.targetDown || G.nukeSet || G.retreat) && G.left > 0 && !G.player.carry; }
function throwBoom() {
  if (!canThrow()) return;
  const p = G.player;
  // 16 Nov, his ask: explosives are for groups of enemies too, so it lands on
  // the nearest one you can see, or a few tiles ahead
  let to = null, best = TUNE.throwAt;
  for (const g of G.guards) if (g.hp > 0 && g.state !== 'surrender') { const d = dist(p, g); if (d < best && los(p, g)) { best = d; to = { x: g.x, y: g.y }; } }
  if (!to) to = rayEnd(p.x, p.y, p.a, TUNE.throwAhead);
  const b = STATS.boom[pick.boom];
  G.left--;
  G.booms.push({ kind: pick.boom, x: to.x, y: to.y, t: b.timer, dmg: b.dmg, splash: b.splash });
}
// His lab mission (22 Dec): a case on the ground near you, one you can pick up
function nearCase(p) {
  let best = null, bd = 1.1;
  for (const c of G.cases) if (c.state === 'there' || c.state === 'down') { const k = dist(p, c); if (k < bd) { bd = k; best = c; } }
  return best;
}
function stow() {
  const c = G.player.carry; c.state = 'out'; G.player.carry = null; G.stowed++;
  if (G.stowed >= G.cases.length) G.targetDown = true;   // the copter, the board and the directions all work off this
}
const casesGone = () => G.cases.filter(c => c.state !== 'there').length;
// Once a case is gone, every TUNE.checkEvery seconds the nearest guard on his
// rounds checks the supplies. His rule: they may notice it's missing and sound
// the alert, or put it down to their own mistake; the more is gone, the likelier.
function stepSupplyCheck(dt) {
  if (G.mission.kind !== 'lab' || G.alarm || !casesGone()) return;
  G.check -= dt;
  if (G.check > 0) return;
  G.check = TUNE.checkEvery;
  let g = null;
  for (const m of G.guards) if (m.hp > 0 && !m.gone && !m.nest && m.state !== 'surrender' && m.state !== 'flee' && (!g || dist(m, CASE_HOME) < dist(g, CASE_HOME))) g = m;
  if (!g) return;
  if (Math.random() < TUNE.notice + TUNE.noticeEach * casesGone()) { say(g, 'missing', true); soundAlarm(g); }
  else say(g, 'miscount', true);
}
const CASE_HOME = { x: 12.6, y: 23.6 };
// The response to the alarm on the lab mission grows with how bad it is (his
// rule): more guards for each missing case and every few down, and past a
// point an enemy helicopter.
function labResponse() {
  if (G.mission.kind !== 'lab' || G.responded) return;
  G.responded = true;
  const gone = casesGone();
  let n = Math.min(TUNE.helpersMax, TUNE.helpers + TUNE.helpersEach * gone + Math.floor(G.down / TUNE.helpersPerDown));
  for (let w = 0; n > 0; w++) { const k = Math.min(4, n); spawnGroupAt(WAVE_FROM[w % WAVE_FROM.length], k, 200 + w, false); n -= k; }
  if (gone >= TUNE.heliAt || G.down >= TUNE.heliDown) {
    const h = STATS.copter;
    G.heli = { x: W + 8, y: 9, a: Math.PI, alt: 1, rotor: 0, hp: h.hp, max: h.hp, heli: true, cool: 0, burst: 0, on: false, side: 'DE' };
  }
}
// The enemy helicopter: his copter in DE red, circling you and firing in bursts.
// It can be shot down (his copter's 580 HP).
function stepHeli(dt) {
  const h = G.heli;
  if (!h) return;
  h.rotor += dt * 26;
  if (h.hp <= 0) { h.alt = Math.max(0, h.alt - dt * .8); h.y += dt * .5; return; }
  if (h.flash) h.flash = Math.max(0, h.flash - dt);
  const p = G.player, sp = STATS.copter.speed;
  if (p.gone) { h.a = -Math.PI / 2; h.y -= sp * dt; return; }
  const d = dist(h, p), around = Math.atan2(h.y - p.y, h.x - p.x) + .5 * dt;
  const to = d > TUNE.heliOrbit + 1 ? p : { x: p.x + Math.cos(around) * TUNE.heliOrbit, y: p.y + Math.sin(around) * TUNE.heliOrbit };
  const dd = dist(h, to); if (dd > .05) { const s = Math.min(dd, sp * dt); h.x += (to.x - h.x) / dd * s; h.y += (to.y - h.y) / dd * s; }
  h.a = Math.atan2(p.y - h.y, p.x - h.x);
  h.burst -= dt; if (h.burst <= 0) { h.on = !h.on; h.burst = TUNE.heliBurst[h.on ? 0 : 1]; }
  const gun = STATS.copter.gun;
  h.cool -= dt;
  if (h.on && h.cool <= 0 && d <= gun.range && p.hp > 0) {
    h.cool = 1 / gun.rate;
    const hit = Math.random() < TUNE.heliAim, mx = hit ? 0 : (Math.random() - .5) * 2.4, my = hit ? 0 : (Math.random() - .5) * 2.4;
    G.tracers.push({ x1: h.x, y1: h.y, x2: p.x + mx, y2: p.y + my, t: .07 });
    if (hit) hurt(p, gun.dmg, 'shot');
  }
}
// guns enemies drop when they go down; Use swaps yours for it
function nearDrop(p) {
  let best = null, bd = TUNE.pickUp;
  for (const d of G.drops) { const k = dist(p, d); if (k < bd) { bd = k; best = d; } }
  return best;
}
function takeGun(d) {
  const p = G.player;
  G.drops.splice(G.drops.indexOf(d), 1);
  G.drops.push({ x: p.x, y: p.y, gun: p.gun, a: p.a });
  p.gun = d.gun; p.ammo = d.gun.mag; p.reload = 0; p.cool = 0;
}
const copterReady = () => G.copter.mode === 'landed';
// what Use would do where you stand: plant the nuke at the bunker, or hack an artillery gun
function nearThing(p) {
  if (G.nuke && G.target.kind === 'bunker' && G.target.hp > 0 && rectDist(G.target, p) < 1.4) return 'plant';
  for (const b of G.buildings) if (b.kind === 'artillery' && b.hp > 0 && !b.hacked && rectDist(b, p) < 1.4) return b;
  return null;
}
function stepHack(dt) {
  const h = G.hack, p = G.player;
  if (!h) return;
  if (h.b.hp <= 0 || rectDist(h.b, p) > 1.8) { G.hack = null; return; }
  h.t += dt;
  if (h.t >= TUNE.hack) { h.b.hacked = true; G.extras += TUNE.bonus; G.fx.push({ x: h.b.x + h.b.w / 2, y: h.b.y, r: 0, t: 0, word: t('hacked') }); G.hack = null; }
}
function tickBooms(dt) {
  for (const k of G.booms) { k.t -= dt; if (k.t <= 0 && !k.done) { k.done = true; blast(k); } }
  G.booms = G.booms.filter(k => !k.done);
}
function blast(k) {
  const p = G.player;
  G.fx.push({ x: k.x, y: k.y, r: k.splash, t: 0, nuke: k.kind === 'nuke' });
  shake = k.kind === 'nuke' ? 1.6 : .6;
  for (const g of G.guards) if (g.hp > 0 && dist(g, k) <= k.splash) hurt(g, k.dmg, 'blast');
  for (const g of G.guards) if (g.hp > 0 && dist(g, k) <= k.splash + 5) scare(g, TUNE.fearBlast);
  for (const b of G.barrels) if (b.hp > 0 && dist(b, k) <= k.splash) hurt(b, k.dmg, 'blast');
  for (const b of G.buildings) if (b.hp > 0 && rectDist(b, k) <= k.splash) {
    // 20 Nov he made the nuke 6000, so it takes the 5000 bunker down on his numbers
    // (with his first 3500 the game took the bunker down by a special rule)
    b.hp -= k.dmg;
    if (b.hp <= 0) { b.hp = 0; if (!b.target && k.kind !== 'nuke') G.extras += TUNE.bonus; }
  }
  if (G.target && G.target.hp <= 0 && !G.targetDown) G.targetDown = true;
  if (p.hp > 0 && !p.gone && dist(p, k) <= k.splash) { G.blastSplash = k.splash; hurt(p, k.dmg, k.kind === 'nuke' ? 'nuke' : 'blast'); }
}
// 16 Nov, his rules: the copter leaves once you're out, and takes about 10
// seconds to fly back in once the target is down (or you're out of
// explosives, to bring more). Its side guns fire at enemies near it.
const outOfBooms = () => !G.targetDown && G.left <= 0 && !G.booms.length;
function stepCopter(dt) {
  const c = G.copter, sp = STATS.copter.speed, p = G.player, need = G.targetDown || G.retreat || outOfBooms();
  // the nuke mission: the copter waits the whole time, until the last seconds
  if ((G.mission.kind === 'bunker' || G.mission.kind === 'escort' || G.mission.kind === 'lab') && c.mode === 'landed') {
    if (!G.targetDown && G.left < TUNE.carry && dist(p, LZ) < 1.8) G.left = TUNE.carry;
    const clock = G.nukeSet || G.flag;
    if (clock && clock.t <= TUNE.pilotLeaves) { c.mode = 'gone'; c.a = Math.atan2(13 - LZ.y, -14 - LZ.x); talk(t('pilotLeave')); }
  } else if (c.mode === 'gone') {
    c.alt = Math.min(1, c.alt + dt * 1.2);
    if (c.alt >= 1) { c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt; }
  } else if (c.mode === 'landed') {
    if (!G.targetDown && G.left < TUNE.carry && dist(p, LZ) < 1.8) G.left = TUNE.carry;   // more explosives
    // it doesn't take off while a guard near it can see you
    if (!need && dist(p, LZ) > 1.2 && !coverTarget(c)) { c.wait -= dt; if (c.wait <= 0) { c.mode = 'leaving'; c.a = Math.atan2(13 - LZ.y, -14 - LZ.x); } }
  } else if (c.mode === 'leaving') {
    c.alt = Math.min(1, c.alt + dt * 1.2);
    if (c.alt >= 1) { c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt; }
    if (c.x < -12) { c.mode = 'away'; c.back = TUNE.copterBack; }
    if (need && c.alt < 1) { c.mode = 'coming'; }
  } else if (c.mode === 'away') {
    if (need) { c.back -= dt; if (c.back <= 0) { c.mode = 'coming'; c.x = -14; c.y = 13; c.alt = 1; talk(t('pilotBack')); } }
  } else if (c.mode === 'coming') {
    const d = dist(c, LZ);
    c.a = Math.atan2(LZ.y - c.y, LZ.x - c.x);
    if (d > .05) { const s = Math.min(d, sp * dt); c.x += (LZ.x - c.x) / d * s; c.y += (LZ.y - c.y) / d * s; c.alt = Math.min(1, d / 4); }
    else { c.alt = 0; c.mode = 'landed'; c.wait = TUNE.copterWait; }
  }
  // side guns. Decided 18 Nov, his rule after he got spawn camped at the
  // landing pad: while you're on the ground it shoots only guards who can see
  // you, out to its detect range (his 8); a guard who hasn't seen you is left
  // alone, so you can sneak away. At first that held only while it sat on the
  // pad, and its parting shots on take-off woke the guards next to the pad.
  // With you aboard (flying in or out) it shoots whoever is closest.
  if (c.mode !== 'away' && c.mode !== 'gone') {
    const gun = STATS.copter.gun;
    c.cool -= dt;
    if (c.cool <= 0) {
      let tg = null, best = gun.range;
      if (phase === 'play') tg = coverTarget(c);
      else for (const g of G.guards) if (g.hp > 0) { const d = dist(c, g); if (d < best) { best = d; tg = g; } }
      if (tg) { c.cool = 1 / gun.rate; G.tracers.push({ x1: c.x, y1: c.y, x2: tg.x, y2: tg.y, t: .07 }); hurt(tg, gun.dmg, 'shot'); }
    }
  }
}
function coverTarget(c) {
  let tg = null, best = STATS.copter.detect;
  if (phase === 'play') for (const g of G.guards) if (g.hp > 0 && g.sees) { const d = dist(c, g); if (d < best && (c.alt > .3 || los(c, g))) { best = d; tg = g; } }
  return tg;
}
function board() {
  for (const g of G.guards) if (g.prisoner && !g.gone && g.hp > 0 && dist(g, G.player) < 4) deliver(g);
  phase = 'flyout'; G.fly = 0; G.player.gone = true; G.copter.a = Math.atan2(13 - LZ.y, -14 - LZ.x);
}
function walk(p, dt) {
  let mx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0) + stick.x;
  let my = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0) + stick.y;
  const m = Math.hypot(mx, my);
  const sp = p.speed * (p.carry ? TUNE.carrySlow : 1);
  if (m > .15) { mx /= Math.max(1, m); my /= Math.max(1, m); tryMove(p, mx * sp * dt, my * sp * dt); p.a = Math.atan2(my, mx); }
}
function leaveHq() { whoBtn.hidden = true; phase = 'hqout'; G.player.gone = true; G.copter.a = 0; hud(); }
function stepHq(dt) {
  const c = G.copter;
  if (phase === 'hqout') {
    c.rotor += dt * 26; c.alt = Math.min(1, c.alt + dt * 1.2);
    if (c.alt >= 1) c.x += STATS.copter.speed * dt;
    if (c.x > HQL.w + 4) startMission();
    return;
  }
  walk(G.player, dt);
  hud();
}
function step(dt) {
  if (G.kind === 'hq') return stepHq(dt);
  G.copter.rotor += dt * (G.copter.alt > 0 || phase === 'flyin' || phase === 'flyout' ? 26 : 10);
  for (const tr of G.tracers) tr.t -= dt; G.tracers = G.tracers.filter(tr => tr.t > 0);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < (f.nuke ? 3.2 : 1.1));
  shake = Math.max(0, shake - dt);
  if (G && G.alarm) G.alarm.t += dt;
  const c = G.copter, sp = STATS.copter.speed;
  if (phase === 'flyin') {
    const d = dist(c, LZ);
    if (d > .05) { const s = Math.min(d, sp * dt); c.x += (LZ.x - c.x) / d * s; c.y += (LZ.y - c.y) / d * s; c.alt = Math.min(1, d / 4); }
    else { c.alt = 0; c.mode = 'landed'; c.wait = TUNE.copterWait; phase = 'play'; G.t = 0; showHud(true); if (G.mission.kind === 'bunker') talk(t('pilotWait')); if (G.mission.kind === 'escort') talk(t('pilotEscort')); if (G.mission.kind === 'lab') talk(t('pilotLab')); }
    return;
  }
  if (phase === 'flyout') {
    c.alt = Math.min(1, c.alt + dt * 1.2);
    if (c.alt >= 1) { c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt; }
    // the nuke still counts down while you fly away, and you see it go
    tickBooms(dt);
    if (c.x < -12 && !G.booms.length && !G.fx.some(f => f.nuke)) win();
    return;
  }
  if (phase !== 'play') return;
  G.t += dt;
  const p = G.player;
  if (p.flash) p.flash = Math.max(0, p.flash - dt);
  walk(p, dt);
  // his rule: put the case down to shoot
  if (keys.has('x') && !p.carry) shoot(p, dt, G.heli && G.heli.hp > 0 ? G.guards.concat(G.heli) : G.guards);
  else { p.cool -= dt; if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) { p.reload = 0; p.ammo = p.gun.mag; } } }
  for (const g of G.guards) stepGuard(g, dt);
  for (const a of G.allies) stepAlly(a, dt);
  if (G.flag) G.flag.t = Math.max(0, G.flag.t - dt);
  if (G.mission.kind === 'escort' && G.allies.some(a => a.general && a.hp <= 0)) { lose('general'); return; }
  if (G.mission.kind === 'hold') {
    // five minutes is a long fight on 100 HP, so here you patch up between waves
    for (const u of [p, ...G.allies]) if (u.hp > 0 && !u.nest && u.max) { u.hitT += dt; if (u.hitT > TUNE.healAfter) u.hp = Math.min(u.max, u.hp + TUNE.heal * dt); }
    stepWaves(dt);
    if (!G.retreat) { G.hold -= dt; if (G.hold <= 0) { G.hold = 0; callRetreat(true); } }
  }
  stepSupplyCheck(dt);
  stepHeli(dt);
  tickBooms(dt);
  if (phase !== 'play') return;
  stepHack(dt);
  stepCopter(dt);
  if (G.copter.mode === 'gone' && !G.booms.length) lose('left');
  if ((G.targetDown || G.nukeSet) && copterReady() && dist(p, LZ) < 1.8) board();
  // on the hold mission you get in by yourself once everyone else is aboard; Use leaves the rest
  if (G.retreat && copterReady() && dist(p, LZ) < 1.8 && !soldiersLeft()) board();
  hud();
}

// ---- Drawing ----
let S_ = 30, dpr = 1;
function resize() {
  // 16 Nov, his ask for smoother play: phones draw at 1.5x, not their full 3x
  dpr = Math.min(matchMedia('(pointer:coarse)').matches ? 1.5 : 2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  S_ = Math.sqrt(cv.width * cv.height / TUNE.view);
}
addEventListener('resize', resize);
function draw(now) {
  const cw = cv.width, ch = cv.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2c3a22'; ctx.fillRect(0, 0, cw, ch);
  // camera: the copter while flying, the soldier on foot, a slow pan on the title
  let fx = 28, fy = 18;
  if (!G) { fx = 28 + Math.sin(now / 9000) * 14; fy = 18 + Math.cos(now / 11000) * 7; }
  else if (G.kind !== 'hq' && phase === 'flyout' && G.mission && G.mission.kind === 'bunker' && (G.booms.length || G.fx.some(f => f.nuke))) { fx = G.target.x + G.target.w / 2; fy = G.target.y + G.target.h / 2; }
  else if (phase === 'flyin' || phase === 'flyout' || G.player.gone) { fx = G.copter.x; fy = G.copter.y; }
  else if (G) { fx = G.player.x; fy = G.player.y; }
  // a canvas with no size yet (hidden tab, phone turning) would make the camera
  // NaN for good, and the screen would stay blank
  if (!(S_ > 0) || !cw || !ch) return;
  if (!Number.isFinite(cam.x) || !Number.isFinite(cam.y)) { cam.x = fx; cam.y = fy; }
  const vw = cw / S_, vh = ch / S_;
  fx = vw >= L.w ? L.w / 2 : Math.max(vw / 2, Math.min(L.w - vw / 2, fx));
  fy = vh >= L.h ? L.h / 2 : Math.max(vh / 2, Math.min(L.h - vh / 2, fy));
  cam.x += (fx - cam.x) * .15; cam.y += (fy - cam.y) * .15;
  if (!G || G.fresh || Math.abs(fx - cam.x) > 20) { cam.x = fx; cam.y = fy; }
  if (G) G.fresh = false;
  const sk = shake > 0 ? (Math.random() - .5) * shake * .6 : 0;
  ctx.setTransform(S_, 0, 0, S_, cw / 2 - (cam.x + sk) * S_, ch / 2 - (cam.y + sk) * S_);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(L.ground, 0, 0, L.w, L.h);
  const g = ctx;
  const bs = G ? G.buildings : BUILDINGS;
  for (const b of bs) drawBuilding(g, b);
  if (!G) return;
  if (G.kind === 'hq') drawHq(g);
  // explosives waiting to go off, with the splash ring so you know how far to run
  for (const k of G.booms) {
    g.save(); g.translate(k.x, k.y); drawBoomIcon(g, k.kind); g.restore();
    g.setLineDash([.4, .3]); g.lineWidth = .08; g.strokeStyle = 'rgba(226,72,58,.9)';
    g.beginPath(); g.arc(k.x, k.y, k.splash, 0, 7); g.stroke(); g.setLineDash([]);
  }
  // where each guard can see: a see-through yellow cone that stops at walls
  if (phase === 'play') for (const u of G.guards) if (u.hp > 0 && !u.gone && u.state !== 'surrender' && u.state !== 'flee') {
    const h = TUNE.sight * Math.PI / 180;
    g.beginPath(); g.moveTo(u.x, u.y);
    for (let i = 0; i <= 16; i++) { const e = rayEnd(u.x, u.y, u.a - h + 2 * h * i / 16, u.detect); g.lineTo(e.x, e.y); }
    g.closePath(); g.fillStyle = u.state === 'alert' ? 'rgba(255,190,40,.28)' : 'rgba(255,230,80,.2)'; g.fill();
  }
  if (G.barrels) for (const b of G.barrels) if (b.hp > 0) drawBarrel(g, b);
  // the blue star flag the general planted on the bunker
  if (G.flag) {
    const f = G.flag, wv = Math.sin(performance.now() / 180) * .08;
    g.fillStyle = C.ink; g.fillRect(f.x - .05, f.y - 2, .1, 2.1);
    g.beginPath(); g.moveTo(f.x + .05, f.y - 2); g.lineTo(f.x + 1.5, f.y - 1.95 + wv); g.lineTo(f.x + 1.5, f.y - 1.05 + wv); g.lineTo(f.x + .05, f.y - 1.1); g.closePath();
    g.fillStyle = C.NA; g.fill(); g.strokeStyle = C.ink; g.lineWidth = .05; g.stroke();
    star(g, f.x + .78, f.y - 1.52 + wv / 2, .26);
  }
  if (G.hack) {
    const b = G.hack.b, w = 2;
    g.fillStyle = '#1a1a1a'; g.fillRect(b.x + b.w / 2 - w / 2, b.y - .7, w, .3);
    g.fillStyle = C.NA; g.fillRect(b.x + b.w / 2 - w / 2, b.y - .7, w * G.hack.t / TUNE.hack, .3);
  }
  if (G.drops) for (const d of G.drops) {
    const gi = gunOf(d.gun);
    g.save(); g.translate(d.x, d.y); g.rotate(d.a || 0); g.scale(.25, .25); drawGunIcon(g, gi.kind, gi.side); g.restore();
  }
  for (const u of G.guards) if (!u.gone) unit(g, u);
  if (G.allies) for (const u of G.allies) if (!u.gone) unit(g, u);
  if (!G.player.gone && phase !== 'flyin') unit(g, G.player);
  for (const tr of G.tracers) { g.strokeStyle = '#fff3a0'; g.lineWidth = .06; g.beginPath(); g.moveTo(tr.x1, tr.y1); g.lineTo(tr.x2, tr.y2); g.stroke(); }
  // the copter, with its shadow on the ground
  // the lab's cases: olive supplies and grey tools, and the one in your hands
  for (const cs of G.cases || []) if (cs.state === 'there' || cs.state === 'down') drawCase(g, cs.x, cs.y, cs.kind);
  if (G.player.carry && !G.player.gone) drawCase(g, G.player.x + Math.cos(G.player.a) * .45, G.player.y + Math.sin(G.player.a) * .45, G.player.carry.kind);
  // the enemy helicopter: his copter in DE red; down, it sinks and smokes
  if (G.heli) {
    const h = G.heli;
    g.save(); g.translate(h.x + .5 + h.alt * 1.2, h.y + .5 + h.alt * 1.6); g.rotate(h.a + Math.PI / 2);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, .4, .7, 2, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(h.x, h.y); g.rotate(h.a + Math.PI / 2); g.scale(1 + h.alt * .25, 1 + h.alt * .25);
    if (h.hp <= 0) g.globalAlpha = Math.max(.35, h.alt);
    drawCopter(g, h.hp > 0 ? h.rotor : .4, 'DE');
    if (h.flash) { g.globalAlpha = .5; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .8, 0, 7); g.fill(); }
    g.restore();
  }
  const c = G.copter, sc = 1 + c.alt * .25;
  g.save(); g.translate(c.x + .5 + c.alt * 1.2, c.y + .5 + c.alt * 1.6); g.rotate(c.a + Math.PI / 2); g.scale(sc, sc);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, .4, .7, 2, 0, 0, 7); g.fill(); g.restore();
  g.save(); g.translate(c.x, c.y); g.rotate(c.a + Math.PI / 2); g.scale(sc, sc); drawCopter(g, c.rotor); g.restore();
  for (const f of G.fx) if (f.nuke) {
    // the nuke: a fireball that grows and fades, a shockwave ring out to its splash
    const e = Math.min(1, f.t / .8), a = Math.max(0, 1 - Math.max(0, f.t - 1.6) / 1.6);
    const grd = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, 3 + 9 * e);
    grd.addColorStop(0, `rgba(255,255,240,${a})`); grd.addColorStop(.35, `rgba(255,220,90,${a})`); grd.addColorStop(.7, `rgba(255,120,30,${.85 * a})`); grd.addColorStop(1, 'rgba(160,40,20,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(f.x, f.y, 3 + 9 * e, 0, 7); g.fill();
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + f.t; g.fillStyle = `rgba(90,80,70,${.45 * a})`; g.beginPath(); g.arc(f.x + Math.cos(an) * (4 + 5 * e), f.y + Math.sin(an) * (4 + 5 * e), 1.5 + 2 * e, 0, 7); g.fill(); }
    const rw = f.r * Math.min(1, f.t / 1.4);
    g.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - f.t / 1.4)})`; g.lineWidth = .6; g.beginPath(); g.arc(f.x, f.y, rw, 0, 7); g.stroke();
  }
  for (const f of G.fx) if (!f.nuke && !f.word) {
    const e = Math.min(1, f.t / .35), r = f.r * (.25 + .75 * e), a = 1 - f.t / 1.1;
    g.fillStyle = `rgba(255,150,40,${.55 * a})`; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill();
    g.fillStyle = `rgba(255,232,120,${.8 * a})`; g.beginPath(); g.arc(f.x, f.y, r * .45, 0, 7); g.fill();
  }
  // screen-space words: countdowns over explosives, BOOM over blasts
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sx = x => cw / 2 + (x - cam.x) * S_, sy = y => ch / 2 + (y - cam.y) * S_;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fs = Math.max(14, S_ * .6);
  ctx.font = `${fs}px "Press Start 2P", monospace`; ctx.lineWidth = fs / 4; ctx.strokeStyle = '#1a1a1a'; ctx.lineJoin = 'round';
  for (const k of G.booms) { const s = String(Math.ceil(k.t)); ctx.strokeText(s, sx(k.x), sy(k.y - 1.1)); ctx.fillStyle = '#fff'; ctx.fillText(s, sx(k.x), sy(k.y - 1.1)); }
  // ALARM! over the guard who sounded it, and a ! over a hurt guard still counting
  if (G.alarm && G.alarm.t < 2.5) { ctx.strokeText(t('alarm'), sx(G.alarm.x), sy(G.alarm.y - 1.1)); ctx.fillStyle = '#ff5a4a'; ctx.fillText(t('alarm'), sx(G.alarm.x), sy(G.alarm.y - 1.1)); }
  if (!G.alarm) for (const u of G.guards) if (u.hurtT != null && u.hp > 0) { ctx.strokeText('!', sx(u.x), sy(u.y - 1)); ctx.fillStyle = '#ffd23f'; ctx.fillText('!', sx(u.x), sy(u.y - 1)); }
  for (const f of G.fx) if (f.t < .9) { const w = f.word || t('boom'); ctx.strokeText(w, sx(f.x), sy(f.y)); ctx.fillStyle = f.word ? '#9cc4ff' : '#ffd23f'; ctx.fillText(w, sx(f.x), sy(f.y)); }
  // what enemies say: a white bubble over his head
  const bs2 = Math.max(12, S_ * .34);
  ctx.font = `600 ${bs2}px Lexend, Verdana, sans-serif`;
  for (const u of G.guards) if (u.bubble && !u.gone && u.hp > 0) {
    const w = ctx.measureText(u.bubble.text).width + bs2, h = bs2 * 1.7, x = sx(u.x), y = sy(u.y - .9) - h / 2;
    ctx.globalAlpha = Math.min(1, u.bubble.t * 3);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = Math.max(2, bs2 / 7);
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 3); ctx.moveTo(x - bs2 * .3, y + h / 2); ctx.lineTo(x, y + h / 2 + bs2 * .45); ctx.lineTo(x + bs2 * .3, y + h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - bs2 * .26, y + h / 2 - ctx.lineWidth, bs2 * .52, ctx.lineWidth * 1.5);
    ctx.fillStyle = '#1a1a1a'; ctx.fillText(u.bubble.text, x, y + 1);
    ctx.globalAlpha = 1;
  }
  ctx.font = `${fs}px "Press Start 2P", monospace`; ctx.lineWidth = fs / 4; ctx.strokeStyle = '#1a1a1a';
  // a white flash right as the nuke goes off
  for (const f of G.fx) if (f.nuke && f.t < .6) { ctx.fillStyle = `rgba(255,255,255,${.9 * (1 - f.t / .6)})`; ctx.fillRect(0, 0, cw, ch); }
  // a word over the soldier when Use does something here
  const p = G.player, u = useNow(), n = u && u.n, dr = u && u.dr;
  if (n) {
    const touch = matchMedia('(pointer:coarse)').matches, hs = Math.max(12, S_ * .35);
    const w = n === 'case' ? t(touch ? 'caseTouch' : 'caseKey') : n === 'drop' ? t(touch ? 'dropTouch' : 'dropKey') : n === 'stow' ? t(touch ? 'stowTouch' : 'stowKey') : n === 'prisoner' ? t(touch ? 'prisonerTouch' : 'prisonerKey') : n === 'gun' ? t(touch ? 'takeTouch' : 'takeKey', { gun: t(gunOf(dr.gun).kind) }) : n === 'plant' ? t(touch ? 'plantTouch' : 'plantKey') : n === 'hack' ? t(touch ? 'hackTouch' : 'hackKey') : touch ? t('useTouch') : t('useKey');
    ctx.font = `${hs}px "Press Start 2P", monospace`; ctx.lineWidth = hs / 3;
    ctx.strokeText(w, sx(p.x), sy(p.y - 1)); ctx.fillStyle = '#fff'; ctx.fillText(w, sx(p.x), sy(p.y - 1));
  }
}
function unit(g, u) {
  if (u.nest) {
    g.save(); g.translate(u.x, u.y);
    if (u.hp <= 0) g.globalAlpha = Math.max(.3, 1 - u.downT / 1.6);
    drawNest(g, u);
    if (u.flash) { g.globalAlpha = .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .6, 0, 7); g.fill(); }
    g.restore(); return;
  }
  g.save(); g.translate(u.x, u.y);
  // scared: he shakes
  if (u.hp > 0 && (u.fear || 0) >= TUNE.scared && u.state !== 'surrender') g.translate((Math.random() - .5) * .08, (Math.random() - .5) * .08);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(.08, .12, .45, .4, 0, 0, 7); g.fill();
  g.rotate(u.a + Math.PI / 2);
  // down, not hurt: a guard tips over and fades away (cartoony, no blood)
  if (u.hp <= 0) { g.globalAlpha = Math.max(0, 1 - u.downT / 1.6); g.rotate(Math.min(1, u.downT * 3) * Math.PI / 2); g.scale(1, .7); }
  if (u.state === 'surrender') drawHandsUp(g, u.side); else drawTroop(g, u.side, u.gun, u.heavy);
  if (u.general) { ell(g, 0, .02, .27, .27, C.star); star(g, 0, .02, .15, C.NA); }
  if (u.flash) { g.globalAlpha = .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .5, 0, 7); g.fill(); }
  g.restore();
}

// ---- Screens ----
const cover = document.getElementById('cover'), card = document.getElementById('card');
const dirEl = document.getElementById('dir'), hudEl = document.getElementById('hud'), ctrlEl = document.getElementById('ctrl');
function showCard(html, cls = '', tab = '') {
  card.className = 'card ' + cls; card.dataset.tab = tab; card.innerHTML = html;
  cover.hidden = false; ctrlEl.classList.remove('live'); letGo();
  const f = card.querySelector('.row .btn:last-child'); if (f) f.focus();
}
function hideCard() { cover.hidden = true; ctrlEl.classList.add('live'); cv.focus && cv.focus(); }
const btn = (id, label, plain) => `<button class="btn${plain ? ' plain' : ''}" id="${id}">${label}</button>`;
const on = (id, fn) => document.getElementById(id).addEventListener('click', fn);
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function showHud(v) { helpBtn.hidden = !v; if (!v) toggleHelp(false); hudEl.hidden = !v; dirEl.hidden = !v; if (!v) document.getElementById('bRetreat').hidden = true; if (v) hud(); }
function copterEta() {
  const c = G.copter;
  return Math.max(1, Math.ceil((c.mode === 'away' ? c.back : 0) + (c.mode === 'leaving' ? TUNE.copterBack : 0) + dist(c.mode === 'away' ? { x: -14, y: 13 } : c, LZ) / STATS.copter.speed));
}
function hud() {
  if (!G) return;
  const p = G.player;
  let d;
  hudEl.hidden = G.kind === 'hq' || dirEl.hidden;
  if (G.kind === 'hq') d = phase === 'hqout' ? t('dirTakeOff') : G.folder ? t('dirWall') : t('dirDesk');
  else if (phase === 'flyin') d = t('dirFlyIn');
  else if (phase === 'flyout') d = t('dirFlyOut');
  else if (G.mission.kind === 'hold') {
    const m = G.allies.filter(a => !a.nest).length;
    d = !G.retreat ? t('dirHold', { s: fmt(Math.ceil(G.hold)) }) : copterReady() ? t('dirAllAboard', { n: G.saved, m }) : t('dirCopterComing', { s: copterEta() });
  }
  else if (G.mission.kind === 'lab' && !G.targetDown) d = G.player.carry ? t('dirCarry') : t('dirLab', { n: G.stowed, m: G.cases.length });
  else if (G.mission.kind === 'lab') d = t('dirLabDone');
  else if (G.mission.kind === 'escort') {
    const m = G.allies.filter(a => !a.general).length;
    d = !G.flag ? t('dirEscort') : t('dirFlag', { s: Math.ceil(G.flag.t) }) + ' · ' + t('dirAllAboard', { n: G.saved + (G.generalOut ? 1 : 0), m: m + 1 }).split(': ')[1];
  }
  else if (G.nukeSet && !G.targetDown) d = t('dirNuke', { s: Math.max(0, Math.ceil(G.nukeSet.t)) });
  else if (G.targetDown) d = copterReady() ? t('dirBack') : t('dirCopterComing', { s: copterEta() });
  else if (outOfBooms()) d = copterReady() ? t('dirRestock', { name: t(pick.boom) }) : t('dirRestockComing', { name: t(pick.boom), s: copterEta() });
  else if (G.booms.length) d = t('dirClear', { s: Math.ceil(Math.min(...G.booms.map(k => k.t))) });
  else d = G.mission && G.mission.kind === 'bunker' ? t('dirGo_bunker') : t('dirGo');
  if (dirEl.textContent !== d) dirEl.textContent = d;
  document.getElementById('hHp').textContent = t('hp', { n: Math.ceil(p.hp) });
  document.getElementById('hAmmo').textContent = p.reload > 0 ? t('reloading') : t('ammo', { n: p.ammo, m: p.gun.mag });
  document.getElementById('hBoom').textContent = t('boomLeft', { name: t(pick.boom), n: G.left }) + (G.mission && G.mission.kind === 'bunker' ? ' · ' + t('boomLeft', { name: t('nuke'), n: G.nuke }) : '') + (G.mission && G.mission.kind === 'lab' ? ' · ' + t('cases', { n: G.stowed, m: G.cases.length }) : '') + (G.mission && (G.mission.kind === 'hold' || G.mission.kind === 'escort') ? ' · ' + t('soldiers', { n: soldiersLeft() + G.saved + (G.generalOut ? 1 : 0) }) : '');
  const al = document.getElementById('hAlarm'), on = !!(G.alarm && G.kind !== 'hq' && G.mission.kind !== 'hold');
  const rb = document.getElementById('bRetreat'), rOn = G.kind !== 'hq' && phase === 'play' && G.mission.kind === 'hold' && !G.retreat;
  if (rb.hidden === rOn) rb.hidden = !rOn;
  if (al.hidden === on) al.hidden = !on;
  if (on) al.textContent = t('alarmPill');
}

// The game opens on the kit's title screen (23 Dec), in place of its own
// title card: the home card's picture and line, How to play and Play. This
// game's cards aren't on RDG.card, and RDG.title only calls open(), so it's
// handed one that draws into the game's own card. The keys line the old
// title card had is in the ? help and on the weapons wall.
function titleScreen() {
  phase = 'title'; G = null; L = MAPL; showHud(false);
  RDG.title({ open: html => showCard(html, 'title') }, { name: t('title'), text: t('titleText'), onPlay: fileCard, onHowto: () => openBook('title'), labels: { play: t('play'), howto: t('howTo'), home: t('allGames') } });
}
// Pick a file comes after the title screen and before headquarters, every
// time the page loads (Menu reloads it, so that's the way to another file).
// The file pill in the bar comes back here, but only at headquarters:
// mid-mission it would throw the mission away.
function fileCard() {
  phase = 'title'; G = null; L = MAPL; showHud(false);
  showCard(`<h2 id="cardTitle">${t('pickFile')}</h2><div id="who"></div><div class="row">${btn('toTitle', t('backBtn'), true)}</div>`);
  on('toTitle', titleScreen);
  SaveFiles.mount(document.getElementById('who'), { game: KEY, summary: d => t('fileSum', { money: d.money || 0, n: d.count || 0 }), onPick: (n, m) => { useFile(n, m); enterHq(); } });
  const f = card.querySelector('.file'); if (f) f.focus();
}
const whoBtn = document.getElementById('whoBtn');
// The ? help (23 Dec): How to play at the top, then the keys and controller
// buttons, which had only been a line on the title card and the wall.
const helpBtn = document.getElementById('helpBtn'), helpEl = document.getElementById('help');
function toggleHelp(open = helpEl.hidden) {
  if (open && !cover.hidden) return;
  helpEl.hidden = !open; helpBtn.setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('help-open', open);
  if (open) { letGo(); document.getElementById('helpList').innerHTML = STR.help.map(l => `<li>${l}</li>`).join(''); document.getElementById('helpClose').focus(); }
}
helpBtn.addEventListener('click', () => toggleHelp());
document.getElementById('helpClose').addEventListener('click', () => toggleHelp(false));
document.getElementById('helpClose').setAttribute('aria-label', t('closeHelp'));
document.getElementById('helpTitle').textContent = t('helpTitle');
document.getElementById('helpBook').textContent = t('howTo');
document.getElementById('helpBook').addEventListener('click', () => openBook('help'));
whoBtn.addEventListener('click', () => { if (G && G.kind === 'hq' && phase === 'hq' && cover.hidden) fileCard(); });
function newHq() {
  L = HQL;
  const gun = STATS.guns.NA[pick.gun];
  G = { kind: 'hq', fresh: true, folder: false, guards: [], buildings: [], booms: [], fx: [], tracers: [],
    player: { x: HQ_START.x, y: HQ_START.y, a: -Math.PI / 2, side: 'NA', hp: STATS.troop.NA.hp, speed: STATS.troop.NA.speed, gun, ammo: gun.mag, cool: 0, reload: 0 },
    copter: { x: HQ_PAD.x, y: HQ_PAD.y, a: -Math.PI / 2, alt: 0, rotor: .6 } };
}
function enterHq() { newHq(); phase = 'hq'; hideCard(); showHud(true); whoBtn.hidden = false; if (!DEV.seenHelp) { DEV.seenHelp = true; saveDev(); welcomeCard(); } }
// The first time on a device, once a file is picked: the book or straight in
// (shared/DESIGN-howto.md). It's the device's, not the file's, so a second
// kid on the same tablet isn't asked again.
function welcomeCard() {
  showCard(`<h2 id="cardTitle">${t('title')}</h2><p>${t('welcome')}</p><div class="row">${btn('wGo', t('welcomeGo'), true)}${btn('wBook', t('howTo'))}</div>`);
  on('wGo', hideCard); on('wBook', () => openBook('welcome'));
}
// picked up from the desk at headquarters
function folderCard() {
  G.folder = true;
  if (!next) chooseMission();
  const tab = t('folderTab', { n: (S.count || 0) + 1 });
  showCard(`<h2 id="cardTitle" style="position:absolute;left:-999rem">${tab}</h2>
    <div class="paper"><canvas id="mini" width="840" height="555" role="img" aria-label="${t('mapAlt')}"></canvas></div>
    <div class="typed"><b>${t('directiveHead')}</b>${t('directive_' + next.kind, { t: fmt(TUNE.holdTime), s: STATS.flag.timer, n: TUNE.cases })}<br>${t('directiveSide')}</div>
    <div class="row">${btn('go', t('close'))}</div>`, 'folder', tab);
  drawMini(document.getElementById('mini'));
  on('go', hideCard);
}
// The folder map is drawn the way he drew his: graph paper, red-pen roads,
// grey-pencil hills, black boxes for buildings, circled H for helipads.
function drawMini(c) {
  const g = c.getContext('2d'), k = c.width / W;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#d6d6d6'; g.lineWidth = 1;
  for (let x = 0; x <= W; x++) { g.beginPath(); g.moveTo(x * k, 0); g.lineTo(x * k, c.height); g.stroke(); }
  for (let y = 0; y <= H; y++) { g.beginPath(); g.moveTo(0, y * k); g.lineTo(c.width, y * k); g.stroke(); }
  g.strokeStyle = '#7a7a7a'; g.lineWidth = 1.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid[y * W + x] === 1) {
    g.beginPath(); g.moveTo(x * k + 2, y * k + k * .8); g.lineTo(x * k + k * .5, y * k + k * .2); g.lineTo(x * k + k - 2, y * k + k * .8); g.stroke();
  }
  g.strokeStyle = '#e0302a'; g.lineWidth = 3; g.lineJoin = 'round';
  for (const r of ROADS) { g.beginPath(); r.forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.stroke(); }
  // the trench: two grey lines with his orange line between, a gap where the road comes up
  g.lineWidth = 3;
  for (const [y, col] of [[TRENCH.top - .1, '#555'], [TRENCH.top + 1.5, '#e8823a'], [TRENCH.bottom + 1.1, '#555']]) {
    g.strokeStyle = col; g.beginPath();
    if (y > TRENCH.bottom) { g.moveTo(0, y * k); g.lineTo(TRENCH.gap[0] * k, y * k); g.moveTo((TRENCH.gap[1] + 1) * k, y * k); g.lineTo(W * k, y * k); }
    else { g.moveTo(0, y * k); g.lineTo(W * k, y * k); }
    g.stroke();
  }
  const tgt = BUILDINGS[next ? next.target : 0] || null;
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 3;
  for (const b of BUILDINGS) {
    g.fillStyle = b === tgt ? '#f6c8c3' : '#fff';
    if (b.kind === 'artillery') { g.beginPath(); g.arc((b.x + b.w / 2) * k, (b.y + b.h / 2) * k, b.w / 2 * k, 0, 7); g.fill(); g.stroke(); }
    else { g.fillRect(b.x * k, b.y * k, b.w * k, b.h * k); g.strokeRect(b.x * k, b.y * k, b.w * k, b.h * k); }
  }
  g.font = `bold ${k * .95}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2a2a';
  for (const b of BUILDINGS) g.fillText(b.letter, (b.x + b.w / 2) * k, (b.y + b.h / 2) * k + 1);
  g.font = `bold ${k * 1.1}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [x, y] of PADS) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x * k, y * k, k * .9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a2a2a'; g.fillText('H', x * k, y * k + 1); }
  const label = (s, x, y, col) => { g.font = `bold ${k * 1.2}px Lexend, sans-serif`; g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  g.strokeStyle = '#c0261f'; g.lineWidth = 5;
  if (tgt) {
    const tx = (tgt.x + tgt.w / 2) * k, ty = (tgt.y + tgt.h / 2) * k;
    g.beginPath(); g.arc(tx, ty, k * 3.2, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(tx - k, ty - k); g.lineTo(tx + k, ty + k); g.moveTo(tx + k, ty - k); g.lineTo(tx - k, ty + k); g.stroke();
    label(t('mapTarget'), tx, ty + k * 4.4, '#a8201a');
  } else {
    // the hold mission: a box round the part of the trench our soldiers hold
    g.strokeRect(17 * k, (TRENCH.top - .6) * k, 33 * k, (TRENCH.bottom - TRENCH.top + 2.2) * k);
    label(t('mapHold'), 33.5 * k, (TRENCH.bottom + 3) * k, '#a8201a');
  }
  g.strokeStyle = '#1f7a2f'; g.lineWidth = 4; g.beginPath(); g.arc(LZ.x * k, LZ.y * k, k * 1.6, 0, 7); g.stroke();
  g.textAlign = 'left'; label(t('mapLz'), LZ.x * k + k * 2, LZ.y * k - k * 2, '#17611f');
}
function iconCanvas(kind, side) {
  const gun = !['c4', 'strike'].includes(kind), c = document.createElement('canvas');
  c.width = 72; c.height = gun ? 180 : 90;
  if (!gun) c.className = 'small';
  const g = c.getContext('2d'); g.translate(36, c.height / 2);
  if (gun) g.scale(32, 32); else g.scale(60, 60);
  drawGunIcon(g, kind, side);
  return c;
}
// The weapons wall at headquarters, seen face on: his weapons hang on a
// pegboard with their numbers on a plate under each.
function wallCard() {
  if (!owns(pick.gun)) pick.gun = 'rifle';   // a gun not bought yet can't be the one you carry
  const side = 'NA', touch = matchMedia('(pointer:coarse)').matches;
  const locked = k => STATS.guns[side][k] && !owns(k);
  const peg = (group, kind, line) => `<label class="peg${locked(kind) ? ' locked' : ''}"><input type="radio" name="${group}" value="${kind}"${pick[group] === kind ? ' checked' : ''}${locked(kind) ? ' disabled' : ''}><span class="hang"><i data-icon="${kind}" aria-hidden="true"></i><span class="plate"><b>${t(kind)}</b>${line}${locked(kind) ? `<br><b>${t('cost', { n: STATS.guns[side][kind].cost })}</b>` : ''}</span><span class="on">${t('picked')}</span></span></label>`;
  // the wall shows what your gun really does (double damage is in TUNE)
  const gl = k => { const g = STATS.guns[side][k]; return t('gunLine', Object.assign({}, g, { dmg: g.dmg * TUNE.youDamage })); }, bl = k => t('boomLine', Object.assign({ n: TUNE.carry }, STATS.boom[k]));
  const forSale = ['heavy', 'pump'].filter(locked);
  showCard(`<h2 id="cardTitle">${t('pickTitle')}</h2>
    <p class="money">${t('money', { n: S.money || 0 })}</p>
    <fieldset><legend>${t('gunLegend')}</legend><div class="pegs">${['rifle', 'minigun', 'heavy', 'pump'].map(k => peg('gun', k, gl(k))).join('')}</div>
    ${forSale.length ? `<div class="row buy">${forSale.map(k => `<button class="btn plain" data-buy="${k}"${(S.money || 0) < STATS.guns[side][k].cost ? ' disabled' : ''}>${t('buy', { gun: t(k), n: STATS.guns[side][k].cost })}</button>`).join('')}</div>` : ''}</fieldset>
    <fieldset><legend>${t('boomLegend')}</legend><div class="pegs">${['c4', 'strike'].map(k => peg('boom', k, bl(k))).join('')}</div></fieldset>
    <p class="keys">${touch ? t('keysTouch') : t('keysDesk')}</p>
    <div class="row">${btn('go', t('close'))}</div>`, 'board');
  for (const i of card.querySelectorAll('[data-icon]')) i.replaceWith(iconCanvas(i.dataset.icon, side));
  for (const r of card.querySelectorAll('input')) r.addEventListener('change', () => {
    pick[r.name] = r.value;
    if (r.name === 'gun') { G.player.gun = STATS.guns.NA[pick.gun]; G.player.ammo = G.player.gun.mag; }
  });
  for (const b of card.querySelectorAll('[data-buy]')) b.addEventListener('click', () => {
    const k = b.dataset.buy, cost = STATS.guns.NA[k].cost;
    if ((S.money || 0) < cost) return;
    S.money -= cost; S.owned = Object.assign({}, S.owned, { [k]: true }); save();
    wallCard();
  });
  on('go', hideCard);
}
function startMission() {
  whoBtn.hidden = true;
  newMission(); L = MAPL; G.fresh = true; phase = 'flyin'; hideCard(); showHud(true);
}
function lose(why) {
  if (phase !== 'play') return;
  phase = 'lost'; G.lostWhy = why;
  letGo(); ctrlEl.classList.remove('live');
  const msg = why === 'blast' ? t('lostBlast', { n: G.blastSplash }) : why === 'nuke' ? t('lostNuke') : why === 'left' ? t('lostLeft') : why === 'noBoom' ? t('lostNoBoom') : why === 'general' ? t('lostGeneral') : t('lostShot');
  setTimeout(() => {
    showHud(false);
    showCard(`<h2 id="cardTitle">${t('lostTitle')}</h2><p>${msg}</p><div class="row">${btn('fold', t('toHq'), true)}${btn('go', t('tryAgain'))}</div>`);
    on('fold', enterHq); on('go', startMission);
  }, 900);
}
function win() {
  phase = 'won'; showHud(false);
  const kind = G.mission.kind;
  if (kind === 'hold' || kind === 'escort') return winHold();
  if (kind === 'lab') return winLab();
  const time = G.t, newBest = S.best === null || time < S.best;
  if (newBest) S.best = time;
  S.money = (S.money || 0) + STATS.money.perMission + G.extras;
  const got = takeNewGuns();
  S.count = (S.count || 0) + 1; S.recent = (S.recent || []).concat(kind).slice(-4);
  if (kind === 'barracks') S.lastTarget = G.mission.target;
  save(); next = null;
  showCard(`<h2 id="cardTitle">${t('wonTitle')}</h2><p>${t(kind === 'bunker' ? 'wonText_bunker' : 'wonText')}</p>
    <div class="stats"><span>${t('time')}</span><b>${fmt(time)}</b><span>${t('down')}</span><b>${G.down}</b><span>${t('best')}</span><b>${fmt(S.best)}</b>${prisonerRows()}<span>${t('extras')}</span><b>${t('moneyWon', { n: G.extras })}</b><span>${t('money', { n: S.money })}</span><b>${t('moneyWon', { n: STATS.money.perMission + G.extras })}</b></div>${got}
    <div class="row">${btn('go', t('toHq'))}</div>`);
  on('go', enterHq);
}

// The hold mission's end. His rule: a retreat isn't a failed mission, and the
// more soldiers you get out the better. Holding the whole time pays his $5;
// each soldier out pays TUNE.perSoldier ($1, his OK 20 Nov). You don't replay
// for the ones left behind; it's on to the next mission.
// prisoners' guns you'd have to buy are yours once you're out (his rule)
function takeNewGuns() {
  const ks = G.newGuns || [];
  if (ks.length) S.owned = Object.assign({}, S.owned, Object.fromEntries(ks.map(k => [k, true])));
  return ks.map(k => `<p><b>${t('newGun', { gun: t(k) })}</b></p>`).join('');
}
const prisonerRows = () => G.prisoners ? `<span>${t('prisoners')}</span><b>${G.prisoners}</b>` : '';
// the lab mission's end: his $5 once every case is out, and $2 a case (ours)
function winLab() {
  const m = G.cases.length, all = G.stowed >= m, pay = (all ? STATS.money.perMission : 0) + G.stowed * TUNE.casePay + G.extras;
  S.money = (S.money || 0) + pay; S.triedLab = true;
  const got = takeNewGuns();
  S.count = (S.count || 0) + 1; S.recent = (S.recent || []).concat('lab').slice(-4);
  save(); next = null;
  showCard(`<h2 id="cardTitle">${t('wonTitle')}</h2><p>${t('wonLab', { n: G.stowed, m })}</p>
    <div class="stats"><span>${t('time')}</span><b>${fmt(G.t)}</b><span>${t('casesOut')}</span><b>${G.stowed} / ${m}</b><span>${t('down')}</span><b>${G.down}</b>${prisonerRows()}<span>${t('extras')}</span><b>${t('moneyWon', { n: G.extras })}</b><span>${t('money', { n: S.money })}</span><b>${t('moneyWon', { n: pay })}</b></div>${got}
    <div class="row">${btn('go', t('toHq'))}</div>`);
  on('go', enterHq);
}
function winHold() {
  const esc = G.mission.kind === 'escort';
  const m = G.allies.filter(a => !a.nest && !a.general).length, pay = (G.held || esc ? STATS.money.perMission : 0) + G.saved * TUNE.perSoldier + G.extras;
  S.money = (S.money || 0) + pay; if (esc) S.escortDone = true; else S.triedHold = true;
  const got = takeNewGuns();
  S.count = (S.count || 0) + 1; S.recent = (S.recent || []).concat(G.mission.kind).slice(-4);
  save(); next = null;
  showCard(`<h2 id="cardTitle">${t(G.held || esc ? 'wonTitle' : 'retreatedTitle')}</h2><p>${t(esc ? 'wonEscort' : G.held ? 'wonHeld' : 'wonRetreat', { n: G.saved, m })}</p>
    <div class="stats"><span>${t('time')}</span><b>${fmt(G.t)}</b><span>${t('saved')}</span><b>${G.saved} / ${m}</b><span>${t('down')}</span><b>${G.down}</b>${prisonerRows()}<span>${t('extras')}</span><b>${t('moneyWon', { n: G.extras })}</b><span>${t('money', { n: S.money })}</span><b>${t('moneyWon', { n: pay })}</b></div>${got}
    <div class="row">${btn('go', t('toHq'))}</div>`);
  on('go', enterHq);
}

// ---- Run ----
buildMap(); paintGround(); MAPL.ground = ground; buildHq(); paintHq(); resize();
let last = performance.now();
function frame(now) {
  // ask for the next frame first: one bad frame must never freeze the game
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  try {
    if (G && cover.hidden && helpEl.hidden && !RDG.menuOpen()) step(dt);
    showBtns();
    if (G && (phase === 'flyin' || phase === 'flyout')) hud();
    draw(now);
  } catch (e) { console.error(e); }
}
titleScreen();
requestAnimationFrame(frame);
