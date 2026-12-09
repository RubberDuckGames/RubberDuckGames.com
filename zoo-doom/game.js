// Zoo Doom (Trello #63), the oldest kid tester's idea: a zoo where everything
// goes wrong on purpose. Version 1, foundation first: one small map you build
// on (paths, four kinds of exhibit, a snack stand and a gift stand), ten
// animals, staff for the stands, and a day loop. Build in the morning, open
// the gates, something goes wrong at random, fix it or lean into it, and the
// visitors rate the day. Laughs count as much as wows, so a mess that works
// scores better than a perfect zoo.
//
// The learning part is never said: every animal has a home it suits, a food
// and one thing it likes (rocks, water, a tree, a heat lamp), all real. An
// animal with all three is happy, and happy animals are what make visitors
// say wow. A sad one thinks a bubble with a picture of what it's missing.
//
// Drawn like the studio's other pixel games: 16 px tiles on a small canvas
// scaled up with smoothing off, sprites from rows of letters with black
// outlines (RDG.sprite). The map is Conquest's idea (a grid you tap to
// build on, a cursor for the keys), small enough to fit the screen whole, so
// there's no camera to drag.
//
// Every number is ours, in TUNE, ANIMALS and KINDS. Every string is in STR.

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Words ----------
const STR = {
  title: 'Zoo Doom',
  intro: 'Your great-uncle left you his land, if you can build a working zoo on it. What could go wrong?',
  // the story (Randi, 5 Dec): a great-uncle who loved a prank leaves you his
  // land, and he's the one making things go wrong, from the great big zoo in
  // the sky. "You're just a kid" and no age, so it fits whoever plays.
  uncle: {
    title: 'A letter for you',
    lines: ['Dear kid,', 'If you\'re reading this, I\'ve gone off to the great big zoo in the sky.', 'My land is yours, if you can build a working zoo on it. Here\'s ${m} to start.', 'You\'re just a kid. What could possibly go wrong?', 'Love, Great-Uncle Barnaby', 'P.S. Everything.'],
    go: 'Take the keys',
    first: 'A see-through old man in a safari hat giggles and floats off through a wall. Was that... Uncle Barnaby?',
    again: ['Somewhere, Uncle Barnaby giggles.', 'A safari hat floats past with nobody under it.', 'You hear a ghostly "Gotcha!"', 'The air goes cold and smells like old peppermints.', 'Somebody whispers "Boo." It\'s Uncle Barnaby.'],
    slip: 'The order slip is crossed out. In wobbly writing it now says {pl}.',
  },
  play: 'Play', pickFile: 'Pick a file', close: 'Close', cancel: 'Cancel',
  fileSum: 'Day {d} · Best day {b}', fileNew: 'Day 1',
  // How to play, the picture book (RDG.book, `BOOK`)
  book: {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How to play', start: 'Start playing',
    welcomeT: 'Your zoo', welcome: 'Want a quick look at how it works first? It\'s {n} short pages, and How to play is in the ? help any time.',
    build: ['Paths and exhibits', 'Build a path from the gate, then an exhibit next to it. Visitors only walk on paths.'],
    order: ['Animals', 'Tap an exhibit to order animals. The truck brings them when you open the gates.'],
    feed: ['Feeding', 'In the exhibit, tap the food its animals eat. A hungry animal shows its food in a bubble. Food costs $2 a day.'],
    likes: ['Happy animals', 'Every animal likes one thing: rocks, water, a tree or a heat lamp. A happy animal gets a WOW.'],
    money: ['Money', 'Every visitor pays $4 at the gate. Hire someone for a stand, and visitors buy snacks and toys too.'],
    oops: ['Oops', 'Every day something goes wrong. Fix it, or make it part of the fun: a laugh counts twice as much as a wow.'],
  },
  helpBtn: 'How to play', soundBtn: 'Sounds on or off', closeHelp: 'Close help', map: 'Your zoo. Arrow keys move, Space taps.',
  helpTitle: 'How to play',
  help: [
    'Pick something to build, then tap the map. Visitors walk on paths, so every exhibit and stand needs a path next to it.',
    'Move: tap an exhibit or a stand, then tap where it goes. It\'s free, and its animals, food, things and staff go with it.',
    'Tap an exhibit to order animals, put out food, and add rocks, water, a tree or a heat lamp.',
    'Feeding: in the exhibit, tap the food its animals eat. Each food costs $2 a day. A hungry animal shows its food in a thought bubble.',
    'An animal is happy with the right exhibit, its food and the thing it likes. Visitors say wow at happy animals.',
    'Money: every visitor pays $4 to get in. More exhibits with animals bring more visitors.',
    'Tap a stand to hire someone to run it. Then visitors buy snacks and toys there.',
    'Everyone who wants a job has a quirk, and the stand card says what it does. Tap Someone else to meet somebody new.',
    'Wages and food are paid when the day ends.',
    'Open the gates. Something will go wrong. Pick a fix, or lean into it.',
    'The visitors rate the day. A laugh counts twice as much as a wow.',
    'Keys: arrows move, Space taps, 1 to 9 pick a tool, Esc puts it down, G opens the gates, H opens this.',
    'Controller: the cross pad moves, A taps, X or the shoulder buttons pick a tool, B puts it down, Start opens the gates.',
  ],
  day: 'Day {d}', money: '${m}', moneyNeg: '-${m}',
  open: 'Open the gates', nextMorning: 'Next morning',
  tools: { path: 'Path', savanna: 'Savanna', pool: 'Pool', aviary: 'Aviary', reptile: 'Reptile house', snack: 'Snack stand', gift: 'Gift stand', move: 'Move', doze: 'Take down' },
  costEach: '${c}', free: 'Free',
  cantAfford: 'Not enough money.', cantHere: 'That doesn\'t fit there.', movePick: 'Tap an exhibit or a stand to move it.', moveDrop: 'Now tap where the {k} goes.', needPath: 'Visitors can\'t reach that yet. Build a path next to it.',
  noPaths: 'Build a path from the gate first.',
  gateStays: 'The gate stays.',
  tally: 'Visitors {v} · Laughs {l} · Wows {w} · Grumbles {g}',
  // the running gag: alligators nobody ordered, turning up all over the zoo
  gator: {
    tap: ['See you later, alligator!', 'In a while, crocodile!', 'Nobody ordered an alligator.', 'Where do they keep coming from?', 'The alligator waves and slides away.'],
    uncle: ['Somewhere, Great-Uncle Barnaby is giggling.', 'Great-Uncle Barnaby ordered one alligator once. Just one. Probably.'],
    spotted: 'Alligators spotted: {n} today, {all} in all',
  },
  // exhibits
  kinds: { savanna: 'Savanna', pool: 'Pool', aviary: 'Aviary', reptile: 'Reptile house', snack: 'Snack stand', gift: 'Gift stand' },
  inHere: 'Who lives here', nobody: 'Nobody yet.',
  onTruck: 'On the truck, coming when the gates open:', cancelOrder: 'Cancel the order',
  order: 'Order an animal', full: 'This one is full.',
  food: 'Food', foodCost: '${c} a day', stuff: 'In the exhibit', stuffCost: '${c}',
  takeSign: 'Take the sign down', signSays: 'The sign says: This is {a} now.',
  takeDown: 'Take it down', takeDownAsk: 'Take down the {k}? {who}You get ${c} back.', takeDownWho: 'The animals in it go to another zoo. ',
  moods: { 3: 'Happy', 2: 'Okay', 1: 'Sad', 0: 'Sad' },
  foods: { meat: 'Meat', plants: 'Hay and leaves', fish: 'Fish', seeds: 'Seeds and fruit' },
  extras: { rocks: 'Rocks', water: 'Water hole', tree: 'Tree', lamp: 'Heat lamp' },
  // stands
  runBy: '{n} runs this stand.', nobodyWorks: 'Nobody works here yet. A stand sells nothing without someone to run it.',
  hire: 'Hire {n} (${c} a day)', letGo: 'Let {n} go', campfireNow: 'It\'s a campfire stand now.',
  applicant: '{n} wants the job. "{line}"',
  someoneElse: 'Someone else', woke: '{n} wakes up with a snort.',
  // Staff quirks (8 Dec, the testers' ask): everyone who wants a job has
  // one, said in their own words, and the stand card says what it does.
  quirks: {
    sleepy: { line: 'I never sleep. Well, hardly ever.', what: 'Naps on the job. Visitors laugh at the snoring, but nothing sells. Tap the stand to wake them.' },
    singer: { line: 'I know every song about penguins.', what: 'Sings all day. Every visitor laughs.' },
    chatty: { line: 'I once sold a hat to a horse.', what: 'Talks and talks. Sells more, but visitors get stuck listening.' },
    juggler: { line: 'I can juggle.', what: 'Juggles while working. Every visitor says wow.' },
    generous: { line: 'I make a great sandwich.', what: 'Gives one away for free now and then. Visitors laugh, but you don\'t get paid.' },
    snacky: { line: 'I love snacks.', what: 'Works for snacks: ${c} a day. Eats some of what should be sold.' },
    matches: { line: 'I\'m very good with matches.', what: 'Very good with matches. Too good.' },
    gator: { line: 'Can my alligator come too?', what: 'Brings a pet alligator to work every day.' },
  },
  names: ['Gus', 'Mabel', 'Dot', 'Benny', 'Pip', 'Rosa', 'Hank', 'Lou', 'Ida', 'Otis', 'Fern', 'Moe'],
  // the day
  truck: 'The delivery truck is here!', gatesOpen: 'The gates are open!',
  dayOver: 'Day {d} is over', visitors: '{n} visitors came.', starsLabel: '{n} of 5 stars',
  laughsWows: 'Laughs {l} · Wows {w} · Grumbles {g}',
  made: 'Tickets ${t} · Snacks ${s} · Gifts ${g}', spent: 'Wages ${w} · Food ${f}',
  dayScore: 'Day score {n}', bestScore: 'Best day {n}', newBest: 'Best day yet!',
  bonus: '{a} love their new home! +{n}',
  // Make your own fix: who does it and with what, a whole sentence for each pair
  own: {
    btn: 'Make your own fix', btnWhy: 'Pick who does it and what they use.',
    title: 'Make your own fix', who: 'Who does it?', what: 'With what?', go: 'Do it', back: 'Back', pickBoth: 'Pick one of each.',
    whos: { keeper: 'A zookeeper', ghost: 'Uncle Barnaby\'s ghost', gators: 'The alligators', visitors: 'The visitors' },
    whats: { clean: 'A mop and bucket', party: 'A party', snacks: 'Free snacks', gators: 'More alligators' },
    says: {
      keeper: { clean: 'A zookeeper rolls up her sleeves and tidies it all up.', party: 'A zookeeper turns it into a party!', snacks: 'A zookeeper hands out free snacks while she sorts it out.', gators: 'A zookeeper calls in the alligators to help.' },
      ghost: { clean: 'Uncle Barnaby\'s ghost floats a mop around. Spooky, but tidy!', party: 'Uncle Barnaby\'s ghost throws a party. BOO-gie!', snacks: 'Uncle Barnaby\'s ghost hands out snacks. They\'re a bit cold.', gators: 'Uncle Barnaby\'s ghost giggles and lets the alligators in.' },
      gators: { clean: 'The alligators mop up with their tails.', party: 'The alligators throw a party!', snacks: 'The alligators hand out snacks. They only ate a few.', gators: 'The alligators call their friends. ALL the alligators!' },
      visitors: { clean: 'The visitors grab mops and pitch in.', party: 'The visitors start a party!', snacks: 'The visitors share their snacks.', gators: 'The visitors cheer for more alligators. More alligators come!' },
    },
    yum: 'Free snacks! Yum!', boo: 'BOO! Hee hee!', gatorsCame: 'Alligators everywhere!',
  },
  fixed: 'Fixed!', allCaught: 'Everyone is back home.',
  // mishap tasks
  taskCatch: 'Tap the loose animals to send them home. {n} left.',
  taskMop: 'Tap the puddles to mop them. {n} left.',
  taskHose: 'Tap the flames to put them out.',
  taskPoop: 'Tap the poop to scoop it. {n} left.',
  taskCushion: 'Tap the whoopee cushions to pop them. {n} left.',
  // mishaps
  wrong: {
    title: 'The wrong delivery',
    text: 'You ordered {a}. Here are 5 {pl}.',
    surprise: 'You didn\'t order anything. Here are 5 {pl} anyway.',
    change: 'Turn the {k} into a {h}', changeWhy: { pool: 'Flood it with water.', savanna: 'Drain it and plant grass.', aviary: 'Put a big net over it.', reptile: 'Build warm glass walls round it.' },
    sign: 'Put up a sign: This is {a} now', signWhy: 'Nobody will notice.',
    back: 'Send them back', backWhy: 'The truck takes them away, and your money comes back.',
  },
  pyro: {
    title: 'Fire at the {k}!',
    text: '{n} has set the {k} on fire. Again.',
    hose: 'Grab the hose', hoseWhy: 'Tap the flames to put them out.',
    camp: 'Make it a campfire stand', campWhy: { snack: 'Roasted marshmallows for everyone!', gift: 'Sell toasty hand warmers.' },
    swap: 'Hire someone else', swapWhy: '{n} starts right now.',
  },
  plush: {
    title: 'The stuffed animals aren\'t stuffed',
    text: 'The gift stand\'s toy {pl} are real, and they just hopped off the shelf.',
    catch: 'Round them up', catchWhy: 'Tap each one. They\'ll move into an exhibit that suits them, if you have one.',
    pet: 'Open a petting zoo', petWhy: 'Visitors can pet them. The gift stand sells nothing more today.',
  },
  power: {
    title: 'The power went out',
    text: 'Every pen door just swung open.',
    catch: 'Round them up', catchWhy: 'Tap each animal to send it home.',
    parade: 'Call it a parade', paradeWhy: 'The keepers lead them round the paths, then home.',
  },
  sick: {
    title: 'Someone keeps throwing up',
    text: 'A visitor ate four corn dogs and rode the gift shop\'s spinning chair.',
    mop: 'Mop it up', mopWhy: 'Ginger ale for the queasy one. Tap each puddle.',
    slide: 'It\'s a slip \'n\' slide now', slideWhy: 'Whee!',
  },
  baby: {
    title: 'Who is in the back room?',
    text: '{w} got into the back room and is pressing every button. The gates are opening, the music changed, and the prices went weird.',
    who: { baby: 'A baby', puppy: 'A puppy' },
    out: 'Carry {w} out', outWhy: 'The buttons go back to normal. Tap any loose animals to send them home.',
    dj: 'Let {w} be the zoo DJ', djWhy: 'Only the music button still works.',
  },
  swap: {
    title: 'Someone mixed up the keys',
    text: 'The {a} and the {b} swapped homes!',
    back: 'Swap them back', backWhy: 'It takes the keepers a while.',
    sign: 'New exhibits! Put up signs', signWhy: 'Who says {a} can\'t live in a {k}?',
  },
  heat: {
    title: 'A heat wave!',
    text: 'It\'s the hottest day of the year. The visitors are melting.',
    ice: 'Hand out ice', iceWhy: 'Ice for the animals, ice pops for the visitors.',
    sprinkler: 'Sprinkler party!', sprinklerWhy: 'Soak the visitors. The animals still need to cool off.',
    cream: 'Sell ice cream', creamWhy: 'The snack stand sells it for $5.',
  },
  // more mishaps (8 Dec, the testers wanted more)
  poop: {
    title: 'Poop. Everywhere.',
    text: 'A visitor shared a bucket of chili with the {pl}. Now there\'s poop on the paths.',
    scoop: 'Scoop it up', scoopWhy: 'Tap each pile.',
    doo: 'Sell it as Zoo Doo', dooWhy: 'Gardeners pay ${c} a bag for it. Really!',
  },
  whoopee: {
    title: 'Whoopee cushions!',
    text: 'Somebody hid whoopee cushions all over the paths. Every visitor who steps on one goes PFFFT.',
    pop: 'Find them all', popWhy: 'Tap each one to pop it.',
    keep: 'Leave them there', keepWhy: 'Everybody loves a whoopee cushion.',
  },
  gull: {
    title: 'Seagulls at the snack stand!',
    text: 'A gang of seagulls is stealing everyone\'s fries.',
    shoo: 'Shoo them away', shooWhy: 'Tap each seagull.',
    show: 'Put on a seagull show', showWhy: 'They catch fries in the air, and the snack stand sells again.',
  },
  rain: {
    title: 'A thunderstorm!',
    text: 'Rain, rain and more rain. Everyone is getting soaked.',
    brella: 'Hand out umbrellas', brellaWhy: 'Nobody gets wet.',
    party: 'Puddle-jumping party!', partyWhy: 'Rain boots for everyone.',
  },
  music: ['Polka', 'Disco', 'Bagpipes', 'Kazoo band', 'Opera', 'Robot beeps'],
  musicNow: '♪ {m}',
  priceNow: 'Tickets: ${p}',
  // what visitors say
  say: {
    best: ['Best zoo ever!', 'This zoo is amazing!', 'Can we live here?', 'Best day ever!'],
    wow: ['Look at the {pl}!', 'The {pl} are so happy!', 'Wow, {a}!'],
    sad: ['That {s} looks sad.', 'Is the {s} okay?'],
    sign: ['That\'s the weirdest {s} I\'ve ever seen.', 'Huh. I thought {pl} were bigger.'],
    nothing: ['There\'s nothing to see.', 'Where are the animals?'],
    loose: ['{A} just walked past me!', 'Is {a} supposed to be out here?'],
    lion: ['A lion is in the snack line!', 'Eek! A lion!'],
    parade: ['A parade! With {pl}!', 'Best parade ever!'],
    fire: ['Is the stand supposed to be on fire?', 'Hot, hot, hot!'],
    camp: ['Free marshmallows!', 'Campfire snacks!'],
    pet: ['I got to pet a real {s}!', 'The gift stand has real {pl}!'],
    ew: ['Ew, I stepped in it.', 'Ew! Ew! Ew!'],
    whee: ['Wheee!', 'Best slide ever!'],
    music: ['Why is the music {m} now?', 'I love {m}!'],
    pricey: ['${p} for a ticket?!', 'I\'m not paying ${p}!'],
    freeTicket: ['Free tickets!'],
    hot: ['It\'s so hot!', 'I\'m melting!'],
    soaked: ['Sprinklers! Yes!', 'I\'m soaked!'],
    doo: ['Zoo Doo! Ha!', 'I just bought a bag of poop!'],
    pfft: ['PFFFT! Ha ha!', 'That wasn\'t me! Ha ha!'],
    notMe: ['That wasn\'t me!', 'Who put that there?!'],
    gull: ['A seagull took my fries!', 'Hey! Those were my fries!'],
    gullShow: ['The seagull caught a fry!', 'Best seagull show ever!'],
    rain: ['I\'m soaked!', 'So much rain!'],
    splash: ['SPLASH!', 'Puddle jumping!'],
    snack: ['Yum!', 'Snacks!'],
    gift: ['I got a toy {s}!'],
    snore: ['Somebody is snoring behind the counter!', 'Shh! They\'re asleep!'],
    sing: ['A song about penguins!', 'I love this song!'],
    juggle: ['They can juggle!', 'Look at all those snacks flying!'],
    chat: ['They just won\'t stop talking.', 'I only wanted one snack...'],
    free: ['It\'s free? Thanks!', 'A free one!'],
    gator: {
      road: ['An alligator just crossed the road!', 'Why did the alligator cross the road?'],
      exhibit: ['Is that an alligator?!', 'Since when is there an alligator in there?'],
      stand: ['An alligator sold me a pretzel.', 'Why is an alligator at the stand?'],
      gate: ['An alligator took my ticket!', 'The alligator said "Enjoy the zoo."'],
      truck: ['There\'s an alligator on the truck!', 'Is the alligator driving?!'],
      egg: ['That egg was not lunch. That egg was an alligator!', 'The egg hatched! It\'s an alligator!'],
    },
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
  start: 300,        // money on day 1
  dayLen: 80,        // seconds a day is open
  spawnUntil: 52,    // visitors stop coming in after this
  ticket: 4, snack: 3, gift: 4, iceCream: 5,
  snackOdds: .6, giftOdds: .45,
  wage: 10, food: 2, extra: 15, path: 2,
  walk: 2.2,         // visitors, tiles a second
  look: 1.4,         // seconds a visitor stops at each thing
  loose: 1.3,        // loose animals, tiles a second
  room: 6,           // animals an exhibit holds when you order (a mishap can put more in)
  secondFrom: 3,     // from this day on, two things go wrong in a day
  bonus: 25,         // each mishap animal happy in its new home at closing
  doo: 3,            // a bag of Zoo Doo
};
// Staff quirks: what each does is in look(), napping in stepDay, the wage
// in wage(), the alligator in openGates and the fire in the pyro mishap.
// Workers hired before quirks had only a line, and those lines were
// already quirks, so their line picks it (`OLD_LINES`). Numbers ours.
const QUIRK = {
  keys: ['sleepy', 'singer', 'chatty', 'juggler', 'generous', 'snacky', 'matches', 'gator'],
  napEvery: [12, 20], napFor: 8,   // seconds awake, then asleep
  chatty: .3, snacky: -.25,        // added to the odds of a sale
  chatWait: 1.5,                   // extra seconds a visitor is stuck listening
  free: .35,                       // a sale the generous one gives away
  snackyWage: 5,
  matchesOdds: 6,                  // the fire is this many times likelier (2 is usual)
};
const OLD_LINES = { 'I love snacks.': 'snacky', 'I can count to a hundred.': 'chatty', 'I\'m very good with matches.': 'matches', 'I once sold a hat to a horse.': 'chatty', 'I never sleep.': 'sleepy', 'I can juggle.': 'juggler', 'I know every song about penguins.': 'singer', 'I make a great sandwich.': 'generous' };
const quirk = st => st.q || (st.q = OLD_LINES[st.line] || 'singer');
const wage = o => o.staff ? (quirk(o.staff) === 'snacky' ? QUIRK.snackyWage : TUNE.wage) : 0;
function newApplicant(prev) {
  return { name: pick(STR.names.filter(n => n !== prev?.name)), q: pick(QUIRK.keys.filter(q => q !== prev?.q)) };
}
const napping = o => D?.nap?.[o.id]?.asleep;

// ---------- Animals ----------
// home, food and likes are real: lions nap on warm rocks, zebras need a water
// hole, giraffes eat from trees, octopuses hide in rocky dens, penguins and
// sea lions haul out on rocks, parrots and owls want a branch, snakes and
// tortoises need a heat lamp to warm up.
const ANIMALS = {
  lion:    { home: 'savanna', food: 'meat',   likes: 'rocks', cost: 40, s: 'lion', pl: 'lions', a: 'a lion' },
  zebra:   { home: 'savanna', food: 'plants', likes: 'water', cost: 25, s: 'zebra', pl: 'zebras', a: 'a zebra' },
  giraffe: { home: 'savanna', food: 'plants', likes: 'tree',  cost: 45, s: 'giraffe', pl: 'giraffes', a: 'a giraffe' },
  octopus: { home: 'pool',    food: 'fish',   likes: 'rocks', cost: 30, s: 'octopus', pl: 'octopuses', a: 'an octopus' },
  penguin: { home: 'pool',    food: 'fish',   likes: 'rocks', cost: 25, s: 'penguin', pl: 'penguins', a: 'a penguin' },
  sealion: { home: 'pool',    food: 'fish',   likes: 'rocks', cost: 35, s: 'sea lion', pl: 'sea lions', a: 'a sea lion' },
  parrot:  { home: 'aviary',  food: 'seeds',  likes: 'tree',  cost: 20, s: 'parrot', pl: 'parrots', a: 'a parrot' },
  owl:     { home: 'aviary',  food: 'meat',   likes: 'tree',  cost: 25, s: 'owl', pl: 'owls', a: 'an owl' },
  snake:   { home: 'reptile', food: 'meat',   likes: 'lamp',  cost: 20, s: 'snake', pl: 'snakes', a: 'a snake' },
  tortoise:{ home: 'reptile', food: 'plants', likes: 'lamp',  cost: 25, s: 'tortoise', pl: 'tortoises', a: 'a tortoise' },
  // never in the shop: baby alligators only come as a wrong delivery. Real
  // ones live in water, eat fish and bask in the warm (the heat lamp).
  gator:   { home: 'pool',    food: 'fish',   likes: 'lamp',  cost: 30, s: 'baby alligator', pl: 'baby alligators', a: 'a baby alligator', hidden: true },
};
const SPECIES = Object.keys(ANIMALS).filter(sp => !ANIMALS[sp].hidden);
const FOODS = ['meat', 'plants', 'fish', 'seeds'];
const EXTRAS = ['rocks', 'water', 'tree', 'lamp'];
const KINDS = {
  savanna: { w: 3, h: 3, cost: 50, pen: true },
  pool:    { w: 3, h: 3, cost: 60, pen: true },
  aviary:  { w: 3, h: 3, cost: 55, pen: true },
  reptile: { w: 3, h: 3, cost: 55, pen: true },
  snack:   { w: 2, h: 2, cost: 35, stand: true },
  gift:    { w: 2, h: 2, cost: 35, stand: true },
};
// Move (7 Dec, the testers wanted to rearrange without taking things down
// and losing the animals): it only changes where a thing stands, so its
// animals, orders, food, extras and staff all go with it, and it's free.
const TOOLS = ['path', 'savanna', 'pool', 'aviary', 'reptile', 'snack', 'gift', 'move', 'doze'];

// ---------- The map ----------
// 18 x 12 tiles. The bottom row is the road visitors come along; the gate is
// two path tiles above it in the middle, and the back room (where the staff
// keep the buttons) sits by the gate. A short path from the gate comes built.
const T = 16, W = 18, H = 12, LW = W * T, LH = H * T;
const ROAD = H - 1;
const GATE = [[8, 10], [9, 10]];
const BACK = { x: 4, y: 9, w: 2, h: 2 };
const isGate = (x, y) => GATE.some(([a, b]) => a === x && b === y);
const inBack = (x, y) => x >= BACK.x && x < BACK.x + BACK.w && y >= BACK.y && y < BACK.y + BACK.h;
const starterPath = () => { const p = Array(W * H).fill('0'); for (let y = 7; y <= 10; y++) { p[y * W + 8] = '1'; p[y * W + 9] = '1'; } return p.join(''); };

// ---------- Saves ----------
// Three save files (shared/files.js), the rule for every new game. A file is
// the zoo: money, the day, the paths, everything built, the animals and any
// orders. Sound and the help having opened once are the device's.
const KEY = 'zoo-doom';
const DEF = () => ({ letter: false, metGhost: false, day: 1, money: TUNE.start, rep: 0, best: 0, total: 0, gators: 0, path: starterPath(), things: [], animals: [], orders: [], uid: 1, mishaps: {} });
const DEV = { sound: true, seenHelp: false };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign(DEF(), DEV, store.settings());
let me = null;
function save() { store.save(me, S); }
const newId = () => S.uid++;

const tone = RDG.sound({ on: () => S.sound, type: 'square', vol: .045 });
const SFX = {
  place: () => { tone(520, .06); tone(780, .08, 'square', .06); },
  coin: () => { tone(990, .05, 'square', 0, .03); tone(1320, .08, 'square', .05, .03); },
  laugh: () => { [660, 760, 880].forEach((f, i) => tone(f, .05, 'square', i * .06, .03)); },
  grumble: () => tone(160, .18, 'sawtooth', 0, .03, 110),
  catch: () => { tone(880, .05); tone(1175, .07, 'square', .05); },
  oops: () => { tone(700, .14, 'sawtooth', 0, .05, 300); tone(700, .14, 'sawtooth', .16, .05, 300); },
  splash: () => tone(300, .12, 'triangle', 0, .05, 900),
  pfft: () => tone(110, .35, 'sawtooth', 0, .05, 55),
  end: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', i * .12)); },
  bad: () => { tone(330, .12); tone(262, .2, 'square', .12); },
  music: m => { const tunes = [[392, 523, 392, 523], [523, 659, 784, 659], [220, 220, 247, 220], [880, 784, 880, 988], [523, 784, 1047, 784], [1200, 300, 1200, 300]]; (tunes[m] || tunes[0]).forEach((f, i) => tone(f, .1, m === 2 ? 'sawtooth' : 'square', i * .12, .03)); },
};

// ---------- Pixel art ----------
const C = { k: '#1b1410', w: '#fbf8ef', y: '#e3a93c', Y: '#f2d06a', m: '#9a5a1e', n: '#8a5a2e', N: '#4e2d14', t: '#e8d2a0', o: '#f08a24', r: '#d0453a', R: '#8e2a22', p: '#b06ad0', P: '#7a3d96', b: '#3a6fd0', B: '#22407a', e: '#5aa83a', E: '#2f6b22', g: '#a4a9ae', G: '#62676d', s: '#f0c8a0', q: '#9be0f0', h: '#4a3020', c: '#e86a8a', d: '#2c3e6e', f: '#ff6a1a', F: '#ffd23a', i: '#8ed8ff', x: '#9ccf5a', u: '#c7a26a' };
const ART = {
  lion: ['.......mmm..', '......mmmmm.', 'y.....myykmm', '.y...mmyyyyk', '..yyyymyyym.', '..yyyyymmm..', '..yyyyyyy...', '..y.y..y.y..', '..y.y..y.y..'],
  zebra: ['........kk..', '.......kwwk.', '.......wwkww', '......kww.kk', '.kwkwkwkw...', 'k.wkwkwkw...', '..wkwkwkw...', '..w.k..w.k..', '..w.k..w.k..'],
  giraffe: ['......n.n.', '......yyy.', '......ykyy', '......yyy.', '......yn..', '......ny..', '......yn..', '..yynyyy..', '.ynyyynyy.', 'y.yynyyny.', '..y.y..y.y', '..y.y..y.y', '..n.n..n.n'],
  octopus: ['...pppp...', '..pppppp..', '.pwkppwkp.', '.pppppppp.', '..pPppPp..', '.p.p..p.p.', 'p..p..p..p', 'p.p....p.p', '.p......p.'],
  penguin: ['..kkk..', '.kkkkk.', '.kwkwko', '.kwwwk.', 'kkwwwkk', 'kkwwwkk', '.kwwwk.', '.kwwwk.', '..o.o..'],
  sealion: ['........nnn.', '.......nnknn', '.......nnnnk', '......nnn...', '..nnnnnnn...', '.nnnnnnnn...', 'nn..n....n..'],
  parrot: ['..rrr..', '.rrwkr.', '.rrrrYY', '.rrrrY.', '.yrrr..', '.byyr..', '.bbyr..', '..bb...', '..bbb..', '...b...'],
  owl: ['.n....n.', '.nnnnnn.', 'nwwnnwwn', 'nwknnkwn', '.nnoonn.', '.ntnntn.', '.nttttn.', '..nnnn..', '..o..o..'],
  snake: ['.........ee..', '........ekee.', '...eEe..eeeer', '..eEeEe.ee...', '.eE...eEe....', 'eE.....e.....'],
  tortoise: ['...EEEE....', '..EeEEeE...', '.EEeEEeEExx', '.EeEEEEeExk', '.xx....xx..', '.x......x..'],
  person: ['.hhh.', '.sss.', '.sks.', 'ccccc', 'scccs', '.ccc.', '.d.d.', '.d.d.'],
  baby: ['..hh...', '.sssss.', '.skskss', '.sssss.', '..www..', '.wwwww.', '.s...s.'],
  puppy: ['......nN.', '.....nnnn', 'N....nkn.', '.nnnnnnnk', '.nnnnnn..', '.n.n.n.n.'],
  meat: ['..rrr...', '.rrwrr..', 'rrrrrrr.', 'rrrrrrw.', '.rrrrww.', '...ww...'],
  plants: ['.....e..', '...eee..', '..eeEe..', '.eeEee..', '.eEee...', '.Eee....', 'E.......'],
  fish: ['.bbbb..b', 'bbbkbbbb', 'bbbbbbbb', '.bbbb..b'],
  seeds: ['..Y.n...', '.n...Y..', '...n..n.', '.Y..n...', '...Y..Y.'],
  rocks: ['...ggg....', '..gggGg...', '.ggggGGgg.', 'gggGGgggGg', 'GGGGGGGGGG'],
  water: ['..iiii..', '.iibbii.', 'ibbbbbbi', '.iibbii.'],
  tree: ['..eee...', '.eeEee..', 'eeeeEee.', '.eEeee..', '..eEe...', '...n....', '...n....'],
  lamp: ['...k...', '...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.FFFFF.', '..FFF..'],
  ice: ['.ccc..', 'cwccc.', 'ccccc.', '.yyy..', '.yny..', '..y...', '..y...'],
  teddy: ['n.....n', 'nnnnnnn', '.nknkn.', '.nntnn.', '..nnn..', '.nnnnn.', 'nnntnnn', '.nn.nn.'],
  bucket: ['..kkkk..', '.k....k.', 'kbbbbbbk', 'kqqqqqqk', '.kbbbbk.', '.kbbbbk.', '.kbbbbk.', '..kkkk..'],
  balloons: ['.rr..bb.', 'rrrrbbbb', 'rwrrbwbb', 'rrrrbbbb', '.rr..bb.', '..k..k..', '...kk...', '...k....', '..k.....', '...k....'],
  move: ['....k....', '...kYk...', '..kYYYk..', '.k..Y..k.', 'kYYYYYYYk', '.k..Y..k.', '..kYYYk..', '...kYk...', '....k....'],
  doze: ['...FFFF....', '...FqqF....', '.FFFFFFF..G', '.FFFFFFF.GG', '.FFFFFFFGGG', 'GGGGGGGG...', 'GkGkGkGG...', '.GGGGGG....'],
  pathIcon: ['tttttttt', 'tuttuttt', 'tttttutt', 'ttuttttt', 'tttttttu', 'tutttttt'],
  // Uncle Barnaby's ghost: a sheet with his safari hat and mustache
  uncle: ['..uuuu..', '.uuuuuu.', 'uuuuuuuu', '.wwwwww.', 'wwkwwkww', 'wwwggwww', 'wwggggww', 'wwwwwwww', 'wwwwwwww', 'w.ww.ww.'],
  gator: ['........kk..', 'E.E.E.Eeeeee', 'eeeeeeeeeeee', '.eeeeeeewwww', '..eeeeeeeee.', '..E.E..E.E..'],
  egg: ['.ww.', 'wwtw', 'wwww', '.tw.'],
  eggCrack: ['.wk.', 'wkkw', 'wwtw', '.tw.'],
  poop: ['...N....', '..NnN...', '.NnnnN..', '.NnmnN..', 'NnnnnnN.', 'NnmnnnnN', '.NNNNNN.'],
  doo: ['..kk..', '.tuut.', 'tuuuut', 'tueeut', 'tuuuut', '.tttt.'],
  cushion: ['..cccc...', '.cccccc..', 'ccwcccccc', 'cccccccRR', '.cccccc..', '..cccc...'],
  gull: ['......ww.', '.....wkwo', '.....www.', 'gg..wwww.', '.gggwwww.', '..wwwwww.', '....o.o..'],
  cloud: ['..gggg..', '.gwwwgg.', 'gwwwwwgg', 'gggggggg', '.i.i.i..', 'i.i.i...'],
  crate: ['nnnnnnnn', 'nNNNNNNn', 'nNnNNnNn', 'nNNnnNNn', 'nNNnnNNn', 'nNnNNnNn', 'nNNNNNNn', 'nnnnnnnn'],
};
// visitors come in a few colours each (the sprite cache goes by the colour
// object, so these are made once)
const SKIN = ['#f0c8a0', '#d9a07a', '#a8714a', '#7a4e2e'], HAIR = ['#4a3020', '#1b1410', '#d8b050', '#a04a20', '#8a8a8a'], SHIRT = ['#e86a8a', '#3a8fd0', '#f2c230', '#5aa83a', '#9a6ad0', '#f08a24', '#e8e0d0'];
const PALS = Array.from({ length: 12 }, (_, i) => ({ ...C, s: SKIN[i % 4], h: HAIR[(i * 3) % 5], c: SHIRT[(i * 5) % 7], d: ['#2c3e6e', '#4a4038', '#2f5a3a'][i % 3] }));
const SICK = { ...C, s: '#9ccf5a', h: '#4a3020', c: '#e8e0d0' };
const UNCLE = { ...C, h: '#e8e0d0', c: '#c7a26a', d: '#6b4a2a' };
const STAFF = { ...C, c: '#2f8a4a', h: '#f2c230', s: '#e8b890' };
const spr = (k, o = {}) => RDG.sprite(ART[k], o.colors || C, { flip: !!o.flip });
function picSrc(k, colors = C) {
  const s = spr(k, { colors }); const n = Math.max(s.width, s.height);
  const c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').drawImage(s, Math.floor((n - s.width) / 2), Math.floor((n - s.height) / 2));
  return c.toDataURL();
}
const ICON = { path: 'pathIcon', savanna: 'zebra', pool: 'sealion', aviary: 'parrot', reptile: 'snake', snack: 'ice', gift: 'teddy', move: 'move', doze: 'doze' };

// ---------- Map helpers ----------
const isPath = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (S.path[y * W + x] === '1' || isGate(x, y));
const setPath = (x, y, on) => { const a = S.path.split(''); a[y * W + x] = on ? '1' : '0'; S.path = a.join(''); };
const thingById = id => S.things.find(o => o.id === id);
const inThing = (o, x, y) => x >= o.x && x < o.x + KINDS[o.kind].w && y >= o.y && y < o.y + KINDS[o.kind].h;
const thingAt = (x, y) => S.things.find(o => inThing(o, x, y));
const walkable = (x, y) => x >= 0 && x < W && y >= 0 && y < H && (y === ROAD || isPath(x, y));
// skip: the thing being moved, which can land over where it stands now
const freeTile = (x, y, skip) => x >= 0 && x < W && y >= 0 && y < ROAD && !isGate(x, y) && !inBack(x, y) && (!thingAt(x, y) || thingAt(x, y) === skip) && !isPath(x, y);
function canPlace(kind, x, y, skip) {
  if (kind === 'path') return freeTile(x, y);
  const k = KINDS[kind];
  for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (!freeTile(x + i, y + j, skip)) return false;
  return true;
}
// the path tiles next to a thing, where visitors stand to look
function viewTiles(o) {
  const k = KINDS[o.kind], out = [];
  for (let j = -1; j <= k.h; j++) for (let i = -1; i <= k.w; i++) {
    const edge = (i === -1 || i === k.w) !== (j === -1 || j === k.h);
    if (edge && isPath(o.x + i, o.y + j)) out.push([o.x + i, o.y + j]);
  }
  return out;
}
// shortest walk along paths and the road (breadth first), as a list of tiles
function route(from, goals) {
  const key = (x, y) => y * W + x, want = new Set(goals.map(([x, y]) => key(x, y)));
  const prev = new Map([[key(...from), -1]]), q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    if (want.has(key(x, y))) {
      const out = []; let k = key(x, y);
      while (k !== -1) { out.unshift([k % W, Math.floor(k / W)]); k = prev.get(k); }
      return out;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, nk = key(nx, ny);
      if (walkable(nx, ny) && !prev.has(nk)) { prev.set(nk, key(x, y)); q.push([nx, ny]); }
    }
  }
  return null;
}
const reachable = o => { const v = viewTiles(o); return v.length && route(GATE[0], v); };
const animalsIn = o => S.animals.filter(a => a.home === o.id);
const ordersFor = o => S.orders.filter(r => r.home === o.id);
const exhibits = () => S.things.filter(o => KINDS[o.kind].pen);
const stands = () => S.things.filter(o => KINDS[o.kind].stand);

