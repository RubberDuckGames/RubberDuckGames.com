// The arena (23 Dec; Randi: "a sharable link to a battle ground and whoever
// has it can join the arena", "different arnas like paint ball courses and
// games"): up to four suits and their buddies on a course (courses.js),
// playing a game (match.js), joined by a code or a link (live.js).
//
// Each browser runs its own suit and is the only judge of what hits it: a
// shot is sent once, flies on every screen, and whoever it reaches says so,
// and who did it. So a shield that's up on his screen always blocks, however
// slow the line. One browser, the host, keeps the score and the flags.
const $ = s => document.querySelector(s);
const D = AL_DATA, WORLD = { size: 17.4, top: 13, boxes: [] };
const A = {
  title: 'Battle a friend', pick: 'Pick your suit', open: 'Open the battle', join: 'Join the battle', joinNote: 'Someone is waiting for you in there.',
  link: 'Bring your friends', codeNote: 'They tap the crossed swords in Armor Lab and type this code:', linkNote: 'Or send this link. Up to four can play.', haveCode: 'Got a code?', codeBox: 'Code from your friend', codeGo: 'Join', codeBad: 'That code doesn\'t look right. It has 6 letters and numbers.', noSuits: 'Your own suits not here? Open Armor Lab where you made them, tap the crossed swords, and type {code}.',
  orOpen: 'Or start a battle', where: 'Where', game: 'Game', teams: 'Teams', solo: 'Everyone for themselves', copy: 'Copy link', copied: 'Copied', play: 'Go in', linkBtn: 'Code', gameBtn: 'Game', change: 'Change the game', changeGo: 'Start it', suitN: 'Suit {n}', close: 'Close',
  courses: { hall: 'Hall', paintball: 'Paintball', castle: 'Castles', warehouse: 'Warehouse' },
  games: { battle: 'Battle', flag: 'Capture the flag', middle: 'Hold the middle', horde: 'Zombies' }, gameNotes: { battle: 'Knock out the others. First to {n}.', flag: 'Bring their flag back to yours. First to {n}.', middle: 'Stand in the yellow ring alone. First to {n} seconds.', horde: 'All together against the zombies. When a friend goes down, stand close to get them up.' },
  wave: 'Wave {n}', waveLeft: '{n} left', waveNext: 'Next wave in {n}', waveClear: 'Wave cleared! Armor mended.', help: '{s} is down! Stand close to help.', holdOn: 'Hold on! A friend can get you up.', upAgain: '{s} is back up!', youUp: 'You\'re back up!', hordeOver: 'You got to wave {n}!', hordeDowned: '{n} zombies knocked down together.',
  waiting: 'Waiting for friends', joining: 'Connecting…', lost: 'Lost the connection. Trying again…', full: 'Four players are already in this battle.', newOne: 'Start a new one', came: 'Player {n} is here!', someone: 'Someone is here!', left: 'Player {n} left',
  side: ['Blue', 'Red', 'Green', 'Purple'], you: 'You', to: 'to {n}', down: 'Repairs!', got: 'Down!', knocked: '{a} got {b}!', blocked: 'BLOCKED', fly: 'Fly', jump: 'Jump', fire: 'Fire', swing: 'Swing', fart: 'Fart', throw: 'Throw', shield: 'Shield',
  taken: '{s} has the flag!', yourflag: 'You have the flag! Run home!', dropped: 'The {s} flag is down!', back: 'The {s} flag is home.', scored: '{s} scores!', won: '{s} wins!', youwon: 'You win!', again: 'New game!', soon: 'The next one starts in a moment.', held: '{s} has the middle', fought: 'Fight for the middle!',
  smooth: 'Smooth', okay: 'Okay', choppy: 'Choppy', direct: 'Straight to them', server: 'Through our server', delay: '{n} ms there and back', hz: '{n} updates a second', wait: 'Longest wait {n} ms', netTip: 'How smooth it is', noGL: 'This needs a newer browser.', ok: 'OK', armor: 'Armor {n}',
};
const w_ = (k, o = {}) => (k.split('.').reduce((q, p) => q?.[p], A) ?? k).replace(/\{(\w+)\}/g, (_, n) => o[n]);
const HURT = 1.5;           // times what a practice robot's hit takes: at 3 a trooper's blaster ended a round in three seconds
const HELP = 2.5, NEAR = 1.9, UP = .6, MEND = .4;   // against the zombies: seconds beside a friend to get them up, how close, the armor they get back, and what a rest mends
const flash = (kind, id) => { if (AL3D.hall.flare(kind, id) && !id) tone(kind === 'hit' ? 523 : kind === 'block' ? 1046 : 784, kind === 'hit' ? .28 : .14, 'sine', 0, .03, kind === 'hit' ? 262 : 1568); };
const REPAIR = 3;           // seconds on his back before he's up again
const q = new URLSearchParams(location.search);
let joined = q.has('arena');   // came to someone else's
let room = (q.get('arena') || '').replace(/[^a-z0-9]/g, '').slice(0, 20), NET = null, H = null, foes = new Map(), netState = '', opener = '';
let RULES = MATCH.clean({ game: 'battle', course: 'paintball' }), G = MATCH.make(RULES);

