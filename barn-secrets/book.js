// Barn Secrets: How to play, the picture book (RDG.book, 23 Dec, the How to
// play standard in shared/DESIGN-howto.md). Loaded after game.js and drawn
// with its helpers (R, bev, oval, text, the colours in C).
//
// It shows how to move and nothing else. Randi decided (26 Nov) the game
// stays hard, and the barn's spots are invisible until picked with a key,
// so a hand tapping the real washer or crate would say where to tap. So
// every page is a made-up corner of the barn that isn't in the game: a
// biscuit tin to look at and turn, a horseshoe to pick up and hang on a
// nail, a blank note to read. No answer, no hidden piece, no real place.
//
// Each page is the game's screen as a computer shows it: the 320 x 200
// picture on the left, drawn at its own pixels (half a page unit each, and
// the page is drawn twice size, so one to one), and the panel on the right
// with its pockets, Turn, Back and Crank Doc where the real ones are.

const BK = { w: 200, h: 120, px: 0, py: 10, pw: 160, ph: 100, panel: 163 };
const bkA = off(), bkB = off();

// ---------- The made-up things ----------
// A round biscuit tin, painted. Front: a flower on a cream band. Side: a
// paper label and the seam. sq squashes it while it turns.
function tin(cx, by, w, h, side, sq = 1) {
  const hw = Math.max(2, w * sq / 2), lid = Math.max(3, Math.round(h * .12));
  oval(cx, by + 2, hw + 4, lid, 'rgba(0,0,0,.35)');
  oval(cx, by, hw, lid, '#1d3d70');
  R(cx - hw, by - h, hw * 2, h, C.blue);
  R(cx - hw, by - h, 3, h, '#5a86cc'); R(cx + hw - 4, by - h, 4, h, '#1d3d70');
  R(cx - hw, by - h * .62, hw * 2, h * .32, C.cream); R(cx - hw, by - h * .62, hw * 2, 1, C.creamD);
  if (!side) {
    const fy = by - h * .46, r = Math.max(2, h * .1 * sq);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; disc(cx + Math.cos(a) * r * sq, fy + Math.sin(a) * r, Math.max(1, r * .7), C.red); }
    disc(cx, fy, Math.max(1, r * .6), C.yellow);
  } else {
    const lw = hw * 1.1, ly = by - h * .58;
    R(cx - lw / 2, ly, lw, h * .24, C.paper); R(cx - lw / 2, ly + h * .24 - 1, lw, 1, C.paperD);
    for (let i = 0; i < 3; i++) R(cx - lw / 2 + 4, ly + 4 + i * h * .06, lw * (.7 - i * .15), Math.max(1, h * .02), C.paperD);
    R(cx + hw * .55, by - h, 2, h, '#1d3d70');
  }
  oval(cx, by - h, hw, lid, '#3a6ab8'); ringO(cx, by - h, hw, lid, '#1d3d70'); oval(cx - hw * .3, by - h - lid * .3, hw * .3, Math.max(1, lid * .3), '#5a86cc');
}
// a horseshoe, open side up, in blocks of b
function shoe(cx, cy, r, b = 3) {
  for (let i = 0; i <= 32; i++) { const t = -.22 * Math.PI + i / 32 * 1.44 * Math.PI; R(cx + Math.cos(t) * r - b / 2 - 1, cy + Math.sin(t) * r - b / 2 - 1, b + 2, b + 2, C.ink); }
  for (let i = 0; i <= 32; i++) { const t = -.22 * Math.PI + i / 32 * 1.44 * Math.PI; R(cx + Math.cos(t) * r - b / 2, cy + Math.sin(t) * r - b / 2, b, b, C.steel); }
  for (let i = 2; i <= 22; i += 4) { const t = -.22 * Math.PI + i / 24 * 1.44 * Math.PI; R(cx + Math.cos(t) * r - b / 4, cy + Math.sin(t) * r - b / 4, Math.max(1, b / 2), Math.max(1, b / 2), C.ironD); }
}
function note(x, y, w, h) { R(x - 1, y - 1, w + 2, h + 2, C.paperD); R(x, y, w, h, '#fbf3dc'); for (let j = 3; j < h - 2; j += 3) R(x + 2, y + j, w - 4 - (j % 2) * 3, 1, C.ink); }

