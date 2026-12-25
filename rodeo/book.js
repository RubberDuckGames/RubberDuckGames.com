// Rodeo: How to play, the picture book (RDG.book, shared/DESIGN-howto.md).
// Until 23 Dec Rodeo had no help at all past "TAP GO TO RUN"; real barrel
// racers test it, so the pages stay plain: the arena, the stick bottom left,
// the round GO on the right, and a hand that pushes or taps them, then what
// the horse does.
//
// Each scene is the game's own draw(): a pretend run (G, C and the roping
// clock) is swapped in, drawn into the game's low-res canvas `lo`, and put
// back. That clobbers `lo` between the game's frames, which is harmless: the
// game's loop redraws it whole before copying it out (Bread's book does the
// same).
//
// The book is 200 x 125 at 1.6x, not the usual 200 x 120 at 2x: that makes
// the canvas 320 x 200, the arena exactly, so the whole arena (gate, all
// three barrels, the clock, the roping meter) shows at one screen pixel a
// game pixel. A 200 x 120 piece at 2x cut off the gate or the meter.
const HOWTO = (() => {
  const WORDS = {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How to play',
    go: 'GO',
    tied: 'TIED!',
    card: { best: 'New best!', again: 'Run again', pill: 'Best {t}' },
    pages: {
      run: { title: 'Run', text: 'Tap GO to run. Keep tapping to go faster.' },
      barrels: { title: 'Barrels', text: 'Push the stick to steer round each barrel, then run home.' },
      tip: { title: 'Knocked barrel', text: 'A knocked barrel adds 5 seconds. Ease off before the turn.' },
      poles: { title: 'Poles', text: 'Weave the poles. Steer smoothly so her leads change clean.' },
      chase: { title: 'Chase', text: 'Roping: tap GO to catch up to the steer.' },
      throw: { title: 'Throw', text: 'Hold GO to swing the loop. Let go to throw.' },
      hold: { title: 'Hold on', text: 'Hold GO to lift the dot. Keep it in the green.' },
      tie: { title: 'Tie', text: 'Do it again to tie. Three steers, one clock.' },
      best: { title: 'Best time', text: 'Your best time is kept. Tap Run again to beat it.' },
    },
  };

  const BW = 200, BH = 125, K = BW / W;     // book units per arena pixel
  // RDG.book.pad at size 60 with its box at BTNS puts A (GO here) at GO
  const STICK = [24, 100], BTNS = [138, 62], GO = [138 + 8 * 60 / 10.5, 62 + 5.5 * 60 / 10.5], REST = [120, 120];
  const sm = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * q;
  const clamp01 = q => Math.max(0, Math.min(1, q));
  const tap = (p, t) => [[t - .15, p[0], p[1]], [t, p[0], p[1], 1], [t + .12, p[0], p[1], 1], [t + .22, p[0], p[1]]];
  const onGo = h => !!(h && h.down && Math.hypot(h.x - GO[0], h.y - GO[1]) < 14);
  const pushOf = h => h && h.down && Math.hypot(h.x - STICK[0], h.y - STICK[1]) < 18 ? [Math.max(-1, Math.min(1, (h.x - STICK[0]) / 9)), Math.max(-1, Math.min(1, (h.y - STICK[1]) / 9))] : [0, 0];
  const pad = (g, h) => RDG.book.pad(g, { stick: STICK, push: pushOf(h), btns: BTNS, size: 60, press: onGo(h) ? 'a' : null, a: WORDS.go, b: '', x: '' });

  // a pretend run, like newRun's
  function fake(o = {}) {
    return {
      state: 'clock', t: 0, pen: 0, next: 0, dust: [], pop: null, round: 1, phase: 'chase', held: false, heldT: 0, cool: 0, nearT: -1e9,
      h: { x: 160, y: 190, hd: -Math.PI / 2, vx: 0, vy: 0, s: 0, lead: 0, calm: 1, wrong: 0 },
      barrels: [{ x: 235, y: 112, sign: 1 }, { x: 85, y: 112, sign: -1 }, { x: 160, y: 40, sign: -1 }].map(b => ({ ...b, sum: 0, last: null, done: false, hit: false })),
      poles: Array.from({ length: POLE.n }, (_, i) => ({ x: POLE.x0 + i * POLE.gap, y: POLE.y, hit: false })),
      steer: { x: 160, y: 93, hd: 0, s: 0 }, meter: { m: 0, dot: .5, v: 0, c: .5 },
      ...o,
    };
  }
  // draw the pretend run with the game's draw(), then copy the arena to the page.
  // The roping prompt (HOLD GO, LET GO) says SPACE with a mouse; the book shows
  // touch, so matchMedia answers as a phone while it draws.
  function scene(g, ev, run, now, sum = 0) {
    const keep = { G, C, sum: ROPE.sum, mm: window.matchMedia };
    G = run; C = ev; ROPE.sum = sum;
    window.matchMedia = q => q === '(pointer:coarse)' ? { matches: true } : keep.mm.call(window, q);
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
    try { draw(now); } finally { cx.restore(); G = keep.G; C = keep.C; ROPE.sum = keep.sum; window.matchMedia = keep.mm; }
    g.drawImage(lo, 0, 0, W, H, 0, 0, BW, BH);
  }

  // a smooth path through points (Catmull-Rom), walked by distance
  function path(pts, n = 16) {
    const p = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t, f = (u, v, w, z) => .5 * (2 * v + (-u + w) * t + (2 * u - 5 * v + 4 * w - z) * t2 + (-u + 3 * v - 3 * w + z) * t3);
        p.push([f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])]);
      }
    }
    p.push(pts[pts.length - 1]);
    const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const len = cum[cum.length - 1];
    function at(d) {
      d = Math.max(0, Math.min(len - .01, d));
      let i = 1; while (cum[i] < d) i++;
      const q = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), [x0, y0] = p[i - 1], [x1, y1] = p[i];
      return { x: lerp(x0, x1, q), y: lerp(y0, y1, q), hd: Math.atan2(y1 - y0, x1 - x0) };
    }
    return { at, len, distAt: i => cum[i * n] };
  }
  // the dust a running horse leaves, as the game's step() drops it, from where it was
  const trail = (posAt, k, every = .1, n = 5) => {
    const d = [];
    for (let i = 1; i <= n; i++) { const a = i * every, p = posAt(k - a); if (p) d.push({ x: p.x - Math.cos(p.hd) * 7, y: p.y - Math.sin(p.hd) * 7, t: a }); }
    return d;
  };
  // the stick pushed the way the horse heads, sampled into the hand's path
  function steerWay(posAt, t0, t1) {
    const w = [[0, ...REST], [t0 - .5, ...STICK], [t0 - .4, ...STICK, 1]];
    for (let t = t0; t <= t1; t += .1) { const p = posAt(t); w.push([t, STICK[0] + Math.cos(p.hd) * 9, STICK[1] + Math.sin(p.hd) * 9, 1]); }
    w.push([t1 + .1, ...STICK], [t1 + .7, ...REST]);
    return w;
  }
  // a horse's speed from taps on GO, by the game's own numbers (TUNE)
  function taps(times, k, dt = 1 / 60) {
    let s = 0, y = 0, i = 0;
    for (let t = 0; t < k; t += dt) {
      while (i < times.length && times[i] <= t) { s = Math.min(TUNE.max, Math.max(s, TUNE.cruise) + TUNE.tap); i++; }
      if (i) { s -= (TUNE.drag + TUNE.dragV * s) * dt; s = Math.max(TUNE.cruise, s); }
      y += s * dt;
    }
    return { s, d: y };
  }
  const tapWay = (times, end) => [[0, ...REST], ...times.flatMap(t => tap(GO, t)), [end, ...REST]];

  // ---------- Barrels ----------
  const RUN_TAPS = [.8, 1.25, 1.7, 2.15, 2.6];
  const RUN_END = (() => { for (let t = 3; t < 8; t += .02) if (190 - taps(RUN_TAPS, t).d < 64) return t + .4; return 5.5; })();   // up to the far barrel, then again
  const RUN_IN = (() => { for (let t = 0; t < 6; t += .02) if (190 - taps(RUN_TAPS, t).d < LINE) return t; return 6; })();   // when the clock starts
  // the cloverleaf: up the middle, round the right barrel turned right, across
  // to the left barrel and round it turned left, up to the far one, round it
  // turned left, and home through the gate
  const CLOVER = path([[160, 198], [160, 165], [186, 140], [212, 112], [235, 89], [258, 112], [235, 135], [210, 120], [150, 95], [85, 89], [62, 112], [85, 135], [108, 112], [150, 70], [183, 40], [160, 17], [137, 40], [150, 62], [160, 100], [160, 150], [160, 199]]);
  const CL = { t0: .7, v: 165 };
  CL.t1 = CL.t0 + CLOVER.len / CL.v;
  const clAt = k => CLOVER.at((k - CL.t0) * CL.v);
  const clockWhen = y => { for (let t = CL.t0; t < CL.t1; t += .01) if ((clAt(t).y < LINE) === y) return t; return CL.t1; };
  CL.in = clockWhen(true);
  CL.out = (() => { for (let t = CL.t1; t > CL.t0; t -= .01) if (clAt(t).y < LINE) return t; return CL.t1; })();
  const CL_DONE = [7, 12, 17].map(i => CL.t0 + CLOVER.distAt(i) / CL.v);

  // straight at the left barrel, flat out and too wide
  const TIP = path([[250, 170], [200, 150], [140, 128], [88, 113], [40, 100], [20, 96]], 12);
  const TP = { t0: .6, taps: [.6, .8, 1, 1.2, 1.4, 1.6, 1.8] };
  const tpAt = k => { const r = taps(TP.taps, k); return { ...TIP.at(r.d), s: r.s }; };
  const TP_HIT = (() => { for (let t = 0; t < 6; t += .01) { const p = tpAt(t); if (Math.hypot(p.x - 85, p.y - 112) < 10) return t; } return 3; })();

  // ---------- Poles ----------
  // weaving back up the line toward the gate, crossing it in each gap
  const PL = { x0: 300, x1: 30, v: 78, t0: .7 };
  PL.t1 = PL.t0 + (PL.x0 - PL.x1) / PL.v;
  const plAt = k => {
    const x = PL.x0 - clamp01((k - PL.t0) / (PL.t1 - PL.t0)) * (PL.x0 - PL.x1), y = POLE.y + 15 * Math.sin(Math.PI * (x - gapX(0)) / POLE.gap);
    const dy = 15 * Math.PI / POLE.gap * Math.cos(Math.PI * (x - gapX(0)) / POLE.gap);
    return { x, y, hd: Math.atan2(dy, -1) };
  };

  // ---------- Roping ----------
  const CH = { taps: [.8, 1.3, 1.8, 2.3, 2.8] };
  const chSteer = k => ({ x: 130 + 26 * k, y: 96 + 8 * Math.sin(k * 1.3), hd: Math.atan2(8 * 1.3 * Math.cos(k * 1.3), 26), s: 58 });
  const chHorse = k => { const s = chSteer(k), q = sm((k - .9) / 3.1); return { x: lerp(34, s.x - 30, q), y: lerp(96, s.y, q), hd: Math.atan2(s.y - lerp(96, s.y, q), 1), s: 40 + 100 * Math.sin(Math.PI * clamp01((k - .8) / 3.2)) }; };
  // right of the meter, so the throw isn't hidden behind it when the meter comes up
