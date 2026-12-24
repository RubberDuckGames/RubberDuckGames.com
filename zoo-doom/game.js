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
    likes: ['Happy animals', 'Every animal likes one thing, like rocks, water or a tree. A happy animal gets a WOW.'],
    money: ['Money', 'Every visitor pays $4 at the gate. Hire someone for a stand, and visitors buy snacks and toys too.'],
    design: ['Design it', 'Pick an exhibit\'s size, small, medium or big. Then tap Design it and paint water, rocks and plants. They count for what animals like.'],
    staff: ['Staff', 'Exhibits get messy. Tap the STAFF building to hire a zookeeper, who cleans them, and a janitor for the paths.'],
    shop: ['Shops', 'Tap a stand to set its prices and order more stock. A fair price sells best.'],
    loo: ['Restrooms', 'Visitors need restrooms. With none, they go home early.'],
    brown: ['Code brown', 'With no restrooms, accidents happen. CODE BROWN! A janitor cleans it up.'],
    land: ['More land', 'Tap a FOR SALE sign to buy more land. Drag the map to look around.'],
    oops: ['Oops', 'Every day something goes wrong. Fix it, or make it part of the fun: a laugh counts twice as much as a wow.'],
  },
  helpBtn: 'How to play', soundBtn: 'Sounds on or off', closeHelp: 'Close help', zoomIn: 'Zoom in', zoomOut: 'Zoom out', map: 'Your zoo. Arrow keys move, Space taps. Drag to look around.',
  // more land (8 Dec, "bigger zoos")
  land: {
    title: 'More land', sale: 'FOR SALE',
    ask: 'This land is for sale. Buy it for ${c} and your zoo gets bigger.',
    hint: 'Your zoo can get bigger! Drag the map to look at the land for sale.',
    buy: 'Buy it', far: 'Buy the land next to it first.', sold: 'It\'s yours! Your zoo just got bigger.',
  },
  helpTitle: 'How to play',
  help: [
    'Pick something to build, then tap the map. Visitors walk on paths, so every exhibit and stand needs a path next to it.',
    'Your zoo can get bigger: tap land with a FOR SALE sign to buy it. Drag the map to look around.',
    'Visitors need restrooms (under Stands). With none they go home early. Restrooms get messy too, so hire a janitor.',
    'Food bowls get eaten up during the day. A zookeeper fills them, or tap the exhibit.',
    'Animals get sick now and then, more in a messy exhibit. Hire a vet, or buy medicine on the exhibit\'s card.',
    'Your crew get better the more days they work.',
    'Exhibits get dirty. Tap the STAFF building to hire zookeepers, who clean them, and janitors, who clean the paths.',
    'Move: tap an exhibit or a stand, then tap where it goes. It\'s free, and its animals, food, things and staff go with it.',
    'Tap an exhibit to order animals, put out food, and add rocks, water, a tree, a heat lamp, climbing ropes or a cave.',
    'Each kind of exhibit has its own animals at the top of its list. The others would rather live somewhere else.',
    'Decorations are just for looks, but a visitor who walks past three of them says wow.',
    'Feeding: in the exhibit, tap the food its animals eat. Each food costs $2 a day. A hungry animal shows its food in a thought bubble.',
    'An animal is happy with the right exhibit, its food and the thing it likes. Visitors say wow at happy animals.',
    'Money: every visitor pays $4 to get in. More exhibits with animals bring more visitors.',
    'Tap a stand to hire someone to run it. Then visitors buy snacks and toys there.',
    'Everyone who wants a job has a quirk, and the stand card says what it does. Tap Someone else to meet somebody new.',
    'Wages and food are paid when the day ends.',
    'Open the gates. Something will go wrong. Pick a fix, or lean into it.',
    'The visitors rate the day. A laugh counts twice as much as a wow.',
    'Keys: arrows move, Space taps, 1 to 6 pick a tool (again for the next kind), Esc puts it down, G opens the gates, H opens this.',
    'Controller: the cross pad moves, A taps, X or the shoulder buttons pick a tool, B puts it down, Start opens the gates.',
  ],
  day: 'Day {d}', money: '${m}', moneyNeg: '-${m}',
  open: 'Open the gates', closeEarly: 'Close early', nextMorning: 'Next morning',
  tools: { path: 'Path', savanna: 'Savanna', pool: 'Pool', aviary: 'Aviary', reptile: 'Reptile house', jungle: 'Jungle', arctic: 'Arctic', snack: 'Snack stand', gift: 'Gift stand', drink: 'Lemonade stand', loo: 'Restrooms', flowers: 'Flowers', bush: 'Bush', bench: 'Bench', fountain: 'Fountain', statue: 'Uncle Barnaby statue', move: 'Move', doze: 'Take down' },
  groups: { exhibits: 'Exhibits', stands: 'Stands', decor: 'Decorations' },
  sizes: { 2: 'Small', 3: 'Medium', 4: 'Big' }, sizeHolds: '{n} animals', sizeLabel: 'Exhibit size',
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
  kinds: { savanna: 'Savanna', pool: 'Pool', aviary: 'Aviary', reptile: 'Reptile house', jungle: 'Jungle', arctic: 'Arctic', snack: 'Snack stand', gift: 'Gift stand', drink: 'Lemonade stand', loo: 'Restrooms', flowers: 'Flowers', bush: 'Bush', bench: 'Bench', fountain: 'Fountain', statue: 'Uncle Barnaby statue' },
  inHere: 'Who lives here', nobody: 'Nobody yet.', tapToMove: 'Tap an animal to move it or sell it.', crowded: 'Crowded! {n} animals in room for {m}. They won\'t be happy until some move out.',
  // moving an animal (8 Dec, the testers: animals stuck in the wrong exhibit)
  moveTitle: 'Move the {a}', moveAsk: 'Where should it live?', itsHome: 'Its kind of home',
  holds: '{n} of {m} live here', fullShort: 'Full', swapShort: 'Full: swap',
  sellAnimal: 'Sell it · ${c}', soldTo: ['The {a} went to another zoo. +${c}', 'A farm took the {a}. +${c}'],
  soldGator: ['See you later, alligator! A swamp tour took it. +${c}', 'In a while, crocodile! The alligator rescue took it. +${c}'],
  swapTitle: 'Swap the {a}', swapAsk: 'Who trades places with it?', swapped: 'The {a} and the {b} swapped homes!', back: 'Back', moved: 'The {a} moved in!', noOther: 'Build another exhibit first.',
  onTruck: 'On the truck, coming when the gates open:', cancelOrder: 'Cancel the order',
  order: 'Order an animal', full: 'This one is full.', orderElse: 'They\'d rather live somewhere else',
  food: 'Food', foodCost: '${c} a day', stuff: 'In the exhibit', stuffCost: '${c}', painted: 'Painted in',
  // the exhibit designer (12 Dec, the testers' ask)
  design: {
    btn: 'Design it', title: 'Design the {k}', help: 'Pick something, then tap or drag on the exhibit. Each square costs ${c}.',
    likes: 'Who lives here likes: {l}', nobody: 'Nobody lives here yet.', done: 'Done',
    paints: { g: 'Grass', s: 'Sand', w: 'Water', r: 'Rocks', t: 'Plants', i: 'Ice', clear: 'Clear' },
    counts: { w: 'Counts as a water hole', r: 'Counts as rocks', t: 'Counts as a tree', i: 'Keeps them cool', g: 'Just for looks', s: 'Just for looks', clear: 'Free' },
  },
  takeSign: 'Take the sign down', signSays: 'The sign says: This is {a} now.',
  takeDown: 'Take it down', takeDownAsk: 'Take down the {k}? {who}You get ${c} back.', takeDownWho: 'The animals in it go to another zoo. ',
  moods: { 3: 'Happy', 2: 'Okay', 1: 'Sad', 0: 'Sad' },
  foods: { meat: 'Meat', plants: 'Hay and leaves', fish: 'Fish', seeds: 'Seeds', fruit: 'Fruit', bugs: 'Bugs' },
  extras: { rocks: 'Rocks', water: 'Water hole', tree: 'Tree', lamp: 'Heat lamp', ropes: 'Climbing ropes', cave: 'Cave' },
  // stands
  shelf: {
    title: 'On the shelves', stock: '{n} left', none: 'Sold out', price: 'Price ${p}',
    order: 'Order {n} · ${c}', cheaper: 'Lower the price', dearer: 'Raise the price',
    fair: 'Most people pay about ${p}.', soldOut: 'Sold out today: {l}',
    items: { popcorn: 'Popcorn', hotdog: 'Hot dog', ice: 'Ice cream', lemonade: 'Lemonade', soda: 'Soda', smoothie: 'Smoothie', teddy: 'Teddy bear', hat: 'Zoo hat', balloon: 'Balloon' },
  },
  runBy: '{n} runs this stand.', nobodyWorks: 'Nobody works here yet. A stand sells nothing without someone to run it.',
  hire: 'Hire {n} (${c} a day)', letGo: 'Let {n} go', campfireNow: 'It\'s a campfire stand now.',
  applicant: '{n} wants the job. "{line}"',
  someoneElse: 'Someone else', woke: '{n} wakes up with a snort.',
  // Staff quirks (8 Dec, the testers' ask): everyone who wants a job has
  // one, said in their own words, and the stand card says what it does.
  // the staff room: zookeepers and janitors (12 Dec, the testers' asks)
  crew: {
    title: 'Staff room', none: 'Nobody works here yet.',
    jobs: { keeper: 'Zookeeper', janitor: 'Janitor', vet: 'Vet' },
    jobWhat: { keeper: 'Feeds the animals, cleans the exhibits and catches loose ones.', vet: 'Makes sick animals better.', janitor: 'Cleans up the paths (puddles, poop and litter) and the restrooms.' },
    hire: 'Hire {n} · ${c} a day', other: 'Someone else', letGo: 'Let go', wants: '{n} wants to be a {j}: "{line}"',
    looks: 'Looks after: {k}', anywhere: 'Every exhibit', change: 'Change', wageLine: '${c} a day',
    say: { clean: 'SCRUB', caught: 'GOTCHA', mop: 'MOP', talk: 'WOW', feed: 'YUM', heal: 'GET WELL' },
    level: 'Level {n}', levelUp: '{n} got better at the job! Level {l}.',
    quirks: {
      speedy: { line: 'I run everywhere. Even to the bathroom.', what: 'Walks twice as fast.' },
      sleepy: { line: 'I can sleep standing up.', what: 'Naps now and then. Tap them to wake them up.' },
      talker: { line: 'Did you know a giraffe\'s tongue is purple?', what: 'Tells visitors animal facts while cleaning. Visitors nearby say wow.' },
      clumsy: { line: 'I only lost the keys twice this week.', what: 'Leaves a gate open now and then, and an animal gets out.' },
      tidy: { line: 'I like things very, very clean.', what: 'Cleans twice as fast.' },
    },
    woke: '{n} woke up!', escaped: 'Oops! {n} left the gate open.',
  },
  loo: { codeBrown: 'Attention, zoo staff: we have a CODE BROWN on the paths!', accidents: 'Accidents on the paths: {n}. Build restrooms!', wentHome: '{n} visitors went home early. There was no bathroom!', oneHome: '1 visitor went home early. There was no bathroom!', clean: 'Restrooms: clean', messy: 'Restrooms: messy! A janitor cleans them, or tap them during the day.' },
  // `ill`, not `sick`: STR.sick is the throwing-up mishap's, and the later key won
  ill: { one: 'One animal here is sick.', some: '{n} animals here are sick.', medicine: 'Medicine · ${c}', better: 'All better!', caught: 'Achoo! {n} sick overnight. A vet can help.' },
  dirty: 'Messy! Poop is piling up. Tap the piles during the day, or tap the STAFF building to hire a zookeeper.',
  clean: 'Clean', staffBtn: 'Staff room',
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
  taskSplat: 'Tap the pudding to mop it. {n} left.',
  taskSnow: 'Tap the snow to shovel it. {n} left.',
  taskBees: 'Tap the bees to shoo them. {n} left.',
  taskGhosts: 'Tap the ghosts to shoo them. {n} left.',
  taskKid: 'Tap the lost kid.',
  taskSkunk: 'Tap the skunk to shoo it out.',
  // mishaps
  wrong: {
    title: 'The wrong delivery',
    show: 'Put on a {pl} show', showWhy: 'They do tricks. Badly.',
    text: 'You ordered {a}. Here are {n} {pl}.', textOne: 'You ordered {a}. Here\'s {b}.',
    surprise: 'You didn\'t order anything. Here are {n} {pl} anyway.', surpriseOne: 'You didn\'t order anything. Here\'s {b} anyway.',
    change: 'Turn the {k} into a {h}', changeWhy: { pool: 'Flood it with water.', savanna: 'Drain it and plant grass.', aviary: 'Put a big net over it.', reptile: 'Build warm glass walls round it.', jungle: 'Plant a jungle in it.', arctic: 'Fill it with ice.' },
    sign: 'Put up a sign: This is {a} now', signWhy: 'Nobody will notice.',
    back: 'Send them back', backWhy: 'The truck takes them away, and your money comes back.',
  },
  pyro: {
    title: 'Fire at the {k}!',
    text: ['{n} has set the {k} on fire. Again.', '{n} tried to toast a marshmallow. The whole {k} is toast now.', '{n} says it was like this when they got here. The {k} is on fire.'],
    hose: 'Grab the hose', hoseWhy: 'Tap the flames to put them out.',
    camp: 'Make it a campfire stand', campWhy: { snack: 'Roasted marshmallows for everyone!', gift: 'Sell toasty hand warmers.', drink: 'Hot cocoa by the fire!' },
    swap: 'Hire someone else', swapWhy: '{n} starts right now.',
    truck: 'Call the fire truck', truckWhy: 'Nee-naw! It\'s out in a second.',
  },
  plush: {
    title: 'The stuffed animals aren\'t stuffed',
    text: 'The gift stand\'s toy {pl} are real, and they just hopped off the shelf.',
    catch: 'Round them up', catchWhy: 'Tap each one. They\'ll move into an exhibit that suits them, if you have one.',
    pet: 'Open a petting zoo', petWhy: 'Visitors can pet them. The gift stand sells nothing more today.',
    sell: 'Sell them as real toys', sellWhy: 'They hop back on the shelf. Real toys cost ${c} today!',
  },
  power: {
    title: 'The power went out',
    text: ['Every pen door just swung open.', 'A squirrel chewed through the cable. Every pen door just swung open.', 'Somebody plugged in a waffle iron. Every pen door just swung open.'],
    catch: 'Round them up', catchWhy: 'Tap each animal to send it home.',
    parade: 'Call it a parade', paradeWhy: 'The keepers lead them round the paths, then home.',
    gen: 'Start the backup generator', genWhy: 'The doors shut and everyone hops home.',
    disco: 'Lights-out disco!', discoWhy: 'Glow sticks for everyone. The animals dance round the paths, then home.',
  },
  sick: {
    title: 'Someone keeps throwing up',
    text: ['A visitor ate four corn dogs and rode the gift shop\'s spinning chair.', 'A visitor had six cotton candies, then spun round and round to see if they could fly.', 'A visitor ate a chili dog, a milkshake and a pickle. In that order. Fast.'],
    mop: 'Mop it up', mopWhy: 'Ginger ale for the queasy one. Tap each puddle.',
    slide: 'It\'s a slip \'n\' slide now', slideWhy: 'Whee!',
    art: 'Call it modern art', artWhy: 'Put a little sign by each one.',
  },
  baby: {
    title: 'Who is in the back room?',
    text: '{w} got into the back room and is pressing every button. The gates are opening, the music changed, and the prices went weird.',
    who: { baby: 'A baby', puppy: 'A puppy' },
    out: 'Carry {w} out', outWhy: 'The buttons go back to normal. Tap any loose animals to send them home.',
    dj: 'Let {w} be the zoo DJ', djWhy: 'Only the music button still works.',
    teddy: 'Give {w} a teddy', teddyWhy: 'A hug, a yawn, and no more buttons. Tap any loose animals to send them home.',
  },
  swap: {
    title: 'Someone mixed up the keys',
    text: ['The {a} and the {b} swapped homes!', 'Somebody hung the keys on the wrong hooks. The {a} and the {b} swapped homes!'],
    back: 'Swap them back', backWhy: 'It takes the keepers a while.',
    sign: 'New exhibits! Put up signs', signWhy: 'Who says {a} can\'t live in a {k}?',
    vote: 'Let the animals vote', voteWhy: 'Whatever they pick, it\'s a show.',
    voteBack: 'The animals voted to go home.', voteStay: 'The animals voted to stay. New exhibits!',
  },
  heat: {
    title: 'A heat wave!',
    text: 'It\'s the hottest day of the year. The visitors are melting.',
    ice: 'Hand out ice', iceWhy: 'Ice for the animals, ice pops for the visitors.',
    sprinkler: 'Sprinkler party!', sprinklerWhy: 'Soak the visitors. The animals still need to cool off.',
    cream: 'Sell ice cream', creamWhy: 'The snack stand sells it for $5.',
    fans: 'Big fans everywhere', fansWhy: 'The animals cool off. The visitors are still hot.',
    pool: 'Pool party!', poolWhy: 'Everybody cools off at the pool with the animals.',
  },
  // more mishaps (8 Dec, the testers wanted more)
  poop: {
    title: 'Poop. Everywhere.',
    text: ['A visitor shared a bucket of chili with the {pl}. Now there\'s poop on the paths.', 'Somebody gave the {pl} prune juice. Now there\'s poop on the paths.', 'The {pl} found the bean dip. Now there\'s poop on the paths.'],
    scoop: 'Scoop it up', scoopWhy: 'Tap each pile.',
    doo: 'Sell it as Zoo Doo', dooWhy: 'Gardeners pay ${c} a bag for it. Really!',
    art: 'Call it modern art', artWhy: 'Put a little sign by each pile.',
  },
  whoopee: {
    title: 'Whoopee cushions!',
    text: 'Somebody hid whoopee cushions all over the paths. Every visitor who steps on one goes PFFFT.',
    pop: 'Find them all', popWhy: 'Tap each one to pop it.',
    keep: 'Leave them there', keepWhy: 'Everybody loves a whoopee cushion.',
    contest: 'Loudest PFFT wins!', contestWhy: 'A prize for the best one.',
  },
  gull: {
    title: 'Seagulls at the snack stand!',
    text: ['A gang of seagulls is stealing everyone\'s fries.', 'Seagulls! Hundreds of them! Well, four. They want fries.'],
    shoo: 'Shoo them away', shooWhy: 'Tap each seagull.',
    show: 'Put on a seagull show', showWhy: 'They catch fries in the air, and the snack stand sells again.',
    fries: 'Throw them a bag of fries', friesWhy: 'They grab it and fly off.',
  },
  rain: {
    title: 'A thunderstorm!',
    text: 'Rain, rain and more rain. Everyone is getting soaked.',
    brella: 'Hand out umbrellas', brellaWhy: 'Nobody gets wet.',
    party: 'Puddle-jumping party!', partyWhy: 'Rain boots for everyone.',
    ducks: 'Rubber ducks in every puddle', ducksWhy: 'Quack!',
  },
  // more mishaps, round two (8 Dec, "more variety of mishaps and solutions")
  bees: {
    title: 'Bees!',
    text: ['A swarm of bees moved into the {k}.', 'Somebody brought a beehive for show and tell. Now the bees are at the {k}.'],
    shoo: 'Shoo them away', shooWhy: 'Tap each bee.',
    smoke: 'Call the beekeeper', smokeWhy: 'A puff of smoke and they all buzz off.',
    honey: 'Free honey on toast!', honeyWhy: 'The bees make it, the visitors eat it.',
  },
  splat: {
    title: 'Food fight!',
    text: ['Somebody threw a pudding cup. Then everybody threw a pudding cup.', 'A kid yelled FOOD FIGHT. Pudding everywhere.'],
    mop: 'Mop it up', mopWhy: 'Tap each splat.',
    wrestle: 'Pudding wrestling!', wrestleWhy: 'If you can\'t beat them, slide in.',
    art: 'Call it modern art', artWhy: 'Put a little sign by each splat.',
  },
  lostkid: {
    title: 'A lost kid',
    text: ['A kid lost their grown-up. Or the grown-up lost the kid. Somebody is lost.', 'A kid wandered off to find the alligators.'],
    find: 'Find the kid', findWhy: 'Tap them and they run back to their grown-up.',
    announce: 'Make an announcement', announceWhy: 'Their grown-up hears it and comes running.',
    guide: 'Let the kid give tours', guideWhy: 'They know every animal\'s name. Most of them are wrong.',
  },
  ghosts: {
    title: 'Uncle Barnaby brought friends',
    text: ['Four more ghosts floated in through the gate. They didn\'t buy tickets.', 'Uncle Barnaby invited his ghost friends from the great big zoo in the sky.'],
    shoo: 'Shoo them away', shooWhy: 'Tap each ghost and it floats off.',
    tours: 'Haunted zoo tours', toursWhy: 'Tickets cost $2 more today. Visitors love a spooky zoo.',
  },
  snow: {
    title: 'Snow!',
    text: ['It\'s snowing. In the middle of the zoo. Only in the middle of the zoo.', 'A snow cloud got lost and parked over the zoo.'],
    shovel: 'Shovel the paths', shovelWhy: 'Tap each snow pile.',
    fight: 'Snowball fight!', fightWhy: 'Everybody grab a snowball.',
    men: 'Build snowmen', menWhy: 'One on every pile.',
  },
  skunk: {
    title: 'A skunk got in',
    text: ['A skunk walked in with the visitors. It didn\'t buy a ticket either.', 'A skunk is here. You can tell.'],
    catch: 'Shoo it out', catchWhy: 'Tap the skunk and it waddles off.',
    tomato: 'Tomato juice baths', tomatoWhy: 'The skunk leaves, and nobody smells anymore.',
    perfume: 'Sell skunk perfume', perfumeWhy: 'Eau de Skunk. It\'s very rare.',
  },
  music: ['Polka', 'Disco', 'Bagpipes', 'Kazoo band', 'Opera', 'Robot beeps'],
  musicNow: '♪ {m}',
  priceNow: 'Tickets: ${p}',
  // what visitors say
  say: {
    loo: ['Ahh, much better.', 'Nice clean restrooms!'],
    looGross: ['Ew, those restrooms!', 'Somebody clean the bathroom!'],
    noLoo: ['Where is the bathroom?!', 'I have to go home. Right now!'],
    accident: ['Oops...', 'Uh oh. Too late.'],
    stepBrown: ['Is that... poop?!', 'Code brown! Code brown!'],
    stepOops: ['Ew, what is that?!', 'Who made that puddle?!'],
    noLooGate: ['No bathrooms? Really?', 'Wait, where are the restrooms?', 'I hope I don\'t have to go...'],
    // these three came with the crew on 12 Dec but the patch that added them
    // skipped itself, so visitors said "say.dirty" until the restrooms
    dirty: ['Ew, it smells in there.', 'Somebody needs to clean that.', 'So much poop!'],
    litter: ['Who dropped that?', 'Litter! Gross.'],
    sickLook: ['Is that {s} okay?', 'Aw, the {s} has the sniffles.'],
    keeperTalk: ['A keeper told me a fun fact!', 'I learned something!'],
    soldOut: ['Aw, they\'re sold out.', 'Nothing left to buy!'],
    tooMuch: ['${p} for that?!', 'Way too much money.'],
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
    show: ['They\'re doing tricks! Sort of!', 'Best {pl} show ever!'],
    realToy: ['A real toy! It\'s breathing!', 'Mine just blinked!'],
    disco: ['Disco zoo!', 'The {pl} can dance!'],
    art: ['Is that art?', 'I don\'t get it, but I love it.', 'Very modern.'],
    vote: ['The animals voted!', 'Democracy!'],
    poolParty: ['Pool party!', 'So cool!'],
    contest: ['That one was LOUD!', 'PFFFT! I win!'],
    ducks: ['A rubber duck!', 'Quack!'],
    bees: ['Bees! Run!', 'Bzzz! Get it away!'],
    honey: ['Free honey!', 'Yum, honey toast!'],
    pudding: ['Pudding slide!', 'SPLAT! Ha ha!'],
    guide: ['That\'s not a giraffe, kid.', 'The kid says the lion is called Steve.'],
    spook: ['A ghost!', 'Eek! A ghost!'],
    spooky: ['A haunted zoo!', 'Spooky!'],
    brr: ['Brr! Snow!', 'My socks are wet.'],
    snowball: ['Snowball fight!', 'Got you!'],
    snowman: ['A snowman!', 'Look at that snowman!'],
    lost: ['Have you seen my grown-up?', 'I\'m not lost. They are.'],
    skunk: ['Pee-yoo!', 'What is that smell?!'],
    perfume: ['Eau de Skunk!', 'I bought skunk perfume!'],
    snack: ['Yum!', 'Snacks!'],
    pretty: ['What a pretty zoo!', 'Look at all the flowers!', 'So pretty!'],
    statue: ['Did that statue just wink?', 'I think the statue moved.', 'That statue is giggling.'],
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
  paint: 1,          // a square painted in the exhibit designer (ours)
  // Dirt and the crew (12 Dec): an exhibit gets dirtier with every animal in
  // it, so a full medium one is about half way to messy after a day.
  dirtPer: .07,      // dirt a second per animal (100 is filthy)
  dirty: 45,         // from here an exhibit is Messy
  pile: 15,          // dirt in one poop pile; tapping one takes it away
  cleanRate: 8,      // dirt a keeper scrubs away a second
  keeperWage: 12, janitorWage: 10, vetWage: 15,
  // the crew's second round (23 Dec, Randi's picks: feed, get better, a vet)
  eatRate: .35,      // of a full bowl (100) a second, per animal
  lowBowl: 30,       // a keeper comes to fill a bowl below this
  levelAt: [3, 7, 12],   // days worked for levels 2, 3 and 4
  levelPay: 2,       // more a day for each level
  sickOdds: .04,     // each animal, each night (3 times in a messy exhibit)
  medicine: 10,      // a dose from the exhibit's card
  healTime: 3,       // seconds a vet spends on one animal
  litterOdds: .3,    // a visitor who buys something drops litter later
  // Restrooms (12 Dec, the testers: "we cant forget bathrooms for the guests")
  needOdds: .6,      // visitors who need to go, some time after paying
  needAfter: [12, 35], holdIt: 8,   // seconds until then, and how long they look before going home
  looDirt: 4,        // dirt each visit adds
  looTime: 2.5,      // seconds inside
  noLooGate: .3,     // with no restrooms, visitors who grumble about it at the gate
  accident: .3,      // of those who go home for want of one, the share who don't make it
  brown: .3,         // of the accidents, the share that's a code brown (Randi: "we have a code brown")
  resell: .5,        // selling an animal pays this much of what it costs to order (ours)
  dayLen: 80,        // seconds a day is open
  spawnUntil: 52,    // visitors stop coming in after this
  ticket: 4, snack: 3, gift: 4, iceCream: 5, drink: 2,
  box: 10, maxPrice: 20,   // stock comes in boxes of this many; prices go up to this
  snackOdds: .6, giftOdds: .45, drinkOdds: .5, drinkHot: .9,
  pretty: 3,         // decorations a visitor walks past before saying wow
  statue: .35,       // the share of visitors the statue gets a laugh from
  wage: 10, food: 2, extra: 15, path: 2,
  walk: 2.2,         // visitors, tiles a second
  look: 1.4,         // seconds a visitor stops at each thing
  loose: 1.3,        // loose animals, tiles a second
  room: 6,           // animals a medium exhibit holds (`SIZES` for the others); mishaps keep to it too
  secondFrom: 3,     // from this day on, two things go wrong in a day
  bonus: 25,         // each mishap animal happy in its new home at closing
  doo: 3,            // a bag of Zoo Doo
  recent: 6,         // mishaps seen lately that sit out
  realToy: 8,        // a gift stand critter sold as a real toy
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
// Shelves (12 Dec, the testers: "more involved with the inventory in the
// shops and prices"). Each stand sells three things (`ITEMS`), each with its
// own stock and price (`o.shelf[id] = { n, p }`). Stock is ordered between
// days in boxes of `TUNE.box` at the wholesale price (`buy`); a visitor
// picks one thing that's in stock. The fairer the price, the likelier they
// buy (`priceOdds`: the fair price over yours, from .15 to 1.4 times the
// stand's usual odds), and way over fair some grumble. Out of everything, a
// visitor who would have bought says it's sold out. A stand from before
// shelves starts with a box of each. All numbers ours.
const ITEMS = {
  snack: [{ id: 'popcorn', fair: 3, buy: 1 }, { id: 'hotdog', fair: 4, buy: 2 }, { id: 'ice', fair: 3, buy: 1 }],
  drink: [{ id: 'lemonade', fair: 2, buy: 1 }, { id: 'soda', fair: 2, buy: 1 }, { id: 'smoothie', fair: 4, buy: 2 }],
  gift:  [{ id: 'teddy', fair: 5, buy: 2 }, { id: 'hat', fair: 4, buy: 2 }, { id: 'balloon', fair: 3, buy: 1 }],
};
function shelf(o) {
  o.shelf = o.shelf || {};
  for (const it of ITEMS[o.kind] || []) if (!o.shelf[it.id]) o.shelf[it.id] = { n: TUNE.box, p: it.fair };
  return o.shelf;
}
const priceOdds = (it, p) => clamp((it.fair / Math.max(1, p)) ** 1.3, .15, 1.4);
// The crew (12 Dec, the testers: "hire zoo keepers", "and a part janitor
// too"). Hired in the staff room (tap the STAFF building), kept in
// `S.crew`: { id, name, job, q, at } where `at` is the exhibit a keeper
// looks after (null, every exhibit). During a day each one walks the paths
// (`D.crew`, `stepCrew`): keepers catch loose animals and scrub dirty
// exhibits, janitors mop up what a mop could clear and pick up litter.
// Without them it's tapping: piles in exhibits and litter on the paths.
const CREW_QUIRKS = ['speedy', 'sleepy', 'talker', 'clumsy', 'tidy'];
// Levels: every crew member gets better with days worked (`c.days`, one each
// closing): faster on their feet and quicker at the job, and paid a little
// more. Numbers ours.
const lvl = c => 1 + TUNE.levelAt.filter(n => (c.days || 0) >= n).length;
const crewWage = c => ({ keeper: TUNE.keeperWage, janitor: TUNE.janitorWage, vet: TUNE.vetWage })[c.job] + TUNE.levelPay * (lvl(c) - 1);
const crewSpeed = c => 1 + .15 * (lvl(c) - 1);
const crewSkill = c => 1 + .25 * (lvl(c) - 1);
const palOf = job => job === 'keeper' ? KEEPER : job === 'vet' ? VET : JANITOR;
const crewApplicant = (job, prev) => ({ name: pick(STR.names.filter(n => n !== prev?.name && !S.crew.some(c => c.name === n))), job, q: pick(CREW_QUIRKS.filter(q => q !== prev?.q && (job === 'keeper' || q !== 'clumsy'))) });
// Bowls run down during the day (`D.bowl`, 100 full each morning); an empty
// one is as good as no food. Between days there's no bowl to run out.
const bowlOf = o => D?.bowl?.[o.id] ?? 100;
const fedOk = (o, f) => !!o.food[f] && bowlOf(o) > 0;
const sickIn = o => animalsIn(o).filter(a => a.sick);
const dirtOf = o => o.dirt || 0;
const dirty = o => dirtOf(o) >= TUNE.dirty;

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
  // more animals (8 Dec, "more options"), real likes again: elephants wallow
  // at the water, meerkats dig burrows, flamingos wade, toucans eat fruit up
  // in the trees, chameleons hunt bugs on branches, monkeys and gorillas
  // climb, tigers love a swim, sloths hang in trees, polar bears swim,
  // arctic foxes den, walruses haul out on rocks.
  elephant:{ home: 'savanna', food: 'plants', likes: 'water', cost: 60, s: 'elephant', pl: 'elephants', a: 'an elephant' },
  meerkat: { home: 'savanna', food: 'bugs',   likes: 'cave',  cost: 15, s: 'meerkat', pl: 'meerkats', a: 'a meerkat' },
  flamingo:{ home: 'aviary',  food: 'fish',   likes: 'water', cost: 30, s: 'flamingo', pl: 'flamingos', a: 'a flamingo' },
  toucan:  { home: 'aviary',  food: 'fruit',  likes: 'tree',  cost: 25, s: 'toucan', pl: 'toucans', a: 'a toucan' },
  chameleon:{ home: 'reptile', food: 'bugs',  likes: 'tree',  cost: 20, s: 'chameleon', pl: 'chameleons', a: 'a chameleon' },
  monkey:  { home: 'jungle',  food: 'fruit',  likes: 'ropes', cost: 30, s: 'monkey', pl: 'monkeys', a: 'a monkey' },
  gorilla: { home: 'jungle',  food: 'plants', likes: 'ropes', cost: 55, s: 'gorilla', pl: 'gorillas', a: 'a gorilla' },
  tiger:   { home: 'jungle',  food: 'meat',   likes: 'water', cost: 50, s: 'tiger', pl: 'tigers', a: 'a tiger' },
  sloth:   { home: 'jungle',  food: 'plants', likes: 'tree',  cost: 30, s: 'sloth', pl: 'sloths', a: 'a sloth' },
  polarbear:{ home: 'arctic', food: 'fish',   likes: 'water', cost: 55, s: 'polar bear', pl: 'polar bears', a: 'a polar bear' },
  arcticfox:{ home: 'arctic', food: 'meat',   likes: 'cave',  cost: 30, s: 'arctic fox', pl: 'arctic foxes', a: 'an arctic fox' },
  walrus:  { home: 'arctic',  food: 'fish',   likes: 'rocks', cost: 40, s: 'walrus', pl: 'walruses', a: 'a walrus' },
  // never in the shop: baby alligators only come as a wrong delivery. Real
  // ones live in water, eat fish and bask in the warm (the heat lamp).
  gator:   { home: 'pool',    food: 'fish',   likes: 'lamp',  cost: 30, s: 'baby alligator', pl: 'baby alligators', a: 'a baby alligator', hidden: true },
};
const SPECIES = Object.keys(ANIMALS).filter(sp => !ANIMALS[sp].hidden);
const FOODS = ['meat', 'plants', 'fish', 'seeds', 'fruit', 'bugs'];
const EXTRAS = ['rocks', 'water', 'tree', 'lamp', 'ropes', 'cave'];
const KINDS = {
  savanna: { w: 3, h: 3, cost: 50, pen: true },
  pool:    { w: 3, h: 3, cost: 60, pen: true },
  aviary:  { w: 3, h: 3, cost: 55, pen: true },
  reptile: { w: 3, h: 3, cost: 55, pen: true },
  jungle:  { w: 3, h: 3, cost: 60, pen: true },
  arctic:  { w: 3, h: 3, cost: 65, pen: true },
  snack:   { w: 2, h: 2, cost: 35, stand: true },
  gift:    { w: 2, h: 2, cost: 35, stand: true },
  drink:   { w: 2, h: 2, cost: 30, stand: true },
  loo:     { w: 2, h: 2, cost: 40, loo: true },
  // decorations: one tile, just for looks (and a wow from a visitor who
  // passes three, `TUNE.pretty`)
  flowers: { w: 1, h: 1, cost: 5, decor: true },
  bush:    { w: 1, h: 1, cost: 5, decor: true },
  bench:   { w: 1, h: 1, cost: 8, decor: true },
  fountain:{ w: 1, h: 1, cost: 20, decor: true },
  statue:  { w: 1, h: 1, cost: 25, decor: true },
};
// Move (7 Dec, the testers wanted to rearrange without taking things down
// and losing the animals): it only changes where a thing stands, so its
// animals, orders, food, extras and staff all go with it, and it's free.
// With six exhibits, three stands and five decorations there were too many
// buttons for one panel (8 Dec), so tools come in groups: picking a group
// shows its kinds in a second row (`#kinds`). TOOLS is every tool in a row,
// for a controller stepping through them.
// Exhibit sizes (12 Dec, the testers' ask): 2, 3 or 4 tiles square. A
// medium one is what every exhibit was before (`o.size` missing means 3),
// and each size has its own cap. Caps and prices ours.
const SIZES = { 2: { cap: 3, cost: .6 }, 3: { cap: TUNE.room, cost: 1 }, 4: { cap: 10, cost: 1.6 } };
let exSize = 3;
const sizeOf = o => o.size || 3;
const capOf = o => SIZES[sizeOf(o)].cap;
// Wiggle room (12 Dec, Randi: "allow wiggle room in the number and then
// have them move the animals after"): a mishap may fill an exhibit to half
// again its cap. Over the cap it's Crowded: nobody there can be Happy, and
// they think "!!" until some move out. Ordering and moving keep to the cap.
const crowdCap = o => Math.ceil(capOf(o) * 1.5);
const crowded = o => animalsIn(o).length > capOf(o);
// how many tiles a thing takes: an exhibit by its size, anything else by its kind
const dims = (kind, size) => KINDS[kind].pen ? { w: size || 3, h: size || 3 } : KINDS[kind];
const dimsOf = o => dims(o.kind, o.size);
const priceOf = (kind, size) => KINDS[kind].pen ? Math.round(KINDS[kind].cost * SIZES[size || 3].cost) : KINDS[kind].cost;
const GROUPS = [
  { id: 'path' },
  { id: 'exhibits', kinds: ['savanna', 'pool', 'aviary', 'reptile', 'jungle', 'arctic'] },
  { id: 'stands', kinds: ['snack', 'gift', 'drink', 'loo'] },
  { id: 'decor', kinds: ['flowers', 'bush', 'bench', 'fountain', 'statue'] },
  { id: 'move' }, { id: 'doze' },
];
const TOOLS = GROUPS.flatMap(g => g.kinds || [g.id]);
const groupOf = k => GROUPS.find(g => g.id === k || g.kinds?.includes(k));
const decor = () => S.things.filter(o => KINDS[o.kind].decor);

