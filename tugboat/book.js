// Tugboat Deliveries: How to play, the picture book (RDG.book,
// shared/DESIGN-howto.md). Added 23 Dec; until then the game had no help at
// all, on purpose: its captain can't read, so the harbor itself says what to
// do (the thing to pick up sparkles on its pier, the dock to take it to
// blinks a white ring). The book keeps to that. Every page works with the
// words covered, and the lines are a few words for a grown-up to read out.
//
// The scenes are the game's own drawing (drawHarbor, drawRiver), which paint
// the game's low-res canvas `lo` from the game state `G`. So a page swaps in a
// made-up G for a moment, paints, puts the real G back and copies a 200 x 120
// piece out: one book unit is one game pixel, and the book's 2x gives the
// game's fat pixels. The game's loop clears and redraws `lo` inside each of
// its own frames, so borrowing it in between is harmless.
//
// The boat is moved by the game's own steer() from where the hand pushes the
// stick, so on the page it goes the way the stick points and stops a moment
// after the thumb lifts, the way it does in play (the game's session asked
// for that, and for the sparkle and the blinking ring rather than a card).
// Touch shows the stick and the round Toot! button where the phone has them;
// he plays on the arrow keys and the space bar, so a little keyboard lights
// up with the stick and the button.
const HOWTO = (() => {
  const WORDS = {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    horn: 'Toot!', boing: 'BOING!',
    pages: {
      drive: { title: 'Drive', text: 'Push the stick to go.' },
      pick: { title: 'Pick up', text: 'Go to the sparkle.' },
      drop: { title: 'Drop off', text: 'Go to the blinking dock.' },
      toot: { title: 'Toot', text: 'Tap Toot!' },
      bump: { title: 'Bump', text: 'Bump? Just boing!' },
      sparkle: { title: 'Sparkles', text: 'Drive into sparkles.' },
      river: { title: 'River', text: 'Get the blinking letter.' },
    },
  };

  const STICK = [24, 96], HORN = [178, 98], REST = [130, 118];
  const sm = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const clamp = v => Math.max(-1, Math.min(1, v));
  const pushOf = h => h && h.down && Math.hypot(h.x - STICK[0], h.y - STICK[1]) < 18 ? [clamp((h.x - STICK[0]) / 9), clamp((h.y - STICK[1]) / 9)] : [0, 0];
  const onHorn = h => !!(h && h.down && Math.hypot(h.x - HORN[0], h.y - HORN[1]) < 13);
  // the hand onto the stick, pushed by (dx, dy) from t0 to t1, then lifted
  const push = (dx, dy, t0, t1) => [[t0 - .4, ...STICK], [t0 - .3, ...STICK, 1], [t0, STICK[0] + dx, STICK[1] + dy, 1], [t1, STICK[0] + dx, STICK[1] + dy, 1], [t1 + .1, ...STICK]];
  const tap = (p, t) => [[t - .3, ...p], [t, ...p, 1], [t + .25, ...p]];

  // The boat from 0 to k seconds, steered by the game's steer() from the hand
  // on the stick. `until(b)` notes the moment something comes in reach.
  function sail(way, k, from, until, clampY) {
    const b = { x: from[0], y: from[1], vx: 0, vy: 0, face: from[2] || 1 }, dt = 1 / 60;
    let at = null;
    for (let t = 0; t < k; t += dt) {
      const [ax, ay] = pushOf(RDG.book.at(way, t)), d = Math.min(dt, k - t);
      steer(b, ax, ay, d); b.x += b.vx * d; b.y += b.vy * d;
      if (clampY) b.y = Math.max(clampY[0], Math.min(clampY[1], b.y));
      if (Math.abs(b.vx) > .2) b.face = b.vx > 0 ? 1 : -1;
      if (at === null && until && until(b)) at = t;
    }
    return { b, at };
  }
  // smoke from the stack and a burst of bits, worked out from the time so a
  // still frame of the page is always the same
  const smoke = (b, k) => [0, 1, 2, 3].map(i => { const a = (k + i * .35) % 1.4; return { x: b.x - b.face * (.1 + a * .2), y: b.y - 1.1 - a * .6, t: a }; });
  function bits(x, y, s, cols) {
    if (s < 0 || s > 1) return [];
    return Array.from({ length: 18 }, (_, i) => { const a = i * 2.4, v = 1 + (i % 5) * .5; return { x: x + Math.cos(a) * v * s, y: y + (Math.sin(a) * v - 1.5) * s + 1.5 * s * s, c: cols[i % cols.length] }; });
  }
  const CONF = ['#e04848', '#ffd23f', '#3a6fd8', '#7fd36b', '#ffffff'];
  const GLITTER = ['#ffe680', '#ffffff', '#bfe8ff'];

  // a harbor with nothing in it but what the page puts there
  const harbor = o => ({ tug: { x: 10, y: 6, vx: 0, vy: 0, face: 1 }, job: null, hop: null, boats: [], sparkles: [], fx: [], smoke: [], party: false, cakes: 0, cakeHop: null, cakeBack: 0, left: null, ...o });
  // paint with a made-up G into the game's canvas, then copy the piece at (sx, sy)
  function scene(g, fake, draw, sx, sy, now, extra) {
    const keep = G; G = fake;
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
    try { draw(now); if (extra) extra(); } finally { cx.restore(); G = keep; }
    g.drawImage(lo, sx, sy, 200, 120, 0, 0, 200, 120);
  }

  // the touch controls as the phone shows them: the stick bottom left, the
  // round red Toot! button bottom right (game.css .stick, .horn)
  function controls(g, h, keys) {
    RDG.book.pad(g, { stick: STICK, push: pushOf(h) });
    const on = onHorn(h), [X, Y] = HORN, y = Y + (on ? 1.5 : 0);
    if (!on) { g.fillStyle = '#a8302f'; g.beginPath(); g.arc(X, Y + 2.5, 13, 0, 7); g.fill(); }
    g.fillStyle = on ? '#c23c3b' : '#e04848'; g.beginPath(); g.arc(X, y, 13, 0, 7); g.fill();
    g.strokeStyle = on ? '#fff' : 'rgba(0,0,0,.45)'; g.lineWidth = on ? 2 : 1.2; g.stroke();
    g.fillStyle = '#fff'; g.font = `5px ${PIX}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(WORDS.horn, X, y + .5);
    g.textBaseline = 'alphabetic';
    if (keys === 'arrows') arrows(g, pushOf(h));
    if (keys === 'space') key(g, 70, 106, 56, on);
  }
  // the keyboard, small: an arrow key lights while the stick points its way,
  // the space bar while Toot! is pressed
  function key(g, x, y, w, lit) {
    g.fillStyle = '#1f2f45'; g.fillRect(x - 1, y - 1, w + 2, 11);
    g.fillStyle = lit ? '#ffd23f' : '#fffdf7'; g.fillRect(x, y + (lit ? 1 : 0), w, lit ? 8 : 9);
  }
  function tri(g, x, y, dir) {
    const p = { u: [[0, -2], [-2, 1], [2, 1]], d: [[0, 2], [-2, -1], [2, -1]], l: [[-2, 0], [1, -2], [1, 2]], r: [[2, 0], [-1, -2], [-1, 2]] }[dir];
    g.fillStyle = '#1f2f45'; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)); g.fill();
  }
  function arrows(g, [dx, dy]) {
    const x = 58, y = 96, s = 11;
    [['u', s, -s, dy < -.3], ['l', 0, 0, dx < -.3], ['d', s, 0, dy > .3], ['r', 2 * s, 0, dx > .3]].forEach(([d, ox, oy, lit]) => {
      key(g, x + ox, y + oy, 9, lit); tri(g, x + ox + 4.5, y + oy + 4.5 + (lit ? 1 : 0), d);
    });
  }

  const DOCK1 = DOCKS[0], DOCK2 = DOCKS[1], COW = ITEMS[0];
  const SCENES = {
    // right, let go (it glides a little and stops), back left, let go
    drive: { loop: 7, way: [[0, ...REST], ...push(9, 0, .9, 2.6), ...push(-9, 0, 3.9, 5.6), [6.4, ...REST], [7, ...REST]],
      draw(g, k, now, h) {
        const { b } = sail(this.way, k, [6.5, 4.2]);
        scene(g, harbor({ tug: b, smoke: smoke(b, k) }), drawHarbor, 60, 20, now);
        controls(g, h, 'arrows');
      } },
    // the cow waits on dock 1's pier with a sparkle; drive up and it hops on,
    // and then dock 2 starts blinking for it
    pick: { loop: 6, way: [[0, ...REST], ...push(-8.2, -3.6, .9, 1.9), [2.8, ...REST], [6, ...REST]],
      draw(g, k, now, h) {
        const near = b => Math.hypot(b.x - berth(DOCK1).x, b.y - berth(DOCK1).y) < 1.5;
        const { b, at } = sail(this.way, k, [8.6, 5.6, -1], near), q = at === null ? -1 : (k - at) / .6;
        const job = { item: COW, from: DOCK1, to: DOCK2, got: q >= 1 };
        scene(g, harbor({ tug: b, job, smoke: smoke(b, k), hop: q >= 0 && q < 1 ? { from: onPier(DOCK1), to: 'boat', t: q } : null }), drawHarbor, 0, 0, now);
        controls(g, h);
      } },
    // carrying the cow, dock 2 blinks; drive up and it hops off, hooray
    drop: { loop: 6, way: [[0, ...REST], ...push(8.4, -3.3, .9, 1.9), [2.8, ...REST], [6, ...REST]],
      draw(g, k, now, h) {
        const near = b => Math.hypot(b.x - berth(DOCK2).x, b.y - berth(DOCK2).y) < 1.5;
        const { b, at } = sail(this.way, k, [5, 5.6, 1], near), q = at === null ? -1 : (k - at) / .6, done = q >= 1;
        const p = onPier(DOCK2), job = done ? null : { item: COW, from: DOCK1, to: DOCK2, got: true };
        const fake = harbor({ tug: b, job, smoke: smoke(b, k), hop: q >= 0 && !done ? { from: 'boat', to: p, t: q } : null,
          left: done ? { item: COW, ...p } : null, fx: done ? bits(p.x, p.y, (k - at - .6) / 1, CONF) : [] });
        scene(g, fake, drawHarbor, 0, 0, now);
        controls(g, h);
      } },
    // the horn: a tap on Toot! and puffs of smoke pop out of the stack, as honk() does
    toot: { loop: 4.5, way: [[0, ...REST], ...tap(HORN, 1), [1.8, ...REST], ...tap(HORN, 2.6), [3.4, ...REST], [4.5, ...REST]],
      draw(g, k, now, h) {
        const b = { x: 10.5, y: 4.6, vx: 0, vy: 0, face: 1 }, puffs = [];
        for (const at of [1, 2.6]) { const s = k - at; if (s >= 0 && s < 1.4) for (let i = 0; i < 4; i++) { const a = s + i * .05; puffs.push({ x: b.x - a * .2, y: b.y - 1.1 - i * .25 - a * .8, t: .5 + a * .6 }); } }
        scene(g, harbor({ tug: b, smoke: [...smoke(b, k).slice(0, 2), ...puffs] }), drawHarbor, 60, 28, now);
        // the horn is a sound, which a still page can't play: comic sound
        // lines by the stack while it toots, a little bigger than the puffs
        for (const at of [1, 2.6]) {
          const s = k - at; if (s < 0 || s > .8) continue;
          g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) { const r = 6 + i * 5 + s * 6; g.globalAlpha = 1 - s / .8; g.beginPath(); g.arc(b.x * T - 60 + 4, b.y * T - 28 - 16, r, -.7, .7); g.stroke(); }
          g.globalAlpha = 1;
        }
        controls(g, h, 'space');
      } },
    // into the buoy: it bounces back, BOING, and nothing else happens
    bump: { loop: 5, way: [[0, ...REST], ...push(9, 0, .9, 2), [2.8, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const buoy = BUOYS[1], hitX = buoy.x - .75, run = sail(this.way, k, [8.2, buoy.y], c => c.x > hitX), hit = run.at ?? -1;
        // the game's push-off from a buoy, done by hand: up to it, then thrown back
        const b = hit < 0 ? run.b : { ...run.b, x: hitX - 1.1 * sm((k - hit) / .5), vx: 0, face: 1 };
        scene(g, harbor({ tug: b, smoke: smoke(b, k) }), drawHarbor, 100, 40, now, () => {
          const q = k - hit;
          if (hit >= 0 && q < 1) text(WORDS.boing, buoy.x * T - 4, buoy.y * T - 18 - q * 10, '#ffffff');
        });
        controls(g, h);
      } },
    // a sparkle on the water: drive through it and it bursts, and the
    // sparkle count goes up
    sparkle: { loop: 5.5, way: [[0, ...REST], ...push(9, 0, .9, 2.4), [3.2, ...REST], [5.5, ...REST]],
      draw(g, k, now, h) {
        const SP = { x: 12, y: 4 }, { b, at } = sail(this.way, k, [6.6, 4], c => Math.hypot(c.x - SP.x, c.y - SP.y) < .8), got = at !== null;
        scene(g, harbor({ tug: b, smoke: smoke(b, k), sparkles: got ? [] : [{ ...SP, t: 0 }], fx: got ? bits(SP.x, SP.y, (k - at) / 1, GLITTER) : [] }), drawHarbor, 60, 20, now);
        // the sparkle count in the bar, as a picture and a number (the number
        // flashes red: a yellow flash hid the yellow sparkle)
        const lit = got && k - at < .6;
        g.fillStyle = '#b9dcf0'; g.fillRect(158, 4, 38, 18); g.fillStyle = '#fffdf7'; g.fillRect(156, 2, 38, 18);
        g.drawImage(sprite(SPARKLE[0], { outline: false }), 158, 4, 14, 14);
        g.fillStyle = lit ? '#e04848' : '#1f2f45'; g.font = `8px ${PIX}`; g.textAlign = 'center'; g.fillText(got ? '4' : '3', 183, 15);
        controls(g, h);
      } },
    // the river: the letter to get blinks along the top; the boat steers down
    // onto B, a wrong K floats past where it was, and C starts blinking
    river: { loop: 6, way: [[0, ...REST], ...push(0, 9, 1, 1.25), [2.2, ...REST], [6, ...REST]],
      draw(g, k, now, h) {
        const BX = 8, range = [RIVER.top + .3, RIVER.bot - .1], from = [BX, 3.5];
        const end = sail(this.way, 6, from, null, range).b, b = sail(this.way, k, from, null, range).b;
        const gotAt = (15.5 - BX - .85) / RIVER.flow, got = k >= gotAt;   // when B reaches the boat's bow
        const things = [{ kind: 'token', ch: 'K', x: 12.5 - RIVER.flow * k, y: 3.5 }, { kind: 'lily', x: 18 - RIVER.flow * k, y: 7, t: 0 }];
        if (!got) things.push({ kind: 'token', ch: 'B', x: 15.5 - RIVER.flow * k, y: end.y });
        const fake = { mode: 'river', kind: 'abc', run: ABC.split(''), set: ABC.split(''), got: got ? 2 : 1, done: false, tug: b, things,
          sparkles: [], fx: got ? bits(BX + .85, end.y, (k - gotAt) / 1, CONF) : [], smoke: smoke(b, k).map(s => ({ ...s, x: s.x - s.t * RIVER.flow * .3 })), scroll: k * RIVER.flow };
        scene(g, fake, drawRiver, 60, 0, now);
        controls(g, h);
      } },
  };
  const pages = () => ['drive', 'pick', 'drop', 'toot', 'bump', 'sparkle', 'river']
    .map(id => ({ ...WORDS.pages[id], loop: SCENES[id].loop, way: SCENES[id].way, draw: SCENES[id].draw.bind(SCENES[id]) }));
  return { WORDS, SCENES, pages };
})();

// ---------- Opening it ----------
// The book goes in Tugboat's own card (#cover, #card) over whatever is there
// (the title screen, Pick a file, Where to?, or nothing in play); what was in
// the card is set aside whole, listeners and all, and put back on Close, the
// way Bread's book does it.
let bookSaved = null;
function openBook() {
  if (bookSaved) return;
  const card = $('#card'), cover = $('#cover');
  bookSaved = { nodes: [...card.childNodes], hidden: cover.hidden, focus: document.activeElement };
  card.replaceChildren(); cover.hidden = false;
  const host = document.createElement('div'); card.append(host);
  RDG.book({ w: 200, h: 120, scale: 2, pages: HOWTO.pages(), labels: HOWTO.WORDS.labels, onClose: closeBook }).show(host, 0);
}
function closeBook() {
  if (!bookSaved) return;
  const { nodes, hidden, focus } = bookSaved; bookSaved = null;
  $('#card').replaceChildren(...nodes); $('#cover').hidden = hidden;
  if (focus && focus.isConnected) focus.focus({ preventScroll: true });
}
RDG.howto(() => openBook());
