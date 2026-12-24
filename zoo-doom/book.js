// Zoo Doom: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). The first book (6 Dec) was
// twelve scenes of what happens (a path appears, a zebra cheers up) with no
// tool panel and nothing pressed, so it didn't say what to press; the kid
// testers still asked how to make money, how to feed the animals, and found
// the STAFF building only by accident. Each page now is a small copy of the
// zoo screen: the map drawn with game.js's own drawing code (`onBook` points
// cx at the book's canvas), the tool panel on the right where it sits in the
// game, the cards as they look, and the kit's hand tapping them, then what
// happens.
//
// Drawn in 200 x 120 at twice the size. The map is the game's 16 px tiles at
// 1 to 1, shifted up half a tile so the road sits along the bottom edge.
// Everything a page shows is worked out from k (seconds into the loop), so a
// frame drawn by itself is the same as one drawn while it plays.
const ZDBOOK = (() => {
  const INK = '#1f2a18', PANEL = '#fffbea', LINE = '#6b8f3a', SHADOW = '#1d3013', GOLD = '#f2c230', ACC = '#b8441f', SOFT = '#4c5a3e';
  const PARK = [104, 118];
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  const in_ = (k, a, b) => k >= a && k < b;
  // a tap: down, then up a moment later at the same spot
  const tap = (s, x, y) => [[s, x, y, 1], [s + .22, x, y, 0]];
  // the centre of map tile (x, y) on the page
  const tc = (x, y) => [x * T + 8, y * T];
  // the hand is pressing inside this box
  const hot = (h, x, y, w, hh) => !!(h && h.down && h.x >= x && h.x <= x + w && h.y >= y && h.y <= y + hh);

  // ---- words, in the page's own small sizes
  function say(g, s, x, y, o = {}) {
    const size = o.size || 5;
    g.font = `${o.weight || 700} ${size}px ${o.pixel ? '"Press Start 2P", monospace' : 'Lexend, Verdana, sans-serif'}`;
    g.fillStyle = o.c || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'middle';
    if (o.max && g.measureText(s).width > o.max) { const k = o.max / g.measureText(s).width; g.font = `${o.weight || 700} ${size * k}px ${o.pixel ? '"Press Start 2P", monospace' : 'Lexend, Verdana, sans-serif'}`; }
    g.fillText(s, x, y);
  }
  function wrap(g, s, x, y, w, o = {}) {
    const size = o.size || 4.5, lh = size * 1.3;
    g.font = `${o.weight || 400} ${size}px Lexend, Verdana, sans-serif`;
    let line = '', n = 0;
    for (const word of s.split(' ')) {
      const tr = line ? line + ' ' + word : word;
      if (g.measureText(tr).width > w && line) { say(g, line, x, y + n++ * lh, { ...o, size }); line = word; } else line = tr;
    }
    if (line) say(g, line, x, y + n * lh, { ...o, size });
  }
  // a sprite fitted into a size x size square, its middle at (x, y)
  function icon(g, key, x, y, size, colors) {
    const s = spr(key, { colors: colors || C }), q = Math.min(size / s.width, size / s.height);
    g.drawImage(s, Math.round(x - s.width * q / 2), Math.round(y - s.height * q / 2), Math.round(s.width * q), Math.round(s.height * q));
  }
  // a box in the zoo's button look: cream with a green edge and a dark
  // shadow; on is picked (gold), go is the red button, down is pressed in
  function box(g, x, y, w, h, o = {}) {
    const d = o.down ? 1 : 0;
    if (!d && !o.flat) { g.fillStyle = SHADOW; g.fillRect(x + 1.5, y + 1.5, w, h); }
    g.fillStyle = o.go ? ACC : o.on ? GOLD : o.fill || PANEL; g.fillRect(x + d, y + d, w, h);
    g.strokeStyle = o.go ? ACC : o.on ? INK : o.edge || LINE; g.lineWidth = 1;
    if (o.dash) g.setLineDash([2, 1.5]);
    g.strokeRect(x + d + .5, y + d + .5, w - 1, h - 1); g.setLineDash([]);
    return d;
  }
  function btn(g, word, x, y, w, h, o = {}) {
    const d = box(g, x, y, w, h, o);
    say(g, word, x + w / 2 + d, y + h / 2 + d + .3, { pixel: true, size: 3.4, c: o.go ? '#fff' : INK, align: 'center', max: w - 4 });
  }

  // a level star, gold, as the staff room shows them
  function star(g, x, y, r = 2.6) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fillStyle = GOLD; g.fill(); g.strokeStyle = '#7a5a10'; g.lineWidth = .6; g.stroke();
  }
  // the little yellow puff a tap that fills a bowl gives (the game's burst)
  function puff(g, x, y, q) { if (q < 0 || q > 1) return; g.fillStyle = '#f2c230'; for (let i = 0; i < 6; i++) { const a = i * 1.05; g.fillRect(Math.round(x + Math.cos(a) * q * 9), Math.round(y + Math.sin(a) * q * 6 - q * 4), 2, 2); } }

  // ---- the map
  // o: paths [[x, y]], sale: the first column of land for sale, ox: how far
  // it's scrolled, z: zoom, staff: draw the STAFF building
  const GATE_AT = [[2, 6], [3, 6]], ROAD_Y = 7;
  const START = [[3, 5], [3, 4], [3, 3], [3, 2], [3, 1]];
  function map(g, now, o, fn) {
    g.save();
    if (o.z && o.z !== 1) { g.translate(70, 60); g.scale(o.z, o.z); g.translate(-70, -60); }
    g.translate(-(o.ox || 0), -8);
    const set = new Set([...GATE_AT, ...(o.paths || [])].map(p => p + '')), isP = (x, y) => set.has([x, y] + '');
    for (let y = 0; y <= ROAD_Y; y++) for (let x = -2; x < 16; x++) {
      const X = x * T, Y = y * T;
      if (y === ROAD_Y) { g.drawImage(roadTile, X, Y); if (x & 1) { g.fillStyle = '#e8e0b0'; g.fillRect(X + 2, Y + 8, 10, 2); } continue; }
      g.drawImage(grass(((x * 7 + y * 3) % 2 + 2) % 2), X, Y);
      if (isP(x, y)) {
        g.drawImage(pathTile, X, Y); g.fillStyle = '#b39058';
        if (!isP(x, y - 1)) g.fillRect(X, Y, T, 2);
        if (!isP(x, y + 1) && y + 1 !== ROAD_Y) g.fillRect(X, Y + T - 2, T, 2);
        if (!isP(x - 1, y)) g.fillRect(X, Y, 2, T);
        if (!isP(x + 1, y)) g.fillRect(X + T - 2, Y, 2, T);
      }
    }
    // land for sale: darker, long grass, a tree and the sign, as paintGround draws it
    if (o.sale != null && o.sale < 16) {
      const X0 = o.sale * T, w = 16 * T - X0;
      g.fillStyle = 'rgba(20,40,10,.32)'; g.fillRect(X0, 0, w, ROAD_Y * T - 4);
      g.fillStyle = '#2f6b22'; g.fillRect(X0, 0, 2, ROAD_Y * T - 4);
      g.drawImage(spr('tree'), X0 + 30, 22); g.drawImage(spr('tree'), X0 + 6, 70);
      saleSign(g, X0 + 2, 38, '$' + 150);
    }
    // the fence along the road, open at the gate
    for (let x = -2; x < 16; x++) {
      if (x === 2 || x === 3) continue;
      const Y = ROAD_Y * T - 4;
      g.fillStyle = '#7a4a22'; g.fillRect(x * T, Y, T, 2); g.fillRect(x * T, Y + 3, T, 1);
      g.fillStyle = '#4e2d14'; g.fillRect(x * T + 2, Y - 2, 2, 6); g.fillRect(x * T + 10, Y - 2, 2, 6);
    }
    if (o.staff) drawBack(now, 5 * T, 5 * T);
    fn && fn();
    drawGate(2 * T, 6 * T);
    g.restore();
  }
  // an exhibit, made up for the page
  let uid = 9000;
  const pen = (kind, x, y, size = 3, more = {}) => ({ id: ++uid, kind, x, y, size, food: {}, extras: {}, sign: null, dirt: 0, ...more });
  const PENS = {};
  const penOf = (key, ...a) => PENS[key] || (PENS[key] = pen(...a));
  // an animal in it, wandering a little, with what it misses in a bubble
  function beast(o, sp, now, think, dx = 0) {
    const P = o.size * T, w = Math.sin(now / 900 + dx), s = spr(sp, { flip: w < 0 });
    const X = Math.round(o.x * T + P / 2 + dx + w * Math.min(8, P / 6)), Y = Math.round(o.y * T + P * .72);
    cx.drawImage(s, X - (s.width >> 1), Y - s.height);
    if (think) drawThought(X, Y - s.height - 2, think);
  }
  function exhibit(o, now, animals = [], think) {
    drawExhibit(o, now);
    animals.forEach((sp, i) => beast(o, sp, now, Array.isArray(think) ? think[i] : i === 0 ? think : null, i * 9 - (animals.length - 1) * 4.5));
    drawExhibitTop(o, now);
  }

  // ---- the tool panel, where the game has it: the six groups in two
  // columns down the right, the open group's kinds under a dashed line, and
  // Open the gates at the foot
  const GROUPS6 = [['path', 'pathIcon', 'tools.path'], ['exhibits', 'zebra', 'groups.exhibits'], ['stands', 'ice', 'groups.stands'], ['decor', 'flowers', 'groups.decor'], ['move', 'move', 'tools.move'], ['doze', 'doze', 'tools.doze']];
  const toolR = i => [140 + (i % 2) * 29, 3 + (i >> 1) * 22, 27, 20];
  const toolC = id => { const [x, y, w, h] = toolR(GROUPS6.findIndex(g => g[0] === id)); return [x + w / 2, y + h / 2]; };
  const sizeR = n => [140 + (n - 2) * 19, 71, 17, 12];
  const sizeC = n => { const [x, y, w, h] = sizeR(n); return [x + w / 2, y + h / 2]; };
  const kindR = (j, sizes) => [140 + (j % 2) * 29, (sizes ? 86 : 71) + (j >> 1) * 18, 27, 16];
  const kindC = (j, sizes) => { const [x, y, w, h] = kindR(j, sizes); return [x + w / 2, y + h / 2]; };
  const ACT = [140, 106, 56, 12], actC = [168, 112];
  const KINDS_OF = { exhibits: ['savanna', 'pool'], stands: ['snack', 'gift', 'drink', 'loo'] };
  function toolBtn(g, key, word, [x, y, w, h], o, colors) {
    const d = box(g, x, y, w, h, o);
    icon(g, key, x + w / 2 + d, y + (h - 6) / 2 + d, h - 8, colors);
    say(g, word, x + w / 2 + d, y + h - 3.5 + d, { size: 3.8, align: 'center', max: w - 2 });
  }
  // o: on (the group or tool picked), open (the group whose kinds show),
  // kind (the kind picked), size (2, 3 or 4), act ('open', 'close' or none)
  function panel(g, h, o = {}) {
    GROUPS6.forEach(([id, ic, word], i) => { const r = toolR(i); toolBtn(g, ic, t(word), r, { on: o.on === id, down: hot(h, ...r) }); });
    const kinds = KINDS_OF[o.open];
    if (kinds) {
      g.strokeStyle = LINE; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(140, 68.5); g.lineTo(196, 68.5); g.stroke(); g.setLineDash([]);
      const sizes = o.open === 'exhibits';
      if (sizes) [2, 3, 4].forEach(n => { const r = sizeR(n), d = box(g, ...r, { on: (o.size || 3) === n, down: hot(h, ...r) }); say(g, t('sizes.' + n), r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d, { size: 3.6, align: 'center', max: r[2] - 2 }); });
      kinds.forEach((k, j) => { const r = kindR(j, sizes); toolBtn(g, ICON[k], t('tools.' + k), r, { on: o.kind === k, down: hot(h, ...r) }); });
    }
    if (o.act) btn(g, t(o.act === 'open' ? 'open' : 'closeEarly'), ...ACT, { go: o.act === 'open', down: hot(h, ...ACT) });
  }
  // the zoom buttons, bottom left as on a wide screen
  const ZIN = [4, 80, 15, 15], ZOUT = [4, 98, 15, 15];
  function zoomBtns(g, h) { for (const [r, s] of [[ZIN, '+'], [ZOUT, '−']]) { const d = box(g, ...r, { down: hot(h, ...r) }); say(g, s, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .3, { size: 8, align: 'center' }); } }

  // ---- a card over the screen
  const CARDR = [12, 5, 176, 110];
  function card(g, title) {
    g.fillStyle = 'rgba(14,24,8,.6)'; g.fillRect(0, 0, 200, 120);
    const [x, y, w, h] = CARDR;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 3, y + 3, w, h);
    g.fillStyle = PANEL; g.fillRect(x, y, w, h); g.strokeStyle = '#1b1410'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    say(g, title, x + 7, y + 9, { pixel: true, size: 4.6, max: w - 14 });
  }
  const h3 = (g, s, x, y) => say(g, s, x, y, { size: 4.6 });
  // a picture button on a card (an animal, a food); on: picked, with a tick
  function pick(g, key, word, cost, [x, y, w, h], o = {}) {
    const d = box(g, x, y, w, h, { fill: '#fff', edge: LINE, on: false, flat: true, down: o.down, ...(o.on ? { fill: '#fff3c4', edge: INK } : {}) });
    icon(g, key, x + w / 2 + d, y + 9 + d, 12, o.colors);
    say(g, word, x + w / 2 + d, y + 19 + d, { size: 3.8, align: 'center', max: w - 3 });
    if (cost) say(g, cost, x + w / 2 + d, y + 24 + d, { pixel: true, size: 2.6, c: SOFT, align: 'center', max: w - 3 });
    if (o.on) say(g, '✓', x + w - 4 + d, y + 4 + d, { size: 5, align: 'center' });
  }
  const pickR = i => [22 + i * 40, 30, 34, 28];
  const pickC = i => { const [x, y, w, h] = pickR(i); return [x + w / 2, y + h / 2]; };
  const CLOSE = [146, 100, 34, 11], closeC = [163, 105.5];
  const closeBtn = (g, h, word = t('close')) => btn(g, word, ...CLOSE, { go: true, down: hot(h, ...CLOSE) });

  // the fire at the snack stand, a mishap card with its fixes; the red one
  // leans into it. Make your own fix sits under them.
  const FIX = i => [20, 34 + i * 18, 160, 15], OWN = [20, 92, 70, 11];
  function pyroCard(g, h) {
    card(g, t('pyro.title', { k: t('kinds.snack') }));
    say(g, STR.pyro.text[0].replace('{n}', 'Gus').replace('{k}', t('kinds.snack').toLowerCase()), 20, 24, { size: 4, weight: 400, max: 160 });
    [['hose', 'hoseWhy', 'bucket'], ['truck', 'truckWhy', 'crate'], ['camp', null, 'popcorn']].forEach(([w, why, ic], i) => {
      const r = FIX(i), go = i === 2, d = box(g, ...r, { go, down: hot(h, ...r) });
      icon(g, ic, r[0] + 9 + d, r[1] + 7.5 + d, 10);
      say(g, t('pyro.' + w), r[0] + 18 + d, r[1] + 5 + d, { size: 4.4, c: go ? '#fff' : INK });
      say(g, why ? t('pyro.' + why) : t('pyro.campWhy.snack'), r[0] + 18 + d, r[1] + 10.5 + d, { size: 3.4, weight: 400, c: go ? '#fff' : SOFT, max: 138 });
    });
    btn(g, t('own.btn'), ...OWN, { down: hot(h, ...OWN) });
  }

  // ---- the pages, in the order a player meets things
  const PAGES = [
    // Path: pick it, then drag up from the gate; each tile appears as the finger reaches it
    (() => {
      const TIMES = [1.7, 2.15, 2.6, 3.05, 3.5], P = toolC('path');
      return { key: 'paths', loop: 6.5,
        way: [[0, ...PARK], [.7, ...P], ...tap(.8, ...P), [1.6, ...tc(3, 5)], ...START.map((p, i) => [TIMES[i], ...tc(...p), 1]), [3.7, ...tc(3, 1), 0], [4.4, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const paths = START.filter((_, i) => k >= TIMES[i]);
          map(g, now, { paths }, () => { if (k > 4.4) drawPerson(3, lerp(6, 2, (k - 4.4) / 1.8), PALS[2], 1); });
          panel(g, h, { on: in_(k, 1, 4.4) ? 'path' : null, act: 'open' });
        } };
    })(),
    // Exhibits: the group, a size, a kind, then a tap by the path; a ghost first
    (() => {
      const E = toolC('exhibits'), B = sizeC(4), K = kindC(0, true), M = tc(5, 2);
      return { key: 'exhibits', loop: 7,
        way: [[0, ...PARK], [.7, ...E], ...tap(.8, ...E), [1.7, ...B], ...tap(1.8, ...B), [2.7, ...K], ...tap(2.8, ...K), [3.7, ...M], ...tap(3.9, ...M), [4.7, ...PARK], [7, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('big', 'savanna', 4, 1, 4);
          map(g, now, { paths: START }, () => {
            if (k >= 3.9) { drawExhibit(o, now); drawExhibitTop(o, now); }
            else if (k > 3) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(4 * T, T, 4 * T, 4 * T); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(4 * T + .5, T + .5, 4 * T - 1, 4 * T - 1); }
          });
          const open = in_(k, 1, 4.6);
          panel(g, h, { on: open ? 'exhibits' : null, open: open ? 'exhibits' : null, size: k >= 1.8 ? 4 : 3, kind: k >= 2.8 ? 'savanna' : null, act: 'open' });
        } };
    })(),
    // Order an animal: tap the exhibit, tap the zebra, Close; the truck brings it
    (() => {
      const M = tc(5, 2), Z = pickC(1);
      return { key: 'order', loop: 7,
        way: [[0, ...PARK], [.7, ...M], ...tap(.8, ...M), [1.8, ...Z], ...tap(2, ...Z), [2.9, ...closeC], ...tap(3.1, ...closeC), [3.8, ...PARK], [7, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('sav', 'savanna', 4, 1, 3), here = k > 5.4, coming = k >= 2 && !here;
          map(g, now, { paths: START }, () => {
            exhibit(o, now, here ? ['zebra'] : []);
            if (coming && k < 4.2) { const c = spr('crate'); g.drawImage(c, 6 * T - 4, 2 * T - 4); RDG.text(g, '1', 6 * T - 1, 2 * T + 7, '#fff'); }
            if (k > 4) drawTruck(Math.round(lerp(-30, 52, (k - 4) / 1.4)), ROAD_Y * T + 1);
          });
          panel(g, h, { act: 'open' });
          if (in_(k, 1, 3.3)) {
            card(g, t('kinds.savanna')); h3(g, t('order'), 20, 25);
            ['lion', 'zebra', 'giraffe', 'elephant'].forEach((sp, i) => pick(g, sp, ANIMALS[sp].s, t('costEach', { c: ANIMALS[sp].cost }), pickR(i), { on: sp === 'zebra' && k >= 2, down: hot(h, ...pickR(i)) }));
            if (k >= 2) { say(g, t('onTruck'), 20, 68, { size: 4, weight: 400 }); icon(g, 'zebra', 28, 80, 12); }
            closeBtn(g, h);
          }
        } };
    })(),
    // Feeding: the zebra thinks of hay; tap the exhibit, tap the hay, Close
    (() => {
      const M = tc(5, 2), F = pickC(1);
      return { key: 'feed', loop: 6.5,
        way: [[0, ...PARK], [.7, ...M], ...tap(.8, ...M), [1.8, ...F], ...tap(2, ...F), [2.9, ...closeC], ...tap(3.1, ...closeC), [3.8, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const fed = k >= 2, o = penOf('fed', 'savanna', 4, 1, 3);
          o.food = fed && k > 3.3 ? { plants: true } : {};
          map(g, now, { paths: START }, () => {
            exhibit(o, now, ['zebra'], k < 3.3 ? 'plants' : null);
            if (in_(k, 3.4, 4.8)) bubble(6 * T + 8, 4 * T - 4 - Math.min(1, k - 3.4) * 4, '$2', 'meh');
          });
          panel(g, h, { act: 'open' });
          if (in_(k, 1, 3.3)) {
            card(g, t('kinds.savanna')); h3(g, t('food'), 20, 25);
            ['meat', 'plants', 'fish', 'seeds'].forEach((f, i) => pick(g, f, t('foods.' + f), t('foodCost', { c: TUNE.food }), pickR(i), { on: f === 'plants' && fed, down: hot(h, ...pickR(i)) }));
            closeBtn(g, h);
          }
        } };
    })(),
    // Design it: Design it on the card, then Water, then paint by the
    // zebra; Done, and the zebra (who likes water) says wow
    (() => {
      const M = tc(5, 2), DB = [20, 70, 40, 11], DC = [40, 75.5], WS = [86, 31], CELLS = [21, 22, 27, 28], P0 = [66, 46];
      const cellC = i => [P0[0] + (i % 6) * 8 + 4, P0[1] + Math.floor(i / 6) * 8 + 4];
      const TIMES = [3, 3.35, 3.7, 4.05];
      return { key: 'design', loop: 7.5,
        way: [[0, ...PARK], [.6, ...M], ...tap(.7, ...M), [1.5, ...DC], ...tap(1.6, ...DC), [2.3, ...WS], ...tap(2.4, ...WS), [2.9, ...cellC(CELLS[0])], ...CELLS.map((c, i) => [TIMES[i], ...cellC(c), 1]), [4.25, ...cellC(CELLS[3]), 0], [4.8, ...closeC], ...tap(5, ...closeC), [5.6, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('des', 'savanna', 4, 1, 3, { food: { plants: true } }), cells = '.'.repeat(36).split('');
          CELLS.forEach((c, i) => { if (k >= TIMES[i]) cells[c] = 'w'; }); o.paint = cells.join('');
          const happy = k >= 4.05;
          map(g, now, { paths: START }, () => {
            exhibit(o, now, ['zebra'], happy ? null : 'water');
            if (k > 5.3) drawPerson(3, 2, PALS[2], 1, 'WOW', 'wow');
          });
          panel(g, h, { act: 'open' });
          if (in_(k, .9, 1.8)) {
            card(g, t('kinds.savanna')); h3(g, t('inHere'), 20, 25); pick(g, 'zebra', ANIMALS.zebra.s, t('moods.2'), pickR(0));
            h3(g, t('stuff'), 20, 65); btn(g, t('design.btn'), ...DB, { down: hot(h, ...DB) }); closeBtn(g, h);
          } else if (in_(k, 1.8, 5.2)) {
            card(g, t('design.title', { k: t('kinds.savanna') }));
            ['g', 's', 'w', 'r', 't'].forEach((ch, i) => {
              const r = [20 + i * 26, 22, 23, 19], on = ch === 'w' && k >= 2.4, d = box(g, ...r, { fill: on ? '#fff3c4' : '#fff', edge: on ? INK : LINE, flat: true, down: hot(h, ...r) });
              drawSquare(g, ch, r[0] + 7.5 + d, r[1] + 2 + d, now); say(g, t('design.paints.' + ch), r[0] + r[2] / 2 + d, r[1] + 15 + d, { size: 3.6, align: 'center', max: r[2] - 2 });
            });
            g.fillStyle = '#1b1410'; g.fillRect(P0[0] - 2, P0[1] - 2, 52, 52);
            drawExhibit(o, now, g, ...P0); const s = spr('zebra'); g.drawImage(s, P0[0] + 12, P0[1] + 36 - s.height);
            closeBtn(g, h, t('design.done'));
          }
        } };
    })(),
    // Open the gates: visitors come in and pay; Close early ends the day
    (() => {
      return { key: 'gates', loop: 7.5,
        way: [[0, ...PARK], [.7, ...actC], ...tap(.8, ...actC), [1.5, ...PARK], [5, ...PARK], [5.5, ...actC], ...tap(5.6, ...actC), [6.2, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('gate', 'savanna', 4, 1, 3, { food: { plants: true }, extras: { water: true } }), open = in_(k, .8, 5.6);
          map(g, now, { paths: START }, () => {
            exhibit(o, now, ['zebra', 'zebra']);
            // each visitor walks along the road, in at the gate, pays $4, then up the path
            if (open) for (const [s, pal] of [[1.1, 4], [2.6, 6]]) {
              const q = k - s; if (q < 0) continue;
              const x = q < 1.2 ? lerp(-1, 3, q / 1.2) : 3, y = q < 1.2 ? 6.6 : lerp(6, 2.4, (q - 1.2) / 1.6);
              drawPerson(x, y, PALS[pal], 1, q > 2.6 ? 'WOW' : null, 'wow');
              if (in_(q, 1.2, 2.2)) bubble(3 * T + 8, 5 * T - (q - 1.2) * 4, '$4', 'wow');
            }
          });
          panel(g, h, { act: open ? 'close' : 'open' });
          if (k >= 5.8) { card(g, t('dayOver', { d: 1 })); say(g, t('visitors', { n: 2 }), 20, 26, { size: 5, weight: 400 }); say(g, t('made', { t: 8, s: 0, g: 0 }), 20, 36, { size: 5, weight: 400 }); btn(g, t('nextMorning'), 120, 100, 60, 11, { go: true }); }
        } };
    })(),
    // Food bowls: during the day the bowl runs down and the zebra thinks of
    // hay; a tap on the exhibit fills it, then next time a keeper does
    (() => {
      const M = tc(5.5, 1.5), TAPK = 2.4;   // high in the pen, so the hand leaves the bowl in view
      const level = k => k < TAPK ? Math.max(0, 100 - k * 55) : k < 6 ? Math.max(0, 100 - (k - TAPK) * 45) : 100;
      return { key: 'bowls', loop: 8.5,
        way: [[0, ...PARK], [1.9, ...M], ...tap(TAPK, ...M), [3, ...PARK], [8.5, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('bowl', 'savanna', 4, 1, 3, { food: { plants: true }, extras: { water: true } });
          o.bowl = level(k); const hungry = o.bowl <= 0;
          map(g, now, { paths: START, staff: true }, () => {
            exhibit(o, now, ['zebra', 'zebra'], hungry ? 'plants' : null);
            puff(g, M[0], M[1] + 8, (k - TAPK) / .5);
            if (k > 4.2) { const q = k - 4.2, x = q < .8 ? lerp(5.5, 3, q / .8) : 3, y = q < .8 ? 6 : lerp(6, 2.4, (q - .8) / 1); drawPerson(x, y, KEEPER, 1, in_(k, 6, 7.4) ? t('crew.say.feed') : null, 'wow'); }
          });
          panel(g, h, { act: 'close' });
        } };
    })(),
    // A stand: tap it, Hire, then + on a price; a visitor buys
    (() => {
      const S1 = tc(1.5, 2.5), HIRE = [104, 100, 76, 11], HC = [142, 105.5], PLUS = [134, 33, 9, 9], PC = [138.5, 37.5];
      return { key: 'stand', loop: 7.5,
        way: [[0, ...PARK], [.6, ...S1], ...tap(.7, ...S1), [1.5, ...HC], ...tap(1.7, ...HC), [2.5, ...PC], ...tap(2.7, ...PC), [3.7, ...closeC], ...tap(4.1, ...closeC), [4.8, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          const hired = k >= 1.7, price = k >= 2.7 ? 4 : 3;
          map(g, now, { paths: START }, () => {
            drawStand({ x: 1, y: 2, kind: 'snack', staff: hired && k > 4.3 }, now);
            if (k > 4.6) { const x = lerp(3.4, 3, (k - 4.6) / .6); drawPerson(x, 3, PALS[3], -1); if (k > 5.4) { g.drawImage(spr('popcorn'), 3 * T + 4, 3 * T - 6); bubble(3 * T + 8, 3 * T - 8, '$4', 'wow'); } }
          });
          panel(g, h, { act: 'open' });
          if (in_(k, .9, 4.3)) {
            card(g, t('kinds.snack'));
            wrap(g, hired ? t('runBy', { n: 'Gus' }) : t('applicant', { n: 'Gus', line: STR.quirks.juggler.line }), 20, 22, 160, { size: 4 });
            h3(g, t('shelf.title'), 20, 30);
            ITEMS.snack.slice(0, 2).forEach((it, i) => {
              const y = 34 + i * 16, p = i ? it.fair : price;
              g.fillStyle = '#eef3d8'; g.fillRect(20, y, 12, 12); icon(g, it.id, 26, y + 6, 10);
              say(g, t('shelf.items.' + it.id) + ' · ' + t('shelf.stock', { n: 10 }), 36, y + 3.5, { size: 4 });
              say(g, t('shelf.fair', { p: it.fair }), 36, y + 9, { size: 3.4, weight: 400, c: SOFT });
              const minus = [104, y - 1 + 0, 9, 9], plus = [134, y - 1, 9, 9];
              btn(g, '−', ...minus, { flat: true }); btn(g, '+', ...plus, { flat: true, down: hot(h, ...plus) });
              say(g, t('shelf.price', { p }), 124, y + 3.5, { size: 3.8, align: 'center' });
              btn(g, t('shelf.order', { n: TUNE.box, c: it.buy * TUNE.box }), 146, y - 1, 34, 9, { flat: true });
            });
            if (hired) closeBtn(g, h); else { btn(g, t('someoneElse'), 48, 100, 52, 11); btn(g, t('hire', { n: 'Gus', c: TUNE.wage }), ...HIRE, { go: true, down: hot(h, ...HIRE) }); }
          }
        } };
    })(),
    // Restrooms: a code brown first, then Stands, Restrooms, a tap on the map
    (() => {
      const ST = toolC('stands'), L = kindC(3, false), M = tc(1, 3);
      return { key: 'loo', loop: 8,
        way: [[0, ...PARK], [2.2, ...PARK], [2.6, ...ST], ...tap(2.7, ...ST), [3.4, ...L], ...tap(3.5, ...L), [4.2, ...M], ...tap(4.4, ...M), [5, ...PARK], [8, ...PARK]],
        draw(g, k, now, h) {
          const built = k >= 4.4;
          map(g, now, { paths: START }, () => {
            if (built) drawLoo({ x: 1, y: 3, kind: 'loo', dirt: 0 }, now);
            else if (k > 3.9) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(T, 3 * T, 2 * T, 2 * T); g.strokeStyle = '#fff'; g.strokeRect(T + .5, 3 * T + .5, 2 * T - 1, 2 * T - 1); }
            // no restroom: the dance, then too late
            if (k >= 1.2) { const s = spr('poop'); g.drawImage(s, 3 * T + 4, 3 * T + 5); }
            if (k < 1.2) drawPerson(3, 3, PALS[3], Math.sin(now / 120) > 0 ? 1 : -1, '!!', 'grumble');
            else if (k < 2.6) drawPerson(3, lerp(3, 1, (k - 1.2) / 1.4), PALS[3], 1, 'CODE BROWN', 'grumble');
            // with one, the next visitor goes in and comes out happy
            if (k > 5) { const q = k - 5; if (q < 1.2 || q > 2.2) drawPerson(q < 1.2 ? 3 : 2.6, q < 1.2 ? lerp(5.6, 3.6, q / 1.2) : 3.6, PALS[6], -1, q < 1.2 ? '!!' : 'AHH', q < 1.2 ? 'grumble' : 'meh'); }
          });
          const open = in_(k, 2.7, 4.9);
          panel(g, h, { on: open ? 'stands' : null, open: open ? 'stands' : null, kind: k >= 3.5 ? 'loo' : 'snack', act: 'open' });
        } };
    })(),
    // Staff: tap STAFF, Hire a zookeeper; the keeper walks out and scrubs
    (() => {
      const SB = [96, 88], HIRE = [100, 51, 80, 10], HC = [140, 56];
      return { key: 'staff', loop: 8,
        way: [[0, ...PARK], [.7, ...SB], ...tap(.8, ...SB), [1.7, ...HC], ...tap(1.9, ...HC), [2.7, ...closeC], ...tap(2.9, ...closeC), [3.5, ...PARK], [8, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('dirty', 'savanna', 4, 1, 3, { food: { plants: true }, extras: { water: true } }), hired = k >= 1.9;
          o.dirt = k < 5 ? 75 : Math.max(0, 75 - (k - 5) * 40);
          map(g, now, { paths: START, staff: true }, () => {
            exhibit(o, now, ['zebra'], o.dirt >= TUNE.dirty ? 'poop' : null);
            if (k > 3.1) { const q = k - 3.1, x = q < .8 ? lerp(5.5, 3, q / .8) : 3, y = q < .8 ? 6 : lerp(6, 2.4, (q - .8) / 1.1); drawPerson(x, y, KEEPER, 1, k > 5 && o.dirt > 0 ? t('crew.say.clean') : null, 'meh'); }
          });
          panel(g, h, { act: 'open' });
          if (in_(k, 1, 3.1)) {
            card(g, t('crew.title'));
            // someone who's worked a while: level 3, three stars
            const row = (y, pal, words, n) => { g.fillStyle = '#eef3d8'; g.fillRect(20, y, 12, 12); icon(g, 'person', 26, y + 6, 10, pal); say(g, words, 36, y + 6, { size: 4.2 }); g.font = '700 4.2px Lexend, Verdana, sans-serif'; const w = g.measureText(words).width; for (let i = 0; i < n; i++) star(g, 40 + w + i * 6, y + 6); };
            row(19, JANITOR, 'Otis, ' + t('crew.jobs.janitor') + ' · ' + t('crew.level', { n: lvl({ days: 7 }) }), lvl({ days: 7 }));
            for (const [i, job, pal] of [[0, 'keeper', KEEPER], [1, 'vet', VET]]) {
              const y = 36 + i * 32;
              g.fillStyle = '#eef3d8'; g.fillRect(20, y, 12, 12); icon(g, 'person', 26, y + 6, 10, pal);
              h3(g, t('crew.jobs.' + job), 36, y + 3); wrap(g, t('crew.jobWhat.' + job), 36, y + 9, 140, { size: 3.6 });
              if (i === 0 && hired) row(y + 15, KEEPER, 'Mabel, ' + t('crew.jobs.keeper') + ' · ' + t('crew.level', { n: 1 }), 1);
              else { const r = i ? [100, y + 15, 80, 10] : HIRE; btn(g, t('crew.other'), 50, r[1], 46, 10); btn(g, t('crew.hire', { n: i ? 'Ida' : 'Mabel', c: crewWage({ job }) }), ...r, { go: true, down: hot(h, ...r) }); }
            }
            closeBtn(g, h);
          }
        } };
    })(),
    // The vet: the zebra thinks a red cross; Medicine on its card cures it.
    // Then the giraffe catches one and the vet walks over.
    (() => {
      const M = tc(5, 2), MED = [20, 70, 46, 11], MC = [43, 75.5];
      return { key: 'vet', loop: 9,
        way: [[0, ...PARK], [.7, ...M], ...tap(.8, ...M), [1.7, ...MC], ...tap(1.9, ...MC), [2.6, ...PARK], [9, ...PARK]],
        draw(g, k, now, h) {
          const o = penOf('vet', 'savanna', 4, 1, 3, { food: { plants: true }, extras: { water: true, tree: true } });
          const zebraSick = k < 2, giraffeSick = in_(k, 4, 7.2);
          map(g, now, { paths: START, staff: true }, () => {
            exhibit(o, now, ['zebra', 'giraffe'], [zebraSick ? 'sick' : null, giraffeSick ? 'sick' : null]);
            if (in_(k, 2.2, 3.6)) bubble(5 * T + 8, 2 * T - 2, t('ill.better').toUpperCase(), 'wow');
            if (k > 4.6) { const q = k - 4.6, x = q < .8 ? lerp(5.5, 3, q / .8) : 3, y = q < .8 ? 6 : lerp(6, 2.4, (q - .8) / 1); drawPerson(x, y, VET, 1, in_(k, 6.3, 7.2) ? t('crew.say.heal') : null, 'meh'); }
          });
          panel(g, h, { act: 'close' });
          if (in_(k, 1, 2.1)) {
            card(g, t('kinds.savanna')); h3(g, t('inHere'), 20, 25);
            pick(g, 'zebra', ANIMALS.zebra.s, t('moods.1'), pickR(0)); pick(g, 'giraffe', ANIMALS.giraffe.s, t('moods.3'), pickR(1));
            say(g, t('ill.one'), 20, 64, { size: 4.4, c: ACC });
            btn(g, t('ill.medicine', { c: TUNE.medicine }), ...MED, { down: hot(h, ...MED) }); closeBtn(g, h);
          }
        } };
    })(),
    // A mishap: the card comes up by itself; the red fix turns the fire into a campfire stand
    (() => {
      const RED = [100, 75.5];
      return { key: 'oops', loop: 7.5,
        way: [[0, ...PARK], [1.6, ...PARK], [2.3, ...RED], ...tap(2.5, ...RED), [3.2, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          const fixed = k >= 2.6;
          map(g, now, { paths: START }, () => {
            drawStand({ x: 1, y: 2, kind: 'snack', staff: true, fire: fixed ? 0 : 2, campfire: fixed }, now);
            drawPerson(3, 3, PALS[5], -1, k < .9 ? 'EEK' : fixed && k > 3 ? 'HA' : null, k < .9 ? 'grumble' : 'laugh');
            if (fixed && k > 3.6) drawPerson(3, lerp(6, 4.2, (k - 3.6) / 1.2), PALS[1], -1, k > 5 ? 'HA' : null, 'laugh');
          });
          panel(g, h, { act: 'close' });
          if (in_(k, .9, 2.6)) pyroCard(g, h);
        } };
    })(),
    // Make your own fix: who, with what, Do it
    (() => {
      const OC = [55, 97.5];
      const whoR = i => [20 + i * 40, 30, 34, 24], whatR = i => [20 + i * 40, 62, 34, 24], c = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
      const GO = [146, 100, 34, 11], GC = [163, 105.5];
      return { key: 'own', loop: 8,
        way: [[0, ...PARK], [.5, ...OC], ...tap(.6, ...OC), [1.5, ...c(whoR(2))], ...tap(1.7, ...c(whoR(2))), [2.5, ...c(whatR(1))], ...tap(2.7, ...c(whatR(1))), [3.9, ...GC], ...tap(4.1, ...GC), [4.8, ...PARK], [8, ...PARK]],
        draw(g, k, now, h) {
          const done = k >= 4.2;
          map(g, now, { paths: START }, () => {
            drawStand({ x: 1, y: 2, kind: 'snack', staff: true, fire: done ? 0 : 2 }, now);
            if (done) { const s = spr('gator'); for (let i = 0; i < 3; i++) g.drawImage(s, Math.round(4 * T + i * 18 + Math.sin(now / 150 + i) * 2), Math.round(3 * T - (Math.sin(now / 120 + i * 2) > 0 ? 2 : 0))); drawPerson(3, 4.4, PALS[7], 1, k > 4.8 ? 'HA' : null, 'laugh'); }
          });
          panel(g, h, { act: 'close' });
          if (k < .9) pyroCard(g, h);
          else if (k < 4.2) {
            card(g, t('own.title'));
            h3(g, t('own.who'), 20, 24);
            [['keeper', 'person', KEEPER], ['ghost', 'uncle'], ['gators', 'gator'], ['visitors', 'person', PALS[4]]].forEach(([id, ic, pal], i) => pick(g, ic, t('own.whos.' + id), null, whoR(i), { on: i === 2 && k >= 1.7, colors: pal, down: hot(h, ...whoR(i)) }));
            h3(g, t('own.what'), 20, 57);
            [['clean', 'bucket'], ['party', 'balloon'], ['snacks', 'popcorn'], ['gators', 'gator']].forEach(([id, ic], i) => pick(g, ic, t('own.whats.' + id), null, whatR(i), { on: i === 1 && k >= 2.7, down: hot(h, ...whatR(i)) }));
            if (k >= 2.7) say(g, STR.own.says.gators.party, 20, 93, { size: 4.2, max: 120 });
            btn(g, t('own.go'), ...GO, { go: true, down: hot(h, ...GO) });
          }
        } };
    })(),
    // Alligators: one wanders across the zoo; a tap sends it off
    (() => {
      const at = k => lerp(-1, 6, k / 4.4), TAPK = 2.4;
      const GY = 4, G = [at(TAPK) * T + 9, GY * T + 13 - 8 - 3];
      return { key: 'gator', loop: 6,
        way: [[0, ...PARK], [2.1, ...G], ...tap(TAPK, ...G), [3.2, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const gone = k >= TAPK, s = spr('gator');
          map(g, now, { paths: START }, () => {
            const x = gone ? at(TAPK) * T + (k - TAPK) * 90 : at(k) * T;
            if (x < 220) g.drawImage(s, Math.round(x), GY * T + 13 - s.height + (Math.sin(now / 90) > 0 ? -1 : 0));
            drawPerson(2, 2.6, PALS[7], 1, k > .8 && k < TAPK ? 'HA' : null, 'laugh');
            if (in_(k, TAPK, 4.6)) bubble(70, GY * T - 4, STR.gator.tap[0], 'laugh');
          });
          panel(g, h, { act: 'close' });
        } };
    })(),
    // Move an animal: the lion is sad in the pool; tap it on the card, tap the savanna
    (() => {
      const M = tc(4.5, 1.5), L = pickC(0), SV = pickC(0);
      return { key: 'move', loop: 7.5,
        way: [[0, ...PARK], [.6, ...M], ...tap(.7, ...M), [1.5, ...L], ...tap(1.7, ...L), [2.6, ...SV], ...tap(2.8, ...SV), [3.5, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          const pool = penOf('pool2', 'pool', 4, 1, 2), sav = penOf('sav2', 'savanna', 6, 1, 2, { extras: { rocks: true }, food: { meat: true } }), moved = k >= 2.9;
          map(g, now, { paths: START }, () => { exhibit(pool, now, moved ? [] : ['lion'], 'home:savanna'); exhibit(sav, now, moved ? ['lion'] : []); });
          panel(g, h, { act: 'open' });
          if (in_(k, .9, 1.8)) {
            card(g, t('kinds.pool')); h3(g, t('inHere'), 20, 25); say(g, t('tapToMove'), 60, 25, { size: 3.6, weight: 400, c: SOFT });
            pick(g, 'lion', ANIMALS.lion.s, t('moods.1'), pickR(0), { down: hot(h, ...pickR(0)) }); closeBtn(g, h);
          } else if (in_(k, 1.8, 2.9)) {
            card(g, t('moveTitle', { a: ANIMALS.lion.s })); h3(g, t('moveAsk'), 20, 25);
            pick(g, 'zebra', t('kinds.savanna'), t('itsHome'), pickR(0), { down: hot(h, ...pickR(0)) });
            pick(g, 'sealion', t('kinds.pool'), t('holds', { n: 1, m: 3 }), pickR(1));
            btn(g, t('sellAnimal', { c: Math.round(ANIMALS.lion.cost * TUNE.resell) }), 90, 100, 52, 11); closeBtn(g, h, t('back'));
          }
        } };
    })(),
    // More land: tap the sign, Buy it; the land is yours
    (() => {
      const SG = [6 * T + 2 + 18, 38 - 8 + 7], BUY = [104, 100, 76, 11], BC = [142, 105.5];
      return { key: 'land', loop: 6.5,
        way: [[0, ...PARK], [.7, ...SG], ...tap(.8, ...SG), [1.8, ...BC], ...tap(2, ...BC), [2.7, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const bought = k >= 2.1;
          map(g, now, { paths: START, sale: bought ? null : 6 }, () => {
            const o = penOf('land', 'pool', 4, 1, 2); exhibit(o, now, ['penguin']);
            if (bought && k < 4.5) { g.strokeStyle = `rgba(255,255,255,${1 - (k - 2.1) / 2.4})`; g.lineWidth = 2; g.strokeRect(6 * T + 1, 1, 3 * T, 7 * T - 6); }
          });
          panel(g, h, { act: 'open' });
          if (in_(k, 1, 2.1)) {
            card(g, t('land.title')); wrap(g, t('land.ask', { c: 150 }), 20, 26, 150, { size: 4.6 });
            btn(g, t('cancel'), 60, 100, 40, 11); btn(g, t('land.buy') + ' · ' + t('costEach', { c: 150 }), ...BUY, { go: true, down: hot(h, ...BUY) });
          }
        } };
    })(),
    // Look around: drag the map, then + and −
    (() => {
      const zi = [ZIN[0] + 7.5, ZIN[1] + 7.5], zo = [ZOUT[0] + 7.5, ZOUT[1] + 7.5];
      return { key: 'look', loop: 7.5,
        way: [[0, ...PARK], [.6, 110, 60], [.7, 110, 60, 1], [2, 70, 60, 1], [2.1, 70, 60, 0], [2.6, ...zi], ...tap(2.8, ...zi), [4, ...zo], ...tap(4.2, ...zo), [5, ...PARK], [7.5, ...PARK]],
        draw(g, k, now, h) {
          // the map follows the finger while it's down, then glides back as the loop ends
          const ox = k < .7 ? 0 : k < 2.1 ? (110 - h.x) : k < 6.2 ? 40 : lerp(40, 0, (k - 6.2) / 1);
          const z = k >= 2.8 && k < 4.2 ? Math.min(1.5, 1 + (k - 2.8) * 2) : k >= 4.2 ? Math.max(1, 1.5 - (k - 4.2) * 2) : 1;
          map(g, now, { paths: START, sale: 9, ox, z, staff: true }, () => {
            const o = penOf('look', 'savanna', 4, 1, 3, { food: { plants: true }, extras: { water: true } }); exhibit(o, now, ['zebra', 'giraffe']);
          });
          zoomBtns(g, h);
          panel(g, h, { act: 'open' });
        } };
    })(),
  ];

  return PAGES.map(p => ({ title: STR.book[p.key][0], text: STR.book[p.key][1], loop: p.loop, way: p.way,
    draw: (g, k, now, h) => onBook(g, () => p.draw(g, k, now, h || { x: 0, y: 0, down: false })) }));
})();

let bookFrom = 'help';
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: ZDBOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? titleScreen() : closeCard() });
function openBook(from) { bookFrom = from; toggleHelp(false); openCard('<div id="book"></div>'); book.show($('#book'), 0); }
// Menu's How to play opens the book itself, not the ? help
RDG.howto(() => openBook('help'));
