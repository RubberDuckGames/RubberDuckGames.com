// Steam Line's map as it has always been drawn: seen from above, 16 pixels a
// square. Split out of game.js on 23 Dec (#67, the 3D) with nothing changed
// to look at, so the rules talk to one VIEW, whichever is up. This one is
// also what plays where 3D can't: an old browser, or opened from disk.
//
// A view has: draw(now, dt); resize(); changed(tile, or null for everything);
// pick(x, y, exact), what's under a point on the screen, in squares (and the
// train there, if the view can tell); grab(x, y), a drag from there, giving a
// function to call as the finger moves; slide(dx, dy) in map pixels; zoomTo;
// focus(x, y) in map pixels; keep(x, y), a square, in sight; seen(x, y);
// middle(), a square; ride(train); zooms, how far it zooms; show() and hide().
// The 3D's also has lens and backBy.
let ground = null, groundDirty = true;
// ---------- The screen ----------
let VW = 20, VH = 13, SCALE = 2;
const cam = { x: 0, y: 0 }, IN = { t: 0, r: 0, b: 0 };
function camClamp() {
  const fit = (v, lo, hi) => hi < lo ? (lo + hi) / 2 : clamp(v, lo, hi);
  cam.x = Math.round(fit(cam.x, 0, LW - VW * T + IN.r));
  cam.y = Math.round(fit(cam.y, -IN.t, LH - VH * T + IN.b));
}
function camOn(x, y) { cam.x = x - (VW * T - IN.r) / 2; cam.y = y - (VH * T + IN.t - IN.b) / 2; camClamp(); }
function camKeep(x, y) {
  const m = 2 * T, X = x * T, Y = y * T;
  if (X < cam.x + m) cam.x = X - m; if (X + T > cam.x + VW * T - IN.r - m) cam.x = X + T - VW * T + IN.r + m;
  if (Y < cam.y + IN.t + m) cam.y = Y - IN.t - m; if (Y + T > cam.y + VH * T - IN.b - m) cam.y = Y + T - VH * T + IN.b + m;
  camClamp();
}
const onScreen = (x, y) => x > cam.x - T && x < cam.x + VW * T + T && y > cam.y - T && y < cam.y + VH * T + T;
// about 14 tiles across the short side of the window, never under 2 screen
// pixels a game pixel, times the zoom (Zoo Doom's rule)
function resize2() {
  S.zoom = clamp(S.zoom || 1, ZOOM2.min, ZOOM2.max);   // the 3D zooms further both ways
  const w = innerWidth, h = innerHeight;
  SCALE = Math.max(1, Math.max(2, Math.min(w, h) / (14 * T)) * (S.zoom || 1));
  cv.width = Math.ceil(w / SCALE); cv.height = Math.ceil(h / SCALE);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  VW = cv.width / T; VH = cv.height / T; cx.imageSmoothingEnabled = false;
  insets();
}
function zoom2(z, sx, sy) {
  if (Math.abs(z - (S.zoom || 1)) < .001) return;
  const mx = cam.x + sx / SCALE, my = cam.y + sy / SCALE;
  S.zoom = z; resize2();
  cam.x = mx - sx / SCALE; cam.y = my - sy / SCALE; camClamp();
  zoomButtons();
}
function insets() {
  const bar = $('.bar').getBoundingClientRect(), pn = $('#panel');
  IN.t = bar.bottom / SCALE; IN.r = 0; IN.b = 0;
  if (!pn.hidden) {
    const r = pn.getBoundingClientRect();
    if (r.left > innerWidth / 3) IN.r = (innerWidth - r.left) / SCALE; else IN.b = (innerHeight - r.top) / SCALE;
  }
  camClamp();
}


// ---------- The ground ----------
function paintGround() {
  ground = ground || document.createElement('canvas'); ground.width = LW; ground.height = LH;
  const g = ground.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    paintCell(g, x * T, y * T, TER[i], maskAt(i), d => { const n = nb(i, d); return n < 0 ? null : TER[n]; });
  }
  // the pier, Tugboat's planks
  for (const [x, y] of DOCK) { const X = x * T, Y = y * T; g.fillStyle = '#b07a46'; g.fillRect(X, Y + 3, T, 10); g.fillStyle = '#8d5c30'; for (let i = 1; i < T; i += 4) g.fillRect(X + i, Y + 3, 1, 10); g.fillStyle = C.k; g.fillRect(X, Y + 3, T, 1); g.fillRect(X, Y + 12, T, 1); g.fillRect(X + 3, Y + 13, 2, 3); g.fillRect(X + 11, Y + 13, 2, 3); }
  if (typeof rivalRoads === 'function') rivalRoads(g);   // the rival's roads, under the track at a crossing
  for (const p of PLACES) drawPlace(g, p.art, p.x * T, p.y * T, G?.city?.level || 1);
  for (const p of PLACES) {   // the signs
    const s = signOf(p), w = RDG.textWidth(s), X = Math.round(p.x * T + p.w * 8 - w / 2);
    g.fillStyle = C.k; g.fillRect(X - 2, p.y * T - 8, w + 4, 8); RDG.text(g, s, X, p.y * T - 6, '#f6dfa6');
  }
  // land not bought yet is shaded, with a FOR SALE sign in the middle
  if (G && !free()) for (const k in LAND) {
    if (G.land.includes(k)) continue;
    const l = LAND[k], s = t('forSale'), w = RDG.textWidth(s, 2);
    g.fillStyle = 'rgba(30,26,16,.45)'; g.fillRect(l.x * T, l.y * T, l.w * T, l.h * T);
    const X = Math.round((l.x + l.w / 2) * T - w / 2), Y = Math.round((l.y + l.h / 2) * T - 7);
    g.fillStyle = C.k; g.fillRect(X - 5, Y - 5, w + 10, 20); g.fillStyle = canBuyLand(k) ? C.r : '#8a8478'; g.fillRect(X - 4, Y - 4, w + 8, 18);
    RDG.text(g, s, X, Y, '#fff', 2);
    g.fillStyle = C.N; g.fillRect(X + w / 2 - 1, Y + 14, 3, 8);
  }
  groundDirty = false;
}

