// Frost World: places you know, seen from above. The nook (base), the
// clearing, and the moss forest once you've walked its paths (the mapped
// trail is drawn from the same PATH description first person walks).
const VIEWS = {};
VIEWS.top = (() => {
  let id = 'base', A = null, P = { x: 4, y: 3, face: 'down', walk: 0, moving: false }, cam = { x: 0, y: 0 };
  let crystals = [], beetles = [], segAt = null, lastTile = '', sneakNoted = false, waitLetGo = false;
  const W = FW_WORLD, TUNE = W.TUNE;
  // crystals from a smashed beetle stay on the ground, in the save, until
  // picked up (they used to live only in this view and vanished on leaving)
  const dropsHere = () => (S.drops[id] = S.drops[id] || []);
  const area = () => id === 'path' ? { w: W.PATH.w, h: W.PATH.h } : { w: A.w, h: A.h };
  const rows = () => id === 'path' ? W.PATH.rows : A.rows;
  const sun = () => FW.sun(S);

  // ---------- The path, from above ----------
  // Which segments each tile belongs to, so walking onto an unmapped one
  // drops you into first person at that end.
  function buildSegAt() {
    segAt = {};
    Object.entries(W.PATH.segs).forEach(([sid, s]) => W.segTiles(s).forEach(([x, y], i, all) => {
      (segAt[x + ',' + y] = segAt[x + ',' + y] || []).push({ sid, i, last: all.length - 1 });
    }));
  }
  const pathKnown = (x, y) => (segAt[x + ',' + y] || []).some(o => S.mapped[o.sid]);
  const pathUnknown = (x, y) => { const o = segAt[x + ',' + y]; return o && !o.some(q => S.mapped[q.sid]) ? o[0] : null; };

  function tileAt(x, y) {
    const r = rows(); if (y < 0 || y >= r.length || x < 0 || x >= r[0].length) return 'm';
    return r[y][x];
  }
  function solid(x, y) {
    const ch = tileAt(x, y);
    if (W.SOLID.includes(ch)) return true;
    if (id === 'path' && ch === 'd' && !pathKnown(x, y) && !pathUnknown(x, y)) return true;
    return false;
  }
  const blocked = (x, y) => { const r = .28; return solid(Math.floor(x - r), Math.floor(y - r)) || solid(Math.floor(x + r), Math.floor(y - r)) || solid(Math.floor(x - r), Math.floor(y + r)) || solid(Math.floor(x + r), Math.floor(y + r)); };

  // ---------- Coming in ----------
  function enter(aid, from, at) {
    id = aid; A = aid === 'path' ? null : W.AREAS[aid];
    if (aid === 'path') buildSegAt();
    const ex = aid === 'path' ? W.PATH.exits : A.exits;
    let p = at;
    if (!p) {
      const door = ex.find(e => e.to === from) || ex.find(e => from && from.startsWith('path') && e.to.startsWith('path'));
      if (door) {
        const a = area(); const dx = door.x === 0 ? 1 : door.x === a.w - 1 ? -1 : 0, dy = door.y === 0 ? 1 : door.y === a.h - 1 ? -1 : 0;
        p = { x: door.x + dx, y: door.y + dy };
      } else p = A ? A.start : { x: 13, y: 1 };
    }
    P.x = p.x + .5; P.y = p.y + .5; P.moving = false; lastTile = Math.floor(P.x) + ',' + Math.floor(P.y);
    sneakNoted = false;
    // from first person, up meant forward; wait for the key to be let go
    waitLetGo = mode === 'first';
    crystals = A ? FW.crystals(S, aid) : [];
    beetles = [];
    if (aid === 'clearing') {
      const route = A.beetles[0].route;
      FW.frostbit(S).concat(Object.keys(S.beetles).filter(b => S.beetles[b] === 'saved')).forEach((bid, n) => {
        const r = n % 2 ? route.slice().reverse() : route;
        beetles.push({ id: bid, x: r[0][0] + .5, y: r[0][1] + .5, route: r, ri: 1, ang: 0, seen: 0, hits: 0, ring: 0, cool: 0, flash: 0, plain: FW.beetle(S, bid) === 'saved', leaving: false });
      });
    }
    camTo(true);
  }

  // ---------- What's in reach ----------
  function things() {
    const out = [];
    const sp = A && A.spots ? A.spots : {};
    Object.entries(sp).forEach(([k, s]) => out.push({ kind: k, x: s.x + .5, y: s.y + .5 }));
    crystals.forEach(c => { if (!S.today[c.key]) out.push({ kind: 'crystal', c, x: c.x + .5, y: c.y + .5 }); });
    if (A) (A.resSpots || []).forEach((r, i) => { const key = `${id}:r${i}`; if (!S.today[key]) out.push({ kind: 'res', key, idr: r.id, x: r.x + .5, y: r.y + .5 }); });
    if (id === 'path') Object.entries(W.PATH.segs).forEach(([sid, s]) => {
      if (!S.mapped[sid]) return;
      const tl = W.segTiles(s);
      s.things.forEach((th, j) => {
        const key = FW.thingKey(sid, j), [x, y] = tl[th.i];
        if (th.kind === 'crystal' || th.kind === 'res') { if (!S.today['path:' + key]) out.push({ kind: th.kind === 'crystal' ? 'pcrystal' : 'res', key: 'path:' + key, idr: th.id, x: x + .5, y: y + .5 }); }
        else if (th.kind === 'find' && !FW.isTaken(S, key)) out.push({ kind: 'find', key, idr: th.id, n: th.n, x: x + .5, y: y + .5 });
        else if (th.kind === 'behind' && !FW.isTaken(S, key) && FW.isOpen(S, FW.thingKey(sid, j - 1))) out.push({ kind: 'find', key, idr: th.id, n: 1, x: x + .5, y: y + .5 });
        else if (th.kind === 'bridge') out.push({ kind: 'bridge', x: x + .5, y: y + .5 });
      });
    });
    dropsHere().forEach(d => out.push({ kind: 'drop', d, x: d.x, y: d.y }));
    beetles.forEach(b => { if (!b.plain) out.push({ kind: 'beetle', b, x: b.x, y: b.y }); });
    return out;
  }
  function nearest() {
    let best = null, bd = 1.25;
    things().forEach(o => { const d = Math.hypot(o.x - P.x, o.y - P.y) - (o.kind === 'bed' || o.kind === 'bench' ? .5 : 0); if (d < bd) { bd = d; best = o; } });
    return best;
  }
  const isMelted = (c, a) => FW.melted(a, c, sun());
  function promptFor(o) {
    if (!o) return '';
    if (o.kind === 'crystal') return t('doTake', { what: itemName(isMelted(o.c, area()) ? 'dew' : o.c.id) });
    if (o.kind === 'pcrystal') return t('doTake', { what: itemName(FW.lit(area(), Math.floor(o.x), Math.floor(o.y), sun()) ? 'dew' : o.idr) });
    if (o.kind === 'res' || o.kind === 'find') return t('doTake', { what: itemName(o.idr) });
    if (o.kind === 'drop') return t('doTake', { what: itemName(o.d.id) });
    if (o.kind === 'bed') return t('doBed');
    if (o.kind === 'stash') return t('doStash');
    if (o.kind === 'bench') return t('doBench');
    if (o.kind === 'bridge') return t('doRead');
    if (o.kind === 'beetle') return canFree(o.b) ? t('doFree') : t('doHit');
    return '';
  }
  function give(idr, n, then) {
    const got = FW.add(S, idr, n);
    if (!got) { SFX.no(); msg('packFull'); return false; }
    then && then(); save(); hud();
    W.ITEMS[idr].rarity === 'rainbow' ? SFX.rare() : idr === 'dew' ? SFX.dew() : SFX.take();
    msg('gotThing', { n: got, what: itemName(idr) });
    return true;
  }
  function act(o) {
    if (!o) return;
    if (o.kind === 'crystal') {
      const melted = isMelted(o.c, area());
      if (give(melted ? 'dew' : o.c.id, 1, () => { FW.takeToday(S, o.c.key); FW.note(S, 'find'); }) && melted) msg('gotDew');
    } else if (o.kind === 'pcrystal') {
      const melted = FW.lit(area(), Math.floor(o.x), Math.floor(o.y), sun());
      give(melted ? 'dew' : o.idr, 1, () => FW.takeToday(S, o.key));
    } else if (o.kind === 'res') {
      if (S.energy < TUNE.workEnergy) { SFX.no(); return msg('tooTired'); }
      if (FW.add(S, o.idr, 0) === 0 && !S.pack.items.some(it => !it || (it.id === o.idr && it.n < TUNE.stack))) { SFX.no(); return msg('packFull'); }
      FW.work(S); give(o.idr, 1, () => FW.takeToday(S, o.key));
    } else if (o.kind === 'find') give(o.idr, o.n, () => FW.take(S, o.key));
    else if (o.kind === 'drop') { if (give(o.d.id, o.d.n, () => {})) S.drops[id] = dropsHere().filter(d => d !== o.d); }
    else if (o.kind === 'bed') endDay('bed');
    else if (o.kind === 'stash') stashCard();
    else if (o.kind === 'bench') benchCard();
    else if (o.kind === 'bridge') { msg('bridgeCant'); FW.note(S, 'read'); save(); }
    else if (o.kind === 'beetle') hitBeetle(o.b);
  }

  // ---------- Frostbit beetles ----------
  const ang = (b, x, y) => { let a = Math.atan2(y - b.y, x - b.x) - b.ang; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return Math.abs(a); };
  const sunny = b => FW.lit(area(), Math.floor(b.x), Math.floor(b.y), sun());
  function sees(b) {
    const d = Math.hypot(P.x - b.x, P.y - b.y);
    if (d > 5 || ang(b, P.x, P.y) > 25 * Math.PI / 180) return false;
    for (let k = .5; k < d; k += .4) { const x = b.x + (P.x - b.x) * k / d, y = b.y + (P.y - b.y) * k / d; if (W.SOLID.includes(tileAt(Math.floor(x), Math.floor(y)))) return false; }
    return true;
  }
  const behind = b => ang(b, P.x, P.y) > 100 * Math.PI / 180;
  const canFree = b => !b.plain && Math.hypot(P.x - b.x, P.y - b.y) < 1.4 && (behind(b) || sunny(b));
  function hitBeetle(b) {
    if (!FW.count(S, 'frost_pick')) { SFX.no(); return msg('needPick'); }
    if (!FW.work(S)) { SFX.no(); return msg('tooTired'); }
    b.hits++; b.flash = .15; SFX.hit(); hud();
    if (b.hits >= TUNE.pickHits) {
      FW.smash(S, b.id).forEach((d, i) => dropsHere().push({ id: d.id, n: d.n, x: b.x + (i - .5) * .6, y: b.y + .3 }));
      beetles = beetles.filter(x => x !== b); SFX.crack(); msg('smashed'); save();
    }
  }
  function moveBug(b, tx, ty, v, dt) {
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d < .05) return true;
    const st = Math.min(d, v * dt), nx = b.x + dx / d * st, ny = b.y + dy / d * st;
    b.ang = Math.atan2(dy, dx);
    if (!solid(Math.floor(nx), Math.floor(b.y))) b.x = nx;
    if (!solid(Math.floor(b.x), Math.floor(ny))) b.y = ny;
    return d < .1;
  }
  function stepBeetle(b, dt) {
    b.cool = Math.max(0, b.cool - dt); b.flash = Math.max(0, b.flash - dt);
    if (b.plain) {   // a freed beetle wanders its old round, slowly
      const [tx, ty] = b.route[b.ri]; if (moveBug(b, tx + .5, ty + .5, .6, dt)) b.ri = (b.ri + 1) % b.route.length; return;
    }
    const slow = sunny(b), d = Math.hypot(P.x - b.x, P.y - b.y);
    if (sees(b)) { if (!b.seen) { msg('seen'); SFX.no(); } b.seen = 3; }
    else b.seen = Math.max(0, b.seen - dt);
    // while you shatter its frost it holds still (the first try let it walk
    // off mid-ring, so freeing was all but impossible)
    if (b.ring > 0) { /* held */ }
    else if (b.seen > 0) moveBug(b, P.x, P.y, slow ? 1.2 : 2.2, dt);
    else { const [tx, ty] = b.route[b.ri]; if (moveBug(b, tx + .5, ty + .5, slow ? .5 : 1, dt)) b.ri = (b.ri + 1) % b.route.length; }
    if (!sneakNoted && !b.seen && d < 2.5 && behind(b)) { sneakNoted = true; FW.note(S, 'sneak'); }
    // shatter free: hold Use from behind, or while it's slow in the sun
    if (IN.use() && canFree(b)) {
      b.ring += dt / 2.5;
      if (b.ring >= 1) { FW.free(S, b.id); b.plain = true; b.ring = 0; SFX.rare(); msg('freed'); save(); }
    } else b.ring = 0;
    if (d < .7 && b.cool <= 0 && !b.plain && !behind(b)) {
      b.cool = 1; b.ring = 0; SFX.hurt(); msg('hurt'); FW.hurt(S, TUNE.beetleHit); save(); hud();
      const k = .8 / Math.max(.1, d), nx = P.x + (P.x - b.x) * k, ny = P.y + (P.y - b.y) * k;
      if (!blocked(nx, ny)) { P.x = nx; P.y = ny; }
    }
  }

  // ---------- Moving ----------
  function step(dt) {
    let { x: dx, y: dy } = IN.dir();
    if (waitLetGo) { if (Math.abs(dx) > .2 || Math.abs(dy) > .2) { dx = dy = 0; } else waitLetGo = false; }
    if (!dx && !dy && IN.point) {   // a held finger or mouse walks toward it
      const tx = (IN.point.x + cam.x) / T, ty = (IN.point.y + cam.y) / T;
      const ddx = tx - P.x, ddy = ty - P.y, l = Math.hypot(ddx, ddy);
      if (l > .3) { dx = ddx / l; dy = ddy / l; }
    }
    const l = Math.hypot(dx, dy); P.moving = l > .2;
    if (P.moving) {
      if (l > 1) { dx /= l; dy /= l; }
      const v = 3 * FW.speed(S) * dt, ox = P.x, oy = P.y;
      if (!blocked(P.x + dx * v, P.y)) P.x += dx * v;
      if (!blocked(P.x, P.y + dy * v)) P.y += dy * v;
      const moved = Math.hypot(P.x - ox, P.y - oy);
      if (moved) { const wasE = S.energy >= TUNE.workEnergy; FW.walked(S, moved); if (wasE && S.energy < TUNE.workEnergy) msg('tired'); }
      P.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      P.walk += dt;
      // into an unmapped path tile: first person from that end
      if (id === 'path') {
        const ux = Math.floor(P.x + dx * .45), uy = Math.floor(P.y + dy * .45), u = pathUnknown(ux, uy);
        if (u) { go('path:' + u.sid, { fromEnd: u.i > u.last / 2 }); return; }
      }
    }
    const tile = Math.floor(P.x) + ',' + Math.floor(P.y);
    if (tile !== lastTile) {
      lastTile = tile;
      const ex = (id === 'path' ? W.PATH.exits : A.exits).find(e => e.x === Math.floor(P.x) && e.y === Math.floor(P.y));
      if (ex) { if (ex.to === 'journey') go('journey', { x: 1 }); else go(ex.to); return; }
    }
    // stepping onto a drop picks it up, once a step: with a full pack it
    // tried every frame and said so sixty times a second
    dropsHere().slice().forEach(d => { const on = Math.hypot(d.x - P.x, d.y - P.y) < .5; if (on && !d.on) act({ kind: 'drop', d }); d.on = on; });
    beetles.forEach(b => stepBeetle(b, dt));
    if (beetles.some(b => b.leaving)) beetles = beetles.filter(b => !b.leaving);
    const o = nearest();
    setPrompt(promptFor(o));
    if (IN.act()) act(o);
    camTo();
  }
  function camTo(snap) {
    const a = area(), aw = a.w * T, ah = a.h * T;
    const tx = aw <= 320 ? (aw - 320) / 2 : Math.max(0, Math.min(aw - 320, P.x * T - 160));
    const ty = ah <= 180 ? (ah - 180) / 2 : Math.max(0, Math.min(ah - 180, P.y * T - 100));
    if (snap) { cam.x = tx; cam.y = ty; } else { cam.x += (tx - cam.x) * .2; cam.y += (ty - cam.y) * .2; }
  }

  // ---------- Drawing ----------
  const at = (x, y) => { const a = area(); return (1 - (x + cam.x) / (a.w * T)) * .55 + ((y + cam.y) / (a.h * T)) * .45; };
  function draw(g) {
    const a = area(), p = sun(), cx = Math.round(cam.x), cy = Math.round(cam.y);
    g.fillStyle = '#120b08'; g.fillRect(0, 0, 320, 180);
    const r = rows(), same = (x, y, ch) => { const c = tileAt(x, y); return c === ch || (ch === 'm' && (c === 'l' || c === 'j')); };
    for (let y = Math.floor(cy / T); y <= Math.floor((cy + 179) / T); y++) for (let x = Math.floor(cx / T); x <= Math.floor((cx + 319) / T); x++) {
      if (y < 0 || x < 0 || y >= r.length || x >= r[0].length) continue;
      let ch = r[y][x];
      if (id === 'path' && ch === 'd' && !pathKnown(x, y)) ch = pathUnknown(x, y) ? 'd' : 'm';
      const mask = (same(x, y - 1, ch) ? 1 : 0) | (same(x + 1, y, ch) ? 2 : 0) | (same(x, y + 1, ch) ? 4 : 0) | (same(x - 1, y, ch) ? 8 : 0);
      const v = FW.lit(a, x, y, p) ? 'lit' : 'frost';
      g.drawImage(groundTile(ch, v, mask, ((x * 7 + y * 13) ^ (x * y)) & 3), x * T - cx, y * T - cy);
      if (id === 'path' && pathUnknown(x, y) && !pathKnown(x, y)) { g.fillStyle = 'rgba(14,18,30,.72)'; g.fillRect(x * T - cx, y * T - cy, T, T); }
    }
    const glows = [], list = [];
    const sx = x => Math.round(x * T - cx), sy = y => Math.round(y * T - cy);
    if (A && A.spots) {
      const s = A.spots;
      list.push({ y: s.bed.y + .9, f: () => g.drawImage(PIX.bed(), sx(s.bed.x) - 4, sy(s.bed.y) - 4) });
      list.push({ y: s.stash.y + .9, f: () => g.drawImage(PIX.stash(), sx(s.stash.x) - 1, sy(s.stash.y) - 2) });
      list.push({ y: s.bench.y + .9, f: () => g.drawImage(PIX.bench(), sx(s.bench.x) - 7, sy(s.bench.y) - 2) });
    }
    things().forEach(o => {
      if (o.kind === 'crystal' || o.kind === 'pcrystal') {
        const idr = o.kind === 'crystal' ? o.c.id : o.idr, melted = o.kind === 'crystal' ? isMelted(o.c, a) : FW.lit(a, Math.floor(o.x), Math.floor(o.y), p) && idr !== 'crystal_rainbow';
        const X = sx(o.x), Y = sy(o.y);
        if (melted) list.push({ y: o.y, f: () => g.drawImage(PIX.dew(), X - 3, Y - 2) });
        else {
          const it = W.ITEMS[idr], img = crystalArt(it.color);
          list.push({ y: o.y, f: () => { g.drawImage(img, X - 5, Y - img.height + 4); FX.sparks(g, X, Y - 6, RARITY_SPARKS[it.rarity], o.x * 7 + o.y); } });
          glows.push({ x: X, y: Y - 4, r: it.rarity === 'rainbow' ? 22 : 10, rgb: PAL.glow[it.color], a: it.rarity === 'rainbow' ? .4 : .28 });
        }
      } else if (o.kind === 'res' || o.kind === 'find' || o.kind === 'drop') {
        const idr = o.kind === 'drop' ? o.d.id : o.idr, img = itemPic(idr);
        list.push({ y: o.y, f: () => g.drawImage(img, sx(o.x) - Math.floor(img.width / 2), sy(o.y) - img.height + 3) });
        if (W.ITEMS[idr].kind === 'crystal') glows.push({ x: sx(o.x), y: sy(o.y) - 4, r: 12, rgb: PAL.glow[W.ITEMS[idr].color], a: .3 });
      } else if (o.kind === 'bridge') list.push({ y: W.PATH.bridge.y, f: () => g.drawImage(PIX.bridge(), sx(W.PATH.bridge.x) - 10, sy(W.PATH.bridge.y) - 6) });
    });
    beetles.forEach(b => {
      const img = spr(b.plain ? 'beetle' : 'beetle_frost', { flip: Math.cos(b.ang) < 0 });
      list.push({ y: b.y, f: () => {
        const X = sx(b.x), Y = sy(b.y);
        if (!b.plain) {   // its sight, faint, so sneaking is fair
          g.fillStyle = b.seen ? 'rgba(255,120,120,.16)' : 'rgba(170,230,255,.12)';
          g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, 5 * T, b.ang - .436, b.ang + .436); g.closePath(); g.fill();
        }
        if (b.flash > 0) g.globalAlpha = .5;
        g.drawImage(img, X - 6, Y - 6); g.globalAlpha = 1;
        if (b.ring > 0) { g.strokeStyle = '#f4fbff'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y - 10, 5, -Math.PI / 2, -Math.PI / 2 + b.ring * Math.PI * 2); g.stroke(); }
      } });
      if (!b.plain) glows.push({ x: sx(b.x) + (Math.cos(b.ang) < 0 ? -5 : 5), y: sy(b.y), r: 6, rgb: '126,240,255', a: .5 });
    });
    const f = P.face, fr = P.moving && Math.floor(P.walk / .18) % 2 ? 1 : 0;
    const img = spr(f === 'up' ? 'forager_up' + fr : f === 'down' ? 'forager_down' + fr : 'forager_side' + fr, { flip: f === 'left' });
    list.push({ y: P.y, f: () => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(sx(P.x) - 4, sy(P.y) + 4, 9, 2); g.drawImage(img, sx(P.x) - 5, sy(P.y) - 10); } });
    list.sort((p1, p2) => p1.y - p2.y).forEach(o => o.f());
    FX.sunBands(px, p, at);
    // the shatter ring is drawn over the light, so it reads clearly
    return { lens: 'gentle', glows, motes: true, at };
  }
  // for the map: where the forager stands, in the map's cells
  function where() { return id === 'path' ? [Math.floor(P.x) - 2, Math.floor(P.y) + 4] : null; }
  return { enter, step, draw, where, get id() { return id; }, pos: () => ({ x: +P.x.toFixed(2), y: +P.y.toFixed(2) }) };
})();
