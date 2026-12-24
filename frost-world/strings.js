// Frost Runes: every word on screen, by key, with whole sentences and
// {placeholders} so a translation can reorder them.
const STR = {
  title: 'Frost Runes',
  // the home card's line, which lives on the title screen now (23 Dec)
  titleText: 'A tiny forager on a frosted log at sunrise. Walk the road and its hidden ways down, follow the runes into a tangle of moss and stone, pick the crystals before the sun melts them, and free the frostbit beetles or shatter them.',
  play: 'Play', allGames: '← All games', back: 'Back',
  pickFile: 'Pick a file',
  fileNew: 'New',
  fileSum: 'Day {d} · {m} coins',
  day: 'Day {d}',
  health: 'Health', energy: 'Energy', tiredLbl: 'Tired', money: '{m} coins',
  meter: '{what} {n} of {max}',
  map: 'Map',
  pack: 'Pack',
  helpBtn: 'How to play and keys',
  closeHelp: 'Close help',
  soundOn: 'Sound on', soundOff: 'Sound off',
  sunLabel: 'How far the sun has come up',

  // No prompt line says what A does (Randi, 8 Dec: "we prob dont need so
  // much text"); faint corners mark the thing instead (markCorners).

  // lines
  packFull: 'Your pack is full.',
  tooTired: 'Too tired. Eat or sleep.',
  needPick: 'Needs a frost pick (make one at the bench).',
  gotThing: '+{n} {what}',
  gotDew: 'It melted. +1 dew',
  bridgeCant: 'The bridge is broken.',
  sunUp: 'The sun is up.',
  tired: 'Out of energy.',
  ate: '+{n} energy',
  sold: 'Sold for {m} coins.',
  bought: 'Bought a {what}.',
  noMoney: 'Not enough coins.',
  quickHead: 'Quick bar',
  quickEmpty: 'Empty',
  quickEmptyLabel: 'Empty. Opens your pack, where Put in quick bar adds food here.',
  made: 'Made: {what}.',
  madeStash: 'Made: {what}. Your pack is full, so it\'s in the stash.',
  welcomeBack: 'A new frost on the log.',
  hollowShut: 'Frozen shut.',

  items: {
    crystal_clear: 'clear crystal', crystal_pink: 'pink crystal', crystal_mint: 'mint crystal',
    crystal_lilac: 'lilac crystal', crystal_sky: 'sky crystal', crystal_rainbow: 'rainbow crystal',
    moss_fiber: 'moss fibre', lichen_thread: 'lichen thread', bark_chip: 'bark chip', dew: 'dew drop',
    dew_tea: 'dew tea', seed_cake: 'seed cake', frost_pick: 'frost pick', pouch: 'bigger pouch',
  },
  rarity: { clear: 'Common', pastel: 'Uncommon', rainbow: 'Rare' },
  places: { base: 'Your nook', clearing: 'The clearing', path: 'The moss forest', journey: 'Along the log', trader: 'The peddler' },

  // the round buttons carry a controller's letters, no words (Randi, 8 Dec);
  // X, not B, because on a controller B closes cards and X is Use
  // the round buttons' words (the controls standard: A gentle, B forceful);
  // a button with no word isn't shown
  ctrl: { take: 'Take', talk: 'Talk', read: 'Read', open: 'Open', sleep: 'Sleep', free: 'Free', look2: 'Look', cut: 'Cut', goIn: 'Go in', comeOut: 'Come out', hit: 'Hit', run: 'Run', walk: 'Walk', move: 'Move', look: 'Look around' },
  // the map's place names, in its little pixel letters
  mapLabel: { nook: 'NOOK', tangle: 'TANGLE', clearing: 'CLEARING', trade: 'TRADE', here: 'YOU' },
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
    noGLT: 'A newer browser', runeT: 'A rune', noGL: 'The road and the tangle need a newer browser to draw them.',
    mapT: 'Map', mapHint: 'Places you have found. The way through the tangle is yours to remember.', go: 'Go home',
    youAreHere: 'You are here',
    journal: 'Journal', journalT: 'Sorrel\'s journal', pageMissing: 'A page is missing here.', turnBack: 'Turn back', turnOn: 'Turn page', openBook: 'Open the journal',
    // what the cover shows, for a screen reader: as much as the picture says
    coverAlt: 'A worn leather cover. Three runes are pressed into it, below two notches in its top edge. A line runs under the topmost rune, and over the other two.', coverAltLit: 'A worn leather cover. Three runes are pressed into it, below two notches in its top edge. A line runs under the topmost rune, and over the other two. Gold runes: {n}.',
  },

  // Sorrel's notes: what each page says (say) and what its picture shows
  // (alt); whole and torn are what the picture shows once the friend it names
  // has been freed or smashed.
  pages: {
    p1: { say: 'If you\'ve found my nook, it\'s yours now. Keep the fire moss dry. Sorrel.', alt: 'Someone small in an orange hood beside your bed, with a little moss fire burning.' },
    p2: { say: 'Bramble the beetle carried my pack all summer. Today Bramble didn\'t know me.', alt: 'Sorrel walking behind a green beetle with a pack on its back.', whole: 'Sorrel and Bramble walking with the pack, and a second picture: the two of them side by side at sunrise.', torn: 'Sorrel walking behind a beetle with a pack. The other half of the page has been ripped away.' },
    p3: { say: 'From behind, slowly, with warm hands. The frost cracks. They\'re still in there.', alt: 'Sorrel behind a frostbitten beetle, bits of ice flying off it.' },
    p4: { say: 'It\'s worst where it\'s dark. There\'s a hollow under the log. I\'m going to look.', alt: 'Sorrel with a small light, in a dark hollow with roots hanging from its roof.' },
  },

  book: {
    open: 'How to play',
    welcomeT: 'Welcome to the frost',
    welcome: 'There\'s a {n}-page picture book about how it works.',
    start: 'Start playing',
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    pages: [
      ['Wake up', 'Dawn on a frosted log. You wake in your nook.'],
      ['Into the tangle', 'Walk and look around. Look up through the gaps. Your footprints show the way you came.'],
      ['The road', 'Layers rise behind the road. Where stones lead back, Up goes in and Down comes out.'],
      ['Run', 'Run gets you there fast, but it uses more energy, and beetles hear you coming.'],
      ['Runes', 'A rune on the road has a twin mark in the tangle. Find the mark, and something is hidden there.'],
      ['Before the sun', 'Take crystals before the sunlight reaches them. Melted, they\'re only dew.'],
      ['Make things', 'At the bench, turn what you find into tools, like a frost pick.'],
      ['Frostbit', 'A frostbit beetle stings. Sneak past, hit it with your pick (B), or hold A behind it to free it.'],
      ['Sorrel\'s pages', 'Someone lived here before you, and left pages behind. They\'re kept in the journal, in your pack.'],
      ['The frost moth', 'A frost moth comes if you run. Stand still and it settles, then hold A to free it.'],
      ['The thread spider', 'Look up at corners. A spider you\'ve seen holds still while you pass, and B cuts its thread.'],
      ['Sun up', 'When the sun is up, sleep. A new frost brings new crystals.'],
    ],
  },

  helpTitle: 'How to play',
  help: [
    'Walk with the arrow keys or W A S D (the stick on a phone).',
    'In the tangle, W and S walk, A and D step sideways, and the left and right arrows turn. Click the view to look around with the mouse; Escape gives the mouse back. Page Up and Page Down look up and down.',
    'On the road, Up goes in where stones lead back or light comes down, and Down comes out. A (Space) does it too.',
    'With a controller, the left stick walks and the right stick looks. On a phone the tangle has two sticks too, and dragging on the view looks as well.',
    'A (Space) takes, talks, reads and opens. Hold A behind a frostbit beetle to shatter its frost off. B (the X key) swings your frost pick, at the ice wall or anything frostbit.',
    '1 to 4 use the quick bar. I opens your pack (L on a controller), M the map (R), H How to play (Select), Start the Menu, Escape closes a card.',
    'Health: stings from beetles, moths and spiders take it. At zero you wake at home and drop half of what you carried.',
    'C (X on a controller, or the Run button) switches between running and walking. Running uses three times the energy, and beetles see and hear you from farther off.',
    'Pages you find go in the journal, in your pack. What you do to a friend named in a page changes it.',
    'A frost moth on the road comes at running. Walk and it loses you; stand still and it settles in front of you. In the tangle, look up for a thread spider: once you\'ve looked at it, it holds still for a while. B cuts its thread, and then it can be freed or hit.',
    'Energy: working costs it, walking a little. Out of energy you\'re tired: slower, no running and no work. Eat to get it back.',
    'The sun comes up over the morning. Crystals in its light melt to dew. Only the crystals and frost come back each day; everything else you do stays.',
    'The map shows the places you have found, not the way between them.',
  ],
};
function t(key, vars) {
  let s = key.split('.').reduce((o, k) => o == null ? o : o[k], STR);
  if (typeof s !== 'string') return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m);
  return s;
}