// ---------- Sound ----------
const DEV = SaveFiles.split('armor-lab', ['sound', 'seenHelp', 'zoom']); let sound = DEV.settings().sound !== false;
const tone = RDG.sound({ on: () => sound, type: 'square', vol: .04 });
const SFX = {
  pick: () => tone(660, .05), fire: () => tone(880, .08, 'square', 0, .03, 300), swing: () => tone(200, .12, 'triangle', 0, .05, 500), block: () => { tone(1500, .12); tone(2200, .1, 'square', .04); }, hit: () => tone(110, .2, 'sawtooth', 0, .05, 60),
  thud: () => tone(70, .3, 'sawtooth', 0, .07, 40), jump: () => tone(300, .12, 'square', 0, .04, 600), join: () => [523, 659, 784].forEach((f, i) => tone(f, .12, 'square', i * .09)), down: () => [784, 659, 523, 392].forEach((f, i) => tone(f, .14, 'square', i * .1)),
  flag: () => [659, 880].forEach((f, i) => tone(f, .14, 'square', i * .12)), score: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .13, 'square', i * .1)), win: () => [523, 523, 659, 784, 784, 1047].forEach((f, i) => tone(f, .16, 'square', i * .13)),
  groan: d => { const f = 85 + Math.random() * 50, v = .07 / (1 + d * .12); tone(f, .35, 'sawtooth', 0, v, f * 1.25); tone(f * 1.25, .6, 'sawtooth', .32, v, f * .7); }, wave: () => { tone(110, .5, 'sawtooth', 0, .06, 116); tone(82, .9, 'sawtooth', .45, .07, 78); }, rise: () => tone(90, .5, 'sawtooth', 0, .05, 45), crunch: () => { tone(180, .12, 'sawtooth'); tone(90, .2, 'square', .06); },
  pet: () => tone(1250, .06, 'square', 0, .018, 620),
  fart: () => { for (let i = 0; i < 8; i++) tone(70 + Math.random() * 45, .08, 'sawtooth', i * .055, .07, 50); },
};
const showSound = () => { $('#soundBtn').textContent = sound ? '🔔' : '🔕'; $('#soundBtn').setAttribute('aria-label', sound ? 'Sound: on' : 'Sound: off'); };
$('#soundBtn').addEventListener('click', () => { sound = !sound; showSound(); }); showSound();

// ---------- Suits ----------
// what he brings: an old weapon comes as the nearest made one, so there's one
// way to fire
function cleanSuit(raw) {
  const s = AL.cleanSuit(raw) || AL.styleSuit('power', 1), fin = s.pieces.chest;
  for (const h of D.HANDS) { const v = s.weapons[h], id = 'w-' + h; if (v === 'none' || v === 'custom') continue; s.weapons[h] = 'custom'; s.made[id] = { mat: fin.mat, paint: fin.paint, wear: fin.wear, light: fin.light, shape: 'custom', custom: FORGE.preset(MAKE.opensAs(id, v), id) }; }
  return s;
}
function mySuits() {
  const out = []; SaveFiles.list('armor-lab').forEach((f, i) => { if (!f) return; (DEV.load(i + 1).suits || []).forEach(x => out.push({ name: w_('suitN', { n: x.n }), pic: x.pic, suit: () => cleanSuit(x) })); });
  for (const k of Object.keys(D.STYLES)) out.push({ name: t('styles.' + k), suit: () => cleanSuit(AL.styleSuit(k, 1)) });
  return out;
}

// ---------- Cards ----------
const CARD = RDG.card({}), url = () => location.origin + location.pathname + '?arena=' + room + (q.has('server') ? '&server' : ''), esc = SaveFiles.esc;
// a code as typed, or a whole link pasted in
const roomIn = v => { const m = String(v).match(/arena=([a-z0-9]+)/i), c = (m ? m[1] : String(v).replace(/[^a-z0-9]/gi, '')).toLowerCase(); return c.length >= 6 && c.length <= 20 ? c : ''; };
const CODE = () => room.toUpperCase();
let picks = [], at = 0;
// where, what and sides: for opening one, and for the host to change it later
const rulesHtml = () => `<div id="rules"><p class="lab">${w_('where')}</p><div class="courses">${COURSES.IDS.map(k => `<button type="button" data-course="${k}" aria-pressed="${k === RULES.course}">${COURSES.map(k)}<span>${w_('courses.' + k)}</span></button>`).join('')}</div>
  <p class="lab">${w_('game')}</p><div class="opts">${MATCH.IDS.map(k => `<button class="pill" type="button" data-game="${k}" aria-pressed="${k === RULES.game}">${w_('games.' + k)}</button>`).join('')}</div>
  <p class="note">${w_('gameNotes.' + RULES.game, { n: MATCH.goal({ rules: RULES }) })}</p>
  ${MATCH.GAMES[RULES.game].teams ? '' : `<div class="opts">${[0, 1].map(k => `<button class="pill" type="button" data-teams="${k}" aria-pressed="${!!k === RULES.teams}">${w_(k ? 'teams' : 'solo')}</button>`).join('')}</div>`}</div>`;
