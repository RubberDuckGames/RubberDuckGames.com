// The Zombies of Tomorrow table (Randi, 27 Nov: "can we do a second one
// that's zombies of tomorrow themed"). Loaded after game.js like the Pepper
// table; this file is its words, colours, sprites, the painted field and the
// backbox. It stood on the ranch's layout for a day, with Ego House in the
// corner and Ship Seven's silo where the barn is; on 28 Nov Randi asked for
// "its own layout with more pizazz", a rocket that "shoots off the machine
// and lands back", so it has the launch pad layout (LAYOUTS.launch in
// game.js): Ship Seven stands in the middle, and its flights deliver the lost
// things to the colony instead of a tunnel finding them.
//
// Everything here comes from the released Zombies of Tomorrow game, so
// nothing from its private story is on this public page: the 1950s print
// palette (the game's pixel.py), Ship Seven, the asteroids ("Mind the
// rocks"), the Moon-Bloom buds you zap, Jackpot crates, Ego House, Ivan's ray
// gun, the brass key, the station plans, the beacon and Mr. Ego's reels. The
// asteroid, Ship Seven and the two drifters are that game's own sprites
// (flight_art.js and art.js), shrunk by keeping the commonest colour in each
// 2 x 2, 4 x 4 block; its corgi was tried too and came out as a smudge. Its
// rule that a drifting person can't be zapped holds here: the drifters are
// on the backbox, humming, and never on the table to be hit.
(() => {
  const PZ = { K: '#1b1a2e', N: '#1f2a52', D: '#141b38', S: '#fff4c2', Y: '#e8b33c', y: '#be8c28', R: '#c8423b', r: '#8e2a2a', T: '#3f9c96', t: '#2a6b68', G: '#5a9a3c', g: '#3e7029', L: '#c9ced6', l: '#8b93a3', H: '#f2f4f8', O: '#d9822b', o: '#a85a1c', W: '#f6efdc', w: '#d6ccb6', P: '#e88a9a', C: '#f3e6c4', U: '#e9c97a', u: '#d6b05c', F: '#9a6a42', f: '#7a5030', B: '#a9d8e8', b: '#78aac8', E: '#4678c8', e: '#2d5096', M: '#966eaa', m: '#694b7d', Q: '#eec49e', q: '#cc9a74', A: '#3454a0', a: '#243a78', Z: '#5c6070' };
  const spr = (rows, flip = false) => RDG.sprite(rows, PZ, { line: PZ.K, flip });
  const ROCK = spr(['...KKKKK...', '..KLLLLll..', '.KLLLLlZll.', '.LLLLlZZllK', 'KLLLlllllZZ', 'KLLlllllZZZ', 'KLlllllZZZZ', '.lllllZZZZZ', '.KlllZZZZZK', '..KlZZZZZK.', '...KZZZK...', '.....K.....']);
  const SHIP = spr(['.........rr.........', '.........RR.........', '.........RR.........', '.........RR.........', '.......KLLLLL.......', '......LLLLLLLL......', '.....LLHHLLLLLL.....', '.....LHHHHKLLLL.....', '....KLLHKZZZLLLl....', 'RRR.KLLLZYYZKLll.RRR', 'RRRRRLLKZYSYKlllRRRR', 'RRRRRLLLZZYZllllRRRR', '.....LLLLKKllll.....', '......LLLSSYll......', '.......LLRRll.......']);
  const DRIFT = [
    ['....Ky....', '...yyyy...', '..Kyyyyy..', '..yyyyyy..', '...yyyyK..', '...QQQQ...', '....QQK...', '..OOOOOO..', '..OOOOOoO.', '.OOOOOOoO.', '.OOOOOOo.O', 'K.OOOOOo.Q', '..OOOOOo..', '...ZZZZK..', '...ZZZZZ..', '...ZZZZZ..', '...ZZZZZ..', '..KZKKZK..', '..KKKKKK..'],
    ['....Ko....', '...oooo...', '..Kooooo..', '..oooooo..', '...ooooK..', '...QQQQ...', '....QQK...', '..KMMMMK..', '..KMMMMKw.', '.wKMMMMMw.', '.wKMMMMm.w', 'K.KMMMMm.Q', '..AAAAAa..', '..AAAAAa..', '..AAAAAa..', '..AAAAAaA.', '..AAAAAaA.', '.AAAAAAaa.', '...ffKfK..'],
  ].map(r => [spr(r), spr(r, true)]);
  // a Moon-Bloom bud on its root legs, the flower that watches you on top
  const BUD = ['..PPP..', '.PWKWP.', '..PPP..', '...t...', '.BBtBB.', 'BbBtBbB', '.L.t.L.', 'L..t..L'];
  // the studio's rubber duck, drifting past in space
  const DUCK = RDG.sprite(['.yy..', 'yyko.', '.yyyy', 'yyyyy'], { y: '#ffd23f', k: '#16121a', o: '#ff8a1e' }, { line: '#16121a' });
  // Ship Seven standing on its pad, nose up, 15 x 35. The digits are its
  // portholes, 1 at the bottom: lit yellow one by one as it's fuelled
  // (SHIP_UP[fuel], the table's `rocket`), dark navy until then.
  const ROCKET_ROWS = ['.......R.......', '......RRr......', '......RRr......', '.....RRRRr.....', '.....LLLLl.....',
    '....LHHLLLl....', '....LHLLLLl....', '....LLLLLLl....', '....LLLLLLl....', '....LLKKKLl....', '....LK333Kl....',
    '....LK333Kl....', '....LLKKKLl....', '....LLLLLLl....', '....LRRRRRl....', '....LLLLLLl....', '....LRRRRLl....',
    '....LLLLRLl....', '....LLLRLLl....', '....LLLRLLl....', '....LLLLLLl....', '....LLKKKLl....', '....LK222Kl....',
    '....LK222Kl....', '....LLKKKLl....', '....LLLLLLl....', '....LLKKKLl....', '....LK111Kl....', '....LK111Kl....',
    '...RLLKKKLlR...', '..RRLLLLLLlRR..', '.RRRLLLLLLlRRR.', 'RRRrLLLLLLlrRRR', 'RRr.ZZZZZZZ.rRR', 'Rr...ZZZZZ...rR'];
  const SHIP_UP = [0, 1, 2, 3].map(f => spr(ROCKET_ROWS.map(r => r.replace(/[123]/g, d => (+d <= f ? 'Y' : 'N')))));
  // what was lost in Ego House's basement, flown up to the colony
  const STASH = [
    { id: 'key', name: 'BRASS KEY', rows: ['.YY.....', 'Y..YYYYY', '.YY..Y.Y'] },
    { id: 'raygun', name: 'RAY GUN', rows: ['..LLL...', 'RRRRRLL.', 'RRRRR...', '.RR.....', '.R......'] },
    { id: 'bar', name: 'JACKPOT BAR', rows: ['YYYYYYY', 'YRYRYRY', 'YYYYYYY'] },
    { id: 'plans', name: 'STATION PLANS', rows: ['AAAAAA', 'AHAAHA', 'AAHHAA', 'AHAAHA', 'AAAAAA'] },
    { id: 'beacon', name: 'BEACON', rows: ['..R..', '.LLL.', 'LLRLL', 'LLLLL', '.l.l.'] },
    { id: 'reel', name: 'EGO REEL', rows: ['.ZZZ.', 'ZLZLZ', 'ZZKZZ', 'ZLZLZ', '.ZZZ.'] },
  ].map(it => ({ ...it, img: spr(it.rows) }));

  const C = {
    cab: '#141b38', cabDark: '#0c1026', rail: '#c9ced6', railDark: '#1b1a2e',
    ring: '#c8423b', base: '#2a2850', baseHi: '#f2f4f8', frenzyRing: '#e8b33c',
    sling: '#3f9c96', rubber: '#c8423b', flip: '#f6efdc',
    litOn: '#e8b33c', litOff: '#4b5578', text: '#8b93a3', slot: '#2a3a6a', hole: '#0a0d1e',
    rampLine: '#c9ced6', rampDark: '#5c6070', chrome: '#c9ced6', rim: '#3f9c96',
    secretRim: '#3f9c96', dent: '#2a3a6a', bowl: '#e8b33c', bowlRim: '#be8c28', barnHole: '#5c6070',
    mound: '#8b93a3', bump: '#3f9c96', bumpHi: '#a9d8e8', mote: 'rgba(255,244,194,.85)', bulbOff: '#3a2a5a',
    tunnel: '#2c3a6e', plate: '#2a6b68', plateHi: '#3f9c96', hatch: '#5c6070', hatchRim: '#e8b33c',
  };
  // deep night with stars, and the teal deck plates of the colony
  const SKY = RDG.tile('zotSky', 12, 12, (set, fill, r) => {
    fill(0, 0, 12, 12, PZ.D);
    for (let i = 0; i < 3; i++) set(Math.floor(r() * 12), Math.floor(r() * 12), PZ.N);
    if (r() < .6) set(Math.floor(r() * 12), Math.floor(r() * 12), PZ.S);
  });
  const PLATE = RDG.tile('zotPlate', 12, 12, (set, fill) => {
    fill(0, 0, 12, 12, C.plate);
    fill(0, 0, 12, 1, PZ.t); fill(0, 0, 1, 12, PZ.t); fill(1, 1, 11, 1, C.plateHi);
    set(3, 3, PZ.l); set(9, 3, PZ.l); set(3, 9, PZ.l); set(9, 9, PZ.l);
  });
  const drifters = [{ x: 150, dir: -1, k: 0, v: 6 }, { x: 96, dir: 1, k: 1, v: 4.5 }];

  TABLES.zombies = {
    id: 'zombies', layout: 'launch', C, STASH, rocket: SHIP_UP,
    // its six missions, in the order they come, the quickest first (MISSION in game.js)
    missions: ['bumpers', 'hole', 'spin', 'lanes', 'order', 'ramps'],
    bumper: ROCK, bumperAt: [-6, -6],
    target: [spr(BUD), spr(BUD, true)], targetAt: [-3, -6, -5],
    str: {
      name: 'Zombies of Tomorrow',
      blurb: 'Fuel Ship Seven and fly it right off the screen. Ride the launch rail, zap the Moon-Bloom buds and mind the rocks.',
      howBalls: 'Ship Seven stands in the middle. The launch rail, a whole row of Moon-Bloom buds, Z A P, a secret hatch, the Jackpot crate and every fifth asteroid you hit each give it one fuel, and its portholes light up. With three, shoot its hatch: the rocket takes the ball up off the table, flies a lost thing to the colony and lands back. Every flight in a game scores more. The Jackpot crate starts Jackpot, and locks the ball: lock two and the next one into the crate lets all three loose. While they\'re out, the launch rail is the super jackpot, worth more each time. Zap a bud to get at the secret hatch behind it. Light Z A P for a bonus multiplier.',
      statStash: 'Things flown to the colony: {n}',
      statStashes: 'Everything flown up: {n}',
      statSecrets: 'Secret hatches: {n}',
      statFrenzies: 'Jackpots: {n}',
      statDucks: 'Moon-Bloom buds zapped: {n}',
      statRows: 'Bud rows: {n}',
      statTubs: 'Z A P lit: {n}',
      liveSecret: 'Secret hatch, 10,000 points',
      liveFrenzy: 'Jackpot',
      liveFound: 'Delivered the {thing} to the colony',
      liveStash: 'Everything is at the colony, 25,000 points',
      mTitle: 'ZOMBIES OF TOMORROW',
      lanes: 'ZAP',
      dDuckRow: 'BUD ROW!',
      dOpen: 'HATCH OPEN',
      dSecret: 'SECRET HATCH!',
      dFrenzy: 'JACKPOT!',
      dFrenzyMore: 'JACKPOT +10',
      dFrenzyT: 'JACKPOT {s}',
      dTub: 'ZAP! {m}X',
      dTubMax: 'ZAP! 5X MAX',
      // missions: the name on the score screen and the goal for screen readers
      mis_lanes: 'LIGHT Z A P', goal_lanes: 'light Z A P',
      mis_bumpers: 'ASTEROIDS', goal_bumpers: 'hit {n} asteroids',
      mis_ramps: 'LAUNCH RAIL', goal_ramps: 'ride the launch rail',
      mis_order: 'BUDS IN ORDER', goal_order: 'zap {n} Moon-Bloom buds, the one with the light each time',
      mis_spin: 'SPINNER', goal_spin: 'spin the spinner {n} times',
      mis_hole: 'JACKPOT CRATE', goal_hole: 'shoot the Jackpot crate',
      dFound: 'DELIVERED: {thing}',
      dStash: 'ALL DELIVERED!',
      // multiball: the crate's Jackpot mode already has the plain word, so
      // the multiball's is the super jackpot
      dJackpot: 'SUPER JACKPOT {v}',
      dMultiT: 'RAIL {v}',
      liveMulti: 'Multiball: three balls. The launch rail is the super jackpot',
      liveJackpot: 'Super jackpot, {v} points',
      statJackpots: 'Super jackpots: {n}',
    },
    paint(b) {
      b.fillStyle = C.cab; b.fillRect(0, 0, W, TH);
      b.save();
      fieldPath(b); b.fillStyle = b.createPattern(SKY, 'repeat'); b.fill(); b.clip();
      // a planet low on the right, and the moon up in the corner where the
      // ranch has its house
      disc(150, 236, 26, PZ.m, b); disc(146, 232, 24, PZ.M, b);
      b.fillStyle = 'rgba(105,75,125,.8)'; b.fillRect(122, 228, 50, 2); b.fillRect(124, 238, 46, 2);
      disc(34, 48, 11, PZ.l, b); disc(32, 46, 10, PZ.L, b); disc(29, 44, 2, PZ.l, b); disc(36, 50, 1, PZ.l, b);
      // the colony's deck plates where the ball runs most: the lanes, round
      // the rocks, and down to the flippers
      b.fillStyle = b.createPattern(PLATE, 'repeat');
      b.fillRect(50, 20, 66, 30);
      b.beginPath(); b.ellipse(83, 90, 50, 26, 0, 0, 7); b.fill();
      b.beginPath(); b.moveTo(52, 150); b.lineTo(114, 150); b.lineTo(132, 320); b.lineTo(34, 320); b.fill();
      b.fillRect(160, 86, 14, 240);
      b.restore();
      paintTunnels(b);
      BANKS.forEach(k => { b.fillStyle = PZ.N; b.fillRect(k.x0 + 1, 117, k.x1 - k.x0 - 1, 52); });
      // The launch pad: a round apron with yellow and black hazard marks
      // round its edge. Ship Seven stands on it, drawn each frame, since it
      // flies.
      const px = ROCKET.tail[0], py = ROCKET.tail[1] - 2;
      disc(px, py, 15, PZ.K, b); disc(px, py, 14, PZ.Z, b); disc(px, py, 11, '#3a3e4c', b);
      for (let a = 0; a < 6.28; a += .26) { b.fillStyle = (a / .26 | 0) % 2 ? PZ.Y : PZ.K; b.fillRect(Math.round(px + 13 * Math.cos(a)), Math.round(py + 13 * Math.sin(a)), 2, 2); }
      paintAprons(b, '#232a4e', PZ.K);
      for (const x of [10, 40, 121, 154]) for (let y = 286; y < TH; y += 12) { b.fillStyle = PZ.l; b.fillRect(x, y, 1, 1); }
      b.drawImage(SHIP, 126, 292);
      // the drain: a round hatch with a red 7
      disc(83, 314, 5, PZ.K, b); disc(83, 314, 4, PZ.L, b); RDG.text(b, '7', 82, 312, PZ.R);
    },
    // little teal lights round the top of the table
    rim(x, y, i) { g.fillStyle = i % 2 ? C.rim : PZ.t; g.fillRect(x, y + 3, 2, 2); },
    // The backbox: night over the colony, a planet, Ship Seven flying,
    // twinkling stars, and two drifters humming slowly across; Ship Seven
    // rocks while Jackpot is on, and while the rocket is away off the
    // screen it's here, going once round the planet.
    box(b, now, M, fr, dt) {
      b.fillStyle = PZ.D; b.fillRect(0, 0, W, M);
      for (let i = 0; i < 26; i++) { const x = (i * 53) % W, y = (i * 29) % M; b.fillStyle = (i + (calm ? 0 : now / 300 | 0)) % 5 ? PZ.N : PZ.S; b.fillRect(x, y, 1, 1); }
      disc(22, 34, 16, PZ.m, b); disc(20, 32, 14, PZ.M, b);
      b.fillStyle = 'rgba(105,75,125,.9)'; b.fillRect(8, 30, 26, 2); b.fillRect(10, 37, 22, 1);
      b.drawImage(DUCK, Math.round(W - ((calm ? 40 : now / 90) % (W + 20))), 14);
      const rock = fr && !calm ? Math.round(Math.sin(now / 90) * 2) : 0, away = rocketAway();
      if (away < 0) b.drawImage(SHIP, 44, 17 + rock);
      else { const a = Math.PI * (.9 + 2 * away); b.drawImage(SHIP, Math.round(22 + 30 * Math.cos(a)) - 11, Math.round(26 + 12 * Math.sin(a)) - 8); }
      // the drifters walk slowly to the far side and back, humming
      b.fillStyle = PZ.Z; b.fillRect(0, M - 4, W, 4);
      drifters.forEach(d => {
        if (!calm) { d.x += d.dir * d.v * (dt || 0); if (d.x < 74) d.dir = 1; if (d.x > 160) d.dir = -1; }
        b.drawImage(DRIFT[d.k][d.dir < 0 ? 0 : 1], Math.round(d.x), M - 23);
      });
      marqueeTitle(b, 0, 3, PZ.Y, PZ.r);
    },
  };
})();
