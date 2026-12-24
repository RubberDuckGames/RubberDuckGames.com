// Pixels of Life: How to play, the picture book (RDG.book, on the 23 Dec
// standard in shared/DESIGN-howto.md). Until then the ? opened a list of
// rules only, which stays as the reference. Each page is a small copy of the
// real screen (the builder, or the world with its panel along the bottom),
// drawn with the game's own drawCell, and the kit's hand taps, drags or
// slides the real buttons, then the thing happens. Drawn in 200 x 120 at
// twice the size. Loaded after game.js, since it uses drawCell and CELLS.
// The words are here by key, as the rest of the game's strings are still
// inline (a known gap).
const POLBOOK = (() => {
  const INK = '#14262b', SOFT = '#3d565c', PANEL = '#fbfdf9', LINE = '#5b7a72', ACC = '#0b6e4f', ACCD = '#063a2a', BG = '#bcd8cf', SLIDE = '#eef6f2', RED = '#b02525';
  const T = 5, WH = 92;   // a world square, and how tall the world is above the panel
  const STR = {
    build: ['Build', 'Tap a cell, then tap the grid.'],
    bone: ['Bigger', 'Add a bone to fit more cells.'],
    add: ['Add to world', 'Tap Add to world. Your creature comes alive.'],
    live: ['Watch', 'It eats green food. Full, it has a baby.'],
    change: ['Babies change', 'Slide Babies change up. Some babies are born different.'],
    pick: ['Pick one', 'Tap a creature to see its numbers.'],
    edit: ['Edit a copy', 'Tap Edit a copy to change it in the builder.'],
    save: ['Save', 'Tap Save. It shows under the grid to build again.'],
    tools: ['Tools', 'Tap Tools, then pick one.'],
    food: ['Add food', 'Drag on the world to drop food.'],
    poison: ['Add poison', 'Drag to drop poison. It hurts cells touching it.'],
    creature: ['Add creature', 'Tap the world to add a copy of your creature.'],
    remove: ['Remove', 'Drag over things to take them away.'],
    disaster: ['Disaster', 'Tap Disaster. How a creature is built decides who lives.'],
    surprise: ['Surprise', 'Tick Surprise disasters. One can strike by itself.'],
    speed: ['Speed', 'Slide Speed up to watch it change faster.'],
    zoom: ['Zoom', 'Tap + to see the cells up close.'],
    smart: ['Smart cells', 'Tap a smart creature. Green rings: food. Red crosses: danger.'],
    superp: ['Super plants', 'Plants growing close join into one, with a green box.'],
  };
  const LABELS = { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' };

  // ---- small pieces of the real screen
  const lerp = (a, b, q) => a + (b - a) * Math.max(0, Math.min(1, q));
  function txt(g, s, x, y, o = {}) {
    g.fillStyle = o.c || INK; g.font = `${o.w || 600} ${o.size || 5}px Lexend, Verdana, sans-serif`;
    g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y);
  }
  // a .btn: kind 'go' (green), 'plain' (grey), 'red' (Disaster) or 'on' (a tool that's on)
  function btn(g, x, y, w, h, label, kind = 'plain', pressed) {
    const f = { go: [ACC, '#fff', ACCD], plain: ['#e3ece7', INK, LINE], red: [RED, '#fff', '#5c1010'], on: [INK, '#fff', '#000'] }[kind];
    const d = pressed ? 1 : 0;
    if (!pressed) { g.fillStyle = f[2]; g.fillRect(x + 1.5, y + 1.5, w, h); }
    g.fillStyle = f[0]; g.fillRect(x + d, y + d, w, h);
    if (pressed) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x + d + .5, y + d + .5, w - 1, h - 1); }
    txt(g, label, x + d + w / 2, y + d + h / 2 + .3, { c: f[1], align: 'center', size: 4.6, w: 700 });
  }
  const near = (h, x, y, w, hh) => h && h.down && h.x >= x - 2 && h.x <= x + w + 2 && h.y >= y - 2 && h.y <= y + hh + 2;
  function cells(g, list, ox, oy, s = T) { for (const p of list) drawCell(g, p.t, ox + p.x * s, oy + p.y * s, s); }
  const shape = (s, x = 0, y = 0) => s.split(' ').map((t, i) => ({ x: x + i, y, t }));
  const GRAZER = shape('mover mouth storage');

  // the world: its pale ground, food, poison and creatures at squares
  // o: { food: [[x, y]], poison: [[x, y]], cr: [{ c: cells, x, y }], stats: [[name, n]] }
  function world(g, o = {}) {
    g.fillStyle = BG; g.fillRect(0, 0, 200, 120);
    g.fillStyle = SLIDE; g.fillRect(0, 0, 200, WH);
    for (const [x, y] of o.food || []) drawCell(g, 'food', x * T, y * T, T);
    for (const [x, y] of o.poison || []) drawCell(g, 'poison', x * T, y * T, T);
    for (const c of o.cr || []) cells(g, c.c, c.x * T, c.y * T);
    if (o.stats !== false) {
      let x = 3;
      for (const [nm, n] of o.stats || [['Time', 120], ['Creatures', (o.cr || []).length]]) {
        const s = `${nm} ${n}`; g.font = '600 4.4px Lexend, sans-serif'; const w = g.measureText(s).width + 6;
        g.fillStyle = PANEL; g.fillRect(x, 3, w, 8); g.strokeStyle = LINE; g.lineWidth = .8; g.strokeRect(x + .4, 3.4, w - .8, 7.2);
        txt(g, s, x + 3, 7.2, { size: 4.4 }); x += w + 3;
      }
    }
  }
  function zoomBtns(g, h) {
    for (const [y, s] of [[66, '+'], [78, '−']]) {
      const on = near(h, 188, y, 9, 9);
      g.fillStyle = 'rgba(0,0,0,.25)'; if (!on) g.fillRect(189.5, y + 1.5, 9, 9);
      g.fillStyle = PANEL; g.fillRect(188, y, 9, 9); g.strokeStyle = on ? INK : LINE; g.lineWidth = 1; g.strokeRect(188.5, y + .5, 8, 8);
      txt(g, s, 192.5, y + 4.8, { align: 'center', size: 7, w: 700 });
    }
  }
  // the panel along the bottom. o: { food, change, speed: knob place 0 to 1,
  // speedWord, changeWord, tool: the tool that's on, surprise: ticked or not
  // (undefined: not drawn), h: the hand, to light what it presses }
  const SL = { food: [4, 'Food', 24], change: [32, 'Babies change', 45], speed: [83, 'Speed', 22] };
  const BT = { tools: [110, 30], disaster: [143, 28], build: [174, 22] }, BY = 101, BH = 10;
  const knobX = (id, q) => SL[id][0] + 2 + q * (SL[id][2] - 4);
  function panel(g, o = {}) {
    g.fillStyle = PANEL; g.fillRect(0, WH, 200, 120 - WH);
    g.fillStyle = LINE; g.fillRect(0, WH, 200, 1.5);
    for (const id of ['food', 'change', 'speed']) {
      const [x, name, SLW] = SL[id], q = o[id] ?? { food: .2, change: .25, speed: .25 }[id];
      const word = { food: o.foodWord || '4', change: o.changeWord || '25%', speed: o.speedWord || '×1' }[id];
      txt(g, name, x, 98, { size: 4.2 }); txt(g, word, x + SLW, 98, { size: 4.2, w: 800, align: 'right' });
      g.fillStyle = '#cfd8d3'; g.fillRect(x, 104, SLW, 2); g.fillStyle = ACC; g.fillRect(x, 104, knobX(id, q) - x, 2);
      g.beginPath(); g.arc(knobX(id, q), 105, 2.6, 0, 7); g.fill();
    }
    if (o.surprise !== undefined) {
      const on = near(o.h, 4, 110, 6, 6);
      g.fillStyle = '#fff'; g.fillRect(4, 110, 6, 6); g.strokeStyle = on ? INK : LINE; g.lineWidth = 1; g.strokeRect(4.5, 110.5, 5, 5);
      if (o.surprise) { g.fillStyle = ACC; g.fillRect(5.5, 111.5, 3, 3); }
      txt(g, 'Surprise disasters', 13, 113.2, { size: 4.2 });
    }
    const names = { food: 'Add food', poison: 'Add poison', creature: 'Add creature', remove: 'Remove' };
    btn(g, BT.tools[0], BY, BT.tools[1], BH, o.tool ? names[o.tool] : 'Tools', o.tool ? 'on' : 'plain', near(o.h, BT.tools[0], BY, BT.tools[1], BH));
    btn(g, BT.disaster[0], BY, BT.disaster[1], BH, 'Disaster', 'red', near(o.h, BT.disaster[0], BY, BT.disaster[1], BH));
    btn(g, BT.build[0], BY, BT.build[1], BH, 'Build', 'go');
  }
  const btnMid = id => [BT[id][0] + BT[id][1] / 2, BY + BH / 2];
  // the Tools menu, open above its button
  const MENU = ['Add food', 'Add poison', 'Add creature', 'Remove'], menuAt = i => [104, 46 + i * 12];
  function toolsMenu(g, h, on) {
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(102, 42, 50, 54);
    g.fillStyle = PANEL; g.fillRect(100, 40, 50, 54); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(100.75, 40.75, 48.5, 52.5);
    MENU.forEach((m, i) => { const [x, y] = menuAt(i); btn(g, x, y, 42, 9, m, i === on ? 'on' : 'plain', near(h, x, y, 42, 9)); });
  }

  // the builder: the 9 x 9 grid, the cells to pick, and its buttons
  const GX = 8, GY = 18, GS = 7;   // grid's top left and square
  const LIST = ['mouth', 'mover', 'storage', 'bone', 'killer', 'producer', 'smart'], rowAt = i => [100, 18 + i * 10];
  const BB = { cancel: [70, 'Cancel', 26], save: [99, 'Save', 20], add: [122, 'Add to world', 46] }, BBY = 106;
  const gridMid = (x, y) => [GX + x * GS + GS / 2, GY + y * GS + GS / 2];
  function builder(g, o = {}) {
    g.fillStyle = BG; g.fillRect(0, 0, 200, 120);
    g.fillStyle = PANEL; g.fillRect(2, 2, 196, 116); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(3, 3, 194, 114);
    txt(g, 'Build a creature', GX, 10, { size: 6, w: 800 });
    g.fillStyle = LINE; g.fillRect(GX - 1, GY - 1, 9 * GS + 2, 9 * GS + 2);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.fillStyle = SLIDE; g.fillRect(GX + x * GS + .4, GY + y * GS + .4, GS - .8, GS - .8); }
    for (const p of o.design || []) drawCell(g, p.t, GX + p.x * GS + .4, GY + p.y * GS + .4, GS - .8);
    const d = o.design || [], bones = d.filter(p => p.t === 'bone').length;
    txt(g, `Cells: ${d.length} of ${5 + bones * 4}`, GX, 87, { size: 4.6, w: 800, c: o.tooBig ? '#8a1c1c' : INK });
    if (o.saved) {
      txt(g, 'Saved creatures', GX, 94, { size: 4.2, w: 800 });
      g.fillStyle = '#fff'; g.fillRect(GX, 97, 16, 15); g.strokeStyle = LINE; g.lineWidth = 1; g.strokeRect(GX + .5, 97.5, 15, 14);
      cells(g, o.saved, GX + 3, 101, 3.3);
    }
    LIST.forEach((t, i) => {
      const [x, y] = rowAt(i), on = o.tool === t;
      g.fillStyle = on ? '#d9efe6' : '#fff'; g.fillRect(x, y, 70, 9);
      g.strokeStyle = on ? INK : LINE; g.lineWidth = on ? 1.4 : .8; g.strokeRect(x + .5, y + .5, 69, 8);
      drawCell(g, t, x + 2, y + 1.5, 6);
      txt(g, `${i + 1}. ${CELLS[t].name}`, x + 11, y + 4.8, { size: 4.4, w: 800 });
    });
    for (const id of ['cancel', 'save', 'add']) {
      const [x, label, w] = BB[id];
      btn(g, x, BBY, w, BH, label, id === 'add' ? 'go' : 'plain', near(o.h, x, BBY, w, BH));
    }
  }
  const bbMid = id => [BB[id][0] + BB[id][2] / 2, BBY + BH / 2];
  const rowMid = t => { const [x, y] = rowAt(LIST.indexOf(t)); return [x + 20, y + 4.5]; };

  // the info card, bottom left over the world
  function infoCard(g, h, o = {}) {
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(5, 47, 98, 42);
    g.fillStyle = PANEL; g.fillRect(3, 45, 98, 42); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(3.75, 45.75, 96.5, 40.5);
    txt(g, o.name || 'Grazer', 8, 51, { size: 5, w: 800 });
    g.fillStyle = SLIDE; g.fillRect(8, 55, 16, 16); cells(g, o.c || GRAZER, 9.5, 61, 4.3);
    [['Kind', 'Grazer'], ['Energy', '24 of 80'], ['Age', '410 of 2000'], ['Babies', '2']].forEach(([a, b], i) => {
      txt(g, a, 28, 57 + i * 5, { size: 4, c: SOFT }); txt(g, b, 50, 57 + i * 5, { size: 4, w: 800 });
    });
    btn(g, 8, 75, 20, 9, 'Close'); btn(g, 31, 75, 20, 9, 'Save'); btn(g, 54, 75, 42, 9, 'Edit a copy', 'go', near(h, 54, 75, 42, 9));
  }
  function selBox(g, c) {
    const w = Math.max(...c.c.map(p => p.x)) + 1, hh = Math.max(...c.c.map(p => p.y)) + 1;
    g.strokeStyle = INK; g.lineWidth = 1.2; g.strokeRect(c.x * T - 2, c.y * T - 2, w * T + 4, hh * T + 4);
  }
  function news(g, s) {
    g.font = '600 4.6px Lexend, sans-serif'; const w = g.measureText(s).width + 10;
    g.fillStyle = '#2b0f0f'; g.fillRect(100 - w / 2, 15, w, 11); g.strokeStyle = '#ff922b'; g.lineWidth = 1.2; g.strokeRect(100 - w / 2 + .6, 15.6, w - 1.2, 9.8);
    txt(g, s, 100, 20.8, { c: '#fff', align: 'center', size: 4.6 });
  }

  // ---- the hand's path: taps [t, x, y] and drags [t, x, y, x2, y2, seconds]
  // (each gets there .45 s before t); it starts and ends parked at the
  // bottom right, so it doesn't jump when the loop starts again
  const PARK = [186, 116];
  function way(moves, loop) {
    const w = [[0, ...PARK]];
    let end = 0;
    for (const m of moves) {
      const [t, x, y] = m;
      w.push([t - .45, x, y], [t, x, y, 1]);
      if (m.length > 3) { const [, , , x2, y2, d] = m; w.push([t + d, x2, y2, 1], [t + d + .15, x2, y2]); end = t + d + .15; }
      else { w.push([t + .25, x, y]); end = t + .25; }
    }
    w.push([end + .6, ...PARK], [loop, ...PARK]);
    return w;
  }

  // A few creatures for the world pages
  const PLANT = [{ x: 0, y: 0, t: 'producer' }, { x: 1, y: 0, t: 'producer' }, { x: 0, y: 1, t: 'storage' }];
  const SMARTY = shape('mover smart mouth eye');
  const ARMORED = [{ x: 0, y: 0, t: 'armor' }, { x: 1, y: 0, t: 'mouth' }, { x: 2, y: 0, t: 'armor' }, { x: 1, y: 1, t: 'mover' }];
  const FOOD = [[8, 4], [30, 6], [12, 14], [26, 15], [35, 12], [5, 10], [20, 3]];
  const START = [{ x: 4, y: 4, t: 'mouth' }, { x: 5, y: 4, t: 'storage' }];

  const page = (key, loop, moves, draw) => ({ title: STR[key][0], text: STR[key][1], loop, way: moves && way(moves, loop), draw });

  function pages() {
    return [
      // tap Mover in the list, then a square: it's on the grid
      page('build', 5, [[1, ...rowMid('mover')], [2.2, ...gridMid(3, 4)]], (g, k, now, h) => {
        const design = START.slice(); if (k >= 2.2) design.push({ x: 3, y: 4, t: 'mover' });
        builder(g, { tool: k >= 1 ? 'mover' : 'mouth', design, h });
      }),
      // a sixth cell is too many until a bone goes on
      page('bone', 6, [[1, ...rowMid('bone')], [2.2, ...gridMid(4, 5)]], (g, k, now, h) => {
        const design = [...shape('mover mouth storage eye', 3, 4), { x: 4, y: 3, t: 'killer' }];
        if (k >= 2.2) design.push({ x: 4, y: 5, t: 'bone' });
        builder(g, { tool: k >= 1 ? 'bone' : 'mouth', design, h });
        if (k < 2.2) txt(g, 'Too big? Add a bone.', GX, 94, { size: 4.2, c: '#8a1c1c', w: 600 });
      }),
      // Add to world, then it's alive in the middle of the world
      page('add', 5.5, [[1.2, ...bbMid('add')]], (g, k, now, h) => {
        if (k < 1.5) return builder(g, { tool: 'mouth', design: shape('mover mouth storage', 3, 4), h });
        const x = 18 + Math.floor((k - 1.5) * 1.5), c = { c: GRAZER, x, y: 8 };
        world(g, { food: FOOD, cr: [c], stats: [['Time', Math.floor((k - 1.5) * 20)], ['Creatures', 1]] });
        selBox(g, c); panel(g, {});
      }),
      // it eats the food in its way, then has a baby
      page('live', 6, null, (g, k) => {
        const x = Math.min(23, 8 + Math.floor(k * 4)), food = [[14, 9], [19, 9], [24, 9], ...FOOD].filter(([fx, fy]) => !(fy === 9 && fx <= x + 2));
        const cr = [{ c: GRAZER, x, y: 9 }];
        if (k > 4.2) cr.push({ c: GRAZER, x: x - 2, y: 12 });
        world(g, { food, cr });
        if (k > 4.2 && k < 5) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect((x - 2) * T - 1, 12 * T - 1, 3 * T + 2, T + 2); }
        panel(g, {});
      }),
      // slide Babies change up, and the next baby has an eye it didn't
      page('change', 6, [[1, knobX('change', .25), 105, knobX('change', .85), 105, 1]], (g, k, now, h) => {
        const q = h && h.down && k > .9 && k < 2.2 ? (h.x - SL.change[0] - 2) / (SL.change[2] - 4) : k < 1 ? .25 : .85;
        const cr = [{ c: GRAZER, x: 14, y: 8 }];
        if (k > 2.8) cr.push({ c: [...GRAZER, { x: 3, y: 0, t: 'eye' }], x: 13, y: 11 });
        world(g, { food: FOOD, cr });
        if (k > 2.8 && k < 3.6) { g.strokeStyle = '#ff922b'; g.lineWidth = 1.2; g.strokeRect(13 * T - 2, 11 * T - 2, 4 * T + 4, T + 4); }
        panel(g, { change: q, changeWord: Math.round(lerp(25, 85, (q - .25) / .6) / 5) * 5 + '%', h });
      }),
      // tap a creature: a box round it, and its card
      page('pick', 5, [[1.2, 133, 33]], (g, k, now, h) => {
        const c = { c: GRAZER, x: 25, y: 6 };
        world(g, { food: FOOD, cr: [c, { c: PLANT, x: 8, y: 4 }, { c: GRAZER, x: 30, y: 13 }] });
        if (k >= 1.2) { selBox(g, c); infoCard(g, h); }
        panel(g, {});
      }),
      // Edit a copy opens the builder with that creature in it
      page('edit', 5, [[1.2, 75, 79.5]], (g, k, now, h) => {
        if (k < 1.5) {
          const c = { c: GRAZER, x: 25, y: 6 };
          world(g, { food: FOOD, cr: [c] }); selBox(g, c); infoCard(g, h); panel(g, {});
        } else builder(g, { tool: 'mouth', design: shape('mover mouth storage', 3, 4) });
      }),
      // Save, and its picture shows under the grid
      page('save', 5, [[1.2, ...bbMid('save')]], (g, k, now, h) => {
        const d = shape('mover mouth storage', 3, 4);
        builder(g, { tool: 'mouth', design: d, h, saved: k >= 1.2 ? GRAZER : null });
      }),
      // Tools opens its menu; Add food turns on, and the button says so
      page('tools', 5.5, [[1, ...btnMid('tools')], [2.2, menuAt(0)[0] + 21, menuAt(0)[1] + 4.5]], (g, k, now, h) => {
        world(g, { food: FOOD, cr: [{ c: GRAZER, x: 14, y: 8 }] });
        panel(g, { tool: k >= 2.2 ? 'food' : null, h: k < 1.5 ? h : null });
        if (k >= 1 && k < 2.45) toolsMenu(g, h, -1);
      }),
      // drag on the world: food where the finger went
      page('food', 5, [[1, 40, 45, 120, 45, 1.4]], (g, k, now, h) => {
        const to = k < 1 ? 0 : k < 2.4 && h ? h.x : 120, food = FOOD.slice();
        if (k >= 1) for (let x = 40; x <= to; x += 12) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) food.push([Math.round(x / T) + dx, 9 + dy]);
        world(g, { food, cr: [{ c: GRAZER, x: 6, y: 14 }] });
        panel(g, { tool: 'food' });
      }),
      // drag: a wall of poison; the creature touching it flashes
      page('poison', 6, [[1, 50, 40, 120, 40, 1.4]], (g, k, now, h) => {
        const to = k < 1 ? 0 : k < 2.4 && h ? h.x : 120, poison = [];
        if (k >= 1) for (let x = 50; x <= to; x += T) poison.push([Math.round(x / T), 8]);
        const c = { c: GRAZER, x: 16, y: 9 };
        world(g, { food: FOOD, poison, cr: [c] });
        if (k > 2.6 && Math.floor(k * 4) % 2) { g.strokeStyle = '#c92a2a'; g.lineWidth = 1.2; g.strokeRect(c.x * T - 1, c.y * T - 1, 3 * T + 2, T + 2); }
        panel(g, { tool: 'poison' });
      }),
      // tap, tap: two copies of the builder's creature
      page('creature', 5, [[1, 55, 40], [2.1, 135, 65]], (g, k) => {
        const cr = [{ c: GRAZER, x: 20, y: 14 }];
        if (k >= 1) cr.push({ c: GRAZER, x: 10, y: 7 });
        if (k >= 2.1) cr.push({ c: GRAZER, x: 26, y: 12 });
        world(g, { food: FOOD, cr }); panel(g, { tool: 'creature' });
      }),
      // drag across: what the finger passes over is gone
      page('remove', 5.5, [[1, 30, 50, 140, 50, 1.6]], (g, k, now, h) => {
        const to = k < 1 ? -1 : k < 2.6 && h ? h.x : 140, gone = (x, y) => y >= 8 && y <= 11 && x * T >= 28 && x * T <= to;
        const food = [...FOOD, [10, 9], [16, 10], [22, 9]].filter(([x, y]) => !gone(x, y));
        const cr = [{ c: GRAZER, x: 12, y: 10 }, { c: PLANT, x: 24, y: 9 }, { c: GRAZER, x: 30, y: 4 }].filter(c => !gone(c.x + 1, c.y));
        world(g, { food, cr }); panel(g, { tool: 'remove' });
      }),
      // a meteor: inside it nothing lives; the armored one at its edge does
      page('disaster', 6, [[1, ...btnMid('disaster')]], (g, k, now, h) => {
        const hit = k >= 1, cx = 70, cy = 45, r = 40;
        let cr = [{ c: GRAZER, x: 12, y: 8 }, { c: PLANT, x: 11, y: 10 }, { c: GRAZER, x: 6, y: 6 }, { c: ARMORED, x: 15, y: 13 }, { c: GRAZER, x: 30, y: 12 }, { c: PLANT, x: 34, y: 4 }];
        if (hit) cr = cr.filter(c => { const d = Math.hypot(c.x * T + 7 - cx, c.y * T + 3 - cy); return d > r || (c.c === ARMORED && d > r * .6); });
        world(g, { food: hit ? FOOD.filter(([x, y]) => Math.hypot(x * T - cx, y * T - cy) > r) : FOOD, cr });
        if (hit && k < 2.4) { g.globalAlpha = 1 - (k - 1) / 1.4; g.fillStyle = '#ff922b'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#c92a2a'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
        if (hit) news(g, 'A meteor hit! 3 creatures gone.');
        panel(g, { h });
      }),
      // tick the box; later one strikes by itself: an ice age
      page('surprise', 6.5, [[1, 7, 113]], (g, k, now, h) => {
        const ice = k >= 3;
        world(g, { food: ice ? [] : FOOD, cr: [{ c: GRAZER, x: 14, y: 8 }, { c: PLANT, x: 28, y: 11 }] });
        if (ice) { g.fillStyle = 'rgba(165,216,255,.45)'; g.fillRect(0, 0, 200, WH); news(g, 'Surprise! Ice age!'); }
        panel(g, { surprise: k >= 1, h });
      }),
      // slide Speed up: the clock and the creatures race
      page('speed', 6, [[1, knobX('speed', .25), 105, knobX('speed', 1), 105, 1]], (g, k, now, h) => {
        const q = h && h.down && k > .9 && k < 2.2 ? (h.x - SL.speed[0] - 2) / (SL.speed[2] - 4) : k < 1 ? .25 : 1;
        const run = k < 2 ? k : 2 + (k - 2) * 8, x = n => Math.floor(n + run * 2) % 40;
        const steps = [.25, .5, 1, 2, 5, 10, 25, 50, 100], m = steps[Math.round(q * 8)];
        world(g, { food: FOOD, cr: [{ c: GRAZER, x: x(4), y: 7 }, { c: GRAZER, x: x(22), y: 13 }], stats: [['Time', Math.floor(run * 20 * (k < 2 ? 1 : 12))], ['Creatures', 2]] });
        panel(g, { speed: q, speedWord: '×' + (m === .25 ? '¼' : m === .5 ? '½' : m) });
      }),
      // + : the world grows round its middle, cell by cell
      page('zoom', 5, [[1.2, 192.5, 70.5]], (g, k, now, h) => {
        const z = k < 1.2 ? 1 : lerp(1, 2.5, (k - 1.2) / .5);
        world(g, { stats: false });
        g.save(); g.beginPath(); g.rect(0, 0, 200, WH); g.clip();
        g.translate(100, 46); g.scale(z, z); g.translate(-100, -46);
        for (const [x, y] of FOOD) drawCell(g, 'food', x * T, y * T, T);
        cells(g, SMARTY, 18 * T, 9 * T); cells(g, PLANT, 24 * T, 6 * T);
        g.restore();
        zoomBtns(g, h); panel(g, {});
      }),
      // tap a smart creature: where it ate, and where it got hurt
      page('smart', 5.5, [[1.2, 108, 47]], (g, k, now, h) => {
        const c = { c: SMARTY, x: 20, y: 9 };
        world(g, { food: FOOD, poison: [[33, 4], [34, 4], [33, 5]], cr: [c] });
        if (k >= 1.2) {
          selBox(g, c);
          g.lineWidth = 1.2; g.strokeStyle = '#2b8a3e'; g.beginPath(); g.arc(8.5 * T, 15.5 * T, 5, 0, 7); g.stroke();
          const bx = 32 * T, by = 6 * T; g.strokeStyle = '#c92a2a'; g.beginPath(); g.moveTo(bx - 4, by - 4); g.lineTo(bx + 4, by + 4); g.moveTo(bx + 4, by - 4); g.lineTo(bx - 4, by + 4); g.stroke();
        }
        panel(g, {});
      }),
      // plants near each other join: a green box round the group
      page('superp', 5, null, (g, k) => {
        const cr = [{ c: PLANT, x: 14, y: 7 }, { c: PLANT, x: 17, y: 8 }];
        if (k > 1) cr.push({ c: PLANT, x: 20, y: 6 });
        world(g, { food: FOOD, cr });
        if (k > 2.4) { g.strokeStyle = '#2b8a3e'; g.lineWidth = 1; g.strokeRect(14 * T, 6 * T, 8 * T, 4 * T); }
        panel(g, {});
      }),
    ];
  }
  return { pages, labels: LABELS };
})();
