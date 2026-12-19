// ---------- The speed trials ----------
// Round 6 (12 Dec), Randi: "now we have to add a fastest engine contest",
// a play on the real ones. In the early days railways held contests to pick
// the best engine: the Rainhill Trials in England in October 1829 (Rocket
// won; one entry, Cycloped, was two horses walking on a moving belt, and it
// dropped out), and in South Carolina in 1830 a horse-on-a-treadmill car, the
// Flying Dutchman, won a railway's locomotive contest. Checked 12 Dec on
// Wikipedia's Rainhill trials, Cycloped and Flying Dutchman (horse-powered
// locomotive) pages. The rivals here are a play on those names, and a horse
// engine always enters, holding its own as the real one did.
// Randi's next idea the same day: race the Red Road Company for a place's
// account. Win, and its trucks stop going there; lose, and they get busier.
// How it plays: a side view of a straight test track. Tap Shovel coal (or
// Giddy up! for horses, or Space) to keep the pressure in the green; too
// little and you crawl, too much and the safety valve pops and you stop for
// a moment. Every number is ours, in TRIALS.

Object.assign(STR, {
  trialsBtn: 'Speed trials',
  trialsT: 'The speed trials', trialsIntro: 'Race your engine down a straight test track against the best of the rest.',
  trueStory: 'A true story: in 1829 in England, the Rainhill Trials picked the best engine for a new railway. Rocket won. One entry, Cycloped, was two horses walking on a moving belt. In 1830 in South Carolina, a horse-on-a-treadmill car called the Flying Dutchman won a railway\'s contest.',
  pickEngine: 'Your engine', openRace: 'The open trials', openNote: 'Against three rivals. Win a trophy and {c} coins.', openNoteFree: 'Against three rivals. Win a trophy.',
  accountT: 'Race for an account', accountNote: 'Race the Red Road Company for a place. Win, and their trucks stop going there.', accountFor: 'Race for {p}',
  noAccounts: 'The Red Road Company isn\'t serving any place yet.',
  shovel: 'Shovel coal', giddy: 'Giddy up!', giveUp: 'Give up', ready: 'Ready...', go: 'GO!',
  pressure: 'Pressure', popped: 'The safety valve popped!', tapNote: 'Tap to keep the pressure in the green.',
  ranks: ['1st', '2nd', '3rd', '4th'], youCame: 'You came {n}!',
  wonOpen: 'You won the speed trials! A trophy and {c} coins.', wonOpenFree: 'You won the speed trials! A trophy.',
  wonAccount: 'You won {p}\'s account! The Red Road trucks stop going there.', lostAccount: 'The Red Road Company won the race. Their trucks get busier at {p}.',
  again: 'Race again', trophies: 'Trophies: {n}',
  rivalsSteam: ['Rocket\'s Cousin', 'Novel Tea', 'Sans Peril', 'Old Thunder', 'Lady Puffington'],
  rivalHorse: 'The Trotting Dutchman', rivalTruck: 'Red Road truck', you: 'You',
});
const TRIALS = {
  length: 40,       // tiles of test track
  tap: 14,          // pressure a tap adds
  drop: 28,         // pressure lost a second, so about two taps a second keeps it green
  green: [55, 90],  // the sweet spot
  pop: 100,         // the safety valve
  stall: .9,        // seconds stopped when it pops
  prize: 60,        // coins for winning the open trials (Orders)
};
const RIVAL_POOL = ['express', 'american', 'ten', 'ad9express', 'p680', 'tank', 'ad9all', 'mogul'];
let RACE = null;

