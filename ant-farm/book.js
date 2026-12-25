// Ant Farm: How ants live, the picture book (RDG.book, shared/DESIGN-howto.md).
// Until 23 Dec this was the game's own seven-card book (GUIDE in game.js),
// written 22 Nov because the oldest kid tester didn't know what a colony
// needs, or how it works and why. Those seven pages stay, word for word: each
// line was written against the notebook facts checked on 22 Nov, hedges and
// all. In front of them now come the what-to-press pages of the standard: the
// stick bottom left, the round Pick up and Room buttons, and a hand that
// pushes and taps them, then what happens.
//
// Every scene is the game's own drawFarm on a little pretend farm: G and P
// are swapped for it while it draws into the game's low-res canvas `lo`, and
// a piece is copied out, z book units to a game pixel. That clobbers `lo`
// between the game's frames, which is harmless: the game's loop clears and
// redraws it, then copies it out, inside one frame (Bread's book does the
// same). So the room signs here are the very sprites drawn in the rooms on
// the farm, which the tester can match.
const HOWTO = (() => {
  const WORDS = {
    labels: { title: 'How ants live', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How ants live',
    btn: { pick: 'Pick up', drop: 'Put down', feed: 'Feed', room: 'Room' },   // the round buttons' words (actNow, RDG.buttons in game.js)
    ask: 'What is this room for?',                                            // pickJob's card, drawn small
    deeper: 'Dig deeper first',
    pages: {
      walk: { title: 'Walk', text: 'Push the stick. Your ant walks.' },
      dig: { title: 'Dig', text: 'Push the stick all the way into the sand. Your ant digs.' },
      carry: { title: 'Pick up', text: 'Next to food, tap Pick up. Tap Put down to drop it.' },
      feed: { title: 'Feed', text: 'Carry food to a larva. Tap Feed.' },
      room: { title: 'Room', text: 'Tap Room. Then pick what the room is for.' },
      trail: { title: 'Trail', text: 'Carry food from up top into the pantry. A trail forms.' },
      jobs: { title: 'Jobs', text: 'The ants do their jobs by themselves. You make the rooms.' },
      // How ants live, from 22 Nov: the lines are GUIDE's, unchanged
      queen: { title: 'The queen', text: 'The queen lays the eggs. The whole colony works to keep her and her eggs safe and fed.' },
      grow: { title: 'Egg to ant', text: 'An ant grows in four stages: egg, larva, pupa, then ant.' },
      larvae: { title: 'Feeding', text: 'Larvae can\'t find food. Workers bring it in from outside, and nurses feed them.' },
      trails: { title: 'Scent trails', text: 'An ant that finds food leaves a scent trail on the way home. Other ants follow it to the food.' },
      rooms: { title: 'Rooms', text: 'Ants dig rooms with jobs: the queen\'s room deep down, a nursery for the brood, a pantry for food, and a trash room. These signs show which is which.' },
      trash: { title: 'Trash', text: 'The trash room goes far from the nursery, so germs from the trash don\'t reach the brood.' },
      you: { title: 'You', text: 'You\'re one of the workers. Dig, find food and make the rooms, and the colony will grow.' },
    },
  };

  // where RDG.book.pad puts things at size 60 with its box at BTNS: the
  // centres of A and B (its spots times 60 / 10.5)
  const STICK = [24, 96], BTNS = [138, 58], A = [184, 89], B = [161, 105], REST = [120, 118];
  const clamp = v => Math.max(-1, Math.min(1, v)), q01 = v => Math.max(0, Math.min(1, v));
  const on = (h, p) => !!(h && h.down && Math.hypot(h.x - p[0], h.y - p[1]) < 10);
  const pushOf = h => h && h.down && Math.hypot(h.x - STICK[0], h.y - STICK[1]) < 18 ? [clamp((h.x - STICK[0]) / 9), clamp((h.y - STICK[1]) / 9)] : [0, 0];
  const tap = (p, t) => [[t - .2, p[0], p[1]], [t, p[0], p[1], 1], [t + .25, p[0], p[1]]];
  function pad(g, h, o = {}) {
    const press = on(h, A) ? 'a' : on(h, B) ? 'b' : null;
    RDG.book.pad(g, { stick: STICK, push: pushOf(h), btns: BTNS, size: 60, press, a: WORDS.btn.pick, b: WORDS.btn.room, ...o });
  }

  // ---- a pretend farm, built fresh each frame (1,200 squares, cheap) ----
  function farm() {
    const f = { kind: (G && G.kind) || 'harvester', grid: new Uint8Array(W * H), items: [], ants: [], rooms: [], trails: [], spots: [], germs: false };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      f.grid[idx(x, y)] = x === 0 || x === W - 1 || y === H - 1 ? FRAME : y < SURF ? SKY : y === SURF ? TOP : SOIL;
    f.queen = ant(-9, -9); f.player = ant(-9, -9);
    return f;
  }
  const dig = (f, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f.grid[idx(x, y)] = OPEN; };
  const mkRoom = (f, x, y, job, o = {}) => { dig(f, x, y, x + TUNE.roomW - 1, y + TUNE.roomH - 1); const r = { x, y, w: TUNE.roomW, h: TUNE.roomH, job, ...o }; f.rooms.push(r); return r; };
  const item = (f, k, x, y, fed = 0) => f.items.push({ k, x, y, t: 0, fed, by: null });
  function ant(x, y, face = 'r', o = {}) { return { x, y, fx: x, fy: y, t: o.moving ? .5 : 1, face, carry: o.carry ? { k: o.carry } : null, job: o.job || 'worker', digT: 0 }; }
  // walking a list of squares at a steady pace between t0 and t1
  function along(pts, t0, t1, k) {
    const lens = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); lens.push(l); tot += l; }
    let d = q01((k - t0) / (t1 - t0)) * tot;
    const face = (a, b) => b[0] > a[0] ? 'r' : b[0] < a[0] ? 'l' : b[1] > a[1] ? 'd' : 'u';
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i] || i === lens.length - 1) {
        const a = pts[i], b = pts[i + 1], s = lens[i] ? Math.min(1, d / lens[i]) : 1;
        return { x: a[0] + (b[0] - a[0]) * s, y: a[1] + (b[1] - a[1]) * s, face: face(a, b), moving: k > t0 && k < t1 };
      }
      d -= lens[i];
    }
    return { x: pts[0][0], y: pts[0][1], face: 'r', moving: false };
  }
  const antOn = (p, o = {}) => ant(p.x, p.y, o.face || p.face, { moving: p.moving, ...o });
  // paint the pretend farm into the game's canvas, then copy the piece at
  // (sx, sy) out, z book units to a game pixel; after() draws on top, in game pixels
  function scene(g, f, sx, sy, z, now, after) {
    const keepG = G, keepP = P;
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
    G = f; P = f.player;
    try { drawFarm(now / 1000); if (after) after(); } finally { G = keepG; P = keepP; cx.restore(); }
    g.drawImage(lo, sx, sy, 200 / z, 120 / z, 0, 0, 200, 120);
  }
  // pale crumbs flying off a square being dug, as the game draws them
  const crumbs = (x, y) => { for (let i = 0; i < 3; i++) px(x * T + Math.random() * T, y * T + Math.random() * T, 1, 1, '#fff4c8'); };
  // a little sparkle when something happens (fed, hatched)
  function burst(x, y, q) {
    if (q <= 0 || q >= 1) return;
    for (let i = 0; i < 8; i++) { const a = i * .785, s = 2 + q * 7; px(x * T + 4 + Math.cos(a) * s, y * T + 4 + Math.sin(a) * s - q * 3, 1, 1, i % 2 ? '#ffd23f' : '#fff4c8'); }
  }

  const SCENES = {
    // the stick: right, then back left, along a tunnel
    walk: { loop: 6.4, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 31, 96, 1], [2.6, 31, 96, 1], [2.9, 17, 96, 1], [4.6, 17, 96, 1], [4.7, ...STICK], [5.4, 60, 116], [6.4, 60, 116]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 12, 9, 25, 10);
        const p = k < 2.75 ? along([[15, 10], [21, 10]], .9, 2.6, k) : along([[21, 10], [15, 10]], 2.9, 4.6, k);
        f.player = antOn(p);
        scene(g, f, 96, 48, 2, now);
        pad(g, h);
      } },
    // pushed all the way into sand: a square dug, a rest, a step, the next
    dig: { loop: 6.4, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 36, 96, 1], [4.9, 36, 96, 1], [5, ...STICK], [5.6, 60, 116], [6.4, 60, 116]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 12, 10, 15, 10);
        // TUNE's own times: dig, rest, one step, again
        const per = TUNE.dig + TUNE.digRest + TUNE.step;
        let x = 15, digging = -1;
        for (let n = 0; n < 3; n++) {
          const t0 = .9 + n * per;
          if (k >= t0 + TUNE.dig) dig(f, 16 + n, 10, 16 + n, 10);
          if (k >= t0 && k < t0 + TUNE.dig) digging = 16 + n;
          if (k >= t0 + TUNE.dig + TUNE.digRest) x = 15 + n + q01((k - t0 - TUNE.dig - TUNE.digRest) / TUNE.step);
        }
        f.player = ant(x, 10, 'r', { moving: x % 1 > 0 });
        scene(g, f, 96, 48, 2, now, () => { if (digging > 0) crumbs(digging, 10); });
        pad(g, h);
      } },
    // Pick up beside a seed, walk off with it, Put down
    carry: { loop: 6.4, way: [[0, ...REST], ...tap(A, 1), [1.5, ...STICK], [1.6, ...STICK, 1], [1.9, 15, 96, 1], [3.4, 15, 96, 1], [3.5, ...STICK], ...tap(A, 4.2), [5, ...REST], [6.4, ...REST]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 12, 9, 25, 10);
        const held = k >= 1 && k < 4.2, p = along([[18, 10], [15, 10]], 1.9, 3.4, k);
        f.player = k < 1.9 ? ant(18, 10, 'r', { carry: held ? 'seed' : null }) : antOn(p, { carry: held ? 'seed' : null });
        if (k < 1) item(f, 'seed', 19, 10); else if (k >= 4.2) item(f, 'seed', 15, 10);
        scene(g, f, 96, 48, 2, now);
        pad(g, h, { a: held ? WORDS.btn.drop : WORDS.btn.pick });
      } },
    // carrying a seed beside a hungry larva (its red dot blinks): Feed
    feed: { loop: 5, way: [[0, ...REST], ...tap(A, 1.2), [2, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 12, 10, 14, 10); mkRoom(f, 15, 8, 'nursery');
        const fed = k >= 1.2;
        item(f, 'egg', 15, 10); item(f, 'larva', 18, 10, fed ? TUNE.feeds : 0);
        f.player = ant(17, 10, 'r', { carry: fed ? null : 'seed' });
        scene(g, f, 96, 48, 2, now, () => burst(18, 9.6, (k - 1.2) / .8));
        pad(g, h, { a: fed ? WORDS.btn.pick : WORDS.btn.feed });
      } },
    // Room digs a room where you stand; the game's card asks its job
    room: { loop: 6.4, way: [[0, ...REST], ...tap(B, 1), [1.7, ...REST], ...tap([156, 50], 2.9), [3.6, ...REST], [6.4, ...REST]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 12, 10, 24, 10);
        if (k >= 1) mkRoom(f, 16, 8, k >= 3.15 ? 'nursery' : null);
        f.player = ant(18, 10, 'r');
        scene(g, f, 96, 48, 2, now);
        if (k >= 1.5 && k < 3.15) jobCard(g, h); else pad(g, h);
      } },
    // up top with a seed, down into the pantry, Put down: the scent trail,
    // and another ant walks it out to the food
    trail: { loop: 7.6, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 13, 96, 1], [2.1, 13, 96, 1], [2.3, 24, 107, 1], [3.6, 24, 107, 1], [3.7, ...STICK], ...tap(A, 4.3), [5.1, ...REST], [7.6, 60, 116]],
      draw(g, k, now, h) {
        const f = farm(); dig(f, 17, 6, 17, 6); mkRoom(f, 15, 7, 'pantry');
        f.spots.push({ x: 22, kind: 'seeds', left: 5 });
        item(f, 'seed', 15, 9);
        const path = [[21, 5], [17, 5], [17, 9]], held = k < 4.3;
        const p = k < 2.2 ? along(path.slice(0, 2), .9, 2.1, k) : along(path.slice(1), 2.3, 3.6, k);
        f.player = antOn(p, { carry: held ? 'seed' : null, face: k >= 3.6 ? 'r' : undefined });
        if (!held) {
          item(f, 'seed', 17, 9);
          const cells = []; for (let x = 21; x >= 17; x--) cells.push({ x, y: 5 }); for (let y = 6; y <= 9; y++) cells.push({ x: 17, y });
          f.trails.push({ path: cells, s: 1 });
          if (k > 4.7) f.ants.push(antOn(along([[16, 9], [16, 8], [17, 8], [17, 5], [21, 5]], 4.8, 6.8, k)));
        }
        scene(g, f, 96, 24, 2, now);
        pad(g, h, { a: held ? WORDS.btn.drop : WORDS.btn.pick });
      } },
    // the others at work on their own: a worker brings a seed home, a nurse
    // carries an egg to the nursery, a digger digs on
    jobs: { loop: 7,
      draw(g, k, now) {
        const f = farm();
        dig(f, 16, 6, 16, 12); dig(f, 15, 9, 15, 9); dig(f, 17, 12, 17, 12); dig(f, 17, 7, 19, 7);
        mkRoom(f, 10, 7, 'pantry'); mkRoom(f, 18, 10, 'nursery');
        f.spots.push({ x: 22, kind: 'seeds', left: 5 });
        item(f, 'seed', 10, 9); item(f, 'seed', 11, 9); item(f, 'egg', 21, 12); item(f, 'larva', 22, 12, TUNE.feeds);
        const home = k < 4.2;
        f.ants.push(antOn(along([[22, 5], [16, 5], [16, 9], [13, 9]], .3, 4.2, k), { carry: home ? 'seed' : null }));
        if (!home) item(f, 'seed', 12, 9);
        const n = k < 3.5 ? along([[16, 12], [20, 12]], .5, 3.5, k) : along([[20, 12], [16, 12]], 4.5, 6.5, k);
        f.ants.push(antOn(n, { carry: k < 3.5 ? 'egg' : null }));
        if (k >= 3.5) item(f, 'egg', 20, 12);
        const dug = k > 2.5 ? (k > 5 ? 2 : 1) : 0;
        dig(f, 20, 7, 19 + dug, 7);
        f.ants.push(ant(19 + dug, 7, 'r', { job: 'digger' }));
        f.player = ant(16, 11, 'u');
        scene(g, f, 64, 24, 1.5, now, () => crumbs(20 + dug, 7));
      } },

    // ---- How ants live (22 Nov) ----
    // the queen in her deep room lays, and a worker brings her food
    queen: { loop: 7,
      draw(g, k, now) {
        const f = farm(); dig(f, 16, 12, 16, 17); mkRoom(f, 13, 18, 'queen');
        f.queen = ant(16.5, 20, 'l');
        [[15, 20, 1], [14, 20, 2.4], [14, 19, 3.8]].forEach(([x, y, t]) => { if (k >= t) item(f, 'egg', x, y); });
        const fed = k >= 5.4;
        f.ants.push(antOn(along([[16, 14], [16, 19], [17, 19]], 2.6, 5.2, k), { carry: fed ? null : 'seed', face: k > 5.2 ? 'l' : undefined }));
        scene(g, f, 72, 120, 2, now, () => burst(16.4, 19.4, (k - 5.4) / .8));
      } },
    // one egg becomes a larva, a pupa, then an ant that walks off
    grow: { loop: 6.6,
      draw(g, k, now) {
        const f = farm(); mkRoom(f, 14, 9, 'nursery'); dig(f, 19, 11, 25, 11);
        item(f, 'egg', 14, 11); item(f, 'egg', 15, 11);
        const stage = k < 1.4 ? 'egg' : k < 2.8 ? 'larva' : k < 4.2 ? 'pupa' : null;
        if (stage) item(f, stage, 17, 11, TUNE.feeds);
        else f.ants.push(antOn(along([[17, 11], [23, 11]], 4.6, 6.2, k)));
        scene(g, f, 96, 48, 2, now, () => [1.4, 2.8, 4.2].forEach(t => burst(17, 10.6, (k - t) / .7)));
      } },
    // a worker brings a seed in from outside; a nurse takes it to the larva
    larvae: { loop: 7.4,
      draw(g, k, now) {
        const f = farm(); dig(f, 17, 6, 17, 6); mkRoom(f, 15, 7, 'nursery');
        f.spots.push({ x: 22, kind: 'seeds', left: 5 });
        item(f, 'egg', 15, 9);
        const fed = k >= 5;
        item(f, 'larva', 19, 9, fed ? TUNE.feeds : 0);
        f.ants.push(antOn(k < 3.2 ? along([[21, 5], [17, 5], [17, 8]], .4, 3, k) : along([[17, 8], [17, 5], [21, 5]], 3.4, 5.8, k), { carry: k < 3 ? 'seed' : null }));
        if (k >= 3 && k < 3.6) item(f, 'seed', 17, 9);
        const n = k < 3.6 ? ant(16, 9, 'r') : antOn(along([[16, 9], [18, 9]], 3.6, 4.6, k), { carry: fed ? null : 'seed', face: 'r' });
        f.ants.push(n);
        scene(g, f, 96, 24, 2, now, () => burst(19, 8.6, (k - 5) / .8));
      } },
    // a trail from the seeds to the pantry: ants walk it out, and home with seeds
    trails: { loop: 6,
      draw(g, k, now) {
        const f = farm(); dig(f, 17, 6, 17, 6); mkRoom(f, 15, 7, 'pantry');
        f.spots.push({ x: 22, kind: 'seeds', left: 5 });
        item(f, 'seed', 15, 9); item(f, 'seed', 16, 9); item(f, 'seed', 22, 5);
        const cells = []; for (let x = 21; x >= 17; x--) cells.push({ x, y: 5 }); for (let y = 6; y <= 9; y++) cells.push({ x: 17, y });
        f.trails.push({ path: cells, s: 1 });
        const out = [[18, 9], [17, 9], [17, 5], [21, 5]];
        for (let i = 0; i < 3; i++) {
          const q = (k / 6 + i / 3) % 1;   // out in the first half, home with a seed in the second
          f.ants.push(q < .5 ? antOn(along(out, 0, .5, q)) : antOn(along([...out].reverse(), .5, 1, q), { carry: 'seed' }));
        }
        scene(g, f, 96, 24, 2, now);
      } },
    // the four rooms, each with its sign; each lights up in turn
    rooms: { loop: 6,
      draw(g, k, now) {
        const f = farm(); dig(f, 16, 10, 16, 19); dig(f, 15, 13, 15, 13); dig(f, 17, 13, 17, 13); dig(f, 15, 19, 15, 19); dig(f, 17, 19, 17, 19);
        const rs = [mkRoom(f, 10, 11, 'nursery'), mkRoom(f, 18, 11, 'pantry'), mkRoom(f, 10, 17, 'queen'), mkRoom(f, 18, 17, 'trash', { pile: 6 })];
        item(f, 'egg', 10, 13); item(f, 'larva', 11, 13, TUNE.feeds); item(f, 'pupa', 12, 13);
        item(f, 'seed', 20, 13); item(f, 'seed', 21, 13); item(f, 'crumb', 22, 13);
        f.queen = ant(12, 19, 'l');
        const lit = rs[Math.max(0, Math.floor(k / 1.5)) % 4];   // k is a hair under 0 on the first frame
        scene(g, f, 64, 84, 1.5, now, () => {
          if (Math.floor(now / 250) % 2) return;
          cx.strokeStyle = '#ffd23f'; cx.lineWidth = 1; cx.strokeRect(lit.x * T - .5, lit.y * T - .5, lit.w * T + 1, lit.h * T + 1);
        });
      } },
    // trash goes the long way, out of the nursery to the far trash room
    trash: { loop: 6,
      draw(g, k, now) {
        const f = farm(); dig(f, 11, 13, 16, 13);
        const pile = k >= 4.2 ? 6 : 5;
        mkRoom(f, 6, 11, 'trash', { pile }); mkRoom(f, 17, 11, 'nursery');
        item(f, 'egg', 20, 13); item(f, 'larva', 21, 13, TUNE.feeds); item(f, 'egg', 19, 13);
        f.ants.push(antOn(k < 4.2 ? along([[18, 13], [9, 13]], .4, 4.2, k) : along([[9, 13], [18, 13]], 4.4, 6, k), { carry: k < 4.2 ? 'trash' : null }));
        scene(g, f, 48, 64, 1.5, now);
      } },
    // you, with your pale edge, digging, while the others work round you
    you: { loop: 6,
      draw(g, k, now) {
        const f = farm(); dig(f, 12, 9, 19, 10);
        f.ants.push(antOn(k < 3 ? along([[12, 10], [17, 10]], 0, 3, k) : along([[17, 10], [12, 10]], 3, 6, k), { carry: k < 3 ? 'seed' : null }));
        f.ants.push(antOn(k < 3 ? along([[17, 9], [13, 9]], .5, 3, k) : along([[13, 9], [17, 9]], 3.5, 6, k), { carry: k < 3 ? 'egg' : null }));
        f.player = ant(19, 10, 'r');
        scene(g, f, 96, 48, 2, now, () => crumbs(20, 10));
      } },
  };

  // pickJob's card, small: the four jobs as the game lists them (the queen's
  // room can't go this high up, so it's greyed, as in the game)
  function jobCard(g, h) {
    g.fillStyle = 'rgba(30,20,10,.55)'; g.fillRect(0, 0, 200, 120);
    g.fillStyle = '#fff8ea'; g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.fillRect(28, 6, 144, 90); g.strokeRect(28, 6, 144, 90);
    g.fillStyle = '#2a1a10'; g.font = '700 7px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(WORDS.ask, 36, 17);
    const at = [[34, 26], [102, 26], [34, 60], [102, 60]];
    Object.entries(JOBS).forEach(([j, J], i) => {
      const [x, y] = at[i], off = j === 'queen', press = j === 'nursery' && h && h.down;
      g.globalAlpha = off ? .45 : 1;
      g.fillStyle = press ? '#ffe9a8' : '#fff8ea'; g.strokeStyle = '#d9b26a'; g.lineWidth = 2; g.fillRect(x, y, 64, 30); g.strokeRect(x, y, 64, 30);
      const s = sprite(J.pic); g.drawImage(s, x + 5, y + 15 - s.height, s.width * 2, s.height * 2);
      g.fillStyle = '#2a1a10'; g.font = '700 6px sans-serif'; g.fillText(J.name, x + 18, y + (off ? 11 : 15));
      if (off) { g.font = '5.5px sans-serif'; g.fillText(WORDS.deeper, x + 18, y + 21); }
      g.globalAlpha = 1;
    });
  }

  const ORDER = ['walk', 'dig', 'carry', 'feed', 'room', 'trail', 'jobs', 'queen', 'grow', 'larvae', 'trails', 'rooms', 'trash', 'you'];
  const pages = () => ORDER.map(id => ({ ...WORDS.pages[id], ...SCENES[id] }));
  return { WORDS, SCENES, ORDER, pages };
})();

// The book goes in the game's own card (Ant Farm's cards aren't on RDG.card
// yet). Whatever was in the card is set aside whole, listeners and all, and
// put back on Close, so it opens from the title screen, Pick your ants, the
// ? help or Menu and comes back to where it was (Bread's way).
let howSaved = null;
function openHow() {
  if (howSaved) return;
  const card = $('#card'), cover = $('#cover');
  if (!$('#help').hidden) toggleHelp(false);
  held.clear(); hold = null; stick.letGo();
  howSaved = { nodes: [...card.childNodes], hidden: cover.hidden, focus: document.activeElement };
  card.replaceChildren(); cover.hidden = false;
  const host = document.createElement('div'); card.append(host);
  RDG.book({ w: 200, h: 120, scale: 2, pages: HOWTO.pages(), labels: HOWTO.WORDS.labels, onClose: closeHow }).show(host, 0);
}
function closeHow() {
  if (!howSaved) return;
  const { nodes, hidden, focus } = howSaved; howSaved = null;
  $('#card').replaceChildren(...nodes); $('#cover').hidden = hidden;
  if (focus && focus.isConnected) focus.focus({ preventScroll: true }); else if (hidden) cv.focus?.();
}
RDG.howto(() => openHow());