function startCard() {
  picks = mySuits(); const own = picks.length > Object.keys(D.STYLES).length;
  CARD.open(`<h2 id="cardTitle">${w_('title')}</h2>${room ? `<p>${w_('joinNote')}</p>` : ''}<h3>${w_('pick')}</h3><div class="suitpick">${picks.map((p, i) => `<button type="button" data-suit="${i}" aria-pressed="${i === at}">${p.pic ? `<img src="${esc(p.pic)}" alt="">` : ''}<span>${esc(p.name)}</span></button>`).join('')}</div>${room && !own ? `<p class="note">${w_('noSuits', { code: `<b class="code">${CODE()}</b>` })}</p>` : ''}
    ${room ? `<div class="row"><button class="btn go" type="button" data-act="in">${w_('join')}</button></div>` : `<div class="way"><h3>${w_('haveCode')}</h3><div class="codeRow"><input class="linkbox" id="codeBox" type="text" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="${w_('codeBox')}"><button class="btn" type="button" data-act="code">${w_('codeGo')}</button></div><p class="note" id="codeNote" role="status"></p></div>
    <div class="way"><h3>${w_('orOpen')}</h3>${rulesHtml()}<div class="row"><button class="btn go" type="button" data-act="in">${w_('open')}</button></div></div>`}`, { esc: false });
}
function linkCard() { CARD.open(`<h2 id="cardTitle">${w_('link')}</h2><p>${w_('codeNote')}</p><p class="code big">${CODE()}</p><p>${w_('linkNote')}</p><input class="linkbox" readonly value="${url()}" aria-label="${w_('link')}"><div class="row"><button class="btn" type="button" data-act="copy">${w_('copy')}</button><button class="btn go" type="button" data-act="close">${w_('play')}</button></div>`); }
function gameCard() { RULES = { ...G.rules }; CARD.open(`<h2 id="cardTitle">${w_('change')}</h2>${rulesHtml()}<div class="row"><button class="btn" type="button" data-act="close">${w_('close')}</button><button class="btn go" type="button" data-act="change">${w_('changeGo')}</button></div>`); }
$('#card').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.suit) { at = +d.suit; SFX.pick(); document.querySelectorAll('[data-suit]').forEach((x, i) => x.setAttribute('aria-pressed', i === at)); return; }
  if (d.course || d.game || d.teams) { RULES = MATCH.clean({ ...RULES, ...(d.course ? { course: d.course } : d.game ? { game: d.game, teams: MATCH.GAMES[RULES.game].teams ? false : RULES.teams } : { teams: d.teams === '1' }) }); SFX.pick(); $('#rules').outerHTML = rulesHtml(); $(`#rules [data-${d.course ? 'course' : d.game ? 'game' : 'teams'}="${d.course || d.game || d.teams}"]`)?.focus({ preventScroll: true }); return; }
  if (d.act === 'close') return CARD.close();
  if (d.act === 'copy') { const box = $('.linkbox'); try { await navigator.clipboard.writeText(box.value); } catch (x) { box.select(); document.execCommand('copy'); } b.textContent = w_('copied'); return; }
  if (d.act === 'code') { const c = roomIn($('#codeBox').value); if (!c) { $('#codeNote').textContent = w_('codeBad'); return; } room = c; joined = true; CARD.close(); return enter(picks[at].suit()); }
  if (d.act === 'new') { location.href = location.pathname; return; }
  if (d.act === 'change') { CARD.close(); if (!hosting()) return; const n = G.n + 1, slots = G.slots; G = Object.assign(MATCH.make(RULES), { slots, n }); played(); did('e', 'again'); announce('again'); return; }
  if (d.act === 'in') { const mine = !room; if (mine) { room = LIVE.code(); history.replaceState(null, '', url()); G = MATCH.make(RULES); } CARD.close(); enter(picks[at].suit()); if (mine) linkCard(); }
});
$('#linkBtn').textContent = w_('linkBtn'); $('#linkBtn').addEventListener('click', linkCard); $('#gameBtn').textContent = w_('gameBtn'); $('#gameBtn').addEventListener('click', gameCard);
let msgT = 0;
function msg(text, ms = 3000) { const m = $('#msg'); m.textContent = text; m.hidden = !text; clearTimeout(msgT); if (ms && text) msgT = setTimeout(() => { m.hidden = true; }, ms); }
let popT = 0;
function pop(text, x, y, z, cls = '') { const p = AL3D.hall.screen(x, y, z); if (!p.on) return; const el = $('#pop'); el.textContent = text; el.className = 'pop ' + cls; el.hidden = false; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(popT); popT = setTimeout(() => { el.hidden = true; }, 700); }

// ---------- Who's who ----------
// Away: a card is open (the invite, most of all), so he can't see or move.
// Nothing hits him and he can't score; the zombies wait if nobody's playing.
// (24 Dec, from a play-test: they were hit while waiting on the invite.)
const AFTER = 2;            // seconds nothing hits him once it closes
const away = () => !H || CARD.isOpen() || H.safe > 0, off = o => o.body.away;
const ME = () => NET?.id || 'me', ids = () => [ME(), ...foes.keys()], hosting = () => !!NET && MATCH.host(ids(), opener) === ME() && (opener === ME() || G.slots[ME()] !== undefined);
const slot = id => G.slots[id], color = id => { const s = G.rules.game === 'horde' ? slot(id) ?? -1 : MATCH.sideOf(G, id); return s < 0 ? '#8fb3c8' : MATCH.COLORS[s]; }, sideName = s => G.rules.teams ? w_('side.' + s) : slot(ME()) === s ? w_('you') : w_('side.' + s), nameOf = id => id === ME() ? w_('you') : slot(id) === undefined ? '?' : w_('side.' + slot(id));

