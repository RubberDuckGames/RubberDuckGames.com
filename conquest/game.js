// Conquest (Trello #47). Designed by the oldest kid tester: his units, his
// stats, his own drawings. Decided 4 Nov: turn based; money from taking cities;
// you win by taking every city or by being the last army on the map apart
// from your allies.
// Decided 4 Nov, after his first long game ended in a stalemate at turn 80
// (guns too strong to break from the ground): aircraft. Planes and helicopters
// fly over anything, and only units that fire at air can hit them in the air.
// Planes carry about 10 squares of fuel (five out, five back) and land in your
// own cities to fill up; a landed plane can be hit by anyone. Helicopters can
// hover as long as they like. The artillery gun was too strong, so after it
// fires it reloads through your next turn.
// Decided 5 Nov, after he kept running out of money and getting pushed back:
// a choice of Easy, Normal or Hard for the computer teams (Hard is the first
// computer). AA units fire on their own at hostile aircraft that come into
// range, once each enemy turn, before the aircraft can strike. The AA tank's
// range went from 2 to 3. Guns are dug in: anything fixed takes half damage.
// Decided 5 Nov, his next round of rules: bombers drop bombs only on a ground
// target 1 square away (their guns still reach aircraft from range); the map
// is twice as wide with four teams (green, red, yellow, blue), each played by
// a player on this device or by the computer; and teams have a score with
// each other. Everyone starts neutral (0). Firing on a team or taking one of
// its cities lowers the score by half a point, at most once a turn; giving a
// team 4 money raises it half a point. At +1 the two are allies (they can't
// fire on each other or take each other's cities), as long as neither is
// allied with a team the other doesn't like. At -2 they are enemies (since 24 Nov gifts can mend that back to neutral, never allies).
// Decided 10 Nov, his next round: his own hand-drawn map. Five nations
// (orange joins, on the big land in the middle) and 45 cities. The map is
// bigger than the screen: drag it to look around, and it follows whoever
// is moving. Every city has four districts he can set:
// hospital, quarantine or industrial (`DISTRICTS`).

// ---------- words ----------
const STR = {
  back: '← All games',
  turn: 'Turn {n}',
  money: 'Money {m}', moneyUnlimited: 'Money: unlimited',
  creativePick: 'Creative mode', creativeLabel: 'Unlimited money for the players, and tap any empty square to put any unit there. For trying things out.',
  spawnTitle: 'Put a unit here', spawnFor: 'For', placed: 'Put a {unit} on the map.',
  soundOn: '🔔', soundOff: '🔕', soundLabel: 'Sounds on or off',
  teams: 'Teams',
  endTurn: 'End turn',
  teamTurn: '{team} turn…',
  title: 'Conquest',
  titleText: 'A war game you play in turns, like chess. Move your soldiers, tanks and big guns, take the cities to earn money, and win the whole map. Designed by our oldest kid tester, who drew every unit.',
  play: 'Play', backBtn: 'Back',
  howBtn: 'How to play',
  gCured: 'Cured', gFallout: 'Fallout', gTurns: 'Turns left: {n}', gStandoff: 'Standoff', gTreaty: 'Treaty', gRunway: 'Runway: {n} of {of}',
  gBack: 'Back', gNext: 'Next', gClose: 'Close', gPage: '{n} of {of}',
  g_move_t: 'Move', g_move: 'Tap one of your units, then tap a light square to move there.',
  g_drag: 'Drag the map to look around. Pinch, or tap + and −, to zoom.',
  zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  g_fire_t: 'Fire', g_fire: 'Then tap a unit in a red box to fire at it.',
  g_marks_t: 'What each unit has left', g_marks: 'Filled square: it can still move. Empty square: it moved, and can still fire. Greyed out: it’s done. When you’re done, press End turn.',
  g_city_t: 'Cities and money', g_city: 'Every city you own pays you each turn: 1 money, or 3 for your home city. Tap your city to buy units there. On this level you start with {m} money.',
  g_air_t: 'Planes', g_air: 'Planes and helicopters fly over anything. A plane carries 10 fuel: land it in one of your cities or on one of your runways to fill up, or it crashes. A runway holds {n}: a jet takes 2, a bomber 4. Tap it, then Take off. Whoever takes the city next to it gets the runway and the planes on it.',
  g_bomb_t: 'Bombers', g_bomb: 'Bombers can only bomb ground units from 1 square away.',
  g_build_t: 'Build guns', g_build: 'Tap an empty square next to one of your units to build a defense gun or AA gun there.',
  g_carry_t: 'Transports', g_carry: 'A transport chopper, transport jet or trade ship carries your ground units and guns. Walk onto a trade ship from the shore. Fly it onto one of your units to pick it up, then pick the transport, tap Drop off, and tap a green square. The jet only loads and drops off in a city.',
  g_aa_t: 'AA guns', g_aa: 'AA guns fire on their own at aircraft from teams that don’t like you, as soon as they fly in range.',
  g_teams_t: 'Teams', g_teams: 'Every team starts in the middle. Firing on a team makes it like you less. Giving it 4 money (in Teams) makes it like you more. At +1 you’re allies. At −2 it’s your enemy, and it won’t make peace on its own. Gifts can bring an enemy back to neutral, but never to allies.',
  g_ally_t: 'Make an ally', g_ally: 'Tap Teams, then give a team 4 money, twice. At +1 you’re allies: you can’t fire on each other or take each other’s cities, and you win together. Allies share a trade route worth 1 money a turn each. If an ally has a virus, it can come down the route: tap Lock down to close it. A team won’t become your ally if it and one of your allies don’t get along.',
  g_level_t: 'Your level: {name}', g_level: 'You start with {m} money. The computer teams get {pay} of their city money, buy units in {buy} each turn, and start buying aircraft after turn {air}.',
  frac_half: 'half', frac_most: 'three quarters', frac_all: 'all',
  buy_half: 'half their cities', buy_most: 'three out of four of their cities', buy_all: 'every city',
  intro: 'Take every city, or be the last army on the map with only your allies left.',
  how9: 'There are five teams, and every team starts neutral. Firing on a team or taking its cities makes it like you less. Giving it 4 money (in Teams) makes it like you more. At +1 you are allies. At −2 it is your enemy. Gifts can bring an enemy back to neutral, but you can never be allies again.',
  start: 'Start',
  startGame: 'Start game',
  keepPlaying: 'Keep playing',
  newGame: 'New game',
  newSure: 'Start a new game? The game you are in now will be gone.',
  cancel: 'Cancel',
  done: 'Done',
  setupTitle: 'New game',
  whoPlays: 'Who plays each team?',
  player: 'Player', computer: 'Computer',
  wherePlay: 'Where are the players?', hereDevice: 'Here, on this device', online: 'Online, each on their own device',
  onlineWhy: 'Each Player team is a friend on their own phone or computer. You get a link to send them.',
  startOnline: 'Start online game', makingGame: 'Making the game…', netFail: 'Couldn’t reach the game online. Check the internet and try again.',
  tryAgain: 'Try again',
  pickTeamTitle: 'Pick your team', pickTeamBody: 'Which team are you playing?', teamTaken: 'Someone took that team. Pick another.',
  noSeats: 'Every team in this game already has a player.',
  shareTitle: 'Invite your friends', shareBody: 'Send this link to the friends you’re playing with. Each one opens it and picks a team. Anyone with the link can play, so only send it to them.',
  copyLink: 'Copy link', copied: 'Copied!', shareBtn: 'Share link', invite: 'Invite',
  waitFor: 'Waiting for {team}…', waitBody: 'It’s {team}’s turn. The map updates when they finish.',
  yourTurnOnline: 'Your turn! {team} just finished.',
  gameGone: 'This game link doesn’t work. It may have a typo.',
  yourOnline: 'Your online games', olPlay: 'Play', olYou: 'You are {team}',
  olYourTurn: 'your turn (turn {n})', olWaiting: 'waiting for {team} (turn {n})', olOffline: 'couldn’t check it right now',
  localSaved: 'This file has a game in progress (turn {n}). Tap Keep playing to go on with it.',
  pickFile: 'Pick a file', fileTurn: 'Turn {n} · {level}', fileNone: 'No game in progress',
  needPlayer: 'Pick Player for at least one team.',
  team_green: 'Green', team_red: 'Red', team_yellow: 'Yellow', team_blue: 'Blue', team_orange: 'Orange',
  districts: 'Districts', district: 'District {n}', dEmpty: 'Empty',
  d_hospital: 'Hospital', d_quarantine: 'Quarantine', d_industrial: 'Industrial',
  dWhy_hospital: 'Hospital: heals your units on or next to the city by 1 a turn.',
  dWhy_quarantine: 'Quarantine: keeps viruses out of the city.',
  dWhy_industrial: 'Industrial: +{m} money a turn. Up to {max} in a city.',
  dFree: 'This city’s first district is free.',
  dCost: 'Each new district costs {m}.',
  nukeHit: 'The nuclear bomb went off! {n} hit.',
  shopNuke: 'Nuclear',
  reactorHow: 'Makes {m} money a turn. Turn it up for more money, but the higher it goes, the more likely it blows up (about 1 in {n} each turn).',
  reactorLvl: 'Power {n}',
  reactorBoom: 'A nuclear reactor blew up!',
  siloEmpty: 'Empty. Build a missile to load it.',
  siloLoaded: 'Loaded: one nuclear missile. It can reach anything up to {n} squares away.',
  siloLoad: 'Build missile', siloLaunch: 'Launch',
  siloAim: 'Tap where to send the missile, up to {n} squares away.',
  siloAimFar: 'Too far: a missile reaches {n} squares.',
  missileHow: 'On its way to the square with the red X. It gets there in {n} more of its team\'s turns. Anything that fires at aircraft can shoot it down.',
  launched: '{team} launched a nuclear missile! It gets there in {n} turns.',
  missileDown: 'The nuclear missile was shot down!',
  missileHit: 'A nuclear missile hit! {n} hit.',
  raceOn: 'A nuke was used. The arms race is on: teams start building nukes.',
  needBomber: 'Bomber first',
  needBomberWhy: 'A launch silo is the next step up: have a nuclear bomber first.',
  breaksTreaty: 'Breaks treaty',
  breakTitle: 'Break the nuke treaty?',
  breakBody: 'You signed a treaty not to build more nukes. If you build this, every other team likes you less and likes each other more, and they can gang up on you.',
  breakYes: 'Build it anyway',
  cancel: 'Cancel',
  brokeTreaty: '{team} broke the nuke treaty! Every other team likes {team} less.',
  treatyBtn: 'Sign nuke treaty', treatyOn: 'Nuke treaty: neither of you builds more nukes.',
  treatySigned: 'You and {team} signed a nuke treaty.',
  treatyNo: '{team} won\'t sign.',
  standoff: 'Has nukes: the computer teams won\'t attack it unless it used one.',
  nukeOne: 'Carries one nuclear bomb: 15 on the target and {m} on every square around it, yours too. Then land in a city, on a runway or a carrier to load another.',
  nukeSpent: 'Bomb dropped. Land to load another.',
  hotCity: 'Fallout from a nuclear bomb: this city makes half its money for {n} more turns, and your units in it lose health each turn.',
  vCity: 'This city has a virus: it makes half its money, and your units in it get sick. A hospital cures it.',
  vUnit: 'Sick: it loses 0.5 health a turn for {n} more turns. A hospital cures it.',
  vCaught: 'A city caught a virus!',
  vCured: 'A hospital cured a city’s virus.',
  vRoute: 'A virus came down the trade route from {team}!',
  routeOpen: 'Trade route open: +{m} money a turn.',
  routeShut: 'Trade route locked down: no money, and no viruses get through.',
  routeRisk: '{team} has a virus. It can come down the trade route. Lock it down to stay safe.',
  routeSafe: '{team} has a virus, but your route is locked down.',
  routeShutBtn: 'Lock down', routeOpenBtn: 'Open route',
  routeShutLog: 'You locked down the trade route with {team}.',
  routeOpenLog: 'You opened the trade route with {team}.',
  dSetHow: 'Pick what each district is. You can change them on your turn.',
  dMaxIndustry: 'This city already has {max} industrial districts.',
  healed: '+{n}',
  g_districts_t: 'City districts', g_districts: 'Every city has 4 districts. Tap your city to set them. The first district is free, then each costs 1. Hospital heals your units next to it and cures viruses, Quarantine keeps viruses out, and Industrial adds 0.5 money a turn (up to 2 in a city).',
  g_nuke_t: 'Nuclear bomber', g_nuke: 'It drops one big bomb on a ground target 1 square away: 15 there, and {m} to everything on the squares around it, yours too. A city in the blast gets fallout for {n} turns: half money, and units there lose health. Then land it to load another bomb.',
  g_silo_t: 'Launch silos', g_silo: 'Once you have a nuclear bomber, you can build a launch silo next to your units. Load it with a missile, then launch it at anything up to 40 squares away. It takes 2 to 5 turns to get there, so others can shoot it down. Closer to the middle, the blast hurts more.',
  g_treaty_t: 'Nuclear threats', g_treaty: 'The computer teams won\'t attack a team that has nukes, so nukes are mostly a threat: two teams with nukes stand off. Using one starts an arms race. In Teams you can sign a treaty to build no more. Break it and every other team gangs up on you.',
  g_reactor_t: 'Nuclear reactors', g_reactor: 'A reactor makes money each turn, from 1 to 5. Tap it to turn it up, but the higher it goes, the more likely it blows up.',
  g_virus_t: 'Viruses', g_virus: 'A city can catch a virus. Then it makes half its money, and your ground units in it get sick and lose health each turn. Build a hospital there to cure it. Quarantine keeps viruses out. A virus can also come down a trade route from a sick ally.',
  passTitle: '{team} turn',
  passBody: 'Pass the device to the {team} player.',
  startTurn: 'Start turn',
  won: 'You won!',
  teamsWon: '{teams} won!',
  wonAll: 'Every city on the map is yours.',
  wonAllies: 'You and your allies hold the map.',
  wonLast: 'Your army is the last one standing.',
  lost: 'The computer won this time.',
  lostWhy: 'They took the map. Try a new plan!',
  and: '{a} and {b}',
  playAgain: 'Play again',
  statTurns: 'Turns: {n}',
  statTeam: '{team}: took {c} cities, knocked out {k} units, lost {l}.',
  pickHint: 'Tap one of your units or cities.',
  yours: 'Yours',
  ally: 'Ally', neutral: 'Neutral', unfriendly: 'Unfriendly', foe: 'Enemy', exFoe: 'Neutral (was your enemy)', out: 'Out of the game',
  score: 'Score with you: {n}',
  hp: 'Health', dmg: 'Damage', rng: 'Range', spd: 'Speed', cost: 'Cost', hits: 'Fires at',
  ground: 'Ground', air: 'Air', groundAir: 'Ground and air', noGuns: 'Nothing (no guns)',
  staysPut: 'Stays where it is put',
  spaces: '{n} spaces',
  rngSplit: '{g} to ground, {a} to air',
  hpOf: '{n} of {max}',
  canMove: 'Tap a lit square to move.',
  canFire: 'Tap a unit with a red box to fire.',
  unitDone: 'This unit is done for this turn.',
  newUnit: 'Just arrived. It can move next turn.',
  cityYours: 'Your city', cityOf: '{team} city', cityFree: 'Free city',
  hqYours: 'Your capital', hqOf: '{team} capital',
  cityGives: 'Gives {m} money each turn.',
  cityGivesMore: 'Gives {m} money each turn ({base}, plus {extra} from industrial districts).',
  cityTake: 'Move a unit onto it to take it.',
  cityNeutral: 'Taking it will make {team} like you less.',
  cityAlly: 'This is an ally’s city. Allies can’t take each other’s cities.',
  buyHere: 'Buy a unit here:',
  cityBusy: 'There is no room around this city. Move a unit away to buy here.',
  cityAgain: 'Tap it again to buy in this city.',
  need: 'Need {m}',
  bought: 'A new {unit} is ready. It can move next turn.',
  took: '{a} took a free city.',
  tookFrom: '{a} took a city from {b}.',
  hit: '{a} hit the {b}.',
  knocked: 'The {b} is knocked out!',
  knockedFull: 'The {b} is knocked out, with {n} inside!',
  crashedFull: 'A {unit} ran out of fuel and crashed, with {n} inside.',
  caughtFull: 'A landed {unit} was caught in the city, with {n} inside.',
  burnedOutFull: 'A {unit} burned out, with {n} inside.',
  gotIn: '{a} got in the {b}.',
  gotOut: '{a} got out. It can move next turn.',
  room: 'Room inside: {n} of {of} used.',
  loadHow: 'Move one of your ground units or guns under it, or fly it onto one, to load.',
  shipLoadHow: 'Move one of your ground units or guns from the shore onto it to load.',
  dropOff: 'Drop off',
  dropWhere: 'Tap a green square to drop it there.',
  dropCity: 'The transport jet loads and drops off only while landed in your city.',
  yourTurn: 'Your turn. You got {m} money from your cities.',
  teamYourTurn: '{team}, your turn. You got {m} money from your cities.',
  dmgSplit: '{a} to air, {g} to ground',
  fuel: 'Fuel', fuelOf: '{n} of {max}',
  hovers: 'Can hover in one place',
  landed: 'Landed. It fills up with fuel next turn. Anyone can hit it here.',
  lowFuel: 'Low on fuel! Land in one of your cities or on your runway soon or it will crash.',
  reloading: 'Reloading. It can fire again next turn.',
  burning: 'On fire! It loses 1 health a turn for {n} more turns.',
  onFire: 'It is on fire!',
  crashed: 'A {unit} ran out of fuel and crashed.',
  burnedOut: 'A {unit} burned up.',
  caught: 'A {unit} was caught on the ground when its city fell.',
  teamOut: '{team} is out of the game.',
  noRoom: 'No room',
  buildSpot: 'Open ground',
  buildSea: 'Open water', buildShip: 'Build a ship here. It fits in the water from this square.', sizeOf: '{l} by {w}',
  shipSize: 'Size', shipSizeOf: '{l} squares long, {w} wide',
  deckHow: 'Fly your planes onto it to land. They fill up with fuel each turn and ride along.',
  rwTitle: 'Runway', rwFree: 'Nobody holds the city next to it yet.',
  rwHow: 'Fly your planes onto it to land. It holds {n}: a jet takes 2, a bomber 4. They fill up with fuel each turn. Whoever takes the city next to it catches the planes parked here.',
  parked: '{a} landed on the runway.',
  takeOffBtn: 'Take off', onDeck: '{a} landed on the carrier.', tookOff: '{a} took off.',
  g_ships_t: 'Ships', g_ships: 'Tap open water next to your units or cities to build a ship. Ships are 2 to 4 squares long. Planes can land on a carrier.',
  buildHere: 'Build a gun here, next to your unit:',
  tooClose: 'Another team can fire on this square, so no gun can go here.',
  artyCity: 'Artillery guns can only be built in cities.',
  shopGround: 'Ground', shopGuns: 'Guns', shopAir: 'Aircraft',
  levelPick: 'How tough are the computer teams?',
  easy: 'Easy', normal: 'Normal', hard: 'Hard',
  easyWhy: 'They earn half the money and buy less. Players start with more.',
  normalWhy: 'They earn a bit less than players.',
  hardWhy: 'They earn full money and buy every turn.',
  autoFire: 'Fires on its own at aircraft from teams that don’t like you.',
  dugIn: 'Dug in: takes half damage.',
  bombNear: 'Drops bombs only on ground units 1 square away.',
  aaFired: '{a} fired on the {b} as it flew in.',
  teamsTitle: 'Teams',
  give: 'Give {m} money',
  gave: 'You gave {team} {m} money. Score with them: {n}.',
  nowAllies: 'You and {team} are allies now!',
  cantGivePoor: 'You need {m} money to give.',
  cantGiveFoe: '{team} was your enemy. You’re neutral now, but you can never be allies again.',
  mended: '{team} doesn’t count you as an enemy any more.',
  cantGiveTurn: 'You can give money on your own turn.',
  blockedAlly: '{team} won’t be your ally while you are allies with {other}.',
};
const t = (k, v = {}) => STR[k].replace(/\{(\w+)\}/g, (_, x) => v[x]);

// ---------- his units ----------
// hp, damage (dmg to ground, dmgA to air), range, speed, cost, what it fires at
// (G ground, A air). Copied from his sheets. air: 'plane' or 'heli'.
// rngG, where it's there, is the range to ground targets: decided 5 Nov, the
// bombers were sniping from 3-4 squares, and bombs are meant to be dropped.
const UNITS = {
  soldier:       { name: 'Soldier',               img: 'soldier',          hp: 1,   dmg: 1,                rng: 2, spd: 2, cost: 1,   hits: 'G' },
  tank:          { name: 'Tank',                  img: 'tank',             hp: 2,   dmg: 1,                rng: 3, spd: 2, cost: 2,   hits: 'G' },
  tankDestroyer: { name: 'Tank destroyer',        img: 'tank-destroyer',   hp: 2,   dmg: 2,                rng: 4, spd: 1, cost: 2,   hits: 'G' },
  aaTank:        { name: 'AA tank',               img: 'aa-tank',          hp: 2,   dmg: 1.5, dmgA: 1.5,   rng: 3, spd: 2, cost: 2.5, hits: 'GA' },
  defenseGun:    { name: 'Defense gun',           img: 'defense-gun',      hp: 1.5, dmg: 2,                rng: 2, spd: 0, cost: 3,   hits: 'G', fixed: true },
  artillery:     { name: 'Artillery gun',         img: 'artillery',        hp: 3,   dmg: 2,                rng: 5, spd: 0, cost: 5,   hits: 'G', fixed: true, reload: true },
  aaGun:         { name: 'AA gun',                img: 'aa-gun',           hp: 3,   dmgA: 2,               rng: 3, spd: 0, cost: 3,   hits: 'A', fixed: true },
  missileAA:     { name: 'Missile AA',            img: 'missile-aa',       hp: 3,   dmgA: 4,               rng: 3, spd: 0, cost: 5,   hits: 'A', fixed: true },
  groundChopper: { name: 'Ground attack chopper', img: 'attack-chopper-g', hp: 4,   dmg: 3,                rng: 4, spd: 4, cost: 3,   hits: 'G',  air: 'heli' },
  attackChopper: { name: 'Attack chopper',        img: 'attack-chopper',   hp: 2.5, dmg: 1,   dmgA: 2,     rng: 3, spd: 4, cost: 3,   hits: 'GA', air: 'heli' },
  attackJet:     { name: 'Ground attack jet',     img: 'attack-jet',       hp: 3.5, dmg: 3,                rng: 3, spd: 4, cost: 3,   hits: 'G',  air: 'plane' },
  interceptor:   { name: 'Interceptor',           img: 'interceptor',      hp: 3,   dmg: 2,   dmgA: 2,     rng: 3, spd: 4, cost: 3,   hits: 'GA', air: 'plane' },
  bomber:        { name: 'Bomber',                img: 'bomber',           hp: 4,   dmg: 4.5, dmgA: 2,     rng: 3, rngG: 1, spd: 3, cost: 4, hits: 'GA', air: 'plane' },
  groundBomber:  { name: 'Ground attack bomber',  img: 'ground-bomber',    hp: 4,   dmg: 3,   dmgA: 2.4,   rng: 4, rngG: 1, spd: 3, cost: 4, hits: 'GA', air: 'plane', fire: true },
  // Decided 24 Nov, his drawing: hp, cost and the boom's damage and reach are
  // his; a reactor's and a missile's "range" is how far the blast reaches.
  nuclearReactor: { name: 'Nuclear reactor',      img: 'nuclear-reactor',  hp: 6,   dmg: 0,                rng: 0, spd: 0, cost: 20, hits: '',   fixed: true, reactor: true, boomD: 10, boomR: 4 },
  nuclearSilo:   { name: 'Nuclear launch silo',   img: 'nuclear-silo',     hp: 5,   dmg: 0,                rng: 40, spd: 0, cost: 30, hits: '',  fixed: true, silo: true },
  nuclearMissile: { name: 'Nuclear missile',      img: 'nuclear-missile',  hp: 3,   dmg: 0,                rng: 0, spd: 0, cost: 20, hits: '',   air: 'missile', boomD: 15, boomR: 5 },
  nuclearBomber: { name: 'Nuclear bomber',        img: 'nuclear-bomber',   hp: 4,   dmg: 15,  dmgA: 2,     rng: 3, rngG: 1, spd: 3, cost: 12, hits: 'GA', air: 'plane', nuke: true },
  transportChopper: { name: 'Transport chopper', img: 'transport-chopper', hp: 4, dmg: 1,              rng: 3, spd: 4, cost: 3, hits: 'G',  air: 'heli',  holds: 4 },
  transportJet:  { name: 'Transport jet',         img: 'transport-jet',    hp: 4,   dmgA: 2,               rng: 3, spd: 3, cost: 4, hits: 'A',  air: 'plane', holds: 5, heals: 4 },
  // Decided 10 Nov: ships, his stats from 4 Nov and his sizes from 10 Nov
  // (len squares long, wid wide). The 2-square one is the destroyer (he
  // confirmed, 15 Nov). The carrier holds 6 of his basic units of
  // planes. The trade ships wait until we know their sizes.
  destroyer:     { name: 'Destroyer',             img: 'destroyer',        hp: 4,   dmg: 2,                rng: 4, spd: 2, cost: 4,  hits: 'G',  len: 2, wid: 1 },
  cruiser:       { name: 'Cruiser',               img: 'cruiser',          hp: 5,   dmg: 2.5, dmgA: 2.5,   rng: 4, spd: 2, cost: 6,  hits: 'GA', len: 3, wid: 1 },
  battleship:    { name: 'Battleship',            img: 'battleship',       hp: 10,  dmg: 4,   dmgA: 4,     rng: 5, spd: 2, cost: 12, hits: 'GA', len: 3, wid: 2 },
  // Decided 14 Nov: the trade ships, his stats and his sizes (2 long, 1 wide).
  // They carry ground units and guns (his basic units, like the transports):
  // a unit on the shore next to one walks aboard, and Drop off puts it on
  // land next to the ship. Trade routes are with allies (see `routes`).
  tradeShip:     { name: 'Trade ship',            img: 'trade-ship',       hp: 4,   dmg: 0,                rng: 2, spd: 3, cost: 3,  hits: '',   len: 2, wid: 1, holds: 6 },
  armedTradeShip: { name: 'Armed trade ship',     img: 'armed-trade-ship', hp: 4,   dmgA: 2,               rng: 2, spd: 2, cost: 3,  hits: 'A',  len: 2, wid: 1, holds: 5 },
  carrier:       { name: 'Carrier',               img: 'carrier',          hp: 8,   dmgA: 2,               rng: 3, spd: 2, cost: 20, hits: 'A',  len: 4, wid: 2, holds: 6, deck: true },
};
const SHOP_GROUPS = [
  ['shopGround', ['soldier', 'tank', 'tankDestroyer', 'aaTank']],
  ['shopGuns', ['defenseGun', 'artillery', 'aaGun', 'missileAA']],
  ['shopAir', ['groundChopper', 'attackChopper', 'attackJet', 'interceptor', 'bomber', 'groundBomber', 'nuclearBomber', 'transportChopper', 'transportJet']],
  ['shopNuke', ['nuclearReactor', 'nuclearSilo']],
];
const SHOP = SHOP_GROUPS.flatMap(g => g[1]);
// Ships are built like the field guns: on an empty water square touching one
// of your units or cities, where no enemy can fire. Decided 10 Nov, his idea.
const SHIPS = ['destroyer', 'cruiser', 'battleship', 'carrier', 'tradeShip', 'armedTradeShip'];
const cargoShip = t => !!UNITS[t.type].len && !!UNITS[t.type].holds && !UNITS[t.type].deck;
// A ship covers len by wid squares. (x, y) is its bow (front corner); the
// rest trails behind it, opposite the way it faces.
const FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
function cellsAt(type, x, y, ang) {
  const R = UNITS[type]; if (!R.len) return [[x, y]];
  const fx = Math.round(Math.sin(ang)), fy = Math.round(-Math.cos(ang)), sx = -fy, sy = fx, out = [];
  for (let j = 0; j < R.len; j++) for (let i = 0; i < R.wid; i++) out.push([x - fx * j + sx * i, y - fy * j + sy * i]);
  return out;
}
const cells = u => cellsAt(u.type, u.x, u.y, u.ang);
const covers = (u, x, y) => UNITS[u.type].len ? cells(u).some(([a, b]) => a === x && b === y) : u.x === x && u.y === y;
// squares from (x, y) to the nearest part of o
const gap = (o, x, y) => Math.min(...cells(o).map(([a, b]) => Math.abs(a - x) + Math.abs(b - y)));
// from the nearest part of u standing at (x, y) to the nearest part of o
const reachGap = (u, x, y, o) => Math.min(...cellsAt(u.type, x, y, u.ang).map(([a, b]) => gap(o, a, b)));
function shipFits(type, x, y, ang, self) {
  return cellsAt(type, x, y, ang).every(([a, b]) => inMap(a, b) && tileAt(a, b) === 'w' && !G.units.some(o => o !== self && !UNITS[o.type].air && covers(o, a, b)));
}
// Decided 4 Nov: defense guns and AA guns can be built on any empty square
// next to one of your units, as long as no other team can fire on it.
// Artillery guns only in cities. (Missile AA goes with the AA gun until he says.)
const FIELD_GUNS = ['defenseGun', 'aaGun', 'missileAA', 'nuclearReactor', 'nuclearSilo'];
const AIR = SHOP_GROUPS[2][1];   // the third group; the nuclear group is fourth
const AA_AUTO = ['aaGun', 'missileAA', 'aaTank'];
// Decided 6 Nov: the transports (his card: a transport chopper holds 4, the
// transport jet holds 5 and heals 4). ROOM is his "basic unit": how much room
// each unit takes. They carry ground units and guns. Guesses to check with
// him: a unit gets in by moving under your transport, or the transport flies
// onto it (the jet only while landed in a city); drop off onto a free square
// next to it, and the unit waits until next turn; the jet heals the units
// riding in it 4 a turn; units inside are lost if it goes down. The computer
// teams don't buy transports yet.
const ROOM = { soldier: 1, tank: 2, tankDestroyer: 2, aaTank: 2, defenseGun: 3, artillery: 3, aaGun: 3, missileAA: 3 };
const AIR_ROOM = { attackJet: 2, interceptor: 2, bomber: 4, groundBomber: 4, nuclearBomber: 4, transportJet: 4 };   // planes only: helicopters hover
const roomOf = (t, k) => UNITS[t.type].deck ? AIR_ROOM[k] : ROOM[k];
const used = t => t.cargo.reduce((n, o) => n + roomOf(t, o.type), 0);
const canLoad = (t, o) => !!t && !!UNITS[t.type].holds && t.side === o.side && o !== t && roomOf(t, o.type) !== undefined
  && (UNITS[t.type].deck || UNITS[t.type].len || UNITS[t.type].air === 'heli' || t.landed) && used(t) + roomOf(t, o.type) <= UNITS[t.type].holds;