// the corner of the barn: a bench under the wall, the tin, a nail
const ROOM_AT = [132, 96, 56, 60];   // where the tin sits, for the zoom
function room(o = {}) {
  bgBench(150);
  disc(252, 52, 3, C.ink); disc(252, 52, 2, C.steel); px(251, 51, C.white);   // the nail
  if (o.hung) shoe(252, 70, 14, 4);
  if (o.shoe) shoe(72, 144, 14, 4);
  tin(160, 152, 52, 48, 0);
}
function closeUp(side, sq) { bgBench(170); tin(160, 172, 118, 112, side, sq); }

// Draws one scene at its own 320 x 200 into a buffer and puts it in the
// picture. With z, it zooms into ROOM_AT the way the game's frame() does.
function scene(g, fn, zoom) {
  const old = G;
  G = bkA.getContext('2d'); G.clearRect(0, 0, W, H); fn.call(null, 0);
  if (zoom) { G = bkB.getContext('2d'); G.clearRect(0, 0, W, H); zoom.child(); }
  G = old;
  g.imageSmoothingEnabled = false;
  if (!zoom) { g.drawImage(bkA, BK.px, BK.py, BK.pw, BK.ph); return; }
  const q = ease(zoom.q), [rx, ry, rw, rh] = ROOM_AT;
  const sw = W + (rw * 1.15 - W) * q, sh = sw * H / W, sx = (rx + rw / 2 - sw / 2) * q, sy = (ry + rh / 2 - sh / 2) * q;
  g.drawImage(bkA, sx, sy, sw, sh, BK.px, BK.py, BK.pw, BK.ph);
  g.globalAlpha = Math.max(0, Math.min(1, (q - .45) / .55)); g.drawImage(bkB, BK.px, BK.py, BK.pw, BK.ph); g.globalAlpha = 1;
}
// the scene drawn into the page by hand, in page units (for the pinch)
function frameBg(g) { g.fillStyle = '#140d08'; g.fillRect(0, 0, BK.w, BK.h); g.fillStyle = '#000'; g.fillRect(BK.px, BK.py - 1, BK.pw + 1, BK.ph + 2); }