// ---------- In the arena ----------
const stick = RDG.stick('#pad', '#knob'), btns = RDG.buttons({ a: w_('jump'), b: w_('fire'), x: w_('shield') }); btns.el.hidden = true;
const dogOf = b => ({ x: b.x - .8, y: 0, z: b.z + .6, yaw: b.yaw, how: 'stand' });
let hello = null, sleptAt = 0;
// He went to another app, to send the link most likely, and the page stopped.
// Away long enough to be given up on, he comes back in as anyone would: whoever
// kept the score meanwhile still has it.
const GAVE = 6500;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { sleptAt = performance.now(); held.clear(); return; } if (!NET) return;
  const long = foes.size > 0 && performance.now() - sleptAt > GAVE; if (long) { joined = true; opener = ''; hello.opener = false; H.safe = AFTER; } NET.wake(long);
});
function enter(suit) {
  const stats = AL.stats(suit); AL3D.mode = 'hall'; AL3D.hall.reset(); AL3D.hall.setSuit(suit, stats);
  H = { stats, body: AL.newBody(stats), shots: [], loose: [], z: null, help: 0, night: false, news: [], nid: 0, made: {}, cd: {}, swing: -1, aimT: 0, shield: false, down: 0, lostTo: 0, kos: [], by: null, byT: 0, course: '', safe: 0, n: -1, seated: false, mT: 0, flies: AL.dogFlies(suit), pet: AL.petArm(suit) }; H.dog = dogOf(H.body);
  for (const h of D.HANDS) { const m = suit.weapons[h] === 'custom' && suit.made['w-' + h]; if (m) { const a = FORGE.arm(m.custom); H.made[h] = { ...a, c: m.custom, cd: a.guns.map(() => 0), every: .32 + FORGE.weigh(m.custom, m, D.mat).kg * .05 }; H.cd[h] = 0; } }
  const g = Object.values(H.made).flatMap(m => m.guns);
  btns.label('a', w_(stats.canFly ? 'fly' : 'jump')); btns.label('b', w_(!g.length ? 'swing' : g.every(x => x.gun.gas) ? 'fart' : 'fire')); btns.label('x', stats.shield ? w_('shield') : '');
  AL3D.hall.powerUp(); btns.el.hidden = false; $('#hud').hidden = $('#net').hidden = $('#linkBtn').hidden = false; $('#pad').hidden = !matchMedia('(pointer: coarse)').matches;
  hello = { v: 2, suit, opener: !joined };
  NET = LIVE.open({ room, hello, max: MATCH.MOST, server: q.has('server'), on: {
    state(s) { netState = s; if (s === 'full') CARD.open(`<h2 id="cardTitle">${w_('title')}</h2><p>${w_('full')}</p><div class="row"><button class="btn go" type="button" data-act="new">${w_('newOne')}</button></div>`, { esc: false }); },
    join(id, h) {
      let s = cleanSuit(h?.suit), st = AL.stats(s); if (h?.opener && joined) opener = id;
      try { AL3D.hall.setRival(id, s, st); } catch (e) { s = AL.styleSuit('power', 1); st = AL.stats(s); AL3D.hall.setRival(id, s, st); }
      const body = AL.newBody(st); foes.set(id, { id, stats: st, track: LIVE.track(), done: new Set(), hp: st.hp, body, dog: dogOf(body), flies: AL.dogFlies(s), buddy: s.buddy, swing: -1, aim: 0, shield: false, seen: false }); SFX.join(); msg(w_('someone'));
      if (CARD.isOpen() && $('.linkbox')) CARD.close();
    },
    leave(id) { const n = slot(id); AL3D.hall.setRival(id, null); foes.delete(id); if (id === opener) { opener = MATCH.host(ids(), ''); hello.opener = opener === ME(); } if (n !== undefined) msg(w_('left', { n: n + 1 })); }, news: readNews,
  } });
  if (!joined) opener = NET.id; played();
}
// a new game or a new course: everything's put out again
function played() {
  const night = horde(); if (H.course !== G.rules.course || H.night !== night) { H.course = G.rules.course; H.night = night; WORLD.boxes = COURSES.get(H.course).boxes; AL3D.hall.setCourse(H.course, night); H.seated = false; }
  if (H.n !== G.n || !H.z !== !night) { H.n = G.n; H.z = night ? HORDE.start(H.course) : null; H.loose = []; H.shots = []; H.seated = false; }
  if (!H.seated && slot(ME()) !== undefined) { H.seated = true; H.down = 0; stand(slot(ME())); } else if (!H.seated) stand(joined ? 1 : 0);
}
const horde = () => G.rules.game === 'horde';
// against the zombies everyone starts at the same end
function stand(i) { const S_ = COURSES.get(G.rules.course).spots, p = horde() ? [S_[i % 2 * 2][0] + (i > 1 ? 1.6 : 0), S_[i % 2 * 2][1]] : S_[i]; Object.assign(H.body, { x: p[0], z: p[1], y: 0, vx: 0, vy: 0, vz: 0, yaw: COURSES.facing(p), ground: true, hp: H.stats.hp, down: false }); H.dog = dogOf(H.body); AL3D.hall.behind(H.body); }
// back in after repairs: his team's end, or wherever's furthest from the rest
function backIn() {
  const s = COURSES.get(G.rules.course).spots, mine = slot(ME()) ?? 0, can = [0, 1, 2, 3].filter(i => !G.rules.teams || i % 2 === mine % 2), others = [...foes.values()].filter(o => o.seen && !MATCH.mates(G, ME(), o.id));
  let best = -1, at = can[0]; for (const i of can) { const d = Math.min(99, ...others.map(o => Math.hypot(o.body.x - s[i][0], o.body.z - s[i][1]))) + Math.random(); if (d > best) { best = d; at = i; } } stand(at);
}

