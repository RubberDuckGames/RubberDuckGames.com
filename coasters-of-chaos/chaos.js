'use strict';
// Coasters of Chaos: the chaos, and the business round it. Loaded after
// game.js.
//   Mishaps: Zoo Doom's cards (#63) with this park's own troubles, from the
//     card (20 Dec): the coaster car is a bathtub, the whistle only plays
//     polka, a goat is driving the train, the loop was built upside down, the
//     ticket booth guy is asleep, the ice cream cart is a volcano; and two of
//     ours, alligators riding the coaster and a ride breaking down. Every card
//     has a tidy fix (do it yourself by tapping, or pay), a silly fix that
//     leans into it (the red one, which makes people laugh), and Make your own
//     fix, which picks who and with what (Zoo Doom, 8 Dec).
//   Helpers, Gloom Park (the rival across the road), goals, trophies and rent:
//     The Flip Shop's side of the card.
// Every number is ours.

Object.assign(STR, {
  mish: {
    bath: { title: '🛁 Bathtubs!', fix: 'Swap the cars', lean: 'Bubble ride!' },
    polka: { title: '🪗 Polka whistle!', fix: 'New whistle', lean: 'Polka party!' },
    goat: { title: '🐐 A goat is driving!', fix: 'Shoo the goat', fixPay: 'Helper shoos it', lean: 'Goat Express!' },
    flip: { title: '🙃 Upside-down loop!', fix: 'Flip it back', lean: 'Topsy-turvy ride!' },
    sleepy: { title: '😴 Ticket guy asleep!', fix: 'Wake him up', fixPay: 'Coffee for him', lean: 'Free day!' },
    volcano: { title: '🌋 Snack volcano!', fix: 'Put it out', fixPay: 'Fire truck', lean: 'Lava cakes!' },
    gators: { title: '🐊 Gators on the ride!', fix: 'Shoo them', fixPay: 'Helper shoos them', lean: 'Gator ride!' },
    broken: { title: '🔧 Ride broke!', fix: 'Fix it', fixPay: 'Call a mechanic', lean: 'Sing-along!' },
    tap: 'Tap!', own: 'Make your own fix', who: 'Who?', what: 'With what?', go: 'Do it!', done: 'Fixed!',
  },
  ownWho: { helper: 'Helper', goat: 'Goat', gators: 'Gators', kids: 'Visitors' },
  ownWhat: { tools: 'Tools', party: 'Party', snacks: 'Free snacks', gators: 'More gators' },
  ownSays: { tools: 'Fixed!', party: 'PARTY!', snacks: 'Free ice cream!', gators: 'MORE GATORS!' },
  helpers: { title: '👷 Helpers', mech: 'Mechanic', jan: 'Cleaner', clown: 'Clown', mechDo: 'Fixes things', janDo: 'Cleans up', clownDo: 'Cheers up lines', hire: 'Hire ${w}/day', fire: 'Let go', has: '× {n}' },
  goalsT: { title: '🎯 Goals', reward: '+${m}', done: 'Goal done!' },
  goalW: { ride: 'A ride that works', visit10: '10 visitors in a day', loo: 'A restroom', snacks10: '10 snacks in a day', train: 'A steam train ride', loop: 'A coaster with a loop', stars3: '3 stars', land: 'More land', helper: 'A helper', rival: 'Beat Gloom Park', visit30: '30 visitors in a day', stars5: '5 stars' },
  trophyT: { title: '🏆 Trophies', real: 'Records', silly: 'Silly ones', got: 'New trophy!' },
  trophyW: { len: 'Longest ride', tall: 'Tallest hill', top: 'Fastest', loops: 'Most loops', drop: 'Steepest drop', trainLen: 'Longest train ride', visitors: 'Most visitors', gators: 'Most gators riding', goatRides: 'Goat rides', bathRides: 'Bathtub rides', sickOnce: 'Most sick at once', polka: 'Polka laps', laughs: 'Most laughs' },
  rivalT: { title: '☁ Gloom Park', you: 'You', them: 'Gloom Park', went: 'went there' },
});
TUNE.wage = { mech: 12, jan: 8, clown: 10 };