// How an animal feels: its home, its food and the thing it likes. On a heat
// wave an animal with no water or shade feels it, except the reptiles, who
// like it hot.
function cool(o) { return o.kind === 'pool' || o.extras.water || o.extras.tree; }
function mood(a) {
  const o = thingById(a.home); if (!o) return 0;
  const A = ANIMALS[a.sp];
  let m = (o.kind === A.home) + !!o.food[A.food] + !!o.extras[A.likes];
  if (D && D.heat === 'hot' && !cool(o) && A.home !== 'reptile' && !D.iced) m--;
  return clamp(m, 0, 3);
}
// what a sad animal is thinking about: the first thing it's missing
function wants(a) {
  const o = thingById(a.home), A = ANIMALS[a.sp];
  if (o.kind !== A.home) return 'home:' + A.home;
  if (!o.food[A.food]) return A.food;
  if (!o.extras[A.likes]) return A.likes;
  if (D && D.heat === 'hot' && !cool(o)) return 'water';
  return null;
}

// ---------- The screen ----------
// cx is let, not const: the picture book borrows the drawing code by
// pointing cx at its own canvas for a moment (`onBook`)
const cv = $('#cv');
let cx = cv.getContext('2d');
cv.width = LW; cv.height = LH; cx.imageSmoothingEnabled = false;
cv.setAttribute('aria-label', t('map'));
function resize() {
  const narrow = innerWidth < 704 || (innerHeight > innerWidth && innerWidth < 960);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const aw = narrow ? innerWidth - 16 : innerWidth - 15 * rem - 48;
  const ah = narrow ? innerHeight * .62 - 3.2 * rem : innerHeight - 4.6 * rem;
  let k = Math.max(.5, Math.min(aw / LW, ah / LH));
  if (k >= 2) k = Math.floor(k * 4) / 4;
  cv.style.width = Math.floor(LW * k) + 'px'; cv.style.height = Math.floor(LH * k) + 'px';
}
addEventListener('resize', resize);