// What goes out: [x, y, z, yaw, vx, vy, vz, flags, armor], what he did
// lately, and from the host the score. Direct news can go missing, so each
// thing he did is in every message for a third of a second, with its number.
const r2 = v => Math.round(v * 100) / 100, LOOKS = ['me', 'glow', 'dart', 'lob'];
function makeNews() {
  const b = H.body, at = performance.now(); H.news = H.news.filter(n => at - n.at < 350 || !n.sent); for (const n of H.news) n.sent = true;
  const o = { b: [b.x, b.y, b.z, b.yaw, b.vx, b.vy, b.vz].map(r2).concat([(b.ground ? 1 : 0) | (b.jets ? 2 : 0) | (b.gliding ? 4 : 0) | (H.shield ? 8 : 0) | (H.down ? 16 : 0) | (H.aimT > 0 ? 32 : 0) | (away() ? 64 : 0), Math.ceil(b.hp)]), a: H.news.map(n => n.a) };
  if (hosting() && at - H.mT > 150) { H.mT = at; o.m = MATCH.pack(G); if (H.z) o.z = HORDE.pack(H.z); } return o;
}
const did = (...a) => H.news.push({ at: performance.now(), a: [H.nid++, ...a] });
const nums = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e4);
const sendShots = l => { if (l.length) did('s', l.map(s => [s.x, s.y, s.z, s.vx, s.vy, s.vz, s.dmg, s.grav, Math.max(0, LOOKS.indexOf(s.look)), s.big || 1, Math.min(4, s.life)].map(r2))); };
function readNews(id, d, t) {
  const f = foes.get(id); if (!f || !d || !nums(d.b, 9)) return; f.track.push(t, d.b); f.seen = true;
  if (d.m && !hosting() && (id === MATCH.host(ids(), opener) || !opener)) { const m = MATCH.unpack(d.m); if (m) { G = m; played(); if (H.z && d.z) for (const [r, part] of HORDE.take(H.z, d.z)) piece(r, part, null); } }
  if (!Array.isArray(d.a)) return; const mate = MATCH.mates(G, ME(), id);
  for (const a of d.a.slice(0, 40)) {
    if (!nums(a, 1) || f.done.has(a[0])) continue; f.done.add(a[0]); if (f.done.size > 400) f.done = new Set([...f.done].slice(-200));
    if (a[1] === 's' && Array.isArray(a[2])) for (const s of (flash('fire', id), a[2].slice(0, 24))) { if (!nums(s, 11)) continue; f.aim = .25; H.shots.push(AL.shot(...s.slice(0, 6), { from: id, dmg: Math.min(3, Math.max(1, s[6])), grav: s[7], look: LOOKS[s[8]] || 'me', lob: s[8] === 3, big: Math.min(2.5, s[9]), r: .12 * Math.max(1, Math.min(2.5, s[9])), life: Math.min(4, s[10]) })); }
    else if (a[1] === 'w' && nums(a.slice(2), 2)) { f.swing = 0; SFX.swing(); flash('fire', id); if (!mate && !H.down && !away() && AL.melee(f.body, { reach: Math.min(4, a[2]) }, [{ x: H.body.x, y: H.body.y, z: H.body.z, r: .6 }]).length && clear(f.body)) ouch(Math.min(3, a[3]), f.body, id); }
    else if (a[1] === 'g' && nums(a.slice(2), 4)) { cloud(a[2], a[3]); if (!mate && !H.down && !away() && Math.hypot(H.body.x - a[2], H.body.z - a[3]) < Math.min(4, a[4]) && H.body.y < 2.5) ouch(Math.min(3, a[5]), null, id); }
    else if (a[1] === 'k') { const by = typeof a[2] === 'string' ? a[2] : ''; if (H.z) msg(w_('help', { s: nameOf(id) }), 5000); H.kos.push({ who: id, by }); SFX.down(); if (by === ME()) { SFX.score(); msg(w_('knocked', { a: nameOf(by), b: nameOf(id) })); } pop(w_('got'), f.body.x, f.body.y + 2.2, f.body.z, 'hit'); }
    // the zombies: a hit for the host to count, a blow for whoever it's for, and what they're up to
    else if (a[1] === 'z' && H.z && hosting() && nums(a.slice(2), 4)) hitZ(H.z.list.find(r => r.id === a[2]), Math.min(3, Math.max(0, a[3])), { x: Math.max(-1, Math.min(1, a[4])), z: Math.max(-1, Math.min(1, a[5])) });
    else if (a[1] === 'b' && H.z && a[2] === ME() && nums(a.slice(3), 4)) blow({ dmg: Math.min(3, Math.max(0, a[3])), x: Math.max(-1, Math.min(1, a[4])), z: Math.max(-1, Math.min(1, a[5])), up: Math.min(6, Math.max(0, a[6])) });
    else if (a[1] === 'f' && H.z && nums(a.slice(3), 2)) hordeFx(a[2], a[3], a[4]);
    else if (a[1] === 'u' && H.z) { SFX.join(); msg(w_('upAgain', { s: nameOf(id) })); }
    else if (a[1] === 'e' && typeof a[2] === 'string') announce(a[2], a[3]);
  }
}
// no wall between the two of us, for a blade
const clear = p => COURSES.cut({ x: p.x, y: p.y + 1.1, z: p.z }, { x: H.body.x, y: H.body.y + 1.1, z: H.body.z }, WORLD.boxes) === null;
// what the host says happened
function announce(k, x) {
  const s = typeof x === 'number' ? sideName(Math.max(0, Math.min(3, x | 0))) : nameOf(String(x)), mySide = MATCH.sideOf(G, ME());
  if (k === 'over') { SFX.down(); CARD.open(`<h2 id="cardTitle">${w_('hordeOver', { n: Math.floor(+x || 0) })}</h2><p class="final">${w_('hordeDowned', { n: H.z?.downed || 0 })}</p><p>${w_('soon')}</p><div class="row"><button class="btn go" type="button" data-act="close">${w_('close')}</button></div>`); return; }
  if (k === 'taken') { SFX.flag(); msg(w_(x === ME() ? 'yourflag' : 'taken', { s: nameOf(String(x)) })); } else if (k === 'dropped' || k === 'back') { SFX.flag(); msg(w_(k, { s: w_('side.' + (x === 1 ? 1 : 0)).toLowerCase() })); } else if (k === 'scored') { SFX.score(); msg(w_('scored', { s })); }
  else if (k === 'won') { SFX.win(); CARD.open(`<h2 id="cardTitle">${x === mySide ? w_('youwon') : w_('won', { s })}</h2><div class="final">${scoreRows()}</div><p>${w_('soon')}</p><div class="row"><button class="btn go" type="button" data-act="close">${w_('close')}</button></div>`); } else if (k === 'again') { if (CARD.isOpen() && $('.final')) CARD.close(); SFX.join(); msg(w_('again')); }
}
function cloud(x, z) { SFX.fart(); AL3D.hall.burst({ x, y: .6, z }, 60, 'gas'); }
function blamed(id) { H.by = id; H.byT = 8; }
// hit by a blade, a bomb or a cloud: a shield up toward a blade stops it
function ouch(dmg, from, id) {
  const b = H.body, f = AL.facing(b.yaw);
  if (from && H.shield) { const dx = from.x - b.x, dz = from.z - b.z, l = Math.hypot(dx, dz) || 1; if ((f.x * dx + f.z * dz) / l > .4) { SFX.block(); flash('block'); pop(w_('blocked'), b.x, b.y + 2, b.z, 'block'); return; } }
  blamed(id); b.hp = Math.max(0, b.hp - AL.HIT * dmg * HURT); SFX.hit(); flash('hit'); AL3D.hall.shake(.12); pop('-' + AL.HIT * dmg * HURT, b.x, b.y + 2, b.z, 'ouch');
}
// ---------- The zombies (horde.js) ----------
// The host runs them and counts the hits. A hit is reported to him, a blow is
// sent to whoever it was aimed at, and they say whether their shield was up.
function piece(r, part, way) {
  const y = HORDE.low(r) ? .4 : { head: 1.85, chest: 1.35, armL: 1.4, armR: 1.4, legL: .6, legR: .6 }[part] * r.tall / 2, k = () => (Math.random() - .5) * 3;
  const o = AL.loose(r.x, y, r.z, (way?.x || 0) * 3 + k(), 2 + Math.random() * 2.5, (way?.z || 0) * 3 + k(), .27); o.kind = part; o.foe = r; H.loose.push(o); if (H.loose.length > 40) H.loose.shift(); SFX.crunch();
}
function hitZ(r, dmg, way) { if (r) for (const part of HORDE.hit(H.z, r, dmg, way)) piece(r, part, way); }
// something of his reached one
function strike(r, dmg, way) {
  if (HORDE.hidden(r)) return; r.hurt = 1; AL3D.hall.burst({ x: r.x, y: HORDE.mid(r), z: r.z }, 16);
  if (hosting()) hitZ(r, dmg, way); else did('z', r.id, dmg, r2(way?.x || 0), r2(way?.z || 0));
}
const swatZ = (x, z, rad, dmg) => { if (H.z) for (const r of H.z.list) { const d = Math.hypot(r.x - x, r.z - z); if (d < rad) strike(r, dmg, { x: (r.x - x) / (d || 1), z: (r.z - z) / (d || 1) }); } };
function blow(q) {
  const b = H.body, f = AL.facing(b.yaw); if (H.down || away()) return;
  if (H.shield && !q.up && f.x * -q.x + f.z * -q.z > .4) { SFX.block(); flash('block'); pop(w_('blocked'), b.x, b.y + 2, b.z, 'block'); return; }
  const n = AL.HIT * q.dmg; b.hp = Math.max(0, b.hp - n); b.vx += q.x * 5; b.vz += q.z * 5; if (q.up) { b.vy = q.up; b.ground = false; } SFX.hit(); flash('hit'); AL3D.hall.shake(.25); pop('-' + Math.round(n), b.x, b.y + 2, b.z, 'ouch');
}
function hordeFx(f, x, z) {
  const at = { x, y: .1, z }, d = Math.hypot(H.body.x - x, H.body.z - z);
  if (f === 'wave') { SFX.wave(); msg(w_('wave', { n: Math.max(1, H.z.wave) })); } else if (f === 'groan') SFX.groan(d); else if (f === 'swipe') SFX.swing(); else if (f === 'rise') { SFX.rise(); AL3D.hall.burst(at, 26, 'smoke'); } else if (f === 'slam') { SFX.thud(); AL3D.hall.shake(d < 6 ? .2 : 0); AL3D.hall.burst(at, 40, 'smoke'); }
  // a rest: everyone's up and some armor is mended
  else if (f === 'clear') { SFX.score(); msg(w_('waveClear')); if (H.down) getUp(); else H.body.hp = Math.min(H.stats.hp, H.body.hp + H.stats.hp * MEND); }
}
function getUp() { H.down = 0; H.help = 0; Object.assign(H.body, { down: false, hp: H.stats.hp * UP }); did('u'); SFX.join(); msg(w_('youUp')); }
// down: his bar fills while a friend stands close, on their screen too
function lying(dt) { const b = H.body, near = [...foes.values()].some(o => o.seen && !o.body.down && Math.hypot(o.body.x - b.x, o.body.z - b.z) < NEAR); H.help = Math.max(0, (H.help || 0) + (near ? dt : -dt * .5)); b.hp = H.stats.hp * UP * Math.min(1, H.help / HELP); if (H.help >= HELP) getUp(); }
function runHorde(all, dt) {
  const h = H.z; if (!hosting()) return HORDE.drift(h, dt); HORDE.lead(h, all.length); if (G.over >= 0) return;
  if (all.some(p => p.away)) { all = all.filter(p => !p.away); if (!all.some(p => !p.down)) return; }   // nobody's playing: they wait
  const o = HORDE.step(h, all, dt, WORLD); G.score[0] = h.wave;
  for (const [f, x, z] of o.fx) { if (f === 'over') { G.over = 0; G.t = 0; did('e', 'over', h.wave); announce('over', h.wave); } else { did('f', f, r2(x), r2(z)); hordeFx(f, x, z); } }
  for (const q of o.bumps) if (q.to === ME()) blow(q); else did('b', q.to, q.dmg, r2(q.x), r2(q.z), q.up);
}
// whoever there is to shoot at
const targets = () => H.z ? H.z.list.filter(r => !HORDE.hidden(r)).map(r => ({ x: r.x, y: HORDE.mid(r), z: r.z })) : [...foes.values()].filter(o => o.seen && !o.body.down && !off(o) && !MATCH.mates(G, ME(), o.id)).map(o => ({ x: o.body.x, y: o.body.y + 1.2, z: o.body.z }));
function fire(hand) {
  const m = H.made[hand]; if (!m) return; const b = H.body; H.safe = 0;
  if (m.dmg && H.cd[hand] <= 0) { H.cd[hand] = m.every; if (hand !== 'left') H.swing = 0; SFX.swing(); did('w', r2(m.reach), m.dmg); flash('fire'); if (H.z) AL.melee(b, m, H.z.list.map(r => ({ x: r.x, y: r.y, z: r.z, r: r.wide }))).forEach(i => strike(H.z.list[i], m.dmg, AL.facing(b.yaw))); }
  const v = AL.volley(m, hand, b, H.stats, AL.aimAt(b, targets(), WORLD.boxes));
  for (const g of v.gas) { cloud(g.x, g.z); did('g', r2(g.x), r2(g.z), r2(g.r), g.dmg); swatZ(g.x, g.z, g.r, g.dmg); }
  if (v.shots.length) { sendShots(v.shots); H.shots.push(...v.shots); SFX.fire(); flash('fire'); H.aimT = .25; }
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
  H.safe = up ? Math.max(0, H.safe - dt) : AFTER;
  const cy = AL3D.hall.camYaw(); let mx = -Math.sin(cy) * f + Math.cos(cy) * r, mz = -Math.cos(cy) * f - Math.sin(cy) * r; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const ev = AL.stepBody(b, { mx, mz, jump: !H.down && key(' '), jumpHit: !H.down && jumpHit }, H.stats, dt, WORLD); jumpHit = false;
  if (ev.includes('jump')) SFX.jump(); if (ev.includes('thud')) { SFX.thud(); AL3D.hall.shake(.25); }
  H.shield = !H.down && key('c') && H.stats.shield > 0; if (!H.down && key('x') && !H.shield) for (const h of ['right', 'mount', 'left']) fire(h);
  for (const h in H.made) { H.cd[h] = Math.max(0, H.cd[h] - dt); H.made[h].cd = H.made[h].cd.map(k => Math.max(0, k - dt)); }
  if (H.swing >= 0 && (H.swing += dt / .35) >= 1) H.swing = -1; H.aimT = Math.max(0, H.aimT - dt); if (H.byT > 0 && (H.byT -= dt) <= 0) H.by = null;
  // the buddy helps, while he's playing; lying down, only against the zombies
  const pv = away() || G.over >= 0 || (H.down && !H.z) ? (H.dog.face = undefined, null) : AL.petFire(H.pet, H.dog, targets(), WORLD.boxes, dt);
  if (pv) { for (const g of pv.gas) { cloud(g.x, g.z); did('g', r2(g.x), r2(g.z), r2(g.r), g.dmg); swatZ(g.x, g.z, g.r, g.dmg); } if (pv.shots.length) { sendShots(pv.shots); H.shots.push(...pv.shots); SFX.pet(); H.dog.kick = 1; } }
  H.dog.kick = Math.max(0, (H.dog.kick || 0) - dt * 6); AL.follow(H.dog, b, H.flies, dt, WORLD);
  // the others, where they were a moment ago
  for (const o of foes.values()) {
    const s = o.track.at(now); if (!s) continue; const B = o.body;
    Object.assign(B, { x: s[0], y: Math.max(0, s[1]), z: s[2], yaw: s[3], vx: s[4], vy: s[5], vz: s[6], ground: !!(s[7] & 1), jets: s[7] & 2 ? 1 : 0, gliding: !!(s[7] & 4), down: !!(s[7] & 16), away: !!(s[7] & 64), hp: s[8] }); B.t += dt;
    o.shield = !!(s[7] & 8); if (s[8] < o.hp - 1 && o.seen) flash('hit', o.id); o.hp = s[8]; if (s[7] & 32) o.aim = .1; o.aim = Math.max(0, o.aim - dt); if (o.swing >= 0 && (o.swing += dt / .35) >= 1) o.swing = -1; AL.follow(o.dog, B, o.flies, dt, WORLD);
  }
  for (const s of H.shots) {
    AL.stepShot(s, dt, WORLD); const mine = s.from === 'me', mate = !mine && MATCH.mates(G, ME(), s.from);
    if (s.dead) { if (s.lob && s.floor) { AL3D.hall.burst({ x: s.x, y: s.y + .2, z: s.z }, 40, 'smoke'); SFX.thud(); if (mine) swatZ(s.x, s.z, 2.4, s.dmg); if (!mine && !mate && !H.down && !away() && Math.hypot(b.x - s.x, b.z - s.z) < 2.4 && Math.abs(b.y - s.y) < 2) ouch(s.dmg, null, s.from); } else if (s.wall) AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 5); continue; }
    if (H.z) { const r = H.z.list.find(r => HORDE.touches(r, s)); if (r) { s.dead = true; if (mine) strike(r, s.dmg, { x: s.vx / 30, z: s.vz / 30 }); else AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 8); continue; } }
    if (mine) { for (const o of foes.values()) if (o.seen && !o.body.down && !off(o) && !MATCH.mates(G, ME(), o.id) && AL.touches(s, o.body.x, o.body.y, o.body.z, .45, 1.85)) { s.dead = true; AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 12); break; } }
    else if (!mate && !H.down && !away() && AL.touches(s, b.x, b.y, b.z, .45, 1.85)) {
      const d = s.dmg; s.dmg *= HURT;
      if (AL.hitSuit(b, H.stats, s, H.shield) === 'block') { s.dmg = d; SFX.block(); flash('block'); pop(w_('blocked'), b.x, b.y + 2, b.z, 'block'); AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 16); sendShots([{ ...s, life: 3 }]); }
      else { blamed(s.from); SFX.hit(); flash('hit'); AL3D.hall.shake(.12); pop('-' + AL.HIT * d * HURT, b.x, b.y + 2, b.z, 'ouch'); }
    } else if (!mine) for (const o of foes.values()) if (o.id !== s.from && o.seen && !o.body.down && !off(o) && !MATCH.mates(G, s.from, o.id) && AL.touches(s, o.body.x, o.body.y, o.body.z, .45, 1.85)) { s.dead = true; break; }
  }
  H.shots = H.shots.filter(s => !s.dead); if (H.shots.length > 240) H.shots.splice(0, H.shots.length - 240);
  if (H.down && H.z) { if (G.over < 0) lying(dt); }
  else if (H.down) { H.down -= dt; if (H.down <= 0) { H.down = 0; backIn(); } }
  else if (b.hp <= 0) { H.down = REPAIR; b.down = true; H.shield = false; const by = H.by || ''; did('k', by); H.kos.push({ who: ME(), by }); H.by = null; H.help = 0; SFX.down(); msg(H.z ? w_('holdOn') : by && foes.has(by) ? w_('knocked', { a: nameOf(by), b: nameOf(ME()) }) : w_('down'), REPAIR * 1000); AL3D.hall.burst({ x: b.x, y: b.y + 1.2, z: b.z }, 60); }
  const all = [{ id: ME(), x: b.x, y: b.y, z: b.z, yaw: b.yaw, down: !!H.down, away: away() }, ...[...foes.values()].filter(o => o.seen).map(o => ({ id: o.id, x: o.body.x, y: o.body.y, z: o.body.z, yaw: o.body.yaw, down: o.body.down, away: off(o) }))];
  if (hosting()) { const n = G.n; for (const [k, x] of MATCH.step(G, all.map(p => ({ ...p, down: p.down || p.away })), H.kos, dt)) { did('e', k, x); announce(k, x); } if (n !== G.n || !H.seated) played(); } H.kos = []; if (H.z) runHorde(all, dt); for (const o of H.loose) AL.stepLoose(o, dt, WORLD);
  const where = new Map(all.map(p => [p.id, p])), c = COURSES.get(G.rules.course);
  AL3D.hall.frame(dt, { body: b, shield: H.shield, swing: H.swing, aim: H.aimT > 0 ? 1 : 0, robots: H.z ? H.z.list : [], targets: [], loose: H.loose, shots: H.shots, dog: H.dog, look: look || (key('q') ? -1 : 0) + (key('e') ? 1 : 0),
    rivals: [...foes.values()].filter(o => o.seen).map(o => ({ id: o.id, body: o.body, shield: o.shield, swing: o.swing, aim: o.aim > 0 ? 1 : 0, dog: o.dog })),
    players: all.map(p => ({ ...p, me: p.id === ME(), help: !!H.z && p.down, color: color(p.id), n: slot(p.id) === undefined ? '' : p.away ? '…' : slot(p.id) + 1 })),
    flags: G.flags.map((g, i) => { const p = where.get(g.at), f = p && AL.facing(p.yaw); return { home: c.flags[i], color: MATCH.COLORS[i], held: !!p, down: g.at === 'floor', yaw: p?.yaw || 0, x: p ? p.x - f.x * .35 : g.x, y: p ? p.y + .5 : 0, z: p ? p.z - f.z * .35 : g.z }; }),
    zone: G.rules.game === 'middle' ? { r: MATCH.ZONE, color: G.holder >= 0 ? MATCH.COLORS[G.holder] : '#f0c419' } : null }, now);
}