const throwSteer = k => ({ x: 150 + 24 * k, y: 100 + 6 * Math.sin(k * 1.4), hd: Math.atan2(6 * 1.4 * Math.cos(k * 1.4), 24), s: 58 });
  const TH = { hold: .9, let: 2.7 };
  // the meter: the green drifts, the dot follows it a beat behind, and GO is
  // held while the dot rises (the way the game's lift and fall move it)
  const meter = (k, sp, amp, lag) => ({ c: .5 + amp * Math.sin(k * sp), dot: .5 + amp * Math.sin((k - lag) * sp) });
  function holdWay(sp, lag, t0, t1, loop) {
    const w = [[0, ...REST], [t0 - .4, ...GO]];
    let was = null;
    for (let t = t0; t <= t1; t += .05) {
      const up = Math.cos((t - lag) * sp) > 0;
      if (up !== was) { w.push([t, ...GO, ...(up ? [1] : [])]); was = up; }
    }
    w.push([t1, ...GO], [t1 + .6, ...REST], [loop, ...REST]);
    return w;
  }
  const HD = { sp: 1.3, amp: .22, lag: .3, t0: .7, t1: 5 };
  const TI = { sp: 1.8, amp: .25, lag: .25, t0: .7, t1: 4.4 };

  const SCENES = {
    run: { loop: RUN_END, way: tapWay(RUN_TAPS, 3.4).concat([[RUN_END, ...REST]]),
      draw(g, k, now, h) {
        const r = taps(RUN_TAPS, k), y = Math.max(64, 190 - r.d), tIn = k > RUN_IN ? RUN_IN : null;
        const at = t => ({ x: 160, y: Math.max(64, 190 - taps(RUN_TAPS, t).d), hd: -Math.PI / 2 });
        const run = fake({ state: tIn === null ? 'run' : 'clock', t: tIn === null ? 0 : k - tIn, h: { ...fake().h, y, s: r.d ? r.s : 0 }, dust: r.d > 2 ? trail(t => t > 0 && taps(RUN_TAPS, t).d > 1 ? at(t) : null, k) : [] });
        scene(g, EVENTS.barrels, run, k * 1000); pad(g, h);
      } },
    barrels: { loop: CL.t1 + 1.6, way: steerWay(clAt, CL.t0, CL.t1),
      draw(g, k, now, h) {
        const p = k < CL.t0 ? clAt(CL.t0) : clAt(Math.min(k, CL.t1)), going = k > CL.t0 && k < CL.t1, ahead = clAt(Math.min(k, CL.t1) + .1);
        const next = CL_DONE.filter(t => k > t).length, home = k >= CL.out;
        const run = fake({
          state: home ? 'done' : k > CL.in ? 'clock' : 'run', t: Math.max(0, Math.min(k, CL.out) - CL.in), next,
          h: { ...fake().h, x: p.x, y: p.y, hd: p.hd, s: going ? 140 : 0, lead: Math.sign(Math.sin(ahead.hd - p.hd)) },
          dust: going ? trail(t => t > CL.t0 ? clAt(t) : null, k) : [],
        });
        run.barrels.forEach((b, i) => b.done = i < next);
        scene(g, EVENTS.barrels, run, going || home ? k * 1000 : 0); pad(g, h);
      } },
    tip: { loop: 5, way: [[0, ...REST], [.4, ...GO], ...TP.taps.flatMap(t => [[t, ...GO, 1], [t + .1, ...GO]]), [2.6, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const p = tpAt(k), hit = k > TP_HIT, moving = k > TP.taps[0];
        const run = fake({ state: 'clock', t: 6.4 + k, pen: hit ? 5 : 0, next: 1, h: { ...fake().h, x: p.x, y: p.y, hd: p.hd, s: moving ? p.s : 0 },
          pop: hit && k - TP_HIT < 1 ? { x: 85, y: 102, t: k - TP_HIT } : null, dust: moving ? trail(t => t > TP.taps[0] ? tpAt(t) : null, k) : [] });
        run.barrels[0].done = true; run.barrels[1].hit = hit;
        scene(g, EVENTS.barrels, run, k * 1000); pad(g, h);
      } },
    poles: { loop: PL.t1 + 1.4, way: steerWay(plAt, PL.t0, PL.t1),
      draw(g, k, now, h) {
        const p = plAt(k), going = k > PL.t0 && k < PL.t1;
        // the gaps crossed so far: at gapX(5) first, then down to gapX(-1)
        const crossed = WEAVE.slice(0, 7).filter(gp => p.x < gapX(gp)).length;
        const run = fake({ state: 'clock', t: 9.2 + Math.max(0, Math.min(k, PL.t1) - PL.t0), next: crossed,
          h: { ...fake().h, x: p.x, y: p.y, hd: p.hd, s: going ? 110 : 0, lead: Math.sign(Math.cos(Math.PI * (p.x - gapX(0)) / POLE.gap)) },
          dust: going ? trail(t => t > PL.t0 ? plAt(t) : null, k) : [] });
        scene(g, EVENTS.poles, run, going ? k * 1000 : 0); pad(g, h);
      } },
    chase: { loop: 5.5, way: tapWay(CH.taps, 3.6).concat([[5.5, ...REST]]),
      draw(g, k, now, h) {
        const s = chSteer(k), hr = chHorse(k), close = Math.hypot(s.x - hr.x, s.y - hr.y) < TUNE.range;
        const run = fake({ state: 'clock', t: k, steer: s, h: { ...fake().h, ...hr }, nearT: close ? performance.now() : -1e9,
          dust: trail(t => t > .8 ? chHorse(t) : null, k).concat(trail(chSteer, k, .1, 3)) });
        scene(g, EVENTS.rope, run, now); pad(g, h);
      } },
    throw: { loop: 5.6, way: [[0, ...REST], [TH.hold - .3, ...GO], [TH.hold, ...GO, 1], [TH.let, ...GO, 1], [TH.let + .1, ...GO], [TH.let + .7, ...REST], [5.6, ...REST]],
      draw(g, k, now, h) {
        const s = throwSteer(k), cast = k > TH.let, hx = s.x - (cast ? 30 + (k - TH.let) * 4 : 30);
        const run = fake({ state: 'clock', t: 4 + k, steer: s, h: { ...fake().h, x: hx, y: s.y, hd: 0, s: 90 }, nearT: performance.now(),
          phase: cast ? 'rope' : 'chase', heldT: k > TH.hold && !cast ? k - TH.hold : 0, meter: { m: .3, dot: .5, v: 0, c: .5 },
          dust: trail(throwSteer, k, .1, 3) });
        scene(g, EVENTS.rope, run, now); pad(g, h);
      } },
    hold: { loop: 6.6, way: holdWay(HD.sp, HD.lag, HD.t0, HD.t1, 6.6),
      draw(g, k, now, h) {
        const s = throwSteer(2 + Math.min(k, HD.t1) * .5), m = meter(Math.min(k, HD.t1), HD.sp, HD.amp, HD.lag), done = k > HD.t1;
        const run = fake({ state: 'clock', t: 7 + k, steer: { ...s, s: done ? 0 : 40 }, h: { ...fake().h, x: s.x - 22, y: s.y, hd: 0, s: done ? 0 : 42 },
          phase: done ? 'tie' : 'rope', meter: done ? { m: .4, dot: .5, v: 0, c: .5 } : { m: lerp(.3, 1, clamp01((k - HD.t0) / (HD.t1 - HD.t0))), v: 0, ...m } });
        scene(g, EVENTS.rope, run, now); pad(g, h);
      } },
    tie: { loop: 6.2, way: holdWay(TI.sp, TI.lag, TI.t0, TI.t1, 6.2),
      draw(g, k, now, h) {
        const s = { ...throwSteer(5), s: 0 }, m = meter(Math.min(k, TI.t1), TI.sp, TI.amp, TI.lag), done = k > TI.t1;
        // the clock stops once tied; the state stays 'clock', since the game
        // draws the meter only while roping and it should stay up for a beat
        const run = fake({ state: 'clock', t: 12.4 - Math.max(0, TI.t1 - k), steer: s, h: { ...fake().h, x: s.x - 22, y: s.y, hd: 0, s: 0 },
          phase: 'tie', meter: { m: lerp(.4, 1, clamp01((k - TI.t0) / (TI.t1 - TI.t0))), v: 0, ...m },
          pop: done && k - TI.t1 < 1 ? { x: s.x, y: s.y - 12, t: k - TI.t1, say: WORDS.tied } : null });
        scene(g, EVENTS.rope, run, now); pad(g, h);
      } },
    // the end card, drawn small over the arena, then Run again: back at the gate
    best: { loop: 5, way: [[0, ...REST], ...tap([132, 84], 1.6), [2.4, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const card = k < 1.75, again = !card;
        const run = fake({ state: card ? 'done' : 'run', t: card ? 15.42 : 0, next: card ? 3 : 0, h: { ...fake().h, y: card ? 192 : 190 } });
        run.barrels.forEach(b => b.done = card);
        scene(g, EVENTS.barrels, run, again ? k * 1000 : 0);
        // the Best pill, as the top bar shows it
        g.font = `5px ${PIX}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const pill = WORDS.card.pill.replace('{t}', '15.42'), pw = g.measureText(pill).width + 10;
        g.fillStyle = '#fffdf7'; g.fillRect(BW - pw - 6, 5, pw, 11); g.strokeStyle = '#d8c096'; g.lineWidth = 1; g.strokeRect(BW - pw - 6 + .5, 5.5, pw - 1, 10);
        g.fillStyle = '#3b2a1a'; g.fillText(pill, BW - 6 - pw / 2, 11);
        if (card) {
          g.fillStyle = 'rgba(60,40,20,.45)'; g.fillRect(0, 0, BW, BH);
          g.fillStyle = '#fffdf7'; g.fillRect(50, 26, 100, 70); g.strokeStyle = '#3b2a1a'; g.lineWidth = 2; g.strokeRect(51, 27, 98, 68);
          g.fillStyle = '#3b2a1a'; g.font = `12px ${PIX}`; g.fillText('15.42', 100, 44);
          g.font = `5px ${PIX}`; g.fillStyle = '#7a6450'; g.fillText(WORDS.card.best, 100, 60);
          const pressed = h && h.down;
          g.fillStyle = pressed ? '#a83224' : '#c0392b'; g.fillRect(104, 76, 42, 14); g.fillStyle = '#fff'; g.font = `4px ${PIX}`; g.fillText(WORDS.card.again, 125, 83.5);
        }
      } },
  };
  const ORDER = ['run', 'barrels', 'tip', 'poles', 'chase', 'throw', 'hold', 'tie', 'best'];
  const pages = () => ORDER.map(id => ({ ...WORDS.pages[id], loop: SCENES[id].loop, way: SCENES[id].way, draw: SCENES[id].draw }));
  return { WORDS, SCENES, pages, BW, BH };
})();

// ---------- Opening it ----------
// The book goes in Rodeo's own card (#cover, #card) over whatever is there;
// what was in the card is set aside whole, listeners and all, and put back on
// Close (Bread's way), so it comes back to the title screen, the events, a
// result card or the run it was opened over from Menu. The run waits while
// it's up (loop() in game.js asks bookUp()).
let bookSaved = null;
function bookUp() { return !!bookSaved; }
function openBook() {
  if (bookSaved) return;
  const card = $('#card'), cover = $('#cover');
  bookSaved = { nodes: [...card.childNodes], hidden: cover.hidden, focus: document.activeElement };
  card.replaceChildren(); cover.hidden = false;
  const host = document.createElement('div'); card.append(host);
  RDG.book({ w: HOWTO.BW, h: HOWTO.BH, scale: 1.6, pages: HOWTO.pages(), labels: HOWTO.WORDS.labels, onClose: closeBook }).show(host, 0);
}
function closeBook() {
  if (!bookSaved) return;
  const { nodes, hidden, focus } = bookSaved; bookSaved = null;
  $('#card').replaceChildren(...nodes); $('#cover').hidden = hidden;
  if (focus && focus.isConnected) focus.focus({ preventScroll: true });
}
RDG.howto(() => openBook());
