// Bread the Corgi: How to play, the picture book (RDG.book, shared/DESIGN-howto.md).
// Until 23 Dec Bread's only help was the ? bar, a line of words, and the
// testers skip words. Each page here is a small copy of the play screen with
// the stick bottom left and the round A, B and X buttons, and a hand that
// pushes or taps them, then what happens.
//
// The scenes are drawn with the game's own drawing (drawBread, drawCrumb,
// drawSquirrel, drawMap, the painted tiles), which all draw into the game's
// low-res canvas `lo`. So a page draws there and copies a 200 x 120 piece
// out: one book unit is one game pixel, and the book's 2x makes it the same
// fat 8-bit pixels as the game. That clobbers `lo` between the game's frames,
// which is harmless: the game's loop clears and redraws it, then copies it
// out, inside one frame.
//
// Dig, push, sniff, jump and dive are surprises learned world by world
// (S.moves), so their pages only show once the open file has the move; the
// page list is built each time the book opens.
const HOWTO = (() => {
  const WORDS = {
    labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
    open: 'How to play',
    ask: 'Want to see how to play?',
    play: 'Start playing',
    card: { ask: 'Get in the car?', stay: 'Not yet', go: 'Get in' },   // the game's own card, drawn small
    pops: { found: 'Found!', got: 'Got it!', woof: 'Woof!', yip: 'Yip!', sniff: 'Sniff!', treat: 'A treat!' },
    pages: {
      drive: { title: 'Drive', text: 'Push the stick to drive. Park, then tap Go in.' },
      walk: { title: 'Walk', text: 'Push the stick. Bread walks.' },
      bark: { title: 'Bark', text: 'Tap Bark. Squirrels and fleas freeze.' },
      paw: { title: 'Paw', text: 'Next to a frozen one, tap Paw. Got it!' },
      crumb: { title: 'Find Crumb', text: 'Walk to Crumb. Crumb follows you.' },
      car: { title: 'Go home', text: 'Walk Crumb to the car. Tap Get in.' },
      dig: { title: 'Dig', text: 'On soft dirt, tap Dig.' },
      push: { title: 'Push', text: 'Walk into hay. It slides.' },
      sniff: { title: 'Sniff', text: 'Tap Sniff. Follow the puffs.' },
      jump: { title: 'Jump', text: 'At a rope, tap Jump.' },
      dive: { title: 'Dive', text: 'In deep water, tap Dive. Tap Up to come back.' },
    },
  };

  // where RDG.book.pad puts things at size 60 with its box at BTNS: the
  // centres of A, B and X (its spots times 60 / 10.5)
  const STICK = [24, 96], BTNS = [138, 58], A = [184, 89], B = [161, 105], X = [164, 68];
  const sm = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * q;
  const clamp = v => Math.max(-1, Math.min(1, v));
  const on = (h, p) => !!(h && h.down && Math.hypot(h.x - p[0], h.y - p[1]) < 10);
  const pushOf = h => h && h.down && Math.hypot(h.x - STICK[0], h.y - STICK[1]) < 18 ? [clamp((h.x - STICK[0]) / 9), clamp((h.y - STICK[1]) / 9)] : [0, 0];
  // the tap on a way: the fingertip parks low, glides to p, presses at t
  const tap = (p, t) => [[t - .2, p[0], p[1]], [t, p[0], p[1], 1], [t + .25, p[0], p[1]]];
  const REST = [120, 118];

  // paint into the game's canvas, then copy the piece at (sx, sy) to the page
  function scene(g, fn, sx = 0, sy = 0) {
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.clearRect(0, 0, lo.width, lo.height);
    try { fn(); } finally { cx.restore(); }
    snap();                                   // the game's palette, as every frame of it gets
    g.drawImage(lo, sx, sy, 200, 120, 0, 0, 200, 120);
  }
  function pad(g, h, o = {}) {
    const press = on(h, A) ? 'a' : on(h, B) ? 'b' : on(h, X) ? 'x' : null;
    RDG.book.pad(g, { stick: STICK, push: pushOf(h), btns: BTNS, size: 60, press, b: ACT_LABEL.bark, x: S.moves.sniff ? ACT_LABEL.sniff : '', ...o });
  }
  const grass = () => { for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) put(grassTile(vary(x, y, 6)), x * T, y * T); };
  const pathRow = (row, x0 = 0, x1 = 12) => { for (let x = x0; x <= x1; x++) put(pathTile(vary(x, row, 6), 1 | 4 | (x === x0 && x0 ? 8 : 0) | (x === x1 && x1 < 12 ? 2 : 0)), x * T, row * T); };
  const pop = (txt, x, y, q) => text(txt, x, y - q * 12);
  function burst(x, y, q, cols) {
    if (q <= 0 || q >= 1) return;
    for (let i = 0; i < 14; i++) { const a = i * 2.4, s = (8 + (i % 3) * 6) * q; px(x + Math.cos(a) * s, y + Math.sin(a) * s - q * 4, 2, 2, cols[i % cols.length]); }
  }
  const CONF = ['#ffd23f', '#ff8fb1', '#7fe0ff', '#9be27a', '#ffffff'];
  const squirrel = (x, y, k, stun, face = -1) => drawSquirrel({ x: x / T, y: y / T, face, t: k, stun: stun ? 1 : 0 }, k * 1000);
  const flea = (x, y, k, stun) => drawFlea({ x: x / T, y: y / T, h: stun ? 0 : Math.abs(Math.sin(k * 5)) * .6, stun: stun ? 1 : 0 }, k * 1000);
  // walking: from a to b between t0 and t1, steadily, the way the stick moves her
  const walk = (a, b, t0, t1, k) => { const q = Math.max(0, Math.min(1, (k - t0) / (t1 - t0))); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), k > t0 && k < t1]; };

  const SCENES = {
    // the map: down the main street, up to the pond's parking spot, Go in
    drive: { loop: 6.4, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 33, 96, 1], [2, 33, 96, 1], [2.3, 24, 87, 1], [2.9, 24, 87, 1], [3, ...STICK], ...tap(A, 3.7), [4.6, 100, 116], [6.4, 60, 116]],
      draw(g, k, now, h) {
        const sx = 10, sy = 8;               // the piece of the town map shown
        const x = k < 2 ? lerp(60, 119, sm((k - .9) / 1.1)) : 119, y = k < 2.3 ? 90 : lerp(90, 78, sm((k - 2.3) / .6));
        const moving = (k > .9 && k < 2) || (k > 2.3 && k < 2.9), parked = k >= 2.9;
        if (k < 4.2) scene(g, () => { const keep = mapCar; mapCar = { x, y, face: 1, moving }; try { drawMap(k * 1000); } finally { mapCar = keep; } }, sx, sy);
        else scene(g, () => { grass(); pathRow(5); drawCar(60, 88, 1, 0, false); drawBread(96, 86, 1, 1, 0, false); });   // there: the car parked, Bread out
        const white = k < 3.8 ? 0 : k < 4.2 ? sm((k - 3.8) / .4) : 1 - sm((k - 4.2) / .5);
        if (white > 0) { g.fillStyle = `rgba(255,255,255,${white})`; g.fillRect(0, 0, 200, 120); }
        if (k < 4.2) pad(g, h, { a: parked ? ACT_LABEL.go : '', b: '', x: '' });
      } },
    // the stick: right, then back left
    walk: { loop: 6.4, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 34, 96, 1], [2.6, 34, 96, 1], [2.9, 14, 96, 1], [4.6, 14, 96, 1], [4.7, ...STICK], [5.4, 60, 116], [6.4, 60, 116]],
      draw(g, k, now, h) {
        const right = k < 2.75, [x, , moving] = right ? walk([44, 0], [116, 0], .9, 2.6, k) : walk([116, 0], [44, 0], 2.9, 4.6, k);
        scene(g, () => { grass(); pathRow(3); drawBread(x, 62, 1, right ? 1 : -1, k * 1000, moving); });
        pad(g, h);
      } },
    // Bark: the squirrel and the flea freeze, "!" over them
    bark: { loop: 5.5, way: [[0, ...REST], ...tap(B, 1), [2.2, ...REST], [5.5, ...REST]],
      draw(g, k, now, h) {
        const stun = k > 1 && k < 4.6, sxq = stun ? 112 + Math.sin(5) * 8 : 112 + Math.sin(k * 5) * 8;
        scene(g, () => {
          grass(); pathRow(3);
          drawBread(62, 62, 1, 1, 0, false);
          if (k > 1 && k < 1.7) text(WORDS.pops.woof, 62 + 14, 44);
          squirrel(sxq, 58, stun ? 0 : k, stun, Math.cos(k * 5) > 0 ? 1 : -1);
          flea(100, 88, k, stun);
        });
        pad(g, h);
      } },
    // Paw next to a frozen one: the swipe, Got it!
    paw: { loop: 5, way: [[0, ...REST], ...tap(B, 1), [2.2, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const got = k > 1.05, q = (k - 1.05) / .85;
        scene(g, () => {
          grass(); pathRow(3);
          drawBread(66, 62, 1, 1, 0, false);
          if (!got) squirrel(92, 58, 0, true);
          if (k > 1 && k < 1.25) put(sprite(CLAW), 66 + 14 - 8, 58 - 12);
          if (got && q < 1) pop(WORDS.pops.got, 92, 48, q);
          burst(92, 54, (k - 1.05) / .6, ['#c08a5a', ...CONF]);
        });
        pad(g, h, { b: got ? ACT_LABEL.bark : ACT_LABEL.paw });
      } },
    // walk up to Crumb, then Crumb comes along behind
    crumb: { loop: 6.6, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 33, 90, 1], [2.5, 33, 90, 1], [2.55, ...STICK], [3.1, ...STICK, 1], [3.4, 15, 99, 1], [5, 15, 99, 1], [5.05, ...STICK], [5.8, 60, 116], [6.6, 60, 116]],
      draw(g, k, now, h) {
        const P1 = [40, 78], P2 = [98, 52], P3 = [44, 74], WAIT = [120, 48];
        const at = q => q < 3 ? walk(P1, P2, .9, 2.5, q) : walk(P2, P3, 3.4, 5, q);
        const [bx, by, moving] = at(k), found = k > 2.5, face = k < 3 ? 1 : -1;
        // Crumb walks the way Bread walked, a little behind (the game's trail)
        const tr = at(Math.max(3.4, k - .6)), join = sm((k - 3.4) / .6);
        const cxp = k < 3.4 ? WAIT[0] : lerp(WAIT[0], tr[0] + 14, join), cyp = k < 3.4 ? WAIT[1] : lerp(WAIT[1], tr[1] - 2, join);
        const hop = found && k < 3.4 ? Math.round(Math.abs(Math.sin(k * 9)) * 4) : 0;
        scene(g, () => {
          grass();
          drawCrumb(cxp, cyp - hop, k < 3.4 ? -1 : -1, k * 1000, k > 3.4 && k < 5.4);
          if (!found && k % 1.2 < .6) text(WORDS.pops.yip, WAIT[0], WAIT[1] - 18);
          drawBread(bx, by, 1, face, k * 1000, moving);
          if (found && k < 3.6) { pop(WORDS.pops.found, WAIT[0] - 6, WAIT[1] - 20, Math.min(1, (k - 2.5) / 1)); burst(WAIT[0], WAIT[1] - 6, (k - 2.5) / .7, CONF); }
        });
        pad(g, h);
      } },
    // to the car with Crumb behind; Get in the car? Get in; off they go
    car: { loop: 7, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 15, 92, 1], [2.4, 15, 92, 1], [2.5, ...STICK], ...tap([126, 70], 3.4), [4.3, 100, 116], [7, 60, 116]],
      draw(g, k, now, h) {
        const [bx, by, moving] = walk([116, 72], [76, 52], .9, 2.4, k), [cxp, cyp] = walk([134, 76], [94, 54], 1.2, 2.6, k);
        const card = k > 2.6 && k < 3.6, gone = k >= 3.6, drive = sm((k - 3.8) / 2.4);
        scene(g, () => {
          grass(); pathRow(3);
          if (!gone) { drawCar(36, 56, 1, 0, false); drawCrumb(cxp, cyp, -1, k * 1000, k > 1.2 && k < 2.6); drawBread(bx, by, 1, -1, k * 1000, moving); }
          else drawCar(36 + drive * 200, 56, 1, drive > 0 && drive < 1 ? k * 1000 : 0, true);   // off home, Crumb in the back seat
          if (card) {                        // the game's card, small
            const L = 36, Tp = 26, Wd = 128, Ht = 54, lit = on(h, [126, 70]);
            px(L - 2, Tp - 2, Wd + 4, Ht + 4, '#ead7b8'); px(L, Tp, Wd, Ht, '#fffdf7');
            cx.font = `7px ${PIX}`; cx.textAlign = 'center'; cx.fillStyle = LINE; cx.fillText(WORDS.card.ask, L + Wd / 2, Tp + 18);
            px(L + 8, Tp + 30, 52, 16, '#ead7b8'); px(L + 10, Tp + 32, 48, 12, '#fffdf7');
            px(L + 66, Tp + 30, 54, 16, lit ? '#c46a1f' : '#e8913a');
            cx.font = `6px ${PIX}`; cx.fillStyle = LINE; cx.fillText(WORDS.card.stay, L + 34, Tp + 41); cx.fillStyle = '#ffffff'; cx.fillText(WORDS.card.go, L + 93, Tp + 41);
          }
        });
        pad(g, h);
      } },
    // A on soft dirt: Dig; the dirt flies, a treat
    dig: { loop: 5, way: [[0, ...REST], ...tap(A, 1), [2.2, ...REST], [5, ...REST]],
      draw(g, k, now, h) {
        const dug = k > 1.5, wig = k > 1 && k < 1.5 ? (Math.floor(k * 16) % 2 ? 1 : -1) : 0;
        scene(g, () => {
          grass();
          const X = 96, Y = 48;
          if (!dug) put(sprite(MOUND), X + 3, Y + 9);
          else { px(X + 3, Y + 7, 10, 6, '#4a2c18'); px(X + 4, Y + 8, 8, 4, '#2a1a10'); }   // the hole, as the game draws it
          drawBread(84 + wig, 64, 1, 1, 0, false);
          burst(X + 8, Y + 8, (k - 1) / .6, ['#8a4f2a', '#b8773a', '#5a3a22']);
          if (dug) { drawTreat(X + 8, Y + 4 - Math.round(sm((k - 1.5) / .4) * 6), 1, k * 1000); if (k < 3) pop(WORDS.pops.treat, X + 8, Y - 6, (k - 1.5) / 1.5); }
        });
        pad(g, h, { a: dug ? '' : ACT_LABEL.dig });
      } },
    // walk into a bale and it slides one square
    push: { loop: 5.6, way: [[0, 60, 116], [.5, ...STICK], [.6, ...STICK, 1], [.9, 34, 96, 1], [2.4, 34, 96, 1], [2.5, ...STICK], [3.2, 60, 116], [5.6, 60, 116]],
      draw(g, k, now, h) {
        const slide = sm((k - 1.6) / .5), [bx, , moving] = k < 1.6 ? walk([58, 0], [86, 0], .9, 1.6, k) : walk([86, 0], [102, 0], 1.6, 2.4, k);
        scene(g, () => { grass(); put(haleTile(true), 96 + slide * T, 48); drawBread(bx, 64, 1, 1, k * 1000, moving); });
        pad(g, h);
      } },
    // X: puffs of smell drift along the way to Crumb, behind the bush
    sniff: { loop: 6, way: [[0, ...REST], ...tap(X, 1), [2.2, ...REST], [6, ...REST]],
      draw(g, k, now, h) {
        const way = [[60, 58], [72, 52], [84, 46], [96, 40], [106, 34], [114, 30]], GO = [118, 28];
        scene(g, () => {
          grass();
          drawCrumb(GO[0] + 4, GO[1] + 12, -1, 0, false); put(leafy(20, 16, 2), GO[0] - 6, GO[1] + 3);   // Crumb behind a bush, ears showing
          drawBread(50, 70, 1, 1, 0, false);
          if (k > 1 && k < 2) pop(WORDS.pops.sniff, 50 + 12, 56, k - 1);
          const puffs = [...way.map((p, i) => [...p, 1.1 + i * .18]), ...[0, 1, 2].map(i => [GO[0] - 4 + i * 5, GO[1] + 8, 2.4 + i * .35])];
          puffs.forEach(([x, y, at]) => { const age = k - at; if (age < 0 || age > 3.2) return; put(sprite(WISP, { map: { h: COL.b } }), x - 3 + Math.round(Math.sin(age * 4 + x) * 2), y - 10 - age * 5, 2); });
        });
        pad(g, h);
      } },
    // A by a velvet rope: Jump, and over she goes
    jump: { loop: 5.4, way: [[0, ...REST], ...tap(A, 1), [2.2, ...REST], [5.4, ...REST]],
      draw(g, k, now, h) {
        const q = sm((k - 1.05) / .45), over = k > 1.5;
        scene(g, () => {
          for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) put(squaresTile('muse', vary(x, y, 4)), x * T, y * T);
          // the rope running up and down, as drawMuseTile draws it
          for (let y = 1; y < 7; y++) { const X = 96, Y = y * T; px(X + 6, Y + 1, 4, 5, LINE); px(X + 7, Y + 2, 2, 3, '#d9a520'); px(X + 7, Y + 6, 2, T - 6, COL.R); px(X + 6, Y + 6, 1, T - 6, LINE); px(X + 9, Y + 6, 1, T - 6, LINE); }
          drawBread(lerp(80, 124, q), 64 - Math.round(Math.sin(q * Math.PI) * 12), 1, 1, 0, false);
        });
        pad(g, h, { a: over ? '' : ACT_LABEL.jump });
      } },
    // A in deep water: under, the world goes dim and bubbles rise; Up comes back
    dive: { loop: 6, way: [[0, ...REST], ...tap(A, 1), [2, ...REST], ...tap(A, 3.6), [4.6, ...REST], [6, ...REST]],
      draw(g, k, now, h) {
        const under = k > 1 && k < 3.6, bx = 92, by = 64;
        scene(g, () => {
          for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) put(waterTile(vary(x, y, 4), 0), x * T, y * T);
          if (under) {
            cx.globalAlpha = .35; px(0, 0, 200, 120, '#0b3d6e'); cx.globalAlpha = 1;
            drawBread(bx, by + 10, 1, 1, k * 1000, true);
            for (let i = 0; i < 3; i++) { const p = ((k - 1) * .8 + i / 3) % 1; px(bx + 10 + i * 3, by - 6 - p * 40, 2, 2, COL.l); }
          } else {                           // swimming: only her head and back above the water, as in the game
            cx.save(); cx.beginPath(); cx.rect(bx - 16, by - 40 + 2, 32, 33); cx.clip(); drawBread(bx, by + 2, 1, 1, k * 1000, false); cx.restore();
            const o = Math.floor(k * 4) % 2; px(bx - 13 - o, by - 7 + 2, 9, 1, COL.l); px(bx + 4 + o, by - 7 + 2, 9, 1, COL.l);
          }
        });
        pad(g, h, { a: under ? ACT_LABEL.up : ACT_LABEL.dive });
      } },
  };
  const LEARNED = ['dig', 'push', 'sniff', 'jump', 'dive'];   // the order the worlds teach them
  const pages = () => ['drive', 'walk', 'bark', 'paw', 'crumb', 'car', ...LEARNED.filter(m => S.moves[m])]
    .map(id => ({ ...WORDS.pages[id], loop: SCENES[id].loop, way: SCENES[id].way, draw: SCENES[id].draw }));
  return { WORDS, SCENES, pages };
})();

