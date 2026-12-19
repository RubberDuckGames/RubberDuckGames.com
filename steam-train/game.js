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
    newland: ['New land', 'Tap a FOR SALE sign to buy more land: mountains, a city that grows, and the coast.'],
    maker: ['Make a map', 'In the Map maker, paint the land and put down towns, farms and mines. Then play it, or share a link.'],
    trials: ['Speed trials', 'Race your engine in the speed trials: tap to keep the pressure in the green. A horse engine always races too.'],
    rival: ['The rival', 'The Red Road Company builds roads, and its trucks take your cargo. The Deconstruction train tears their roads up.'],
    duty: ['Duties', 'Each train has a job: freight, passengers, mail, or a work train that clears the line.'],
    crew: ['The crew', 'Every train needs a driver and a fireman. They get paid at midnight.'],
    newT: 'New on the line', news: 'There\'s something new on the line. Want to see how it works?',
    sched: ['Schedules', 'Give a train a schedule: a list of stops. It goes to each one in order and finds its own way.'],
    trouble: ['Trouble on the line', 'Rock slides and fallen trees block the line. A work train or a repair crew clears them.'],
    shed: ['Engine sheds', 'Engines wear out and can break down. Run them through an engine shed to mend them.'],
  },
  tools: { look: 'Look', track: 'Track', up: 'Take up', shed: 'Engine shed', trains: 'Trains', crew: 'Crew' },
  toolSay: {
    look: 'Tap a train, a switch or a place. Drag to look around.',
    track: 'Drag across the land to lay track.',
    up: 'Drag over track to take it up. Tap an engine shed to take it down.',
    shed: 'Tap a straight piece of track to build an engine shed on it. Engines are mended there.',
  },
  coins: '{c} coins', stars: '★ {s}',
  ordersT: 'Orders', order: '{p}: {k}', orderLine: '{p} wants {n} {k}',
  orderDone: '{p} got all its {k}! +{b} coins and a star.',
  places: { town: 'Town', mine: 'Mine', lumber: 'Lumber camp', farm: 'Farm', oak: 'Oakville', bay: 'Bayside', port: 'Port', quarry: 'Quarry', fish: 'Fishing village', city: 'Fairview City' },
  signs: { mine: 'MINE', lumber: 'LUMBER CAMP', farm: 'FARM', oak: 'OAKVILLE', bay: 'BAYSIDE', port: 'PORT', quarry: 'QUARRY', fish: 'FISHING VILLAGE', city: 'FAIRVIEW CITY' },
  cargo: { coal: 'coal', logs: 'logs', grain: 'grain', goods: 'crates', people: 'people', mail: 'mail', stone: 'stone', fish: 'fish' },
  cargoCap: { coal: 'Coal', logs: 'Logs', grain: 'Grain', goods: 'Crates', people: 'People', mail: 'Mail', stone: 'Stone', fish: 'Fish', crane: 'Crane car' },
  makes: 'Makes', wants: 'Wants', waiting: '{n} waiting', nothing: 'Nothing',
  portNote: 'Ships bring the crates. Coal and logs go out on the next ship.',
  cityNote: 'Fairview City grows as you bring it things. It\'s size {n} of 5.', cityGrew: 'Fairview City grew! It\'s size {n} now.', cityNext: '{n} more deliveries until it grows.',
  // round 3: the land for sale
  notYours: 'That land isn\'t yours yet. Tap its FOR SALE sign to buy it.',
  forSale: 'FOR SALE',
  lands: {
    north: ['The mountains', 'Tall mountains, with a quarry on the far side. Only a long tunnel gets through.'],
    west: ['The west', 'Fairview City, a line of cliffs with one way through, and a lake.'],
    south: ['The coast', 'Beaches, sea cliffs and a fishing village.'],
    nw: ['The high lake', 'A lake up in the mountains.'],
    sw: ['The far beach', 'A quiet beach in the corner.'],
  },
  landAsk: 'This land is for sale. Buy it for {c} coins?', landFirst: 'Buy the land next to it first.', buyLand: 'Buy it · {c} coins', landBought: 'You bought it! {n} is on your map now.',
  townNote: 'People ride to the other town, and the mail goes to the other town or the port.',
  // the engines: a name, a line, and the wheel arrangement steam engines
  // were known by (front wheels, driving wheels, back wheels)
  engines: {
    tank: ['Tank engine', 'Small and cheap. Carries its own water.', '0-4-0'],
    american: ['American', 'The old-time engine with the big smokestack and the cowcatcher.', '4-4-0'],
    ten: ['Ten-wheeler', 'Good at everything.', '4-6-0'],
    mogul: ['Big Mogul', 'Slow and strong. Pulls lots of cars.', '2-6-0'],
    express: ['Express', 'One of the fastest engines on the line.', '4-4-2'],
    mallet: ['Mallet', 'A giant with two sets of wheels. Pulls lots of cars.', '2-6-6-2'],
    // round 5: the oldest kid tester's trains, with his names
    farmer: ['Farmer train', 'Small and green. 3 wagons.', ''],
    p680: ['680p train', 'A good first train. 4 wagons.', ''],
    ad9lumber: ['AD 9 lumber train', 'Strong and steady. 5 wagons.', ''],
    ad9all: ['AD 9 all purpose train', 'Carries anything. 6 wagons.', ''],
    ad9express: ['AD 9 express', 'Very fast. 5 wagons.', ''],
    bigboy: ['BIG BOY', 'The biggest of all: 10 wagons. Fast when empty, slow when full.', ''],
    deco: ['Deconstruction train', 'No wagons. Its tank gunners knock out the Red Road trucks near the track, and it tears up their roads.', ''],
    horse: ['Horse treadmill engine', 'Two horses walk on a moving belt that turns the wheels. Never breaks down. Real ones raced steam engines in 1829 and 1830.', ''],
  },
  hisT: 'Drawn by our oldest kid tester', horsePower: 'Two horse power', oursT: 'Old steam engines',
  wheels: 'Wheels {w}', trainName: 'No. {n} {e}',
  speed: 'Speed', pulls: 'Pulls', sturdy: 'Sturdy', pullsN: '{n} cars', cost: '{c} coins', free: 'Free',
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
  // the clock, schedules, duties, crew and trouble (round 2, 12 Dec)
  clock: 'Day {d} · {h}', hour: '{h}:00',   // the clock pill drops "Day 1 · " on a phone
  duties: { freight: 'Freight', passenger: 'Passengers', mail: 'Mail', work: 'Work train' },
  dutyNote: {
    freight: 'Carries coal, logs, grain, crates, stone and fish.',
    passenger: 'Carries people between the towns.',
    mail: 'Carries the mail. Mail pays more.',
    work: 'Clears rock slides and fallen trees, and mends broken engines on the line.',
  },
  dutyT: 'Duty', scheduleT: 'Schedule', schedBtn: 'Schedule', schedNone: 'No schedule. It stops wherever it goes.',
  schedHelp: 'The train goes to each stop in order, then starts again. It finds its own way.',
  addStop: 'Add a stop', clearSched: 'Clear the schedule', stopPick: 'Add which stop?',
  acts: { both: 'Load and unload', load: 'Load only', unload: 'Unload only', mend: 'Mend the engine' },
  full: 'Wait until full', notFull: 'Don\'t wait', leaveAny: 'Leave any time', leaveAt: 'Leave at {h}',
  up1: 'Move up', remove: 'Remove', shedName: 'Engine shed {n}',
  nextStop: 'Next stop: {s}', lost: 'Can\'t find the way to {s}.',
  crewT: 'Crew', driver: 'Driver', fireman: 'Fireman', repair: 'Repair crew', repairs: 'Repair crews',
  jobs: { driver: 'Drivers', fireman: 'Firemen', repair: 'Repair crews' },
  traits: {
    careful: ['Careful', 'Drives gently, so the engine wears out slower.'],
    speedy: ['Speedy', 'Drives fast, but the engine wears out quicker.'],
    steady: ['Steady', 'Always on time.'],
    strong: ['Strong', 'Shovels coal fast, so the train goes a little faster.'],
    tidy: ['Tidy', 'Keeps the engine clean, so it wears out slower.'],
    jolly: ['Jolly', 'Sings the whole way.'],
    quick: ['Quick', 'Fixes things fast.'],
    brave: ['Brave', 'Not scared of rock slides.'],
  },
  wageDay: '{c} coins a day', freeWage: 'Free',
  hire: 'Hire {n}', someoneElse: 'Someone else', letGo: 'Let go', change: 'Change', onTrain: 'On No. {n}', idle: 'Not on a train',
  needCrew: 'Needs a driver and a fireman.', pickPerson: 'Pick a {j}', nobodyFree: 'Nobody free. Hire someone new.',
  payday: 'Payday! The crew got {c} coins.', paydayFree: 'Payday!',
  wear: 'Wear', wearNote: { ok: 'In good shape.', worn: 'Getting worn. Send it to an engine shed.', bad: 'Worn out! It could break down any time.' },
  broken: 'Broken down!', brokeNews: 'No. {n} broke down! Send a work train or a repair crew.',
  mended: 'No. {n} is mended. -{c} coins', mendedFree: 'No. {n} is mended.',
  shedCost: '{c} coins', shedNeedsStraight: 'Build it on a straight piece of track.', shedThere: 'There\'s already a shed there.', shedNear: 'Not right next to a station.',
  trouble: { rock: 'A rock slide is blocking the line!', tree: 'A tree fell across the line!', fixing: 'The repair crew is on it.' },
  troubleT: { rock: 'Rock slide', tree: 'Fallen tree' },
  troubleNote: 'Trains can\'t get past. A work train clears it by itself, or send a repair crew.',
  sendCrew: 'Send a repair crew · {c} coins', sendCrewFree: 'Send a repair crew', hireCrew: 'Hire a repair crew first',
  cleared: 'The line is clear again!', crewBusy: 'All the repair crews are busy.',
  troubleOn: 'Trouble on the line: On', troubleOff: 'Trouble on the line: Off',
  troubleBox: 'Rock slides, fallen trees and engines breaking down.',
  rosterT: 'Your trains', buyEngine: 'Buy an engine', find: 'Find', open: 'Open',
  status: { run: 'Running', stop: 'Stopped at {p}', broken: 'Broken down!', crew: 'Needs a crew', lost: 'Lost', idle: 'Waiting for work', fixing: 'Clearing the line', blocked: 'Blocked' },
  mapT: 'Map', mapMain: 'The main map', makerBtn: 'Map maker',
  helpTitle: 'How to play',
  help: [
    'Trains: buy engines and see all your trains. Tap a train to pick its duty, its cars, its crew and its schedule.',
    'A schedule is a list of stops. At each stop the train can load, unload, wait until it\'s full, or wait for a time on the clock.',
    'Crew: every train needs a driver and a fireman. They get paid every day at midnight. Repair crews fix trouble on the line.',
    'Engines wear out as they run. A worn-out engine can break down. Run it through an engine shed to mend it.',
    'Rock slides and fallen trees block the line. A work train clears them by itself, or tap one to send a repair crew.',
    'Tap a FOR SALE sign to buy the land around your map: the mountains (a quarry, but only a long tunnel gets through), the west (Fairview City, which grows as you bring it things) and the coast (a fishing village). Cliffs can\'t be crossed at all.',
    'Speed trials (in Trains): race one of your engines down a test track. Tap Shovel coal (or Space) to keep the pressure in the green; too much and the safety valve pops. Win the open trials for a trophy, or race the Red Road Company for a place: win, and their trucks stop going there.',
    'The Red Road Company builds roads to your places, and its trucks take the cargo waiting there. A flag shows who leads each place; one you lead pays more. The Deconstruction train tears up their roads next to its track. Lead every place they serve for a whole day and they give up.',
    'Map maker (on the first card): make your own map. Paint the land, put down places, then play it in Orders or Free build, or share a link so friends can play it.',
    'Pick Track and drag across the land to lay it. Track through a hill is a tunnel and over the river is a bridge. They cost more.',
    'Where three tracks meet there is a switch. Tap it to change the way trains go. The yellow mark shows the way.',
    'Pick Trains to buy an engine, then tap a track to put it on. It runs by itself and turns back at the end of the line.',
    'A train stops at every place it passes. It unloads what the place wants and loads what the place makes.',
    'Tap a train to pick what each car carries, to drive it, or to take it off the line.',
    'Tap a place to see what it makes and what it wants.',
    'Orders: deliver what the orders ask for to earn a star and extra coins.',
    'Take up gives back half of what the track cost.',
    'Keys: arrows move the cursor, Space taps, 1 to 6 pick a tool. With Track, Space starts and stops laying as the cursor moves. H opens this.',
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
  maxTrains: 16, refund: .5,
  orders: 3, orderN: [3, 6], orderBonus: 12,
  // round 2 (12 Dec): the clock, crew, wear and trouble
  hour: 5,                       // seconds of play in a game hour, so a day is 2 minutes
  wage: { driver: 3, fireman: 2, repair: 4 },
  mailPay: 1.5,                  // mail pays half again
  wornAt: 70, breakAt: 100,      // wear: "getting worn", and when it can break down
  breakRate: .04,                // the chance a second of breaking down once worn out
  shedCost: 80, shedStop: 3, mendPer: 4,   // a shed; seconds to mend; 1 coin a mend for every 4 wear
  madeStart: 250,                // extra coins on a made map, which has no first line (round 4)
  troubleEvery: [55, 95],        // seconds between rock slides and fallen trees
  workFix: 4, crewFix: 14, crewCost: 20,   // seconds a work train and a repair crew take, and the crew's call-out
  waitFullMax: 60,               // the longest a train waits to fill up
  shedNear: 1,
};
const COST = { '.': 2, b: 2, t: 3, h: 8, m: 16, w: 8 };   // grass, beach, forest (clearing it), tunnel, mountain tunnel (round 3), bridge
// speed in tiles a second, cars pulled, wear a tile (sturdier engines wear
// slower), length from above in pixels, and which side picture (art)
const ENGINES = {
  tank: { cost: 60, speed: 2.2, pull: 2, wear: .5, len: 14, art: 'engine', boiler: '#3f8a4a', cab: '#d0453a' },
  american: { cost: 90, speed: 2.8, pull: 3, wear: .45, len: 15, art: 'american', boiler: '#8e2a22', cab: '#f2c230' },
  ten: { cost: 130, speed: 2.6, pull: 4, wear: .35, len: 16, art: 'engine', boiler: '#3a5a3a', cab: '#d08a20' },
  mogul: { cost: 110, speed: 1.7, pull: 5, wear: .4, len: 16, art: 'engine', boiler: '#3a3a46', cab: '#8e2a22' },
  express: { cost: 160, speed: 3.6, pull: 3, wear: .5, len: 16, art: 'engine', boiler: '#3a6fd0', cab: '#f2c230' },
  mallet: { cost: 240, speed: 1.5, pull: 8, wear: .45, len: 22, art: 'mallet', boiler: '#2b2b33', cab: '#6b4a2a' },
  // Round 5 (12 Dec): the oldest kid tester's own trains, from his drawing
  // (seen from above, his names, wagons and speeds). His speeds run 3 to 6.5;
  // the game's are tiles a second, so each is his number x HIS_SPEED. BIG BOY
  // is speed 5 empty and 3 full (his "3-5"); its 8-10 wagons are 10. The
  // Deconstruction train has no wagons: it tears up the rival's roads. The
  // costs and wear are ours. `his` is how it's drawn (drawHis).
  farmer: { cost: 70, speed: 3 * .55, pull: 3, wear: .45, len: 13, his: { body: '#5a8a2a', trim: '#f2c230', nose: '#1d1a16', dots: ['ry'], rear: '#c8c4bc', stripes: true, rearLen: 4 } },
  p680: { cost: 100, speed: 4 * .55, pull: 4, wear: .4, len: 15, his: { body: '#1d1a16', trim: '#f2c230', nose: '#c8c4bc', dots: ['rr', 'r', 'r'], rear: '#c8c4bc', rearLen: 4 } },
  ad9lumber: { cost: 150, speed: 5 * .55, pull: 5, wear: .4, len: 16, his: { body: '#1d1a16', trim: '#f2c230', nose: '#c8c4bc', dots: ['rg', 'rg', 'w', 'w'], rear: '#d0453a', stripes: true, rearLen: 5 } },
  ad9all: { cost: 170, speed: 5 * .55, pull: 6, wear: .35, len: 17, his: { body: '#1d1a16', trim: '#8a8680', nose: '#c8c4bc', dots: ['rg', 'rg', 'ry', 'g'], rear: '#c8c4bc', stripes: true, rearLen: 5 } },
  ad9express: { cost: 190, speed: 6.5 * .55, pull: 5, wear: .45, len: 17, his: { body: '#1d1a16', trim: '#3a6fd0', nose: '#c8c4bc', dots: ['rb', 'rb', 'g', 'g'], rear: '#3a6fd0', stripes: true, rearLen: 5 } },
  bigboy: { cost: 280, speed: 5 * .55, speedFull: 3 * .55, pull: 10, wear: .4, len: 26, his: { body: '#1d1a16', trim: '#8a8680', nose: '#c8c4bc', dots: ['Rg', 'y', 'y', 'y', 'ry'], rear: '#c8c4bc', stripes: true, rearLen: 9 } },
  deco: { cost: 120, speed: 3 * .55, pull: 0, wear: .4, len: 22, wrecks: true, guns: true, his: { deco: true } },
  // Round 6 (12 Dec), for giggles: the horse treadmill engine. Two horses
  // walk on a moving belt that turns the wheels, as real ones did in the
  // 1829 and 1830 contests (see trials.js). Horses don't wear out like a
  // boiler, so it never breaks down, and it makes no smoke. Numbers ours.
  horse: { cost: 50, speed: 1.9, pull: 2, wear: 0, len: 16, art: 'horse', horse: true, boiler: '#8a5a2e', cab: '#8a5a2e' },
};
// Round 7 (13 Dec): his own drawings. The redrawn ones squashed his engines
// into one tile, smeared his lamps, lost his noses, drew his tenders as
// coal cars and his tank gunners as sticks, and he was hurt by it. Each of
// his trains is now cut from his sheet (his/*.png, cut in the browser: the
// paper made see-through, turned to face along the track, shrunk to .14 of
// his drawing; his cars to .12, since next to his engines they made trains
// very long). Each part is [file, length, width]: the engine, then its
// tender (his black box under each engine is the tender, Randi, 13 Dec),
// and the Deconstruction train's three parts. His three cars carry any
// cargo (Randi: "to be used for cargo wherever needed").
const PARTS = {
  farmer: [['farmer-0', 30, 11], ['farmer-1', 20, 11]],
  p680: [['p680-0', 42, 10], ['p680-1', 20, 10]],
  ad9lumber: [['ad9lumber-0', 47, 11], ['ad9lumber-1', 25, 11]],
  ad9all: [['ad9all-0', 50, 11], ['ad9all-1', 25, 11]],
  ad9express: [['ad9express-0', 53, 12], ['ad9express-1', 25, 12]],
  bigboy: [['bigboy-0', 85, 14], ['bigboy-1', 27, 14]],
  deco: [['deco-0', 51, 17], ['deco-1', 34, 17], ['deco-2', 43, 17]],
};
const HIS_CARS = [['car-brown', 29, 10], ['car-red', 29, 10], ['car-blue', 24, 10]];
const HIS_IMG = {};
for (const k in PARTS) { ENGINES[k].parts = PARTS[k]; ENGINES[k].len = PARTS[k][0][1]; }
for (const [n] of [...Object.values(PARTS).flat(), ...HIS_CARS]) {
  const im = new Image(); im.src = 'his/' + n + '.png';
  // once loaded, the shop's pictures are made again from his drawings
  im.onload = () => { for (const k in PARTS) delete PIC['e' + k]; };
  HIS_IMG[n] = im;
}
const hisImg = part => { const im = part && HIS_IMG[part[0]]; return im && im.complete && im.naturalWidth ? im : null; };
const HIS = ['farmer', 'p680', 'ad9lumber', 'ad9all', 'ad9express', 'bigboy', 'deco'];
const ENGINE_KEYS = Object.keys(ENGINES);
const CARGO = ['coal', 'logs', 'grain', 'goods', 'stone', 'fish', 'people', 'mail'];
// what each duty's cars can carry; a work train has its crane car
const DUTY = { freight: ['coal', 'logs', 'grain', 'goods', 'stone', 'fish'], passenger: ['people'], mail: ['mail'], work: ['crane'] };
const DUTIES = Object.keys(DUTY);
// crew traits: what they change (speed, wear, fix time)
const TRAITS = {
  driver: { careful: { speed: .92, wear: .6 }, speedy: { speed: 1.12, wear: 1.5 }, steady: {} },
  fireman: { strong: { speed: 1.06 }, tidy: { wear: .8 }, jolly: {} },
  repair: { quick: { fix: .6 }, brave: {}, steady: {} },
};
const NAMES = ['Mabel', 'Otis', 'Hazel', 'Walt', 'Edna', 'Gus', 'Ruth', 'Clyde', 'Pearl', 'Hank', 'Opal', 'Earl', 'June', 'Amos', 'Ivy', 'Rufus', 'Nell', 'Silas', 'Dot', 'Abe', 'Lou', 'Bess', 'Cy', 'Fern'];

