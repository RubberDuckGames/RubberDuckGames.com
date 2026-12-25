// Rodeo Test (Trello #46). Decided 31 Oct: neighbors who barrel race say the
// games they've tried are too slow or don't play well, so this tests only how
// the horse feels: one horse, the clock, and two events. They played the
// barrels, loved it, and asked for pole bending, so that came next, then
// steer roping. Horse colors, saddles and the ride-in are still to come.
// The main rule: speed widens the turn. Come in flat out and you swing wide or
// clip the barrel; ease off, turn tight, then drive out. All in these numbers:
const TUNE = {
  max: 165,      // top speed, arena pixels a second
  tap: 30,       // speed each tap adds
  drag: 50,      // speed lost a second just by not tapping...
  dragV: .32,    // ...plus this share of the current speed
  cruise: 30,    // the slowest the horse goes once it's running
  grip: 430,     // how hard it can turn: a higher number means tighter at speed
  spin: 5.2,     // fastest it can turn at low speed, radians a second
  slip: 7,       // how quickly it stops sliding after a turn
  scrub: .55,    // speed a hard turn costs
  // Leads: a loping horse balances on the front leg that matches its turn, so
  // it changes leads when the turn flips. Steer straight for a moment between
  // turns and the change is clean; snap across and it's on the wrong lead.
  straight: .12, // seconds of going straight that make a clean change
  wrongT: .3,    // how long the wrong lead lasts, seconds
  wrong: .7,     // share of its turning it has on the wrong lead
  wrongDrag: 40, // extra speed lost a second on the wrong lead
  // Roping
  range: 50,     // how close the horse has to be to cast
  swing: .16,    // seconds GO has to be held before it's a swing, not a tap
  grace: .7,     // a cast still counts this long after the steer was in range
  fill: .6,      // meter gained a second in the green
  drain: .2,     // meter lost a second out of it
};
// Decided 31 Oct: roping is three rounds, three steers on one clock. A tester
// who's good at Stardew fishing needed three tries with one setting, so round 1
// is gentle and it builds from there. steer: how fast it runs. flee: extra speed
// once the horse is close. lift and fall: how hard GO lifts the dot and how hard
// it drops. green: half the height of the green spot. drift: how fast that moves.
const ROUNDS = [
  { steer: 58, flee: 0, lift: 1.5, fall: 1.1, green: .27, drift: .22 },
  { steer: 72, flee: 5, lift: 1.9, fall: 1.4, green: .21, drift: .34 },
  { steer: 86, flee: 10, lift: 2.3, fall: 1.7, green: .17, drift: .48 },
];
const ROPE = { sum: 0 };   // the clock so far, across the rounds
const R = () => ROUNDS[G.round - 1];
const $ = s => document.querySelector(s);
const cv = $('#cv'), out = cv.getContext('2d');
const W = 320, H = 200;
const lo = document.createElement('canvas'); lo.width = W; lo.height = H;
const cx = lo.getContext('2d');
const PIX = '"Press Start 2P", monospace';
const LINE = 165, GATE = [130, 190], FENCE = { x0: 10, x1: W - 10, y0: 8, y1: 178 };
// Pole bending: six poles in a line. Racers' poles are 21 feet apart; the gap
// here is whatever lets this horse make the weave. The gate is at the end of
// the line, as it is in a real arena, so the poles run the long way.
const POLE = { x0: 62, gap: 40, y: 93, n: 6, line: 28, gate: [63, 123] };
const EVENTS = {
  barrels: { title: 'Barrels', best: 'best', noun: 'barrel', gate: 'bottom', start: { x: 160, y: 190, hd: -Math.PI / 2 }, inside: (x, y) => y < LINE, inGate: h => h.x > GATE[0] && h.x < GATE[1], out: h => h.y > 196 },
  poles: { title: 'Poles', best: 'bestPoles', noun: 'pole', leads: true, gate: 'left', start: { x: 6, y: POLE.y, hd: 0 }, inside: x => x > POLE.line, inGate: h => h.y > POLE.gate[0] && h.y < POLE.gate[1], out: h => h.x < 1 },
  rope: { title: 'Roping', best: 'bestRope', rope: true, gate: 'none', start: { x: 22, y: POLE.y, hd: 0 }, inside: () => true, inGate: () => false, out: () => false },
};

