// Frost Runes: the walk along the log to the peddler, seen side on. Not a
// platformer (decided at the builder check): you walk, and climb the vines
// to the branches; there's no jumping and no falling.
VIEWS.side = (() => {
  const W = FW_WORLD, J = W.JOURNEY, TOP = 128, LEDGE = 72;
  let x = 1, y = TOP, face = 1, walk = 0, moving = false, cam = 0, climbing = false;
  const sun = () => FW.sun(S);
  const ledgeAt = xx => J.ledges.find(l => xx >= l.from && xx <= l.to);
  const onLedge = () => y <= LEDGE + .5;

  function enter(at) { x = at != null ? at : 1; y = TOP; climbing = false; face = 1; cam = Math.max(0, Math.min(J.len * T - 320, x * T - 160)); }
  function items() { return J.ledges.map((l, i) => ({ key: `journey:l${i}`, x: l.item.x, id: l.item.id })).filter(o => !S.today[o.key]); }
  const nearVine = () => J.vines.find(v => Math.abs(x - v - .5) < .6);
  function reachItem() { return onLedge() ? items().find(o => Math.abs(o.x + .5 - x) < 1) : null; }
  const atTrader = () => !onLedge() && Math.abs(x - J.trader - .5) < 1.6;
  const meltedItem = o => FW.lit({ w: J.len, h: 11.25 }, o.x, LEDGE / T, sun());

  function step(dt) {
    let { x: dx, y: dy } = IN.dir();
    if (!dx && !dy && IN.point) { const tx = (IN.point.x + cam) / T; dx = Math.abs(tx - x) > .3 ? Math.sign(tx - x) : 0; dy = IN.point.y < 90 && nearVine() ? -1 : IN.point.y > 130 && climbing ? 1 : 0; }
    const v = FW.speed(S), was = x;
    const vine = nearVine();
    if ((climbing || (vine && Math.abs(dy) > .5)) && vine) {
      if (Math.abs(dy) > .3) { climbing = true; x = vine + .5; y = Math.max(LEDGE, Math.min(TOP, y + Math.sign(dy) * 2 * T * v * dt)); }
      if (y >= TOP || y <= LEDGE) climbing = false;
    }
    if (!climbing && Math.abs(dx) > .3) {
      x += Math.sign(dx) * 3 * v * dt; face = Math.sign(dx);
      if (onLedge()) { const l = J.ledges.find(q => was >= q.from - .01 && was <= q.to + .01); if (l) x = Math.max(l.from, Math.min(l.to, x)); }
      else x = Math.min(J.len - 2, x);
    }
    moving = Math.abs(x - was) > 0 || climbing && Math.abs(dy) > .3; if (moving) walk += dt;
    if (Math.abs(x - was)) FW.walked(S, Math.abs(x - was));
    if (x < 0) { go('area:base'); return; }
    if (x > J.trader - 2 && !S.mapped.journey) { FW.mapSeg(S, 'journey'); save(); }
    const it = reachItem();
    setPrompt('');   // white corners mark what A would take (8 Dec: fewer words)
    if (IN.act()) {
      if (atTrader()) traderCard();
      else if (it) {
        const id = meltedItem(it) ? 'dew' : it.id, got = FW.add(S, id, 1);
        if (!got) { SFX.no(); msg('packFull'); }
        else { FW.takeToday(S, it.key); FW.note(S, 'find'); save(); hud(); id === 'dew' ? SFX.dew() : SFX.take(); msg('gotThing', { n: 1, what: itemName(id) }); }
      }
    }
    cam += (Math.max(0, Math.min(J.len * T - 320, x * T - 160)) - cam) * .2;
  }

  const at = (sx, sy) => (1 - sx / 320) * .55 + (sy / 180) * .45;
  function draw(g) {
    const p = sun(), c = Math.round(cam);
    // the sky: night blue at the top, gold coming up with the sun
    const top = [[20, 26, 42], [40, 46, 74], [70, 62, 96], [140, 96, 104], [230, 160, 110]];
    for (let i = 0; i < 9; i++) {
      const f = i / 8, k = Math.min(4, f * 4 * (.5 + p)), a = top[Math.floor(k)], b = top[Math.min(4, Math.floor(k) + 1)], m = k - Math.floor(k);
      g.fillStyle = `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * m)).join(',')})`; g.fillRect(0, i * 16, 320, 16);
    }
    // far trees, soft shapes moving slowly
    const r = FW.rng(5);
    for (let i = 0; i < 30; i++) { const tx = Math.round((i * 47 - c * .2) % 520 + 520) % 520 - 100, th = 40 + Math.floor(r() * 50); g.fillStyle = '#1e2030'; g.fillRect(tx, TOP - th, 18 + Math.floor(r() * 14), th); g.fillStyle = '#272a3e'; g.fillRect(tx - 6, TOP - th, 30, 10); }
    // mid moss mounds
    for (let i = 0; i < 40; i++) { const mx = Math.round((i * 31 - c * .55) % 700 + 700) % 700 - 60, mh = 10 + (i * 7) % 14; g.fillStyle = i % 2 ? '#2d3d18' : '#3f5a1d'; g.fillRect(mx, TOP - mh, 22, mh); g.fillStyle = '#f2fbff'; if (i % 3 === 0) g.fillRect(mx + 4, TOP - mh, 1, 1); }
    // the log: moss along its top, bark down its side
    for (let tx = Math.floor(c / T); tx <= Math.floor((c + 319) / T); tx++) {
      for (let ty = 0; ty < 4; ty++) g.drawImage(groundTile('b', 'frost', 15), tx * T - c, TOP + 4 + ty * T);
      g.drawImage(groundTile('m', FW.lit({ w: J.len, h: 11.25 }, tx, 8, p) ? 'lit' : 'frost', 10), tx * T - c, TOP - 6);
    }
    // the branches and the vines up to them
    J.ledges.forEach(l => {
      g.fillStyle = '#4b382c'; g.fillRect(l.from * T - c, LEDGE + 2, (l.to - l.from + 1) * T, 8);
      g.fillStyle = '#2e2019'; g.fillRect(l.from * T - c, LEDGE + 8, (l.to - l.from + 1) * T, 2);
      for (let k = l.from; k <= l.to; k++) g.drawImage(groundTile('m', 'frost', 10), k * T - c, LEDGE - 10);
    });
    J.vines.forEach(vx => { const X = vx * T + 8 - c; g.fillStyle = '#3f6e26'; g.fillRect(X, LEDGE, 2, TOP - LEDGE); for (let yy = LEDGE + 6; yy < TOP; yy += 9) { g.fillStyle = '#5f9a3a'; g.fillRect(X + (yy % 2 ? -3 : 2), yy, 3, 2); } });
    const glows = [];
    items().forEach(o => {
      const X = o.x * T + 8 - c, m = meltedItem(o);
      if (m) g.drawImage(PIX.dew(), X - 3, LEDGE - 6);
      else { const it = W.ITEMS[o.id], img = crystalArt(it.color); g.drawImage(img, X - 5, LEDGE - img.height + 2); FX.sparks(g, X, LEDGE - 6, RARITY_SPARKS[it.rarity], o.x); glows.push({ x: X, y: LEDGE - 5, r: 10, rgb: PAL.glow[it.color], a: .3 }); }
    });
    // the peddler with its shell of wares
    const pd = spr('peddler'), PX = J.trader * T - c;
    g.drawImage(pd, PX - 2, TOP - pd.height + 2);
    const it = reachItem();
    if (atTrader()) markCorners(g, PX - 2, TOP - pd.height + 2, pd.width, pd.height);
    else if (it) markCorners(g, it.x * T + 3 - c, LEDGE - 12, 10, 12);
    // you
    const fr = moving && Math.floor(walk / .18) % 2 ? 1 : 0;
    const me = spr(climbing ? 'forager_up' + fr : 'forager_side' + fr, { flip: face < 0 });
    g.drawImage(me, Math.round(x * T - c) - 5, Math.round(y) - me.height + 2);
    // near fronds sliding by in front
    for (let i = 0; i < 14; i++) { const fx = Math.round((i * 83 - c * 1.4) % 900 + 900) % 900 - 80, l = layer('frond', 46 + (i * 13) % 30, false, i % 3); g.drawImage(l, fx, 180 - l.height + 14); }
    FX.sunBands(px, p, at);
    return { lens: 'gentle', glows, motes: true, at };
  }
  return { enter, step, draw };
})();
