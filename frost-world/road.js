// Frost Runes: the road along the log (2b build 2), seen side-on, in the
// same 3D space as the tangle. It replaced the flat walk to the peddler
// (side.js), which had vines up to two branches. Here the path runs in front
// of the tangle and back layers stand behind it, lower and softer the deeper
// they are, reached only by hidden ways down; each comes back up at another
// spot. Runes in the layers point into the tangle. This file plays; road3d.js
// draws, and hands its drawing in by drawWith. The rules are FW.road* in
// rules.js, and the layout is W.ROAD.
VIEWS.road = (() => {
  const W = FW_WORLD, R = W.ROAD, TUNE = W.TUNE;
  let P = { x: R.from + 1, layer: 'path', face: 1 }, upDown = { armed: false }, walkT = 0, moving = false, drawer = null;
  let swingNow = null, rb = null, sting = 0;

  function enter(opt = {}) {
    P = { x: opt.x != null ? opt.x : R.from + 1, layer: opt.layer || 'path', face: 1 };
    upDown = { armed: false };   // a key still held from the door doesn't take a way at once
    walkT = 0; moving = false; sting = 0;
    camX = null; sidePose();
    // out of the tangle, the camera swings back from your eyes to beside you
    swingNow = opt.swingFrom ? { from: opt.swingFrom, to: null, t: 0, then: null } : null;
    comeOn();
  }
  const span = layer => FW.roadSpan(R, layer);
  // what's on the road, for drawing and for what A can reach
  function things() {
    const out = [];
    R.items.forEach(it => { if (!S.today[it.key]) out.push({ kind: 'item', key: it.key, id: it.id, layer: it.layer, x: it.x }); });
    (S.drops.road || []).forEach((d, i) => out.push({ kind: 'drop', key: 'drop:' + i, d, id: d.id, layer: d.layer, x: d.x }));
    R.runes.forEach(r => out.push({ kind: 'rune', key: 'rune:' + r.id, r, layer: r.layer, x: r.x }));
    out.push({ kind: 'trader', key: 'trader', layer: 'path', x: R.trader });
    return out;
  }
  function reach() {
    // the beetle you face, close, comes before anything else
    if (rb && !rb.plain && rb.layer === P.layer && Math.abs(rb.x - P.x) < .9 && Math.sign(rb.x - P.x) === P.face) return { kind: 'beetle', b: rb, layer: rb.layer, x: rb.x };
    let best = null, bd = 9;
    things().forEach(o => {
      if (o.layer !== P.layer) return;
      const d = Math.abs(o.x - P.x), near = o.kind === 'trader' ? 1.6 : .8;
      if (d < near && d < bd) { bd = d; best = o; }
    });
    return best;
  }
  // a way or a shaft you're standing on, for its faint corners
  const standingOn = () => FW.roadShaft(R, P) || R.ways.find(w => w.from === P.layer && Math.abs(P.x - w.x) < TUNE.wayReach) || null;

  function act(o) {
    if (!o) return;
    if (o.kind === 'trader') return traderCard();
    if (o.kind === 'rune') { if (FW.readRune(S, o.r.id)) save(); return runeCard(o.r); }
    if (o.kind === 'drop') {
      const got = FW.add(S, o.d.id, o.d.n);
      if (!got) { SFX.no(); return msg('packFull'); }
      S.drops.road = S.drops.road.filter(d => d !== o.d); save(); hud(); SFX.take();
      return msg('gotThing', { n: got, what: itemName(o.d.id) });
    }
    if (o.kind === 'item') {
      // the layers are shade, so the road's crystals don't melt (build 2)
      const got = FW.add(S, o.id, 1);
      if (!got) { SFX.no(); return msg('packFull'); }
      FW.takeToday(S, o.key); FW.note(S, 'find'); save(); hud(); SFX.take();
      msg('gotThing', { n: 1, what: itemName(o.id) });
    }
  }
  function take(way) {
    P.layer = way.to; P.x = way.tx; SFX.take();
  }

  // ---------- The beetle coming (2b build 2) ----------
  // Each time you come onto the road, if it's still frostbit, it starts at
  // the far end of the east layer, soft and small, and walks toward the path;
  // you see it coming. At its way up it climbs onto the path and walks its
  // round there. On the path it plays as the tangle's does, in a line: it
  // sees you if you're in front of it, stings from the front, B with the
  // pick three times shatters it, and A held behind it frees it.
  const B = R.beetles[0], PY = .5;
  function comeOn() {
    const st = S.beetles[B.id] || 'frostbit';
    rb = st === 'smashed' ? null : { id: B.id, layer: B.start.layer, x: B.start.x, y: PY, ang: Math.PI, route: [[B.round[0], 0], [B.round[1], 0]], ri: 0, seen: 0, hits: 0, ring: 0, cool: 0, back: 0, calm: 0, flash: 0, coming: true, plain: st === 'saved' };
  }
  const meOnLine = () => ({ x: P.x, y: P.layer === 'path' ? PY : 99 });
  function stepBeetle(dt) {
    sting = Math.max(0, sting - dt);
    if (!rb) return;
    rb.flash = Math.max(0, rb.flash - dt);
    if (rb.coming) {
      rb.x -= dt; rb.ang = Math.PI;
      if (rb.x <= B.upAt) { rb.coming = false; rb.layer = 'path'; rb.x = B.upAt; }
      return;
    }
    const p = meOnLine(), ahead = Math.sign(Math.cos(rb.ang)) === Math.sign(p.x - rb.x);
    const sees = !rb.plain && P.layer === 'path' && ahead && Math.abs(p.x - rb.x) < TUNE.beetleRange;
    const r = FW.beetleStep(rb, p, dt, { solid: () => false, sees, sunny: false, use: IN.use() });
    rb.y = PY; rb.x = Math.max(R.from + 1, Math.min(R.to - 1, rb.x));
    if (r.freed) { FW.free(S, rb.id); rb.plain = true; SFX.rare(); save(); }
    if (r.stung) { sting = .4; SFX.hurt(); FW.hurt(S, TUNE.beetleHit); save(); hud(); P.x = Math.max(R.from + 1, Math.min(R.to, P.x + Math.sign(P.x - rb.x || 1) * .8)); }
  }
  function hit(o) {
    if (!o || o.kind !== 'beetle') return;
    const b = o.b;
    if (pickHit(b, 'road', i => ({ x: b.x + (i - .5) * .4, layer: 'path' }))) rb = null;
  }

  // ---------- The swing (2b build 2) ----------
  // Up in a shaft: the camera swings from beside you into your eyes, then
  // you're in the tangle. Out of an opening it swings back. One camera move
  // in the one scene (stage3d.js), TUNE.swing seconds; with reduced motion,
  // a short fade instead. Nothing moves while it swings.
  const swingDur = () => FX.reduce ? .3 : TUNE.swing;
  function pose() {
    const side = sidePose();
    if (!swingNow) return side;
    const k = Math.min(1, swingNow.t / swingDur()), to = swingNow.to || side;
    return FX.reduce ? (k < .5 ? { ...swingNow.from } : { ...to }) : FW.swing(swingNow.from, to, k);
  }
  // how far through: 0 is the road's own view, 1 the tangle's (the drawing
  // blends the fog between them), and how dark the fade is
  function swingState() {
    if (!swingNow) return { toTangle: 0, fade: 0 };
    const k = Math.min(1, swingNow.t / swingDur()), into = !!swingNow.to;
    return { toTangle: into ? k : 1 - k, fade: FX.reduce ? 1 - Math.abs(2 * k - 1) : 0 };
  }

  function step(dt) {
    if (swingNow) {
      swingNow.t += dt;
      if (swingNow.t >= swingDur()) { const s = swingNow; swingNow = null; if (s.then) s.then(); }
      return;
    }
    const d = IN.dir();
    // up and down take a way or a shaft, one press at a time
    const intent = FW.roadIntent(upDown, d.y);
    if (intent) {
      const way = FW.roadWay(R, P, intent);
      if (way) take(way);
      else if (intent === 'up') { const sh = FW.roadShaft(R, P); if (sh) return intoShaft(sh); }
    }
    // left and right are the screen's: the camera faces the tangle, so the
    // world's +x is on the screen's left (FW.screenRight)
    let dx = (Math.abs(d.x) > .3 ? d.x : 0) * SCREEN;
    if (!dx && !d.y && IN.point) { const sx = IN.point.x - 160; dx = Math.abs(sx) > 12 ? Math.sign(sx) * SCREEN : 0; }
    const moved = dx ? FW.roadMove(R, P, dx, dt, S) : 0;
    if (dx) P.face = Math.sign(dx);
    moving = moved > 0; if (moving) { walkT += dt; FW.walked(S, moved); }
    // the west end of the path is the nook's east door
    if (P.layer === 'path' && P.x < R.from + .5) { go('area:base', { at: { x: 18, y: 4 } }); return; }
    if (P.layer === 'path' && P.x > R.trader - 2 && !S.mapped.journey) { FW.mapSeg(S, 'journey'); save(); }
    stepBeetle(dt);
    const o = reach();
    setPrompt('');
    showWords(o, o && o.kind === 'beetle' && FW.canFree(o.b, meOnLine(), false));
    if (IN.act()) act(o);
    if (IN.hit()) hit(o);
  }
  function intoShaft(sh) {
    const l = FW.shaftLanding(sh), eye = window.FP3D && FP3D.tanglePose ? FP3D.tanglePose({ x: l.x + .5, y: l.y + .5, ang: Math.PI / 2, pitch: 0 }) : sidePose();
    swingNow = { from: sidePose(), to: eye, t: 0, then: () => go('tangle:', { at: { x: l.x, y: l.y, ang: Math.PI / 2 } }) };
  }

  // The camera beside the path, framed on it and following you along; it
  // never moves back with you into a layer (DESIGN.md, build 2). Ours: 5
  // tiles out and about 2 up, looking down over the path into the layers.
  const CAM = { back: 5, y: 1.9, pitch: -.3 }, YAW = -Math.PI, SCREEN = FW.screenRight(YAW);
  let camX = null;
  function sidePose(p = P) {
    const want = Math.max(R.from + 5, Math.min(R.to - 5, p.x));
    camX = camX == null ? want : camX;
    return { x: camX, y: CAM.y, z: R.z - CAM.back, yaw: YAW, pitch: CAM.pitch };
  }
  function follow(dt) { const want = Math.max(R.from + 5, Math.min(R.to - 5, P.x)); camX = camX == null ? want : camX + (want - camX) * Math.min(1, dt * 4); }

  function draw(g) {
    if (drawer) return drawer(g);
    g.fillStyle = 'rgb(30,40,62)'; g.fillRect(0, 0, 320, 180);
    return { lens: 'gentle', glows: [], motes: true, at: () => 9 };
  }
  return {
    enter, step, draw, things, sidePose, SCREEN, follow, span, CAM, pose, swingState,
    get beetle() { return rb; }, get sting() { return sting; }, get swinging() { return !!swingNow; },
    reach: () => reach(), standingOn: () => standingOn(),
    drawWith(fn) { drawer = fn; },
    get ready() { return !!drawer; },
    get P() { return P; }, get walkT() { return walkT; }, get moving() { return moving; },
    set camX(v) { camX = v; },
  };
})();
