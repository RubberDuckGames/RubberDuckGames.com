// Armor Lab's ready-made parts for the rest of the body (round 3, 23 Dec),
// by the same names as the helmets in forge.js, so a whole suit matches.
// MAKE says what each part of the body is: its shell, where it sits on the
// suit, and how close the creator looks at it. Everything here can be moved,
// changed or taken off in the creator. Drawn for this game.
const MAKE = (() => {
  const F = typeof FORGE !== 'undefined' ? FORGE : require('./forge.js');
  // pos, rot: on its bone (left side; the right is its mirror). dist: the
  // creator's camera. fuel: jets on it power themselves.
  const MAKE = {
    helmet: { pos: [0, .135, 0], dist: 1.15 },
    chest: { pos: [0, .265, 0], dist: 1.45, base: { form: 'tube', w: .178, d: .13, h: .235, p: 2.6, min: .06, size: 2.6, prof: [[-100, .95, 1], [-45, .88, .95], [15, 1.05, 1.1], [55, 1.04, 1.06], [82, 1.04, .97], [100, .88, .8]] } },
    shoulders: { pos: [.02, .02, 0], rot: [0, 0, -.42], dist: .75, neck: -14, base: { w: .098, h: .098, d: .108, p: 2.2, q: 2.2, min: .06, size: .5 } },
    upper: { pos: [0, -.15, 0], dist: .65, base: { form: 'tube', w: .066, d: .066, h: .088, min: .057, size: .4, prof: [[-100, .92, .92], [100, 1.03, 1.03]] } },
    elbow: { pos: [0, 0, -.012], rot: [-1.571, 0, 0], dist: .5, neck: 6, base: { w: .064, h: .066, d: .064, p: 2.2, q: 2.2, min: .04, size: .15 } },
    forearm: { pos: [0, -.135, 0], dist: .7, base: { form: 'tube', w: .066, d: .064, h: .108, min: .05, size: .4, prof: [[-100, .84, .84], [40, 1.06, 1.06], [100, 1, 1]] } },
    gloves: { pos: [0, -.055, 0], rot: [0, 0, 3.1416], dist: .55, neck: -52, base: { w: .05, h: .066, d: .036, p: 3, q: 3, min: .02, size: .25 } },
    thigh: { pos: [0, -.2, 0], dist: .9, base: { form: 'tube', w: .088, d: .09, h: .15, min: .074, size: .7, prof: [[-100, .88, .88], [50, 1.02, 1.04], [100, 1, 1]] } },
    knee: { pos: [0, 0, .014], rot: [1.571, 0, 0], dist: .55, neck: 4, base: { w: .074, h: .076, d: .076, p: 2.3, q: 2.3, min: .045, size: .2 } },
    shin: { pos: [0, -.215, 0], dist: .9, base: { form: 'tube', w: .072, d: .076, h: .155, min: .06, size: .6, prof: [[-100, .9, .92], [35, 1.08, 1.1], [100, .98, 1]] } },
    boots: { pos: [0, -.045, .045], dist: .8, neck: -90, base: { w: .06, h: .06, d: .138, p: 2.7, q: 3.4, min: .03, size: .5, bumps: [[180, 58, .02, 34]] } },
    back: { pos: [0, .3, -.185], rot: [0, 3.1416, 0], dist: 1.2, neck: -90, fuel: true, base: { w: .125, h: .165, d: .062, p: 4, q: 4.5, min: .03, size: 1 } },
  };
  // ---------- The weapon bench and the buddy ----------
  // A weapon's shell comes with the ready-made one, not the hand it's in. A
  // tube lies along the way he faces, its a 0 on top; a shield faces out.
  const FORWARD = [-1.5708, 0, 3.1416], W = { weapon: true, pos: [0, -.06, 0], dist: 1.15 };
  Object.assign(MAKE, { 'w-right': { ...W }, 'w-left': { ...W }, 'w-mount': { ...W, pos: [.02, .13, 0] } });
  // The buddy wears the suit's own pieces, scaled (fit) to a corgi, then to
  // whichever buddy it is.
  Object.assign(MAKE, {
    dhelm: { pos: [0, .012, 0], fit: .74, dist: 1.15, like: 'helmet' },
    dvest: { pos: [0, .005, -.01], rot: FORWARD, fit: 1.36, dist: .95, like: 'thigh', base: { form: 'tube', w: .09, d: .086, h: .118, min: .03, size: .7, prof: [[-100, .9, .92], [40, 1.02, 1.02], [100, .96, .96]] } },
    dboots: { pos: [0, 0, 0], fit: .5, dist: .9, like: 'shin' },
    dback: { pos: [0, .115, -.05], rot: FORWARD, fit: .62, dist: 1.2, neck: -90, fuel: true, like: 'back' },
  });
  // its weapon stands on a post over its back, clear of its ears; it can't swing one
  MAKE.dgun = { ...W, pos: [0, 0, 0], fit: .55, ids: ['blaster', 'pistol', 'rifle', 'gatling', 'ball', 'mortar', 'horn', 'plain', 'plainball'] };
  for (const k of ['dboots', 'dback']) MAKE[k].base = MAKE[MAKE[k].like].base;
  const IDS = ['scout', 'hoplite', 'knight', 'dragon', 'ace', 'field', 'box', 'blank'];
  const copy = o => JSON.parse(JSON.stringify(o));
  const { abs, half, pair } = F, LEATHER = { mat: 'leather', paint: 'none' }, RED = { mat: 'leather', paint: 'red' };
  // a line all the way round, at v up the part (a tube) or e degrees (a ball)
  const hoop = (v, o = {}, b = null) => abs(Array.from({ length: 19 }, (_, i) => [-179.9 + i * 19.98, v]), { k: 'line', at: b ? [0, v] : [0, 90], t: .003, role: 't', sharp: false, ...o }, b);
  const kit = (k, a, e, o = {}) => ({ k, at: [a, e], turn: 0, s: [1, 1], t: 1, lift: 0, role: 'm', both: false, ...o });
  const riv = (list, lift, o = {}) => list.map(([a, e]) => kit('rivet', a, e, { lift, s: [.8, .8], t: .8, ...o }));

  // ---------- The chest ----------
  const chest = {
    scout: b => [
      half([[0, 60], [22, 66], [54, 56], [66, 22], [44, 6], [0, 0]], { t: .014 }, b), half([[0, 46], [16, 50], [30, 40], [20, 22], [0, 18]], { t: .005, lift: .014, role: 't' }, b),
      ...[0, 1, 2].map(i => half([[0, -7 - i * 25], [25 - i * 2, -5 - i * 25], [30 - i * 3, -17 - i * 25], [22 - i * 2, -28 - i * 25], [0, -29 - i * 25]], { t: .009, role: i === 1 ? 't' : 'm' }, b)),
      pair([[50, -4], [76, 14], [98, 8], [98, -34], [76, -60], [44, -52]], { t: .009 }, b), pair([[40, -62], [70, -68], [98, -48], [98, -92], [36, -92]], { t: .007, role: 't' }, b),
      abs([[132, 60], [228, 60], [240, 20], [210, 4], [180, -6], [150, 4], [120, 20]], { t: .012 }, b), abs([[146, -10], [180, -18], [214, -10], [222, -70], [138, -70]], { t: .008 }, b), kit('vent', 180, 30, { role: 'd', lift: .012 }),
      hoop(76, { t: .008 }, b), hoop(-96, { t: .004 }, b), kit('lamp', 46, 40, { s: [.6, .6], lift: .014, both: true }), kit('band', 0, -84, { role: 'd' }),
      ...riv([[58, 22], [84, -40], [84, 4]], .013, { both: true }),
    ],
    ace: b => [
      pair([[7, 60], [30, 66], [56, 54], [68, 20], [46, 8], [22, 2], [14, 18], [9, 40]], { t: .015 }, b), half([[0, 16], [12, 10], [20, -4], [34, -14], [24, -40], [0, -48]], { t: .008, role: 't' }, b),
      half([[0, -10], [16, -12], [18, -28], [0, -34]], { t: .006, lift: .008 }, b), half([[0, -52], [24, -44], [32, -62], [20, -92], [0, -94]], { t: .009 }, b),
      pair([[38, -10], [70, 8], [96, 12], [96, -30], [62, -50], [34, -40]], { t: .01 }, b), pair([[38, -60], [64, -58], [96, -40], [96, -90], [34, -90]], { t: .007, role: 't' }, b),
      kit('core', 0, 34), pair([[26, 58], [46, 48], [56, 24]], { k: 'line', role: 'l', t: .0025, lift: .015 }, b), pair([[46, -20], [70, -8], [88, -8]], { k: 'line', role: 'l', t: .002, lift: .01 }, b),
      abs([[130, 62], [230, 62], [242, 14], [196, -8], [164, -8], [118, 14]], { t: .012 }, b), abs([[158, -14], [202, -14], [208, -80], [152, -80]], { t: .009, role: 't' }, b), pair([[106, -4], [148, -18], [144, -76], [106, -70]], { t: .007 }, b), hoop(78, { t: .007 }, b),
    ],
    knight: b => [
      half([[0, 66], [28, 68], [62, 46], [78, 6], [74, -40], [40, -60], [0, -70]], { t: .013 }, b), half([[0, 64], [5, 64], [4, -66], [0, -70]], { t: .006, lift: .013, role: 't' }, b),
      pair([[10, 44], [34, 46], [54, 26], [48, 4], [26, -4], [10, 2]], { t: .004, lift: .013, sharp: false }, b), pair([[84, 40], [100, 20], [178, 30], [178, -50], [84, -46]], { t: .007 }, b),
      half([[0, -74], [44, -64], [80, -48], [80, -62], [44, -80], [0, -90]], { t: .008, role: 't' }, b), hoop(78, { t: .009 }, b), kit('skirt', 0, -100), kit('strap', 86, 10, { lift: .008, fin: LEATHER, both: true, turn: 90 }), kit('strap', 86, -26, { lift: .008, fin: LEATHER, both: true, turn: 90 }),
      ...riv([[34, 60], [66, 32], [70, -28], [38, -52]], .013, { both: true }), ...riv([[94, 24], [94, -40]], .007, { both: true }),
    ],
    hoplite: b => [
      pair([[4, 44], [24, 52], [52, 44], [60, 20], [40, 4], [16, 2], [4, 10]], { t: .012, sharp: false }, b),
      ...[0, 1, 2].map(i => pair([[3, -3 - i * 22], [22, -2 - i * 22], [26, -12 - i * 22], [20, -21 - i * 22], [3, -21 - i * 22]], { t: .008, sharp: false }, b)),
      pair([[36, -10], [66, 6], [86, 0], [84, -50], [50, -70], [34, -50]], { t: .006, sharp: false }, b), half([[0, 72], [30, 74], [44, 64], [26, 58], [0, 54]], { t: .006, role: 't' }, b),
      abs([[140, 60], [174, 60], [176, -40], [150, -50], [120, 0], [120, 30]], { t: .007, sharp: false, both: true }, b), hoop(78, { t: .006 }, b), kit('band', 0, -78, { fin: RED }), kit('skirt', 0, -100, { fin: RED, s: [1, 1.15] }), kit('rivet', 0, 64, { s: [3.4, 3.4], t: 2, role: 't', lift: .006 }),
    ],
    dragon: b => [
      half([[0, 66], [30, 68], [60, 54], [64, 34], [36, 28], [0, 14]], { t: .014 }, b), half([[0, 58], [12, 56], [9, 36], [0, 24]], { t: .006, lift: .014, role: 't' }, b),
      ...[[1, 20], [-26, 0], [-50, 20], [-74, 0]].flatMap(([v, o], i) => (o ? [half([[0, v + 8], [16, v + 10], [18, v - 8], [0, v - 18]], { t: .008, role: i ? 't' : 'm' }, b), pair([[21, v + 10], [42, v + 12], [44, v - 6], [31, v - 16], [20, v - 6]], { t: .008 }, b), pair([[47, v + 12], [70, v + 14], [72, v - 6], [58, v - 14], [47, v - 6]], { t: .008 }, b)] : [pair([[2, v + 10], [27, v + 11], [29, v - 7], [15, v - 17], [2, v - 7]], { t: .01 }, b), pair([[31, v + 11], [56, v + 12], [58, v - 6], [44, v - 16], [31, v - 6]], { t: .01 }, b)])),
      abs([[134, 64], [226, 64], [232, 36], [180, 14], [128, 36]], { t: .012 }, b), abs([[130, 24], [180, 4], [230, 24], [230, -8], [180, -30], [130, -8]], { t: .01 }, b), abs([[132, -18], [180, -40], [228, -18], [226, -50], [180, -74], [134, -50]], { t: .008 }, b),
      ...[50, 14, -22].map(v => kit('fin', 180, v, { s: [.8, .9], role: 't', lift: .012, turn: 180 })), kit('spike', 66, 62, { role: 't', both: true, lift: .01 }), kit('core', 0, 40, { s: [.62, .62], t: .8, lift: .018 }), hoop(80, { t: .008 }, b), kit('skirt', 0, -100, { s: [1, .8] }),
    ],
    field: b => [
      half([[0, 58], [40, 62], [66, 46], [72, -84], [0, -88]], { t: .012 }, b), half([[0, 56], [2, 56], [2, -86], [0, -86]], { role: 'd', t: .001, lift: .012 }, b),
      pair([[14, 34], [42, 36], [42, 4], [14, 2]], { t: .012, lift: .012, sharp: false }, b), pair([[14, 38], [42, 40], [42, 26], [28, 20], [14, 26]], { t: .004, lift: .024 }, b), pair([[14, -20], [48, -18], [48, -62], [14, -64]], { t: .016, lift: .012, sharp: false }, b), pair([[14, -14], [48, -12], [48, -30], [31, -36], [14, -32]], { t: .004, lift: .028 }, b),
      kit('rivet', 28, 26, { both: true, lift: .028 }), kit('rivet', 31, -29, { both: true, lift: .032 }),
      ...[40, 10, -20, -50].map(v => kit('strap', 0, v, { s: [.7, .5], turn: 90, lift: .012, fin: LEATHER })), pair([[82, 50], [178, 56], [178, -84], [82, -84]], { t: .009 }, b), hoop(76, { t: .008, role: 'm' }, b), kit('band', 0, -92, { fin: LEATHER }),
    ],
    box: b => [half([[0, 72], [40, 74], [44, -90], [0, -90]], { t: .008 }, b), pair([[50, 30], [130, 30], [130, -88], [50, -88]], { t: .006 }, b), kit('strap', 88, 60, { both: true, s: [1, .8], fin: LEATHER })],
    blank: () => [],
  };

  // ---------- Arms and legs ----------
  // One plan for every tube, made to its size: front is 0, outside is 90.
  const limb = {
    scout: b => [abs([[-52, 78], [0, 86], [52, 78], [60, -20], [34, -76], [-34, -76], [-60, -20]], { t: .008 }, b), abs([[-16, 60], [16, 60], [10, -54], [-10, -54]], { t: .004, lift: .008, role: 't' }, b), abs([[70, 66], [130, 66], [138, -30], [100, -62], [68, -30]], { t: .007 }, b), abs([[150, 60], [250, 60], [250, -60], [150, -60]], { t: .005, role: 't' }, b), kit('vent', 100, 20, { s: [.5, .7], t: .6, role: 'd', lift: .007 }), hoop(94, {}, b), hoop(-94, {}, b), ...riv([[-40, 62], [40, 62], [0, -62]], .008)],
    ace: b => [abs([[-46, 84], [46, 84], [62, 20], [40, -84], [-40, -84], [-62, 20]], { t: .009 }, b), abs([[60, 74], [130, 60], [130, -70], [54, -60], [72, 14]], { t: .007, role: 't' }, b), abs([[80, 40], [116, 34], [116, -40], [78, -34]], { t: .005, lift: .007 }, b), abs([[-30, 66], [0, 40], [30, 66]], { k: 'line', role: 'l', t: .002, lift: .009, sharp: true }, b), abs([[97, 26], [97, -28]], { k: 'line', role: 'l', t: .0025, lift: .012 }, b), abs([[150, 74], [270, 74], [270, -70], [150, -70]], { t: .006 }, b), hoop(95, { t: .004 }, b), hoop(-95, { t: .004 }, b)],
    knight: b => [abs([[-78, 80], [78, 80], [84, 0], [74, -82], [-74, -82], [-84, 0]], { t: .009 }, b), abs([[-7, 78], [7, 78], [4, -80], [-4, -80]], { t: .005, lift: .009, role: 't' }, b), hoop(92, { t: .005 }, b), hoop(-92, { t: .005 }, b), abs([[112, 80], [248, 80], [248, -80], [112, -80]], { t: .005 }, b), kit('strap', 97, 40, { turn: 90, s: [.5, .45], t: .8, fin: LEATHER, lift: .004 }), kit('strap', 97, -40, { turn: 90, s: [.5, .45], t: .8, fin: LEATHER, lift: .004 }), ...riv([[-62, 62], [62, 62], [-62, -64], [62, -64]], .009)],
    hoplite: b => [abs([[-60, 70], [0, 92], [60, 70], [66, -30], [30, -82], [-30, -82], [-66, -30]], { t: .007, sharp: false }, b), abs([[-34, 40], [0, 56], [34, 40], [38, -10], [0, -50], [-38, -10]], { t: .004, lift: .007, sharp: false }, b), abs([[-40, 66], [-14, 20], [0, -66], [14, 20], [40, 66]], { k: 'line', t: .0025, lift: .009, sharp: false }, b), hoop(90, { t: .004 }, b), hoop(-90, { t: .004 }, b), kit('band', 0, 10, { fin: RED, s: [1, .6] })],
    dragon: b => [...[[66, 0], [30, 30], [-6, 0], [-42, 30], [-74, 0]].flatMap(([v, o], i) => [-30, 30, 90, 150].map(a => abs([[a + o - 27, v + 18], [a + o + 27, v + 18], [a + o + 27, v - 6], [a + o, v - 26], [a + o - 27, v - 6]], { t: .007 - i * .0004, role: (i + (a > 60)) % 3 === 2 ? 't' : 'm' }, b))), ...[50, 0, -50].map(v => kit('spike', 100, v, { role: 't', s: [.7, .7], t: .7, lift: .005 })), hoop(95, { t: .004 }, b), hoop(-95, { t: .004 }, b)],
    field: b => [abs([[-70, 70], [70, 70], [70, -74], [-70, -74]], { t: .006, sharp: false }, b), abs([[66, 40], [124, 40], [124, -30], [66, -30]], { t: .013, lift: .004, sharp: false }, b), abs([[64, 46], [126, 46], [126, 14], [95, 0], [64, 14]], { t: .004, lift: .017 }, b), kit('rivet', 95, 8, { lift: .02 }), kit('band', 0, 78, { fin: LEATHER, s: [1, .6] }), kit('band', 0, -78, { fin: LEATHER, s: [1, .6] })],
    box: b => [abs([[-40, 80], [40, 80], [40, -80], [-40, -80]], { t: .006 }, b), abs([[52, 80], [128, 80], [128, -80], [52, -80]], { t: .006 }, b), kit('band', 0, 0, { role: 'd', s: [1, .5] })],
    blank: () => [],
  };

  // ---------- Shoulders, elbows, knees ----------
  // Domes: 90 up is the middle of the cap.
  const dome = {
    scout: () => [abs([[0, 34], [90, 30], [180, 34], [270, 34]].flatMap(([a, e]) => [[a - 30, e + 6], [a + 30, e + 6]]), { t: .009, at: [0, 90] }), abs([[50, 26], [130, 26], [134, 4], [46, 4]], { t: .008 }), abs([[-34, 22], [34, 22], [38, 2], [-38, 2]], { t: .006, role: 't' }), hoop(-6, { t: .004 }), ...riv([[45, 52], [135, 52], [-45, 52], [-135, 52]], .009)],
    ace: () => [abs([[60, 70], [120, 70], [140, 20], [90, 6], [40, 20]], { t: .012 }), abs([[-50, 60], [40, 66], [30, 14], [-60, 10]], { t: .008, role: 't' }), abs([[140, 66], [230, 60], [240, 10], [152, 14]], { t: .008, role: 't' }), abs([[62, 20], [90, 12], [118, 20]], { k: 'line', role: 'l', t: .003, lift: .013 }), hoop(-4, { t: .005 })],
    knight: () => [hoop(-6, { t: .006 }), hoop(24, { t: .004, role: 'd' }), hoop(27, { t: .005 }), hoop(52, { t: .004, role: 'd' }), hoop(55, { t: .004 }), kit('rivet', 0, 88, { s: [3, 3], t: 2.4 }), ...riv([[0, 10], [60, 10], [120, 10], [180, 10], [240, 10], [300, 10]], 0)],
    hoplite: () => [abs(Array.from({ length: 12 }, (_, i) => [i * 30, i % 2 ? 34 : 58]), { t: .007, at: [0, 90] }), hoop(-4, { t: .006 }), hoop(12, { t: .003 }), kit('rivet', 0, 88, { s: [3.6, 3.6], t: 2.4, role: 't' })],
    dragon: () => [...[[64, 0, 5], [34, 36, 6], [6, 0, 7]].flatMap(([e, o, n], i) => Array.from({ length: n }, (_, k) => { const a = o + k * 360 / n, w = 180 / n * .94; return abs([[a - w, e + 13], [a + w, e + 13], [a + w, e - 4], [a, e - 17], [a - w, e - 4]], { t: .01 - i * .001, role: i === 1 ? 't' : 'm' }); })), kit('spike', 90, 80, { s: [1.3, 1.3], t: 1.1, role: 't', lift: .008 }), kit('spike', 90, 44, { role: 't', lift: .008 }), kit('spike', 90, 14, { s: [.8, .8], t: .8, role: 't', lift: .006 })],
    field: () => [abs(Array.from({ length: 8 }, (_, i) => [i * 45, 44]), { t: .008, at: [0, 90], sharp: false }), hoop(-4, { t: .004, role: 'm' }), kit('strap', 90, 6, { fin: LEATHER, s: [.8, .6] })],
    box: () => [abs([[40, 40], [140, 40], [140, -8], [40, -8]], { t: .006 })],
    blank: () => [],
  };

  // ---------- Hands ----------  fingers up; 0 is the back of the hand
  const hand = (() => {
    const fingers = (t, o = {}) => [-45, -15, 15, 45].map((a, i) => abs([[a * 1.15 - 13, 70], [a * 1.15 + 13, 70], [a * .85 + 11, 14], [a * .85 - 11, 14]], { t: t + (i % 3 ? .002 : 0), ...o })), knuckles = (k, o) => [-38, -13, 13, 38].map(a => kit(k, a, 12, o)), back = (t, o = {}) => abs([[-52, 6], [52, 6], [44, -40], [-44, -40]], { t, ...o });
    return {
      scout: () => [...fingers(.006), back(.007), abs([[-28, -2], [28, -2], [20, -32], [-20, -32]], { t: .004, lift: .007, role: 't' })],
      ace: () => [...fingers(.006, { role: 't' }), back(.008), kit('lamp', 0, -10, { s: [.45, .45], t: .5, lift: .008 }), kit('jet', 180, 0, { s: [.8, .8], t: .7 })],
      knight: () => [...fingers(.005), ...knuckles('rivet', { s: [1.6, 1.6], t: 1.6, lift: .003 }), back(.006), back(.004, { lift: .006, role: 't', s: [.6, .5] })],
      hoplite: () => [back(.005, { sharp: false }), abs([[-30, 34], [0, 20], [30, 34]], { k: 'line', sharp: false })],
      dragon: () => [...fingers(.006), back(.008), ...knuckles('spike', { s: [.55, .55], t: .5, role: 't', lift: .004 })],
      field: () => [back(.004, { sharp: false, fin: LEATHER }), abs([[-40, -36], [0, -40], [40, -36]], { k: 'line', role: 'd' })],
      box: () => fingers(.007), blank: () => [],
    };
  })();

  // ---------- Boots ----------  0 is the toe, -90 the sole
  const sole = o => abs(Array.from({ length: 12 }, (_, i) => [i * 30, -34]), { at: [0, -90], t: .01, role: 'd', sharp: false, ...o }), toe = (t, o = {}) => abs([[-26, 26], [26, 26], [30, -18], [-30, -18]], { t, sharp: false, ...o });
  const boot = {
    scout: () => [sole(), toe(.008), abs([[36, 34], [120, 30], [140, -16], [40, -18]], { t: .007, both: true }), abs([[-30, 66], [30, 66], [26, 32], [-26, 32]], { t: .007, role: 't' }), kit('rivet', 60, 14, { both: true, lift: .007 })],
    ace: () => [toe(.009), abs([[34, 36], [96, 44], [140, 20], [130, -20], [40, -20]], { t: .008, both: true }), abs([[-34, 70], [34, 70], [24, 32], [-24, 32]], { t: .009, role: 't' }), abs([[50, 8], [90, 14], [122, 4]], { k: 'line', role: 'l', t: .0025, lift: .008, both: true }), kit('jet', 180, -76, { s: [1.3, 1.3] }), kit('jet', 0, -80, { s: [1, 1] })],
    knight: () => [...[0, 1, 2, 3].map(i => { const e = 12 + i * 19; return abs([[-52 - i * 8, e + 13], [0, e + 17], [52 + i * 8, e + 13], [56 + i * 9, e - 7], [0, e - 3], [-56 - i * 9, e - 7]], { t: .005 + i * .002, role: i % 2 ? 't' : 'm' }); }), abs([[70, 30], [130, 34], [140, -30], [60, -30]], { t: .005, both: true }), sole({ t: .005, role: 't' })],
    hoplite: () => [sole({ fin: LEATHER, role: 'm' }), ...[24, 46, 68].map(e => abs([[-88, e - 20], [-40, e - 4], [0, e], [40, e - 4], [88, e - 20]], { k: 'line', t: .005, role: 'm', fin: RED }))],
    dragon: () => [sole({ t: .006 }), ...[-18, 0, 18].map(a => kit('spike', a, -4, { s: [.8, .8], t: .9, role: 't' })), ...[[20, 0], [44, 20], [64, 0]].flatMap(([e, o]) => [-1, 0, 1].map(k => abs([[k * 40 + o - 18, e + 12], [k * 40 + o + 18, e + 12], [k * 40 + o + 16, e - 4], [k * 40 + o, e - 12], [k * 40 + o - 16, e - 4]], { t: .008 }))), kit('spike', 180, 4, { role: 't', s: [.9, .9] })],
    field: () => [sole({ t: .014 }), toe(.004), ...[30, 44, 58, 72].map(e => abs([[-24, e], [24, e + 5]], { k: 'line', t: .0025, role: 'd', at: [0, e] })), abs([[120, 40], [180, 44], [180, -20], [126, -20]], { t: .005, both: true })],
    box: () => [toe(.01, { sharp: true }), sole({ sharp: true, role: 'm', t: .006 })], blank: () => [],
  };

  // ---------- The pack ----------  0 faces out behind him
  const back = {
    scout: () => [half([[0, 56], [40, 56], [46, -10], [0, -10]], { t: .014 }), half([[0, -16], [44, -16], [40, -56], [0, -58]], { t: .01, role: 't' }), kit('vent', 0, 24, { s: [1.1, 1], role: 'd', lift: .014 }), kit('pod', 74, 10, { both: true }), kit('hose', 42, -34, { both: true, lift: .01 }), kit('core', 0, -36, { s: [.6, .6], t: .8, lift: .01 }), kit('lamp', 30, 46, { both: true, s: [.5, .5], lift: .014 }), kit('antenna', 40, 74, { s: [1, 1] })],
    ace: () => [pair([[6, 60], [40, 60], [52, 20], [44, -28], [10, -28]], { t: .02, sharp: false }), half([[0, 50], [5, 50], [5, -50], [0, -50]], { t: .014, role: 't' }), kit('jet', 58, -74, { both: true, s: [2, 2], t: 1.7 }), pair([[14, 40], [36, 34], [40, -6]], { k: 'line', role: 'l', lift: .02, t: .003 }), kit('vent', 26, 14, { both: true, s: [.6, 1], lift: .02, role: 'd' })],
    knight: () => [half([[0, 56], [42, 50], [48, 0], [30, -50], [0, -60]], { t: .008 }), kit('cape', 0, 62, { fin: RED, role: 'm' }), kit('rivet', 34, 40, { both: true, s: [2, 2], t: 2, lift: .008 })],
    hoplite: () => [half([[0, 50], [40, 40], [44, -30], [0, -56]], { t: .007, sharp: false }), kit('cape', 0, 62, { fin: RED, role: 'm' }), kit('rivet', 34, 42, { both: true, s: [3.6, 3.6], t: 2.4, role: 't', lift: .006 })],
    dragon: () => [kit('wing', 46, 30, { both: true, s: [1.2, 1.2] }), ...[50, 24, -2, -28, -52].map(e => kit('fin', 0, e, { s: [.9, .9], role: 't' })), pair([[10, 40], [44, 40], [48, -10], [10, -20]], { t: .01 }), pair([[10, -24], [46, -16], [40, -56], [10, -56]], { t: .008, role: 't' })],
    field: () => [half([[0, 30], [44, 30], [46, -44], [0, -44]], { t: .02, sharp: false }), half([[0, 58], [44, 56], [48, 14], [30, 4], [0, 0]], { t: .008, lift: .02, sharp: false }), kit('strap', 24, 2, { both: true, lift: .028, fin: LEATHER, s: [1, 1.2] }), pair([[62, 20], [110, 20], [110, -40], [62, -40]], { t: .018, sharp: false }), kit('antenna', 40, 70, { s: [1.3, 1.6] })],
    box: () => [half([[0, 48], [38, 48], [38, -48], [0, -48]], { t: .008 })], blank: () => [],
  };

  // ---------- Ready-made weapons ----------
  // Made of the same things he can add, so any of them comes apart.
  const body = (w, d, h, o = {}) => ({ form: 'tube', cap: true, w, d, h, p: 4, min: .008, size: .5, ...o }), handle = (h, o = {}) => body(.015, .015, h, { p: 2, size: .2, ...o }), WOOD = { mat: 'leather', paint: 'none' };
  const arms = {
    pistol: () => ({ base: body(.026, .036, .1), parts: [kit('barrel', 0, 184, { t: .7 }), kit('grip', 180, -55, { fin: WOOD }), abs([[-60, 70], [60, 70], [70, -60], [-70, -60]], { t: .005, role: 't' }, body(.026, .036, .1)), kit('scope', 0, 0, { s: [.6, .5], t: .6, lift: .004 })] }),
    rifle: () => { const b = body(.026, .04, .2); return { base: b, parts: [kit('barrel', 0, 182, { t: 1.7, s: [.9, .9] }), kit('stock', 0, -192, { fin: WOOD }), kit('grip', 180, -45, { fin: WOOD }), kit('drum', 180, 20, { s: [.8, .8], t: .8 }), kit('scope', 0, 10, { s: [.8, .9], t: .9 }), abs([[60, 80], [120, 80], [120, -20], [60, -40]], { t: .005, role: 't', both: true }, b), kit('vent', 90, 55, { both: true, s: [.45, .7], t: .4, role: 'd', lift: .005 })] }; },
    blaster: () => { const b = body(.03, .042, .13, { p: 3 }); return { base: b, parts: [kit('laser', 0, 186, { t: 1.1 }), kit('grip', 180, -50), abs([[40, 86], [140, 86], [140, 0], [90, -30], [40, -10]], { t: .008, both: true }, b), abs([[86, 60], [86, -10]], { k: 'line', role: 'l', t: .002, lift: .009, both: true }, b), kit('fin', 0, 30, { s: [.5, .5], t: .8 }), kit('lamp', 0, -40, { s: [.4, .4], t: .5 })] }; },
    ball: () => ({ base: { w: .085, h: .085, d: .085, p: 2, q: 2, min: .02, size: .8 }, neck: -90, parts: [...[[0, 0], [60, 0], [120, 0], [180, 0], [30, 42], [90, 42], [150, 42], [30, -42], [90, -42], [150, -42], [0, 90], [0, -90]].map(([a, e]) => kit('barrel', a, e, { both: a > 0 && a < 180 && Math.abs(e) < 90, s: [.8, .8], t: .55 })), ...[21, -21].map(e => abs(Array.from({ length: 19 }, (_, i) => [-179.9 + i * 19.98, e]), { k: 'line', at: [0, 90], t: .003, role: 't', sharp: false }))] }),
    gatling: () => { const b = body(.045, .045, .13, { p: 2, size: .9 }); return { base: b, parts: [...Array.from({ length: 6 }, (_, i) => kit('barrel', i * 60, 142, { t: 1.5, s: [.62, .62] })), kit('grip', 180, -50), kit('drum', 90, -10, { s: [1.1, 1.1] }), hoop(80, {}, b), hoop(20, {}, b), hoop(-80, {}, b)] }; },
    mortar: () => { const b = body(.045, .045, .1, { p: 2, size: .8 }); return { base: b, parts: [kit('mortar', 0, 198, { t: 1.3, s: [1.2, 1.2] }), kit('grip', 180, -40), kit('drum', 180, 40), hoop(85, {}, b), hoop(-85, {}, b)] }; },
    horn: () => { const b = body(.045, .045, .09, { p: 2, size: .6 }); return { base: b, parts: [kit('toot', 0, 198, { s: [1.3, 1.3], t: 1.2, fin: { mat: 'bronze', paint: 'green' } }), kit('grip', 180, -40), kit('hose', 90, 0, { both: true }), hoop(80, {}, b)] }; },
    sword: () => ({ base: handle(.075), parts: [kit('sword', 0, 198), kit('guard', 0, 92), kit('pod', 0, -198, { s: [.55, .55], t: .9 }), kit('band', 0, 30, { fin: WOOD, s: [1, 3.4], t: .5 })] }),
    axe: () => ({ base: handle(.3, { size: .5 }), fin: WOOD, parts: [kit('axe', 0, 86, { fin: { mat: 'steel' } }), kit('spike', 180, 86, { fin: { mat: 'steel' }, s: [1.2, 1.2] }), kit('point', 0, 198, { fin: { mat: 'steel' }, s: [.7, .7], t: .5 }), kit('band', 0, -78, { s: [1, 6], t: .5, fin: { mat: 'steel' } })] }),
    spear: () => ({ base: handle(.75, { w: .012, d: .012, size: .5 }), fin: WOOD, parts: [kit('point', 0, 198, { fin: { mat: 'steel' }, t: 1.3, s: [1.2, 1.2] }), kit('band', 0, 92, { fin: { mat: 'leather', paint: 'red' }, s: [1, 6], t: .8 }), kit('band', 0, 0, { fin: { mat: 'leather', paint: 'red' }, s: [1, 12], t: .5 })] }),
    hammer: () => ({ base: handle(.3, { size: .5 }), fin: WOOD, parts: [kit('hammer', 0, 86, { fin: { mat: 'iron' } }), kit('hammer', 180, 86, { fin: { mat: 'iron' } }), kit('band', 0, -78, { s: [1, 6], t: .5, fin: { mat: 'steel' } })] }),
    round: () => { const b = { form: 'slab', w: .25, h: .25, d: .012, dome: .05, p: 2, size: 1.6 }, ring = (r, o) => abs(Array.from({ length: 25 }, (_, i) => [Math.sin(i / 24 * 6.2832) * r, Math.cos(i / 24 * 6.2832) * r]), { k: 'line', at: [0, 0], sharp: false, role: 't', t: .005, ...o }, b); return { base: b, parts: [ring(92, { t: .007 }), ring(62), abs(Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * 6.2832) * 28, Math.cos(i / 12 * 6.2832) * 28]), { t: .02, sharp: false, at: [0, 0] }, b), ...Array.from({ length: 12 }, (_, i) => kit('rivet', Math.sin(i / 12 * 6.2832) * 78, Math.cos(i / 12 * 6.2832) * 78, { s: [1.5, 1.5], t: 1.4 }))] }; },
    kite: () => { const b = { form: 'slab', w: .19, h: .33, d: .012, dome: .035, p: 3, cut: .95, size: 1.6 }; return { base: b, parts: [abs([[-9, 74], [9, 74], [6, -70], [-6, -70]], { t: .008, role: 't' }, b), abs([[-78, 34], [78, 34], [76, 22], [-76, 22]], { t: .008, role: 't' }, b), pair([[18, 78], [80, 74], [80, 42], [18, 42]], { t: .005 }, b), pair([[16, 14], [72, 14], [50, -30], [14, -58]], { t: .005 }, b), ...riv([[76, 80], [40, 82], [72, 10], [10, 82]], 0, { both: true, s: [1.3, 1.3], t: 1.2 })] }; },
    tower: () => { const b = { form: 'slab', w: .22, h: .36, d: .014, dome: .03, p: 9, size: 2.2 }; return { base: b, parts: [half([[0, 84], [70, 84], [70, 54], [0, 54]], { t: .004, role: 'g' }, b), half([[0, 40], [78, 40], [78, -84], [0, -84]], { t: .008 }, b), half([[0, 28], [58, 28], [58, 14], [0, 14]], { t: .005, lift: .008, role: 't' }, b), half([[0, -58], [58, -58], [58, -72], [0, -72]], { t: .005, lift: .008, role: 't' }, b), ...riv([[88, 88], [88, 0], [88, -88]], 0, { both: true, s: [1.4, 1.4] })] }; },
    plain: () => ({ base: body(.03, .04, .14), parts: [] }), plainball: () => ({ base: { w: .085, h: .085, d: .085, p: 2, q: 2, min: .02, size: .8 }, neck: -90, parts: [] }), plainshield: () => ({ base: { form: 'slab', w: .22, h: .26, d: .012, dome: .04, p: 3, size: 1.6 }, parts: [] }),
  };
  const GUNS = ['pistol', 'rifle', 'blaster', 'ball', 'gatling', 'mortar', 'horn'], BLADES = ['sword', 'axe', 'spear', 'hammer'], SHIELDS = ['round', 'kite', 'tower'];
  MAKE['w-right'].ids = [...GUNS, ...BLADES, 'plain', 'plainball', 'plainshield']; MAKE['w-left'].ids = [...SHIELDS, 'pistol', 'blaster', 'ball', ...BLADES.slice(0, 2), 'plainshield', 'plain', 'plainball']; MAKE['w-mount'].ids = ['gatling', 'blaster', 'mortar', 'horn', 'ball', 'rifle', 'pistol', 'plain', 'plainball'];
  for (const h of ['w-right', 'w-left', 'w-mount', 'dgun']) F.SETS[h] = id => { const c = arms[id](); c.base.u = [c.base.w, c.base.h, c.base.d]; return c; };   // u: its usual size, for the sliders
  // a version 1 weapon opens as its nearest
  const OLD_ARMS = { sword: 'sword', axe: 'axe', spear: 'spear', kite: 'kite', round: 'round', rifle: 'rifle', grenade: 'mortar', shovel: 'axe', riot: 'tower', blaster: 'blaster', longblaster: 'blaster', energy: 'round', darts: 'gatling', cannon: 'mortar', toot: 'horn', armshield: 'tower', none: 'plain' };
  const OLD_BUDDY = { dknight: 'knight', dsteel: 'field', ddome: 'scout', dpower: 'ace', dplate: 'knight', dflak: 'field', dtrooper: 'scout', dcore: 'ace', dfoam: 'box', dpaws: 'knight', djets: 'ace', dcape: 'knight', djetpack: 'ace', dwings: 'dragon', dradio: 'field' };

  const KIND = { dvest: limb, dboots: limb, dback: back, chest, shoulders: dome, elbow: dome, knee: dome, upper: limb, forearm: limb, thigh: limb, shin: limb, gloves: hand, boots: boot, back };
  F.SETS.dhelm = id => F.PRESETS[id]();
  for (const pid of Object.keys(KIND)) F.SETS[pid] = id => {
    const M = MAKE[pid], base = copy(M.base);
    if (id === 'box') { base.p = 9; if (base.q) base.q = 8; }
    const c = { base, parts: KIND[pid][id](base) };
    if (M.neck !== undefined) c.neck = M.neck; if (M.fuel) c.fuel = true;
    // small joints wear the same pieces, smaller and thinner
    if (pid === 'elbow' || pid === 'knee') for (const p of c.parts) { if (F.isDrawn(p)) p.t *= .65; else { p.s = p.s.map(v => v * .7); p.t *= .7; } p.lift *= .65; }
    return c;
  };
  // a plane to start from, for the chest and the pack: the Ace one with wings
  const PLANE = { chest: [['prop', 0, 38, { s: [1.1, 1.1], t: 1.1 }]], back: [['aero', 90, 30, { both: true, t: 1.7, s: [1, 1.35] }], ['tail', 0, -70, {}]] };
  for (const pid of Object.keys(PLANE)) { const was = F.SETS[pid]; F.SETS[pid] = id => { if (id !== 'plane') return was(id); const c = was('ace'); c.parts.push(...PLANE[pid].map(([k, a, e, o]) => kit(k, a, e, o))); return c; }; MAKE[pid].ids = [...IDS, 'plane']; }
  // which ready-made one stands in for a version 1 shape, by its style
  const BY_STYLE = { knight: 'knight', soldier: 'field', trooper: 'scout', power: 'ace', foam: 'box' };
  // which way a made part lies: a weapon's depends on its shell
  const lie = (pid, c) => MAKE[pid].weapon ? F.isTube(c.base) ? FORWARD : F.isSlab(c.base) ? [0, 0, 0] : [0, 0, 0] : MAKE[pid].rot || [0, 0, 0];
  // a part with plane wings is looked at from further off, to get them in
  const span = c => Math.max(0, ...(c.parts || []).map(p => p.k === 'aero' ? .55 * p.t : p.k === 'tail' ? .3 * p.s[1] : 0));
  const far = (pid, c) => !MAKE[pid].weapon ? Math.max(MAKE[pid].dist, span(c) * 3.1) : F.isTube(c.base) ? F.clamp(c.base.h * 4.4, .85, 2.6) : F.isSlab(c.base) ? 1.5 : 1;
  // what an old, listed shape opens as in the creator
  const opensAs = (pid, shape, style) => MAKE[pid].weapon ? shape === 'none' && pid === 'dgun' ? 'blaster' : shape === 'none' && pid === 'w-left' ? 'plainshield' : OLD_ARMS[shape] || 'plain' : pid === 'helmet' ? F.FROM_OLD[shape] || 'blank' : OLD_BUDDY[shape] || BY_STYLE[style] || 'blank';
  // a weapon's place in the body's own space (x his left, y up, z ahead),
  // from its own; and where each hand holds it
  const ahead = (c, v) => F.isTube(c.base) ? [-v[0], v[2], v[1]] : v;
  const HOLD = { right: [-.34, 1.12, .4], left: [.34, 1.12, .4], mount: [-.24, 1.6, .05], dgun: [0, .6, .1] };
  return Object.assign(MAKE, { IDS, opensAs, ahead, HOLD, lie, far, ids: pid => MAKE[pid].ids || IDS, BY_STYLE, has: pid => !!MAKE[pid]?.pos });
})();
if (typeof module === 'object') module.exports = MAKE;
