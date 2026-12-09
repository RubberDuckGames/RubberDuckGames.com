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
  function resume(s) { s.t = 0; s.today = {}; }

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
  const walked = (s, tiles) => { s.energy = Math.max(0, s.energy - W.TUNE.walkEnergyPerTile * tiles); };
  const speed = s => s.energy < W.TUNE.workEnergy ? W.TUNE.tiredSpeed : 1;
  function eat(s, id) {
    const e = W.ITEMS[id] && W.ITEMS[id].energy;
    if (!e || !remove(s, id, 1)) return false;
    s.energy = Math.min(W.TUNE.energyMax, s.energy + e); return true;
  }
  function hurt(s, n) { s.health = Math.max(0, s.health - n); return s.health <= 0; }

  // ---------- Frostbit beetles ----------
  // Whatever you did to one lasts; new frostbite creeps in every few days
  // once none is left (DESIGN.md, after the builder check).
  const knownBeetles = s => [...new Set([...Object.values(W.AREAS).flatMap(a => (a.beetles || []).map(b => b.id)), ...Object.keys(s.beetles)])];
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
    if (s.spread % W.TUNE.spreadDays === 0 && !frostbit(s).length) s.beetles['b' + (knownBeetles(s).length + 1)] = 'frostbit';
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
  const fresh = s => s && s.v === 2 ? s : newSave();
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
  function sees(a, s, b, px, py) {
    const T = W.TUNE, d = Math.hypot(px - b.x, py - b.y);
    if (d > T.beetleRange) return false;
    let off = Math.atan2(py - b.y, px - b.x) - b.ang;
    while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
    if (Math.abs(off) > T.beetleCone * Math.PI / 180) return false;
    for (let k = .3; k < d; k += .2) { const x = b.x + (px - b.x) * k / d, y = b.y + (py - b.y) * k / d; if (blocksSight(a, s, Math.floor(x), Math.floor(y))) return false; }
    return true;
  }
  // It chases only while it sees you and you're near its home; past the
  // leash it gives up and goes back, so it never gets lost in the tangle.
  // round is how far its round reaches from home; the leash counts from there.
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
    canCraft, craft, sell, buy, work, walked, speed, eat, hurt,
    beetle, frostbit, smash, free, spreadFrost, note, beetleStep, canFree, behind,
    solidAt, castRay, slide, sees, chase, fresh, see, isSeen, found, mapSeg, take, isTaken, open, isOpen, endDay,
  };
})();
if (typeof module === 'object') module.exports = FW;