// The ground is painted once and again whenever a path changes: grass, the
// road with its dashes, the fence along it, and the paths with darker edges
// where they meet the grass.
let ground = null, groundDirty = true;
const grass = (v) => RDG.tile('grass' + v, T, T, (set, fill, r) => {
  fill(0, 0, T, T, v ? '#78b84a' : '#7cbc4e');
  for (let i = 0; i < 9; i++) { const x = r() * 15 | 0, y = r() * 14 | 0; set(x, y, '#5e9a36'); set(x, y + 1, '#5e9a36'); }
  for (let i = 0; i < 4; i++) set(r() * 16 | 0, r() * 16 | 0, '#a8d870');
  if (r() < .3) { const x = 3 + r() * 9 | 0, y = 3 + r() * 9 | 0; set(x, y, '#f2f0e0'); set(x + 1, y, '#f2d06a'); }
});
const pathTile = RDG.tile('path', T, T, (set, fill, r) => { fill(0, 0, T, T, '#e2c98e'); for (let i = 0; i < 10; i++) set(r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#c9ad72' : '#f0dcae'); });
const roadTile = RDG.tile('road', T, T, (set, fill, r) => { fill(0, 0, T, T, '#5a5a60'); for (let i = 0; i < 8; i++) set(r() * 16 | 0, r() * 16 | 0, '#4c4c52'); fill(0, 0, T, 1, '#9a9690'); });
function paintGround() {
  ground = ground || document.createElement('canvas'); ground.width = LW; ground.height = LH;
  const g = ground.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T;
    if (y === ROAD) { g.drawImage(roadTile, X, Y); if (x % 2) { g.fillStyle = '#e8e0b0'; g.fillRect(X + 2, Y + 8, 10, 2); } continue; }
    g.drawImage(grass((x * 7 + y * 3) % 2), X, Y);
    if (isPath(x, y)) {
      g.drawImage(pathTile, X, Y);
      g.fillStyle = '#b39058';
      if (!isPath(x, y - 1)) g.fillRect(X, Y, T, 2);
      if (!isPath(x, y + 1) && y + 1 !== ROAD) g.fillRect(X, Y + T - 2, T, 2);
      if (!isPath(x - 1, y)) g.fillRect(X, Y, 2, T);
      if (!isPath(x + 1, y)) g.fillRect(X + T - 2, Y, 2, T);
    }
  }
  // the fence along the road, open at the gate
  for (let x = 0; x < W; x++) {
    if (isGate(x, 10)) continue;
    const Y = ROAD * T - 4;
    g.fillStyle = '#7a4a22'; g.fillRect(x * T, Y, T, 2); g.fillRect(x * T, Y + 3, T, 1);
    g.fillStyle = '#4e2d14'; g.fillRect(x * T + 2, Y - 2, 2, 6); g.fillRect(x * T + 10, Y - 2, 2, 6);
  }
  groundDirty = false;
}

// ---------- Game state ----------
let mode = 'title';       // title, build, day, end
let tool = null;          // the build tool picked
let moving = null;        // the thing Move has picked up
let D = null;             // the open day
const cur = { x: 8, y: 6, on: false };   // the keyboard cursor
let hover = null;         // where the mouse is, for the ghost
const RT = new Map();     // where each animal is in its exhibit (not saved)
let msgUntil = 0;

function say(text, face, ms = 2600) {
  $('#msgText').textContent = text;
  const img = $('#msgFace');
  if (face) { img.src = face; img.hidden = false; } else img.hidden = true;
  $('#msg').hidden = false; msgUntil = performance.now() + ms;
}

// ---------- Bar and panel ----------
function hud() {
  $('#dayPill').hidden = $('#moneyPill').hidden = mode === 'title';
  $('#helpBtn').hidden = mode === 'title';
  $('#dayPill').textContent = t('day', { d: S.day });
  $('#moneyPill').textContent = S.money < 0 ? t('moneyNeg', { m: -S.money }) : t('money', { m: S.money });
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
  $('#soundBtn').setAttribute('aria-label', t('soundBtn'));
  $('#helpBtn').setAttribute('aria-label', t('helpBtn'));
}
const toolCost = k => k === 'path' ? TUNE.path : k === 'doze' || k === 'move' ? 0 : KINDS[k].cost;
function buildPanel() {
  $('#panel').hidden = false;
  $('#tools').hidden = mode !== 'build'; $('#dayinfo').hidden = mode !== 'day';
  if (mode === 'build') {
    $('#tools').innerHTML = TOOLS.map((k, i) => `<button class="tool" type="button" data-tool="${k}" aria-pressed="${tool === k}" aria-keyshortcuts="${i + 1}"><img src="${picSrc(ICON[k])}" alt="">${t('tools.' + k)}<span class="cost">${!toolCost(k) ? '' : t('costEach', { c: toolCost(k) })}</span></button>`).join('');
    $('#acts').innerHTML = `<button class="btn go" type="button" id="openBtn">${t('open')}</button>`;
  } else if (mode === 'day') {
    $('#acts').innerHTML = '';
  } else $('#acts').innerHTML = '';
}
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (!b) return;
  setTool(tool === b.dataset.tool ? null : b.dataset.tool);
});
function setTool(k) {
  tool = k; moving = null;
  if (k === 'move') say(t('movePick'), picSrc(ICON.move), 2000);
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
}
$('#acts').addEventListener('click', e => { if (e.target.closest('#openBtn')) openGates(); });

// ---------- Building ----------
function place(x, y) {
  if (tool === 'doze') return doze(x, y);
  if (tool === 'move') return moveTap(x, y);
  const kind = tool, cost = toolCost(kind);
  if (kind !== 'path') { x -= Math.floor((KINDS[kind].w - 1) / 2); y -= Math.floor((KINDS[kind].h - 1) / 2); }
  if (!canPlace(kind, x, y)) { if (kind !== 'path' || !isPath(x, y)) say(t('cantHere')); return; }
  if (S.money < cost) { say(t('cantAfford')); SFX.bad(); return; }
  S.money -= cost;
  if (kind === 'path') { setPath(x, y, true); groundDirty = true; }
  else {
    const o = { id: newId(), kind, x, y };
    if (KINDS[kind].pen) { o.food = {}; o.extras = {}; o.sign = null; }
    else { o.staff = null; o.campfire = false; }
    S.things.push(o);
    if (!reachable(o)) say(t('needPath'));
  }
  SFX.place(); save(); hud();
}
// The first tap picks a thing up, the next puts it down centred where you
// tapped. Tapping another thing instead of a free spot picks that one up.
function moveTap(x, y) {
  const o = moving && thingById(moving), at = thingAt(x, y);
  if (!o) {
    if (!at) return say(t('movePick'));
    moving = at.id; SFX.place(); return say(t('moveDrop', { k: t('kinds.' + at.kind) }), null, 2000);
  }
  const k = KINDS[o.kind], nx = x - Math.floor((k.w - 1) / 2), ny = y - Math.floor((k.h - 1) / 2);
  if (!canPlace(o.kind, nx, ny, o)) {
    if (at && at !== o) { moving = at.id; SFX.place(); return say(t('moveDrop', { k: t('kinds.' + at.kind) }), null, 2000); }
    return say(t('cantHere'));
  }
  o.x = nx; o.y = ny; moving = null;
  SFX.place(); save();
  if (!reachable(o)) say(t('needPath'));
}
function doze(x, y) {
  if (isGate(x, y)) return say(t('gateStays'));
  const o = thingAt(x, y);
  if (o) {
    const back = Math.floor(KINDS[o.kind].cost / 2), who = animalsIn(o).length || ordersFor(o).length;
    openCard(`<h2 id="cardTitle">${t('takeDown')}</h2><p>${t('takeDownAsk', { k: t('kinds.' + o.kind), who: who ? t('takeDownWho') : '', c: back })}</p>
      <div class="row"><button class="btn" data-act="close">${t('cancel')}</button><button class="btn go" data-act="doze" data-id="${o.id}">${t('takeDown')}</button></div>`);
    return;
  }
  if (isPath(x, y)) { setPath(x, y, false); groundDirty = true; SFX.place(); save(); }
}
function dozeThing(id) {
  const o = thingById(id); if (!o) return;
  S.money += Math.floor(KINDS[o.kind].cost / 2);
  // an order still on the truck is paid back
  for (const r of ordersFor(o)) S.money += ANIMALS[r.sp].cost;
  S.orders = S.orders.filter(r => r.home !== id);
  S.animals = S.animals.filter(a => a.home !== id);
  S.things = S.things.filter(x => x !== o);
  save(); hud(); closeCard();
}

// Tapping something with no tool picked opens its card.
function tapBuild(x, y) {
  if (tool) return place(x, y);
  const o = thingAt(x, y);
  if (o) (KINDS[o.kind].pen ? exhibitCard : standCard)(o);
}

// ---------- Exhibit and stand cards ----------
function exhibitCard(o, keep) {
  const here = animalsIn(o), coming = ordersFor(o), room = TUNE.room - here.length - coming.length;
  const who = here.length ? `<div class="grid">${here.map(a => `<div class="pick"><img src="${picSrc(a.sp)}" alt="">${ANIMALS[a.sp].s}<span class="cost">${t('moods.' + mood(a))}</span></div>`).join('')}</div>` : `<p class="soft">${t('nobody')}</p>`;
  const truck = coming.length ? `<p>${t('onTruck')}</p><div class="who">${coming.map(r => `<img src="${picSrc(r.sp)}" alt="${ANIMALS[r.sp].s}">`).join('')}</div><div class="row"><button class="btn" data-act="unorder" data-id="${o.id}">${t('cancelOrder')}</button></div>` : '';
  const shop = SPECIES.map(sp => `<button class="pick" type="button" data-act="order" data-sp="${sp}" data-id="${o.id}"${room <= 0 || S.money < ANIMALS[sp].cost ? ' disabled' : ''}><img src="${picSrc(sp)}" alt="">${ANIMALS[sp].s}<span class="cost">${t('costEach', { c: ANIMALS[sp].cost })}</span></button>`).join('');
  const food = FOODS.map(f => `<button class="pick" type="button" data-act="food" data-f="${f}" data-id="${o.id}" aria-pressed="${!!o.food[f]}"><img src="${picSrc(f)}" alt="">${t('foods.' + f)}<span class="cost">${t('foodCost', { c: TUNE.food })}</span></button>`).join('');
  const stuff = EXTRAS.map(f => `<button class="pick" type="button" data-act="extra" data-f="${f}" data-id="${o.id}" aria-pressed="${!!o.extras[f]}"${!o.extras[f] && S.money < TUNE.extra ? ' disabled' : ''}><img src="${picSrc(f)}" alt="">${t('extras.' + f)}<span class="cost">${t('stuffCost', { c: TUNE.extra })}</span></button>`).join('');
  const sign = o.sign ? `<p>${t('signSays', { a: ANIMALS[o.sign].a })}</p><div class="row"><button class="btn" data-act="unsign" data-id="${o.id}">${t('takeSign')}</button></div>` : '';
  openCard(`<h2 id="cardTitle">${t('kinds.' + o.kind)}</h2>${sign}<h3>${t('inHere')}</h3>${who}${truck}
    <h3>${t('order')}</h3>${room <= 0 ? `<p class="soft">${t('full')}</p>` : ''}<div class="grid">${shop}</div>
    <h3>${t('food')}</h3><div class="grid">${food}</div>
    <h3>${t('stuff')}</h3><div class="grid">${stuff}</div>
    <div class="row"><button class="btn go" data-act="close">${t('close')}</button></div>`, 'button.pick', keep);
}
function standCard(o) {
  let body;
  const what = st => `<p class="soft">${t('quirks.' + quirk(st) + '.what', { c: QUIRK.snackyWage })}</p>`;
  if (o.staff) body = `<p>${t('runBy', { n: o.staff.name })}</p>${what(o.staff)}${o.campfire ? `<p>${t('campfireNow')}</p>` : ''}<div class="row"><button class="btn" data-act="fire" data-id="${o.id}">${t('letGo', { n: o.staff.name })}</button><button class="btn go" data-act="close">${t('close')}</button></div>`;
  else {
    if (!o.applicant || !o.applicant.q) o.applicant = newApplicant();
    const ap = o.applicant, q = quirk(ap);
    body = `<p>${t('nobodyWorks')}</p><p>${t('applicant', { n: ap.name, line: t('quirks.' + q + '.line') })}</p>${what(ap)}<div class="row"><button class="btn" data-act="close">${t('close')}</button><button class="btn" data-act="nextApp" data-id="${o.id}">${t('someoneElse')}</button><button class="btn go" data-act="hire" data-id="${o.id}">${t('hire', { n: ap.name, c: q === 'snacky' ? QUIRK.snackyWage : TUNE.wage })}</button></div>`;
  }
  openCard(`<h2 id="cardTitle">${t('kinds.' + o.kind)}</h2><img class="bigpic" src="${picSrc(o.staff ? 'person' : ICON[o.kind], o.staff ? STAFF : C)}" alt="">${body}`);
}