const FUEL = 10, CIRCLE = 2;   // a plane's full tank, and what a turn in the air without moving burns
const BURN = 1, BURN_TURNS = 2; // his fire burns 2 more turns after the hit; 1 health a turn is a guess to check with him

// ---------- the teams ----------
// Decided 4 Nov: the green parts of his drawings are the team's colour. Each
// team's flag has its own shape too, so colour isn't the only way to tell.
const TEAMS = ['green', 'red', 'yellow', 'blue', 'orange'];   // turn order
const TEAM = {
  green:  { tint: [104, 116, 62], flag: '#7d8a4a', bar: '#a9b46a' },
  red:    { tint: [150, 62, 48],  flag: '#a8483a', bar: '#d0705e' },
  yellow: { tint: [170, 138, 48], flag: '#c9a23e', bar: '#e3c568' },
  blue:   { tint: [62, 90, 128],  flag: '#5a7aa8', bar: '#86a6d4' },
  orange: { tint: [178, 102, 40], flag: '#c8742e', bar: '#e8a060' },
};
const tn = s => t('team_' + s);
const ALLY = 1, FOE = -2, AID = 4, STEP = .5;

// ---------- the map ----------
// Decided 10 Nov: his hand-drawn map (Trello #47; the photo stays off this
// public repo). He drew it on graph paper where one drawn square is 4 game
// squares, so DRAWN is his paper, square for square (27 by 19), and the game
// splits each one 2 by 2 into MAP (54 by 38). His key: green land (.), blue
// water (w), grey rock (m). The grid on paper isn't exact, so the coastlines
// are read off the photo as closely as squares allow.
// Orange's capital sits in the middle of the rock, where he coloured it red.
// The rock would close it in on every side, so the square just south of it is
// left as land: a way out for its ground units.
const DRAWN = [
  'wwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww..www..m..ww',
  'w..w.ww..wwwwwwwwww......ww',
  'wmm..wwww....wwwwww.....mm.',
  '.mm..www.....ww..ww.....mm.',
  '.m....ww.....ww...ww......w',
  '......w...........www.....w',
  '.....mw...mmmm....www.....w',
  'wwwwwww....m.mmm..www...www',
  'wwwwwww.m..m.mmm..wwwwwwwww',
  'wwwwwww......m....w.wwwwwww',
  'wwwwwww.........m.wwww.wwww',
  'mwww.www........wwwwww.wwww',
  '...wwwwwwwww.....w..wwwwwww',
  '......wwwwww.....wwwwww....',
  '......w..wwwwwwwwwwwwww..m.',
  'm.....w..wwwwwwwww.........',
  '......wwwwwwwwwwww......www',
  'w.....wwwwwwwwwwwwwwwwmm..w',
];
const TS = 48;
// Decided 24 Nov (the map maker, maker.js): the map can be swapped. Everything
// about it is in a map definition, `{ w, h, rows, caps, towns, runways, name }`,
// and `useMap` sets the values below from one. BUILTIN is his map; a game on
// a made map carries its definition in `G.map` (null for his), so saves and
// online games bring their map with them.
let MW = 54, MH = 38;
let MAP = DRAWN.flatMap(r => { const row = [...r].map(ch => ch + ch).join(''); return [row, row]; });
// The cities, on game squares. The five capitals first, then the cities he
// dotted on the map, and more on the same islands to make 45 in all: 8 for
// each island nation and 13 in orange's sector (the top middle island counts
// there).
let CAPITALS = { red: [7, 8], blue: [44, 8], yellow: [5, 33], green: [44, 33], orange: [25, 17] };
let TOWNS = [
  [5, 5], [1, 9], [5, 13], [11, 13], [1, 15], [9, 4], [17, 5],                        // red
  [42, 13], [47, 11], [45, 17], [41, 4], [48, 2], [53, 7], [39, 21],                  // blue
  [19, 7], [21, 9], [17, 13], [33, 17], [20, 21], [29, 23], [32, 8], [35, 12], [14, 20], [18, 25], [27, 29], [31, 3],   // orange
  [4, 27], [1, 29], [10, 28], [9, 35], [3, 37], [8, 24], [15, 31],                    // yellow
  [47, 29], [52, 28], [37, 33], [41, 35], [49, 36], [44, 22], [37, 26],               // green
];
// Decided 15 Nov, his answer: runways let planes land and refuel. He drew
// them as black bars next to 15 of his cities; each runway is 2 squares on
// land beside that city and belongs to whoever holds the city. Your planes
// can land on your runways and fill up there, the same as in your cities.
// Decided 15 Nov, the next ask: a runway holds 6 basic units of planes, like
// the carrier (his key says "6 BU"): a jet takes 2, a bomber 4. A plane that
// lands on your runway parks there if there's room, fills up each turn, and
// takes off from a free runway square. Take the city and the planes parked
// on its runway are caught.
let RUNWAY_CITIES = [[7, 8], [5, 13], [17, 5], [31, 3], [17, 13], [35, 12], [29, 23], [41, 4], [47, 11], [44, 22], [4, 27], [8, 24], [5, 33], [37, 33], [49, 36]];
const BUILTIN = { w: MW, h: MH, rows: MAP.slice(), caps: { ...CAPITALS }, towns: TOWNS.map(p => p.slice()), runways: RUNWAY_CITIES.map(p => p.slice()), builtin: true };
// Decided 24 Nov, his ask: paintable tiles, "just blocks" for building things
// like a runway out of concrete. Three colours (k concrete, a tarmac, s sand);
// all of them are flat ground, like land.
const FLAT = '.kas';
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 'm' : MAP[y][x];
// each runway: the first 2 free land squares in a row next to its city
// (side by side, then up and down), worked out once from the map
const findRunways = () => RUNWAY_CITIES.map(([cx, cy]) => {
  const all = [...Object.values(CAPITALS), ...TOWNS], land = (x, y) => FLAT.includes(tileAt(x, y)) && !all.some(([a, b]) => a === x && b === y);
  for (const r of [1, 2]) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, y = cy + dy;
    if (land(x, y) && land(x + 1, y)) return { cx, cy, sq: [[x, y], [x + 1, y]] };
    if (land(x, y) && land(x, y + 1)) return { cx, cy, sq: [[x, y], [x, y + 1]] };
  }
  return null;
}).filter(Boolean);
let RUNWAYS = findRunways();
const runwayAt = (x, y) => RUNWAYS.find(r => r.sq.some(([a, b]) => a === x && b === y));
const RUNWAY_HOLDS = 6;
const rwOwner = r => cityAt(r.cx, r.cy)?.owner;
const parkedOn = r => { G.parked = G.parked || {}; const i = RUNWAYS.indexOf(r); return (G.parked[i] = G.parked[i] || []); };
const rwUsed = r => parkedOn(r).reduce((n, o) => n + AIR_ROOM[o.type], 0);
const canPark = (r, u) => !!r && !!AIR_ROOM[u.type] && rwOwner(r) === u.side && rwUsed(r) + AIR_ROOM[u.type] <= RUNWAY_HOLDS;
const rwSpot = r => r.sq.map(([x, y]) => ({ x, y })).find(p => !unitAt(p.x, p.y, 'air'));
// where a team's planes can land: its own city or its own runway
function landsAt(side, x, y) {
  if (cityAt(x, y)?.owner === side) return true;
  const r = runwayAt(x, y);
  return !!r && cityAt(r.cx, r.cy)?.owner === side;
}
const moveCost = ch => ch === 'f' ? 2 : (ch === 'w' || ch === 'm') ? Infinity : 1;
// Which piece of land each square is on (-1 for water and rock). The computer's
// ground units only head for cities and units on their own island: on this
// map most of them are across the sea, and the units piled up on the beach.
const findLand = () => {
  const id = Array(MW * MH).fill(-1); let n = 0;
  for (let i = 0; i < MW * MH; i++) {
    if (id[i] !== -1 || moveCost(MAP[i / MW | 0][i % MW]) === Infinity) continue;
    const q = [i]; id[i] = n;
    while (q.length) {
      const j = q.pop(), x = j % MW, y = j / MW | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * MW + nx;
        if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && id[k] === -1 && moveCost(MAP[ny][nx]) < Infinity) { id[k] = n; q.push(k); }
      }
    }
    n++;
  }
  return id;
};
let LAND = findLand();
// Swaps in a map definition (see BUILTIN above). Teams with no capital on it
// sit the game out.
let CUR = BUILTIN;
function useMap(def, fit = true) {
  CUR = def || BUILTIN;
  MW = CUR.w; MH = CUR.h; MAP = CUR.rows.slice();
  CAPITALS = { ...CUR.caps }; TOWNS = CUR.towns.map(p => p.slice()); RUNWAY_CITIES = CUR.runways.map(p => p.slice());
  RUNWAYS = findRunways(); LAND = findLand();
  if (ground) { paintGround(); if (fit) fitView(); }
}
const mapTeams = () => TEAMS.filter(s => CAPITALS[s]);
const landOf = (x, y) => LAND[y * MW + x];
// ---------- city districts ----------
// Decided 10 Nov, his new city: each city is four little cities, its
// districts, and each can be set to one of these. Hospital heals your units
// around it (and will heal viruses caught in the city); quarantine keeps
// viruses out; industrial pays 0.5 money a turn. Only 2 industrial in a city
// for now: later, a city with all 4 industrial will start making robots (the
// bad guys); robots wait for his drawings.
// The hospital heals 1 health a turn to your ground units on the city or
// touching it (corners count), each hospital in the city adds 1 (he said 1 is
// fine, 15 Nov). Decided 15 Nov, his answers: a city's first district is free
// and every one after costs 1 money (changing a district counts as building
// one; emptying it is free). Viruses make a city earn less and hurt the
// units in it.
// The details, filled in here and OK'd by him on 15 Nov: a city with no quarantine has a small
// chance each turn to catch a virus, and sick units carry it into the next
// city they stand in. A sick city earns half. Your ground units in a sick
// city get sick; a sick unit loses 0.5 health a turn for 3 turns but never
// drops below 0.5 (a virus slows you down, it doesn't kill). A hospital
// cures its city and the units it heals.
const DISTRICTS = ['hospital', 'quarantine', 'industrial'];
const MAX_INDUSTRY = 2, INDUSTRY_MONEY = .5, HOSPITAL_HEAL = 1, DISTRICT_COST = 1;
const VIRUS_CHANCE = .02, VIRUS_HURT = .5, VIRUS_TURNS = 3, VIRUS_FLOOR = .5;
// Decided 24 Nov, his answers for the nuclear bomber (his stats from 4 Nov:
// hp 4, 2 air / 15 ground, range 3, speed 3, cost 12): the full 15 on the
// target and less on the squares around it, any team's units (NUKE_SPLASH,
// 5, ours); a city in the blast gets fallout like a virus (half money, units
// in it get sick) for FALLOUT_TURNS rounds (3, ours); it carries one bomb
// and has to land (city, runway or carrier) to load the next (u.spent).
// The computer buys one rarely: late, with money to spare, one at a time.
const NUKE_SPLASH = 5, FALLOUT_TURNS = 3;
// Decided 24 Nov, his next round, nukes as threats:
// - Launch silos (his drawing: hp 5, cost 30, range 40, holds 1 missile) are
//   the step up from the nuclear bomber: a team can build one once it has had
//   a nuclear bomber (G.hadBomber). Built anywhere next to your units, or in a
//   city. "Nukes need a storage area": the silo is the store, holding one
//   missile (cost 20, his), bought at the silo (u.loaded).
// - A missile (hp 3) flies from the silo to the square picked, slowly: 2 to
//   5 of its team's turns by distance (missileTurns), so others can shoot it
//   down (anything that fires at aircraft; AA fires at it by itself). The
//   blast: his damage 15 and reach 5, closer hurts more (BANDS: the inner
//   third full, the middle half, the outer quarter; the thirds are ours).
// - Reactors (his: hp 6, cost 20, boom 10 reaching 4) make 1 to 5 money a
//   turn, set by the owner ("you can crank it up"), and the higher the
//   setting the likelier it blows up each turn (REACTOR_RISK, ours).
// - A team with nukes (hasThreat) isn't attacked by the computer teams, and
//   two such teams leave each other alone: a standoff. A team that has used
//   a nuke loses that cover, and using one starts the arms race (G.race):
//   the computer teams start building nukes.
// - Treaties (G.treaty, two teams at a time, signed in Teams): neither
//   builds more nukes. Building one anyway is allowed, and breaks it: every
//   other team likes the breaker 1 point less and likes each other half a
//   point more, so they can gang up on it.
const BANDS = [[1 / 3, 1], [2 / 3, .5], [1, .25]];
const REACTOR_RISK = [0, .005, .02, .04, .07, .12];   // by power 1 to 5
const NUKE_KINDS = ['nuclearBomber', 'nuclearSilo', 'nuclearMissile'];
const missileTurns = d => Math.max(2, Math.min(5, 1 + Math.ceil(d / 10)));
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const inTreaty = side => Object.keys(G.treaty || {}).some(k => k.split('|').includes(side));
const hasThreat = side => hasNuke(side) || G.units.some(u => u.side === side && ((UNITS[u.type].silo && u.loaded) || UNITS[u.type].air === 'missile'));
let THREAT = null;   // the teams with nukes, worked out once at the start of a computer turn
// the first district a city ever gets is free (old saves: a city that already
// has one has used its free one)
const dCost = c => c.dFree === false || (c.dFree === undefined && c.d.some(Boolean)) ? DISTRICT_COST : 0;
const countD = (c, k) => c.d.filter(x => x === k).length;
const HQ_MONEY = 3, CITY_MONEY = 1;
// How tough the computer teams are: their share of city money, the chance
// they buy in each city each turn, a player's starting money, and the turn
// their aircraft start.
const LEVELS = {
  easy:   { pay: .5,  buy: .5,  start: 6, air: 10 },
  normal: { pay: .75, buy: .75, start: 4, air: 6 },
  hard:   { pay: 1,   buy: 1,   start: 3, air: 4 },
};
const lvl = () => LEVELS[G.level] || LEVELS.normal;

// ---------- state ----------
const KEY = 'conquest', SAVE_V = 3;   // v1 was the two-team map, v2 the four-team one; neither fits his map
// Decided 26 Nov: three save files, like Bread (shared/files.js). A file is
// { prefs, game }: the game in progress and the setup picks (level, who
// plays, map, creative), which belong to whoever plays it. Sound is this
// computer's. The online seats (`conquest-online:<id>`) and the maker's maps
// (`conquest-maps`) stay one per device: an online game is joined by its
// link, and a map made here is there for every file to pick.
const store = SaveFiles.split(KEY, ['sound']);
// The one save before files kept sound inside prefs, where split() doesn't
// look, so it's carried over by hand the first time.
try { if (localStorage.getItem(KEY + '-device') === null) { const p = (JSON.parse(localStorage.getItem(KEY)) || {}).prefs; if (p && 'sound' in p) localStorage.setItem(KEY + '-device', JSON.stringify({ sound: p.sound })); } } catch (e) { }
let me = null;   // the open file's number: null until one is picked, and for an online game opened by its link
const read = () => (me && SaveFiles.load(KEY, me)) || {};
const PREFS = {};
function loadPrefs(p) {
  for (const k in PREFS) delete PREFS[k];
  Object.assign(PREFS, { level: 'easy' }, p, { sound: store.settings().sound ?? true });   // a file copied from the old save has a sound of its own; the device's wins
  PREFS.ctrl = Object.assign({ green: 'human', red: 'cpu', yellow: 'cpu', blue: 'cpu', orange: 'cpu' }, PREFS.ctrl);   // orange came on 10 Nov
}
loadPrefs({});
const write = game => { const { sound, ...prefs } = PREFS; store.save(me, { sound, prefs, game }); };
const savePrefs = () => write(read().game || null);
let G = null;          // the game in play
let sel = null;        // { unit } or { city } or { build }
let busy = false;      // true while a computer team moves
let fx = [];           // shots, booms and floating numbers
let banner = null;     // { text, until }
let cursor = { x: 5, y: 12 };
let uid = 1;
// the highest id in use: units on the map, inside transports and carriers, and parked on runways
const maxId = () => Math.max(0, ...G.units.map(u => u.id), ...G.units.flatMap(u => (u.cargo || []).map(o => o.id)), ...Object.values(G.parked || {}).flat().map(o => o.id));

function newGame(online = false) {
  const cities = [
    ...mapTeams().map(s => ({ x: CAPITALS[s][0], y: CAPITALS[s][1], hq: true, owner: s, d: [null, null, null, null] })),
    ...TOWNS.map(([x, y]) => ({ x, y, hq: false, owner: null, d: [null, null, null, null] })),
  ];
  const ctrl = { ...PREFS.ctrl }, money = {}, stats = {};
  for (const s of TEAMS) { money[s] = ctrl[s] === 'human' ? LEVELS[PREFS.level].start : 3; stats[s] = { taken: 0, killed: 0, lost: 0 }; }
  const here = mapTeams(), out = {};
  for (const s of TEAMS) if (!here.includes(s)) { out[s] = 1; ctrl[s] = 'cpu'; }
  G = { v: SAVE_V, level: PREFS.level, turn: 1, side: here[0], view: here.find(s => ctrl[s] === 'human') || here[0], ctrl, money, rel: {}, locked: {}, soured: {}, out, absent: { ...out }, cities, units: [], stats, map: CUR.builtin ? null : CUR, creative: !!PREFS.creative };
  // Decided 14 Nov, his ask (early game was slow): each team starts owning
  // the two free cities nearest its capital, as well as the capital.
  for (const c of cities.filter(c => c.hq)) {
    cities.filter(o => !o.owner).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, 2).forEach(o => { o.owner = c.owner; });
  }
  // two soldiers and a tank on the nearest free land around each capital
  for (const c of cities.filter(c => c.hq)) {
    const spots = landNear(c.x, c.y, 3);
    ['soldier', 'tank', 'soldier'].forEach((k, i) => spots[i] && G.units.push(mkUnit(k, c.owner, spots[i].x, spots[i].y)));
  }
  // online: the first team's turn starts on its player's device (or the
  // computer teams play first on the device that starts the game)
  if (online) { G.waiting = true; return; }
  begin(G.side);
}
// Free land squares near a square, nearest first, not counting it or any city.
function landNear(x0, y0, n) {
  const out = [], seen = new Set([x0 + ',' + y0]), q = [[x0, y0]];
  while (q.length && out.length < n) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || moveCost(tileAt(nx, ny)) === Infinity) continue;
      seen.add(k); q.push([nx, ny]);
      if (!G.cities.some(c => c.x === nx && c.y === ny) && !G.units.some(u => u.x === nx && u.y === ny) && out.length < n) out.push({ x: nx, y: ny });
    }
  }
  return out;
}
function mkUnit(type, side, x, y) {
  const u = { id: uid++, type, side, x, y, px: x, py: y, hp: UNITS[type].hp, moved: false, acted: false, fresh: false, ang: y < MH / 2 ? Math.PI : 0 };
  if (UNITS[type].air === 'plane') { u.fuel = FUEL; u.landed = landsAt(side, x, y); }
  if (UNITS[type].holds) u.cargo = [];
  if (UNITS[type].nuke && G) (G.hadBomber = G.hadBomber || {})[side] = 1;
  if (UNITS[type].reactor) u.power = 1;
  if (UNITS[type].reactor || UNITS[type].silo) u.ang = 0;   // wide buildings: his drawings stand the right way up only
  return u;
}
function save() {
  if (ONLINE) { onlineSave(); return; }
  write(G && !G.over ? { ...G, units: G.units.map(u => ({ ...u, px: u.x, py: u.y })) } : null);
}

