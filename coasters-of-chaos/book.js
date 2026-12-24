'use strict';
// Coasters of Chaos: How to play, the picture book (RDG.book, on the How to
// play standard, shared/DESIGN-howto.md, 23 Dec). The first book (20 Dec)
// was eight scenes of what happens (track growing, a car rolling, a goat)
// with no tool panel and nothing pressed, so it never said which button
// does it, and the middle kid tester, who can't read much, had only the
// lines to go on. Each page now is a small copy of the park screen: the map
// drawn with game.js's own painters (grassTile, pathTile, rideItems,
// drawRun, drawThing, drawPerson, drawHills), the tool panel on the right
// where the game has it with its own icons and words, the cards as they
// look, and the kit's hand doing the move, then what happens. The last page
// is the real first-person view (ride.js's rideView, split out of rideFrame
// for it).
//
// Drawn in 200 x 120 at twice the size. The map is the game's 16 px tiles at
// 1 to 1. Everything a page shows is worked out from k (seconds into the
// loop), so a frame drawn by itself is the same as one drawn while it plays;
// test runs are stepped once with the game's own physics and kept.

Object.assign(STR, {
  bookP: {
    coaster: ['Coaster', 'Tap Rides, then Coaster. Tap the grass for the station.'],
    track: ['Track', 'Drag from the station, round, and back in.'],
    hills: ['Hills', 'Tap Hills. Draw the ups and downs with a finger.'],
    loop: ['Loop', 'Tap Loop, then the track. A loop!'],
    test: ['Test', 'Tap Test. The little car makes it? Tap Done.'],
    stuck: ['Stuck', 'Stuck on a hill? Drag the hill down.'],
    path: ['Path', 'Tap Path. Drag a path from the gate to the door.'],
    train: ['Train', 'Trains are in Rides too. Tap one to pick an engine.'],
    food: ['Food', 'Tap Food, then Snacks. Put it by the path.'],
    open: ['Open', 'Tap Open. People pay and ride.'],
    trouble: ['Trouble', 'Something goes wrong! Tap 👆, then tap the trouble.'],
    silly: ['Silly fix', 'Or tap the red one. Keep it silly!'],
    own: ['Your own fix', 'Make your own: pick who, and with what.'],
    helpers: ['Helpers', 'Tap Helpers and hire one. A mechanic fixes things.'],
    rent: ['Goals, rent', 'Goals 🎯 pay you. Pay the rent when it comes.'],
    ride: ['Ride it', 'Tap your coaster, then Ride it. Hold on!'],
  },
});