// ---------- Saved best time (this browser only) ----------
const KEY = 'rodeo-test';
const S = Object.assign({ best: null, sound: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
let C = EVENTS.barrels;
function hud() { $('#hBest').textContent = `Best ${S[C.best] ? S[C.best].toFixed(2) : '--'}`; $('#soundBtn').textContent = S.sound ? '🔔' : '🔕'; }
$('#soundBtn').onclick = () => { S.sound = !S.sound; persist(); hud(); };

// ---------- Sounds ----------
const tone = RDG.sound({ on: () => S.sound, vol: .04 });
const sfx = {
  hoof: () => tone(110, .04, 'square', 0, .025),
  clang: () => { tone(220, .25, 'square', 0, .05, 80); tone(330, .2, 'square', .03, .03, 120); },
  ding: () => [784, 1047].forEach((f, i) => tone(f, .08, 'square', i * .06, .035)),
  bell: () => [523, 784].forEach((f, i) => tone(f, .1, 'square', i * .08, .04)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', i * .1, .04)),
};

// ---------- The run ----------
let G = null;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function newRun(ev = C, round = 1) {
  C = ev;
  if (round === 1) ROPE.sum = 0;
  // the right barrel first, turned to the right; then the left and far ones turned to the left
  G = {
    state: 'ready', t: 0, pen: 0, next: 0, dust: [], pop: null, hoof: 0, bump: 0,
    h: { ...C.start, vx: 0, vy: 0, s: 0, lead: 0, calm: 1, wrong: 0 },
    barrels: [{ x: 235, y: 112, sign: 1 }, { x: 85, y: 112, sign: -1 }, { x: 160, y: 40, sign: -1 }].map(b => ({ ...b, sum: 0, last: null, done: false, hit: false })),
    poles: Array.from({ length: POLE.n }, (_, i) => ({ x: POLE.x0 + i * POLE.gap, y: POLE.y, hit: false })),
    dir0: null,
    round, phase: 'chase', held: false, heldT: 0, cool: 0,
    steer: { x: 85, y: POLE.y, hd: 0, s: 0, wait: .4 }, meter: { m: 0, dot: .5, v: 0, c: .5, to: .5, wait: 0 },
  };
  $('#cover').hidden = true; hud();
}
// the gaps to ride through, in order: round the far pole, weave back up the
// line, round the first pole, weave down it, round the far pole again. -1 is
// outside the first pole and n-1 is outside the last one.
const WEAVE = (() => { const end = POLE.n - 1, s = []; for (let g = end; g >= -1; g--) s.push(g); for (let g = 0; g <= end; g++) s.push(g); return s; })();
const courseLength = () => C === EVENTS.poles ? WEAVE.length : G.barrels.length;
function showMenu() {
  G.state = 'menu'; document.documentElement.classList.remove('title');
  $('#card').innerHTML = `<h2>Rodeo</h2><div class="row">${Object.keys(EVENTS).map(k => `<button class="btn" data-ev="${k}">${EVENTS[k].title}</button>`).join('')}</div>
    <div class="row"><button class="btn" type="button" id="evBack">${TITLE_STR.back}</button></div>`;
  $('#cover').hidden = false;
  $('#card').querySelectorAll('[data-ev]').forEach(b => b.onclick = () => newRun(EVENTS[b.dataset.ev]));
  $('#evBack').onclick = titleScreen;
}
// The title screen (#68, 23 Dec, Randi: every game opens on its name, its
// home card picture and what it's about). PRESS START stays as the way in and
// the title screen comes after it; Play goes on to the events. It's the
// kit's look (.rdg-title) on Rodeo's own card, since Rodeo's cards aren't on
// RDG.card yet. How to play (book.js, 23 Dec) sets the card aside and puts it
// back on Close, so it comes back here.
const TITLE_STR = {
  text: 'Race the barrels, weave the poles and rope a steer against the clock. Best on a phone, turned sideways. Tested by real barrel racers.',
  allGames: '← All games', play: 'Play', back: 'Back',
};
function titleScreen() {
  G.state = 'menu'; document.documentElement.classList.remove('title');   // 'menu': keys go to the card's buttons, not the horse
  $('#card').innerHTML = `<div class="rdg-title"><h2>Rodeo</h2><img class="rdg-title-art" src="card.png" alt=""><p class="rdg-title-text">${TITLE_STR.text}</p>
    <div class="row"><a class="btn rdg-title-home" href="../">${TITLE_STR.allGames}</a><button class="btn" type="button" id="titleBook">${HOWTO.WORDS.open}</button><button class="btn go" type="button" id="titlePlay">${TITLE_STR.play}</button></div></div>`;
  $('#cover').hidden = false;
  $('#titleBook').onclick = openBook; $('#titlePlay').onclick = showMenu; $('#titlePlay').focus({ preventScroll: true });
}
function urge() {
  if (!G || G.state === 'menu' || bookUp()) return;
  if (G.state === 'title') return pressStart();
  if (G.state === 'done') return again();
  if (G.state === 'ready') { G.state = C.rope ? 'clock' : 'run'; sfx.bell(); }
  if (C.rope && G.phase !== 'chase') return;
  G.h.s = Math.min(TUNE.max, Math.max(G.h.s, TUNE.cruise) + TUNE.tap);
}
function wanted() {
  if (stick.on && Math.hypot(stick.x, stick.y) > .25) return Math.atan2(stick.y, stick.x);
  const x = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0), y = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
  return x || y ? Math.atan2(y, x) : null;
}
function step(dt) {
  if (!G || G.state === 'ready' || G.state === 'done' || G.state === 'menu' || G.state === 'title') { stepDust(dt); return; }
  if (C.rope && G.phase !== 'chase') return stepMeter(dt);
  const h = G.h, want = wanted();
  let turn = 0;
  h.wrong = Math.max(0, h.wrong - dt);
  if (want !== null) {
    const d = wrap(want - h.hd), way = Math.abs(d) > .12 ? Math.sign(d) : 0;
    if (!way) h.calm += dt;
    else {
      // leads are only in the poles: the barrels stay the way the racers liked them
      if (way !== h.lead) { if (C.leads && h.calm < TUNE.straight && !h.wrong) wrongLead(h); h.lead = way; }
      h.calm = 0;
    }
    const rate = Math.min(TUNE.spin, TUNE.grip / Math.max(h.s, 1)) * (h.wrong ? TUNE.wrong : 1);
    turn = Math.max(-rate * dt, Math.min(rate * dt, d));
    h.hd = wrap(h.hd + turn);
  } else h.calm += dt;
  if (h.wrong) h.s -= TUNE.wrongDrag * dt;
  // a thumb swinging the rope can't tap too, so the horse keeps its speed;
  // when it slowed down, the steer was gone before the cast (seen 31 Oct)
  if (!(C.rope && G.heldT >= TUNE.swing)) h.s -= (TUNE.drag + TUNE.dragV * h.s) * dt;
  h.s -= TUNE.scrub * (Math.abs(turn) / dt / TUNE.spin) * h.s * dt;
  h.s = Math.max(TUNE.cruise, h.s);
  const k = Math.min(1, TUNE.slip * dt), vx = Math.cos(h.hd) * h.s, vy = Math.sin(h.hd) * h.s;
  const sliding = Math.hypot(vx - h.vx, vy - h.vy);
  h.vx += (vx - h.vx) * k; h.vy += (vy - h.vy) * k;
  const ox = h.x, oy = h.y;
  h.x += h.vx * dt; h.y += h.vy * dt;
  // the fence: the only gap is the gate
  G.bump -= dt;
  const inGate = C.inGate(h), leftGate = C.gate === 'left', bottomGate = C.gate === 'bottom';
  if (h.x > FENCE.x1 - 6) { h.x = FENCE.x1 - 6; h.vx *= -.3; bump(h); }
  if (h.x < FENCE.x0 + 6 && (!leftGate || (!inGate && ox >= FENCE.x0 + 6))) { h.x = FENCE.x0 + 6; h.vx *= -.3; bump(h); }
  if (h.y < FENCE.y0 + 6) { h.y = FENCE.y0 + 6; h.vy *= -.3; bump(h); }
  if (h.y > FENCE.y1 - 6 && (!bottomGate || (!inGate && oy <= FENCE.y1 - 6))) { h.y = FENCE.y1 - 6; h.vy *= -.3; bump(h); }
  // the clock runs from crossing the line going in to crossing it coming home
  const was = C.inside(ox, oy), now = C.inside(h.x, h.y), crossedIn = !was && now, crossedOut = was && !now;
  if (G.state === 'run' && crossedIn) { G.state = 'clock'; sfx.bell(); }
  if (G.state === 'clock') G.t += dt;
  if (C === EVENTS.barrels) trackBarrels(h); else if (C === EVENTS.poles) trackPoles(h, oy); else stepSteer(dt, R().steer);
  if (G.state === 'clock' && crossedOut && inGate && G.next === courseLength()) return finish(true);
  if (C.out(h)) return finish(false);
  // hooves and dust
  G.hoof -= Math.hypot(h.vx, h.vy) * dt;
  if (G.hoof <= 0) { G.hoof = 34; sfx.hoof(); }
  if (Math.random() < dt * (h.s / 12 + sliding / 8)) G.dust.push({ x: h.x - Math.cos(h.hd) * 7, y: h.y - Math.sin(h.hd) * 7, t: 0 });
  stepDust(dt);
}
function trackBarrels(h) {
  // barrels: touch one and it tips over, plus 5 seconds
  G.barrels.forEach((b, i) => {
    if (!b.hit && Math.hypot(h.x - b.x, h.y - b.y) < 10) { b.hit = true; G.pen += 5; G.pop = { x: b.x, y: b.y - 10, t: 0 }; sfx.clang(); }
    // going all the way round it the right way counts; the wrong way doesn't
    if (i === G.next && !b.done) {
      const a = Math.atan2(h.y - b.y, h.x - b.x), d = Math.hypot(h.x - b.x, h.y - b.y);
      if (d > 110) { b.sum = 0; b.last = null; }
      else { if (b.last !== null) b.sum = Math.max(0, b.sum + wrap(a - b.last) * b.sign); b.last = a; }
      if (b.sum > 5.2) { b.done = true; G.next++; sfx.ding(); }
    }
  });
}
function trackPoles(h, oy) {
  G.poles.forEach(p => { if (!p.hit && Math.hypot(h.x - p.x, h.y - p.y) < 6) { p.hit = true; G.pen += 5; G.pop = { x: p.x, y: p.y - 10, t: 0 }; sfx.clang(); } });
  // each time the horse crosses the line of poles: the right gap, going the
  // opposite way to the last crossing, counts. Anything else doesn't, and the
  // rings stay put until it's ridden right.
  if ((oy - POLE.y) * (h.y - POLE.y) > 0 || oy === h.y || G.next >= WEAVE.length) return;
  const gap = Math.max(-1, Math.min(POLE.n - 1, Math.floor((h.x - POLE.x0) / POLE.gap))), way = Math.sign(h.y - oy);
  if (gap !== WEAVE[G.next] || (G.dir0 && way !== G.dir0 * (G.next % 2 ? -1 : 1))) return;
  if (!G.dir0) G.dir0 = way;
  G.next++; tone(660, .05, 'square', 0, .03);
}
// Roping. Decided 31 Oct: the catch works like fishing in Stardew Valley. Ride
// up on the steer, hold GO to swing the loop, let go to cast, then keep the dot
// in the moving green spot until the meter fills. The tie is the same thing,
// shorter and harder. One button, so it plays on a phone with one thumb.
const steerClose = () => Math.hypot(G.h.x - G.steer.x, G.h.y - G.steer.y);
const canCast = () => !G.cool && performance.now() - (G.nearT || -1e9) < TUNE.grace * 1000;
function stepSteer(dt, speed) {
  const s = G.steer, F = FENCE, near = steerClose() < 45;
  G.cool = Math.max(0, G.cool - dt);
  if (steerClose() <= TUNE.range) G.nearT = performance.now();
  s.s = speed + (near && G.phase === 'chase' ? R().flee : 0);
  s.wait -= dt;
  if (s.wait <= 0) { s.want = s.hd + (Math.random() - .5) * 2.4; s.wait = .5 + Math.random() * .8; }
  if (s.x < F.x0 + 34 || s.x > F.x1 - 34 || s.y < F.y0 + 30 || s.y > F.y1 - 30) s.want = Math.atan2(93 - s.y, 160 - s.x);
  if (s.want !== undefined) { const d = wrap(s.want - s.hd), r = 2.6 * dt; s.hd = wrap(s.hd + Math.max(-r, Math.min(r, d))); }
  s.x = Math.max(F.x0 + 8, Math.min(F.x1 - 8, s.x + Math.cos(s.hd) * s.s * dt));
  s.y = Math.max(F.y0 + 8, Math.min(F.y1 - 8, s.y + Math.sin(s.hd) * s.s * dt));
  if (Math.random() < dt * 8) G.dust.push({ x: s.x - Math.cos(s.hd) * 8, y: s.y - Math.sin(s.hd) * 8, t: 0 });
  if (G.t > 90) finish(false);
  if (G.state === 'clock' && G.phase === 'chase' && G.held) G.heldT += dt;
}
function press() { G.held = true; G.heldT = 0; }
function release() {
  const swung = G.held && G.heldT >= TUNE.swing;
  G.heldNow = G.heldT; G.held = false; G.heldT = 0;
  const held = G.heldNow || 0;
  if (!C.rope || G.phase !== 'chase' || !swung || G.cool > 0) return;
  if (!canCast() && held < .35) return;   // a long tap, not a cast
  tone(520, .15, 'square', 0, .03, 900);
  if (!canCast()) { G.cool = .7; G.pop = { x: G.h.x, y: G.h.y - 12, t: 0, say: 'MISS' }; tone(150, .1, 'square', .1, .04); return; }
  startMeter('rope', .3);
}
function startMeter(phase, m) { G.phase = phase; G.meter = { m, dot: .5, v: 0, c: .5, to: .7, wait: .5 }; }
function stepMeter(dt) {
  const M = G.meter, h = G.h, s = G.steer, tie = G.phase === 'tie', half = R().green * (tie ? .85 : 1);
  G.t += dt;
  if (tie) G.h.s = 0;
  else {
    // the steer runs on at a lope with the horse behind it on the rope
    stepSteer(dt, 40);
    h.hd = Math.atan2(s.y - h.y, s.x - h.x);
    if (steerClose() > 24) { h.x += Math.cos(h.hd) * 42 * dt; h.y += Math.sin(h.hd) * 42 * dt; }
  }
  stepDust(dt);
  M.v += (G.held ? R().lift : -R().fall) * dt;
  M.dot += M.v * dt;
  if (M.dot < 0) { M.dot = 0; M.v = 0; } if (M.dot > 1) { M.dot = 1; M.v = 0; }
  M.wait -= dt;
  if (M.wait <= 0) { M.to = half + Math.random() * (1 - 2 * half); M.wait = .5 + Math.random() * .7; }
  const r = R().drift * (tie ? 1.2 : 1) * dt; M.c += Math.max(-r, Math.min(r, M.to - M.c));
  const on = Math.abs(M.dot - M.c) < half;
  M.m += (on ? TUNE.fill : -TUNE.drain) * dt;
  if (M.m >= 1) {
    if (tie) return finish(true);
    sfx.ding(); s.s = 0; startMeter('tie', .4); return;
  }
  if (M.m > 0) return;
  // the rope slips and the chase is back on; a missed tie just starts over
  if (tie) { M.m = .4; tone(150, .1, 'square', 0, .04); return; }
  G.phase = 'chase'; G.held = false; G.cool = .7; h.s = 70; h.vx = h.vy = 0; G.pop = { x: h.x, y: h.y - 12, t: 0, say: 'SLIPPED' }; tone(150, .15, 'square', 0, .04);
}
function gapX(g) { return POLE.x0 + (g + .5) * POLE.gap; }
function wrongLead(h) {
  h.wrong = TUNE.wrongT; tone(150, .08, 'square', 0, .04);
  for (let i = 0; i < 4; i++) G.dust.push({ x: h.x + (i - 1.5) * 3, y: h.y + (i % 2 ? 3 : -3), t: 0 });
}
function bump(h) { h.s *= .6; if (G.bump <= 0) { G.bump = .4; tone(90, .12, 'square', 0, .05); } }
function stepDust(dt) { if (!G) return; G.dust = G.dust.filter(d => (d.t += dt, d.t < .6)); if (G.pop) { G.pop.t += dt; if (G.pop.t > 1) G.pop = null; } }
function finish(clean) {
  G.state = 'done'; G.doneT = performance.now();
  if (C.rope && clean) ROPE.sum += G.t;
  const total = C.rope ? ROPE.sum : G.t + G.pen, hits = (C === EVENTS.poles ? G.poles : G.barrels).filter(b => b.hit).length;
  let line, again = 'Run again';
  if (C.rope && clean && G.round < ROUNDS.length) {
    sfx.ding(); G.nextRound = G.round + 1; again = 'Next round';
    line = `<h2>Round ${G.round}</h2><p>${total.toFixed(2)} so far</p>`;
  } else if (clean) {
    const best = !S[C.best] || total < S[C.best]; if (best) { S[C.best] = total; persist(); hud(); }
    sfx.win(); line = `<h2>${total.toFixed(2)}</h2><p>${hits ? `Run ${G.t.toFixed(2)} + ${hits} ${C.noun}${hits > 1 ? 's' : ''} ${G.pen}.00` : C.rope ? 'All three roped and tied!' : 'Clean run!'}</p>${best ? '<p><b>New best!</b></p>' : ''}`;
  } else {
    const missed = C === EVENTS.poles ? 'A pole was missed.' : `Barrel ${G.next + 1} was missed.`;
    line = `<h2>No time</h2><p>${C.rope ? 'The steer got away.' : G.next < courseLength() ? missed : 'Come home through the gate.'}</p>`;
  }
  $('#card').innerHTML = `${line}<div class="row"><button class="btn" id="eventsBtn">Events</button><button class="btn" id="againBtn">${again}</button></div>`;
  $('#cover').hidden = false; $('#againBtn').onclick = () => newRun(C, G.nextRound); $('#eventsBtn').onclick = showMenu;
}
function again() { if (performance.now() - G.doneT > 1000) newRun(C, G.nextRound); }

// ---------- Drawing ----------
const px = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h); };
function text(t, x, y, col = '#3b2a1a', size = 8) { cx.font = `${size}px ${PIX}`; cx.textAlign = 'center'; cx.fillStyle = col; cx.fillText(t, Math.round(x), Math.round(y)); }
function circle(x, y, r, c) { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(x - w, y + dy, w * 2 + 1, 1, c); } }
function drawHorse(h, t) {
  const c = Math.cos(h.hd), s = Math.sin(h.hd), at = (f, side) => [h.x + c * f - s * side, h.y + s * f + c * side];
  const blob = (f, side, r, col) => { const [x, y] = at(f, side); circle(x, y, r, col); };
  const stride = Math.sin(t / Math.max(45, 170 - h.s)) * 2;
  // the front leg on the lead side reaches further
  [[4 + (h.lead > 0 ? 2 : 0), 3, stride], [4 + (h.lead < 0 ? 2 : 0), -3, -stride], [-4, 3, -stride], [-4, -3, stride]].forEach(([f, sd, g]) => blob(f + g, sd, 1, '#3b2a1a'));   // legs
  blob(-9, 0, 1, '#3b2a1a'); blob(-7, 0, 2, '#3b2a1a');          // tail
  [-5, -3, -1, 1, 3, 5].forEach(f => blob(f, 0, 3, '#1d1410'));   // an outline under the body
  [-5, -3, -1, 1, 3, 5].forEach(f => blob(f, 0, 2, '#8a4f2a'));   // the body
  blob(8, 0, 2, '#1d1410'); blob(8, 0, 1, '#8a4f2a'); blob(10, 0, 1, '#f2d8b8');   // neck and nose
  blob(-1, 0, 2, '#e04848'); blob(0, 0, 1, '#f2d8b8');            // the rider
}
// Decided 31 Oct: the game opens like Bread does, with a title screen, a blinking
// PRESS START and a cowgirl racing across. The pictures are written out pixel by
// pixel; each frame of the gallop is the horse's near legs over its far legs
// (the next frame's, in a darker brown), with the rider on top and one dark
// outline around the whole thing.
const SPR = {
  body: [
    '...........................t.t',
    '..........................mbbb',
    '.........................mmbkbb',
    '........................mmbbbbbbb',
    '.......................mmbbbbbbbbp',
    '......................mmbbbb..bbbp',
    '.....................mmbbbb',
    '...mmm...bbbbbbbbbbbmmbbbbb',
    '.mmmmbbbbbbbbbbbbbbbbbbbbbb',
    'mmm.bbbbbbbbbbbbbbbbbbbbbbb',
    'mm..bbbbbbbbbbbbbbbbbbbbbb',
    'm...bbbbbbbbbbbbbbbbbbbbb',
    'm...bbbbbbbbbbbbbbbbbbbb',
    '.....bbbbbddddddddbbbbb',
  ],
  legs: [
    ['..bb....................bbb', '.bb.......................bb', 'bb.........................bb', 'b...........................bb', 'h............................hh'],
    ['.....bb..............bb', '......bb............bb', '.......bb...........bb', '.......bb..........bb', '.......hh..........hh'],
    ['.....bbb........bbb', '.......bbb....bbb', '.........bbbbb', '........hh..hh'],
    ['....bb.................bb', '...bb....................bb', '..bb.......................b', '..bb........................b', '..hh.........................h'],
  ],
  // the rider: a cowboy hat, a braid flying behind her, and her hands on the reins
  girl: [
    '.....HHHH',
    '....HHHHHH',
    '....nnnnnn',
    '.HHHHHHHHHHHH',
    '..yyffffff',
    '.yyyfffkff',
    'yy.yffffff',
    'y...rrrrr',
    '....rrrrrrrf',
    '....rrrrr..ff',
    '....rrrr',
    '....ssssss',
    '....jjjjjj',
    '.....jjjj',
    '.....jjj',
    '.....jjj',
    '.....kkk',
  ],
};
const PAL = { b: '#8a4f2a', d: '#5e3319', m: '#2a1a12', t: '#8a4f2a', k: '#1d1410', p: '#c98a6a', h: '#1d1410', r: '#d8343f', s: '#6b3a1a', f: '#f2c8a0', y: '#e8b33f', j: '#3a6fd8', H: '#c9853f', n: '#6b3a1a', e: '#b8362f' };
const RIDER = [0, 1, 2, 3].map(f => {
  const w = 40, h = 30, top = 4, grid = Array.from({ length: h }, () => Array(w).fill('.'));
  const put = (rows, x, y, as) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') grid[y + j][x + i] = as && ch !== 'h' ? as : ch; }));
  put(SPR.legs[(f + 1) % 4], 3, top + 14, 'd');
  put(SPR.legs[f], 1, top + 14);
  put(SPR.body, 1, top);
  put(['eeeeeeeeee', 'eeeeeeeeee', 'eeeeeeeeee'], 10, top + 7);
  put(['ssssssss'], 11, top + 6);
  put(SPR.girl, 7, f % 2 ? 0 : 1);
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const x = c.getContext('2d'), solid = (i, j) => grid[j]?.[i] && grid[j][i] !== '.';
  grid.forEach((row, j) => row.forEach((ch, i) => {
    if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(i + 1, j + 1, 1, 1); return; }
    if (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1)) { x.fillStyle = '#1d1410'; x.fillRect(i + 1, j + 1, 1, 1); }
  }));
  return c;
});
const TITLE = { still: false, at: 0 };   // still: held in the middle, for the picture on the home page card
function pressStart() {
  if (TITLE.at) return;
  TITLE.at = performance.now(); sfx.win();
  setTimeout(titleScreen, 700);
}
function drawTitle(t) {
  const ground = 118, track = 134;
  px(0, 0, W, ground, '#8fd0f0');
  [[40, 26], [214, 16], [130, 38]].forEach(([x, y], i) => { const at = (x + t / (120 + i * 50)) % (W + 40) - 40; px(at, y, 30, 6, '#ffffff'); px(at + 6, y - 4, 16, 4, '#ffffff'); });
  for (let x = -20; x < W; x += 46) { px(x, ground - 8, 44, 8, '#9dbf72'); px(x + 10, ground - 13, 22, 5, '#9dbf72'); }
  px(0, ground, W, track - ground, '#7fb35a');
  px(0, track, W, H - track, '#d9b67a');
  for (let i = 0; i < 40; i++) px((i * 83) % W, track + 4 + (i * 47) % (H - track - 6), 2, 1, '#c9a468');
  // the arena rail behind the track
  for (let x = 6; x < W; x += 40) px(x, 118, 3, 20, '#fffaf0');
  px(0, 122, W, 3, '#fffaf0'); px(0, 130, W, 3, '#fffaf0');
  cx.textAlign = 'center'; cx.font = `30px ${PIX}`;
  const y = 60 + Math.round(Math.sin(t / 400));
  cx.fillStyle = '#7a3f12'; cx.fillText('RODEO', W / 2 + 3, y + 4);
  cx.fillStyle = '#1d1410'; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) cx.fillText('RODEO', W / 2 + a, y + b);
  cx.fillStyle = '#ffd23f'; cx.fillText('RODEO', W / 2, y);
  const flash = TITLE.at && performance.now() - TITLE.at < 700;
  if (!TITLE.still && (flash ? Math.floor(t / 80) % 2 : Math.floor(t / 520) % 2 === 0)) text('PRESS START', W / 2, 94, flash ? '#d8343f' : '#1d1410');
  // racing across, with a little rest off screen between passes
  const speed = .17, span = W + 200, x = TITLE.still ? W / 2 - 42 : (t * speed) % span - 100, f = Math.floor(t / 75) % 4;
  for (let i = 1; i < 6; i++) { const r = 2 + i, a = x + 12 - i * 11; px(a, 186 - (i * 3) % 7 - r / 2, r, r, i < 3 ? '#efd9ad' : '#e3c994'); }
  cx.imageSmoothingEnabled = false;
  cx.drawImage(RIDER[TITLE.still ? 0 : f], Math.round(x), 128, 84, 64);
  text('RUBBER DUCK GAMES', W / 2, H - 3, '#7a5a30', 8);
}
function draw(t) {
  if (G.state === 'title') return drawTitle(t);
  px(0, 0, W, H, '#d9b67a');
  for (let i = 0; i < 90; i++) px((i * 83) % W, (i * 47) % H, 2, 1, '#c9a468');
  // fence with the gate, and the timer line
  const fence = '#fffaf0', left = C.gate === 'left', closed = C.gate === 'none';
  px(FENCE.x0 - 3, FENCE.y0 - 3, FENCE.x1 - FENCE.x0 + 6, 3, fence); px(FENCE.x1, FENCE.y0, 3, FENCE.y1 - FENCE.y0 + 3, fence);
  if (left) {
    px(FENCE.x0 - 3, FENCE.y0, 3, POLE.gate[0] - FENCE.y0, fence); px(FENCE.x0 - 3, POLE.gate[1], 3, FENCE.y1 - POLE.gate[1] + 3, fence);
    px(FENCE.x0 - 3, FENCE.y1, FENCE.x1 - FENCE.x0 + 6, 3, fence);
    for (let y = POLE.gate[0]; y < POLE.gate[1]; y += 8) px(POLE.line, y, 2, 4, '#fffaf0');
  } else if (closed) {
    px(FENCE.x0 - 3, FENCE.y0, 3, FENCE.y1 - FENCE.y0 + 3, fence); px(FENCE.x0 - 3, FENCE.y1, FENCE.x1 - FENCE.x0 + 6, 3, fence);
  } else {
    px(FENCE.x0 - 3, FENCE.y0, 3, FENCE.y1 - FENCE.y0 + 3, fence);
    px(FENCE.x0 - 3, FENCE.y1, GATE[0] - FENCE.x0 + 3, 3, fence); px(GATE[1], FENCE.y1, FENCE.x1 - GATE[1] + 3, 3, fence);
    for (let x = GATE[0]; x < GATE[1]; x += 8) px(x, LINE, 4, 2, '#fffaf0');
  }
  const ring = (x, y, r, sign) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + sign * t / 400; px(x + Math.cos(a) * r - 1, y + Math.sin(a) * r - 1, 3, 3, k === 0 ? '#ffffff' : '#e04848'); } };
  const riding = G.state !== 'done' && G.state !== 'menu';
  if (C === EVENTS.poles) {
    // the next gap to ride through is marked with a ring of dots
    if (riding && G.next < WEAVE.length) ring(gapX(WEAVE[G.next]), POLE.y, 9, 1);
    G.poles.forEach(p => { circle(p.x, p.y, 3, '#1d1410'); circle(p.x, p.y, 2, p.hit ? '#8c8c96' : '#fffaf0'); if (!p.hit) px(p.x - 1, p.y - 1, 3, 2, '#e04848'); });
  } else if (C === EVENTS.barrels) G.barrels.forEach((b, i) => {
    // the next barrel is marked: dots circling the way to go round it
    if (i === G.next && riding) ring(b.x, b.y, 18, b.sign);
    circle(b.x, b.y, 6, '#1d1410'); circle(b.x, b.y, 5, b.hit ? '#8c8c96' : b.done ? '#3f9d5d' : '#3a6fd8'); circle(b.x, b.y, 2, b.hit ? '#6f6f78' : '#bfe8ff');
    text(String(i + 1), b.x + 1, b.y - 9, '#3b2a1a');
  });
  G.dust.forEach(d => { const r = 1 + Math.round(d.t * 4); px(d.x - r / 2, d.y - r / 2, r, r, d.t < .3 ? '#efd9ad' : '#e3c994'); });
  if (C.rope) drawSteer(t);
  drawHorse(G.h, t);
  if (C.rope) drawLoop(t);
  if (G.pop) text(G.pop.say || '+5', G.pop.x, G.pop.y - G.pop.t * 12, '#c0392b');
  // the clock, and a bar for how fast the horse is going
  const secs = C.rope ? ROPE.sum + (G.state === 'done' ? 0 : G.t) : G.t + G.pen;
  px(W - 84, H - 17, 68, 14, '#3b2a1a'); text(secs.toFixed(2), W - 50, H - 6, G.pen ? '#ffb3a8' : '#ffffff');
  px(16, H - 12, 62, 7, '#3b2a1a'); px(17, H - 11, 60 * G.h.s / TUNE.max, 5, G.h.s > 105 ? '#e04848' : '#3f9d5d');
  if (G.state === 'ready') text(matchMedia('(pointer:coarse)').matches ? 'TAP GO TO RUN' : 'TAP SPACE TO RUN', W / 2, 145);
  if (C.rope && G.state === 'ready') text(`ROUND ${G.round}`, W / 2, 125);
  if (C.rope && G.phase !== 'chase') drawMeter();
}
function drawSteer(t) {
  const s = G.steer, c = Math.cos(s.hd), n = Math.sin(s.hd), at = (f, side) => [s.x + c * f - n * side, s.y + n * f + c * side];
  const blob = (f, side, r, col) => { const [x, y] = at(f, side); circle(x, y, r, col); };
  const stride = s.s ? Math.sin(t / 60) * 2 : 0;
  [[4, 4, stride], [4, -4, -stride], [-5, 4, -stride], [-5, -4, stride]].forEach(([f, sd, g]) => blob(f + g, sd, 1, '#3b2a1a'));
  [-6, -3, 0, 3, 6].forEach(f => blob(f, 0, 4, '#1d1410'));
  [-6, -3, 0, 3, 6].forEach(f => blob(f, 0, 3, '#c9722e'));
  blob(-2, 1, 2, '#fff4e0'); blob(9, 0, 3, '#1d1410'); blob(9, 0, 2, '#fff4e0');   // a spot and a white face
  blob(11, 4, 1, '#f2e6c8'); blob(11, -4, 1, '#f2e6c8'); blob(10, 3, 1, '#f2e6c8'); blob(10, -3, 1, '#f2e6c8');   // horns
}
function drawLoop(t) {
  const h = G.h, s = G.steer, cast = canCast();
  if (G.phase === 'chase' && G.state !== 'done') {
    if (G.state === 'clock') for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t / 500; px(s.x + Math.cos(a) * 16 - 1, s.y + Math.sin(a) * 16 - 1, 2, 2, cast ? '#3f9d5d' : '#ffffff'); }
    const key = matchMedia('(pointer:coarse)').matches ? 'GO' : 'SPACE';
    if (G.heldT >= TUNE.swing) {
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + t / 60; px(h.x + Math.cos(a) * 11, h.y + Math.sin(a) * 6 - 3, 2, 2, '#f2e6c8'); }
      text(cast ? 'LET GO' : 'GET CLOSER', W / 2, 24, cast ? '#2c7a45' : '#3b2a1a');
    } else if (cast) text(`HOLD ${key}`, W / 2, 24, '#2c7a45');
  } else if (G.phase !== 'chase') {
    const n = Math.max(6, Math.round(steerClose() / 3));
    for (let i = 0; i <= n; i++) px(h.x + (s.x - h.x) * i / n, h.y + (s.y - h.y) * i / n, 1, 1, '#f2e6c8');
  }
}
function drawMeter() {
  const M = G.meter, tie = G.phase === 'tie', half = R().green * (tie ? .85 : 1), x = 148, top = 34, tall = 112, on = Math.abs(M.dot - M.c) < half;
  px(x - 12, top - 22, 48, tall + 28, '#3b2a1a');
  text(tie ? 'TIE' : 'ROPE', x + 12, top - 8, '#ffffff');
  px(x, top, 16, tall, '#1d1410');
  px(x, top + (1 - M.c - half) * tall, 16, half * 2 * tall, '#3f9d5d');
  px(x + 3, top + (1 - M.dot) * tall - 5, 10, 10, on ? '#ffffff' : '#ffb3a8');
  px(x + 20, top, 6, tall, '#1d1410');
  px(x + 21, top + (1 - M.m) * tall, 4, M.m * tall, '#ffd23f');
}