// ================= mishaps =================
const testedOf = k => S.rides.filter(r => r.tested && (!k || r.k === k) && D.ops[r.id]);
const MISHAPS = {
  bath: { need: () => testedOf('coaster').length, start(m) { m.r = pick(testedOf('coaster')); D.fx.bath = m.r.id; }, fix: { cost: 15, run: () => { D.fx.bath = null; } }, lean: m => { D.laughs += 3; } },
  polka: { need: () => testedOf('train').length, start(m) { D.fx.polka = true; SFX.polka(); }, fix: { cost: 10, run: () => { D.fx.polka = false; } }, lean: () => { D.laughs += 2; for (const v of D.vis) if (!v.gone) { v.cheer = 2; v.mood += .5; } } },
  goat: { need: () => testedOf('train').length, start(m) { m.r = pick(testedOf('train')); D.fx.goat = m.r.id; const p = m.r.path[2]; addTaps(m, 'goat', [{ x: p.x * T + 8, y: p.y * T + 4 }]); }, taps: true, fix: { cost: 12, run: () => { D.fx.goat = null; } }, lean: () => { D.laughs += 2; } },
  flip: { need: () => testedOf('coaster').some(r => r.loops.length), start(m) { m.r = pick(testedOf('coaster').filter(r => r.loops.length)); D.fx.flip = m.r.id; }, fix: { cost: 20, run: m => { D.fx.flip = null; D.fx.broken = m.r.id; setTimeout(() => { if (D && D.fx.broken === m.r.id) D.fx.broken = null; }, 6000); } }, lean: () => { D.laughs += 2; } },
  sleepy: { need: () => true, start(m) { D.fx.sleepy = true; addTaps(m, 'booth', [{ x: GATE[1].x * T + T + 10, y: GATE[0].y * T + 2 }]); }, taps: true, fix: { cost: 8, run: () => { D.fx.sleepy = false; } }, lean: () => { D.fx.sleepy = false; D.fx.free = true; D.laughs += 2; for (const v of D.vis) if (!v.gone) v.mood += 1; } },
  volcano: { need: () => S.things.some(o => o.k === 'snack'), start(m) { m.o = pick(S.things.filter(o => o.k === 'snack')); D.fx.volcano = m.o.id; addTaps(m, 'flame', [0, 1, 2, 3].map(i => ({ x: m.o.x * T + 4 + i * 8, y: m.o.y * T + 6 + (i % 2) * 8 }))); }, taps: true, fix: { cost: 25, run: () => { D.fx.volcano = null; } }, lean: () => { D.fx.lavaCakes = true; D.laughs += 1; } },
  gators: { need: () => testedOf('coaster').length, start(m) { m.r = pick(testedOf('coaster')); D.fx.gators = m.r.id; const d = rideDoor(m.r) || m.r.path[1]; addTaps(m, 'gator', [0, 1, 2].map(i => ({ x: d.x * T - 8 + i * 12, y: d.y * T + 10 + (i % 2) * 4 }))); }, taps: true, fix: { cost: 15, run: () => { D.fx.gators = null; } }, lean: () => { D.laughs += 2; } },
  broken: { need: () => testedOf().length, start(m) { m.r = pick(testedOf()); D.fx.broken = m.r.id; const p = m.r.path[1]; addTaps(m, 'wrench', [{ x: p.x * T + 8, y: p.y * T - 2, hits: 4 }]); }, taps: true, fix: { cost: 30, run: () => { D.fx.broken = null; } }, lean: m => { for (const v of D.vis) if (v.state === 'queue') { v.mood += 1.5; v.cheer = 2; } D.laughs += 2; setTimeout(() => { if (D && D.fx.broken === m.r.id) { D.fx.broken = null; D.taps = D.taps.filter(k => k.m !== m); } }, 10000); } },
};
// One mishap on day 1 and 2, then two; never one of the last four seen while
// another can happen, so the same one doesn't come round again and again.
function planMishaps() {
  const n = S.day < 3 ? 1 : 2;
  for (let i = 0; i < n; i++) D.mish.push({ at: TUNE.dayLen * (.25 + i * .35 + Math.random() * .12), id: null, done: false });
}
function stepMishaps() {
  for (const m of D.mish) {
    if (m.id || D.t < m.at) continue;
    const ok = Object.keys(MISHAPS).filter(id => MISHAPS[id].need() && !D.mish.some(x => x.id === id));
    if (!ok.length) { m.id = 'none'; continue; }
    const fresh = ok.filter(id => !S.recent.includes(id));
    m.id = pick(fresh.length ? fresh : ok);
    S.recent = [...S.recent, m.id].slice(-4); S.mishaps[m.id] = (S.mishaps[m.id] || 0) + 1;
    MISHAPS[m.id].start(m); mishapCard(m);
  }
}
function addTaps(m, k, list) { for (const p of list) D.taps.push({ ...p, k, m, hits: p.hits || 1 }); }
const mishIndex = m => D.mish.indexOf(m);
function mishapCard(m) {
  const M = MISHAPS[m.id], L = STR.mish[m.id], i = mishIndex(m);
  SFX.no(); tone(300, .2, 'square', .15, .04, 600);
  const fixes = [];
  if (M.taps) fixes.push(`<button class="btn fix" type="button" data-act="fixTap" data-m="${i}"><span class="ic">👆</span><span>${L.fix}<small>${STR.mish.tap}</small></span></button>`);
  fixes.push(`<button class="btn fix" type="button" data-act="fixPay" data-m="${i}"${S.money < M.fix.cost ? ' disabled' : ''}><span class="ic">💰</span><span>${L.fixPay || L.fix}<small>$${M.fix.cost}</small></span></button>`);
  fixes.push(`<button class="btn fix go lean" type="button" data-act="fixLean" data-m="${i}"><span class="ic">😂</span><span>${L.lean}<small>$0</small></span></button>`);
  fixes.push(`<button class="btn fix" type="button" data-act="own" data-m="${i}"><span class="ic">🎲</span><span>${STR.mish.own}</span></button>`);
  openCard(`<h2 id="cardTitle">${L.title}</h2><img class="bigpic" src="${mishPic(m.id)}" alt=""><div class="fixes">${fixes.join('')}</div>`, '.fix.go', false, false);
}
// a picture of the mishap for its card
function mishPic(id) {
  const k = 'm' + id; if (PIC[k]) return PIC[k];
  const c = document.createElement('canvas'); c.width = 48; c.height = 32; const g2 = c.getContext('2d');
  g2.fillStyle = '#7cc4f0'; g2.fillRect(0, 0, 48, 32); g2.fillStyle = '#5d9c4a'; g2.fillRect(0, 24, 48, 8);
  const put = (img, x, y) => g2.drawImage(img, x, y);
  if (id === 'bath') { put(sprite(TUB, TUBC), 17, 14); put(sprite(BUBBLE, BUBC), 22, 4); put(sprite(BUBBLE, BUBC), 30, 8); }
  else if (id === 'polka') { put(sprite(ENGINE, ENGC), 16, 15); RDG.text(g2, '♪', 0, 0, '#fff'); g2.fillStyle = '#2a1a10'; g2.fillRect(30, 4, 2, 6); g2.fillRect(34, 2, 2, 6); g2.fillRect(30, 2, 6, 2); }
  else if (id === 'goat') { put(sprite(ENGINE, ENGC), 10, 15); put(sprite(GOAT, GOATC), 22, 9); }
  else if (id === 'flip') { g2.save(); g2.translate(24, 14); g2.scale(1, -1); ring(g2, 0, 0, 9); g2.restore(); }
  else if (id === 'sleepy') { g2.fillStyle = '#fff8ec'; g2.fillRect(16, 10, 16, 14); g2.fillStyle = '#c8372d'; g2.fillRect(14, 7, 20, 4); RDG.text(g2, 'ZZZ', 18, 0, '#fff'); }
  else if (id === 'volcano') { drawThing(g2, { k: 'snack', x: 1, y: 0, id: -1 }, 0); put(sprite(FLAME, FLAMEC), 20, 1); put(sprite(FLAME, FLAMEC), 28, 3); }
  else if (id === 'gators') { put(sprite(CAR, CARC), 8, 16); put(sprite(GATOR, GATORC), 6, 10); put(sprite(GATOR, GATORC), 26, 18); }
  else if (id === 'broken') { put(sprite(CAR_EMPTY, CARC), 16, 18); RDG.text(g2, '!', 23, 4, '#e83a3a'); }
  const big = document.createElement('canvas'); big.width = 192; big.height = 128; const g3 = big.getContext('2d'); g3.imageSmoothingEnabled = false; g3.drawImage(c, 0, 0, 192, 128);
  return PIC[k] = big.toDataURL();
}
function fixed(m, how) {
  m.done = how; D.taps = D.taps.filter(k => k.m !== m);
  closeCard();
}
ACT.fixTap = d => { const m = D.mish[+d.m]; m.tapping = true; closeCard(); say('👆 ' + STR.mish.tap); };
ACT.fixPay = d => { const m = D.mish[+d.m], M = MISHAPS[m.id]; if (!spend(M.fix.cost)) return; M.fix.run(m); fixed(m, 'pay'); SFX.coin(); say('✔ ' + STR.mish.done); };
ACT.fixLean = d => {
  const m = D.mish[+d.m], M = MISHAPS[m.id];
  // the silly fix keeps the mishap going for the day: the taps go, the fun stays
  D.taps = D.taps.filter(k => k.m !== m);
  M.lean(m); m.done = 'lean'; closeCard(); SFX.laugh(); say('😂 ' + STR.mish[m.id].lean);
  if (m.id === 'sleepy') D.fx.sleepy = false;
};
// a tap on a mishap's thing: the goat, a flame, a gator, the booth, the wrench
function dayTap(wx, wy, tx, ty) {
  const k = D.taps.find(k => Math.abs(k.x - wx) < 12 && Math.abs(k.y - wy) < 12);
  if (k) return hitTap(k);
  const o = occAt(tx, ty);
  if (o && o.r) return rideCard(o.r);
  if (o && o.o && sizeOf(o.o.k) === 2) return standCard(o.o);
}
function hitTap(k) {
  k.hits--; tone(500 + Math.random() * 300, .05);
  if (k.hits > 0) return;
  D.taps = D.taps.filter(x => x !== k);
  const m = k.m;
  if (!D.taps.some(x => x.m === m) && !m.done) { MISHAPS[m.id].fix.run(m); m.done = 'tap'; SFX.yay(); say('✔ ' + STR.mish.done); }
}
function drawTap(c, k, now) {
  const blink = (now / 250 | 0) % 2;
  const img = k.k === 'goat' ? sprite(GOAT, GOATC) : k.k === 'flame' ? sprite(FLAME, FLAMEC) : k.k === 'gator' ? sprite(GATOR, GATORC) : null;
  if (img) c.drawImage(img, Math.round(k.x - img.width / 2), Math.round(k.y - img.height / 2 - (k.k === 'flame' ? (now / 120 % 3) : 0)));
  if (k.k === 'wrench') { c.fillStyle = '#9aa0a6'; c.fillRect(k.x - 1, k.y - 5, 3, 9); c.fillRect(k.x - 3, k.y - 6, 7, 3); RDG.text(c, String(k.hits), k.x + 4, k.y - 8, '#fff'); }
  if (blink) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(Math.round(k.x - 8) + .5, Math.round(k.y - 8) + .5, 15, 15); }
}

