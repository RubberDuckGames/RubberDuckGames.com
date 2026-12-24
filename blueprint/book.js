// Blueprint: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). The first book (12 Dec) was
// seven scenes of the house (rooms appearing, the shake, Bunny moving in)
// with no panel and nothing pressed, so it showed what happens but not what
// to press. Each page now is a small copy of the game screen: the plan or
// the side view drawn with game.js's own drawPlan, drawSide and renderWalk
// on a little made-up house, the panel on the right with its real buttons
// (the three views, the floor stepper, the tools, Shake test and Show the
// client), and the kit's hand tapping and dragging them, then what happens.
//
// Drawn in 200 x 120 at three times the size, with a game pixel at 2/3 of a
// page unit, so the scene lands on whole screen pixels (2 to a game pixel,
// as in the game) and stays sharp. The hidden corgis are left out: they're
// meant to be found.
// Everything a page shows is worked out from k (seconds into the loop), so
// a frame drawn by itself is the same as one drawn while it plays.
const BPBOOK = (() => {
  const U = 2 / 3;
  // the scene in game pixels, and the part on the right the panel covers
  const SCENE = { size: { w: 300, h: 180 }, inset: { l: 0, t: 0, r: 96, b: 0 } };
  const INK = '#14243a', PAPER = '#f7f3e6', LINE = '#3a6fae', GOLD = '#f2c230', ACC = '#c8502a', SHADOW = '#0e2240', SOFT = '#4a5a70';
  const PARK = [72, 117];
  const in_ = (k, a, b) => k >= a && k < b;
  const tap = (s, x, y) => [[s, x, y, 1], [s + .22, x, y, 0]];
  const hot = (h, x, y, w, hh) => !!(h && h.down && h.x >= x && h.x <= x + w && h.y >= y && h.y <= y + hh);
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];

  // ---- a made-up house: floors as rows from the back of a 6 x 6 lot
  // (row 0) to the front by the street (row 5), '.' empty
  function house(floors, more = {}) {
    const b = newBuild(6);
    floors.forEach((rows, f) => { b.floors[f] = rows.join(''); });
    return Object.assign(b, more);
  }
  const E = '......';
  // drawn on its own scene, in game pixels; z zooms about a point on the page
  function scene(g, fn, z = 1, at = [68, 60]) {
    g.save();
    if (z !== 1) { g.translate(at[0], at[1]); g.scale(z, z); g.translate(-at[0], -at[1]); }
    g.scale(U, U); fn(); g.restore();
  }
  // the plan and the side view are shown half again as big (3 screen
  // pixels to a game pixel), so the little house fills the space the panel
  // leaves; the plan zooms about its middle, the side view about the ground
  const PZ = 1.5, PAT = [68, 60], SAT = [68, 104];
  const zoomed = (p, z, at) => [at[0] + (p[0] - at[0]) * z, at[1] + (p[1] - at[1]) * z];
  const plan = (g, b, o = {}, z = PZ) => scene(g, () => drawPlan(g, b, { ...SCENE, ...o }), z, PAT);
  const side = (g, b, o = {}) => scene(g, () => drawSide(g, b, { ...SCENE, nf: o.nf || 2, ...o }), PZ, SAT);
  // where a square of the plan, or a room of the side view, is on the page
  const planC = (b, x, d) => { const { LX, LY } = planLayout(b, SCENE); return zoomed([(LX + x * T + 8) * U, (LY + d * T + 8) * U], PZ, PAT); };
  const planAt = (b, px, py) => { const { LX, LY } = planLayout(b, SCENE), [qx, qy] = zoomed([px, py], 1 / PZ, PAT); return { x: Math.floor((qx / U - LX) / T), y: Math.floor((qy / U - LY) / T) }; };
  const sideC = (b, x, f, nf = 2) => { const { LX, GY } = sideLayout(b, nf, SCENE); return zoomed([(LX + x * T + 8) * U, (GY - f * FH - FH / 2) * U], PZ, SAT); };
  // a box drawn on the plan from one square to another, as boxTo does it
  function boxOn(b, f, ch, a, c, yard) {
    const w = b.w, row = [...(yard ? b.yard : b.floors[f])];
    for (let x = Math.max(0, Math.min(a.x, c.x)); x <= Math.min(w - 1, Math.max(a.x, c.x)); x++)
      for (let d = Math.max(0, Math.min(a.y, c.y)); d <= Math.min(b.dp - 1, Math.max(a.y, c.y)); d++)
        if (!yard || b.floors[0][d * w + x] === '.') row[d * w + x] = ch;
    if (yard) b.yard = row.join(''); else b.floors[f] = row.join('');
  }
  // while the finger is down from `from`, the box runs to the square under it
  function dragged(b, f, ch, from, h, k, t0, t1, to, yard) {
    if (k >= t1) boxOn(b, f, ch, from, to, yard);
    else if (k >= t0 && h.down) { const c = planAt(b, h.x, h.y); boxOn(b, f, ch, from, { x: Math.max(0, Math.min(5, c.x)), y: Math.max(0, Math.min(5, c.y)) }, yard); }
  }

  // ---- words and boxes, in the page's own small sizes
  function say(g, s, x, y, o = {}) {
    const size = o.size || 3.4, font = sz => `${o.weight || 700} ${sz}px ${o.pixel ? '"Press Start 2P", monospace' : 'Lexend, Verdana, sans-serif'}`;
    g.font = font(size); g.fillStyle = o.c || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'middle';
    if (o.max && g.measureText(s).width > o.max) g.font = font(size * o.max / g.measureText(s).width);
    g.fillText(s, x, y);
  }
  function wrap(g, s, x, y, w, o = {}) {
    const size = o.size || 3.4, lh = size * 1.3;
    g.font = `${o.weight || 400} ${size}px Lexend, Verdana, sans-serif`;
    let line = '', n = 0;
    for (const word of s.split(' ')) {
      const tr = line ? line + ' ' + word : word;
      if (g.measureText(tr).width > w && line) { say(g, line, x, y + n++ * lh, { ...o, size }); line = word; } else line = tr;
    }
    if (line) say(g, line, x, y + n * lh, { ...o, size });
    return n + 1;
  }
  // a button in the game's look: cream, a blue edge and a dark shadow; on is
  // picked (gold), go is the red one, down is pressed in, off is dashed
  function box(g, x, y, w, h, o = {}) {
    const d = o.down ? .7 : 0;
    if (!d && !o.flat && !o.off) { g.fillStyle = SHADOW; g.fillRect(x + 1, y + 1, w, h); }
    g.fillStyle = o.go ? ACC : o.on ? GOLD : o.fill || PAPER; g.fillRect(x + d, y + d, w, h);
    g.strokeStyle = o.go ? ACC : o.on ? INK : o.edge || LINE; g.lineWidth = .8;
    if (o.off) g.setLineDash([1.5, 1]);
    g.strokeRect(x + d + .4, y + d + .4, w - .8, h - .8); g.setLineDash([]);
    return d;
  }
  function btn(g, word, r, o = {}) {
    const d = box(g, ...r, o);
    say(g, word, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .2, { pixel: o.pixel !== false, size: o.size || 2.6, c: o.go ? '#fff' : o.off ? SOFT : INK, align: 'center', max: r[2] - 2.5 });
  }
  // a tool's picture, as picSrc draws it, as a canvas
  const pics = new Map();
  function pic(key, colors) {
    const id = key + (colors ? '|' + colors.r : '');
    if (pics.has(id)) return pics.get(id);
    let c;
    if (key.startsWith('yard:')) c = YARD_TILE[key[5]]();
    else if (key.startsWith('room:')) {
      const ch = key[5], s = spr(ROOMS[ch].icon), z = 20, kk = Math.min(1, 14 / s.width);
      c = document.createElement('canvas'); c.width = z; c.height = z;
      const q = c.getContext('2d');
      q.fillStyle = '#f4f8ff'; q.fillRect(0, 0, z, z);
      q.drawImage(ROOM_TILE[ch](), 2, 2); q.drawImage(ROOM_TILE[ch](), 2, 4);
      q.drawImage(s, (z - s.width * kk) / 2 | 0, (z - s.height * kk) / 2 | 0, s.width * kk | 0, s.height * kk | 0);
    } else c = spr(key, colors || C);
    pics.set(id, c); return c;
  }
  // a picture fitted into a size x size square, its middle at (x, y)
  function icon(g, key, x, y, size, colors) {
    const s = pic(key, colors), q = Math.min(size / s.width, size / s.height);
    g.drawImage(s, x - s.width * q / 2, y - s.height * q / 2, s.width * q, s.height * q);
  }

  // ---- the panel, where the game has it: the three views across the top,
  // the stepper under them, the tools in three columns, the actions at the foot
  const VIEW = i => [137 + i * 20.5, 3, 19.5, 11];
  const STEP = [137, 17, 61, 12], MINUS = [138.3, 18.3, 10, 9.4], PLUS = [186.7, 18.3, 10, 9.4];
  const TOOL = (i, y0 = 33) => [137 + (i % 3) * 20.5, y0 + (i / 3 | 0) * 18, 19.5, 16.5];
  const TEST = [137, 105, 25, 12], SHOW = [164, 105, 34, 12];
  const PLAN_TOOLS = [...ROOM_KEYS, 'erase'].map(k => [k, k === 'erase' ? 'erase' : 'room:' + k, k === 'erase' ? t('erase') : STR.rooms[k]]);
  const YARD_TOOLS = YARD_KEYS.map(k => ['y' + k, 'yard:' + k, STR.yard[k]]);
  const SIDE_TOOLS = ['bed', 'sofa', 'stove', 'fridge', 'table', 'toilet', 'tub', 'window', 'picture'].map(k => [k, k, STR.items[k]]);
  const toolAt = (list, key, y0) => mid(TOOL(list.findIndex(x => x[0] === key), y0));
  // swatches: the roof's row and the walls' row
  const SW = (row, i) => [139 + i * 11.6, 38 + row * 16, 9, 9];
  const WALK_DOWN = [138, 28, 29, 11], WALK_UP = [168.5, 28, 29, 11];
  // o: view, step (the stepper's words), minus / plus (they work), tools (a
  // list), tool (the one picked), head (a heading over the tools), y0,
  // paints ({ roof, walls }), walk ({ f, up, down })
  function panel(g, h, o) {
    ['plan', 'side', 'walk'].forEach((v, i) => { const r = VIEW(i); btn(g, t('views.' + v), r, { on: o.view === v, down: hot(h, ...r), pixel: false, size: 3.2 }); });
    if (o.walk) {
      box(g, 137, 17, 61, 24, { flat: true });
      say(g, t('walkWhere', { n: o.walk.f + 1 }), 167.5, 22.5, { size: 3.6, align: 'center' });
      btn(g, '▼ ' + t('downstairs'), WALK_DOWN, { off: !o.walk.down, flat: true, down: o.walk.down && hot(h, ...WALK_DOWN), pixel: false, size: 3.2 });
      btn(g, '▲ ' + t('upstairs'), WALK_UP, { off: !o.walk.up, flat: true, down: o.walk.up && hot(h, ...WALK_UP), pixel: false, size: 3.2 });
    } else {
      box(g, ...STEP, { flat: false });
      btn(g, o.view === 'plan' ? '▼' : '◀', MINUS, { flat: true, off: !o.minus, down: o.minus && hot(h, ...MINUS), pixel: false, size: 3.6 });
      btn(g, o.view === 'plan' ? '▲' : '▶', PLUS, { flat: true, off: !o.plus, down: o.plus && hot(h, ...PLUS), pixel: false, size: 3.6 });
      say(g, o.step, 167.5, 23.2, { size: 3.6, align: 'center', max: 36 });
    }
    if (o.head) say(g, o.head, 138, 33, { size: 3.6, c: PAPER });
    (o.tools || []).forEach(([key, p, word], i) => {
      const r = TOOL(i, o.y0), d = box(g, ...r, { on: o.tool === key, down: hot(h, ...r) });
      icon(g, p, r[0] + r[2] / 2 + d, r[1] + 6.2 + d, 9);
      say(g, word, r[0] + r[2] / 2 + d, r[1] + 13.6 + d, { size: 2.7, align: 'center', max: r[2] - 1.5 });
    });
    if (o.paints) {
      box(g, 137, 31, 61, 37, { flat: true });
      [['roof', ROOF], ['walls', WALLS]].forEach(([kind, set], row) => {
        say(g, t('paint.' + kind), 139, 35 + row * 16, { size: 3.2 });
        Object.keys(set).forEach((c, i) => {
          const r = SW(row, i), on = o.paints[kind] === c, d = hot(h, ...r) ? .6 : 0;
          g.fillStyle = set[c]; g.fillRect(r[0] + d, r[1] + d, r[2], r[3]);
          g.strokeStyle = on ? INK : LINE; g.lineWidth = .8; g.strokeRect(r[0] + d + .4, r[1] + d + .4, r[2] - .8, r[3] - .8);
          if (on) { g.strokeStyle = GOLD; g.strokeRect(r[0] - .6 + d, r[1] - .6 + d, r[2] + 1.2, r[3] + 1.2); say(g, '✓', r[0] + 4.5 + d, r[1] + 4.7 + d, { size: 4, c: '#fff', align: 'center' }); }
        });
      });
    }
    g.fillStyle = '#1d3f6e'; g.fillRect(135, 103, 65, 17);
    btn(g, t('test'), TEST, { down: hot(h, ...TEST) });
    btn(g, t('show'), SHOW, { go: true, down: hot(h, ...SHOW) });
  }
  const planPanel = (g, h, f, more = {}) => panel(g, h, { view: 'plan', step: t('floor', { n: f + 1 }), minus: f > 0, plus: true, tools: PLAN_TOOLS, ...more });
  const rowWords = cut => cut > 1 ? t('rowBack', { n: cut }) : cut ? t('rowBack1') : t('rowFront');
  const sidePanel = (g, h, cut, more = {}) => panel(g, h, { view: 'side', step: rowWords(cut), minus: cut > 0, plus: true, tools: SIDE_TOOLS, ...more });

  // ---- a card over the screen
  function card(g, title, r = [16, 5, 168, 110]) {
    g.fillStyle = 'rgba(8,18,36,.6)'; g.fillRect(0, 0, 200, 120);
    const [x, y, w, hh] = r;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 2.5, y + 2.5, w, hh);
    g.fillStyle = PAPER; g.fillRect(x, y, w, hh); g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(x + .8, y + .8, w - 1.6, hh - 1.6);
    say(g, title, x + 6, y + 8, { pixel: true, size: 4.2, max: w - 12 });
  }
  function bigSprite(g, key, x, y, z = 1.6) { const s = spr(key); g.drawImage(s, x, y, s.width * z, s.height * z); }

  // ---- the houses the pages use
  // bedroom and bathroom at the back, the kitchen along the front
  const HOME = ['bbbttt', 'bbbttt', 'kkkkkk'];
  const ground = rows => [E, E, E, ...rows];
  const STAIRS_HOME = ['bbbkkk', 'bbbkkk', 'bbbkkk'];
  // two floors: stairs at the back of the kitchen, a bedroom over the kitchen
  const TWO = () => house([ground(['bbbkks', 'bbbkkk', 'bbbkkk']), ground(['...bbb', '...bbb', '...bbb'])]);

  const PAGES = [
    // A client: their card says what they want, in pictures; Start building
    (() => {
      const GO = [126, 100, 54, 11], OTHERS = [68, 100, 54, 11];
      return { key: 'client', loop: 5.5,
        way: [[0, ...PARK], [2.2, ...mid(GO)], ...tap(2.6, ...mid(GO)), [3.4, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const b = house([]);
          plan(g, b); planPanel(g, h, 0, { tool: 'l' });
          if (k >= 2.82) return;
          const j = JOBS[0];
          card(g, t('who.' + j.id + '.name'));
          bigSprite(g, j.id, 24, 16, 1.6);
          g.fillStyle = '#fff'; g.fillRect(42, 15, 136, 22); g.strokeStyle = LINE; g.lineWidth = .8; g.strokeRect(42.4, 15.4, 135.2, 21.2);
          wrap(g, t('who.' + j.id + '.ask'), 45, 19.5, 130, { size: 3.3, weight: 700 });
          // the wants, as the card shows them: a picture, a word and how many
          checks(j, newBuild(j.w, j.dp)).forEach((w, i) => {
            const r = [22 + i * 22.4, 42, 20.4, 26];
            box(g, ...r, { fill: '#fff', flat: true });
            icon(g, w.pic, r[0] + r[2] / 2, r[1] + 8, 11, w.colors);
            say(g, w.label, r[0] + r[2] / 2, r[1] + 17, { size: 2.6, align: 'center', max: r[2] - 1.5 });
            say(g, '×' + w.need, r[0] + r[2] / 2, r[1] + 22, { pixel: true, size: 2.2, align: 'center' });
          });
          say(g, t('lot', { w: 8, d: 12 }) + ' · ' + t('budget', { b: j.budget }), 22, 76, { size: 3.2, weight: 400, c: SOFT });
          btn(g, t('others'), OTHERS);
          btn(g, t('startBuilding'), GO, { go: true, down: hot(h, ...GO) });
        } };
    })(),
    // Draw a room: tap Bedroom, then drag a box from one corner to the other
    (() => {
      const b0 = house([]), B = toolAt(PLAN_TOOLS, 'b'), A = planC(b0, 0, 3), Z = planC(b0, 2, 5);
      return { key: 'room', loop: 6,
        way: [[0, ...PARK], [.6, ...B], ...tap(.8, ...B), [1.6, ...A], [1.8, ...A, 1], [3, ...Z, 1], [3.2, ...Z, 0], [4, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const b = house([]);
          dragged(b, 0, 'b', { x: 0, y: 3 }, h, k, 1.8, 3.1, { x: 2, y: 5 });
          plan(g, b); planPanel(g, h, 0, { tool: k >= .8 ? 'b' : 'l' });
        } };
    })(),
    // Stairs: tap Stairs, then tap a square inside the house
    (() => {
      const b0 = house([ground(STAIRS_HOME)]), S = toolAt(PLAN_TOOLS, 's'), P = planC(b0, 5, 3);
      return { key: 'stairs', loop: 5,
        way: [[0, ...PARK], [.6, ...S], ...tap(.8, ...S), [1.7, ...P], ...tap(2, ...P), [2.8, ...PARK], [5, ...PARK]],
        draw(g, k, now, h) {
          const b = house([ground(STAIRS_HOME)]);
          if (k >= 2) boxOn(b, 0, 's', { x: 5, y: 3 }, { x: 5, y: 3 });
          plan(g, b); planPanel(g, h, 0, { tool: k >= .8 ? 's' : 'k' });
        } };
    })(),
    // Up a floor: ▲, the floor below shows faintly, draw on top of it
    (() => {
      const b0 = TWO(), P = mid(PLUS), A = planC(b0, 3, 3), Z = planC(b0, 5, 5);
      return { key: 'up', loop: 6.5,
        way: [[0, ...PARK], [.6, ...P], ...tap(.9, ...P), [1.8, ...A], [2, ...A, 1], [3.2, ...Z, 1], [3.4, ...Z, 0], [4.2, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const b = TWO(), f = k >= .9 ? 1 : 0;
          b.floors[1] = '.'.repeat(36);
          dragged(b, 1, 'b', { x: 3, y: 3 }, h, k, 2, 3.3, { x: 5, y: 5 });
          plan(g, b, { f }); planPanel(g, h, f, { tool: 'b' });
        } };
    })(),
    // Yard: on Floor 1, tap Pond, drag it on the grass
    (() => {
      const b0 = house([ground(HOME)]), P = toolAt(YARD_TOOLS, 'yw', 37), A = planC(b0, 1, 0), Z = planC(b0, 4, 1);
      return { key: 'yard', loop: 6,
        way: [[0, ...PARK], [.6, ...P], ...tap(.8, ...P), [1.6, ...A], [1.8, ...A, 1], [3, ...Z, 1], [3.2, ...Z, 0], [4, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const b = house([ground(HOME)]);
          dragged(b, 0, 'w', { x: 1, y: 0 }, h, k, 1.8, 3.1, { x: 4, y: 1 }, true);
          plan(g, b);
          panel(g, h, { view: 'plan', step: t('floor', { n: 1 }), minus: false, plus: true, head: t('yardT'), y0: 37, tools: YARD_TOOLS, tool: k >= .8 ? 'yw' : null });
        } };
    })(),
    // Decorate: the side view; tap Bed, then the bedroom, and it's there
    (() => {
      const b0 = house([ground(HOME.slice().reverse())]), D = mid(VIEW(1)), BD = toolAt(SIDE_TOOLS, 'bed'), R = sideC(b0, 1, 0, 1);
      return { key: 'decorate', loop: 7,
        way: [[0, ...PARK], [.6, ...D], ...tap(.8, ...D), [1.8, ...BD], ...tap(2, ...BD), [3, ...R], ...tap(3.2, ...R), [4, ...PARK], [7, ...PARK]],
        draw(g, k, now, h) {
          // the kitchen at the back here, so the bedroom is the front room the side view shows
          const b = house([ground(HOME.slice().reverse())]);
          if (k >= 3.2) b.items = [{ k: 'bed', f: 0, x: 1, d: 5 }];
          if (k < .8) { plan(g, b); planPanel(g, h, 0, { tool: 'l' }); return; }
          side(g, b, { nf: 1 }); sidePanel(g, h, 0, { tool: k >= 2 ? 'bed' : null });
        } };
    })(),
    // Further back: ▶, and the rooms behind the front ones show
    (() => {
      const P = mid(PLUS);
      const mk = () => house([[E, E, E, E, 'bbbttt', 'lllkkk']], { items: [{ k: 'sofa', f: 0, x: 1, d: 5 }, { k: 'stove', f: 0, x: 4, d: 5 }, { k: 'bed', f: 0, x: 1, d: 4 }, { k: 'tub', f: 0, x: 4, d: 4 }] });
      return { key: 'back', loop: 5.5,
        way: [[0, ...PARK], [.7, ...P], ...tap(1, ...P), [1.8, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const cut = k >= 1 ? 1 : 0;
          side(g, mk(), { nf: 1, cut }); sidePanel(g, h, cut, { tool: 'bed' });
        } };
    })(),
    // Colors: a swatch for the roof, then one for the walls
    (() => {
      const R = mid(SW(0, 2)), WL = mid(SW(1, 1));
      return { key: 'colors', loop: 5.5,
        way: [[0, ...PARK], [.7, ...R], ...tap(1, ...R), [1.9, ...WL], ...tap(2.2, ...WL), [3, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const b = TWO(); b.roof = k >= 1 ? 'green' : 'red'; b.walls = k >= 2.2 ? 'yellow' : 'white';
          b.items = [{ k: 'window', f: 1, x: 4, d: 5 }, { k: 'bed', f: 1, x: 4, d: 5 }, { k: 'stove', f: 0, x: 3, d: 5 }];
          side(g, b); sidePanel(g, h, 0, { tools: null, paints: { roof: b.roof, walls: b.walls } });
        } };
    })(),
    // Shake test: the upstairs sticks out two past the downstairs; the far
    // square has nothing under it, so it falls, and comes back marked red
    (() => {
      const mk = () => house([ground(['kktt..', 'kktt..', 'kkts..']), ground(['bbbbbb', 'bbbbbb', 'bbbbbb'])]);
      const S0 = 1.1;
      return { key: 'shake', loop: 6.5,
        way: [[0, ...PARK], [.6, ...mid(TEST)], ...tap(.9, ...mid(TEST)), [1.6, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const b = mk(), u = unsupported(b), q = k - S0;
          if (q >= 0 && q < 2.6) {
            const amp = q < 1.6 ? 2 * Math.sin(q * 40) * (1 - q / 1.8) : 0, drop = Math.max(0, q - .6);
            const hide = q > .6 ? new Set(u.map(p => p.f + ',' + p.x + ',' + p.d)) : null;
            side(g, b, { shake: amp, hide, falls: q > .6 ? u.map(p => ({ ...p, y: 300 * drop * drop, a: q > 2 ? Math.max(0, 1 - (q - 2) * 2) : 1 })) : [] });
          } else { if (q >= 2.6) b.wobbly = u.map(({ f, x, d }) => ({ f, x, d })); side(g, b); }
          sidePanel(g, h, 0, {});
          if (q >= 2.6 && q < 4.6) say(g, u.length === 1 ? t('fellOne') : t('fell', { n: u.length }), 68, 9, { size: 4.6, align: 'center' });
        } };
    })(),
    // Show the client: a quick shake, the client hops in the door, the stars
    (() => {
      const mk = () => house([ground(HOME.slice().reverse())], { items: [{ k: 'bed', f: 0, x: 1, d: 5 }, { k: 'toilet', f: 0, x: 4, d: 5 }, { k: 'stove', f: 0, x: 2, d: 3 }] });
      return { key: 'show', loop: 8,
        way: [[0, ...PARK], [.6, ...mid(SHOW)], ...tap(.9, ...mid(SHOW)), [1.6, ...PARK], [8, ...PARK]],
        draw(g, k, now, h) {
          const b = mk(), q = k - 1.1, { LX } = sideLayout(b, 1, SCENE);
          // from the page's left edge (the side view is zoomed, so that's only
          // a little way from the door) at a hop's pace
          const door = LX - 2, from = LX - 30, x = Math.min(door, from + Math.max(0, q - 1.2) * 20), at = 1.2 + (door - from) / 20;
          const walker = q >= 1.2 ? { who: 'bunny', x, hop: x >= door ? 0 : Math.abs(Math.sin(k * 8)) * 3, a: x >= door ? Math.max(0, 1 - (q - at) * 2) : 1 } : null;
          side(g, b, { nf: 1, shake: q >= 0 && q < 1.2 ? 2 * Math.sin(q * 40) * (1 - q / 1.4) : 0, walker });
          sidePanel(g, h, 0, {});
          if (q >= at + .7) {
            card(g, t('movedT', { who: t('who.bunny.name') }), [30, 8, 140, 104]);
            bigSprite(g, 'bunny', 92, 18, 2);
            say(g, '★★★', 100, 52, { size: 10, c: GOLD, align: 'center' });
            [t('starDone'), t('starStood'), t('starBudget')].forEach((s, i) => say(g, '★ ' + s, 50, 66 + i * 7, { size: 3.6 }));
            btn(g, t('nextClient'), [112, 96, 52, 11], { go: true });
          }
        } };
    })(),
    // Walk through: the first-person view, and the stick walks and turns
    (() => {
      const STICK = [26, 92];
      const mk = () => house([ground(HOME)], { items: [{ k: 'stove', f: 0, x: 1, d: 5 }, { k: 'fridge', f: 0, x: 5, d: 5 }, { k: 'tub', f: 0, x: 4, d: 3 }, { k: 'toilet', f: 0, x: 5, d: 3 }, { k: 'picture', f: 0, x: 3, d: 3 }, { k: 'bed', f: 0, x: 1, d: 3 }] });
      return { key: 'walk', loop: 7,
        way: [[0, ...PARK], [.6, ...mid(VIEW(2))], ...tap(.8, ...mid(VIEW(2))), [1.6, ...STICK], [1.8, ...STICK, 1], [2.2, STICK[0], STICK[1] - 10, 1], [3.8, STICK[0], STICK[1] - 10, 1], [4.2, STICK[0] - 9, STICK[1] - 3, 1], [5.2, STICK[0] - 9, STICK[1] - 3, 1], [5.4, ...STICK, 0], [6, ...PARK], [7, ...PARK]],
        draw(g, k, now, h) {
          const b = mk();
          if (k < .8) { plan(g, b); planPanel(g, h, 0, { tool: 'l' }); return; }
          // forward while the stick is pushed up, then a turn to the left
          const fwd = Math.max(0, Math.min(k, 4) - 2.1), turn = Math.max(0, Math.min(k, 5.3) - 4.2);
          const st = { f: 0, x: 3.5, z: 5.5 - fwd * .95, a: -Math.PI / 2 - turn * .8 };
          walkFrame(g, b, st);
          const push = h.down ? [Math.max(-1, Math.min(1, (h.x - STICK[0]) / 10)), Math.max(-1, Math.min(1, (h.y - STICK[1]) / 10))] : [0, 0];
          RDG.book.pad(g, { stick: STICK, push, size: 56 });
          panel(g, h, { view: 'walk', walk: { f: 0, up: false, down: false } });
        } };
    })(),
    // Upstairs: standing on the stairs, Upstairs goes to the floor above
    (() => {
      const UP = mid(WALK_UP);
      return { key: 'upstairs', loop: 5.5,
        way: [[0, ...PARK], [.7, ...UP], ...tap(1.2, ...UP), [2, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const b = TWO(); b.items = [{ k: 'bed', f: 1, x: 3, d: 5 }, { k: 'lamp', f: 1, x: 4, d: 4 }, { k: 'stove', f: 0, x: 3, d: 5 }, { k: 'fridge', f: 0, x: 4, d: 5 }];
          const up = k >= 1.42, turn = up ? Math.min(1, (k - 1.6) / 1.6) : 0;
          walkFrame(g, b, { f: up ? 1 : 0, x: 5.5, z: 3.5, a: Math.PI * .7 + Math.max(0, turn) * .5 });
          RDG.book.pad(g, { stick: [26, 92], size: 56 });
          panel(g, h, { view: 'walk', walk: { f: up ? 1 : 0, up: !up, down: up } });
        } };
    })(),
    // Zoom: + looks closer, − sees it all
    (() => {
      const ZIN = [4, 84, 12, 12], ZOUT = [4, 99, 12, 12];
      return { key: 'zoom', loop: 6,
        way: [[0, ...PARK], [.6, ...mid(ZIN)], ...tap(.9, ...mid(ZIN)), [2.6, ...mid(ZOUT)], ...tap(3, ...mid(ZOUT)), [3.8, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const b = house([ground(HOME)], { yard: '.'.repeat(6) + '.wwww.' + '.'.repeat(24) });
          const z = k < .9 ? PZ : k < 3 ? Math.min(2, PZ + (k - .9) * 2) : Math.max(PZ, 2 - (k - 3) * 2);
          plan(g, b, {}, z);
          for (const [r, s] of [[ZIN, '+'], [ZOUT, '−']]) { const d = box(g, ...r, { down: hot(h, ...r) }); say(g, s, r[0] + 6 + d, r[1] + 6.3 + d, { size: 7, align: 'center' }); }
          planPanel(g, h, 0, { tool: 'l' });
        } };
    })(),
  ];

  // renderWalk paints with putImageData, which takes no notice of the
  // page's scale, so it draws into a canvas of its own first
  const wc = document.createElement('canvas'), WW = 204, WH = 180;
  wc.width = WW; wc.height = WH;
  function walkFrame(g, b, st) {
    const q = wc.getContext('2d');
    q.fillStyle = '#14243a'; q.fillRect(0, 0, WW, WH);
    renderWalk(q, 0, 0, WW, WH, b, st);
    g.fillStyle = '#14243a'; g.fillRect(0, 0, 200, 120);
    g.drawImage(wc, 0, 0, WW * U, WH * U);
  }

  return PAGES.map(p => ({ title: STR.book[p.key][0], text: STR.book[p.key][1], loop: p.loop, way: p.way,
    draw: (g, k, now, h) => p.draw(g, k, now, h || { x: 0, y: 0, down: false }) }));
})();

let bookFrom = 'help';
const book = RDG.book({ w: 200, h: 120, scale: 3, pages: BPBOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? titleScreen() : closeCard() });
function openBook(from) { bookFrom = from; toggleHelp(false); openCard('<div id="book"></div>'); book.show($('#book'), 0); }
// Menu's How to play opens the book itself, not the ? help
RDG.howto(() => openBook('help'));