// ---------- online ----------
// Decided 10 Nov: friends play one game from their own devices, a turn at a
// time. Starting an online game saves it to the studio's database (the shared
// `matches` table every game can use, tagged 'conquest') and gives a
// link (?game=<id>); the id is the only key, with no accounts and no names.
// Each friend opens the link and picks a free Player team (`G.seats`); the
// device remembers its team. When you end your turn, the computer teams play
// on your device, then the game is saved for the next player, marked
// `G.waiting` until their device starts their turn (pay, healing, fuel). The
// others' devices check for a new turn every few seconds. A save made from an
// older copy is refused, so two devices can't overwrite each other.
let ONLINE = null;   // { id, ver, me }
// Decided 10 Nov, from the first real game: a waiting phone stopped picking up
// turns when a request caught in a sleeping phone never came back. Requests
// now go through the kit's RDG.rpc, which gives up after 8 seconds; the game
// checks again as soon as the page is back on screen, and the Waiting button
// checks right away.
const rpc = RDG.rpc;
const packG = () => ({ ...G, units: G.units.map(u => ({ ...u, px: u.x, py: u.y })) });
const linkFor = id => location.origin + location.pathname + '?game=' + id;
const seatKey = id => 'conquest-online:' + id;
const mySeat = id => { try { return localStorage.getItem(seatKey(id)); } catch (e) { return null; } };
async function onlineSave() {
  if (!ONLINE) return;
  for (let i = 0; i < 3; i++) {
    try { ONLINE.ver = await rpc('match_save', { p_id: ONLINE.id, p_state: packG(), p_version: ONLINE.ver }); return; }
    catch (e) {
      if (e.message !== 'stale') { log(t('netFail')); return; }
      // someone picked a team while we played: keep their seat, then save again
      const [row] = await rpc('match_get', { p_id: ONLINE.id });
      Object.assign(G.seats, row.state.seats || {}); ONLINE.ver = row.version;
    }
  }
}
async function startOnline() {
  cardShow(`<h2>${t('online')}</h2><p>${t('makingGame')}</p>`);
  newGame(true);
  G.online = true; G.seats = {};
  $('#whoBtn').hidden = true;   // the game now lives online, not in the file
  try {
    const id = await rpc('match_create', { p_game: 'conquest', p_state: packG() });
    ONLINE = { id, ver: 1, me: null };
    history.replaceState(null, '', linkFor(id));
    pickTeamCard();
  } catch (e) { cardShow(`<h2>${t('online')}</h2><p class="warn">${t('netFail')}</p><div class="row"><button class="btn" id="re">${t('tryAgain')}</button></div>`); $('#re').onclick = startOnline; }
}
async function joinOnline(id) {
  try {
    const rows = await rpc('match_get', { p_id: id });
    if (!rows.length || rows[0].game !== 'conquest') { cardShow(`<h2>${t('title')}</h2><p class="warn">${t('gameGone')}</p><div class="row"><a class="btn" href="${location.pathname}">${t('newGame')}</a></div>`); return; }
    ONLINE = { id, ver: rows[0].version, me: mySeat(id) }; seenReplay = rows[0].state.replayId;
    loadOnline(rows[0].state);
    if (!ONLINE.me || !G.seats[ONLINE.me]) pickTeamCard(); else { cardHide(); onlineReady(true); }
  } catch (e) { cardShow(`<h2>${t('title')}</h2><p class="warn">${t('netFail')}</p><div class="row"><button class="btn" id="re">${t('tryAgain')}</button></div>`); $('#re').onclick = () => joinOnline(id); }
}
function loadOnline(state) {
  useMap(state.map);
  G = state; uid = maxId() + 1;
  for (const u of G.units) { u.px = u.x; u.py = u.y; }
  if (ONLINE.me) G.view = ONLINE.me;
}
function pickTeamCard(msg = '') {
  const free = TEAMS.filter(s => G.ctrl[s] === 'human' && !G.seats[s]);
  if (!free.length) { cardShow(`<h2>${t('pickTeamTitle')}</h2><p>${t('noSeats')}</p>`); return; }
  cardShow(`<h2>${t('pickTeamTitle')}</h2>${msg ? `<p class="warn">${msg}</p>` : ''}<p>${t('pickTeamBody')}</p><div class="row">${free.map(s => `<button class="btn quiet" data-seat="${s}">${chip(s)}${tn(s)}</button>`).join('')}</div>`);
  $('#card').querySelectorAll('[data-seat]').forEach(b => b.onclick = () => claimSeat(b.dataset.seat));
}
async function claimSeat(side) {
  try {
    const [row] = await rpc('match_get', { p_id: ONLINE.id });
    if (row.state.seats?.[side]) { ONLINE.ver = row.version; loadOnline(row.state); pickTeamCard(t('teamTaken')); return; }
    row.state.seats = { ...(row.state.seats || {}), [side]: 1 };
    ONLINE.ver = await rpc('match_save', { p_id: ONLINE.id, p_state: row.state, p_version: row.version });
    ONLINE.me = side; try { localStorage.setItem(seatKey(ONLINE.id), side); } catch (e) { }
    loadOnline(row.state);
    shareCard(() => { cardHide(); onlineReady(true); });
  } catch (e) { pickTeamCard(t('netFail')); }
}
function shareCard(after = cardHide) {
  const url = linkFor(ONLINE.id);
  cardShow(`<h2>${t('shareTitle')}</h2><p>${t('shareBody')}</p><p><input id="link" readonly value="${url}" style="width:100%;font:inherit;padding:.4rem;background:#2f2d23;color:var(--ink);border:2px solid var(--line)"></p>
    <div class="row">${navigator.share ? `<button class="btn quiet" id="shr">${t('shareBtn')}</button>` : ''}<button class="btn quiet" id="cp">${t('copyLink')}</button><button class="btn" id="ok">${t('done')}</button></div>`);
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(url); } catch (e) { $('#link').select(); document.execCommand('copy'); } $('#cp').textContent = t('copied'); };
  const sh = $('#shr'); if (sh) sh.onclick = () => navigator.share({ title: t('title'), url }).catch(() => { });
  $('#ok').onclick = after;
}
// After loading: start my turn if it's waiting for me, otherwise wait.
function onlineReady(first = false) {
  $('#inviteBtn').hidden = false;
  if (G.over) { render(); end(G.won || [], G.why || 'wonAll', true); return; }
  if (G.waiting && !isHuman(G.side)) { G.waiting = false; G.replay = []; G.replayId = seenReplay = Math.random().toString(36).slice(2); render(); begin(G.side); return; }   // computer teams go first: they play here
  if (G.side === ONLINE.me && G.waiting) { G.waiting = false; G.replay = []; G.replayId = seenReplay = Math.random().toString(36).slice(2); startTurn(ONLINE.me); seeHome(ONLINE.me, first); }   // startTurn saves it
  else { sel = null; render(); if (first) seeHome(ONLINE.me, true); if (G.side !== ONLINE.me) log(t('waitBody', { team: tn(G.side) })); }
  watchOnline();
}
// Decided 10 Nov: the other players watch what happened, not just the end
// result. Everything from the start of a player's turn until the next
// player's (theirs, then the computer teams') is kept in `G.replay` (moves,
// shots, units lost, units bought), and the waiting devices play it back on
// their map, the camera following, before showing the new turn. `G.replayId`
// makes sure each one plays once.
let seenReplay = null;
function rec(e) { if (ONLINE && G && G.replay && G.replay.length < 3000) G.replay.push(e); }
async function playReplay(evs) {
  busy = true; render();
  const byId = id => G.units.find(u => u.id === id);
  for (const e of evs) {
    if (e.k === 'm') { const u = byId(e.id); if (!u) continue; if (seeTile(e.x, e.y)) await sleep(380); u.x = e.x; u.y = e.y; u.ang = e.ang; sfx('step'); await sleep(260); }
    else if (e.k === 'N') {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fx.push({ kind: 'boom', x: e.x + dx, y: e.y + dy, t0: performance.now() + (Math.abs(dx) + Math.abs(dy)) * 60, dur: 1000 });
      sfx('boom'); await sleep(900);
    }
    else if (e.k === 'm') { const u = byId(e.id); if (u) { u.x = e.x; u.y = e.y; u.ang = e.ang; } await sleep(200); }
    else if (e.k === 'n') {
      blast(e.x, e.y);
      for (const h of e.hits) fx.push({ kind: 'num', x: h.x, y: h.y, text: '-' + fmt(h.d), t0: performance.now() + 350, dur: 900 });
      await sleep(600);
    }
    else if (e.k === 'f') {
      const a = byId(e.a); if (a) a.ang = e.ang;
      if (seeTile(e.x1, e.y1)) await sleep(380);
      fx.push({ kind: 'shot', x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, t0: performance.now(), dur: 260 });
      fx.push({ kind: 'num', x: e.x1, y: e.y1, text: '-' + fmt(e.d), t0: performance.now() + 200, dur: 900 });
      sfx('shot'); await sleep(420);
    }
    else if (e.k === 'x') { const u = byId(e.id); if (!u) continue; G.units = G.units.filter(o => o !== u); if (e.boom) { fx.push({ kind: 'boom', x: u.x, y: u.y, t0: performance.now(), dur: 600 }); sfx('boom'); await sleep(300); } }
    else if (e.k === 'b') { if (byId(e.u.id)) continue; if (seeTile(e.u.x, e.u.y)) await sleep(380); G.units.push({ ...e.u, px: e.u.x, py: e.u.y }); sfx('buy'); await sleep(200); }
  }
  busy = false;
}
let pollT = null, polling = false;
function watchOnline(soon = 4000) {
  clearTimeout(pollT);
  if (!ONLINE || (G.side === ONLINE.me && !G.over)) return;
  pollT = setTimeout(checkOnline, soon);
}
async function checkOnline() {
  if (!ONLINE || polling || busy) { watchOnline(); return; }
  polling = true;
  try {
    const [row] = await rpc('match_get', { p_id: ONLINE.id });
    if (row && row.version > ONLINE.ver) {
      const was = G.side; ONLINE.ver = row.version;
      const st = row.state;
      if (st.replayId && st.replayId !== seenReplay && st.replay?.length) {
        seenReplay = st.replayId;
        try { await playReplay(st.replay); } catch (e) { busy = false; }   // a broken replay never blocks the turn
      }
      loadOnline(st);
      if (G.side === ONLINE.me && G.waiting) { showBanner(t('yourTurnOnline', { team: tn(was) })); sfx('take'); }
      polling = false; onlineReady(); return;
    }
  } catch (e) { }
  polling = false;
  watchOnline();
}
// back on screen: check now instead of waiting
document.addEventListener('visibilitychange', () => { if (!document.hidden) watchOnline(50); });
window.addEventListener('focus', () => watchOnline(50));
window.addEventListener('online', () => watchOnline(50));

// ---------- how the teams get along ----------
const pk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const rel = (a, b) => a === b ? 9 : (G.rel[pk(a, b)] || 0);
const allied = (a, b) => a === b || rel(a, b) >= ALLY;
const isHuman = s => G.ctrl[s] === 'human';
const humans = () => TEAMS.filter(isHuman);
const r1 = n => Math.round(n * 10) / 10;
// Firing on a team or taking its city: half a point down, once a turn.
function sour(a, b) {
  if (a === b || allied(a, b) || G.soured[b]) return;
  G.soured[b] = 1;
  const p = pk(a, b);
  G.rel[p] = Math.max(FOE, r1((G.rel[p] || 0) - STEP));   // it stops at -2: enemies
  if (G.rel[p] <= FOE) G.locked[p] = 1;
}
// Who stops a and b from becoming allies: a team one of them is allied with
// that the other doesn't like.
const allyBlock = (a, b) => TEAMS.find(x => x !== a && x !== b && !G.out[x] && ((allied(a, x) && rel(b, x) < 0) || (allied(b, x) && rel(a, x) < 0)));
function aidProblem(from, to) {
  if (G.locked[pk(from, to)] && rel(from, to) >= 0) return t('cantGiveFoe', { team: tn(to) });
  if (G.side !== from || busy) return t('cantGiveTurn');
  if (G.money[from] < AID) return t('cantGivePoor', { m: AID });
  return '';
}
function giveAid(from, to) {
  if (aidProblem(from, to)) return;
  G.money[from] = r1(G.money[from] - AID); G.money[to] = r1(G.money[to] + AID);
  const p = pk(from, to), was = rel(from, to);
  // Decided 24 Nov, his ask: an enemy (−2) can be mended with gifts, but only
  // back to neutral (0), never allies again (G.locked remembers it). Before
  // this, −2 was for good and gifts were refused.
  let next = Math.min(G.locked[p] ? 0 : ALLY, r1(was + STEP));
  const block = next >= ALLY && was < ALLY && allyBlock(from, to);
  if (block) next = r1(ALLY - STEP);
  G.rel[p] = next;
  const msgs = [t('gave', { team: tn(to), m: AID, n: signed(next) })];
  if (block) msgs.push(t('blockedAlly', { team: tn(to), other: tn(block) }));
  else if (next >= ALLY && was < ALLY) { msgs.push(t('nowAllies', { team: tn(to) })); sfx('take'); }
  else if (G.locked[p] && was <= FOE && next > FOE) { msgs.push(t('mended', { team: tn(to) })); sfx('take'); }
  else sfx('buy');
  log(msgs.join(' '));
  checkEnd(); render();
}
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
function relWord(a, b) {
  if (G.out[b]) return t('out');
  if (allied(a, b)) return t('ally');
  if (rel(a, b) <= FOE) return t('foe');
  if (G.locked[pk(a, b)] && rel(a, b) >= 0) return t('exFoe');
  return rel(a, b) < 0 ? t('unfriendly') : t('neutral');
}

// ---------- rules ----------
// Air and ground are two layers: a square holds one ground unit and one air
// unit, the air one flying above. A landed plane still takes the air spot.
const layerOf = u => UNITS[u.type].air ? 'air' : 'ground';
const isAir = u => !!UNITS[u.type].air && !u.landed;
const unitAt = (x, y, layer) => G.units.find(u => (!layer || layerOf(u) === layer) && covers(u, x, y));
const unitsAt = (x, y) => G.units.filter(u => covers(u, x, y)).sort((a, b) => isAir(b) - isAir(a));
const cityAt = (x, y) => G.cities.find(c => c.x === x && c.y === y);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const fmt = n => String(Math.round(n * 10) / 10);
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const canHit = (R, o) => isAir(o) ? R.hits.includes('A') : R.hits.includes('G');
const rangeTo = (R, o) => isAir(o) ? R.rng : (R.rngG ?? R.rng);
const groundRange = R => R.rngG ?? R.rng;
const dmgTo = (R, o) => (isAir(o) ? R.dmgA : R.dmg) * (UNITS[o.type].fixed ? .5 : 1);

// Squares a unit can reach this turn. On the ground: forest costs 2, water and
// mountains can't be crossed, it can pass its own and its allies' units but not
// stop on them, it can't pass anyone else's, and it can't stop on an ally's
// city. In the air: every square costs 1, anything can be flown over, and a
// plane can't go further than its fuel.
function reach(u) {
  const out = new Map(), R = UNITS[u.type];
  if (R.fixed || u.moved) return out;
  const air = !!R.air, sea = !!R.len, lay = layerOf(u);
  const budget = R.air === 'plane' ? Math.min(R.spd, Math.max(0, u.fuel)) : R.spd;
  const best = new Map([[u.x + ',' + u.y, 0]]), q = [[u.x, u.y, 0]];
  while (q.length) {
    q.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      if (!air && !sea && tileAt(nx, ny) === 'w') {   // from the shore onto your own trade ship
        const sh = unitAt(nx, ny, 'ground');
        if (sh && cargoShip(sh) && c + 1 <= budget && canLoad(sh, u)) out.set(nx + ',' + ny, { x: nx, y: ny });
        continue;
      }
      const nc = c + (air ? 1 : sea ? (tileAt(nx, ny) === 'w' ? 1 : Infinity) : moveCost(tileAt(nx, ny)));
      if (nc > budget) continue;
      let o = unitAt(nx, ny, lay); if (o === u) o = null;   // a ship can slide along its own length
      if (!air && o && !allied(o.side, u.side)) continue;
      const k = nx + ',' + ny;
      if (best.has(k) && best.get(k) <= nc) continue;
      best.set(k, nc); q.push([nx, ny, nc]);
      const cc = cityAt(nx, ny);
      if (sea) { if (!o && shipFits(u.type, nx, ny, face(nx - u.x, ny - u.y), u)) out.set(k, { x: nx, y: ny }); }
      else if (!o && !(!air && cc?.owner && cc.owner !== u.side && allied(cc.owner, u.side))) out.set(k, { x: nx, y: ny });
    }
  }
  return out;
}
function targetsFrom(u, x, y) {
  if (u.acted || u.reloading) return [];
  const R = UNITS[u.type];
  return G.units.filter(o => !allied(o.side, u.side) && canHit(R, o) && !(R.nuke && u.spent && !isAir(o)) && reachGap(u, x, y, o) <= rangeTo(R, o));
}
const cityPay = c => ((c.hq ? HQ_MONEY : CITY_MONEY) + countD(c, 'industrial') * INDUSTRY_MONEY) * (c.sick || c.hot ? .5 : 1);
function income(side) {
  return G.cities.filter(c => c.owner === side).reduce((s, c) => s + cityPay(c), 0) + routes(side).length * ROUTE_MONEY
    + G.units.filter(u => u.side === side && UNITS[u.type].reactor).reduce((s, u) => s + (u.power || 1), 0);
}
// Decided 15 Nov, his answer: trade routes bring in money, but a virus can
// come down a route from a nation that has one, so you can lock the route
// down. The details, filled in here and OK'd by him on 15 Nov: every two allies have a trade
// route, open until either of them locks it down (Teams). An open route pays
// each of them 1 money a turn. While your ally has a sick city, each turn
// there's a 1 in 4 chance the virus comes down the route into one of your
// cities that has no quarantine. The computer locks a route while its ally
// is sick and opens it again once the ally is well.
const ROUTE_MONEY = 1, ROUTE_SPREAD = .25;
const routes = side => TEAMS.filter(s => s !== side && !G.out[s] && allied(side, s) && !(G.shut || {})[pk(side, s)]);
const hasVirus = side => G.cities.some(c => c.owner === side && c.sick);
function lockRoute(a, b, shut) {
  G.shut = G.shut || {};
  if (shut) G.shut[pk(a, b)] = 1; else delete G.shut[pk(a, b)];
}
// Hospitals heal your ground units on the city or touching it.
function hospitals(side) {
  for (const c of G.cities.filter(c => c.owner === side && countD(c, 'hospital'))) {
    const n = countD(c, 'hospital') * HOSPITAL_HEAL;
    for (const u of G.units.filter(u => u.side === side && !UNITS[u.type].air && Math.max(Math.abs(u.x - c.x), Math.abs(u.y - c.y)) <= 1)) {
      const max = UNITS[u.type].hp; if (u.hp >= max) continue;
      u.sick = 0;
      const got = r1(Math.min(max, u.hp + n) - u.hp); u.hp = r1(u.hp + got);
      if (got) fx.push({ kind: 'num', x: u.x, y: u.y, text: t('healed', { n: fmt(got) }), t0: performance.now(), dur: 900 });
    }
    for (const u of G.units.filter(u => u.side === side && u.sick && Math.max(Math.abs(u.x - c.x), Math.abs(u.y - c.y)) <= 1)) u.sick = 0;
  }
}
// Viruses, at the start of a team's turn, for its own cities and units.
// Returns lines for the turn's log.
function viruses(side) {
  const notes = [], here = c => G.units.filter(u => u.side === side && !UNITS[u.type].air && !UNITS[u.type].len && u.x === c.x && u.y === c.y);
  for (const c of G.cities.filter(c => c.owner === side)) {
    if (c.sick && countD(c, 'hospital')) { c.sick = false; notes.push(t('vCured')); continue; }
    if (c.sick || countD(c, 'quarantine')) continue;
    // sick units carry it in, or it just shows up
    if (G.units.some(u => u.sick && u.x === c.x && u.y === c.y) || Math.random() < VIRUS_CHANCE) { c.sick = true; notes.push(t('vCaught')); }
  }
  // down an open trade route from a sick ally
  for (const s of routes(side).filter(hasVirus)) {
    if (Math.random() >= ROUTE_SPREAD) continue;
    const open = G.cities.filter(c => c.owner === side && !c.sick && !countD(c, 'quarantine'));
    if (open.length) { open[Math.floor(Math.random() * open.length)].sick = true; notes.push(t('vRoute', { team: tn(s) })); }
  }
  for (const c of G.cities.filter(c => c.sick)) for (const u of here(c)) u.sick = Math.max(u.sick || 0, VIRUS_TURNS);
  // fallout hurts the units standing in it like a virus does, without making
  // them sick: the first try did, and a sick unit carried a real virus into
  // the city, so the fallout never wore off without a hospital
  for (const c of G.cities.filter(c => c.hot)) for (const u of here(c)) {
    const lose = r1(Math.min(VIRUS_HURT, u.hp - VIRUS_FLOOR));
    if (lose > 0) { u.hp = r1(u.hp - lose); fx.push({ kind: 'num', x: u.x, y: u.y, text: '-' + fmt(lose), t0: performance.now(), dur: 900 }); }
  }
  for (const u of G.units.filter(u => u.side === side && u.sick > 0)) {
    u.sick--;
    const lose = r1(Math.min(VIRUS_HURT, u.hp - VIRUS_FLOOR));
    if (lose > 0) { u.hp = r1(u.hp - lose); fx.push({ kind: 'num', x: u.x, y: u.y, text: '-' + fmt(lose), t0: performance.now(), dur: 900 }); }
  }
  return notes;
}
// The computer fills its empty districts: industrial first, then a hospital
// and a quarantine.
// and a quarantine. A sick city with no hospital gets one first. It pays
// for them like you do and keeps 2 money for units.
function cpuDistricts(side) {
  for (const c of G.cities.filter(c => c.owner === side)) for (let i = 0; i < 4; i++) {
    if (c.d[i]) continue;
    const want = c.sick && !countD(c, 'hospital') ? ['hospital'] : ['industrial', 'industrial', 'hospital', 'quarantine'];
    const k = want.find(k => countD(c, k) < want.filter(w => w === k).length);
    const cost = dCost(c);
    if (!k || (cost && G.money[side] - cost < 2)) continue;
    G.money[side] = r1(G.money[side] - cost); c.d[i] = k; c.dFree = false;
  }
}
function startTurn(side) {
  G.side = side; G.soured = {};
  if (isHuman(side)) G.view = side;
  const got = isHuman(side) ? income(side) : r1(income(side) * lvl().pay);
  G.money[side] = r1(G.money[side] + got);
  const notes = [];
  for (const u of G.units.filter(u => u.side !== side)) u.aaShot = false;
  for (const u of G.units.filter(u => u.side === side)) {
    u.moved = false; u.acted = false; u.fresh = false;
    if (UNITS[u.type].air === 'plane') {
      if (u.landed && !landsAt(side, u.x, u.y)) u.landed = false;   // its runway's city was taken
      if (u.landed) { u.fuel = FUEL; u.spent = false; }
      else if (!u.flew) u.fuel -= CIRCLE;   // circling in place still burns fuel; only helicopters can hover
      u.flew = false;
    }
    // the artillery gun reloads through the turn after it fires
    u.reloading = u.reload > 0;
    if (u.reloading) { u.reload--; u.acted = u.moved = true; }
    if (u.burn > 0) {
      u.burn--; u.hp = r1(u.hp - BURN);
      fx.push({ kind: 'num', x: u.x, y: u.y, text: '-' + fmt(BURN), t0: performance.now(), dur: 900 });
    }
  }
  notes.push(...nukeTurn(side));
  notes.push(...viruses(side));
  if (!isHuman(side)) { cpuDistricts(side); for (const s of TEAMS.filter(s => s !== side && allied(side, s))) lockRoute(side, s, hasVirus(s)); }
  hospitals(side);
  for (const u of G.units.filter(u => u.side === side && UNITS[u.type].deck)) for (const o of u.cargo) { o.fuel = FUEL; o.moved = o.acted = false; o.flew = false; o.spent = false; }
  for (const r of RUNWAYS.filter(r => rwOwner(r) === side)) for (const o of parkedOn(r)) { o.fuel = FUEL; o.moved = o.acted = false; o.flew = false; o.spent = false; }
  for (const u of G.units.filter(u => u.side === side && u.cargo && UNITS[u.type].heals)) for (const o of u.cargo) o.hp = Math.min(UNITS[o.type].hp, r1(o.hp + UNITS[u.type].heals));
  for (const u of G.units.filter(u => u.side === side)) {
    if (UNITS[u.type].air === 'plane' && !u.landed && u.fuel <= 0) notes.push(remove(u, 'crashed'));
    else if (u.hp <= 0) notes.push(remove(u, 'burnedOut'));
  }
  if (isHuman(side)) {
    sel = null;
    const line = humans().length > 1 ? t('teamYourTurn', { team: tn(side), m: fmt(got) }) : t('yourTurn', { m: fmt(got) });
    showBanner(line);
    log([line, ...notes].join(' '));
    save();
  }
  checkEnd();
  render();
}
// Takes a unit off the map with a boom, counts it, and returns the line to show.
function remove(u, why) {
  rec({ k: 'x', id: u.id, boom: 1 });
  G.units = G.units.filter(o => o !== u);
  fx.push({ kind: 'boom', x: u.x, y: u.y, t0: performance.now() + 220, dur: 600 });
  setTimeout(() => sfx('boom'), 220);
  G.stats[u.side].lost += 1 + (u.cargo?.length || 0);
  if (sel?.unit === u || sel?.drop?.tr === u) sel = null;
  if (u.cargo?.length) why += 'Full';    // the units inside go down with it
  return why.startsWith('knocked') ? t(why, { b: UNITS[u.type].name.toLowerCase(), n: u.cargo?.length }) : t(why, { unit: UNITS[u.type].name.toLowerCase(), n: u.cargo?.length });
}
// Units face up, down, left or right only. Decided 4 Nov: turned at in-between
// angles, his drawings came out jagged.
const face = (dx, dy) => Math.round(Math.atan2(dx, -dy) / (Math.PI / 2)) * (Math.PI / 2);
function moveUnit(u, x, y) {
  const R = UNITS[u.type];
  if (R.air === 'plane') { u.fuel -= dist(u, { x, y }); u.flew = true; }
  u.ang = face(x - u.x, y - u.y);
  u.x = x; u.y = y; u.moved = true;
  rec({ k: 'm', id: u.id, x, y, ang: u.ang });
  const c = cityAt(x, y);
  if (R.air === 'plane') u.landed = landsAt(u.side, x, y);
  // only ground units take cities
  if (!R.air && c && c.owner !== u.side) {
    const was = c.owner; c.owner = u.side;
    if (was) sour(u.side, was);
    G.stats[u.side].taken++;
    const msgs = [was ? t('tookFrom', { a: tn(u.side), b: tn(was) }) : t('took', { a: tn(u.side) })];
    sfx(was && isHuman(was) && !isHuman(u.side) ? 'lose' : 'take');
    for (const p of G.units.filter(p => p.x === x && p.y === y && p.landed && p.side !== u.side)) msgs.push(remove(p, 'caught'));
    for (const r of RUNWAYS.filter(r => r.cx === x && r.cy === y)) {   // and the planes parked on its runway
      for (const p of parkedOn(r)) { p.x = r.sq[0][0]; p.y = r.sq[0][1]; msgs.push(remove(p, 'caught')); }
      parkedOn(r).length = 0;
    }
    log(msgs.join(' '));
  }
  const aa = aaReact(u);
  if (aa) log(aa);
  if (G.units.includes(u)) board(u);
  if (G.units.includes(u) && R.air === 'plane' && !u.landed) {   // onto your carrier's deck
    const cr = G.units.find(o => UNITS[o.type].deck && covers(o, x, y));
    if (cr && canLoad(cr, u)) { rec({ k: 'x', id: u.id }); G.units = G.units.filter(o => o !== u); cr.cargo.push(u); u.moved = u.acted = true; u.fuel = FUEL; log(t('onDeck', { a: R.name })); sfx('click'); }
  }
  const rw = R.air === 'plane' && G.units.includes(u) && runwayAt(x, y);   // onto your runway
  if (rw && canPark(rw, u)) {
    rec({ k: 'x', id: u.id }); G.units = G.units.filter(o => o !== u); parkedOn(rw).push(u);
    u.moved = u.acted = true; u.fuel = FUEL; u.landed = true;
    if (sel?.unit === u) sel = { runway: rw };
    log(t('parked', { a: R.name })); sfx('click');
  }
  checkEnd();
}
// A plane on a carrier takes off from a free square of the deck. It can fly
// this turn unless it landed this turn.
function deckSpot(cr) { return cells(cr).map(([x, y]) => ({ x, y })).find(p => inMap(p.x, p.y) && !unitAt(p.x, p.y, 'air')); }
function takeOffRw(r, i) {
  const p = rwSpot(r); if (!p) return;
  const o = parkedOn(r).splice(i, 1)[0];
  o.x = o.px = p.x; o.y = o.py = p.y; o.landed = true; G.units.push(o); rec({ k: 'b', u: { ...o } });
  log(t('tookOff', { a: UNITS[o.type].name })); sfx('click'); saveLocal();
}
function takeOff(cr, i) {
  const p = deckSpot(cr); if (!p) return;
  const o = cr.cargo.splice(i, 1)[0];
  o.x = o.px = p.x; o.y = o.py = p.y; o.landed = false; o.ang = cr.ang; G.units.push(o); rec({ k: 'b', u: { ...o } });
  log(t('tookOff', { a: UNITS[o.type].name })); sfx('click'); saveLocal();
}
// After a move: a unit that ends under your transport gets in, and a
// transport that ends over one of your units picks it up.
function board(u) {
  const ship = !UNITS[u.type].air && !UNITS[u.type].len ? G.units.find(s => s !== u && cargoShip(s) && covers(s, u.x, u.y)) : null;
  const tr = UNITS[u.type].holds ? u : ship || unitAt(u.x, u.y, 'air'), o = tr === u ? unitAt(u.x, u.y, 'ground') : u;
  if (!o || !canLoad(tr, o)) return;
  G.units = G.units.filter(x => x !== o); tr.cargo.push(o); o.moved = o.acted = true; rec({ k: 'x', id: o.id });
  log(t('gotIn', { a: UNITS[o.type].name, b: UNITS[tr.type].name.toLowerCase() })); sfx('click');
}
// where the units inside can get out: a free land square next to it, or under it
function dropSpots(tr) {
  if (UNITS[tr.type].air === 'plane' && !tr.landed) return [];
  if (cargoShip(tr)) {
    const seen = new Map();
    for (const [x, y] of cells(tr)) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const p = { x: x + dx, y: y + dy };
      if (inMap(p.x, p.y) && moveCost(tileAt(p.x, p.y)) < Infinity && !unitAt(p.x, p.y, 'ground') && (!cityAt(p.x, p.y)?.owner || cityAt(p.x, p.y).owner === tr.side)) seen.set(p.x + ',' + p.y, p);
    }
    return [...seen.values()];
  }
  return [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ x: tr.x + dx, y: tr.y + dy }))
    .filter(p => inMap(p.x, p.y) && moveCost(tileAt(p.x, p.y)) < Infinity && !unitAt(p.x, p.y, 'ground') && (!cityAt(p.x, p.y)?.owner || cityAt(p.x, p.y).owner === tr.side));
}
function dropOff(tr, i, p) {
  const o = tr.cargo.splice(i, 1)[0];
  o.x = o.px = p.x; o.y = o.py = p.y; o.moved = o.acted = true; G.units.push(o); rec({ k: 'b', u: { ...o } });
  log(t('gotOut', { a: UNITS[o.type].name })); sfx('click'); saveLocal();
}
function fire(a, b) {
  sour(a.side, b.side);
  const aa = aaReact(a);
  if (!G.units.includes(a) || G.over) { if (aa) log(aa); return; }
  const R = UNITS[a.type], d = dmgTo(R, b), wasAir = isAir(b);
  a.ang = face(b.x - a.x, b.y - a.y);
  a.acted = true; a.moved = true;
  if (R.reload) a.reload = 1;
  b.hp = r1(b.hp - d);
  fx.push({ kind: 'shot', x0: a.x, y0: a.y, x1: b.x, y1: b.y, t0: performance.now(), dur: 260 });
  rec({ k: 'f', a: a.id, ang: a.ang, x0: a.x, y0: a.y, x1: b.x, y1: b.y, d });
  fx.push({ kind: 'num', x: b.x, y: b.y, text: '-' + fmt(d), t0: performance.now() + 200, dur: 900 });
  sfx('shot');
  let msg = (aa ? aa + ' ' : '') + t('hit', { a: R.name, b: UNITS[b.type].name.toLowerCase() });
  if (b.hp <= 0) { msg += ' ' + remove(b, 'knocked'); G.stats[a.side].killed++; }
  else if (R.fire && !wasAir) { b.burn = BURN_TURNS; msg += ' ' + t('onFire'); }
  if (R.nuke && !wasAir) msg += ' ' + nuke(a, b.x, b.y);
  log(msg);
  checkEnd();
}
// The nuclear bomb: the target already took the full 15 in fire(); every
// other unit on the ground or water within 1 square (corners too) takes
// NUKE_SPLASH, whoever's it is, and cities there get fallout.
function nuke(a, x, y) {
  a.spent = true;
  const near = (px, py) => Math.abs(px - x) <= 1 && Math.abs(py - y) <= 1;
  const hits = [], notes = [];
  for (const o of G.units.filter(o => !isAir(o) && cells(o).some(([px, py]) => near(px, py)) && !cells(o).some(([px, py]) => px === x && py === y))) {
    const d = r1(NUKE_SPLASH * (UNITS[o.type].fixed ? .5 : 1));
    o.hp = r1(o.hp - d); hits.push({ x: o.x, y: o.y, d });
    fx.push({ kind: 'num', x: o.x, y: o.y, text: '-' + fmt(d), t0: performance.now() + 350, dur: 900 });
    if (o.hp <= 0) { notes.push(remove(o, 'knocked')); if (!allied(o.side, a.side)) G.stats[a.side].killed++; }
  }
  for (const c of G.cities.filter(c => near(c.x, c.y))) c.hot = FALLOUT_TURNS;
  blast(x, y);
  rec({ k: 'n', x, y, hits });
  return [t('nukeHit', { n: hits.length + 1 }), ...notes, usedNuke(a.side)].filter(Boolean).join(' ');
}
// A nuclear missile or a reactor going up: damage by how close (BANDS), to
// every unit on the ground, the water or in the air, any team's.
function bigBlast(x, y, D, Rr, side) {
  const hits = [], notes = [];
  for (const o of G.units.filter(o => Math.min(...cells(o).map(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)))) <= Rr)) {
    const d = Math.min(...cells(o).map(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y))));
    const k = BANDS.find(([f]) => d <= Rr * f)[1];
    const dmg = r1(D * k * (UNITS[o.type].fixed ? .5 : 1));
    o.hp = r1(o.hp - dmg); hits.push(o);
    fx.push({ kind: 'num', x: o.x, y: o.y, text: '-' + fmt(dmg), t0: performance.now() + 350, dur: 1100 });
    if (o.hp <= 0) { notes.push(remove(o, 'knocked')); if (side && !allied(o.side, side)) G.stats[side].killed++; }
  }
  for (const c of G.cities.filter(c => cheb(c, { x, y }) <= Rr)) c.hot = FALLOUT_TURNS;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inMap(x + dx, y + dy)) fx.push({ kind: 'boom', x: x + dx, y: y + dy, t0: performance.now() + (Math.abs(dx) + Math.abs(dy)) * 60, dur: 1000 });
  sfx('boom'); setTimeout(() => sfx('boom'), 200); setTimeout(() => sfx('boom'), 420);
  rec({ k: 'N', x, y });
  return { n: hits.length, notes };
}
function usedNuke(side) {
  (G.nuked = G.nuked || {})[side] = 1;
  const first = !G.race; G.race = 1;
  return first ? t('raceOn') : '';
}
// at the start of a team's turn: its missiles fly on, and its reactors may blow
function nukeTurn(side) {
  const notes = [];
  for (const m of G.units.filter(u => u.side === side && UNITS[u.type].air === 'missile')) {
    if (m.left <= 1) {
      G.units = G.units.filter(o => o !== m); rec({ k: 'x', id: m.id });
      const R = UNITS[m.type], b = bigBlast(m.tx, m.ty, R.boomD, R.boomR, side);
      notes.push(t('missileHit', { n: b.n }), ...b.notes);
    } else {
      const nx = Math.round(m.x + (m.tx - m.x) / m.left), ny = Math.round(m.y + (m.ty - m.y) / m.left);
      m.ang = face(nx - m.x, ny - m.y); m.x = nx; m.y = ny; m.left--;
      rec({ k: 'm', id: m.id, x: nx, y: ny, ang: m.ang });
      const aa = aaReact(m); if (aa) notes.push(aa);
      if (!G.units.includes(m)) notes.push(t('missileDown'));
    }
    m.moved = m.acted = true;
  }
  for (const r of G.units.filter(u => u.side === side && UNITS[u.type].reactor)) {
    if (Math.random() >= REACTOR_RISK[r.power || 1]) continue;
    G.units = G.units.filter(o => o !== r); rec({ k: 'x', id: r.id });
    const R = UNITS[r.type], b = bigBlast(r.x, r.y, R.boomD, R.boomR, null);
    notes.push(t('reactorBoom'), ...b.notes);
  }
  return notes;
}
function launch(silo, x, y) {
  const d = cheb(silo, { x, y }), n = missileTurns(d);
  const m = mkUnit('nuclearMissile', silo.side, silo.x, silo.y);
  m.tx = x; m.ty = y; m.left = n; m.moved = m.acted = m.fresh = true; m.ang = face(x - silo.x, y - silo.y);
  silo.loaded = false; silo.acted = silo.moved = true;
  G.units.push(m); rec({ k: 'b', u: { ...m } });
  const race = usedNuke(silo.side);
  log([t('launched', { team: tn(silo.side), n }), race].filter(Boolean).join(' ')); sfx('boom');
}
// Building a nuke while in a treaty breaks it: everyone else likes the
// breaker less and each other more.
function breakTreaty(side) {
  const others = TEAMS.filter(o => o !== side && !G.out[o]);
  for (const o of others) { const p = pk(o, side); G.rel[p] = Math.max(FOE, r1(rel(o, side) - 1)); if (G.rel[p] <= FOE) G.locked[p] = 1; }
  for (const a of others) for (const b of others) if (a < b) G.rel[pk(a, b)] = Math.min(G.locked[pk(a, b)] ? 0 : ALLY, r1(rel(a, b) + STEP));
  for (const k of Object.keys(G.treaty || {})) if (k.split('|').includes(side)) delete G.treaty[k];
  log(t('brokeTreaty', { team: tn(side) }));
}
function blast(x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) fx.push({ kind: 'boom', x: x + dx, y: y + dy, t0: performance.now() + (dx || dy ? 150 : 0), dur: 900 });
  sfx('boom'); setTimeout(() => sfx('boom'), 180);
}
// AA units fire on their own at an aircraft from a team that doesn't like
// them (score below 0) when it comes into range, once each enemy turn. Called
// when an aircraft moves, and before it fires (fire() lowers the score first,
// so a neutral plane's first strike sets the AA off). Returns what happened.
function aaReact(plane) {
  const msgs = [];
  if (!isAir(plane)) return '';
  for (const g of G.units.filter(g => g.side !== plane.side && AA_AUTO.includes(g.type) && !g.aaShot && (rel(g.side, plane.side) < 0 || (UNITS[plane.type].air === 'missile' && !allied(g.side, plane.side))))) {
    if (!G.units.includes(plane) || G.over) break;
    const R = UNITS[g.type];
    if (dist(g, plane) > R.rng) continue;
    g.aaShot = true;
    const d = dmgTo(R, plane);
    g.ang = face(plane.x - g.x, plane.y - g.y);
    plane.hp = r1(plane.hp - d);
    fx.push({ kind: 'shot', x0: g.x, y0: g.y, x1: plane.x, y1: plane.y, t0: performance.now(), dur: 260 });
    rec({ k: 'f', a: g.id, ang: g.ang, x0: g.x, y0: g.y, x1: plane.x, y1: plane.y, d });
    fx.push({ kind: 'num', x: plane.x, y: plane.y, text: '-' + fmt(d), t0: performance.now() + 200, dur: 900 });
    sfx('shot');
    let msg = t('aaFired', { a: R.name, b: UNITS[plane.type].name.toLowerCase() });
    if (plane.hp <= 0) { msg += ' ' + remove(plane, 'knocked'); G.stats[g.side].killed++; }
    msgs.push(msg);
  }
  checkEnd();
  return msgs.join(' ');
}
const alive = s => G.units.some(u => u.side === s) || G.cities.some(c => c.owner === s);
function checkEnd() {
  if (G.over) return;
  for (const s of TEAMS) if (!G.out[s] && !alive(s)) { G.out[s] = 1; log(t('teamOut', { team: tn(s) })); }
  const live = TEAMS.filter(s => !G.out[s]), hum = humans();
  if (hum.length && !hum.some(s => !G.out[s])) return end([]);
  const friends = list => list.every(a => list.every(b => allied(a, b)));
  if (friends(live)) return end(live, live.length > 1 ? 'wonAllies' : 'wonLast');
  const owners = [...new Set(G.cities.map(c => c.owner))];
  if (!owners.includes(null) && friends(owners)) end(owners, owners.length > 1 ? 'wonAllies' : 'wonAll');
}
const listNames = list => list.map(tn).reduce((a, b, i, all) => i === all.length - 1 ? t('and', { a, b }) : a + ', ' + b);
function end(winners, why, loaded = false) {
  G.over = true; G.won = winners; G.why = why;
  if (!loaded) save();
  const hum = humans(), winHum = ONLINE ? winners.filter(s => s === ONLINE.me) : winners.filter(isHuman);
  const head = !winHum.length ? t('lost') : hum.length === 1 ? t('won') : t('teamsWon', { teams: listNames(winHum) });
  const sub = !winHum.length ? t('lostWhy') : t(why);
  const lines = (hum.length ? hum : TEAMS).map(s => `<li>${t('statTeam', { team: tn(s), c: G.stats[s].taken, k: G.stats[s].killed, l: G.stats[s].lost })}</li>`).join('');
  setTimeout(() => {
    cardShow(`<h2>${head}</h2><p>${sub}</p><ul><li>${t('statTurns', { n: G.turn })}</li>${lines}</ul>
      <div class="row"><a class="btn quiet" href="../">${t('back')}</a><button class="btn" id="again">${t('playAgain')}</button></div>`);
    $('#again').onclick = () => { if (ONLINE) location.href = location.pathname; else setupCard(); };
    sfx(winHum.length ? 'win' : 'lose');
  }, 900);
}