// ---------- Make your own fix ----------
// Pick who does it and with what; the pair says what happens (Zoo Doom, 8
// Dec). Tools runs the tidy fix for free, Party and More gators the silly
// one, Free snacks the tidy one with free food for a while; who adds a laugh
// (and a goat or gators of its own).
const OWN_WHO = { helper: '👷', goat: '🐐', gators: '🐊', kids: '🧒' };
const OWN_WHAT = { tools: '🔧', party: '🎉', snacks: '🍦', gators: '🐊' };
function ownCard(i, who = null, what = null) {
  const m = D.mish[i];
  const row = (kind, set, sel) => `<div class="grid">${Object.keys(set).map(k => `<button class="pick" type="button" data-act="ownPick" data-m="${i}" data-kind="${kind}" data-k="${k}" data-who="${who || ''}" data-what="${what || ''}" aria-pressed="${sel === k}"><span class="ic">${set[k]}</span>${STR[kind === 'who' ? 'ownWho' : 'ownWhat'][k]}</button>`).join('')}</div>`;
  const line = who && what ? `${OWN_WHO[who]} + ${OWN_WHAT[what]} = ${STR.ownSays[what]}` : '';
  openCard(`<h2 id="cardTitle">🎲 ${STR.mish.own}</h2><h3>${STR.mish.who}</h3>${row('who', OWN_WHO, who)}<h3>${STR.mish.what}</h3>${row('what', OWN_WHAT, what)}<p class="ownline">${line}</p>
    <div class="row"><button class="btn" type="button" data-act="ownBack" data-m="${i}">${t('back')}</button><button class="btn go" type="button" data-act="ownGo" data-m="${i}" data-who="${who || ''}" data-what="${what || ''}"${who && what ? '' : ' disabled'}>${STR.mish.go}</button></div>`, '[data-act=ownPick]', true, '[data-act=ownBack]');
}
ACT.own = d => ownCard(+d.m);
ACT.ownPick = d => { const pk = { who: d.who || null, what: d.what || null }; pk[d.kind] = d.k; ownCard(+d.m, pk.who, pk.what); };
ACT.ownBack = d => mishapCard(D.mish[+d.m]);
ACT.ownGo = d => {
  const m = D.mish[+d.m], M = MISHAPS[m.id];
  if (d.what === 'tools' || d.what === 'snacks') { M.fix.run(m); m.done = 'own'; D.taps = D.taps.filter(k => k.m !== m); }
  else { D.taps = D.taps.filter(k => k.m !== m); M.lean(m); m.done = 'own'; if (m.id === 'sleepy') D.fx.sleepy = false; }
  if (d.what === 'snacks') { D.fx.freeSnacks = true; for (const v of D.vis) if (!v.gone) { v.mood += 1; v.hunger = 0; } setTimeout(() => { if (D) D.fx.freeSnacks = false; }, 20000); }
  if (d.what === 'gators' || d.who === 'gators') { D.fx.gators = D.fx.gators || (testedOf('coaster')[0] || {}).id || null; D.gatorBonus = (D.gatorBonus || 0) + (d.what === 'gators' ? 3 : 2); }
  if (d.who === 'goat' || d.who === 'kids' || d.what === 'party') { D.laughs += 2; for (const v of D.vis) if (!v.gone && Math.random() < .5) { v.cheer = 2; v.mood += .5; } }
  closeCard(); SFX.laugh(); say(`${OWN_WHO[d.who]} + ${OWN_WHAT[d.what]} = ${STR.ownSays[d.what]}`, 3200);
};

