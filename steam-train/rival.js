// ---------- The rival ----------
// Round 5 (12 Dec), the oldest kid tester's idea: "an element of battle,
// with a rival who is making roads". Randi's picks: a race, not a fight. The
// Red Road Company builds roads to the same places your trains serve, and
// its trucks take the cargo waiting there and deliver it. Whoever has brought
// a place more lately leads it (a flag on its sign), and a place you lead
// pays a quarter more. The Deconstruction train (his) tears up the rival's
// roads beside any track it runs on; a broken road stops the trucks until the
// rival mends it. Lead every place the rival serves for a whole game day
// and it gives up. The rival plays everywhere, Free build too (Randi).
// Loaded after game.js; game.js calls rivalStep, rivalDraw, rivalRoads,
// rivalWreck, rivalServed, raceLead and raceLine when they're here.
// Every number is ours, in RIVAL.

Object.assign(STR, {
  rivalName: 'Red Road Company',
  rivalStarts: 'The Red Road Company is building a road to {p}! Their trucks will take your cargo.',
  rivalRoad: 'The Red Road Company finished a road from {a} to {b}.',
  wrecked: 'The Deconstruction train tore up the road!',
  mended: 'The Red Road Company mended its road.',
  knocked: 'The tank gunners knocked out a Red Road truck!',
  raceT: 'The race', raceLine: 'Yours: {me} · {rival}: {them}', raceNone: 'The Red Road Company hasn\'t started yet.',
  raceGone: 'You won the race! The Red Road Company gave up.',
  rivalWins: 'The Red Road Company gave up! Every town is yours. +{c} coins and a star.', rivalWinsFree: 'The Red Road Company gave up! Every town is yours.',
});
const RIVAL = {
  start: 90,          // seconds before it starts its first road
  every: 2.5,         // seconds to lay a tile of road
  pause: 60,          // seconds between one road and planning the next
  routes: 4,          // the most roads it runs
  truck: 1.5,         // tiles a second
  mend: 15,           // seconds before it mends a torn-up road
  fade: .996,         // a second: how fast the race forgets old deliveries
  quitAfter: 10,      // deliveries it has to have made before it can give up
  // round 7 (13 Dec), Randi: the Deconstruction train's tank gunners fire
  // at the rival's trucks
  gunReach: 3.5,      // tiles from any part of the train
  gunEvery: 1.5,      // seconds between shots
  knockOut: 10,       // seconds a truck stays knocked out
};
const R = () => G.rival;
const isRoad = i => !!R().roads[i];
const rname = () => t('rivalName');
// where a road can go: your land, not on a place, not on water, mountains
// or cliffs; across track only where it's straight, as a level crossing
function roadable(i) {
  if (i < 0 || OCC[i] || !owned(i) || !'.tbh'.includes(TER[i])) return false;
  const m = maskAt(i);
  return !m || ((m === 5 || m === 10) && !G.sheds.includes(i));
}
// the road tiles next to a place (its station tiles that a road can use)
// (not a track tile: a road only ever crosses track, it never runs along it)
const roadEnds = p => { const out = []; for (let i = 0; i < W * H; i++) if (ADJ[i] === p && roadable(i) && !maskAt(i)) out.push(i); return out; };
// Shortest way over roadable tiles from any start to any goal. A track tile
// can only be crossed straight over, at right angles to the track: the
// first try let a road run down the middle of the first line.
function roadPath(starts, goals) {
  const goal = new Set(goals), from = new Map(), dirIn = new Map(), q = [];
  for (const s of starts) { from.set(s, -1); q.push(s); }
  while (q.length) {
    const i = q.shift();
    if (goal.has(i)) { const path = []; for (let k = i; k !== -1; k = from.get(k)) path.unshift(k); return path; }
    for (let d = 0; d < 4; d++) {
      if (maskAt(i) && d !== dirIn.get(i)) continue;   // on a crossing: straight on
      const n = nb(i, d); if (n < 0 || from.has(n) || !roadable(n)) continue;
      const m = maskAt(n);
      if (m && !((m === 5 && d % 2 === 1) || (m === 10 && d % 2 === 0))) continue;   // across, not along
      from.set(n, i); dirIn.set(n, d); q.push(n);
    }
  }
  return null;
}
// the next road to build: a place that makes something and a place that
// wants it, not joined yet, nearest first
function planRoad() {
  const r = R(), have = p => owned(idx(p.x, p.y));
  const pairs = [];
  for (const a of PLACES) for (const k of makesOf(a)) for (const b of PLACES) {
    if (a === b || !b.wants.includes(k) || !have(a) || !have(b)) continue;
    if (r.routes.some(x => x.a === a.id && x.b === b.id && x.k === k)) continue;
    if ((r.accounts || {})[a.id] || (r.accounts || {})[b.id]) continue;   // won from it in the speed trials (trials.js)
    pairs.push({ a, b, k, d: dist(a, b) });
  }
  pairs.sort((x, y) => x.d - y.d);
  for (const pr of pairs.slice(0, 8)) {
    const path = roadPath(roadEnds(pr.a), roadEnds(pr.b));
    if (path && path.length < 40) return { a: pr.a.id, b: pr.b.id, k: pr.k, path, at: 0 };
  }
  return null;
}
function rivalStep(dt) {
  const r = R(); if (!r || r.gone) return;
  if (!r.started) { if ((r.next -= dt) > 0) return; r.started = true; r.next = 0; }
  // build: a tile of the road being laid every RIVAL.every seconds
  if (r.plan) {
    if ((r.next -= dt) <= 0) {
      r.next = RIVAL.every;
      const p = r.plan, i = p.path[p.at];
      if (i == null || !roadable(i) && !isRoad(i)) { r.plan = null; r.next = 5; }
      else {
        if (!isRoad(i)) { r.roads[i] = 1; groundDirty = true; }
        if (++p.at >= p.path.length) {
          const route = r.routes.find(x => x.a === p.a && x.b === p.b && x.k === p.k);
          if (route) { route.path = p.path; route.broken = false; for (const tk of r.trucks) if (r.routes[tk.route] === route) tk.pos = Math.min(tk.pos, p.path.length - 1); say(t('mended')); }
          else { r.routes.push({ a: p.a, b: p.b, k: p.k, path: p.path }); r.trucks.push({ route: r.routes.length - 1, pos: 0, dir: 1, load: null, wait: 1 }); say(t('rivalRoad', { a: placeName(PLACE[p.a]), b: placeName(PLACE[p.b]) }), truckPic(), 3600); }
          r.plan = null; r.next = RIVAL.pause;
        }
      }
    }
  } else if ((r.next -= dt) <= 0) {
    // mend a torn-up road first, or start a new one
    const torn = r.routes.find(x => x.broken);
    if (torn) {
      const path = roadPath(roadEnds(PLACE[torn.a]), roadEnds(PLACE[torn.b]));
      if (path) r.plan = { a: torn.a, b: torn.b, k: torn.k, path, at: 0 };
    } else if (r.routes.length < RIVAL.routes) {
      r.plan = planRoad();
      if (r.plan && !r.routes.length) say(t('rivalStarts', { p: placeName(PLACE[r.plan.b]) }), truckPic(), 4200);
    }
    r.next = r.plan ? RIVAL.every : RIVAL.pause;
  }
  for (const tk of r.trucks) stepTruck(tk, dt);
  rivalGuns(dt);
  // the race line under the orders, drawn again now and then
  if ((r.redraw = (r.redraw || 0) - dt) <= 0) { r.redraw = 2; renderOrders(); }
  // the race forgets old deliveries slowly; leading every place it serves
  // for a whole day makes the rival give up
  for (const id in r.serve) { const s = r.serve[id]; s.me *= Math.pow(RIVAL.fade, dt); s.rival *= Math.pow(RIVAL.fade, dt); }
  const served = Object.keys(r.serve).filter(id => r.serve[id].rival > .3 || r.serve[id].me > .3);
  if (r.routes.length >= 2 && r.score >= RIVAL.quitAfter && served.length && served.every(id => raceLead(id) === 'me')) {
    r.win += dt / TUNE.hour;
    if (r.win >= 24) rivalGivesUp();
  } else r.win = 0;
}
function stepTruck(tk, dt) {
  const r = R(), route = r.routes[tk.route]; if (!route) return;
  if (tk.out > 0) { tk.out -= dt; return; }   // knocked out by the tank gunners
  const path = route.path;
  if (tk.wait > 0) { tk.wait -= dt; return; }
  const next = tk.pos + tk.dir * RIVAL.truck * dt;
  // the tile it's about to drive onto: gone (torn up), or a train on the crossing
  const ahead = path[Math.round(Math.max(0, Math.min(path.length - 1, tk.pos + tk.dir * .6)))];
  if (!isRoad(ahead)) { tk.dir *= -1; tk.wait = 2; if (!route.broken) { route.broken = true; if (!r.plan) r.next = Math.max(r.next, RIVAL.mend); } return; }
  if (maskAt(ahead) && G.trains.some(tr => placeVehicles(tr).some(v => v.tile === ahead))) return;
  tk.pos = Math.max(0, Math.min(path.length - 1, next));
  // at an end: load at the place that makes it, unload at the one that wants it
  if (tk.dir > 0 && tk.pos >= path.length - 1) {
    const pl = PLACE[route.b];
    if (tk.load && pl) { r.score++; rivalServed(pl.id, 'rival'); if (pl.ship) G.pile++; if (pl.city) cityGot(); }
    tk.load = null; tk.dir = -1; tk.wait = 1.5;
  } else if (tk.dir < 0 && tk.pos <= 0) {
    const pl = PLACE[route.a], key = pl && skey(pl, route.k);
    if (pl && (G.stock[key] || 0) > 0) { G.stock[key]--; tk.load = route.k; tk.dir = 1; tk.wait = 1.5; }
    else tk.wait = 1;
  }
}
function rivalGivesUp() {
  const r = R(); r.gone = true; r.trucks = [];
  if (!free()) { G.coins += 150; G.stars++; hud(); say(t('rivalWins', { c: 150 }), truckPic(), 5000); }
  else say(t('rivalWinsFree'), truckPic(), 5000);
  SFX.star(); renderOrders(); save();
}
// where a truck is on the map, in pixels, and which way it faces
function truckAt(tk) {
  const route = R().routes[tk.route]; if (!route) return null;
  const p = route.path, a = Math.floor(tk.pos), b = Math.min(p.length - 1, a + 1), f = tk.pos - a;
  const dx = (tx(p[b]) - tx(p[a])) * tk.dir, dy = (ty(p[b]) - ty(p[a])) * tk.dir;
  return { x: (tx(p[a]) + (tx(p[b]) - tx(p[a])) * f) * T + 8, y: (ty(p[a]) + (ty(p[b]) - ty(p[a])) * f) * T + 8, ang: Math.atan2(dy || 0, dx || 1) };
}
// The Deconstruction train's tank gunners: every RIVAL.gunEvery seconds, a
// shot at the nearest Red Road truck in reach of any part of the train,
// which knocks it out for RIVAL.knockOut seconds
const SHOTS = [];
function rivalGuns(dt) {
  const r = R();
  for (const tr of G.trains) {
    if (!ENGINES[tr.kind].guns || tr.broken) continue;
    if ((tr.gunT = (tr.gunT || 0) - dt) > 0) continue;
    const vs = placeVehicles(tr).filter(v => !tunnel(TER[v.tile]));
    let best = null, bd = RIVAL.gunReach * T;
    for (const tk of r.trucks) {
      if (tk.out > 0) continue;
      const at = truckAt(tk); if (!at) continue;
      for (const v of vs) { const d = Math.hypot(v.x - at.x, v.y - at.y); if (d < bd) { bd = d; best = { tk, at, v }; } }
    }
    if (!best) continue;
    tr.gunT = RIVAL.gunEvery;
    best.tk.out = RIVAL.knockOut;
    SHOTS.push({ x1: best.v.x, y1: best.v.y, x2: best.at.x, y2: best.at.y, at: performance.now() });
    if (onScreen(best.at.x, best.at.y)) { tone(180, .12, 'sawtooth', 0, .05, 60); floater(best.at.x, best.at.y - 8, 'BANG', '#ffb0a0'); }
    const now = performance.now();
    if (now - (r.saidKnock || 0) > 8000) { r.saidKnock = now; say(t('knocked'), engPic('deco')); }
  }
}
// a delivery to a place, by you ('me') or the rival, counts in the race
function rivalServed(id, who) {
  const r = R(); if (!r) return;
  const s = r.serve[id] || (r.serve[id] = { me: 0, rival: 0 });
  s[who] += 1;
}
// who leads a place: 'me', 'rival', or null
function raceLead(id) {
  const s = R()?.serve[id]; if (!s) return null;
  if (s.me < .3 && s.rival < .3) return null;
  return s.me >= s.rival ? 'me' : 'rival';
}
function raceLine() {
  const r = R(); if (!r) return '';
  if (r.gone) return `<p class="race">${t('raceGone')}</p>`;
  if (!r.routes.length && !r.plan) return `<p class="race soft">${t('raceNone')}</p>`;
  let me = 0, them = 0;
  for (const id in r.serve) { const l = raceLead(id); if (l === 'me') me++; else if (l === 'rival') them++; }
  return `<p class="race"><b>${t('raceT')}:</b> ${esc(t('raceLine', { me, rival: rname(), them }))}</p>`;
}
// The Deconstruction train reaches the middle of a tile: the road on it
// and beside it comes up
function rivalWreck(i) {
  const r = R(); if (!r) return;
  let n = 0;
  for (const j of [i, nb(i, 0), nb(i, 1), nb(i, 2), nb(i, 3)]) if (j >= 0 && r.roads[j]) { delete r.roads[j]; n++; }
  if (!n) return;
  groundDirty = true;
  for (const route of r.routes) if (!route.broken && route.path.some(j => !r.roads[j])) { route.broken = true; if (!r.plan) r.next = Math.max(r.next, RIVAL.mend); }
  const now = performance.now();
  if (now - (r.saidWreck || 0) > 6000) { r.saidWreck = now; say(t('wrecked'), engPic('deco')); }
  SFX.up();
  floater(tx(i) * T + 8, ty(i) * T, 'CRUNCH', '#ffb0a0');
}