// ---------- Opening it ----------
// The book goes in Bread's own card (#cover, #card) over whatever is there;
// what was in the card is set aside whole, listeners and all, and put back on
// Close, so it can open from Menu over the title card, the Get in the car?
// card or the end tally and come back to it.
let bookSaved = null;
const bookUp = () => !!bookSaved;
function openBook() {
  if (bookSaved) return;
  const card = $('#card'), cover = $('#cover');
  if (!$('#info').hidden) help(false);
  bookSaved = { nodes: [...card.childNodes], hidden: cover.hidden, focus: document.activeElement };
  card.replaceChildren(); cover.hidden = false; cover.classList.add('booking');
  const host = document.createElement('div'); card.append(host);
  RDG.book({ w: 200, h: 120, scale: 2, pages: HOWTO.pages(), labels: HOWTO.WORDS.labels, onClose: closeBook }).show(host, 0);
}
function closeBook() {
  if (!bookSaved) return;
  const { nodes, hidden, focus } = bookSaved; bookSaved = null;
  $('#card').replaceChildren(...nodes); $('#cover').hidden = hidden; $('#cover').classList.remove('booking');
  if (focus && focus.isConnected) focus.focus({ preventScroll: true });
}
// The first time a file plays, after Pick a file: one short line, one tap to
// close. Once per save file (Bread's session, 23 Dec): each kid has a file.
// The help bar stopped opening by itself on 5 Nov because testers who skip
// words had to close it first, so this asks and gets out of the way.
function howtoFirst() {
  if (S.howtoAsked) return;
  S.howtoAsked = true; persist();
  const W = HOWTO.WORDS;
  $('#card').innerHTML = `<h2>${W.ask}</h2><div class="row"><button class="btn" type="button" id="howtoNo">${W.play}</button><button class="btn go" type="button" id="howtoGo">${W.open}</button></div>`;
  $('#cover').hidden = false; $('#howtoGo').focus();
  $('#howtoNo').onclick = () => { $('#cover').hidden = true; };
  $('#howtoGo').onclick = () => { openBook(); bookSaved.hidden = true; };   // Close goes back to the game, not to this card
}
// the title card (Pick a file) gets its own How to play, under the files
function titleBook() {
  const row = document.createElement('div'); row.className = 'row';
  row.innerHTML = `<button class="btn" type="button" id="titleBook">${HOWTO.WORDS.open}</button>`;
  $('#card').append(row); $('#titleBook').onclick = openBook;
}
// at the top of the ? bar, before the goal; the bar keeps its goal, the keys
// and Put the hay back, and closing it still makes the next thing flash
{
  const b = document.createElement('button'); b.className = 'pill'; b.id = 'helpBook'; b.type = 'button';
  b.textContent = HOWTO.WORDS.open; b.onclick = () => { help(false); openBook(); };
  $('#info').prepend(b);
}
RDG.howto(() => openBook());