function ownedKinds() {
  const ks = free() ? ENGINE_KEYS.filter(k => k !== 'deco') : [...new Set(G.trains.map(tr => tr.kind))].filter(k => k !== 'deco');
  return ks.length ? ks : ['tank'];
}
let trialKind = null;
function accountPlaces() {
  const r = G.rival; if (!r || r.gone || !r.routes) return [];
  const ids = new Set(); for (const x of r.routes) { ids.add(x.a); ids.add(x.b); }
  return [...ids].filter(id => PLACE[id] && !(r.accounts || {})[id]);
}
function trialsCard() {
  const ks = ownedKinds(); if (!ks.includes(trialKind)) trialKind = ks[0];
  const eng = ks.map(k => `<button class="carbtn" type="button" data-tr="kind" data-k="${k}" aria-pressed="${k === trialKind}"><img src="${engPic(k)}" alt="">${esc(t('engines.' + k + '.0'))}</button>`).join('');
  const acc = accountPlaces();
  openCard(`<h2 id="cardTitle">${t('trialsT')}</h2><p>${t('trialsIntro')}</p><p class="soft">${t('trueStory')}</p>
    ${G.trophies ? `<p><b>${t('trophies', { n: G.trophies })}</b></p>` : ''}
    <h3>${t('pickEngine')}</h3><div class="cars">${eng}</div>
    <div class="choices"><button class="btn choice go" type="button" data-tr="open"><img src="${engPic('horse')}" alt=""><span>${t('openRace')}<small>${free() ? t('openNoteFree') : t('openNote', { c: TRIALS.prize })}</small></span></button></div>
    <h3>${t('accountT')}</h3><p class="soft">${t('accountNote')}</p>
    ${acc.length ? `<div class="cars">${acc.map(id => `<button class="carbtn" type="button" data-tr="account" data-k="${id}"><img src="${placePic(PLACE[id])}" alt="">${esc(t('accountFor', { p: placeName(PLACE[id]) }))}</button>`).join('')}</div>` : `<p class="soft">${t('noAccounts')}</p>`}
    <div class="row"><button class="btn" type="button" data-act="roster">${t('back')}</button></div>`, '[data-tr="open"]', 'roster');
}
// Lanes, top to bottom: you first, then the rivals. An account race has
// the truck on a road beside your track.
function startRace(account) {
  const lanes = [{ who: t('you'), kind: trialKind, me: true }];
  if (account) lanes.push({ who: t('rivalTruck'), truck: true, base: 2.6 });
  else {
    // the two rivals nearest your engine's speed, so any engine has a race
    const mine = ENGINES[trialKind].speed;
    const pool = RIVAL_POOL.filter(k => k !== trialKind).sort((a, b) => Math.abs(ENGINES[a].speed - mine) - Math.abs(ENGINES[b].speed - mine) + (Math.random() - .5) * .4).slice(0, 2), names = [...STR.rivalsSteam].sort(() => Math.random() - .5);
    pool.forEach((k, n) => lanes.push({ who: names[n], kind: k, base: ENGINES[k].speed }));
    // the horse engine always enters and holds its own: about as fast as you
    lanes.push({ who: t('rivalHorse'), kind: 'horse', base: Math.max(ENGINES.horse.speed, mine) * 1.02, steady: true });
  }
  for (const l of lanes) { l.x = 0; l.done = 0; l.seed = Math.random() * 9; }
  RACE = { id: (RACE?.id || 0) + 1 + Math.random(), lanes, account, p: 40, stall: 0, t: -2.4, place: 1, finished: [], over: false, last: 0, said: 0 };
  const horse = ENGINES[trialKind].horse;
  openCard(`<h2 id="cardTitle">${t('trialsT')}</h2><canvas class="racepic" width="240" height="${24 + lanes.length * 26}" aria-hidden="true"></canvas>
    <p class="soft" id="raceSay">${t('tapNote')}</p>
    <div class="row"><button class="btn" type="button" data-tr="quit">${t('giveUp')}</button><button class="btn go big" type="button" data-tr="tap">${horse ? t('giddy') : t('shovel')}</button></div>`, '[data-tr="tap"]');
  const id = RACE.id; requestAnimationFrame(n => raceFrame(n, id));
}
function raceTap() {
  const R = RACE; if (!R || R.over || R.t < 0) return;
  if (R.stall > 0) return;
  R.p += TRIALS.tap;
  ENGINES[trialKind].horse ? tone(500 + Math.random() * 80, .05, 'square', 0, .03) : SFX.chuff();
  if (R.p >= TRIALS.pop) { R.p = 35; R.stall = TRIALS.stall; SFX.whistle(); const s = $('#raceSay'); if (s) s.textContent = t('popped'); }
}
// how fast your engine goes for the pressure in it
function pressureSpeed(p) {
  const [lo, hi] = TRIALS.green;
  if (p < 15) return .2;
  if (p < lo) return .2 + .85 * (p - 15) / (lo - 15);
  if (p <= hi) return 1.2;
  return 1;
}
// one loop per race: a loop left from the race before (Race again) stops,
// or the race ran at double speed
function raceFrame(now, id) {
  const R = RACE, cv2 = $('#card .racepic');
  if (!R || !cv2) { if (!R || R.id === id) RACE = null; return; }
  if (id != null && R.id !== id) return;
  requestAnimationFrame(n => raceFrame(n, R.id));
  // the race stops for the Menu card (shared/menu.js): it has its own loop,
  // which cardOpen doesn't gate
  const dt = RDG.menuOpen() ? 0 : Math.max(0, Math.min(.05, (now - (R.last || now)) / 1000)); R.last = now;
  if (!R.over) {
    const was = R.t; R.t += dt;
    if (was < 0 && R.t >= 0) SFX.whistle();
    if (R.t >= 0) {
      R.p = Math.max(0, R.p - TRIALS.drop * dt);
      if (R.stall > 0) R.stall -= dt;
      for (const l of R.lanes) {
        if (l.done) continue;
        let v;
        if (l.me) v = R.stall > 0 ? .15 : ENGINES[trialKind].speed * pressureSpeed(R.p);
        else if (l.steady) v = l.base * (1 + .03 * Math.sin(R.t * 2 + l.seed));
        else v = l.base * (l.truck ? .95 : .9) * (1 + .1 * Math.sin(R.t * 1.3 + l.seed) + .05 * Math.sin(R.t * 3.1 + l.seed * 2));
        l.x += v * dt;
        if (l.x >= TRIALS.length) { l.x = TRIALS.length; l.done = R.place++; R.finished.push(l); }
      }
      const me = R.lanes[0];
      if (me.done) { R.over = true; setTimeout(raceDone, 900); }
    }
  }
  drawRace(cv2, now);
}
function drawRace(cv2, now) {
  const R = RACE, g = cv2.getContext('2d'), w = cv2.width, h = cv2.height;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#8fd17a'; g.fillRect(0, 0, w, h);
  const startX = 26, endX = w - 14, run = endX - startX;
  // the finish line, checked
  for (let y = 0; y < h; y += 4) { g.fillStyle = (y / 4) % 2 ? '#fff' : C.k; g.fillRect(endX, y, 3, 4); }
  R.lanes.forEach((l, n) => {
    const y = 14 + n * 26;
    if (l.truck) { g.fillStyle = '#7a7468'; g.fillRect(0, y + 12, w, 8); g.fillStyle = C.y; for (let x = 0; x < w; x += 10) g.fillRect(x, y + 15.5, 5, 1); }
    else { g.fillStyle = '#6b4423'; for (let x = 0; x < w; x += 5) g.fillRect(x, y + 13, 2, 7); g.fillStyle = '#c8ccd4'; g.fillRect(0, y + 14, w, 1); g.fillRect(0, y + 18, w, 1); }
    const X = startX + run * l.x / TRIALS.length;
    if (l.truck) g.drawImage(truckSideCanvas(), Math.round(X - 18), y + 4);
    else { const s = engSpr(l.kind, true); g.drawImage(s, Math.round(X - s.width), y + 18 - s.height + 2); }
    RDG.text(g, l.who.toUpperCase().slice(0, 18), 2, y + 1, l.me ? C.y : '#fff');
    if (l.done) RDG.text(g, t('ranks.' + (l.done - 1)).toUpperCase(), endX - 18, y + 1, l.done === 1 ? C.y : '#fff');
  });
  // the pressure gauge along the bottom: red low, green sweet, red too high
  const gy = h - 9, gw = w - 60;
  g.fillStyle = C.k; g.fillRect(28, gy - 1, gw + 2, 7);
  g.fillStyle = '#5a3818'; g.fillRect(29, gy, gw, 5);
  g.fillStyle = '#3f8a3c'; g.fillRect(29 + gw * TRIALS.green[0] / 100, gy, gw * (TRIALS.green[1] - TRIALS.green[0]) / 100, 5);
  g.fillStyle = C.r; g.fillRect(29 + gw * .95, gy, gw * .05, 5);
  g.fillStyle = C.y; g.fillRect(29 + gw * Math.min(1, R.p / 100) - 1, gy - 2, 2, 9);
  RDG.text(g, 'PRESSURE', 2 + 0, gy, '#fff');
  if (R.t < 0) { const n = Math.ceil(-R.t / .8); RDG.text(g, String(n), w / 2 - 2, h / 2 - 3, C.k, 2); }
  else if (R.t < .8) RDG.text(g, 'GO!', w / 2 - 10, h / 2 - 3, C.r, 2);
  if (R.stall > 0) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(startX + run * R.lanes[0].x / TRIALS.length - 4, 6, 6, 6); }
}
// the Red Road truck from the side
let truckSideCache = null;
function truckSideCanvas() {
  if (truckSideCache) return truckSideCache;
  const c = document.createElement('canvas'); c.width = 22; c.height = 14; const g = c.getContext('2d');
  const f = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  f(0, 1, 14, 9, C.k); f(1, 2, 12, 7, '#e8e0d0'); RDG.text(g, 'RR', 3, 3, C.r);
  f(14, 4, 7, 6, C.k); f(15, 5, 5, 4, C.r); f(17, 5, 2, 2, C.l);
  f(2, 10, 4, 4, C.k); f(15, 10, 4, 4, C.k); f(3, 11, 2, 2, C.G); f(16, 11, 2, 2, C.G);
  return truckSideCache = c;
}
function raceDone() {
  const R = RACE; if (!R) return;
  const me = R.lanes[0], first = me.done === 1;
  let line;
  if (R.account) {
    const p = PLACE[R.account], name = placeName(p);
    if (first) { winAccount(R.account); line = t('wonAccount', { p: name }); SFX.star(); }
    else { const s = G.rival.serve[R.account] || (G.rival.serve[R.account] = { me: 0, rival: 0 }); s.rival += 3; line = t('lostAccount', { p: name }); SFX.thunk(); }
  } else if (first) {
    G.trophies = (G.trophies || 0) + 1;
    if (!free()) { G.coins += TRIALS.prize; hud(); }
    line = free() ? t('wonOpenFree') : t('wonOpen', { c: TRIALS.prize }); SFX.star();
  } else line = t('youCame', { n: t('ranks.' + (me.done - 1)) });
  save(); renderOrders();
  const acc = R.account;
  RACE = null;
  openCard(`<h2 id="cardTitle">${t('trialsT')}</h2><p class="${first ? '' : 'soft'}"><b>${esc(line)}</b></p>
    <ol class="stoplist">${R.finished.concat(R.lanes.filter(l => !l.done)).map(l => `<li>${esc(l.who)}</li>`).join('')}</ol>
    <div class="row"><button class="btn" type="button" data-tr="back">${t('back')}</button>${acc && first ? '' : `<button class="btn go" type="button" data-tr="${acc ? 'account' : 'open'}" data-k="${acc || ''}">${t('again')}</button>`}</div>`, null, '[data-tr="back"]');
}
// winning a place's account: the rival's roads to it stop running, and it
// won't build one there again
function winAccount(id) {
  const r = G.rival; if (!r) return;
  r.accounts = r.accounts || {}; r.accounts[id] = true;
  const keep = r.routes.map((x, n) => (x.a === id || x.b === id) ? -1 : n);
  r.trucks = r.trucks.filter(tk => keep[tk.route] >= 0);
  const index = new Map(); let k = 0; r.routes.forEach((x, n) => { if (keep[n] >= 0) index.set(n, k++); });
  r.routes = r.routes.filter((x, n) => keep[n] >= 0);
  for (const tk of r.trucks) tk.route = index.get(tk.route);
  if (r.plan && (r.plan.a === id || r.plan.b === id)) r.plan = null;
  const s = r.serve[id] || (r.serve[id] = { me: 0, rival: 0 }); s.me += 5; s.rival = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tr]'); if (!b || b.disabled) return;
  const a = b.dataset.tr;
  if (a === 'kind') { trialKind = b.dataset.k; trialsCard(); const f = $(`#card [data-tr="kind"][data-k="${trialKind}"]`); if (f) f.focus(); }
  else if (a === 'open') startRace(null);
  else if (a === 'account') startRace(b.dataset.k);
  else if (a === 'tap') raceTap();
  else if (a === 'quit') { RACE = null; trialsCard(); }
  else if (a === 'back') trialsCard();
});
addEventListener('keydown', e => { if (RACE && !RDG.menuOpen() && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); raceTap(); } }, true);