// ---------- whose turn ----------
function begin(side) {
  if (G.over) return;
  if (!isHuman(side)) { cpuTurn(side); return; }
  if (ONLINE) {   // a friend's team: save the game for them and wait
    G.side = side;
    if (side === ONLINE.me) { startTurn(side); seeHome(side); return; }
    G.waiting = true; sel = null; G.view = ONLINE.me;
    onlineSave().then(watchOnline); log(t('waitBody', { team: tn(side) })); render(); return;
  }
  const go = () => { startTurn(side); seeHome(side); };
  // with more than one player on the device, hand it over first
  if (humans().filter(s => !G.out[s]).length > 1) {
    G.side = side; render();
    cardShow(`<h2>${t('passTitle', { team: tn(side) })}</h2><p>${t('passBody', { team: tn(side) })}</p><div class="row"><button class="btn" id="go">${t('startTurn')}</button></div>`);
    $('#go').onclick = () => { cardHide(); go(); };
  } else go();
}
function nextTurn() {
  if (G.over) return;
  let i = TEAMS.indexOf(G.side);
  for (let k = 0; k < TEAMS.length; k++) { i = (i + 1) % TEAMS.length; if (i === 0) { G.turn++; for (const c of G.cities) if (c.hot) c.hot--; } if (!G.out[TEAMS[i]]) break; }
  begin(TEAMS[i]);
}
const myTurn = () => G && !G.over && !busy && isHuman(G.side) && G.side === G.view && (!ONLINE || (G.side === ONLINE.me && !G.waiting));

// ---------- the player ----------
function tapTile(x, y) {
  if (G?.editing) { makerTap(x, y); return; }
  if (!myTurn()) return;
  const me = G.side;
  cursor = { x, y };
  const here = unitsAt(x, y), c = cityAt(x, y), rw = runwayAt(x, y);
  if (sel?.drop) {
    const d = sel.drop, p = dropSpots(d.tr).find(p => p.x === x && p.y === y);
    sel = { unit: d.tr };
    if (p) { dropOff(d.tr, d.i, p); render(); return; }
  }
  if (sel?.aim && sel.unit.side === me) {
    const s = sel.unit;
    if (cheb(s, { x, y }) <= UNITS[s.type].rng) { launch(s, x, y); sel = null; saveLocal(); render(); return; }
    log(t('siloAimFar', { n: UNITS[s.type].rng })); render(); return;
  }
  if (sel?.unit && sel.unit.side === me) {
    const s = sel.unit, ts = targetsFrom(s, s.x, s.y);
    const tg = here.find(o => ts.includes(o));
    if (tg) { fire(s, tg); afterAct(s); return; }
    if (reach(s).get(x + ',' + y)) { moveUnit(s, x, y); afterAct(s); return; }
  }
  // Tapping the same square again steps through what's there: the air unit,
  // then the ground unit, then the city (to buy).
  const stack = [...here, ...(c ? [c] : []), ...(rw ? [rw] : [])];
  const cur = sel ? stack.indexOf(sel.unit || sel.city || sel.runway) : -1;
  const next = cur === -1 ? stack[0] : stack[(cur + 1) % stack.length];
  sel = !next ? null : next.hp !== undefined ? { unit: next } : next.sq ? { runway: next } : { city: next };
  if (!sel && G.creative && spawnKinds(x, y).length) sel = { spawn: { x, y, side: G.side } };
  if (!sel && (canBuildNear(x, y) || canBuildSea(x, y))) sel = { build: { x, y, sea: tileAt(x, y) === 'w' } };
  if (sel?.unit?.side === me) sfx('click');
  render();
  // on a phone the panel is under the map: slide it up so the shop is in reach
  if (sel?.city || sel?.build) { const r = $('#info').getBoundingClientRect(); if (r.top > window.innerHeight * .6) $('#info').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
// Decided 14 Nov: a game on this device saved only at the start of each of
// your turns, so a turn in progress was lost if the page closed. It now also
// saves after each move, shot, buy and drop-off (online games save at the end
// of each turn, for the other players).
function saveLocal() { if (G && !ONLINE && !busy) save(); }
function afterAct(u) {
  saveLocal();
  if (G.over) { sel = null; render(); return; }
  if (!G.units.includes(u)) { sel = null; render(); return; }
  if (!u.acted && targetsFrom(u, u.x, u.y).length) sel = { unit: u };
  else { u.acted = true; u.moved = true; sel = null; }
  render();
}
// A new ground unit goes on the city, or on a free square next to it. Decided
// 4 Nov: with only the city square, a unit parked there blocked buying, and in
// a test game the computer sat on 70 money it couldn't spend. Aircraft start
// on the city itself (planes landed), so they need its air spot free.
function spot(c, layer = 'ground') {
  if (layer === 'air') return unitAt(c.x, c.y, 'air') ? null : c;
  if (!unitAt(c.x, c.y, 'ground')) return c;
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const x = c.x + dx, y = c.y + dy;
    if (moveCost(tileAt(x, y)) < Infinity && !unitAt(x, y, 'ground')) return { x, y };
  }
  return null;
}
const layerOfType = k => UNITS[k].air ? 'air' : 'ground';
// An empty land square touching one of your units (corners count).
function canBuildNear(x, y, side = G.side) {
  if (moveCost(tileAt(x, y)) === Infinity || unitAt(x, y, 'ground') || cityAt(x, y)) return false;
  return G.units.some(u => u.side === side && Math.max(Math.abs(u.x - x), Math.abs(u.y - y)) === 1);
}
// An empty water square touching one of your units or cities (corners count).
function canBuildSea(x, y, side = G.side) {
  if (tileAt(x, y) !== 'w' || unitAt(x, y, 'ground')) return false;
  const touch = o => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) === 1;
  return G.units.some(u => u.side === side && !UNITS[u.type].air && touch(u)) || G.cities.some(c => c.owner === side && touch(c));
}
const shipFace = (k, x, y) => FACES.find(a => shipFits(k, x, y, a, null));
const underFire = (x, y, side = G.side) => G.units.some(e => !allied(e.side, side) && UNITS[e.type].hits.includes('G') && gap(e, x, y) <= groundRange(UNITS[e.type]));
// Why a team can't buy a nuke right now ('' if it can). A treaty doesn't stop
// it: buying through one breaks it (buy asks first).
const nukeBlock = (side, type) => type === 'nuclearSilo' && !G.creative && !(G.hadBomber || {})[side] ? 'needBomber' : '';
// Decided 24 Nov, his ask: creative mode, "unlimited money, you can spawn in
// anything", for trying out units and for fun. Players' money is topped up to
// CREATIVE_MONEY after every action (render), and an empty square opens
// "Put a unit here" with every unit that fits there, for any team in the game,
// ready to move at once. The computer teams play as normal, with normal money.
const CREATIVE_MONEY = 99999;
function spawnKinds(x, y) {
  const ch = tileAt(x, y), air = AIR.filter(k => !unitAt(x, y, 'air'));
  if (ch === 'w') return [...SHIPS.filter(k => !unitAt(x, y, 'ground') && shipFace(k, x, y) !== undefined), ...air];
  if (moveCost(ch) === Infinity) return air;
  const ground = unitAt(x, y, 'ground') ? [] : [...SHOP_GROUPS[0][1], ...SHOP_GROUPS[1][1], ...SHOP_GROUPS[3][1]];
  return [...ground, ...air];
}
function spawnUnit(type, side, x, y) {
  if (!G.creative || !myTurn() || !spawnKinds(x, y).includes(type)) return;
  const u = mkUnit(type, side, x, y);
  if (UNITS[type].len) u.ang = shipFace(type, x, y);
  G.units.push(u); rec({ k: 'b', u: { ...u } }); saveLocal();
  log(t('placed', { unit: UNITS[type].name.toLowerCase() })); sfx('buy');
  sel = { unit: u }; render();
}
function askBreak(go) {
  cardShow(`<h2>${t('breakTitle')}</h2><p>${t('breakBody')}</p><div class="row"><button class="btn quiet" id="bkNo">${t('cancel')}</button><button class="btn" id="bkYes">${t('breakYes')}</button></div>`);
  $('#bkNo').onclick = cardHide;
  $('#bkYes').onclick = () => { cardHide(); breakTreaty(G.side); go(); };
}
function buy(type, sure = false) {
  if (!myTurn()) return;
  const me = G.side, R = UNITS[type];
  if (nukeBlock(me, type)) return;
  if (NUKE_KINDS.includes(type) && inTreaty(me) && !sure) { askBreak(() => buy(type, true)); return; }
  let p = null;
  if (sel?.build) {
    const b = sel.build;
    if (underFire(b.x, b.y)) return;
    if (b.sea ? !SHIPS.includes(type) || !canBuildSea(b.x, b.y) || shipFace(type, b.x, b.y) === undefined : !FIELD_GUNS.includes(type) || !canBuildNear(b.x, b.y)) return;
    p = b;
  } else {
    const c = sel?.city;
    if (!c || c.owner !== me) return;
    p = spot(c, layerOfType(type));
  }
  if (!p || G.money[me] < R.cost) return;
  G.money[me] = r1(G.money[me] - R.cost);
  const u = mkUnit(type, me, p.x, p.y); u.moved = u.acted = u.fresh = true;
  if (R.len) u.ang = shipFace(type, p.x, p.y);
  G.units.push(u); rec({ k: 'b', u: { ...u } }); saveLocal();
  log(t('bought', { unit: R.name.toLowerCase() })); sfx('buy');
  if (sel.build) sel = { unit: u };
  render();
}
// a missile goes into the silo; it's a nuke, so a treaty asks first
function loadSilo(silo, sure = false) {
  if (!myTurn() || silo.side !== G.side || silo.loaded) return;
  const cost = UNITS.nuclearMissile.cost;
  if (G.money[G.side] < cost) return;
  if (inTreaty(G.side) && !sure) { askBreak(() => loadSilo(silo, true)); return; }
  G.money[G.side] = r1(G.money[G.side] - cost); silo.loaded = true;
  rec({ k: 'l', id: silo.id }); saveLocal(); sfx('buy'); log(t('bought', { unit: UNITS.nuclearMissile.name.toLowerCase() })); render();
}

// ---------- the computer ----------
// Decided 5 Nov: a computer team leaves neutral teams alone while there are
// free cities to take; it fights teams that don't like it (score below 0), and
// once every city has an owner it goes after anyone who isn't its ally.
const sleep = ms => new Promise(r => setTimeout(r, ms));
function fairGame(me, other) {
  if (other === me || allied(me, other)) return false;
  if (THREAT && THREAT.has(other) && !(G.nuked || {})[other]) return false;   // the standoff
  return rel(me, other) < 0 || !G.cities.some(c => !c.owner);
}
// Decided 14 Nov, his catch: the computer teams didn't build ships, so on his
// island map they could only fight with planes. Now each one may build one
// ship a turn (from the turn its aircraft start, with its city-buy chance),
// on open water touching its units or cities, out of enemy fire. Mostly
// destroyers, cruisers with more money, a battleship now and then, and one
// carrier when it can spare the money (its planes land on it to fill up and
// take off again each turn). At most one ship for
// every two cities it owns, plus one, so the sea doesn't fill up.
// Decided 14 Nov, his next ask: the computer uses trade ships too. On his map
// an army runs out of things to do once its own island is taken. Then the
// computer builds a trade ship beside those units (armed if others have
// planes), walks them aboard, sails toward cities it can take, and drops
// them on that coast.
const cityGoal = (me, c) => c.owner !== me && (!c.owner || fairGame(me, c.owner));
// ground units with nothing left to take on their own island
const stranded = me => G.units.filter(u => u.side === me && !UNITS[u.type].air && !UNITS[u.type].len && !UNITS[u.type].fixed
  && !G.cities.some(c => cityGoal(me, c) && landOf(c.x, c.y) === landOf(u.x, u.y)));
function cpuTrade(me) {
  if (G.units.some(u => u.side === me && cargoShip(u))) return false;
  const stuck = stranded(me); if (stuck.length < 2) return false;
  const otherAir = G.units.some(u => !allied(u.side, me) && UNITS[u.type].air);
  const k = otherAir && Math.random() < .5 ? 'armedTradeShip' : 'tradeShip';
  if (G.money[me] < UNITS[k].cost) return false;
  const spots = new Map();
  for (const o of stuck) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = o.x + dx, y = o.y + dy;
    if (inMap(x, y) && canBuildSea(x, y, me) && !underFire(x, y, me) && shipFace(k, x, y) !== undefined) spots.set(x + ',' + y, { x, y });
  }
  const list = [...spots.values()]; if (!list.length) return false;
  const p = list[Math.random() * list.length | 0];
  G.money[me] = r1(G.money[me] - UNITS[k].cost);
  const u = mkUnit(k, me, p.x, p.y); u.ang = shipFace(k, p.x, p.y); u.moved = u.acted = u.fresh = true;
  G.units.push(u); rec({ k: 'b', u: { ...u } });
  return true;
}
// A loaded trade ship next to land with cities to take lets everyone off.
function cpuUnload(me) {
  for (const sh of G.units.filter(u => u.side === me && cargoShip(u) && u.cargo.length)) {
    const spots = dropSpots(sh).filter(p => G.cities.some(c => cityGoal(me, c) && landOf(c.x, c.y) === landOf(p.x, p.y)));
    while (sh.cargo.length && spots.length) dropOff(sh, 0, spots.shift());
  }
}
// one nuclear bomber a team, counting the ones parked on runways and carriers
const hasNuke = me => G.units.some(u => u.side === me && (UNITS[u.type].nuke || u.cargo?.some(o => UNITS[o.type].nuke)))
  || RUNWAYS.some(r => rwOwner(r) === me && parkedOn(r).some(o => UNITS[o.type].nuke));
