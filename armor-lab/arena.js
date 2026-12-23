// The battle ground test (23 Dec): two suits in one hall, joined by a link,
// to find out how smooth live play is between two houses before the real
// arena is built. live.js does the talking; this is the page and the fight.
//
// Each browser runs its own suit and is the only judge of what hits it: a
// shot is sent once, flies on both screens, and whoever it reaches says so.
// So a shield that's up on his screen always blocks, however slow the line.
//
// Firing is a short copy of game.js's useMade, kept apart so the live game
// isn't touched by a test. If the arena goes ahead they become one.
const $ = s => document.querySelector(s);
const D = AL_DATA, WORLD = { size: 17.4, top: 13 };
const A = {
  title: 'Battle ground test', pick: 'Pick your suit', open: 'Open a battle ground', join: 'Join the battle ground',
  openNote: 'You get a link to send. Whoever opens it joins you.', joinNote: 'Someone is waiting for you in there.',
  link: 'Send this link', linkNote: 'It works for one other player. Stay on this page while they open it.', copy: 'Copy link', copied: 'Copied', play: 'Go in', linkBtn: 'Link', suitN: 'Suit {n}',
  waiting: 'Waiting for the other player', joining: 'Connecting…', lost: 'Lost the connection. Trying again…', full: 'Two players are already in this battle ground.', newOne: 'Open a new one', came: 'The other player is here!', left: 'The other player left',
  you: 'You', them: 'Them', score: 'You {a} · Them {b}', down: 'Repairs!', got: 'Down!', blocked: 'BLOCKED', fly: 'Fly', jump: 'Jump', fire: 'Fire', swing: 'Swing', fart: 'Fart', throw: 'Throw', shield: 'Shield',
  smooth: 'Smooth', okay: 'Okay', choppy: 'Choppy', direct: 'Straight to them', server: 'Through our server', delay: '{n} ms there and back', hz: '{n} updates a second', wait: 'Longest wait {n} ms', noGL: 'This needs a newer browser.', ok: 'OK', armor: 'armor {n}',
};
const w_ = (k, o = {}) => (A[k] || k).replace(/\{(\w+)\}/g, (_, n) => o[n]);
const HURT = 1.5;           // times what a practice robot's hit takes: at 3 a trooper's blaster ended a round in three seconds
const REPAIR = 3;           // seconds on his back before he's up again
const SPOTS = [[0, 9, Math.PI], [0, -9, 0], [9, 0, -Math.PI / 2], [-9, 0, Math.PI / 2]];
const q = new URLSearchParams(location.search);
let room = (q.get('arena') || '').replace(/[^a-z0-9]/g, '').slice(0, 20), NET = null, H = null, SUIT = null, foes = new Map(), netState = '';

// ---------- Sound ----------
const DEV = SaveFiles.split('armor-lab', ['sound', 'seenHelp', 'zoom']); let sound = DEV.settings().sound !== false;
const tone = RDG.sound({ on: () => sound, type: 'square', vol: .04 });
const SFX = {
  fire: () => tone(880, .08, 'square', 0, .03, 300), swing: () => tone(200, .12, 'triangle', 0, .05, 500), block: () => { tone(1500, .12); tone(2200, .1, 'square', .04); }, hit: () => tone(110, .2, 'sawtooth', 0, .05, 60),
  thud: () => tone(70, .3, 'sawtooth', 0, .07, 40), jump: () => tone(300, .12, 'square', 0, .04, 600), join: () => [523, 659, 784].forEach((f, i) => tone(f, .12, 'square', i * .09)), down: () => [784, 659, 523, 392].forEach((f, i) => tone(f, .14, 'square', i * .1)),
  fart: () => { for (let i = 0; i < 8; i++) tone(70 + Math.random() * 45, .08, 'sawtooth', i * .055, .07, 50); },
};
const showSound = () => { $('#soundBtn').textContent = sound ? '🔔' : '🔕'; $('#soundBtn').setAttribute('aria-label', sound ? 'Sound: on' : 'Sound: off'); };
$('#soundBtn').addEventListener('click', () => { sound = !sound; showSound(); }); showSound();

