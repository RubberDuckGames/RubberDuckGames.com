// The Mighty Pepper: How to play, the picture book (RDG.book, on the How to
// play standard, shared/DESIGN-howto.md, 23 Dec). Before it, the ? rules list
// opened by itself the first time and lay over the ranch on a phone, and it
// only said which key did what. Each page here is a small piece of the ranch
// drawn with the game's own tiles and sprites (from game.js, loaded first),
// the stick and the round A, B and X buttons where a phone has them, and a
// hand that pushes, taps or holds them, then what happens.
//
// Drawn in 200 x 120 at twice the size. The ranch inside is at 1.5 times that,
// so a sprite pixel is 3 screen pixels, whole and sharp: a view of about 133 x
// 80 sprite pixels. The stick covers the bottom left and the buttons the
// bottom right, so everyone stands in the top half or the middle.
const PEPBOOK = (() => {
  const SC = 1.5, STK = [26, 94], BTN = [138, 58];
  // where the pad's buttons are (kit.js pad(): a 60 box, 10.5 units)
  const U = 60 / 10.5, AT = { a: [BTN[0] + 8 * U, BTN[1] + 5.5 * U], b: [BTN[0] + 4.05 * U, BTN[1] + 8.25 * U], x: [BTN[0] + 4.55 * U, BTN[1] + 1.75 * U] };
  const A = AT.a, B = AT.b, X = AT.x;
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  // the button under a pressing hand, so the scene lights it from the hand
  const pressed = h => { if (!h || !h.down) return null; for (const k of ['a', 'b', 'x']) if (Math.hypot(h.x - AT[k][0], h.y - AT[k][1]) < 14) return k; return null; };

  // a little ranch, 9 x 5 tiles of the game's ground. Letters as in MAP:
  // . grass, , path, ; dry ground, o hot rock, R barn roof, B barn wall,
  // h house wall, P porch, p the porch's front edge
  function ground(g, rows) {
    const at = (x, y) => (rows[y] || '')[x];
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      const v = vary(x + 3, y + 5, 4), not = (i, j) => at(i, j) === ',' ? 0 : 1;
      const img = ch === ',' ? dirt(v, not(x, y - 1) | not(x + 1, y) << 1 | not(x, y + 1) << 2 | not(x - 1, y) << 3)
        : ch === ';' ? dry(v) : ch === 'o' ? hotRock() : ch === 'R' ? barnRoof(false) : ch === 'B' ? barnWall(false)
        : ch === 'h' ? wall(x % 3 === 2 ? 'win' : '') : ch === 'P' ? porch(false, false) : ch === 'p' ? porch(true, false) : grass(v);
      g.drawImage(img, x * T, y * T);
    }));
  }
  // a sprite with its feet at (x, y), as the game stands them
  function stand(g, rows, x, y, o = {}) {
    const img = spr(rows, o), s = o.scale || 1;
    if (o.shadow !== false) { g.fillStyle = 'rgba(40,30,10,.25)'; g.fillRect(Math.round(x - img.width * s / 2 + 3), Math.round(y - 1), Math.round(img.width * s - 6), 2); }
    g.drawImage(img, Math.round(x - img.width * s / 2), Math.round(y - img.height * s - (o.lift || 0)), img.width * s, img.height * s);
    return Math.round(y - img.height * s - (o.lift || 0));
  }
  function emote(g, k, x, top) { const img = spr(EMOTE[k]); g.drawImage(img, Math.round(x - img.width / 2), Math.round(top - img.height - 2)); }
  const walkF = (k, on) => on && Math.floor(k * 8) % 2 ? PEPPER.b : PEPPER.a;
  // the ranch part, drawn at 1.5 x
  function ranch(g, rows, fn) { g.save(); g.scale(SC, SC); ground(g, rows); fn(); g.restore(); }
  // a bark: the game's dots over Pepper and a ring going out
  function barkRing(g, x, y, q) { g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6 + q * 30, -.9, .9); g.stroke(); }
  function puffs(g, x, y, q) { g.fillStyle = '#c49a5e'; for (let i = 0; i < 7; i++) { const a = i * .9; g.fillRect(Math.round(x + Math.cos(a) * q * 10), Math.round(y - 2 + Math.sin(a) * q * 5 - q * 6), 2, 2); } }
  function heart(g, x, top, k, from, to) { if (k > from && k < to) emote(g, 'heart', x, top - Math.sin((k - from) * 5) * 1.5); }
  function pad(g, o) { RDG.book.pad(g, { stick: STK, btns: BTN, x: t('stay'), b: t('bark'), ...o }); }
  // a second hand on the stick, for the sneak: Stay held with one thumb, the
  // stick pushed with the other. The kit draws one hand (the page's way).
  const stickHand = (g, way, k) => RDG.book.hand(g, way, k);

  const YARD = ['.........', ',,,,,,,,,', '.........', '.........', '.........'];
  const ROCKS = [';;;;;;;;;', ';;;;;o;;;', ';;;;;;;;;', ';;;;;;;;;', ';;;;;;;;;'];
  const BARN = ['RRRRRRRRR', 'BBBBBBBBB', ',,,,,,,,,', '.........', '.........'];
  const PORCH = ['hhhhhhhhh', 'PPPPPPPPP', 'ppppppppp', '.........', '.........'];

  const SCENES = {
    // push the stick: Pepper trots to the Wanted board, and A says Read
    walk: { loop: 5, way: [[0, 40, 114], [.5, 26, 94], [.6, 26, 94, 1], [.9, 36, 94, 1], [2.7, 36, 94, 1], [2.75, 26, 94], [3.4, 60, 116], [5, 40, 114]],
      draw(g, k, now, h) {
        const push = h.down && h.x > 28 ? 1 : 0, q = (k - .9) / 1.8, x = lerp(20, 52, q), on = q > 0 && q < 1, there = q >= 1;
        ranch(g, BARN, () => { g.drawImage(spr(BOARD_PIX), 66, 24); stand(g, walkF(k, on), x, 44); });
        pad(g, { push: [push, 0], a: there ? t('actRead') : '' });
      } },
    // tap Read: the board's card, then Take the job
    board: { loop: 6, way: [[0, 150, 116], [.6, A[0], A[1]], [.8, A[0], A[1], 1], [1.1, A[0], A[1]], [1.9, 100, 60], [2.5, 100, 60], [2.7, 100, 60, 1], [3, 100, 60], [3.8, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        ranch(g, BARN, () => { g.drawImage(spr(BOARD_PIX), 66, 24); stand(g, PEPPER.a, 52, 44); });
        pad(g, { a: t('actRead'), press: pressed(h) });
        if (k < 1 || k > 4.6) return;
        // the Wanted card, one poster on it
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 200, 120);
        g.fillStyle = '#fff6e4'; g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.fillRect(58, 6, 84, 70); g.strokeRect(58, 6, 84, 70);
        g.fillStyle = '#2a1a10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '6px "Press Start 2P", monospace'; g.fillText(t('wanted'), 100, 16);
        const sq = spr(SQUIRREL.a); g.drawImage(sq, Math.round(100 - sq.width), 22, sq.width * 2, sq.height * 2);
        g.font = '700 6px Lexend, sans-serif'; g.fillText(t('jobs.squirrels.short'), 100, 46);
        if (k < 2.75) { g.fillStyle = pressed(h) === null && h.down ? '#fff' : '#b8362f'; g.fillRect(70, 54, 60, 13); g.fillStyle = '#fff'; g.font = '700 6px Lexend, sans-serif'; g.fillText(t('takeJob'), 100, 60.5); }
        else { g.save(); g.translate(100, 60); g.rotate(-.1); g.strokeStyle = '#b8362f'; g.lineWidth = 1.5; g.strokeRect(-28, -6, 56, 12); g.fillStyle = '#b8362f'; g.font = '700 6px Lexend, sans-serif'; g.fillText(t('onJob'), 0, .5); g.restore(); }
      } },
    // tap Bark: the digging squirrel runs off
    bark: { loop: 5.5, way: [[0, 120, 116], [.8, B[0], B[1]], [1, B[0], B[1], 1], [1.3, B[0], B[1]], [2.2, 120, 116], [5.5, 120, 116]],
      draw(g, k, now, h) {
        ranch(g, YARD, () => {
          g.drawImage(spr(HOLE, { outline: false }), 82, 41);
          const run = k > 1.4, sx = run ? 88 + (k - 1.4) * 60 : 88, hop = run ? Math.abs(Math.sin(k * 14)) * 3 : 0;
          const top = stand(g, run ? SQUIRREL.a : Math.floor(k * 6.6) % 2 ? SQUIRREL.dig : SQUIRREL.a, sx, 42, { lift: hop, shadow: false });
          if (k > 1.05 && k < 1.9) emote(g, '!', sx, top);
          const pt = stand(g, PEPPER.a, 50, 46);
          if (k > 1 && k < 1.5) { emote(g, 'dots', 50, pt); barkRing(g, 62, 37, (k - 1) / .5); }
        });
        pad(g, { press: pressed(h) });
      } },
    // tap Fill by the hole: it's filled in
    fill: { loop: 5, way: [[0, 150, 116], [.8, A[0], A[1]], [1, A[0], A[1], 1], [1.3, A[0], A[1]], [2.2, 150, 116], [5, 150, 116]],
      draw(g, k, now, h) {
        const done = k > 1;
        ranch(g, YARD, () => { if (!done) g.drawImage(spr(HOLE, { outline: false }), 64, 42); stand(g, PEPPER.a, 56, 46); if (done && k < 1.8) puffs(g, 69, 44, (k - 1) / .8); });
        pad(g, { a: done ? '' : t('actFill'), press: pressed(h) });
      } },
    // a tumbleweed: the ! comes, hold Stay, it rolls on by
    stay: { loop: 6, way: [[0, 150, 116], [1, X[0], X[1]], [1.1, X[0], X[1], 1], [3.6, X[0], X[1], 1], [3.7, X[0], X[1]], [4.4, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const held = pressed(h) === 'x', wx = 150 - k * 45;
        ranch(g, YARD, () => {
          if (wx > -20) stand(g, TUMBLE, wx, 29 - Math.abs(Math.sin(k * 5)) * 3, { flip: Math.floor(k * 4) % 2 === 0, shadow: false });
          const top = stand(g, held ? PEPPER.sit : PEPPER.a, 52, 46);
          if (k > .7 && k < 1.6) emote(g, '!', 52, top);
          heart(g, 52, top, k, 3.8, 4.8);
        });
        pad(g, { press: pressed(h) });
      } },
    // the dinner bell: hold Stay while the cats go first, then go to her bowl
    dinner: { loop: 7, way: [[0, 150, 116], [.5, X[0], X[1]], [.6, X[0], X[1], 1], [3.2, X[0], X[1], 1], [3.3, X[0], X[1]], [3.8, 26, 94], [3.9, 26, 94, 1], [4.1, 36, 94, 1], [4.9, 36, 94, 1], [5, 26, 94], [5.6, 60, 116], [7, 150, 116]],
      draw(g, k, now, h) {
        const held = pressed(h) === 'x', push = h.down && h.x > 28 && h.x < 60 ? 1 : 0, q = (k - 4.1) / .8, px = lerp(52, 72, q), go = q > 0 && q < 1;
        ranch(g, PORCH, () => {
          for (const [x, full] of [[16, 1], [30, 1], [84, k < 5.2]]) g.drawImage(spr(full ? BOWL_FULL : BOWL), x - 4, 27);
          const cat = (set, from, x0, flip) => { const c = (k - from) / 1.4, x = lerp(x0, flip ? 30 : 16, c), eat = c >= 1; stand(g, eat ? set.low : Math.floor(k * 6) % 2 ? set.a : set.b, x, 34, { flip }); };
          cat(BISCUIT, .4, -10, false); cat(TATO, .9, 140, true);
          const top = stand(g, go ? walkF(k, true) : held ? PEPPER.sit : PEPPER.a, px, 46);
          heart(g, px, top, k, 5.1, 6.2);
        });
        pad(g, { push: [push, 0], press: pressed(h) });
      } },
    // hold Stay close by: Biscuit stalks low and pounces
    biscuit: { loop: 7, way: [[0, 150, 116], [.5, X[0], X[1]], [.6, X[0], X[1], 1], [5.2, X[0], X[1], 1], [5.3, X[0], X[1]], [5.9, 150, 116], [7, 150, 116]],
      draw(g, k, now, h) {
        const held = pressed(h) === 'x', got = k > 3.9;
        ranch(g, ROCKS, () => {
          if (!got) stand(g, LIZ, 88, 28, { shadow: false });
          const c = (k - .8) / 2.4, lift = k > 3.3 && k < 3.9 ? Math.sin((k - 3.3) / .6 * Math.PI) * 8 : 0, bx = k < 3.3 ? lerp(34, 70, c) : lerp(70, 86, (k - 3.3) / .6);
          stand(g, k > .8 && k < 3.3 ? BISCUIT.low : BISCUIT.a, bx, 32, { lift });
          if (got && k < 4.5) puffs(g, 88, 28, (k - 3.9) / .6);
          const top = stand(g, held ? PEPPER.sit : PEPPER.a, 28, 46);
          heart(g, 28, top, k, 4.4, 5.8);
        });
        pad(g, { press: pressed(h) });
      } },
    // the sneak: Stay held and the stick pushed, she creeps; then Pounce
    sneak: { loop: 7, way: [[0, 150, 116], [.4, X[0], X[1]], [.5, X[0], X[1], 1], [3, X[0], X[1], 1], [3.1, X[0], X[1]], [3.4, B[0], B[1]], [3.6, B[0], B[1], 1], [3.9, B[0], B[1]], [4.6, 150, 116], [7, 150, 116]],
      stick: [[0, 50, 118], [.5, 26, 94], [.6, 26, 94, 1], [.8, 33, 94, 1], [2.9, 33, 94, 1], [3, 26, 94], [3.6, 50, 118], [7, 50, 118]],
      draw(g, k, now, h) {
        const s = RDG.book.at(SCENES.sneak.stick, k), push = s.down && s.x > 28 ? .7 : 0, creep = (k - .8) / 2.1, close = creep >= 1;
        const leap = k > 3.6 && k < 4, caught = k >= 4, x = leap ? lerp(64, 82, (k - 3.6) / .4) : caught ? 82 : lerp(26, 64, creep);
        ranch(g, ROCKS, () => {
          if (!caught) stand(g, LIZ, 88, 28, { shadow: false });
          const f = leap ? PEPPER.run : creep > 0 && !close ? (Math.floor(k * 4) % 2 ? PEPPER.sit : PEPPER.a) : PEPPER.a;
          const top = stand(g, f, x, leap || caught ? 30 : 34 - (x - 26) * .1, { lift: leap ? Math.sin((k - 3.6) / .4 * Math.PI) * 6 : 0 });
          if (caught && k < 4.6) puffs(g, 92, 28, (k - 4) / .6);
          heart(g, x, top, k, 4.4, 5.8);
        });
        pad(g, { push: [push, 0], b: close && !caught ? t('actPounce') : t('bark'), press: pressed(h) });
        stickHand(g, SCENES.sneak.stick, k);
      } },
    // walk at the mice: they run from her, into Biscuit's long grass
    mice: { loop: 6.5, way: [[0, 40, 116], [.5, 26, 94], [.6, 26, 94, 1], [.9, 36, 94, 1], [3.4, 36, 94, 1], [3.45, 26, 94], [4.1, 60, 116], [6.5, 40, 116]],
      draw(g, k, now, h) {
        const push = h.down && h.x > 28 ? 1 : 0, q = (k - .9) / 2.5, x = lerp(14, 48, q);
        ranch(g, YARD, () => {
          const pop = k > 3.4 && k < 4 ? Math.sin((k - 3.4) / .6 * Math.PI) * 6 : 0, caught = k > 3.7;
          const bt = stand(g, caught ? BISCUIT.a : BISCUIT.low, 98, 36, { lift: pop });
          [0, 9].forEach((d, i) => { if (caught) return; const mx = Math.min(94, Math.max(46 + d, x + 28 + d)); stand(g, MOUSE, mx, 30 + i * 7, { shadow: false, lift: mx > 46 + d ? Math.abs(Math.sin(k * 16 + i)) * 2 : 0 }); });
          // the long grass, drawn over her as the game does
          for (let i = 0; i < 18; i++) { const gx = 84 + (i % 9) * 3 + (i < 9 ? 1 : 0), gy = i < 9 ? 34 : 38, hh = 8 + (i * 5) % 5; g.fillStyle = '#5e8a34'; g.fillRect(gx, gy - hh, 1, hh); g.fillStyle = '#86ad4a'; g.fillRect(gx + 1, gy - hh + 2, 1, hh - 2); }
          heart(g, 98, bt, k, 4, 5.4);
          stand(g, q > 0 && q < 1 ? walkF(k, true) : PEPPER.a, x, 40);
        });
        pad(g, { push: [push, 0] });
      } },
    // dusk: sit beside Izzy and hold Stay, and she wakes up
    izzy: { loop: 6, way: [[0, 150, 116], [.6, X[0], X[1]], [.7, X[0], X[1], 1], [3, X[0], X[1], 1], [3.1, X[0], X[1]], [3.7, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const held = pressed(h) === 'x', up = k > 2.4;
        ranch(g, PORCH, () => {
          const it = stand(g, up ? IZZY.a : IZZY.sleep, 74, 34, { flip: true });
          if (!up) g.drawImage(spr(EMOTE.z), 62, Math.round(it - 8 + Math.sin(k * 4) * 2));
          else if (k < 3.4) emote(g, '!', 74, it);
          else heart(g, 74, it, k, 3.4, 5);
          stand(g, held ? PEPPER.sit : PEPPER.a, 46, 36);
          g.fillStyle = 'rgba(255,110,40,.2)'; g.fillRect(0, 0, 144, 80); g.fillStyle = 'rgba(60,30,120,.22)'; g.fillRect(0, 0, 144, 80);
        });
        pad(g, { press: pressed(h) });
      } },
  };
  const ORDER = ['walk', 'board', 'bark', 'fill', 'stay', 'dinner', 'biscuit', 'sneak', 'mice', 'izzy'];
  const pages = () => ORDER.map(id => ({ ...STR.book.pages[id], ...SCENES[id] }));
  return { pages, SCENES, ORDER };
})();