function cpuShip(me) {
  if (G.turn < lvl().air) return;
  if (cpuTrade(me)) return;
  if (Math.random() >= lvl().buy * .5) return;
  const ships = G.units.filter(u => u.side === me && UNITS[u.type].len).length;
  if (ships >= Math.floor(G.cities.filter(c => c.owner === me).length / 2) + 1) return;
  const m = G.money[me];
  // Decided 14 Nov, his next ask: the computer uses carriers too. One carrier
  // per team, once it has money to spare and planes to put on it.
  const hasCarrier = G.units.some(u => u.side === me && UNITS[u.type].deck);
  const hasPlanes = G.units.some(u => u.side === me && AIR_ROOM[u.type]);
  const k = !hasCarrier && hasPlanes && m >= 24 && Math.random() < .3 ? 'carrier'
    : m >= 16 && Math.random() < .25 ? 'battleship' : m >= 9 && Math.random() < .5 ? 'cruiser' : 'destroyer';
  if (m < UNITS[k].cost) return;
  const spots = new Map();
  for (const o of [...G.units.filter(u => u.side === me && !UNITS[u.type].air), ...G.cities.filter(c => c.owner === me)])
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = o.x + dx, y = o.y + dy;
      if (inMap(x, y) && canBuildSea(x, y, me) && !underFire(x, y, me) && shipFace(k, x, y) !== undefined) spots.set(x + ',' + y, { x, y });
    }
  const list = [...spots.values()]; if (!list.length) return;
  const p = list[Math.random() * list.length | 0];
  G.money[me] = r1(m - UNITS[k].cost);
  const u = mkUnit(k, me, p.x, p.y); u.ang = shipFace(k, p.x, p.y); u.moved = u.acted = u.fresh = true;
  G.units.push(u); rec({ k: 'b', u: { ...u } });
}
async function cpuTurn(me) {
  busy = true; sel = null;
  startTurn(me);
  if (G.over) { busy = false; return; }
  THREAT = new Set(TEAMS.filter(hasThreat));
  showBanner(t('teamTurn', { team: tn(me) }));
  seeHome(me);
  render();
  await sleep(500);
  // buy: soldiers to spread out early, tanks and guns once there's money,
  // AA once others have aircraft, and some aircraft of its own after a few turns
  const otherAir = G.units.some(u => !allied(u.side, me) && UNITS[u.type].air);
  for (const c of G.cities.filter(c => c.owner === me)) {   // one a turn per city: two swamped the map with 41 units in a test game
    const can = SHOP.filter(k => !UNITS[k].holds && UNITS[k].cost <= G.money[me] && spot(c, layerOfType(k)));
    if (!can.length || Math.random() >= lvl().buy) continue;
    const near = G.units.some(u => fairGame(me, u.side) && dist(u, c) <= 4);
    let pick = can.includes('tank') && Math.random() < .55 ? 'tank' : 'soldier';
    if (near && can.includes('defenseGun') && Math.random() < .4) pick = 'defenseGun';
    if (can.includes('artillery') && G.money[me] >= 7 && Math.random() < .3) pick = 'artillery';
    if (can.includes('tankDestroyer') && Math.random() < .2) pick = 'tankDestroyer';
    if (otherAir && Math.random() < .3) pick = can.includes('missileAA') && G.money[me] >= 6 ? 'missileAA' : near && can.includes('aaGun') ? 'aaGun' : 'aaTank';
    if (G.turn > lvl().air && Math.random() < .3) { const air = AIR.filter(k => can.includes(k) && !UNITS[k].nuke); if (air.length) pick = air[Math.random() * air.length | 0]; }
    if (G.turn > lvl().air + 10 && can.includes('nuclearBomber') && G.money[me] >= 16 && Math.random() < (G.race ? .3 : .08) && !hasNuke(me) && !inTreaty(me)) pick = 'nuclearBomber';
    if (G.race && can.includes('nuclearSilo') && !nukeBlock(me, 'nuclearSilo') && !inTreaty(me) && G.money[me] >= 34 && Math.random() < .3 && !G.units.some(u => u.side === me && UNITS[u.type].silo)) pick = 'nuclearSilo';
    if (can.includes('nuclearReactor') && G.money[me] >= 26 && Math.random() < .15 && !G.units.some(u => u.side === me && UNITS[u.type].reactor)) pick = 'nuclearReactor';
    if (!can.includes(pick)) pick = can[0];
    const p = spot(c, layerOfType(pick));
    G.money[me] = r1(G.money[me] - UNITS[pick].cost);
    const u = mkUnit(pick, me, p.x, p.y); u.moved = u.acted = u.fresh = true; G.units.push(u); rec({ k: 'b', u: { ...u } });
  }
  cpuShip(me);
  // planes on its carriers take off so they can fly this turn (they come back to land when low)
  for (const cr of G.units.filter(u => u.side === me && UNITS[u.type].deck)) while (cr.cargo.length && deckSpot(cr)) takeOff(cr, 0);
  for (const r of RUNWAYS.filter(r => rwOwner(r) === me)) while (parkedOn(r).length && rwSpot(r)) takeOffRw(r, 0);
  render();
  for (const u of G.units.filter(u => u.side === me && !u.fresh)) {
    if (G.over || !G.units.includes(u)) continue;
    const plan = cpuPlan(u);
    if (plan.move) { if (seeTile(u.x, u.y)) await sleep(380); seeTile(plan.move.x, plan.move.y); moveUnit(u, plan.move.x, plan.move.y); sfx('step'); render(); await sleep(260); }
    if (G.over) break;
    if (!G.units.includes(u)) continue;
    const tg = bestTarget(u);
    if (tg) { fire(u, tg); render(); await sleep(480); }
  }
  cpuUnload(me);
  cpuNukes(me);
  THREAT = null;
  // a plane that stayed over its own carrier lands on it
  for (const pl of G.units.filter(u => u.side === me && AIR_ROOM[u.type] && !u.landed)) {
    const cr = G.units.find(d => d.side === me && UNITS[d.type].deck && covers(d, pl.x, pl.y));
    if (cr && canLoad(cr, pl)) { rec({ k: 'x', id: pl.id }); G.units = G.units.filter(o => o !== pl); cr.cargo.push(pl); pl.fuel = FUEL; }
  }
  busy = false;
  if (G.over) return;
  nextTurn();
}
// The computer drops a nuke only on an enemy (-2), or on a team that has
// used one: nukes are mostly a threat.
const nukeOK = (me, s) => rel(me, s) <= FOE || !!(G.nuked || {})[s];
// its silos: load in an arms race (not in a treaty), and launch at an enemy
// it may nuke, where the blast catches the most of theirs and none of its own
function cpuNukes(me) {
  for (const silo of G.units.filter(u => u.side === me && UNITS[u.type].silo)) {
    if (!silo.loaded) {
      if (G.race && !inTreaty(me) && G.money[me] >= UNITS.nuclearMissile.cost + 2) { G.money[me] = r1(G.money[me] - UNITS.nuclearMissile.cost); silo.loaded = true; }
      continue;
    }
    const R = UNITS.nuclearMissile, foes = TEAMS.filter(s => s !== me && !G.out[s] && !allied(me, s) && nukeOK(me, s));
    if (!foes.length) continue;
    const spots = [...G.cities.filter(c => foes.includes(c.owner)), ...G.units.filter(o => foes.includes(o.side) && !isAir(o))].filter(o => cheb(silo, o) <= UNITS[silo.type].rng);
    let best = null, bestS = 2;
    for (const o of spots) {
      const sc = G.units.filter(e => cheb(e, o) <= R.boomR).reduce((n, e) => n + (foes.includes(e.side) ? 1 : allied(e.side, me) ? -4 : 0), 0)
        + G.cities.filter(c => cheb(c, o) <= R.boomR).reduce((n, c) => n + (foes.includes(c.owner) ? 1 : c.owner && allied(c.owner, me) ? -4 : 0), 0);
      if (sc > bestS) { bestS = sc; best = o; }
    }
    if (best) launch(silo, best.x, best.y);
  }
  for (const r of G.units.filter(u => u.side === me && UNITS[u.type].reactor)) r.power = G.money[me] < 6 ? 3 : 2;   // a little greedy when poor
}
function bestTarget(u) {
  const ts = targetsFrom(u, u.x, u.y).filter(o => fairGame(u.side, o.side));
  if (!ts.length) return null;
  const R = UNITS[u.type], kill = o => o.hp <= dmgTo(R, o);
  if (R.nuke) {   // the bomb hits round the target too: aim where it catches the most enemies and none of its own
    const around = o => G.units.filter(e => !isAir(e) && e !== o && Math.abs(e.x - o.x) <= 1 && Math.abs(e.y - o.y) <= 1);
    const worth = o => 1 + (o.hp >= 6 ? 1 : 0) + around(o).reduce((n, e) => n + (allied(e.side, u.side) ? -3 : 1), 0);
    const ground = ts.filter(o => !isAir(o) && nukeOK(u.side, o.side)).sort((a, b) => worth(b) - worth(a));
    if (ground.length && worth(ground[0]) >= 2) return ground[0];
    const air = ts.filter(isAir);
    return air.length ? air.sort((a, b) => a.hp - b.hp)[0] : null;
  }
  return ts.sort((a, b) => (kill(b) - kill(a)) || (a.hp - b.hp))[0];
}
function cpuPlan(u) {
  const me = u.side, opts = [{ x: u.x, y: u.y, stay: true }, ...reach(u).values()];
  const R = UNITS[u.type], plane = R.air === 'plane';
  const land = R.air || R.len ? -1 : landOf(u.x, u.y), here = o => R.air || R.len || landOf(o.x, o.y) === land;   // ground units: only what's on their own island
  // trade ships: loaded, head for cities to take; empty, head for the units waiting for a ride
  const goals = cargoShip(u) ? (u.cargo.length ? G.cities.filter(c => cityGoal(me, c)) : stranded(me))
    : R.len ? [] : G.cities.filter(c => c.owner !== me && (!c.owner || fairGame(me, c.owner)) && here(c));
  // ground units with nothing to take on their island walk to a trade ship with room
  const rides = !R.air && !R.len && !goals.length ? G.units.filter(sh => sh.side === me && cargoShip(sh) && canLoad(sh, u)).flatMap(sh => cells(sh).map(([x, y]) => ({ x, y }))) : [];
  const mine = G.cities.filter(c => c.owner === me);
  const prey = G.units.filter(o => fairGame(me, o.side) && (here(o) || (isAir(o) && canHit(R, o))));
  const threats = G.units.filter(o => !allied(o.side, me));
  let best = null, bestScore = -Infinity;
  for (const o of opts) {
    let s = 0;
    const ts = prey.filter(f => canHit(R, f) && reachGap(u, o.x, o.y, f) <= rangeTo(R, f));
    if (ts.length) s += 4 + Math.max(...ts.map(f => f.hp <= dmgTo(R, f) ? 5 : dmgTo(R, f)));
    const c = cityAt(o.x, o.y);
    if (!R.air && c && c.owner !== me) {
      if (!c.owner || fairGame(me, c.owner)) s += c.hq ? 12 : c.owner ? 9 : 7;
      else s -= 20;   // a neutral team's city: leave it
    }
    if (!R.air && c && c.owner === me && !R.fixed) s -= 2;   // step off its own cities so it can buy there; it banked 70+ money in a test game sitting on them
    const hunt = R.air ? prey.filter(f => canHit(R, f)) : cargoShip(u) ? [] : prey;   // trade ships don't go looking for a fight
    if (rides.length && tileAt(o.x, o.y) === 'w') s += 10;   // stepping aboard
    const nearGoal = Math.min(99, ...(R.air ? [] : goals.map(g => dist(g, o))), ...rides.map(g => dist(g, o)), ...hunt.map(f => dist(f, o) + 2));
    s -= nearGoal * .6;
    // planes: never strand itself, and head home to land when the tank is low
    // a deck square of its own carrier with room counts as home, like a city
    const deck = plane && AIR_ROOM[u.type] && G.units.find(d => d.side === me && UNITS[d.type].deck && covers(d, o.x, o.y) && used(d) + AIR_ROOM[u.type] <= UNITS[d.type].holds);
    const landing = plane && (landsAt(me, o.x, o.y) || !!deck);
    if (plane) {
      const left = u.fuel - dist(u, o) - (o.stay && !u.landed ? CIRCLE : 0);
      const decks = G.units.filter(d => d.side === me && UNITS[d.type].deck).flatMap(d => cells(d).map(([x, y]) => ({ x, y })));
      const strips = RUNWAYS.filter(r => cityAt(r.cx, r.cy)?.owner === me).flatMap(r => r.sq.map(([x, y]) => ({ x, y })));
      const home = Math.min(99, ...mine.map(m => dist(m, o)), ...decks.map(m => dist(m, o)), ...strips.map(m => dist(m, o)));
      if (landing) s += u.fuel < FUEL * .6 || u.spent ? 8 : 0;   // a dropped nuke goes home to load another
      else if (left < home) s -= 40;
      else if (left < home + 3) s -= 6;
    }
    const inAir = R.air === 'heli' || (plane && !landing);
    const danger = threats.filter(f => UNITS[f.type].hits.includes(inAir ? 'A' : 'G') && gap(f, o.x, o.y) <= (inAir ? UNITS[f.type].rng : groundRange(UNITS[f.type]))).length;
    s -= danger * (u.hp <= 1 ? 1.2 : .5);
    s += Math.random() * .3;
    if (s > bestScore) { bestScore = s; best = o; }
  }
  return { move: best && !best.stay ? best : null };
}

// ---------- his drawings, coloured and worn ----------
// Decided 4 Nov: the green parts take the team's colour, and the whole world
// is a worn, faded WW2 one: chunky pixels, grime, gunmetal greys.
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function blotMap(w, h, r, cell = 4) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = [];
  for (let i = 0; i < gw * gh; i++) g.push(r());
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy;
    const v = (i, j) => g[(iy + j) * gw + ix + i];
    return (v(0, 0) * (1 - ax) + v(1, 0) * ax) * (1 - ay) + (v(0, 1) * (1 - ax) + v(1, 1) * ax) * ay;
  };
}
function grime(data, w, h, seed, team) {
  const r = rng(seed), blot = blotMap(w, h, r);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (data[i + 3] < 128) { data[i + 3] = 0; continue; }
    let R = data[i], Gc = data[i + 1], B = data[i + 2];
    const mx = Math.max(R, Gc, B), mn = Math.min(R, Gc, B);
    if (team && Gc - R > 30 && Gc - B > 20) { const l = Gc / 190; R = team[0] * l; Gc = team[1] * l; B = team[2] * l; }
    else if (mx - mn < 20) { R = R * .62 + 14; Gc = Gc * .62 + 14; B = B * .62 + 14; }
    else { const m = (R + Gc + B) / 3; R = R * .55 + m * .45; Gc = Gc * .55 + m * .45; B = B * .55 + m * .45; }
    const m = (R + Gc + B) / 3;
    R = (R * .75 + m * .25) * 1.02; Gc = (Gc * .75 + m * .25) * .98; B = (B * .75 + m * .25) * .88;
    let k = (.82 + .18 * blot(x, y)) * .92;
    if (r() < .012) k *= .6;
    const n = (r() - .5) * 18;
    const q = v => Math.max(0, Math.min(255, Math.round((v * k + 8 + n) / 24) * 24));
    data[i] = q(R); data[i + 1] = q(Gc); data[i + 2] = q(B); data[i + 3] = 255;
  }
}
const IMG = {}, SPR = {};
function loadArt() {
  return Promise.all(Object.values(UNITS).map(R => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[R.img] = im; res(); }; im.onerror = res; im.src = `units/${R.img}.png`;
  })));
}
// One small worn copy per unit and team, drawn at half size for big pixels.
function sprite(type, side) {
  const k = type + side;
  if (SPR[k]) return SPR[k];
  const im = IMG[UNITS[type].img]; if (!im) return null;
  // aircraft are drawn bigger than a square: his planes are thin drawings, and
  // squeezed to a square they were hard to see over the ground
  const R = UNITS[type], bx = (R.len ? R.wid * TS - 8 : R.air ? TS + 10 : TS - 6) / 2, by = (R.len ? R.len * TS - 8 : R.air ? TS + 10 : TS - 6) / 2;
  const sc = Math.min(bx / im.width, by / im.height);   // ships fill their length
  const w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h); grime(d.data, w, h, type.length * 97 + TEAMS.indexOf(side) + 1, TEAM[side].tint); x.putImageData(d, 0, 0);
  return SPR[k] = c;
}