// ---------- The board ----------
const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100);
function scoreRows() {
  if (H.z) return `<p class="goal"><b>${H.z.rest > 0 ? w_('waveNext', { n: Math.ceil(H.z.rest) }) : w_('wave', { n: H.z.wave }) + ' · ' + w_('waveLeft', { n: HORDE.left(H.z) })}</b></p>`;
  const sides = G.rules.teams ? [0, 1] : ids().map(slot).filter(s => s !== undefined).sort(), to = MATCH.goal(G);
  return sides.map(s => `<div class="side"><i class="dot" style="background:${MATCH.COLORS[s]}">${G.rules.teams ? '' : s + 1}</i><b>${sideName(s)}</b><span class="pts">${Math.floor(G.score[s])}</span></div>`).join('') + `<p class="goal">${w_('games.' + G.rules.game)} · ${w_('to', { n: to })}</p>`;
}
let hudT = 0, wide = false; $('#net').addEventListener('click', () => { wide = !wide; hudT = 0; });
function hud(now) {
  if (now - hudT < 250) return; hudT = now; const b = H.body, board = scoreRows() + [...foes.values()].filter(o => slot(o.id) !== undefined).map(o => `<div class="foe"><i class="dot" style="background:${color(o.id)}">${slot(o.id) + 1}</i><span class="track"><i style="width:${pct(o.hp / o.stats.hp)}%"></i></span></div>`).join('');
  $('#hpF').style.width = pct(b.hp / H.stats.hp) + '%'; $('#hpL').textContent = w_('armor', { n: Math.ceil(b.hp) }); if (hud.was !== board) { hud.was = board; $('#board').innerHTML = board; }
  $('#gameBtn').hidden = !hosting();
  const n = $('#net'), l = [...foes.keys()].map(id => NET.report(id)).filter(Boolean); if (!l.length) { n.textContent = w_(netState === 'in' ? 'waiting' : netState || 'joining'); return; }
  // how it looks on screen is the longest wait and the updates, not the delay
  const rate = p => p.wait > 400 || p.hz < 4 || p.delay > 400 ? 2 : p.wait > 260 || p.delay > 180 ? 1 : 0, p = l.sort((a, b) => rate(b) - rate(a) || b.wait - a.wait)[0];
  n.innerHTML = `<b>${w_(['smooth', 'okay', 'choppy'][rate(p)])}</b>${wide ? `\n${w_(p.way)}\n${p.delay === null ? '' : w_('delay', { n: p.delay }) + '\n'}${w_('hz', { n: p.hz })}\n${w_('wait', { n: p.wait ?? 0 })}` : ''}`; n.title = w_('netTip');
}
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!H || !NET || AL3D.lost) return; try { step(AL3D.hall.ready() ? dt : 0, performance.now()); NET.send(makeNews); hud(now); } catch (e) { console.error(e); } }
let started = false;
const go = () => { if (started) return; started = true; if (!window.AL3D?.ok) { CARD.open(`<h2 id="cardTitle">${w_('title')}</h2><p>${w_('noGL')}</p><div class="row"><a class="btn go" href="../">${w_('ok')}</a></div>`, { esc: false }); return; } AL3D.mode = 'title'; AL3D.warmed = () => { if (!H) AL3D.hall.ahead(RULES.course); }; requestAnimationFrame(frame); startCard(); };
addEventListener('al3d', go); if (window.AL3D) go(); setTimeout(go, 5000);