// ================= helpers =================
// A mechanic walks to a mishap's things and fixes them, a cleaner mops sick
// off the paths, a clown keeps lines happy. Paid at closing.
const JOBS = ['mech', 'jan', 'clown'], JOB_IC = { mech: '🔧', jan: '🧽', clown: '🤡' };
function helpersCard(keep) {
  const rows = JOBS.map(j => { const n = S.staff.filter(s => s.job === j).length; return `<button class="btn fix" type="button" data-act="hire" data-j="${j}"><span class="ic">${JOB_IC[j]}</span><span>${STR.helpers[j]} ${n ? t('helpers.has', { n }) : ''}<small>${STR.helpers[j + 'Do']} · ${t('helpers.hire', { w: TUNE.wage[j] })}</small></span></button>${n ? `<button class="btn" type="button" data-act="fireOne" data-j="${j}">− ${STR.helpers.fire}</button>` : ''}`; }).join('');
  openCard(`<h2 id="cardTitle">${STR.helpers.title}</h2><div class="fixes">${rows}</div><div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, keep ? null : '.go', keep, 'close');
}
ACT.hire = d => { if (S.staff.length >= 9) return; S.staff.push({ id: newId(), job: d.j }); SFX.coin(); save(); helpersCard(true); checkGoals(); if (mode === 'day') spawnCrew(); };
ACT.fireOne = d => { const i = S.staff.findIndex(s => s.job === d.j); if (i >= 0) S.staff.splice(i, 1); save(); helpersCard(true); if (mode === 'day') spawnCrew(); };
function spawnCrew() {
  D.crew = S.staff.map((s, i) => ({ id: 900 + i, job: s.job, x: GATE[0].x * T + 4 + i * 4, y: GATE[0].y * T + 8, col: STAFFC[s.job], dir: 1, word: '', wordT: 0, cheer: 0, work: 0 }));
}
function stepCrew(dt) {
  for (const c of D.crew) {
    if (c.wordT > 0) c.wordT -= dt;
    let tgt = null;
    if (c.job === 'mech') { const k = D.taps.filter(k => k.k !== 'booth').sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0] || D.taps[0]; if (k) tgt = { x: k.x, y: k.y + 6, k }; }
    else if (c.job === 'jan') { const p = D.puke.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (p) tgt = { x: p.x, y: p.y, p }; }
    else { const op = Object.values(D.ops).sort((a, b) => b.queue.length - a.queue.length)[0], d = op && rideDoor(op.r); if (d && op.queue.length) tgt = { x: d.x * T + 8 + Math.sin(D.t + c.id) * 14, y: d.y * T + 20 }; }
    if (!tgt) { c.moving = false; continue; }
    const dx = tgt.x - c.x, dy = tgt.y - c.y, dd = Math.hypot(dx, dy), sp = 34 * dt;
    if (dd > 3) { c.moving = true; c.x += dx / dd * Math.min(sp, dd); c.y += dy / dd * Math.min(sp, dd); if (Math.abs(dx) > .5) c.dir = Math.sign(dx); c.work = 0; continue; }
    c.moving = false; c.work += dt;
    if (tgt.k && c.work > 1.2) { c.work = 0; hitTap(tgt.k); }
    if (tgt.p && c.work > 1.5) { c.work = 0; D.puke = D.puke.filter(p => p !== tgt.p); word(c, 'OK', '#2f7d4f', 1); }
    if (c.job === 'clown' && Math.random() < dt * .5) { word(c, 'HONK', '#c8372d', 1); D.laughs += .2; }
  }
}

// ================= Gloom Park, across the road =================
// The rival: its stars creep up day by day, and when they're above yours,
// more of the visitors off the road walk past your gate to it (game.js).
function drawRival(c, now) {
  const x0 = RIVAL.x * T, y0 = (ROAD + 1) * T + 6;
  c.fillStyle = '#4a4650'; c.fillRect(x0, y0 - 18, 3, 28); c.fillRect(x0 + RIVAL.w * T - 3, y0 - 18, 3, 28);
  c.fillStyle = '#6a6670'; c.fillRect(x0 - 2, y0 - 22, RIVAL.w * T + 4, 8);
  RDG.text(c, 'GLOOM PARK', x0 + 10, y0 - 20, '#cfcfd6');
  for (let i = 0; i < Math.floor(S.rival.stars); i++) { c.fillStyle = '#c9b04a'; c.fillRect(x0 + 30 + i * 6, y0 - 30, 4, 4); }
  // a grey cloud that sits over it, always
  c.fillStyle = '#8a8a94'; for (const [dx, dy, r] of [[20, -40, 6], [28, -42, 8], [38, -40, 6]]) { c.beginPath(); c.arc(x0 + dx + Math.sin(now / 900) * 2, y0 + dy, r, 0, 7); c.fill(); }
}
function rivalCard() {
  const me2 = S.stars || 0, them = S.rival.stars;
  openCard(`<h2 id="cardTitle">${STR.rivalT.title}</h2><div class="vs"><div>🎢 ${STR.rivalT.you}<br><span class="stars">${'⭐'.repeat(me2) || '–'}</span></div><div>☁ ${STR.rivalT.them}<br><span class="stars">${'⭐'.repeat(Math.floor(them))}${them % 1 ? '½' : ''}</span></div></div>${S.lastDay && S.lastDay.rivalGone ? `<p class="big">🧍 ${S.lastDay.rivalGone} ➡ ☁</p>` : ''}<div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, '.go', false, 'close');
}
$('#starPill').addEventListener('click', () => { if (!cardOpen()) rivalCard(); });