// ---------- The map ----------
// Round 3 (12 Dec), "the land": the map grew from 40 x 24 to 64 x 42. The
// first map is the middle of it, OX tiles in and OY down, untouched (its
// shapes are still drawn from local coordinates, so its trees and hills are
// where they were), with new land on three sides: mountains in the north
// with a quarry beyond them, a growing city in the west behind a line of
// cliffs, and the coast in the south with sea cliffs, beaches and a fishing
// village. In Orders the new land is bought a plot at a time (Randi: buy it
// with coins, like Zoo Doom); in Free build it's all open.
const T = 16;
// Round 4 (12 Dec), the map maker: the map is no longer fixed. W, H, the
// land and the places are set by useMap, from the built-in map (def null)
// or a made one. Everything below reads them when it runs.
let W = 64, H = 42, LW = W * T, LH = H * T;
const OX = 24, OY = 10, OW = 40, OH = 24;   // the built-in map: where the first map sits in it, and its size
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // N E S W
const opp = d => (d + 2) % 4;
const idx = (x, y) => y * W + x, tx = i => i % W, ty = i => Math.floor(i / W);
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function nb(i, d) { const x = tx(i) + DX[d], y = ty(i) + DY[d]; return inMap(x, y) ? idx(x, y) : -1; }
const conns = m => [0, 1, 2, 3].filter(d => m & (1 << d));

// The kinds of place (round 4: the map maker puts them anywhere). Each is
// 2 x 2 tiles unless it says (the city is 3 x 3), makes one kind of cargo
// (every `every` seconds, piling up to TUNE.stockMax; towns make mail as
// well) and wants others. `art` is its drawing.
const KINDS = {
  mine: { makes: 'coal', every: 6, wants: [], art: 'mine' },
  lumber: { makes: 'logs', every: 7, wants: [], art: 'lumber' },
  farm: { makes: 'grain', every: 6, wants: [], art: 'farm' },
  quarry: { makes: 'stone', every: 7, wants: [], art: 'quarry' },
  fish: { makes: 'fish', every: 7, wants: ['coal', 'goods'], art: 'fish' },
  town: { makes: 'people', also: 'mail', every: 9, wants: ['grain', 'goods', 'coal', 'fish', 'people', 'mail'], art: 'oak' },
  port: { makes: 'goods', ship: true, wants: ['coal', 'logs', 'stone', 'mail'], art: 'port', one: true },
  city: { makes: 'people', also: 'mail', every: 6, city: true, w: 3, h: 3, wants: ['grain', 'goods', 'coal', 'logs', 'stone', 'fish', 'people', 'mail'], art: 'city', one: true },
};
const KIND_KEYS = Object.keys(KINDS);
const makePlace = (id, kind, x, y, extra = {}) => ({ id, kind, x, y, w: KINDS[kind].w || 2, h: KINDS[kind].h || 2, ...KINDS[kind], ...extra });
// The built-in map's places; the first map's ones are written in its own
// coordinates (round 3 put it in the middle of a bigger map).
const BUILTIN = () => [
  makePlace('mine', 'mine', 4 + OX, 3 + OY),
  makePlace('lumber', 'lumber', 5 + OX, 17 + OY),
  makePlace('farm', 'farm', 17 + OX, 14 + OY),
  makePlace('oak', 'town', 14 + OX, 5 + OY),
  makePlace('bay', 'town', 27 + OX, 16 + OY, { art: 'bay' }),
  makePlace('port', 'port', 32 + OX, 7 + OY),
  makePlace('quarry', 'quarry', 33, 1),
  makePlace('fish', 'fish', 46, 34),
  makePlace('city', 'city', 6, 19),
];
// a made map's towns and city are named from two word lists (stored as two
// numbers, Conquest's way, so nobody's typing shows on another device)
const NAME_A = ['Pine', 'Maple', 'Willow', 'Cedar', 'Elm', 'Birch', 'Fox', 'Bear', 'Eagle', 'Otter', 'Silver', 'Copper', 'Sunny', 'Misty', 'Red', 'Blue'];
const NAME_B = ['Hollow', 'Creek', 'Falls', 'Ridge', 'Junction', 'Crossing', 'Springs', 'Valley', 'Flats', 'Bend', 'Hill', 'Harbor', 'Grove', 'Meadow', 'Rock', 'Glen'];
const placeName = p => !p ? '' : p.name ? `${NAME_A[p.name[0]]} ${NAME_B[p.name[1]]}${p.city ? ' City' : ''}` : t('places.' + (STR.places[p.id] ? p.id : p.kind));
const signOf = p => placeName(p).toUpperCase();
let PLACES = [], PLACE = {};
// a place makes one kind of cargo, and the towns make mail as well (round 2)
const makesOf = p => p.also ? [p.makes, p.also] : [p.makes];
// how much of a kind a place has waiting: G.stock[id] for what it makes,
// G.stock[id + ':' + kind] for the mail
const skey = (p, k) => k === p.makes ? p.id : p.id + ':' + k;
let DOCK = [], SHIP_AT = 0, SHIP_Y = 0, SHIP_SAILS = true;   // the pier, where a ship ties up, and whether it sails in from the edge

// The land for sale (round 3): on the built-in map the first map is yours
// and the rest comes in plots, a corner needing a plot next to it first. A
// made map is all one piece, all yours (Randi, round 4).
const BUILTIN_LAND = {
  home: { x: OX, y: OY, w: OW, h: OH, cost: 0 },
  north: { x: OX, y: 0, w: OW, h: OY, cost: 250, next: ['home'] },
  west: { x: 0, y: OY, w: OX, h: OH, cost: 300, next: ['home'] },
  south: { x: OX, y: OY + OH, w: OW, h: 42 - OY - OH, cost: 200, next: ['home'] },
  nw: { x: 0, y: 0, w: OX, h: OY, cost: 120, next: ['north', 'west'] },
  sw: { x: 0, y: OY + OH, w: OX, h: 42 - OY - OH, cost: 120, next: ['west', 'south'] },
};
let LAND = BUILTIN_LAND, LANDOF = [], MAP = null;   // MAP: the made map in use, or null for the built-in one
const landAt = (x, y) => Object.keys(LAND).find(k => { const l = LAND[k]; return x >= l.x && x < l.x + l.w && y >= l.y && y < l.y + l.h; });
const owned = i => !G || free() || (G.land || ['home']).includes(LANDOF[i]);
const canBuyLand = k => LAND[k].next && LAND[k].next.some(n => (G.land || []).includes(n));

// a number from 0 to 1 that's always the same for a tile
function hash(x, y) { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
// The land, one letter a tile: '.' grass, 't' trees, 'h' hill, 'm' mountain
// (round 3: only a long tunnel gets through), 'c' cliff (nothing does), 'w'
// river or lake, 's' sea, 'b' beach. The built-in map is drawn from shapes
// rather than typed out, so the coast and the hills stay round when a
// number changes.
const GROUND = '.thmcwsb';
let TER = [], OCC = [], ADJ = [], STARTER = [];   // the land; a place's id or 'dock'; the place a track tile is a station for; the first line
const tunnel = c => c === 'h' || c === 'm';
function builtinGround() {
  const ter = Array(W * H).fill('.');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = '.';
    const lx = x - OX, ly = y - OY;
    if (lx >= 0 && ly >= 0 && lx < OW && ly < OH) {
      // the first map, exactly as it was
      if ((lx - 6) ** 2 / 42 + (ly - 18.5) ** 2 / 14 < 1 || hash(lx, ly) < .07) c = 't';
      if ((lx - 6) ** 2 / 31 + (ly - 4) ** 2 / 12.5 < 1) c = 'h';
      if (ly >= 9 && ly <= 10 && lx >= 10 && lx <= 20) c = 'h';
      if ((lx - 29) ** 2 / 12 + (ly - 21) ** 2 / 2.6 < 1) c = 'h';
      if ((lx === 22 && ly <= 11) || (ly === 11 && lx >= 22)) c = 'w';
      if (lx === 34 || (ly >= 20 && lx === 33)) c = 'b';
      if (lx >= 35 || (ly >= 20 && lx >= 34)) c = 's';
    } else {
      if (hash(x + 101, y + 7) < .06) c = 't';
      // the north: foothills, then a wall of mountains, the quarry's valley beyond
      if (y < OY) {
        const top = 4 + Math.round(Math.sin(x * .7) * .6), bot = 7 + Math.round(Math.sin(x * .45 + 1) * .7);
        if (y >= top && y <= bot) c = 'm'; else if (y > bot) c = hash(x, y) < .5 ? 'h' : '.';
        if (y < 3 && (x < 4 || x > 56)) c = 'm';
        if (x >= 59) c = y < 4 ? 'm' : 's';
        if (x === OX + 22 && y >= 2) c = 'w';            // the river comes down out of the mountains
        if ((x - 12) ** 2 / 6 + (y - 1.5) ** 2 / 1.5 < 1) c = 'w';   // a mountain lake
      }
      // the west: the city on its plain, a line of cliffs with one way through, a lake
      if (x < OX && y >= OY && y < OY + OH) {
        if ((x - 18) ** 2 / 10 + (y - 14) ** 2 / 9 < 1) c = 't';
        if (x === 15 && y !== 21 && y !== 22) c = 'c';
        if ((x - 10) ** 2 / 5 + (y - 29) ** 2 / 3 < 1) c = 'w';
        if (x < 2 && (y < 14 || y > 28)) c = 'h';
      }
      // the south: beach, then the sea; sea cliffs along the west of it
      if (y >= OY + OH) {
        const beach = 36 + (Math.sin(x * .3) > .55 ? 1 : 0);
        if (y > beach) c = 's'; else if (y === beach) c = x >= 25 && x <= 38 ? 'c' : 'b';
        if (x >= 58 && y >= OY + OH) c = y > beach - 1 ? 's' : 'b';
        if (x < OX && y === beach - 1 && x % 5 < 3) c = 'c';
      }
    }
    ter[idx(x, y)] = c;
  }
  return ter;
}
// Puts a map in place: the built-in one (def null) or a made one, already
// checked by cleanMap. Sets the size, the land, the places, the stations,
// the pier and where ships tie up.
function useMap(def) {
  MAP = def || null;
  if (!def) { W = 64; H = 42; } else { W = def.w; H = def.h; }
  LW = W * T; LH = H * T;
  TER = def ? [...def.rows] : builtinGround();
  OCC = Array(W * H).fill(null); ADJ = Array(W * H).fill(null); STARTER = [];
  PLACES = def ? def.places.map(([kind, x, y, a, b], n) => makePlace(KINDS[kind].one ? kind : kind + n, kind, x, y, kind === 'town' || kind === 'city' ? { name: [a, b], art: kind === 'town' && n % 2 ? 'bay' : KINDS[kind].art } : {})) : BUILTIN();
  PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));
  LAND = def ? { home: { x: 0, y: 0, w: W, h: H, cost: 0 } } : BUILTIN_LAND;
  LANDOF = Array.from({ length: W * H }, (_, i) => landAt(tx(i), ty(i)));
  if (!def) {
    for (let y = 5; y <= 15; y++) STARTER.push(idx(16 + OX, y + OY));
    DOCK = [[34 + OX, 8 + OY], [35 + OX, 8 + OY], [36 + OX, 8 + OY]]; SHIP_AT = 35.3 + OX; SHIP_Y = 9 + OY; SHIP_SAILS = true;
  }
  for (const p of PLACES) for (let y = p.y - 1; y <= p.y + p.h; y++) for (let x = p.x - 1; x <= p.x + p.w; x++) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y);
    if (!def && (TER[i] === 't' || TER[i] === 'm' || TER[i] === 'c')) TER[i] = '.';
    if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) { OCC[i] = p.id; TER[i] = '.'; }
  }
  for (const i of STARTER) if (TER[i] === 't') TER[i] = '.';
  // a made map's port: a one-tile pier out to the first sea beside it, and
  // the ship comes and goes there (it doesn't sail in from the map's edge)
  if (def) {
    DOCK = []; SHIP_SAILS = false;
    const port = PLACES.find(p => p.ship);
    if (port) for (let y = port.y - 1; y <= port.y + port.h && !DOCK.length; y++) for (let x = port.x - 1; x <= port.x + port.w && !DOCK.length; x++) if (inMap(x, y) && TER[idx(x, y)] === 's') DOCK = [[x, y]];
    if (DOCK.length) { SHIP_AT = DOCK[0][0] + .3; SHIP_Y = DOCK[0][1] + 1; }
  }
  for (const [x, y] of DOCK) OCC[idx(x, y)] = 'dock';
  for (const p of PLACES) for (let y = p.y - 1; y <= p.y + p.h; y++) for (let x = p.x - 1; x <= p.x + p.w; x++) {
    if (!inMap(x, y)) continue;
    const i = idx(x, y), edge = (x === p.x - 1 || x === p.x + p.w) !== (y === p.y - 1 || y === p.y + p.h);
    if (edge && !OCC[i] && TER[i] !== 's') ADJ[i] = p;
  }
  groundDirty = true;
}
const buildable = i => i >= 0 && !OCC[i] && TER[i] !== 's' && TER[i] !== 'c' && owned(i);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// ---------- Saved progress ----------
// Three save files (shared/files.js). A file holds two lines, one for each
// way to play (Randi, 12 Dec: both, picked at the start), so switching
// between Orders and Free build never throws a railway away. Sound, the zoom
// and having seen How to play are the device's.
const KEY = 'steam-train';
const DEV = { sound: true, seenBook: false, seenNew: false, seenVer: 0, zoom: 1 };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign({ worlds: {}, mode: null }, DEV, store.settings());
let me = null, G = null;   // the open file, and the line being played (S.worlds[S.mode])
function save() { if (me) store.save(me, S); }
const free = () => S.mode === 'free';

