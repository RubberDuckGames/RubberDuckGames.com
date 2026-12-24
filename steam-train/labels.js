// The flat words and marks over Steam Line's 3D (23 Dec, #67): place names,
// what's waiting, stars, coins, signs. They're the flat map's own pictures at
// a steady size, drawn on the canvas that takes the taps, so they stay sharp
// and never turn away. spot(x, y, up) is where a point of the map is on this
// canvas; see has the ground's height, the trains' places and the distance.
function drawLabels(now, spot, see) {
  if (!G) return;
  const taken = [], free4 = (x, y, w, h) => { if (x + w < 0 || y + h < 0 || x > see.w || y > see.h) return false; for (const b of taken) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return false; taken.push([x, y, w, h]); return true; };
  const plate = (s, x, y, col = '#f6dfa6', back = C.k) => { const w = RDG.textWidth(s); cx.fillStyle = back; cx.fillRect(x - 2, y - 2, w + 4, 9); RDG.text(cx, s, x, y, col); return w; };
  const X0 = Math.max(0, Math.floor(see.at.x - 24)), X1 = Math.min(W, Math.ceil(see.at.x + 24)), Y0 = Math.max(0, Math.floor(see.at.y - 20)), Y1 = Math.min(H, Math.ceil(see.at.y + 20));

  // with a tool that works on squares, the squares themselves, and the line as laid
  if (!driving && screen === 'play' && ['track', 'up', 'shed', 'place'].includes(tool) && see.dist && see.dist < 420) {
    const P = (x, y) => spot(x, y, see.high(x, y) + .15); cx.strokeStyle = 'rgba(255,255,255,.28)'; cx.lineWidth = 1; cx.beginPath();
    const go = (a, b) => { if (a && b) { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); } }, row = []; for (let y = Y0; y <= Y1; y++) { row[y] = []; for (let x = X0; x <= X1; x++) row[y][x] = P(x, y); }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { if (x < X1) go(row[y][x], row[y][x + 1]); if (y < Y1) go(row[y][x], row[y + 1][x]); } cx.stroke();
    if (tool !== 'place') { cx.strokeStyle = 'rgba(242,194,48,.85)'; cx.lineWidth = 2; cx.beginPath(); for (const k in G.track) { const i = +k, x = tx(i), y = ty(i); if (x < X0 || x >= X1 || y < Y0 || y >= Y1) continue; const c = spot(x + .5, y + .5, .3); for (const d of conns(G.track[k])) go(c, spot(x + .5 + DX[d] * .5, y + .5 + DY[d] * .5, .3)); } cx.stroke(); }
  }
  // the square under the mouse or the keys
  const at = cur.on ? cur : hover;
  if (at && screen === 'play' && !driving && (cur.on || tool !== 'look')) {
    const ok = tool === 'track' ? buildable(idx(at.x, at.y)) : tool === 'up' ? !!maskAt(idx(at.x, at.y)) : true, q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => spot(at.x + a, at.y + b, see.high(at.x + a, at.y + b) + .2));
    if (q.every(Boolean)) { cx.strokeStyle = cur.lay ? C.r : ok ? C.y : '#8a8478'; cx.lineWidth = 2; cx.beginPath(); q.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); cx.stroke(); }
  }

  // land for sale
  if (!free() && see.dist) for (const k in LAND) { if (G.land.includes(k)) continue; const l = LAND[k], p = spot(l.x + l.w / 2, l.y + l.h / 2, 6), s = t('forSale'), w = RDG.textWidth(s, 2); if (!p || !free4(p[0] - w / 2 - 5, p[1] - 9, w + 10, 20)) continue; const x = Math.round(p[0] - w / 2), y = Math.round(p[1]) - 5; cx.fillStyle = C.k; cx.fillRect(x - 5, y - 5, w + 10, 20); cx.fillStyle = canBuyLand(k) ? C.r : '#6e695f'; cx.fillRect(x - 4, y - 4, w + 8, 18); RDG.text(cx, s, x, y, '#fff', 2); }

  // the places, nearest first: name, star, flag, and what's waiting
  const list = PLACES.map(p => ({ p, s: spot(p.x + p.w / 2, p.y + p.h * .75, p.h * 7.2 + 1.5) })).filter(o => o.s).sort((a, b) => b.s[1] - a.s[1]);
  for (const { p, s } of list) {
    const name = signOf(p), w = RDG.textWidth(name), x = Math.round(s[0] - w / 2), y = Math.round(s[1]) - 6, made = makesOf(p), h = 9 + made.length * 10;
    if (!free4(x - 8, y - 3, w + 18, 10)) continue; plate(name, x, y);
    if (!free() && G.orders.some(o => o.p === p.id)) cx.drawImage(spr('star'), x + w + 4, y - 3 + Math.round(Math.sin(now / 300) * 1.5));
    const lead = typeof raceLead === 'function' && raceLead(p.id); if (lead) { cx.fillStyle = C.k; cx.fillRect(x - 9, y - 3, 1, 11); cx.fillStyle = lead === 'me' ? C.b : C.r; cx.fillRect(x - 8, y - 3, 6, 4); }
    made.forEach((k, j) => { const n = G.stock[skey(p, k)] || 0, im = spr(k), a = Math.round(s[0]) - 11, b = y + 9 + j * 10; cx.fillStyle = 'rgba(29,26,22,.85)'; cx.fillRect(a, b, 22, 9); cx.drawImage(im, a + 1, b + 1 + Math.round((7 - Math.min(im.height, 8)) / 2), Math.min(im.width, 11), Math.min(im.height, 8)); RDG.text(cx, String(n), a + 14, b + 2, n ? '#f6dfa6' : '#8a8478'); }); void h;
  }

  // over the engines: broken, worn, nobody to drive it
  const bob = Math.round(Math.sin(now / 250));
  for (const tr of G.trains) {
    const b = see.body(tr), e = b && b.at.find(a => a.p.eng); if (!e || e.hid) continue; const s = spot(e.x / 7.2 + W / 2, e.z / 7.2 + H / 2, 6.5); if (!s) continue; const x = Math.round(s[0]), y = Math.round(s[1]) - 8 + bob;
    if (tr.broken) { cx.drawImage(spr('bang'), x - 2, y); if (tr.crewFix) cx.drawImage(spr('worker'), x + 6, y + 4); } else if (tr.fixing) cx.drawImage(spr('crane'), x - 5, y); else if (!crewed(tr)) plate('?', x - 1, y, C.y); else if (tr.wear >= TUNE.wornAt) cx.drawImage(spr('wrench'), x - 3, y);
  }
  for (const b of G.blocks) { const s = spot(tx(b.i) + .5, ty(b.i) + .5, 7); if (!s) continue; if (b.crew) cx.drawImage(spr('worker'), Math.round(s[0]) - 3, Math.round(s[1]) - 6 + bob); else if (Math.floor(now / 400) % 2) cx.drawImage(spr('bang'), Math.round(s[0]) - 2, Math.round(s[1]) - 8); }

  // the gunners' shots, and coins and words floating up
  if (typeof SHOTS !== 'undefined') for (let n = SHOTS.length - 1; n >= 0; n--) { const s = SHOTS[n]; if (now - s.at > 250) { SHOTS.splice(n, 1); continue; } const a = spot(s.x1 / T, s.y1 / T, 3), b = spot(s.x2 / T, s.y2 / T, 2); if (a && b) { cx.strokeStyle = C.y; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(...a); cx.lineTo(...b); cx.stroke(); } }
  for (const f of L.fx) { const s = spot(f.x / T, f.y / T, 4 + f.t * 5); if (s) plate(f.text, Math.round(s[0] - RDG.textWidth(f.text) / 2), Math.round(s[1]), f.col); }
}
