// Frost Runes: the tangle, discovered in first person.
// Slice 2a (8 Dec) drew it with a ray caster here; Randi found it "2D
// trying to be 3D", so 2b build 1 (9 Dec) draws it in real 3D in fp3d.js
// (three.js) and this file only plays: walking with a sidestep, looking up
// and down, footprints, pickups, the ice wall and the beetle. The rules
// (FW.move, FW.look, FW.slide, FW.sees) are tested under node. fp3d.js
// hands its drawing in through drawWith; until it has, the view is fog.
VIEWS.first = (() => {
  const W = FW_WORLD, TUNE = W.TUNE, A = W.AREAS.tangle, VW = 320, VH = 180;
  const FOG = [30, 40, 62];
  let P = { x: A.start.x + .5, y: A.start.y + .5, ang: A.start.ang, pitch: 0 }, walkT = 0, waitLetGo = false, wallHits = 0, readNoted = false;
  let seenT = 0, seenNew = false, scenery = null, lookT = 0, drawer = null;
  const sun = () => FW.sun(S);
  const R = A.room, inRoom = (x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
  const roomArea = { w: R.w, h: R.h };
  // only the room is under open sky; the corridors are deep shade, where
  // nothing melts in 2a (warmth by depth comes in 2c)
  const melts = (c, x, y) => c !== 'crystal_rainbow' && inRoom(x, y) && FW.lit(roomArea, x - R.x, y - R.y, sun());
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= A.w || y >= A.h) ? 'm' : A.rows[y][x];

  function enter(at) {
    const p = at || A.start;
    P = { x: p.x + .5, y: p.y + .5, ang: p.ang != null ? p.ang : Math.PI / 2, pitch: 0 };
    wallHits = 0; readNoted = false;
    // the key that walked you in means something else here, so the walk
    // waits for it to be let go (version 1 learned this the hard way)
    waitLetGo = true;
    if (!scenery) buildScenery();
    makeBeetles(); makeSpiders();
  }
  // Growth along the corridor walls and strands hanging over the trail: the
  // same every time, a few per floor tile, kept off the middle so you walk
  // through them rather than into them.
  function buildScenery() {
    scenery = []; const r = FW.rng(FW.hash('tangle') + 11);
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
      const ch = tileAt(x, y); if (ch !== '.' && ch !== 'o') continue;
      const n = ch === 'o' ? (r() < .25 ? 1 : 0) : 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const roll = r(), kind = roll < .45 ? 'frond' : roll < .6 ? 'lichen' : roll < .72 ? 'stalk' : roll < .82 ? 'mound' : 'hang';
        // push toward a wall side if there is one
        let ox = r(), oy = r();
        if (kind !== 'hang') { if ('mljk'.includes(tileAt(x - 1, y))) ox = .12 + r() * .2; else if ('mljk'.includes(tileAt(x + 1, y))) ox = .68 + r() * .2; if ('mljk'.includes(tileAt(x, y - 1))) oy = .12 + r() * .2; else if ('mljk'.includes(tileAt(x, y + 1))) oy = .68 + r() * .2; }
        scenery.push({ kind, x: x + ox, y: y + oy, v: Math.floor(r() * 3), size: .6 + r() * .6 });
      }
    }
  }

  // ---------- What's here ----------
  function things() {
    const out = [];
    FW.crystals(S, 'tangle').forEach(c => out.push({ kind: 'crystal', c, x: c.x + .5, y: c.y + .5 }));
    A.resSpots.forEach((r, i) => { const key = `tangle:r${i}`; if (!S.today[key]) out.push({ kind: 'res', key, idr: r.id, x: r.x + .5, y: r.y + .5 }); });
    A.finds.forEach(f => { if (!FW.isTaken(S, f.name)) out.push({ kind: 'find', key: f.name, idr: f.id, n: f.n, x: f.x + .5, y: f.y + .5 }); });
    if (FW.isOpen(S, 'icewall') && !FW.isTaken(S, 'rainbowBehind')) out.push({ kind: 'find', key: 'rainbowBehind', idr: A.behind.id, n: 1, x: A.behind.x + .5, y: A.behind.y + .5 });
    (S.drops.tangle || []).forEach(d => out.push({ kind: 'drop', d, x: d.x, y: d.y }));
    // a cache under a mark you've spotted, the twin of a rune on the road
    FW.caches(A, S).forEach(c => out.push({ kind: 'cache', key: c.key, idr: c.id, n: c.n, x: c.x + .5, y: c.y + .5 }));
    FW.pagesHere(S, 'tangle').forEach(p => out.push({ kind: 'page', key: 'page:' + p.id, id: p.id, x: p.x + .5, y: p.y + .5 }));
    out.push({ kind: 'bridge', x: A.bridge.x + .5, y: A.bridge.y + .2 });
    return out;
  }
  // the ice wall counts as a thing when it's the tile you face
  function facingTile() { return { x: Math.floor(P.x + Math.cos(P.ang) * .8), y: Math.floor(P.y + Math.sin(P.ang) * .8) }; }
  let reach = function () {
    const f = facingTile();
    if (tileAt(f.x, f.y) === 'i' && !FW.isOpen(S, 'icewall')) return { kind: 'icewall' };
    let best = null, bd = TUNE.reach;
    things().forEach(o => {
      const dx = o.x - P.x, dy = o.y - P.y, d = Math.hypot(dx, dy);
      let off = Math.atan2(dy, dx) - P.ang; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
      const near = o.kind === 'bridge' ? d < 1.4 : d < bd;
      if (near && Math.abs(off) < Math.PI / 6) { bd = d; best = o; }
    });
    return best;
  }
  function give(idr, n, then) {
    const got = FW.add(S, idr, n);
    if (!got) { SFX.no(); msg('packFull'); return false; }
    then(); save(); hud();
    W.ITEMS[idr].rarity === 'rainbow' ? SFX.rare() : idr === 'dew' ? SFX.dew() : SFX.take();
    msg('gotThing', { n: got, what: itemName(idr) }); return true;
  }
  let act = function (o) {
    if (!o) return;
    if (o.kind === 'crystal') { const m = melts(o.c.id, o.c.x, o.c.y); give(m ? 'dew' : o.c.id, 1, () => { FW.takeToday(S, o.c.key); FW.note(S, 'find'); }); }
    else if (o.kind === 'res') { if (!FW.hasRoom(S, o.idr)) { SFX.no(); return msg('packFull'); } if (!FW.work(S)) { SFX.no(); return msg('tooTired'); } give(o.idr, 1, () => FW.takeToday(S, o.key)); }
    else if (o.kind === 'find') give(o.idr, o.n, () => { FW.take(S, o.key); FW.note(S, 'find'); });
    else if (o.kind === 'cache') give(o.idr, o.n, () => { FW.takeToday(S, o.key); FW.note(S, 'find'); });
    else if (o.kind === 'drop') { if (give(o.d.id, o.d.n, () => {})) S.drops.tangle = (S.drops.tangle || []).filter(d => d !== o.d); }
    else if (o.kind === 'page') findPage(o.id);
    else if (o.kind === 'bridge') { msg('bridgeCant'); if (!readNoted) { readNoted = true; FW.note(S, 'read'); save(); } }
  }

  // B, the forceful button (the controls standard, 19 Dec): the frost pick.
  // Until then A swung it too, at whatever was in reach.
  let hit = function (o) {
    if (!o || o.kind !== 'icewall') return;
    if (!FW.count(S, 'frost_pick')) { SFX.no(); return msg('needPick'); }
    if (!FW.work(S)) { SFX.no(); return msg('tooTired'); }
    wallHits++; hud();
    if (wallHits >= TUNE.pickHits) { FW.open(S, 'icewall'); FW.note(S, 'smash'); SFX.crack(); save(); }
    else { SFX.hit(); }
  };

  // ---------- Moving ----------
  // The standard first-person controls (Randi, 9 Dec): IN.walk gives
  // forward, sidestep and the arrow keys' turn; IN.look the mouse, Page
  // Up/Down, the right stick or a finger dragging on the view.
  function step(dt) {
    const w = IN.walk(), lk = IN.look(dt);
    if (waitLetGo) { if (Math.abs(w.fwd) > .2 || Math.abs(w.side) > .2 || w.turn) { setPrompt(''); return; } waitLetGo = false; }
    P.ang += w.turn * (FX.reduce ? TUNE.turnSlow : TUNE.turn) * dt + lk.yaw;
    P.pitch = FW.look(P.pitch, lk.pitch);
    if (Math.abs(w.fwd) > .3 || Math.abs(w.side) > .3) {
      const moved = FW.move(A, S, P, Math.abs(w.fwd) > .3 ? w.fwd : 0, Math.abs(w.side) > .3 ? w.side : 0, dt, IN.run);
      if (moved) {
        walkT += dt * FW.speed(S, IN.run); FW.walked(S, moved, IN.run);
        FW.stepPrint(S, P.x, P.y, P.ang);
      }
    }
    // a mark is found by looking at it, up or down
    (A.marks || []).forEach(m => { if (FW.lookingAt(P, P.pitch, m, A, S) && FW.spotMark(S, m.id)) { SFX.rare(); save(); } });
    // what you see becomes known, for the map (the ray caster did this as it drew)
    if ((lookT += dt) > .25) { lookT = 0; seeAround(); }
    // the door at the top edge goes home
    // the openings on the top edge come out onto the road, by their shafts of
    // light, the camera swinging back out from your eyes (2b build 2)
    if (P.y < .6) { const ex = A.exits.find(e => e.x === Math.floor(P.x)); if (ex) { go('road', { x: ex.at, layer: 'path', swingFrom: window.FP3D && FP3D.tanglePose ? FP3D.tanglePose(P) : null }); return; } }
    if (seenNew && (seenT += dt) > 2) { seenNew = false; seenT = 0; save(); }
    stepMore(dt);
    const o = reach(); setPrompt('');
    if (IN.act()) act(o);
    if (IN.hit()) hit(o);
    showWords(o, o && (o.kind === 'spider' ? o.b.st === 'stunned' : o.kind === 'beetle' && FW.canFree(o.b, P, bSunny(o.b))));
  }
  function seeAround() {
    const half = TUNE.fov * Math.PI / 360;
    for (let i = 0; i <= 16; i++) {
      const ang = P.ang - half + (2 * half) * i / 16, r = FW.castRay(A, S, P.x, P.y, ang, TUNE.fog);
      for (let k = .3; k < Math.min(r.d, TUNE.fog); k += .5) { const tx = Math.floor(P.x + Math.cos(ang) * k), ty = Math.floor(P.y + Math.sin(ang) * k); if (!FW.isSeen(S, tx, ty)) { FW.see(S, tx, ty); seenNew = true; } }
    }
  }
  // the beetle hooks in here (Task 5)
  let stepMore = () => {};

  // ---------- Drawing ----------
  // fp3d.js draws the 3D view and then calls overlay for what lies on top
  // of the picture: the sunrise bands in the room and a sting's red flash.
  function overlay(glows) {
    const p = sun(), roomHere = inRoom(Math.floor(P.x), Math.floor(P.y));
    const f0 = roomHere ? (1 - (P.x - R.x) / R.w) * .55 + ((P.y - R.y) / R.h) * .45 : 9;
    const at = (sx, sy) => f0 + (sy / 180) * .08 - (sx / 320) * .06;
    FX.sunBands(px, roomHere ? p : 0, at);
    // a sting is a red flash at the edges instead of a line of text (Randi,
    // 8 Dec: "the game to be a game")
    if (sting > 0) { const g2 = px.getContext('2d'), gr = g2.createRadialGradient(160, 90, 40, 160, 90, 190); gr.addColorStop(0, 'rgba(200,30,40,0)'); gr.addColorStop(1, `rgba(200,30,40,${(sting / .4 * .55).toFixed(2)})`); g2.fillStyle = gr; g2.fillRect(0, 0, 320, 180); }
    return { lens: 'strong', glows, motes: roomHere, at };
  }
  function draw(g) {
    if (drawer) return drawer(g);
    g.fillStyle = 'rgb(30,40,62)'; g.fillRect(0, 0, VW, VH);
    return overlay([]);
  }

  // ---------- The frostbit beetle, face to face (Task 5) ----------
  // It walks its round in the room. FW.beetleStep (shared with the version
  // 1 clearing fix of 8 Dec) does the chase, stopping short, the sting and
  // backing off; here it sees only in its cone (FW.sees) and only near its
  // home (FW.chase), so past the leash it loses you and goes back instead
  // of getting lost in the tangle. Its eyes glow through the fog.
  let beetles = [], sneakNoted = false, sting = 0;
  const route = A.beetles[0].route, home = { x: route.reduce((a, r) => a + r[0], 0) / route.length + .5, y: route.reduce((a, r) => a + r[1], 0) / route.length + .5 };
  const roundR = Math.max(...route.map(r => Math.hypot(r[0] + .5 - home.x, r[1] + .5 - home.y)));
  function makeBeetles() {
    beetles = []; sneakNoted = false;
    FW.frostbit(S).concat(Object.keys(S.beetles).filter(b => S.beetles[b] === 'saved')).filter(bid => !FW.roadBeetle(bid)).forEach((bid, n) => {
      const r = n % 2 ? route.slice().reverse() : route;
      beetles.push({ id: bid, x: r[0][0] + .5, y: r[0][1] + .5, route: r, ri: 1, ang: 0, seen: 0, hits: 0, ring: 0, cool: 0, back: 0, flash: 0, told: false, plain: FW.beetle(S, bid) === 'saved' });
    });
  }
  const bSunny = b => inRoom(Math.floor(b.x), Math.floor(b.y)) && FW.lit(roomArea, Math.floor(b.x) - R.x, Math.floor(b.y) - R.y, sun());
  const solidTile = (tx, ty) => FW.solidAt(A, S, tx, ty);
  function facingBeetle() {
    let best = null, bd = TUNE.reach;
    beetles.forEach(b => { if (b.plain) return; const d = Math.hypot(b.x - P.x, b.y - P.y); let off = Math.atan2(b.y - P.y, b.x - P.x) - P.ang; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI; if (d < bd && Math.abs(off) < Math.PI / 5) { bd = d; best = b; } });
    return best;
  }
  function hitBeetle(b) {
    if (pickHit(b, 'tangle', i => ({ x: b.x + (i - .5) * .4, y: b.y }))) beetles = beetles.filter(x => x !== b);
  }
  function stepBeetles(dt) {
    sting = Math.max(0, sting - dt);
    const w = IN.walk(), loud = IN.run && Math.hypot(w.fwd, w.side) > .3;   // running on the spot isn't
    beetles.forEach(b => {
      b.flash = Math.max(0, b.flash - dt);
      const d = Math.hypot(P.x - b.x, P.y - b.y), wasSeen = b.seen > 0;
      const eye = !b.plain && FW.sees(A, S, b, P.x, P.y, loud), leash = FW.chase(b, home, P.x, P.y, eye, roundR);
      if (Math.hypot(P.x - home.x, P.y - home.y) > roundR + TUNE.beetleLeash) b.seen = 0;   // past the leash it forgets you
      if (eye && leash === 'chase' && !wasSeen) { SFX.no(); }
      if (!b.plain && !sneakNoted && !b.seen && d < 2.5 && FW.behind(b, P)) { sneakNoted = true; FW.note(S, 'sneak'); }
      const r = FW.beetleStep(b, P, dt, { solid: solidTile, sees: eye && leash === 'chase', sunny: !b.plain && bSunny(b), use: IN.use() });
      if (r.freed) { FW.free(S, b.id); b.plain = true; SFX.rare(); save(); }
      if (r.stung) {
        b.told = false; sting = .4; SFX.hurt(); FW.hurt(S, TUNE.beetleHit); save(); hud();
        const k = .8 / Math.max(.1, d), q = FW.slide(A, S, P.x, P.y, (P.x - b.x) * k, (P.y - b.y) * k, TUNE.radius);
        P.x = q.x; P.y = q.y;
      }
    });
  }
  // ---------- The thread spider (22 Dec) ----------
  // Over one tile of the trail. FW.spiderStep has its rules: unseen, it drops
  // on you; looked at, it holds still a while; B cuts its thread.
  let spiders = [];
  function makeSpiders() {
    spiders = A.spiders.filter(s => FW.foe(S, s.id) !== 'smashed').map(s => Object.assign(FW.newSpider(s), { foe: true, plain: FW.foe(S, s.id) === 'saved' }));
  }
  const seesSpider = s => FW.seesSpider(P, P.pitch, s, A, S);
  function stepSpiders(dt) {
    const w = IN.walk(), loud = IN.run && Math.hypot(w.fwd, w.side) > .3;
    spiders.forEach(s => {
      s.flash = Math.max(0, s.flash - dt);
      const was = s.shy > 0, r = FW.spiderStep(s, P, dt, { loud, looked: s.st === 'up' && seesSpider(s), use: IN.use() && facingSpider() === s });
      if (!was && s.shy > 0 && !s.plain) SFX.dew();
      if (r.freed) { FW.freeFoe(S, s.id); s.plain = true; s.st = 'up'; SFX.rare(); save(); }
      if (r.stung) { sting = .4; SFX.hurt(); FW.hurt(S, TUNE.beetleHit); save(); hud(); }
    });
  }
  // on its thread you have to be looking up at it, or facing it once it has
  // dropped; stunned, it's on the floor in front of you
  function facingSpider() {
    return spiders.find(s => {
      if (s.plain) return false;
      const dx = s.x - P.x, dy = s.y - P.y, d = Math.hypot(dx, dy);
      if (s.st === 'up') return d < 1.8 && seesSpider(s);
      let off = Math.atan2(dy, dx) - P.ang; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
      return d < TUNE.foeReach + .1 && (d < .45 || Math.abs(off) < Math.PI / 3);
    }) || null;
  }
  function hitSpider(s) {
    if (s.st !== 'stunned') { if (swingPick()) { FW.cutThread(s); SFX.crack(); hud(); } return; }
    if (pickHit(s, 'tangle', i => ({ x: s.x + (i - .5) * .4, y: s.y }))) spiders = spiders.filter(x => x !== s);
    else if (s.flash > 0) s.t = Math.max(s.t, 2);
  }
  stepMore = dt => { stepBeetles(dt); stepSpiders(dt); };
  // the beetle in reach comes before anything else you face
  const reachThing = reach;
  reach = () => { const b = facingBeetle(); if (b) return { kind: 'beetle', b }; const s = facingSpider(); return s ? { kind: 'spider', b: s } : reachThing(); };
  const actThing = act;
  // A at a beetle does nothing (held behind it, it frees it); B hits it
  act = o => o && (o.kind === 'beetle' || o.kind === 'spider') ? null : actThing(o);
  const hitThing = hit;
  hit = o => o && o.kind === 'beetle' ? hitBeetle(o.b) : o && o.kind === 'spider' ? hitSpider(o.b) : hitThing(o);
  return {
    enter, step, draw, overlay, things, melts, sun, inRoom,
    reach: () => reach(),
    drawWith(fn) { drawer = fn; },
    get ready() { return !!drawer; },
    scenery() { if (!scenery) buildScenery(); return scenery; },
    pos: () => ({ x: +P.x.toFixed(2), y: +P.y.toFixed(2), ang: +P.ang.toFixed(2), pitch: +P.pitch.toFixed(2) }),
    hook(o) { if (o.step) stepMore = o.step; },
    get P() { return P; }, get beetles() { return beetles; }, get spiders() { return spiders; }, get wallHits() { return wallHits; }, get walkT() { return walkT; },
    home, roundR,
  };
})();