// ---------- The map ----------
// 36 x 20 tiles. The bottom row is the road visitors come along; the gate is
// two path tiles above it, and the back room (where the staff keep the
// buttons) sits by it. A short path from the gate comes built.
// Bigger zoos (8 Dec, the testers' ask): the zoo starts on an 18 x 12 plot
// in the middle at the bottom, the size the whole map was before, and the
// land round it is for sale in plots (`LAND`), each one beside land you own.
// The screen shows 20 x 13 tiles, so the land for sale peeks in round the
// first plot (12 x 12 on a phone held upright, so the tiles are bigger for
// a thumb), and it scrolls (`cam`).
const T = 16, W = 36, H = 20, LW = W * T, LH = H * T;
const ROAD = H - 1;
const GATE = [[17, 18], [18, 18]];
const BACK = { x: 13, y: 17, w: 2, h: 2 };
// the plots, and which plot each needs next to it first. Prices go up with
// each one bought (`landCost`). Numbers ours.
const LAND = {
  start: { x: 9, y: 8, w: 18, h: 12 },
  west:  { x: 0, y: 8, w: 9, h: 12, next: ['start'] },
  east:  { x: 27, y: 8, w: 9, h: 12, next: ['start'] },
  north: { x: 9, y: 0, w: 18, h: 8, next: ['start'] },
  nw:    { x: 0, y: 0, w: 9, h: 8, next: ['west', 'north'] },
  ne:    { x: 27, y: 0, w: 9, h: 8, next: ['east', 'north'] },
};
const landAt = (x, y) => Object.keys(LAND).find(k => { const l = LAND[k]; return x >= l.x && x < l.x + l.w && y >= l.y && y < l.y + l.h; });
const owned = (x, y) => (S.land || ['start']).includes(landAt(x, y));
const landCost = () => 150 + 100 * ((S.land || ['start']).length - 1);
const canBuy = k => LAND[k].next?.some(n => S.land.includes(n));
// a file from before the bigger map: everything moves over to the middle plot
function biggerMap(d) {
  const dx = LAND.start.x, dy = LAND.start.y, old = d.path || '';
  const p = Array(W * H).fill('0');
  for (let i = 0; i < old.length; i++) if (old[i] === '1') p[(Math.floor(i / 18) + dy) * W + (i % 18) + dx] = '1';
  d.path = p.join('');
  for (const o of d.things || []) { o.x += dx; o.y += dy; }
  d.land = ['start'];
}
const isGate = (x, y) => GATE.some(([a, b]) => a === x && b === y);
const inBack = (x, y) => x >= BACK.x && x < BACK.x + BACK.w && y >= BACK.y && y < BACK.y + BACK.h;
const starterPath = () => { const p = Array(W * H).fill('0'); for (let y = ROAD - 4; y < ROAD; y++) { p[y * W + GATE[0][0]] = '1'; p[y * W + GATE[1][0]] = '1'; } return p.join(''); };

