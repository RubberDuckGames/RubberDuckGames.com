'use strict';
// How to play, the picture book (RDG.book, the rule for every game since 6
// Dec): little moving scenes drawn with the game's own track, cars, people
// and stands, one short line each. Then the start: the controller, and
// Pick a file. Loaded last.

const BW = 160, BH = 96;
Object.assign(STR, {
  bookP: [
    ['Build', 'Put down a station. Drag the track round and back.'],
    ['Hills', 'Tap Hills. Draw the ups and downs.'],
    ['Test', 'Test it! Too slow for a hill? It gets stuck.'],
    ['Paths', 'Make a path from the gate to the station door.'],
    ['Open', 'Open the gates. People pay to ride.'],
    ['Food', 'People get hungry, thirsty, and need the restroom.'],
    ['Chaos', 'Things go wrong! Fix it, or make it silly.'],
    ['Rent', 'Pay rent. Beat Gloom Park. Ride it yourself!'],
  ],
});
// a small scene: grass, a path, and a coaster's track round a few tiles
function bGround(c, paths = []) {
  for (let y = 0; y < BH / T; y++) for (let x = 0; x < BW / T; x++) c.drawImage(grassTile((x * 7 + y * 13) % 6), x * T, y * T);
  for (const [x, y] of paths) c.drawImage(pathTile, x * T, y * T);
}
const BOOK_RIDE = { k: 'coaster', path: [[2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [7, 2], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3]].map(([x, y]) => ({ x, y, h: 0 })), loops: [], tested: true, id: -1 };
function bookRide(n, hills) {
  const r = { ...BOOK_RIDE, path: BOOK_RIDE.path.slice(0, n).map((p, i) => ({ ...p, h: hills ? [0, 0, 0, 8, 24, 40, 50, 40, 20, 6, 4, 14, 20, 10, 2, 0][i] : 0 })), _pts: null };
  return r;
}
function person(c, x, y, i, up) { c.drawImage(sprite(up ? PERSON_UP : PERSON, VCOL[i % VCOL.length]), Math.round(x - 3), Math.round(y - 10)); }

