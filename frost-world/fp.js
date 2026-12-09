// Frost Runes: the tangle, discovered in first person (version 2, slice 2a).
// Randi, 8 Dec, after version 1: going forward along a line and then seeing
// it all again from above was "too easy"; she wanted to turn left and right,
// "a true doom type first person". So this is a ray caster on the tangle's
// grid (W.AREAS.tangle): one ray per pixel column, walls textured from
// wallTex, the floor and the canopy cast row by row, fog closing in at
// TUNE.fog tiles, and everything else drawn as upright sprites clipped by
// each column's wall distance. The rules (FW.castRay, FW.slide) are tested
// under node; this file draws and plays.
VIEWS.first = (() => {
  const W = FW_WORLD, TUNE = W.TUNE, A = W.AREAS.tangle, VW = 320, VH = 180;
  // The horizon sits above the middle: you're tiny, so there's more ground
  // than canopy close by. EYE is your eye height and TALL the moss's, in
  // tiles; PROJ turns a tile at distance 1 into pixels.
  const HZ = 80, EYE = .35, TALL = 2, PROJ = (VW / 2) / Math.tan(TUNE.fov * Math.PI / 360);
  const FOG = [30, 40, 62];
  let P = { x: A.start.x + .5, y: A.start.y + .5, ang: A.start.ang }, walkT = 0, waitLetGo = false, wallHits = 0, readNoted = false;
  let zbuf = new Float32Array(VW), seenT = 0, seenNew = false, scenery = null;
  const sun = () => FW.sun(S);
  const R = A.room, inRoom = (x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
  const roomArea = { w: R.w, h: R.h };
  // only the room is under open sky; the corridors are deep shade, where
  // nothing melts in 2a (warmth by depth comes in 2c)
  const melts = (c, x, y) => c !== 'crystal_rainbow' && inRoom(x, y) && FW.lit(roomArea, x - R.x, y - R.y, sun());
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= A.w || y >= A.h) ? 'm' : A.rows[y][x];

  function enter(at) {
    const p = at || A.start;
    P = { x: p.x + .5, y: p.y + .5, ang: p.ang != null ? p.ang : Math.PI / 2 };
    wallHits = 0; readNoted = false;
    // the key that walked you in means something else here, so the walk
    // waits for it to be let go (version 1 learned this the hard way)
    waitLetGo = true;
    if (!scenery) buildScenery();
    makeBeetles();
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
    else if (o.kind === 'drop') { if (give(o.d.id, o.d.n, () => {})) S.drops.tangle = (S.drops.tangle || []).filter(d => d !== o.d); }
    else if (o.kind === 'icewall') {
      if (!FW.count(S, 'frost_pick')) { SFX.no(); return msg('needPick'); }
      if (!FW.work(S)) { SFX.no(); return msg('tooTired'); }
      wallHits++; hud();
      if (wallHits >= TUNE.pickHits) { FW.open(S, 'icewall'); FW.note(S, 'smash'); SFX.crack(); save(); }
      else { SFX.hit(); }
    } else if (o.kind === 'bridge') { msg('bridgeCant'); if (!readNoted) { readNoted = true; FW.note(S, 'read'); save(); } }
  }

  // ---------- Moving ----------
  // Up and down walk, left and right turn (no sidestep); on a phone the
  // stick's sideways push turns and its up-down push walks. A held finger
  // turns on the screen's sides and walks in its middle.
  function step(dt) {
    let { x: ix, y: iy } = IN.dir();
    if (waitLetGo) { if (Math.abs(ix) > .2 || Math.abs(iy) > .2 || IN.point) { setPrompt(''); return; } waitLetGo = false; }
    if (!ix && !iy && IN.point) { ix = IN.point.x < 90 ? -1 : IN.point.x > 230 ? 1 : 0; iy = ix ? 0 : -1; }
    if (Math.abs(ix) > .2) P.ang += ix * (FX.reduce ? TUNE.turnSlow : TUNE.turn) * dt;
    if (Math.abs(iy) > .3) {
      const v = -Math.sign(iy) * TUNE.walk * FW.speed(S) * dt * Math.min(1, Math.abs(iy) * 1.3);
      const ox = P.x, oy = P.y, q = FW.slide(A, S, P.x, P.y, Math.cos(P.ang) * v, Math.sin(P.ang) * v, TUNE.radius);
      P.x = q.x; P.y = q.y;
      const moved = Math.hypot(P.x - ox, P.y - oy);
      if (moved) { walkT += dt; const wasE = S.energy >= TUNE.workEnergy; FW.walked(S, moved); if (wasE && S.energy < TUNE.workEnergy) msg('tired'); }
    }
    // the door at the top edge goes home
    if (P.y < .6 && A.exits.some(e => e.x === Math.floor(P.x))) { go('area:base'); return; }
    if (seenNew && (seenT += dt) > 2) { seenNew = false; seenT = 0; save(); }
    stepMore(dt);
    const o = reach(); setPrompt('');
    if (IN.act()) act(o);
  }
  // the beetle hooks in here (Task 5)
  let stepMore = () => {};

  // ---------- Drawing ----------
  function fogMix(c, d, i, a) {
    const k = Math.min(1, d / TUNE.fog), kk = k * k;
    a[i] = c[0] + (FOG[0] - c[0]) * kk; a[i + 1] = c[1] + (FOG[1] - c[1]) * kk; a[i + 2] = c[2] + (FOG[2] - c[2]) * kk; a[i + 3] = 255;
  }
  function floorCol(ch, wx, wy, lit) {
    const h = (((Math.floor(wx * 8) * 73856093) ^ (Math.floor(wy * 8) * 19349663)) >>> 0) % 97;
    if (ch === 'x') return [11, 7, 6];
    if (ch === 'o' || ch === 'c') return h < 5 ? (lit ? [214, 190, 150] : [214, 232, 240]) : h % 3 ? [74, 54, 41] : [90, 68, 51];
    if (h < 4) return [214, 232, 240];   // frost specks
    return h % 4 ? [82, 62, 48] : [92, 70, 54];
  }
  function draw(g) {
    const p = sun(), ca = Math.cos(P.ang), sa = Math.sin(P.ang), half = Math.tan(TUNE.fov * Math.PI / 360);
    const img = g.createImageData(VW, VH), a = img.data, roomHere = inRoom(Math.floor(P.x), Math.floor(P.y));
    // the floor and the canopy, cast row by row
    const lx = ca + sa * half, ly = sa - ca * half, rx = ca - sa * half, ry = sa + ca * half;   // the view's left and right edges
    for (let y = 0; y < VH; y++) {
      if (y === HZ) continue;
      const below = y > HZ, dist = (below ? EYE : TALL - EYE) * PROJ / Math.abs(y - HZ);
      const sx = (rx - lx) * dist / VW, sy = (ry - ly) * dist / VW;
      let wx = P.x + lx * dist, wy = P.y + ly * dist;
      for (let x = 0; x < VW; x++, wx += sx, wy += sy) {
        const i = (y * VW + x) * 4;
        if (dist > TUNE.fog) { a[i] = FOG[0]; a[i + 1] = FOG[1]; a[i + 2] = FOG[2]; a[i + 3] = 255; continue; }
        const tx = Math.floor(wx), ty = Math.floor(wy), ch = tileAt(tx, ty), lit = inRoom(tx, ty) && FW.lit(roomArea, tx - R.x, ty - R.y, p);
        let c;
        if (below) c = floorCol(ch, wx, wy, lit);
        else if (inRoom(tx, ty)) c = lit ? [210, 150, 120] : [52, 60, 96];   // open sky over the room
        else { const h = (((Math.floor(wx * 6) * 83492791) ^ (Math.floor(wy * 6) * 19349663)) >>> 0) % 61; c = h < 2 ? [207, 227, 238] : h < 9 ? [34, 48, 24] : [20, 30, 18]; }   // the canopy: dark, frost-specked (parity stripes read as zigzags)
        fogMix(c, dist, i, a);
      }
    }
    // the walls, one ray a column
    const fresh = [];
    for (let x = 0; x < VW; x++) {
      const cam = (x / VW - .5) * 2, ang = P.ang + Math.atan(cam * half);
      const r = FW.castRay(A, S, P.x, P.y, ang, TUNE.fog);
      const d = r.d * Math.cos(ang - P.ang);
      zbuf[x] = r.ch ? d : TUNE.fog;
      // what you see becomes known (every fourth column is plenty)
      if (x % 4 === 0) for (let k = .3; k < Math.min(r.d, TUNE.fog); k += .5) { const tx = Math.floor(P.x + Math.cos(ang) * k), ty = Math.floor(P.y + Math.sin(ang) * k); if (!FW.isSeen(S, tx, ty)) { FW.see(S, tx, ty); fresh.push(1); } }
      if (!r.ch) continue;
      const tex = wallTex(r.ch, r.ch === 'i' ? wallHits : 0), top = Math.round(HZ - (TALL - EYE) * PROJ / d), bot = Math.round(HZ + EYE * PROJ / d);
      const tu = Math.min(tex.w - 1, Math.floor(r.u * tex.w)), shade = r.side ? .78 : 1;
      for (let y = Math.max(0, top); y < Math.min(VH, bot); y++) {
        const tv = Math.min(tex.h - 1, Math.floor((y - top) / (bot - top) * tex.h)), ti = (tv * tex.w + tu) * 4, i = (y * VW + x) * 4;
        fogMix([tex.d[ti] * shade, tex.d[ti + 1] * shade, tex.d[ti + 2] * shade], d, i, a);
      }
    }
    if (fresh.length) seenNew = true;
    g.putImageData(img, 0, 0);
    // sprites, far to near, clipped by the walls
    const glows = [], list = [], bob = !FX.reduce && walkT ? Math.sin(walkT * 9) * 1.5 : 0;
    // growth right beside you would fill the view, so scenery starts half a tile out
    let o_near = 0;
    // what A would act on gets white corners, in place of a line of words
    // (Randi, 8 Dec: "take moss fiber might not needed either")
    const tgt = reach(), tp = tgt && tgt.kind !== 'icewall' ? (tgt.b || tgt) : null;
    const corners = (x0, y0, w, h) => markCorners(g, x0, y0, w, h);
    const place = (wx, wy, hTiles, lift, pic, extra) => {
      const dx = wx - P.x, dy = wy - P.y, depth = dx * ca + dy * sa; if (depth < (o_near || .15) || depth > TUNE.fog) return;
      const side = -dx * sa + dy * ca, sx = VW / 2 + side / depth * PROJ;
      list.push({ depth, f: () => {
        const ph = hTiles * PROJ / depth, pw = ph * pic.width / pic.height, base = HZ + (EYE - lift) * PROJ / depth + bob;
        const x0 = Math.round(sx - pw / 2), y0 = Math.round(base - ph);
        for (let c = Math.max(0, x0); c < Math.min(VW, x0 + pw); c++) {
          if (zbuf[c] < depth) continue;
          const u = Math.floor((c - x0) / pw * pic.width);
          g.drawImage(pic, u, 0, 1, pic.height, c, y0, 1, Math.round(ph));
        }
        // fog over the sprite
        const k = Math.min(1, depth / TUNE.fog) ** 2; if (k > .05) { g.fillStyle = `rgba(${FOG.join(',')},${k})`; for (let c = Math.max(0, x0); c < Math.min(VW, x0 + pw); c++) if (zbuf[c] >= depth) g.fillRect(c, y0, 1, Math.round(ph)); }
        extra && extra(sx, base, ph, depth);
        if (tp && Math.abs(tp.x - wx) < .01 && Math.abs(tp.y - wy) < .01) corners(x0, y0, Math.round(pw), Math.round(ph));
      } });
    };
    o_near = .5;
    scenery.forEach(o => {
      if (o.kind === 'hang') return place(o.x, o.y, .9 * o.size, TALL - .9 * o.size, hangSprite(o.v));
      const h = { frond: .9, lichen: .55, stalk: .7, mound: .2 }[o.kind] * o.size;
      place(o.x, o.y, h, 0, layer(o.kind, Math.round(h * 60), false, o.v));
    });
    o_near = 0;
    things().forEach(o => {
      if (o.kind === 'bridge') return place(o.x, o.y, .35, -.05, PIX.bridge());
      if (o.kind === 'crystal' || (o.kind === 'find' && W.ITEMS[o.idr].kind === 'crystal') || o.kind === 'drop' && W.ITEMS[o.d.id].kind === 'crystal') {
        const id = o.c ? o.c.id : o.idr || o.d.id, m = o.c && melts(id, o.c.x, o.c.y), it = W.ITEMS[id];
        return place(o.x, o.y, m ? .12 : .28, 0, m ? PIX.dew() : crystalArt(it.color), m ? null : (sx, base, ph) => glows.push({ x: sx, y: base - ph / 2, r: (it.rarity === 'rainbow' ? 2.2 : 1.2) * ph, rgb: PAL.glow[it.color], a: it.rarity === 'rainbow' ? .45 : .3 }));
      }
      place(o.x, o.y, .22, 0, itemPic(o.idr || o.d.id));
    });
    drawMore(place, glows);
    list.sort((p1, p2) => p2.depth - p1.depth).forEach(o => o.f());
    // the light: only the room gets the sunrise bands, the corridors stay shade
    const f0 = roomHere ? (1 - (P.x - R.x) / R.w) * .55 + ((P.y - R.y) / R.h) * .45 : 9;
    FX.sunBands(px, roomHere ? p : 0, (sx, sy) => f0 + (sy / 180) * .08 - (sx / 320) * .06);
    // a sting is a red flash at the edges instead of a line of text (Randi,
    // 8 Dec: "the game to be a game")
    if (sting > 0) { const g2 = px.getContext('2d'), gr = g2.createRadialGradient(160, 90, 40, 160, 90, 190); gr.addColorStop(0, 'rgba(200,30,40,0)'); gr.addColorStop(1, `rgba(200,30,40,${(sting / .4 * .55).toFixed(2)})`); g2.fillStyle = gr; g2.fillRect(0, 0, 320, 180); }
    return { lens: 'strong', glows, motes: roomHere, at: (sx, sy) => f0 + (sy / 180) * .08 - (sx / 320) * .06 };
  }
  // the beetle adds its sprite here (Task 5)
  let drawMore = () => {};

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
    FW.frostbit(S).concat(Object.keys(S.beetles).filter(b => S.beetles[b] === 'saved')).forEach((bid, n) => {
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
    if (!FW.count(S, 'frost_pick')) { SFX.no(); return msg('needPick'); }
    if (!FW.work(S)) { SFX.no(); return msg('tooTired'); }
    b.hits++; b.flash = .15; SFX.hit(); hud();
    if (b.hits >= TUNE.pickHits) {
      S.drops.tangle = S.drops.tangle || [];
      FW.smash(S, b.id).forEach((d, i) => S.drops.tangle.push({ id: d.id, n: d.n, x: b.x + (i - .5) * .4, y: b.y }));
      beetles = beetles.filter(x => x !== b); SFX.crack(); save();
    }
  }
  function stepBeetles(dt) {
    sting = Math.max(0, sting - dt);
    beetles.forEach(b => {
      b.flash = Math.max(0, b.flash - dt);
      const d = Math.hypot(P.x - b.x, P.y - b.y), wasSeen = b.seen > 0;
      const eye = !b.plain && FW.sees(A, S, b, P.x, P.y), leash = FW.chase(b, home, P.x, P.y, eye, roundR);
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
  stepMore = dt => stepBeetles(dt);
  // the beetle in reach comes before anything else you face
  const reachThing = reach;
  reach = () => { const b = facingBeetle(); return b ? { kind: 'beetle', b } : reachThing(); };
  const actThing = act;
  act = o => o && o.kind === 'beetle' ? (FW.canFree(o.b, P, bSunny(o.b)) ? null : hitBeetle(o.b)) : actThing(o);
  drawMore = (place, glows) => beetles.forEach(b => {
    let rel = Math.atan2(P.y - b.y, P.x - b.x) - b.ang; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    const view = Math.abs(rel) < Math.PI / 4 ? 'front' : Math.abs(rel) > 3 * Math.PI / 4 ? 'back' : 'side';
    const pic = spr((b.plain ? 'beetle_' : 'beetle_frost_') + view, { flip: view === 'side' && rel > 0 });
    place(b.x, b.y, .5, 0, pic, (sx, base, ph, depth) => {   // half a tile tall: at .32 it read as a bug on the floor, not a danger
      if (!b.plain && view === 'front') [-1, 1].forEach(s => glows.push({ x: sx + s * ph * .32, y: base - ph * .45, r: Math.max(3, ph * .25), rgb: '126,240,255', a: Math.min(.9, 1.4 / depth) }));
      if (b.ring > 0) { const g = px.getContext('2d'); g.strokeStyle = '#f4fbff'; g.lineWidth = 1; g.beginPath(); g.arc(sx, base - ph - 6, 5, -Math.PI / 2, -Math.PI / 2 + b.ring * Math.PI * 2); g.stroke(); }
    });
  });

  return {
    enter, step, draw, pos: () => ({ x: +P.x.toFixed(2), y: +P.y.toFixed(2), ang: +P.ang.toFixed(2) }),
    hook(o) { if (o.step) stepMore = o.step; if (o.draw) drawMore = o.draw; },
    get P() { return P; }, get beetles() { return beetles; }, inRoom,   // for checking from the console
  };
})();