// ---------- Saves ----------
// Three save files (shared/files.js), the rule for every new game. A file is
// the zoo: money, the day, the paths, everything built, the animals and any
// orders. Sound and the help having opened once are the device's.
const KEY = 'zoo-doom';
const DEF = () => ({ crew: [], letter: false, metGhost: false, day: 1, money: TUNE.start, rep: 0, best: 0, total: 0, gators: 0, path: starterPath(), things: [], animals: [], orders: [], uid: 1, mishaps: {}, land: ['start'] });
const DEV = { sound: true, seenHelp: false, zoom: 1 };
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
  litter: ['......', '.rwr..', 'rwwwr.', '.rww..', '......'],
  poop: ['...N....', '..NnN...', '.NnnnN..', '.NnmnN..', 'NnnnnnN.', 'NnmnnnnN', '.NNNNNN.'],
  doo: ['..kk..', '.tuut.', 'tuuuut', 'tueeut', 'tuuuut', '.tttt.'],
  cushion: ['..cccc...', '.cccccc..', 'ccwcccccc', 'cccccccRR', '.cccccc..', '..cccc...'],
  gull: ['......ww.', '.....wkwo', '.....www.', 'gg..wwww.', '.gggwwww.', '..wwwwww.', '....o.o..'],
  cloud: ['..gggg..', '.gwwwgg.', 'gwwwwwgg', 'gggggggg', '.i.i.i..', 'i.i.i...'],
  duck: ['....YY..', '...YYkoo', '....YY..', 'YYYYYY..', '.YYYYY..', '..YYY...'],
  bee: ['.ww..', 'YkYkk', '.YkY.'],
  splat: ['..nn..n', '.nnnnn.', 'nnNnnnn', '.nnnnNn', 'n.nn...'],
  kid: ['.hh.', '.ss.', 'cccc', '.cc.', '.dd.', '.d.d'],
  spook: ['.www.', 'wwwww', 'wkwkw', 'wwwww', 'wwwww', 'w.w.w'],
  snow: ['..ww..', '.wwiw.', 'wwwwww', 'iwwwwi'],
  snowman: ['.kkk.', 'kkkkk', '.wkw.', '.wow.', 'wwkww', 'wwwww', '.www.'],
  skunk: ['.......kk', 'kk....kwk', 'kwk..kkkk', 'kwwkkkkk.', '.kwwwwkk.', '..kkkkk..', '..k.k.k..'],
  elephant: ['...gggggg...', '..gggggggg..', '.ggGggggggGg', '.gGGggggggkg', '.ggGgggggggg', '.gggggggggGg', '.gg.gg.gg..g', '.gg.gg.gg...'],
  meerkat: ['.uu.', 'ukuu', '.uu.', '.ut.', '.ut.', '.uu.', 'u..u'],
  flamingo: ['..cc..', '.cckc.', '..ccok', '..c...', '..c...', 'cccc..', '.ccc..', '..k...', '..k...', '..k...'],
  toucan: ['..kkk...', '.kwkFFoo', '.kwwkFo.', '.kkkk...', '.kkkk...', '..kk....', '..n.n...'],
  chameleon: ['.....xx..', '....xxkx.', 'xxxxxxxx.', '.xxxxxxx.', 'x.x...x..', 'xx.......'],
  monkey: ['...nnn..', '..ntttn.', '..tktk..', '...tt...', '.nnnnn..', 'n.nnn.n.', '..n.n...', '.n...n..'],
  gorilla: ['...kkkk...', '..kGGGGk..', '..kGkGkk..', '..kkGGkk..', '.kkkkkkkk.', 'kk.kkkk.kk', 'k..kkkk..k', '...kk.kk..'],
  tiger: ['........oo..', '.......ooko.', 'o......ooooo', '.o.....owoo.', '..okokokoo..', '..oookokoo..', '..okokokoo..', '..o.o..o.o..', '..k.k..k.k..'],
  sloth: ['NNNNNNNNN', '.n.....n.', '.nuuuuun.', 'nutkutkun', '.nuuuuun.', '..nnnnn..'],
  polarbear: ['.........ww.', '........wwkw', '.wwwwwwwwwww', 'wwwwwwwwwwk.', 'wwwwwwwwww..', '.ww.ww.ww...', '.ww.ww.ww...'],
  arcticfox: ['.......w.w', '.......wwk', 'ww....wwww', '.ww.wwwww.', '..wwwwww..', '..w.w.w.w.'],
  walrus: ['........nnn.', '.......nnknn', '.......nwnwn', '......nnwnw.', '..nnnnnnn...', '.nnnnnnnn...', 'nn..n....n..'],
  fruit: ['...e....', '..rr.YY.', '.rrrrYYY', '.rrrr.YY', '..rr....'],
  bugs: ['k.k..', '.kk..', 'kkkk.', '.kk.k', 'k..k.'],
  ropes: ['nnnnnnn', '.n...n.', '.n...n.', '.nnnnn.', '.n...n.', '.n...n.'],
  cave: ['..GGGG..', '.GggggG.', 'GggkkggG', 'GgkkkkgG', 'GgkkkkgG'],
  popcorn: ['.YwY.', 'YwYwY', 'rwrwr', 'rwrwr', 'rwrwr', '.rwr.'],
  hotdog: ['......', '.mmmm.', 'mrrrrm', 'myyyym', '.mmmm.'],
  soda: ['..k.', '.rr.', 'rwwr', 'rrrr', 'rwwr', 'rrrr'],
  smoothie: ['...k', '.ppk', 'pPpp', 'pppp', '.pp.', '.pp.'],
  hat: ['......', '..rr..', '.rrrr.', '.rrrr.', 'rrrrrr', 'rwwwwr'],
  balloon: ['.rr.', 'rrwr', 'rrrr', 'rrrr', '.rr.', '..k.', '.k..', '..k.'],
  toilet: ['.wwww.', '.wkkw.', '.wwww.', 'wwwwww', 'wkkkkw', '.wwww.', '..ww..', '.wwww.'],
  lemonade: ['...q..', '.wwqw.', '.wYYw.', '.wYYw.', '.wYYw.', '.wwww.'],
  flowers: ['.r.c.Y.', 'rYrcYcY', '.r.c.Y.', '.e.e.e.', 'EeEeEeE'],
  bush: ['..eee..', '.eEeee.', 'eeeEeEe', 'eEeeeee', '.eeEee.'],
  bench: ['nnnnnnnn', 'NNNNNNNN', 'nnnnnnnn', 'G......G', 'G......G'],
  fountain: ['...i...', '..iqi..', '.i.q.i.', 'ggqqqgg', 'gbbbbbg', 'ggggggg'],
  crate: ['nnnnnnnn', 'nNNNNNNn', 'nNnNNnNn', 'nNNnnNNn', 'nNNnnNNn', 'nNnNNnNn', 'nNNNNNNn', 'nnnnnnnn'],
};
// visitors come in a few colours each (the sprite cache goes by the colour
// object, so these are made once)
const SKIN = ['#f0c8a0', '#d9a07a', '#a8714a', '#7a4e2e'], HAIR = ['#4a3020', '#1b1410', '#d8b050', '#a04a20', '#8a8a8a'], SHIRT = ['#e86a8a', '#3a8fd0', '#f2c230', '#5aa83a', '#9a6ad0', '#f08a24', '#e8e0d0'];
const PALS = Array.from({ length: 12 }, (_, i) => ({ ...C, s: SKIN[i % 4], h: HAIR[(i * 3) % 5], c: SHIRT[(i * 5) % 7], d: ['#2c3e6e', '#4a4038', '#2f5a3a'][i % 3] }));
const SICK = { ...C, s: '#9ccf5a', h: '#4a3020', c: '#e8e0d0' };
const UNCLE = { ...C, h: '#e8e0d0', c: '#c7a26a', d: '#6b4a2a' };
const STAFF = { ...C, c: '#2f8a4a', h: '#f2c230', s: '#e8b890' };
// the crew's uniforms: khaki keepers, blue janitors
const KEEPER = { ...C, c: '#b89a48', h: '#3d6a2c', d: '#6a5a3a' };
const JANITOR = { ...C, c: '#4a6ab0', h: '#5a4038', d: '#2c3e6e' };
const VET = { ...C, c: '#f4f4f0', h: '#3a2a20', d: '#3a5a8a' };
const STONE = { ...C, u: '#8a8680', w: '#b8b4ac', k: '#4a4a4a', g: '#6e6a64' };
const spr = (k, o = {}) => RDG.sprite(ART[k], o.colors || C, { flip: !!o.flip });
function picSrc(k, colors = C) {
  const s = spr(k, { colors }); const n = Math.max(s.width, s.height);
  const c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').drawImage(s, Math.floor((n - s.width) / 2), Math.floor((n - s.height) / 2));
  return c.toDataURL();
}
const ICON = { path: 'pathIcon', savanna: 'zebra', pool: 'sealion', aviary: 'parrot', reptile: 'snake', jungle: 'monkey', arctic: 'polarbear', snack: 'ice', gift: 'teddy', drink: 'lemonade', loo: 'toilet', flowers: 'flowers', bush: 'bush', bench: 'bench', fountain: 'fountain', statue: 'uncle', move: 'move', doze: 'doze' };