const BOOK = [
  { loop: 5, draw(c, k) { bGround(c); const n = clamp(3 + Math.floor(k * 3.4), 3, 16); drawBookRide(c, bookRide(n)); if (n < 16) { const p = BOOK_RIDE.path[n - 1]; c.fillStyle = '#fff'; c.fillRect(p.x * T + 6, p.y * T + 6, 4, 4); } } },
  { loop: 5, draw(c, k) {
    const r = bookRide(16, true), pts = pointsOf(r);
    const sky = c.createLinearGradient(0, 0, 0, 80); sky.addColorStop(0, '#7cc4f0'); sky.addColorStop(1, '#d4eef8'); c.fillStyle = sky; c.fillRect(0, 0, BW, BH);
    c.fillStyle = '#5d9c4a'; c.fillRect(0, 80, BW, 16);
    const upto = clamp(k / 4, 0, 1) * pts[pts.length - 1].u;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a.u > upto) break; c.strokeStyle = '#dfe5ea'; c.lineWidth = 2; c.beginPath(); c.moveTo(10 + a.u * 9, 80 - a.z * 1.1); c.lineTo(10 + b.u * 9, 80 - b.z * 1.1); c.stroke(); if (a.tile != null && a.z > 2) { c.fillStyle = '#6b4424'; c.fillRect(10 + a.u * 9, 81 - a.z * 1.1, 1, a.z * 1.1); } }
    const at2 = pts.find(p => p.u >= upto) || pts[pts.length - 1]; c.font = '14px sans-serif'; c.fillText('👆', 6 + upto * 9, 90 - at2.z * 1.1);
  } },
  { loop: 6, draw(c, k) {
    const ok = k < 3, r = bookRide(16, true); if (!ok) r.path[10].h = 70;
    r._pts = null; const pts = pointsOf(r);
    c.fillStyle = '#7cc4f0'; c.fillRect(0, 0, BW, BH); c.fillStyle = '#5d9c4a'; c.fillRect(0, 80, BW, 16);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; c.strokeStyle = '#dfe5ea'; c.lineWidth = 2; c.beginPath(); c.moveTo(10 + a.u * 9, 80 - a.z); c.lineTo(10 + b.u * 9, 80 - b.z); c.stroke(); }
    const kk = ok ? k : k - 3, u = ok ? kk / 3 * 16 : Math.min(kk / 1.5 * 9, 9 + Math.sin(kk * 6) * .3), p = pts.find(q => q.u >= u) || pts[pts.length - 1];
    c.drawImage(sprite(ok ? CAR : CAR, ok ? CARC : SICKC), Math.round(10 + u * 9 - 6), Math.round(80 - p.z - 8));
    if (!ok && kk > 1.4) c.drawImage(sprite(DIZZY, DZC), Math.round(10 + u * 9 - 3), Math.round(80 - p.z - 18));
    if (ok && kk > 2.6) RDG.text(c, 'OK!', 130, 10, '#2f7d4f', 2);
  } },
  { loop: 5, draw(c, k) { bGround(c, [[4, 4], [4, 5], [3, 4], [5, 4]]); drawBookRide(c, bookRide(16)); const y = 5 * T + 12 - clamp(k * 8, 0, 18); person(c, 4 * T + 8, y, 1); c.fillStyle = '#f2c14e'; c.fillRect(3 * T + 6, 4 * T + 1, 4, 3); } },
  { loop: 4, draw(c, k) { bGround(c, [[3, 4], [4, 4], [5, 4]]); const r = bookRide(16, true); drawBookRide(c, r); for (let i = 0; i < 4; i++) { person(c, 3 * T + 4 + i * 8, 4 * T + 12, i, k > 2 && i % 2); } if ((k * 2 | 0) % 2) RDG.text(c, '$3', 70 + (k * 10 % 20), 50 - k * 4, '#f2c14e', 1); } },
  { loop: 5, draw(c, k) { bGround(c, [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5]]); drawThing(c, { k: 'snack', x: 1, y: 3, id: -2 }, k * 1000); drawThing(c, { k: 'loo', x: 6, y: 3, id: -3 }, 0); const want = k < 2.5 ? 'snack' : 'loo', x = k < 2.5 ? 120 - k * 30 : 40 + (k - 2.5) * 28; person(c, x, 5 * T + 12, 3); c.fillStyle = '#fff'; c.fillRect(x - 4, 5 * T - 8, 9, 8); c.drawImage(sprite(...ICON[want]), x - 3, 5 * T - 7, 7, 6); } },
  { loop: 6, draw(c, k) { bGround(c); const tub = k > 3; c.drawImage(sprite(tub ? TUB : CAR, tub ? TUBC : CARC), 30, 40); if (tub) { c.drawImage(sprite(BUBBLE, BUBC), 36, 30 - (k * 8 % 10)); c.drawImage(sprite(BUBBLE, BUBC), 44, 26 - (k * 6 % 10)); RDG.text(c, 'HAHA', 70, 30, '#c8372d', 2); } c.drawImage(sprite(GOAT, GOATC), 100 + Math.sin(k * 3) * 6, 56); } },
  { loop: 5, draw(c, k) {
    bGround(c, [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5]]);
    c.fillStyle = '#fff8ec'; c.fillRect(14, 18, 32, 26); c.fillStyle = '#c8372d'; c.beginPath(); c.moveTo(10, 20); c.lineTo(30, 6); c.lineTo(50, 20); c.fill(); RDG.text(c, '$', 27, 26, '#c8372d', 2);
    for (let i = 0; i < 3; i++) RDG.text(c, '*', 90 + i * 12, 20, k > i ? '#f2c14e' : '#5d4a55', 2);
    c.fillStyle = '#8a8a94'; c.beginPath(); c.arc(120, 60, 9, 0, 7); c.arc(132, 58, 11, 0, 7); c.fill();
  } },
];
function drawBookRide(c, r) { const items = []; rideItemsOn(c, r, items); items.sort((a, b) => a.y - b.y).forEach(it => it.f()); }
// rideItems draws on game.js's world canvas; for the book the same pieces
// are laid on the book's own canvas
function rideItemsOn(c, r, items) {
  const pts = pointsOf(r); let s = 0;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], kind = a.stn && b.stn ? 'stn' : a.chain ? 'chain' : '';
    const s0 = s; s += Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
    items.push({ y: Math.max(a.y, b.y), f: () => { if (a.tile != null) posts(c, a.x, a.y, a.z * VS); trackPiece(c, a, b, topScreen, kind, s0); } });
  }
  const p0 = r.path[0], sx = p0.x * T, sy = p0.y * T;
  items.push({ y: sy + 15, f: () => { c.fillStyle = '#4a2c14'; c.fillRect(sx + 1, sy - 6, 2, 10); c.fillRect(sx + 3 * T - 3, sy - 6, 2, 10); for (let i = 0; i < 3 * T + 4; i++) { c.fillStyle = (i >> 2) % 2 ? '#fff' : '#c8372d'; c.fillRect(sx - 2 + i, sy - 11, 1, 5); } } });
}
let bookFrom = 'help';
const book = RDG.book({ w: BW, h: BH, pages: BOOK.map((p, i) => ({ ...p, title: STR.bookP[i][0], text: STR.bookP[i][1] })), labels: STR.book.labels, onClose: () => { if (bookFrom === 'title') titleCard(); else closeCard(); } });
function openBook(from) {
  if (mode === 'ride') return;
  bookFrom = from;
  openCard('<div id="book"></div>', '[data-book=next]', false, '[data-book=close]');
  book.show($('#book'), 0);
}
ACT.titleBook = () => openBook('title');
ACT.welcomeBook = () => openBook('welcome');

// ---------- the start ----------
// The controls standard (#68): A (Space) taps where the cursor is, B (x)
// puts the tool down or leaves Hills, Start is Menu, Select is How to play.
RDG.pad({ standard: true, l: 'q', r: 'e', zl: 'q', zr: 'e' });
$('#zoomIn').setAttribute('aria-label', t('zoomIn')); $('#zoomOut').setAttribute('aria-label', t('zoomOut'));
resize(); hud(); titleCard(); requestAnimationFrame(frame);