// ---------- The panel ----------
// Doc's head as the game draws it before any piece is back: no lamp, the
// left gauge missing. flick: his needles swing as he wakes.
function docFace(x, y, on, flick) {
  oval(x + 15, y + 5, 5, 2, C.ironD); oval(x + 15, y + 5, 3, 1, '#120a05');
  bev(x, y + 6, 30, 22, C.red, C.redL, C.redD); dith(x + 2, y + 22, 26, 5, C.rustD, 3);
  disc(x + 8, y + 15, 6, C.ironD); disc(x + 8, y + 15, 5, '#120a05'); line(x + 5, y + 12, x + 10, y + 18, C.rustD);
  gauge(x + 22, y + 15, 5, flick ? Math.random() : on ? .3 : 0, on);
}
// half size, so a game pixel is one screen pixel on the page (Doc's face
// on his button is a third, or Crank Doc didn't fit beside it)
function half(g, x, y, fn, k = .5) { const old = G; G = g; g.save(); g.translate(x, y); g.scale(k, k); fn(); g.restore(); G = old; }
function btn(g, x, y, w, h, words, lit, cls) {
  const old = G; G = g;
  const bg = lit ? C.ink : cls === 'doc' ? '#e9c9b4' : '#f3e7cc', ink = lit ? '#f3e7cc' : C.ink;
  R(x + 1, y + 1, w, h, '#000'); R(x, y, w, h, bg); R(x, y, w, 1, cls === 'doc' ? C.red : '#a87a48'); R(x, y + h - 1, w, 1, cls === 'doc' ? C.red : '#a87a48'); R(x, y, 1, h, cls === 'doc' ? C.red : '#a87a48'); R(x + w - 1, y, 1, h, cls === 'doc' ? C.red : '#a87a48');
  const lines = [].concat(words), top = y + Math.round((h - lines.length * 6 + 1) / 2);
  lines.forEach((s, i) => {
    const arrowL = s.startsWith('<'), arrowR = s.endsWith('>'), t = s.replace(/[<>]/g, '').trim(), cx = cls === 'doc' ? x + 21 : x + w / 2;
    const tot = tw(t) + (arrowL || arrowR ? 5 : 0), x0 = cx - tot / 2;
    if (arrowL) tri(x0, top + i * 6 + 2, x0 + 3, top + i * 6, x0 + 3, top + i * 6 + 4, ink);
    text(t, x0 + (arrowL ? 5 : 0), top + i * 6, ink);
    if (arrowR) tri(x0 + tot, top + i * 6 + 2, x0 + tot - 3, top + i * 6, x0 + tot - 3, top + i * 6 + 4, ink);
  });
  G = old;
}
// slots: what's in each pocket ('shoe', 'note' or nothing); held: which one
// is held; turn, back: whether those buttons show (they hide where the game
// hides them); lit: the button the hand presses; give: Doc's button says
// Give to Doc while something is held; msg: lines of Doc's words
const POCKET = i => [BK.panel + 2 + i * 17, 31, 15, 20];
const TURN_L = [BK.panel + 2, 60, 33, 10], TURN_R = [BK.panel + 2, 71, 33, 10], BACK = [BK.panel + 2, 82, 33, 10], DOC = [BK.panel + 2, 94, 33, 22];
const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
function panel(g, p = {}, now = 0) {
  const old = G; G = g;
  const x = BK.panel;
  R(x, 1, 37, 118, '#f3e7cc'); R(x, 1, 37, 1, '#a87a48'); R(x, 118, 37, 1, '#a87a48'); R(x, 1, 1, 118, '#a87a48'); R(x + 36, 1, 1, 118, '#a87a48');
  if (p.msg) {
    half(g, x + 2, 3, () => { R(0, 0, 34, 38, '#3a2616'); docFace(2, 6, true, p.flick); });
    for (let i = 0; i < p.msg; i++) R(x + 21, 5 + i * 4, i === p.msg - 1 ? 10 : 13, 2, '#6b5640');
  }
  for (let i = 0; i < 2; i++) {
    const [sx, sy, sw, sh] = POCKET(i), it = (p.slots || [])[i], held = p.held === i && it;
    R(sx, sy, sw, sh, held ? C.gold || '#e8c45a' : '#e9d9b4');
    const edge = held ? C.ink : '#a87a48', t = held ? 2 : 1;
    R(sx, sy, sw, t, edge); R(sx, sy + sh - t, sw, t, edge); R(sx, sy, t, sh, edge); R(sx + sw - t, sy, t, sh, edge);
    if (it === 'shoe') half(g, sx + 7.5, sy + 9, () => shoe(0, 0, 9, 3));
    if (it === 'note') note(sx + 3, sy + 3, 9, 14);
  }
  G = old;
  if (p.turn) { btn(g, ...TURN_L, '< ' + STR.turn, p.lit === 'turnL'); btn(g, ...TURN_R, STR.turn + ' >', p.lit === 'turnR'); }
  if (p.back) btn(g, ...BACK, STR.back, p.lit === 'back');
  btn(g, ...DOC, p.give ? ['Give', 'to', 'Doc'] : STR.crankDoc.split(' '), p.lit === 'doc', 'doc');
  half(g, DOC[0] + 2, DOC[1] + 6, () => docFace(0, 0, !!p.msg, p.flick), 1 / 3);
}