// ---------- Suits ----------
const has = (list, v, or) => list.includes(v) ? v : or, ids = l => l.map(x => x.id);
// A suit from a save or another browser, built up again from only what a
// suit can have: known shapes and paints, sizes a suit could be.
function cleanSuit(raw) {
  const s = AL.newSuit(1); if (!raw || typeof raw !== 'object') return AL.styleSuit('power', 1);
  const num = v => typeof v === 'number' && isFinite(v), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const fin = x => ({ mat: has(ids(D.MATS), x?.mat, 'steel'), paint: has(ids(D.PAINTS), x?.paint, 'none'), wear: has(D.WEARS, x?.wear, 'shiny'), light: has(ids(D.LIGHTS), x?.light, 'cyan') });
  const part = c => {
    c = FORGE.clean(c && JSON.parse(JSON.stringify(c))); if (!c) return null;
    for (const k of ['w', 'h', 'd']) c.base[k] = lim(c.base[k], .004, 1); if (c.neck !== undefined && !num(c.neck)) delete c.neck;
    for (const p of c.parts) { p.s = p.s.map(v => lim(v, .05, 12)); for (const k of ['t', 'lift', 'turn']) if (p[k] !== undefined && !num(p[k])) delete p[k]; if (num(p.t)) p.t = lim(p.t, 0, 4); if (num(p.lift)) p.lift = lim(p.lift, -.1, .1); if (p.fin) { const f = fin(p.fin); p.fin = Object.fromEntries(Object.keys(p.fin).filter(k => f[k]).map(k => [k, f[k]])); } if (p.role) p.role = has(['m', 't', 'g', 'l', 'd', 'o'], p.role, 'm'); }
    return c;
  };
  for (const p of D.PIECES) {
    const x = raw.pieces?.[p.id]; if (!x) continue; const o = { ...fin(x), shape: x.shape === 'custom' ? 'custom' : D.shape(p.id, x.shape).id };
    if (o.shape === 'custom' && !(MAKE.has(p.id) && (o.custom = part(x.custom)))) o.shape = 'none'; s.pieces[p.id] = o;
  }
  // an old weapon comes as the nearest made one, so there's one way to fire
  for (const h of D.HANDS) {
    const v = raw.weapons?.[h], id = 'w-' + h; if (!v || v === 'none') continue;
    const c = v === 'custom' ? part(raw.made?.[id]?.custom) : D.weapon(v) && FORGE.preset(MAKE.opensAs(id, v), id); if (!c) continue;
    s.weapons[h] = 'custom'; s.made[id] = { shape: 'custom', ...fin(v === 'custom' ? raw.made[id] : raw.pieces?.chest), custom: c };
  }
  s.buddy = 'none'; return s;   // no buddies in the test
}
function mySuits() {
  const out = []; SaveFiles.list('armor-lab').forEach((f, i) => { if (!f) return; (DEV.load(i + 1).suits || []).forEach(x => out.push({ name: w_('suitN', { n: x.n }), pic: x.pic, suit: () => cleanSuit(x) })); });
  for (const k of Object.keys(D.STYLES)) out.push({ name: t('styles.' + k), suit: () => cleanSuit(AL.styleSuit(k, 1)) });
  return out;
}

