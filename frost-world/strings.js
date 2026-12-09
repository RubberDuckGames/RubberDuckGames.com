// Frost World: every word on screen, by key, with whole sentences and
// {placeholders} so a translation can reorder them.
const STR = {
  title: 'Frost World',
  intro: 'You are a tiny forager on a frosted log at sunrise. Gather the ice crystals before the sun melts them, and find out where the paths go.',
  pickFile: 'Pick a file',
  fileNew: 'New',
  fileSum: 'Day {d} · {m} coins',
  day: 'Day {d}',
  health: 'Health', energy: 'Energy', money: '{m} coins',
  meter: '{what} {n} of {max}',
  map: 'Map',
  pack: 'Pack',
  helpBtn: 'How to play and keys',
  closeHelp: 'Close help',
  soundOn: 'Sound on', soundOff: 'Sound off',
  sunLabel: 'How far the sun has come up',

  // what Space does right now
  doTake: 'Space: take the {what}',
  doBed: 'Space: sleep until the next frost',
  doStash: 'Space: open the stash',
  doBench: 'Space: open the bench',
  doHit: 'Space: hit it with the pick',
  doWall: 'Space: hit the ice with the pick',
  doTrader: 'Space: trade',
  doClimb: 'Up and down: climb the vine',
  doFree: 'Hold E: shatter the frost off',
  doFork: 'Left or right: pick a path',
  doRead: 'Space: look at the bridge',

  // lines
  packFull: 'Your pack is full.',
  tooTired: 'Too tired to work. Eat something, or sleep.',
  needPick: 'You need a frost pick for that. Make one at the bench.',
  gotThing: '+{n} {what}',
  gotDew: 'It melted. +1 dew',
  wallCrack: 'The ice cracks.',
  wallOpen: 'The ice wall breaks open!',
  bridgeCant: 'The old bridge is broken. Someone might mend it one day.',
  deadEnd: 'The path ends here. You turn round.',
  hurt: 'Ouch! The frostbit beetle stung you.',
  smashed: 'The beetle shatters into crystals.',
  freed: 'The frost falls away. The beetle shakes itself and wanders off.',
  sneaked: 'It didn\'t see you.',
  seen: 'It sees you!',
  slow: 'It slows down in the sun.',
  sunUp: 'The sun is up. The frost is gone for today.',
  tired: 'Out of energy. You can still walk home.',
  firstPath: 'You push into the moss forest.',
  mapped: 'You know this path now.',
  ate: 'You eat the {what}. +{n} energy',
  sold: 'Sold for {m} coins.',
  bought: 'Bought a {what}.',
  noMoney: 'Not enough coins.',
  quickHead: 'Quick bar: food to eat in one tap',
  quickEmpty: 'Empty',
  quickEmptyLabel: 'Empty. Opens your pack, where Put in quick bar adds food here.',
  made: 'Made: {what}.',
  madeStash: 'Made: {what}. Your pack is full, so it\'s in the stash.',
  welcomeBack: 'A new frost on the log.',

  items: {
    crystal_clear: 'clear crystal', crystal_pink: 'pink crystal', crystal_mint: 'mint crystal',
    crystal_lilac: 'lilac crystal', crystal_sky: 'sky crystal', crystal_rainbow: 'rainbow crystal',
    moss_fiber: 'moss fibre', lichen_thread: 'lichen thread', bark_chip: 'bark chip', dew: 'dew drop',
    dew_tea: 'dew tea', seed_cake: 'seed cake', frost_pick: 'frost pick', pouch: 'bigger pouch',
  },
  rarity: { clear: 'Common', pastel: 'Uncommon', rainbow: 'Rare' },
  places: { base: 'Your nook', clearing: 'The clearing', path: 'The moss forest', journey: 'Along the log', trader: 'The peddler' },

  ctrl: { act: 'Act', use: 'Use', actLabel: 'Act (Space)', useLabel: 'Use (E)', move: 'Move' },
  // the map's place names, in its little pixel letters
  mapLabel: { nook: 'NOOK', clearing: 'CLEARING', trade: 'TRADE' },
  cards: {
    close: 'Close', start: 'Start the day', eat: 'Eat', toQuick: 'Put in quick bar', fromQuick: 'Take off quick bar',
    packT: 'Your pack', packEmpty: 'Nothing in your pack yet.', slots: '{n} of {max} spaces used',
    stashT: 'Your stash', stashHint: 'Things in the stash are safe and don\'t melt.', stashPut: 'Put in stash', stashTake: 'Take',
    stashEmpty: 'The stash is empty.', inPack: 'In your pack', inStash: 'In the stash',
    benchT: 'The bench', make: 'Make', needs: 'Needs', have: 'you have {n}', made: 'Done', notYet: 'You need more of the red ones first.',
    upgrade: 'Your pack gets {n} spaces.',
    traderT: 'The peddler', traderHi: '"Crystals! I pay well for the rare ones. Fresh seed cakes too."',
    sellH: 'Sell', buyH: 'Buy', sell: 'Sell one', sellAll: 'Sell all', sellFor: '{m} each', buy: 'Buy', price: '{m} coins', nothingToSell: 'Nothing to sell.',
    dayT: 'Day {d}', dayDone: 'The sun is up and the frost has melted.', daySlept: 'You curl up in bed until the next frost.',
    fainted: 'Everything went dark. You wake up in your nook.', lost: 'You dropped some of what you carried:',
    newFrost: 'A new frost has covered the log, with new crystals in it.', spread: 'Something frostbit is moving in the clearing again.',
    mapT: 'Map', mapHint: 'Places you know. Paths show once you have walked them to the end.', go: 'Go there',
    youAreHere: 'You are here',
  },

  book: {
    open: 'How to play',
    welcomeT: 'Welcome to the frost',
    welcome: 'There\'s a {n}-page picture book about how it works.',
    start: 'Start playing',
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    pages: [
      ['Wake up', 'Dawn on a frosted log. You wake in your nook.'],
      ['Walk in', 'New paths are walked as you see them. Pick left or right where they split.'],
      ['Before the sun', 'Take crystals before the sunlight reaches them. Melted, they\'re only dew.'],
      ['Make things', 'At the bench, turn what you find into tools, like a frost pick.'],
      ['Frostbit', 'A frostbit beetle stings. Sneak past, hit it, or hold E behind it to free it.'],
      ['Sun up', 'When the sun is up, sleep. A new frost brings new crystals.'],
    ],
  },

  helpTitle: 'How to play',
  help: [
    'Walk with the arrow keys or W A S D (the stick on a phone).',
    'Space (Act) takes, opens and hits. Hold E (Use) behind a frostbit beetle to shatter its frost off; on a path you haven\'t mapped, E turns you round.',
    '1 to 4 use the quick bar. I opens your pack, M the map, H this help, Escape closes a card.',
    'Health: stings from frostbit beetles. At zero you wake at home and drop half of what you carried.',
    'Energy: working costs it, walking a little. Out of energy you walk slowly and can\'t work. Eat to get it back.',
    'The sun comes up over the morning. Crystals in its light melt to dew. Only the crystals and frost come back each day; everything else you do stays.',
    'Paths you have walked to the end are drawn on the map, and you see them from above.',
  ],
};
function t(key, vars) {
  let s = key.split('.').reduce((o, k) => o == null ? o : o[k], STR);
  if (typeof s !== 'string') return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m);
  return s;
}