// ---------- Drawing ----------
// Roads are grey with a yellow line, joined to the road tiles beside them;
// at a level crossing the track is drawn again over the road.
function rivalRoads(g) {
  const r = G && G.rival; if (!r) return;
  for (const k in r.roads) {
    const i = +k, X = tx(i) * T, Y = ty(i) * T;
    const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
    f(3, 3, 10, 10, '#7a7468');
    for (let d = 0; d < 4; d++) {
      const n = nb(i, d); if (n < 0 || !r.roads[n]) continue;
      if (d === 0) f(3, 0, 10, 4, '#7a7468'); else if (d === 2) f(3, 12, 10, 4, '#7a7468'); else if (d === 1) f(12, 3, 4, 10, '#7a7468'); else f(0, 3, 4, 10, '#7a7468');
      if (d === 0) f(7.5, 0, 1, 6, C.y); else if (d === 2) f(7.5, 10, 1, 6, C.y); else if (d === 1) f(10, 7.5, 6, 1, C.y); else f(0, 7.5, 6, 1, C.y);
    }
    if (maskAt(i)) g.drawImage(trackTile(maskAt(i)), X, Y);
  }
}
// a red truck from above, along its road
function drawTruck(g, x, y, ang, load) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const f = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  f(-6.5, -4, 13, 8, C.k); f(-6, -3.5, 8, 7, '#e8e0d0'); f(2, -3.5, 4, 7, C.r); f(3, -2.5, 2, 5, C.l);
  if (load) { const col = { coal: C.k, logs: '#c08a50', grain: '#f2d06a', goods: C.F, stone: '#d8d4cc', fish: '#9ab0c0', people: C.b, mail: C.r }[load] || C.F; f(-5, -2.5, 6, 5, col); }
  g.restore();
}
function truckSprite() { const c = document.createElement('canvas'); c.width = 18; c.height = 12; drawTruck(c.getContext('2d'), 9, 6, 0, 'goods'); return c; }
const truckPic = () => pic('truck', truckSprite);
function rivalDraw(now) {
  const r = G && G.rival; if (!r || r.gone) return;
  for (const tk of r.trucks) {
    const at = truckAt(tk); if (!at) continue;
    drawTruck(cx, at.x, at.y, at.ang, tk.load);
    if (tk.out > 0) {   // knocked out: dark smoke and a black cross
      if (Math.random() < .15) L.puffs.push({ x: at.x, y: at.y, t: 0, dark: true });
      cx.fillStyle = C.k; cx.fillRect(Math.round(at.x) - 3, Math.round(at.y) - 1, 7, 2); cx.fillRect(Math.round(at.x) - 1, Math.round(at.y) - 3, 2, 7);
    }
  }
  // the gunners' shots, a yellow streak for a quarter of a second
  for (let n = SHOTS.length - 1; n >= 0; n--) {
    const s = SHOTS[n], age = now - s.at;
    if (age > 250) { SHOTS.splice(n, 1); continue; }
    cx.strokeStyle = C.y; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(s.x1, s.y1); cx.lineTo(s.x2, s.y2); cx.stroke();
  }
  // the road being built: a cone at its end
  if (r.plan && r.plan.at > 0) { const i = r.plan.path[r.plan.at - 1]; cx.fillStyle = C.k; cx.fillRect(tx(i) * T + 6, ty(i) * T + 4, 5, 7); cx.fillStyle = '#f08a24'; cx.fillRect(tx(i) * T + 7, ty(i) * T + 5, 3, 5); cx.fillStyle = '#fff'; cx.fillRect(tx(i) * T + 7, ty(i) * T + 7, 3, 1); }
  // who leads each place: a blue flag (yours) or a red one (the rival's)
  for (const pl of PLACES) {
    const l = raceLead(pl.id); if (!l) continue;
    const X = pl.x * T - 2, Y = pl.y * T - 14;
    cx.fillStyle = C.k; cx.fillRect(X, Y, 1, 12); cx.fillStyle = l === 'me' ? C.b : C.r; cx.fillRect(X + 1, Y, 6, 4);
  }
}
