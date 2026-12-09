// Frost Runes: the data. Everything the rules and the views read about the
// world lives here, and every number is ours (tunable) unless DESIGN.md says
// otherwise. No DOM here, so the rules can be tested under node.
const FW_WORLD = (() => {
  const TUNE = {
    morningSec: 720,        // one sunrise, dawn to sun-up, in seconds of play
    healthMax: 100, energyMax: 100, money: 10,
    packSlots: 8, packSlotsBig: 12, quickSlots: 4, stack: 20,
    walkEnergyPerTile: .04, workEnergy: 3, tiredSpeed: .5,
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
      exits: [{ x: 19, y: 4, to: 'journey' }, { x: 9, y: 11, to: 'tangle' }, { x: 10, y: 11, to: 'tangle' }],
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
      [[27, 9], [27, 13]], [[16, 2], [19, 2]], [[12, 9], [12, 7]]].forEach(carve);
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
      finds: [{ name: 'barkCache', x: 4, y: 8, id: 'bark_chip', n: 3 }],
      icewall: { x: 15, y: 15 }, behind: { x: 15, y: 16, id: 'crystal_rainbow' }, bridge: { x: 7, y: 12 },
      beetles: [{ id: 'b1', route: [[8, 25], [15, 25], [15, 28], [8, 28]] }],
      exits: [{ x: 16, y: 0, to: 'area:base' }],
    };
  })();
  AREAS.tangle = TANGLE;

  // The walk along the log to the peddler, seen side on. Each vine climbs to
  // a branch with something on it, so climbing is worth it.
  const JOURNEY = {
    len: 60, vines: [18, 37], trader: 55,
    ledges: [{ vine: 18, from: 14, to: 24, item: { x: 22, id: 'crystal_sky' } }, { vine: 37, from: 32, to: 42, item: { x: 33, id: 'crystal_pink' } }],
  };

  const W = { TUNE, ITEMS, PASTELS, RECIPES, SHOP, SOLID, AREAS, JOURNEY, CLEARING_ROWS, CLEARING_AT };
  return W;
})();
if (typeof module === 'object') module.exports = FW_WORLD;