// ================= goals =================
// Three showing at a time, in order, each paying when done (The Flip Shop's
// goals). day: the day just ended, for the ones counted over a day.
const GOALS = [
  { id: 'ride', ic: '🎢', pay: 50, ok: () => S.rides.some(r => r.tested) },
  { id: 'visit10', ic: '🧍', pay: 50, ok: d => d && d.n >= 10 },
  { id: 'loo', ic: '🚻', pay: 30, ok: () => S.things.some(o => o.k === 'loo') },
  { id: 'snacks10', ic: '🍔', pay: 40, ok: d => d && d.sold >= 10 },
  { id: 'train', ic: '🚂', pay: 60, ok: () => S.rides.some(r => r.tested && r.k === 'train') },
  { id: 'loop', ic: '🔁', pay: 60, ok: () => S.rides.some(r => r.tested && r.loops.length) },
  { id: 'stars3', ic: '⭐', pay: 80, ok: d => d && d.stars >= 3 },
  { id: 'helper', ic: '👷', pay: 30, ok: () => S.staff.length > 0 },
  { id: 'land', ic: '🗺', pay: 60, ok: () => S.land.length > 1 },
  { id: 'rival', ic: '☁', pay: 120, ok: d => d && d.stars > S.rival.stars },
  { id: 'visit30', ic: '🧍', pay: 100, ok: d => d && d.n >= 30 },
  { id: 'stars5', ic: '🌟', pay: 200, ok: d => d && d.stars >= 5 },
];
const openGoals = () => GOALS.filter(gl => !S.goals.includes(gl.id)).slice(0, 3);
function checkGoals(day) {
  for (const gl of openGoals()) if (gl.ok(day)) {
    S.goals.push(gl.id); S.money += gl.pay; SFX.yay(); say(`🎯 ${STR.goalsT.done} ${gl.ic} +$${gl.pay}`, 3200); save(); hud();
  }
}
function goalsCard() {
  const now = openGoals();
  openCard(`<h2 id="cardTitle">${STR.goalsT.title}</h2><div class="fixes">${GOALS.filter(gl => S.goals.includes(gl.id) || now.includes(gl)).map(gl => `<div class="btn fix${S.goals.includes(gl.id) ? '' : ' go'}"><span class="ic">${S.goals.includes(gl.id) ? '✅' : gl.ic}</span><span>${STR.goalW[gl.id]}<small>${t('goalsT.reward', { m: gl.pay })}</small></span></div>`).join('')}</div><div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, '[data-act=close]', false, 'close');
}
$('#goalBtn').addEventListener('click', () => { if (!cardOpen()) goalsCard(); });

// ================= trophies =================
// Real records and silly ones (Randi, 20 Dec: longest train, steepest climb;
// most alligators riding the coaster). Bronze, silver, gold by how far.
const TROPHIES = [
  { id: 'len', ic: '📏', tiers: [20, 40, 70] }, { id: 'tall', ic: '⛰', tiers: [10, 18, 26] }, { id: 'top', ic: '⚡', tiers: [50, 80, 110] },
  { id: 'loops', ic: '🔁', tiers: [1, 2, 4] }, { id: 'drop', ic: '📉', tiers: [30, 50, 65] }, { id: 'trainLen', ic: '🚂', tiers: [20, 40, 70] },
  { id: 'visitors', ic: '🧍', tiers: [20, 40, 60] },
  { id: 'gators', ic: '🐊', silly: true, tiers: [2, 5, 10] }, { id: 'goatRides', ic: '🐐', silly: true, tiers: [1, 5, 15] },
  { id: 'bathRides', ic: '🛁', silly: true, tiers: [1, 5, 15] }, { id: 'sickOnce', ic: '🤢', silly: true, tiers: [2, 4, 6] },
  { id: 'polka', ic: '🪗', silly: true, tiers: [1, 5, 15] }, { id: 'laughs', ic: '😂', silly: true, tiers: [5, 15, 30] },
];
const MEDAL = ['', '🥉', '🥈', '🥇'];
const tierOf = (tr, v) => tr.tiers.filter(x => v >= x).length;
function bestOf(id, v) {
  const tr = TROPHIES.find(x => x.id === id), was = S.best[id] || 0;
  if (v <= was) return;
  S.best[id] = Math.round(v);
  if (tr && tierOf(tr, v) > tierOf(tr, was)) { say(`🏆 ${STR.trophyT.got} ${tr.ic} ${MEDAL[tierOf(tr, v)]}`, 3000); SFX.yay(); }
}
function trophiesFrom(r) {
  const st = r.stats;
  if (r.k === 'train') return bestOf('trainLen', st.len);
  bestOf('len', st.len); bestOf('tall', st.tall); bestOf('top', st.top); bestOf('loops', st.loops); bestOf('drop', st.drop);
}
// counted as the day's rides come back to the station
function sillyCounts(r, riders, sick) {
  if (!riders) return;
  if (D.fx.gators === r.id) bestOf('gators', 2 + (D.gatorBonus || 0));
  if (D.fx.goat === r.id) bestOf('goatRides', (S.best.goatRides || 0) + 1);
  if (D.fx.bath === r.id) bestOf('bathRides', (S.best.bathRides || 0) + 1);
  if (D.fx.polka && r.k === 'train') bestOf('polka', (S.best.polka || 0) + 1);
  bestOf('sickOnce', sick);
}
function trophyCard() {
  const tile = tr => { const v = S.best[tr.id] || 0, n = tierOf(tr, v); return `<div class="pick${n ? ' done' : ''}"><span class="ic">${tr.ic}</span>${MEDAL[n] || '·'} ${v}<small>${STR.trophyW[tr.id]}</small></div>`; };
  openCard(`<h2 id="cardTitle">${STR.trophyT.title}</h2><h3>${STR.trophyT.real}</h3><div class="grid">${TROPHIES.filter(x => !x.silly).map(tile).join('')}</div><h3>${STR.trophyT.silly}</h3><div class="grid">${TROPHIES.filter(x => x.silly).map(tile).join('')}</div><div class="row"><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, '.go', false, 'close');
}
$('#trophyBtn').addEventListener('click', () => { if (!cardOpen()) trophyCard(); });

// ================= rent =================
// Every 5 days (The Flip Shop's rent, here as the park's deadline). Short of
// money, what you have goes in and the rest waits, with a late fee. There is
// no losing the park.
function rentCard() {
  const due = S.rent.amt + S.rent.owe, can = Math.min(S.money, due);
  openCard(`<h2 id="cardTitle">🏠 ${STR.rentT.title}</h2><p class="big">${t('rentT.due', { r: due })}</p><p class="stats"><span>💰 $${S.money}</span></p>
    <div class="row"><button class="btn go" type="button" data-act="payRent">${can >= due ? t('rentT.pay', { r: due }) : t('rentT.short', { m: Math.max(0, can), r: due - can })}</button></div>`, '.go', false, false);
}
ACT.payRent = () => {
  const due = S.rent.amt + S.rent.owe, can = Math.max(0, Math.min(S.money, due));
  S.money -= can; S.rent.owe = due - can > 0 ? due - can + TUNE.late : 0;
  S.rent.next += TUNE.rentEvery; S.rent.amt += TUNE.rentUp;
  SFX.coin(); save(); say(S.rent.owe ? `🏠 ${t('rentT.late', { f: TUNE.late })}` : `🏠 ${STR.rentT.paid}`);
  morning();
};