// ---------- Cards ----------
const CARD = RDG.card({}), url = () => location.origin + location.pathname + '?arena=' + room + (q.has('server') ? '&server' : '');
let picks = [], at = 0;
function startCard() {
  picks = mySuits();
  CARD.open(`<h2 id="cardTitle">${w_('title')}</h2><p>${w_(room ? 'joinNote' : 'openNote')}</p><h3>${w_('pick')}</h3><div class="suitpick">${picks.map((p, i) => `<button type="button" data-suit="${i}" aria-pressed="${i === at}">${p.pic ? `<img src="${SaveFiles.esc(p.pic)}" alt="">` : ''}<span>${SaveFiles.esc(p.name)}</span></button>`).join('')}</div><div class="row"><button class="btn go" type="button" data-act="in">${w_(room ? 'join' : 'open')}</button></div>`, { esc: false });
}
function linkCard() { CARD.open(`<h2 id="cardTitle">${w_('link')}</h2><p>${w_('linkNote')}</p><input class="linkbox" readonly value="${url()}" aria-label="${w_('link')}"><div class="row"><button class="btn" type="button" data-act="copy">${w_('copy')}</button><button class="btn go" type="button" data-act="close">${w_('play')}</button></div>`); }
$('#card').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.suit) { at = +d.suit; document.querySelectorAll('[data-suit]').forEach((x, i) => x.setAttribute('aria-pressed', i === at)); return; }
  if (d.act === 'close') return CARD.close();
  if (d.act === 'copy') { const box = $('.linkbox'); try { await navigator.clipboard.writeText(box.value); } catch (x) { box.select(); document.execCommand('copy'); } b.textContent = w_('copied'); return; }
  if (d.act === 'new') { location.href = location.pathname; return; }
  if (d.act === 'in') { const mine = !room; if (mine) { room = LIVE.code(); history.replaceState(null, '', url()); } CARD.close(); enter(picks[at].suit()); if (mine) linkCard(); }
});
$('#linkBtn').textContent = w_('linkBtn'); $('#linkBtn').addEventListener('click', linkCard);
let msgT = 0;
function msg(text, ms = 3000) { const m = $('#msg'); m.textContent = text; m.hidden = !text; clearTimeout(msgT); if (ms && text) msgT = setTimeout(() => { m.hidden = true; }, ms); }
let popT = 0;
function pop(text, x, y, z, cls = '') { const p = AL3D.hall.screen(x, y, z); if (!p.on) return; const el = $('#pop'); el.textContent = text; el.className = 'pop ' + cls; el.hidden = false; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(popT); popT = setTimeout(() => { el.hidden = true; }, 700); }

// ---------- In the hall ----------
const stick = RDG.stick('#pad', '#knob'), btns = RDG.buttons({ a: w_('jump'), b: w_('fire'), x: w_('shield') }); btns.el.hidden = true;
function enter(suit) {
  SUIT = suit; const stats = AL.stats(suit); AL3D.mode = 'hall'; AL3D.hall.reset(); AL3D.hall.setSuit(suit, stats);
  H = { stats, body: AL.newBody(stats), shots: [], news: [], nid: 0, made: {}, cd: {}, swing: -1, aimT: 0, shield: false, down: 0, lostTo: 0, sentAt: 0 };
  for (const h of D.HANDS) { const m = suit.weapons[h] === 'custom' && suit.made['w-' + h]; if (m) { const a = FORGE.arm(m.custom); H.made[h] = { ...a, c: m.custom, cd: a.guns.map(() => 0), every: .32 + FORGE.weigh(m.custom, m, D.mat).kg * .05 }; H.cd[h] = 0; } }
  stand(room && !NET && q.get('arena') ? 1 : 0);
  const all = Object.values(H.made), g = all.flatMap(m => m.guns);
  btns.label('a', w_(stats.canFly ? 'fly' : 'jump')); btns.label('b', w_(!g.length ? 'swing' : g.every(x => x.gun.gas) ? 'fart' : 'fire')); btns.label('x', stats.shield ? w_('shield') : '');
  btns.el.hidden = false; $('#hud').hidden = $('#net').hidden = $('#linkBtn').hidden = false; $('#pad').hidden = !matchMedia('(pointer: coarse)').matches;
  NET = LIVE.open({ room, hello: { v: 1, suit }, max: 2, server: q.has('server'), on: {
    state(s) { netState = s; if (s === 'full') { CARD.open(`<h2 id="cardTitle">${w_('title')}</h2><p>${w_('full')}</p><div class="row"><button class="btn go" type="button" data-act="new">${w_('newOne')}</button></div>`, { esc: false }); } },
    join(id, hello) {
      let s = cleanSuit(hello?.suit), st = AL.stats(s);
      try { AL3D.hall.setRival(id, s, st); } catch (e) { s = AL.styleSuit('power', 1); st = AL.stats(s); AL3D.hall.setRival(id, s, st); }
      foes.set(id, { id, suit: s, stats: st, track: LIVE.track(), done: new Set(), hp: st.hp, lost: 0, body: AL.newBody(st), swing: -1, aim: 0, shield: false, seen: false }); SFX.join(); msg(w_('came'));
      if (CARD.isOpen() && $('.linkbox')) CARD.close();
    },
    leave(id) { AL3D.hall.setRival(id, null); foes.delete(id); msg(w_('left')); }, news: readNews,
  } });
}
function stand(i) { const [x, z, yaw] = SPOTS[i]; Object.assign(H.body, { x, z, y: 0, vx: 0, vy: 0, vz: 0, yaw, ground: true, hp: H.stats.hp, down: false }); AL3D.hall.behind(H.body); }