// a dark copy for the shadow under a flying unit
const SHADOW = {};
function shadow(type) {
  if (SHADOW[type]) return SHADOW[type];
  const sp = sprite(type, 'green'); if (!sp) return null;
  const c = document.createElement('canvas'); c.width = sp.width; c.height = sp.height;
  const x = c.getContext('2d'); x.drawImage(sp, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  return SHADOW[type] = c;
}

// ---------- the ground ----------
let ground = null;
// paints a map (rows of letters) at half size; the how-to paints little ones
function paintTiles(map, seed) {
  const mw = map[0].length, mh = map.length, W = mw * TS / 2, H = mh * TS / 2;   // half size, then doubled: chunky pixels
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = rng(seed);
  const half = TS / 2;
  const fill = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  for (let ty = 0; ty < mh; ty++) for (let tx = 0; tx < mw; tx++) {
    const ch = map[ty][tx], X = tx * half, Y = ty * half;
    fill(ch === 'w' ? '#3a4852' : ch === 'm' ? '#6a645a' : ch === 'k' ? '#8f8b80' : ch === 'a' ? '#3f3d38' : ch === 's' ? '#a89566' : '#6e6c46', X, Y, half, half);
    if (ch === 'f') for (let i = 0; i < 5; i++) { const cx = X + 3 + r() * 16, cy = Y + 3 + r() * 16; x.fillStyle = '#3d4628'; x.beginPath(); x.arc(cx, cy, 4 + r() * 2, 0, 7); x.fill(); x.fillStyle = '#4c5532'; x.fillRect(cx - 2, cy - 3, 2, 2); }
    if (ch === 'w') for (let i = 0; i < 3; i++) fill('#4d5d66', X + 2 + r() * 14, Y + 4 + i * 7, 6, 1);
    if (ch === 'm') { x.fillStyle = '#857e70'; x.beginPath(); x.moveTo(X + 2, Y + 21); x.lineTo(X + 10, Y + 4); x.lineTo(X + 19, Y + 21); x.fill(); x.fillStyle = '#b3ab98'; x.beginPath(); x.moveTo(X + 7, Y + 10); x.lineTo(X + 10, Y + 4); x.lineTo(X + 13, Y + 10); x.fill(); }
    if (ch !== 'w') for (let i = 0; i < 6; i++) fill(r() < .5 ? 'rgba(40,36,24,.35)' : 'rgba(200,190,150,.12)', X + r() * half, Y + r() * half, 1 + (r() * 2 | 0), 1);
  }
  const d = x.getImageData(0, 0, W, H); grime(d.data, W, H, 9); x.putImageData(d, 0, 0);
  // Decided 11 Nov, after a friend took the sea for rock: the worn look drains
  // the colour out of everything, and the water came out the same grey as the
  // rock. The sea gets its blue back on top of the grime (the 'color' blend
  // keeps the grain and only changes the colour), plus lighter wave marks.
  x.globalCompositeOperation = 'color'; x.fillStyle = '#2f73b0'; x.globalAlpha = .6;   // full strength was a bright blue; .6 sits between that and the old grey
  for (let ty = 0; ty < mh; ty++) for (let tx = 0; tx < mw; tx++) if (map[ty][tx] === 'w') x.fillRect(tx * half, ty * half, half, half);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  // the paintable blocks go on after the worn look too, or concrete came out
  // the same dull colour as the land around it
  for (let ty = 0; ty < mh; ty++) for (let tx = 0; tx < mw; tx++) {
    const ch = map[ty][tx]; if (!'kas'.includes(ch)) continue;
    const X = tx * half, Y = ty * half;
    x.globalAlpha = .85; fill(ch === 'k' ? '#b3b0a6' : ch === 'a' ? '#34332f' : '#c9b27a', X, Y, half, half); x.globalAlpha = 1;
    const seam = ch === 'a' ? '#24231f' : ch === 'k' ? '#86837a' : '#a89466';
    fill(seam, X, Y + half - 1, half, 1); fill(seam, X + half - 1, Y, 1, half);
    if (ch === 'a') fill('#d8d0b8', X + 8, Y + 11, 6, 2);
    if (ch === 's') { const rs = rng(seed + tx * 31 + ty); for (let i = 0; i < 4; i++) fill('#b09a64', X + rs() * 20, Y + rs() * 20, 2, 1); }
  }
  const rw = rng(seed + 1);
  for (let ty = 0; ty < mh; ty++) for (let tx = 0; tx < mw; tx++) if (map[ty][tx] === 'w') for (let i = 0; i < 2; i++) fill('rgba(150,195,225,.28)', tx * half + 2 + rw() * 14, ty * half + 5 + i * 9, 5, 1);
  return c;
}
function paintGround() { ground = paintTiles(MAP, 47); }

// ---------- drawing ----------
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const $ = s => document.querySelector(s);
const box = $('#mapbox');
// Each team's flag shape: green square, red pennant, yellow swallowtail, blue
// two bars, orange a checker of two squares.
function flagShape(side, x, y, w, h, c = ctx) {
  c.fillStyle = TEAM[side].flag;
  if (side === 'green') c.fillRect(x, y, w, h);
  else if (side === 'orange') { const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); c.fillRect(x, y, hw, hh); c.fillRect(x + w - hw, y + h - hh, hw, hh); }
  else if (side === 'blue') { const b = Math.max(1, Math.round(h * .4)); c.fillRect(x, y, w, b); c.fillRect(x, y + h - b, w, b); }
  else {
    c.beginPath(); c.moveTo(x, y);
    if (side === 'red') c.lineTo(x + w, y + h / 2);
    else { c.lineTo(x + w, y); c.lineTo(x + w * .55, y + h / 2); c.lineTo(x + w, y + h); }
    c.lineTo(x, y + h); c.fill();
  }
}
function drawFlag(o, c = ctx) {
  if (!o.owner) return;
  const X = o.x * TS, Y = o.y * TS;
  c.fillStyle = '#1b1a15'; c.fillRect(X + 36, Y + 4, 3, 22);
  flagShape(o.owner, X + 39, Y + 4, 9, 8, c);
}
// A city is his four little cities, one in each corner of its square, each
// drawn as its district: a plain block (empty), a hospital with a cross, a
// quarantine fence of yellow and black stripes, or a factory with a smoking
// chimney. Each has its own shape, so colour isn't the only way to tell. A
// capital has a gold edge.
// a runway: dark tarmac across its 2 squares with a dashed white centre line
// and the owner's colour at each end
function drawRunway(r, c = ctx, own = cityAt(r.cx, r.cy)?.owner) {   // How to play passes the owner: no game there
  const xs = r.sq.map(p => p[0]), ys = r.sq.map(p => p[1]), across = ys[0] === ys[1];
  const X = Math.min(...xs) * TS, Y = Math.min(...ys) * TS, W = (Math.max(...xs) + 1) * TS - X, H = (Math.max(...ys) + 1) * TS - Y;
  const f = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  if (across) { f('#1b1a15', X + 2, Y + 10, W - 4, H - 20); f('#3d3b34', X + 3, Y + 11, W - 6, H - 22); for (let i = 0; i < 6; i++) f('#e8dfc8', X + 10 + i * (W - 20) / 6, Y + H / 2 - 1, (W - 20) / 12, 3); if (own) { f(TEAM[own].bar, X + 4, Y + 12, 4, H - 24); f(TEAM[own].bar, X + W - 8, Y + 12, 4, H - 24); } }
  else { f('#1b1a15', X + 10, Y + 2, W - 20, H - 4); f('#3d3b34', X + 11, Y + 3, W - 22, H - 6); for (let i = 0; i < 6; i++) f('#e8dfc8', X + W / 2 - 1, Y + 10 + i * (H - 20) / 6, 3, (H - 20) / 12); if (own) { f(TEAM[own].bar, X + 12, Y + 4, W - 24, 4); f(TEAM[own].bar, X + 12, Y + H - 8, W - 24, 4); } }
}
// planes parked on a runway: small, side by side along it, with a count
function drawParked(r, c = ctx) {
  const list = G.parked?.[RUNWAYS.indexOf(r)] || []; if (!list.length) return;
  const xs = r.sq.map(p => p[0]), ys = r.sq.map(p => p[1]), across = ys[0] === ys[1];
  const X = Math.min(...xs) * TS, Y = Math.min(...ys) * TS;
  list.slice(0, 3).forEach((o, i) => {
    const sp = sprite(o.type, o.side); if (!sp) return;
    const cx = across ? X + 18 + i * 30 : X + TS / 2, cy = across ? Y + TS / 2 : Y + 18 + i * 30;
    c.save(); c.translate(cx, cy); c.rotate(across ? Math.PI / 2 : 0); c.drawImage(sp, -sp.width * .6, -sp.height * .6, sp.width * 1.2, sp.height * 1.2); c.restore();
  });
  c.fillStyle = '#1b1a15'; c.fillRect(X + 2, Y + 2, 13, 13); c.fillStyle = '#e8dfc8'; c.font = '9px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillText(list.length, X + 9, Y + 13);
}
// where a nuclear missile will land: a red X with the turns left
function drawTargetX(c, x, y, n) {
  const X = x * TS, Y = y * TS;
  c.strokeStyle = '#1b1a15'; c.lineWidth = 7; c.beginPath(); c.moveTo(X + 8, Y + 8); c.lineTo(X + TS - 8, Y + TS - 8); c.moveTo(X + TS - 8, Y + 8); c.lineTo(X + 8, Y + TS - 8); c.stroke();
  c.strokeStyle = '#d94a3a'; c.lineWidth = 4; c.stroke();
  if (n) { c.font = '10px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillStyle = '#1b1a15'; c.fillText(n, X + TS / 2 + 1, Y + TS - 1); c.fillStyle = '#f2d98a'; c.fillText(n, X + TS / 2, Y + TS - 2); }
}
function drawCity(o, now = 0, c = ctx) {
  const X = o.x * TS, Y = o.y * TS, q = TS / 2, f = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  f('#1b1a15', X + 1, Y + 1, TS - 2, TS - 2); f('#57533c', X + 2, Y + 2, TS - 4, TS - 4);
  if (o.hq) { c.strokeStyle = '#c9a44a'; c.lineWidth = 2; c.strokeRect(X + 2, Y + 2, TS - 4, TS - 4); }
  (o.d || [null, null, null, null]).forEach((k, i) => {
    const x = X + (i % 2) * q + 4, y = Y + (i > 1 ? q : 0) + 4, w = q - 6;
    if (k === 'hospital') { f('#2c2a22', x + 1, y + 1, w, w); f('#d8d0bc', x, y, w, w); f('#b0402e', x + w / 2 - 2, y + 3, 4, w - 6); f('#b0402e', x + 3, y + w / 2 - 2, w - 6, 4); }
    else if (k === 'quarantine') { for (let j = 0; j < 4; j++) for (let e = 0; e < 4; e++) { const on = (j + e) % 2 ? '#1b1a15' : '#d9b443'; f(on, x + e * w / 4, y, w / 4, 3); f(on, x + e * w / 4, y + w - 3, w / 4, 3); f(on, x, y + j * w / 4, 3, w / 4); f(on, x + w - 3, y + j * w / 4, 3, w / 4); } f('#8a826c', x + 6, y + 6, w - 12, w - 12); }
    else if (k === 'industrial') { f('#2c2a22', x + 1, y + 7, w, w - 7); f('#6a645a', x, y + 6, w, w - 7); f('#3a372c', x + w - 6, y, 4, 8); for (let z = 0; z < 3; z++) f('#3a372c', x + 2 + z * 4, y + 10, 2, 2); const p = (now / 700) % 1; c.globalAlpha = 1 - p; f('#b9ad92', x + w - 6, y - 2 - p * 6, 4, 3); c.globalAlpha = 1; }
    else { f('#2c2a22', x + 3, y + 5, w - 6, w - 6); f('#8a826c', x + 2, y + 4, w - 6, w - 6); f('#3a372c', x + 4, y + 7, 2, 2); f('#c9b46a', x + 8, y + 7, 2, 2); }
  });
  if (o.hot) {   // fallout: a yellow glow over the city and the radiation sign (three blades) in the middle
    c.globalAlpha = .22 + .08 * Math.sin(now / 400); f('#d9c43a', X + 2, Y + 2, TS - 4, TS - 4); c.globalAlpha = 1;
    const cx = X + TS / 2, cy = Y + TS / 2;
    c.fillStyle = '#1b1a15'; c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fill();
    c.fillStyle = '#e8c83a'; c.beginPath(); c.arc(cx, cy, 8, 0, 7); c.fill();
    c.fillStyle = '#1b1a15';
    for (let i = 0; i < 3; i++) { const a0 = -Math.PI / 2 + i * 2.094 - .5; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 7, a0, a0 + 1); c.closePath(); c.fill(); }
    c.beginPath(); c.arc(cx, cy, 1.6, 0, 7); c.fill();
  }
  if (o.sick) {   // a virus: green germs bobbing over the city
    for (let i = 0; i < 3; i++) { const gx = X + 8 + i * (TS - 16) / 2, gy = Y + TS / 2 - 3 + Math.sin(now / 300 + i * 2) * 4; f('#1b1a15', gx - 4, gy - 4, 9, 9); f('#7fc24a', gx - 3, gy - 3, 7, 7); f('#3f6e22', gx - 1, gy - 1, 3, 3); }
  }
}
function brackets(x, y, col, inset = 2, len = 10, w = 3, c = ctx) {
  const X = x * TS + inset, Y = y * TS + inset, S = TS - inset * 2;
  c.fillStyle = col;
  for (const [ax, ay, sx, sy] of [[0, 0, 1, 1], [S, 0, -1, 1], [0, S, 1, -1], [S, S, -1, -1]]) {
    c.fillRect(X + ax - (sx < 0 ? len : 0), Y + ay - (sy < 0 ? w : 0), len, w);
    c.fillRect(X + ax - (sx < 0 ? w : 0), Y + ay - (sy < 0 ? len : 0), w, len);
  }
}
// Decided 10 Nov, his next ask: no sector buttons. The map is a camera you
// drag around (mouse or finger; arrow keys move the cursor and the camera
// follows), and it glides to whoever is moving: your capital at the start of
// your turn, and each computer unit as it moves. (Sector buttons, one part
// of the map at a time, were the first try the same day; switching by hand
// was clumsy.) VW by VH squares fit the screen at a tappable size.
// Decided 10 Nov, the next ask: zoom. + and − on the map, pinch on a phone,
// the mouse wheel or + and - keys on a computer. All the way out shows the
// whole map; BW by BH is the view at zoom 1 (tappable squares), and VW by VH
// is what's on screen at the current zoom.
let BW = 20, BH = 16, ZOOM = 1, VW = 20, VH = 16;
const ZMAX = 1.6, zMin = () => Math.max(.2, Math.min(BW / MW, BH / MH));
const cam = { x: 0, y: 0 }, camGo = { x: 0, y: 0 };
// a view wider than the map centres it, with sea around
const clampAxis = (v, view, size) => view >= size ? (size - view) / 2 : Math.max(0, Math.min(size - view, v));
const clampCam = p => { p.x = clampAxis(p.x, VW, MW); p.y = clampAxis(p.y, VH, MH); return p; };
// zooms keeping the square (fx, fy) where it is on screen (the middle if none given)
function setZoom(z, fx, fy) {
  z = Math.max(zMin(), Math.min(ZMAX, z));
  if (fx === undefined) { fx = cam.x + VW / 2; fy = cam.y + VH / 2; }
  const sx = (fx - cam.x) / VW, sy = (fy - cam.y) / VH;
  ZOOM = z; VW = BW / z; VH = BH / z;
  cam.x = fx - sx * VW; cam.y = fy - sy * VH; clampCam(cam); Object.assign(camGo, cam);
}
function fitView() {
  const w = box.clientWidth || 800, top = box.getBoundingClientRect().top + window.scrollY;
  const sq = Math.max(34, Math.min(52, w / 20));                      // CSS pixels per square
  BW = Math.min(MW, Math.max(8, Math.floor(w / sq)));
  // Decided 10 Nov, from the first phone game: when the side panel sits under
  // the map (narrow screens), a map as tall as the screen left no way to scroll
  // down to the shop, because swiping the map moves the camera. There the map
  // takes about 55% of the height and the panel shows below it.
  const stacked = $('.side').getBoundingClientRect().top > box.getBoundingClientRect().top + 40;
  const px = w / BW, h = Math.max(240, stacked ? window.innerHeight * .55 : window.innerHeight - top - 12);
  BH = Math.min(MH, Math.max(6, Math.floor(h / px)));
  if (cv.width !== BW * TS || cv.height !== BH * TS) { cv.width = BW * TS; cv.height = BH * TS; ctx.imageSmoothingEnabled = false; }
  ZOOM = Math.max(zMin(), Math.min(ZMAX, ZOOM)); VW = BW / ZOOM; VH = BH / ZOOM;
  clampCam(cam); clampCam(camGo);
}
// Glides the camera so a square is on screen (now: jump there). Returns true
// when it has to move.
function seeTile(x, y, now = false) {
  const m = Math.min(2, Math.floor(VW / 4), Math.floor(VH / 4));
  if (VW >= MW && VH >= MH) return false;   // the whole map is on screen
  const vis = x >= camGo.x + m && x < camGo.x + VW - m && y >= camGo.y + m && y < camGo.y + VH - m;
  if (vis && !now) return false;
  clampCam(Object.assign(camGo, { x: x - (VW - 1) / 2, y: y - (VH - 1) / 2 }));
  if (now) Object.assign(cam, camGo);
  return true;
}
function seeHome(side, now = false) {
  const hq = G.cities.find(c => c.owner === side && c.hq) || G.cities.find(c => c.owner === side) || G.units.find(u => u.side === side);
  if (!hq) return;
  if (isHuman(side)) cursor = { x: hq.x, y: hq.y };
  seeTile(hq.x, hq.y, now); camGo.x = Math.round(camGo.x); camGo.y = Math.round(camGo.y);
  clampCam(camGo);
}
function render() {
  if (!G) return;
  if (G.editing) { makerRender(); return; }
  const v = G.view;
  $('#hTeam').innerHTML = `<span class="chip" style="background:${TEAM[v].flag}"></span>${tn(v)}`;
  $('#hTurn').textContent = t('turn', { n: G.turn });
  if (G.creative) for (const s of TEAMS) if (isHuman(s)) G.money[s] = CREATIVE_MONEY;   // topped up after every action
  $('#hMoney').textContent = G.creative && isHuman(v) ? t('moneyUnlimited') : t('money', { m: fmt(G.money[v]) });
  const endBtn = $('#endBtn');
  endBtn.textContent = ONLINE && isHuman(G.side) && G.side !== ONLINE.me ? t('waitFor', { team: tn(G.side) }) : isHuman(G.side) && G.side === G.view ? t('endTurn') : t('teamTurn', { team: tn(G.side) });
  endBtn.disabled = !myTurn() && !(ONLINE && !busy && G.side !== ONLINE.me);   // while waiting online, tapping it checks for the new turn
  panel();
}
// one unit where it stands (u.px, u.py), on any canvas; marks: show what it has left
function drawUnit(c, u, now, marks) {
  const sp = sprite(u.type, u.side); if (!sp) return;
  const R = UNITS[u.type], flying = isAir(u);
  // a ship covers several squares: draw it across all of them
  let X = u.px * TS, Y = u.py * TS, W = TS, H = TS;
  if (R.len) { const cs = cellsAt(u.type, u.px, u.py, u.ang), xs = cs.map(p => p[0]), ys = cs.map(p => p[1]); X = Math.min(...xs) * TS; Y = Math.min(...ys) * TS; W = (Math.max(...xs) + 1) * TS - X; H = (Math.max(...ys) + 1) * TS - Y; }
  const bw = Math.min(W, TS * 2) - 16, cx = X + W / 2, cy = Y + H / 2 - (flying ? 4 : 0);
  const dim = (marks && u.moved && u.acted) ? .6 : 1;
  // his ships are thin drawings: a shadow on the water shows every square it takes
  if (R.len) { c.fillStyle = 'rgba(20,18,12,.35)'; c.fillRect(X + 3, Y + 3, W - 6, H - 6); c.fillStyle = 'rgba(200,210,215,.18)'; c.fillRect(X + 3, Y + 3, W - 6, 2); }
  if (flying) { const sh = shadow(u.type); if (sh) { c.save(); c.translate(cx + 6, cy + 10); c.rotate(u.ang); c.globalAlpha = .3; c.drawImage(sh, -sh.width, -sh.height, sh.width * 2, sh.height * 2); c.restore(); } }
  c.save(); c.translate(cx, cy); c.rotate(u.ang); c.globalAlpha = dim;
  c.drawImage(sp, -sp.width, -sp.height, sp.width * 2, sp.height * 2);
  c.restore();
  // health bar: under a ground unit, over an air unit, so both show on a
  // shared square; the team's little flag sits at its left end
  const by = R.air ? Y + 2 : Y + H - 7;
  c.fillStyle = '#1b1a15'; c.fillRect(X + 2, by, 8, 6); c.fillRect(X + 10, by, bw, 5);
  flagShape(u.side, X + 3, by + 1, 6, 4, c);
  c.fillStyle = TEAM[u.side].bar; c.fillRect(X + 11, by + 1, Math.max(1, (bw - 2) * u.hp / R.hp), 3);
  if (R.air === 'plane') {   // fuel bar under the health bar, orange when low
    c.fillStyle = '#1b1a15'; c.fillRect(X + 10, by + 5, bw, 4);
    c.fillStyle = u.fuel <= 4 ? '#e0a040' : '#9fb8c8'; c.fillRect(X + 11, by + 6, Math.max(0, (bw - 2) * u.fuel / FUEL), 2);
  }
  // Decided 5 Nov, from a play-test: on your turn each unit shows what it has
  // left. A filled square: it hasn't moved yet. An empty one: it has moved
  // and can still fire. None (and greyed out): it's done.
  if (marks && dim === 1) {
    const qx = X + W - 14, qy = R.air ? Y + H - 15 : Y + 2;
    c.fillStyle = '#1b1a15'; c.fillRect(qx - 2, qy - 2, 15, 15);
    c.fillStyle = '#f2d06a';
    if (!u.moved) c.fillRect(qx, qy, 11, 11);
    else { c.fillRect(qx, qy, 11, 3); c.fillRect(qx, qy + 8, 11, 3); c.fillRect(qx, qy, 3, 11); c.fillRect(qx + 8, qy, 3, 11); }
  }
  if (u.cargo?.length) { c.fillStyle = '#1b1a15'; c.fillRect(X + 2, Y + H - 17, 13, 13); c.fillStyle = '#e8dfc8'; c.font = '9px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillText(u.cargo.length, X + 9, Y + H - 6); }   // how many are inside
  if (u.sick > 0) for (let i = 0; i < 2; i++) { const gx = X + 6 + i * 8, gy = Y + 14 + Math.sin(now / 250 + i * 3) * 2; c.fillStyle = '#1b1a15'; c.fillRect(gx - 1, gy - 1, 6, 6); c.fillStyle = '#7fc24a'; c.fillRect(gx, gy, 4, 4); }
  if (u.burn > 0) for (let i = 0; i < 4; i++) { const f = (now / 90 + i * 1.7) % 3 | 0; c.fillStyle = ['#e0a040', '#f2d98a', '#c0502e'][f]; c.fillRect(cx - 9 + i * 5, cy - 6 - ((now / 60 + i * 3) % 6), 4, 4); }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!G || !ground) return;
  cam.x += (camGo.x - cam.x) * .2; cam.y += (camGo.y - cam.y) * .2;
  if (Math.abs(camGo.x - cam.x) < .01) cam.x = camGo.x;
  if (Math.abs(camGo.y - cam.y) < .01) cam.y = camGo.y;
  ctx.fillStyle = '#2e4a62'; ctx.fillRect(0, 0, cv.width, cv.height);   // open sea past the map's edge
  ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-Math.round(cam.x * TS * ZOOM) / ZOOM, -Math.round(cam.y * TS * ZOOM) / ZOOM);   // from here on, squares are whole-map squares
  ctx.drawImage(ground, 0, 0, MW * TS, MH * TS);   // the ground is painted at half size
  const seen = (x, y) => x > cam.x - 2 && y > cam.y - 2 && x < cam.x + VW + 1 && y < cam.y + VH + 1;
  for (const r of RUNWAYS) { drawRunway(r); drawParked(r); }
  for (const m of G.units.filter(u => UNITS[u.type].air === 'missile')) drawTargetX(ctx, m.tx, m.ty, m.left);
  for (const c of G.cities) if (seen(c.x, c.y)) { drawCity(c, now); drawFlag(c); }
  const s = sel?.unit, mine = myTurn();
  if (s && s.side === G.side && mine && !sel.drop) {   // while dropping off, only the green squares show
    for (const r of reach(s).values()) { ctx.fillStyle = 'rgba(232,223,200,.22)'; ctx.fillRect(r.x * TS + 3, r.y * TS + 3, TS - 6, TS - 6); ctx.fillStyle = 'rgba(232,223,200,.7)'; ctx.fillRect(r.x * TS + TS / 2 - 2, r.y * TS + TS / 2 - 2, 4, 4); }
    for (const o of targetsFrom(s, s.x, s.y)) brackets(o.x, o.y, '#e0553f', 1, 12, 4);
  }
  if (sel?.runway) for (const [x, y] of sel.runway.sq) brackets(x, y, '#e8c35a');
  else if (sel) { const p = sel.unit || sel.city || sel.build || sel.spawn; brackets(p.x, p.y, '#e8c35a'); }
  if (sel?.drop && mine) for (const p of dropSpots(sel.drop.tr)) { ctx.fillStyle = 'rgba(127,176,105,.35)'; ctx.fillRect(p.x * TS + 3, p.y * TS + 3, TS - 6, TS - 6); }   // where they can get out
  // units slide to where they are; ground first, then anything flying above
  const order = [...G.units].sort((a, b) => isAir(a) - isAir(b));
  for (const u of order) {
    u.px += (u.x - u.px) * .25; u.py += (u.y - u.py) * .25;
    drawUnit(ctx, u, now, mine && u.side === G.side);
  }
  if (document.activeElement === cv && mine) brackets(cursor.x, cursor.y, '#e8dfc8', 5, 7, 2);
  // shots, booms, numbers
  fx = fx.filter(f => now < f.t0 + f.dur);
  for (const f of fx) {
    const k = (now - f.t0) / f.dur; if (k < 0) continue;
    if (f.kind === 'shot') {
      const x0 = f.x0 * TS + TS / 2, y0 = f.y0 * TS + TS / 2, x1 = f.x1 * TS + TS / 2, y1 = f.y1 * TS + TS / 2;
      const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1);
      ctx.strokeStyle = '#f2d98a'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b); ctx.lineTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a); ctx.stroke();
    } else if (f.kind === 'boom') {
      const cx = f.x * TS + TS / 2, cy = f.y * TS + TS / 2, r = 6 + k * 22;
      for (let i = 0; i < 10; i++) { const an = i * .63, d = r * (.4 + (i % 3) * .3); ctx.fillStyle = i % 2 ? '#e0a040' : '#5a5040'; ctx.fillRect(cx + Math.cos(an) * d - 3, cy + Math.sin(an) * d - 3, 6, 6); }
    } else if (f.kind === 'num') {
      ctx.font = '12px "Press Start 2P", monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#1b1a15'; ctx.fillText(f.text, f.x * TS + TS / 2 + 2, f.y * TS + 12 - k * 16 + 2);
      ctx.fillStyle = '#f2d98a'; ctx.fillText(f.text, f.x * TS + TS / 2, f.y * TS + 12 - k * 16);
    }
  }
  ctx.restore();
  if (banner && now < banner.until) {
    // across the part of the map that's on screen, not the middle of the whole map
    const left = 0, w = cv.width;
    ctx.fillStyle = 'rgba(20,18,12,.75)'; ctx.fillRect(left, cv.height / 2 - 30, w, 60);
    ctx.font = '16px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8c35a';
    ctx.fillText(banner.text.split('.')[0], left + w / 2, cv.height / 2 + 6);
  }
}
function showBanner(text) { banner = { text, until: performance.now() + 1400 }; }

// ---------- the side panel ----------
function statsHTML(type, hp, u) {
  const R = UNITS[type];
  const hits = R.hits === 'GA' ? t('groundAir') : R.hits === 'A' ? t('air') : R.hits === 'G' ? t('ground') : t('noGuns');
  const dmg = !R.hits ? '0' : R.hits === 'A' ? fmt(R.dmgA) : R.hits === 'G' || R.dmgA === R.dmg ? fmt(R.dmg) : t('dmgSplit', { a: fmt(R.dmgA), g: fmt(R.dmg) });
  const range = R.rngG !== undefined ? t('rngSplit', { g: R.rngG, a: R.rng }) : t('spaces', { n: R.rng });
  const extra = R.len ? `<dt>${t('shipSize')}</dt><dd>${t('shipSizeOf', { l: R.len, w: R.wid })}</dd>` : R.air === 'plane' ? `<dt>${t('fuel')}</dt><dd>${t('fuelOf', { n: fmt(Math.max(0, u ? u.fuel : FUEL)), max: FUEL })}</dd>` : R.air === 'heli' ? `<dt>${t('fuel')}</dt><dd>${t('hovers')}</dd>` : '';
  return `<dl class="stats"><dt>${t('hp')}</dt><dd>${hp === undefined ? fmt(R.hp) : t('hpOf', { n: fmt(Math.max(0, hp)), max: fmt(R.hp) })}</dd><dt>${t('dmg')}</dt><dd>${dmg}</dd>${extra}
    <dt>${t('rng')}</dt><dd>${range}</dd><dt>${t('spd')}</dt><dd>${R.fixed ? t('staysPut') : t('spaces', { n: R.spd })}</dd>
    <dt>${t('cost')}</dt><dd>${fmt(R.cost)}</dd><dt>${t('hits')}</dt><dd>${hits}</dd></dl>`;
}
const whose = s => s === G.view ? t('yours') : `${tn(s)} · ${relWord(G.view, s)}`;
function panel() {
  const el = $('#info'), v = G.view, mine = myTurn();
  if (!sel) { el.innerHTML = `<h2>${tn(v)}</h2><p>${t('pickHint')}</p>`; return; }
  if (sel.unit || sel.drop) {
    const u = sel.unit, R = UNITS[u.type];
    let tip = '';
    const notes = [];
    if (u.burn > 0) notes.push(t('burning', { n: u.burn }));
    if (u.sick > 0) notes.push(t('vUnit', { n: u.sick }));
    if (u.reloading) notes.push(t('reloading'));
    if (AA_AUTO.includes(u.type)) notes.push(t('autoFire'));
    if (R.nuke) notes.push(u.spent ? t('nukeSpent') : t('nukeOne', { m: NUKE_SPLASH }));
    if (R.air === 'missile') notes.push(t('missileHow', { n: u.left }));
    if (R.silo) notes.push(u.loaded ? t('siloLoaded', { n: R.rng }) : t('siloEmpty'));
    if (R.reactor) notes.push(t('reactorHow', { m: u.power || 1, n: Math.round(1 / REACTOR_RISK[u.power || 1]) }));
    if (u.side !== v && hasThreat(u.side) && !(G.nuked || {})[u.side] && (R.silo || R.nuke)) notes.push(t('standoff'));
    else if (R.rngG !== undefined) notes.push(t('bombNear'));
    if (R.fixed) notes.push(t('dugIn'));
    if (R.air === 'plane' && u.landed) notes.push(t('landed'));
    else if (R.air === 'plane' && u.fuel <= 4) notes.push(t('lowFuel'));
    if (u.side === G.side && mine && (R.silo || R.reactor || R.air === 'missile')) tip = '';   // their own lines and buttons say what they do
    else if (u.side === G.side && mine) {
      if (u.fresh) tip = t('newUnit');
      else if (u.moved && u.acted) tip = t('unitDone');
      else { const m = reach(u).size, f = targetsFrom(u, u.x, u.y).length; tip = [m ? t('canMove') : '', f ? t('canFire') : ''].filter(Boolean).join(' ') || t('unitDone'); }
    }
    let inside = '';
    if (R.deck) {
      const canGo = u.side === G.side && mine && deckSpot(u);
      inside = `<p>${t('room', { n: fmt(used(u)), of: R.holds })}</p>` + (u.cargo.length ? `<div class="shop">` + u.cargo.map((o, i) =>
        `<button class="buy" data-off="${i}" ${canGo ? '' : 'disabled'}><img src="units/${UNITS[o.type].img}.png" alt=""><span>${UNITS[o.type].name}</span><b>${t('takeOffBtn')}</b></button>`).join('') + '</div>' : '') + `<p>${t('deckHow')}</p>`;
    } else if (R.holds) {
      const canDrop = u.side === G.side && mine && dropSpots(u).length;
      inside = `<p>${t('room', { n: fmt(used(u)), of: R.holds })}</p>` + (u.cargo.length ? `<div class="shop">` + u.cargo.map((o, i) =>
        `<button class="buy" data-drop="${i}" ${canDrop ? '' : 'disabled'}><img src="units/${UNITS[o.type].img}.png" alt=""><span>${UNITS[o.type].name}</span><b>${t('dropOff')}</b></button>`).join('') + '</div>' : `<p>${t(cargoShip(u) ? 'shipLoadHow' : 'loadHow')}</p>`)
        + (R.air === 'plane' && !u.landed && u.cargo.length ? `<p>${t('dropCity')}</p>` : '') + (sel.drop ? `<p>${t('dropWhere')}</p>` : '');
    }
    el.innerHTML = `<h2>${R.name} · ${whose(u.side)}</h2>
      ${statsHTML(u.type, u.hp, u)}${notes.map(n => `<p>${n}</p>`).join('')}${inside}${tip ? `<p>${tip}</p>` : ''}${u.side === v && cityAt(u.x, u.y)?.owner === v ? `<p>${t('cityAgain')}</p>` : ''}`;
    const own = u.side === v && mine;
    if (R.reactor && own) el.insertAdjacentHTML('beforeend', `<div class="shop">` + [1, 2, 3, 4, 5].map(n => `<button class="dbtn" data-pw="${n}" aria-pressed="${(u.power || 1) === n}">${t('reactorLvl', { n })}</button>`).join('') + '</div>');
    if (R.silo && own) el.insertAdjacentHTML('beforeend', `<div class="row">` + (u.loaded
      ? `<button class="btn" data-launch ${u.acted ? 'disabled' : ''}>${t('siloLaunch')}</button>`
      : `<button class="btn" data-load ${G.money[v] < UNITS.nuclearMissile.cost ? 'disabled' : ''}>${t('siloLoad')} · ${G.money[v] < UNITS.nuclearMissile.cost ? t('need', { m: UNITS.nuclearMissile.cost }) : UNITS.nuclearMissile.cost}${inTreaty(v) ? ' · ' + t('breaksTreaty') : ''}</button>`) + '</div>'
      + (sel.aim ? `<p class="warn">${t('siloAim', { n: R.rng })}</p>` : ''));
    el.querySelectorAll('[data-pw]').forEach(b => b.onclick = () => { u.power = +b.dataset.pw; rec({ k: 'p', id: u.id, n: u.power }); saveLocal(); sfx('click'); render(); });
    el.querySelector('[data-load]')?.addEventListener('click', () => loadSilo(u));
    el.querySelector('[data-launch]')?.addEventListener('click', () => { sel = { unit: u, aim: true }; sfx('click'); render(); });
    el.querySelectorAll('[data-off]').forEach(b => b.onclick = () => { takeOff(u, +b.dataset.off); sel = null; render(); });
    el.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { sel = { unit: u, drop: { tr: u, i: +b.dataset.drop } }; render(); });
    return;
  }
  if (sel.runway) {
    const r = sel.runway, own = rwOwner(r), list = parkedOn(r), canGo = own === v && mine && rwSpot(r);
    el.innerHTML = `<h2>${t('rwTitle')}${own ? ' · ' + whose(own) : ''}</h2><p>${own ? t('room', { n: fmt(rwUsed(r)), of: RUNWAY_HOLDS }) : t('rwFree')}</p>`
      + (list.length ? `<div class="shop">` + list.map((o, i) => `<button class="buy" data-rw="${i}" ${canGo && !o.moved ? '' : 'disabled'}><img src="units/${UNITS[o.type].img}.png" alt=""><span>${UNITS[o.type].name}</span><b>${t('takeOffBtn')}</b></button>`).join('') + '</div>' : '')
      + `<p>${t('rwHow', { n: RUNWAY_HOLDS })}</p>`;
    el.querySelectorAll('[data-rw]').forEach(b => b.onclick = () => { takeOffRw(r, +b.dataset.rw); render(); });
    return;
  }
  if (sel.spawn) {
    const p = sel.spawn, kinds = spawnKinds(p.x, p.y);
    el.innerHTML = `<h2>${t('spawnTitle')}</h2><div class="tools"><span>${t('spawnFor')}</span>${TEAMS.filter(s => !G.out[s]).map(s => `<button class="dbtn" data-for="${s}" aria-pressed="${p.side === s}">${chip(s)}${tn(s)}</button>`).join('')}</div>
      <div class="shop">${kinds.map(k => `<button class="buy" data-spawn="${k}" ${mine ? '' : 'disabled'}><img src="units/${UNITS[k].img}.png" alt=""><span>${UNITS[k].name}</span></button>`).join('')}</div>`;
    el.querySelectorAll('[data-for]').forEach(b => b.onclick = () => { p.side = b.dataset.for; render(); });
    el.querySelectorAll('[data-spawn]').forEach(b => b.onclick = () => spawnUnit(b.dataset.spawn, p.side, p.x, p.y));
    return;
  }
  if (sel.build) {
    const b = sel.build;
    let body;
    if (underFire(b.x, b.y)) body = `<p>${t('tooClose')}</p>`;
    else if (b.sea) body = `<p>${t('buildShip')}</p><div class="shop">` + SHIPS.map(k => {
      const R = UNITS[k], poor = G.money[v] < R.cost, full = shipFace(k, b.x, b.y) === undefined;
      return `<button class="buy" data-buy="${k}" ${poor || full || !mine ? 'disabled' : ''}><img src="units/${R.img}.png" alt=""><span>${R.name} · ${t('sizeOf', { l: R.len, w: R.wid })}</span><b>${full ? t('noRoom') : poor ? t('need', { m: fmt(R.cost) }) : fmt(R.cost)}</b></button>`;
    }).join('') + '</div>';
    else body = `<p>${t('buildHere')}</p><div class="shop">` + FIELD_GUNS.map(k => {
      const R = UNITS[k], poor = G.money[v] < R.cost, nb = nukeBlock(v, k), tr = NUKE_KINDS.includes(k) && inTreaty(v);
      return `<button class="buy" data-buy="${k}" ${poor || nb || !mine ? 'disabled' : ''}${nb ? ` title="${t('needBomberWhy')}"` : ''}><img src="units/${R.img}.png" alt=""><span>${R.name}</span><b>${nb ? t(nb) : poor ? t('need', { m: fmt(R.cost) }) : tr ? `${fmt(R.cost)} · ${t('breaksTreaty')}` : fmt(R.cost)}</b></button>`;
    }).join('') + `</div><p>${t('artyCity')}</p>`;
    el.innerHTML = `<h2>${t(b.sea ? 'buildSea' : 'buildSpot')}</h2>${body}`;
    el.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => buy(btn.dataset.buy));
    return;
  }
  const c = sel.city;
  const name = c.hq ? (c.owner === v ? t('hqYours') : t('hqOf', { team: tn(c.owner) })) : c.owner === v ? t('cityYours') : c.owner ? t('cityOf', { team: tn(c.owner) }) : t('cityFree');
  const half = c.sick || c.hot ? .5 : 1, base = (c.hq ? HQ_MONEY : CITY_MONEY) * half, extra = countD(c, 'industrial') * INDUSTRY_MONEY * half;
  let body = `<p>${extra ? t('cityGivesMore', { m: fmt(base + extra), base: fmt(base), extra: fmt(extra) }) : t('cityGives', { m: fmt(base) })}</p>` + districtsHTML(c, c.owner === v && mine);
  if (c.owner && c.owner !== v && allied(c.owner, v)) body += `<p>${t('cityAlly')}</p>`;
  else if (c.owner !== v) body += `<p>${t('cityTake')}</p>${c.owner && rel(v, c.owner) >= 0 ? `<p class="warn">${t('cityNeutral', { team: tn(c.owner) })}</p>` : ''}`;
  else if (!spot(c, 'ground') && !spot(c, 'air')) body += `<p>${t('cityBusy')}</p>`;
  else {
    body += `<p>${t('buyHere')}</p>` + SHOP_GROUPS.map(([g, list]) => `<p class="grp">${t(g)}</p><div class="shop">` + list.map(k => {
      const R = UNITS[k], poor = G.money[v] < R.cost, full = !spot(c, layerOfType(k)), nb = nukeBlock(v, k), tr = NUKE_KINDS.includes(k) && inTreaty(v);
      return `<button class="buy" data-buy="${k}" ${poor || full || nb || !mine ? 'disabled' : ''}${nb ? ` title="${t('needBomberWhy')}"` : ''}><img src="units/${R.img}.png" alt=""><span>${R.name}</span><b>${nb ? t(nb) : full ? t('noRoom') : poor ? t('need', { m: fmt(R.cost) }) : tr ? `${fmt(R.cost)} · ${t('breaksTreaty')}` : fmt(R.cost)}</b></button>`;
    }).join('') + '</div>').join('');
  }
  el.innerHTML = `<h2>${name}</h2>${body}`;
  el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buy(b.dataset.buy));
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => setDistrict(c, +b.dataset.slot, b.dataset.d));
}
// The four districts of a city: buttons to set them in your own city on your
// turn, a plain list anywhere else.
function districtsHTML(c, canSet) {
  const rows = c.d.map((k, i) => {
    const name = t('district', { n: i + 1 });
    if (!canSet) return `<div class="dist"><span>${name}: ${k ? t('d_' + k) : t('dEmpty')}</span></div>`;
    return `<div class="dist"><span>${name}</span>` + DISTRICTS.map(d => {
      const full = d === 'industrial' && k !== 'industrial' && countD(c, 'industrial') >= MAX_INDUSTRY;
      const poor = k !== d && G.money[G.side] < dCost(c);
      return `<button class="dbtn" data-slot="${i}" data-d="${d}" aria-pressed="${k === d}" ${full ? `disabled title="${t('dMaxIndustry', { max: MAX_INDUSTRY })}"` : poor ? `disabled title="${t('need', { m: fmt(dCost(c)) })}"` : ''}>${t('d_' + d)}</button>`;
    }).join('') + '</div>';
  }).join('');
  const why = canSet ? `<p>${t('dSetHow')} ${dCost(c) ? t('dCost', { m: fmt(DISTRICT_COST) }) : t('dFree')}</p><p>${t('dWhy_hospital')} ${t('dWhy_quarantine')} ${t('dWhy_industrial', { m: fmt(INDUSTRY_MONEY), max: MAX_INDUSTRY })}</p>` : '';
  const sick = (c.sick ? `<p class="warn">${t('vCity')}</p>` : '') + (c.hot ? `<p class="warn">${t('hotCity', { n: c.hot })}</p>` : '');
  return `${sick}<p class="grp">${t('districts')}</p>${why}${rows}`;
}
function setDistrict(c, i, k) {
  if (!myTurn() || c.owner !== G.side) return;
  if (k === 'industrial' && c.d[i] !== 'industrial' && countD(c, 'industrial') >= MAX_INDUSTRY) return;
  if (c.d[i] === k) c.d[i] = null;   // tapping the one it already is empties it, for free
  else {
    const cost = dCost(c);
    if (G.money[G.side] < cost) return;
    G.money[G.side] = r1(G.money[G.side] - cost); c.d[i] = k; c.dFree = false;
  }
  sfx('click'); saveLocal(); render();
}
function log(s) { $('#log').textContent = s; }