// ---------- Input ----------
const keys = {};
addEventListener('keydown', e => {
  // How to play (book.js) can open over a run from Menu and turns its pages
  // with the arrows, and its Escape would also have sent the events card
  // back to the title screen once the card came back
  if (bookUp() || e.defaultPrevented) return;
  const k = e.key.toLowerCase();
  if (G?.state === 'title') {
    if (!e.metaKey && !e.ctrlKey && k !== 'tab' && !document.activeElement.closest?.('a,button')) { e.preventDefault(); pressStart(); }
    return;
  }
  if (G?.state === 'menu') { if (k === 'escape' && $('#evBack')) titleScreen(); return; }   // Space and Enter press the event buttons; Escape goes back from the events
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys[k] = true;
  // Space is A and X is B on the controls standard (#68); here both are GO
  if ((k === ' ' || k === 'x') && !e.repeat) { urge(); press(); }
  if (k === 'enter' && G?.state === 'done') again();
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ' || k === 'x') release(); });
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
document.addEventListener('pointerdown', e => { if (G?.state === 'title' && !bookUp() && !e.target.closest('a,#soundBtn')) pressStart(); });
let goId = null;   // only this finger lets go of GO, not the one on the stick
$('#goBtn').addEventListener('pointerdown', e => { e.preventDefault(); goId = e.pointerId; urge(); press(); });
cv.addEventListener('pointerdown', e => { if (!matchMedia('(pointer:coarse)').matches) { goId = e.pointerId; urge(); press(); } });
['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerId === goId) { goId = null; release(); } }));
// the stick works like Math Force's: push it the way you want the horse to go
const stick = RDG.stick('#stick', '#knob');
// A controller, on the controls standard (19 Dec): A and B are both GO, Start
// is the Menu in a run and starts the game on the title screen. The one
// round button on touch stays where it was, on the right, where A goes.
RDG.pad({ standard: true, b: ' ', x: '', start: () => (G?.state === 'title' ? 'Enter' : 'menu'), stick });
// pinch and double-tap zoom were zooming the screen mid-run (31 Oct); only
// during a run, so the results card can still be zoomed to read
RDG.noZoom(() => G && !['done', 'menu', 'title'].includes(G.state), ['#goBtn', '#stick']);

// ---------- Screen size ----------
function resize() {
  const box = $('#box'), upright = matchMedia('(pointer:coarse) and (orientation:portrait)').matches, sideways = matchMedia('(pointer:coarse) and (orientation:landscape)').matches;
  const room = { w: innerWidth, h: sideways ? innerHeight : innerHeight - 56 };
  if (upright) {   // inside the screen frame, leaving room for the stick and GO
    room.w = box.clientWidth - 2 * parseFloat(getComputedStyle(box).paddingLeft);
    room.h = innerHeight - box.getBoundingClientRect().top - 40 - 11 * 16;
  }
  let w = room.w, h = w * H / W; if (h > room.h) { h = room.h; w = h * W / H; }
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
}
addEventListener('resize', resize);

// ---------- Main loop ----------
let last = 0;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  // the run and its clock stop while the Menu card is up (shared/menu.js): a
  // controller's Start opens it now, and the clock kept running behind it
  // and while How to play is open over it (book.js)
  if (!RDG.menuOpen() && !bookUp()) step(dt);
  draw(t);
  out.imageSmoothingEnabled = false;
  out.drawImage(lo, 0, 0, cv.width, cv.height);
  requestAnimationFrame(loop);
}
hud(); newRun(); G.state = 'title'; document.documentElement.classList.add('title'); resize();
requestAnimationFrame(loop);
