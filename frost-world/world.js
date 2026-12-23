// Frost Runes: the data. Everything the rules and the views read about the
// world lives here, and every number is ours (tunable) unless DESIGN.md says
// otherwise. No DOM here, so the rules can be tested under node.
const FW_WORLD = (() => {
  const TUNE = {
    morningSec: 720,        // one sunrise, dawn to sun-up, in seconds of play
    healthMax: 100, energyMax: 100, money: 10,
    packSlots: 8, packSlotsBig: 12, quickSlots: 4, stack: 20,
    walkEnergyPerTile: .04, workEnergy: 3,
    // speed mode (22 Dec, all ours): running, times walking, and what it costs
    // in energy, times walking; how much farther a beetle sees you run, and how
    // near it hears you whichever way it faces. Tired was half speed, which
    // was the slowest part of a morning.
    tiredSpeed: .75, runSpeed: 1.7, runCost: 3, runSeen: 1.4, hear: 3,
    // the moth and the spider (Sorrel's notes, build 2; all ours). foeReach:
    // how near you act on one. The moth hears running mothHear tiles off and
    // flies at mothFast, faster than a walk and slower than a run; quiet, it
    // gives up in mothKeeps seconds. Still for mothStill, it settles by you
    // for mothSits, then not again for mothRest. After a sting, mothCalm.
    foeReach: 1, mothHear: 7, mothFast: 3.4, mothSlow: 1.1, mothKeeps: .8, mothStill: 1.2, mothNear: 5, mothSits: 6, mothRest: 5, mothCalm: 5,
    // the spider drops on you within spiderDrop tiles, spiderFall seconds
    // after; looked at, it holds still for spiderShy; its thread cut, it lies
    // stunned for spiderStun
    spiderDrop: .55, spiderFall: .4, spiderShy: 6, spiderLow: 2, spiderCalm: 4, spiderStun: 5.5,
    beetleHit: 15, faintKeep: .5, spreadDays: 3, pickHits: 3,
    // the beetle up close: it stops this far from you, stings within reach,
    // then backs off for a moment and waits before the next sting (8 Dec:
    // it walked onto you and stung once a second, so you couldn't get away)
    beetleStop: .6, beetleReach: .7, beetleBack: 1.5, beetleCool: 2.5, beetleCalm: 5, freeHold: 2.5,
    // first person in the tangle (version 2): field of view in degrees, fog
    // in tiles, turning in radians a second (slower with reduced motion),
    // walking in tiles a second, your size and reach in tiles, and the
    // beetle's sight cone (degrees each side), range and leash in tiles
    fov: 66, fog: 4.2, turn: 2.4, turnSlow: 1.5, walk: 2.6, radius: .22, reach: 1.1,
    // the road (2b build 2): how near a hidden way or a shaft you must stand
    // (.6 at first, about half a second of walking, and too easy to miss)
    wayReach: 1.1,
    // the swing between the road and the tangle, in seconds (ours)
    swing: .9,
    // version 2b, build 1 (9 Dec, all ours): looking up and down stops at
    // lookMax radians (70°), turns at look radians a second on keys or the
    // right stick (lookSlow with reduced motion) and mouse radians a mouse
    // pixel; a footprint every printGap tiles, printMax kept, never fainter
    // than printMin; the blocky blur's strength; how close a mark is seen.
    lookMax: 1.22, look: 1.6, lookSlow: 1,
    // the phone's look stick turns a little faster than the keys (ours)
    lookStick: 1.4, mouse: .0025, printGap: .45, printMax: 400, printMin: .2, blurK: .5, markReach: 2.2,
    beetleCone: 25, beetleRange: 5, beetleLeash: 4,
  };

  // kind: crystal, res (free resource), food, tool. sell is what the peddler pays.
  const ITEMS = {
    crystal_clear: { kind: 'crystal', rarity: 'clear', color: 'clear', sell: 2 },
    crystal_pink: { kind: 'crystal', rarity: 'pastel', color: 'pink', sell: 6 },
    crystal_mint: { kind: 'crystal', rarity: 'pastel', color: 'mint', sell: 6 },
    crystal_lilac: { kind: 'crystal', rarity: 'pastel', color: 'lilac', sell: 6 },
    crystal_sky: { kind: 'crystal', rarity: 'pastel', color: 'sky', sell: 6 },
    crystal_rainbow: { kind: 'crystal', rarity: 'rainbow', color: 'rainbow', sell: 40 },
    moss_fiber: { kind: 'res', sell: 1 },
    lichen_thread: { kind: 'res', sell: 1 },
    bark_chip: { kind: 'res', sell: 1 },
    dew: { kind: 'res', sell: 1 },
    dew_tea: { kind: 'food', energy: 35, sell: 4 },
    seed_cake: { kind: 'food', energy: 50, sell: 4 },
    frost_pick: { kind: 'tool', sell: 4 },
  };
  const PASTELS = ['crystal_pink', 'crystal_mint', 'crystal_lilac', 'crystal_sky'];

  const RECIPES = [
    { id: 'frost_pick', needs: { bark_chip: 3, lichen_thread: 2, crystal_clear: 1 }, makes: 'frost_pick' },
    { id: 'pouch', needs: { moss_fiber: 6, lichen_thread: 4 }, upgrade: 'pack' },
    { id: 'dew_tea', needs: { dew: 2, moss_fiber: 1 }, makes: 'dew_tea' },
  ];
  const SHOP = [{ id: 'seed_cake', price: 8 }, { id: 'lichen_thread', price: 3 }];

  // Tiles: b bark, m moss (solid), l lichen (solid), c cup fungus, j jelly
  // fungus (solid), d dirt path, x canyon (solid: you see over it, you
  // can't walk it). The tangle adds k bark wall (solid), . trail, o the
  // room's floor under open sky, i the ice wall (solid until opened).
  const SOLID = 'mljkxi';
  const AREAS = {
    base: {
      w: 20, h: 12,
      rows: [
        'mmmmmmmmmmmmmmmmmmmm',
        'mmbbbbbbbbbbbbbbbbmm',
        'mbbbbbbbbbbbbbbbbbbm',
        'mbbbbbbbbbbbbbbbbbbm',
        'mbbbbbbbbbbbbbbbbbbd',
        'mbbbbbbbbbbbbbbbcbbm',
        'mbbbbbbbbbbbbbbbbbbm',
        'mbbjjbbbbbbbbbbbllbm',
        'mmbbbbbcbbbbbbbbllmm',
        'mmmbbbbbbdbbbbbbbmmm',
        'mmmmmmmmmddmmmmmmmmm',
        'mmmmmmmmmddmmmmmmmmm',
      ],
      spots: { bed: { x: 3, y: 2 }, stash: { x: 6, y: 2 }, bench: { x: 14, y: 2 } },
      crystalSpots: [{ x: 9, y: 6, tier: 'open' }, { x: 2, y: 9, tier: 'hard' }],
      resSpots: [{ x: 11, y: 7, id: 'bark_chip' }, { x: 15, y: 6, id: 'lichen_thread' }],
      exits: [{ x: 19, y: 4, to: 'road' }, { x: 9, y: 11, to: 'tangle' }, { x: 10, y: 11, to: 'tangle' }],
      start: { x: 4, y: 3 },
    },
  };

  // The tangle (version 2): one grid, discovered in first person, the old
  // clearing pasted in at the bottom as a room behind the ice wall. Built
  // from trails (corner points) carved through moss, like version 1's path,
  // but with loops, side openings and dead ends, so it's a maze, not a line.
  const CLEARING_ROWS = [
      'mmmmmmmmmmmddmmmmmmmmmmm',
      'mbbbbbbbbbbddbbbbbbbbbbm',
      'mbbmmbbbbbbbbbbbbbllbbbm',
      'mbbmmbbbbbbbbbbbbbllbbbm',
      'mbbbbbbbbjjbbbbbbbbbbbbm',
      'mbbbbbbbbjjbbbbbmmbbbbbm',
      'mbbbllbbbbbbbbbbmmbbbbbm',
      'mbbbllbbbbbbbbbbbbbbbbbm',
      'mbbbbbbbbbbbbmmbbbbbcbbm',
      'mbbcbbbbbbbbbmmbbbbbbbbm',
      'mbbbbbbmmbbbbbbbbbllbbbm',
      'mbbbbbbmmbbbbbbbbbllbbbm',
      'mbbbbbbbbbbbbbbbbbbbbbbm',
      'mmmmmmmmmmmmmmmmmmmmmmmm',
    ];
  const CLEARING_AT = { x: 4, y: 16 };
  const TANGLE = (() => {
    const w = 32, h = 30, C = CLEARING_AT;
    const g = Array.from({ length: h }, () => Array(w).fill('m'));
    const carve = pts => { let [x, y] = pts[0]; g[y][x] = '.'; for (let i = 1; i < pts.length; i++) { const [tx, ty] = pts[i]; while (x !== tx || y !== ty) { x += Math.sign(tx - x); y += Math.sign(ty - y); g[y][x] = '.'; } } };
    // The five stretches keep version 1's walk: in from the door, a dead
    // end west with the bark cache, on east to a fork, the canyon with the
    // bridge, and past the ice wall into the room.
    const stretches = {
      s0: [[16, 0], [16, 4]],
      s1: [[16, 4], [9, 4], [9, 8], [4, 8]],
      s2: [[16, 4], [22, 4], [22, 9]],
      s3: [[22, 9], [12, 9], [12, 11], [7, 11]],
      s4: [[22, 9], [22, 12], [15, 12], [15, 15]],
    };
    Object.values(stretches).forEach(carve);
    // the rest of the tangle: a loop round a block west, a loop east, and
    // side openings that end nowhere
    [[[9, 4], [9, 2], [13, 2], [13, 4]], [[22, 4], [27, 4], [27, 9], [22, 9]], [[27, 4], [27, 1], [24, 1]],
      [[27, 9], [27, 13]], [[16, 2], [19, 2]], [[12, 9], [12, 7]],
      // 2b build 2: a second opening onto the road, so the tangle can be
      // crossed from one shaft of light to the other
      [[27, 1], [27, 0]]].forEach(carve);
    // the canyon: you see across it to the far ledge, but can't walk it
    for (let y = 12; y < 14; y++) for (let x = 3; x < 12; x++) g[y][x] = 'x';
    for (let x = 3; x < 12; x++) g[14][x] = '.';
    g[15][15] = 'i';
    // walls aren't all moss: lichen, jelly fungus and bark, picked by place
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === 'm') {
      const r = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      g[y][x] = r % 9 === 0 ? 'l' : r % 13 === 0 ? 'j' : r % 7 === 0 ? 'k' : 'm';
    }
    // the room
    CLEARING_ROWS.forEach((r, y) => [...r].forEach((ch, x) => { g[y + C.y][x + C.x] = ch === 'b' ? 'o' : ch === 'd' ? (x === 11 ? 'o' : 'm') : ch; }));
    const shift = p => ({ ...p, x: p.x + C.x, y: p.y + C.y });
    return {
      w, h, rows: g.map(r => r.join('')), stretches,
      start: { x: 16, y: 1, ang: Math.PI / 2 }, roomStart: { x: 15, y: 17, ang: Math.PI / 2 },
      room: { x: C.x, y: C.y, w: 24, h: 14 },
      // a mark on the underside of a root, seen only by looking up: over the
      // rainbow crystal's spot behind the ice wall (2b build 1, ours). The
      // road's runes (build 2) will point to marks like it.
      marks: [
        { id: 'm1', x: 15, y: 16, on: 'roof', glyph: 0 },
        // the twins of the road's runes (2b build 2): spotting one shows a
        // cache under it, more than a day's single crystal, back each dawn
        { id: 'm2', x: 19, y: 2, on: 'floor', glyph: 1, cache: { id: 'crystal_lilac', n: 3 } },
        { id: 'm3', x: 12, y: 7, on: 'roof', glyph: 2, cache: { id: 'crystal_mint', n: 3 } },
      ],
      crystalSpots: [
        { x: 16, y: 3, tier: 'open' }, { x: 20, y: 4, tier: 'open' }, { x: 9, y: 6, tier: 'open' }, { x: 13, y: 2, tier: 'open' },
        { x: 19, y: 12, tier: 'open' }, { x: 25, y: 1, tier: 'hard' }, { x: 27, y: 12, tier: 'hard' },
        ...[
          { x: 7, y: 2, tier: 'open' }, { x: 14, y: 3, tier: 'open' }, { x: 20, y: 5, tier: 'open' },
          { x: 6, y: 5, tier: 'open' }, { x: 12, y: 6, tier: 'open' }, { x: 19, y: 8, tier: 'open' },
          { x: 3, y: 8, tier: 'open' }, { x: 10, y: 10, tier: 'open' }, { x: 15, y: 11, tier: 'open' },
          { x: 21, y: 12, tier: 'open' },
          { x: 1, y: 1, tier: 'hard' }, { x: 22, y: 1, tier: 'hard' }, { x: 1, y: 12, tier: 'hard' }, { x: 22, y: 9, tier: 'hard' },
        ].map(shift),
      ],
      resSpots: [
        { x: 16, y: 2, id: 'moss_fiber' }, { x: 6, y: 8, id: 'lichen_thread' }, { x: 22, y: 6, id: 'bark_chip' }, { x: 24, y: 1, id: 'moss_fiber' },
        ...[
          { x: 5, y: 3, id: 'moss_fiber' }, { x: 15, y: 5, id: 'moss_fiber' }, { x: 17, y: 3, id: 'lichen_thread' },
          { x: 6, y: 7, id: 'lichen_thread' }, { x: 8, y: 4, id: 'bark_chip' }, { x: 17, y: 12, id: 'dew' },
        ].map(shift),
      ],
      // a thread spider hangs over the only way to the west dead end, where
      // Sorrel's third page is (22 Dec, ours). Not under a gap in the canopy:
      // the shaft of light there cut its face in two
      spiders: [{ id: 's1', x: 8, y: 8 }],
      finds: [{ name: 'barkCache', x: 4, y: 8, id: 'bark_chip', n: 3 }],
      icewall: { x: 15, y: 15 }, behind: { x: 15, y: 16, id: 'crystal_rainbow' }, bridge: { x: 7, y: 12 },
      beetles: [{ id: 'b1', route: [[8, 25], [15, 25], [15, 28], [8, 28]] }],
      // both openings come out onto the road, each by its shaft of light
      exits: [{ x: 16, y: 0, to: 'road', at: 16.5 }, { x: 27, y: 0, to: 'road', at: 27.5 }],
    };
  })();
  AREAS.tangle = TANGLE;

  // The walk along the log to the peddler, seen side on. Each vine climbs to
  // a branch with something on it, so climbing is worth it.
  const JOURNEY = {
    len: 60, vines: [18, 37], trader: 55,
    ledges: [{ vine: 18, from: 14, to: 24, item: { x: 22, id: 'crystal_sky' } }, { vine: 37, from: 32, to: 42, item: { x: 33, id: 'crystal_pink' } }],
  };

  // The road (2b build 2): side-on, in the same 3D space as the tangle. The
  // path runs along x in front of the tangle (whose tiles sit at z 0 to 29,
  // x 0 to 31); the back layers stand behind the path where the tangle
  // isn't, west and east of it, each a step up from the one before it, so in
  // is also up the screen. They went down at first, and each way went one way
  // only and came back at another spot: Down moved you up the screen, the
  // second layer was hidden behind the first one's plants, and Randi and her
  // tester couldn't get back and forth (22 Dec). Shafts of light stand
  // where the tangle opens onto the path. All of it is ours.
  const ROAD = {
    z: -1.5, from: -24, to: 58, trader: 54,
    shafts: [{ x: 16.5, tx: 16 }, { x: 27.5, tx: 27 }],
    layers: {
      b1: { z: 2.5, y: .4, from: -22, to: -3 },
      b2: { z: 5, y: 1.2, from: -20, to: -6 },
      e1: { z: 2.5, y: .4, from: 35, to: 51 },
    },
    // the ways between them, each both ways: a is the nearer, b the deeper
    ways: [
      { a: 'path', b: 'b1', x: -6 }, { a: 'path', b: 'b1', x: -20 },
      { a: 'b1', b: 'b2', x: -14 }, { a: 'b1', b: 'b2', x: -10 },
      { a: 'path', b: 'e1', x: 38 }, { a: 'path', b: 'e1', x: 49 },
    ],
    // the old walk's two crystals, in the layers' shade now
    items: [{ key: 'road:i0', layer: 'b1', x: -17, id: 'crystal_sky' }, { key: 'road:i1', layer: 'e1', x: 44, id: 'crystal_pink' }],
    runes: [{ id: 'r1', layer: 'b2', x: -17, mark: 'm2', glyph: 1 }, { id: 'r2', layer: 'e1', x: 46, mark: 'm3', glyph: 2 }],
    // Bramble, who guards Sorrel's second page on the east layer. Until 22
    // Dec it came along the layer and up onto the path to walk its round
    // there; the moth is what comes at you on the path now.
    beetles: [{ id: 'rb1', layer: 'e1', round: [40.5, 46] }],
    // a frost moth drifts between the path and the west layers, spot to spot
    moths: [{ id: 'm1', from: -22.5, to: -2, spots: [['path', -8], ['b1', -18], ['b2', -12], ['path', -20], ['b1', -5]] }],
    // the way down to the hollow, frozen shut until build 4
    hollow: { layer: 'b2', x: -19 },
  };

  // Sorrel's notes (DESIGN.md): the pages in the order the places open, where
  // each lies, and the friend whose fate changes it. The words are in
  // STR.pages, the pictures in art.js. Pages 5 to 9 come with their places.
  const PAGES = [
    { id: 'p1', area: 'base', x: 2, y: 4 },
    { id: 'p2', area: 'road', layer: 'e1', x: 42, friend: 'rb1' },
    { id: 'p3', area: 'tangle', x: 5, y: 8 },
    { id: 'p4', area: 'road', layer: 'b2', x: -7.5 },
  ];

  const W = { TUNE, PAGES, ITEMS, PASTELS, RECIPES, SHOP, SOLID, AREAS, JOURNEY, ROAD, CLEARING_ROWS, CLEARING_AT };
  return W;
})();
if (typeof module === 'object') module.exports = FW_WORLD;