function newWorld(mode) {
  const w = { mode, mapV: 2, coins: TUNE.start, stars: 0, track: {}, sw: {}, trains: [], stock: {}, pile: 0, orders: [], uid: 1, delivered: 0 };
  upgrade(w);
  for (const p of PLACES) w.stock[p.id] = p.ship ? 4 : 2;
  const keep = G; G = w;
  if (STARTER.length) {
    // the first line: a tank engine already running grain from the farm to Oakville
    STARTER.forEach((i, n) => { w.track[i] = (n ? 1 : 0) | (n < STARTER.length - 1 ? 4 : 0); });
    const tr = newTrain('tank', STARTER[6]);
    tr.cars = [{ k: 'grain', load: null }, { k: 'grain', load: null }];
    backfill(tr); load(tr, PLACE.farm); w.trains.push(tr); staff(tr);
    if (mode === 'orders') w.orders.push({ p: 'oak', k: 'grain', n: 4, got: 0 });
  } else w.coins += TUNE.madeStart;   // a made map has no first line, so more coins to build one
  if (mode === 'orders') for (let n = w.orders.length; n < TUNE.orders; n++) { const o = newOrder(w); if (o) w.orders.push(o); }
  G = keep;
  return w;
}
// orders only come from land you have, for cargo something on it makes
// (round 3); the city's are bigger the more it has grown
function newOrder(w = G) {
  const have = p => (w.land || ['home']).includes(LANDOF[idx(p.x, p.y)]);
  // (made somewhere else: one town alone can't send its own people to itself)
  const madeBy = k => PLACES.filter(q => have(q) && makesOf(q).includes(k));
  for (let tries = 0; tries < 60; tries++) {
    const cand = PLACES.filter(q => q.wants.length && have(q));
    if (!cand.length) break;
    const p = pick(cand), k = pick(p.wants);
    if (!madeBy(k).some(q => q !== p) || w.orders.some(o => o.p === p.id && o.k === k)) continue;
    const n = TUNE.orderN[0] + Math.floor(Math.random() * (TUNE.orderN[1] - TUNE.orderN[0] + 1)) + (p.city ? (w.city?.level || 1) : 0);
    return { p: p.id, k, n, got: 0 };
  }
  // nothing fits (a made map with little on it): an order that any place
  // with wants can take, or none
  const any = PLACES.find(q => q.wants.length && q.wants.some(k => PLACES.some(r => r !== q && makesOf(r).includes(k))));
  return any ? { p: any.id, k: any.wants.find(k => PLACES.some(r => r !== any && makesOf(r).includes(k))), n: 3, got: 0 } : null;
}
// Round 2 (12 Dec) added the clock, crew, sheds, trouble, duties and
// schedules. A line saved before then gets them here, with a crew for each
// train it already has, so nothing stops running.
function upgrade(w) {
  if (!w.mapV) bigMap(w);
  w.land ??= ['home']; w.city ??= { level: 1, got: 0 };
  if (w.mode === 'orders' && w.trains.length) for (let n = w.orders.length; n < TUNE.orders; n++) { const o = newOrder(w); if (o) w.orders.push(o); }
  for (const p of PLACES) w.stock[p.id] ??= 2;
  w.rival ??= { roads: {}, routes: [], trucks: [], plan: null, next: 90, built: 0, serve: {}, score: 0, win: 0, gone: false };   // round 5
  w.time ??= 6; w.day ??= 1; w.crew ??= []; w.apps ??= {}; w.sheds ??= []; w.blocks ??= [];
  w.troubleOn ??= w.mode === 'orders'; w.nextTrouble ??= TUNE.troubleEvery[1]; w.trainNo ??= 1;
  const keep = G; G = w;
  for (const tr of w.trains) {
    tr.duty ??= tr.cars.some(c => c.k === 'people') ? 'passenger' : 'freight';
    tr.sched ??= []; tr.si ??= 0; tr.wear ??= 0; tr.num ??= w.trainNo++;
    staff(tr);
  }
  G = keep;
}

// Round 3 made the map bigger with the first map in the middle of it, so a
// line saved before then moves over: every tile number it keeps (track,
// switches, sheds, trouble, trains, homes, schedule stops) is turned from
// the 40-wide map into the same spot on the 64-wide one.
function bigMap(w) {
  const mv = i => i == null || i < 0 ? i : idx(i % OW + OX, Math.floor(i / OW) + OY);
  const keys = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [mv(+k), v]));
  w.track = keys(w.track); w.sw = keys(w.sw);
  w.sheds = (w.sheds || []).map(mv);
  w.blocks = (w.blocks || []).map(b => ({ ...b, i: mv(b.i) }));
  for (const tr of w.trains) {
    tr.path = tr.path.map(([i, a, b]) => [mv(i), a, b]);
    tr.home = mv(tr.home); tr.stuck = null; tr.peek = null;
    for (const st of tr.sched || []) if (st.shed != null) st.shed = mv(st.shed);
  }
  w.mapV = 2;
}