// ---------- Trains and the rest ----------
function drawTrain(tr, now) {
  const vs = placeVehicles(tr);
  for (const v of vs) {
    if (tunnel(TER[v.tile]) || G.sheds.includes(v.tile)) continue;   // in a tunnel or a shed
    if (v.eng || v.tender) { v.back = tr.rev; v.broken = tr.broken; }
    drawVehicle(cx, v, tr.kind, now);
  }
  const e = vs.find(v => v.eng);
  if (e && !ENGINES[tr.kind].horse && !tunnel(TER[e.tile]) && tr.v > .1 && now - (tr.puff || 0) > 220 / Math.max(.6, tr.v)) {
    tr.puff = now; const a = e.ang + (tr.rev ? Math.PI : 0), fwd = Math.max(4.5, ENGINES[tr.kind].len / 2 - 6);
    L.puffs.push({ x: e.x + Math.cos(a) * fwd, y: e.y + Math.sin(a) * fwd, t: 0 });
  }
  if (tr.driven && e) { cx.strokeStyle = C.y; cx.lineWidth = 1; cx.strokeRect(Math.round(e.x) - 9.5, Math.round(e.y) - 9.5, 19, 19); }
  // broken: dark smoke and a red mark; worn: a spanner; no crew: a "?"
  if (e) {
    const bob = Math.round(Math.sin(now / 250));
    if (tr.broken) {
      if (now - (tr.puff || 0) > 300) { tr.puff = now; L.puffs.push({ x: e.x, y: e.y, t: 0, dark: true }); }
      cx.drawImage(spr('bang'), Math.round(e.x) - 2, Math.round(e.y) - 16 + bob);
      if (tr.crewFix) cx.drawImage(spr('worker'), Math.round(e.x) + 6, Math.round(e.y) - 4 + bob);
    } else if (tr.fixing) cx.drawImage(spr('crane'), Math.round(e.x) - 5, Math.round(e.y) - 18 + bob);
    else if (!crewed(tr)) RDG.text(cx, '?', e.x - 1, e.y - 15 + bob, C.y);
    else if (tr.wear >= TUNE.wornAt) cx.drawImage(spr('wrench'), Math.round(e.x) - 3, Math.round(e.y) - 15 + bob);
  }
}
function draw2(now, dt) {
  if (groundDirty) paintGround();
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#5d7f3a'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  cx.drawImage(ground, 0, 0);
  // ripples on the water, Tugboat's way
  cx.fillStyle = C.l;
  const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(W, Math.ceil((cam.x + VW * T) / T)), y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(H, Math.ceil((cam.y + VH * T) / T));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = idx(x, y); if ((TER[i] !== 's' && TER[i] !== 'w') || maskAt(i) || (x * 3 + y * 5) % 4) continue;
    const o = Math.floor(now / 500 + x + y) % 4; cx.fillRect(x * T + 4 + o, y * T + 8, 5, 1);
  }
  if (G) {
    // switches: a yellow mark on the way each one is set
    for (const k in G.track) {
      const i = +k, cs = conns(G.track[k]); if (cs.length !== 3) continue;
      const s = cs.includes(G.sw[i]) ? G.sw[i] : null, X = tx(i) * T, Y = ty(i) * T;
      cx.fillStyle = C.k; cx.fillRect(X + 6, Y + 6, 4, 4); cx.fillStyle = C.y; cx.fillRect(X + 7, Y + 7, 2, 2);
      if (s != null) { const [ex, ey] = EDGE[s]; cx.fillStyle = C.k; cx.fillRect(X + (ex + 8) / 2 - 2, Y + (ey + 8) / 2 - 2, 4, 4); cx.fillStyle = C.y; cx.fillRect(X + (ex + 8) / 2 - 1, Y + (ey + 8) / 2 - 1, 2, 2); }
    }
    // what each place has waiting, and a star on the places with an order
    for (const p of PLACES) {
      const X = p.x * T, Y = p.y * T;
      makesOf(p).forEach((k, j) => {
        const n = G.stock[skey(p, k)] || 0, s = spr(k), y = Y + p.h * T - 9 - j * 10;
        cx.fillStyle = 'rgba(29,26,22,.85)'; cx.fillRect(X, y, 22, 9);
        cx.drawImage(s, X + 1, y + 1 + Math.round((7 - Math.min(s.height, 8)) / 2), Math.min(s.width, 11), Math.min(s.height, 8));
        RDG.text(cx, String(n), X + 14, y + 2, n ? '#f6dfa6' : '#8a8478');
      });
      if (!free() && G.orders.some(o => o.p === p.id)) { const st = spr('star'); cx.drawImage(st, X + p.w * T - 6, Y - 13 + Math.round(Math.sin(now / 300) * 1.5)); }
    }
    if (G.pile) for (let k = 0; k < Math.min(4, G.pile); k++) { const s = spr(k % 2 ? 'logs' : 'coal'); cx.drawImage(s, DOCK[0][0] * T + 1 + k * 4, DOCK[0][1] * T + 2 - (k % 2) * 3); }
    for (const tr of G.trains) drawTrain(tr, now);
    if (typeof rivalDraw === 'function') rivalDraw(now);
    for (const i of G.sheds) drawShed(cx, tx(i) * T, ty(i) * T, maskAt(i));
    // rock slides and fallen trees, and the repair crew at work on one
    for (const b of G.blocks) {
      const X = tx(b.i) * T, Y = ty(b.i) * T, s = troubleSprite(b.kind);
      cx.drawImage(s, X + 8 - (s.width >> 1), Y + 8 - (s.height >> 1));
      if (b.crew) { const bob = Math.round(Math.sin(now / 200)); cx.drawImage(spr('worker'), X - 3, Y + 2 + bob); cx.drawImage(spr('worker'), X + 13, Y + 4 - bob); }
      else if (Math.floor(now / 400) % 2) { cx.strokeStyle = C.r; cx.lineWidth = 1; cx.strokeRect(X + .5, Y + .5, T - 1, T - 1); }
    }
  }
  // the ship and its tugboat
  const s = L.ship;
  if (s.state !== 'wait') {
    const img = spr('ship', { flip: true }), tug = spr('tug', { flip: s.state === 'out' });
    const bob = Math.round(Math.sin(now / 400)), X = Math.round(s.x * T), Y = SHIP_Y * T - 4 + bob;
    cx.drawImage(img, X, Y);
    if (s.state === 'dock' && s.load) RDG.text(cx, '+' + s.load, X + 4, Y - 7, '#fff');
    if (SHIP_SAILS) cx.drawImage(tug, s.state === 'out' ? X - tug.width - 2 : X + img.width + 1, Y + 2);
  }
  // steam, and coins floating up
  for (const p of L.puffs) { const r = 1.5 + p.t * 3; cx.fillStyle = p.dark ? `rgba(50,44,40,${Math.max(0, .8 - p.t)})` : `rgba(240,240,236,${Math.max(0, .85 - p.t)})`; cx.fillRect(Math.round(p.x - r + p.t * 3), Math.round(p.y - r - p.t * 4), Math.round(r * 2), Math.round(r * 2)); }
  for (const f of L.fx) { const w = RDG.textWidth(f.text); cx.fillStyle = C.k; cx.fillRect(Math.round(f.x - w / 2) - 1, Math.round(f.y - f.t * 10) - 1, w + 2, 7); RDG.text(cx, f.text, f.x - w / 2, f.y - f.t * 10, f.col); }
  drawCursor();
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawCursor() {
  if (screen === 'maker' && typeof makerCursor === 'function') { makerCursor(); return; }
  const at = cur.on ? cur : hover; if (!at || screen !== 'play' || driving) return;
  const ok = tool === 'track' ? buildable(idx(at.x, at.y)) : tool === 'up' ? !!maskAt(idx(at.x, at.y)) : true;
  cx.strokeStyle = cur.lay ? C.r : ok ? C.y : '#8a8478'; cx.lineWidth = cur.on ? 2 : 1;
  cx.strokeRect(at.x * T + 1, at.y * T + 1, T - 2, T - 2);
}


const VIEW2 = {
  kind: '2d', zooms: ZOOM2, draw: draw2, resize: resize2, insets,
  changed() { groundDirty = true; },
  pick(x, y) { const r = cv.getBoundingClientRect(); return { fx: (x - r.left) / r.width * VW + cam.x / T, fy: (y - r.top) / r.height * VH + cam.y / T }; },
  grab(sx, sy) { const x = cam.x, y = cam.y; return (a, b) => { const k = cv.width / cv.clientWidth; cam.x = x - (a - sx) * k; cam.y = y - (b - sy) * k; camClamp(); }; },
  slide(dx, dy) { cam.x += dx; cam.y += dy; camClamp(); },
  zoomTo: zoom2, focus: camOn, keep: camKeep, seen: onScreen,
  middle: () => ({ x: Math.floor(cam.x / T + (VW - IN.r / T) / 2), y: Math.floor(cam.y / T + VH / 2) }),
  ride(tr) { const e = placeVehicles(tr)[0]; camOn(e.x, e.y); },
};
let VIEW = VIEW2;