// ---------- sound ----------
let ac = null;
function sfx(kind) {
  if (!PREFS.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const tone = (f, d, type = 'square', v = .06, at = 0, f2) => {
      const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
      g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d);
      o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + d);
    };
    const noise = (d, v = .12, at = 0) => {
      const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(ac.destination); s.start(ac.currentTime + at);
    };
    if (kind === 'click') tone(520, .05);
    if (kind === 'step') tone(180, .06, 'triangle', .05);
    if (kind === 'shot') { noise(.12, .15); tone(300, .1, 'square', .04, 0, 90); }
    if (kind === 'boom') { noise(.5, .25); tone(90, .45, 'sawtooth', .06, 0, 40); }
    if (kind === 'buy') { tone(440, .08); tone(660, .1, 'square', .05, .08); }
    if (kind === 'take') { tone(392, .1); tone(523, .1, 'square', .06, .1); tone(659, .18, 'square', .06, .2); }
    if (kind === 'win') [392, 523, 659, 784].forEach((f, i) => tone(f, .2, 'square', .06, i * .15));
    if (kind === 'lose') [330, 262, 196].forEach((f, i) => tone(f, .25, 'triangle', .07, i * .2));
  } catch (e) { }
}
function hud() { const b = $('#soundBtn'); b.textContent = PREFS.sound ? t('soundOn') : t('soundOff'); b.setAttribute('aria-label', t('soundLabel')); b.title = t('soundLabel'); }

