// Frost world: the data. Everything the rules and the views read about the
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
    beetleStop: .6, beetleReach: .7, beetleBack: 1.5, beetleCool: 2.5, freeHold: 2.5,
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
  // fungus (solid), d dirt path, x canyon (solid).
  const SOLID = 'mljx';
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
      exits: [{ x: 19, y: 4, to: 'journey' }, { x: 9, y: 11, to: 'path:s0' }, { x: 10, y: 11, to: 'path:s0' }],
      start: { x: 4, y: 3 },
    },
    clearing: {
      w: 24, h: 14,
      rows: [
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
      ],
      crystalSpots: [
        { x: 7, y: 2, tier: 'open' }, { x: 14, y: 3, tier: 'open' }, { x: 20, y: 5, tier: 'open' },
        { x: 6, y: 5, tier: 'open' }, { x: 12, y: 6, tier: 'open' }, { x: 19, y: 8, tier: 'open' },
        { x: 3, y: 8, tier: 'open' }, { x: 10, y: 10, tier: 'open' }, { x: 15, y: 11, tier: 'open' },
        { x: 21, y: 12, tier: 'open' },
        { x: 1, y: 1, tier: 'hard' }, { x: 22, y: 1, tier: 'hard' }, { x: 1, y: 12, tier: 'hard' }, { x: 22, y: 9, tier: 'hard' },
      ],
      resSpots: [
        { x: 5, y: 3, id: 'moss_fiber' }, { x: 15, y: 5, id: 'moss_fiber' }, { x: 17, y: 3, id: 'lichen_thread' },
        { x: 6, y: 7, id: 'lichen_thread' }, { x: 8, y: 4, id: 'bark_chip' }, { x: 17, y: 12, id: 'dew' },
      ],
      beetles: [{ id: 'b1', route: [[4, 9], [11, 9], [11, 12], [4, 12]] }],
      exits: [{ x: 11, y: 0, to: 'path:s4' }, { x: 12, y: 0, to: 'path:s4' }],
      start: { x: 11, y: 1 },
    },
  };

  // The moss forest path: one description for both views. pts are the
  // corners of the trail on the path area's tiles; first person walks the
  // same tiles. A thing's i indexes the segment's tiles (segTiles), so a
  // crystal sits on the same spot in both views.
  const PATH = {
    w: 28, h: 16,
    segs: {
      s0: { from: 'area:base', to: 'fork:A', pts: [[13, 0], [13, 5]],
        things: [{ i: 2, kind: 'res', id: 'moss_fiber' }, { i: 4, kind: 'crystal', id: 'crystal_clear' }] },
      s1: { from: 'fork:A', to: 'end', pts: [[13, 5], [8, 5], [8, 9], [5, 9]],
        things: [{ i: 3, kind: 'crystal', id: 'crystal_lilac' }, { i: 6, kind: 'res', id: 'lichen_thread' }, { i: 12, kind: 'find', id: 'bark_chip', n: 3 }] },
      s2: { from: 'fork:A', to: 'fork:B', pts: [[13, 5], [18, 5], [18, 9]],
        things: [{ i: 3, kind: 'res', id: 'bark_chip' }, { i: 6, kind: 'crystal', id: 'crystal_mint' }] },
      s3: { from: 'fork:B', to: 'end', pts: [[18, 9], [14, 9], [14, 12]],
        things: [{ i: 7, kind: 'bridge' }] },
      s4: { from: 'fork:B', to: 'area:clearing', pts: [[18, 9], [22, 9], [22, 15]],
        things: [{ i: 2, kind: 'icewall' }, { i: 2, kind: 'behind', id: 'crystal_rainbow' }, { i: 6, kind: 'crystal', id: 'crystal_sky' }] },
    },
    // Walking south into a fork, your left is east.
    forks: { A: { left: 's2', right: 's1' }, B: { left: 's4', right: 's3' } },
  };
  // A segment's tiles, every step from its first point to its last.
  function segTiles(seg) {
    const out = [seg.pts[0].slice()];
    for (let k = 1; k < seg.pts.length; k++) {
      let [x, y] = seg.pts[k - 1]; const [tx, ty] = seg.pts[k];
      while (x !== tx || y !== ty) { x += Math.sign(tx - x); y += Math.sign(ty - y); out.push([x, y]); }
    }
    return out;
  }
  // The path area's ground: moss everywhere, the trail carved through it, a
  // canyon past the end of s3 with the broken bridge across it.
  PATH.rows = (() => {
    const g = Array.from({ length: PATH.h }, () => Array(PATH.w).fill('m'));
    Object.values(PATH.segs).forEach(s => segTiles(s).forEach(([x, y]) => { g[y][x] = 'd'; }));
    for (let y = 13; y < 16; y++) for (let x = 9; x < 19; x++) g[y][x] = 'x';
    return g.map(r => r.join(''));
  })();
  PATH.bridge = { x: 14, y: 14 };
  PATH.exits = [{ x: 13, y: 0, to: 'area:base' }, { x: 22, y: 15, to: 'area:clearing' }];

  // The walk along the log to the peddler, seen side on. Each vine climbs to
  // a branch with something on it, so climbing is worth it.
  const JOURNEY = {
    len: 60, vines: [18, 37], trader: 55,
    ledges: [{ vine: 18, from: 14, to: 24, item: { x: 22, id: 'crystal_sky' } }, { vine: 37, from: 32, to: 42, item: { x: 33, id: 'crystal_pink' } }],
  };

  const W = { TUNE, ITEMS, PASTELS, RECIPES, SHOP, SOLID, AREAS, PATH, JOURNEY, segTiles };
  return W;
})();
if (typeof module === 'object') module.exports = FW_WORLD;