// What goes out: [x, y, z, yaw, vx, vy, vz, flags, armor, times down], and
// what he did lately. Direct news can go missing, so each thing he did is in
// every message for a third of a second, with its own number.
const r2 = v => Math.round(v * 100) / 100;
function makeNews() {
  const b = H.body, at = performance.now(); H.news = H.news.filter(n => at - n.at < 350 || !n.sent); for (const n of H.news) n.sent = true;
  return { b: [b.x, b.y, b.z, b.yaw, b.vx, b.vy, b.vz].map(r2).concat([(b.ground ? 1 : 0) | (b.jets ? 2 : 0) | (b.gliding ? 4 : 0) | (H.shield ? 8 : 0) | (H.down ? 16 : 0) | (H.aimT > 0 ? 32 : 0), Math.ceil(b.hp), H.lostTo]), a: H.news.map(n => n.a) };
}
const did = (...a) => H.news.push({ at: performance.now(), a: [H.nid++, ...a] });
const nums = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e4);
const LOOKS = ['me', 'glow', 'dart', 'lob'];
function readNews(id, d, t) {
  const f = foes.get(id); if (!f || !d || !nums(d.b, 10)) return;
  f.track.push(t, d.b); f.seen = true;
  if (!Array.isArray(d.a)) return;
  for (const a of d.a.slice(0, 40)) {
    if (!nums(a, 1) || f.done.has(a[0])) continue; f.done.add(a[0]); if (f.done.size > 400) f.done = new Set([...f.done].slice(-200));
    if (a[1] === 's' && Array.isArray(a[2])) for (const s of a[2].slice(0, 24)) { if (!nums(s, 11)) continue; f.aim = .25; H.shots.push(AL.shot(...s.slice(0, 6), { from: id, dmg: Math.min(3, Math.max(1, s[6])), grav: s[7], look: LOOKS[s[8]] || 'me', lob: s[8] === 3, big: Math.min(2.5, s[9]), r: .12 * Math.max(1, Math.min(2.5, s[9])), life: Math.min(4, s[10]) })); }
    else if (a[1] === 'w' && nums(a.slice(2), 2)) { f.swing = 0; SFX.swing(); if (!H.down && AL.melee(f.body, { reach: Math.min(4, a[2]) }, [{ x: H.body.x, y: H.body.y, z: H.body.z, r: .6 }]).length) ouch(Math.min(3, a[3]), f.body); }
    else if (a[1] === 'g' && nums(a.slice(2), 4)) { cloud(a[2], a[3]); if (!H.down && Math.hypot(H.body.x - a[2], H.body.z - a[3]) < Math.min(4, a[4]) && H.body.y < 2.5) ouch(Math.min(3, a[5]), null); }
    else if (a[1] === 'k') { SFX.down(); pop(w_('got'), f.body.x, f.body.y + 2.2, f.body.z, 'hit'); }
  }
}
function cloud(x, z) { SFX.fart(); AL3D.hall.burst({ x, y: .6, z }, 60, 'gas'); }
// hit by a blade or a cloud: a shield up toward it stops the blade
function ouch(dmg, from) {
  const b = H.body, f = AL.facing(b.yaw);
  if (from && H.shield) { const dx = from.x - b.x, dz = from.z - b.z, l = Math.hypot(dx, dz) || 1; if ((f.x * dx + f.z * dz) / l > .4) { SFX.block(); pop(w_('blocked'), b.x, b.y + 2, b.z, 'block'); return; } }
  b.hp = Math.max(0, b.hp - AL.HIT * dmg * HURT); SFX.hit(); AL3D.hall.shake(.12); pop('-' + AL.HIT * dmg * HURT, b.x, b.y + 2, b.z, 'ouch');
}