// ---------- cards ----------
function cardShow(html) { $('#card').innerHTML = html; $('#cover').hidden = false; const f = $('#card').querySelector('.row button:last-child, .row .btn:last-child'); f && f.focus({ preventScroll: true }); $('#cover').scrollTop = 0; }
function cardHide() { $('#cover').hidden = true; cv.focus({ preventScroll: true }); }
function levelPick() {
  return `<fieldset class="lvl"><legend>${t('levelPick')}</legend>${Object.keys(LEVELS).map(k =>
    `<label><input type="radio" name="lvl" value="${k}"${PREFS.level === k ? ' checked' : ''}> <b>${t(k)}</b> <span>${t(k + 'Why')}</span></label>`).join('')}</fieldset>`;
}
const chip = s => `<span class="chip" style="background:${TEAM[s].flag}"></span>`;
// Decided 5 Nov: pick Player or Computer for each team; friends share the device.
function setupCard(sure = false) {
  const who = mapTeams().map(s => `<div class="who"><b>${chip(s)}${tn(s)}</b>${['human', 'cpu'].map(c =>
    `<label><input type="radio" name="ctrl-${s}" value="${c}"${PREFS.ctrl[s] === c ? ' checked' : ''}> ${t(c === 'human' ? 'player' : 'computer')}</label>`).join('')}</div>`).join('');
  cardShow(`<h2>${t('setupTitle')}</h2>${sure ? `<p>${t('newSure')}</p>` : ''}<fieldset class="lvl"><legend>${t('whoPlays')}</legend>${who}</fieldset>${levelPick()}
    <fieldset class="lvl"><legend>${t('wherePlay')}</legend><label><input type="radio" name="where" value="here"${PREFS.where !== 'online' ? ' checked' : ''}> <b>${t('hereDevice')}</b></label><label><input type="radio" name="where" value="online"${PREFS.where === 'online' ? ' checked' : ''}> <b>${t('online')}</b> <span>${t('onlineWhy')}</span></label></fieldset>
    ${mapPick()}
    <fieldset class="lvl"><legend>${t('creativePick')}</legend><label><input type="checkbox" id="creative"${PREFS.creative ? ' checked' : ''}> <span>${t('creativeLabel')}</span></label></fieldset>
    <p class="warn" id="setupMsg" hidden>${t('needPlayer')}</p>
    <div class="row"><button class="btn quiet" id="how">${t('howBtn')}</button><button class="btn quiet" id="no">${t('cancel')}</button><button class="btn" id="yes">${t('startGame')}</button></div>`);
  $('#no').onclick = () => titleCard();
  const keep = () => { const card = $('#card'); PREFS.creative = !!$('#creative')?.checked; PREFS.where = card.querySelector('input[name=where]:checked')?.value || 'here'; for (const s of TEAMS) { const v = card.querySelector(`input[name=ctrl-${s}]:checked`)?.value; if (v) PREFS.ctrl[s] = v; } const r = card.querySelector('input[name=lvl]:checked'); if (r) PREFS.level = r.value; savePrefs(); };
  $('#card').querySelectorAll('input').forEach(i => i.onchange = keep);
  $('#card').querySelectorAll('input[name=map]').forEach(i => i.onchange = () => { keep(); pickMap(i.value); setupCard(sure); });
  $('#how').onclick = () => { keep(); guideCard(0, () => setupCard(sure)); };
  $('#yes').onclick = () => {
    const card = $('#card'), ctrl = {};
    for (const s of TEAMS) ctrl[s] = card.querySelector(`input[name=ctrl-${s}]:checked`)?.value || PREFS.ctrl[s] || 'cpu';
    if (!mapTeams().some(s => ctrl[s] === 'human')) { $('#setupMsg').hidden = false; return; }
    PREFS.ctrl = ctrl;
    const r = card.querySelector('input[name=lvl]:checked'); if (r) PREFS.level = r.value;
    PREFS.where = card.querySelector('input[name=where]:checked')?.value || 'here';
    PREFS.creative = !!$('#creative')?.checked;
    savePrefs();
    if (PREFS.where === 'online') startOnline(); else { cardHide(); newGame(); }
  };
}
// A computer team signs if it doesn't dislike you, or if you have nukes (it
// would rather not be in a race with you). Players on this device just sign.
function signTreaty(a, b) {
  if (!myTurn() || G.side !== a) return;
  if (!isHuman(b) && rel(a, b) < 0 && !hasThreat(a)) { log(t('treatyNo', { team: tn(b) })); sfx('click'); return; }
  (G.treaty = G.treaty || {})[pk(a, b)] = 1;
  rec({ k: 't', a, b }); saveLocal(); sfx('take'); log(t('treatySigned', { team: tn(b) }));
}
function teamsCard() {
  if (!G) return;
  const v = G.view;
  const rows = TEAMS.filter(s => s !== v && !(G.absent || {})[s]).map(s => {
    const why = G.out[s] ? '' : aidProblem(v, s);
    const route = !G.out[s] && s !== v && allied(v, s), shut = route && (G.shut || {})[pk(v, s)];
    const rp = route ? `<p>${t(shut ? 'routeShut' : 'routeOpen', { m: ROUTE_MONEY })}</p>${hasVirus(s) ? `<p class="warn">${t(shut ? 'routeSafe' : 'routeRisk', { team: tn(s) })}</p>` : ''}` : '';
    const rb = route ? `<button class="btn small" data-route="${s}" ${myTurn() && G.side === v ? '' : 'disabled'}>${t(shut ? 'routeOpenBtn' : 'routeShutBtn')}</button>` : '';
    return `<div class="tm"><div class="grow"><h3>${chip(s)}${tn(s)}</h3><p>${t(isHuman(s) ? 'player' : 'computer')} · ${relWord(v, s)}</p>
      <p>${t('score', { n: signed(rel(v, s)) })}</p>${why ? `<p>${why}</p>` : ''}${rp}</div>
      ${(G.treaty || {})[pk(v, s)] ? `<p>${t('treatyOn')}</p>` : ''}
      ${G.out[s] ? '' : `<div class="col">${rb}${(G.treaty || {})[pk(v, s)] ? '' : `<button class="btn small" data-treaty="${s}" ${myTurn() && G.side === v ? '' : 'disabled'}>${t('treatyBtn')}</button>`}<button class="btn small" data-aid="${s}" ${why ? 'disabled' : ''}>${t('give', { m: AID })}</button></div>`}</div>`;
  }).join('');
  cardShow(`<h2>${t('teamsTitle')}</h2><p>${t('how9')}</p>${rows}<div class="row"><button class="btn" id="close">${t('done')}</button></div>`);
  $('#close').onclick = cardHide;
  $('#card').querySelectorAll('[data-aid]').forEach(b => b.onclick = () => { giveAid(v, b.dataset.aid); teamsCard(); });
  $('#card').querySelectorAll('[data-treaty]').forEach(b => b.onclick = () => { signTreaty(v, b.dataset.treaty); teamsCard(); render(); });
  $('#card').querySelectorAll('[data-route]').forEach(b => b.onclick = () => {
    const s = b.dataset.route, shut = !(G.shut || {})[pk(v, s)];
    lockRoute(v, s, shut); sfx('click'); saveLocal(); log(t(shut ? 'routeShutLog' : 'routeOpenLog', { team: tn(s) })); teamsCard(); render();
  });
}
// ---------- How to play ----------
// Decided 6 Nov: the rules were an 11-line list on the start card that nobody
// read. Now How to play is a button you choose (on the start card, the setup
// card, and the ? in the top bar, so it's there in the middle of a game too).
// It's a little picture book: each page is a moving picture made from the
// game's own map and unit art, with one short line under it. The money line
// and the last page follow the level picked (the level in play, mid-game).
const GW = 5, GH = 3;                        // each picture is 5 by 3 squares
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const span = (k, a, b) => ease((k - a) / (b - a));   // 0 before a, 1 after b
const gUnit = (type, side, x, y, more = {}) => ({ type, side, px: x, py: y, hp: UNITS[type].hp, fuel: FUEL, moved: false, acted: false, ang: side === 'green' ? Math.PI / 2 : -Math.PI / 2, ...more });
function gTap(c, x, y, k) {                  // a finger tap: a ring that grows and fades
  if (k <= 0 || k >= 1) return;
  c.strokeStyle = `rgba(242,232,200,${1 - k})`; c.lineWidth = 4;
  c.beginPath(); c.arc(x * TS + TS / 2, y * TS + TS / 2, 8 + k * 16, 0, 7); c.stroke();
}
function gNum(c, text, x, y, k) {
  if (k <= 0 || k >= 1) return;
  c.font = '12px "Press Start 2P", monospace'; c.textAlign = 'center';
  c.fillStyle = '#1b1a15'; c.fillText(text, x * TS + TS / 2 + 2, y * TS + 12 - k * 16 + 2);
  c.fillStyle = '#f2d98a'; c.fillText(text, x * TS + TS / 2, y * TS + 12 - k * 16);
}
function gShot(c, x0, y0, x1, y1, k) {
  if (k <= 0 || k >= 1) return;
  const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1), X0 = x0 * TS + TS / 2, Y0 = y0 * TS + TS / 2, X1 = x1 * TS + TS / 2, Y1 = y1 * TS + TS / 2;
  c.strokeStyle = '#f2d98a'; c.lineWidth = 3; c.beginPath();
  c.moveTo(X0 + (X1 - X0) * b, Y0 + (Y1 - Y0) * b); c.lineTo(X0 + (X1 - X0) * a, Y0 + (Y1 - Y0) * a); c.stroke();
}
function gBoom(c, x, y, k) {
  if (k <= 0 || k >= 1) return;
  const cx = x * TS + TS / 2, cy = y * TS + TS / 2, r = 6 + k * 22;
  for (let i = 0; i < 10; i++) { const an = i * .63, d = r * (.4 + (i % 3) * .3); c.fillStyle = i % 2 ? '#e0a040' : '#5a5040'; c.fillRect(cx + Math.cos(an) * d - 3, cy + Math.sin(an) * d - 3, 6, 6); }
}
function gSquares(c, list) { for (const [x, y] of list) { c.fillStyle = 'rgba(232,223,200,.22)'; c.fillRect(x * TS + 3, y * TS + 3, TS - 6, TS - 6); c.fillStyle = 'rgba(232,223,200,.7)'; c.fillRect(x * TS + TS / 2 - 2, y * TS + TS / 2 - 2, 4, 4); } }
function gLabel(c, text, x, y, col = '#e8dfc8') {   // a little label on a dark box, x and y in pixels
  c.font = '10px "Press Start 2P", monospace'; c.textAlign = 'left';
  const w = c.measureText(text).width + 12;
  c.fillStyle = '#1b1a15'; c.fillRect(x, y, w, 20); c.fillStyle = col; c.fillText(text, x + 6, y + 14);
  return w;
}
const near2 = (x, y, skip = []) => { const out = []; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const d = Math.abs(i - x) + Math.abs(j - y); if (d && d <= 2 && !skip.some(([a, b]) => a === i && b === j)) out.push([i, j]); } return out; };
const GUIDE = [
  { key: 'move', map: ['pppfp', 'ppppp', 'pfppp'], loop: 4.2, draw(c, k, now) {
    const go = span(k, 2, 2.8), u = gUnit('tank', 'green', 1 + go * 2, 1, { moved: k > 2 });
    if (k > .6 && k < 2) { gSquares(c, near2(1, 1)); brackets(1, 1, '#e8c35a', 2, 10, 3, c); }
    if (k > 1.6 && k < 2.3) brackets(3, 1, '#e8c35a', 2, 10, 3, c);
    drawUnit(c, u, now, true);
    gTap(c, 1, 1, (k - .6) / .5); gTap(c, 3, 1, (k - 1.6) / .5);
  } },
  { key: 'fire', map: ['ppppp', 'ppppp', 'ppfpp'], loop: 4.2, draw(c, k, now) {
    const me = gUnit('tank', 'green', 1, 1, { moved: true, acted: k > 2.2 }), foe = gUnit('tank', 'red', 3, 1, { hp: k > 2 ? 1 : 2 });
    if (k > .4 && k < 2.2) { brackets(1, 1, '#e8c35a', 2, 10, 3, c); brackets(3, 1, '#e0553f', 1, 12, 4, c); }
    drawUnit(c, foe, now, false); drawUnit(c, me, now, true);
    gTap(c, 3, 1, (k - 1.2) / .5); gShot(c, 1, 1, 3, 1, (k - 1.6) / .35); gNum(c, '-1', 3, 1, (k - 2) / .9);
  } },
  { key: 'marks', map: ['ppppp', 'ppppp', 'ppppp'], loop: 5, draw(c, k, now) {
    const fresh = k > 3.5;
    drawUnit(c, gUnit('tank', 'green', .6, 1, { moved: false }), now, true);
    drawUnit(c, gUnit('soldier', 'green', 2, 1, { moved: !fresh }), now, true);
    drawUnit(c, gUnit('artillery', 'green', 3.4, 1, { moved: !fresh, acted: !fresh }), now, true);
    c.font = '10px "Press Start 2P", monospace';
    const w = c.measureText(t('endTurn')).width + 12, bx = GW * TS - w - 6, by = GH * TS - 26;
    if (k > 2.4) gLabel(c, t('endTurn'), bx, by, k > 3.1 && k < 3.5 ? '#e8c35a' : '#e8dfc8');   // the End turn button, pressed
    gTap(c, (bx + w / 2 - TS / 2) / TS, (by + 10 - TS / 2) / TS, (k - 3) / .5);
  } },
  { key: 'city', map: ['ppppp', 'pcppp', 'ppppp'], loop: 5, draw(c, k, now, L) {
    drawFlag({ x: 1, y: 1, owner: 'green' }, c);
    const paid = (k > 1 ? 1 : 0) + (k > 2.2 ? 1 : 0), bought = k > 3.6, money = L.start + paid * CITY_MONEY - (bought ? UNITS.tank.cost : 0);
    gLabel(c, t('money', { m: fmt(money) }), 6, 6);
    gNum(c, '+1', 1, 1, (k - .5) / .9); gNum(c, '+1', 1, 1, (k - 1.7) / .9);
    gTap(c, 1, 1, (k - 2.7) / .5);
    if (k > 2.9 && k < 3.8) {                 // the shop, with a tank in it
      const X = 2 * TS + 4, Y = TS / 2;
      c.fillStyle = '#1b1a15'; c.fillRect(X, Y, TS * 2.4, TS * 1.4); c.fillStyle = '#3a3828'; c.fillRect(X + 3, Y + 3, TS * 2.4 - 6, TS * 1.4 - 6);
      drawUnit(c, gUnit('tank', 'green', 2.15, .75), now, false); gLabel(c, '2', X + TS * 1.4, Y + TS * .5, '#e8c35a');
      gTap(c, 2.3, .9, (k - 3.3) / .4);
    }
    if (bought) drawUnit(c, gUnit('tank', 'green', 1, 1), now, false);
  } },
  { key: 'districts', map: ['ppppp', 'ppcpp', 'ppppp'], loop: 6, draw(c, k, now) {
    const d = [k > .6 ? 'industrial' : null, k > 1.4 ? 'industrial' : null, k > 2.2 ? 'hospital' : null, k > 3 ? 'quarantine' : null];
    drawCity({ x: 2, y: 1, d }, now, c); drawFlag({ x: 2, y: 1, owner: 'green' }, c);
    gTap(c, 2, 1, (k - .2) / .5);
    gNum(c, '+' + fmt(INDUSTRY_MONEY * 2), 2, 1, (k - 3.6) / .9);
    const healed = k > 4.4;
    drawUnit(c, gUnit('soldier', 'green', 1, 1, { hp: healed ? 1 : .4 }), now, false);
    gNum(c, '+' + fmt(HOSPITAL_HEAL), 1, 1, (k - 4.3) / .9);
  } },
  { key: 'virus', map: ['ppppp', 'ppcpp', 'ppppp'], loop: 6.4, draw(c, k, now) {
    // a sick city makes half its money and makes the soldier at its gate sick; a hospital cures both
    const cured = k > 3.6, d = [k > 3.2 ? 'hospital' : null, null, null, null];
    drawCity({ x: 2, y: 1, d, sick: !cured }, now, c); drawFlag({ x: 2, y: 1, owner: 'green' }, c);
    gNum(c, '+' + fmt(CITY_MONEY / 2), 2, 1, (k - .3) / 1);
    const hurt = k > 1.5 && !cured;
    drawUnit(c, gUnit('soldier', 'green', 1, 1, { sick: cured ? 0 : 1, hp: UNITS.soldier.hp - (hurt || cured ? VIRUS_HURT : 0) }), now, false);
    gNum(c, '-' + fmt(VIRUS_HURT), 1, 1, (k - 1.4) / .9);
    gTap(c, 2, 1, (k - 2.6) / .5);
    if (cured) gLabel(c, t('gCured'), 2 * TS - 10, TS * 2.3, '#7fb069');
  } },
  { key: 'ships', map: ['ppwww', 'ppwww', 'ppwww'], loop: 5, draw(c, k, now) {
    drawUnit(c, gUnit('soldier', 'green', 1, 1, { moved: true }), now, true);
    if (k > .4 && k < 1.6) { c.fillStyle = 'rgba(232,223,200,.22)'; c.fillRect(2 * TS + 3, TS + 3, TS - 6, TS - 6); }
    gTap(c, 2, 1, (k - .8) / .5);
    const go = span(k, 2.4, 3.6);
    if (k > 1.6 && k < 2.4) drawUnit(c, gUnit('destroyer', 'green', 2, 0, { ang: 0 }), now, false);          // built, bow up
    if (k >= 2.4) drawUnit(c, gUnit('destroyer', 'green', 3 + go, 1, { ang: Math.PI / 2 }), now, false);   // then it sails off
  } },
  { key: 'air', map: ['ppmwp', 'cpmww', 'ppwwp'], loop: 7, draw(c, k, now) {
    // out over the sea and back, then down onto the city's runway, where the fuel fills up
    drawFlag({ x: 0, y: 1, owner: 'green' }, c);
    drawRunway({ sq: [[0, 2], [1, 2]], cx: 0, cy: 1 }, c, 'green');
    const out = span(k, .4, 2.4), back = span(k, 2.8, 4.4), down = span(k, 4.6, 5.2), x = 4 * out - 3 * back;
    const fuel = k > 5.8 ? FUEL : Math.round(FUEL - 4 * out - 3 * back - down);
    const ang = k < 2.6 ? Math.PI / 2 : k < 4.5 ? -Math.PI / 2 : Math.PI;
    drawUnit(c, gUnit('interceptor', 'green', x, 1 + down, { fuel, ang }), now, false);
    gLabel(c, `${fuel} / ${FUEL}`, 6, 6, fuel <= 4 ? '#e0a040' : '#9fb8c8');
    if (k > 5.2) gLabel(c, t('gRunway', { n: 2, of: RUNWAY_HOLDS }), 6, 30);
  } },
  { key: 'bomb', map: ['ppppp', 'ppppp', 'pppfp'], loop: 5, draw(c, k, now) {
    // 2 squares away: no bomb (a red X); 1 square away: the bomb drops
    const step = span(k, 1.4, 2.1), foe = gUnit('tank', 'red', 3, 1, { hp: k > 2.8 ? UNITS.tank.hp - 1 : UNITS.tank.hp });
    drawUnit(c, foe, now, false);
    drawUnit(c, gUnit('bomber', 'green', 1 + step, 1), now, false);
    if (k > .4 && k < 1.4) { c.strokeStyle = '#e0553f'; c.lineWidth = 4; const X = 2.5 * TS, Y = 1.5 * TS; c.beginPath(); c.moveTo(X - 9, Y - 9); c.lineTo(X + 9, Y + 9); c.moveTo(X + 9, Y - 9); c.lineTo(X - 9, Y + 9); c.stroke(); }
    if (k > 2.1 && k < 2.6) brackets(3, 1, '#e0553f', 1, 12, 4, c);
    gBoom(c, 3, 1, (k - 2.5) / .6);
  } },
  { key: 'nuke', map: ['ppppp', 'ppppp', 'ppppc'], loop: 6.4, draw(c, k, now) {
    // flies in next to the tank, drops the bomb: 15 on the tank, 5 on everything round it (the green soldier too), fallout on the city
    const boom = k > 1.8, hot = k > 2.2;
    drawCity({ x: 4, y: 2, hot }, now, c); drawFlag({ x: 4, y: 2, owner: 'red' }, c);
    if (!hot) { drawUnit(c, gUnit('tank', 'red', 3, 1, { ang: -Math.PI / 2 }), now, false); drawUnit(c, gUnit('soldier', 'red', 4, 0, { ang: -Math.PI / 2 }), now, false); drawUnit(c, gUnit('soldier', 'green', 2, 2), now, false); }
    drawUnit(c, gUnit('nuclearBomber', 'green', span(k, .3, 1.3) * 2, 1, { spent: boom }), now, false);
    gShot(c, 2, 1, 3, 1, (k - 1.4) / .4);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) gBoom(c, 3 + dx, 1 + dy, (k - 1.8 - (dx || dy ? .15 : 0)) / .9);
    gNum(c, '-15', 3, 1, (k - 1.9) / .9);
    for (const [x, y] of [[4, 0], [2, 2]]) gNum(c, '-' + fmt(NUKE_SPLASH), x, y, (k - 2) / .9);
    if (k > 3) gLabel(c, t('gFallout'), 6, TS * 2.3, '#e8c83a');
  } },
  { key: 'silo', map: ['ppppp', 'ppppp', 'ppppp'], loop: 6.4, draw(c, k, now) {
    // the missile leaves the silo, crawls across in two hops (two turns), then the blast, biggest in the middle
    drawUnit(c, gUnit('nuclearSilo', 'green', 0, 1, { ang: 0 }), now, false);
    const hop = k < 1.2 ? 0 : k < 2.4 ? 1 : 2, x = [.4, 2, 3.6][hop] + (hop < 2 ? span(k % 1.2, 0, .5) * 0 : 0);
    if (k < 3.2) { drawTargetX(c, 4, 1, 2 - hop || null); drawUnit(c, gUnit('nuclearMissile', 'green', Math.min(x, 3.6), 1), now, false); }
    if (k > .4 && k < 3) gLabel(c, t('gTurns', { n: 2 - hop || 1 }), 6, 6);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 0; dx++) gBoom(c, 4 + dx, 1 + dy, (k - 3.2 - (Math.abs(dx) + Math.abs(dy)) * .12) / 1);
    gNum(c, '-15', 4, 1, (k - 3.3) / .9); gNum(c, '-7.5', 3, 2, (k - 3.5) / .9); gNum(c, '-3.8', 2, 0, (k - 3.7) / .9);
  } },
  { key: 'treaty', map: ['ppppp', 'pcpcp', 'ppppp'], loop: 6, draw(c, k, now) {
    // two teams with silos stand off; then they sign and stop building
    drawFlag({ x: 1, y: 1, owner: 'green' }, c); drawFlag({ x: 3, y: 1, owner: 'red' }, c);
    drawUnit(c, gUnit('nuclearSilo', 'green', 0, 2, { ang: 0 }), now, false); drawUnit(c, gUnit('nuclearSilo', 'red', 4, 2, { ang: 0 }), now, false);
    if (k < 3) gLabel(c, t('gStandoff'), 2 * TS - 28, 6, '#e0a040');
    else gLabel(c, t('gTreaty'), 2 * TS - 22, 6, '#7fb069');
    gTap(c, 2, 0, (k - 2.7) / .5);
  } },
  { key: 'reactor', map: ['ppppp', 'ppppp', 'ppppp'], loop: 6, draw(c, k, now) {
    // turned up from 1 to 5: more money each turn, and then it blows
    const pw = Math.min(5, 1 + Math.floor(k / .9)), up = k < 4.6;
    if (up) drawUnit(c, gUnit('nuclearReactor', 'green', 2, 1, { ang: 0 }), now, false);
    if (up) { gNum(c, '+' + pw, 2, 1, (k % .9) / .9); gLabel(c, t('reactorLvl', { n: pw }), 6, 6); }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) gBoom(c, 2 + dx, 1 + dy, (k - 4.6 - (dx || dy ? .15 : 0)) / 1);
  } },
  { key: 'build', map: ['ppppp', 'ppppp', 'ppfpp'], loop: 4.6, draw(c, k, now) {
    drawUnit(c, gUnit('soldier', 'green', 1, 1, { moved: true }), now, true);
    if (k > .4 && k < 2.6) gSquares(c, [[2, 1], [1, 0], [0, 1], [1, 2]]);
    gTap(c, 2, 1, (k - 1) / .5);
    if (k > 1.4 && k < 2.6) { const X = 2.6 * TS, Y = 2; c.fillStyle = '#1b1a15'; c.fillRect(X, Y, TS * 2.3, TS * 1.1); ['defenseGun', 'aaGun'].forEach((g, i) => drawUnit(c, gUnit(g, 'green', 2.65 + i * 1.1, .02, { ang: 0 }), now, false)); gTap(c, 2.65, 0, (k - 2) / .5); }
    if (k > 2.6) drawUnit(c, gUnit('defenseGun', 'green', 2, 1, { ang: Math.PI / 2 }), now, false);
  } },
  { key: 'carry', map: ['ppwpp', 'ppwpp', 'ppwpp'], loop: 6, draw(c, k, now) {
    const fly = span(k, 1.4, 2.8), x = .5 + fly * 2.5, held = k > 1.1 && k < 4.2;
    if (k < 1.1) drawUnit(c, gUnit('soldier', 'green', 1, 1, { moved: false }), now, true);   // waiting for its ride
    if (k > 4.2) drawUnit(c, gUnit('soldier', 'green', 4, 1, { moved: true, acted: true }), now, true);
    drawUnit(c, gUnit('transportChopper', 'green', k < 1.1 ? .5 + span(k, .2, 1) * .5 : k < 2.8 ? 1 + fly * 2 : 3, 1, { cargo: held ? [{}] : [] }), now, false);
    if (k > 3.2 && k < 4.2) { c.fillStyle = 'rgba(127,176,105,.35)'; c.fillRect(4 * TS + 3, TS + 3, TS - 6, TS - 6); }
    gTap(c, 4, 1, (k - 3.7) / .5);
  } },
  { key: 'aa', map: ['ppppp', 'ppppp', 'ppppp'], loop: 4.6, draw(c, k, now) {
    c.fillStyle = 'rgba(224,85,63,.18)';    // the squares it reaches (3)
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (Math.abs(i) + Math.abs(j - 1) <= UNITS.aaGun.rng) c.fillRect(i * TS + 2, j * TS + 2, TS - 4, TS - 4);
    const x = 4.6 - span(k, .3, 2) * 1.8, hit = k > 2.1;
    drawUnit(c, gUnit('aaGun', 'green', 0, 1, { ang: Math.PI / 2 }), now, false);
    if (k < 3.2) drawUnit(c, gUnit('attackJet', 'red', x, 1, { hp: hit ? 1.5 : 3.5, ang: -Math.PI / 2 }), now, false);
    gShot(c, 0, 1, 2.8, 1, (k - 2) / .3); gNum(c, '-2', 2.8, 1, (k - 2.2) / .9);
  } },
  { key: 'teams', map: ['ppppp', 'ppppp', 'ppppp'], loop: 6.4, draw(c, k, now) {
    // a score line from -2 to +1, with the green team's mark on it
    const X0 = 24, X1 = GW * TS - 24, Y = GH * TS - 34, at = v => X0 + (v + 2) / 3 * (X1 - X0);
    c.fillStyle = '#1b1a15'; c.fillRect(X0 - 4, Y - 6, X1 - X0 + 8, 12);
    c.fillStyle = '#c0502e'; c.fillRect(X0, Y - 2, at(-1.5) - X0, 4); c.fillStyle = '#8a826c'; c.fillRect(at(-1.5), Y - 2, at(.5) - at(-1.5), 4); c.fillStyle = '#7fb069'; c.fillRect(at(.5), Y - 2, X1 - at(.5), 4);
    c.font = '10px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillStyle = '#e8dfc8';
    [[-2, '−2'], [0, '0'], [1, '+1']].forEach(([v, s]) => c.fillText(s, at(v), Y + 22));
    const v = k < 1.4 ? 0 : k < 2.6 ? -.5 : k < 3.8 ? 0 : k < 5 ? .5 : 1;
    flagShape('red', at(v) - 8, Y - 26, 16, 14, c); c.fillStyle = '#1b1a15'; c.fillRect(at(v) - 10, Y - 28, 3, 22);
    drawUnit(c, gUnit('tank', 'green', .3, .2, { hp: 2 }), now, false); drawUnit(c, gUnit('tank', 'red', 3.7, .2, { hp: k > 1.2 && k < 2.6 ? 1 : 2 }), now, false);
    gShot(c, .3, .2, 3.7, .2, (k - .9) / .35);
    if (k > 2.6 && k < 5) { gNum(c, '+0.5', 2, .5, ((k - 2.6) % 1.2) / 1); gLabel(c, '4', 2 * TS + 8, TS * .2, '#e8c35a'); }
    if (k > 5) gLabel(c, '+1', 2 * TS + 4, TS * .2, '#7fb069');
  } },
  { key: 'ally', map: ['ppppp', 'ppppp', 'ppppp'], loop: 7.4, draw(c, k, now) {
    // tap Teams, give a team 4 money twice, and at +1 you're allies
    const gifts = (k > 1.9 ? 1 : 0) + (k > 3.3 ? 1 : 0), score = gifts * STEP * 1, ally = gifts === 2;
    c.font = '10px "Press Start 2P", monospace';
    gLabel(c, t('money', { m: 8 - gifts * AID }), 6, 6);
    const tw = c.measureText(t('teams')).width + 12; gLabel(c, t('teams'), GW * TS - tw - 6, 6, k > .5 && k < .9 ? '#e8c35a' : '#e8dfc8');
    gTap(c, (GW * TS - tw / 2 - 6 - TS / 2) / TS, (16 - TS / 2) / TS, (k - .4) / .5);
    if (k > .9 && k < 4.6) {                 // the Teams card, with the red team on it
      const X = 14, Y = 32, W = GW * TS - 28, H = GH * TS - 42;
      c.fillStyle = '#1b1a15'; c.fillRect(X, Y, W, H); c.fillStyle = '#3a3828'; c.fillRect(X + 3, Y + 3, W - 6, H - 6);
      flagShape('red', X + 10, Y + 10, 12, 10, c);
      c.textAlign = 'left'; c.fillStyle = '#e8dfc8'; c.fillText(`${tn('red')} · ${ally ? t('ally') : t('neutral')}`, X + 28, Y + 20);
      c.fillStyle = ally ? '#7fb069' : '#e8dfc8'; c.fillText(t('score', { n: signed(score) }), X + 10, Y + 42);
      const pressed = (k > 1.6 && k < 1.95) || (k > 3 && k < 3.35);
      gLabel(c, t('give', { m: AID }), X + 10, Y + 54, pressed ? '#e8c35a' : '#e8dfc8');
      gTap(c, (X + 70 - TS / 2) / TS, (Y + 64 - TS / 2) / TS, (k - 1.5) / .5); gTap(c, (X + 70 - TS / 2) / TS, (Y + 64 - TS / 2) / TS, (k - 2.9) / .5);
    }
    if (k > 4.6) {                           // allies side by side, no red box between them
      drawUnit(c, gUnit('tank', 'green', 1.2, 1.2), now, false); drawUnit(c, gUnit('tank', 'red', 2.8, 1.2, { ang: -Math.PI / 2 }), now, false);
      gLabel(c, t('ally'), 2 * TS + 4, TS * 2.35, '#7fb069');
    }
  } },
  { key: 'level', map: ['ppppp', 'pcpcp', 'ppppp'], loop: 3.6, draw(c, k, now, L) {
    drawFlag({ x: 1, y: 1, owner: 'green' }, c); drawFlag({ x: 3, y: 1, owner: 'red' }, c);
    gNum(c, '+1', 1, 1, (k - .4) / 1); gNum(c, '+' + fmt(CITY_MONEY * L.pay), 3, 1, (k - .4) / 1);
    gLabel(c, t('money', { m: fmt(L.start) }), 6, 6);
  } },
];
let guideAt = 0, guideBack = null, guideT0 = 0, guideTiles = {}, guideLoop = false;
function guideLevel() { const k = G ? G.level : ($('#card').querySelector('input[name=lvl]:checked')?.value || PREFS.level); return [k, LEVELS[k] || LEVELS.normal]; }
function guideText(pg, L, name) {
  const frac = v => t(v >= 1 ? 'frac_all' : v >= .75 ? 'frac_most' : 'frac_half');
  const buy = v => t(v >= 1 ? 'buy_all' : v >= .75 ? 'buy_most' : 'buy_half');
  if (pg.key === 'level') return t('g_level', { m: fmt(L.start), pay: frac(L.pay), buy: buy(L.buy), air: L.air });
  if (pg.key === 'city') return t('g_city', { m: fmt(L.start) });
  if (pg.key === 'move') return t('g_move') + ' ' + t('g_drag');
  if (pg.key === 'nuke') return t('g_nuke', { m: NUKE_SPLASH, n: FALLOUT_TURNS });
  if (pg.key === 'air') return t('g_air', { n: RUNWAY_HOLDS });
  return t('g_' + pg.key);
}
function guideCard(i = 0, back = guideBack) {
  const [lk, L] = guideLevel();
  guideAt = Math.max(0, Math.min(GUIDE.length - 1, i)); guideBack = back; guideT0 = performance.now();
  const pg = GUIDE[guideAt], last = guideAt === GUIDE.length - 1;
  const title = pg.key === 'level' ? t('g_level_t', { name: t(lk) }) : t('g_' + pg.key + '_t');
  cardShow(`<h2>${t('howBtn')}</h2><p class="gstep">${t('gPage', { n: guideAt + 1, of: GUIDE.length })} · ${title}</p>
    <canvas class="gpic" id="gpic" width="${GW * TS}" height="${GH * TS}" aria-hidden="true"></canvas>
    <p class="gtext">${guideText(pg, L, lk)}</p>
    <div class="gdots" aria-hidden="true">${GUIDE.map((_, j) => `<i class="${j === guideAt ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row"><button class="btn quiet" id="gClose">${t('gClose')}</button>${guideAt ? `<button class="btn quiet" id="gBack">${t('gBack')}</button>` : ''}<button class="btn" id="gNext">${last ? t('done') : t('gNext')}</button></div>`);
  $('#gClose').onclick = () => guideBack();
  const bk = $('#gBack'); if (bk) bk.onclick = () => guideCard(guideAt - 1);
  $('#gNext').onclick = () => last ? guideBack() : guideCard(guideAt + 1);
  if (!guideLoop) { guideLoop = true; requestAnimationFrame(guideFrame); }   // one loop, however many pages are turned
}
function guideFrame(now) {
  if (!guideDraw(now)) { guideLoop = false; return; }
  requestAnimationFrame(guideFrame);
}
function guideDraw(now) {
  const c = $('#gpic')?.getContext('2d'); if (!c || $('#cover').hidden) return false;
  const pg = GUIDE[guideAt], [, L] = guideLevel();
  const g = guideTiles[pg.key] || (guideTiles[pg.key] = paintTiles(pg.map, 11 + guideAt));
  c.imageSmoothingEnabled = false; c.drawImage(g, 0, 0, GW * TS, GH * TS);
  if (!['districts', 'virus', 'nuke', 'silo', 'reactor'].includes(pg.key)) pg.map.forEach((row, y) => [...row].forEach((ch, x) => ch === 'c' && drawCity({ x, y }, now, c)));
  pg.draw(c, ((now - guideT0) / 1000) % pg.loop, now, L);
  return true;
}
$('#card').addEventListener('keydown', e => {
  if (!$('#gpic')) return;
  if (e.key === 'ArrowRight') guideCard(guideAt + 1); else if (e.key === 'ArrowLeft') guideCard(guideAt - 1); else if (e.key === 'Escape') guideBack();
});
// Decided 14 Nov, from his report: there was no way back into an online game
// without its link. Each device already remembers its team for every online
// game it joined (`conquest-online:<id>`), so the start card lists those games
// with whose turn it is, and Play opens one. Finished and deleted games drop
// off the list.
function onlineGames() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('conquest-online:')) out.push({ id: k.slice(16), team: localStorage.getItem(k) }); } } catch (e) { }
  return out;
}
async function fillOnlineList() {
  const box = $('#olist'); if (!box) return;
  const games = onlineGames(); if (!games.length) { box.hidden = true; return; }
  const rows = await Promise.all(games.map(g => rpc('match_get', { p_id: g.id }).then(r => ({ ...g, row: r[0] || null })).catch(() => ({ ...g, row: undefined }))));
  const live = rows.filter(g => g.row !== null);   // undefined = couldn't reach it right now; keep it
  for (const g of rows) if (g.row === null || g.row?.state?.over) { try { localStorage.removeItem(seatKey(g.id)); } catch (e) { } }
  const show = live.filter(g => !g.row?.state?.over).sort((a, b) => (b.row?.state?.turn || 0) - (a.row?.state?.turn || 0));
  if (!$('#olist')) return;
  if (!show.length) { box.hidden = true; return; }
  box.innerHTML = `<h3>${t('yourOnline')}</h3>` + show.map(g => {
    const st = g.row?.state, mine = st && st.side === g.team;
    const line = !st ? t('olOffline') : mine ? t('olYourTurn', { n: st.turn }) : t('olWaiting', { team: tn(st.side), n: st.turn });
    return `<div class="tm"><div class="grow"><p>${chip(g.team)}${t('olYou', { team: tn(g.team) })} · ${line}</p></div><a class="btn small" href="${linkFor(g.id)}">${t('olPlay')}</a></div>`;
  }).join('');
  box.hidden = false;
}
// The title screen comes first on a plain load (the Menu button reloads to
// it), then Pick a file. A ?game= link skips both, since the link is the way
// in and the online game is the link's, not a file's; a ?map= link gets the
// title screen and then asks for a file, because playing the map saves there.
// This game's cards aren't on RDG.card, and RDG.title only calls open(), so
// it's handed one that draws into the game's own card (23 Dec).
function titleScreen(then) {
  G = null; sel = null;
  RDG.title({ open: html => cardShow(html) }, { name: t('title'), text: t('titleText'), onPlay: () => showWho(then), onHowto: () => guideCard(0, () => titleScreen(then)), labels: { play: t('play'), howto: t('howBtn'), home: t('back') } });
}
const fileLine = d => { const g = d.game; return g && g.v === SAVE_V && !g.over ? t('fileTurn', { n: g.turn, level: t(g.level in LEVELS ? g.level : 'normal') }) : t('fileNone'); };
// Back and Escape go to the title screen; after it, Play comes back here
// with the same next step (the shared map's, or the start card)
function showWho(then = titleCard) {
  cardShow(`<h2>${t('pickFile')}</h2><div id="who"></div><div class="row"><button class="btn quiet" id="toTitle">${t('backBtn')}</button></div>`);
  SaveFiles.mount($('#who'), { game: KEY, summary: fileLine, onPick: (n, m) => { useFile(n, m); then(); } });
  $('#toTitle').onclick = () => titleScreen(then);
  $('#who .file')?.focus({ preventScroll: true });
}
$('#card').addEventListener('keydown', e => { if (e.key === 'Escape' && $('#toTitle')) { e.preventDefault(); $('#toTitle').click(); } });
function useFile(n, m) {
  me = n; loadPrefs(read().prefs); hud();
  SaveFiles.badge($('#whoBtn'), n, m);
}
// Changing file mid-game: the game is already saved after every action, so
// it only has to stop. Not while a computer team moves, or online.
$('#whoBtn').onclick = () => { if (busy || ONLINE) return; G = null; sel = null; showWho(); };
function titleCard() {
  let saved = read().game;
  if (saved && saved.v !== SAVE_V) saved = null;   // the two-team game from before 5 Nov
  cardShow(`<h1>${t('title')}</h1><p>${t('intro')}</p>
    ${saved ? `<p>${t('localSaved', { n: saved.turn })}</p>` : ''}
    <div id="olist" hidden></div>
    <div class="row"><button class="btn quiet" id="how">${t('howBtn')}</button>${saved ? `<button class="btn quiet" id="fresh">${t('newGame')}</button><button class="btn" id="go">${t('keepPlaying')}</button>` : `<button class="btn" id="go">${t('start')}</button>`}</div>`);
  $('#go').onclick = () => { if (saved) { cardHide(); resume(saved); } else setupCard(); };
  const f = $('#fresh');
  if (f) f.onclick = () => setupCard(true);
  $('#how').onclick = () => guideCard(0, titleCard);
  $('#card .row').insertAdjacentHTML('afterbegin', `<button class="btn quiet" id="maker">${t('makerBtn')}</button>`);
  $('#maker').onclick = makerCard;
  fillOnlineList();
}
function resume(s) {
  useMap(s.map);
  G = s; uid = maxId() + 1;
  for (const u of G.units) { u.px = u.x; u.py = u.y; }
  sel = null; log(t('pickHint')); render(); seeHome(G.side, true);
}

// ---------- input ----------
// A tap picks a square; dragging (mouse or finger) moves the camera, and a
// drag never counts as a tap.
let drag = null, pinch = null;
const touches = new Map();
const worldAt = (cx, cy) => { const b = cv.getBoundingClientRect(); return { x: cam.x + (cx - b.left) / b.width * VW, y: cam.y + (cy - b.top) / b.height * VH }; };
cv.addEventListener('pointerdown', e => {
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2) {   // two fingers: pinch to zoom
    const [a, b] = [...touches.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: ZOOM };
    if (drag) drag.moved = true;
    return;
  }
  drag = { x: e.clientX, y: e.clientY, cx: camGo.x, cy: camGo.y, moved: false, id: e.pointerId };
  if (G?.editing && makerPaints()) { M.last = null; drag.paint = true; drag.moved = true; const w = worldAt(e.clientX, e.clientY); makerStroke(Math.floor(w.x), Math.floor(w.y)); }
});
window.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size >= 2) {
    const [a, b] = [...touches.values()], m = worldAt((a.x + b.x) / 2, (a.y + b.y) / 2);
    setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, m.x, m.y);
    return;
  }
  if (!drag || e.pointerId !== drag.id || pinch) return;
  if (drag.paint) { const w = worldAt(e.clientX, e.clientY); makerStroke(Math.floor(w.x), Math.floor(w.y)); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 8) drag.moved = true;
  if (!drag.moved) return;
  const px = cv.clientWidth / VW;
  clampCam(Object.assign(camGo, { x: drag.cx - dx / px, y: drag.cy - dy / px })); Object.assign(cam, camGo);
});
const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (!touches.size && drag) setTimeout(() => { drag = null; }, 0); };
window.addEventListener('pointerup', lift);
window.addEventListener('pointercancel', e => { lift(e); drag = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); const m = worldAt(e.clientX, e.clientY); setZoom(ZOOM * (e.deltaY < 0 ? 1.12 : 1 / 1.12), m.x, m.y); }, { passive: false });
$('#zIn').onclick = () => setZoom(ZOOM * 1.25);
$('#zOut').onclick = () => setZoom(ZOOM / 1.25);
$('#zIn').setAttribute('aria-label', t('zoomIn')); $('#zIn').title = t('zoomIn');
$('#zOut').setAttribute('aria-label', t('zoomOut')); $('#zOut').title = t('zoomOut');
window.addEventListener('resize', () => fitView());
cv.addEventListener('click', e => {
  if (drag?.moved) return;
  const b = cv.getBoundingClientRect();
  const x = Math.floor(cam.x + (e.clientX - b.left) / b.width * VW), y = Math.floor(cam.y + (e.clientY - b.top) / b.height * VH);
  if (inMap(x, y)) tapTile(x, y);
});
cv.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { cursor.x = Math.max(0, Math.min(MW - 1, cursor.x + d[0])); cursor.y = Math.max(0, Math.min(MH - 1, cursor.y + d[1])); seeTile(cursor.x, cursor.y); e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { tapTile(cursor.x, cursor.y); e.preventDefault(); }
  else if (e.key === 'Escape') { sel = null; render(); }
  else if (e.key === '+' || e.key === '=') setZoom(ZOOM * 1.25);
  else if (e.key === '-' || e.key === '_') setZoom(ZOOM / 1.25);
});
$('#endBtn').onclick = () => { if (myTurn()) { sel = null; nextTurn(); } else if (ONLINE && !busy) watchOnline(0); };
$('#teamsBtn').onclick = teamsCard;
$('#helpBtn').onclick = () => { if ($('#cover').hidden) guideCard(guideBack && G ? guideAt : 0, cardHide); };
$('#helpBtn').setAttribute('aria-label', t('howBtn')); $('#helpBtn').title = t('howBtn');
$('#soundBtn').onclick = () => { PREFS.sound = !PREFS.sound; savePrefs(); hud(); };
$('#backLink').textContent = t('back');
$('#teamsBtn').textContent = t('teams');
$('#inviteBtn').textContent = t('invite');
$('#inviteBtn').onclick = () => { if (ONLINE && $('#cover').hidden) shareCard(); };
hud();
loadArt().then(() => { fitView(); paintGround(); requestAnimationFrame(frame);
  const q = new URLSearchParams(location.search), gid = q.get('game'), mid = q.get('map');
  if (gid) joinOnline(gid); else if (mid) titleScreen(() => openSharedMap(mid)); else titleScreen();
});