// ---------- Cards ----------
let cardBack = null;
// keep: the same card drawn again after a tap in it (an order, food), so it
// stays scrolled where it was and the button tapped keeps the focus
function openCard(html, focusSel, keep) {
  const card = $('#card'), top = card.scrollTop, was = keep && document.activeElement?.closest('#card') ? document.activeElement : null;
  const sel = was && ['act', 'sp', 'f', 'kind', 'k'].map(k => was.dataset[k] ? `[data-${k}="${was.dataset[k]}"]` : '').join('');
  card.innerHTML = html; $('#cover').hidden = false;
  if (keep) { card.scrollTop = top; const f = sel && card.querySelector('button' + sel); if (f && !f.disabled) f.focus({ preventScroll: true }); else card.focus?.(); return; }
  card.scrollTop = 0;
  const f = card.querySelector(focusSel || '.btn.go') || card.querySelector('button'); if (f) f.focus();
}
function closeCard() { $('#cover').hidden = true; cv.focus({ preventScroll: true }); if (cardBack) { const f = cardBack; cardBack = null; f(); } }
const cardOpen = () => !$('#cover').hidden;
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const a = b.dataset.act, o = b.dataset.id && thingById(+b.dataset.id);
  if (a === 'close') closeCard();
  else if (a === 'play') startBuild();
  else if (a === 'doze') dozeThing(+b.dataset.id);
  else if (a === 'order' && o) { const sp = b.dataset.sp; if (S.money >= ANIMALS[sp].cost) { S.money -= ANIMALS[sp].cost; S.orders.push({ sp, home: o.id }); SFX.coin(); save(); hud(); exhibitCard(o, true); } }
  else if (a === 'unorder' && o) { for (const r of ordersFor(o)) S.money += ANIMALS[r.sp].cost; S.orders = S.orders.filter(r => r.home !== o.id); save(); hud(); exhibitCard(o, true); }
  else if (a === 'food' && o) { o.food[b.dataset.f] = !o.food[b.dataset.f]; save(); exhibitCard(o, true); }
  else if (a === 'extra' && o) { const f = b.dataset.f; if (o.extras[f]) { o.extras[f] = false; S.money += TUNE.extra; } else if (S.money >= TUNE.extra) { S.money -= TUNE.extra; o.extras[f] = true; SFX.place(); } save(); hud(); exhibitCard(o, true); }
  else if (a === 'unsign' && o) { o.sign = null; save(); exhibitCard(o, true); }
  else if (a === 'hire' && o) { o.staff = { name: o.applicant.name, q: quirk(o.applicant) }; o.applicant = null; SFX.coin(); save(); standCard(o); }
  else if (a === 'nextApp' && o) { o.applicant = newApplicant(o.applicant); save(); standCard(o); }
  else if (a === 'fire' && o) { o.staff = null; o.campfire = false; save(); standCard(o); }
  else if (a === 'fix') applyFix(b.dataset.m, b.dataset.fix);
  else if (a === 'own') ownCard(b.dataset.m);
  else if (a === 'ownPick') { const c = $('#card [data-act="ownGo"]').dataset, pk = { who: c.who, what: c.what }; pk[b.dataset.kind] = b.dataset.k; ownCard(b.dataset.m, pk.who || null, pk.what || null); }
  else if (a === 'ownBack') openCard(D.mish[+b.dataset.m].html, '.fix');
  else if (a === 'ownGo') applyOwn(b.dataset.m, b.dataset.who, b.dataset.what);
  else if (a === 'next') nextMorning();
  else if (a === 'keys') startBuild();
  else if (a === 'book') openBook('welcome');
  else if (a === 'titleBook') openBook('title');
});

// ---------- Pick a file, title, help ----------
function fileSum(d) { return d.day ? t('fileSum', { d: d.day, b: d.best || 0 }) : t('fileNew'); }
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  Object.assign(S, DEF(), DEV, store.load(n));
  RT.clear(); groundDirty = true; D = null; tool = null;
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
function pickCard() {
  if (mode === 'day') return;   // a day can't be left halfway; Menu can
  mode = 'title'; hud(); $('#panel').hidden = true; toggleHelp(false);
  openCard(`<h2 id="cardTitle">${t('title')}</h2><img class="bigpic" src="${picSrc('octopus')}" alt=""><p>${t('intro')}</p><div class="row"><button class="btn" type="button" data-act="titleBook">${t('book.open')}</button></div><h3>${t('pickFile')}</h3><div id="who"></div>`);
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => { useFile(n, m); S.letter || S.day > 1 ? startBuild() : letterCard(); } });
  const f = $('#who button'); if (f) f.focus();
}
$('#whoBtn').addEventListener('click', pickCard);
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

function letterCard() {
  S.letter = true; save();
  openCard(`<h2 id="cardTitle">${t('uncle.title')}</h2><img class="bigpic" src="${picSrc('person', UNCLE)}" alt=""><div class="letter">${STR.uncle.lines.map(l => `<p>${l.replace('{m}', TUNE.start)}</p>`).join('')}</div><div class="row"><button class="btn go" type="button" data-act="keys">${t('uncle.go')}</button></div>`, '.go');
}
function startBuild() {
  closeCard(); mode = 'build'; D = null; setTool(null); hud(); buildPanel();
  if (!S.seenHelp) { S.seenHelp = true; save(); welcomeCard(); }
  resize();
}

