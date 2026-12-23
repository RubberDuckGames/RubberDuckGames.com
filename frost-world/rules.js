// Frost Runes: the rules. No DOM, so they run under node --test
// (tests/frost-world/, outside the game folder so they're never released).
// The data comes in through use(world): game.js passes FW_WORLD, the tests
// require world.js.
const FW = (() => {
  let W = null;
  const use = world => { W = world; };

  // ---------- The save ----------
  // What lasts is in here and is saved per file (DESIGN.md: what you do
  // stays; only the crystals and the frost come back each dawn).
  function newSave() {
    const T = W.TUNE, b = W.AREAS.base;
    return {
      v: 2, day: 1, t: 0,
      health: T.healthMax, energy: T.energyMax, money: T.money,
      pack: { slots: T.packSlots, items: Array(T.packSlots).fill(null) },
      quick: Array(T.quickSlots).fill(null),
      mapped: {}, seen: {}, taken: {}, opened: {}, today: {}, beetles: {}, drops: {}, spread: 0,
      prints: [], marks: {}, runes: {}, pages: {}, foes: {},
      counts: { smash: 0, save: 0, read: 0, craft: 0, sneak: 0, find: 0 },
      upgrades: {}, stash: {},
      where: { area: 'base', x: b.start.x, y: b.start.y },
    };
  }

  // ---------- The pack ----------
  // Stacks of up to TUNE.stack; returns how many fitted, so a full pack
  // leaves the rest where it was.
  function add(s, id, n = 1) {
    const max = W.TUNE.stack, items = s.pack.items;
    let left = n;
    for (const it of items) if (left && it && it.id === id && it.n < max) { const k = Math.min(max - it.n, left); it.n += k; left -= k; }
    for (let i = 0; i < items.length && left; i++) if (!items[i]) { const k = Math.min(max, left); items[i] = { id, n: k }; left -= k; }
    return n - left;
  }
  // Room for one more of id: a free space or a stack of it with space. Checked
  // before work is spent (the 2a review: with a full pack, each A on a moss
  // spot cost energy and gave nothing).
  const hasRoom = (s, id) => s.pack.items.some(it => !it || (it.id === id && it.n < W.TUNE.stack));
  const count = (s, id) => s.pack.items.reduce((a, it) => a + (it && it.id === id ? it.n : 0), 0);
  function remove(s, id, n = 1) {
    if (count(s, id) < n) return false;
    const items = s.pack.items;
    for (let i = items.length - 1; i >= 0 && n; i--) {
      const it = items[i]; if (!it || it.id !== id) continue;
      const k = Math.min(it.n, n); it.n -= k; n -= k;
      if (!it.n) items[i] = null;
    }
    return true;
  }

  // ---------- The morning ----------
  // The clock only runs while you're playing: a card open or the tab hidden
  // holds the sun where it is.
  function tick(s, dt, paused) { if (!paused) s.t = Math.min(W.TUNE.morningSec, s.t + dt); }
  const sun = s => s.t / W.TUNE.morningSec;
  // The sun comes in from the top right, so its light reaches that corner
  // first and the bottom left last (the line the mockup drew).
  const lit = (a, x, y, p) => (1 - x / a.w) * .55 + (y / a.h) * .45 < p;

  // Park-Miller, the generator the kit's tiles use.
  const rng = seed => { let n = (seed >>> 0) % 2147483647 || 1; return () => (n = n * 16807 % 2147483647) / 2147483647; };
  const hash = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
  // This dawn's crystals in an area: the same all day, new each day. Open
  // spots are mostly clear; hard-to-reach ones hold the pastels and, now
  // and then, a rainbow.
  function crystals(s, areaId) {
    const a = W.AREAS[areaId]; if (!a || !a.crystalSpots) return [];
    const r = rng(s.day * 1009 + hash(areaId));
    return a.crystalSpots.map((p, i) => {
      const roll = r(), pick = W.PASTELS[Math.floor(r() * W.PASTELS.length)];
      const id = p.tier === 'hard' ? (roll < .2 ? 'crystal_rainbow' : pick) : (roll < .7 ? 'crystal_clear' : pick);
      return { key: `${areaId}:c${i}`, x: p.x, y: p.y, id };
    }).filter(c => !s.today[c.key]);
  }
  // A rainbow crystal holds in the sun (the mockup kept it); the rest melt to dew.
  const melted = (a, c, p) => c.id !== 'crystal_rainbow' && lit(a, c.x, c.y, p);
  const takeToday = (s, key) => { s.today[key] = true; };
  // A reload, or a new dawn: the morning starts again, nothing lasting changes.
  function resume(s) { s.t = 0; s.today = {}; s.prints = []; }

  // ---------- Crafting and trading ----------
  const recipe = rid => W.RECIPES.find(r => r.id === rid);
  function canCraft(s, rid) {
    const r = recipe(rid); if (!r) return false;
    if (r.upgrade && s.upgrades[r.upgrade]) return false;
    return Object.entries(r.needs).every(([id, n]) => count(s, id) >= n);
  }
  const roomFor = (s, id) => s.pack.items.some(it => !it || (it.id === id && it.n < W.TUNE.stack));
  // Returns where the made thing went: 'pack', 'stash' (the pack was still
  // full after the materials were used; the bench sits beside the stash) or
  // 'upgrade'. It used to refuse when the pack was full before the materials
  // came out, which greyed out Make with everything a pick needs in hand.
  function craft(s, rid) {
    if (!canCraft(s, rid)) return false;
    const r = recipe(rid);
    Object.entries(r.needs).forEach(([id, n]) => remove(s, id, n));
    let to = 'upgrade';
    if (r.makes) { to = 'pack'; if (!add(s, r.makes, 1)) { s.stash[r.makes] = (s.stash[r.makes] || 0) + 1; to = 'stash'; } }
    if (r.upgrade === 'pack') {
      s.upgrades.pack = true; s.pack.slots = W.TUNE.packSlotsBig;
      while (s.pack.items.length < s.pack.slots) s.pack.items.push(null);
    }
    s.counts.craft++;
    return to;
  }
  function sell(s, id, n = 1) {
    if (!remove(s, id, n)) return 0;
    const got = W.ITEMS[id].sell * n; s.money += got; return got;
  }
  function buy(s, id) {
    const it = W.SHOP.find(x => x.id === id);
    if (!it || s.money < it.price || !roomFor(s, id)) return false;
    s.money -= it.price; add(s, id, 1); return true;
  }

  // ---------- Energy and health ----------
  // Out of energy you can still walk home, slowly; you just can't work.
  function work(s) { if (s.energy < W.TUNE.workEnergy) return false; s.energy -= W.TUNE.workEnergy; return true; }
  // run is speed mode (22 Dec): faster, dearer, and off when you're tired.
  const tired = s => s.energy < W.TUNE.workEnergy;
  const walked = (s, tiles, run) => { s.energy = Math.max(0, s.energy - W.TUNE.walkEnergyPerTile * (run ? W.TUNE.runCost : 1) * tiles); };
  const speed = (s, run) => tired(s) ? W.TUNE.tiredSpeed : run ? W.TUNE.runSpeed : 1;
  function eat(s, id) {
    const e = W.ITEMS[id] && W.ITEMS[id].energy;
    if (!e || !remove(s, id, 1)) return false;
    s.energy = Math.min(W.TUNE.energyMax, s.energy + e); return true;
  }
  function hurt(s, n) { s.health = Math.max(0, s.health - n); return s.health <= 0; }

  // ---------- Frostbit beetles ----------
  // Whatever you did to one lasts; new frostbite creeps in every few days
  // once none is left (DESIGN.md, after the builder check).
  const knownBeetles = s => [...new Set([...Object.values(W.AREAS).flatMap(a => (a.beetles || []).map(b => b.id)), ...((W.ROAD && W.ROAD.beetles) || []).map(b => b.id), ...Object.keys(s.beetles)])];
  // the road's beetle (2b build 2) is its own: the tangle leaves it out, and
  // it neither stops nor numbers the tangle's new frostbite
  const roadBeetle = id => !!(W.ROAD && W.ROAD.beetles.some(b => b.id === id));
  const beetle = (s, id) => s.beetles[id] || 'frostbit';
  const frostbit = s => knownBeetles(s).filter(id => beetle(s, id) === 'frostbit');
  function smash(s, id) {
    s.beetles[id] = 'smashed'; s.counts.smash++;
    const r = rng(s.day * 31 + hash(id));
    return [{ id: 'crystal_clear', n: 2 }, { id: W.PASTELS[Math.floor(r() * W.PASTELS.length)], n: 1 }];
  }
  function free(s, id) { s.beetles[id] = 'saved'; s.counts.save++; }
  function spreadFrost(s) {
    s.spread++;
    const tangle = knownBeetles(s).filter(id => !roadBeetle(id));
    if (s.spread % W.TUNE.spreadDays === 0 && !frostbit(s).some(id => !roadBeetle(id))) s.beetles['b' + (tangle.length + 1)] = 'frostbit';
  }
  // Up close, frame by frame (top.js draws it and says what happened). The
  // first version chased to your exact spot, stung every second and knocked
  // you back only if no wall was behind you, so with your back to a wall it
  // sat on you until you fainted (Randi, 8 Dec). Now it stops short, and
  // after a sting it backs off and waits before the next.
  const turnFrom = (b, x, y) => { let a = Math.atan2(y - b.y, x - b.x) - b.ang; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return Math.abs(a); };
  const behind = (b, p) => turnFrom(b, p.x, p.y) > 100 * Math.PI / 180;
  const canFree = (b, p, sunny) => !b.plain && Math.hypot(p.x - b.x, p.y - b.y) < 1.4 && (behind(b, p) || !!sunny);
  function bugMove(b, tx, ty, v, dt, solid, stop = 0, face = true) {
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d <= stop + .05) return true;
    const st = Math.min(d - stop, v * dt), nx = b.x + dx / d * st, ny = b.y + dy / d * st;
    if (face) b.ang = Math.atan2(dy, dx);
    if (!solid(Math.floor(nx), Math.floor(b.y))) b.x = nx;
    if (!solid(Math.floor(b.x), Math.floor(ny))) b.y = ny;
    return d - stop < .1;
  }
  // Walking its round: a straight line to the next point, so a block or a
  // pillar in the way could hold it there for good (found by the 2a review:
  // 42 stuck in 400 starts in the room). Barely moving for a second, it
  // gives up on that point and heads for the next.
  function roundStep(b, v, dt, solid) {
    const [tx, ty] = b.route[b.ri], x0 = b.x, y0 = b.y;
    const there = bugMove(b, tx + .5, ty + .5, v, dt, solid);
    b.stuck = Math.hypot(b.x - x0, b.y - y0) < v * dt * .25 ? (b.stuck || 0) + dt : 0;
    if (there || b.stuck > 1) { b.ri = (b.ri + 1) % b.route.length; b.stuck = 0; }
  }
  // o: { solid(tx, ty), sees, sunny, use }. Returns { stung, freed }.
  function beetleStep(b, p, dt, o) {
    const T = W.TUNE, out = { stung: false, freed: false };
    b.cool = Math.max(0, b.cool - dt); b.back = Math.max(0, (b.back || 0) - dt); b.calm = Math.max(0, (b.calm || 0) - dt);
    if (b.plain) { roundStep(b, .6, dt, o.solid); return out; }
    const slow = !!o.sunny;
    // after a sting it ignores you for a while and goes back to its round
    // (2a: in first person it saw you again the moment it stopped backing
    // off, and stung you down from the front all the same)
    if (o.sees && !b.calm) b.seen = 3; else b.seen = b.calm ? 0 : Math.max(0, b.seen - dt);
    // while you shatter its frost it holds still (the first try let it walk
    // off mid-ring, so freeing was all but impossible)
    if (b.ring > 0) { /* held */ }
    else if (b.back > 0) {   // backing away, still facing you
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1;
      bugMove(b, b.x + dx / d, b.y + dy / d, 1.2, dt, o.solid, 0, false);
      b.ang = Math.atan2(-dy, -dx);
    }
    else if (b.seen > 0) bugMove(b, p.x, p.y, slow ? 1.2 : 2.2, dt, o.solid, T.beetleStop);
    else roundStep(b, slow ? .5 : 1, dt, o.solid);
    if (o.use && canFree(b, p, slow)) {
      b.ring += dt / T.freeHold;
      if (b.ring >= 1) { b.ring = 0; out.freed = true; }
    } else b.ring = 0;
    if (Math.hypot(p.x - b.x, p.y - b.y) < T.beetleReach && b.cool <= 0 && !behind(b, p)) {
      b.cool = T.beetleCool; b.back = T.beetleBack; b.calm = T.beetleCalm; b.ring = 0; out.stung = true;
    }
    return out;
  }

  // What you've done, counted from version 1, so the five directions arrive
  // with a history (DESIGN.md).
  function note(s, what) { s.counts[what] = (s.counts[what] || 0) + 1; }

  // ---------- Version 2 saves and what you've seen ----------
  // Version 1 saves start fresh (Randi, 8 Dec: nobody but her had played
  // it, so carrying the old path's keys over wasn't worth it).
  // 2b added footprints and marks; a 2a save gets them empty.
  function fresh(s) {
    if (!(s && s.v === 2)) return newSave();
    if (!Array.isArray(s.prints)) s.prints = [];
    if (!s.marks) s.marks = {};
    if (!s.runes) s.runes = {};
    if (!s.pages) s.pages = {};
    if (!s.foes) s.foes = {};
    return s;
  }
  // The tangle remembers each tile you've seen, so the map can show the
  // places you've found and known ground can go side-on (slice 2b).
  const see = (s, x, y) => { s.seen[x + ',' + y] = true; };
  const isSeen = (s, x, y) => !!s.seen[x + ',' + y];
  function found(s, place) {
    if (place === 'journey') return !!s.mapped.journey;
    if (place === 'clearing') {
      const r = W.AREAS.tangle.room;
      return Object.keys(s.seen).some(k => { const [x, y] = k.split(',').map(Number); return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; });
    }
    return false;
  }
  // The log road to the peddler is marked found once walked to its end.
  const mapSeg = (s, seg) => { s.mapped[seg] = true; };
  // Finds and the ice wall are kept by name.
  const take = (s, key) => { s.taken[key] = true; };
  const isTaken = (s, key) => !!s.taken[key];
  const open = (s, key) => { s.opened[key] = true; };
  const isOpen = (s, key) => !!s.opened[key];

  // ---------- First person: rays, walking, sight ----------
  // a: an area ({ w, h, rows }). The canyon (x) is low: it stops your feet,
  // not your eyes. The ice wall is solid until it's opened.
  function tileIn(a, x, y) { return x < 0 || y < 0 || x >= a.w || y >= a.h ? 'm' : a.rows[y][x]; }
  function solidAt(a, s, x, y) {
    const ch = tileIn(a, Math.floor(x), Math.floor(y));
    if (ch === 'i') return !isOpen(s, 'icewall');
    return W.SOLID.includes(ch);
  }
  const blocksSight = (a, s, tx, ty) => { const ch = tileIn(a, tx, ty); return ch !== 'x' && (ch === 'i' ? !isOpen(s, 'icewall') : W.SOLID.includes(ch)); };
  // Grid stepping (DDA) from (x, y) along ang to the first tile that blocks
  // sight, up to max tiles. d is the straight distance (the view corrects
  // the fisheye); u is where along the wall face it hit, for the texture.
  function castRay(a, s, x, y, ang, max) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let tx = Math.floor(x), ty = Math.floor(y);
    const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9));
    let nx = (dx < 0 ? x - tx : tx + 1 - x) * ddx, ny = (dy < 0 ? y - ty : ty + 1 - y) * ddy;
    let low = null;
    for (;;) {
      let d, side;
      if (nx < ny) { d = nx; nx += ddx; tx += sx; side = 0; } else { d = ny; ny += ddy; ty += sy; side = 1; }
      if (d > max) return { d: max, ch: null, u: 0, low, tx, ty };
      const ch = tileIn(a, tx, ty);
      if (ch === 'x') { if (!low) low = { d, tx, ty }; continue; }
      if (blocksSight(a, s, tx, ty)) {
        const hx = x + dx * d, hy = y + dy * d;
        let u = side ? hx - Math.floor(hx) : hy - Math.floor(hy);
        if ((side === 0 && dx < 0) || (side === 1 && dy > 0)) u = 1 - u;
        return { d, ch, u, low, tx, ty, side };
      }
    }
  }
  // Move by (dx, dy) keeping r from any solid tile; x and y are tried apart,
  // so pushing into a wall at an angle slides you along it.
  function slide(a, s, x, y, dx, dy, r) {
    const clear = (px, py) => !solidAt(a, s, px - r, py - r) && !solidAt(a, s, px + r, py - r) && !solidAt(a, s, px - r, py + r) && !solidAt(a, s, px + r, py + r);
    if (clear(x + dx, y)) x += dx;
    if (clear(x, y + dy)) y += dy;
    return { x, y };
  }
  // The beetle sees you inside its cone, within range, with nothing tall
  // between (it sees over the canyon).
  // Running is loud: it's seen from farther off, and heard up close from any
  // side, but never through a wall.
  const seenAt = run => W.TUNE.beetleRange * (run ? W.TUNE.runSeen : 1);
  function sees(a, s, b, px, py, run) {
    const T = W.TUNE, d = Math.hypot(px - b.x, py - b.y);
    if (d > seenAt(run)) return false;
    let off = Math.atan2(py - b.y, px - b.x) - b.ang;
    while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
    if (Math.abs(off) > T.beetleCone * Math.PI / 180 && !(run && d < T.hear)) return false;
    for (let k = .3; k < d; k += .2) { const x = b.x + (px - b.x) * k / d, y = b.y + (py - b.y) * k / d; if (blocksSight(a, s, Math.floor(x), Math.floor(y))) return false; }
    return true;
  }
  // the same on the road, which is a line: in front of it, or loud and near
  function roadSees(b, x, run) {
    const d = Math.abs(x - b.x), ahead = Math.sign(Math.cos(b.ang)) === Math.sign(x - b.x);
    return ahead ? d < seenAt(run) : !!run && d < W.TUNE.hear;
  }
  // It chases only while it sees you and you're near its home; past the
  // leash it gives up and goes back, so it never gets lost in the tangle.
  // round is how far its round reaches from home; the leash counts from there.
  // ---------- First person in 3D (2b, build 1) ----------
  // fwd is forward, side is right (90° clockwise of the facing, y down);
  // a diagonal is no faster than walking straight.
  function move(a, s, p, fwd, side, dt, run) {
    const n = Math.hypot(fwd, side); if (!n) return 0;
    const k = W.TUNE.walk * speed(s, run) * dt * Math.min(1, n) / n;
    const c = Math.cos(p.ang), sn = Math.sin(p.ang);
    const dx = (c * fwd - sn * side) * k, dy = (sn * fwd + c * side) * k;
    const q = slide(a, s, p.x, p.y, dx, dy, W.TUNE.radius), d = Math.hypot(q.x - p.x, q.y - p.y);
    p.x = q.x; p.y = q.y; return d;
  }
  const look = (pitch, d) => Math.max(-W.TUNE.lookMax, Math.min(W.TUNE.lookMax, pitch + d));
  // Footprints show the way you came (Randi, 8 Dec: lost, with no way back).
  function stepPrint(s, x, y, ang) {
    const P = s.prints || (s.prints = []), last = P[P.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) < W.TUNE.printGap) return false;
    const r = v => Math.round(v * 100) / 100;
    P.push({ x: r(x), y: r(y), a: r(ang), t: r(s.t) });
    if (P.length > W.TUNE.printMax) P.splice(0, P.length - W.TUNE.printMax);
    return true;
  }
  const printAlpha = (s, p) => Math.max(W.TUNE.printMin, 1 - (s.t - p.t) / W.TUNE.morningSec);
  // A mark is seen when it's near and in the middle of the view, up or down;
  // the eye is .35 tiles up, a root's underside 1.4.
  // a and s, when given, make it need a clear view: the first mark sits
  // just behind the ice wall and was found through it (review, 9 Dec)
  function lookingAt(p, pitch, m, a, s) {
    const mx = m.x + .5, my = m.y + .5, d = Math.hypot(mx - p.x, my - p.y);
    if (d > W.TUNE.markReach) return false;
    if (a && d > .3 && castRay(a, s, p.x, p.y, Math.atan2(my - p.y, mx - p.x), d - .5).ch) return false;
    const lim = 20 * Math.PI / 180, wrap = v => { while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; return v; };
    if (d > .3 && Math.abs(wrap(Math.atan2(my - p.y, mx - p.x) - p.ang)) > lim) return false;
    const up = Math.atan2((m.on === 'roof' ? 1.4 : 0) - .35, d);
    return Math.abs(up - pitch) <= lim;
  }
  // ---------- Sorrel's pages (22 Dec) ----------
  const hasPage = (s, id) => !!s.pages[id];
  function takePage(s, id) { if (s.pages[id]) return false; s.pages[id] = true; note(s, 'read'); return true; }
  const pagesHere = (s, area) => W.PAGES.filter(p => p.area === area && !s.pages[p.id]);
  // The pages up to the last one found, in order, so a missing one is a gap;
  // what comes after isn't hinted at, and there's no count.
  function journal(s) {
    let last = -1; W.PAGES.forEach((p, i) => { if (s.pages[p.id]) last = i; });
    return W.PAGES.slice(0, last + 1).map(p => ({ id: p.id, have: hasPage(s, p.id) }));
  }
  // What became of the friend a page names: 'whole' once freed (a second
  // picture), 'torn' if smashed, 'plain' until then or with no friend in it.
  // Worked out when it's read, so freeing the friend later mends the story.
  function pageState(s, id) {
    const p = W.PAGES.find(q => q.id === id), st = p && p.friend && s.beetles[p.friend];
    return st === 'saved' ? 'whole' : st === 'smashed' ? 'torn' : 'plain';
  }

  // ---------- The moth and the spider (22 Dec) ----------
  // They have no names, so another comes along spreadDays after you freed or
  // smashed one. Kept apart from the beetles, whose list feeds the clearing.
  function foe(s, id) { const f = s.foes[id]; return !f || s.day - f.day >= W.TUNE.spreadDays ? 'frostbit' : f.st; }
  function smashFoe(s, id) {
    s.foes[id] = { st: 'smashed', day: s.day }; s.counts.smash++;
    const r = rng(s.day * 31 + hash(id));
    return [{ id: 'crystal_clear', n: 1 }, { id: W.PASTELS[Math.floor(r() * W.PASTELS.length)], n: 1 }];
  }
  function freeFoe(s, id) { s.foes[id] = { st: 'saved', day: s.day }; s.counts.save++; }
  const holdToFree = (f, use, dt) => { f.ring = use ? f.ring + dt / W.TUNE.freeHold : 0; if (f.ring < 1) return false; f.ring = 0; return true; };

  // The moth: { x, y, z } on the road, y up. Running calls it, and it comes
  // faster than you walk; quiet, it loses you. Stand still and it settles in
  // front of you, which is when A frees it or B hits it.
  // p: { x, y, z, face, span }. o: { loud, moving, still (seconds), use }.
  function newMoth(R, m) { const [l, x] = m.spots[0], sp = roadSpan(R, l); return { id: m.id, from: m.from, to: m.to, spots: m.spots.map(([l, x]) => { const s = roadSpan(R, l); return { x, y: s.y + .55, z: s.z }; }), si: 1, x, y: sp.y + .55, z: sp.z, hunt: 0, landed: 0, rest: 0, calm: 0, ring: 0, hits: 0, flash: 0, face: 1 }; }
  function mothStep(m, p, dt, o) {
    const T = W.TUNE, out = { stung: false, freed: false }, clamp = x => Math.max(m.from, Math.min(m.to, x));
    ['rest', 'calm'].forEach(k => { m[k] = Math.max(0, m[k] - dt); });
    const fly = (x, y, z, v) => {
      const dx = clamp(x) - m.x, dy = y - m.y, dz = z - m.z, d = Math.hypot(dx, dy, dz), k = d ? Math.min(1, v * dt / d) : 0;
      m.x += dx * k; m.y += dy * k; m.z += dz * k; if (Math.abs(dx) > .05) m.face = Math.sign(dx);
      return d < .08;
    };
    const drift = () => { const s = m.spots[m.si]; if (fly(s.x, s.y, s.z, T.mothSlow)) m.si = (m.si + 1) % m.spots.length; };
    if (m.plain) { drift(); return out; }
    const d = Math.hypot(p.x - m.x, p.z - m.z), fits = f => { const x = p.x + f * .8; return x <= p.span.to && x >= p.span.from && x === clamp(x); };
    if (m.landed > 0) {
      if (o.loud || o.moving) { m.landed = 0; m.ring = 0; m.rest = 1; }
      else { out.freed = holdToFree(m, o.use, dt); if (!m.ring) m.landed = Math.max(0, m.landed - dt); if (!m.landed) m.rest = T.mothRest; return out; }
    }
    m.hunt = m.calm ? 0 : o.loud && d < T.mothHear ? T.mothKeeps : o.still > .1 ? 0 : Math.max(0, m.hunt - dt);   // stop, and it has nothing to follow
    if (m.hunt > 0) {
      fly(p.x, p.y + .3, p.z, T.mothFast);
      if (Math.hypot(p.x - m.x, p.z - m.z) < .4) { out.stung = true; m.hunt = 0; m.calm = T.mothCalm; }
    } else if (!m.calm && !m.rest && o.still >= T.mothStill && d < T.mothNear && [p.face, -p.face].some(fits)) {
      // in front of you, or behind if the layer or its own stretch ends there
      const side = fits(p.face) ? p.face : -p.face;
      if (fly(p.x + side * .8, p.y, p.z, T.mothSlow * 1.6)) { m.landed = T.mothSits; m.face = -side; }
    } else drift();
    return out;
  }

  // Is the spider on screen? It was the roof marks' test at first (lookingAt),
  // which is shorter and aims at the roof, so one you could plainly see from
  // three tiles still dropped on you (review, 22 Dec). Its middle hangs 1.09
  // up; a little inside the view's edges, as far as the fog, never through
  // walls.
  function seesSpider(p, pitch, sp, a, s) {
    const dx = sp.x - p.x, dy = sp.y - p.y, d = Math.hypot(dx, dy); if (d > W.TUNE.fog) return false;
    let off = Math.atan2(dy, dx) - p.ang; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
    if (d > .3 && Math.abs(off) > 28 * Math.PI / 180) return false;
    if (Math.abs(Math.atan2(1.09 - .35, d) - pitch) > 19 * Math.PI / 180) return false;
    return d < .3 || !castRay(a, s, p.x, p.y, Math.atan2(dy, dx), d).ch;
  }
  // The spider hangs over one tile. Walk under it unseen and it drops; look
  // up at it first and it holds still while you pass; cut its thread (B) and
  // it lies stunned, to free or hit. Running, it hears you and drops faster
  // (at first you could always outrun it). p: { x, y }. o: { looked, use, loud }.
  const newSpider = s => ({ id: s.id, x: s.x + .5, y: s.y + .5, st: 'up', t: 0, shy: 0, calm: 0, ring: 0, hits: 0, flash: 0, h: 1 });
  function cutThread(s) { s.st = 'stunned'; s.t = W.TUNE.spiderStun; s.ring = 0; }
  function spiderStep(s, p, dt, o) {
    const T = W.TUNE, out = { stung: false, freed: false }, d = Math.hypot(p.x - s.x, p.y - s.y);
    s.calm = Math.max(0, s.calm - dt); s.shy = o.looked ? T.spiderShy : Math.max(0, s.shy - dt); s.t = Math.max(0, s.t - dt);
    if (s.plain) { s.h = Math.min(1, s.h + dt * .8); return out; }
    if (s.st === 'up') { if (!s.shy && !s.calm && d < T.spiderDrop) { s.st = 'drop'; s.t = T.spiderFall * (o.loud ? .4 : 1); } }
    else if (s.st === 'drop') { if (!s.t) { s.st = 'low'; s.t = T.spiderLow; out.stung = d < T.spiderDrop + .15; } }
    else if (s.st === 'low') { if (!s.t) { s.st = 'up'; s.calm = T.spiderCalm; } }
    else {
      if (o.use && d < T.foeReach + .1) { s.t = Math.max(s.t, .1); out.freed = holdToFree(s, true, dt); } else s.ring = 0;
      if (!s.t) { s.st = 'up'; s.calm = T.spiderCalm; }
    }
    // its height, for the drawing: 1 is the roof, 0 the floor
    const want = { up: 1, drop: .25, low: .25, stunned: 0 }[s.st];
    s.h += Math.sign(want - s.h) * Math.min(Math.abs(want - s.h), dt * (want < s.h ? 2.4 : .8));
    return out;
  }

  // ---------- The road (2b build 2) ----------
  // A layer's span; 'path' is the path itself, at height 0.
  const roadSpan = (R, layer) => layer === 'path' ? { from: R.from, to: R.to, z: R.z, y: 0 } : R.layers[layer];
  // Walk along the layer you're on, as far as its ends. s, when given, slows
  // you when tired as walking anywhere does. Returns how far you went.
  function roadMove(R, p, dx, dt, s, run) {
    const sp = roadSpan(R, p.layer), x0 = p.x, k = Math.max(-1, Math.min(1, dx));
    p.x = Math.max(sp.from, Math.min(sp.to, p.x + k * W.TUNE.walk * (s ? speed(s, run) : 1) * dt));
    return Math.abs(p.x - x0);
  }
  // The way you're standing on, if it goes the way you pressed: up goes in to
  // a deeper layer, down comes out to a nearer one. With no dir (A), the
  // nearest that goes anywhere.
  function roadWay(R, p, dir) {
    let best = null, bd = W.TUNE.wayReach;
    R.ways.forEach(w => {
      const d = Math.abs(p.x - w.x), go = w.a === p.layer ? 'up' : w.b === p.layer ? 'down' : '';
      if (!go || d >= bd || (dir && dir !== go)) return;
      bd = d; best = { to: go === 'up' ? w.b : w.a, x: w.x, dir: go };
    });
    return best;
  }
  // The camera for a depth z and height y on the road: beside the path on the
  // path, and part of the way in, and up, with you in a layer, focused on
  // where you are. It stayed with the path at first, and one layer back you
  // were a smudge behind the bushes (22 Dec). The shares are ours; it has to stay
  // under the tangle's sky, a sheet 2.6 up over everything (fp3d.js).
  function roadCam(R, cam, at) {
    const z = R.z - cam.back + (at.z - R.z) * .5, y = cam.y + at.y * .4;
    return { z, y, focus: Math.hypot(at.z - z, y - at.y) };
  }
  const roadShaft = (R, p) => p.layer === 'path' ? R.shafts.find(s => Math.abs(p.x - s.x) < W.TUNE.wayReach) || null : null;
  // One press takes one way, so holding it doesn't carry you through both
  // layers: a latch, armed while up or down is under .3, that says which way
  // you push past .6. Whoever takes a way sets armed to false, and it waits to
  // be let go. It used to disarm by itself on the press, so holding Up while
  // you walked to a way did nothing (22 Dec); before that, an edge between two
  // frames never fired for a thumbstick (review, 20 Dec). st is { armed }.
  function roadIntent(st, y) {
    const a = Math.abs(y);
    if (a < .3) { st.armed = true; return null; }
    if (a <= .6 || !st.armed) return null;
    return y > 0 ? 'down' : 'up';
  }
  // Up in a shaft lands you a tile inside the opening, facing in; on the
  // opening's own tile you were back out onto the road the next frame
  // (review, 20 Dec).
  // Which way the world's x runs on screen for a camera turned yaw (three.js:
  // a camera's right is (cos yaw, 0, -sin yaw)): 1 if +x is to the screen's
  // right, -1 if it's to the left. The road's camera looks toward the tangle
  // (+z), so +x is on the left there, and the first road walked you the
  // wrong way on screen (Randi, 20 Dec: "you get stuck backwards walking or
  // where the controls are flipped in the side scroll").
  const screenRight = yaw => Math.cos(yaw) < 0 ? -1 : 1;
  const shaftLanding = sh => ({ x: sh.tx, y: 1 });
  // The swing between the road's side view and your eyes in the tangle: one
  // camera move from pose a to pose b, k from 0 to 1, eased in and out, the
  // turn the short way round.
  function swing(a, b, k) {
    if (k <= 0) return { ...a }; if (k >= 1) return { ...b };
    const e = k * k * (3 - 2 * k), l = (p, q) => p + (q - p) * e;
    let d = b.yaw - a.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    return { x: l(a.x, b.x), y: l(a.y, b.y), z: l(a.z, b.z), yaw: a.yaw + d * e, pitch: l(a.pitch, b.pitch) };
  }
  function readRune(s, id) { if (!s.runes) s.runes = {}; if (s.runes[id]) return false; s.runes[id] = true; note(s, 'read'); return true; }
  // A spotted mark with a cache shows it until it's taken; it's back at dawn.
  const caches = (a, s) => (a.marks || []).filter(m => m.cache && s.marks && s.marks[m.id] && !s.today['cache:' + m.id])
    .map(m => ({ key: 'cache:' + m.id, x: m.x, y: m.y, id: m.cache.id, n: m.cache.n }));
  function spotMark(s, id) { if (!s.marks) s.marks = {}; if (s.marks[id]) return false; s.marks[id] = true; note(s, 'read'); return true; }

  const chase = (b, home, px, py, seen, round = 0) => seen && Math.hypot(px - home.x, py - home.y) <= round + W.TUNE.beetleLeash ? 'chase' : 'home';

  // ---------- The day's end ----------
  // Sun-up, the bed, or fainting. Fainting costs half of what you carried
  // (tools kept), as in Stardew; nothing is lost for good otherwise.
  function endDay(s, fainted) {
    const lost = [];
    if (fainted) s.pack.items.forEach(it => {
      if (!it || W.ITEMS[it.id].kind === 'tool') return;
      const keep = Math.ceil(it.n * W.TUNE.faintKeep), gone = it.n - keep;
      if (gone) { const l = lost.find(x => x.id === it.id); l ? l.n += gone : lost.push({ id: it.id, n: gone }); it.n = keep; }
    });
    s.day++; s.health = W.TUNE.healthMax; s.energy = W.TUNE.energyMax;
    resume(s);
    s.where = { area: 'base', x: W.AREAS.base.spots.bed.x, y: W.AREAS.base.spots.bed.y + 1 };
    spreadFrost(s);
    return { day: s.day, fainted: !!fainted, lost };
  }

  return {
    use, newSave, add, remove, count, hasRoom, tick, sun, lit, crystals, melted, takeToday, resume, rng, hash,
    canCraft, craft, sell, buy, work, walked, speed, tired, roadSees, eat, hasPage, takePage, pagesHere, journal, pageState, foe, smashFoe, freeFoe, newMoth, mothStep, newSpider, seesSpider, cutThread, spiderStep, hurt,
    beetle, frostbit, smash, free, spreadFrost, note, beetleStep, canFree, behind,
    swing, screenRight, shaftLanding, roadSpan, roadMove, roadWay, roadCam, roadShaft, roadIntent, readRune, caches, roadBeetle,
    solidAt, castRay, slide, sees, chase, fresh, move, look, stepPrint, printAlpha, lookingAt, spotMark, see, isSeen, found, mapSeg, take, isTaken, open, isOpen, endDay,
  };
})();
if (typeof module === 'object') module.exports = FW;