function fire(hand) {
  const m = H.made[hand]; if (!m) return; const b = H.body, f = AL.facing(b.yaw), S_ = Math.sin(b.yaw), C_ = Math.cos(b.yaw), turn = v => [v[0] * C_ + v[2] * S_, v[1], v[2] * C_ - v[0] * S_];
  if (m.dmg && H.cd[hand] <= 0) { H.cd[hand] = m.every; if (hand !== 'left') H.swing = 0; SFX.swing(); did('w', r2(m.reach), m.dmg); }
  let aim = null, best = 30; for (const o of foes.values()) { if (!o.seen || o.body.down) continue; const dx = o.body.x - b.x, dz = o.body.z - b.z, d = Math.hypot(dx, dz); if (d > 1 && d < best && (f.x * dx + f.z * dz) / d > .82) { best = d; aim = [o.body.x, o.body.y + 1.2, o.body.z]; } }
  const out = [], shove = [0, 0, 0]; let heard = false;
  m.guns.forEach((g, i) => {
    if (m.cd[i] > 0) return; const G_ = g.gun; m.cd[i] = G_.every * (.9 + Math.random() * .2);
    const l = MAKE.ahead(m.c, g.at), o = MAKE.HOLD[hand], p = turn([o[0] + l[0], o[1] + l[1], o[2] + l[2]]), from = [b.x + p[0], Math.max(.1, b.y + p[1]), b.z + p[2]], ld = MAKE.ahead(m.c, g.dir), d = turn(ld);
    if (G_.gas) { const x = from[0] + d[0] * G_.range, z = from[2] + d[2] * G_.range; cloud(x, z); did('g', r2(x), r2(z), r2(G_.radius * Math.min(1.6, g.big)), G_.dmg); d.forEach((k, n) => { shove[n] += k * G_.kick * g.big; }); return; }
    let v = d.map(k => k * G_.speed); if (G_.lob && ld[2] > .7) v[1] += G_.speed * .4;
    if (aim && ld[2] > .85) { const w = aim.map((k, n) => k - from[n]), tt = Math.hypot(w[0], w[2]) / G_.speed; v = [w[0] / tt, w[1] / tt + AL.G * G_.grav * tt / 2, w[2] / tt]; }
    const look = Math.max(0, LOOKS.indexOf(G_.look)), big = Math.max(.6, g.big), dmg = G_.dmg + (g.big > 1.4 ? 1 : 0), life = m.guns.length > 8 ? 1.4 : 3;
    out.push([...from, ...v, dmg, G_.grav, look, big, life].map(r2));
    H.shots.push(AL.shot(...from, ...v, { from: 'me', dmg, grav: G_.grav, look: G_.look, lob: !!G_.lob, big, r: .12 * Math.max(1, big), life }));
    d.forEach((k, n) => { shove[n] += k * G_.kick * g.big * g.big; }); if (!heard) { heard = true; SFX.fire(); H.aimT = .25; }
  });
  if (out.length) did('s', out); if (shove.some(k => k)) AL.kick(b, H.stats, shove, 1);
}

