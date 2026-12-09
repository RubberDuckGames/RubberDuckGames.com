// Frost World: a path you haven't mapped, walked in first person (approach
// A in DESIGN.md). You are d tiles along a segment of PATH; the scenery and
// the segment's things sit at distances along it and are drawn far to near,
// each scaled by 1 / (z + .6) with the horizon at y 70. Reach a segment's
// far end and it's mapped: from then on it's seen from above.
VIEWS.first = (() => {
  const W = FW_WORLD, TUNE = W.TUNE, HZ = 70, CAMH = 44, LAT = 80;
  let sid = 's0', seg = null, tiles = [], n = 1, d = 0, dir = 1, startEnd = 0, scenery = [], wallHits = 0, readNoted = false, walkT = 0, forkPick = 0, waitLetGo = false;
  const PA = { w: W.PATH.w, h: W.PATH.h };
  const sun = () => FW.sun(S);

  function enter(id, fromEnd, keepDir) {
    sid = id; seg = W.PATH.segs[id]; tiles = W.segTiles(seg); n = tiles.length;
    d = fromEnd ? n - 1 : 0; dir = keepDir || (fromEnd ? -1 : 1); startEnd = fromEnd ? 1 : 0;
    wallHits = 0; readNoted = false; forkPick = 0;
    // the key that walked you in means something else here (down walked
    // south into the forest, and down walks back in first person), so the
    // walk waits for it to be let go
    waitLetGo = true;
    // the scenery: fronds, lichen, spore stalks and cups on both sides,
    // the same every time for a segment
    const r = FW.rng(FW.hash(id) + 11); scenery = [];
    // Randi, 8 Dec: "you can see too far, it's not tangled jungle of frost
    // enough". So twice as much growth, crowding the trail's edge, and frosted
    // strands hanging over the trail itself (`hang`); the fog closes in below.
    for (let k = 0; k < n * 18 + 24; k++) {
      const roll = r(), kind = roll < .4 ? 'frond' : roll < .55 ? 'lichen' : roll < .68 ? 'stalk' : roll < .76 ? 'cup' : roll < .86 ? 'mound' : 'hang';
      const side = r() < .5 ? -1 : 1;
      const lat = kind === 'hang' ? (r() - .5) * 2.4 : side * (kind === 'mound' ? .75 + r() * .5 : .7 + r() * 1.8);
      scenery.push({ kind, pos: -2 + r() * (n + 3), lat, v: Math.floor(r() * 3), size: .75 + r() * .6, seed: r() });
    }
    if (id === 's0' && !fromEnd && !S.mapped.s0) msg('firstPath');
  }
  // into the next segment, or up into the view from above if it's mapped
  function into(id, atEnd, keepDir) {
    if (FW.view(S, id) === 'top') { const tl = W.segTiles(W.PATH.segs[id]), p = atEnd ? tl[tl.length - 1] : tl[0]; here = 'path:' + id; VIEWS.top.enter('path', null, { x: p[0], y: p[1] }); mode = 'top'; return; }
    here = 'path:' + id; enter(id, atEnd, keepDir);
  }
  const parentOf = fork => Object.keys(W.PATH.segs).find(k => W.PATH.segs[k].to === fork);
  function mapIt() { if (!S.mapped[sid]) { FW.mapSeg(S, sid); msg('mapped'); save(); } }

  // the segment's things with their keys; a closed ice wall blocks the way
  function things() {
    return seg.things.map((th, j) => ({ ...th, key: FW.thingKey(sid, j), j })).filter(th => {
      if (th.kind === 'crystal' || th.kind === 'res') return !S.today['path:' + th.key];
      if (th.kind === 'find') return !FW.isTaken(S, th.key);
      if (th.kind === 'behind') return !FW.isTaken(S, th.key) && FW.isOpen(S, FW.thingKey(sid, th.j - 1));
      // a broken wall is gone: it shares its spot with what's behind it, and
      // left in, it stayed the nearest thing, so Space kept hitting it and the
      // rainbow behind could never be taken (Randi's first play, 8 Dec)
      if (th.kind === 'icewall') return !FW.isOpen(S, th.key);
      return true;
    });
  }
  const wall = () => things().find(th => th.kind === 'icewall' && !FW.isOpen(S, th.key));
  const zOf = pos => (pos - d) * dir;
  function reach() {
    let best = null, bz = 1.4;
    things().forEach(th => { const z = zOf(th.i); if (th.kind === 'bridge') { if (z > -.3 && z < 1.6 && z < bz) { bz = z; best = th; } return; } if (z > -.3 && z < bz && !(th.kind === 'behind' && wall())) { bz = z; best = th; } });
    return best;
  }
  const atFork = () => seg.to.startsWith('fork:') && dir === 1 && d >= n - 1.05;
  function promptNow() {
    if (atFork()) return t('doFork');
    const th = reach(); if (!th) return '';
    if (th.kind === 'icewall') return t('doWall');
    if (th.kind === 'bridge') return t('doRead');
    const [x, y] = tiles[th.i], melted = th.kind === 'crystal' && th.id !== 'crystal_rainbow' && FW.lit(PA, x, y, sun());
    return t('doTake', { what: itemName(melted ? 'dew' : th.id) });
  }
  function give(idr, n2, then) {
    const got = FW.add(S, idr, n2);
    if (!got) { SFX.no(); msg('packFull'); return false; }
    then(); save(); hud();
    W.ITEMS[idr].rarity === 'rainbow' ? SFX.rare() : idr === 'dew' ? SFX.dew() : SFX.take();
    msg('gotThing', { n: got, what: itemName(idr) }); return true;
  }
  function act() {
    const th = reach(); if (!th) return;
    if (th.kind === 'crystal') { const [x, y] = tiles[th.i], melted = th.id !== 'crystal_rainbow' && FW.lit(PA, x, y, sun()); give(melted ? 'dew' : th.id, 1, () => { FW.takeToday(S, 'path:' + th.key); FW.note(S, 'find'); }); }
    else if (th.kind === 'res') { if (!FW.work(S)) { SFX.no(); return msg('tooTired'); } give(th.id, 1, () => FW.takeToday(S, 'path:' + th.key)); }
    else if (th.kind === 'find' || th.kind === 'behind') give(th.id, th.n || 1, () => { FW.take(S, th.key); FW.note(S, 'find'); });
    else if (th.kind === 'icewall') {
      if (!FW.count(S, 'frost_pick')) { SFX.no(); return msg('needPick'); }
      if (!FW.work(S)) { SFX.no(); return msg('tooTired'); }
      wallHits++; hud();
      if (wallHits >= TUNE.pickHits) { FW.open(S, th.key); FW.note(S, 'smash'); SFX.crack(); msg('wallOpen'); save(); }
      else { SFX.hit(); msg('wallCrack'); }
    } else if (th.kind === 'bridge') { msg('bridgeCant'); if (!readNoted) { readNoted = true; FW.note(S, 'read'); save(); } }
  }

  function step(dt) {
    const { x: ix, y: iy } = IN.dir();
    let fx = ix, fy = iy;
    if (waitLetGo) { if (Math.abs(ix) > .2 || Math.abs(iy) > .2 || IN.point) { setPrompt(promptNow()); return; } waitLetGo = false; }
    if (!ix && !iy && IN.point) { fx = IN.point.x < 90 ? -1 : IN.point.x > 230 ? 1 : 0; fy = fx ? 0 : -1; }
    if (atFork()) {   // left or right picks a path; the openings sit at the sides
      const f = W.PATH.forks[seg.to.slice(5)];
      if (fx < -.5) { mapIt(); into(f.left, false, 1); return; }
      if (fx > .5) { mapIt(); into(f.right, false, 1); return; }
    }
    const v = 2 * FW.speed(S) * dt, was = d;
    if (fy < -.3) d += dir * v; else if (fy > .3) d -= dir * v;
    const w = wall(); if (w) { if (was <= w.i) d = Math.min(d, w.i - .8); else d = Math.max(d, w.i + .8); }
    const moved = Math.abs(d - was);
    if (moved) { walkT += dt; const wasE = S.energy >= TUNE.workEnergy; FW.walked(S, moved); if (wasE && S.energy < TUNE.workEnergy) msg('tired'); }
    const toward0 = (fy < -.3 && dir === -1) || (fy > .3 && dir === 1), towardN = (fy < -.3 && dir === 1) || (fy > .3 && dir === -1);
    // the far end: the clearing, a dead end, the canyon, or a fork
    if (d >= n - 1) {
      d = n - 1;
      if (towardN) {
        if (seg.to === 'area:clearing') { mapIt(); go('area:clearing'); return; }
        if (startEnd === 0) mapIt();
        if (seg.to === 'end' && dir === 1 && sid !== 's3') { dir = -1; msg('deadEnd'); }
      }
    }
    // the near end: back out to the nook, or into the path you came along
    if (d <= 0) {
      d = 0;
      if (toward0) {
        if (startEnd === 1) mapIt();
        if (seg.from === 'area:base') { go('area:base'); return; }
        const p = parentOf(seg.from); if (p) { into(p, true, dir); return; }
      }
    }
    if (IN.tap('e')) dir = -dir;   // Use turns you round
    setPrompt(promptNow());
    if (IN.act()) act();
  }

  // ---------- Drawing ----------
  const tileAtD = () => tiles[Math.max(0, Math.min(n - 1, Math.round(d)))];
  function atFn() { const [x, y] = tileAtD(), f0 = (1 - x / PA.w) * .55 + (y / PA.h) * .45; return (sx, sy) => f0 + (sy / 180) * .08 - (sx / 320) * .06; }
  const SEE = 4.2;   // tiles of sight through the fog
  // frosted strands hanging over the trail from growth above, drawn from the
  // top of the view down, longer the nearer they are
  function hangOver(g, q, o, lit) {
    const r = FW.rng(Math.floor(o.seed * 1e6)), n = 3 + Math.floor(r() * 5), len = (50 + o.size * 60) * q.s, w = Math.max(1, Math.round(q.s * 1.5));
    for (let i = 0; i < n; i++) {
      const x = Math.round(q.x + (r() - .5) * 70 * q.s), l = Math.round(len * (.5 + r() * .5)), sway = r() < .5 ? -1 : 1;
      for (let y = 0; y < l; y += w) {
        const xx = x + Math.round(Math.sin(y / (9 * q.s + 1)) * 2 * q.s * sway);
        g.fillStyle = y > l - 3 * w ? '#e8f4fa' : (y / w) % 5 === 0 ? (lit ? '#9fc25a' : '#6f8f3a') : (lit ? '#7a9a44' : '#4a6428');
        g.fillRect(xx, y, w, w);
        if ((y / w) % 7 === 3) { g.fillStyle = '#cfe3ee'; g.fillRect(xx + w, y, w, w); }
      }
    }
  }
  const proj = (lat, z) => { const s = 1 / (z + .6); return { x: 160 + lat * LAT * s, y: HZ + CAMH * s, s }; };
  function draw(g) {
    const p = sun(), lit = FW.lit(PA, ...tileAtD(), p), bob = !FX.reduce && walkT ? Math.round(Math.sin(walkT * 9)) : 0;
    // sky: the dark of the moss forest, warming as the sun comes up
    const sky = ['#141a2a', '#1c2236', '#252a3e', '#30304a', '#43384e'];
    for (let i = 0; i < 5; i++) { g.fillStyle = sky[i]; g.fillRect(0, i * 14, 320, 14); }
    if (p > .2) { g.fillStyle = `rgba(255,190,120,${Math.min(.25, (p - .2) * .4)})`; g.fillRect(0, 42, 320, 28); }
    // far forest: rounded moss hills with frost glints, not blocks
    const r = FW.rng(FW.hash(sid) + 3), ph = [r() * 6, r() * 6, r() * 6];
    for (let x = 0; x < 320; x++) {
      const h = Math.round(14 + 7 * Math.sin(x / 23 + ph[0]) + 5 * Math.sin(x / 9 + ph[1]) + 3 * Math.abs(Math.sin(x / 4 + ph[2])));
      g.fillStyle = '#1d2a16'; g.fillRect(x, HZ - h, 1, h);
      g.fillStyle = '#2b3c1c'; g.fillRect(x, HZ - h, 1, 2);
      if ((x * 37 + h * 11) % 29 === 0) { g.fillStyle = '#cfe3ee'; g.fillRect(x, HZ - h - 1, 1, 1); }
    }
    // ground, row by row: the trail, moss carpet either side, scrolling as you walk
    const img = g.getImageData(0, HZ, 320, 180 - HZ), a = img.data;
    for (let y = 0; y < 180 - HZ; y++) {
      const z = CAMH / (y + .5) - .6, wpos = d + dir * z, half = .55 * LAT / (z + .6), edge = half * 1.25;
      const gap = sid === 's3' && dir === 1 && z > (n - 1 - d) + .4;   // the canyon beyond the bridge's end
      const band = Math.floor(wpos * 3) & 1, row = Math.floor(wpos * 14);
      for (let x = 0; x < 320; x++) {
        const i = (y * 320 + x) * 4, ax = Math.abs(x - 160);
        const h = (((row * 73856093) ^ ((x >> 1) * 19349663) ^ ((y >> 1) * 83492791)) >>> 0) % 97;
        let c;
        if (gap) c = [11, 7, 6];
        else if (ax < half) { c = band ? [92, 70, 54] : [82, 62, 48]; if (h < 4) c = [118, 92, 70]; }
        else if (ax < edge) c = [58, 76, 30];
        else { c = h % 3 ? [38, 54, 22] : [48, 68, 26]; if (h < 6) c = lit ? [140, 170, 60] : [96, 126, 40]; }
        if (!gap && !lit && h === 50) c = [214, 232, 240];
        a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, HZ);
    // everything in front of you, far to near
    const list = [], glows = [];
    scenery.forEach(o => { const z = zOf(o.pos); if (z > .05 && z < SEE) list.push({ z, f: () => {
      const q = proj(o.lat, z);
      if (o.kind === 'hang') return hangOver(g, q, o, lit);
      const h = { frond: 160, lichen: 95, stalk: 125, cup: 40, mound: 34 }[o.kind] * o.size * q.s;
      const c = layer(o.kind, h, lit, o.v); g.drawImage(c, Math.round(q.x - c.width / 2), Math.round(q.y - c.height + bob));
    } }); });
    // where the segment ends: a fork's two openings, a dead end, the canyon
    const ez = (dir === 1 ? n - 1 : 0) - d; const zEnd = Math.abs(ez) + .9;
    const facingEnd = dir === 1 ? seg.to : seg.from;
    if (zEnd < SEE && (facingEnd === 'end' || facingEnd.startsWith('fork:'))) list.push({ z: zEnd, f: () => {
      const q = proj(0, zEnd), wh = 120 * q.s, ww = 1.4 * LAT * q.s;
      if (sid === 's3' && dir === 1) {   // the far side of the canyon and the broken bridge
        const b = PIX.bridge(), k = Math.max(1, Math.round(q.s * 3));
        g.fillStyle = '#2e2019'; g.fillRect(0, Math.round(q.y - 8 * q.s), 320, Math.round(10 * q.s));
        g.drawImage(b, Math.round(q.x - b.width * k / 2), Math.round(q.y - b.height * k / 2), b.width * k, b.height * k);
        return;
      }
      const wl = layer('wall', wh, lit, 0);
      if (facingEnd.startsWith('fork:')) {
        g.drawImage(wl, Math.round(q.x - ww / 2), Math.round(q.y - wh), Math.round(ww), Math.round(wh));
        // the two openings, dark and misty
        [-1, 1].forEach(s => { const ox = q.x + s * (ww / 2 + 30 * q.s); g.fillStyle = 'rgba(10,14,24,.85)'; g.fillRect(Math.round(ox - 24 * q.s), Math.round(q.y - wh * .7), Math.round(48 * q.s), Math.round(wh * .7)); g.fillStyle = 'rgba(159,188,204,.25)'; g.fillRect(Math.round(ox - 24 * q.s), Math.round(q.y - 4 * q.s), Math.round(48 * q.s), Math.round(4 * q.s)); });
      } else g.drawImage(wl, Math.round(q.x - ww * 1.2), Math.round(q.y - wh), Math.round(ww * 2.4), Math.round(wh));
    } });
    things().forEach(th => {
      const z = zOf(th.i); if (z <= -.3 || z > SEE) return;
      const zz = Math.max(.05, z + (th.kind === 'icewall' ? .2 : 0));
      list.push({ z: zz - (th.kind === 'behind' ? .1 : 0), f: () => {
        const q = proj(th.kind === 'res' || th.kind === 'find' ? .35 : 0, zz);
        if (th.kind === 'icewall') { const c = PIX.icewall({ crack: wallHits }), k = q.s * 3.2; g.drawImage(c, Math.round(q.x - c.width * k / 2), Math.round(q.y - c.height * k + bob), Math.round(c.width * k), Math.round(c.height * k)); glows.push({ x: q.x, y: q.y - 50 * q.s, r: 40 * q.s, rgb: '170,215,255', a: .25 }); return; }
        if (th.kind === 'bridge') return;
        const [x, y] = tiles[th.i], it = W.ITEMS[th.id], melted = th.kind === 'crystal' && th.id !== 'crystal_rainbow' && FW.lit(PA, x, y, p);
        const c = th.kind === 'crystal' || th.kind === 'behind' ? (melted ? PIX.dew() : crystalArt(it.color)) : itemPic(th.id);
        const k = Math.max(1, q.s * 2.6);
        g.drawImage(c, Math.round(q.x - c.width * k / 2), Math.round(q.y - c.height * k + bob), Math.round(c.width * k), Math.round(c.height * k));
        if (it.kind === 'crystal' && !melted) glows.push({ x: q.x, y: q.y - c.height * k * .5, r: (it.rarity === 'rainbow' ? 30 : 16) * q.s, rgb: PAL.glow[it.color], a: it.rarity === 'rainbow' ? .45 : .3 });
      } });
    });
    list.sort((p1, p2) => p2.z - p1.z);
    // the frost fog closes in: a thick wall at SEE, then lighter steps nearer,
    // so a few frond-lengths ahead is all you make out (it used to reach 8
    // tiles, down the whole path to the far hills)
    const STEPS = [0, 1.1, 2, 3, SEE - .3], A = [0, .16, .22, .3, .8];
    let haze = STEPS.length - 1;
    const hazeTo = k => { g.fillStyle = `rgba(30,40,62,${A[k]})`; g.fillRect(0, 0, 320, Math.round(proj(0, STEPS[k]).y) + 1); };
    list.forEach(o => {
      while (haze > 0 && o.z < STEPS[haze]) { hazeTo(haze); haze--; }
      o.f();
    });
    while (haze > 0) { hazeTo(haze); haze--; }
    const at = atFn();
    FX.sunBands(px, p, at);
    return { lens: 'strong', glows, motes: true, at };
  }
  return { enter, step, draw, pos: () => ({ sid, d: +d.toFixed(2), dir }) };
})();