// ---------- Map helpers ----------
const isPath = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (S.path[y * W + x] === '1' || isGate(x, y));
const setPath = (x, y, on) => { const a = S.path.split(''); a[y * W + x] = on ? '1' : '0'; S.path = a.join(''); };
const thingById = id => S.things.find(o => o.id === id);
const inThing = (o, x, y) => { const k = dimsOf(o); return x >= o.x && x < o.x + k.w && y >= o.y && y < o.y + k.h; };
const thingAt = (x, y) => S.things.find(o => inThing(o, x, y));
const walkable = (x, y) => x >= 0 && x < W && y >= 0 && y < H && (y === ROAD || isPath(x, y));
// skip: the thing being moved, which can land over where it stands now
const freeTile = (x, y, skip) => x >= 0 && x < W && y >= 0 && y < ROAD && owned(x, y) && !isGate(x, y) && !inBack(x, y) && (!thingAt(x, y) || thingAt(x, y) === skip) && !isPath(x, y);
function canPlace(kind, x, y, skip, size) {
  if (kind === 'path') return freeTile(x, y);
  const k = dims(kind, size);
  for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (!freeTile(x + i, y + j, skip)) return false;
  return true;
}
// the path tiles next to a thing, where visitors stand to look
function viewTiles(o) {
  const k = dimsOf(o), out = [];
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
const loos = () => S.things.filter(o => KINDS[o.kind].loo);

// How an animal feels: its home, its food and the thing it likes. On a heat
// wave an animal with no water or shade feels it, except the reptiles, who
// like it hot.
// The exhibit designer (12 Dec, the testers: "place rocks and land and
// water and plants"). An exhibit's floor is a grid of half-tile squares
// (`o.paint`, a string, '.' for the kind's own floor), so a medium one is
// 6 x 6. Painted water, rocks and plants count as the water hole, rocks
// and tree an animal likes (`has`), and water, plants and ice keep them
// cool in a heat wave, so designing is another way to make them happy.
const PAINTS = ['g', 's', 'w', 'r', 't', 'i', '.'];
const PAINT_FOR = { water: 'w', rocks: 'r', tree: 't' };
const cells = o => sizeOf(o) * 2;
const paintOf = o => (o.paint && o.paint.length === cells(o) ** 2) ? o.paint : '.'.repeat(cells(o) ** 2);
const painted = (o, ch) => paintOf(o).includes(ch);
const has = (o, f) => !!o.extras[f] || (PAINT_FOR[f] && painted(o, PAINT_FOR[f]));
function cool(o) { return o.kind === 'pool' || o.kind === 'arctic' || has(o, 'water') || has(o, 'tree') || painted(o, 'i'); }
function mood(a) {
  const o = thingById(a.home); if (!o) return 0;
  const A = ANIMALS[a.sp];
  let m = (o.kind === A.home) + fedOk(o, A.food) + has(o, A.likes);
  if (D && D.heat === 'hot' && !cool(o) && A.home !== 'reptile' && !D.iced) m--;
  if (crowded(o)) m--;
  if (dirty(o)) m--;
  if (a.sick) m--;
  return clamp(m, 0, 3);
}
// what a sad animal is thinking about: the first thing it's missing
function wants(a) {
  const o = thingById(a.home), A = ANIMALS[a.sp];
  if (o.kind !== A.home) return 'home:' + A.home;
  if (crowded(o)) return 'crowd';
  if (dirty(o)) return 'poop';
  if (a.sick) return 'sick';
  if (!fedOk(o, A.food)) return A.food;
  if (!has(o, A.likes)) return A.likes;
  if (D && D.heat === 'hot' && !cool(o)) return 'water';
  return null;
}

// ---------- The screen ----------
// cx is let, not const: the picture book borrows the drawing code by
// pointing cx at its own canvas for a moment (`onBook`)
const cv = $('#cv');
let cx = cv.getContext('2d');
cv.setAttribute('aria-label', t('map'));
// The view: VW x VH tiles of the map (not always whole), from cam, in map
// pixels. Full screen since 8 Dec (Randi: "i feel like it could be full
// screen"): the canvas is the whole window, and the bar on top and the tool
// panel (on the right, or along the bottom of a phone held upright) float
// over it. `IN` is how much of the view they cover, in map pixels, so the
// camera can scroll the map's edges out from under them and centres in the
// part that's left.
let VW = 20, VH = 13;
const cam = { x: 0, y: 0 }, IN = { t: 0, r: 0, b: 0 };
function camClamp() {
  const fit = (v, lo, hi) => hi < lo ? (lo + hi) / 2 : clamp(v, lo, hi);
  cam.x = Math.round(fit(cam.x, 0, LW - VW * T + IN.r));
  cam.y = Math.round(fit(cam.y, -IN.t, LH - VH * T + IN.b));
}
function camOn(x, y) { cam.x = x * T - (VW * T - IN.r) / 2; cam.y = y * T - (VH * T + IN.t - IN.b) / 2; camClamp(); }
// keep a tile in view, a tile or two from the edge (the keyboard cursor)
function camKeep(x, y) {
  const m = 2 * T, X = x * T, Y = y * T;
  if (X < cam.x + m) cam.x = X - m; if (X + T > cam.x + VW * T - IN.r - m) cam.x = X + T - VW * T + IN.r + m;
  if (Y < cam.y + IN.t + m) cam.y = Y - IN.t - m; if (Y + T > cam.y + VH * T - IN.b - m) cam.y = Y + T - VH * T + IN.b + m;
  camClamp();
}
// Scale: about 14 tiles across the short side of the window, and never
// under 2 screen pixels a game pixel (32 px tiles on a phone, for a thumb),
// times the zoom (11 Dec, Randi: "its hard to see some things"): the + and
// - buttons, the + and - keys, a pinch, or the mouse wheel with Ctrl (a
// trackpad pinch). It's the device's (`S.zoom`), and never under 1 screen
// pixel a game pixel. ZOOM's range is ours.
let SCALE = 2;
const ZOOM = { min: .5, max: 3, steps: [.5, .75, 1, 1.5, 2, 3] };
function resize() {
  const w = innerWidth, h = innerHeight;
  SCALE = Math.max(1, Math.max(2, Math.min(w, h) / (14 * T)) * (S.zoom || 1));
  cv.width = Math.ceil(w / SCALE); cv.height = Math.ceil(h / SCALE);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  VW = cv.width / T; VH = cv.height / T; cx.imageSmoothingEnabled = false;
  insets();
}
// zoom about a point on the screen (the middle of it if none), keeping the
// spot of the map under it in place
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
  // land not bought yet: long grass, a few trees, darker, and a sign
  for (const k of Object.keys(LAND)) {
    if (S.land.includes(k)) continue;
    const l = LAND[k], h = l.y + l.h > ROAD ? ROAD - l.y : l.h;
    g.fillStyle = 'rgba(20,40,10,.32)'; g.fillRect(l.x * T, l.y * T, l.w * T, h * T);
    for (let i = 0; i < l.w * h / 5; i++) { const x = l.x * T + (i * 53 % (l.w * T)), y = l.y * T + (i * 29 % (h * T)); g.fillStyle = '#4e8a36'; g.fillRect(x, y, 1, 4); g.fillRect(x + 2, y + 1, 1, 3); }
    for (let i = 0; i < l.w * h / 24; i++) g.drawImage(spr('tree'), l.x * T + (i * 71 % (l.w * T - 10)), l.y * T + (i * 43 % (h * T - 10)));
    const sx = (l.x + l.w / 2) * T - 18, sy = (l.y + h / 2) * T - 8, price = '$' + landCost();
    g.fillStyle = '#4e2d14'; g.fillRect(sx + 16, sy + 12, 3, 10);
    g.fillStyle = '#1b1410'; g.fillRect(sx - 1, sy - 1, 38, 15); g.fillStyle = '#fbf8ef'; g.fillRect(sx, sy, 36, 13);
    RDG.text(g, t('land.sale'), sx + 2, sy + 1, '#d0453a'); RDG.text(g, price, sx + 18 - RDG.textWidth(price) / 2, sy + 7, '#1b1410');
  }
  // the edge of the zoo: a hedge where owned land meets land for sale
  for (let y = 0; y < ROAD; y++) for (let x = 0; x < W; x++) {
    if (!owned(x, y)) continue;
    g.fillStyle = '#2f6b22';
    if (x > 0 && !owned(x - 1, y)) g.fillRect(x * T, y * T, 2, T);
    if (x < W - 1 && !owned(x + 1, y)) g.fillRect(x * T + T - 2, y * T, 2, T);
    if (y > 0 && !owned(x, y - 1)) g.fillRect(x * T, y * T, T, 2);
  }
  // the fence along the road, open at the gate
  for (let x = 0; x < W; x++) {
    if (isGate(x, ROAD - 1)) continue;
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
const cur = { x: 17, y: 14, on: false };   // the keyboard cursor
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
const toolCost = k => k === 'path' ? TUNE.path : k === 'doze' || k === 'move' ? 0 : priceOf(k, exSize);
function buildPanel() {
  $('#panel').hidden = false; $('#zoom').hidden = false; zoomButtons();
  $('#tools').hidden = mode !== 'build'; $('#dayinfo').hidden = mode !== 'day'; if (mode !== 'build') $('#kinds').hidden = true;
  if (mode === 'build') {
    renderTools();
    $('#acts').innerHTML = `<button class="btn go" type="button" id="openBtn">${t('open')}</button>`;
  } else if (mode === 'day') {
    // closing early (12 Dec, the testers' ask): the day ends now, so fewer
    // visitors come, and wages and food are the same as a whole day
    $('#acts').innerHTML = `<button class="btn" type="button" id="closeBtn">${t('closeEarly')}</button>`;
  } else $('#acts').innerHTML = '';
}
// the groups, and under them the kinds of the open group. A group remembers
// the kind last picked in it (`lastIn`).
let group = null;
const lastIn = {};
const toolBtn = (k, attrs) => `<button class="tool" type="button" ${attrs} aria-pressed="${tool === k}"><img src="${picSrc(ICON[k], k === 'statue' ? STONE : C)}" alt="">${t('tools.' + k)}<span class="cost">${!toolCost(k) ? '' : t('costEach', { c: toolCost(k) })}</span></button>`;
function renderTools() {
  const had = document.activeElement?.closest('#panel') && document.activeElement.dataset;
  $('#tools').innerHTML = GROUPS.map((g, i) => g.kinds
    ? `<button class="tool" type="button" data-group="${g.id}" aria-expanded="${group === g.id}" aria-pressed="${groupOf(tool) === g}" aria-keyshortcuts="${i + 1}"><img src="${picSrc(ICON[lastIn[g.id] || g.kinds[0]], lastIn[g.id] === 'statue' ? STONE : C)}" alt="">${t('groups.' + g.id)}<span class="cost">▾</span></button>`
    : toolBtn(g.id, `data-tool="${g.id}" aria-keyshortcuts="${i + 1}"`)).join('');
  const open = GROUPS.find(g => g.id === group && g.kinds);
  $('#kinds').hidden = !open;
  // the Exhibits row starts with the three sizes; the prices under the kinds follow the size picked
  const sizes = open?.id === 'exhibits' ? `<div class="sizes" role="group" aria-label="${t('sizeLabel')}">${[2, 3, 4].map(n => `<button class="tool size" type="button" data-size="${n}" aria-pressed="${exSize === n}"><b>${n}×${n}</b>${t('sizes.' + n)}<span class="cost">${t('sizeHolds', { n: SIZES[n].cap })}</span></button>`).join('')}</div>` : '';
  $('#kinds').innerHTML = open ? sizes + open.kinds.map(k => toolBtn(k, `data-tool="${k}"`)).join('') : '';
  if (had) { const f = $('#panel').querySelector(had.tool ? `[data-tool="${had.tool}"]` : had.group ? `[data-group="${had.group}"]` : null); f?.focus({ preventScroll: true }); }
}
function pickGroup(id) {
  const g = GROUPS.find(x => x.id === id); if (!g) return;
  if (!g.kinds) { group = null; return setTool(tool === id ? null : id); }
  // the same group again steps to its next kind, so number keys reach them all
  if (group === id && groupOf(tool) === g) { const i = g.kinds.indexOf(tool); return setTool(g.kinds[(i + 1) % g.kinds.length]); }
  group = id; setTool(lastIn[id] || g.kinds[0]);
}
$('#panel').addEventListener('click', e => {
  const sb = e.target.closest('[data-size]');
  if (sb) { exSize = +sb.dataset.size; renderTools(); return; }
  const gb = e.target.closest('[data-group]');
  if (gb) { const g = gb.dataset.group; if (group === g) { group = null; setTool(null); } else pickGroup(g); return; }
  const b = e.target.closest('[data-tool]'); if (!b) return;
  setTool(tool === b.dataset.tool ? null : b.dataset.tool);
});
function setTool(k) {
  tool = k; moving = null;
  const g = k && groupOf(k);
  if (g?.kinds) { group = g.id; lastIn[g.id] = k; } else if (k) group = null;
  if (k === 'move') say(t('movePick'), picSrc(ICON.move), 2000);
  if (mode === 'build') renderTools();
}
$('#acts').addEventListener('click', e => { if (e.target.closest('#openBtn')) openGates(); else if (e.target.closest('#closeBtn') && mode === 'day' && !cardOpen()) endDay(); });

// ---------- Building ----------
function place(x, y) {
  if (tool === 'doze') return doze(x, y);
  if (tool === 'move') return moveTap(x, y);
  const kind = tool, cost = toolCost(kind);
  const size = KINDS[kind]?.pen ? exSize : undefined;
  if (kind !== 'path') { const k = dims(kind, size); x -= Math.floor((k.w - 1) / 2); y -= Math.floor((k.h - 1) / 2); }
  if (!canPlace(kind, x, y, null, size)) { if (kind !== 'path' || !isPath(x, y)) say(t('cantHere')); return; }
  if (S.money < cost) { say(t('cantAfford')); SFX.bad(); return; }
  S.money -= cost;
  if (kind === 'path') { setPath(x, y, true); groundDirty = true; }
  else {
    const o = { id: newId(), kind, x, y };
    if (KINDS[kind].pen) { o.food = {}; o.extras = {}; o.sign = null; o.size = size; }
    else if (KINDS[kind].stand) { o.staff = null; o.campfire = false; }
    else if (KINDS[kind].loo) o.dirt = 0;
    S.things.push(o);
    if (!KINDS[kind].decor && !reachable(o)) say(t('needPath'));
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
  const k = dimsOf(o), nx = x - Math.floor((k.w - 1) / 2), ny = y - Math.floor((k.h - 1) / 2);
  if (!canPlace(o.kind, nx, ny, o, o.size)) {
    if (at && at !== o) { moving = at.id; SFX.place(); return say(t('moveDrop', { k: t('kinds.' + at.kind) }), null, 2000); }
    return say(t('cantHere'));
  }
  o.x = nx; o.y = ny; moving = null;
  SFX.place(); save();
  if (!KINDS[o.kind].decor && !reachable(o)) say(t('needPath'));
}
function doze(x, y) {
  if (isGate(x, y)) return say(t('gateStays'));
  const o = thingAt(x, y);
  // a decoration just comes up, half back
  if (o && KINDS[o.kind].decor) { S.money += Math.floor(KINDS[o.kind].cost / 2); S.things = S.things.filter(x => x !== o); SFX.place(); save(); hud(); return; }
  if (o) {
    const back = Math.floor(priceOf(o.kind, o.size) / 2), who = animalsIn(o).length || ordersFor(o).length;
    openCard(`<h2 id="cardTitle">${t('takeDown')}</h2><p>${t('takeDownAsk', { k: t('kinds.' + o.kind), who: who ? t('takeDownWho') : '', c: back })}</p>
      <div class="row"><button class="btn" data-act="close">${t('cancel')}</button><button class="btn go" data-act="doze" data-id="${o.id}">${t('takeDown')}</button></div>`);
    return;
  }
  if (isPath(x, y)) { setPath(x, y, false); groundDirty = true; SFX.place(); save(); }
}
function dozeThing(id) {
  const o = thingById(id); if (!o) return;
  S.money += Math.floor(priceOf(o.kind, o.size) / 2);
  // an order still on the truck is paid back
  for (const r of ordersFor(o)) S.money += ANIMALS[r.sp].cost;
  S.orders = S.orders.filter(r => r.home !== id);
  S.animals = S.animals.filter(a => a.home !== id);
  S.things = S.things.filter(x => x !== o);
  save(); hud(); closeCard();
}

function landCard(k) {
  const c = landCost();
  if (!canBuy(k)) return say(t('land.far'));
  openCard(`<h2 id="cardTitle">${t('land.title')}</h2><p>${t('land.ask', { c })}</p>
    <div class="row"><button class="btn" data-act="close">${t('cancel')}</button><button class="btn go" data-act="buyLand" data-k="${k}"${S.money < c ? ' disabled' : ''}>${t('land.buy')} · ${t('costEach', { c })}</button></div>`);
}
function buyLand(k) {
  const c = landCost();
  if (S.land.includes(k) || !canBuy(k) || S.money < c) return;
  S.money -= c; S.land.push(k); groundDirty = true;
  SFX.coin(); save(); hud(); closeCard(); say(t('land.sold'));
}
// The staff room: who works here, and someone who'd like each job.
function crewCard(keep) {
  S.apps = S.apps || {};
  for (const job of ['keeper', 'janitor', 'vet']) if (!S.apps[job]) S.apps[job] = crewApplicant(job);
  const pal = c => palOf(c.job);
  const row = c => {
    const home = c.at != null && thingById(c.at);
    return `<div class="crewRow"><img src="${picSrc('person', pal(c))}" alt=""><div><b>${c.name}</b>, ${t('crew.jobs.' + c.job)} · ${t('crew.level', { n: lvl(c) })} ${'★'.repeat(lvl(c))} · ${t('crew.wageLine', { c: crewWage(c) })}<br><span class="soft">${t('crew.quirks.' + c.q + '.what')}</span>${c.job === 'keeper' ? `<br>${t('crew.looks', { k: home ? t('kinds.' + home.kind) : t('crew.anywhere') })} <button class="btn small" data-act="crewAt" data-cid="${c.id}">${t('crew.change')}</button>` : ''}</div><button class="btn small" data-act="crewFire" data-cid="${c.id}">${t('crew.letGo')}</button></div>`;
  };
  const app = job => { const a = S.apps[job]; return `<div class="crewRow"><img src="${picSrc('person', palOf(job))}" alt=""><div><b>${t('crew.jobs.' + job)}</b>: ${t('crew.jobWhat.' + job)}<br>${t('crew.wants', { n: a.name, j: t('crew.jobs.' + job).toLowerCase(), line: t('crew.quirks.' + a.q + '.line') })}<br><span class="soft">${t('crew.quirks.' + a.q + '.what')}</span></div></div>
    <div class="row"><button class="btn" data-act="crewNext" data-job="${job}">${t('crew.other')}</button><button class="btn go" data-act="crewHire" data-job="${job}">${t('crew.hire', { n: a.name, c: crewWage({ job }) })}</button></div>`; };
  openCard(`<h2 id="cardTitle">${t('crew.title')}</h2>${S.crew.length ? S.crew.map(row).join('') : `<p class="soft">${t('crew.none')}</p>`}
    <h3>${t('crew.jobs.keeper')}</h3>${app('keeper')}<h3>${t('crew.jobs.janitor')}</h3>${app('janitor')}<h3>${t('crew.jobs.vet')}</h3>${app('vet')}
    <div class="row"><button class="btn go" data-act="close">${t('close')}</button></div>`, '.btn.go', keep);
}
// Tapping something with no tool picked opens its card; land for sale offers itself.
function tapBuild(x, y) {
  if (!tool && inBack(x, y)) return crewCard();
  if (y < ROAD && !owned(x, y) && landAt(x, y)) return landCard(landAt(x, y));
  if (tool) return place(x, y);
  const o = thingAt(x, y);
  if (o && KINDS[o.kind].pen) exhibitCard(o);
  else if (o && KINDS[o.kind].stand) standCard(o);
  else if (o && KINDS[o.kind].loo) say(t(dirty(o) ? 'loo.messy' : 'loo.clean'), picSrc('toilet'), 2400);
  else if (o) say(t('tools.' + o.kind), picSrc(ICON[o.kind], o.kind === 'statue' ? STONE : C), 1400);
}

// ---------- Exhibit and stand cards ----------
function exhibitCard(o, keep) {
  const here = animalsIn(o), coming = ordersFor(o), room = capOf(o) - here.length - coming.length;
  // the animals are buttons: tapping one moves it to another exhibit (`moveCard`)
  const who = here.length ? `<p class="soft">${t('tapToMove')}</p><div class="grid">${here.map(a => `<button class="pick" type="button" data-act="pickAnimal" data-aid="${a.id}" data-id="${o.id}"><img src="${picSrc(a.sp)}" alt="">${ANIMALS[a.sp].s}<span class="cost">${t('moods.' + mood(a))}</span></button>`).join('')}</div>` : `<p class="soft">${t('nobody')}</p>`;
  const truck = coming.length ? `<p>${t('onTruck')}</p><div class="who">${coming.map(r => `<img src="${picSrc(r.sp)}" alt="${ANIMALS[r.sp].s}">`).join('')}</div><div class="row"><button class="btn" data-act="unorder" data-id="${o.id}">${t('cancelOrder')}</button></div>` : '';
  const shopBtn = sp => `<button class="pick" type="button" data-act="order" data-sp="${sp}" data-id="${o.id}"${room <= 0 || S.money < ANIMALS[sp].cost ? ' disabled' : ''}><img src="${picSrc(sp)}" alt="">${ANIMALS[sp].s}<span class="cost">${t('costEach', { c: ANIMALS[sp].cost })}</span></button>`;
  const shop = SPECIES.filter(sp => ANIMALS[sp].home === o.kind).map(shopBtn).join('');
  const elsewhere = SPECIES.filter(sp => ANIMALS[sp].home !== o.kind).map(shopBtn).join('');
  const food = FOODS.map(f => `<button class="pick" type="button" data-act="food" data-f="${f}" data-id="${o.id}" aria-pressed="${!!o.food[f]}"><img src="${picSrc(f)}" alt="">${t('foods.' + f)}<span class="cost">${t('foodCost', { c: TUNE.food })}</span></button>`).join('');
  const byPaint = f => !o.extras[f] && has(o, f);
  const stuff = EXTRAS.map(f => `<button class="pick" type="button" data-act="extra" data-f="${f}" data-id="${o.id}" aria-pressed="${has(o, f)}"${byPaint(f) || (!o.extras[f] && S.money < TUNE.extra) ? ' disabled' : ''}><img src="${picSrc(f)}" alt="">${t('extras.' + f)}<span class="cost">${byPaint(f) ? t('painted') : t('stuffCost', { c: TUNE.extra })}</span></button>`).join('');
  const sign = o.sign ? `<p>${t('signSays', { a: ANIMALS[o.sign].a })}</p><div class="row"><button class="btn" data-act="unsign" data-id="${o.id}">${t('takeSign')}</button></div>` : '';
  openCard(`<h2 id="cardTitle">${t('kinds.' + o.kind)}</h2>${sign}<h3>${t('inHere')}</h3>${crowded(o) ? `<p class="warn">${t('crowded', { n: animalsIn(o).length, m: capOf(o) })}</p>` : ''}${dirty(o) ? `<p class="warn">${t('dirty')}</p>` : ''}${sickIn(o).length ? `<p class="warn">${sickIn(o).length === 1 ? t('ill.one') : t('ill.some', { n: sickIn(o).length })}</p><div class="row start"><button class="btn" data-act="medicine" data-id="${o.id}"${S.money < TUNE.medicine * sickIn(o).length ? ' disabled' : ''}>${t('ill.medicine', { c: TUNE.medicine * sickIn(o).length })}</button></div>` : ''}${who}${truck}
    <h3>${t('order')}</h3>${room <= 0 ? `<p class="soft">${t('full')}</p>` : ''}<div class="grid">${shop}</div>
    <details class="else"><summary>${t('orderElse')}</summary><div class="grid">${elsewhere}</div></details>
    <h3>${t('food')}</h3><div class="grid">${food}</div>
    <h3>${t('stuff')}</h3><div class="row start"><button class="btn" data-act="design" data-id="${o.id}">${t('design.btn')}</button></div><div class="grid">${stuff}</div>
    <div class="row"><button class="btn go" data-act="close">${t('close')}</button></div>`, 'button.pick', keep);
}
// Where an animal can go: every other exhibit, its own kind of home first.
// A full one offers a swap (`swapCard`, 9 Dec, the testers: a lion stuck in
// the pool couldn't go home while the savanna was full); one full of
// animals still on the truck can't, so it's greyed out. Free, and only between days, since the cards
// only open in build. A mishap animal keeps its `oops`, so moving it into a
// home it likes still earns the bonus at closing.
function moveCard(a, from) {
  const A = ANIMALS[a.sp], others = exhibits().filter(o => o.id !== from.id);
  others.sort((p, q) => (q.kind === A.home) - (p.kind === A.home));
  const btn = o => {
    const n = animalsIn(o).length + ordersFor(o).length, full = n >= capOf(o), none = full && !animalsIn(o).length;
    return `<button class="pick" type="button" data-act="${full ? 'swapIn' : 'moveTo'}" data-aid="${a.id}" data-to="${o.id}" data-id="${from.id}"${none ? ' disabled' : ''}><img src="${picSrc(ICON[o.kind])}" alt="">${t('kinds.' + o.kind)}${o.kind === A.home ? `<span class="cost">${t('itsHome')}</span>` : ''}<span class="cost">${none ? t('fullShort') : full ? t('swapShort') : t('holds', { n, m: capOf(o) })}</span></button>`;
  };
  openCard(`<h2 id="cardTitle">${t('moveTitle', { a: A.s })}</h2><img class="bigpic" src="${picSrc(a.sp)}" alt="">${others.length ? `<p>${t('moveAsk')}</p><div class="grid">${others.map(btn).join('')}</div>` : `<p class="soft">${t('noOther')}</p>`}
    <div class="row"><button class="btn" data-act="sellAnimal" data-aid="${a.id}" data-id="${from.id}">${t('sellAnimal', { c: sellPrice(a) })}</button><button class="btn go" data-act="moveBack" data-id="${from.id}">${t('back')}</button></div>`, 'button.pick:not(:disabled)', false, 'moveBack');
}
// Selling (9 Dec, the testers: a crowded exhibit, or "sell off some
// alligators"): half what it costs to order, `TUNE.resell`.
const sellPrice = a => Math.round(ANIMALS[a.sp].cost * TUNE.resell);
// a full exhibit: pick which of its animals trades places, the ones who'd
// rather live where this one lives now first
function swapCard(a, from, to) {
  const A = ANIMALS[a.sp], them = animalsIn(to).sort((p, q) => (ANIMALS[q.sp].home === from.kind) - (ANIMALS[p.sp].home === from.kind));
  openCard(`<h2 id="cardTitle">${t('swapTitle', { a: A.s })}</h2><img class="bigpic" src="${picSrc(a.sp)}" alt=""><p>${t('swapAsk')}</p>
    <div class="grid">${them.map(b => `<button class="pick" type="button" data-act="swapWith" data-aid="${a.id}" data-bid="${b.id}" data-id="${from.id}"><img src="${picSrc(b.sp)}" alt="">${ANIMALS[b.sp].s}${ANIMALS[b.sp].home === from.kind ? `<span class="cost">${t('itsHome')}</span>` : ''}</button>`).join('')}</div>
    <div class="row"><button class="btn go" data-act="pickAnimal" data-aid="${a.id}" data-id="${from.id}">${t('back')}</button></div>`, 'button.pick', false, 'pickAnimal');
}
// The designer: the exhibit drawn big on its own canvas, a row of things to
// paint, and a tap or a drag paints squares. Each square costs `TUNE.paint`;
// clearing is free and gives nothing back.
let brush = 'w';
function designCard(o) {
  const n = cells(o), P = sizeOf(o) * T, likes = [...new Set(animalsIn(o).map(a => ANIMALS[a.sp].likes))];
  openCard(`<h2 id="cardTitle">${t('design.title', { k: t('kinds.' + o.kind) })}</h2>
    <p>${t('design.help', { c: TUNE.paint })}</p>
    <p class="soft">${likes.length ? t('design.likes', { l: likes.map(l => t('extras.' + l)).join(', ') }) : t('design.nobody')}</p>
    <div class="paints" role="group">${PAINTS.map(ch => `<button class="pick" type="button" data-act="brush" data-k="${ch}" data-id="${o.id}" aria-pressed="${brush === ch}"><canvas class="sw" width="8" height="8" data-sw="${ch}"></canvas>${t('design.paints.' + (ch === '.' ? 'clear' : ch))}<span class="cost">${t('design.counts.' + (ch === '.' ? 'clear' : ch))}</span></button>`).join('')}</div>
    <canvas class="designer" id="designer" width="${P}" height="${P}"></canvas>
    <div class="row"><button class="btn go" data-act="designDone" data-id="${o.id}">${t('design.done')}</button></div>`, '.btn.go', false, 'designDone');
  for (const c of document.querySelectorAll('#card canvas.sw')) { const g = c.getContext('2d'); g.fillStyle = '#d8d0b0'; g.fillRect(0, 0, 8, 8); drawSquare(g, c.dataset.sw, 0, 0, 0); }
  const dc = $('#designer'), dg = dc.getContext('2d'); dg.imageSmoothingEnabled = false;
  const redraw = () => { dg.clearRect(0, 0, P, P); drawExhibit(o, performance.now(), dg, 0, 0); for (const a of animalsIn(o).slice(0, 6)) { const r = animalHome(a), s = spr(a.sp); dg.drawImage(s, Math.round(r.px - s.width / 2), Math.round(r.py - s.height)); } };
  const at = e => { const r = dc.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; };
  const paintAt = e => {
    const [i, j] = at(e); if (i < 0 || j < 0 || i >= n || j >= n) return;
    const p = paintOf(o).split(''), k = j * n + i;
    if (p[k] === brush) return;
    if (brush !== '.') { if (S.money < TUNE.paint) { say(t('cantAfford')); return; } S.money -= TUNE.paint; }
    p[k] = brush; o.paint = p.join(''); hud(); redraw();
  };
  let down = false;
  dc.addEventListener('pointerdown', e => { down = true; try { dc.setPointerCapture(e.pointerId); } catch (err) { } paintAt(e); });
  dc.addEventListener('pointermove', e => { if (down) paintAt(e); });
  ['pointerup', 'pointercancel'].forEach(ev => dc.addEventListener(ev, () => { if (down) { down = false; save(); } }));
  redraw();
}
function standCard(o, keep) {
  let body;
  const what = st => `<p class="soft">${t('quirks.' + quirk(st) + '.what', { c: QUIRK.snackyWage })}</p>`;
  if (o.staff) body = `<p>${t('runBy', { n: o.staff.name })}</p>${what(o.staff)}${o.campfire ? `<p>${t('campfireNow')}</p>` : ''}<div class="row"><button class="btn" data-act="fire" data-id="${o.id}">${t('letGo', { n: o.staff.name })}</button><button class="btn go" data-act="close">${t('close')}</button></div>`;
  else {
    if (!o.applicant || !o.applicant.q) o.applicant = newApplicant();
    const ap = o.applicant, q = quirk(ap);
    body = `<p>${t('nobodyWorks')}</p><p>${t('applicant', { n: ap.name, line: t('quirks.' + q + '.line') })}</p>${what(ap)}<div class="row"><button class="btn" data-act="close">${t('close')}</button><button class="btn" data-act="nextApp" data-id="${o.id}">${t('someoneElse')}</button><button class="btn go" data-act="hire" data-id="${o.id}">${t('hire', { n: ap.name, c: q === 'snacky' ? QUIRK.snackyWage : TUNE.wage })}</button></div>`;
  }
  const sh = ITEMS[o.kind] ? shelf(o) : null;
  const shelves = sh ? `<h3>${t('shelf.title')}</h3>${ITEMS[o.kind].map(it => { const x = sh[it.id], c = it.buy * TUNE.box; return `<div class="shelfRow"><img src="${picSrc(it.id)}" alt=""><div><b>${t('shelf.items.' + it.id)}</b> · ${x.n ? t('shelf.stock', { n: x.n }) : `<span class="warn">${t('shelf.none')}</span>`}<br><span class="soft">${t('shelf.fair', { p: it.fair })}</span></div>
      <div class="price"><button class="btn small" data-act="price" data-it="${it.id}" data-d="-1" data-id="${o.id}" aria-label="${t('shelf.cheaper')}"${x.p <= 1 ? ' disabled' : ''}>−</button><span>${t('shelf.price', { p: x.p })}</span><button class="btn small" data-act="price" data-it="${it.id}" data-d="1" data-id="${o.id}" aria-label="${t('shelf.dearer')}"${x.p >= TUNE.maxPrice ? ' disabled' : ''}>+</button></div>
      <button class="btn small" data-act="restock" data-it="${it.id}" data-id="${o.id}"${S.money < c ? ' disabled' : ''}>${t('shelf.order', { n: TUNE.box, c })}</button></div>`; }).join('')}` : '';
  openCard(`<h2 id="cardTitle">${t('kinds.' + o.kind)}</h2><img class="bigpic" src="${picSrc(o.staff ? 'person' : ICON[o.kind], o.staff ? STAFF : C)}" alt="">${shelves ? (() => { const i = body.lastIndexOf('<div class="row">'); return body.slice(0, i) + shelves + body.slice(i); })() : body}`, null, keep);
}

// ---------- Cards ----------
// The card itself is the kit's (RDG.card, #68): this game used to hold its own
// copy, where Escape did nothing on any card.
// keep: the same card drawn again after a tap in it (an order, food), so it
// stays scrolled where it was and the button tapped keeps the focus
// esc: the button Escape (a controller's B) presses, where it isn't Close
let cardBack = null;
const CARD = RDG.card({ onClose() { cv.focus({ preventScroll: true }); if (cardBack) { const f = cardBack; cardBack = null; f(); } } });
function openCard(html, focusSel, keep, esc) { CARD.open(html, { focus: focusSel, keep, esc }); }
function closeCard() { CARD.close(); }
// the Menu card (shared/menu.js) stops the game and its keys the way a card does
const cardOpen = () => CARD.isOpen() || RDG.menuOpen();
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
  else if (a === 'pickAnimal' && o) { const an = S.animals.find(x => x.id === +b.dataset.aid); if (an) moveCard(an, o); }
  else if (a === 'moveBack' && o) exhibitCard(o);
  else if (a === 'sellAnimal' && o) {
    const an = S.animals.find(x => x.id === +b.dataset.aid);
    if (an) { const c = sellPrice(an); S.money += c; S.animals = S.animals.filter(x => x !== an); SFX.coin(); save(); hud(); exhibitCard(o); say(t(an.sp === 'gator' ? 'soldGator' : 'soldTo', { a: ANIMALS[an.sp].s, c }), picSrc(an.sp)); }
  }
  else if (a === 'swapIn' && o) { const an = S.animals.find(x => x.id === +b.dataset.aid), to = thingById(+b.dataset.to); if (an && to) swapCard(an, o, to); }
  else if (a === 'swapWith' && o) {
    const an = S.animals.find(x => x.id === +b.dataset.aid), bn = S.animals.find(x => x.id === +b.dataset.bid);
    if (an && bn) { [an.home, bn.home] = [bn.home, an.home]; SFX.place(); save(); exhibitCard(o); say(t('swapped', { a: ANIMALS[an.sp].s, b: ANIMALS[bn.sp].s }), picSrc(an.sp)); }
  }
  else if (a === 'moveTo' && o) {
    const an = S.animals.find(x => x.id === +b.dataset.aid), to = S.things.find(x => x.id === +b.dataset.to);
    if (an && to && animalsIn(to).length + ordersFor(to).length < capOf(to)) { an.home = to.id; SFX.place(); save(); exhibitCard(o); say(t('moved', { a: ANIMALS[an.sp].s }), picSrc(an.sp)); }
  }
  else if (a === 'design' && o) designCard(o);
  else if (a === 'medicine' && o) { const ill = sickIn(o), c = TUNE.medicine * ill.length; if (ill.length && S.money >= c) { S.money -= c; ill.forEach(x => { x.sick = false; }); SFX.coin(); save(); hud(); exhibitCard(o, true); say(t('ill.better')); } }
  else if (a === 'price' && o) { const x = shelf(o)[b.dataset.it]; x.p = clamp(x.p + +b.dataset.d, 1, TUNE.maxPrice); save(); standCard(o, true); }
  else if (a === 'restock' && o) { const it = ITEMS[o.kind].find(i => i.id === b.dataset.it), c = it.buy * TUNE.box; if (S.money >= c) { S.money -= c; shelf(o)[it.id].n += TUNE.box; SFX.coin(); save(); hud(); standCard(o, true); } }
  else if (a === 'crewHire') { const job = b.dataset.job, ap = S.apps[job]; S.crew.push({ id: newId(), name: ap.name, job, q: ap.q, at: null, days: 0 }); S.apps[job] = crewApplicant(job, ap); SFX.coin(); save(); crewCard(true); }
  else if (a === 'crewNext') { const job = b.dataset.job; S.apps[job] = crewApplicant(job, S.apps[job]); save(); crewCard(true); }
  else if (a === 'crewFire') { S.crew = S.crew.filter(c => c.id !== +b.dataset.cid); save(); crewCard(true); }
  else if (a === 'crewAt') { const c = S.crew.find(c => c.id === +b.dataset.cid), ex = exhibits(), i = ex.findIndex(o => o.id === c.at); c.at = i + 1 < ex.length ? ex[i + 1].id : null; save(); crewCard(true); }
  else if (a === 'brush' && o) { brush = b.dataset.k; for (const x of document.querySelectorAll('#card [data-act="brush"]')) x.setAttribute('aria-pressed', x.dataset.k === brush); }
  else if (a === 'designDone' && o) { save(); exhibitCard(o); }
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
  else if (a === 'buyLand') buyLand(b.dataset.k);
  else if (a === 'keys') startBuild();
  else if (a === 'book') openBook('welcome');
  else if (a === 'titleBook') openBook('title');
});

// ---------- Pick a file, title, help ----------
function fileSum(d) { return d.day ? t('fileSum', { d: d.day, b: d.best || 0 }) : t('fileNew'); }
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  const d = store.load(n);
  if (d && d.path && !d.land) biggerMap(d);
  Object.assign(S, DEF(), DEV, d);
  RT.clear(); groundDirty = true; D = null; tool = null;
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
function pickCard() {
  if (mode === 'day') return;   // a day can't be left halfway; Menu can
  mode = 'title'; hud(); $('#panel').hidden = true; $('#zoom').hidden = true; toggleHelp(false);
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
$('#zoomIn').setAttribute('aria-label', t('zoomIn')); $('#zoomOut').setAttribute('aria-label', t('zoomOut'));
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });

function letterCard() {
  S.letter = true; save();
  openCard(`<h2 id="cardTitle">${t('uncle.title')}</h2><img class="bigpic" src="${picSrc('person', UNCLE)}" alt=""><div class="letter">${STR.uncle.lines.map(l => `<p>${l.replace('{m}', TUNE.start)}</p>`).join('')}</div><div class="row"><button class="btn go" type="button" data-act="keys">${t('uncle.go')}</button></div>`, '.go');
}
function startBuild() {
  closeCard(); mode = 'build'; D = null; setTool(null); hud(); buildPanel();
  if (!startBuild.once) { startBuild.once = true; resize(); camOn(GATE[0][0] + 1, ROAD - 5); }
  if (!S.sawLand) { S.sawLand = true; save(); say(t('land.hint'), null, 4200); }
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
  // the pages for what came on 12 Dec: designing, staff, shops, restrooms, land
  { key: 'design', loop: 6, draw(k, now) {
    bScene(BPATH);
    // water squares painted one by one, then the zebra is happy
    const n = Math.min(4, Math.floor(k / .7)), cells = '.'.repeat(36).split('');
    [27, 28, 33, 34].slice(0, n).forEach(i => { cells[i] = 'w'; }); if (k > 3.2) cells[5] = 't';
    const o = { ...bPen({ plants: true }), id: 1, paint: cells.join('') };
    bPenDraw(o, now, 'zebra', n < 4 ? 'water' : null);
    if (n < 4) { const i = [27, 28, 33, 34][n], X = o.x * T + (i % 6) * 8, Y = Math.floor(i / 6) * 8; cx.strokeStyle = '#fff'; cx.strokeRect(X + .5, Y + .5, 7, 7); }
    if (k > 3.6) drawPerson(5, 2, PALS[2], 1, 'WOW', 'wow');
  } },
  { key: 'staff', loop: 6.5, draw(k, now) {
    bScene(BPATH);
    // a keeper walks up the path and the poop piles go one by one
    const dirt = k < 2.4 ? 75 : Math.max(0, 75 - (k - 2.4) * 25);
    bPenDraw({ ...bPen({ plants: true }, { water: true }), id: 3, dirt }, now, 'zebra', dirt >= TUNE.dirty ? 'poop' : null);
    const y = k < 2.4 ? 4.6 - k / 2.4 * 2.6 : 2;
    drawPerson(5, y, KEEPER, 1, k > 2.4 && dirt > 0 ? t('crew.say.clean') : null, 'meh');
  } },
  { key: 'shop', loop: 6, draw(k, now) {
    const paths = [[4, 4], [4, 3], [3, 3], [2, 3]];
    bScene(paths);
    drawStand({ x: 1, y: 1, kind: 'snack', staff: true }, now);
    // a box of stock arrives, then a visitor buys popcorn
    if (k < 2) { const s = spr('crate'); cx.drawImage(s, Math.round((6 - k * 2) * T), 2 * T + 4); }
    const x = k < 2.5 ? 4 : Math.max(2, 4 - (k - 2.5) / .8 * 2);
    drawPerson(x, 3, PALS[4], -1);
    if (k > 3.6) { cx.drawImage(spr('popcorn'), 2 * T + 4, 3 * T - 6); bCoin('$3', 2, 3, k - 3.6); }
  } },
  { key: 'loo', loop: 6, draw(k, now) {
    const paths = [[4, 4], [4, 3], [5, 3], [6, 3], [7, 3]];
    bScene(paths);
    drawLoo({ x: 7, y: 1, kind: 'loo', dirt: 0 }, now);
    // a visitor does the dance, hurries to the restroom, comes out happy
    let x = 4, y = 3, word = '!!', kind = 'grumble';
    if (k > 1.2 && k < 3) x = 4 + (k - 1.2) / 1.8 * 3;
    else if (k >= 3 && k < 4.2) { x = 7; y = 2.6; word = null; }
    else if (k >= 4.2) { x = 7; y = 3; word = 'AHH'; kind = 'meh'; }
    if (!(k >= 3 && k < 4.2)) drawPerson(x, y, PALS[6], 1, word, kind);
  } },
  { key: 'brown', loop: 6.5, draw(k, now) {
    const paths = [[4, 4], [4, 3], [5, 3], [6, 3], [7, 3]];
    bScene(paths);
    // no restroom: a visitor dances, too late, a code brown, then the janitor
    if (k < 2.6) drawPerson(6, 3, PALS[3], Math.sin(now / 120) > 0 ? 1 : -1, '!!', 'grumble');
    else if (k < 4) { const s = spr('poop'); cx.drawImage(s, 6 * T + 4, 3 * T + 5); drawPerson(6 + (k - 2.6) * 2, 3, PALS[3], 1, 'CODE BROWN', 'grumble'); }
    else { const jx = Math.min(6, 4 + (k - 4) * 2.5); if (k < 5.2) { const s = spr('poop'); cx.drawImage(s, 6 * T + 4, 3 * T + 5); } drawPerson(jx, 3, JANITOR, 1, k > 4.8 ? t('crew.say.mop') : null, 'meh'); }
  } },
  { key: 'land', loop: 5.5, draw(k, now) {
    bScene(BPATH);
    // land for sale is darker with a sign, and bright once it's bought
    const bought = k > 3;
    if (!bought) { cx.fillStyle = 'rgba(20,40,10,.32)'; cx.fillRect(6 * T, 0, 4 * T, BROAD * T); cx.drawImage(spr('tree'), 8 * T, T); }
    cx.fillStyle = '#2f6b22'; if (!bought) cx.fillRect(6 * T, 0, 2, BROAD * T);
    if (!bought) { const sx = 7 * T - 4, sy = 2 * T; cx.fillStyle = '#4e2d14'; cx.fillRect(sx + 16, sy + 12, 3, 10); cx.fillStyle = '#1b1410'; cx.fillRect(sx - 1, sy - 1, 38, 15); cx.fillStyle = '#fbf8ef'; cx.fillRect(sx, sy, 36, 13); RDG.text(cx, t('land.sale'), sx + 2, sy + 1, '#d0453a'); RDG.text(cx, '$150', sx + 10, sy + 7, '#1b1410'); }
    else { const o = { x: 6, y: 0, kind: 'pool', food: {}, extras: {}, id: 5 }; bPenDraw(o, now, 'sealion'); }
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
    // the crew start on the road by the staff room
    bowl: Object.fromEntries(S.things.filter(o => KINDS[o.kind].pen).map(o => [o.id, 100])),
    crew: S.crew.map(s => ({ s, x: BACK.x, y: ROAD, path: [], job: null, asleep: false, wake: s.q === 'sleepy' ? rnd(...QUIRK.napEvery) : 0, slip: s.q === 'clumsy' ? rnd(20, 60) : 0, think: 0 })),
  };
  const n = Math.min(30 + 5 * (S.land.length - 1), 5 + 3 * exhibits().filter(o => animalsIn(o).length || ordersFor(o).length).length + 2 * Math.round(S.rep) + Math.min(5, S.day));
  for (let i = 0; i < n; i++) D.spawnAt.push(1 + (TUNE.spawnUntil - 1) * i / n + rnd(0, 1.5));
  planGators();
  for (const o of stands()) if (o.staff && quirk(o.staff) === 'gator') D.gators.push({ where: 'stand', x: o.x + 1.4, y: o.y + 1.7, t: 0, seen: new Set(), face: -1, pet: true });
  planMishaps();
  hud(); buildPanel(); say(t('gatesOpen'));
}
// Which mishaps can happen today, and when. The wrong delivery comes with the
// truck, so on a day with orders it's likelier, and the first day with
// orders always gets it (the card's own example).
// The testers found it "the same over and over" (8 Dec): a mishap seen in
// the last few (`S.recent`, `TUNE.recent`) sits out while there's anything
// else, and the wrong delivery, once a file has had it, is no likelier than
// the rest.
function planMishaps() {
  const can = Object.keys(MISHAPS).filter(id => MISHAPS[id].ok());
  const fresh = can.filter(id => !(S.recent || []).includes(id));
  const ok = fresh.length ? fresh : can;
  const pool = [];
  const matches = stands().some(o => o.staff && !o.campfire && quirk(o.staff) === 'matches');
  for (const id of ok) pool.push(...Array(id === 'wrong' && S.orders.length ? (S.mishaps.wrong ? 2 : 20) : id === 'pyro' && matches ? QUIRK.matchesOdds : 2).fill(id));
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
  if (Math.random() < TUNE.needOdds) v.needAt = D.t + rnd(...TUNE.needAfter);
  // no restrooms at all: some say so on the way in (12 Dec, Randi: "guests
  // should complain about no bathrooms"; going home early was easy to miss)
  if (!loos().length && Math.random() < TUNE.noLooGate) react(v, 'grumble', 'say.noLooGate', {}, 'WC?');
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
  if (KINDS[k].loo) {
    o.dirt = Math.min(100, dirtOf(o) + TUNE.looDirt); v.wait = TUNE.looTime;
    return dirty(o) ? react(v, 'grumble', 'say.looGross', {}, 'EW') : react(v, 'meh', 'say.loo', {}, 'AHH');
  }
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
    const hot = D.heat === 'hot' && !D.iced;
    const odds = k === 'snack' ? TUNE.snackOdds : k === 'drink' ? (hot ? TUNE.drinkHot : TUNE.drinkOdds) : TUNE.giftOdds;
    // what's on the shelves: one thing in stock, picked at random (ice cream
    // first when the ice cream fix is on, toys when the critters are toys)
    const sh = shelf(o), stocked = (ITEMS[k] || []).filter(it => sh[it.id].n > 0);
    if (!stocked.length) { if (Math.random() < odds) { D.soldOut = D.soldOut || new Set(); (ITEMS[k] || []).forEach(it => D.soldOut.add(it.id)); return react(v, 'grumble', 'say.soldOut', {}, 'AW'); } return; }
    const it = (D.cream && stocked.find(i => i.id === 'ice')) || (D.realToy && stocked.find(i => i.id === 'teddy')) || pick(stocked);
    const price = it.id === 'ice' && D.cream ? TUNE.iceCream : it.id === 'teddy' && D.realToy ? TUNE.realToy : sh[it.id].p;
    if (price > it.fair * 1.6 && Math.random() < .35) return react(v, 'grumble', 'say.tooMuch', { p: price }, '$$$');
    if (Math.random() < (odds + (QUIRK[q] || 0)) * priceOdds(it, price)) {
      sh[it.id].n--; if (!sh[it.id].n) { D.soldOut = D.soldOut || new Set(); D.soldOut.add(it.id); }
      if (q === 'generous' && Math.random() < QUIRK.free) return react(v, 'laugh', 'say.free', {}, 'FREE');
      S.money += price; D[k === 'gift' ? 'gifts' : 'snacks'] += price; SFX.coin();
      if ((k === 'snack' && D.cream) || k === 'drink') v.cooled = true;
      if (k !== 'gift' && Math.random() < TUNE.litterOdds) v.litter = D.t + rnd(4, 12);
      v.bubble = { text: '$', until: D.t + 1.2 };
    }
    return;
  }
  const here = animalsIn(o).filter(a => !RT.get(a.id)?.out);
  if (dirty(o)) react(v, 'grumble', 'say.dirty', {}, 'EW');
  const ill = sickIn(o)[0]; if (ill && !v.seen.has('sick' + o.id)) { v.seen.add('sick' + o.id); react(v, 'meh', 'say.sickLook', { s: ANIMALS[ill.sp].s }, 'AW'); }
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
// Room left in an exhibit, counting animals still on the truck. Mishaps
// used to add animals with no limit (12 Dec, the testers: a pool of 40
// after a few wrong deliveries), so the wrong delivery brings only what
// fits and the gift stand critters move in only where there's room.
const roomIn = o => capOf(o) - animalsIn(o).length - ordersFor(o).length;
const crowdRoom = o => crowdCap(o) - animalsIn(o).length - ordersFor(o).length;
const swapPairs = () => { const ex = exhibits().filter(o => animalsIn(o).length), out = []; for (const p of ex) for (const q of ex) if (p.id < q.id && animalsIn(p).length <= crowdCap(q) && animalsIn(q).length <= crowdCap(p)) out.push([p, q]); return out; };
const MISHAPS = {
  wrong: {
    // an order always has room, since the animal it replaces goes away
    ok: () => (D.arrived || []).length > 0 || exhibits().some(o => crowdRoom(o) > 0),
    start(m) {
      // the order that went wrong (the dearest), or a surprise for any exhibit
      const r = [...(D.arrived || [])].sort((a, b) => ANIMALS[b.sp].cost - ANIMALS[a.sp].cost)[0];
      const o = r ? thingById(r.home) : pick(exhibits().filter(o => crowdRoom(o) > 0));
      const was = r ? r.sp : null;
      // baby alligators a third of the time (the testers' running gag), else
      // often octopuses (the card's own example)
      const roll = Math.random();
      let sp = roll < .33 && was !== 'gator' ? 'gator' : roll < .63 && was !== 'octopus' ? 'octopus' : pick(SPECIES.filter(s => s !== was));
      if (r) { const gone = S.animals.find(a => a.id === r.aid); if (gone) S.animals = S.animals.filter(a => a !== gone); }
      m.added = [];
      const n = clamp(crowdRoom(o), 1, 5); m.n = n;
      for (let i = 0; i < n; i++) { const a = { id: newId(), sp, home: o.id, oops: true }; S.animals.push(a); m.added.push(a.id); }
      Object.assign(m, { o: o.id, sp, was, cost: r ? ANIMALS[r.sp].cost : 0 });
      const A = ANIMALS[sp], fixes = [];
      if (o.kind !== A.home) fixes.push({ id: 'change', label: t('wrong.change', { k: t('kinds.' + o.kind), h: t('kinds.' + A.home) }), why: t('wrong.changeWhy.' + A.home), cost: 30 });
      const signSp = was || SPECIES.find(s => s !== sp && ANIMALS[s].home === o.kind) || 'lion';
      m.signSp = signSp;
      fixes.push({ id: 'sign', label: t('wrong.sign', { a: ANIMALS[signSp].a }), why: t('wrong.signWhy'), cost: 5, lean: true });
      fixes.push({ id: 'back', label: t('wrong.back'), why: t('wrong.backWhy'), cost: 0 });
      fixes.push({ id: 'show', label: t('wrong.show', { pl: A.pl }), why: t('wrong.showWhy'), cost: 10, lean: true });
      return { title: t('wrong.title'), text: (was ? t(n > 1 ? 'wrong.text' : 'wrong.textOne', { a: ANIMALS[was].a, pl: A.pl, n, b: A.a }) + ' ' + t('uncle.slip', { pl: A.pl }) : t(n > 1 ? 'wrong.surprise' : 'wrong.surpriseOne', { pl: A.pl, n, b: A.a })), pic: sp, fixes };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'change') { o.kind = ANIMALS[m.sp].home; SFX.splash(); }
      if (f === 'sign') { o.sign = m.signSp; everyone('laugh', 'say.sign', { s: ANIMALS[m.signSp].s, pl: ANIMALS[m.signSp].pl }, 3); }
      if (f === 'back') { S.animals = S.animals.filter(a => !m.added.includes(a.id)); S.money += m.cost; }
      if (f === 'show') everyone('laugh', 'say.show', { pl: ANIMALS[m.sp].pl }, 2);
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
        { id: 'truck', label: t('pyro.truck'), why: t('pyro.truckWhy'), cost: 15 },
      ] };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'hose') m.task = 'hose';
      if (f === 'camp') { o.fire = 0; o.campfire = true; everyone('laugh', 'say.camp', {}, 2); }
      if (f === 'truck') { o.fire = 0; SFX.splash(); }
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
        { id: 'sell', label: t('plush.sell'), why: t('plush.sellWhy', { c: TUNE.realToy }), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const o = thingById(m.o);
      if (f === 'catch') { m.task = 'catch'; D.loose.filter(l => l.why === 'plush').forEach(l => l.mode = 'catch'); }
      if (f === 'sell') { D.realToy = m.sp; D.loose.filter(l => l.why === 'plush').forEach(l => { l.mode = 'home'; l.home = null; }); D.plushFrom = o.id; everyone('laugh', 'say.realToy', {}, 1); }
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
        { id: 'gen', label: t('power.gen'), why: t('power.genWhy'), cost: 20 },
        { id: 'disco', label: t('power.disco'), why: t('power.discoWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'catch') { m.task = 'catch'; D.loose.filter(l => l.why === 'power').forEach(l => l.mode = 'catch'); }
      if (f === 'gen') D.loose.filter(l => l.why === 'power').forEach(l => { l.mode = 'home'; burst(l.x, l.y, '#fff'); });
      if (f === 'disco') { D.disco = true; D.loose.filter(l => l.why === 'power').forEach(l => { l.mode = 'parade'; l.t = 20; }); const sp = D.loose.find(l => l.why === 'power')?.sp || 'lion'; everyone('laugh', 'say.disco', { pl: ANIMALS[sp].pl }, 2); }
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
        { id: 'art', label: t('sick.art'), why: t('sick.artWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'mop') { m.v.sick = false; m.task = 'mop'; }
      if (f === 'slide') { D.slide = true; everyone('laugh', 'say.whee', {}, 1); }
      if (f === 'art') { artOf('puke'); everyone('laugh', 'say.art', {}, 1); }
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
        { id: 'teddy', label: t('baby.teddy', { w: w.toLowerCase() }), why: t('baby.teddyWhy'), cost: 5 },
      ] };
    },
    fix(m, f) {
      D.price = TUNE.ticket;
      const loose = D.loose.some(l => l.why === 'baby');
      if (f === 'out' || f === 'teddy') { m.on = null; D.music = null; if (loose) m.task = 'catch'; D.loose.filter(l => l.why === 'baby').forEach(l => l.mode = 'catch'); }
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
    // only two exhibits whose animals fit in each other's (since exhibit
    // sizes: a big pool's 10 swapped into a small savanna overfilled it)
    ok: () => swapPairs().length > 0 && new Set(someAnimals().map(a => a.sp)).size >= 2,
    start(m) {
      const pairs = shuffle(swapPairs());
      const [a, b] = pairs.find(([p, q]) => animalsIn(q).some(x => !animalsIn(p).some(y => y.sp === x.sp))) || pairs[0];
      const inA = animalsIn(a), inB = animalsIn(b);
      inA.forEach(x => { x.home = b.id; RT.delete(x.id); }); inB.forEach(x => { x.home = a.id; RT.delete(x.id); });
      Object.assign(m, { a: a.id, b: b.id, inA: inA.map(x => x.id), inB: inB.map(x => x.id) });
      const spA = inA[0].sp, spB = inB[0].sp;
      m.spA = spA; m.spB = spB;
      return { title: t('swap.title'), text: t('swap.text', { a: ANIMALS[spA].pl, b: ANIMALS[spB].pl }), pic: spA, fixes: [
        { id: 'back', label: t('swap.back'), why: t('swap.backWhy'), cost: 10 },
        { id: 'sign', label: t('swap.sign'), why: t('swap.signWhy', { a: ANIMALS[spA].pl, k: t('kinds.' + b.kind).toLowerCase() }), cost: 10, lean: true },
        { id: 'vote', label: t('swap.vote'), why: t('swap.voteWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'vote') { f = Math.random() < .5 ? 'back' : 'sign'; laughNow('say.vote', 'VOTE'); say(t(f === 'back' ? 'swap.voteBack' : 'swap.voteStay')); }
      if (f === 'back') { for (const a of S.animals) { if (m.inA.includes(a.id)) a.home = m.a; if (m.inB.includes(a.id)) a.home = m.b; RT.delete(a.id); } }
      if (f === 'sign') { thingById(m.b).sign = m.spA; thingById(m.a).sign = m.spB; everyone('laugh', 'say.sign', { s: ANIMALS[m.spA].s, pl: ANIMALS[m.spA].pl }, 2); }
    },
  },
  heat: {
    ok: () => someAnimals().length > 0 && !D?.rain && !D?.snow,
    start(m) {
      D.heat = 'hot';
      for (const v of D.visitors) if (!v.out) react(v, 'grumble', 'say.hot', {}, 'HOT');
      const fixes = [
        { id: 'ice', label: t('heat.ice'), why: t('heat.iceWhy'), cost: 20 },
        { id: 'sprinkler', label: t('heat.sprinkler'), why: t('heat.sprinklerWhy'), cost: 0, lean: true },
      ];
      if (stands().some(o => o.kind === 'snack' && o.staff)) fixes.push({ id: 'cream', label: t('heat.cream'), why: t('heat.creamWhy'), cost: 0 });
      fixes.push({ id: 'fans', label: t('heat.fans'), why: t('heat.fansWhy'), cost: 10 });
      if (exhibits().some(o => o.kind === 'pool')) fixes.push({ id: 'pool', label: t('heat.pool'), why: t('heat.poolWhy'), cost: 0, lean: true });
      return { title: t('heat.title'), text: t('heat.text'), pic: 'ice', fixes };
    },
    fix(m, f) {
      if (f === 'ice') { D.iced = true; D.heat = 'done'; }
      if (f === 'sprinkler') { D.heat = 'hot'; D.soaked = true; everyone('laugh', 'say.soaked', {}, 1); }
      if (f === 'cream') { D.cream = true; }
      if (f === 'fans') { D.iced = true; }
      if (f === 'pool') { D.iced = true; D.heat = 'done'; everyone('laugh', 'say.poolParty', {}, 1); }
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
        { id: 'art', label: t('poop.art'), why: t('poop.artWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'scoop') m.task = 'mop';
      if (f === 'art') { artOf('poop'); everyone('laugh', 'say.art', {}, 1); }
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
        { id: 'contest', label: t('whoopee.contest'), why: t('whoopee.contestWhy'), cost: 10, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'pop') m.task = 'mop';
      if (f === 'keep') { D.whoopee = true; everyone('laugh', 'say.pfft', {}, 1); }
      if (f === 'contest') { D.whoopee = true; everyone('laugh', 'say.contest', {}, 2); }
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
        { id: 'fries', label: t('gull.fries'), why: t('gull.friesWhy'), cost: 5 },
      ] };
    },
    fix(m, f) {
      const gulls = D.loose.filter(l => l.why === 'gull');
      if (f === 'shoo') { m.task = 'catch'; gulls.forEach(l => l.mode = 'catch'); }
      if (f === 'fries') gulls.forEach(l => l.mode = 'home');
      if (f === 'show') { gulls.forEach(l => l.mode = 'pet'); everyone('laugh', 'say.gullShow', {}, 2); }
    },
    task: m => m.task === 'catch' ? looseTask('gull') : null,
  },
  rain: {
    ok: () => !D?.heat && !D?.snow,
    start(m) {
      D.rain = 'storm';
      for (const v of D.visitors) if (!v.out && v.paid) { v.seen.add('rain'); react(v, 'grumble', 'say.rain', {}, 'WET'); }
      return { title: t('rain.title'), text: t('rain.text'), pic: 'cloud', fixes: [
        { id: 'brella', label: t('rain.brella'), why: t('rain.brellaWhy'), cost: 15 },
        { id: 'party', label: t('rain.party'), why: t('rain.partyWhy'), cost: 0, lean: true },
        { id: 'ducks', label: t('rain.ducks'), why: t('rain.ducksWhy'), cost: 10, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'brella') D.rain = 'brella';
      if (f === 'ducks') { D.rain = 'ducks'; scatter('duck', 6); everyone('laugh', 'say.ducks', {}, 1); }
      if (f === 'party') { D.rain = 'party'; everyone('laugh', 'say.splash', {}, 1); }
    },
  },
  // Round two (8 Dec, "more variety of mishaps and solutions"): bees,
  // ghosts, a skunk and a lost kid are loose things to tap like the gulls
  // (`stray`), the food fight and the snow are things on the paths like
  // the poop.
  bees: {
    ok: () => exhibits().length > 0,
    start(m) {
      const o = pick(exhibits()); m.o = o.id;
      for (let i = 0; i < 5; i++) stray('bees', 'bee', o.x + rnd(0, 3), o.y + 3, { near: o.id, fly: true, say: 'say.bees', word: 'BZZ', kind: 'grumble' });
      return { title: t('bees.title'), text: t('bees.text', { k: t('kinds.' + o.kind).toLowerCase() }), pic: 'bee', fixes: [
        { id: 'shoo', label: t('bees.shoo'), why: t('bees.shooWhy'), cost: 0 },
        { id: 'smoke', label: t('bees.smoke'), why: t('bees.smokeWhy'), cost: 10 },
        { id: 'honey', label: t('bees.honey'), why: t('bees.honeyWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      const bees = D.loose.filter(l => l.why === 'bees');
      if (f === 'shoo') { m.task = 'catch'; bees.forEach(l => l.mode = 'catch'); }
      if (f === 'smoke') bees.forEach(l => { l.mode = 'home'; burst(l.x, l.y, '#c7c7c7'); });
      if (f === 'honey') { bees.forEach(l => l.mode = 'pet'); everyone('laugh', 'say.honey', {}, 2); }
    },
    task: m => m.task === 'catch' && looseCount('bees') ? t('taskBees', { n: looseCount('bees') }) : null,
  },
  splat: {
    ok: () => pathCount() >= 4,
    start(m) {
      m.k = 'splat'; scatter('splat', 5);
      return { title: t('splat.title'), text: t('splat.text'), pic: 'splat', fixes: [
        { id: 'mop', label: t('splat.mop'), why: t('splat.mopWhy'), cost: 0 },
        { id: 'wrestle', label: t('splat.wrestle'), why: t('splat.wrestleWhy'), cost: 0, lean: true },
        { id: 'art', label: t('splat.art'), why: t('splat.artWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'mop') m.task = 'mop';
      if (f === 'wrestle') { D.pudding = true; everyone('laugh', 'say.pudding', {}, 1); }
      if (f === 'art') { artOf('splat'); everyone('laugh', 'say.art', {}, 1); }
    },
    task: m => m.task === 'mop' && piles('splat') ? t('taskSplat', { n: piles('splat') }) : null,
  },
  lostkid: {
    ok: () => pathCount() >= 4,
    start(m) {
      const [x, y] = pick(pathTiles());
      stray('lostkid', 'kid', x, y, { away: true, say: 'say.lost', word: '?', kind: 'meh' });
      return { title: t('lostkid.title'), text: t('lostkid.text'), pic: 'kid', fixes: [
        { id: 'find', label: t('lostkid.find'), why: t('lostkid.findWhy'), cost: 0 },
        { id: 'announce', label: t('lostkid.announce'), why: t('lostkid.announceWhy'), cost: 0 },
        { id: 'guide', label: t('lostkid.guide'), why: t('lostkid.guideWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const kid = D.loose.filter(l => l.why === 'lostkid');
      if (f === 'find') { m.task = 'catch'; kid.forEach(l => l.mode = 'catch'); }
      if (f === 'announce') { m.task = 'catch'; kid.forEach(l => l.mode = 'catch'); m.auto = D.t + 8; }
      if (f === 'guide') { kid.forEach(l => { l.mode = 'parade'; l.t = 40; l.say = 'say.guide'; l.word = 'HA'; l.kind = 'laugh'; }); everyone('laugh', 'say.guide', {}, 1); }
    },
    task: m => m.task === 'catch' && looseCount('lostkid') ? t('taskKid') : null,
  },
  ghosts: {
    ok: () => S.metGhost,
    start(m) {
      for (let i = 0; i < 4; i++) stray('ghosts', 'spook', GATE[0][0] + rnd(-2, 3), ROAD - 1.5 - rnd(0, 2), { fly: true, say: 'say.spook', word: 'EEK', kind: 'grumble' });
      return { title: t('ghosts.title'), text: t('ghosts.text'), pic: 'spook', fixes: [
        { id: 'shoo', label: t('ghosts.shoo'), why: t('ghosts.shooWhy'), cost: 0 },
        { id: 'tours', label: t('ghosts.tours'), why: t('ghosts.toursWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const g = D.loose.filter(l => l.why === 'ghosts');
      if (f === 'shoo') { m.task = 'catch'; g.forEach(l => l.mode = 'catch'); }
      if (f === 'tours') { D.price = TUNE.ticket + 2; g.forEach(l => { l.mode = 'parade'; l.t = 60; l.say = 'say.spooky'; l.word = 'BOO'; l.kind = 'laugh'; }); everyone('laugh', 'say.spooky', {}, 1); }
    },
    task: m => m.task === 'catch' && looseCount('ghosts') ? t('taskGhosts', { n: looseCount('ghosts') }) : null,
  },
  snow: {
    ok: () => pathCount() >= 4 && !D?.heat && !D?.rain,
    start(m) {
      m.k = 'snow'; D.snow = 'snow'; scatter('snow', 6);
      return { title: t('snow.title'), text: t('snow.text'), pic: 'snowman', fixes: [
        { id: 'shovel', label: t('snow.shovel'), why: t('snow.shovelWhy'), cost: 0 },
        { id: 'fight', label: t('snow.fight'), why: t('snow.fightWhy'), cost: 0, lean: true },
        { id: 'men', label: t('snow.men'), why: t('snow.menWhy'), cost: 5, lean: true },
      ] };
    },
    fix(m, f) {
      if (f === 'shovel') m.task = 'mop';
      if (f === 'fight') { D.snow = 'fight'; everyone('laugh', 'say.snowball', {}, 1); }
      if (f === 'men') { D.snow = 'men'; everyone('laugh', 'say.snowman', {}, 1); }
    },
    task: m => m.task === 'mop' && piles('snow') ? t('taskSnow', { n: piles('snow') }) : null,
  },
  skunk: {
    ok: () => pathCount() >= 4,
    start(m) {
      const [x, y] = pick(pathTiles());
      stray('skunk', 'skunk', x, y, { away: true, say: 'say.skunk', word: 'PEE-YOO', kind: 'grumble', reach: 2.5 });
      return { title: t('skunk.title'), text: t('skunk.text'), pic: 'skunk', fixes: [
        { id: 'catch', label: t('skunk.catch'), why: t('skunk.catchWhy'), cost: 0 },
        { id: 'tomato', label: t('skunk.tomato'), why: t('skunk.tomatoWhy'), cost: 5 },
        { id: 'perfume', label: t('skunk.perfume'), why: t('skunk.perfumeWhy'), cost: 0, lean: true },
      ] };
    },
    fix(m, f) {
      const sk = D.loose.filter(l => l.why === 'skunk');
      if (f === 'catch') { m.task = 'catch'; sk.forEach(l => l.mode = 'catch'); }
      if (f === 'tomato') sk.forEach(l => l.mode = 'home');
      if (f === 'perfume') { sk.forEach(l => { l.say = 'say.perfume'; l.word = 'HA'; l.kind = 'laugh'; }); everyone('laugh', 'say.perfume', {}, 1); }
    },
    task: m => m.task === 'catch' && looseCount('skunk') ? t('taskSkunk') : null,
  },
};
// something loose to tap that isn't one of the zoo's animals: it says its
// own line to visitors who pass (`say`, `word`, `kind`, within `reach`),
// and when it's sent off it flies up (`fly`) or walks off the map (`away`)
function stray(why, sp, x, y, o = {}) { D.loose.push({ id: newId(), sp, x, y, why, mode: 'wander', home: null, t: 99, ...o }); }
const looseCount = why => D.loose.filter(l => l.why === why && (l.mode === 'catch' || l.mode === 'wander')).length;
const pathTiles = () => [...Array(W * H).keys()].filter(i => S.path[i] === '1').map(i => [i % W, Math.floor(i / W)]);
// modern art: the things of that kind on the paths get a laugh, not an ew
function artOf(k) { D.art = D.art || new Set(); D.art.add(k); }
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
  D.loose.push({ id: newId(), aid: a.id, sp: a.sp, x: o.x + sizeOf(o) / 2, y: o.y + dimsOf(o).h + .2, why, mode: 'wander', home: o.id, t: secs });
}
function looseTask(why) { const n = D.loose.filter(l => l.why === why && (l.mode === 'catch' || l.mode === 'wander')).length; return n ? t('taskCatch', { n }) : null; }

function startMishap(id) {
  const m = { id, fixed: false };
  const card = MISHAPS[id].start(m);
  if (!card) return;
  // a different mix each time: up to two tidy fixes and one that leans in,
  // picked from the mishap's own (8 Dec)
  const tidy = shuffle(card.fixes.filter(f => !f.lean)).slice(0, 2), lean = shuffle(card.fixes.filter(f => f.lean)).slice(0, 1);
  card.fixes = card.fixes.filter(f => tidy.includes(f) || lean.includes(f));
  m.fixes = card.fixes;
  D.mish.push(m); S.mishaps[id] = (S.mishaps[id] || 0) + 1;
  S.recent = [...(S.recent || []).filter(x => x !== id), id].slice(-TUNE.recent);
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
    'button.pick', !!(who || what), 'ownBack');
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
    if (D.truck.x >= GATE[0][0] - 1.5) {
      D.truck.arrived = true; D.arrived = [];
      for (const r of S.orders) { const a = { id: newId(), sp: r.sp, home: r.home }; S.animals.push(a); D.arrived.push({ ...r, aid: a.id }); }
      S.orders = []; say(t('truck'));
    }
  } else if (D.truck && D.truck.arrived && D.t > 6) D.truck.x += dt * 5;
  // what goes wrong
  for (const q of D.queue) if (!q.done && D.t >= q.at && (!D.truck || D.truck.arrived)) { q.done = true; if (MISHAPS[q.id].ok()) { startMishap(q.id); return; } }
  for (const m of D.mish) { MISHAPS[m.id].tick?.(m); if (m.auto && D.t >= m.auto) autoFinish(m); }
  // the exhibits get dirtier with every animal in them
  for (const o of exhibits()) { const n = animalsIn(o).length; if (n) { o.dirt = Math.min(100, dirtOf(o) + n * TUNE.dirtPer * dt); if (FOODS.some(f => o.food[f])) D.bowl[o.id] = Math.max(0, bowlOf(o) - n * TUNE.eatRate * dt); } }
  for (const c of D.crew) stepCrew(c, dt);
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
  // Needing the restroom: off to the nearest one that can be reached; with
  // none, a few seconds of looking (the dance: !!), then home early. Only
  // between looks, so the thing being looked at isn't skipped.
  if (v.needAt && D.t >= v.needAt && v.paid && !v.leaving && v.wait <= 0 && !v.lookAt) {
    v.needAt = 0;
    const at = [Math.round(v.x), Math.round(v.y)], go = loos().map(o => ({ o, p: route(at, viewTiles(o)) })).filter(x => x.p).sort((a, b) => a.p.length - b.p.length)[0];
    if (go) { v.targets = v.targets || []; v.targets.unshift(go.o.id); v.going = null; v.path = []; }
    else v.holding = D.t + TUNE.holdIt;
  }
  if (v.holding) {
    if (D.t < v.holding) { if (!v.bubble) v.bubble = { text: '!!', until: D.t + .6, kind: 'grumble' }; }
    else {
      v.holding = 0; if (!D.noLoo) D.nextSay = 0; D.noLoo = (D.noLoo || 0) + 1;
      // accidents happen (Randi, 12 Dec): a little yellow puddle on the path,
      // a grumble from anyone who walks into it, mopped like litter
      const x = Math.round(v.x), y = Math.round(v.y);
      if (Math.random() < TUNE.accident && isPath(x, y) && !D.puddles.some(p => p.x === x && p.y === y)) {
        const brown = Math.random() < TUNE.brown;
        D.puddles.push({ x, y, seed: Math.random(), k: brown ? 'brown' : 'oops' }); D.oops = (D.oops || 0) + 1;
        if (brown) { D.nextSay = D.t + 4.5; say(t('loo.codeBrown'), picSrc('person', JANITOR), 3200); v.bubble = { text: 'CODE BROWN', until: D.t + 2, kind: 'grumble' }; }
        else react(v, 'grumble', 'say.accident', {}, 'OOPS');
      }
      else react(v, 'grumble', 'say.noLoo', {}, 'GOTTA GO');
      return leave(v);
    }
  }
  if (v.litter && D.t >= v.litter) { v.litter = 0; const x = Math.round(v.x), y = Math.round(v.y); if (isPath(x, y) && !D.puddles.some(p => p.x === x && p.y === y)) D.puddles.push({ x, y, seed: Math.random(), k: 'litter' }); }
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
    if (D.art?.has(pk(p))) react(v, 'laugh', 'say.art', {}, 'ART');
    else if (p.k === 'duck') react(v, 'laugh', 'say.ducks', {}, 'QUACK');
    else if (p.k === 'splat') D.pudding ? react(v, 'laugh', 'say.pudding', {}, 'SPLAT') : react(v, 'grumble', 'say.ew', {}, 'EW');
    else if (p.k === 'snow') D.snow === 'fight' ? react(v, 'laugh', 'say.snowball', {}, 'POOF') : D.snow === 'men' ? react(v, 'laugh', 'say.snowman', {}, 'HA') : react(v, 'grumble', 'say.brr', {}, 'BRR');
    else if (p.k === 'cushion') { SFX.pfft(); D.whoopee ? react(v, 'laugh', 'say.pfft', {}, 'PFFT') : react(v, 'grumble', 'say.notMe', {}, 'PFFT'); }
    else if (p.k === 'litter') react(v, 'grumble', 'say.litter', {}, 'EW');
    else if (p.k === 'oops') react(v, 'grumble', 'say.stepOops', {}, 'EW');
    else if (p.k === 'brown') react(v, 'grumble', 'say.stepBrown', {}, 'EW');
    else if (p.k === 'poop') D.doo ? react(v, 'laugh', 'say.doo', {}, 'HA') : react(v, 'grumble', 'say.ew', {}, 'EW');
    else D.slide ? react(v, 'laugh', 'say.whee', {}, 'WHEE') : react(v, 'grumble', 'say.ew', {}, 'EW');
  }
  // decorations: three different ones passed is a wow, the statue a laugh now and then
  if (v.paid) for (const o of decor()) {
    if (Math.abs(o.x - v.x) > 1 || Math.abs(o.y - v.y) > 1 || v.seen.has('d' + o.id)) continue;
    v.seen.add('d' + o.id); v.pretty = (v.pretty || 0) + 1;
    if (v.pretty === TUNE.pretty) react(v, 'wow', 'say.pretty', {}, 'WOW');
    if (o.kind === 'statue' && Math.random() < TUNE.statue) react(v, 'laugh', 'say.statue', {}, 'HA');
  }
  if (D.rain && !v.seen.has('rain') && v.paid) { v.seen.add('rain'); if (D.rain === 'storm') react(v, 'grumble', 'say.rain', {}, 'WET'); if (D.rain === 'party') react(v, 'laugh', 'say.splash', {}, 'SPLASH'); }
  for (const l of D.loose) {
    if (Math.hypot(l.x - v.x, l.y - v.y) > (l.reach || 1.5) || v.seen.has('l' + l.id) || l.mode === 'home' || (l.mode === 'pet' && !l.say) || l.why === 'gull') continue;
    v.seen.add('l' + l.id);
    if (l.say) { react(v, l.kind, l.say, {}, l.word); continue; }
    const A = ANIMALS[l.sp];
    if (l.mode === 'parade') react(v, 'laugh', D.disco ? 'say.disco' : 'say.parade', { pl: A.pl }, D.disco ? 'DISCO' : undefined);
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
        if (thingAt(X, Y) || inBack(X, Y) || !owned(X, Y)) continue;
        if (l.mode === 'parade' && !isPath(X, Y)) continue;
        l.to = l.mode === 'parade' ? [X, Y] : [x, y]; break;
      }
      if (!l.to) l.to = [l.x, l.y];
    }
    const sp = TUNE.loose * (l.mode === 'parade' ? .8 : 1);
    moveTo(l, l.to[0], l.to[1], sp * dt);
  } else if (l.mode === 'home') {
    if (l.why === 'gull' || l.fly) { l.y -= 4 * dt; l.x += 2 * dt; if (l.y < -1) l.gone = true; return; }
    if (l.away) { if (moveTo(l, l.x < W / 2 ? -1 : W, ROAD, 3 * dt)) l.gone = true; return; }
    const o = l.home ? thingById(l.home) : null;
    if (!o) { // a gift stand critter with no exhibit to go to goes back to the shelf
      const g = thingById(D.plushFrom) || stands().find(s => s.kind === 'gift');
      if (!g || moveTo(l, g.x + .5, g.y + .5, 3 * dt)) l.gone = true;
      return;
    }
    if (moveTo(l, o.x + 1, o.y + 1, 3 * dt)) {
      l.gone = true;
      if (l.aid) { const r = RT.get(l.aid); if (r) r.out = false; }
      // another critter may have taken the last spot on the way: back to the shelf
      else if (l.why === 'plush') { if (crowdRoom(o) > 0) S.animals.push({ id: newId(), sp: l.sp, home: o.id, oops: true }); else { l.home = null; l.gone = false; } }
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
function plushHome(sp) { return exhibits().find(o => o.kind === ANIMALS[sp].home && crowdRoom(o) > 0); }

// ---------- Tapping during the day ----------
function tapDay(fx, fy) {
  if (tapGator(fx, fy)) return;
  // a loose animal: home it goes (a gift stand critter, to an exhibit that suits it)
  let best = null, bd = 1.1;
  for (const l of D.loose) { if (l.mode !== 'catch' && l.mode !== 'wander') continue; const d = Math.hypot(l.x + .1 - fx, l.y - fy); if (d < bd) { bd = d; best = l; } }
  if (best) return catchLoose(best);
  // a sleepy crew member: wake them
  const nap = (D.crew || []).find(c => c.asleep && Math.hypot(c.x + .5 - fx, c.y + .5 - fy) < 1);
  if (nap) { nap.asleep = false; nap.wake = D.t + rnd(...QUIRK.napEvery); SFX.catch(); return say(t('crew.woke', { n: nap.s.name }), picSrc('person', palOf(nap.s.job))); }
  const x = Math.floor(fx), y = Math.floor(fy);
  const p = D.puddles.findIndex(q => q.x === x && q.y === y);
  if (p >= 0 && mopable(D.puddles[p])) return mopAt(p);
  const o = thingAt(x, y);
  // a low bowl: fill it (before the poop, since hungry animals come first)
  if (o && KINDS[o.kind].pen && FOODS.some(f => o.food[f]) && bowlOf(o) < TUNE.lowBowl) { D.bowl[o.id] = 100; SFX.catch(); burst(fx, fy, '#f2c230'); return; }
  // a pile of poop in an exhibit: tap it away
  if (o && (KINDS[o.kind].pen || KINDS[o.kind].loo) && dirtOf(o) >= 1 && !napping(o)) { o.dirt = Math.max(0, dirtOf(o) - TUNE.pile); SFX.catch(); burst(fx, fy, '#8a5a2e'); return; }
  if (o && napping(o)) { const n = D.nap[o.id]; n.asleep = false; n.at = D.t + rnd(...QUIRK.napEvery); SFX.catch(); say(t('woke', { n: o.staff.name }), picSrc('person', STAFF)); return; }
  if (o && o.fire > 0 && D.mish.some(m => m.task === 'hose' && m.o === o.id)) { o.fire--; SFX.splash(); burst(x + .5, y + .5, '#8ed8ff'); }
}
function catchLoose(l) {
  if (l.why === 'plush') { const h = plushHome(l.sp); l.home = h ? h.id : null; D.plushFrom = D.mish.find(m => m.id === 'plush')?.o; }
  l.mode = 'home'; SFX.catch(); burst(l.x, l.y, '#fff');
}
// what a mop (or a tap) can clear: what a mishap's tidy fix asked for, and litter
const mopable = q => q.k === 'litter' || q.k === 'oops' || q.k === 'brown' || D.mish.some(m => m.task === 'mop' && pk(m) === pk(q));
function mopAt(i) {
  const q = D.puddles.splice(i, 1)[0];
  q.k === 'cushion' ? SFX.pfft() : SFX.splash(); burst(q.x + .5, q.y + .5, q.k === 'cushion' ? '#e86a8a' : '#8ed8ff');
}
function burst(x, y, col) { for (let i = 0; i < 6; i++) D.fx.push({ x, y, vx: rnd(-2, 2), vy: rnd(-2.5, -.5), t: .5, col }); }

// ---------- The crew ----------
// Every so often a crew member picks a job (`crewJob`) and walks the paths
// to it; standing there, they do it. A keeper: a loose animal within 10
// tiles, else the dirtiest exhibit they look after with some dirt in it. A
// janitor: the nearest thing on the paths a mop could clear.
function pathsNear(x, y, r) { const out = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (isPath(Math.round(x) + i, Math.round(y) + j)) out.push([Math.round(x) + i, Math.round(y) + j]); return out; }
function crewJob(c) {
  const at = [Math.round(c.x), Math.round(c.y)];
  if (c.s.job === 'keeper') {
    const l = D.loose.filter(l => (l.mode === 'wander' || l.mode === 'catch') && Math.hypot(l.x - c.x, l.y - c.y) < 10).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (l) { const goals = pathsNear(l.x, l.y, 2); const path = goals.length && route(at, goals); if (path) return { kind: 'catch', l, path }; }
    // hungry animals come before poop: the lowest bowl they look after
    const low = exhibits().filter(o => (c.s.at == null || o.id === c.s.at) && FOODS.some(f => o.food[f]) && animalsIn(o).length && bowlOf(o) < TUNE.lowBowl).sort((a, b) => bowlOf(a) - bowlOf(b));
    for (const o of low) { const path = route(at, viewTiles(o)); if (path) return { kind: 'feed', o, path }; }
    const mine = exhibits().filter(o => (c.s.at == null || o.id === c.s.at) && dirtOf(o) >= 8).sort((a, b) => dirtOf(b) - dirtOf(a));
    for (const o of mine) { const path = route(at, viewTiles(o)); if (path) return { kind: 'clean', o, path }; }
    const home = c.s.at != null && thingById(c.s.at);
    if (home) { const v = viewTiles(home); if (v.length) { const path = route(at, [pick(v)]); if (path) return { kind: 'idle', path }; } }
  } else if (c.s.job === 'vet') {
    for (const o of exhibits().filter(o => sickIn(o).length)) { const path = route(at, viewTiles(o)); if (path) return { kind: 'heal', o, path, t: 0 }; }
  } else {
    const ps = D.puddles.filter(mopable).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    for (const q of ps) { const path = route(at, [[q.x, q.y]]); if (path) return { kind: 'mop', q, path }; }
    for (const o of loos().filter(o => dirtOf(o) >= 8).sort((a, b) => dirtOf(b) - dirtOf(a))) { const path = route(at, viewTiles(o)); if (path) return { kind: 'clean', o, path }; }
  }
  const ps = pathTiles(); if (ps.length) { const path = route(at, [pick(ps)]); if (path) return { kind: 'idle', path }; }
  return null;
}
function stepCrew(c, dt) {
  if (c.bubble && D.t > c.bubble.until) c.bubble = null;
  // the sleepy one naps; the clumsy keeper leaves a gate open now and then
  if (c.s.q === 'sleepy' && D.t >= c.wake) { c.asleep = !c.asleep; c.wake = D.t + (c.asleep ? QUIRK.napFor : rnd(...QUIRK.napEvery)); }
  if (c.asleep) return;
  if (c.s.q === 'clumsy' && c.slip && D.t >= c.slip) {
    c.slip = D.t + rnd(30, 70);
    const ex = exhibits().filter(o => (c.s.at == null || o.id === c.s.at) && animalsIn(o).some(a => !RT.get(a.id)?.out));
    const o = pick(ex), a = o && pick(animalsIn(o).filter(a => !RT.get(a.id)?.out));
    if (a) { letOut(a, 'keeper', 40); say(t('crew.escaped', { n: c.s.name }), picSrc('person', KEEPER)); }
  }
  // pick a job now and then, or when the last one is done
  if ((c.think -= dt) <= 0 || !c.job) { c.think = 1.5; if (!c.job || c.job.kind === 'idle') c.job = crewJob(c); else if (c.job.kind === 'catch' && c.job.l.mode === 'wander') { const n = crewJob(c); if (n && n.kind === 'catch') c.job = n; } }
  const j = c.job; if (!j) return;
  if (j.path.length) {
    const [tx, ty] = j.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), sp = TUNE.walk * 1.2 * (c.s.q === 'speedy' ? 2 : 1) * crewSpeed(c.s) * dt;
    if (dx) c.face = dx > 0 ? 1 : -1;
    if (d <= sp) { c.x = tx; c.y = ty; j.path.shift(); } else { c.x += dx / d * sp; c.y += dy / d * sp; }
    return;
  }
  if (j.kind === 'catch') { if ((j.l.mode === 'wander' || j.l.mode === 'catch') && Math.hypot(j.l.x - c.x, j.l.y - c.y) < 2.6) { catchLoose(j.l); c.bubble = { text: t('crew.say.caught'), until: D.t + 1.2, kind: 'wow' }; } c.job = null; }
  else if (j.kind === 'mop') { const i = D.puddles.indexOf(j.q); if (i >= 0) { mopAt(i); c.bubble = { text: t('crew.say.mop'), until: D.t + 1.2, kind: 'meh' }; } c.job = null; }
  else if (j.kind === 'clean') {
    j.o.dirt = Math.max(0, dirtOf(j.o) - TUNE.cleanRate * (c.s.q === 'tidy' ? 2 : 1) * crewSkill(c.s) * dt);
    if (!c.bubble && Math.random() < dt) c.bubble = { text: t('crew.say.clean'), until: D.t + 1, kind: 'meh' };
    // the talker tells visitors walking by a fun fact
    if (c.s.q === 'talker') for (const v of D.visitors) if (!v.out && v.paid && !v.seen.has('talk') && Math.hypot(v.x - c.x, v.y - c.y) < 2) { v.seen.add('talk'); react(v, 'wow', 'say.keeperTalk', {}, t('crew.say.talk')); }
    if (dirtOf(j.o) <= 0) c.job = null;
  } else if (j.kind === 'feed') { D.bowl[j.o.id] = 100; c.bubble = { text: t('crew.say.feed'), until: D.t + 1.2, kind: 'wow' }; c.job = null; }
  else if (j.kind === 'heal') {
    // one animal at a time, quicker as the vet gets better
    j.t += dt * crewSkill(c.s) * (c.s.q === 'tidy' ? 1.5 : 1);
    if (!c.bubble) c.bubble = { text: t('crew.say.heal'), until: D.t + 1, kind: 'meh' };
    if (j.t >= TUNE.healTime) { const a = sickIn(j.o)[0]; if (a) { a.sick = false; SFX.catch(); } j.t = 0; if (!sickIn(j.o).length) c.job = null; }
  } else c.job = null;
}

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
  const wages = stands().reduce((n, o) => n + wage(o), 0) + S.crew.reduce((n, c) => n + crewWage(c), 0);
  const food = exhibits().reduce((n, o) => n + (animalsIn(o).length ? FOODS.filter(f => o.food[f]).length * TUNE.food : 0), 0);
  S.money -= wages + food;
  // the crew get a day's work on them, and some get better at it
  const ups = [];
  for (const c of S.crew) { const was = lvl(c); c.days = (c.days || 0) + 1; if (lvl(c) > was) ups.push(t('crew.levelUp', { n: c.name, l: lvl(c) })); }
  // a few animals catch a cold overnight, three times as likely in a messy exhibit
  let caught = 0;
  for (const a of S.animals) { const o = thingById(a.home); if (!o || a.sick) continue; if (Math.random() < TUNE.sickOdds * (dirty(o) ? 3 : 1)) { a.sick = true; caught++; } }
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
    ${ups.map(u => `<p><b>${u}</b></p>`).join('')}
    ${caught ? `<p class="warn">${t('ill.caught', { n: caught })}</p>` : ''}
    ${D.gatorTaps ? `<p>${t('gator.spotted', { n: D.gatorTaps, all: S.gators })}</p>` : ''}
    <p>${t('made', { t: D.tickets, s: D.snacks, g: D.gifts })}</p>${D.noLoo ? `<p class="warn">${D.noLoo === 1 ? t('loo.oneHome') : t('loo.wentHome', { n: D.noLoo })}</p>` : ''}${D.oops ? `<p class="warn">${t('loo.accidents', { n: D.oops })}</p>` : ''}${D.soldOut?.size ? `<p class="warn">${t('shelf.soldOut', { l: [...D.soldOut].map(i => t('shelf.items.' + i)).join(', ') })}</p>` : ''}<p>${t('spent', { w: wages, f: food })}</p>
    <p class="score">${t('dayScore', { n: score })}${newBest ? ' · ' + t('newBest') : ' · ' + t('bestScore', { n: S.best })}</p>
    <div class="row"><button class="btn go" data-act="next">${t('nextMorning')}</button></div>`);
}
function nextMorning() { D = null; RT.forEach(r => { r.out = false; }); startBuild(); }

// ---------- Drawing ----------
// where each animal stands in its exhibit, wandering a little
function animalHome(a) {
  let r = RT.get(a.id);
  if (!r) { const P = sizeOf(thingById(a.home) || {}) * T; r = { px: rnd(10, P - 10), py: rnd(14, P - 8), tx: 0, ty: 0, face: Math.random() < .5 ? 1 : -1, next: 0, think: rnd(1, 6), out: false }; RT.set(a.id, r); }
  return r;
}
const KIND_FLOOR = {
  savanna: (g, X, Y, n) => { g.fillStyle = '#d8c06a'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#b89a48'; for (let i = 0; i < 14; i++) g.fillRect(X + (i * 37 % 44) + 2, Y + (i * 23 % 42) + 3, 2, 1); g.fillStyle = '#9aa040'; for (let i = 0; i < 6; i++) g.fillRect(X + (i * 29 % 40) + 4, Y + (i * 17 % 38) + 6, 1, 3); },
  pool: (g, X, Y, n) => { g.fillStyle = '#9a9690'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#3a8fd0'; g.fillRect(X + 3, Y + 3, 42, 42); g.fillStyle = '#5aaee8'; for (let i = 0; i < 5; i++) { const o = (n / 300 + i * 9) % 38; g.fillRect(X + 5 + (i * 13) % 32, Y + 5 + o, 6, 1); } },
  aviary: (g, X, Y) => { g.fillStyle = '#6aa84a'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#4e8a36'; for (let i = 0; i < 12; i++) g.fillRect(X + (i * 31 % 44) + 2, Y + (i * 19 % 42) + 3, 2, 2); },
  jungle: (g, X, Y) => { g.fillStyle = '#3d7a2c'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#2f6b22'; for (let i = 0; i < 16; i++) g.fillRect(X + (i * 29 % 44) + 2, Y + (i * 17 % 42) + 3, 3, 2); g.fillStyle = '#6aa84a'; for (let i = 0; i < 8; i++) g.fillRect(X + (i * 37 % 40) + 4, Y + (i * 23 % 40) + 5, 1, 2); },
  arctic: (g, X, Y) => { g.fillStyle = '#e8f4ff'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#bfe0f4'; for (let i = 0; i < 12; i++) g.fillRect(X + (i * 31 % 42) + 3, Y + (i * 19 % 40) + 4, 4, 1); g.fillStyle = '#9ad0ee'; g.fillRect(X + 26, Y + 28, 16, 10); g.fillStyle = '#c8ecff'; g.fillRect(X + 28, Y + 30, 5, 1); },
  reptile: (g, X, Y) => { g.fillStyle = '#7a6a50'; g.fillRect(X, Y, 48, 48); g.fillStyle = '#d8b878'; g.fillRect(X + 3, Y + 6, 42, 39); g.fillStyle = '#c49c58'; for (let i = 0; i < 10; i++) g.fillRect(X + 4 + (i * 31 % 38), Y + 8 + (i * 17 % 34), 3, 1); g.fillStyle = '#a04a20'; g.fillRect(X, Y, 48, 6); },
};
// Any size from the one 48 px drawing: draw it on a spare canvas, then lay
// its 16 px tiles out at the exhibit's size, corners in the corners, the
// edge tiles repeated along the edges and the middle one inside, so the
// pixels stay whole (a stretched drawing came out blurry at 2/3 and 4/3).
const pen = document.createElement('canvas'); pen.width = pen.height = 48;
const pg = pen.getContext('2d');
function laidOut(o, paint, g = cx, X = o.x * T, Y = o.y * T) {
  const n = sizeOf(o);
  pg.clearRect(0, 0, 48, 48); paint(pg, 0, 0);
  if (n === 3) return g.drawImage(pen, X, Y);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const si = i === 0 ? 0 : i === n - 1 ? 2 : 1, sj = j === 0 ? 0 : j === n - 1 ? 2 : 1;
    g.drawImage(pen, si * T, sj * T, T, T, X + i * T, Y + j * T, T, T);
  }
}
// one painted square, 8 x 8, in the zoo's 16-bit ground style
function drawSquare(g, ch, x, y, now) {
  if (ch === 'g') { g.fillStyle = '#6aa84a'; g.fillRect(x, y, 8, 8); g.fillStyle = '#4e8a36'; g.fillRect(x + 1, y + 2, 1, 2); g.fillRect(x + 5, y + 5, 1, 2); }
  else if (ch === 's') { g.fillStyle = '#e2cc84'; g.fillRect(x, y, 8, 8); g.fillStyle = '#c4a85e'; g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x + 6, y + 4, 1, 1); g.fillRect(x + 3, y + 6, 1, 1); }
  else if (ch === 'w') { g.fillStyle = '#3a8fd0'; g.fillRect(x, y, 8, 8); g.fillStyle = '#8ed8ff'; g.fillRect(x + 1 + Math.floor(now / 500 + x) % 4, y + 3, 3, 1); }
  else if (ch === 'i') { g.fillStyle = '#e8f4ff'; g.fillRect(x, y, 8, 8); g.fillStyle = '#bfe0f4'; g.fillRect(x + 1, y + 5, 4, 1); g.fillRect(x + 4, y + 2, 3, 1); }
  else if (ch === 'r') { g.fillStyle = '#8a8f96'; g.fillRect(x + 1, y + 1, 6, 6); g.fillRect(x, y + 2, 8, 4); g.fillStyle = '#62676d'; g.fillRect(x + 1, y + 6, 6, 1); g.fillRect(x + 7, y + 3, 1, 3); g.fillStyle = '#b8bcc2'; g.fillRect(x + 2, y + 2, 2, 1); }
  else if (ch === 't') { g.fillStyle = '#6b4423'; g.fillRect(x + 3, y + 5, 2, 3); g.fillStyle = '#2f7a2c'; g.fillRect(x + 1, y + 1, 6, 4); g.fillRect(x + 2, y, 4, 6); g.fillStyle = '#5aa83a'; g.fillRect(x + 2, y + 1, 2, 1); }
}
function drawPaint(o, g, X, Y, now) {
  const p = paintOf(o), n = cells(o);
  for (let i = 0; i < p.length; i++) if (p[i] !== '.') drawSquare(g, p[i], X + (i % n) * 8, Y + Math.floor(i / n) * 8, now);
}
function drawExhibit(o, now, g = cx, X = o.x * T, Y = o.y * T) {
  const P = sizeOf(o) * T;
  laidOut(o, (pg, x, y) => KIND_FLOOR[o.kind](pg, x, y, now), g, X, Y);
  drawPaint(o, g, X, Y, now);
  // poop piles, one per `TUNE.pile` of dirt, in spots that stay put
  const piles = Math.min(8, Math.floor(dirtOf(o) / TUNE.pile)), pp = spr('poop');
  for (let i = 0; i < piles; i++) g.drawImage(pp, X + 4 + ((o.id * 37 + i * 53) % (P - 16)), Y + 8 + ((o.id * 23 + i * 31) % (P - 18)));
  const e = o.extras;
  if (e.water && o.kind !== 'pool') { g.fillStyle = '#3a8fd0'; g.beginPath(); g.ellipse(X + P - 14, Y + P - 12, 9, 5, 0, 0, 7); g.fill(); g.fillStyle = '#8ed8ff'; g.fillRect(X + P - 18, Y + P - 14, 5, 1); }
  if (e.rocks) g.drawImage(spr('rocks'), X + 3, Y + P - 11);
  if (e.lamp) { g.globalAlpha = .25 + .08 * Math.sin(now / 300); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(X + 9, Y + 14, 10, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(spr('lamp'), X + 4, Y + 7); }
  if (e.tree) g.drawImage(spr('tree'), X + P - 12, Y + 2);
  if (e.cave) { g.fillStyle = '#62676d'; g.beginPath(); g.ellipse(X + 8, Y + P - 18, 7, 6, 0, Math.PI, 0); g.fill(); g.fillRect(X + 1, Y + P - 18, 14, 2); g.fillStyle = '#1b1410'; g.beginPath(); g.ellipse(X + 8, Y + P - 17, 4, 4, 0, Math.PI, 0); g.fill(); }
  if (e.ropes) { g.fillStyle = '#8a5a2e'; const rx = X + P / 2 - 8; g.fillRect(rx, Y + 5, 2, 18); g.fillRect(rx + 14, Y + 5, 2, 18); g.fillStyle = '#c7a26a'; for (let i = 0; i < 4; i++) g.fillRect(rx + 2, Y + 8 + i * 4, 12, 1); }
  // food bowls along the bottom edge
  FOODS.filter(f => o.food[f]).forEach((f, i) => { g.fillStyle = '#6a6a70'; const fx = X + P / 2 - 11 + i * 5; g.fillRect(fx, Y + P - 6, 5, 3); const left = bowlOf(o); if (left > 0) { const h = left > 50 ? 5 : 3; g.drawImage(spr(f), 0, 0, spr(f).width, spr(f).height, fx, Y + P - 5 - h, 5, h); } });
}
function drawExhibitTop(o, now) {
  const X0 = o.x * T, Y0 = o.y * T, P = sizeOf(o) * T;
  laidOut(o, (g, X, Y) => topBorder(o, g, X, Y));
  const g = cx, X = X0, Y = Y0;
  if (o.kind === 'reptile') RDG.text(g, 'REPTILES', X + P / 2 - 15, Y + 1, '#f2d06a');
  if (o.sign) { const sx = X + P / 2 - 24; g.fillStyle = '#4e2d14'; g.fillRect(sx + 22, Y - 4, 2, 8); g.fillStyle = '#e8d2a0'; g.fillRect(sx + 12, Y - 12, 22, 10); g.strokeStyle = '#4e2d14'; g.strokeRect(sx + 12.5, Y - 11.5, 21, 9); const s = spr(o.sign); g.drawImage(s, 0, 0, s.width, s.height, sx + 17, Y - 11, 12, 8); }
  if (mode === 'build' && ordersFor(o).length) { const c = X + P / 2 - 4, m = Y + P / 2 - 4; g.drawImage(spr('crate'), c, m); RDG.text(g, String(ordersFor(o).length), c + 3, m + 11, '#fff'); }
}
function topBorder(o, g, X, Y) {
  if (o.kind === 'savanna') { g.fillStyle = '#7a4a22'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); g.fillStyle = '#4e2d14'; for (let i = 0; i < 48; i += 8) { g.fillRect(X + i, Y, 2, 3); g.fillRect(X + i, Y + 45, 2, 3); g.fillRect(X, Y + i, 3, 2); g.fillRect(X + 45, Y + i, 3, 2); } }
  if (o.kind === 'aviary') { g.fillStyle = 'rgba(30,30,30,.35)'; for (let i = 0; i < 48; i += 6) { g.fillRect(X + i, Y, 1, 48); g.fillRect(X, Y + i, 48, 1); } g.fillStyle = '#62676d'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); }
  if (o.kind === 'jungle') { g.fillStyle = '#2f6b22'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); g.fillStyle = '#5aa83a'; for (let i = 2; i < 46; i += 6) { g.fillRect(X + i, Y + 2, 2, 3); g.fillRect(X + 2, Y + i, 3, 2); g.fillRect(X + 43, Y + i + 3, 3, 2); } }
  if (o.kind === 'arctic') { g.fillStyle = '#9be0f0'; g.fillRect(X, Y, 48, 2); g.fillRect(X, Y + 46, 48, 2); g.fillRect(X, Y, 2, 48); g.fillRect(X + 46, Y, 2, 48); g.fillStyle = '#fff'; for (let i = 0; i < 48; i += 8) { g.fillRect(X + i, Y, 3, 1); g.fillRect(X + i + 2, Y + 47, 3, 1); } }
  if (o.kind === 'reptile') { g.fillStyle = 'rgba(190,240,255,.35)'; g.fillRect(X + 3, Y + 6, 42, 3); g.fillStyle = '#9be0f0'; g.fillRect(X + 2, Y + 6, 1, 40); g.fillRect(X + 45, Y + 6, 1, 40); g.fillRect(X + 2, Y + 45, 44, 1); }
}
function drawAnimals(o, now, dt) {
  const kX = o.x * T, kY = o.y * T;
  for (const a of animalsIn(o)) {
    const r = animalHome(a); if (r.out) continue;
    if (mode === 'day' || mode === 'build') {
      const P = sizeOf(o) * T; if (now > r.next || r.px > P - 4 || r.py > P - 2) { r.tx = rnd(8, P - 8); r.ty = rnd(14, P - 8); r.next = now + rnd(1500, 4000); }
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
const SWATCH = { savanna: '#d8c06a', pool: '#3a8fd0', aviary: '#6aa84a', reptile: '#d8b878', jungle: '#2f6b22', arctic: '#e8f4ff' };
function drawThought(x, y, want) {
  if (!want) return;
  x = Math.round(x); y = Math.round(y);
  cx.fillStyle = '#1b1410'; cx.fillRect(x - 7, y - 12, 14, 12); cx.fillStyle = '#fff'; cx.fillRect(x - 6, y - 11, 12, 10); cx.fillRect(x - 1, y - 1, 2, 2);
  if (want === 'crowd') RDG.text(cx, '!!', x - 4, y - 9, '#d0453a');
  else if (want === 'sick') { cx.fillStyle = '#d0453a'; cx.fillRect(x - 1, y - 10, 3, 8); cx.fillRect(x - 4, y - 7, 9, 3); }
  else if (want.startsWith('home:')) { const k = want.slice(5); cx.fillStyle = SWATCH[k]; cx.fillRect(x - 4, y - 9, 8, 6); if (k === 'aviary') { cx.fillStyle = '#333'; cx.fillRect(x - 1, y - 9, 1, 6); cx.fillRect(x - 4, y - 7, 8, 1); } if (k === 'pool') { cx.fillStyle = '#8ed8ff'; cx.fillRect(x - 3, y - 7, 4, 1); } }
  else { const s = spr(want); const k = Math.min(10 / s.width, 8 / s.height); cx.drawImage(s, 0, 0, s.width, s.height, x - Math.round(s.width * k / 2), y - 10, Math.round(s.width * k), Math.round(s.height * k)); }
}
// the restrooms: a little blue building with two doors and a toilet sign;
// a messy one has stink lines and a fly
function drawLoo(o, now) {
  const X = o.x * T, Y = o.y * T, g = cx;
  g.fillStyle = '#3a5a7a'; g.fillRect(X + 1, Y + 3, 30, 5);
  g.fillStyle = '#7aa6c8'; g.fillRect(X + 2, Y + 8, 28, 22); g.fillStyle = '#5a86a8'; g.fillRect(X + 2, Y + 27, 28, 3);
  g.fillStyle = '#4e2d14'; g.fillRect(X + 5, Y + 17, 8, 13); g.fillRect(X + 19, Y + 17, 8, 13);
  g.fillStyle = '#fbf8ef'; g.fillRect(X + 12, Y + 9, 8, 7); g.drawImage(spr('toilet'), X + 13, Y + 8);
  g.fillStyle = '#f2c230'; g.fillRect(X + 11, Y + 23, 1, 1); g.fillRect(X + 25, Y + 23, 1, 1);
  if (dirty(o)) {
    g.fillStyle = '#7fb83a';
    for (let i = 0; i < 3; i++) { const w = Math.sin(now / 250 + i * 2) * 2; g.fillRect(X + 8 + i * 8 + w, Y - 2 - i % 2 * 2, 1, 4); }
    g.fillStyle = '#1b1410'; g.fillRect(X + 16 + Math.round(Math.sin(now / 160) * 6), Y + 1 + Math.round(Math.cos(now / 210) * 2), 1, 1);
  }
}
function drawStand(o, now) {
  const X = o.x * T, Y = o.y * T, g = cx, stripe = { snack: '#d0453a', gift: '#3a6fd0', drink: '#e3a93c' }[o.kind];
  g.fillStyle = '#8a5a2e'; g.fillRect(X + 2, Y + 12, 28, 18); g.fillStyle = '#c7a26a'; g.fillRect(X + 2, Y + 22, 28, 8);
  if (o.staff) g.drawImage(spr('person', { colors: STAFF }), X + 12, Y + 10);
  g.fillStyle = '#c7a26a'; g.fillRect(X + 2, Y + 20, 28, 3);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fbf8ef' : stripe; g.fillRect(X + i * 4 + 2, Y + 2, 4, 9); }
  g.fillStyle = '#1b1410'; g.fillRect(X + 2, Y + 11, 28, 1);
  const icon = spr(ICON[o.kind]); g.drawImage(icon, X + 4, Y + 22);
  if (o.campfire) { g.fillStyle = '#62676d'; g.fillRect(X + 18, Y + 28, 10, 3); flame(X + 23, Y + 28, 4, now); }
  if (napping(o)) { const b = Math.floor(now / 400) % 3; for (let i = 0; i <= b; i++) RDG.text(g, 'Z', X + 18 + i * 4, Y + 6 - i * 4, '#fbf8ef'); }
  if (o.fire > 0) for (let i = 0; i < o.fire; i++) flame(X + 6 + i * 7, Y + 6, 6, now + i * 130);
}
function drawDecor(o, now) {
  const X = o.x * T, Y = o.y * T;
  if (o.kind === 'statue') {
    cx.fillStyle = '#8a8680'; cx.fillRect(X + 3, Y + 11, 10, 4); cx.fillStyle = '#6e6a64'; cx.fillRect(X + 3, Y + 14, 10, 1);
    cx.drawImage(spr('uncle', { colors: STONE }), X + 4, Y + 1);
    return;
  }
  const s = spr(o.kind); cx.drawImage(s, X + 8 - (s.width >> 1), Y + 14 - s.height);
  if (o.kind === 'fountain' && Math.floor(now / 250) % 2) { cx.fillStyle = '#c8ecff'; cx.fillRect(X + 7, Y + 3, 1, 1); cx.fillRect(X + 9, Y + 4, 1, 1); }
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
  if (p.k === 'brown') { const s = spr('poop'); cx.drawImage(s, X + 8 - (s.width >> 1), Y + 13 - s.height); return; }
  if (p.k === 'oops') { cx.fillStyle = '#e8d24a'; cx.beginPath(); cx.ellipse(X + 8, Y + 10, 5, 2.5, p.seed, 0, 7); cx.fill(); cx.fillStyle = '#fff6a8'; cx.fillRect(X + 6, Y + 9, 2, 1); return; }
  if (p.k) { const s = spr(p.k === 'poop' && D.doo ? 'doo' : p.k === 'snow' && D.snow === 'men' ? 'snowman' : p.k); cx.drawImage(s, X + 8 - (s.width >> 1), Y + 13 - s.height); return; }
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
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2f4a22'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  cx.fillStyle = '#7cbc4e'; cx.fillRect(0, 0, LW, LH);
  cx.drawImage(ground, 0, 0);
  drawBack(now); drawGate();
  for (const o of exhibits()) drawExhibit(o, now);
  for (const o of exhibits()) drawAnimals(o, now, dt);
  for (const o of exhibits()) drawExhibitTop(o, now);
  for (const o of stands()) drawStand(o, now);
  for (const o of loos()) drawLoo(o, now);
  for (const o of decor()) drawDecor(o, now);
  if (D) {
    for (const p of D.puddles) drawPuddle(p);
    const people = D.visitors.filter(v => !v.out).map(v => ({ y: v.y, f: () => { drawPerson(v.x, v.y, v.sick ? SICK : v.pal, v.face, v.bubble?.text, v.bubble?.kind); if (D.rain === 'brella' && v.paid) drawBrella(v); } }));
    for (const c of D.crew) people.push({ y: c.y, f: () => { drawPerson(c.x, c.y, palOf(c.s.job), c.face, c.asleep ? 'ZZZ' : c.bubble?.text, c.bubble?.kind || 'meh'); } });
    const loose = D.loose.map(l => ({ y: l.y, f: () => { const s = spr(l.sp, { flip: l.face < 0 }); cx.drawImage(s, Math.round(l.x * T + 8 - s.width / 2), Math.round(l.y * T + 13 - s.height)); if (l.mode === 'parade') { cx.fillStyle = '#f2c230'; cx.fillRect(Math.round(l.x * T + 6), Math.round(l.y * T + 13 - s.height - 3), 4, 2); } } }));
    [...people, ...loose].sort((a, b) => a.y - b.y).forEach(o => o.f());
    if (D.truck && D.truck.x < W + 2) drawTruck();
    drawGators(now);
    if (D.ghost) { const g = D.ghost, s = spr('uncle'); cx.globalAlpha = .7 * (1 - g.t / 4); cx.drawImage(s, Math.round((g.x + Math.sin(g.t * 3) * .4) * T), Math.round((g.y - g.t * .8) * T)); cx.globalAlpha = 1; }
    for (const f of D.fx) { cx.fillStyle = f.col; cx.fillRect(Math.round((f.x + f.vx * (.5 - f.t)) * T), Math.round((f.y + f.vy * (.5 - f.t)) * T), 2, 2); }
    if (D.heat === 'hot' && !D.iced) { cx.fillStyle = 'rgba(255,140,40,.12)'; cx.fillRect(0, 0, LW, LH); }
    if (D.rain) { cx.fillStyle = D.rain === 'brella' ? 'rgba(30,50,100,.1)' : 'rgba(30,50,100,.2)'; cx.fillRect(0, 0, LW, LH); cx.fillStyle = '#bfe4ff'; for (let i = 0; i < 90; i++) cx.fillRect((i * 47 + now / 6) % LW | 0, (i * 29 + now / 3) % LH | 0, 1, 3); }
    if (D.snow) { cx.fillStyle = 'rgba(230,240,255,.18)'; cx.fillRect(0, 0, LW, LH); cx.fillStyle = '#fff'; for (let i = 0; i < 78; i++) cx.fillRect((i * 47 + Math.sin(now / 700 + i) * 6 + LW) % LW | 0, (i * 29 + now / 30) % LH | 0, 2, 2); }
    if (D.disco && D.loose.some(l => l.why === 'power' && l.mode === 'parade')) { const c = ['rgba(240,80,160,.12)', 'rgba(80,160,240,.12)', 'rgba(240,210,60,.12)'][Math.floor(now / 300) % 3]; cx.fillStyle = c; cx.fillRect(0, 0, LW, LH); }
    if (D.soaked) for (let i = 0; i < 18; i++) { cx.fillStyle = '#8ed8ff'; cx.fillRect((i * 53 + now / 8) % LW | 0, (i * 37 + now / 5) % (LH - 16) | 0, 1, 3); }
    if (D.music) { const w = RDG.textWidth(D.music.toUpperCase()) + 12, R = cam.x + VW * T - IN.r, Y0 = cam.y + IN.t; cx.fillStyle = '#1b1410'; cx.fillRect(R - w - 3, Y0 + 2, w + 2, 9); cx.fillStyle = '#f2c230'; cx.fillRect(R - w - 2, Y0 + 3, w, 7); RDG.text(cx, '♪ ' + D.music, R - w, Y0 + 4, '#1b1410'); }
    if (D.price !== TUNE.ticket) { const s = '$' + D.price; cx.fillStyle = '#1b1410'; cx.fillRect(GATE[0][0] * T + 6, ROAD * T + 4, RDG.textWidth(s) + 4, 8); RDG.text(cx, s, GATE[0][0] * T + 8, ROAD * T + 5, '#f2d06a'); }
  }
  drawGhost();
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
// the ghost of what the tool would build, and the keyboard cursor
function drawGhost() {
  // what Move has picked up gets a gold outline, with or without a pointer (a phone has none)
  const mv = mode === 'build' && tool === 'move' && moving && thingById(moving);
  if (mv) { const k = dimsOf(mv); cx.strokeStyle = '#f2c230'; cx.lineWidth = 2; cx.strokeRect(mv.x * T + 1, mv.y * T + 1, k.w * T - 2, k.h * T - 2); }
  const at = cur.on ? cur : hover; if (!at) return;
  if (mode === 'build' && tool && tool !== 'doze' && (tool !== 'move' || mv)) {
    const kind = mv ? mv.kind : tool, size = mv ? mv.size : KINDS[kind]?.pen ? exSize : undefined, k = kind === 'path' ? { w: 1, h: 1 } : dims(kind, size);
    const x = at.x - Math.floor((k.w - 1) / 2), y = at.y - Math.floor((k.h - 1) / 2), ok = canPlace(kind, x, y, mv, size);
    cx.fillStyle = ok ? 'rgba(255,255,255,.35)' : 'rgba(208,69,58,.45)'; cx.fillRect(x * T, y * T, k.w * T, k.h * T);
    cx.strokeStyle = ok ? '#fff' : '#d0453a'; cx.lineWidth = 1; cx.strokeRect(x * T + .5, y * T + .5, k.w * T - 1, k.h * T - 1);
  } else if (cur.on) {
    cx.strokeStyle = '#f2c230'; cx.lineWidth = 2; cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2);
  }
  if (mode === 'build' && tool === 'doze') { cx.strokeStyle = '#d0453a'; cx.lineWidth = 2; cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2); }
}

// ---------- Input ----------
// Since the map scrolls (8 Dec), a drag looks around and a tap acts when the
// finger comes up, except with Path or Take down, where a drag paints as it
// always did and the view slides along when the finger nears an edge.
const tileAt = e => { const r = cv.getBoundingClientRect(); return { fx: (e.clientX - r.left - cv.clientLeft) / cv.clientWidth * VW + cam.x / T, fy: (e.clientY - r.top - cv.clientTop) / cv.clientHeight * VH + cam.y / T }; };
let painting = false, drag = null, pinch = null, zoomSave = 0;
// two fingers on the map are a pinch: no tap, no drag, no painting
const fingers = new Map();
const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
cv.addEventListener('pointerdown', e => {
  if (cardOpen()) return;
  if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size >= 2) { drag = null; painting = false; pinch = { d0: spread().d, z0: S.zoom || 1 }; try { cv.setPointerCapture(e.pointerId); } catch (err) { } return; }
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  cur.on = false; cv.focus({ preventScroll: true });
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  if (mode === 'build' && (tool === 'path' || tool === 'doze')) { painting = true; tapBuild(x, y); return; }
  drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
});
cv.addEventListener('pointerup', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag; drag = null;
  if (d.moved || cardOpen()) return;
  const { fx, fy } = tileAt(e);
  if (mode === 'build') tapBuild(Math.floor(fx), Math.floor(fy)); else if (mode === 'day') tapDay(fx, fy);
});
cv.addEventListener('wheel', e => { if (mode === 'title') return; e.preventDefault(); if (e.ctrlKey) { setZoom((S.zoom || 1) * Math.exp(-e.deltaY / 100), e.clientX, e.clientY); clearTimeout(zoomSave); zoomSave = setTimeout(save, 400); return; } cam.x += e.deltaX || (e.shiftKey ? e.deltaY : 0); cam.y += e.shiftKey ? 0 : e.deltaY; camClamp(); }, { passive: false });
cv.addEventListener('pointermove', e => {
  if (cardOpen()) { painting = false; drag = null; return; }
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && fingers.size >= 2) { const p = spread(); setZoom(pinch.z0 * p.d / pinch.d0, p.x, p.y); return; }
  if (drag && drag.id === e.pointerId) {
    const k = cv.width / cv.clientWidth, dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) { cam.x = drag.cx - dx * k; cam.y = drag.cy - dy * k; camClamp(); }
    return;
  }
  const { fx, fy } = tileAt(e), x = Math.floor(fx), y = Math.floor(fy);
  if (e.pointerType === 'mouse') hover = { x, y };
  if (painting) {
    const r = cv.getBoundingClientRect(), ex = (e.clientX - r.left) / r.width, ey = (e.clientY - r.top) / r.height, s = 4;
    if (ex < .08) cam.x -= s; if (ex > .92) cam.x += s; if (ey < .08) cam.y -= s; if (ey > .92) cam.y += s; camClamp();
  }
  if (painting && mode === 'build' && x >= 0 && y >= 0 && x < W && y < H) {
    if (tool === 'path' && canPlace('path', x, y)) place(x, y);
    if (tool === 'doze' && isPath(x, y) && !isGate(x, y) && !thingAt(x, y)) doze(x, y);
  }
});
cv.addEventListener('pointerleave', () => { hover = null; });
['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { painting = false; }));
cv.addEventListener('pointercancel', () => { drag = null; });
['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { fingers.delete(e.pointerId); if (pinch && fingers.size < 2) { pinch = null; drag = null; save(); } }));
$('#zoomIn').addEventListener('click', () => zoomStep(1));
$('#zoomOut').addEventListener('click', () => zoomStep(-1));
addEventListener('keydown', e => {
  if (cardOpen() || e.target.closest?.('input')) return;
  const k = e.key;
  if (k === 'h' || k === 'H') { if (mode !== 'title') toggleHelp(); return; }
  if (!$('#help').hidden && k === 'Escape') { toggleHelp(false); return; }
  if (mode === 'title') return;
  if (k === '+' || k === '=') { zoomStep(1); return; }
  if (k === '-' || k === '_') { zoomStep(-1); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  const onMap = document.activeElement === cv || document.activeElement === document.body;
  if (d && onMap) {
    e.preventDefault();
    // the cursor starts in the middle of what's on screen, and the view follows it
    if (cur.on) { cur.x = clamp(cur.x + d[0], 0, W - 1); cur.y = clamp(cur.y + d[1], 0, H - 1); }
    else { cur.x = Math.floor(cam.x / T + VW / 2); cur.y = Math.floor(cam.y / T + VH / 2); }
    cur.on = true; camKeep(cur.x, cur.y); return;
  }
  if ((k === ' ' || k === 'Enter') && onMap) {
    e.preventDefault(); cur.on = true;
    if (mode === 'build') tapBuild(cur.x, cur.y); else if (mode === 'day') tapDay(cur.x + .5, cur.y + .5);
    return;
  }
  if (k === 'Escape' && mode === 'build') { setTool(null); return; }
  if (mode === 'build' && /^[1-9]$/.test(k)) { if (GROUPS[+k - 1]) pickGroup(GROUPS[+k - 1].id); if (tool) say(t('tools.' + tool), picSrc(ICON[tool]), 1200); return; }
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