// ---------- Controls: the standard ----------
const held = new Set(); let jumpHit = false;
addEventListener('keydown', e => { if (e.target.closest?.('input')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!H || CARD.isOpen()) return; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault(); if (k === ' ' && !e.repeat) jumpHit = true; held.add(k); });
addEventListener('keyup', e => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => held.clear());
let look = 0; RDG.pad({ standard: true, stick, l: 'q', r: 'e', look: x => { look = x; } }); RDG.noZoom(() => !!H && !CARD.isOpen(), ['#pad', btns.el]);

// ---------- A moment ----------
function step(dt, now) {
  const b = H.body, up = !CARD.isOpen(), key = k => up && held.has(k); let f = 0, r = 0;
  if (key('ArrowUp') || key('w')) f++; if (key('ArrowDown') || key('s')) f--; if (key('ArrowRight') || key('d')) r++; if (key('ArrowLeft') || key('a')) r--; if (up && stick.on) { f = -stick.y; r = stick.x; }
  if (H.down) { f = r = 0; }
  const cy = AL3D.hall.camYaw(); let mx = -Math.sin(cy) * f + Math.cos(cy) * r, mz = -Math.cos(cy) * f - Math.sin(cy) * r; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const ev = AL.stepBody(b, { mx, mz, jump: !H.down && key(' '), jumpHit: !H.down && jumpHit }, H.stats, dt, WORLD); jumpHit = false;
  if (ev.includes('jump')) SFX.jump(); if (ev.includes('thud')) { SFX.thud(); AL3D.hall.shake(.25); }
  H.shield = !H.down && key('c') && H.stats.shield > 0; if (!H.down && key('x') && !H.shield) for (const h of ['right', 'mount', 'left']) fire(h);
  for (const h in H.made) { H.cd[h] = Math.max(0, H.cd[h] - dt); H.made[h].cd = H.made[h].cd.map(k => Math.max(0, k - dt)); }
  if (H.swing >= 0 && (H.swing += dt / .35) >= 1) H.swing = -1; H.aimT = Math.max(0, H.aimT - dt);
  // the others, where they were a moment ago
  for (const o of foes.values()) {
    const s = o.track.at(now); if (!s) continue; const B = o.body, was = B.down;
    Object.assign(B, { x: s[0], y: Math.max(0, s[1]), z: s[2], yaw: s[3], vx: s[4], vy: s[5], vz: s[6], ground: !!(s[7] & 1), jets: s[7] & 2 ? 1 : 0, gliding: !!(s[7] & 4), down: !!(s[7] & 16), hp: s[8] }); B.t += dt;
    o.shield = !!(s[7] & 8); o.hp = s[8]; o.lost = s[9]; if (s[7] & 32) o.aim = .1; o.aim = Math.max(0, o.aim - dt); if (o.swing >= 0 && (o.swing += dt / .35) >= 1) o.swing = -1; void was;
  }
  for (const s of H.shots) {
    AL.stepShot(s, dt, WORLD); const mine = s.from === 'me';
    if (s.dead) { if (s.lob && s.floor) { AL3D.hall.burst({ x: s.x, y: .2, z: s.z }, 40, 'smoke'); SFX.thud(); if (!mine && !H.down && Math.hypot(b.x - s.x, b.z - s.z) < 2.4 && b.y < 2) ouch(s.dmg, null); } continue; }
    if (mine) { for (const o of foes.values()) if (o.seen && !o.body.down && AL.touches(s, o.body.x, o.body.y, o.body.z, .45, 1.85)) { s.dead = true; AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 12); break; } }
    else if (!H.down && AL.touches(s, b.x, b.y, b.z, .45, 1.85)) {
      const d = s.dmg; s.dmg *= HURT;
      if (AL.hitSuit(b, H.stats, s, H.shield) === 'block') { s.dmg = d; SFX.block(); pop(w_('blocked'), b.x, b.y + 2, b.z, 'block'); AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 16); did('s', [[s.x, s.y, s.z, s.vx, s.vy, s.vz, d, s.grav, Math.max(0, LOOKS.indexOf(s.look)), s.big || 1, 3].map(r2)]); }
      else { SFX.hit(); AL3D.hall.shake(.12); pop('-' + AL.HIT * d * HURT, b.x, b.y + 2, b.z, 'ouch'); }
    }
  }
  H.shots = H.shots.filter(s => !s.dead); if (H.shots.length > 200) H.shots.splice(0, H.shots.length - 200);
  if (H.down) { H.down -= dt; if (H.down <= 0) { H.down = 0; let far = 0, best = -1; SPOTS.forEach(([x, z], i) => { const d = Math.min(...[...foes.values()].map(o => Math.hypot(o.body.x - x, o.body.z - z)), 99); if (d > best) { best = d; far = i; } }); stand(far); } }
  else if (b.hp <= 0) { H.down = REPAIR; b.down = true; H.lostTo++; H.shield = false; did('k'); SFX.down(); msg(w_('down'), REPAIR * 1000); AL3D.hall.burst({ x: b.x, y: 1.2, z: b.z }, 60); }
  AL3D.hall.frame(dt, { body: b, shield: H.shield, swing: H.swing, aim: H.aimT > 0 ? 1 : 0, robots: [], targets: [], loose: [], shots: H.shots, look: look || (key('q') ? -1 : 0) + (key('e') ? 1 : 0), rivals: [...foes.values()].filter(o => o.seen).map(o => ({ id: o.id, body: o.body, shield: o.shield, swing: o.swing, aim: o.aim > 0 ? 1 : 0 })) }, now);
}
let hudT = 0;
function hud(now) {
  if (now - hudT < 200) return; hudT = now; const o = [...foes.values()][0], b = H.body;
  const bar = (k, v, txt) => { $('#' + k + 'F').style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'; $('#' + k + 'L').textContent = txt; };
  bar('hp', b.hp / H.stats.hp, `${w_('you')} · ${w_('armor', { n: Math.ceil(b.hp) })}`); $('#foeM').hidden = !o; if (o) bar('foe', o.hp / o.stats.hp, `${w_('them')} · ${w_('armor', { n: Math.max(0, Math.ceil(o.hp)) })}`);
  $('#tally').textContent = w_('score', { a: o ? o.lost : 0, b: H.lostTo });
  const n = $('#net'); if (!o) { n.textContent = w_(netState === 'in' ? 'waiting' : netState || 'joining'); return; }
  const p = NET.report(o.id); if (!p) return;
  // how it looks on screen is the longest wait and the updates, not the delay
  const word = p.wait > 400 || p.hz < 5 || p.delay > 400 ? 'choppy' : p.wait > 180 || p.delay > 180 ? 'okay' : 'smooth';
  n.innerHTML = `<b>${w_(word)}</b>\n${w_(p.way)}\n${p.delay === null ? '' : w_('delay', { n: p.delay }) + '\n'}${w_('hz', { n: p.hz })}\n${w_('wait', { n: p.wait ?? 0 })}`;
}
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!H || AL3D.lost) return; try { step(dt, performance.now()); NET.send(makeNews); hud(now); } catch (e) { console.error(e); } }
let started = false;
const go = () => { if (started) return; started = true; if (!window.AL3D?.ok) { CARD.open(`<h2 id="cardTitle">${w_('title')}</h2><p>${w_('noGL')}</p><div class="row"><a class="btn go" href="../">${w_('ok')}</a></div>`, { esc: false }); return; } AL3D.mode = 'title'; requestAnimationFrame(frame); startCard(); };
addEventListener('al3d', go); if (window.AL3D) go(); setTimeout(go, 5000);
