// The Flip Shop: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). The first book (28 Nov) was the
// game's own card of eight little scenes of what happens (the shopkeeper
// walking, a buyer at the register); it never showed what to press. Here each
// page is a small piece of the shop or town drawn with the game's own tiles,
// sprites and the player's own look (game.js, loaded first), the stick and
// the round Use button with its word where a phone has them, the cards with
// their real buttons, and a hand that presses them, then what happens.
//
// Drawn in 200 x 120 at twice the size. The places are at 1.5 times that, so
// a sprite pixel is 3 screen pixels, whole and sharp. The game's drawing
// helpers all draw on `cx`, so a scene swaps it for the book's canvas while
// it draws (`world`). The prices are an example of the rule, not the game's.
const FLIPBOOK = (() => {
  const SC = 1.5, STK = [26, 94], BTN = [138, 58];
  // where the pad's A button is (kit.js pad(): a 60 box, 10.5 units)
  const U = 60 / 10.5, A = [BTN[0] + 8 * U, BTN[1] + 5.5 * U];
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  const on = (k, a, b) => k >= a && k < b;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  // the first of a list of lines, so a page says the same thing every loop
  const one = k => { const v = k.split('.').reduce((o, p) => o[p], STR); return Array.isArray(v) ? v[0] : v; };
  const tt = (k, v = {}) => String(one(k)).replace(/\{(\w+)\}/g, (_, n) => v[n]);
  const FIND = {
    lantern: { uid: 0, kind: 'lantern', good: true }, camera: { uid: 0, kind: 'camera', good: true },
    robot: { uid: 0, kind: 'robot', good: true }, tincar: { uid: 0, kind: 'tincar', good: true },
  };
  const usePressed = h => !!(h && h.down && Math.hypot(h.x - A[0], h.y - A[1]) < 15);
  const inR = (h, r) => !!(h && h.down && h.x >= r[0] && h.x <= r[0] + r[2] && h.y >= r[1] && h.y <= r[1] + r[3]);
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];

  // ----- the places, in the game's own pixels -----
  function world(g, fn, ox = 0) {
    g.save(); g.scale(SC, SC); g.translate(-ox, 0);
    const keep = cx; cx = g; cx.imageSmoothingEnabled = false;
    try { fn(); } finally { cx = keep; g.restore(); }
  }
  function man(rows, col, x, y, walking, face, k) {
    const img = spr(walking && Math.floor(k * 8) % 2 ? rows.b : rows.a, col, face < 0);
    put(img, x - img.width / 2, y - img.height + 1);
  }
  const me = (x, y, walking, face, k) => man(meRows(), meCol(), x, y, walking, face, k);
  function room() {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) put(floorTile((i * 7 + j * 3) % 4), i * T, j * T);
    px(0, 0, 140, 14, '#e8d8b0'); for (let i = 0; i < 140; i += 8) px(i, 0, 2, 14, '#dcc89c');
    px(0, 14, 140, 4, '#6b4426'); px(0, 17, 140, 1, '#3a2616');
  }
  // the front wall with the door and the OPEN sign, as drawShop has them
  function frontWall(open) {
    px(0, 72, 140, 8, '#4e2f1a');
    px(14, 73, 30, 6, open ? '#2f7a4a' : '#7a2a22'); textC(open ? 'OPEN' : 'CLOSED', 29, 73.5, '#fff');
    px(60, 72, 28, 8, '#3a2616'); px(62, 73, 24, 7, open ? '#c8ecff' : '#86a8c0'); px(73, 73, 2, 7, '#3a2616');
  }
  function desk(x, y) {
    px(x, y, 44, 22, '#6b4426'); px(x, y, 44, 3, '#8a5a30'); px(x, y + 20, 44, 2, '#3a2616');
    px(x + 5, y + 3, 14, 10, '#2a2a2a'); px(x + 9, y + 6, 6, 5, '#5aa6e4'); px(x + 10, y + 7, 2, 2, '#d7f1ff');
    px(x + 11, y + 13, 2, 5, '#5e626c'); px(x + 7, y + 17, 10, 2, '#5e626c');
    px(x + 26, y + 5, 12, 9, '#f3ead8'); px(x + 28, y + 7, 8, 1, '#a88a60'); px(x + 28, y + 10, 6, 1, '#a88a60');
  }
  function table(x, y, w) { px(x + 1, y + 10, 3, 5, '#4e2f1a'); px(x + w - 4, y + 10, 3, 5, '#4e2f1a'); px(x, y, w, 12, '#8a5a30'); px(x, y, w, 2, '#c99460'); px(x, y + 10, w, 2, '#5e3a1c'); }
  function folding(x, y, w) { px(x + 2, y + 12, 2, 6, '#8a8a8a'); px(x + w - 4, y + 12, 2, 6, '#8a8a8a'); px(x, y, w, 14, '#f3ead8'); px(x, y, w, 2, '#ffffff'); px(x, y + 12, w, 2, '#b8b0a0'); }
  function register(x, y, cash) {
    px(x, y, 56, 16, '#6b4426'); px(x, y, 56, 3, '#8a5a30'); px(x, y + 14, 56, 2, '#3a2616');
    px(x + 34, y - 6, 18, 12, '#5e626c'); px(x + 36, y - 4, 14, 4, '#2a2a2a'); text(String(cash), x + 37, y - 4, '#7fff7f');
    jar(x + 8, y - 7, .4);
  }
  function jar(x, y, fill) { px(x, y, 10, 11, '#bfe4f4'); px(x, y, 10, 1, '#5e626c'); const h = Math.round(9 * fill); px(x + 1, y + 10 - h, 8, h, '#3b6ea8'); }
  function bubble(s, x, y) { const w = RDG.textWidth(s) + 6; px(x - w / 2, y, w, 10, '#ffffff'); px(x - w / 2, y + 9, w, 1, '#2a1a10'); text(s, x - w / 2 + 3, y + 3, '#2a1a10'); }
  function floatUp(s, x, y, c, q) { cx.globalAlpha = 1 - q; textC(s, x, y - q * 12, c); cx.globalAlpha = 1; }
  function yard() {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) put(grassTile((i * 5 + j * 3) % 4), i * T, j * T);
    px(0, 0, 140, 20, '#e8d8c0'); for (let y = 4; y < 20; y += 5) px(0, y, 140, 1, '#d0bca0'); px(0, 0, 140, 3, '#7a3e2a');
    px(14, 6, 24, 12, '#ffffff'); px(16, 8, 20, 8, '#86b8d8');
  }
  // a stretch of town: the shop, a tree, a yard sale and a house, the
  // sidewalk and the road (as drawTown paints them)
  function street(withSale = true) {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 18; i++) {
      const tile = j === 3 ? concTile((i + j) % 3) : j === 4 ? asphaltTile((i * 7 + j * 5) % 4) : grassTile((i * 5 + j * 3) % 4);
      put(tile, i * T, j * T);
    }
    px(0, 64, 288, 16, '#62626a'); for (let i = 0; i < 288; i += 24) px(i + 4, 72, 12, 2, '#e8d070');
    // the shop, its name over the door
    px(0, 0, 60, 48, '#6b4426'); px(0, 0, 60, 5, '#3a2616');
    px(6, 16, 20, 18, '#a8d8f0'); px(40, 16, 14, 18, '#a8d8f0'); px(28, 18, 12, 30, '#c8ecff');
    townSign(t('townSigns.home'), 30, 4, '#2f7a4a', '#ffffff');
    townTree(66, 20);
    drawHouse(96, 64, '#f0d8c0', '#7a3e2a');
    if (withSale) { px(150, 35, 2, 12, '#5e3a1c'); townSign(t('townSigns.sale'), 151, 30, '#ffd040', '#c84a3a'); }
    drawHouse(176, 60, '#d8e4f0', '#3b4a6a');
    townTree(244, 20);
  }
  function pile(x, y, hits) {
    if (hits <= 0) { px(x + 2, y + 10, 22, 5, '#86683e'); for (let k = 0; k < 4; k++) px(x + 4 + k * 5, y + 11, 3, 1, '#ae8e64'); return; }
    const top = (3 - hits) * 3;
    px(x + 2, y + 6 + top / 2, 22, 10 - top / 2, '#6a5a4a'); if (hits > 1) px(x + 6, y + 2 + top, 14, 6, '#6a5a4a'); if (hits > 2) px(x + 10, y, 6, 3, '#6a5a4a');
    for (let k = 0; k < 3 + hits * 2; k++) { const sd = (17 * 31 + k * 17) % 97; px(x + 3 + sd % 19, y + 2 + top + (sd * 7) % Math.max(4, 12 - top), 2 + sd % 3, 2, JUNK_C[(sd + k) % JUNK_C.length]); }
  }

  // ----- the cards and controls, in the page's own units -----
  const INK = '#2a1a10', PANEL = '#fff6e4', LINE_C = '#c98a4a', GO = '#2f7a4a', SOFT = '#5e4632';
  function font(g, size, pixel) { g.font = pixel ? `${size}px "Press Start 2P", monospace` : `600 ${size}px Lexend, sans-serif`; }
  function fit(g, s, w, size, pixel) { font(g, size, pixel); while (g.measureText(s).width > w && size > 2.5) { size -= .25; font(g, size, pixel); } }
  function dim(g) { g.fillStyle = 'rgba(20,12,6,.45)'; g.fillRect(0, 0, 200, 120); }
  function card(g, r, title) {
    dim(g);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(r[0] + 2, r[1] + 2, r[2], r[3]);
    g.fillStyle = PANEL; g.fillRect(r[0], r[1], r[2], r[3]); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(r[0], r[1], r[2], r[3]);
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; fit(g, title, r[2] - 12, 5.5, true); g.fillText(title, r[0] + 6, r[1] + 8);
  }
  function words(g, s, x, y, w, o = {}) {
    g.fillStyle = o.c || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; font(g, o.size || 5, o.pixel);
    const lines = []; let line = '';
    for (const word of s.split(' ')) { const tryL = line ? line + ' ' + word : word; if (g.measureText(tryL).width > w && line) { lines.push(line); line = word; } else line = tryL; }
    lines.push(line);
    lines.forEach((l, i) => g.fillText(l, x, y + i * (o.lh || 6.5)));
  }
  function button(g, r, s, o = {}) {
    const lit = o.lit, go = o.go && !o.off, dx = lit ? 1 : 0;
    if (!lit && !o.off) { g.fillStyle = 'rgba(20,12,6,.8)'; g.fillRect(r[0] + 1.5, r[1] + 1.5, r[2], r[3]); }
    g.fillStyle = go ? GO : PANEL; g.fillRect(r[0] + dx, r[1] + dx, r[2], r[3]);
    g.strokeStyle = lit ? '#ffffff' : go ? GO : LINE_C; g.lineWidth = 1.5;
    if (o.off) g.setLineDash([2, 1.5]);
    g.strokeRect(r[0] + dx, r[1] + dx, r[2], r[3]); g.setLineDash([]);
    g.fillStyle = go ? '#ffffff' : o.off ? SOFT : INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, s, r[2] - 4, 4, true); g.fillText(s, r[0] + r[2] / 2 + dx, r[1] + r[3] / 2 + .5 + dx);
  }
  // the find's picture on a card, twice its pixels
  function pic(g, f, x, y, n = 2) { const img = itemImg(f); g.drawImage(img, Math.round(x), Math.round(y), img.width * n, img.height * n); }
  function facts(g, x, y, list) {
    list.forEach(([dt, dd, c], i) => { font(g, 4.5); g.textAlign = 'left'; g.fillStyle = SOFT; g.fillText(dt, x, y + i * 8); g.fillStyle = c || INK; font(g, 5.5, true); g.fillText(dd, x + 34, y + i * 8); });
  }
  function pad(g, h, word) { RDG.book.pad(g, { stick: STK, btns: BTN, a: word, press: usePressed(h) ? 'a' : null }); }
  function pill(g, s, x, y, low) {
    font(g, 4, true); const w = g.measureText(s).width + 8;
    g.fillStyle = 'rgba(20,12,6,.8)'; g.fillRect(x + 1.5, y + 1.5, w, 10);
    g.fillStyle = PANEL; g.fillRect(x, y, w, 10); g.strokeStyle = low ? '#c84a3a' : LINE_C; g.lineWidth = 1; g.strokeRect(x, y, w, 10);
    g.fillStyle = low ? '#c84a3a' : INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x + 4, y + 5.5);
  }
  // the little map in the top right corner, as drawMini paints it: streets,
  // the places as blocks, a sale lit up, a dot for you
  function mini(g, q, now) {
    const x = 148, y = 4, w = 48, h = 28;
    g.fillStyle = '#241a10'; g.fillRect(x, y, w, h); g.fillStyle = '#3a5a2e'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = '#8a8478'; g.fillRect(x + 1, y + 7, w - 2, 4); g.fillRect(x + 1, y + 19, w - 2, 4); g.fillRect(x + 14, y + 11, 4, 8); g.fillRect(x + 32, y + 11, 4, 8);
    g.fillStyle = MINI_C.home; g.fillRect(x + 3, y + 3, 7, 3);
    g.fillStyle = MINI_C.main; g.fillRect(x + 37, y + 3, 7, 3);
    g.fillStyle = MINI_C.dumpG; g.fillRect(x + 37, y + 14, 8, 3);
    g.fillStyle = MINI_C.thrift; g.fillRect(x + 15, y + 24, 7, 3);
    // the sale blinks, as a place with something on does
    if (Math.floor(now / 300) % 2) { g.fillStyle = '#c84a3a'; g.fillRect(x + 19, y + 2, 9, 5); }
    g.fillStyle = MINI_C.saleA; g.fillRect(x + 20, y + 3, 7, 3);
    const mx = lerp(x + 7, x + 23, q), my = y + 8;
    g.fillStyle = '#ffffff'; g.fillRect(mx - 2.5, my - 2.5, 5, 5); g.fillStyle = '#1a1a1a'; g.fillRect(mx - 2, my - 2, 4, 4); g.fillStyle = meCol().W; g.fillRect(mx - 1, my - 1, 2, 2);
  }

  // where the cards' buttons sit (the hand goes to them)
  const DOOR = { card: [30, 14, 140, 50], cancel: [36, 48, 30, 11], open: [70, 48, 46, 11], town: [120, 48, 44, 11] };
  const LOOK = { card: [28, 8, 144, 64], leave: [34, 55, 32, 11], ask: [70, 55, 48, 11], buy: [122, 55, 44, 11] };
  const FIND_C = { card: [26, 6, 148, 70], back: [32, 59, 28, 11], mid: [64, 59, 54, 11], put: [122, 59, 46, 11], less: [104, 44, 20, 10], more: [148, 44, 20, 10] };
  const REG = { card: [26, 8, 148, 64], no: [32, 55, 34, 11], ask: [70, 55, 38, 11], sell: [112, 55, 56, 11] };
  const HG = { card: [24, 10, 152, 60], bar: [36, 38, 128, 12], stop: [80, 54, 40, 12] };
  const GAS = { card: [34, 16, 132, 46], no: [44, 46, 36, 11], fill: [86, 46, 70, 11] };
  const BENCH = { card: [20, 4, 160, 72], clean: [112, 36, 62, 11] };
  const RENT = { card: [34, 18, 132, 44], next: [110, 46, 50, 11] };
  const tap = (k, x, y) => [[k, x, y, 1], [k + .3, x, y]];
  const viaA = (k) => tap(k, A[0], A[1]);
  const at = (r) => mid(r);

  function doorCard(g, h, k0, k1, k, pick) {
    if (!on(k, k0, k1)) return;
    card(g, DOOR.card, t('doorTitle'));
    words(g, t('doorText', { n: 3 }), 36, 30, 128);
    button(g, DOOR.cancel, t('cancel'));
    button(g, DOOR.open, t('openShop'), { go: pick === 'open', lit: inR(h, DOOR.open) });
    button(g, DOOR.town, t('goTown'), { go: pick === 'town', lit: inR(h, DOOR.town) });
  }
  function findCard(g, h, o) {
    card(g, FIND_C.card, cap(t('kinds.camera')));
    pic(g, FIND.camera, 38, 24);
    facts(g, 84, 24, [[t('paid'), '$12'], [t('worth'), o.worth ? '$60' : '?', o.worth ? GO : INK]]);
    if (o.tag != null) {
      font(g, 4.5); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(t('tagLabel'), 76, 49.5);
      button(g, FIND_C.less, t('less'), { lit: inR(h, FIND_C.less) });
      g.fillStyle = '#ffffff'; g.fillRect(126, 44, 20, 10); g.strokeStyle = LINE_C; g.lineWidth = 1; g.strokeRect(126, 44, 20, 10);
      g.fillStyle = INK; font(g, 5, true); g.textAlign = 'center'; g.fillText(String(o.tag), 136, 49.5);
      button(g, FIND_C.more, t('more'), { lit: inR(h, FIND_C.more) });
    }
    button(g, FIND_C.back, t('back'));
    button(g, FIND_C.mid, o.worth ? t('quick', { n: 36 }) : t('snap'), { lit: inR(h, FIND_C.mid) });
    button(g, FIND_C.put, t('putOut'), { go: o.tag != null, off: o.tag == null, lit: inR(h, FIND_C.put) });
  }
  function lookCard(g, h, f, o) {
    card(g, LOOK.card, cap(t(`kinds.${f.kind}`)));
    pic(g, f, 40, 24);
    const rows = [[t('ask'), o.price, o.cut ? GO : INK]];
    if (o.tagLine) rows.push([t('tagLbl'), '']);
    facts(g, 86, 24, rows);
    if (o.was) { font(g, 4.5, true); g.fillStyle = SOFT; g.textAlign = 'left'; g.fillText(o.was, 140, 24); g.fillRect(139, 24, g.measureText(o.was).width + 2, .8); }
    if (o.tagLine) words(g, o.tagLine, 86, 38, 82, { size: 4.2, lh: 5.5 });
    else words(g, `“${o.says}”`, 86, 40, 82, { size: 4.5, c: SOFT });
    button(g, LOOK.leave, t('leave'));
    if (!o.fixed) button(g, LOOK.ask, t('askLess'), { off: o.cut, lit: inR(h, LOOK.ask) });
    button(g, LOOK.buy, t('buy', { n: o.n }), { go: true, lit: inR(h, LOOK.buy) });
  }

  const SCENES = {
    // push the stick: the shopkeeper walks to the desk, and Use says Desk
    walk: { loop: 5, way: [[0, 40, 116], [.5, 26, 94], [.6, 26, 94, 1], [.9, 16, 94, 1], [2.7, 16, 94, 1], [2.75, 26, 94], [3.4, 60, 116], [5, 40, 116]],
      draw(g, k, now, h) {
        const push = h.down && h.x < 24 ? -1 : 0, q = (k - .9) / 1.8, x = lerp(108, 62, q), there = q >= 1;
        world(g, () => { room(); desk(40, 22); table(96, 30, 30); drawItemAt(FIND.robot, 111, 28, now); me(x, 54, q > 0 && q < 1, -1, k); });
        RDG.book.pad(g, { stick: STK, btns: BTN, push: [push, 0], a: there ? t('actDesk') : t('use') });
      } },
    // at the door: Door, then Go into town, and out on the street
    out: { loop: 6, way: [[0, 150, 116], ...viaA(.6), [1.6, ...at(DOOR.town)], ...tap(1.9, ...at(DOOR.town)), [2.9, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        if (k < 2.3) { world(g, () => { room(); frontWall(false); table(20, 30, 30); drawItemAt(FIND.robot, 35, 28, now); me(74, 70, false, 1, k); }); pad(g, h, t('actDoor')); }
        else { world(g, () => { street(); me(34, 62, false, 1, k); }); g.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - (k - 2.3) * 3)})`; g.fillRect(0, 0, 200, 120); pad(g, h, t('use')); }
        doorCard(g, h, .9, 2.3, k, 'town');
      } },
    // walk along the street to the sale the little map lights up
    town: { loop: 6.5, way: [[0, 40, 116], [.5, 26, 94], [.6, 26, 94, 1], [.9, 36, 94, 1], [4.2, 36, 94, 1], [4.25, 26, 94], [4.9, 60, 116], [6.5, 40, 116]],
      draw(g, k, now, h) {
        const q = (k - .9) / 3.3, x = lerp(34, 141, q), cam = Math.max(0, Math.min(100, x - 60)), there = q >= 1;
        world(g, () => { street(); me(x, 62, q > 0 && q < 1, 1, k); }, cam);
        mini(g, q, now);
        RDG.book.pad(g, { stick: STK, btns: BTN, push: [h.down && h.x > 28 ? 1 : 0, 0], a: there ? t('actEnter') : t('use') });
      } },
    // a yard sale: Look at a find, then Buy
    buy: { loop: 6, way: [[0, 150, 116], ...viaA(.6), [1.5, ...at(LOOK.buy)], ...tap(1.9, ...at(LOOK.buy)), [2.8, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const got = k >= 2.2;
        world(g, () => {
          yard(); man(CUST, LOOKS[1], 116, 34, false, -1, k); folding(42, 28, 64);
          if (!got) { drawItemAt(FIND.lantern, 58, 30, now); drawTag(8, 58, 40); }
          drawItemAt(FIND.camera, 90, 31, now); drawTag(12, 90, 40);
          me(58, 66, false, 1, k);
          if (got && k < 3.6) floatUp('-$8', 58, 44, '#c84a3a', (k - 2.2) / 1.4);
        });
        pad(g, h, got ? t('use') : t('actLook'));
        if (on(k, .9, 2.2)) lookCard(g, h, FIND.lantern, { price: '$8', n: 8, says: tt('sellers.garage') });
      } },
    // Ask for less: the line sweeps, Stop! in the green, and the price drops
    haggle: { loop: 6, way: [[0, 150, 116], [1.4, ...at(HG.stop)], ...tap(2.4, ...at(HG.stop)), [3.3, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        world(g, () => { yard(); folding(42, 28, 64); drawItemAt(FIND.lantern, 58, 30, now); me(58, 66, false, 1, k); });
        if (k < 2.9) {
          card(g, HG.card, cap(t('kinds.lantern')));
          words(g, t('hgText'), 32, 26, 136, { size: 4.2, lh: 5.5 });
          const [bx, by, bw, bh] = HG.bar, m = k < 2.4 ? Math.max(bx + 2, Math.min(bx + bw - 2, 112 + 52 * Math.sin((k - 2.4) * 3.4))) : 112;
          g.fillStyle = '#e8c8b8'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#f6dc78'; g.fillRect(96, by, 32, bh);
          g.fillStyle = '#7fbf68'; g.fillRect(102, by, 20, bh); g.strokeStyle = LINE_C; g.lineWidth = 1; g.strokeRect(bx, by, bw, bh); g.strokeRect(102, by, 20, bh);
          g.fillStyle = '#1a120c'; font(g, 3.6); g.textAlign = 'center'; g.fillText(t('hgBig'), 112, by + bh / 2 + .5);
          g.fillRect(m - 1, by - 1.5, 2, bh + 3);
          button(g, HG.stop, t('hgStop'), { go: true, lit: inR(h, HG.stop) });
        } else lookCard(g, h, FIND.lantern, { price: '$6', was: '$8', cut: true, n: 6, says: tt('sellerYes', { n: 6 }) });
        pad(g, null, t('actLook'));
      } },
    // the thrift store: today's colour is cheaper; no Ask for less there
    thrift: { loop: 6, way: [[0, 150, 116], ...viaA(.8), [1.7, ...at(LOOK.buy)], ...tap(2.1, ...at(LOOK.buy)), [3, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const got = k >= 2.4, d = { color: 'yellow', pct: 50 };
        world(g, () => {
          for (let j = 1; j < 6; j++) for (let i = 0; i < 10; i++) put(floorTile((i * 7 + j * 3) % 4), i * T, j * T);
          px(0, 0, 140, 22, '#e8dcf0'); for (let i = 0; i < 140; i += 8) px(i, 0, 2, 22, '#dccce8'); px(0, 22, 140, 3, '#6b4426');
          const s = t('tagSign', { color: t(`tagColors.${d.color}`).toUpperCase(), pct: d.pct }), sw = RDG.textWidth(s) + 20;
          px(8, 5, sw, 13, '#fff6e4'); px(8, 17, sw, 1, '#a88a60'); px(12, 7, 10, 8, TAG_C[d.color]); text(s, 25, 9, '#c84a3a');
          px(40, 34, 64, 14, '#a8743c'); px(40, 34, 64, 2, '#c99460'); px(40, 46, 64, 2, '#7a4a24');
          if (!got) { drawItemAt(FIND.camera, 58, 36, now); drawTag(10, 58, 44, TAG_C.yellow); }
          drawItemAt(FIND.tincar, 88, 37, now); drawTag(15, 88, 44, TAG_C.blue);
          me(58, 70, false, 1, k);
          if (got && k < 3.8) floatUp('-$10', 58, 48, '#c84a3a', (k - 2.4) / 1.4);
        });
        pad(g, h, got ? t('use') : t('actLook'));
        if (on(k, 1.1, 2.4)) lookCard(g, h, FIND.camera, { price: '$10', n: 10, fixed: true, tagLine: t('tagSale', { color: t('tagColors.yellow'), pct: 50, was: 20 }) });
      } },
    // the gas pill runs low: Gas at the pump, Fill it up
    gas: { loop: 6, way: [[0, 150, 116], ...viaA(.6), [1.5, ...at(GAS.fill)], ...tap(1.9, ...at(GAS.fill)), [2.8, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const full = k >= 2.2;
        world(g, () => {
          for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) put(j === 3 ? concTile((i + j) % 3) : j === 4 ? asphaltTile((i * 7 + j * 5) % 4) : grassTile((i * 5 + j * 3) % 4), i * T, j * T);
          px(0, 64, 144, 16, '#62626a'); for (let i = 0; i < 144; i += 24) px(i + 4, 72, 12, 2, '#e8d070');
          // the gas station, and the food truck beside it
          px(14, 4, 76, 44, '#e8e0d0'); px(14, 4, 76, 8, '#c84a3a'); townSign(t('actGas').toUpperCase(), 52, 16, '#c84a3a', '#ffffff');
          px(40, 28, 8, 20, '#d85a4a'); px(41, 30, 6, 5, '#2a2a2a'); px(48, 32, 4, 2, '#3a3a42');
          px(96, 24, 36, 22, '#f08ab0'); px(100, 28, 16, 9, '#a8d8f0'); px(100, 44, 6, 5, '#1a1a1a'); px(122, 44, 6, 5, '#1a1a1a'); townSign(t('actFood').toUpperCase(), 114, 12, '#f08ab0', '#ffffff');
          put(spr(MY_CAR, C), 52, 50);
        });
        pill(g, full ? t('fuelPill.gas', { n: 100 }) : t('fuelPill.gas', { n: 15 }) + ' ' + t('fuelLow'), 4, 4, !full);
        pad(g, h, t('actGas'));
        if (on(k, .9, 2.2)) {
          card(g, GAS.card, t('gasTitle'));
          words(g, t('gasText', { n: 15, per: 4 }), 40, 32, 120, { size: 4.5 });
          button(g, GAS.no, t('notNow'));
          button(g, GAS.fill, t('gasFill', { n: 22 }), { go: true, lit: inR(h, GAS.fill) });
        }
      } },
    // at the desk: Snap a photo, and the worth shows
    snap: { loop: 5.5, way: [[0, 150, 116], [.6, ...at(FIND_C.mid)], ...tap(1, ...at(FIND_C.mid)), [1.9, 150, 116], [5.5, 150, 116]],
      draw(g, k, now, h) {
        world(g, () => { room(); desk(40, 22); me(62, 54, false, -1, k); });
        findCard(g, h, { worth: k >= 1.2 });
        if (on(k, 1.05, 1.35)) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, 0, 200, 120); }
      } },
    // the price tag: + $5 twice, then Put it out, and it's on the table
    tag: { loop: 6.5, way: [[0, 150, 116], [.6, ...at(FIND_C.more)], ...tap(.9, ...at(FIND_C.more)), ...tap(1.6, ...at(FIND_C.more)), [2.3, ...at(FIND_C.put)], ...tap(2.7, ...at(FIND_C.put)), [3.6, 150, 116], [6.5, 150, 116]],
      draw(g, k, now, h) {
        const out = k >= 3;
        world(g, () => {
          room(); desk(10, 22); table(80, 30, 40);
          me(out ? 100 : 32, 70, false, 1, k);
          if (out) { drawItemAt(FIND.camera, 100, 30, now); drawTag(60, 100, 43); }
        });
        if (!out) findCard(g, h, { worth: true, tag: k < 1 ? 50 : k < 1.7 ? 55 : 60 });
      } },
    // Door, then Open the shop: OPEN, and a buyer walks in
    open: { loop: 6.5, way: [[0, 150, 116], ...viaA(.6), [1.5, ...at(DOOR.open)], ...tap(1.9, ...at(DOOR.open)), [2.8, 150, 116], [6.5, 150, 116]],
      draw(g, k, now, h) {
        const open = k >= 2.2, q = (k - 2.6) / 1.8;
        world(g, () => {
          room(); table(20, 30, 40); drawItemAt(FIND.camera, 40, 30, now); drawTag(60, 40, 44);
          frontWall(open);
          me(104, 62, false, -1, k);
          if (k > 2.6) man(CUST, LOOKS[2], lerp(74, 46, q), lerp(78, 60, q), q < 1, -1, k);
        });
        pad(g, h, t('actDoor'));
        doorCard(g, h, .9, 2.2, k, 'open');
      } },
    // a buyer waits with a $: Register, then Sell for their offer
    sell: { loop: 7, way: [[0, 150, 116], ...viaA(.6), [1.6, ...at(REG.sell)], ...tap(2.1, ...at(REG.sell)), [3, 150, 116], [7, 150, 116]],
      draw(g, k, now, h) {
        const sold = k >= 2.4, q = (k - 2.9) / 1.6;
        world(g, () => {
          room(); table(10, 30, 30);
          me(66, 34, false, 1, k);
          register(40, 38, sold ? 88 : 38);
          const cx0 = sold ? lerp(66, 20, q) : 66, cy0 = sold ? lerp(70, 80, q) : 70;
          man(CUST, LOOKS[2], cx0, cy0, sold && q < 1, sold ? -1 : 1, k);
          if (!sold) drawItemAt(FIND.camera, 73, 62, now);
          if (!sold && k < .9) bubble('$', 66, 42);
          if (sold && k < 3.6) bubble(tt('thanks'), cx0, 44);
          if (sold && k < 4) bubble('+$50', 90, 16);
        });
        pad(g, h, t('actRegister'));
        if (on(k, .9, 2.4)) {
          card(g, REG.card, t('regTitle'));
          pic(g, FIND.camera, 36, 24);
          font(g, 5); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(t('buyers.regular'), 82, 24);
          words(g, t('regOffer', { item: t('kinds.camera'), tag: 60, offer: 50 }), 82, 32, 86, { size: 4.5, lh: 6 });
          button(g, REG.no, t('noSale'));
          button(g, REG.ask, t('counter', { n: 55 }));
          button(g, REG.sell, t('sellFor', { n: 50 }), { go: true, lit: inR(h, REG.sell) });
        }
      } },
    // the sale splits: what you paid into the Rent Pool, the rest in your
    // pocket; on rent day the pool pays first
    rent: { loop: 7, way: [[0, 150, 116], [3, 150, 116], [3.6, ...at(RENT.next)], ...tap(4.3, ...at(RENT.next)), [5.2, 150, 116], [7, 150, 116]],
      draw(g, k, now, h) {
        const s = (k - 1) / 1.4;
        world(g, () => {
          room();
          if (k < 1) drawTag(50, 66, 24);
          px(22, 40, 20, 24, '#bfe4f4'); px(22, 40, 20, 2, '#5e626c'); const fill = k > 4.6 ? 0 : .25 + (k > 2.4 ? .25 : 0); px(24, 62 - Math.round(20 * fill), 16, Math.round(20 * fill), '#3b6ea8');
          textC(t('book.pool'), 32, 67, INK);
          px(94, 48, 22, 14, '#7a4a2a'); px(94, 48, 22, 3, '#9a6a3a'); px(100, 53, 10, 2, '#5e3a1c');
          textC(t('book.pocket'), 105, 67, INK);
          if (on(k, .8, 2.4)) { textC('$12', lerp(60, 32, s), lerp(36, 46, s), INK); textC('$38', lerp(72, 105, s), lerp(36, 52, s), GO); }
        });
        if (on(k, 3, 5.2)) {
          card(g, RENT.card, t('rentTitle'));
          words(g, t('rentPaid', { rent: 300, fromPool: 300, more: '' }), 40, 34, 120, { size: 4.8 });
          button(g, RENT.next, t('nextDay'), { go: true, lit: inR(h, RENT.next) });
        }
      } },
    // the dump: Sweep a pile three times, and a find turns up
    dump: { loop: 6, way: [[0, 150, 116], ...viaA(.7), ...viaA(1.4), ...viaA(2.1), [3, 150, 116], [6, 150, 116]],
      draw(g, k, now, h) {
        const hits = k < .7 ? 3 : k < 1.4 ? 2 : k < 2.1 ? 1 : 0, found = k >= 2.2;
        world(g, () => {
          for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) put(dirtTile((i * 7 + j * 5) % 4), i * T, j * T);
          px(0, 0, 140, 16, '#a8b0b8'); for (let i = 0; i < 140; i += 4) for (let j = (i / 4) % 2 ? 2 : 0; j < 16; j += 4) px(i, j, 1, 1, '#7a828a'); px(0, 14, 140, 2, '#5a6068');
          pile(14, 26, 3); pile(100, 24, 2);
          pile(56, 34, hits);
          if (found) { const b = Math.max(0, Math.sin(Math.min(1, (k - 2.2) / .5) * Math.PI)) * 6; drawItemAt(FIND.tincar, 69, 38 - b, now); if (k < 3.4) textC('!', 69, 24, GO); }
          me(86, 58, false, -1, k);
        });
        pad(g, h, found ? t('use') : t('actSweep'));
      } },
    // the workbench: Bench, then Clean, and the find sits on the bench
    bench: { loop: 7, way: [[0, 150, 116], ...viaA(.6), [1.5, ...at(BENCH.clean)], ...tap(1.9, ...at(BENCH.clean)), [2.8, 150, 116], [7, 150, 116]],
      draw(g, k, now, h) {
        const on2 = k >= 2.2, shut = k >= 3.6;
        world(g, () => {
          room();
          const bx = 70, by = 30;
          px(bx, by + 2, 38, 14, '#8a5a30'); px(bx, by + 2, 38, 2, '#c99460'); px(bx + 2, by + 16, 3, 4, '#4e2f1a'); px(bx + 33, by + 16, 3, 4, '#4e2f1a');
          px(bx + 4, by - 3, 8, 6, '#5e626c'); px(bx + 6, by - 5, 4, 2, '#80848e'); px(bx + 26, by, 6, 2, '#c84a3a');
          if (on2) { drawItemAt(FIND.camera, bx + 18, by - 2, now); if (shut && Math.floor(now / 250) % 2) { px(bx + 12, by - 10, 2, 2, '#ffffff'); px(bx + 25, by - 6, 2, 2, '#ffffff'); } }
          me(89, 62, false, -1, k);
        });
        pad(g, h, t('actBench'));
        if (on(k, .9, 3.6)) {
          card(g, BENCH.card, t('benchTitle'));
          font(g, 5, true); g.fillStyle = INK; g.textAlign = 'left';
          g.fillText(on2 ? t('benchOn') : t('benchFrom'), 28, 24);
          pic(g, FIND.camera, 28, 31, 1.5);
          font(g, 4.8); g.fillText(cap(t('kinds.camera')), 56, 36);
          font(g, 4.2); g.fillStyle = SOFT;
          g.fillText(on2 ? t('benchCleaning', { h: t('oneHour') }) : `${STR.cond[1]} · ${t('worth')} $30`, 56, 43);
          if (!on2) button(g, BENCH.clean, t('benchClean', { d: t('oneHour'), n: 6 }), { lit: inR(h, BENCH.clean) });
          button(g, [140, 60, 30, 11], t('done'), { go: true });
        }
      } },
    // Quick sell at the desk: the dealer pays part of its worth, right now
    quick: { loop: 5.5, way: [[0, 150, 116], [.6, ...at(FIND_C.mid)], ...tap(1, ...at(FIND_C.mid)), [1.9, 150, 116], [5.5, 150, 116]],
      draw(g, k, now, h) {
        const sold = k >= 1.3;
        world(g, () => { room(); desk(40, 22); me(62, 54, false, -1, k); if (sold && k < 3.4) bubble('+$36', 62, 30); });
        if (!sold) {
          findCard(g, h, { worth: true });
          words(g, t('quickNote'), 80, 44, 84, { size: 4, lh: 5, c: SOFT });
        }
      } },
  };
  const ORDER = ['walk', 'out', 'town', 'buy', 'haggle', 'thrift', 'gas', 'snap', 'tag', 'open', 'sell', 'rent', 'dump', 'bench', 'quick'];
  const pages = () => ORDER.map(id => ({ ...STR.book.pages[id], ...SCENES[id] }));
  return { pages, SCENES, ORDER };
})();