// ---------- How to play: the picture book ----------
// Decided 6 Dec: How to play is a picture book (RDG.book in the kit), not the
// list of rules that used to open by itself the first time; the oldest kid
// tester had to ask how to make money and feed the animals. Each page is a
// little scene drawn with the game's own drawing code (`onBook` points cx at
// the book's canvas while it draws). The rules list stays behind the ? help.
const BW = 10, BH = 6, BROAD = 5;   // the book's scene, in tiles: road along the bottom
function onBook(g, f) { const keep = cx; cx = g; try { f(); } finally { cx = keep; } }
function bScene(paths, extra) {
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    if (y === BROAD) { cx.drawImage(roadTile, x * T, y * T); if (x % 2) { cx.fillStyle = '#e8e0b0'; cx.fillRect(x * T + 2, y * T + 8, 10, 2); } continue; }
    cx.drawImage(grass((x * 7 + y * 3) % 2), x * T, y * T);
  }
  for (const [x, y] of paths) cx.drawImage(pathTile, x * T, y * T);
  cx.fillStyle = '#4e2d14'; cx.fillRect(4 * T - 3, 4 * T + 6, 3, 10); cx.fillRect(5 * T, 4 * T + 6, 3, 10);
  if (extra) extra();
}
const BPATH = [[4, 4], [4, 3], [5, 3], [5, 2], [5, 1]];
const bPen = (food = {}, extras = {}) => ({ x: 6, y: 0, kind: 'savanna', food, extras });
function bPenDraw(o, now, sp, think) {
  drawExhibit(o, now);
  if (sp) { const s = spr(sp, { flip: Math.sin(now / 900) < 0 }); const px = o.x * T + 24 + Math.round(Math.sin(now / 900) * 8), py = o.y * T + 34; cx.drawImage(s, px - s.width / 2, py - s.height); if (think) drawThought(px, py - s.height - 2, think); }
  drawExhibitTop(o, now);
}
function bCoin(text, x, y, k) { bubble(x * T + 8, y * T - 2 - Math.min(1, k) * 4, text, 'wow'); }
const BOOK = [
  { key: 'build', loop: 5, draw(k, now) {
    const n = Math.min(BPATH.length, Math.floor(k / .45));
    bScene(BPATH.slice(0, n));
    if (k > 2.6) { const o = bPen(); drawExhibit(o, now); drawExhibitTop(o, now); }
    if (k < 2.6) { const [x, y] = BPATH[Math.min(n, BPATH.length - 1)]; cx.strokeStyle = '#fff'; cx.strokeRect(x * T + .5, y * T + .5, T - 1, T - 1); }
  } },
  { key: 'order', loop: 5, draw(k, now) {
    bScene(BPATH);
    bPenDraw(bPen(), now, k > 3 ? 'zebra' : null);
    const tx = k < 2.4 ? -2 + k / 2.4 * 6 : k < 3 ? 4 : 4 + (k - 3) * 5;
    const X = Math.round(tx * T), Y = BROAD * T + 1;
    cx.fillStyle = '#1b1410'; cx.fillRect(X - 1, Y - 1, 30, 13); cx.fillStyle = '#fbf8ef'; cx.fillRect(X, Y, 20, 10); cx.fillStyle = '#d0453a'; cx.fillRect(X + 20, Y + 3, 8, 7); cx.fillStyle = '#9be0f0'; cx.fillRect(X + 23, Y + 4, 4, 3);
    RDG.text(cx, 'ZOO', X + 4, Y + 2, '#2f8a4a');
    if (k < 3) cx.drawImage(spr('crate'), 7 * T + 4, 1 * T + 4);
  } },
  { key: 'feed', loop: 5.5, draw(k, now) {
    bScene(BPATH);
    const fed = k > 2.4;
    bPenDraw(bPen(fed ? { plants: true } : {}), now, 'zebra', fed ? null : 'plants');
    if (k > 2.4 && k < 3.4) bubble(7 * T + 8, 3 * T - 6, '$2', 'meh');
  } },
  { key: 'likes', loop: 5.5, draw(k, now) {
    bScene(BPATH);
    const happy = k > 2.4;
    bPenDraw(bPen({ plants: true }, happy ? { water: true } : {}), now, 'zebra', happy ? null : 'water');
    drawPerson(5, 2, PALS[2], 1, happy ? 'WOW' : null, 'wow');
  } },
  { key: 'money', loop: 6, draw(k, now) {
    const paths = [[4, 4], [4, 3], [3, 3], [2, 3]];
    bScene(paths);
    drawStand({ x: 1, y: 1, kind: 'snack', staff: true }, now);
    // a visitor walks up the road to the gate, pays, then goes to the stand
    let x, y;
    if (k < 1.8) { x = k / 1.8 * 4; y = BROAD; } else if (k < 2.6) { x = 4; y = BROAD - (k - 1.8) / .8; } else if (k < 3.4) { x = 4; y = 4 - (k - 2.6) / .8; } else { x = Math.max(2, 4 - (k - 3.4) / .6 * 2); y = 3; }
    drawPerson(x, y, PALS[5], x < 4 && k > 3.4 ? -1 : 1);
    if (k > 1.8 && k < 3) bCoin('$4', 4, 4, k - 1.8);
    if (k > 4.6) bCoin('$3', 2, 3, k - 4.6);
  } },
  { key: 'oops', loop: 6, draw(k, now) {
    bScene(BPATH);
    bPenDraw(bPen({ plants: true }, { water: true }), now, 'zebra');
    const gx = -1 + k / 6 * 12, s = spr('gator');
    cx.drawImage(s, Math.round(gx * T), BROAD * T + 13 - s.height + (Math.sin(now / 90) > 0 ? -1 : 0));
    drawPerson(4, 3, PALS[7], -1, gx > 1.5 && gx < 6 ? 'HA' : null, 'laugh');
    if (k > 3) { cx.globalAlpha = .6; cx.drawImage(spr('uncle'), 8 * T + Math.round(Math.sin(k * 3) * 4), Math.round((3.4 - (k - 3) * .6) * T)); cx.globalAlpha = 1; }
  } },
].map(p => ({ title: STR.book[p.key][0], text: STR.book[p.key][1], loop: p.loop, draw: (g, k, now) => onBook(g, () => p.draw(k, now)) }));
let bookFrom = 'help';
const book = RDG.book({ w: BW * T, h: BH * T, pages: BOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? pickCard() : closeCard() });
function openBook(from) { bookFrom = from; openCard('<div id="book"></div>'); book.show($('#book'), 0); }
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('book.welcomeT')}</h2><p>${t('book.welcome', { n: BOOK.length })}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="book">${t('book.open')}</button></div>`);
}

// ---------- The day ----------
// Opening the gates: the truck brings what was ordered, visitors start to
// come, and at a random moment something goes wrong (from day 3, two
// things). Cards stop the clock; tapping loose animals and puddles doesn't.
function openGates() {
  if (mode !== 'build') return;
  if (!exhibits().length && !stands().length) { say(t('noPaths')); }
  setTool(null); toggleHelp(false);
  mode = 'day';
  D = {
    t: 0, visitors: [], loose: [], puddles: [], fx: [], mish: [], queue: [],
    laughs: 0, wows: 0, grumbles: 0, count: 0, tickets: 0, snacks: 0, gifts: 0, bonus: [],
    price: TUNE.ticket, music: null, heat: null, iced: false, slide: false, pet: null, cream: false, nextSay: 4,
    truck: S.orders.length ? { x: -2, arrived: false } : null,
    spawnAt: [], lastMishap: null,
  };
  const n = Math.min(30, 5 + 3 * exhibits().filter(o => animalsIn(o).length || ordersFor(o).length).length + 2 * Math.round(S.rep) + Math.min(5, S.day));
  for (let i = 0; i < n; i++) D.spawnAt.push(1 + (TUNE.spawnUntil - 1) * i / n + rnd(0, 1.5));
  planGators();
  for (const o of stands()) if (o.staff && quirk(o.staff) === 'gator') D.gators.push({ where: 'stand', x: o.x + 1.4, y: o.y + 1.7, t: 0, seen: new Set(), face: -1, pet: true });
  planMishaps();
  hud(); buildPanel(); say(t('gatesOpen'));
}
// Which mishaps can happen today, and when. The wrong delivery comes with the
// truck, so on a day with orders it's likelier, and the first day with
// orders always gets it (the card's own example).
function planMishaps() {
  const ok = Object.keys(MISHAPS).filter(id => MISHAPS[id].ok());
  const pool = [];
  const matches = stands().some(o => o.staff && !o.campfire && quirk(o.staff) === 'matches');
  for (const id of ok) pool.push(...Array(id === 'wrong' && S.orders.length ? (S.mishaps.wrong ? 3 : 20) : id === 'pyro' && matches ? QUIRK.matchesOdds : 2).fill(id));
  const first = pick(pool.length ? pool : ['sick']);
  D.queue.push({ id: first, at: first === 'wrong' && D.truck ? 4 : rnd(10, 22) });
  if (S.day >= TUNE.secondFrom) {
    const rest = ok.filter(id => id !== first && id !== 'wrong');
    if (rest.length) D.queue.push({ id: pick(rest), at: rnd(38, 50) });
  }
}

function spawnVisitor(sick = false) {
  const left = Math.random() < .5, x = left ? 0 : W - 1;
  const v = { x, y: ROAD, path: route([x, ROAD], GATE) || [], targets: null, wait: 0, l: 0, w: 0, g: 0, said: [], pal: pick(PALS), sick, puke: rnd(2, 4), bubble: null, seen: new Set(), out: false, paid: false, face: 1 };
  D.visitors.push(v); D.count++;
  return v;
}
// at the gate a visitor pays (or doesn't), then picks what to see
function atGate(v) {
  if (v.paid) return;
  v.paid = true;
  if (D.price > 99) {
    react(v, 'grumble', 'say.pricey', { p: D.price }, 'NO');
    if (Math.random() < .7) { leave(v); return; }
  } else if (D.price === 0) react(v, 'laugh', 'say.freeTicket', {}, 'FREE');
  else { D.tickets += D.price; S.money += D.price; }
  const can = S.things.filter(o => (KINDS[o.kind].stand || animalsIn(o).length) && reachable(o));
  v.targets = shuffle(can.map(o => o.id)).slice(0, 6);
  if (!v.targets.length) { react(v, 'meh', 'say.nothing', {}, '?'); v.wait = 1.5; }
}
function leave(v) { v.targets = []; v.leaving = true; v.path = route([Math.round(v.x), Math.round(v.y)], [[Math.random() < .5 ? 0 : W - 1, ROAD]]) || []; }
function nextTarget(v) {
  while (v.targets.length) {
    const o = thingById(v.targets[0]);
    const p = o && route([Math.round(v.x), Math.round(v.y)], viewTiles(o));
    if (p) { v.path = p; return; }
    v.targets.shift();
  }
  leave(v);
}
// A visitor's reaction: a laugh, a wow, a grumble or nothing much, with a
// word over their head and a line for the end of the day.
const WORD = { laugh: 'HA', wow: 'WOW', grumble: 'HM', meh: '?' };
function react(v, kind, key, vars = {}, word) {
  if (kind === 'laugh') { v.l++; D.laughs++; SFX.laugh(); }
  else if (kind === 'wow') { v.w++; D.wows++; }
  else if (kind === 'grumble') { v.g++; D.grumbles++; SFX.grumble(); }
  const line = t(key, vars);
  v.said.push({ kind, line });
  v.bubble = { text: word || WORD[kind], until: D.t + 1.6, kind };
  if (D.t >= D.nextSay && kind !== 'meh') { D.nextSay = D.t + 4.5; say(line, picSrc('person', v.sick ? SICK : v.pal), 2200); }
}
function look(v, o) {
  const k = o.kind;
  if (KINDS[k].stand) {
    if (o.fire > 0) return react(v, 'grumble', 'say.fire', {}, 'HOT');
    if (k === 'gift' && D.pet) { const sp = D.pet.sp; react(v, 'laugh', 'say.pet', { s: ANIMALS[sp].s, pl: ANIMALS[sp].pl }, 'AWW'); D.wows++; v.w++; return; }
    if (!o.staff || (k === 'gift' && D.petDone)) return;
    if (k === 'snack' && gullsOut()) return react(v, 'grumble', 'say.gull', {}, 'HEY');
    const q = quirk(o.staff);
    if (q === 'sleepy' && napping(o)) return react(v, 'laugh', 'say.snore', {}, 'ZZZ');
    if (q === 'singer') react(v, 'laugh', 'say.sing', {}, '♪');
    if (q === 'juggler') react(v, 'wow', 'say.juggle', {}, 'WOW');
    if (q === 'chatty') { react(v, 'meh', 'say.chat', {}, 'BLAH'); v.wait = QUIRK.chatWait; }
    if (o.campfire && Math.random() < .5) react(v, 'laugh', 'say.camp', {}, 'YUM');
    if (Math.random() < (k === 'snack' ? TUNE.snackOdds : TUNE.giftOdds) + (QUIRK[q] || 0)) {
      if (q === 'generous' && Math.random() < QUIRK.free) return react(v, 'laugh', 'say.free', {}, 'FREE');
      const price = k === 'snack' ? (D.cream ? TUNE.iceCream : TUNE.snack) : TUNE.gift;
      S.money += price; D[k === 'snack' ? 'snacks' : 'gifts'] += price; SFX.coin();
      if (k === 'snack' && D.cream) v.cooled = true;
      v.bubble = { text: '$', until: D.t + 1.2 };
    }
    return;
  }
  const here = animalsIn(o).filter(a => !RT.get(a.id)?.out);
  if (!here.length) return react(v, 'meh', 'say.nothing', {}, '?');
  const best = here.reduce((m, a) => Math.max(m, mood(a)), 0), a = here[0], A = ANIMALS[a.sp];
  const odd = o.sign && here.some(x => x.sp !== o.sign || ANIMALS[x.sp].home !== o.kind);
  if (odd) react(v, 'laugh', 'say.sign', { s: ANIMALS[o.sign].s, pl: ANIMALS[o.sign].pl }, 'HA');
  if (best === 3) react(v, 'wow', 'say.wow', { pl: A.pl, a: A.a });
  else if (best <= 1 && !odd) react(v, 'grumble', 'say.sad', { s: A.s }, 'AW');
}

// ---------- Mishaps ----------
// Each one: ok() says if it can happen in this zoo, start() makes it happen
// and returns its card, and the fixes are buttons on that card. Every
// mishap has a fix that leans into it, and that one makes visitors laugh.
const someAnimals = () => S.animals.filter(a => thingById(a.home));
// Things on the paths you tap away share the puddle list, each with a kind
// (`k`): the sick visitor's puke (no kind, from before), poop, and whoopee
// cushions. A mishap's task names the kind it clears (`m.k`).
const pk = x => x.k || 'puke';
const pathCount = () => S.path.split('').filter(c => c === '1').length;
const piles = k => D.puddles.filter(p => pk(p) === k).length;
function scatter(k, n) {
  const tiles = shuffle([...Array(W * H).keys()].filter(i => S.path[i] === '1' && !D.puddles.some(p => p.y * W + p.x === i))).slice(0, n);
  for (const i of tiles) D.puddles.push({ x: i % W, y: Math.floor(i / W), seed: Math.random(), k });
}
const gullsOut = () => D.loose.some(l => l.why === 'gull' && (l.mode === 'wander' || l.mode === 'catch'));
const MISHAPS = {
  wrong: {
    ok: () => exhibits().length > 0,
    start(m) {
      // the order that went wrong (the dearest), or a surprise for any exhibit
      const r = [...(D.arrived || [])].sort((a, b) => ANIMALS[b.sp].cost - ANIMALS[a.sp].cost)[0];
      const o = r ? thingById(r.home) : pick(exhibits());
      const was = r ? r.sp : null;
      // baby alligators a third of the time (the testers' running gag), else
      // often octopuses (the card's own example)
      const roll = Math.random();
      let sp = roll < .33 && was !== 'gator' ? 'gator' : roll < .63 && was !== 'octopus' ? 'octopus' : pick(SPECIES.filter(s => s !== was));
      if (r) { const gone = S.animals.find(a => a.id === r.aid); if (gone) S.animals = S.animals.filter(a => a !== gone); }
      m.added = [];
      for (let i = 0; i < 5; i++) { const a = { id: newId(), sp, home: o.id, oops: true }; S.animals.push(a); m.added.push(a.id); }
      Object.assign(m, { o: o.id, sp, was, cost: r ? ANIMALS[r.sp].cost : 0 });
      const A = ANIMALS[sp], fixes = [];
      if (o.kind !== A.home) fixes.push({ id: 'change', label: t('wrong.change', { k: t('kinds.' + o.kind), h: t('kinds.' + A.home) }), why: t('wrong.changeWhy.' + A.home), cost: 30 });
      const signSp = was || SPECIES.find(s => s !== sp && ANIMALS[s].home === o.kind) || 'lion';
      m.signSp = signSp;
      fixes.push({ id: 'sign', label: t('wrong.sign', { a: ANIMALS[signSp].a }), why: t('wrong.signWhy'), cost: 5, lean: true });
      fixes.push({ id: 'back', label: t('wrong.back'), why: t('wrong.backWhy'), cost: 0 });
      return { title: t('wrong.title'), text: was ? t('wrong.text', { a: ANIMALS[was].a, pl: A.pl }) + ' ' + t('uncle.slip', { pl: A.pl }) : t('wrong.surprise', { pl: A.pl }), pic: sp, fixes };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'change') { o.kind = ANIMALS[m.sp].home; SFX.splash(); }
      if (f === 'sign') { o.sign = m.signSp; everyone('laugh', 'say.sign', { s: ANIMALS[m.signSp].s, pl: ANIMALS[m.signSp].pl }, 3); }
      if (f === 'back') { S.animals = S.animals.filter(a => !m.added.includes(a.id)); S.money += m.cost; }
    },
  },
  pyro: {
    ok: () => stands().some(o => o.staff && !o.campfire),
    start(m) {
      const can = stands().filter(o => o.staff && !o.campfire), hot = can.filter(o => quirk(o.staff) === 'matches');
      const o = pick(hot.length ? hot : can);
      o.fire = 4; m.o = o.id; m.newName = pick(STR.names.filter(n => n !== o.staff.name));
      const k = t('kinds.' + o.kind);
      return { title: t('pyro.title', { k }), text: t('pyro.text', { n: o.staff.name, k }), pic: 'person', picPal: STAFF, fixes: [
        { id: 'hose', label: t('pyro.hose'), why: t('pyro.hoseWhy'), cost: 0 },
        { id: 'camp', label: t('pyro.camp'), why: t('pyro.campWhy.' + o.kind), cost: 0, lean: true },
        { id: 'swap', label: t('pyro.swap'), why: t('pyro.swapWhy', { n: m.newName }), cost: 10 },
      ] };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'hose') m.task = 'hose';
      if (f === 'camp') { o.fire = 0; o.campfire = true; everyone('laugh', 'say.camp', {}, 2); }
      if (f === 'swap') { o.fire = 0; o.staff = { name: m.newName, q: pick(QUIRK.keys.filter(q => q !== 'matches')) }; }
    },
    task: m => m.task === 'hose' && (thingById(m.o)?.fire > 0) ? t('taskHose') : null,
  },
  plush: {
    ok: () => stands().some(o => o.kind === 'gift'),
    start(m) {
      const o = pick(stands().filter(o => o.kind === 'gift'));
      const sp = pick(['penguin', 'parrot', 'tortoise', 'snake', 'owl', 'octopus']);
      Object.assign(m, { o: o.id, sp });
      for (let i = 0; i < 4; i++) D.loose.push({ id: newId(), sp, x: o.x + .5 + Math.random(), y: o.y + .5 + Math.random(), why: 'plush', mode: 'wander', home: null, t: 99 });
      const A = ANIMALS[sp];
      return { title: t('plush.title'), text: t('plush.text', { pl: A.pl }), pic: sp, fixes: [
        { id: 'catch', label: t('plush.catch'), why: t('plush.catchWhy'), cost: 0 },
        { id: 'pet', label: t('plush.pet'), why: t('plush.petWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'catch') { m.task = 'catch'; D.loose.filter(l => l.why === 'plush').forEach(l => l.mode = 'catch'); }
      if (f === 'pet') { D.pet = { sp: m.sp, o: o.id }; D.petDone = true; D.loose.filter(l => l.why === 'plush').forEach(l => l.mode = 'pet'); everyone('laugh', 'say.pet', { s: ANIMALS[m.sp].s, pl: ANIMALS[m.sp].pl }, 2); }
    },
    task: m => m.task === 'catch' ? looseTask('plush') : null,
  },
  power: {
    ok: () => someAnimals().filter(a => !RT.get(a.id)?.out).length >= 2,
    start(m) {
      for (const a of someAnimals()) letOut(a, 'power', 99);
      return { title: t('power.title'), text: t('power.text'), pic: 'lion', fixes: [
        { id: 'catch', label: t('power.catch'), why: t('power.catchWhy'), cost: 0 },
        { id: 'parade', label: t('power.parade'), why: t('power.paradeWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'catch') { m.task = 'catch'; D.loose.filter(l => l.why === 'power').forEach(l => l.mode = 'catch'); }
      if (f === 'parade') { D.loose.filter(l => l.why === 'power').forEach(l => { l.mode = 'parade'; l.t = 20; }); const sp = D.loose.find(l => l.why === 'power')?.sp || 'lion'; everyone('laugh', 'say.parade', { pl: ANIMALS[sp].pl }, 2); }
    },
    task: m => m.task === 'catch' ? looseTask('power') : null,
  },
  sick: {
    ok: () => pathCount() >= 4,
    start(m) {
      const inside = D.visitors.filter(v => !v.out && v.paid && !v.leaving);
      const v = inside.length ? pick(inside) : spawnVisitor();
      v.sick = true; v.puke = 2; m.v = v;
      // "keeps" throwing up: there are already a few puddles on the paths
      const tiles = shuffle([...Array(W * H).keys()].filter(i => S.path[i] === '1')).slice(0, 3);
      for (const i of tiles) D.puddles.push({ x: i % W, y: Math.floor(i / W), seed: Math.random() });
      return { title: t('sick.title'), text: t('sick.text'), pic: 'person', picPal: SICK, fixes: [
        { id: 'mop', label: t('sick.mop'), why: t('sick.mopWhy'), cost: 0 },
        { id: 'slide', label: t('sick.slide'), why: t('sick.slideWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'mop') { m.v.sick = false; m.task = 'mop'; }
      if (f === 'slide') { D.slide = true; everyone('laugh', 'say.whee', {}, 1); }
    },
    task: m => m.task === 'mop' && piles('puke') ? t('taskMop', { n: piles('puke') }) : null,
  },
  baby: {
    ok: () => true,
    start(m) {
      m.who = Math.random() < .5 ? 'baby' : 'puppy'; m.on = 'all'; m.next = 0;
      D.baby = m; buttons(m, true);
      const w = t('baby.who.' + m.who);
      return { title: t('baby.title'), text: t('baby.text', { w }), pic: m.who, fixes: [
        { id: 'out', label: t('baby.out', { w: w.toLowerCase() }), why: t('baby.outWhy'), cost: 0 },
        { id: 'dj', label: t('baby.dj', { w: w.toLowerCase() }), why: t('baby.djWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      D.price = TUNE.ticket;
      const loose = D.loose.some(l => l.why === 'baby');
      if (f === 'out') { m.on = null; D.music = null; if (loose) m.task = 'catch'; D.loose.filter(l => l.why === 'baby').forEach(l => l.mode = 'catch'); }
      if (f === 'dj') { m.on = 'music'; m.next = D.t + 5; if (loose) m.task = 'catch'; D.loose.filter(l => l.why === 'baby').forEach(l => l.mode = 'catch'); }
    },
    tick(m) {
      if (!m.on || D.t < m.next) return;
      m.next = D.t + (m.on === 'music' ? 7 : 5);
      buttons(m, false);
    },
    task: m => m.task === 'catch' ? looseTask('baby') : null,
  },
  swap: {
    ok: () => exhibits().filter(o => animalsIn(o).length).length >= 2 && new Set(someAnimals().map(a => a.sp)).size >= 2,
    start(m) {
      const full = shuffle(exhibits().filter(o => animalsIn(o).length));
      const a = full[0], b = full.find(o => animalsIn(o).some(x => !animalsIn(a).some(y => y.sp === x.sp))) || full[1];
      const inA = animalsIn(a), inB = animalsIn(b);
      inA.forEach(x => { x.home = b.id; RT.delete(x.id); }); inB.forEach(x => { x.home = a.id; RT.delete(x.id); });
      Object.assign(m, { a: a.id, b: b.id, inA: inA.map(x => x.id), inB: inB.map(x => x.id) });
      const spA = inA[0].sp, spB = inB[0].sp;
      m.spA = spA; m.spB = spB;
      return { title: t('swap.title'), text: t('swap.text', { a: ANIMALS[spA].pl, b: ANIMALS[spB].pl }), pic: spA, fixes: [
        { id: 'back', label: t('swap.back'), why: t('swap.backWhy'), cost: 10 },
        { id: 'sign', label: t('swap.sign'), why: t('swap.signWhy', { a: ANIMALS[spA].pl, k: t('kinds.' + b.kind).toLowerCase() }), cost: 10, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'back') { for (const a of S.animals) { if (m.inA.includes(a.id)) a.home = m.a; if (m.inB.includes(a.id)) a.home = m.b; RT.delete(a.id); } }
      if (f === 'sign') { thingById(m.b).sign = m.spA; thingById(m.a).sign = m.spB; everyone('laugh', 'say.sign', { s: ANIMALS[m.spA].s, pl: ANIMALS[m.spA].pl }, 2); }
    },
  },
  heat: {
    ok: () => someAnimals().length > 0 && !D?.rain,
    start(m) {
      D.heat = 'hot';
      for (const v of D.visitors) if (!v.out) react(v, 'grumble', 'say.hot', {}, 'HOT');
      const fixes = [
        { id: 'ice', label: t('heat.ice'), why: t('heat.iceWhy'), cost: 20 },
        { id: 'sprinkler', label: t('heat.sprinkler'), why: t('heat.sprinklerWhy'), cost: 0, lean: true },
      ];
      if (stands().some(o => o.kind === 'snack' && o.staff)) fixes.push({ id: 'cream', label: t('heat.cream'), why: t('heat.creamWhy'), cost: 0 });
      return { title: t('heat.title'), text: t('heat.text'), pic: 'ice', fixes };
    },
    fix(m, f) {
      if (f === 'ice') { D.iced = true; D.heat = 'done'; }
      if (f === 'sprinkler') { D.heat = 'hot'; D.soaked = true; everyone('laugh', 'say.soaked', {}, 1); }
      if (f === 'cream') { D.cream = true; }
    },
  },
  // More mishaps (8 Dec, the testers wanted more). Each uses a piece the
  // others already have: things to tap on the paths, loose critters to tap,
  // or weather over the whole zoo.
  poop: {
    ok: () => someAnimals().length > 0 && pathCount() >= 4,
    start(m) {
      const sp = pick(someAnimals()).sp; m.k = 'poop';
      scatter('poop', 4);
      return { title: t('poop.title'), text: t('poop.text', { pl: ANIMALS[sp].pl }), pic: sp, fixes: [
        { id: 'scoop', label: t('poop.scoop'), why: t('poop.scoopWhy'), cost: 0 },
        { id: 'doo', label: t('poop.doo'), why: t('poop.dooWhy', { c: TUNE.doo }), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'scoop') m.task = 'mop';
      if (f === 'doo') { D.doo = true; const n = piles('poop'); S.money += n * TUNE.doo; SFX.coin(); everyone('laugh', 'say.doo', {}, 1); }
    },
    task: m => m.task === 'mop' && piles('poop') ? t('taskPoop', { n: piles('poop') }) : null,
  },
  whoopee: {
    ok: () => pathCount() >= 4,
    start(m) {
      m.k = 'cushion';
      scatter('cushion', 5);
      return { title: t('whoopee.title'), text: t('whoopee.text'), pic: 'cushion', fixes: [
        { id: 'pop', label: t('whoopee.pop'), why: t('whoopee.popWhy'), cost: 0 },
        { id: 'keep', label: t('whoopee.keep'), why: t('whoopee.keepWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'pop') m.task = 'mop';
      if (f === 'keep') { D.whoopee = true; everyone('laugh', 'say.pfft', {}, 1); }
    },
    task: m => m.task === 'mop' && piles('cushion') ? t('taskCushion', { n: piles('cushion') }) : null,
  },
  gull: {
    ok: () => stands().some(o => o.kind === 'snack' && o.staff),
    start(m) {
      const o = pick(stands().filter(o => o.kind === 'snack' && o.staff)); m.o = o.id;
      for (let i = 0; i < 4; i++) D.loose.push({ id: newId(), sp: 'gull', x: o.x + .5 + Math.random(), y: o.y + 2, why: 'gull', mode: 'wander', home: null, near: o.id, t: 99 });
      return { title: t('gull.title'), text: t('gull.text'), pic: 'gull', fixes: [
        { id: 'shoo', label: t('gull.shoo'), why: t('gull.shooWhy'), cost: 0 },
        { id: 'show', label: t('gull.show'), why: t('gull.showWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const gulls = D.loose.filter(l => l.why === 'gull');
      if (f === 'shoo') { m.task = 'catch'; gulls.forEach(l => l.mode = 'catch'); }
      if (f === 'show') { gulls.forEach(l => l.mode = 'pet'); everyone('laugh', 'say.gullShow', {}, 2); }
    },
    task: m => m.task === 'catch' ? looseTask('gull') : null,
  },
  rain: {
    ok: () => !D?.heat,
    start(m) {
      D.rain = 'storm';
      for (const v of D.visitors) if (!v.out && v.paid) { v.seen.add('rain'); react(v, 'grumble', 'say.rain', {}, 'WET'); }
      return { title: t('rain.title'), text: t('rain.text'), pic: 'cloud', fixes: [
        { id: 'brella', label: t('rain.brella'), why: t('rain.brellaWhy'), cost: 15 },
        { id: 'party', label: t('rain.party'), why: t('rain.partyWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'brella') D.rain = 'brella';
      if (f === 'party') { D.rain = 'party'; everyone('laugh', 'say.splash', {}, 1); }
    },
  },
};
// the baby or puppy pressing buttons: a gate, the music, the prices
function buttons(m, all) {
  const which = all ? ['gate', 'music', 'price'] : m.on === 'music' ? ['music'] : [pick(['gate', 'music', 'price'])];
  for (const b of which) {
    if (b === 'gate') { const a = pick(someAnimals().filter(x => !RT.get(x.id)?.out)); if (a) letOut(a, 'baby', 25); }
    if (b === 'music') {
      const i = Math.floor(Math.random() * STR.music.length); D.music = STR.music[i]; SFX.music(i);
      for (const v of D.visitors) if (!v.out && v.paid && Math.random() < .5) react(v, m.on === 'music' || i !== 2 ? 'laugh' : 'grumble', 'say.music', { m: D.music }, '♪');
    }
    if (b === 'price') D.price = Math.random() < .5 ? 999 : 0;
  }
}
// everyone in the zoo reacts at once (a lean-in fix), up to `max` times each a day
function everyone(kind, key, vars, max) {
  for (const v of D.visitors) if (!v.out && v.paid) { v.leanin = (v.leanin || 0) + 1; if (v.leanin <= max) react(v, kind, key, vars); }
  D.leanLaugh = { kind, key, vars, max, until: D.t + 25 };
}
function letOut(a, why, secs) {
  const o = thingById(a.home), r = RT.get(a.id) || animalHome(a);
  r.out = true;
  D.loose.push({ id: newId(), aid: a.id, sp: a.sp, x: o.x + 1.5, y: o.y + KINDS[o.kind].h + .2, why, mode: 'wander', home: o.id, t: secs });
}
function looseTask(why) { const n = D.loose.filter(l => l.why === why && (l.mode === 'catch' || l.mode === 'wander')).length; return n ? t('taskCatch', { n }) : null; }

function startMishap(id) {
  const m = { id, fixed: false };
  const card = MISHAPS[id].start(m);
  if (!card) return;
  m.fixes = card.fixes;
  D.mish.push(m); S.mishaps[id] = (S.mishaps[id] || 0) + 1;
  SFX.oops();
  const pic = `<img class="bigpic" src="${picSrc(card.pic, card.picPal || C)}" alt="">`;
  const fixes = card.fixes.map(f => `<button class="btn fix${f.lean ? ' go' : ''}" type="button" data-act="fix" data-m="${D.mish.length - 1}" data-fix="${f.id}"${S.money < f.cost ? ' disabled' : ''}><span>${f.label}<small>${f.why}</small></span><span>${f.cost ? t('costEach', { c: f.cost }) : ''}</span></button>`).join('');
  // Uncle Barnaby did it: the first time a file meets him he's named, after
  // that a short line, and his ghost drifts up off the map for a moment
  const boo = t(S.metGhost ? 'uncle.again' : 'uncle.first'); S.metGhost = true; save();
  const at = pick(exhibits()) || { x: GATE[0][0] - 1, y: ROAD - 3 };
  D.ghost = { x: at.x + 1, y: at.y + 1, t: 0 };
  const own = `<button class="btn fix" type="button" data-act="own" data-m="${D.mish.length - 1}"><span>${t('own.btn')}<small>${t('own.btnWhy')}</small></span><span></span></button>`;
  m.html = `<h2 id="cardTitle">${card.title}</h2>${pic}<p>${card.text}</p><p class="soft">${boo}</p><div class="fixes">${fixes}${own}</div>`;
  openCard(m.html, '.fix');
}

// ---------- Make your own fix ----------
// The testers wanted a fix of their own (8 Dec), and Randi picked building
// it from pieces over typing: a typed idea has no result behind it, and a
// piece does. Who does it, and with what; every pair works on every mishap.
// What decides which of the mishap's own fixes happens underneath: the mop
// does its tidy fix (the first that doesn't lean in), the party its lean-in
// fix, free snacks the tidy fix plus $10 of snacks and a laugh, and more
// alligators the tidy fix for free, with alligators. Who adds to it: a
// zookeeper finishes any tapping it leaves (6 s), the ghost gets a laugh
// from everyone, the alligators bring two, and the visitors do it for free
// and finish the tapping more slowly (12 s). "More alligators" was Randi's
// ask the same day. Numbers ours.
const OWN = {
  who: { keeper: ['person', STAFF], ghost: ['uncle', C], gators: ['gator', C], visitors: ['person', PALS[2]] },
  what: { clean: 'bucket', party: 'balloons', snacks: 'ice', gators: 'gator' },
  snacks: 10, keeper: 6, visitors: 12,
};
function ownBase(m, what) {
  const tidy = m.fixes.find(f => !f.lean) || m.fixes[0], lean = m.fixes.find(f => f.lean) || tidy;
  return what === 'party' ? lean : tidy;
}
function ownCost(m, who, what) {
  if (who === 'visitors' || what === 'gators') return what === 'snacks' ? OWN.snacks : 0;
  return ownBase(m, what).cost + (what === 'snacks' ? OWN.snacks : 0);
}
function ownCard(mi, who, what) {
  const m = D.mish[+mi];
  const row = (kind, items, on) => Object.entries(items).map(([k, art]) => {
    const [sp, pal] = Array.isArray(art) ? art : [art, C];
    return `<button class="pick piece" type="button" data-act="ownPick" data-m="${mi}" data-kind="${kind}" data-k="${k}" aria-pressed="${on === k}"><img src="${picSrc(sp, pal)}" alt="">${t('own.' + kind + 's.' + k)}</button>`;
  }).join('');
  const ready = who && what, cost = ready ? ownCost(m, who, what) : 0;
  const line = ready ? t('own.says.' + who + '.' + what) : t('own.pickBoth');
  openCard(`<h2 id="cardTitle">${t('own.title')}</h2>
    <h3>${t('own.who')}</h3><div class="grid pieces">${row('who', OWN.who, who)}</div>
    <h3>${t('own.what')}</h3><div class="grid pieces">${row('what', OWN.what, what)}</div>
    <p class="ownline" aria-live="polite">${line}</p>
    <div class="row"><button class="btn" type="button" data-act="ownBack" data-m="${mi}">${t('own.back')}</button>
    <button class="btn go" type="button" data-act="ownGo" data-m="${mi}" data-who="${who || ''}" data-what="${what || ''}"${!ready || S.money < cost ? ' disabled' : ''}>${t('own.go')}${cost ? ' · ' + t('costEach', { c: cost }) : ''}</button></div>`,
    'button.pick', !!(who || what));
}
function applyOwn(mi, who, what) {
  const m = D.mish[+mi], def = MISHAPS[m.id], cost = ownCost(m, who, what);
  if (S.money < cost) return;
  S.money -= cost; const base = ownBase(m, what);
  m.chose = 'own'; m.own = { who, what };
  def.fix(m, base.id);
  if (what === 'snacks') laughNow('own.yum', 'YUM');
  if (what === 'gators') { for (let i = 0; i < 3; i++) spawnGator(false); laughNow('own.gatorsCame', 'HA'); }
  if (who === 'gators') for (let i = 0; i < 2; i++) spawnGator(false);
  if (who === 'ghost') { D.ghost = { x: GATE[0][0], y: ROAD - 4, t: 0 }; laughNow('own.boo', 'BOO'); }
  if (who === 'keeper' || who === 'visitors') m.auto = D.t + OWN[who];
  closeCard(); hud();
  say(t('own.says.' + who + '.' + what), picSrc(...(OWN.who[who])), 3200);
}
// one laugh from everyone in the zoo now, on top of whatever the fix
// underneath does (everyone() would replace a lean-in fix's laugh for
// visitors who come later)
function laughNow(key, word) { for (const v of D.visitors) if (!v.out && v.paid) react(v, 'laugh', key, {}, word); }
// a zookeeper or the visitors finish the tapping a fix left (loose animals,
// puddles, a fire) for you
function autoFinish(m) {
  m.auto = null;
  if (m.task === 'catch') D.loose.filter(l => l.why === m.id && (l.mode === 'catch' || l.mode === 'wander')).forEach(l => { l.mode = 'home'; burst(l.x, l.y, '#fff'); });
  if (m.task === 'mop') { const k = pk(m); for (const q of D.puddles) if (pk(q) === k) burst(q.x + .5, q.y + .5, '#8ed8ff'); D.puddles = D.puddles.filter(q => pk(q) !== k); }
  if (m.task === 'hose') { const o = thingById(m.o); if (o) o.fire = 0; }
}
function applyFix(mi, f) {
  const m = D.mish[+mi], def = MISHAPS[m.id];
  const cost = m.fixes.find(x => x.id === f)?.cost || 0;
  if (S.money < cost) return;
  S.money -= cost; m.chose = f;
  def.fix(m, f);
  closeCard(); hud();
}

// ---------- Stepping the day ----------
function stepDay(dt) {
  D.t += dt;
  if (D.ghost && (D.ghost.t += dt) > 4) D.ghost = null;
  stepGators(dt);
  // the sleepy worker naps, wakes, and naps again
  D.nap = D.nap || {};
  for (const o of stands()) {
    if (!o.staff || quirk(o.staff) !== 'sleepy') continue;
    const n = D.nap[o.id] = D.nap[o.id] || { asleep: false, at: rnd(...QUIRK.napEvery) };
    if (D.t >= n.at) { n.asleep = !n.asleep; n.at = D.t + (n.asleep ? QUIRK.napFor : rnd(...QUIRK.napEvery)); }
  }
  // the delivery truck drives in along the road and drops off the orders
  if (D.truck && !D.truck.arrived) {
    D.truck.x += dt * 4;
    if (D.truck.x >= 6.5) {
      D.truck.arrived = true; D.arrived = [];
      for (const r of S.orders) { const a = { id: newId(), sp: r.sp, home: r.home }; S.animals.push(a); D.arrived.push({ ...r, aid: a.id }); }
      S.orders = []; say(t('truck'));
    }
  } else if (D.truck && D.truck.arrived && D.t > 6) D.truck.x += dt * 5;
  // what goes wrong
  for (const q of D.queue) if (!q.done && D.t >= q.at && (!D.truck || D.truck.arrived)) { q.done = true; if (MISHAPS[q.id].ok()) { startMishap(q.id); return; } }
  for (const m of D.mish) { MISHAPS[m.id].tick?.(m); if (m.auto && D.t >= m.auto) autoFinish(m); }
  // visitors
  while (D.spawnAt.length && D.t >= D.spawnAt[0]) { D.spawnAt.shift(); spawnVisitor(); }
  for (const v of D.visitors) if (!v.out) stepVisitor(v, dt);
  for (const l of D.loose) stepLoose(l, dt);
  D.loose = D.loose.filter(l => !l.gone);
  // a lean-in fix keeps working on visitors who come in later
  if (D.leanLaugh && D.t < D.leanLaugh.until) for (const v of D.visitors) if (!v.out && v.paid && !(v.leanin >= 1)) { v.leanin = 1; react(v, D.leanLaugh.kind, D.leanLaugh.key, D.leanLaugh.vars); }
  // the task line, and "Fixed!" once a task is done
  let task = null;
  for (const m of D.mish) { const s = MISHAPS[m.id].task?.(m); if (s) task = s; else if (m.task && !m.done) { m.done = true; say(t(m.task === 'catch' ? 'allCaught' : 'fixed')); SFX.catch(); } }
  $('#task').hidden = !task; if (task) $('#task').textContent = task;
  for (const f of D.fx) f.t -= dt;
  D.fx = D.fx.filter(f => f.t > 0);
  if (D.t >= TUNE.dayLen) endDay();
}
function stepVisitor(v, dt) {
  if (v.bubble && D.t > v.bubble.until) v.bubble = null;
  if (v.wait > 0) { v.wait -= dt; if (v.wait <= 0 && v.lookAt) { const o = thingById(v.lookAt); v.lookAt = null; if (o) look(v, o); v.targets.shift(); } return; }
  if (v.sick) {
    v.puke -= dt;
    if (v.puke <= 0) { v.puke = rnd(3.5, 5); const x = Math.round(v.x), y = Math.round(v.y); if (isPath(x, y) && !D.puddles.some(p => p.x === x && p.y === y)) D.puddles.push({ x, y, seed: Math.random() }); v.bubble = { text: 'BLEH', until: D.t + 1.2 }; tone(140, .25, 'sawtooth', 0, .03, 60); }
  }
  if (v.path.length) {
    const [tx, ty] = v.path[0], dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy), s = TUNE.walk * dt * (D.heat === 'hot' && !D.iced ? .8 : 1);
    if (dx) v.face = dx > 0 ? 1 : -1;
    if (d <= s) { v.x = tx; v.y = ty; v.path.shift(); onTile(v); }
    else { v.x += dx / d * s; v.y += dy / d * s; }
    return;
  }
  if (v.leaving) { v.out = true; return; }
  if (!v.paid) { if (GATE.some(([x, y]) => x === v.x && y === v.y)) atGate(v); else v.path = route([Math.round(v.x), Math.round(v.y)], GATE) || []; if (v.out || v.leaving || v.path.length || v.wait > 0) return; }
  if (!v.targets) return;
  // standing at the thing it walked to: look for a moment
  if (v.going) { v.lookAt = v.going; v.going = null; v.wait = TUNE.look; return; }
  if (!v.targets.length) return leave(v);
  nextTarget(v); if (v.targets.length) v.going = v.targets[0];
}
// things that happen just by walking past: puddles, loose animals, fire
function onTile(v) {
  if (!v.paid && GATE.some(([x, y]) => x === v.x && y === v.y)) atGate(v);
  const p = D.puddles.find(q => q.x === v.x && q.y === v.y);
  if (p && !v.seen.has('p' + p.x + ',' + p.y)) {
    v.seen.add('p' + p.x + ',' + p.y);
    if (p.k === 'cushion') { SFX.pfft(); D.whoopee ? react(v, 'laugh', 'say.pfft', {}, 'PFFT') : react(v, 'grumble', 'say.notMe', {}, 'PFFT'); }
    else if (p.k === 'poop') D.doo ? react(v, 'laugh', 'say.doo', {}, 'HA') : react(v, 'grumble', 'say.ew', {}, 'EW');
    else D.slide ? react(v, 'laugh', 'say.whee', {}, 'WHEE') : react(v, 'grumble', 'say.ew', {}, 'EW');
  }
  if (D.rain && !v.seen.has('rain') && v.paid) { v.seen.add('rain'); if (D.rain === 'storm') react(v, 'grumble', 'say.rain', {}, 'WET'); if (D.rain === 'party') react(v, 'laugh', 'say.splash', {}, 'SPLASH'); }
  for (const l of D.loose) {
    if (Math.hypot(l.x - v.x, l.y - v.y) > 1.5 || v.seen.has('l' + l.id) || l.mode === 'home' || l.mode === 'pet' || l.why === 'gull') continue;
    v.seen.add('l' + l.id);
    const A = ANIMALS[l.sp];
    if (l.mode === 'parade') react(v, 'laugh', 'say.parade', { pl: A.pl });
    else if (l.sp === 'lion') react(v, 'grumble', 'say.lion', {}, 'EEK');
    else react(v, 'laugh', 'say.loose', { a: A.a, A: A.a[0].toUpperCase() + A.a.slice(1) }, 'HA');
  }
  for (const o of stands()) if (o.fire > 0 && !v.seen.has('f' + o.id) && Math.abs(v.x - o.x - .5) < 2 && Math.abs(v.y - o.y - .5) < 2) { v.seen.add('f' + o.id); react(v, 'grumble', 'say.fire', {}, 'HOT'); }
  if (D.heat === 'hot' && !D.iced && !v.cooled && !v.seen.has('heat') && !D.soaked) { v.seen.add('heat'); react(v, 'grumble', 'say.hot', {}, 'HOT'); }
}
function stepLoose(l, dt) {
  if (l.mode === 'wander' || l.mode === 'catch' || l.mode === 'pet' || l.mode === 'parade') {
    if (l.mode === 'wander' || l.mode === 'parade') { l.t -= dt; if (l.t <= 0) l.mode = 'home'; }
    if (!l.to || Math.hypot(l.to[0] - l.x, l.to[1] - l.y) < .1) {
      // a new spot nearby: on the paths in a parade, by the gift stand at a
      // petting zoo, anywhere open otherwise
      const g = l.near ? thingById(l.near) : l.mode === 'pet' ? thingById(D.pet?.o) : null;
      for (let i = 0; i < 12; i++) {
        const cx0 = g ? g.x + .5 : l.x, cy0 = g ? g.y + 2.2 : l.y, r = g ? 1.4 : 2.5;
        const x = clamp(cx0 + rnd(-r, r), 0, W - 1), y = clamp(cy0 + rnd(-r, r), 0, ROAD - .6), X = Math.round(x), Y = Math.round(y);
        if (thingAt(X, Y) || inBack(X, Y)) continue;
        if (l.mode === 'parade' && !isPath(X, Y)) continue;
        l.to = l.mode === 'parade' ? [X, Y] : [x, y]; break;
      }
      if (!l.to) l.to = [l.x, l.y];
    }
    const sp = TUNE.loose * (l.mode === 'parade' ? .8 : 1);
    moveTo(l, l.to[0], l.to[1], sp * dt);
  } else if (l.mode === 'home') {
    if (l.why === 'gull') { l.y -= 4 * dt; l.x += 2 * dt; if (l.y < -1) l.gone = true; return; }
    const o = l.home ? thingById(l.home) : null;
    if (!o) { // a gift stand critter with no exhibit to go to goes back to the shelf
      const g = thingById(D.plushFrom) || stands().find(s => s.kind === 'gift');
      if (!g || moveTo(l, g.x + .5, g.y + .5, 3 * dt)) l.gone = true;
      return;
    }
    if (moveTo(l, o.x + 1, o.y + 1, 3 * dt)) {
      l.gone = true;
      if (l.aid) { const r = RT.get(l.aid); if (r) r.out = false; }
      else if (l.why === 'plush') { S.animals.push({ id: newId(), sp: l.sp, home: o.id, oops: true }); }
    }
  }
}
function moveTo(l, x, y, s) {
  const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy);
  if (dx) l.face = dx > 0 ? 1 : -1;
  if (d <= s) { l.x = x; l.y = y; l.to = null; return true; }
  l.x += dx / d * s; l.y += dy / d * s; return false;
}
// a gift stand critter's new home: an exhibit it suits with room, else none
function plushHome(sp) { return exhibits().find(o => o.kind === ANIMALS[sp].home && animalsIn(o).length < 8); }

// ---------- Tapping during the day ----------
function tapDay(fx, fy) {
  if (tapGator(fx, fy)) return;
  // a loose animal: home it goes (a gift stand critter, to an exhibit that suits it)
  let best = null, bd = 1.1;
  for (const l of D.loose) { if (l.mode !== 'catch' && l.mode !== 'wander') continue; const d = Math.hypot(l.x + .1 - fx, l.y - fy); if (d < bd) { bd = d; best = l; } }
  if (best) {
    if (best.why === 'plush') { const h = plushHome(best.sp); best.home = h ? h.id : null; D.plushFrom = D.mish.find(m => m.id === 'plush')?.o; }
    best.mode = 'home'; SFX.catch(); burst(best.x, best.y, '#fff'); return;
  }
  const x = Math.floor(fx), y = Math.floor(fy);
  const p = D.puddles.findIndex(q => q.x === x && q.y === y);
  if (p >= 0 && D.mish.some(m => m.task === 'mop' && pk(m) === pk(D.puddles[p]))) { const q = D.puddles.splice(p, 1)[0]; q.k === 'cushion' ? SFX.pfft() : SFX.splash(); burst(x + .5, y + .5, q.k === 'cushion' ? '#e86a8a' : '#8ed8ff'); return; }
  const o = thingAt(x, y);
  if (o && napping(o)) { const n = D.nap[o.id]; n.asleep = false; n.at = D.t + rnd(...QUIRK.napEvery); SFX.catch(); say(t('woke', { n: o.staff.name }), picSrc('person', STAFF)); return; }
  if (o && o.fire > 0 && D.mish.some(m => m.task === 'hose' && m.o === o.id)) { o.fire--; SFX.splash(); burst(x + .5, y + .5, '#8ed8ff'); }
}
function burst(x, y, col) { for (let i = 0; i < 6; i++) D.fx.push({ x, y, vx: rnd(-2, 2), vy: rnd(-2.5, -.5), t: .5, col }); }

// ---------- Alligators ----------
// The oldest kid tester's running gag: alligators nobody ordered keep turning
// up. Each day two or three do (`planGators`), somewhere random: crossing the
// road, sitting in an exhibit, behind a stand's counter, taking tickets at the
// gate, riding on the delivery truck, or hatching out of an egg in a food
// bowl ("eggs for food? nope"). Visitors nearby laugh; tapping one waves it
// off ("See you later, alligator!") and counts it. They aren't animals of the
// zoo, so they don't eat, feel or count as anybody's. Numbers ours.
const GATOR = { life: 9, near: 2.5, odds: .6, hatch: 3 };
function planGators() {
  D.gators = []; D.gatorPlan = []; D.gatorTaps = 0;
  const n = 2 + (S.day >= 3 ? 1 : 0) + (Math.random() < .3 ? 1 : 0);
  for (let i = 0; i < n; i++) D.gatorPlan.push(rnd(8, 66));
  D.gatorPlan.sort((a, b) => a - b);
  if (D.truck && Math.random() < .4) D.gatorPlan.unshift(-1);   // -1: on the truck
}
function spawnGator(onTruck) {
  if (onTruck) return D.gators.push({ where: 'truck', x: 0, y: ROAD - .4, t: 0, seen: new Set(), face: 1 });
  const fed = exhibits().filter(o => FOODS.some(f => o.food[f]));
  const opts = ['road', 'gate'];
  if (exhibits().length) opts.push('exhibit');
  if (stands().length) opts.push('stand');
  if (fed.length) opts.push('egg', 'egg');
  const where = pick(opts);
  const g = { where, t: 0, seen: new Set(), face: Math.random() < .5 ? 1 : -1 };
  if (where === 'road') { g.face = Math.random() < .5 ? 1 : -1; g.x = g.face > 0 ? -1 : W; g.y = ROAD; }
  else if (where === 'gate') { g.x = GATE[1][0] + 1; g.y = GATE[1][1]; g.face = -1; }
  else if (where === 'exhibit') { const o = pick(exhibits()); g.x = o.x + rnd(.6, 1.6); g.y = o.y + rnd(1, 2); }
  else if (where === 'stand') { const o = pick(stands()); g.x = o.x + .6; g.y = o.y + .8; }
  else { const o = pick(fed); g.x = o.x + 1.3; g.y = o.y + 2.5; g.egg = true; }
  D.gators.push(g);
}
function gatorUp(g) { return !g.egg || g.t >= GATOR.hatch; }
function stepGators(dt) {
  while (D.gatorPlan.length && D.t >= D.gatorPlan[0]) spawnGator(D.gatorPlan.shift() < 0);
  for (const g of D.gators) {
    g.t += dt;
    if (g.where === 'truck') {
      if (!D.truck) { g.gone = true; continue; }
      g.x = D.truck.x + .4;
      if (D.truck.x > W + 1) g.gone = true;
    } else if (g.where === 'road') {
      g.x += g.face * dt * 2.4;
      if (g.x < -2 || g.x > W + 1) g.gone = true;
    } else if (!g.pet && g.t > GATOR.life + (g.egg ? GATOR.hatch : 0)) { burst(g.x, g.y, '#5aa83a'); g.gone = true; }
    if (g.egg && !g.hatched && g.t >= GATOR.hatch) { g.hatched = true; SFX.catch(); burst(g.x, g.y, '#fbf8ef'); }
    if (!gatorUp(g)) continue;
    for (const v of D.visitors) {
      if (v.out || !v.paid || g.seen.has(v) || Math.hypot(v.x - g.x, v.y - g.y) > GATOR.near) continue;
      g.seen.add(v);
      if (Math.random() < GATOR.odds) react(v, 'laugh', 'say.gator.' + g.where, {}, 'HA');
    }
  }
  D.gators = D.gators.filter(g => !g.gone);
}
function tapGator(fx, fy) {
  let best = null, bd = 1.2;
  for (const g of D.gators) { if (!gatorUp(g)) continue; const d = Math.hypot(g.x - fx, g.y - .2 - fy); if (d < bd) { bd = d; best = g; } }
  if (!best) return false;
  best.gone = true; D.gators = D.gators.filter(g => g !== best);
  D.gatorTaps++; S.gators = (S.gators || 0) + 1;
  SFX.splash(); burst(best.x, best.y, '#5aa83a');
  say(S.metGhost && Math.random() < .3 ? t('gator.uncle') : t('gator.tap'), picSrc('gator'));
  return true;
}
function drawGators(now) {
  for (const g of D.gators) {
    if (!gatorUp(g)) {
      // the egg wobbles, then cracks just before it hatches
      const s = spr(g.t > GATOR.hatch - 1 ? 'eggCrack' : 'egg'), wob = Math.sin(now / 60) > 0 && g.t > 1 ? 1 : 0;
      cx.drawImage(s, Math.round(g.x * T + 6 + wob), Math.round(g.y * T + 9 - s.height));
      continue;
    }
    const s = spr('gator', { flip: g.face < 0 }), bob = g.where === 'road' && Math.sin(now / 90) > 0 ? -1 : 0;
    cx.drawImage(s, Math.round(g.x * T + 8 - s.width / 2), Math.round(g.y * T + 13 - s.height + bob));
  }
}

// ---------- The end of the day ----------
function endDay() {
  mode = 'end';
  // anyone still loose goes home; gift stand critters move in if there's room
  for (const l of D.loose) {
    if (l.aid) { const r = RT.get(l.aid); if (r) r.out = false; }
    else if (l.why === 'plush') { const h = plushHome(l.sp); if (h) S.animals.push({ id: newId(), sp: l.sp, home: h.id, oops: true }); }
  }
  D.loose = []; D.puddles = [];
  for (const o of stands()) o.fire = 0;
  D.heat = null;
  const vs = D.visitors;
  // A visitor's stars. A laugh counts twice what a wow does, so a tidy zoo
  // with happy animals tops out at four stars and the fifth is for a mess
  // that worked (the card: you score for making the mess work).
  const stars = v => { const s = 2 * v.l + v.w - v.g; return s >= 6 ? 5 : s >= 4 ? 4 : s >= 2 ? 3 : s >= 0 ? 2 : 1; };
  const avg = vs.length ? vs.reduce((n, v) => n + stars(v), 0) / vs.length : 1;
  const st = clamp(Math.round(avg), 1, 5);
  // made it work: each mishap animal that's happy in its new home
  const happy = S.animals.filter(a => a.oops && mood(a) === 3);
  let bonus = 0, bonusLine = '';
  if (happy.length) {
    bonus = happy.length * TUNE.bonus;
    const sp = happy[0].sp;
    bonusLine = t('bonus', { a: ANIMALS[sp].pl[0].toUpperCase() + ANIMALS[sp].pl.slice(1), n: bonus });
    happy.forEach(a => { a.oops = false; });
  }
  const score = Math.max(0, D.laughs * 20 + D.wows * 10 - D.grumbles * 5 + bonus);
  // wages and food come out at closing
  const wages = stands().reduce((n, o) => n + wage(o), 0);
  const food = exhibits().reduce((n, o) => n + (animalsIn(o).length ? FOODS.filter(f => o.food[f]).length * TUNE.food : 0), 0);
  S.money -= wages + food;
  const newBest = score > S.best;
  S.best = Math.max(S.best, score); S.total += score; S.rep = st;
  // three things visitors said: the happiest visitor, a laugh and a grumble
  const sorted = [...vs].sort((a, b) => stars(b) - stars(a));
  const quotes = [];
  if (sorted[0] && stars(sorted[0]) === 5) quotes.push(t('say.best'));
  for (const kind of ['laugh', 'grumble', 'wow', 'laugh', 'meh']) {
    const lines = vs.flatMap(v => v.said.filter(s => s.kind === kind).map(s => s.line)).filter(l => !quotes.includes(l));
    if (lines.length) quotes.push(pick(lines));
    if (quotes.length >= 3) break;
  }
  S.day++; save(); hud(); SFX.end();
  $('#task').hidden = true;
  openCard(`<h2 id="cardTitle">${t('dayOver', { d: S.day - 1 })}</h2>
    <p class="stars" role="img" aria-label="${t('starsLabel', { n: st })}">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</p>
    <p>${t('visitors', { n: vs.length })}</p>
    <ul class="quotes">${quotes.map(q => `<li>“${SaveFiles.esc(q)}”</li>`).join('')}</ul>
    <p class="score">${t('laughsWows', { l: D.laughs, w: D.wows, g: D.grumbles })}</p>
    ${bonusLine ? `<p><b>${bonusLine}</b></p>` : ''}
    ${D.gatorTaps ? `<p>${t('gator.spotted', { n: D.gatorTaps, all: S.gators })}</p>` : ''}
    <p>${t('made', { t: D.tickets, s: D.snacks, g: D.gifts })}</p><p>${t('spent', { w: wages, f: food })}</p>
    <p class="score">${t('dayScore', { n: score })}${newBest ? ' · ' + t('newBest') : ' · ' + t('bestScore', { n: S.best })}</p>
    <div class="row"><button class="btn go" data-act="next">${t('nextMorning')}</button></div>`);
}
function nextMorning() { D = null; RT.forEach(r => { r.out = false; }); startBuild(); }

// ---------- Drawing ----------
// where each animal stands in its exhibit, wandering a little
function animalHome(a) {
  let r = RT.get(a.id);
  if (!r) { r = { px: rnd(10, 38), py: rnd(14, 40), tx: 0, ty: 0, face: Math.random() < .5 ? 1 : -1, next: 0, think: rnd(1, 6), out: false }; RT.set(a.id, r); }
  return r;
}
const KIND_FLOOR = {
  savanna: (g, X, Y, n) => { g.fillStyle = '#d8c06a'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#b89a48'; for (let i = 0; i < 14; i++) g.fillRect(X + (i * 37 % 44) + 2, Y + (i * 23 % 42) + 3, 2, 1); g.fillStyle = '#9aa040'; for (let i = 0; i < 6; i++) g.fillRect(X + (i * 29 % 40) + 4, Y + (i * 17 % 38) + 6, 1, 3); },
  pool: (g, X, Y, n) => { g.fillStyle = '#9a9690'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#3a8fd0'; g.fillRect(X + 3, Y + 3, 42, 42); g.fillStyle = '#5aaee8'; for (let i = 0; i < 5; i++) { const o = (n / 300 + i * 9) % 38; g.fillRect(X + 5 + (i * 13) % 32, Y + 5 + o, 6, 1); } },
  aviary: (g, X, Y) => { g.fillStyle = '#6aa84a'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#4e8a36'; for (let i = 0; i < 12; i++) g.fillRect(X + (i * 31 % 44) + 2, Y + (i * 19 % 42) + 3, 2, 2); },
  reptile: (g, X, Y) => { g.fillStyle = '#7a6a50'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#d8b878'; g.fillRect(X + 3, Y + 6, 42, 39); g.fillStyle = '#c49c58'; for (let i = 0; i < 10; i++) g.fillRect(X + 4 + (i * 31 % 38), Y + 8 + (i * 17 % 34), 3, 1); g.fillStyle = '#a04a20'; g.fillRect(X, Y, 48, 6); },
};
function drawExhibit(o, now) {
  const X = o.x * T, Y = o.y * T, g = cx;
  KIND_FLOOR[o.kind](g, X, Y, now);
  const e = o.extras;
  if (e.water && o.kind !== 'pool') { g.fillStyle = '#3a8fd0'; g.beginPath(); g.ellipse(X + 34, Y + 36, 9, 5, 0, 0, 7); g.fill(); g.fillStyle = '#8ed8ff'; g.fillRect(X + 30, Y + 34, 5, 1); }
  if (e.rocks) g.drawImage(spr('rocks'), X + 3, Y + 37);
  if (e.lamp) { g.globalAlpha = .25 + .08 * Math.sin(now / 300); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(X + 9, Y + 14, 10, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(spr('lamp'), X + 4, Y + 7); }
  if (e.tree) g.drawImage(spr('tree'), X + 36, Y + 2);
  // food bowls along the bottom edge
  FOODS.filter(f => o.food[f]).forEach((f, i) => { g.fillStyle = '#6a6a70'; g.fillRect(X + 16 + i * 7, Y + 42, 6, 3); g.drawImage(spr(f), 0, 0, spr(f).width, spr(f).height, X + 16 + i * 7, Y + 38, 6, 5); });
}
function drawExhibitTop(o, now) {
  const X = o.x * T, Y = o.y * T, g = cx;
  if (o.kind === 'savanna') { g.fillStyle = '#7a4a22'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); g.fillStyle = '#4e2d14'; for (let i = 0; i < 48; i += 8) { g.fillRect(X + i, Y, 2, 3); g.fillRect(X + i, Y + 45, 2, 3); g.fillRect(X, Y + i, 3, 2); g.fillRect(X + 45, Y + i, 3, 2); } }
  if (o.kind === 'aviary') { g.fillStyle = 'rgba(30,30,30,.35)'; for (let i = 0; i < 48; i += 6) { g.fillRect(X + i, Y, 1, 48); g.fillRect(X, Y + i, 48, 1); } g.fillStyle = '#62676d'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); }
  if (o.kind === 'reptile') { g.fillStyle = 'rgba(190,240,255,.35)'; g.fillRect(X + 3, Y + 6, 42, 3); g.fillStyle = '#9be0f0'; g.fillRect(X + 2, Y + 6, 1, 40); g.fillRect(X + 45, Y + 6, 1, 40); g.fillRect(X + 2, Y + 45, 44, 1); RDG.text(g, 'REPTILES', X + 9, Y + 1, '#f2d06a'); }
  if (o.sign) { g.fillStyle = '#4e2d14'; g.fillRect(X + 22, Y - 4, 2, 8); g.fillStyle = '#e8d2a0'; g.fillRect(X + 12, Y - 12, 22, 10); g.strokeStyle = '#4e2d14'; g.strokeRect(X + 12.5, Y - 11.5, 21, 9); const s = spr(o.sign); g.drawImage(s, 0, 0, s.width, s.height, X + 17, Y - 11, 12, 8); }
  if (mode === 'build' && ordersFor(o).length) { g.drawImage(spr('crate'), X + 20, Y + 20); RDG.text(g, String(ordersFor(o).length), X + 23, Y + 31, '#fff'); }
}
function drawAnimals(o, now, dt) {
  const kX = o.x * T, kY = o.y * T;
  for (const a of animalsIn(o)) {
    const r = animalHome(a); if (r.out) continue;
    if (mode === 'day' || mode === 'build') {
      if (now > r.next) { r.tx = rnd(8, 40); r.ty = rnd(14, 40); r.next = now + rnd(1500, 4000); }
      const dx = r.tx - r.px, dy = r.ty - r.py, d = Math.hypot(dx, dy), s = 10 * dt;
      if (d > s) { r.px += dx / d * s; r.py += dy / d * s; if (Math.abs(dx) > .5) r.face = dx > 0 ? 1 : -1; }
    }
    const s = spr(a.sp, { flip: r.face < 0 });
    const bob = a.sp === 'octopus' || o.kind === 'pool' ? Math.round(Math.sin(now / 400 + a.id) * 1) : 0;
    cx.drawImage(s, Math.round(kX + r.px - s.width / 2), Math.round(kY + r.py - s.height + bob));
    // a sad animal thinks about what it's missing, now and then
    const m = mood(a);
    if (m < 3 && ((now / 1000 + r.think) % 6) < 2.2) drawThought(kX + r.px, kY + r.py - s.height - 2, wants(a));
  }
}
const SWATCH = { savanna: '#d8c06a', pool: '#3a8fd0', aviary: '#6aa84a', reptile: '#d8b878' };
function drawThought(x, y, want) {
  if (!want) return;
  x = Math.round(x); y = Math.round(y);
  cx.fillStyle = '#1b1410'; cx.fillRect(x - 7, y - 12, 14, 12); cx.fillStyle = '#fff'; cx.fillRect(x - 6, y - 11, 12, 10); cx.fillRect(x - 1, y - 1, 2, 2);
  if (want.startsWith('home:')) { const k = want.slice(5); cx.fillStyle = SWATCH[k]; cx.fillRect(x - 4, y - 9, 8, 6); if (k === 'aviary') { cx.fillStyle = '#333'; cx.fillRect(x - 1, y - 9, 1, 6); cx.fillRect(x - 4, y - 7, 8, 1); } if (k === 'pool') { cx.fillStyle = '#8ed8ff'; cx.fillRect(x - 3, y - 7, 4, 1); } }
  else { const s = spr(want); const k = Math.min(10 / s.width, 8 / s.height); cx.drawImage(s, 0, 0, s.width, s.height, x - Math.round(s.width * k / 2), y - 10, Math.round(s.width * k), Math.round(s.height * k)); }
}
function drawStand(o, now) {
  const X = o.x * T, Y = o.y * T, g = cx, stripe = o.kind === 'snack' ? '#d0453a' : '#3a6fd0';
  g.fillStyle = '#8a5a2e'; g.fillRect(X + 2, Y + 12, 28, 18); g.fillStyle = '#c7a26a'; g.fillRect(X + 2, Y + 22, 28, 8);
  if (o.staff) g.drawImage(spr('person', { colors: STAFF }), X + 12, Y + 10);
  g.fillStyle = '#c7a26a'; g.fillRect(X + 2, Y + 20, 28, 3);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fbf8ef' : stripe; g.fillRect(X + i * 4 + 2, Y + 2, 4, 9); }
  g.fillStyle = '#1b1410'; g.fillRect(X + 2, Y + 11, 28, 1);
  const icon = spr(o.kind === 'snack' ? 'ice' : 'teddy'); g.drawImage(icon, X + 4, Y + 22);
  if (o.campfire) { g.fillStyle = '#62676d'; g.fillRect(X + 18, Y + 28, 10, 3); flame(X + 23, Y + 28, 4, now); }
  if (napping(o)) { const b = Math.floor(now / 400) % 3; for (let i = 0; i <= b; i++) RDG.text(g, 'Z', X + 18 + i * 4, Y + 6 - i * 4, '#fbf8ef'); }
  if (o.fire > 0) for (let i = 0; i < o.fire; i++) flame(X + 6 + i * 7, Y + 6, 6, now + i * 130);
}
function flame(x, y, s, now) {
  const f = Math.sin(now / 90) * 1.5;
  cx.fillStyle = '#ff6a1a'; cx.beginPath(); cx.moveTo(x - s, y); cx.lineTo(x + f, y - s * 2.2); cx.lineTo(x + s, y); cx.fill();
  cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.moveTo(x - s / 2, y); cx.lineTo(x + f / 2, y - s * 1.2); cx.lineTo(x + s / 2, y); cx.fill();
}
function drawBack(now) {
  const X = BACK.x * T, Y = BACK.y * T, g = cx;
  g.fillStyle = '#62676d'; g.fillRect(X + 1, Y + 4, 30, 26); g.fillStyle = '#8a8f96'; g.fillRect(X + 3, Y + 8, 26, 20);
  g.fillStyle = '#3a3a40'; g.fillRect(X, Y + 2, 32, 4); g.fillStyle = '#4e2d14'; g.fillRect(X + 12, Y + 18, 8, 12);
  RDG.text(g, 'STAFF', X + 6, Y + 10, '#fbf8ef');
  if (D?.baby?.on) { const s = spr(D.baby.who); g.drawImage(s, X + 22, Y + 17 + (Math.sin(now / 150) > 0 ? -1 : 0)); if (D.music) { RDG.text(g, '♪', X + 30, Y + 2, '#fff'); g.fillStyle = '#fff'; g.fillRect(X + 28 + Math.sin(now / 200) * 3, Y + 1, 2, 4); } }
}
function drawGate() {
  const X = GATE[0][0] * T, Y = GATE[0][1] * T;
  cx.fillStyle = '#4e2d14'; cx.fillRect(X - 3, Y - 6, 4, 22); cx.fillRect(X + 31, Y - 6, 4, 22);
  cx.fillStyle = '#2f8a4a'; cx.fillRect(X - 4, Y - 10, 40, 7);
  RDG.text(cx, 'ZOO', X + 10, Y - 9, '#f2d06a');
}
function drawPerson(x, y, pal, face, word, kind) {
  const s = spr('person', { colors: pal, flip: face < 0 });
  const px = Math.round(x * T + 8 - s.width / 2), py = Math.round(y * T + 12 - s.height);
  cx.drawImage(s, px, py);
  if (word) bubble(px + s.width / 2, py - 2, word, kind);
}
function bubble(x, y, text, kind) {
  const w = RDG.textWidth(text) + 4; x = Math.round(x - w / 2); y = Math.round(y - 8);
  cx.fillStyle = '#1b1410'; cx.fillRect(x - 1, y - 1, w + 2, 9);
  cx.fillStyle = kind === 'laugh' ? '#ffe680' : kind === 'wow' ? '#c8f0a0' : kind === 'grumble' ? '#f4c0b0' : '#fff'; cx.fillRect(x, y, w, 7);
  RDG.text(cx, text, x + 2, y + 1, '#1b1410');
}
// an umbrella over a visitor's head, in their shirt colour
function drawBrella(v) {
  const X = Math.round(v.x * T + 5.5), Y = Math.round(v.y * T + 4);
  cx.fillStyle = '#1b1410'; cx.fillRect(X - 2, Y - 4, 9, 3); cx.fillRect(X + 2, Y - 1, 1, 2);
  cx.fillStyle = v.pal.c; cx.fillRect(X - 1, Y - 4, 7, 2); cx.fillRect(X, Y - 5, 5, 1);
}
function drawTruck() {
  const X = Math.round(D.truck.x * T), Y = ROAD * T + 1;
  cx.fillStyle = '#1b1410'; cx.fillRect(X - 1, Y - 1, 30, 13);
  cx.fillStyle = '#fbf8ef'; cx.fillRect(X, Y, 20, 10); cx.fillStyle = '#d0453a'; cx.fillRect(X + 20, Y + 3, 8, 7); cx.fillStyle = '#9be0f0'; cx.fillRect(X + 23, Y + 4, 4, 3);
  RDG.text(cx, 'ZOO', X + 4, Y + 2, '#2f8a4a');
  cx.fillStyle = '#1b1410'; cx.fillRect(X + 3, Y + 10, 5, 3); cx.fillRect(X + 20, Y + 10, 5, 3);
}
function drawPuddle(p) {
  const X = p.x * T, Y = p.y * T;
  if (p.k) { const s = spr(p.k === 'poop' && D.doo ? 'doo' : p.k); cx.drawImage(s, X + 8 - (s.width >> 1), Y + 13 - s.height); return; }
  cx.fillStyle = '#7fb83a'; cx.beginPath(); cx.ellipse(X + 8, Y + 9, 6, 3.5, p.seed, 0, 7); cx.fill();
  cx.fillStyle = '#b8e070'; cx.fillRect(X + 5, Y + 7, 3, 1); cx.fillStyle = '#d0453a'; cx.fillRect(X + 10, Y + 9, 1, 1);
  if (D.slide) { cx.fillStyle = '#8ed8ff'; cx.fillRect(X + 3, Y + 12, 10, 1); }
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  if (mode === 'day' && !cardOpen() && $('#help').hidden) { try { stepDay(dt); } catch (e) { console.error(e); } }
  if (!$('#msg').hidden && now > msgUntil) $('#msg').hidden = true;
  if (mode === 'day' && D) {
    const p = clamp(D.t / TUNE.dayLen * 100, 0, 100);
    $('#clockFill').style.width = p + '%'; $('#clock').setAttribute('aria-valuenow', Math.round(p));
    $('#tally').textContent = t('tally', { v: D.count, l: D.laughs, w: D.wows, g: D.grumbles });
    $('#moneyPill').textContent = S.money < 0 ? t('moneyNeg', { m: -S.money }) : t('money', { m: S.money });
  }
  draw(now, cardOpen() ? 0 : dt);
}
function draw(now, dt) {
  if (groundDirty) paintGround();
  cx.drawImage(ground, 0, 0);
  drawBack(now); drawGate();
  for (const o of exhibits()) drawExhibit(o, now);
  for (const o of exhibits()) drawAnimals(o, now, dt);
  for (const o of exhibits()) drawExhibitTop(o, now);
  for (const o of stands()) drawStand(o, now);
  if (D) {
    for (const p of D.puddles) drawPuddle(p);
    const people = D.visitors.filter(v => !v.out).map(v => ({ y: v.y, f: () => { drawPerson(v.x, v.y, v.sick ? SICK : v.pal, v.face, v.bubble?.text, v.bubble?.kind); if (D.rain === 'brella' && v.paid) drawBrella(v); } }));
    const loose = D.loose.map(l => ({ y: l.y, f: () => { const s = spr(l.sp, { flip: l.face < 0 }); cx.drawImage(s, Math.round(l.x * T + 8 - s.width / 2), Math.round(l.y * T + 13 - s.height)); if (l.mode === 'parade') { cx.fillStyle = '#f2c230'; cx.fillRect(Math.round(l.x * T + 6), Math.round(l.y * T + 13 - s.height - 3), 4, 2); } } }));
    [...people, ...loose].sort((a, b) => a.y - b.y).forEach(o => o.f());
    if (D.truck && D.truck.x < W + 2) drawTruck();
    drawGators(now);
    if (D.ghost) { const g = D.ghost, s = spr('uncle'); cx.globalAlpha = .7 * (1 - g.t / 4); cx.drawImage(s, Math.round((g.x + Math.sin(g.t * 3) * .4) * T), Math.round((g.y - g.t * .8) * T)); cx.globalAlpha = 1; }
    for (const f of D.fx) { cx.fillStyle = f.col; cx.fillRect(Math.round((f.x + f.vx * (.5 - f.t)) * T), Math.round((f.y + f.vy * (.5 - f.t)) * T), 2, 2); }
    if (D.heat === 'hot' && !D.iced) { cx.fillStyle = 'rgba(255,140,40,.12)'; cx.fillRect(0, 0, LW, LH); }
    if (D.rain) { cx.fillStyle = D.rain === 'brella' ? 'rgba(30,50,100,.1)' : 'rgba(30,50,100,.2)'; cx.fillRect(0, 0, LW, LH); cx.fillStyle = '#bfe4ff'; for (let i = 0; i < 30; i++) cx.fillRect((i * 47 + now / 6) % LW | 0, (i * 29 + now / 3) % LH | 0, 1, 3); }
    if (D.soaked) for (let i = 0; i < 18; i++) { cx.fillStyle = '#8ed8ff'; cx.fillRect((i * 53 + now / 8) % LW | 0, (i * 37 + now / 5) % (LH - 16) | 0, 1, 3); }
    if (D.music) { const w = RDG.textWidth(D.music.toUpperCase()) + 12; cx.fillStyle = '#1b1410'; cx.fillRect(LW - w - 3, 2, w + 2, 9); cx.fillStyle = '#f2c230'; cx.fillRect(LW - w - 2, 3, w, 7); RDG.text(cx, '♪ ' + D.music, LW - w, 4, '#1b1410'); }
    if (D.price !== TUNE.ticket) { const s = '$' + D.price; cx.fillStyle = '#1b1410'; cx.fillRect(GATE[0][0] * T + 6, ROAD * T + 4, RDG.textWidth(s) + 4, 8); RDG.text(cx, s, GATE[0][0] * T + 8, ROAD * T + 5, '#f2d06a'); }
  }
  drawGhost();
}
// the ghost of what the tool would build, and the keyboard cursor
function drawGhost() {
  // what Move has picked up gets a gold outline, with or without a pointer (a phone has none)
  const mv = mode === 'build' && tool === 'move' && moving && thingById(moving);
  if (mv) { const k = KINDS[mv.kind]; cx.strokeStyle = '#f2c230'; cx.lineWidth = 2; cx.strokeRect(mv.x * T + 1, mv.y * T + 1, k.w * T - 2, k.h * T - 2); }
  const at = cur.on ? cur : hover; if (!at) return;
  if (mode === 'build' && tool && tool !== 'doze' && (tool !== 'move' || mv)) {
    const kind = mv ? mv.kind : tool, k = kind === 'path' ? { w: 1, h: 1 } : KINDS[kind];
    const x = at.x - Math.floor((k.w - 1) / 2), y = at.y - Math.floor((k.h - 1) / 2), ok = canPlace(kind, x, y, mv);
    cx.fillStyle = ok ? 'rgba(255,255,255,.35)' : 'rgba(208,69,58,.45)'; cx.fillRect(x * T, y * T, k.w * T, k.h * T);
    cx.strokeStyle = ok ? '#fff' : '#d0453a'; cx.lineWidth = 1; cx.strokeRect(x * T + .5, y * T + .5, k.w * T - 1, k.h * T - 1);
  } else if (cur.on) {
    cx.strokeStyle = '#f2c230'; cx.lineWidth = 2; cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2);
  }
  if (mode === 'build' && tool === 'doze') { cx.strokeStyle = '#d0453a'; cx.lineWidth = 2; cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2); }
}

// ---------- Input ----------
const tileAt = e => { const r = cv.getBoundingClientRect(); return { fx: (e.clientX - r.left - cv.clientLeft) / cv.clientWidth * W, fy: (e.clientY - r.top - cv.clientTop) / cv.clientHeight * H }; };
let painting = false;
cv.addEventListener('pointerdown', e => {
  if (cardOpen()) return;
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  cur.on = false; cv.focus({ preventScroll: true });
  if (mode === 'build') {
    if (tool === 'path' || (tool === 'doze')) { painting = true; try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
    tapBuild(x, y);
  } else if (mode === 'day') tapDay(fx, fy);
});
cv.addEventListener('pointermove', e => {
  if (cardOpen()) { painting = false; return; }
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  if (e.pointerType === 'mouse') hover = { x, y };
  if (painting && mode === 'build' && x >= 0 && y >= 0 && x < W && y < H) {
    if (tool === 'path' && canPlace('path', x, y)) place(x, y);
    if (tool === 'doze' && isPath(x, y) && !isGate(x, y) && !thingAt(x, y)) doze(x, y);
  }
});
cv.addEventListener('pointerleave', () => { hover = null; });
['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { painting = false; }));
addEventListener('keydown', e => {
  if (cardOpen() || e.target.closest?.('input')) return;
  const k = e.key;
  if (k === 'h' || k === 'H') { if (mode !== 'title') toggleHelp(); return; }
  if (!$('#help').hidden && k === 'Escape') { toggleHelp(false); return; }
  if (mode === 'title') return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  const onMap = document.activeElement === cv || document.activeElement === document.body;
  if (d && onMap) { e.preventDefault(); if (cur.on) { cur.x = clamp(cur.x + d[0], 0, W - 1); cur.y = clamp(cur.y + d[1], 0, H - 1); } cur.on = true; return; }
  if ((k === ' ' || k === 'Enter') && onMap) {
    e.preventDefault(); cur.on = true;
    if (mode === 'build') tapBuild(cur.x, cur.y); else if (mode === 'day') tapDay(cur.x + .5, cur.y + .5);
    return;
  }
  if (k === 'Escape' && mode === 'build') { setTool(null); return; }
  if (mode === 'build' && /^[1-9]$/.test(k)) { setTool(TOOLS[+k - 1]); return; }
  // a controller has no number keys: X or the shoulder buttons step through the tools, Start opens the gates
  const step = { t: 1, e: 1, q: -1 }[k.toLowerCase()];
  if (mode === 'build' && step) { const i = TOOLS.indexOf(tool); setTool(TOOLS[(i + step + TOOLS.length + 1) % (TOOLS.length + 1)] || null); if (tool) say(t('tools.' + tool), picSrc(ICON[tool]), 1200); return; }
  if (mode === 'build' && (k === 'g' || k === 'G')) { openGates(); return; }
});
RDG.noZoom(() => mode === 'day' && !cardOpen(), ['#cv']);
RDG.pad({ a: ' ', b: 'Escape', x: 't', l: 'q', r: 'e', zl: 'q', zr: 'e', y: 'h', select: 'h', start: 'g' });

// ---------- Start ----------
hud(); resize(); pickCard();
requestAnimationFrame(frame);