const CCBOOK = (() => {
  const W = 200, H = 120, PX = 140;
  const INK = '#22161e', PANEL = '#fff8ec', LINE = '#c8372d', SHADOW = '#3a1418', GOLD = '#f2c14e', ACC = '#2f7d4f', SOFT = '#5d4a55';
  const PARK = [118, 118];
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  const tap = (s, p) => [[s, p[0], p[1], 1], [s + .22, p[0], p[1], 0]];
  const pt = (s, p, d) => [s, p[0], p[1], d ? 1 : 0];
  const tc = (x, y) => [x * T + 8, y * T + 8];
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
  const hot = (h, r) => !!(h && h.down && h.x >= r[0] && h.x <= r[0] + r[2] && h.y >= r[1] && h.y <= r[1] + r[3]);
  const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  // ---- words, emoji and the game's boxes, in the page's small sizes
  function say(g, s, x, y, o = {}) {
    const size = o.size || 4.4, fam = o.pix ? '"Press Start 2P", monospace' : 'Lexend, Verdana, sans-serif';
    g.font = `${o.weight || 700} ${size}px ${fam}`;
    if (o.max && g.measureText(s).width > o.max) g.font = `${o.weight || 700} ${size * o.max / g.measureText(s).width}px ${fam}`;
    g.fillStyle = o.c || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y);
  }
  function emo(g, s, x, y, size = 9) { g.font = `${size}px ${EMO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(s, x, y + size * .06); }
  // a box as game.css draws them: cream, a red edge, a dark shadow; on is
  // picked (gold), go the green button, lean the red silly fix, down pressed
  function box(g, r, o = {}) {
    const [x, y, w, h] = r, d = o.down ? .7 : 0;
    if (!d && !o.flat) { g.fillStyle = SHADOW; g.fillRect(x + 1.2, y + 1.2, w, h); }
    g.fillStyle = o.go ? ACC : o.lean ? LINE : o.on ? GOLD : PANEL; g.fillRect(x + d, y + d, w, h);
    g.strokeStyle = o.go ? ACC : o.lean ? LINE : o.on ? INK : LINE; g.lineWidth = o.thin ? .8 : 1.2; g.strokeRect(x + d + .6, y + d + .6, w - 1.2, h - 1.2);
    return d;
  }
  function btn(g, r, label, o = {}) {
    const d = box(g, r, o);
    say(g, label, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .3, { pix: true, size: o.size || 3, c: o.go || o.lean ? '#fff' : o.dim ? SOFT : INK, align: 'center', max: r[2] - 3 });
  }
  // a .fix button: big icon, a line, a small line under it
  function fixRow(g, r, ic, label, sub, o = {}) {
    const d = box(g, r, o), light = o.go || o.lean;
    emo(g, ic, r[0] + 7 + d, r[1] + r[3] / 2 + d, 7);
    say(g, label, r[0] + 14 + d, r[1] + r[3] / 2 + d - (sub ? 1.8 : 0), { size: 4, weight: 800, c: light ? '#fff' : INK, max: r[2] - 16 });
    if (sub) say(g, sub, r[0] + 14 + d, r[1] + r[3] / 2 + d + 2.6, { size: 3, weight: 600, c: light ? '#fff' : SOFT });
  }
  // a .pick: icon or picture over a word, white, pale gold when picked
  function pick(g, r, ic, label, o = {}) {
    const [x, y, w, h] = r;
    g.fillStyle = o.on ? '#fff0b8' : '#fff'; g.fillRect(x, y, w, h); g.strokeStyle = o.on ? INK : LINE; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
    if (o.img) { const im = o.img, s = Math.min((h - 8) / im.height, (w - 4) / im.width); g.drawImage(im, x + (w - im.width * s) / 2, y + 2, im.width * s, im.height * s); }
    else emo(g, ic, x + w / 2, y + h / 2 - 2, 7);
    say(g, label, x + w / 2, y + h - 2.8, { size: 3, weight: 800, align: 'center', max: w - 2 });
  }
  // a card over everything, the cover dimming what's under it
  function card(g, r, title) {
    g.fillStyle = 'rgba(30,10,20,.6)'; g.fillRect(0, 0, W, H);
    const [x, y, w, h] = r;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 2, y + 2, w, h);
    g.fillStyle = PANEL; g.fillRect(x, y, w, h); g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(x + .8, y + .8, w - 1.6, h - 1.6);
    if (title) say(g, title, x + 5, y + 8, { pix: true, size: 4, max: w - 10 });
  }
  // the one-line message (#msg), at the foot of the map or where it's put
  function msg(g, s, y = 108) {
    g.font = '700 4.2px Lexend, Verdana, sans-serif';
    const tw = Math.min(PX - 14, g.measureText(s).width), x = PX / 2 - tw / 2 - 4;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 1, y - 5, tw + 8, 10);
    g.fillStyle = PANEL; g.fillRect(x, y - 6, tw + 8, 10); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x + .5, y - 5.5, tw + 7, 9);
    say(g, s, PX / 2, y - 1, { size: 4.2, align: 'center', max: PX - 14 });
  }
  function floatText(g, s, x, y, col) { const tw = RDG.textWidth(s); g.fillStyle = '#2a1a10'; g.fillRect(x - 1, y - 1, tw + 2, 7); RDG.text(g, s, x, y, col); }

  // ---- the tool panel, on the right as #tools lays it out: two columns,
  // the open group's kinds under a dashed line, the big button at the foot
  const toolR = (i, y0 = 3) => [PX + 2 + (i % 2) * 29, y0 + (i >> 1) * 23, 27, 21];
  const T_ = k => t('t.' + k);
  const GR = [['rides', '🎢'], ['path', '🟫'], ['stands', '🍔'], ['decor', '🌳'], ['helpers', '👷'], ['doze', '🧹']];
  const ED = [['track', '🛤', TUNE.track.coaster], ['undo', '↶'], ['hills', '⛰'], ['look', '✋'], ['test', '▶']];
  const HL = [['draw', '✏️'], ['loop', '🔁', TUNE.loop], ['flat', '▁'], ['look', '✋'], ['test', '▶'], ['map', '🗺']];
  const KINDS = { rides: [['coaster', '🎢', TUNE.station.coaster], ['train', '🚂', TUNE.station.train]], stands: [['snack', '🍔', TUNE.stand], ['drink', '🥤', TUNE.stand], ['loo', '🚻', TUNE.loo]] };
  const KY = 76, ACT = [PX + 6, 104, 50, 13];
  const at_ = (list, id) => mid(toolR(list.findIndex(x => x[0] === id)));
  function tool(g, r, ic, label, o) {
    const d = box(g, r, { on: o.on, down: o.down });
    emo(g, ic, r[0] + r[2] / 2 + d, r[1] + 7 + d, 8.5);
    say(g, label, r[0] + r[2] / 2 + d, r[1] + 14.5 + d, { size: 3.6, align: 'center', max: r[2] - 2 });
    if (o.cost != null) say(g, '$' + o.cost, r[0] + r[2] / 2 + d, r[1] + 18.6 + d, { pix: true, size: 2.1, c: SOFT, align: 'center' });
  }
  // which: 'build', 'edit', 'hills' or 'day'; on: the picked tool (for
  // 'day', how far the clock is); kinds: an open group and kon its pick
  function panel(g, which, h, on, kinds, kon) {
    const list = which === 'edit' ? ED : which === 'hills' ? HL : which === 'build' ? GR : [];
    list.forEach(([id, ic, cost], i) => { const r = toolR(i); tool(g, r, ic, T_(id), { on: on === id || hot(h, r), down: hot(h, r), cost }); });
    if (kinds) {
      g.strokeStyle = LINE; g.lineWidth = 1; g.setLineDash([2, 1.5]); g.beginPath(); g.moveTo(PX + 2, KY - 2.5); g.lineTo(W - 2, KY - 2.5); g.stroke(); g.setLineDash([]);
      KINDS[kinds].forEach(([id, ic, cost], i) => { const r = toolR(i, KY); tool(g, r, ic, T_(id), { on: kon === id || hot(h, r), down: hot(h, r), cost }); });
    }
    // three kinds fill the panel down to where Open sits, and this move
    // doesn't need Open, so it steps aside (the game's panel scrolls)
    if (which === 'build' && kinds !== 'stands') btn(g, ACT, '▶ ' + T_('open'), { go: true, down: hot(h, ACT) });
    if (which === 'edit') btn(g, ACT, '✔ ' + T_('done'), { go: true, down: hot(h, ACT) });
    if (which === 'day') {
      const q = clamp(on || 0, 0, 1);
      box(g, [PX + 2, 4, 56, 20], { flat: true }); g.fillStyle = '#efe2cf'; g.fillRect(PX + 6, 8, 48, 4); g.fillStyle = LINE; g.fillRect(PX + 6, 8, 48 * q, 4);
      g.strokeStyle = INK; g.lineWidth = .8; g.strokeRect(PX + 6, 8, 48, 4);
      say(g, '🧍 ' + Math.round(2 + q * 8) + '   💰 +' + Math.round(8 + q * 40), PX + 6, 18, { size: 3.4 });
      btn(g, ACT, '⏩ ' + T_('closeEarly'), {});
    }
  }

  // ---- the map: grass, paths, the gate on the bottom row, the road below
  const GATE_X = 6, GATE_Y = 6;
  function ground(g, paths = []) {
    const set = new Set(paths.map(p => p + '')), isP = (x, y) => set.has([x, y] + '');
    // the map runs on under the panel, which floats over it as in the game
    for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) {
      const X = x * T, Y = y * T;
      if (y === 7) { g.drawImage(roadTile, X, Y); continue; }
      g.drawImage(grassTile((x * 7 + y * 13) % 6), X, Y);
      if (isP(x, y)) {
        g.drawImage(pathTile, X, Y); g.fillStyle = '#b9a272';
        if (!isP(x, y - 1)) g.fillRect(X, Y, T, 1);
        if (!isP(x - 1, y)) g.fillRect(X, Y, 1, T);
        if (!isP(x + 1, y)) g.fillRect(X + T - 1, Y, 1, T);
      }
    }
    g.fillStyle = '#9a9a92'; g.fillRect(0, 7 * T, W, 2);
    // the gate: two posts and a sign over the path, as drawWorld draws it
    const X = GATE_X * T, Y = GATE_Y * T;
    g.fillStyle = '#c8372d'; g.fillRect(X - 2, Y - 14, 3, 28); g.fillRect(X + 2 * T - 1, Y - 14, 3, 28);
    g.fillStyle = '#f2c14e'; g.fillRect(X - 3, Y - 18, 2 * T + 6, 6);
  }
  const STARTER = [[6, 6], [7, 6], [6, 5], [7, 5]];
  const DOOR = { x: 3, y: 4 };
  const TO_DOOR = [[5, 5], [4, 5], [3, 5], [3, 4]];
  const IN_WALK = [[6, 6], [6, 5], [5, 5], [4, 5], [3, 5], [3, 4]];

  // ---- the made-up rides: one circuit round the top of the map
  const HILLS = [0, 0, 0, 8, 24, 40, 50, 40, 20, 6, 4, 14, 20, 10, 2, 0];
  const ROUTE = [[2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [7, 2], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3]];
  const rides = {};
  function ride(key, n = 16, o = {}) {
    if (rides[key]) return rides[key];
    const hs = o.hs || (o.flat ? [] : HILLS);
    return rides[key] = { id: -10 - Object.keys(rides).length, k: o.k || 'coaster', path: ROUTE.slice(0, n).map(([x, y], i) => ({ x, y, h: hs[i] || 0 })), loops: o.loops || [], tested: !!o.tested, price: 3, name: 0, eng: o.eng || 'farmer', _pts: null };
  }
  function drawRide(g, r, door, extra) {
    const items = []; rideItems(r, items, g, door || null);
    if (extra) extra(items);
    items.sort((a, b) => a.y - b.y).forEach(it => it.f());
  }
  // a test run stepped with the game's physics, kept as frames 1/30 s apart
  const runs = {};
  function frames(key, r) {
    if (runs[key]) return runs[key];
    const run = newRun(r), out = [];
    for (let i = 0; i < 30 * 30 && !run.done && !run.fail; i++) { stepRun(run, 1 / 30); out.push({ d: run.d, v: run.v, inLoop: run.inLoop, loopT: run.loopT, fail: run.fail, done: run.done }); }
    return runs[key] = { r, pts: run.pts, out };
  }
  // the run as it was s seconds in
  const runAt = (F, s) => ({ r: F.r, pts: F.pts, ...F.out[clamp(Math.floor(s * 30), 0, F.out.length - 1)] });
  const runTime = F => F.out.length / 30;
  const goatRide = () => ride('goat', 16, { k: 'train', flat: true, tested: true, eng: 'farmer' });

  // a visitor, as drawPerson draws them
  const vis = (i, x, y, more = {}) => ({ id: i, col: VCOL[i % VCOL.length], x, y, dir: 1, cheer: 0, moving: true, word: '', wordT: 0, ...more });
  // along a list of tiles, q from 0 to 1: [x, y, which way it faces]
  function along(tiles, q) {
    const n = tiles.length - 1, f = clamp(q, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const [ax, ay] = tc(...tiles[i]), [bx, by] = tc(...tiles[i + 1]);
    return [ax + (bx - ax) * u, ay + (by - ay) * u + 4, Math.sign(bx - ax)];
  }

  // ---- the Hills view: drawHills's own picture, a 200 x 120 window of it
  function hills(g, r, x0, run) {
    const keep = test; test = null;      // the game's own test run isn't this page's
    try { drawHills(r); } finally { test = keep; }
    if (run) drawRun(hill.getContext('2d'), run, 'hill', 6);
    g.drawImage(hill, x0, HY0, W, H, 0, 0, W, H);
  }
  const hx = (i, x0) => HPAD + (i + .5) * T - x0;
  const HY0 = 52;          // how far down drawHills's picture the window starts
  const hy = z => HG - z - HY0;
  const zAt = y => clamp(Math.round(HG - HY0 - y), 0, HMAX);

  // ---- the pages, in the order a player meets them
  const P = {};

  // Coaster: Rides, Coaster, a tap on the grass: the station
  {
    const RID = mid(toolR(0)), COA = mid(toolR(0, KY)), SPOT = tc(2, 3);
    P.coaster = { loop: 5.5, way: [pt(0, PARK), pt(.5, RID), ...tap(.7, RID), pt(1.3, COA), ...tap(1.5, COA), pt(2.2, SPOT), ...tap(2.4, SPOT), pt(3, PARK), pt(5.5, PARK)],
      draw(g, k, now, h) {
        ground(g, STARTER);
        const placed = k >= 2.4;
        if (placed) drawRide(g, ride('stn', 3, { flat: true }));
        // the ghost of the station under the finger, as the cursor shows it
        else if (k >= 2.1 && h.x < PX) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(Math.floor(h.x / T) * T + .5, Math.floor(h.y / T) * T + .5, 3 * T - 1, T - 1); }
        panel(g, placed ? 'edit' : 'build', h, placed ? 'track' : k >= .7 ? 'rides' : null, !placed && k >= .7 ? 'rides' : null, k >= 1.5 ? 'coaster' : null);
      } };
  }

  // Track: one drag from the station's end, round, and back in at its left
  {
    const C = ROUTE.map(p => tc(...p));
    P.track = { loop: 6.5, way: [pt(0, PARK), pt(.5, C[2]), pt(.8, C[2], 1), pt(1.4, C[5], 1), pt(1.9, C[7], 1), pt(3.2, C[13], 1), pt(3.7, C[15], 1), pt(3.9, C[15]), pt(4.5, PARK), pt(6.5, PARK)],
      draw(g, k, now, h) {
        ground(g, STARTER);
        // the track reaches the tile under the finger, as layTo does
        let n = 3;
        if (k >= 3.7) n = 16;
        else if (k >= .8) n = Math.max(3, C.findIndex(([x, y]) => Math.abs(x - h.x) < 8.5 && Math.abs(y - h.y) < 8.5) + 1);
        const r = { ...ride('stn', 3, { flat: true }), path: ROUTE.slice(0, n).map(([x, y]) => ({ x, y, h: 0 })), _pts: null };
        drawRide(g, r);
        if (n < 16 && (now / 300 | 0) % 2) { const L = r.path[n - 1]; g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(L.x * T + .5, L.y * T + .5, T - 1, T - 1); }
        if (k >= 3.7 && k < 4.6) floatText(g, '-$' + 13 * TUNE.track.coaster, 30, 58 - (k - 3.7) * 4, '#f2c14e');
        panel(g, 'edit', h, 'track');
      } };
  }

  // Hills: tap Hills, the ride unrolls, and a finger draws the hill on it
  {
    const HB = at_(ED, 'hills'), X0 = 32, curve = [3, 4, 5, 6, 7].map(i => [hx(i, X0), hy(HILLS[i])]);
    P.hills = { loop: 6.8, way: [pt(0, PARK), pt(.5, HB), ...tap(.7, HB), pt(1.4, curve[0]), pt(1.6, curve[0], 1), ...curve.slice(1).map((p, j) => pt(2.2 + j * .6, p, 1)), pt(4.2, curve[4]), pt(4.8, PARK), pt(6.8, PARK)],
      draw(g, k, now, h) {
        if (k < 1) {
          ground(g, STARTER); drawRide(g, ride('flat', 16, { flat: true }));
          return panel(g, 'edit', h, 'track');
        }
        // hillDraw sets each tile the finger passes to the finger's height
        const r = ride('drawn', 16, { flat: true });
        r.path.forEach((p, i) => { p.h = i >= 3 && i <= 7 && k >= 1.6 && hx(i, X0) <= h.x + .5 ? HILLS[i] : 0; });
        if (k >= 1.6 && h.down) { const i = Math.round((h.x + X0 - HPAD) / T - .5); if (i >= 3 && i < 16) r.path[i].h = zAt(h.y); }
        r._pts = null;
        hills(g, r, X0);
        panel(g, 'hills', h, 'draw');
      } };
  }

  // Loop: tap Loop, then the track at the bottom of a drop
  {
    const LB = at_(HL, 'loop'), X0 = 96, SPOT = [hx(9, X0), hy(HILLS[9])];
    P.loop = { loop: 5.5, way: [pt(0, PARK), pt(.5, LB), ...tap(.7, LB), pt(1.4, SPOT), ...tap(1.6, SPOT), pt(2.2, PARK), pt(5.5, PARK)],
      draw(g, k, now, h) {
        const r = ride('loopy', 16); r.loops = k >= 1.6 ? [9] : []; r._pts = null;
        hills(g, r, X0);
        if (k >= 1.6 && k < 2.8) floatText(g, '-$' + TUNE.loop, SPOT[0] + 10, 52 - (k - 1.6) * 4, '#f2c14e');
        panel(g, 'hills', h, k >= .7 ? 'loop' : 'draw');
      } };
  }

  // Test: tap Test, the little car goes round, the flag turns green, Done
  {
    const TB = at_(ED, 'test'), DONE = mid(ACT), S0 = 1, SP = 2;
    P.test = { loop: 7.5, way: [pt(0, PARK), pt(.5, TB), ...tap(.7, TB), pt(1.2, PARK), pt(4.7, PARK), pt(5.1, DONE), ...tap(5.3, DONE), pt(5.9, PARK), pt(7.5, PARK)],
      draw(g, k, now, h) {
        const F = frames('pass', ride('pass', 16, { loops: [9] })), s = (k - S0) * SP, going = k >= S0 && s < runTime(F);
        const ok = k >= S0 && !going;
        const r = ride('testing', 16, { loops: [9] }); r.tested = ok;
        ground(g, STARTER);
        drawRide(g, r, null, going ? items => items.push({ y: 9999, f: () => drawRun(g, runAt(F, s), 'top', 6) }) : null);
        if (ok && k < 5.3) msg(g, t('test.pass'));
        panel(g, k >= 5.3 ? 'build' : 'edit', h, k < 5.3 ? 'track' : null);
      } };
  }

  // Stuck: a hill too big, the car stops on it; a finger drags it down
  {
    const X0 = 88, TOP = [hx(10, X0), hy(70)], LOW = [hx(10, X0), hy(14)], TB = at_(HL, 'test'), SP = 3;
    const BIG = HILLS.map((v, i) => i === 10 ? 70 : v);
    P.stuck = { loop: 7, way: [pt(0, PARK), pt(.5, TB), ...tap(.7, TB), pt(1.2, PARK), pt(3.6, PARK), pt(4.1, TOP), pt(4.3, TOP, 1), pt(5.1, LOW, 1), pt(5.3, LOW), pt(5.8, PARK), pt(7, PARK)],
      draw(g, k, now, h) {
        const F = frames('stuck', ride('stuck', 16, { hs: BIG })), r = ride('stuckDraw', 16, { hs: BIG });
        const fixing = k >= 4.3, s = (k - 1) * SP;
        r.path[10].h = !fixing ? 70 : h.down ? zAt(h.y) : 14; r._pts = null;
        hills(g, r, X0, k >= 1 && !fixing ? runAt(F, s) : null);
        if (k >= 1 && !fixing && s >= runTime(F)) msg(g, t('test.fail').split('!')[0] + '!', 14);
        panel(g, 'hills', h, k >= .7 && !fixing ? 'test' : 'draw');
      } };
  }

  // Path: tap Path, drag from the gate's path to the station door
  {
    const PB = mid(toolR(1)), D = TO_DOOR.map(p => tc(...p));
    P.path = { loop: 7, way: [pt(0, PARK), pt(.5, PB), ...tap(.7, PB), pt(1.3, D[0]), pt(1.5, D[0], 1), pt(2.1, D[2], 1), pt(2.5, D[3], 1), pt(2.7, D[3]), pt(3.2, PARK), pt(7, PARK)],
      draw(g, k, now, h) {
        let n = 0;
        if (k >= 2.5) n = 4;
        else if (k >= 1.5) n = Math.max(1, D.findIndex(([x, y]) => Math.abs(x - h.x) < 8.5 && Math.abs(y - h.y) < 8.5) + 1);
        ground(g, [...STARTER, ...TO_DOOR.slice(0, n)]);
        drawRide(g, ride('open', 16, { loops: [9], tested: true }), n === 4 ? DOOR : null, items => {
          if (k < 3) return;
          const q = (k - 3) / 2.6, [x, y, dx] = along(IN_WALK, q);
          items.push({ y, f: () => drawPerson(g, vis(1, x, y, { dir: dx || 1, moving: q < 1, cheer: q >= 1 ? 1 : 0 }), now) });
        });
        panel(g, 'build', h, k >= .7 ? 'path' : null);
      } };
  }

  // Train: tap the train ride, pick an engine, tap Test: off it chuffs
  {
    const STN = tc(3, 3), CARDR = [24, 6, 152, 108];
    const grid = i => [CARDR[0] + 6 + (i % 3) * 47, CARDR[1] + 30 + Math.floor(i / 3) * 25, 44, 23];
    const PICK = mid(grid(1)), TEST = [CARDR[0] + CARDR[2] - 37, CARDR[1] + CARDR[3] - 17, 32, 12];
    const name = k => k === 'bigboy' ? 'BIG BOY' : k.replace('ad9', 'AD 9 ').replace('p680', '680p').replace('farmer', 'Farmer');
    P.train = { loop: 8, way: [pt(0, PARK), pt(.5, STN), ...tap(.7, STN), pt(1.4, PICK), ...tap(1.6, PICK), pt(2.3, mid(TEST)), ...tap(2.5, mid(TEST)), pt(3, PARK), pt(8, PARK)],
      draw(g, k, now, h) {
        const eng = k >= 1.6 ? 'p680' : 'farmer';
        const r = ride('train-' + eng, 16, { k: 'train', flat: true, tested: true, eng }), F = frames('train-' + eng, r);
        ground(g, STARTER);
        const s = (k - 2.7) * 2;
        drawRide(g, r, null, k >= 2.7 ? items => items.push({ y: 9999, f: () => drawRun(g, runAt(F, s), 'top', 6) }) : null);
        panel(g, 'build', h, null);
        if (k >= .9 && k < 2.7) {
          card(g, CARDR, '🚂 ' + STR.trainNames[0]);
          say(g, t('ride.engine'), CARDR[0] + 6, CARDR[1] + 24, { size: 4.4, weight: 800 });
          // his drawings, as the ride card shows them (hisPic's stand-in while they load)
          ENGINES.forEach((e, i) => pick(g, grid(i), '', name(e), { on: e === eng, img: hisImg(HIS[e][0]) || sprite(ENGINE, ENGC) }));
          btn(g, TEST, '▶ ' + t('ride.test'), { go: true, down: hot(h, TEST) });
        }
      } };
  }

  // Food: Food, Snacks, a tap by the path; hungry people come to it
  {
    const FB = mid(toolR(2)), SN = mid(toolR(0, KY)), SPOT = tc(1, 3), PATH = [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [6, 6], [7, 6]];
    P.food = { loop: 7, way: [pt(0, PARK), pt(.5, FB), ...tap(.7, FB), pt(1.3, SN), ...tap(1.5, SN), pt(2.2, SPOT), ...tap(2.4, SPOT), pt(3, PARK), pt(7, PARK)],
      draw(g, k, now, h) {
        ground(g, PATH);
        const items = [], y = 5 * T + 12;
        items.push({ y: 5 * T - 1, f: () => drawThing(g, { k: 'loo', x: 4, y: 3, id: -3 }, now) });
        items.push({ y: 4 * T, f: () => drawThing(g, { k: 'tree', x: 7, y: 3, id: -4 }, now) });
        items.push({ y: 4 * T, f: () => drawThing(g, { k: 'flowers', x: 8, y: 4, id: -5 }, now) });
        if (k >= 2.4) items.push({ y: 5 * T - 1, f: () => drawThing(g, { k: 'snack', x: 1, y: 3, id: -2 }, now) });
        // one wants a snack and walks to the new stand; one wants the restroom
        if (k >= 2.6) {
          const q = (k - 2.6) / 2.2, x = lerp(150, 32, q), there = q >= 1;
          items.push({ y, f: () => drawPerson(g, vis(3, x, y, { dir: -1, moving: !there, want: there ? null : 'snack', word: there ? '$' + TUNE.item : '', wordT: there ? 1 : 0, wordC: '#2f7d4f' }), now) });
          const q2 = (k - 3.2) / 2.2, x2 = lerp(-6, 80, q2);
          if (q2 > 0) items.push({ y: y + 1, f: () => drawPerson(g, vis(5, x2, y + 1, { moving: q2 < 1, want: q2 < 1 ? 'loo' : null }), now) });
        }
        items.sort((a, b) => a.y - b.y).forEach(it => it.f());
        panel(g, 'build', h, k >= .7 ? 'stands' : null, k >= .7 ? 'stands' : null, k >= 1.5 ? 'snack' : null);
      } };
  }

  // Open: the big button; the day starts, people walk in and ride
  {
    const OB = mid(ACT), WALK = [[6, 7], ...IN_WALK];
    P.open = { loop: 7, way: [pt(0, PARK), pt(.5, OB), ...tap(.7, OB), pt(1.3, PARK), pt(7, PARK)],
      draw(g, k, now, h) {
        ground(g, [...STARTER, ...TO_DOOR]);
        const F = frames('pass', ride('pass', 16, { loops: [9] })), day = k >= .9;
        drawRide(g, ride('open', 16, { loops: [9], tested: true }), DOOR, items => {
          if (!day) return;
          for (let i = 0; i < 4; i++) {
            const q = (k - 1 - i * .9) / 2.6; if (q <= 0 || q >= 1.1) continue;
            const [x, y, dx] = along(WALK, q);
            items.push({ y, f: () => drawPerson(g, vis(i, x, y, { dir: dx || 1, word: q < .16 ? '$' + TUNE.gate : '', wordT: 1, wordC: '#2f7d4f' }), now) });
          }
          if (k >= 1.6) items.push({ y: 9999, f: () => drawRun(g, runAt(F, ((k - 1.6) * 2) % (runTime(F) + .5)), 'top', 6) });
        });
        if (k >= 4.6 && k < 6.4) drawPerson(g, vis(6, 40, 5 * T + 12, { cheer: 1, word: 'WOW', wordT: 1, wordC: '#c8372d', moving: false }), now);
        panel(g, day ? 'day' : 'build', h, day ? (k - .9) / 6 : null);
      } };
  }

  // ---- the goat mishap: its card as mishapCard lays it out, and the train
  const MC = [26, 4, 148, 112];
  const fixR = i => [MC[0] + 6, MC[1] + 46 + i * 15.5, MC[2] - 12, 13.5];
  let goatPic = null;
  function goatImg() { if (!goatPic) { goatPic = new Image(); goatPic.src = mishPic('goat'); } return goatPic.complete && goatPic.naturalWidth ? goatPic : null; }
  goatImg();   // started now, so the picture is there by the time its page opens
  function mishap(g, h) {
    const L = STR.mish.goat, M = MISHAPS.goat;
    card(g, MC, L.title);
    const im = goatImg(); if (im) g.drawImage(im, MC[0] + MC[2] / 2 - 24, MC[1] + 13, 48, 32);
    [['👆', L.fix, STR.mish.tap, {}], ['💰', L.fixPay || L.fix, '$' + M.fix.cost, {}], ['😂', L.lean, '$0', { lean: true }], ['🎲', STR.mish.own, '', {}]]
      .forEach(([ic, a, b, o], i) => fixRow(g, fixR(i), ic, a, b, { ...o, down: hot(h, fixR(i)) }));
  }
  // where the goat sits: on the engine, s seconds into the train's run
  function goatAt(s) {
    const F = frames('goat', goatRide()), R = runAt(F, s), [x, y] = topScreen(at(R.pts, Math.max(0, R.d - HIS.farmer[0][1] / 2)));
    return [x, y - 6];
  }
  const PARKED = 1.6;
  function goatTrain(g, now, s, goat, laugh) {
    const F = frames('goat', goatRide()), R = runAt(F, s), [gx, gy] = goatAt(s);
    ground(g, [...STARTER, ...TO_DOOR, [2, 5], [1, 5]]);
    drawRide(g, goatRide(), DOOR, items => {
      items.push({ y: 9998, f: () => drawRun(g, R, 'top', 6) });
      if (goat) items.push({ y: 9999, f: () => g.drawImage(sprite(GOAT, GOATC), Math.round(gx - 4), Math.round(gy - 6)) });
      [[1, 5], [2, 5], [4, 5]].forEach(([x, y], i) => { const X = x * T + 8, Y = y * T + 12; items.push({ y: Y, f: () => drawPerson(g, vis(i + 2, X, Y, { moving: false, cheer: laugh ? 1 : 0, word: laugh && ((now / 400 + i) | 0) % 2 ? 'HA' : '', wordT: 1, wordC: '#c8372d' }), now) }); });
    });
    return [gx, gy];
  }

  // Trouble: the card, Tap!, then tap the goat off the train
  const GOAT_SPOT = goatAt(PARKED);
  P.trouble = { loop: 6, way: [pt(0, PARK), pt(.6, mid(fixR(0))), ...tap(.9, mid(fixR(0))), pt(1.6, GOAT_SPOT), ...tap(1.8, GOAT_SPOT), pt(2.4, PARK), pt(6, PARK)],
    draw(g, k, now, h) {
      const gone = k >= 1.8, q = (k - 1.8) / 1.2;
      const [gx, gy] = goatTrain(g, now, PARKED, !gone, false);
      if (gone && q < 1) g.drawImage(sprite(GOAT, GOATC, { flip: true }), Math.round(gx - 4 - q * 40), Math.round(gy - 6 + q * 30));
      if (k >= 1.1 && !gone && (now / 250 | 0) % 2) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(Math.round(gx - 8) + .5, Math.round(gy - 8) + .5, 15, 15); }
      if (k >= 1.1 && k < 1.8) msg(g, '👆 ' + STR.mish.tap);
      if (gone) msg(g, '✔ ' + STR.mish.done);
      panel(g, 'day', h, .3);
      if (k < 1.1) mishap(g, h);
    } };

  // Silly fix: the red one; the goat drives, everyone laughs
  P.silly = { loop: 6.5, way: [pt(0, PARK), pt(.6, mid(fixR(2))), ...tap(.9, mid(fixR(2))), pt(1.5, PARK), pt(6.5, PARK)],
    draw(g, k, now, h) {
      const F = frames('goat', goatRide()), s = k < 1.1 ? PARKED : PARKED + ((k - 1.1) * 2) % (runTime(F) - PARKED);
      goatTrain(g, now, s, true, k >= 1.1);
      if (k >= 1.1) msg(g, '😂 ' + STR.mish.goat.lean);
      panel(g, 'day', h, .3);
      if (k < 1.1) mishap(g, h);
    } };

  // Make your own fix: who, with what, Do it!
  {
    const OC = [22, 4, 156, 112];
    const whoR = i => [OC[0] + 6 + i * 36.5, OC[1] + 22, 34, 20], whatR = i => [OC[0] + 6 + i * 36.5, OC[1] + 56, 34, 20];
    const GO = [OC[0] + OC[2] - 34, OC[1] + 94, 28, 13], BACK = [GO[0] - 32, GO[1], 28, 13];
    const WHO = Object.keys(OWN_WHO), WHAT = Object.keys(OWN_WHAT);
    P.own = { loop: 7, way: [pt(0, PARK), pt(.6, mid(fixR(3))), ...tap(.9, mid(fixR(3))), pt(1.6, mid(whoR(1))), ...tap(1.8, mid(whoR(1))), pt(2.5, mid(whatR(1))), ...tap(2.7, mid(whatR(1))), pt(3.4, mid(GO)), ...tap(3.6, mid(GO)), pt(4.2, PARK), pt(7, PARK)],
      draw(g, k, now, h) {
        const done = k >= 3.8, F = frames('goat', goatRide());
        goatTrain(g, now, done ? PARKED + ((k - 3.8) * 2) % (runTime(F) - PARKED) : PARKED, true, done);
        panel(g, 'day', h, .3);
        if (done) return msg(g, `${OWN_WHO.goat} + ${OWN_WHAT.party} = ${STR.ownSays.party}`);
        if (k < 1.1) return mishap(g, h);
        const who = k >= 1.8 ? 'goat' : null, what = k >= 2.7 ? 'party' : null;
        card(g, OC, '🎲 ' + STR.mish.own);
        say(g, STR.mish.who, OC[0] + 6, OC[1] + 18, { size: 4, weight: 800 });
        WHO.forEach((w, i) => pick(g, whoR(i), OWN_WHO[w], STR.ownWho[w], { on: who === w }));
        say(g, STR.mish.what, OC[0] + 6, OC[1] + 52, { size: 4, weight: 800 });
        WHAT.forEach((w, i) => pick(g, whatR(i), OWN_WHAT[w], STR.ownWhat[w], { on: what === w }));
        if (who && what) say(g, `${OWN_WHO[who]} + ${OWN_WHAT[what]} = ${STR.ownSays[what]}`, OC[0] + 6, OC[1] + 86, { size: 4.4, weight: 800 });
        btn(g, BACK, t('back'), { size: 2.6 });
        // Do it! waits, greyed and dashed in the game, until both are picked
        if (who && what) btn(g, GO, STR.mish.go, { go: true, size: 2.6, down: hot(h, GO) });
        else btn(g, GO, STR.mish.go, { size: 2.6, flat: true, dim: true });
      } };
  }

  // Helpers: Helpers, hire a mechanic, Close; the mechanic fixes the ride
  {
    const HB = mid(toolR(4)), HC = [30, 8, 140, 104], row = i => [HC[0] + 6, HC[1] + 16 + i * 19, HC[2] - 12, 16];
    const CLOSE = [HC[0] + HC[2] - 32, HC[1] + HC[3] - 17, 27, 12], WR = [3 * T + 8, 3 * T - 2];
    P.helpers = { loop: 7.5, way: [pt(0, PARK), pt(.5, HB), ...tap(.7, HB), pt(1.3, mid(row(0))), ...tap(1.5, mid(row(0))), pt(2.2, mid(CLOSE)), ...tap(2.4, mid(CLOSE)), pt(3, PARK), pt(7.5, PARK)],
      draw(g, k, now, h) {
        ground(g, [...STARTER, ...TO_DOOR]);
        const q = (k - 2.8) / 2.2, fixed = k >= 5.8;
        drawRide(g, ride('open', 16, { loops: [9], tested: true }), DOOR, items => {
          if (k < 2.8) return;
          const [x, y, dx] = q < 1 ? along(IN_WALK, q) : [WR[0], WR[1] + 22, 0];
          items.push({ y: 9999, f: () => drawPerson(g, { id: 900, col: STAFFC.mech, x, y, dir: dx || 1, moving: q < 1, cheer: fixed ? 1 : 0, word: fixed ? 'OK' : '', wordT: 1, wordC: '#2f7d4f' }, now) });
        });
        // the wrench of a broken ride, four hits, as drawTap shows it
        if (!fixed) drawTap(g, { k: 'wrench', x: WR[0], y: WR[1], hits: k < 5 ? 4 : Math.max(1, 4 - Math.floor((k - 5) / .25)) }, now);
        panel(g, 'build', h, k >= .7 && k < 2.6 ? 'helpers' : null);
        if (k >= .9 && k < 2.6) {
          card(g, HC, STR.helpers.title);
          JOBS.forEach((j, i) => { const n = j === 'mech' && k >= 1.5 ? 1 : 0; fixRow(g, row(i), JOB_IC[j], STR.helpers[j] + (n ? ' ' + t('helpers.has', { n }) : ''), STR.helpers[j + 'Do'] + ' · ' + t('helpers.hire', { w: TUNE.wage[j] }), { down: hot(h, row(i)) }); });
          btn(g, CLOSE, t('close'), { go: true, size: 2.6, down: hot(h, CLOSE) });
        }
      } };
  }

  // Goals and rent: 🎯 shows the goals and what each pays; then rent day
  {
    const GOALB = [PX - 48, 2, 14, 12], GC = [30, 16, 140, 92], CLOSE = [GC[0] + GC[2] - 32, GC[1] + GC[3] - 17, 27, 12];
    const RC = [40, 22, 120, 76], PAY = [RC[0] + RC[2] - 52, RC[1] + RC[3] - 18, 46, 13];
    const grow = i => [GC[0] + 6, GC[1] + 16 + i * 19, GC[2] - 12, 16];
    // the top bar's pills, as hud() fills them
    function bar(g, money, day, h) {
      g.fillStyle = 'rgba(30,10,20,.5)'; g.fillRect(0, 0, PX, 16);
      const pill = (r, s) => { box(g, r, { flat: true, thin: true }); say(g, s, r[0] + r[2] / 2, r[1] + r[3] / 2 + .3, { pix: true, size: 2.6, align: 'center', max: r[2] - 2 }); };
      pill([2, 2, 38, 12], '💰 $' + money); pill([42, 2, 30, 12], `☀ ${day} · 🏠 ${Math.max(0, TUNE.rentEvery - day)}`); pill([74, 2, 14, 12], '⭐ 2');
      const d = box(g, GOALB, { flat: true, thin: true, on: hot(h, GOALB), down: hot(h, GOALB) }); emo(g, '🎯', GOALB[0] + 7 + d, GOALB[1] + 6 + d, 7);
    }
    P.rent = { loop: 7.5, way: [pt(0, PARK), pt(.5, mid(GOALB)), ...tap(.7, mid(GOALB)), pt(1.4, mid(CLOSE)), ...tap(2.4, mid(CLOSE)), pt(3, PARK), pt(3.8, PARK), pt(4.3, mid(PAY)), ...tap(4.5, mid(PAY)), pt(5.1, PARK), pt(7.5, PARK)],
      draw(g, k, now, h) {
        ground(g, [...STARTER, ...TO_DOOR]);
        drawRide(g, ride('open', 16, { loops: [9], tested: true }), DOOR);
        const paid = k >= 4.6, money = paid ? 470 - TUNE.rent : k >= 1.6 ? 470 : 420;
        panel(g, 'build', h, null);
        bar(g, money, TUNE.rentEvery, h);
        if (k >= .9 && k < 2.6) {
          card(g, GC, STR.goalsT.title);
          const done = k >= 1.6;
          GOALS.slice(0, 3).forEach((gl, i) => fixRow(g, grow(i), i === 0 && done ? '✅' : gl.ic, STR.goalW[gl.id], t('goalsT.reward', { m: gl.pay }), { go: !(i === 0 && done) }));
          if (done && k < 2.3) floatText(g, '+$' + GOALS[0].pay, GC[0] + GC[2] - 30, GC[1] + 20 - (k - 1.6) * 6, '#f2c14e');
          btn(g, CLOSE, t('close'), { go: true, size: 2.6, down: hot(h, CLOSE) });
        }
        if (k >= 3.2 && k < 4.7) {
          card(g, RC, '🏠 ' + STR.rentT.title);
          say(g, t('rentT.due', { r: TUNE.rent }), RC[0] + RC[2] / 2, RC[1] + 28, { size: 7, weight: 800, align: 'center' });
          say(g, '💰 $470', RC[0] + RC[2] / 2, RC[1] + 42, { size: 4.6, align: 'center' });
          btn(g, PAY, t('rentT.pay', { r: TUNE.rent }), { go: true, size: 2.6, down: hot(h, PAY) });
        }
        if (paid) msg(g, '🏠 ' + STR.rentT.paid);
      } };
  }

  // Ride it: tap the coaster, Ride it, and the view from the front car
  {
    const STN = tc(3, 3), RC = [30, 22, 140, 66];
    const by = RC[1] + RC[3] - 17, RIDEB = [RC[0] + 62, by, 36, 12], TESTB = [RC[0] + 101, by, 33, 12];
    const view = document.createElement('canvas'); view.width = 100; view.height = 60;
    const vc = view.getContext('2d');
    // a little park round the ride, so trees and stands go by
    const AROUND = { things: [{ k: 'tree', x: 0, y: 0 }, { k: 'tree', x: 8, y: 4 }, { k: 'snack', x: 4, y: 5 }, { k: 'tree', x: 9, y: 0 }, { k: 'fountain', x: 5, y: 2 }, { k: 'loo', x: 0, y: 5 }], rides: [] };
    const R = { t: 0, end: 0, lastF: null };
    P.ride = { loop: 8, way: [pt(0, PARK), pt(.5, STN), ...tap(.7, STN), pt(1.4, mid(RIDEB)), ...tap(1.6, mid(RIDEB)), pt(2.2, PARK), pt(8, PARK)],
      draw(g, k, now, h) {
        const r = ride('open', 16, { loops: [9], tested: true }), F = frames('pass', ride('pass', 16, { loops: [9] }));
        if (k < 1.9) {
          ground(g, [...STARTER, ...TO_DOOR]); drawRide(g, r, DOOR);
          panel(g, 'build', h, null);
          if (k < .9) return;
          // rideCard: what the ride is like, the ticket, and its buttons
          const st = r.stats || (r.stats = statsOf(r, (() => { const run = newRun(r); while (!run.done && !run.fail) stepRun(run, 1 / 30); return run; })()));
          card(g, RC, '🎢 ' + STR.names[0]);
          say(g, `⚡ ${st.top}   📏 ${st.len}   ⛰ ${st.tall}   🔁 ${st.loops}   ${'🔥'.repeat(Math.ceil(st.thrill / 2))}`, RC[0] + 6, RC[1] + 24, { size: 4.6 });
          say(g, `🎟  $${r.price}`, RC[0] + 6, RC[1] + 36, { size: 5.4, weight: 800 });
          btn(g, [RC[0] + 6, by, 26, 12], '🧹 ' + t('ride.remove'), { size: 2.2 });
          btn(g, [RC[0] + 34, by, 26, 12], '🛤 ' + t('ride.edit'), { size: 2.2 });
          btn(g, RIDEB, '🎢 ' + t('ride.ridebtn'), { size: 2.2, down: hot(h, RIDEB) });
          btn(g, TESTB, '▶ ' + t('ride.test'), { go: true, size: 2.2 });
          return;
        }
        // from near the top of the chain lift, over the drop and round the
        // loop, a little slowed so it fits the page
        const top = F.out.findIndex(f => f.d >= 98), s = top / 30 + (k - 1.9) * .62;
        R.r = F.r; R.run = runAt(F, s); R.t = k;
        vc.imageSmoothingEnabled = false;
        rideView(vc, 100, 60, R, AROUND);
        g.drawImage(view, 0, 0, W, H);
        btn(g, [W - 16, 4, 12, 12], '✕', { size: 3.4 });
      } };
  }

  const ORDER = ['coaster', 'track', 'hills', 'loop', 'test', 'stuck', 'path', 'train', 'food', 'open', 'trouble', 'silly', 'own', 'helpers', 'rent', 'ride'];
  return ORDER.map(id => ({ ...P[id], title: STR.bookP[id][0], text: STR.bookP[id][1] }));
})();

let bookFrom = 'help';
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: CCBOOK, labels: STR.book.labels, onClose: () => { if (bookFrom === 'title') titleScreen(); else closeCard(); } });
function openBook(from) {
  if (mode === 'ride') return;
  bookFrom = from;
  openCard('<div id="book"></div>', '[data-book=next]', false, '[data-book=close]');
  book.show($('#book'), 0);
}
// Menu's How to play opens the book itself (the ? opens it too)
RDG.howto(() => openBook('help'));

// ---------- the start ----------
// The controls standard (#68): A (Space) taps where the cursor is, B (x)
// puts the tool down or leaves Hills, Start is Menu, Select is How to play.
RDG.pad({ standard: true, l: 'q', r: 'e', zl: 'q', zr: 'e' });
$('#zoomIn').setAttribute('aria-label', t('zoomIn')); $('#zoomOut').setAttribute('aria-label', t('zoomOut'));
resize(); hud(); titleScreen(); requestAnimationFrame(frame);