// ---------- Crew ----------
// Randi, 12 Dec: duties are both a job for each train and the people who
// work it. Every train needs a driver and a fireman; repair crews clear
// trouble on the line. Each person has a trait that changes something
// (TRAITS), and everyone is paid at midnight. A new engine comes with a
// driver and a fireman (staff), so no train ever sits waiting for a kid to
// find the Crew card; the card is for swapping and hiring by trait.
// names aren't used twice while there are names left
function newPerson(job) {
  const used = new Set([...G.crew.map(c => c.name), ...Object.values(G.apps).filter(Boolean).map(c => c.name)]);
  const left = NAMES.filter(n => !used.has(n));
  return { id: G.uid++, name: pick(left.length ? left : NAMES), job, trait: pick(Object.keys(TRAITS[job])), train: null };
}
function applicant(job) { return G.apps[job] || (G.apps[job] = newPerson(job)); }
function hire(job) { const p = applicant(job); G.apps[job] = null; G.crew.push(p); return p; }
const crewOf = (tr, job) => G.crew.find(c => c.train === tr.id && c.job === job);
const freeCrew = job => G.crew.filter(c => c.job === job && c.train == null);
function staff(tr) {
  for (const job of ['driver', 'fireman']) if (!crewOf(tr, job)) (freeCrew(job)[0] || hire(job)).train = tr.id;
}
const crewed = tr => free() || (crewOf(tr, 'driver') && crewOf(tr, 'fireman'));
// what the crew's traits do to a train: multiplied together
function crewMul(tr, what) {
  let m = 1;
  for (const job of ['driver', 'fireman']) { const c = crewOf(tr, job); if (c) m *= TRAITS[job][c.trait]?.[what] ?? 1; }
  return m;
}
const wageOf = c => free() ? 0 : TUNE.wage[c.job];
const busyRepair = () => G.blocks.filter(b => b.crew).length + G.trains.filter(tr => tr.crewFix).length;
const idleRepair = () => G.crew.filter(c => c.job === 'repair').length - busyRepair();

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
  stone: ['..ggg....', '.gwggg.G.', 'GgggGGgg.', 'gwgGgwggG', 'GgggGgggG', 'GGGGGGGGG'],
  fish: ['....u....', '..uuuuu.l', '.uluuuuul', 'uuuuuuuu.', '.uuuuuuul', '..uuuuu.l'],
  mail: ['wwwwwwwww', 'wrwwwwwrw', 'wwrwwwrww', 'wwwrwrwww', 'wwwwrwwww', 'wwwwwwwww'],
  crane: ['......yy.', '.....yy..', '....yy...', '...yy....', '..yy..G..', '.GGGG.G..', 'GGGGGGGGG', 'G.G...G.G'],
  rock: ['....GG....', '..GGggG...', '.GgggGGG..', 'GGgGGggGG.', 'GggGGGggGG', 'GGGGGGGGGG'],
  tree: ['......EEE.', '.....EeeEE', 'nnnnnnEEeE', 'NnNnNnnEE.', 'nnnnnnn...'],
  worker: ['.yyy.', 'ysssy', '.sss.', 'bbbbb', 'sbbbs', '.b.b.', '.N.N.'],
  wrench: ['..g.g', '..ggg', '.ggg.', 'ggg..', 'gg...'],
  bang: ['rr', 'rr', 'rr', '..', 'rr'],
  // the horse treadmill engine from the side: two horses on a belt on a
  // flat car, big wheels (from an 1850 picture Randi sent)
  horse: [
    '...........nn..nn.....',
    '..nnn.....nnnnnnn.....',
    '.nnnnnnnnnnnnnnnnN....',
    'nn.nnnnnnnnnnnnnn.....',
    '...n.n.....n..n.n.....',
    'wDwDwDwDwDwDwDwDwDwDw.',
    'GGGGGGGGGGGGGGGGGGGGG.',
    'NNNNNNNNNNNNNNNNNNNNNN',
    '.DgD.DgD......DgD.DgD.',
    '..D...D........D...D..',
  ],
  american: [
    '.DDDD.................',
    '..DD....y...cccccc....',
    '..DD...yyy..cllllc....',
    '.BBBBBBBBBBBcllllc....',
    'yBBBBBBBBBBBcccccc....',
    'rBByBBBBBBBBccccccD...',
    'rrDDDDDDDDDDDDDDDDDD..',
    'rrr..DgD..DgD..DggD...',
    '......D....D....DD....',
  ],
  mallet: [
    '..DD..............................',
    '..DD..................cccccccc....',
    '.BBBBBBBBBBBBBBBBBBBBBcllcllcc....',
    'BBBBBBBBBBBBBBBBBBBBBBcccccccc....',
    'BBBByBBBBBBBBBBByBBBBBccccccccD...',
    '.DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD...',
    '..DgD.DgD.DgD..DgD.DgD.DgD..DgD...',
    '...D...D...D....D...D...D....D....',
  ],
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
for (const k of ENGINE_KEYS) if (!ENGINES[k].his) engColors[k] = { ...C, B: ENGINES[k].boiler, c: ENGINES[k].cab };
const spr = (k, o = {}) => RDG.sprite(ART[k], o.colors || C, { flip: !!o.flip });
// his trains are drawn from above, so their picture is the same drawing,
// lying sideways, twice the size
function engSpr(k, flip) {
  if (!ENGINES[k].his) return RDG.sprite(ART[ENGINES[k].art], engColors[k], { flip });
  const P = ENGINES[k].parts;
  if (P && P.every(hisImg)) {
    // his engine and its tender side by side, nose to the right
    const w = P.reduce((a, p) => a + p[1] + 1, 0), h = Math.max(...P.map(p => p[2])), c = document.createElement('canvas');
    c.width = w; c.height = h; const g = c.getContext('2d');
    let x = w; for (const p of P) { x -= p[1]; g.drawImage(hisImg(p), x, (h - p[2]) / 2); x -= 1; }
    // (the old sprites face left and are flipped to face right; his face right already)
    if (!flip) { const d = document.createElement('canvas'); d.width = w; d.height = h; const gd = d.getContext('2d'); gd.translate(w, 0); gd.scale(-1, 1); gd.drawImage(c, 0, 0); return d; }
    return c;
  }
  const L = ENGINES[k].len, c = document.createElement('canvas'); c.width = (L + 4) * 2; c.height = 28;
  const g = c.getContext('2d'); g.scale(2, 2); drawVehicle(g, { eng: true, x: L / 2 + 2, y: 7, ang: flip ? Math.PI : 0 }, k); return c;
}
function picSrc(img, aspect) {
  const c = document.createElement('canvas'), n = Math.max(img.width, img.height) + 2;
  c.width = n; c.height = aspect ? Math.max(img.height + 2, Math.round(n / aspect)) : Math.round(n * .8); c.getContext('2d').drawImage(img, (n - img.width) >> 1, (c.height - img.height) >> 1);
  return c.toDataURL();
}
const PIC = {};
const pic = (k, maker, aspect) => PIC[k] || (PIC[k] = picSrc(maker(), aspect));
const cargoPic = k => pic('c' + k, () => spr(k));
const troubleSprite = k => spr(k === 'tree' ? 'tree' : 'rock');
// his engines are long and thin, so their picture is cut to the shape of
// the picture boxes instead of a square, or they came out tiny
const engPic = k => ENGINES[k].parts ? pic('e' + k, () => engSpr(k), 1.7) : pic('e' + k, () => engSpr(k));
// the tool icons, drawn small
function toolPic(k) {
  return pic('t' + k, () => {
    const c = document.createElement('canvas'); c.width = 20; c.height = 16; const g = c.getContext('2d');
    if (k === 'track' || k === 'up') {
      g.drawImage(trackTile(5 << 0 | 0), 2, 0);
      g.drawImage(trackTile(10), 2, 0);
      if (k === 'up') { g.strokeStyle = C.r; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 2); g.lineTo(17, 14); g.moveTo(17, 2); g.lineTo(3, 14); g.stroke(); }
    } else if (k === 'trains') g.drawImage(engSpr('tank'), -1, 3);
    else if (k === 'shed') drawShed(g, 2, 0, 10);
    else if (k === 'crew') { g.drawImage(spr('worker'), 2, 3); g.drawImage(spr('worker', { colors: { ...C, b: C.r, y: C.D } }), 11, 3); }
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
// round 3: a mountain is a grey peak with snow on top, and a cliff is a
// rock face with dark cracks
const mountainTile = v => RDG.tile('mtn' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, '#7a8a5a');
  const peak = 3 + v * 4, top = 1 + v;
  for (let y = top; y < 16; y++) {
    const half = Math.round((y - top) * .75) + 1;
    for (let x = peak - half; x <= peak + half + 4; x++) set(x, y, x < peak + 2 ? '#9a948a' : '#6e6a64');
    if (y < top + 4) for (let x = peak - half + 1; x <= peak + half + 3; x++) set(x, y, x < peak + 2 ? '#ffffff' : '#d8dce4');
  }
  for (let i = 0; i < 6; i++) set(r() * 16 | 0, 10 + r() * 6 | 0, '#5e5a54');
});
const cliffTile = v => RDG.tile('cliff' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, '#8a6a4a');
  fill(0, 0, T, 3, '#7cc268'); fill(0, 3, T, 1, '#5a3818');
  for (let i = 0; i < 5; i++) { const x = r() * 15 | 0; for (let y = 4 + (r() * 4 | 0); y < 16; y += 2) set(x + (y % 4 ? 1 : 0), y, '#5a4030'); }
  for (let i = 0; i < 10; i++) set(r() * 16 | 0, 4 + r() * 12 | 0, '#a8845a');
});
function terrainTile(ch, x, y) {
  const v = (x * 7 + y * 13) % 3;
  return ch === 't' ? forestTile(v) : ch === 'h' ? hillTile(v) : ch === 'm' ? mountainTile(v) : ch === 'c' ? cliffTile(v) : ch === 'w' || ch === 's' ? waterTile : ch === 'b' ? beachTile : grassTile(v);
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
  if (tunnel(ch)) for (let d = 0; d < 4; d++) {
    const n = nbr(d); if (!n || tunnel(n)) continue;
    if (d === 2) f(0, 13, 16, 3, '#7a8a46'); else if (d === 1) f(14, 0, 2, 16, '#8c9c52'); else if (d === 0) f(0, 0, 16, 1, '#c8d496'); else f(0, 0, 1, 16, '#c8d496');
  }
  if (!mask) return;
  if (ch === 'w') {   // a bridge: planks across, a rail along each open side
    f(0, 0, 16, 16, '#9a6a3a');
    const ns = mask === 5, ew = mask === 10;
    for (let i = 1; i < 16; i += 3) ns ? f(0, i, 16, 1, '#7a4a20') : f(i, 0, 1, 16, '#7a4a20');
    if (ns) { f(0, 0, 1, 16, C.N); f(15, 0, 1, 16, C.N); } else if (ew) { f(0, 0, 16, 1, C.N); f(0, 15, 16, 1, C.N); }
    g.drawImage(trackTile(mask), X, Y);
  } else if (tunnel(ch)) {   // a tunnel: the track shows faintly under the hill, with a stone mouth where it comes out
    g.globalAlpha = .3; g.drawImage(trackTile(mask), X, Y); g.globalAlpha = 1;
    for (const d of conns(mask)) {
      const n = nbr(d); if (!n || tunnel(n)) continue;
      if (d === 0) { f(2, 0, 12, 6, '#7a7268'); f(4, 0, 8, 5, C.k); } else if (d === 2) { f(2, 10, 12, 6, '#7a7268'); f(4, 11, 8, 5, C.k); }
      else if (d === 1) { f(10, 2, 6, 12, '#7a7268'); f(11, 4, 5, 8, C.k); } else { f(0, 2, 6, 12, '#7a7268'); f(0, 4, 5, 8, C.k); }
    }
  } else g.drawImage(trackTile(mask), X, Y);
}
// an engine shed over a straight tile of track (round 2): a long roof with
// open doors at each end, so trains go in one end and out the other
function drawShed(g, X, Y, mask) {
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  if (mask === 5) { f(1, 0, 14, 16, C.k); f(2, 0, 12, 16, '#a8302f'); f(7, 0, 2, 16, '#6e1e1a'); for (let y = 2; y < 16; y += 4) { f(2, y, 5, 1, '#8e2a22'); f(9, y, 5, 1, '#8e2a22'); } f(4, 0, 8, 2, C.k); f(4, 14, 8, 2, C.k); }
  else { f(0, 1, 16, 14, C.k); f(0, 2, 16, 12, '#a8302f'); f(0, 7, 16, 2, '#6e1e1a'); for (let x = 2; x < 16; x += 4) { f(x, 2, 1, 5, '#8e2a22'); f(x, 9, 1, 5, '#8e2a22'); } f(0, 4, 2, 8, C.k); f(14, 4, 2, 8, C.k); }
}
// the places, 32 x 32, drawn in code
// (the city is 48 x 48, and `level` is how big it has grown, 1 to 5)
function drawPlace(g, id, X, Y, level = 1) {
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  if (id === 'quarry') {
    // a grey pit cut in steps, blocks of stone and a little crane
    f(0, 4, 32, 26, '#8a8680'); f(3, 8, 26, 18, '#a8a49c'); f(6, 12, 20, 10, '#c8c4bc'); f(9, 15, 14, 4, '#e0dcd4');
    for (const [x, y] of [[2, 26], [8, 27], [14, 26], [22, 27]]) { f(x, y, 5, 4, '#d8d4cc'); f(x, y, 5, 1, '#f0ece4'); f(x + 4, y, 1, 4, '#8a8680'); }
    f(26, 0, 2, 20, C.y); f(18, 0, 10, 2, C.y); f(19, 2, 1, 8, C.D); f(17, 10, 4, 3, '#d8d4cc');
  } else if (id === 'fish') {
    // two huts on stilts, nets drying, and a rowing boat
    f(0, 20, 32, 12, '#ecd6a0');
    for (const [x, c] of [[1, '#3a8fc0'], [17, '#d0453a']]) { f(x, 4, 14, 3, c); f(x + 1, 7, 12, 9, '#c89a60'); f(x + 5, 11, 4, 5, C.N); f(x + 2, 16, 1, 5, C.N); f(x + 11, 16, 1, 5, C.N); }
    for (let x = 2; x < 30; x += 2) f(x, 22, 1, 4, '#6e6a64'); f(2, 22, 28, 1, '#6e6a64');
    f(8, 27, 14, 3, '#8a5a2e'); f(9, 26, 12, 1, '#a8703a'); f(14, 24, 1, 3, C.N);
  } else if (id === 'city') {
    // a plaza and a street, and a building in more of the plots as it grows
    f(0, 0, 48, 48, '#c8b890'); f(0, 21, 48, 6, '#9a9690'); f(21, 0, 6, 48, '#9a9690');
    for (let x = 1; x < 48; x += 4) { f(x, 23, 2, 1, '#e8e4dc'); } for (let y = 1; y < 48; y += 4) f(23, y, 1, 2, '#e8e4dc');
    const plots = [[1, 1], [28, 1], [1, 28], [28, 28], [1, 11], [28, 11], [11, 1], [11, 28]];
    const roofs = ['#8e2a22', '#3a6fd0', '#2f6b22', '#7a4aa0', '#d08a20', '#2f8a8a', '#a8302f', '#5a5a66'];
    plots.slice(0, Math.min(8, 3 + level)).forEach(([x, y], i) => {
      const tall = i < level;   // a bigger city has taller buildings
      const hh = tall ? 18 : 12, w = i >= 4 ? 9 : 19;
      f(x, y + 19 - hh, w, hh, tall ? '#d8d0c0' : '#f0e6d0'); f(x - 1, y + 17 - hh, w + 2, 3, roofs[i]);
      for (let wy = y + 22 - hh; wy < y + 17; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 4) f(wx, wy, 2, 2, C.l);
    });
    if (level >= 3) { f(20, 14, 8, 6, '#d8d0c0'); f(21, 4, 6, 10, '#d8d0c0'); f(22, 2, 4, 3, C.r); f(23, 7, 2, 2, C.y); }   // the clock tower
  } else if (id === 'mine') {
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
  if (typeof rivalRoads === 'function') rivalRoads(g);   // the rival's roads, under the track at a crossing
  for (const p of PLACES) drawPlace(g, p.art, p.x * T, p.y * T, G?.city?.level || 1);
  for (const p of PLACES) {   // the signs
    const s = signOf(p), w = RDG.textWidth(s), X = Math.round(p.x * T + p.w * 8 - w / 2);
    g.fillStyle = C.k; g.fillRect(X - 2, p.y * T - 8, w + 4, 8); RDG.text(g, s, X, p.y * T - 6, '#f6dfa6');
  }
  // land not bought yet is shaded, with a FOR SALE sign in the middle
  if (G && !free()) for (const k in LAND) {
    if (G.land.includes(k)) continue;
    const l = LAND[k], s = t('forSale'), w = RDG.textWidth(s, 2);
    g.fillStyle = 'rgba(30,26,16,.45)'; g.fillRect(l.x * T, l.y * T, l.w * T, l.h * T);
    const X = Math.round((l.x + l.w / 2) * T - w / 2), Y = Math.round((l.y + l.h / 2) * T - 7);
    g.fillStyle = C.k; g.fillRect(X - 5, Y - 5, w + 10, 20); g.fillStyle = canBuyLand(k) ? C.r : '#8a8478'; g.fillRect(X - 4, Y - 4, w + 8, 18);
    RDG.text(g, s, X, Y, '#fff', 2);
    g.fillStyle = C.N; g.fillRect(X + w / 2 - 1, Y + 14, 3, 8);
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
const SP = .95, HALF = .45;   // the book's trains: tiles between vehicles, and from the front to the first one's middle
const CAR = 13, GAP = 1.5;    // a car's length from above, and the gap between vehicles, in pixels
const realCars = tr => tr.cars.filter(c => c.k);
const tenders = tr => (ENGINES[tr.kind].parts || []).slice(1);
const vehicles = tr => 1 + tenders(tr).length + realCars(tr).length;
// each vehicle's length, front first (the Mallet is long, round 2; his
// engines have their tenders and his own cars, round 7)
function lens(tr) {
  const E = ENGINES[tr.kind];
  const l = [E.len, ...tenders(tr).map(p => p[1]), ...realCars(tr).map((c, n) => E.parts ? HIS_CARS[n % 3][1] : CAR)];
  return tr.rev ? l.reverse() : l;
}
const trainLen = tr => (lens(tr).reduce((a, b) => a + b, 0) + GAP * (vehicles(tr) - 1)) / T;
function newTrain(kind, i) {
  const cs = conns(maskAt(i)), b = cs[0];
  const a = cs.length > 1 ? (cs.includes(opp(b)) ? opp(b) : cs[1]) : opp(b);
  const tr = { id: G.uid++, num: G.trainNo++, kind, duty: 'freight', home: i, cars: [], sched: [], si: 0, wear: 0, path: [[i, a, b]], p: .5, rev: false, v: 0, wait: 0, block: 0, last: ADJ[i]?.id || null };
  return tr;
}
const trainName = tr => t('trainName', { n: tr.num, e: t('engines.' + tr.kind + '.0') });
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
// the ways out of a tile coming in at side e: a crossing only goes straight
function exits(i, e) {
  const ex = conns(maskAt(i)).filter(d => d !== e);
  return ex.length === 3 ? [opp(e)] : ex;
}
// which side a train leaves a tile by, coming in at side e. A train with a
// stop to go to (a schedule, or a work train going to trouble) picks its own
// way at a switch; the rest go the way the switch is set.
function exitFrom(i, e, tr) {
  const ex = exits(i, e);
  if (!ex.length) return null;
  if (ex.length === 1) return ex[0];
  if (tr && tr.duty === 'work') { const x = ex.find(x => blockAt(nb(i, x))); if (x != null) return x; }
  if (tr) { const r = route(i, e, goalOf(tr)); if (r != null) return r; }
  const s = G.sw[i];
  if (s != null && ex.includes(s)) return s;
  return ex.includes(opp(e)) ? opp(e) : ex[0];
}
// ---------- Finding the way ----------
// Breadth first over (tile, side it came in by). A train can only turn back
// at the end of the line, so that's the one place the search turns round,
// and trouble on a tile closes it. Returns the side to leave tile i by, or
// null when there's no way (or no goal). goal(i) says a tile is where it's going.
const blockAt = i => G.blocks.some(b => b.i === i);
function route(i, e, goal) { const r = routeFull(i, e, goal); return r ? r.first : null; }
function routeFull(i, e, goal) {
  if (!goal) return null;
  const seen = new Set([i * 4 + e]), q = [];
  for (const x of exits(i, e)) q.push([i, x, x, 1]);
  if (!exits(i, e).length) q.push([i, e, e, 1]);
  while (q.length) {
    const [ti, x, first, d] = q.shift();
    const n = nb(ti, x);
    if (n < 0 || !(maskAt(n) & (1 << opp(x))) || blockAt(n)) continue;
    const ne = opp(x), key = n * 4 + ne;
    if (seen.has(key)) continue;
    seen.add(key);
    if (goal(n)) return { first, d };
    const ex = exits(n, ne);
    if (!ex.length) q.push([n, ne, first, d + 1]);   // the end of the line: back the way it came
    for (const y of ex) q.push([n, y, first, d + 1]);
  }
  return null;
}
// where a train is heading: its schedule's stop, or for a work train the
// nearest trouble. Returns a test for a tile, or null.
// A work train with nothing to fix and no schedule goes back to its home,
// the tile it was put on (or where it was when it became a work train), so
// it doesn't sit on the main line in everyone's way.
function goalOf(tr) {
  if (tr.duty === 'work' && tr.reach !== false) { const g = troubleGoal(); if (g) return g; }
  const st = tr.sched[tr.si];
  if (!st) return tr.duty === 'work' && tr.home != null && maskAt(tr.home) ? (i => i === tr.home) : null;
  if (st.shed != null) return i => i === st.shed;
  const pl = PLACE[st.p];
  return pl ? (i => ADJ[i] === pl) : null;
}
// how far the train has to go from where its front is now, the way it
// faces (Infinity if it can't get there that way)
function wayTo(tr) {
  const g = goalOf(tr); if (!g) return 0;
  const [i, a, b] = tr.path[tr.path.length - 1];
  if (a === b) return Infinity;   // facing the end of the line
  const n = nb(i, b);
  if (n < 0 || !(maskAt(n) & (1 << opp(b))) || blockAt(n)) return Infinity;
  if (g(n)) return 1;
  const r = routeFull(n, opp(b), g);
  return r ? r.d + 1 : Infinity;
}
// after a stop (or a new schedule): turn round now if that's the shorter
// way to the next stop. Going on to the end of the line and coming back
// counts as a way, but a long one.
function headOff(tr) {
  if (!goalOf(tr)) { tr.lost = false; return; }
  const on = wayTo(tr);
  reverseTrain(tr);
  const back = wayTo(tr);
  if (on <= back) reverseTrain(tr);
  tr.lost = Math.min(on, back) === Infinity;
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
// every vehicle's place, front first: { x, y, ang, tile, len, eng (the engine), car }
function placeVehicles(tr) {
  const E = ENGINES[tr.kind];
  const list = [{ eng: true, part: E.parts && E.parts[0] }, ...tenders(tr).map(p => ({ tender: true, part: p })), ...realCars(tr).map((c, n) => ({ car: c, part: E.parts && HIS_CARS[n % 3] }))];
  if (tr.rev) list.reverse();
  const hd = headDist(tr), ls = lens(tr);
  let off = 0;
  return list.map((v, k) => { const p = Object.assign(v, pointAt(tr, hd - (off + ls[k] / 2) / T), { len: ls[k] }); off += ls[k] + GAP; return p; });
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
    tr.wear += step * ENGINES[tr.kind].wear * crewMul(tr, 'wear');
    if (was < .5 && tr.p >= .5) arrive(tr, st[0]);
    if (tr.wait > 0 && !tr.driven) return;
    if (tr.p < end - 1e-9) return;
    if (dead) { endOfLine(tr); return; }
    const n = nb(st[0], st[2]), e = opp(st[2]);
    if (n < 0 || !(maskAt(n) & (1 << e))) { endOfLine(tr); return; }
    if (blockAt(n)) { tr.v = 0; tr.stuck = n; return; }   // trouble on the next tile: wait at the edge of it
    const ex = exitFrom(n, e, tr.driven ? null : tr);
    tr.path.push([n, e, ex == null ? e : ex]); tr.p = 0;
    while (tr.path.length > 2 && headDist(tr) - 1 > trainLen(tr) + 1) tr.path.shift();
  }
}
function endOfLine(tr) {
  if (tr.driven) { if (tr.v > .2 || tr.throttle) say(t('end')); tr.v = 0; tr.throttle = 0; renderDrive(); return; }
  reverseTrain(tr); tr.wait = Math.max(tr.wait, TUNE.endWait);
}
// The front reaches the middle of a tile. A tile next to a place is that
// place's station. A train with no schedule stops at every station it
// passes; one with a schedule stops only at its next stop, doing what the
// stop says. An engine shed mends whatever goes through it.
function arrive(tr, i) {
  if (ENGINES[tr.kind].wrecks && typeof rivalWreck === 'function') rivalWreck(i);   // the Deconstruction train
  if (G.sheds.includes(i)) { atShed(tr, i); return; }
  if (tr.duty === 'work' && !tr.sched.length) return;   // a work train has no cargo to stop for
  const pl = ADJ[i];
  if (!pl) { tr.last = null; return; }
  const st = tr.sched[tr.si];
  if (tr.sched.length && !tr.driven) {
    // a place that isn't its next stop: it goes straight past
    if (!st || st.p !== pl.id || tr.duty === 'work' && troubleGoal() || pl.id === tr.last) return;
    tr.last = pl.id;
    if (st.act !== 'load') unload(tr, pl);
    if (st.act !== 'unload') load(tr, pl);
    tr.wait = TUNE.stop; tr.at = pl.id; tr.waitMax = st.full ? TUNE.waitFullMax : 0; tr.stop = st; tr.v = 0;
    return;
  }
  if (pl.id === tr.last) return;
  tr.last = pl.id;
  unload(tr, pl); load(tr, pl);
  if (!tr.driven) { tr.wait = TUNE.stop; tr.at = pl.id; tr.waitMax = TUNE.stopLoad; tr.stop = null; tr.v = 0; }
}
// the stop is done: on to the next one, and turn round if that's the way
function nextStop(tr) {
  tr.stop = null;
  if (!tr.sched.length) return;
  tr.si = (tr.si + 1) % tr.sched.length;
  headOff(tr);
}
function atShed(tr, i) {
  const st = tr.sched[tr.si], mine = st && st.shed === i;
  if (tr.wear < 5 && !tr.broken) { if (mine && !tr.driven) nextStop(tr); return; }
  const c = free() ? 0 : Math.ceil(tr.wear / TUNE.mendPer);
  G.coins -= c; tr.wear = 0; tr.broken = false; hud();
  const v = placeVehicles(tr)[0];
  say(t(free() ? 'mendedFree' : 'mended', { n: tr.num, c }), engPic(tr.kind));
  if (onScreen(v.x, v.y)) SFX.place();
  if (!tr.driven) { tr.wait = TUNE.shedStop; tr.v = 0; tr.at = null; if (mine) tr.afterWait = true; }
}
function unload(tr, pl) {
  let paid = 0, n = 0;
  for (const c of tr.cars) {
    if (!c.load || c.load.from === pl.id || !pl.wants.includes(c.load.k)) continue;
    const from = PLACE[c.load.from];
    let pay = TUNE.pay + Math.round((from ? dist(from, pl) : 0) / TUNE.payPer);
    if (c.load.k === 'mail') pay = Math.round(pay * TUNE.mailPay);
    if (typeof raceLead === 'function' && raceLead(pl.id) === 'me') pay = Math.round(pay * 1.25);   // a place that's yours in the race pays more
    if (typeof rivalServed === 'function') rivalServed(pl.id, 'me');
    paid += pay; n++;
    G.delivered++;
    if (pl.ship) G.pile++;
    if (pl.city) cityGot();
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
    if (!c.k || c.load || !makesOf(pl).includes(c.k) || (G.stock[skey(pl, c.k)] || 0) < 1) continue;
    G.stock[skey(pl, c.k)]--; c.load = { k: c.k, from: pl.id }; got++;
  }
  return got;
}
// Fairview City grows (Randi, round 3): every 10 x its size in deliveries it
// gets a size bigger, up to 5, with more buildings, more people and mail,
// and bigger orders
const cityNeed = () => 10 * G.city.level;
function cityGot() {
  if (G.city.level >= 5) return;
  if (++G.city.got < cityNeed()) return;
  G.city.got = 0; G.city.level++; groundDirty = true;
  say(t('cityGrew', { n: G.city.level }), pic('pcity' + G.city.level, () => { const c = document.createElement('canvas'); c.width = c.height = 48; drawPlace(c.getContext('2d'), 'city', 0, 0, G.city.level); return c; }), 3600);
  SFX.star();
}
const wantsMore = (tr, pl) => tr.cars.some(c => c.k && !c.load && makesOf(pl).includes(c.k));
const stockFor = (tr, pl) => tr.cars.some(c => c.k && !c.load && makesOf(pl).includes(c.k) && (G.stock[skey(pl, c.k)] || 0) > 0);
function countOrder(p, k) {
  const o = G.orders.find(o => o.p === p && o.k === k);
  if (!o) return;
  o.got++;
  if (o.got >= o.n) {
    const bonus = o.n * TUNE.orderBonus;
    G.coins += bonus; G.stars++;
    say(t('orderDone', { p: placeName(PLACE[p]), k: t('cargo.' + k), b: bonus }), cargoPic(k), 3600);
    SFX.star();
    const next = newOrder(); G.orders.splice(G.orders.indexOf(o), 1, ...(next ? [next] : []));
  }
  renderOrders(); hud();
}
// another train just ahead of this one's front, or null. It looks along the
// track the train is about to take (through a switch the way it will go),
// not straight ahead: straight ahead, a work train turning off at a switch
// waited for a train on the other branch (12 Dec).
function peekStep(tr) {
  const st = tr.path[tr.path.length - 1];
  if (st[1] === st[2]) return null;
  const n = nb(st[0], st[2]), e = opp(st[2]);
  if (n < 0 || !(maskAt(n) & (1 << e))) return null;
  const key = n * 4 + e;
  if (!tr.peek || tr.peek.key !== key) tr.peek = { key, ex: exitFrom(n, e, tr.driven ? null : tr) };
  return [n, e, tr.peek.ex == null ? e : tr.peek.ex];
}
function blocked(tr) {
  const st = tr.path[tr.path.length - 1], end = st[1] === st[2] ? .5 : 1, ns = peekStep(tr), pts = [];
  for (const f of [tr.p, tr.p + .3, tr.p + .6, tr.p + .9]) {
    if (f <= end) pts.push(stepPoint(st, f));
    else if (ns) pts.push(stepPoint(ns, Math.min(1, f - end)));
  }
  for (const o of G.trains) {
    if (o === tr) continue;
    for (const v of placeVehicles(o)) if (pts.some(q => Math.hypot(v.x - q.x, v.y - q.y) < 9)) return o;
  }
  return null;
}
function stepTrain(tr, dt) {
  const E = ENGINES[tr.kind];
  if (tr.broken) { tr.v = 0; return; }
  // a worn-out engine can break down, if trouble is on
  if (G.troubleOn && tr.wear >= TUNE.breakAt && tr.v > .1 && Math.random() < TUNE.breakRate * dt) { breakDown(tr); return; }
  if (tr.fixing) { workStep(tr, dt); return; }
  if (tr.wait > 0) {
    tr.wait -= dt;
    const pl = tr.at && PLACE[tr.at];
    if (pl) {
      if (!tr.stop || tr.stop.act !== 'unload') load(tr, pl);
      // wait a little for cargo it has room for, and with "wait until full", longer
      if (tr.wait <= 0 && wantsMore(tr, pl) && !stockFor(tr, pl) && (tr.waitMax -= .5) > 0 && (!tr.stop || tr.stop.full)) tr.wait = .5;
      // "leave at": wait for that hour on the clock
      if (tr.wait <= 0 && tr.stop && tr.stop.leave != null && Math.floor(G.time) !== tr.stop.leave) tr.wait = .25;
    }
    if (tr.wait > 0) return;
    if (tr.at && tr.stop) nextStop(tr);
    else if (tr.afterWait) { tr.afterWait = false; nextStop(tr); }
    tr.at = null;
  }
  if (!crewed(tr)) { tr.v = 0; return; }
  // a work train looks again whenever trouble starts or ends: can it get
  // there? If not (another line), it treats it as nothing to fix
  if (tr.duty === 'work' && !tr.driven) {
    const sig = G.blocks.filter(b => !b.crew).length + ':' + G.trains.filter(o => o.broken && !o.crewFix).length;
    if (sig !== tr.sig) { tr.sig = sig; tr.reach = true; if (troubleGoal()) { headOff(tr); tr.reach = !tr.lost; tr.lost = false; } tr.homing = false; }
  }
  if (tr.duty === 'work' && !tr.driven && !tr.sched.length && (!troubleGoal() || tr.reach === false)) {   // nothing to fix: home, then wait
    const hd = tr.path[tr.path.length - 1][0];
    if (tr.home == null || hd === tr.home || !maskAt(tr.home)) { tr.v = 0; return; }
    if (!tr.homing) { tr.homing = true; headOff(tr); }
  } else tr.homing = false;
  if (tr.stuck != null) {
    if (!blockAt(tr.stuck)) tr.stuck = null;
    else {
      tr.v = 0;
      if (tr.duty === 'work') { startFix(tr, G.blocks.find(b => b.i === tr.stuck)); return; }
      tr.block += dt;
      if (!tr.driven && tr.block > TUNE.blockWait + (tr.id % 3) * .7) { tr.block = 0; tr.stuck = null; reverseTrain(tr); tr.wait = TUNE.endWait; }
      return;
    }
  }
  // BIG BOY slows down the fuller it is (his "speed 3-5")
  let top = E.speed;
  if (E.speedFull) { const cars = realCars(tr), full = cars.length ? cars.filter(c => c.load).length / cars.length : 0; top = E.speed + (E.speedFull - E.speed) * full; }
  const want = (tr.driven ? top * (tr.throttle || 0) / 3 : top) * crewMul(tr, 'speed');
  const other = want > 0 && blocked(tr);
  if (other) {
    tr.v = 0;
    if (tr.duty === 'work' && other.broken) { startFix(tr, other); return; }
    // a train stuck at a rock slide is in the work train's way on a single
    // line: the crew walks past it and clears the slide anyway
    if (tr.duty === 'work' && other.stuck != null && blockAt(other.stuck)) { startFix(tr, G.blocks.find(b => b.i === other.stuck)); return; }
    if (tr.driven) { if (!tr.saidBlock) { say(t('ahead')); tr.saidBlock = true; } return; }
    // a little longer for some trains than others, so two trains nose to
    // nose don't both turn back at the same moment and meet again
    // a work train holds its ground longer, so the other train backs off first
    tr.block += dt;
    if (tr.block > TUNE.blockWait + (tr.id % 3) * .7 + (tr.duty === 'work' ? 4 : 0)) { tr.block = 0; reverseTrain(tr); tr.wait = TUNE.endWait; tr.homing = false; tr.sig = null; }
    return;
  }
  tr.block = 0; tr.saidBlock = false;
  tr.v = tr.v < want ? Math.min(want, tr.v + TUNE.accel * dt) : Math.max(want, tr.v - TUNE.accel * 2 * dt);
  if (tr.v > 0) advance(tr, tr.v * dt);
}
const trainTiles = tr => new Set(tr.path.map(s => s[0]));
const trainOnTile = i => G.trains.some(tr => trainTiles(tr).has(i));
// a new train's cars: for freight, what the places along its line make and
// the others want; for the other duties, the duty's own car
function defaultCars(tr) {
  const n = ENGINES[tr.kind].pull;
  if (tr.duty === 'work') { tr.cars = [{ k: 'crane', load: null }]; return; }
  if (tr.duty !== 'freight') { tr.cars = Array.from({ length: n }, () => ({ k: DUTY[tr.duty][0], load: null })); return; }
  const seen = new Set([tr.path[tr.path.length - 1][0]]), q = [...seen], at = new Set();
  while (q.length && seen.size < 400) {
    const i = q.shift(); if (ADJ[i]) at.add(ADJ[i]);
    for (const d of conns(maskAt(i))) { const m = nb(i, d); if (m >= 0 && !seen.has(m)) { seen.add(m); q.push(m); } }
  }
  const pl = [...at], good = [];
  for (const a of pl) if (DUTY.freight.includes(a.makes) && pl.some(b => b !== a && b.wants.includes(a.makes)) && !good.includes(a.makes)) good.push(a.makes);
  const list = good.length ? good : ['goods'];
  tr.cars = Array.from({ length: n }, (_, k) => ({ k: list[k % list.length], load: null }));
}

// ---------- Trouble on the line ----------
// Randi's round 2 (12 Dec), from the oldest kid tester: rock slides, fallen
// trees and engines breaking down from wear. A rock slide comes down on track
// beside a hill and a tree falls on track beside the woods; trains can't get
// past either. Fixed by a work train, which goes to the nearest trouble by
// itself, or by sending a repair crew (tap it), who take a while. In Free
// build it's off unless switched on.
function troubleGoal() {
  if (!G.blocks.some(b => !b.crew) && !G.trains.some(o => o.broken && !o.crewFix)) return null;
  const near = new Set();
  for (const b of G.blocks) if (!b.crew) for (const d of conns(maskAt(b.i))) { const n = nb(b.i, d); if (n >= 0) near.add(n); }
  for (const o of G.trains) if (o.broken && !o.crewFix) {
    for (const s of [o.path[0], o.path[o.path.length - 1]]) for (const d of conns(maskAt(s[0]))) { const n = nb(s[0], d); if (n >= 0 && !trainTiles(o).has(n)) near.add(n); }
  }
  return i => near.has(i);
}
function spawnTrouble() {
  const busy = new Set(G.trains.flatMap(tr => [...trainTiles(tr)]));
  const near = (i, ch) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx(i) + dx, y = ty(i) + dy; if (inMap(x, y) && TER[idx(x, y)] === ch) return true; } return false; };
  const spots = [];
  for (const k in G.track) {
    const i = +k;
    if (busy.has(i) || blockAt(i) || G.sheds.includes(i) || ADJ[i] || tunnel(TER[i]) || TER[i] === 'w') continue;
    if (near(i, 'h') || near(i, 'm') || near(i, 'c')) spots.push({ i, kind: 'rock' });
    else if (near(i, 't')) spots.push({ i, kind: 'tree' });
  }
  if (!spots.length || G.blocks.length >= 3) return;   // never more than three at once
  const b = pick(spots);
  G.blocks.push({ i: b.i, kind: b.kind, crew: null });
  say(t('trouble.' + b.kind), pic('tr' + b.kind, () => troubleSprite(b.kind)), 3600);
  SFX.thunk(); save();
}
function breakDown(tr) {
  tr.broken = true; tr.v = 0; tr.throttle = 0;
  say(t('brokeNews', { n: tr.num }), engPic(tr.kind), 3600); SFX.thunk();
  if (tr.driven) renderDrive();
  save();
}
// a work train at the trouble: it stops and works on it for a few seconds
function startFix(tr, what) { if (what) { tr.fixing = { what, t: TUNE.workFix }; tr.v = 0; } }
function workStep(tr, dt) {
  const f = tr.fixing; f.t -= dt;
  if (f.t > 0) return;
  tr.fixing = null; tr.stuck = null; tr.homing = false;
  if (f.what.path) mendOnLine(f.what); else clearBlock(f.what);
}
function clearBlock(b) { G.blocks = G.blocks.filter(x => x !== b); say(t('cleared'), pic('tr' + b.kind, () => troubleSprite(b.kind))); SFX.star(); groundDirty = true; save(); }
function mendOnLine(o) { o.broken = false; o.crewFix = null; o.wear = Math.min(o.wear, TUNE.wornAt - 10); say(t('mendedFree', { n: o.num }), engPic(o.kind)); SFX.place(); save(); }
// a repair crew sent by hand: it takes them TUNE.crewFix seconds (less if quick)
function sendCrew(what) {
  if (idleRepair() < 1) { say(t('crewBusy')); return false; }
  const c = free() ? 0 : TUNE.crewCost;
  if (c > G.coins) { say(t('poor')); return false; }
  G.coins -= c; hud();
  const crew = G.crew.filter(x => x.job === 'repair').find(x => !G.blocks.some(b => b.crew === x.id) && !G.trains.some(o => o.crewFix?.crew === x.id));
  const job = { crew: crew.id, t: TUNE.crewFix * (TRAITS.repair[crew.trait]?.fix ?? 1) };
  if (what.path) what.crewFix = job; else { what.crew = job.crew; what.t = job.t; }   // a train, or a rock slide or tree
  say(t('trouble.fixing')); save();
  return true;
}
function stepTrouble(dt) {
  if (G.troubleOn && (G.nextTrouble -= dt) <= 0) { G.nextTrouble = TUNE.troubleEvery[0] + Math.random() * (TUNE.troubleEvery[1] - TUNE.troubleEvery[0]); spawnTrouble(); }
  for (const b of [...G.blocks]) if (b.crew && (b.t -= dt) <= 0) clearBlock(b);
  for (const o of G.trains) if (o.crewFix && (o.crewFix.t -= dt) <= 0) mendOnLine(o);
}

// ---------- Ships ----------
// Not saved: a ship comes in every TUNE.shipEvery seconds of play, pushed by
// a tugboat, ties up at the pier, unloads crates for the port, takes away the
// pile of coal and logs, and sails off.
const L = { ship: { state: 'wait', x: W + 3, t: 12, load: 0 }, fx: [], puffs: [] };
function stepShip(dt) {
  const s = L.ship;
  if (!SHIP_SAILS) {   // a made map: the ship turns up at the pier and goes again (round 4)
    if (!DOCK.length) return;
    if (s.state === 'wait') { s.t -= dt; if (s.t <= 0) { s.state = 'dock'; s.x = SHIP_AT; s.t = TUNE.shipStay; if (PLACE.port) G.stock.port = Math.min(TUNE.goodsMax, (G.stock.port || 0) + TUNE.shipGoods); s.load = G.pile; G.pile = 0; if (onScreen(s.x * T, SHIP_Y * T)) SFX.horn(); } }
    else if ((s.t -= dt) <= 0) { s.state = 'wait'; s.t = TUNE.shipEvery; s.load = 0; }
    return;
  }
  if (s.state === 'wait') { s.t -= dt; if (s.t <= 0) { s.state = 'in'; s.x = W + 2; if (onScreen(SHIP_AT * T, SHIP_Y * T)) say(t('ship'), pic('ship', () => spr('ship'))); } }
  else if (s.state === 'in') {
    s.x -= 1.6 * dt;
    if (s.x <= SHIP_AT) { s.x = SHIP_AT; s.state = 'dock'; s.t = TUNE.shipStay; if (PLACE.port) G.stock.port = Math.min(TUNE.goodsMax, (G.stock.port || 0) + TUNE.shipGoods); s.load = G.pile; G.pile = 0; if (onScreen(s.x * T, SHIP_Y * T)) SFX.horn(); }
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
  const part = v.part || (v.eng && ENGINES[kind].parts && ENGINES[kind].parts[0]), im = hisImg(part);
  if (im) {
    // one of his drawings; on a straight line it sits on whole pixels so it stays sharp
    const straight = Math.abs(Math.sin(v.ang * 2)) < .01;
    g.save(); g.translate(straight ? Math.round(v.x) : v.x, straight ? Math.round(v.y) : v.y); g.rotate(v.ang + ((v.eng || v.tender) && v.back ? Math.PI : 0));
    g.drawImage(im, -part[1] / 2, -part[2] / 2, part[1], part[2]);
    if (v.car && v.car.load) { const s = spr(v.car.load.k); g.rotate(-(v.ang)); g.drawImage(s, -Math.min(s.width, 9) / 2, -Math.min(s.height, 7) / 2, Math.min(s.width, 9), Math.min(s.height, 7)); }
    if (v.broken) { g.fillStyle = 'rgba(40,30,30,.45)'; g.fillRect(-part[1] / 2, -part[2] / 2, part[1], part[2]); }
    g.restore(); return;
  }
  g.save(); g.translate(v.x, v.y); g.rotate(v.ang + (v.eng && v.back ? Math.PI : 0));
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (v.eng && ENGINES[kind].his) { drawHis(g, kind, f, v); g.restore(); return; }
  if (v.eng && ENGINES[kind].horse) {
    // from above: a wooden flat car, the moving belt down the middle, and two
    // horses walking on it side by side, heads to the front
    f(-8.5, -5, 17, 10, C.k); f(-8, -4.5, 16, 9, C.n); f(-8, -4.5, 16, 1, '#a8703a');
    for (let x = -7; x < 7; x += 2) f(x, -3, 1, 6, C.N);
    for (const y of [-2.5, .5]) { f(-5, y, 8, 2, '#a86a3a'); f(3, y + .25, 3, 1.5, '#8a5a2e'); f(5.5, y + .5, 1, 1, C.k); f(-6, y + .5, 1, 1, '#5a3818'); }
    g.restore(); return;
  }
  if (v.eng) {
    // the same shape stretched to the engine's length: cab at the back,
    // boiler, a brass band, the smokestack near the front
    const E = ENGINES[kind], h = E.len / 2;
    f(-h - .5, -4.5, E.len + 1, 9, C.k);
    f(-h, -4, 4, 8, E.cab); f(-h, -4, 4, 1, 'rgba(255,255,255,.25)'); f(-h + 1, -2, 2, 4, C.k);
    f(-h + 4, -3, E.len - 5.5, 6, E.boiler); f(-h + 4, -3, E.len - 5.5, 1, 'rgba(255,255,255,.3)'); f(-h + 8, -3, 1, 6, C.y);
    if (kind === 'mallet') { f(-1, -3, 1, 6, C.y); f(1, -1.5, 2.5, 3, C.k); }
    if (kind === 'american') { f(h - 5, -2.5, 3.5, 5, C.k); f(h - 1.5, -4, 2, 8, C.r); f(h + .5, -2.5, 1, 5, C.r); }
    else { f(h - 4.5, -1.5, 2.5, 3, C.k); f(h - 1.5, -3, 1.5, 6, C.r); }
    if (v.broken) { f(-h + 4, -3, E.len - 5.5, 6, 'rgba(40,30,30,.45)'); }
  } else {
    const c = v.car, k = c.k, ld = c.load;
    f(-6.5, -4.5, 13, 9, C.k);
    if (k === 'stone') { f(-6, -4, 12, 8, C.n); for (let x = -5; x < 6; x += 3) f(x, -4, 1, 8, C.N); if (ld) { f(-5, -3, 4, 3, '#d8d4cc'); f(0, -3, 5, 3, '#c8c4bc'); f(-4, 0, 5, 3, '#c8c4bc'); f(2, 0, 3, 3, '#d8d4cc'); } g.restore(); return; }
    if (k === 'fish') { f(-6, -4, 12, 8, '#e8f4ff'); f(-6, -4, 12, 1, '#fff'); f(-6, 3, 12, 1, C.u); if (ld) { f(-4, -2, 3, 1, '#9ab0c0'); f(1, -1, 3, 1, '#9ab0c0'); f(-2, 1, 3, 1, '#9ab0c0'); } g.restore(); return; }
    if (k === 'mail') { f(-6, -4, 12, 8, '#e8e0d0'); f(-6, -1, 12, 2, C.r); f(-6, -4, 12, 1, '#fff'); if (ld) { f(-4, 2, 2, 1, C.b); f(2, 2, 2, 1, C.b); } g.restore(); return; }
    if (k === 'crane') { f(-6, -4, 12, 8, C.G); f(-6, -4, 12, 1, C.g); f(-3, -2, 4, 4, C.D); f(0, -1, 7, 2, C.y); f(5, -1, 1, 2, C.Y); g.restore(); return; }
    if (k === 'coal') { f(-6, -4, 12, 8, '#5e5e66'); f(-5, -3, 10, 6, ld ? C.k : '#3a3a40'); if (ld) { f(-3, -2, 1, 1, C.G); f(1, 0, 1, 1, C.G); f(3, -2, 1, 1, C.G); } }
    else if (k === 'logs') { f(-6, -4, 12, 8, C.n); if (ld) { f(-6, -3, 12, 2, '#c08a50'); f(-6, -1, 12, 2, '#a8703a'); f(-6, 1, 12, 2, '#c08a50'); } else for (let x = -5; x < 6; x += 3) f(x, -4, 1, 8, C.N); f(-6, -4, 1, 1, C.k); f(5, 3, 1, 1, C.k); }
    else if (k === 'grain') { f(-6, -4, 12, 8, '#a07820'); f(-5, -3, 10, 6, ld ? '#f2d06a' : '#7a5a18'); if (ld) f(-3, -2, 6, 1, '#fff0a0'); }
    else if (k === 'goods') { f(-6, -4, 12, 8, C.n); if (ld) { f(-5, -3, 5, 6, C.F); f(-4, -2, 3, 4, C.f); f(1, -3, 4, 6, C.F); f(2, -2, 2, 4, C.f); } else for (let x = -5; x < 6; x += 3) f(x, -4, 1, 8, C.N); }
    else { f(-6, -4, 12, 8, '#2f6b22'); f(-6, -1, 12, 2, '#3f8a3c'); for (let x = -5; x < 6; x += 3) { f(x, -4, 2, 1, ld ? C.x : C.l); f(x, 3, 2, 1, ld ? C.x : C.l); } }
  }
  g.restore();
}
// One of the oldest kid tester's trains from above, facing along x: his
// striped tender at the back, the black body with its coloured trim down
// both sides, the row of round lamps (r ring, g grey, y yellow, w white,
// b blue; a capital is a big one), and his pointed grey nose. The
// Deconstruction train is grey, in three parts, with arms out to the sides.
function drawHis(g, kind, f, v) {
  const E = ENGINES[kind], S = E.his, L = E.len, h = L / 2;
  const COL = { r: '#d0453a', g: '#8a8680', y: '#f2c230', w: '#e8e4dc', b: '#5ab0e8' };
  if (S.deco) {
    f(-h - .5, -4.5, L + 1, 9, C.k);
    for (let s = 0; s < 3; s++) {
      const x = -h + s * (L / 3);
      f(x + .5, -4, L / 3 - 1, 8, '#c8c4bc'); f(x + 1.5, -2, L / 3 - 3, 4, '#8a8680');
      f(x + L / 6 - .5, -6, 1, 12, C.k);   // the arms
      f(x + L / 6 - 1.5, -1.5, 3, 3, '#5e5a54');
    }
    f(h - 1, -1, 2, 2, '#c8c4bc');
    return;
  }
  f(-h - .5, -5, L + 1, 10, C.k);
  f(-h, -4, S.rearLen, 8, S.rear);
  if (S.stripes) for (let y = -3; y <= 3; y += 2) f(-h, y, S.rearLen, .6, 'rgba(0,0,0,.45)');
  const bx = -h + S.rearLen + .5, bl = L - S.rearLen - 3.5;
  f(bx, -4, bl, 8, S.body); f(bx, -4, bl, 1, S.trim); f(bx, 3, bl, 1, S.trim);
  const step = bl / S.dots.length;
  S.dots.forEach((d, n) => {
    const col = COL[d[1] || d[0].toLowerCase()], big = d[0] === d[0].toUpperCase() && d[0] !== d[0].toLowerCase(), x = bx + step * n + step / 2;
    const r = big ? 2 : 1.5;
    f(x - r, -r, r * 2, r * 2, col);
    if (d[0].toLowerCase() === 'r') f(x - r / 2, -r / 2, r, r, S.body);   // a ring
  });
  // the pointed nose
  f(h - 3, -3.5, 1.5, 7, S.nose); f(h - 1.5, -2.5, 1, 5, S.nose); f(h - .5, -1.5, 1, 3, S.nose);
  if (v.broken) f(bx, -4, bl, 8, 'rgba(40,30,30,.45)');
}
function drawTrain(tr, now) {
  const vs = placeVehicles(tr);
  for (const v of vs) {
    if (tunnel(TER[v.tile]) || G.sheds.includes(v.tile)) continue;   // in a tunnel or a shed
    if (v.eng || v.tender) { v.back = tr.rev; v.broken = tr.broken; }
    drawVehicle(cx, v, tr.kind, now);
  }
  const e = vs.find(v => v.eng);
  if (e && !ENGINES[tr.kind].horse && !tunnel(TER[e.tile]) && tr.v > .1 && now - (tr.puff || 0) > 220 / Math.max(.6, tr.v)) {
    tr.puff = now; const a = e.ang + (tr.rev ? Math.PI : 0), fwd = Math.max(4.5, ENGINES[tr.kind].len / 2 - 6);
    L.puffs.push({ x: e.x + Math.cos(a) * fwd, y: e.y + Math.sin(a) * fwd, t: 0 });
  }
  if (tr.driven && e) { cx.strokeStyle = C.y; cx.lineWidth = 1; cx.strokeRect(Math.round(e.x) - 9.5, Math.round(e.y) - 9.5, 19, 19); }
  // broken: dark smoke and a red mark; worn: a spanner; no crew: a "?"
  if (e) {
    const bob = Math.round(Math.sin(now / 250));
    if (tr.broken) {
      if (now - (tr.puff || 0) > 300) { tr.puff = now; L.puffs.push({ x: e.x, y: e.y, t: 0, dark: true }); }
      cx.drawImage(spr('bang'), Math.round(e.x) - 2, Math.round(e.y) - 16 + bob);
      if (tr.crewFix) cx.drawImage(spr('worker'), Math.round(e.x) + 6, Math.round(e.y) - 4 + bob);
    } else if (tr.fixing) cx.drawImage(spr('crane'), Math.round(e.x) - 5, Math.round(e.y) - 18 + bob);
    else if (!crewed(tr)) RDG.text(cx, '?', e.x - 1, e.y - 15 + bob, C.y);
    else if (tr.wear >= TUNE.wornAt) cx.drawImage(spr('wrench'), Math.round(e.x) - 3, Math.round(e.y) - 15 + bob);
  }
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
      const X = p.x * T, Y = p.y * T;
      makesOf(p).forEach((k, j) => {
        const n = G.stock[skey(p, k)] || 0, s = spr(k), y = Y + p.h * T - 9 - j * 10;
        cx.fillStyle = 'rgba(29,26,22,.85)'; cx.fillRect(X, y, 22, 9);
        cx.drawImage(s, X + 1, y + 1 + Math.round((7 - Math.min(s.height, 8)) / 2), Math.min(s.width, 11), Math.min(s.height, 8));
        RDG.text(cx, String(n), X + 14, y + 2, n ? '#f6dfa6' : '#8a8478');
      });
      if (!free() && G.orders.some(o => o.p === p.id)) { const st = spr('star'); cx.drawImage(st, X + p.w * T - 6, Y - 13 + Math.round(Math.sin(now / 300) * 1.5)); }
    }
    if (G.pile) for (let k = 0; k < Math.min(4, G.pile); k++) { const s = spr(k % 2 ? 'logs' : 'coal'); cx.drawImage(s, DOCK[0][0] * T + 1 + k * 4, DOCK[0][1] * T + 2 - (k % 2) * 3); }
    for (const tr of G.trains) drawTrain(tr, now);
    if (typeof rivalDraw === 'function') rivalDraw(now);
    for (const i of G.sheds) drawShed(cx, tx(i) * T, ty(i) * T, maskAt(i));
    // rock slides and fallen trees, and the repair crew at work on one
    for (const b of G.blocks) {
      const X = tx(b.i) * T, Y = ty(b.i) * T, s = troubleSprite(b.kind);
      cx.drawImage(s, X + 8 - (s.width >> 1), Y + 8 - (s.height >> 1));
      if (b.crew) { const bob = Math.round(Math.sin(now / 200)); cx.drawImage(spr('worker'), X - 3, Y + 2 + bob); cx.drawImage(spr('worker'), X + 13, Y + 4 - bob); }
      else if (Math.floor(now / 400) % 2) { cx.strokeStyle = C.r; cx.lineWidth = 1; cx.strokeRect(X + .5, Y + .5, T - 1, T - 1); }
    }
  }
  // the ship and its tugboat
  const s = L.ship;
  if (s.state !== 'wait') {
    const img = spr('ship', { flip: true }), tug = spr('tug', { flip: s.state === 'out' });
    const bob = Math.round(Math.sin(now / 400)), X = Math.round(s.x * T), Y = SHIP_Y * T - 4 + bob;
    cx.drawImage(img, X, Y);
    if (s.state === 'dock' && s.load) RDG.text(cx, '+' + s.load, X + 4, Y - 7, '#fff');
    if (SHIP_SAILS) cx.drawImage(tug, s.state === 'out' ? X - tug.width - 2 : X + img.width + 1, Y + 2);
  }
  // steam, and coins floating up
  for (const p of L.puffs) { const r = 1.5 + p.t * 3; cx.fillStyle = p.dark ? `rgba(50,44,40,${Math.max(0, .8 - p.t)})` : `rgba(240,240,236,${Math.max(0, .85 - p.t)})`; cx.fillRect(Math.round(p.x - r + p.t * 3), Math.round(p.y - r - p.t * 4), Math.round(r * 2), Math.round(r * 2)); }
  for (const f of L.fx) { const w = RDG.textWidth(f.text); cx.fillStyle = C.k; cx.fillRect(Math.round(f.x - w / 2) - 1, Math.round(f.y - f.t * 10) - 1, w + 2, 7); RDG.text(cx, f.text, f.x - w / 2, f.y - f.t * 10, f.col); }
  drawCursor();
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawCursor() {
  if (screen === 'maker' && typeof makerCursor === 'function') { makerCursor(); return; }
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
  $('#helpBtn').hidden = !play; $('#zoom').hidden = !play && screen !== 'maker';
  $('#coinPill').hidden = !play || free(); $('#starPill').hidden = !play || free(); $('#clockPill').hidden = !play;
  if (G) { $('#coinPill').textContent = t('coins', { c: G.coins }); $('#starPill').textContent = t('stars', { s: G.stars }); clockText(); }
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
}
// on a phone only the time shows, so the bar fits (the day is in the label)
const clockText = () => {
  const h = t('hour', { h: Math.floor(G.time) }), full = t('clock', { d: G.day, h });
  const el = $('#clockPill'); el.innerHTML = `<span class="day">${esc(full.slice(0, full.length - h.length))}</span>${esc(h)}`; el.setAttribute('aria-label', full);
};
const TOOLS = ['look', 'track', 'up', 'shed', 'trains', 'crew'];
function renderTools() {
  $('#tools').innerHTML = TOOLS.map(k => `<button class="tool" type="button" data-tool="${k}" aria-pressed="${k === tool || (k === 'trains' && tool === 'place')}"><img src="${toolPic(k)}" alt="">${t('tools.' + k)}</button>`).join('');
}
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
$('#orders').addEventListener('click', e => { if (e.target.closest('#troubleBtn')) { G.troubleOn = !G.troubleOn; save(); renderOrders(); $('#troubleBtn').focus(); } });
function setTool(k) {
  cur.lay = false;
  if (k === 'trains') { rosterCard(); return; }
  if (k === 'crew') { crewCard(); return; }
  tool = k; placing = null; renderTools();
  say(t('toolSay.' + k), toolPic(k), 2200);
}
function renderOrders() {
  const box = $('#orders');
  box.hidden = !!driving || screen !== 'play';
  if (box.hidden || !G) return;
  // Free build has no orders: the box holds the switch for trouble instead
  const race = typeof raceLine === 'function' ? raceLine() : '';
  if (free()) { box.innerHTML = `<p class="soft">${t('troubleBox')}</p><button class="btn" type="button" id="troubleBtn" aria-pressed="${!!G.troubleOn}">${t(G.troubleOn ? 'troubleOn' : 'troubleOff')}</button>${race}`; return; }
  box.innerHTML = `<h2>${t('ordersT')}</h2><ul>${G.orders.map(o => `<li class="order" aria-label="${esc(t('orderLine', { p: placeName(PLACE[o.p]), n: o.n, k: t('cargo.' + o.k) }))}"><img src="${cargoPic(o.k)}" alt=""><span>${esc(placeName(PLACE[o.p]))}</span><span class="n">${o.got}/${o.n}</span><span class="bar2"><i style="width:${Math.round(o.got / o.n * 100)}%"></i></span></li>`).join('')}</ul>${race}`;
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
  if (!owned(a) || !owned(b)) { say(t('notYours')); return false; }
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
  // a shed comes down first (half its cost back), then the track under it
  if (G.sheds.includes(i)) { G.sheds = G.sheds.filter(x => x !== i); if (!free()) G.coins += Math.floor(TUNE.shedCost * TUNE.refund); SFX.up(); hud(); return; }
  G.blocks = G.blocks.filter(b => b.i !== i);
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
  const tr = newTrain(placing, i); defaultCars(tr); backfill(tr); G.trains.push(tr); staff(tr);
  say(t('placed', { e: t('engines.' + placing + '.0') }), engPic(placing)); SFX.whistle();
  placing = null; tool = 'look'; renderTools(); hud(); save();
}
function trainAt(px, py) {
  let best = null, bd = 11;
  for (const tr of G.trains) for (const v of placeVehicles(tr)) { const d = Math.hypot(v.x - px, v.y - py); if (d < bd) { bd = d; best = tr; } }
  return best;
}
// an engine shed goes on a straight piece of track, not at a station
function buildShed(i) {
  const m = maskAt(i);
  if (m !== 5 && m !== 10 || tunnel(TER[i]) || TER[i] === 'w') { say(t('shedNeedsStraight')); return; }
  if (G.sheds.includes(i)) { say(t('shedThere')); return; }
  if (ADJ[i]) { say(t('shedNear')); return; }
  const c = free() ? 0 : TUNE.shedCost;
  if (c > G.coins) { say(t('poor')); return; }
  G.coins -= c; G.sheds.push(i); if (c) floater(tx(i) * T + 8, ty(i) * T, '-' + c, '#ffb0a0');
  SFX.place(); hud(); save();
}
// a tap on the map, at (fx, fy) in tiles
function tapMap(fx, fy) {
  const x = Math.floor(fx), y = Math.floor(fy); if (!inMap(x, y)) return;
  const i = idx(x, y);
  if (driving) { if (conns(maskAt(i)).length === 3) flipSwitch(i); return; }
  if (tool === 'place') { putTrain(i); return; }
  if (tool === 'up') { takeUp(i); save(); return; }
  if (tool === 'shed') { buildShed(i); return; }
  if (!owned(i)) { landCard(LANDOF[i]); return; }
  if (tool === 'look') {
    const tr = trainAt(fx * T, fy * T); if (tr) { trainCard(tr); return; }
    const b = G.blocks.find(b => b.i === i); if (b) { troubleCard(b); return; }
  }
  if (conns(maskAt(i)).length === 3) { flipSwitch(i); return; }
  if (tool === 'look' && OCC[i] && OCC[i] !== 'dock') placeCard(PLACE[OCC[i]]);
  else if (tool === 'look' && OCC[i] === 'dock') placeCard(PLACE.port);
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
const meter = (v, max) => `<span class="meter" style="width:${Math.round(v / max * 6)}rem" aria-hidden="true"></span>`;
const wheelsOf = k => ENGINES[k].horse ? t('horsePower') : t('engines.' + k + '.2') ? t('wheels', { w: t('engines.' + k + '.2') }) : t('hisT');
function shopCard() {
  const btn = k => {
    const E = ENGINES[k], can = free() || G.coins >= E.cost;
    return `<button class="btn choice${k === 'tank' ? ' go' : ''}" type="button" data-act="buy" data-k="${k}"${can ? '' : ' disabled'}><img src="${engPic(k)}" alt=""><span>${esc(t('engines.' + k + '.0'))} · ${free() ? t('free') : t('cost', { c: E.cost })}<small>${esc(t('engines.' + k + '.1'))} ${esc(wheelsOf(k))}</small><span class="stats"><span>${t('speed')}</span><span>${meter(E.speed, 3.6)}</span><span>${t('pulls')}</span><span>${t('pullsN', { n: E.pull })}</span><span>${t('sturdy')}</span><span>${meter(.3 / E.wear, 1)}</span></span></span></button>`;
  };
  const ours = ENGINE_KEYS.filter(k => !ENGINES[k].his).map(btn).join(''), his = HIS.map(btn).join('');   // (the horse engine is with ours)
  openCard(`<h2 id="cardTitle">${t('shopT')}</h2><p>${t('shopNote')}</p><h3>${t('hisT')}</h3><div class="choices">${his}</div><h3>${t('oursT')}</h3><div class="choices">${ours}</div><div class="row"><button class="btn" type="button" data-act="roster">${t('back')}</button></div>`, '.choice:not(:disabled)', 'roster');
}
// what a train is doing, in a few words
function statusOf(tr) {
  if (tr.broken) return t('status.broken');
  if (!crewed(tr)) return t('status.crew');
  if (tr.fixing) return t('status.fixing');
  if (tr.lost) return t('status.lost');
  if (tr.stuck != null) return t('status.blocked');
  if (tr.at) return t('status.stop', { p: placeName(PLACE[tr.at]) });
  if (tr.duty === 'work' && !goalOf(tr)) return t('status.idle');
  return t('status.run');
}
const stopName = st => st.shed != null ? t('shedName', { n: G.sheds.indexOf(st.shed) + 1 }) : placeName(PLACE[st.p]);
const trainById = id => G.trains.find(x => x.id === +id);
let cardTrain = null;   // the train the open card is about
function rosterCard() {
  cardTrain = null;
  const rows = G.trains.map(tr => `<li class="rrow"><img src="${engPic(tr.kind)}" alt=""><span><b>${esc(trainName(tr))}</b><small>${esc(t('duties.' + tr.duty))} · ${esc(statusOf(tr))}${tr.sched.length ? ' · ' + esc(t('nextStop', { s: stopName(tr.sched[tr.si] || tr.sched[0]) })) : ''}</small></span><button class="btn" type="button" data-act="find" data-id="${tr.id}">${t('find')}</button><button class="btn go" type="button" data-act="open" data-id="${tr.id}">${t('open')}</button></li>`).join('');
  openCard(`<h2 id="cardTitle">${t('rosterT')}</h2><div class="row start"><button class="btn go" type="button" data-act="shop">${t('buyEngine')}</button>${typeof trialsCard === 'function' ? `<button class="btn" type="button" data-act="trials">${t('trialsBtn')}</button>` : ''}</div><ul class="roster">${rows}</ul><div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button></div>`, '[data-act="shop"]');
}
function trainCard(tr, focus) {
  cardTrain = tr;
  const cyc = [...DUTY[tr.duty], null];
  const cars = tr.duty === 'work' ? '' : `<h3>${t('carsT')}</h3><p class="soft">${t('carsNote')}</p><div class="cars">${tr.cars.map((c, n) => `<button class="carbtn" type="button" data-act="car" data-n="${n}">${c.k ? `<img src="${cargoPic(c.k)}" alt="">${esc(t('cargoCap.' + c.k))}<small>${c.load ? t('loaded') : t('empty')}</small>` : `<span class="none"></span>${t('noCar')}`}</button>`).join('')}</div>`;
  const duty = DUTIES.map(d => `<button class="carbtn" type="button" data-act="duty" data-k="${d}" aria-pressed="${tr.duty === d}"><img src="${cargoPic(DUTY[d][0])}" alt="">${esc(t('duties.' + d))}</button>`).join('');
  const person = job => { const c = crewOf(tr, job); return `<li><b>${t(job)}:</b> ${c ? `${esc(c.name)} · ${esc(t('traits.' + c.trait + '.0'))}` : '—'} <button class="btn small" type="button" data-act="crewPick" data-k="${job}">${t('change')}</button></li>`; };
  const w = Math.min(100, Math.round(tr.wear)), note = tr.wear >= TUNE.breakAt ? 'bad' : tr.wear >= TUNE.wornAt ? 'worn' : 'ok';
  const sched = tr.sched.length ? `<ol class="stoplist">${tr.sched.map((st, n) => `<li${n === tr.si ? ' class="next"' : ''}>${esc(stopName(st))}</li>`).join('')}</ol>` : `<p class="soft">${t('schedNone')}</p>`;
  const back = Math.floor(ENGINES[tr.kind].cost * TUNE.refund), canSell = free() || G.trains.length > 1 || G.coins + back >= ENGINES.tank.cost;
  openCard(`<h2 id="cardTitle">${esc(trainName(tr))}</h2><img class="bigpic" src="${engPic(tr.kind)}" alt="">
    <p class="soft">${esc(wheelsOf(tr.kind))} · ${esc(statusOf(tr))}</p>
    ${tr.broken ? `<p class="warn">${t('broken')}</p><div class="row start">${tr.crewFix ? `<span>${t('trouble.fixing')}</span>` : `<button class="btn go" type="button" data-act="crewTrain">${free() ? t('sendCrewFree') : t('sendCrew', { c: TUNE.crewCost })}</button>`}</div>` : ''}
    ${tr.lost && tr.sched.length ? `<p class="warn">${esc(t('lost', { s: stopName(tr.sched[tr.si]) }))}</p>` : ''}
    <h3>${t('dutyT')}</h3><div class="cars duties">${duty}</div><p class="soft">${t('dutyNote.' + tr.duty)}</p>
    ${cars}
    <h3>${t('crewT')}</h3><ul class="crewlist">${person('driver')}${person('fireman')}</ul>
    <h3>${t('wear')}</h3><div class="wearbar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${w}" aria-label="${t('wear')}"><i class="${note}" style="width:${w}%"></i></div><p class="soft">${t('wearNote.' + note)}</p>
    <h3>${t('scheduleT')}</h3>${sched}<div class="row start"><button class="btn" type="button" data-act="sched">${t('schedBtn')}</button></div>
    ${canSell ? '' : `<p class="soft">${t('lastTrain')}</p>`}
    <div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button><button class="btn" type="button" data-act="sell"${canSell ? '' : ' disabled'}>${free() ? t('takeOff') : t('takeOffBack', { c: back })}</button><button class="btn go" type="button" data-act="drive">${t('driveIt')}</button></div>`, focus);
}
const LEAVE = [null, 6, 9, 12, 15, 18, 21];
function schedCard(tr, focus) {
  cardTrain = tr;
  const rows = tr.sched.map((st, n) => `<li class="stop${n === tr.si ? ' next' : ''}"><b>${n + 1}. ${esc(stopName(st))}</b><span class="row start">
    ${st.shed != null ? `<span class="soft">${t('acts.mend')}</span>` : `<button class="btn small" type="button" data-act="sAct" data-n="${n}">${t('acts.' + st.act)}</button>
    <button class="btn small" type="button" data-act="sFull" data-n="${n}" aria-pressed="${!!st.full}">${st.full ? t('full') : t('notFull')}</button>`}
    <button class="btn small" type="button" data-act="sLeave" data-n="${n}">${st.leave == null ? t('leaveAny') : t('leaveAt', { h: t('hour', { h: st.leave }) })}</button>
    ${n ? `<button class="btn small" type="button" data-act="sUp" data-n="${n}">${t('up1')}</button>` : ''}
    <button class="btn small" type="button" data-act="sDel" data-n="${n}">${t('remove')}</button></span></li>`).join('');
  openCard(`<h2 id="cardTitle">${t('scheduleT')} · ${esc(trainName(tr))}</h2><p>${t('schedHelp')}</p>${rows ? `<ol class="stops">${rows}</ol>` : `<p class="soft">${t('schedNone')}</p>`}
    <div class="row"><button class="btn" type="button" data-act="back">${t('back')}</button>${tr.sched.length ? `<button class="btn" type="button" data-act="sClear">${t('clearSched')}</button>` : ''}<button class="btn go" type="button" data-act="addStop">${t('addStop')}</button></div>`, focus, 'back');
}
function stopPickCard(tr) {
  const pl = PLACES.map(p => `<button class="btn choice" type="button" data-act="pickStop" data-p="${p.id}"><img src="${placePic(p)}" alt=""><span>${esc(placeName(p))}</span></button>`).join('');
  const sh = G.sheds.map((i, n) => `<button class="btn choice" type="button" data-act="pickStop" data-shed="${i}"><img src="${toolPic('shed')}" alt=""><span>${esc(t('shedName', { n: n + 1 }))}</span></button>`).join('');
  openCard(`<h2 id="cardTitle">${t('stopPick')}</h2><div class="choices">${pl}${sh}</div><div class="row"><button class="btn" type="button" data-act="sched">${t('back')}</button></div>`, '.choice', 'sched');
}
const placePic = p => p.city ? pic('pcity' + G.city.level, () => { const c = document.createElement('canvas'); c.width = c.height = 48; drawPlace(c.getContext('2d'), 'city', 0, 0, G.city.level); return c; })
  : pic('p' + p.art, () => { const c = document.createElement('canvas'); c.width = c.height = 32; drawPlace(c.getContext('2d'), p.art, 0, 0); return c; });
const personLine = c => `${esc(c.name)} · <b>${esc(t('traits.' + c.trait + '.0'))}</b><small>${esc(t('traits.' + c.trait + '.1'))} ${wageOf(c) ? t('wageDay', { c: wageOf(c) }) : t('freeWage')}</small>`;
function crewCard(focus) {
  cardTrain = null;
  const part = job => {
    const people = G.crew.filter(c => c.job === job).map(c => { const tr = G.trains.find(x => x.id === c.train); return `<li class="rrow"><img src="${pic('w' + job, () => spr('worker', { colors: job === 'fireman' ? { ...C, b: C.r, y: C.D } : job === 'repair' ? { ...C, b: '#d08a20' } : C }))}" alt=""><span>${personLine(c)}<small>${job === 'repair' ? '' : tr ? esc(t('onTrain', { n: tr.num })) : t('idle')}</small></span><button class="btn small" type="button" data-act="letGo" data-id="${c.id}">${t('letGo')}</button></li>`; }).join('');
    const a = applicant(job);
    return `<h3>${t('jobs.' + job)}</h3><ul class="roster">${people}</ul><div class="row start"><button class="btn" type="button" data-act="hireJob" data-k="${job}">${esc(t('hire', { n: a.name }))} · ${esc(t('traits.' + a.trait + '.0'))}</button><button class="btn small" type="button" data-act="nextApp" data-k="${job}">${t('someoneElse')}</button></div>`;
  };
  openCard(`<h2 id="cardTitle">${t('crewT')}</h2>${part('driver')}${part('fireman')}${part('repair')}<div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, focus);
}
function pickPersonCard(tr, job) {
  const list = freeCrew(job).map(c => `<button class="btn choice" type="button" data-act="takePerson" data-id="${c.id}" data-k="${job}"><span>${personLine(c)}</span></button>`).join('');
  const a = applicant(job);
  openCard(`<h2 id="cardTitle">${t('pickPerson', { j: t(job).toLowerCase() })}</h2>${list ? `<div class="choices">${list}</div>` : `<p class="soft">${t('nobodyFree')}</p>`}
    <div class="choices"><button class="btn choice go" type="button" data-act="hireFor" data-k="${job}"><span>${esc(t('hire', { n: '' }))}${personLine(a)}</span></button></div>
    <div class="row"><button class="btn" type="button" data-act="back">${t('back')}</button><button class="btn" type="button" data-act="nextAppFor" data-k="${job}">${t('someoneElse')}</button></div>`, '.choice', 'back');
}
let cardBlock = null;
// land for sale (round 3)
let cardLand = null;
function landCard(k) {
  if (!k || !LAND[k]) return;
  cardLand = k;
  const l = LAND[k], can = canBuyLand(k), rich = G.coins >= l.cost;
  openCard(`<h2 id="cardTitle">${esc(t('lands.' + k + '.0'))}</h2><p>${esc(t('lands.' + k + '.1'))}</p><p>${can ? t('landAsk', { c: l.cost }) : t('landFirst')}</p>${can && !rich ? `<p class="soft">${t('poor')}</p>` : ''}
    <div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button>${can ? `<button class="btn go" type="button" data-act="buyLand"${rich ? '' : ' disabled'}>${t('buyLand', { c: l.cost })}</button>` : ''}</div>`);
}
function buyLand(k) {
  const l = LAND[k]; if (!canBuyLand(k) || G.coins < l.cost) return;
  G.coins -= l.cost; G.land.push(k); groundDirty = true;
  say(t('landBought', { n: t('lands.' + k + '.0') }), null, 3600); SFX.star();
  // new land, new orders: swap one order for one from the new land when it can
  hud(); renderOrders(); save();
}
function troubleCard(b) {
  cardBlock = b;
  const can = idleRepair() > 0, img = pic('tr' + b.kind, () => troubleSprite(b.kind));
  openCard(`<h2 id="cardTitle">${t('troubleT.' + b.kind)}</h2><img class="bigpic" src="${img}" alt=""><p>${t('troubleNote')}</p>
    ${b.crew ? `<p>${t('trouble.fixing')}</p>` : ''}
    <div class="row"><button class="btn" type="button" data-act="close">${t('close')}</button>${b.crew ? '' : can ? `<button class="btn go" type="button" data-act="crewBlock">${free() ? t('sendCrewFree') : t('sendCrew', { c: TUNE.crewCost })}</button>` : `<button class="btn go" type="button" data-act="hireRepair">${t('hireCrew')}</button>`}</div>`);
}
function placeCard(p) {
  const ic = k => `<span><img src="${cargoPic(k)}" alt="">${esc(t('cargoCap.' + k))} · ${esc(t('waiting', { n: G.stock[skey(p, k)] || 0 }))}</span>`;
  const icw = k => `<span><img src="${cargoPic(k)}" alt="">${esc(t('cargoCap.' + k))}</span>`;
  openCard(`<h2 id="cardTitle">${esc(placeName(p))}</h2><img class="bigpic" src="${placePic(p)}" alt="">
    <h3>${t('makes')}</h3><div class="icons">${makesOf(p).map(ic).join('')}</div>
    <h3>${t('wants')}</h3><div class="icons">${p.wants.length ? p.wants.map(icw).join('') : `<span>${t('nothing')}</span>`}</div>
    ${p.ship ? `<p>${t('portNote')}</p>` : p.makes === 'people' ? `<p>${t('townNote')}</p>` : ''}
    ${p.city ? `<p>${t('cityNote', { n: G.city.level })}${G.city.level < 5 ? ' ' + t('cityNext', { n: cityNeed() - G.city.got }) : ''}</p>` : ''}
    <div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`);
}
// keep the focus on the same button when a card is drawn again after a tap in it
const sameBtn = b => { const d = b.dataset; return `[data-act="${d.act}"]${d.n != null ? `[data-n="${d.n}"]` : ''}${d.k ? `[data-k="${d.k}"]` : ''}`; };
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const a = b.dataset.act, tr = cardTrain, n = +b.dataset.n;
  if (a === 'close') closeCard();
  else if (a === 'buy') { placing = b.dataset.k; tool = 'place'; closeCard(); renderTools(); say(t('placeTrain', { e: t('engines.' + placing + '.0') }), engPic(placing), 3600); }
  else if (a === 'roster') rosterCard();
  else if (a === 'shop') shopCard();
  else if (a === 'trials') trialsCard();
  else if (a === 'open') trainCard(trainById(b.dataset.id));
  else if (a === 'find') { const o = trainById(b.dataset.id); closeCard(); const v = placeVehicles(o)[0]; camOn(v.x, v.y); }
  else if (a === 'car' && tr) {
    const c = tr.cars[n], cyc = [...DUTY[tr.duty], null], was = vehicles(tr);
    c.k = cyc[(cyc.indexOf(c.k) + 1) % cyc.length]; c.load = null;
    if (vehicles(tr) !== was) backfill(tr);
    save(); trainCard(tr, sameBtn(b));
  }
  else if (a === 'duty' && tr) { const was = vehicles(tr); tr.duty = b.dataset.k; tr.home = tr.path[tr.path.length - 1][0]; defaultCars(tr); if (vehicles(tr) !== was) backfill(tr); tr.fixing = null; save(); trainCard(tr, sameBtn(b)); }
  else if (a === 'crewPick' && tr) pickPersonCard(tr, b.dataset.k);
  else if ((a === 'takePerson' || a === 'hireFor') && tr) {
    const job = b.dataset.k, old = crewOf(tr, job), p = a === 'hireFor' ? hire(job) : G.crew.find(c => c.id === +b.dataset.id);
    if (old) old.train = null; p.train = tr.id; save(); trainCard(tr);
  }
  else if (a === 'nextAppFor' && tr) { G.apps[b.dataset.k] = null; pickPersonCard(tr, b.dataset.k); }
  else if (a === 'back' && tr) trainCard(tr);
  else if (a === 'sell' && tr) {
    if (!free()) G.coins += Math.floor(ENGINES[tr.kind].cost * TUNE.refund);
    for (const c of G.crew) if (c.train === tr.id) c.train = null;
    G.trains = G.trains.filter(x => x !== tr); SFX.up(); save(); hud(); closeCard();
  }
  else if (a === 'drive' && tr) driveTrain(tr);
  else if (a === 'crewTrain' && tr) { if (sendCrew(tr)) trainCard(tr); }
  else if (a === 'sched' && tr) schedCard(tr);
  else if (a === 'addStop' && tr) stopPickCard(tr);
  else if (a === 'pickStop' && tr) {
    tr.sched.push(b.dataset.shed != null ? { shed: +b.dataset.shed, act: 'mend', full: false, leave: null } : { p: b.dataset.p, act: 'both', full: false, leave: null });
    if (tr.sched.length === 1) { tr.si = 0; tr.last = null; headOff(tr); }
    save(); schedCard(tr, '[data-act="addStop"]');
  }
  else if (a === 'sAct' && tr) { const st = tr.sched[n], o = ['both', 'load', 'unload']; st.act = o[(o.indexOf(st.act) + 1) % 3]; save(); schedCard(tr, sameBtn(b)); }
  else if (a === 'sFull' && tr) { tr.sched[n].full = !tr.sched[n].full; save(); schedCard(tr, sameBtn(b)); }
  else if (a === 'sLeave' && tr) { const st = tr.sched[n]; st.leave = LEAVE[(LEAVE.indexOf(st.leave) + 1) % LEAVE.length]; save(); schedCard(tr, sameBtn(b)); }
  else if (a === 'sUp' && tr) { [tr.sched[n - 1], tr.sched[n]] = [tr.sched[n], tr.sched[n - 1]]; tr.si = 0; save(); schedCard(tr); }
  else if (a === 'sDel' && tr) { tr.sched.splice(n, 1); tr.si = tr.sched.length ? tr.si % tr.sched.length : 0; tr.stop = null; save(); schedCard(tr); }
  else if (a === 'sClear' && tr) { tr.sched = []; tr.si = 0; tr.stop = null; tr.lost = false; save(); schedCard(tr); }
  else if (a === 'hireJob') { hire(b.dataset.k); SFX.coin(); save(); crewCard(sameBtn(b)); }
  else if (a === 'nextApp') { G.apps[b.dataset.k] = null; crewCard(sameBtn(b)); }
  else if (a === 'letGo') { G.crew = G.crew.filter(c => c.id !== +b.dataset.id); save(); crewCard(); }
  else if (a === 'crewBlock' && cardBlock) { if (sendCrew(cardBlock)) closeCard(); }
  else if (a === 'buyLand' && cardLand) { buyLand(cardLand); closeCard(); }
  else if (a === 'hireRepair' && cardBlock) { hire('repair'); save(); troubleCard(cardBlock); }
  else if (a === 'mode') startLine(b.dataset.k);
  else if (a === 'pickMap') { chosenMap = MAPS().find(m => m.key === b.dataset.k) || null; modeCard(); const f = $(`#card [data-act="pickMap"][data-k="${b.dataset.k}"]`); if (f) f.focus(); }
  else if (a === 'maker') makerList();
  else if (a === 'book') openBook('welcome');
  else if (a === 'bookNew') openBook('welcome', NEW_PAGE);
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
  if (!chosenMap) chosenMap = MAPS().find(m => m.key === S.mapKey) || null;
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
function pickCard() {
  if (driving) hopOut();
  save();
  screen = 'title'; G = null; groundDirty = true; $('#panel').hidden = true; $('#panel').classList.remove('mk'); toggleHelp(false); hud();
  openCard(`<h2 id="cardTitle">${t('title')}</h2><img class="bigpic" src="${engPic('express')}" alt=""><p>${t('intro')}</p><div class="row"><button class="btn" type="button" data-act="maker">${t('makerBtn')}</button><button class="btn" type="button" data-act="titleBook">${t('book.open')}</button></div><h3>${t('pickFile')}</h3><div id="who"></div>`);
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => { useFile(n, m); modeCard(); } });
  const f = $('#who button'); if (f) f.focus();
}
$('#whoBtn').addEventListener('click', pickCard);
// which map the next line is played on: null for the built-in one, or a
// made map (the map maker, maker.js, keeps the list and can pick one)
let chosenMap = null;
const MAPS = () => typeof makerMaps === 'function' ? makerMaps() : [];
function modeCard() {
  const row = k => `<button class="btn choice${k === (S.mode || 'orders') ? ' go' : ''}" type="button" data-act="mode" data-k="${k}"><img src="${k === 'orders' ? cargoPic('goods') : engPic('tank')}" alt=""><span>${t('modes.' + k + '.0')}<small>${t('modes.' + k + '.1')}</small></span></button>`;
  const maps = MAPS();
  const pickMap = maps.length ? `<h3>${t('mapT')}</h3><div class="cars">${[null, ...maps].map(m => `<button class="carbtn" type="button" data-act="pickMap" data-k="${m ? m.key : ''}" aria-pressed="${(chosenMap ? chosenMap.key : '') === (m ? m.key : '')}">${esc(m ? mapName(m) : t('mapMain'))}<small>${m ? `${m.w} × ${m.h}` : '64 × 42'}</small></button>`).join('')}</div>` : '';
  openCard(`<h2 id="cardTitle">${t('modeT')}</h2>${pickMap}<div class="choices">${row('orders')}${row('free')}</div><div class="row"><button class="btn" type="button" data-act="files">${t('pickFile')}</button>${typeof makerList === 'function' ? `<button class="btn" type="button" data-act="maker">${t('makerBtn')}</button>` : ''}</div>`);
}
// A file keeps a line for each way to play on each map: 'orders' and
// 'free' on the built-in map, 'orders@<map>' on a made one. A made map's
// line keeps its own copy of the map (w.map), so it plays the same even if
// the map is changed or taken off this device (round 4).
const worldKey = (mode, def) => def ? mode + '@' + def.key : mode;
function startLine(mode, def = chosenMap) {
  S.mode = mode; S.mapKey = def ? def.key : null;
  const key = worldKey(mode, def);
  if (!S.worlds[key]) { useMap(def); S.worlds[key] = newWorld(mode); if (def) S.worlds[key].map = def; }
  G = S.worlds[key];
  useMap(G.map || null);
  upgrade(G);
  for (const tr of G.trains) { tr.driven = false; tr.throttle = 0; tr.at = null; tr.wait = 0; tr.stop = null; tr.fixing = null; }
  save();
  screen = 'play'; tool = 'look'; placing = null; driving = null; groundDirty = true;
  L.ship = { state: 'wait', x: W + 3, t: 12, load: 0 }; L.fx = []; L.puffs = []; makeT = {};
  closeCard(); $('#panel').hidden = false; $('#panel').classList.remove('mk'); renderTools(); renderDrive(); renderOrders(); hud();
  resize();
  if (!MAP) camOn((16 + OX) * T, (10 + OY) * T);
  else { const p = PLACES.find(q => q.kind === 'town') || PLACES[0]; p ? camOn((p.x + 1) * T, (p.y + 1) * T) : camOn(LW / 2, LH / 2); }
  const ver = S.seenVer || (S.seenNew ? 2 : 1);
  if (!S.seenBook) { S.seenBook = true; S.seenVer = BOOK_VER; save(); welcomeCard(); }
  else if (ver < BOOK_VER) { NEW_PAGE = BOOK.findIndex(p => p.id === (NEW_FROM[ver] || 'land')); S.seenVer = BOOK_VER; save(); newsCard(); }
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
    else bTrain(g, 'tank', x - trainLen({ kind: 'tank', cars: [{ k: 'grain' }] }), 3, -1, [{ k: 'grain' }], null, true);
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
  { id: 'land', title: STR.book.newland[0], text: STR.book.newland[1], loop: 6, draw(g, k) {
    // land for sale beside yours: the sign, then it's bought and the shade lifts
    const rows = ['mmmmm.....', 'mmmmm.....', '..........', '..........', '.c........', '.c........'];
    bScene(g, rows, bLine(3, 5, 9));
    drawPlace(g, 'quarry', 0, 2 * T);
    if (k < 3.5) {
      g.fillStyle = 'rgba(30,26,16,.45)'; g.fillRect(0, 0, 5 * T, BH * T);
      const s = t('forSale'), w = RDG.textWidth(s), X = 40 - w / 2;
      g.fillStyle = C.k; g.fillRect(X - 3, 41, w + 6, 11); g.fillStyle = C.r; g.fillRect(X - 2, 42, w + 4, 9); RDG.text(g, s, X, 44, '#fff');
      if (k > 2.6) { g.strokeStyle = C.y; g.lineWidth = 1; g.strokeRect(X - 3.5, 40.5, w + 7, 12); }
    } else { const n = Math.min(4, Math.floor((k - 3.5) * 4)), tr = bLine(3, 5 - n, 9); bScene(g, rows, tr); drawPlace(g, 'quarry', 0, 2 * T); }
  } },
  { id: 'maker', title: STR.book.maker[0], text: STR.book.maker[1], loop: 7, draw(g, k) {
    // the land gets painted a square at a time, then a town and a farm go down
    const rows = B6.map(r => r.split(''));
    const n = Math.min(10, Math.floor(k * 4));
    for (let i = 0; i < n; i++) rows[i < 5 ? 0 : 1][i < 5 ? i + 5 : i] = 'm';
    const w = Math.min(4, Math.max(0, Math.floor((k - 2.5) * 4)));
    for (let i = 0; i < w; i++) rows[5][i] = 's';
    bScene(g, rows.map(r => r.join('')));
    if (k > 4) drawPlace(g, 'oak', 6 * T, 2 * T);
    if (k > 5) drawPlace(g, 'farm', 1 * T, 2 * T);
    const bx = k < 2.5 ? (n < 5 ? n + 5 : n - 1) : k < 4 ? w : k < 5 ? 6 : 1, by = k < 2.5 ? (n < 5 ? 0 : 1) : k < 4 ? 5 : 2;
    g.strokeStyle = C.y; g.lineWidth = 1; g.strokeRect(bx * T + .5, by * T + .5, (k >= 4 ? 2 : 1) * T - 1, (k >= 4 ? 2 : 1) * T - 1);
  } },
  { id: 'trials', title: STR.book.trials[0], text: STR.book.trials[1], loop: 7, draw(g, k) {
    // three lanes of test track, side on: your engine, a rival, the horse engine
    g.fillStyle = '#8fd17a'; g.fillRect(0, 0, BW * T, BH * T);
    for (let y = 0; y < BH * T; y += 4) { g.fillStyle = (y / 4) % 2 ? '#fff' : C.k; g.fillRect(150, y, 3, 4); }
    const lanes = [['express', 1.15], ['american', 1], ['horse', 1.05]];
    lanes.forEach(([kind, sp], n) => {
      const y = 12 + n * 26; g.fillStyle = '#6b4423'; for (let x = 0; x < 160; x += 5) g.fillRect(x, y + 13, 2, 7); g.fillStyle = '#c8ccd4'; g.fillRect(0, y + 14, 160, 1); g.fillRect(0, y + 18, 160, 1);
      const s = engSpr(kind, true), x = Math.min(148, 30 + k * 18 * sp);
      g.drawImage(s, Math.round(x - s.width), y + 20 - s.height);
    });
    // the pressure gauge, kept in the green by tapping
    const p = 60 + Math.sin(k * 5) * 18;
    g.fillStyle = C.k; g.fillRect(10, 86, 102, 7); g.fillStyle = '#5a3818'; g.fillRect(11, 87, 100, 5); g.fillStyle = '#3f8a3c'; g.fillRect(66, 87, 35, 5); g.fillStyle = C.y; g.fillRect(11 + p, 85, 2, 9);
  } },
  { id: 'rival', title: STR.book.rival[0], text: STR.book.rival[1], loop: 8, draw(g, k) {
    // a road grows from the farm toward the town across your track, a truck
    // drives it; then the Deconstruction train comes down the track and the
    // road where it crosses is gone
    const tr = {}; for (let y = 0; y <= 5; y++) tr['5,' + y] = (y > 0 ? 1 : 0) | (y < 5 ? 4 : 0);
    bScene(g, B6, tr);
    drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 8 * T, 2 * T);
    const built = Math.min(6, Math.floor(k * 2)), torn = k > 5.6;
    const rd = { roads: {} }; for (let x = 2; x < 2 + built; x++) if (!(torn && x >= 4 && x <= 6)) rd.roads[x + ',3'] = 1;
    for (const key in rd.roads) { const [x, y] = key.split(',').map(Number); g.fillStyle = '#7a7468'; g.fillRect(x * T, y * T + 3, T, 10); g.fillStyle = C.y; g.fillRect(x * T + 2, y * T + 7.5, 12, 1); if (x === 5) g.drawImage(trackTile(5), x * T, y * T); }
    if (built >= 6 && k < 5.4) drawTruck(g, (2 + ((k - 3) % 2.4) * 2.5) * T, 3 * T + 8, 0, 'grain');
    const dy = -1 + (k - 4) * 2.4;
    if (k > 4) drawVehicle(g, { eng: true, x: 5 * T + 8, y: dy * T, ang: Math.PI / 2 }, 'deco');
    if (k > 5.6 && k < 6.6) { RDG.text(g, 'CRUNCH', 4 * T, 2 * T + 4, C.r); }
  } },
  { id: 'duty', title: STR.book.duty[0], text: STR.book.duty[1], loop: 7, draw(g, k) {
    const tr = { ...bLine(1, 0, 9), ...bLine(3, 0, 9), ...bLine(5, 0, 9) };
    bScene(g, ['..........', '..........', '..........', '..........', '.......ttt', '.......ttt'], tr);
    const x = -1 + (k % 7) / 7 * 13;
    bTrain(g, 'american', x, 1, 1, [{ k: 'mail', load: 1 }, { k: 'mail', load: 1 }]);
    bTrain(g, 'express', x * 1.2 - 1, 3, 1, [{ k: 'people', load: 1 }, { k: 'people', load: 1 }]);
    // the work train drives up to a fallen tree, works on it, and it's gone
    const wx = k < 2.5 ? 1 + k * 1.6 : 5;
    bTrain(g, 'tank', wx, 5, 1, [{ k: 'crane' }]);
    if (k < 4.5) { const s = spr('tree'); g.drawImage(s, 5 * T + 8 - (s.width >> 1), 5 * T + 8 - (s.height >> 1)); }
    if (k >= 2.5 && k < 4.5) g.drawImage(spr('crane'), (wx - 1.4) * T, 5 * T - 10 + Math.round(Math.sin(k * 8)));
  } },
  { title: STR.book.crew[0], text: STR.book.crew[1], loop: 7, draw(g, k, now) {
    bScene(g, B6, bLine(3, 0, 9));
    // the driver and the fireman walk up and climb aboard, then off it goes
    const go = Math.max(0, k - 3), x = 5 + go * go * .6;
    bTrain(g, 'ten', x, 3, 1, [{ k: 'coal', load: 1 }]);
    if (k < 3) {
      const wx = Math.min(4.1, .5 + k * 1.4), b = Math.round(Math.sin(now / 120));
      g.drawImage(spr('worker'), Math.round(wx * T), 3 * T - 6 + b);
      g.drawImage(spr('worker', { colors: { ...C, b: C.r, y: C.D } }), Math.round((wx - .6) * T), 3 * T - 6 - b);
    }
    // the clock at midnight: payday
    g.fillStyle = C.k; g.fillRect(118, 3, 38, 12); g.fillStyle = '#3a3228'; g.fillRect(119, 4, 36, 10);
    RDG.text(g, k < 5 ? '11:00' : '0:00', 122, 7, C.y);
    if (k >= 5) { const up = (k - 5) * 6; g.fillStyle = C.k; g.fillRect(124, 20 - up, 22, 7); RDG.text(g, '-5', 129, 21 - up, '#ffb0a0'); }
  } },
  { title: STR.book.sched[0], text: STR.book.sched[1], loop: 8, draw(g, k) {
    bScene(g, B6, bLine(3, 2, 7)); drawPlace(g, 'farm', 0, 32); drawPlace(g, 'oak', 128, 32);
    // the schedule board: two stops, the next one marked
    const toTown = k % 8 < 4, x = toTown ? 4.4 + clamp((k % 4) / 3, 0, 1) * 3.6 : 8 - clamp((k % 4) / 3, 0, 1) * 3.6;
    g.fillStyle = C.k; g.fillRect(52, 2, 56, 22); g.fillStyle = '#3a3228'; g.fillRect(53, 3, 54, 20);
    RDG.text(g, '1 FARM', 58, 6, toTown ? '#8a8478' : C.y); RDG.text(g, '2 OAKVILLE', 58, 14, toTown ? C.y : '#8a8478');
    g.fillStyle = C.y; g.fillRect(55, toTown ? 15 : 7, 2, 3);
    if (toTown) bTrain(g, 'american', x, 3, 1, [{ k: 'grain', load: 1 }]);
    else bTrain(g, 'american', x - trainLen({ kind: 'american', cars: [{ k: 'grain' }] }), 3, -1, [{ k: 'grain' }], null, true);
  } },
  { title: STR.book.trouble[0], text: STR.book.trouble[1], loop: 7, draw(g, k, now) {
    const rows = ['hhhh......', 'hhhhh.....', 'hhhhh.....', '..........', '..........', '..........'];
    bScene(g, rows, bLine(3, 0, 9));
    const rock = k < 4.2, x = k < 1 ? 1 + k * 3 : k < 4.6 ? 4 : 4 + (k - 4.6) * 3;
    bTrain(g, 'ten', x, 3, 1, [{ k: 'coal', load: 1 }, { k: 'logs', load: 1 }]);
    if (rock) { const s = spr('rock'); g.drawImage(s, 5 * T + 8 - (s.width >> 1), 3 * T + 8 - (s.height >> 1) - (k < .6 ? Math.round((.6 - k) * 30) : 0)); }
    if (k > 1.4 && k < 4.4) { const b = Math.round(Math.sin(now / 200)); g.drawImage(spr('worker'), 5 * T - 3, 3 * T + 2 + b); g.drawImage(spr('worker'), 6 * T - 2, 3 * T + 4 - b); }
  } },
  { title: STR.book.shed[0], text: STR.book.shed[1], loop: 6, draw(g, k, now) {
    const tr = bLine(3, 0, 9);
    bScene(g, B6, tr);
    const x = -1 + k / 6 * 12, past = x - HALF > 5.5;
    // the train goes in one end of the shed and comes out mended
    bTrain(g, 'mogul', x, 3, 1, [{ k: 'goods', load: 1 }], fx => fx >= 5 && fx < 6);
    drawShed(g, 5 * T, 3 * T, 10);
    const ex = (x - HALF) * T;
    if (ex < 5 * T || ex > 6 * T) g.drawImage(spr(past ? 'star' : 'wrench'), Math.round(ex) - 3, 3 * T - 8 + Math.round(Math.sin(now / 250)));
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
function openBook(from, page = 0) { bookFrom = from; openCard('<div id="book"></div>'); book.show($('#book'), page); }
// Someone who saw the book before round 3 (12 Dec) gets one card about
// what's new, which opens the book at the first new page: the land, then
// round 2's duties, crew, schedules, trouble and sheds after it. `seenVer`
// is the round of the book a device has been shown (round 2 kept `seenNew`).
// Round 4 added the Make a map page: a device shown round 3's book starts
// the news there instead.
const BOOK_VER = 6, NEW_FROM = { 3: 'maker', 4: 'trials', 5: 'trials' };
let NEW_PAGE = BOOK.findIndex(p => p.id === 'land');
function newsCard() {
  openCard(`<h2 id="cardTitle">${t('book.newT')}</h2><p>${t('book.news')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="bookNew">${t('book.open')}</button></div>`);
}
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('book.welcomeT')}</h2><p>${t('book.welcome', { n: BOOK.length })}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="book">${t('book.open')}</button></div>`);
}

// ---------- The loop ----------
let makeT = {}, last = 0, saveT = 0;
function step(dt) {
  for (const p of PLACES) {
    if (p.ship || !owned(idx(p.x, p.y))) continue;   // land not bought makes nothing yet
    // a bigger city makes people and mail faster
    const sp = p.city ? 1 + .35 * (G.city.level - 1) : 1;
    makeT[p.id] = (makeT[p.id] || 0) + dt * sp;
    if (makeT[p.id] >= p.every) { makeT[p.id] = 0; G.stock[p.id] = Math.min(TUNE.stockMax, (G.stock[p.id] || 0) + 1); }
    // the towns' mail comes half as often again as their people
    if (p.also) { const k = skey(p, p.also); makeT[k] = (makeT[k] || 0) + dt * sp; if (makeT[k] >= p.every * 1.5) { makeT[k] = 0; G.stock[k] = Math.min(TUNE.stockMax, (G.stock[k] || 0) + 1); } }
  }
  // the clock: a game hour is TUNE.hour seconds; at midnight the crew is paid
  const was = Math.floor(G.time);
  G.time += dt / TUNE.hour;
  if (G.time >= 24) { G.time -= 24; G.day++; payday(); }
  if (Math.floor(G.time) !== was) clockText();
  for (const tr of G.trains) stepTrain(tr, dt);
  stepTrouble(dt);
  if (typeof rivalStep === 'function') rivalStep(dt);   // the road-building rival (rival.js, round 5)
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
function payday() {
  const c = G.crew.reduce((a, p) => a + wageOf(p), 0);
  G.coins -= c; hud();
  say(free() ? t('paydayFree') : t('payday', { c }), pic('wdriver', () => spr('worker')), 3000);
  SFX.coin(); save();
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
cv.addEventListener('wheel', e => { if (screen !== 'play' && screen !== 'maker') return; e.preventDefault(); if (e.ctrlKey) { setZoom((S.zoom || 1) * Math.exp(-e.deltaY / 100), e.clientX, e.clientY); return; } if (driving) return; cam.x += e.deltaX || (e.shiftKey ? e.deltaY : 0); cam.y += e.shiftKey ? 0 : e.deltaY; camClamp(); }, { passive: false });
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
  if (/^[1-6]$/.test(k)) { setTool(TOOLS[+k - 1]); return; }
  if (k === 't' || k === 'T') { const n = (TOOLS.indexOf(tool === 'place' ? 'trains' : tool) + 1) % TOOLS.length; setTool(TOOLS[n]); }
});
RDG.noZoom(() => screen === 'play' && !cardOpen(), ['#cv']);
RDG.pad({ a: ' ', b: 'Escape', x: 't', y: 'h', select: 'h', start: 'Enter' });

// the line is saved every few seconds while it runs, and when the page goes away
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// ---------- Start ----------
useMap(null); hud(); resize(); pickCard();
requestAnimationFrame(frame);
