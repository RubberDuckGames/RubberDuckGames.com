// Frost Runes: the road along the log (2b build 2), seen side-on, in the
// same 3D space as the tangle. It replaced the flat walk to the peddler
// (side.js), which had vines up to two branches. Here the path runs in front
// of the tangle and back layers stand behind it, each a step up and softer
// the deeper it is, reached where stones lead back: Up (or A) goes in, Down
// (or A) comes out. Runes in the layers point into the tangle. This file plays; road3d.js
// draws, and hands its drawing in by drawWith. The rules are FW.road* in
// rules.js, and the layout is W.ROAD.
VIEWS.road = (() => {
  const W = FW_WORLD, R = W.ROAD, TUNE = W.TUNE;
  let P = { x: R.from + 1, layer: 'path', face: 1 }, upDown = { armed: false }, walkT = 0, moving = false, drawer = null;
  let swingNow = null, rb = null, moth = null, still = 0, sting = 0, hop = null;

  function enter(opt = {}) {
    P = { x: opt.x != null ? opt.x : R.from + 1, layer: opt.layer || 'path', face: 1 };
    upDown = { armed: false };   // a key still held from the door doesn't take a way at once
    walkT = 0; moving = false; sting = 0; hop = null;
    camX = null; camAt = null; sidePose();
    // out of the tangle, the camera swings back from your eyes to beside you
    swingNow = opt.swingFrom ? { from: opt.swingFrom, to: null, t: 0, then: null } : null;
    makeBugs();
  }
  const span = layer => FW.roadSpan(R, layer);
  // what's on the road, for drawing and for what A can reach
  function things() {
    const out = [];
    R.items.forEach(it => { if (!S.today[it.key]) out.push({ kind: 'item', key: it.key, id: it.id, layer: it.layer, x: it.x }); });
    (S.drops.road || []).forEach((d, i) => out.push({ kind: 'drop', key: 'drop:' + i, d, id: d.id, layer: d.layer, x: d.x }));
    R.runes.forEach(r => out.push({ kind: 'rune', key: 'rune:' + r.id, r, layer: r.layer, x: r.x }));
    FW.pagesHere(S, 'road').forEach(p => out.push({ kind: 'page', key: 'page:' + p.id, id: p.id, layer: p.layer, x: p.x }));
    out.push({ kind: 'hollow', key: 'hollow', layer: R.hollow.layer, x: R.hollow.x });
    out.push({ kind: 'trader', key: 'trader', layer: 'path', x: R.trader });
    return out;
  }
  function reach() {
    // the beetle you face, close, comes before anything else
    if (rb && !rb.plain && rb.layer === P.layer && Math.abs(rb.x - P.x) < .9 && Math.sign(rb.x - P.x) === P.face) return { kind: 'beetle', b: rb, layer: rb.layer, x: rb.x };
    if (moth && !moth.plain && moth.landed > 0 && Math.abs(moth.x - P.x) < TUNE.foeReach && Math.sign(moth.x - P.x) === P.face) return { kind: 'moth', b: moth, layer: P.layer, x: moth.x };
    let best = null, bd = 9;
    things().forEach(o => {
      if (o.layer !== P.layer) return;
      const d = Math.abs(o.x - P.x), near = o.kind === 'trader' ? 1.6 : .8;
      if (d < near && d < bd) { bd = d; best = o; }
    });
    return best;
  }
  // a way or a shaft you're standing on, for its faint corners
  const standingOn = () => hop ? null : FW.roadShaft(R, P) || FW.roadWay(R, P);

  function act(o) {
    if (!o) return;
    if (o.kind === 'trader') return traderCard();
    if (o.kind === 'page') return findPage(o.id);
    // the way to the hollow opens with its build (build 4)
    if (o.kind === 'hollow') { SFX.no(); return msg('hollowShut'); }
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
  // Over the stones to the other layer: a short hop you can follow (it was a
  // jump between frames at first). Nothing else moves you meanwhile.
  const HOP = .4;
  const spot = (layer, x) => { const l = FW.roadSpan(R, layer); return { x, y: l.y, z: l.z }; };
  function take(way) {
    hop = { from: me(), to: spot(way.to, way.x), t: 0 };
    P.layer = way.to; P.x = way.x; upDown.armed = false; SFX.take();
  }
  // where you're drawn: in your layer, or part way across
  function me() {
    if (!hop) return spot(P.layer, P.x);
    const k = Math.min(1, hop.t / HOP), l = c => hop.from[c] + (hop.to[c] - hop.from[c]) * k;
    return { x: l('x'), y: l('y') + (FX.reduce ? 0 : Math.sin(k * Math.PI) * .35), z: l('z') };
  }

  // ---------- Bramble, and the moth ----------
  // Bramble the beetle walks its round on the east layer, over Sorrel's
  // second page (22 Dec; until then it came along the layer and up onto the
  // path). It plays as the tangle's does, in a line: it sees you if you're in
  // front of it, stings from the front, B with the pick three times shatters
  // it, and A held behind it frees it.
  const B = R.beetles[0], PY = .5;
  function makeBugs() {
    const st = S.beetles[B.id] || 'frostbit';
    rb = st === 'smashed' ? null : { id: B.id, layer: B.layer, x: B.round[1], y: PY, ang: Math.PI, route: [[B.round[0], 0], [B.round[1], 0]], ri: 0, seen: 0, hits: 0, ring: 0, cool: 0, back: 0, calm: 0, flash: 0, plain: st === 'saved' };
    const M = R.moths[0], f = FW.foe(S, M.id);
    moth = f === 'smashed' ? null : Object.assign(FW.newMoth(R, M), { foe: true, plain: f === 'saved' });
    still = 0;
  }
  const meOnLine = () => ({ x: P.x, y: P.layer === B.layer ? PY : 99 });
  function stung(from) {
    sting = .4; SFX.hurt(); FW.hurt(S, TUNE.beetleHit); save(); hud();
    const sp = span(P.layer); P.x = Math.max(sp.from + (P.layer === 'path' ? 1 : 0), Math.min(sp.to, P.x + Math.sign(P.x - from || 1) * .8));
  }
  function stepBugs(dt) {
    sting = Math.max(0, sting - dt);
    const loud = IN.run && moving;
    if (rb) {
      rb.flash = Math.max(0, rb.flash - dt);
      const p = meOnLine(), sees = !rb.plain && P.layer === B.layer && FW.roadSees(rb, p.x, loud), sp = span(B.layer);
      const r = FW.beetleStep(rb, p, dt, { solid: () => false, sees, sunny: false, use: IN.use() });
      rb.y = PY; rb.x = Math.max(sp.from, Math.min(sp.to, rb.x));
      if (r.freed) { FW.free(S, rb.id); rb.plain = true; SFX.rare(); save(); }
      if (r.stung) stung(rb.x);
    }
    if (moth) {
      moth.flash = Math.max(0, moth.flash - dt);
      still = moving || hop ? 0 : still + dt;
      const at = me(), was = moth.hunt > 0, r = FW.mothStep(moth, { ...at, face: P.face, span: span(P.layer) }, dt, { loud, moving: moving || !!hop, still, use: IN.use() && P.face === Math.sign(moth.x - P.x) });
      if (moth.hunt > 0 && !was) SFX.no();
      if (r.freed) { FW.freeFoe(S, moth.id); moth.plain = true; moth.landed = 0; SFX.rare(); save(); }
      // over the stones a sting would move you off the hop, and snap you back
      if (r.stung && !hop) stung(moth.x);
    }
  }
  function hit(o) {
    if (o && o.kind === 'beetle' && pickHit(o.b, 'road', i => ({ x: o.b.x + (i - .5) * .4, layer: o.b.layer }))) rb = null;
    // hit, a settled moth is too dazed to fly for a moment more
    if (o && o.kind === 'moth') { if (pickHit(moth, 'road', i => ({ x: moth.x + (i - .5) * .4, layer: P.layer }))) moth = null; else if (moth.flash > 0) moth.landed = Math.max(moth.landed, 2); }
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
    if (hop) { hop.t += dt; if (hop.t >= HOP) hop = null; moving = false; IN.words('', ''); return stepBugs(dt); }
    const d = IN.dir();
    // up goes in (to a deeper layer, or up a shaft), down comes out, one way
    // a press; held while you walk, it takes the next one you reach
    const intent = FW.roadIntent(upDown, d.y);
    if (intent) {
      const way = FW.roadWay(R, P, intent);
      if (way) take(way);
      else if (intent === 'up') { const sh = FW.roadShaft(R, P); if (sh) { upDown.armed = false; return intoShaft(sh); } }
    }
    // left and right are the screen's: the camera faces the tangle, so the
    // world's +x is on the screen's left (FW.screenRight)
    let dx = (Math.abs(d.x) > .3 ? d.x : 0) * SCREEN;
    if (!dx && !d.y && IN.point) { const sx = IN.point.x - 160; dx = Math.abs(sx) > 12 ? Math.sign(sx) * SCREEN : 0; }
    const moved = dx ? FW.roadMove(R, P, dx, dt, S, IN.run) : 0;
    if (dx) P.face = Math.sign(dx);
    moving = moved > 0; if (moving) { walkT += dt * FW.speed(S, IN.run); FW.walked(S, moved, IN.run); }
    // the west end of the path is the nook's east door
    if (P.layer === 'path' && P.x < R.from + .5) { go('area:base', { at: { x: 18, y: 4 } }); return; }
    if (P.layer === 'path' && P.x > R.trader - 2 && !S.mapped.journey) { FW.mapSeg(S, 'journey'); save(); }
    stepBugs(dt);
    const o = reach();
    setPrompt('');
    showWords(o, o && (o.kind === 'moth' || o.kind === 'beetle' && FW.canFree(o.b, meOnLine(), false)));
    // with nothing else in reach, A takes the way or the shaft you're at
    const sh = !o && FW.roadShaft(R, P), way = !o && !sh && FW.roadWay(R, P);
    if (sh || way) IN.words(t(way && way.dir === 'down' ? 'ctrl.comeOut' : 'ctrl.goIn'), '');
    if (IN.act()) { if (sh) return intoShaft(sh); if (way) take(way); else act(o); }
    if (IN.hit()) hit(o);
  }
  function intoShaft(sh) {
    const l = FW.shaftLanding(sh), eye = window.FP3D && FP3D.tanglePose ? FP3D.tanglePose({ x: l.x + .5, y: l.y + .5, ang: Math.PI / 2, pitch: 0 }) : sidePose();
    swingNow = { from: sidePose(), to: eye, t: 0, then: () => go('tangle:', { at: { x: l.x, y: l.y, ang: Math.PI / 2 } }) };
  }

  // The camera beside the path, following you along and part of the way into
  // a layer (FW.roadCam). Ours: 5 tiles out and about 2 up, looking down over
  // the path into the layers.
  const CAM = { back: 5, y: 1.9, pitch: -.3 }, YAW = -Math.PI, SCREEN = FW.screenRight(YAW);
  let camX = null, camAt = null;   // camAt: the depth and height it's framed on, easing to your layer's
  function sidePose(p = P) {
    const want = Math.max(R.from + 5, Math.min(R.to - 5, p.x));
    camX = camX == null ? want : camX;
    const c = lens();
    return { x: camX, y: c.y, z: c.z, yaw: YAW, pitch: CAM.pitch };
  }
  function lens() { if (!camAt) { const l = FW.roadSpan(R, P.layer); camAt = { z: l.z, y: l.y }; } return FW.roadCam(R, CAM, camAt); }
  function follow(dt) { const want = Math.max(R.from + 5, Math.min(R.to - 5, P.x)); camX = camX == null ? want : camX + (want - camX) * Math.min(1, dt * 4);
    lens(); const l = FW.roadSpan(R, P.layer), k = Math.min(1, dt * (FX.reduce ? 60 : 5)); camAt.z += (l.z - camAt.z) * k; camAt.y += (l.y - camAt.y) * k; }

  function draw(g) {
    if (drawer) return drawer(g);
    g.fillStyle = 'rgb(30,40,62)'; g.fillRect(0, 0, 320, 180);
    return { lens: 'gentle', glows: [], motes: true, at: () => 9 };
  }
  return {
    enter, step, draw, things, sidePose, SCREEN, follow, span, CAM, pose, swingState,
    get beetle() { return rb; }, get moth() { return moth; }, get sting() { return sting; }, get swinging() { return !!swingNow; },
    me, get focus() { return lens().focus; },
    reach: () => reach(), standingOn: () => standingOn(),
    drawWith(fn) { drawer = fn; },
    get ready() { return !!drawer; },
    get P() { return P; }, get walkT() { return walkT; }, get moving() { return moving; },
    set camX(v) { camX = v; },
  };
})();