// ---------- The pages ----------
const T = i => ({ title: STR.bookPages[i][0], text: STR.bookPages[i][1] });
const hit = (h, r) => h && h.down && h.x >= r[0] && h.x <= r[0] + r[2] && h.y >= r[1] && h.y <= r[1] + r[3];
const TIN = [81, 72];   // the tin, in page units
const NAIL = [127, 38], LOOSE = [37, 82];
const BOOK_PAGES = [
  { ...T(0), loop: 5, way: [[0, 96, 112], [.8, ...TIN, 1], [1, ...TIN], [1.6, 120, 114], [5, 96, 112]],
    draw(g, k, now, h) {
      frameBg(g);
      scene(g, () => room(), k >= 1 ? { q: Math.min(1, (k - 1) / .34), child: () => closeUp(0) } : null);
      panel(g, { back: k >= 1, turn: k >= 1.34 });
    } },
  { ...T(1), loop: 5, way: [[0, 150, 114], [.9, ...mid(BACK), 1], [1.1, ...mid(BACK)], [1.8, 140, 116], [5, 150, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      scene(g, () => room(), { q: k < 1.1 ? 1 : Math.max(0, 1 - (k - 1.1) / .34), child: () => closeUp(0) });
      panel(g, { back: k < 1.1, turn: k < 1.1, lit: hit(h, BACK) && 'back' });
    } },
  { ...T(2), loop: 6, way: [[0, 150, 114], [.9, ...mid(TURN_R), 1], [1.1, ...mid(TURN_R)], [1.8, 150, 112], [2.6, ...mid(TURN_R)], [3.2, ...mid(TURN_R), 1], [3.4, ...mid(TURN_R)], [4.1, 150, 114], [6, 150, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      // squashed for a moment as it turns, then the other side
      const flip = t => k >= t && k < t + .24 ? Math.abs(Math.cos((k - t) / .24 * Math.PI)) : 1;
      const side = (k >= 1.1 && k < 3.4) ? (k < 1.22 ? 0 : 1) : (k >= 3.4 && k < 3.52 ? 1 : 0);
      scene(g, () => closeUp(side, Math.max(.06, flip(1.1) * flip(3.4))));
      panel(g, { back: true, turn: true, lit: hit(h, TURN_R) && 'turnR' });
    } },
  { ...T(3), loop: 5, way: [[0, 80, 114], [.8, ...LOOSE, 1], [1, ...LOOSE], [1.6, 80, 114], [5, 80, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      scene(g, () => room({ shoe: k < 1 }));
      panel(g, { slots: [k >= 1.7 ? 'shoe' : null] });
      if (k >= 1 && k < 1.7) {   // it flies into the pocket
        const q = ease((k - 1) / .7), [px0, py0] = LOOSE, [px1, py1] = mid(POCKET(0));
        half(g, px0 + (px1 - px0) * q, py0 + (py1 - py0) * q - Math.sin(q * Math.PI) * 18, () => shoe(0, 0, 14 - 5 * q, 4 - q));
      }
    } },
  { ...T(4), loop: 7, way: [[0, 150, 114], [.8, ...mid(POCKET(0)), 1], [1, ...mid(POCKET(0))], [2.2, ...NAIL, 1], [2.4, ...NAIL], [3.1, 130, 114], [7, 150, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      const held = k >= 1 && k < 2.4, hung = k >= 2.4;
      scene(g, () => room({ hung }));
      panel(g, { slots: [hung ? null : 'shoe'], held: held ? 0 : -1, give: held });
    } },
  { ...T(5), loop: 6, way: [[0, 150, 114], [.8, ...mid(POCKET(0)), 1], [1, ...mid(POCKET(0))], [2, 140, 112], [3.6, 145, 98, 1], [3.8, 145, 98], [4.5, 150, 114], [6, 150, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      scene(g, () => room());
      panel(g, { slots: ['note'] });
      if (k >= 1 && k < 3.8) {   // the paper opens on a card, and Close puts it away
        g.fillStyle = 'rgba(10,6,3,.72)'; g.fillRect(0, 0, BK.w, BK.h);
        const old = G; G = g;
        R(32, 12, 138, 96, '#000'); R(30, 10, 138, 96, '#f3e7cc'); R(30, 10, 138, 2, C.ink); R(30, 104, 138, 2, C.ink); R(30, 10, 2, 96, C.ink); R(166, 10, 2, 96, C.ink);
        R(38, 17, 50, 4, C.ink);
        R(38, 26, 122, 56, '#fbf3dc');
        for (let j = 0; j < 6; j++) R(44, 32 + j * 8, 100 - (j * 17) % 40, 2, '#8a7a5a');
        G = old;
        btn(g, 128, 91, 34, 11, STR.close, hit(h, [128, 91, 34, 11]));
      }
    } },
  { ...T(6), loop: 8, way: [[0, 150, 114], [.8, ...mid(DOC), 1], [1, ...mid(DOC)], [1.6, 160, 116], [2.8, ...mid(DOC), 1], [3, ...mid(DOC)], [3.6, 160, 116], [4.8, ...mid(DOC), 1], [5, ...mid(DOC)], [5.6, 160, 116], [8, 150, 114]],
    draw(g, k, now, h) {
      frameBg(g);
      scene(g, () => room());
      // each crank, a longer hint: one line, two, then three
      const n = [1, 3, 5].filter(t => k >= t).length, since = k - [1, 3, 5][Math.max(0, n - 1)];
      panel(g, { msg: n, flick: n && since < .7, lit: hit(h, DOC) && 'doc' });
    } },
  { ...T(7), loop: 6,
    draw(g, k, now) {
      frameBg(g);
      // two fingers spread apart and the picture grows about them
      const q = k < 1 ? 0 : k < 2.4 ? ease((k - 1) / 1.4) : k < 4.6 ? 1 : k < 5.4 ? 1 - ease((k - 4.6) / .8) : 0;
      const z = 1 + q * 1.4, [cx, cy] = [81, 64];   // about the label
      g.save(); g.beginPath(); g.rect(BK.px, BK.py, BK.pw, BK.ph); g.clip();
      g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
      scene(g, () => closeUp(1));
      g.restore();
      panel(g, { back: true, turn: true });
      if (k > .3 && k < 5.4) {
        const d = 6 + q * 20;
        for (const s of [-1, 1]) {
          const fx = cx + s * d * .8, fy = cy + s * d * .6;
          g.fillStyle = '#e8c9a8'; g.strokeStyle = '#3d2a1c'; g.lineWidth = 1.2; g.beginPath(); g.arc(fx, fy, 3.5, 0, 7); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(fx, fy, 6, 0, 7); g.stroke();
        }
      }
    } },
  { ...T(8), loop: 7.5,
    draw(g, k) {
      // keys on the left, the controller's buttons in the middle, what they
      // do on the right; each row lights up in turn
      g.fillStyle = '#f3e7cc'; g.fillRect(0, 0, BK.w, BK.h);
      const old = G; G = g;
      const on = Math.floor(k / 1.5) % 5;
      const cap = (x, y, w, s, arrow) => {
        R(x + 1, y + 1, w, 11, '#000'); bev(x, y, w, 11, C.cream, C.white, C.creamD);
        if (arrow) { const cx = x + w / 2, cy = y + 5; if (arrow === 'l') tri(cx - 2, cy, cx + 2, cy - 3, cx + 2, cy + 3, C.ink); if (arrow === 'r') tri(cx + 2, cy, cx - 2, cy - 3, cx - 2, cy + 3, C.ink); if (arrow === 'u') tri(cx, cy - 2, cx - 3, cy + 2, cx + 3, cy + 2, C.ink); if (arrow === 'd') tri(cx, cy + 2, cx - 3, cy - 2, cx + 3, cy - 2, C.ink); }
        else textC(s, x + w / 2, y + 3, C.ink);
      };
      const ball = (cx, cy, s) => { disc(cx, cy + 1, 6, '#000'); disc(cx, cy, 6, C.ink); textC(s, cx + 1, cy - 2, C.white); };
      const rows = [
        () => { cap(14, 0, 11, '', 'l'); cap(27, 0, 11, '', 'u'); cap(40, 0, 11, '', 'd'); cap(53, 0, 11, '', 'r');
          R(96, 0, 4, 12, C.ink); R(92, 4, 12, 4, C.ink); },
        () => { cap(14, 0, 30, 'Enter'); cap(48, 0, 22, 'Space'); ball(98, 6, 'A'); },
        () => { cap(14, 0, 22, 'Esc'); ball(98, 6, 'B'); },
        () => { cap(14, 0, 11, 'Q'); cap(27, 0, 11, 'E'); R(86, 1, 11, 10, C.ink); textC('L', 92, 3, C.white); R(100, 1, 11, 10, C.ink); textC('R', 106, 3, C.white); },
        () => { cap(14, 0, 11, 'H'); ball(98, 6, 'Y'); },
      ];
      rows.forEach((fn, i) => {
        const y = 6 + i * 22;
        if (i === on) { R(4, y - 4, 192, 20, '#e8c45a'); R(4, y - 4, 192, 1, C.ink); R(4, y + 15, 192, 1, C.ink); }
        g.save(); g.translate(0, y); fn(); g.restore();
        text(STR.bookKeys[i], 130, y + 3, C.ink, 2);
      });
      G = old;
    } },
];

// ---------- Opening it ----------
// From the title screen it goes back there; from Menu, back to the barn.
const BOOK = RDG.book({
  w: BK.w, h: BK.h, scale: 2, pages: BOOK_PAGES,
  labels: { title: STR.howto, page: STR.bookPage, next: STR.bookNext, back: STR.bookBack, done: STR.bookDone, close: STR.close },
  onClose: () => bookFrom === 'title' ? titleScreen() : closeCard(),
});
let bookFrom = 'title';
function openBook(from) {
  bookFrom = from;
  card('<div id="book"></div>', false);   // not closable by the game's Escape: the book's own Escape closes it
  BOOK.show($('#book'), 0);
}
RDG.howto(() => openBook('help'));
