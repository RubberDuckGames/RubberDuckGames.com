// Armor Lab (Trello #72), version 1, 22 Dec. The middle kid tester builds
// suits of armor out of cardboard and foam; here he designs the one in his
// head, on a glowing stand, and tests it. DESIGN.md has the whole design and
// the reasons; PLAN.md the build. This file is the page: the save files, the
// panel, the build, the exploded view's labels and the test hall's loop.
// The rules are in rules.js (tested under node), the pieces in data.js, the
// words in strings.js and the 3D in main3d.js and suit3d.js.
const $ = s => document.querySelector(s);
const D = AL_DATA;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- The save ----------
// A file is its rack of suits (up to six) and its best test. Sound, zoom and
// How to play seen are the device's.
const KEY = 'armor-lab';
const DEF = () => ({ suits: [], at: 0, best: { targets: 0, bots: 0 }, nextN: 1, foes: FOES.tidy(), course: 'hall' });
const DEV = { sound: true, seenHelp: false, zoom: 1 };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign(DEF(), DEV, store.settings());
let me = null;
function save() { if (me) store.save(me, S); }
const suit = () => S.suits[S.at];

let mode = 'title';          // title, lab, hall
let area = 'head', piece = 'helmet', more = false;
let zoomed = false;          // one body part by itself, not the whole suit
let busy = false;            // the arm is building: the panel waits
let stats = null;

// ---------- Sound ----------
const tone = RDG.sound({ on: () => S.sound, type: 'square', vol: .04 });
const SFX = {
  pick: () => { tone(660, .05); tone(990, .07, 'square', .05); },
  none: () => tone(220, .08, 'triangle'),
  build: () => { tone(120, .25, 'sawtooth', 0, .03, 60); tone(1400, .05, 'square', .05, .02); tone(1900, .04, 'square', .12, .02); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', i * .09)),
  whoosh: () => tone(300, .3, 'triangle', 0, .05, 900),
  snap: () => tone(900, .25, 'triangle', 0, .05, 200),
  jump: () => tone(300, .12, 'square', 0, .04, 600),
  fire: () => tone(880, .08, 'square', 0, .03, 300), pet: () => tone(1250, .06, 'square', 0, .018, 620),
  swing: () => tone(200, .12, 'triangle', 0, .05, 500),
  block: () => { tone(1500, .12, 'square'); tone(2200, .1, 'square', .04); },
  hit: () => tone(110, .2, 'sawtooth', 0, .05, 60),
  thud: () => tone(70, .3, 'sawtooth', 0, .07, 40),
  crunch: () => { tone(180, .12, 'sawtooth'); tone(90, .2, 'square', .06); },
  ding: () => { tone(1318, .1); tone(1760, .15, 'square', .08); },
  woof: () => { tone(220, .08, 'sawtooth', 0, .05, 160); tone(240, .1, 'sawtooth', .13, .05, 170); },
  meow: () => { tone(600, .25, 'sine', 0, .05, 900); tone(900, .2, 'sine', .2, .04, 500); },
  roar: () => { tone(90, .4, 'sawtooth', 0, .07, 60); tone(140, .3, 'square', .05, .03, 70); },
  // a fart, from low buzzy notes with a wobble (Feed the Fart's are noise
  // through a filter; these are the kit's plain tones, so it stays the kit)
  fart: () => { const n = 6 + (Math.random() * 5 | 0); for (let i = 0; i < n; i++) tone(70 + Math.random() * 45, .08, 'sawtooth', i * .055, .07, 45 + Math.random() * 20); },
  dig: () => tone(90, .5, 'sawtooth', 0, .05, 45), rumble: () => { for (let i = 0; i < 6; i++) tone(48 + i * 5, .13, 'sawtooth', i * .12, .06, 40); }, screech: () => tone(1500, .5, 'sawtooth', 0, .025, 700), wind: () => tone(260, .3, 'square', 0, .03, 900),
  fade: () => tone(700, .5, 'sine', 0, .05, 90), eyes: () => { tone(140, .5, 'sine', 0, .07, 260); tone(147, .5, 'sine', .05, .06, 275); },
  // zombies: a low moan that wavers, quieter from further off
  groan: d => { const f = 85 + Math.random() * 50, v = .07 / (1 + d * .12); tone(f, .35, 'sawtooth', 0, v, f * 1.25); tone(f * 1.25, .6, 'sawtooth', .32, v, f * .7); }, wave: () => { tone(110, .5, 'sawtooth', 0, .06, 116); tone(82, .9, 'sawtooth', .45, .07, 78); },
  // the lights have a note of their own, by their colour, and it's quiet
  light: kind => { const n = lightNote(); if (kind === 'hit') tone(n, .28, 'sine', 0, .04, n * .5); else if (kind === 'block') { tone(n * 2, .16, 'sine', 0, .035); tone(n * 3, .22, 'sine', .05, .03); } else tone(n * 1.5, .12, 'sine', 0, .025, n * 2.5); },
  powerUp: at => at.forEach(h => tone(lightNote() * (1 + h), .16, 'sine', h / 1.12 * GLOW.UP, .035)),
  squeak: () => { tone(1200, .12, 'sine', 0, .06, 2200); tone(2000, .1, 'sine', .12, .05, 1300); },
  down: () => [784, 659, 523, 392].forEach((f, i) => tone(f, .14, 'square', i * .1)),
};

const lightNote = () => [523, 587, 659, 698, 784, 880, 988][Math.max(0, D.LIGHTS.findIndex(l => l.id === suit().pieces.chest.light))];
const flash = kind => { if (AL3D.hall.flare(kind)) SFX.light(kind); };
// each buddy has its own sound
const buddySound = () => (({ corgi: SFX.woof, cat: SFX.meow, dino: SFX.roar, duck: SFX.squeak })[suit().buddy] || SFX.pick)();

// ---------- Cards ----------
let cardBack = null;
const CARD = RDG.card({ onOpen() { if (stick) stick.letGo(); }, onClose() { if (cardBack) { const f = cardBack; cardBack = null; f(); } } });
const openCard = (html, opts) => CARD.open(html, opts);
const closeCard = () => CARD.close();
const cardOpen = () => CARD.isOpen() || RDG.menuOpen();

// ---------- The suit and its blueprints ----------
// A piece's shape and metal are fabricated: change either and it's a
// blueprint again until Build. Paint, finish and lights go on at once.
// Weapons and the buddy's armor, made ones, are kept in suit.made; the old
// fields say 'custom' for them. slot is a piece's finish and design,
// whatever it belongs to; settle puts what the creator did back.
function slot(pid) {
  const s = suit(); if (s.pieces[pid]) return s.pieces[pid];
  const now = pid.startsWith('w-') ? s.weapons[pid.slice(2)] : s.dog[pid], c = s.pieces.chest; s.made = s.made || {};
  if (!s.made[pid]) s.made[pid] = { mat: c.mat, paint: c.paint, wear: c.wear, light: c.light, beat: c.beat };
  s.made[pid].shape = now; return s.made[pid];
}
function settle(pid) { const s = suit(), m = s.made?.[pid]; if (!m || s.pieces[pid] || (m.shape !== 'custom' && m.shape !== 'none')) return; if (pid.startsWith('w-')) s.weapons[pid.slice(2)] = m.shape; else s.dog[pid] = m.shape; }
const sig = pid => pid.startsWith('w-') ? suit().weapons[pid.slice(2)] + '|' + (suit().made?.[pid]?.custom?.rev || 0) : `${suit().pieces[pid].shape}|${suit().pieces[pid].mat}${suit().pieces[pid].shape === 'custom' ? '|' + (suit().pieces[pid].custom?.rev || 0) : ''}`;
const isDog = pid => D.DOG.some(p => p.id === pid);
const isOn = pid => pid === 'who' ? suit().buddy !== 'none' : isDog(pid) ? suit().dog[pid] !== 'none' : pid.startsWith('w-') ? suit().weapons[pid.slice(2)] !== 'none' : suit().pieces[pid].shape !== 'none';
const ALL_IDS = () => [...D.PIECES.map(p => p.id), ...D.HANDS.map(h => 'w-' + h)];
// bottom up, the way a suit goes on: boots first, helmet last, weapons after
const BUILD_ORDER = ['boots', 'shin', 'knee', 'thigh', 'body', 'belt', 'chest', 'emblem', 'back', 'upper', 'elbow', 'forearm', 'gloves', 'shoulders', 'hood', 'helmet', 'crest', 'w-left', 'w-right', 'w-mount'];
function blueprints() { const s = suit(); return BUILD_ORDER.filter(id => isOn(id) && s.built[id] !== sig(id)); }
const LABELS = (() => { const o = {}; ALL_IDS().forEach(id => { o[id] = t('pieces.' + id); }); return o; })();

function changed(rebuild = true) {
  AL.match(suit());
  stats = AL.stats(suit());
  if (rebuild && window.AL3D?.ok) AL3D.lab.setSuit(suit(), stats, new Set(blueprints()), LABELS);
  renderPanel();
  save();
}

// ---------- The panel ----------
const PIC = { corgi: null, head: ['helmet', 'greathelm'], chest: ['chest', 'breastplate'], shoulders: ['shoulders', 'pauldron'], arms: ['forearm', 'vambrace'], hands: ['gloves', 'gauntlet'], legs: ['shin', 'greave'], feet: ['boots', 'sabaton'], back: ['back', 'jetpack'], weapons: ['w-right', 'sword'] };
const STYLE_MARK = { hoplite: '🏛️', dragon: '🐲', knight: '⚔️', soldier: '🪖', trooper: '🚀', power: '⚡', foam: '📦' };
// how a light glows: steady, pulse, blink or chase, each button doing it
const beatRow = (now, c, all = '') => `<div class="frow"><div class="sws" role="group" aria-label="${t('rowBeat')}">${D.BEATS.map(k => `<button class="sw beat beat-${k}" type="button" data-beat="${k}" data-c="${c}" aria-pressed="${k === (now || 'steady')}" aria-label="${t('beats.' + k)}" title="${t('beats.' + k)}">${ICON('beat-' + k)}</button>`).join('')}${all}</div></div>`;
const PLAIN = { shape: 'none', mat: 'steel', paint: 'none', wear: 'shiny', light: 'cyan' };
const thumbOf = (pid, pc) => window.AL3D?.ok ? AL3D.thumb(pid, pc) : '';
const AREAS = [...D.AREAS, 'corgi'];
// the buddy's tabs: who it is, then its armor (none if there's no buddy)
const piecesIn = a => a === 'weapons' ? D.HANDS.map(h => ({ id: 'w-' + h, layer: 'armor' })) : a === 'corgi' ? [{ id: 'who', layer: 'armor' }, ...(suit().buddy === 'none' ? [] : D.DOG.map(p => ({ id: p.id, layer: 'armor' })))] : D.PIECES.filter(p => p.area === a);
const LAYER_ORDER = { under: 0, armor: 1, extra: 2 };

function renderPanel() {
  if (mode !== 'lab') return;
  const s = suit();
  // The whole suit: outlines of its parts and what it adds up to. One part:
  // its pieces, their shapes and finishes, and nothing else (round 2; one
  // panel with all of it at once hid that the parts could be switched)
  $('#panel').classList.toggle('one', zoomed); $('#panel').classList.toggle('who', zoomed && area === 'corgi');
  $('#backBtn').hidden = !zoomed; $('#suitBtn').hidden = zoomed; $('#zoom').hidden = false;
  for (const q of ['#areas', '#bars', '#acts']) $(q).hidden = zoomed;
  for (const q of ['#tabs', '#shapes', '#finish']) $(q).hidden = !zoomed;
  if (!zoomed) {
    $('#areas').innerHTML = AREAS.map(a => `<button class="area" type="button" data-area="${a}" aria-label="${t('areas.' + a)}" title="${t('areas.' + a)}">${ICON(a)}</button>`).join('');
    renderBars(); renderActs(); return;
  }
  // the pieces of this part as pictures, under first
  $('#tabs').innerHTML = tabRow(); $('#tabs').hidden = !$('#tabs').innerHTML;
  // the shapes for this piece; the corgi's are its own
  if (area === 'corgi') return renderDog();
  const isW = piece.startsWith('w-'), hand = isW ? piece.slice(2) : null;
  const shapes = isW ? [{ id: 'none', style: null }, ...D.WEAPONS.filter(w => w.hands.includes(hand))] : D.piece(piece).shapes;
  const now = isW ? s.weapons[hand] : s.pieces[piece].shape;
  const pc = isW ? { ...s.pieces.chest } : s.pieces[piece];
  $('#pickName').textContent = `${t('pieces.' + piece)} · ${t('shapes.' + now)}`;
  $('#shapes').innerHTML = shapes.map(sh => {
    const src = sh.id === 'none' ? '' : thumbOf(piece, { ...pc, shape: sh.id, mat: isW ? pc.mat : (sh.id === now ? pc.mat : pc.mat) });
    return `<button class="shape" type="button" data-shape="${sh.id}" aria-pressed="${sh.id === now}" aria-label="${esc(t('shapes.' + sh.id))}" title="${esc(t('shapes.' + sh.id))}">${src ? `<img src="${src}" alt="">` : '<b aria-hidden="true">✕</b>'}${sh.style ? `<i aria-hidden="true">${STYLE_MARK[sh.style]}</i>` : ''}</button>`;
  }).join('');
  // its finish: metal, paint, wear, lights (weapons take the chest's)
  let f = '';
  if (!isW && now !== 'none') {
    const sh = D.shape(piece, now);
    const row = (key, name, items, cur, cls, label, all) => `<div class="frow"><div class="sws" role="group" aria-label="${t(name)}">${items.map(i => `<button class="sw ${cls}" type="button" data-${key}="${i.id || i}" aria-pressed="${(i.id || i) === cur}" aria-label="${esc(t(key + 's.' + (i.id || i)))}" title="${esc(t(key + 's.' + (i.id || i)))}"${i.c || i.look ? ` data-c="${i.c || i.look.c}"` : ''}></button>`).join('')}${all ? `<button class="all" type="button" data-all="${key}" aria-label="${t('allPieces')}" title="${t('allPieces')}">${ICON('suit')}</button>` : ''}</div></div>`;
    f += row('mat', 'rowMetal', D.MATS, pc.mat, 'metal', t('mats.' + pc.mat), true);
    f += row('paint', 'rowPaint', D.PAINTS, pc.paint, 'paint', t('paints.' + pc.paint), true);
    f += `<div class="frow"><div class="sws" role="group" aria-label="${t('rowWear')}">${D.WEARS.map(w => `<button class="sw wear-${w}" type="button" data-wear="${w}" aria-pressed="${w === pc.wear}" aria-label="${t('wears.' + w)}" title="${t('wears.' + w)}"></button>`).join('')}</div></div>`;
    if (sh.lights || (now === 'custom' && FORGE.weigh(pc.custom, pc, D.mat).draw)) f += row('light', 'rowLight', D.LIGHTS, pc.light, 'lightsw', t('lights.' + pc.light), true) + beatRow(pc.beat, D.LIGHTS.find(l => l.id === pc.light).c, `<button class="all" type="button" data-all="beat" aria-label="${t('allPieces')}" title="${t('allPieces')}">${ICON('suit')}</button>`);
  }
  $('#finish').innerHTML = f;
  $('#finish').querySelectorAll('[data-c]').forEach(b => { b.style.setProperty('--c', b.dataset.c); });
}
function tabRow() {
  const list = piecesIn(area).sort((x, y) => LAYER_ORDER[x.layer] - LAYER_ORDER[y.layer]);
  return list.length < 2 ? '' : list.map(p => `<button class="tab${isOn(p.id) ? ' on' : ''}" type="button" role="tab" data-piece="${p.id}" aria-selected="${p.id === piece}" aria-label="${t('pieces.' + p.id)}" title="${t('pieces.' + p.id)}">${tabPic(p.id)}</button>`).join('');
}
// a tab's picture: what's on there now, or faintly what could be
function tabPic(id) {
  const s = suit(); let src = '', on = isOn(id);
  if (id === 'who') src = AL3D.dogThumb(s.buddy === 'none' ? 'corgi' : s.buddy, null, 'none', PLAIN);
  else if ((isDog(id) || id.startsWith('w-')) && on && slot(id).shape === 'custom') src = AL3D.madePic(id, slot(id), withRev(slot(id)).rev);
  else if (id === 'dgun') src = AL3D.madePic(id, { ...PLAIN, custom: FORGE.preset('blaster', id) }, 'p-blaster');
  else if (isDog(id)) src = AL3D.dogThumb(s.buddy, id, on ? s.dog[id] : D.DOG.find(p => p.id === id).shapes[1], s.pieces.chest);
  else if (id.startsWith('w-')) { const h = id.slice(2); src = thumbOf(id, { ...s.pieces.chest, shape: on ? s.weapons[h] : D.WEAPONS.find(w => w.hands.includes(h)).id }); }
  else { const pc = s.pieces[id]; src = thumbOf(id, on ? withRev(pc) : { ...PLAIN, shape: D.piece(id).shapes[1].id }); }
  return src ? `<img src="${src}" alt=""${on ? '' : ' class="off"'}>` : ICON('add');
}
// a made part's picture is kept until the part changes
const madeIds = new WeakMap(); let madeN = 0;
const withRev = pc => { if (pc.shape !== 'custom') return pc; if (!madeIds.has(pc.custom)) madeIds.set(pc.custom, ++madeN); return { ...pc, rev: madeIds.get(pc.custom) + '.' + (pc.custom.rev || 0) }; };
function renderDog() {
  const s = suit();
  if (piece === 'who') {
    $('#pickName').textContent = `${t('pieces.who')} · ${t('buddies.' + s.buddy)}`;
    $('#shapes').innerHTML = [...D.BUDDIES, 'none'].map(k => {
      const src = k !== 'none' && window.AL3D?.ok ? AL3D.dogThumb(k, null, 'none', PLAIN) : '';
      return `<button class="shape" type="button" data-buddy="${k}" aria-pressed="${k === s.buddy}" aria-label="${esc(t('buddies.' + k))}" title="${esc(t('buddies.' + k))}">${src ? `<img src="${src}" alt="">` : '<b aria-hidden="true">✕</b>'}</button>`;
    }).join('');
    const same = AL.matches(s); $('#finish').innerHTML = s.buddy === 'none' ? '' : `<button class="btn match" type="button" data-match="1" aria-pressed="${same}">${ICON('suit')}<span>${t('matchSuit')}</span></button>`; return;
  }
  const now = s.dog[piece];
  $('#pickName').textContent = `${t('buddies.' + s.buddy)} · ${t('pieces.' + piece)} · ${t('dogShapes.' + now)}`;
  $('#shapes').innerHTML = D.DOG.find(p => p.id === piece).shapes.map(id => {
    const src = window.AL3D?.ok ? AL3D.dogThumb(s.buddy, piece, id, s.pieces.chest) : '';
    return `<button class="shape" type="button" data-dog="${id}" aria-pressed="${id === now}" aria-label="${esc(t('dogShapes.' + id))}" title="${esc(t('dogShapes.' + id))}">${id !== 'none' && src ? `<img src="${src}" alt="">` : '<b aria-hidden="true">✕</b>'}</button>`;
  }).join('');
  $('#finish').innerHTML = '';
}
function renderBars() {
  const st = stats;
  const bar = (k, val, txt, warn) => `<div class="bar2${warn ? ' warn' : ''}"><span class="bl" title="${t('bars.' + k)}">${ICON(k)}<span class="sr">${t('bars.' + k)}</span></span><span class="bt"><i data-w="${Math.round(Math.max(0, Math.min(1, val)) * 100)}"></i></span><span class="bv">${esc(txt)}</span></div>`;
  const lift = st.thrust ? (st.canFly ? t('liftOk') : t('liftHop')) : t('liftNo');
  const pw = st.draw ? (st.power >= 1 ? t('powerOk') : st.power > 0 ? t('powerLow') : t('powerNone')) : '–';
  $('#bars').innerHTML = bar('armor', st.armor / 280, Math.round(st.armor)) + bar('kg', (st.kg - AL.BODY) / 90, t('kg', { n: Math.round(st.kg - AL.BODY) }))
    + bar('lift', st.lift / 2, st.thrust ? `${lift} ×${st.lift.toFixed(1)}` : lift, st.thrust && !st.canFly) + bar('power', st.draw ? st.power : 0, pw, st.draw && st.power < 1);
  $('#bars').querySelectorAll('[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
}
function renderActs() {
  const n = blueprints().length, ex = window.AL3D?.ok && AL3D.lab.exploded();
  const act = (k, icon, word, cls = '', extra = '') => `<button class="btn act ${cls}" type="button" data-act="${k}" aria-label="${esc(word)}" title="${esc(word)}"${extra}>${ICON(icon)}</button>`;
  $('#acts').innerHTML = act('style', 'style', t('style')) + act('explode', 'explode', ex ? t('together') : t('explode'), '', ` aria-pressed="${!!ex}"`)
    + (n ? act('build', 'build', t('buildN', { n }), 'build') : '') + act('foes', 'foe', t('foes')) + act('battle', 'arena', t('battle')) + act('test', 'test', t('test'), 'go');
  $('#suitBtn').textContent = t('suitN', { n: suit().n });
}

function selectPiece(id) {
  if (!id) return;
  if (id === 'duck') { SFX.squeak(); return; }
  if (id === 'dog') { buddySound(); return openArea('corgi'); }
  id = id.split(':')[0];
  const a = id.startsWith('w-') ? 'weapons' : D.piece(id)?.area;
  if (a) openArea(a, id);
}
// One part of the suit by itself. The helmet opens its creator.
function openArea(a, id) {
  area = a; piece = id || (piecesIn(a).find(p => p.layer === 'armor' && isOn(p.id)) || piecesIn(a).find(p => p.layer === 'armor') || piecesIn(a)[0]).id;
  zoomed = true; AL3D.lab.explode(false); AL3D.lab.only(a, piece); $('#backBtn').innerHTML = ICON('back2'); $('#backBtn').setAttribute('aria-label', t('whole')); $('#backBtn').title = t('whole');
  if (MAKE.has(piece)) return openCreator();
  renderPanel();
}
function wholeSuit() {
  if (CREATOR.isOpen()) closeCreator();
  zoomed = false; AL3D.lab.only(null); changed(); SFX.pick();
  const fit = blueprints().filter(id => touched.has(id)); touched.clear(); if (fit.length) build(null, fit);
}
$('#backBtn').addEventListener('click', () => { if (!busy) wholeSuit(); });

// ---------- The part creator ----------
// Any made piece of the suit opens in it; the ones that aren't made (cloth,
// belts, emblems) keep their list of shapes. Its tabs go between them.
const touched = new Set();   // pieces changed since he left the whole suit
function openCreator() {
  if (isDog(piece)) AL.unfit(suit(), piece);
  const pid = piece, pc = slot(pid), fin = () => ({ mat: pc.mat, paint: pc.paint, wear: pc.wear, light: pc.light, beat: pc.beat });
  if (CREATOR.isOpen()) shutCreator();
  mode = 'creator'; AL3D.mode = 'creator'; $('#panel').hidden = true; $('#suitBtn').hidden = true; $('#backBtn').hidden = false; $('#zoom').hidden = false; labelsEl.hidden = true;
  CREATOR.open(pid, pc, {
    power: () => { const st = AL.stats(suit()); return st.supply ? Math.max(.35, st.power) : .35; },   // enough to see the lights by
    save: () => { settle(pid); AL.keep(suit(), pid); AL.match(suit()); save(); }, close: wholeSuit, tabs: () => { const h = tabRow(); return h ? `<div class="tabs" role="tablist">${h}</div>` : ''; }, piece: goPiece,
    pic: k => D.piece(pid) ? AL3D.presetPic(pid, k, fin()) : AL3D.madePic(pid, { ...fin(), custom: FORGE.preset(k, pid) }, 'p-' + k), kitPic: AL3D.kitPic,
    none: () => { pc.shape = 'none'; settle(pid); AL.keep(suit(), pid); touched.add(pid); if (isDog(pid)) goPiece('who'); else wholeSuit(); },
    all: f => { for (const p of D.PIECES) { const x = suit().pieces[p.id]; if (x.shape === 'none' || p.id === 'body' || p.id === 'hood') continue; Object.assign(x, { mat: f.mat, paint: p.id === 'emblem' ? x.paint : f.paint, wear: f.wear, light: f.light, beat: f.beat || 'steady' }); touched.add(p.id); } for (const m of Object.values(suit().made || {})) Object.assign(m, { mat: f.mat, paint: f.paint, wear: f.wear, light: f.light, beat: f.beat || 'steady' }); AL.match(suit()); save(); },
  });
}
function shutCreator() {
  const pid = CREATOR.piece;
  if (CREATOR.close()) {
    touched.add(pid);
    // ears, horns and the rest were a piece of their own; a made helmet has its own
    if (pid === 'helmet' && suit().pieces.helmet.shape === 'custom' && !['ears', 'bill'].includes(suit().pieces.crest.shape)) suit().pieces.crest.shape = 'none';
  }
}
// from one piece of a part of the body to another
function goPiece(id) {
  SFX.pick();
  if (MAKE.has(id)) { piece = id; return openCreator(); }
  if (CREATOR.isOpen()) { shutCreator(); mode = 'lab'; AL3D.mode = 'lab'; $('#panel').hidden = false; }
  piece = id; AL3D.lab.only(area, piece); changed();
}
// Back on the stand, the arm fits what he made.
function closeCreator() {
  shutCreator(); mode = 'lab'; AL3D.mode = 'lab'; $('#panel').hidden = false;
}

// a new piece takes the finish of the chest, or its style's own
function freshFinish(pid, shapeId) {
  const s = suit(), st = D.STYLES[D.shape(pid, shapeId).style], chest = s.pieces.chest;
  if (chest.shape !== 'none' && pid !== 'body' && pid !== 'hood') return { mat: chest.mat, paint: chest.paint, wear: chest.wear, light: chest.light, beat: chest.beat };
  if (st) return { mat: pid === 'body' || pid === 'hood' ? 'leather' : st.mat, paint: st.paint, wear: 'shiny', light: st.light };
  return {};
}

$('#panel').addEventListener('click', e => {
  if (busy) return;
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const s = suit(), d = b.dataset;
  if (d.area) { SFX.pick(); openArea(d.area); return; }
  if (d.piece) return goPiece(d.piece);
  // on or off: off, what it wears now is his to change
  if (d.match) { if (AL.matches(s)) for (const p of D.DOG) AL.keep(s, p.id); else AL.rematch(s); buddySound(); AL3D.lab.dogHop(); changed(); return; }
  if (d.dog) { AL.keep(s, piece); s.dog[piece] = d.dog; d.dog === 'none' ? SFX.none() : buddySound(); AL3D.lab.dogHop(); changed(); return; }
  if (d.buddy) { s.buddy = d.buddy; d.buddy === 'none' ? SFX.none() : buddySound(); changed(); AL3D.lab.dogHop(); return; }
  if (d.shape) {
    if (piece.startsWith('w-')) s.weapons[piece.slice(2)] = d.shape;
    else { const pc = s.pieces[piece]; if (pc.shape === 'none' && d.shape !== 'none') Object.assign(pc, freshFinish(piece, d.shape)); pc.shape = d.shape; }
    d.shape === 'none' ? SFX.none() : SFX.pick();
    changed(); return;
  }
  const pc = s.pieces[piece];
  for (const k of ['mat', 'paint', 'wear', 'light', 'beat']) if (d[k]) { pc[k] = d[k]; SFX.pick(); changed(); return; }
  if (d.all) {
    // the same metal, paint or light on every piece that has one; the under
    // layer keeps its cloth (it isn't plate)
    for (const p of D.PIECES) { const x = s.pieces[p.id]; if (x.shape === 'none') continue; if (d.all === 'mat' && (p.id === 'body' || p.id === 'hood')) continue; if ((d.all === 'light' || d.all === 'beat') && x.shape !== 'custom' && !D.shape(p.id, x.shape).lights) continue; x[d.all] = pc[d.all] || 'steady'; }
    SFX.done(); changed(); return;
  }
  if (d.act === 'style') return styleCard();
  if (d.act === 'explode') { const on = !AL3D.lab.exploded(); AL3D.lab.explode(on); on ? SFX.whoosh() : SFX.snap(); renderActs(); return; }
  if (d.act === 'foes') return foeCard();
  // inside the game, so it opens where his suits are: on a phone the Home
  // Screen version keeps its own saves, and a link sent to him opens the
  // browser, which had none of them (found by a kid tester, 23 Dec)
  if (d.act === 'battle') { snap(); location.href = 'arena.html'; return; }
  if (d.act === 'build') return build();
  if (d.act === 'test') return build(goHall);
});

// ---------- Build ----------
// The arm fits each blueprint in turn: a moment of sparks a piece, which is
// the thing to watch.
function build(then, ids) {
  const q = ids || blueprints();
  if (!q.length) { if (then) then(); return; }
  busy = true; $('#panel').classList.add('busy');
  AL3D.lab.explode(false);
  msg(t('building'));
  const next = () => {
    const id = q.shift();
    if (!id) { busy = false; $('#panel').classList.remove('busy'); hideMsg(); SFX.done(); changed(); if (then) then(); else SFX.powerUp(AL3D.lab.powerUp()); return; }
    SFX.build();
    AL3D.lab.fit(id, () => { suit().built[id] = sig(id); changed(); next(); });
  };
  next();
}

// ---------- Exploded labels ----------
// While the suit is apart each piece gets a label button: a word on a dark
// tag with a thin line back to where the piece sits. Tapping one picks it.
const labelsEl = $('#labels');
const tags = new Map();
labelsEl.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { SFX.pick(); selectPiece(b.dataset.id); } });
function drawLabels() {
  const list = mode === 'lab' && AL3D.ok ? AL3D.lab.labels() : [];
  labelsEl.hidden = !list.length;
  const seen = new Set();
  for (const l of list) {
    seen.add(l.id);
    let el = tags.get(l.id);
    if (!el) {
      el = document.createElement('div'); el.className = 'tag';
      el.innerHTML = `<i class="line"></i><button type="button" data-id="${esc(l.id)}">${esc(l.label || l.id)}</button>`;
      labelsEl.append(el); tags.set(l.id, el);
    }
    const dx = l.ax - l.x, dy = l.ay - l.y;
    el.style.transform = `translate(${l.x}px, ${l.y}px)`;
    const line = el.firstChild;
    line.style.width = Math.hypot(dx, dy) + 'px';
    line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    el.classList.toggle('picked', l.id.split(':')[0] === piece);
  }
  for (const [id, el] of tags) if (!seen.has(id)) { el.remove(); tags.delete(id); }
}

// ---------- Style ----------
// A whole suit of one style to start from. It replaces what's on the
// stand, so Undo is there for a while after.
let undo = null;
function styleCard() {
  openCard(`<h2 id="cardTitle">${t('pickStyle')}</h2><p>${t('styleNote')}</p><div class="stylepick">${Object.keys(D.STYLES).map(k => `<button class="btn" type="button" data-style="${k}"><span aria-hidden="true">${STYLE_MARK[k]}</span> ${t('styles.' + k)}</button>`).join('')}</div><h3>${t('skinsHead')}</h3><p>${t('skinNote')}</p><div class="stylepick">${Object.keys(D.SKINS).map(k => `<button class="btn" type="button" data-skin="${k}"><span aria-hidden="true">${{ corgi: '🐕', duck: '🦆' }[k]}</span> ${t('skins.' + k)}</button>`).join('')}</div><div class="row"><button class="btn" type="button" data-act="close">${t('cancel')}</button></div>`);
}
function useSkin(k) {
  const was = JSON.stringify(suit());
  AL.skin(suit(), k);
  closeCard(); changed(); k === 'duck' ? SFX.squeak() : SFX.woof();
  undo = () => { S.suits[S.at] = JSON.parse(was); changed(); };
  msg(t('skins.' + k), true);
}
function useStyle(k) {
  const was = JSON.stringify(suit());
  const s = AL.styleSuit(k, suit().n); s.pic = suit().pic;
  S.suits[S.at] = s;
  closeCard(); changed(); SFX.done();
  undo = () => { S.suits[S.at] = JSON.parse(was); changed(); };
  msg(t('styles.' + k), true);
}

// ---------- The rack of suits ----------
function rackCard(note = '') {
  const s = suit();
  openCard(`<h2 id="cardTitle">${t('rackTitle')}</h2>${note ? `<p class="note">${esc(note)}</p>` : ''}<div class="rack">${S.suits.map((x, i) => `<button class="suitb" type="button" data-open="${i}" aria-pressed="${i === S.at}">${x.pic ? `<img src="${x.pic}" alt="">` : '<b aria-hidden="true">?</b>'}<span>${t('suitN', { n: x.n })}</span></button>`).join('')}</div>
    <div class="row"><button class="btn" type="button" data-act="del">${t('rackDelete')}</button><button class="btn" type="button" data-act="copy">${t('rackCopy')}</button><button class="btn" type="button" data-act="send">${t('rackSend')}</button><button class="btn" type="button" data-act="get">${t('rackGet')}</button><button class="btn" type="button" data-act="new">${t('rackNew')}</button><button class="btn go" type="button" data-act="close">${t('close')}</button></div>`, { keep: true });
  void s;
}
// ---------- Sending a suit to another device (send.js) ----------
async function sendCard() {
  const s = suit(), head = `<h2 id="cardTitle">${t('sendTitle', { n: s.n })}</h2>`, back = `<button class="btn" type="button" data-act="rack">${t('close')}</button>`;
  openCard(`${head}<p role="status">${t('sendMaking')}</p><div class="row">${back}</div>`, { esc: 'rack' });
  let url = ''; try { url = await SEND.link(s); } catch (e) { }
  if (!cardOpen() || $('#cardTitle')?.textContent !== t('sendTitle', { n: s.n })) return;   // he closed it meanwhile
  if (!url) return openCard(`${head}<p>${t('sendFail')}</p><div class="row">${back}<button class="btn go" type="button" data-act="send">${t('sendAgain')}</button></div>`, { esc: 'rack' });
  openCard(`${head}<p>${t('sendNote')}</p><input class="linkbox" readonly value="${esc(url)}" aria-label="${t('sendBox')}"><div class="row">${back}${navigator.share ? `<button class="btn" type="button" data-act="shareLink">${t('sendShare')}</button>` : ''}<button class="btn go" type="button" data-act="copyLink">${t('sendCopy')}</button></div>`, { esc: 'rack' });
}
// or pasted in, for the Home Screen version, which links never open
function getCard(note = '') {
  openCard(`<h2 id="cardTitle">${t('getTitle')}</h2><p>${t('getNote')}</p><input class="linkbox" id="getBox" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${t('getBox')}"><p class="note" role="status">${note}</p><div class="row"><button class="btn" type="button" data-act="rack">${t('close')}</button><button class="btn go" type="button" data-act="getGo">${t('getGo')}</button></div>`, { esc: 'rack', focus: '#getBox' });
}
// opened from a link: once he's picked a file, the suit goes on its rack
let coming = (new URLSearchParams(location.search).get('suit') || '').replace(/[^a-f0-9]/g, '').slice(0, 32);
async function receive() {
  if (!coming) return;
  const plain = () => { coming = ''; if (location.search) history.replaceState(null, '', location.pathname); };
  const tell = (k, again) => openCard(`<h2 id="cardTitle">${t('gotTitle')}</h2><p>${t(k)}</p><div class="row"><button class="btn${again ? '' : ' go'}" type="button" data-act="close">${t('close')}</button>${again ? `<button class="btn go" type="button" data-act="receive">${t('sendAgain')}</button>` : ''}</div>`);
  if (!AL.canAdd(S.suits)) return tell('gotFull');
  let s; try { s = await SEND.get(coming); } catch (e) { return tell('gotFail', true); }
  plain(); if (!s) return tell('gotGone');
  const was = S.at; if (mode !== 'lab' || busy || !addSuit(s)) return;
  SFX.done(); undo = () => { const i = S.suits.indexOf(s); if (i < 0) return; S.suits.splice(i, 1); S.at = Math.min(was, S.suits.length - 1); changed(); }; msg(t('got', { n: s.n }), true);
}
function snap() { if (AL3D.ok && suit()) { suit().pic = AL3D.lab.snapshot(); save(); } }
function addSuit(s) {
  if (!AL.canAdd(S.suits)) { rackCard(t('rackFull')); return false; }
  snap();
  s.n = S.nextN++; S.suits.push(s); S.at = S.suits.length - 1;
  changed(); return true;
}

$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.style) return useStyle(d.style);
  if (d.skin) return useSkin(d.skin);
  if (d.open != null) { snap(); S.at = +d.open; closeCard(); changed(); SFX.pick(); return; }
  if (d.act === 'close') return closeCard();
  if (d.act === 'new') { if (addSuit(AL.newSuit())) { closeCard(); styleCard(); } return; }
  if (d.act === 'copy') { const c = JSON.parse(JSON.stringify(suit())); delete c.pic; if (addSuit(c)) closeCard(); return; }
  if (d.act === 'del') {
    if (S.suits.length < 2) return;
    return openCard(`<h2 id="cardTitle">${t('rackDelete')}</h2><p>${t('rackDeleteAsk', { n: suit().n })}</p><div class="row"><button class="btn" type="button" data-act="rack">${t('cancel')}</button><button class="btn go" type="button" data-act="delYes">${t('rackDelete')}</button></div>`, { esc: 'rack' });
  }
  if (d.act === 'delYes') { S.suits.splice(S.at, 1); S.at = Math.max(0, S.at - 1); changed(); return rackCard(); }
  if (d.act === 'rack') return rackCard();
  if (d.act === 'send') return sendCard();
  if (d.act === 'get') return getCard();
  if (d.act === 'getGo') { const m = $('#getBox').value.match(/(?:suit=|^\s*)([a-f0-9]{16})\b/i); if (!m) return getCard(t('getBad')); coming = m[1].toLowerCase(); closeCard(); return receive(); }
  if (d.act === 'receive') { closeCard(); return receive(); }
  if (d.act === 'copyLink') { const x = $('.linkbox'), ok = () => { b.textContent = t('sendCopied'); }; const old = () => { x.select(); document.execCommand('copy'); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(x.value).then(ok, old) : old(); return; }
  if (d.act === 'shareLink') { navigator.share({ url: $('.linkbox').value }).catch(() => { }); return; }
  if (d.act === 'book') return openBook('welcome');
  if (d.act === 'titleBook') return openBook('title');
  if (d.act === 'toTitle') return titleScreen();
  if (d.act === 'toLab') { closeCard(); return goLab(); }
  if (d.act === 'again') { closeCard(); return goHall(); }
});
$('#suitBtn').addEventListener('click', () => { if (!busy && mode === 'lab') rackCard(); });

// ---------- The bad guys: pick who to fight, and change them ----------
// Changing a ready-made one makes a copy of his own, so there's no saving to
// remember and the ready-made ones are always there. foes.js has the rules.
const foeName = at => at[0] === 'm' && at !== 'mix' ? t('foeMine', { n: +at[1] + 1 }) : t('foeNames.' + at);
// The pictures are drawn one after another once the card is up: all at once
// the first time held a phone still for a second or more.
const foePics = new Map(), foePicOf = d => { const k = JSON.stringify(d); return foePics.has(k) ? `src="${foePics.get(k)}"` : `data-draw="${esc(k)}"`; };
function drawFoes() {
  const i = $('#card [data-draw]'); if (!i || !cardOpen()) return; const k = i.dataset.draw, d = JSON.parse(k); if (!foePics.has(k)) foePics.set(k, d ? AL3D.foePic(d) : AL3D.hordePic());
  for (const o of document.querySelectorAll('#card [data-draw]')) if (o.dataset.draw === k) { o.src = foePics.get(k); o.removeAttribute('data-draw'); } clearTimeout(drawFoes.t); drawFoes.t = setTimeout(drawFoes, 16);
}
function foeCard(note = '') {
  const f = S.foes, d = FOES.design(f), own = f.pick !== 'mix' && f.pick[0] === 'm', full = !own && f.mine.length >= FOES.MINE, off = full ? ' disabled' : '', horde = f.pick === 'horde';
  const pic = x => foePicOf({ ...x, size: 1, speed: 1 }), tile = (at, x) => `<button class="shape" type="button" data-foe="${at}" aria-pressed="${at === f.pick}" aria-label="${esc(foeName(at))}" title="${esc(foeName(at))}">${x ? `<img ${pic(x)} alt="">` : '<b aria-hidden="true">?</b>'}</button>`;
  const slide = (k, icon, [lo, hi], step) => `<label class="slide" title="${t('foe' + k)}">${ICON(icon)}<input type="range" data-foeset="${k.toLowerCase()}" min="${lo}" max="${hi}" step="${step}" value="${d[k.toLowerCase()]}" aria-label="${t('foe' + k)}"${off}></label>`;
  openCard(`<h2 id="cardTitle">${t('foes')}</h2><div class="foes"><div class="foeBig">${d ? `<span><img ${pic(d)} alt="" data-size="${d.size}"></span>` : horde ? `<span><img ${foePicOf(null)} alt="" data-size="1.7"></span>` : '<b aria-hidden="true">?</b>'}<p><b>${esc(foeName(f.pick))}</b><br>${t('foeTips.' + (d ? d.kind : f.pick))}</p></div>
    <div class="foePick"><div class="shapes">${FOES.IDS.map(k => tile(k, FOES.plain(k))).join('')}${tile('mix')}<button class="shape" type="button" data-foe="horde" aria-pressed="${horde}" aria-label="${t('foeNames.horde')}" title="${t('foeNames.horde')}"><img ${foePicOf(null)} alt=""></button>${f.mine.map((x, i) => tile('m' + i, x)).join('')}</div>
    ${d ? `${full ? `<p class="note">${t('foeFull')}</p>` : ''}${slide('Size', 'wide', FOES.RANGE.size, .05)}${slide('Speed', 'fast', FOES.RANGE.speed, .05)}${slide('Armor', 'armor', FOES.RANGE.armor, 1)}
    <div class="frow"><p>${t('foeGun')}</p><div class="foeRow">${FOES.GUNS.map(k => `<button class="pill" type="button" data-foegun="${k}" aria-pressed="${k === d.gun}"${off}>${t('foeGuns.' + k)}</button>`).join('')}</div></div>
    <div class="frow"><p>${t('foeColor')}</p><div class="sws">${FOES.PAINTS.map(k => `<button class="sw" type="button" data-foecolor="${k}" style="--c:${D.PAINTS.find(p => p.id === k).c}" aria-pressed="${k === d.color}" aria-label="${t('paints.' + k)}" title="${t('paints.' + k)}"${off}></button>`).join('')}</div></div>` : ''}
    <div class="frow"><p>${t('foeWhere')}</p><div class="courses">${COURSES.IDS.map(k => `<button type="button" data-course="${k}" aria-pressed="${k === S.course}">${COURSES.map(k)}<span>${t('courses.' + k)}</span></button>`).join('')}</div></div>
    ${horde ? '' : `<div class="frow"><p>${t('foeMany')}</p><div class="foeRow">${Array.from({ length: FOES.MOST }, (_, i) => `<button class="pill" type="button" data-foemany="${i + 1}" aria-pressed="${f.n === i + 1}">${i + 1}</button>`).join('')}</div></div>`}</div></div>
    <p class="note" role="status">${note}</p>
    <div class="row">${own ? `<button class="btn" type="button" data-act="foeBin">${t('rackDelete')}</button>` : ''}<button class="btn" type="button" data-act="close">${t('close')}</button><button class="btn go" type="button" data-act="foeGo">${t('foeGo')}</button></div>`, { keep: true });
  clearTimeout(drawFoes.t); drawFoes.t = setTimeout(drawFoes, 30); const big = $('.foeBig img'); if (big) big.style.transform = `scale(${.55 + .45 * big.dataset.size / FOES.RANGE.size[1]})`;   // so Size shows
}
function foeSet(k, v) {
  const f = S.foes, own = f.pick[0] === 'm' && f.pick !== 'mix'; let note = '';
  if (!own) { if (f.mine.length >= FOES.MINE) return; f.mine.push(FOES.design(f)); f.pick = 'm' + (f.mine.length - 1); note = t('foeSaved'); }
  const i = +f.pick[1]; f.mine[i] = FOES.clean({ ...f.mine[i], [k]: v }); save(); SFX.pick(); foeCard(note);
}
$('#card').addEventListener('change', e => { const k = e.target.dataset?.foeset; if (k) foeSet(k, +e.target.value); });
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!d || b.disabled) return; const f = S.foes;
  if (d.foe) { f.pick = d.foe; save(); SFX.pick(); foeCard(); }
  else if (d.foegun) foeSet('gun', d.foegun); else if (d.foecolor) foeSet('color', d.foecolor);
  else if (d.course) { S.course = d.course; save(); AL3D.hall.ahead(S.course); SFX.pick(); foeCard(); }
  else if (d.foemany) { f.n = +d.foemany; save(); SFX.pick(); foeCard(); }
  else if (d.act === 'foeBin') { const i = +f.pick[1], was = f.mine.splice(i, 1)[0]; f.pick = was.kind; save(); SFX.none(); foeCard(`${t('foeGone')} <button class="pill" type="button" data-act="foeBack">${t('forge.undo')}</button>`); foeCard.was = [i, was]; }
  else if (d.act === 'foeBack' && foeCard.was) { const [i, x] = foeCard.was; foeCard.was = null; f.mine.splice(i, 0, x); f.pick = 'm' + i; save(); foeCard(); }
  else if (d.act === 'foeGo') { closeCard(); build(goHall); }
});

// ---------- Messages ----------
let msgT = 0;
function msg(text, withUndo) {
  const m = $('#msg');
  m.innerHTML = `<span>${esc(text)}</span>${withUndo ? `<button class="pill" type="button" id="undoBtn">Undo</button>` : ''}`;
  m.hidden = false;
  clearTimeout(msgT);
  if (withUndo) { $('#undoBtn').onclick = () => { if (undo) undo(); undo = null; hideMsg(); }; msgT = setTimeout(hideMsg, 6000); }
}
function hideMsg() { $('#msg').hidden = true; }

// ---------- Pick a file, the title, help ----------
function fileSum(d) { return d.suits?.length ? t('fileSum', { n: d.suits.length, b: (d.best?.targets || 0) + (d.best?.bots || 0) * 5 }) : t('fileNew'); }
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  Object.assign(S, DEF(), DEV, store.load(n));
  S.foes = FOES.tidy(S.foes); if (!COURSES.IDS.includes(S.course)) S.course = 'hall';
  if (!S.suits.length) { const s = AL.styleSuit('power', S.nextN++); S.suits.push(s); S.at = 0; }
  S.at = Math.min(S.at, S.suits.length - 1);
  for (const x of S.suits) { x.made = x.made || {}; for (const [k, m] of Object.entries(x.made)) if (m.custom && !(m.custom = FORGE.clean(m.custom))) { delete x.made[k]; if (k.startsWith('w-')) { if (x.weapons[k.slice(2)] === 'custom') x.weapons[k.slice(2)] = 'none'; } else if (x.dog?.[k] === 'custom') x.dog[k] = 'none'; } }
  for (const x of S.suits) for (const pc of Object.values(x.pieces)) if (pc.shape === 'custom' && !(pc.custom = FORGE.clean(pc.custom))) pc.shape = 'none';
  for (const x of S.suits) { x.dog = { dhelm: 'none', dvest: 'none', dboots: 'none', dback: 'none', dgun: 'none', ...(x.dog || {}) }; x.buddy = x.buddy || 'corgi'; AL.match(x); }
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
// The game opens on the kit's title screen (23 Dec): what Armor Lab is, How
// to play and Play, then Pick a file. The intro and How to play used to sit
// on top of Pick a file.
function titleScreen() {
  if (busy) return;
  if (mode === 'hall') leaveHall();
  mode = 'title'; showLab(false);
  RDG.title(CARD, { name: t('title'), text: t('titleText'), onPlay: pickCard, onHowto: () => openBook('title'), labels: { play: t('play'), howto: t('book.open'), home: t('allGames') } });
}
function pickCard() {
  if (busy) return;
  if (mode === 'hall') leaveHall();
  mode = 'title'; showLab(false);
  openCard(`<h2 id="cardTitle">${t('pickFile')}</h2><div id="who"></div><div class="row"><button class="btn" type="button" data-act="toTitle">${t('back')}</button></div>`, { esc: 'toTitle' });
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => {
    useFile(n, m);
    closeCard();
    goLab();
    if (!S.seenHelp && !coming) { S.seenHelp = true; save(); welcomeCard(); }
    receive();
  } });
  const f = $('#who button'); if (f) f.focus();
}
function welcomeCard() {
  openCard(`<h2 id="cardTitle">${t('title')}</h2><p>${t('welcome')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('welcomeGo')}</button><button class="btn go" type="button" data-act="book">${t('welcomeBook')}</button></div>`);
}
$('#whoBtn').addEventListener('click', pickCard);
function toggleHelp(open = $('#help').hidden) {
  $('#help').hidden = !open; $('#helpBtn').setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('help-open', open);
  if (open) { $('#helpTitle').textContent = t('helpTitle'); $('#helpList').innerHTML = STR.help.map(l => `<li>${esc(l)}</li>`).join(''); $('#helpClose').focus(); }
}
$('#helpBtn').addEventListener('click', () => toggleHelp());
$('#helpBook').textContent = t('book.open');
$('#helpBook').addEventListener('click', () => { toggleHelp(false); openBook('help'); });
$('#helpClose').addEventListener('click', () => toggleHelp(false));
$('#helpClose').setAttribute('aria-label', t('closeHelp'));
const soundLabel = () => { $('#soundBtn').textContent = S.sound ? '🔔' : '🔕'; $('#soundBtn').setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off'); };
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); soundLabel(); });
soundLabel();

// How to play: the picture book (book.js)
let bookFrom = 'help';
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: ALBOOK.pages(), labels: STR.book.labels, onClose: () => { closeCard(); if (bookFrom === 'title') titleScreen(); } });
function openBook(from) { bookFrom = from; openCard('<div id="book"></div>'); book.show($('#book'), 0); }

// ---------- The lab ----------
function showLab(on) {
  if (CREATOR.isOpen()) CREATOR.close();
  zoomed = false; if (window.AL3D?.ok) AL3D.lab.only(null); $('#backBtn').hidden = true;
  $('#panel').hidden = !on; $('#zoom').hidden = !on; $('#suitBtn').hidden = !on;
  $('#helpBtn').hidden = mode === 'title';
  if (!on) { labelsEl.hidden = true; }
}
function goLab() {
  mode = 'lab'; if (window.AL3D) AL3D.mode = 'lab';
  $('#hud').hidden = true; $('#pad').hidden = true; btns.el.hidden = true; $('#labBtn').hidden = true;
  showLab(true);
  changed();
}

// ---------- Taking too long ----------
// Randi, 22 Dec: "we need a bit of silly". Left standing with nothing
// happening, the suit farts: a green puff, the sound, and the buddy jumps.
// In the test hall the same fart knocks over a robot standing too close.
let idle = 0;
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { idle = 0; }, true));
const IDLE_LAB = 25, IDLE_HALL = 14;
function idleFart(dt) {
  idle += dt;
  AL3D.lab.bored(mode === 'lab' && !zoomed && !busy && !cardOpen() ? Math.max(0, Math.min(1, (idle - IDLE_LAB + 7) / 3)) : 0);
  if (H) H.bored = Math.max(0, Math.min(1, (idle - IDLE_HALL + 5) / 3));
  if (mode === 'lab' && !zoomed && !busy && !cardOpen() && idle > IDLE_LAB) {
    idle = -10 - Math.random() * 20;
    SFX.fart(); AL3D.lab.puff();
    setTimeout(() => { if (suit().buddy !== 'none') { buddySound(); AL3D.lab.dogHop(); } msg(t('oops')); setTimeout(hideMsg, 1800); }, 700);
  }
  if (mode === 'hall' && H && !cardOpen() && idle > IDLE_HALL) { idle = -8 - Math.random() * 10; gasCloud(H.body.x, H.body.z, 2.2, 1, 'idle'); }
}

// ---------- The test hall ----------
// Everything here is rules.js (the suit's flight, shots, the robot, loose
// pieces); this loop reads the controls and keeps score.
const WORLD = { size: 17.4, top: 13, boxes: [] };   // boxes: the course's cover (courses.js)
let H = null;    // the hall's state while testing
const TARGET_SPOTS = [[-6, -4, 1.6], [6, -5, 1.6], [-10, 6, 1.6], [10, 4, 1.6], [0, -12, 1.6], [-14, -6, 2.6, 1], [14, -10, 2.6, 1], [-9, 13, 2.6, 1]];
function goHall() {
  if (!AL3D.ok) return;
  snap();
  mode = 'hall'; AL3D.mode = 'hall';
  showLab(false); toggleHelp(false); hideMsg();
  $('#hud').hidden = false; $('#labBtn').hidden = false;
  $('#pad').hidden = !matchMedia('(pointer: coarse)').matches;
  btns.el.hidden = false;
  stats = AL.stats(suit());
  const horde = S.foes.pick === 'horde', course = COURSES.get(S.course), plain = S.course === 'hall'; WORLD.boxes = course.boxes;
  AL3D.hall.reset(); AL3D.hall.setCourse(S.course, horde);
  AL3D.hall.setSuit(suit(), stats);
  H = {
    body: AL.newBody(stats), shots: [], loose: [], robots: horde ? [] : FOES.squad(S.foes, 1), horde: horde ? HORDE.start(S.course) : null, level: 1, next: 0,
    targets: horde ? [] : TARGET_SPOTS.filter(([x, z, , high]) => plain || (!high && !COURSES.covered(x, z, WORLD.boxes, .6))).map(([x, z, h, high]) => ({ x, z, h: h + (high ? 1 : 0), base: 0, face: Math.atan2(-x, -z), ang: 0, w: 0, down: false, back: 0, high: !!high })),
    tally: { targets: 0, bots: 0, blocks: 0, ducks: 0 },
    dog: { x: -1.2, y: 0, z: 7.5, yaw: Math.PI, how: 'stand', vy: 0 }, dogFlies: AL.dogFlies(suit()), barkT: 4,
    // the rubber duck, hiding on a crate in a far corner
    duck: { x: 16, y: 1.3 + .1, z: 15, r: .1, found: false, rx: 0, ry: 0, rz: 0 }, swing: -1, aimT: 0, cd: { right: 0, left: 0, mount: 0 }, shield: false, look: 0,
    // how it held up, for the report at the end
    regions: AL.regions(suit()), log: { where: {}, fired: 0, landed: 0, dealt: 0, took: 0 },
  };
  // on a course he starts at his end of it, where the cover is his
  if (!plain) { const p = course.spots[0]; Object.assign(H.body, { x: p[0], z: p[1], yaw: COURSES.facing(p) }); AL3D.hall.behind(H.body); Object.assign(H.dog, { x: p[0] - 1, z: p[1] + .5 }); Object.assign(H.duck, { y: H.duck.r }); }
  // what each made weapon can do, worked out once for the test
  H.made = {}; for (const h of D.HANDS) { const m = suit().weapons[h] === 'custom' && suit().made['w-' + h]; if (m) { const a = FORGE.arm(m.custom); H.made[h] = { ...a, c: m.custom, cd: a.guns.map(() => 0), every: .32 + FORGE.weigh(m.custom, m, D.mat).kg * .05 }; } }
  H.pet = AL.petArm(suit());
  const all = Object.values(H.made), guns = all.flatMap(a => a.guns), r = suit().weapons.right;
  const w = D.weapon(r) || D.weapon(suit().weapons.mount) || (guns.length ? guns.every(g => g.gun.gas) ? { kind: 'gas' } : { kind: 'shot' } : null);
  btns.label('a', stats.canFly ? t('btnFly') : t('btnJump'));
  btns.label('b', !w ? t('btnSwing') : w.kind === 'gas' ? t('btnFart') : w.kind === 'melee' ? t('btnSwing') : w.lob ? t('btnThrow') : t('btnFire'));
  btns.label('x', stats.shield ? t('btnShield') : '');
  SFX.powerUp(AL3D.hall.powerUp()); setTimeout(() => { if (mode === 'hall' && !AL3D.hall.ready()) say(t('opening'), 1800); }, 350);
  $('#labBtn').textContent = '🔧 ' + t('toLab');
  hud();
}
function leaveHall() {
  if (!H) return;
  S.best.targets = Math.max(S.best.targets, H.tally.targets);
  S.best.bots = Math.max(S.best.bots, H.tally.bots);
  if (H.horde) { S.best.wave = Math.max(S.best.wave || 0, H.horde.wave); hideMsg(); }
  save(); H = null;
}
$('#labBtn').addEventListener('click', () => { const log = H?.log, tally = H && { ...H.tally, wave: H.horde?.wave }, reg = H?.regions; leaveHall(); goLab(); if (log && (log.fired || log.took || log.dealt)) reportCard(log, tally, reg); });

// ---------- The report: how it held up, and what to make better ----------
function reportCard(log, tally, reg, down) {
  const W = Object.keys(AL.REGION), s = suit(), most = W.filter(r => log.where[r]).sort((a, b) => log.where[b].dmg - log.where[a].dmg)[0], rate = log.fired ? log.landed / log.fired : 1, arms = D.HANDS.filter(h => s.weapons[h] === 'custom' && !FORGE.isSlab(s.made['w-' + h].custom.base));
  const power = arms.reduce((n, h) => n + FORGE.tally(s.made['w-' + h].custom, 1).power, 0);
  // one thing to do next, the most useful first
  const [tip, fix] = most && reg[most].take > 1.3 ? ['tipBare', most] : log.took > 40 && !tally.blocks && stats.shield ? ['tipBlock'] : log.fired > 11 && rate < .25 ? ['tipMiss', 'weapon'] : log.took > 60 ? ['tipPart', most] : arms.length && power < 2.2 && log.dealt < 8 ? ['tipWeak', 'weapon'] : most ? ['tipPart', most] : ['tipGood'];
  const part = fix && fix !== 'weapon' ? t('repWhere.' + fix) : '', hot = r => { const d = log.where[r]?.dmg || 0; return !d ? 'none' : d >= 40 ? 'bad' : 'some'; };
  const mark = (r, x, y, shape) => `<g class="rep-${hot(r)}">${shape}<text x="${x}" y="${y}">${log.where[r] ? '−' + Math.round(log.where[r].dmg) : '✓'}</text></g>`;
  const body = `<svg class="repBody" viewBox="0 0 150 190" role="img" aria-label="${W.map(r => `${t('repWhere.' + r)} ${log.where[r] ? Math.round(log.where[r].dmg) : 0}`).join(', ')}">${mark('head', 60, 27, '<rect x="42" y="6" width="36" height="34" rx="14"/>')}${mark('chest', 60, 75, '<path d="M34 46h52l4 10-6 44H36l-6-44z"/>')}${mark('arms', 16, 83, '<rect x="4" y="50" width="24" height="60" rx="8"/><rect x="92" y="50" width="24" height="60" rx="8"/>')}${mark('legs', 60, 124, '<path d="M36 106h48l2 76H64l-4-46-4 46H34z"/>')}${mark('back', 134, 83, '<rect x="121" y="58" width="26" height="42" rx="7"/>')}<text class="repName" x="134" y="114">${t('repWhere.back')}</text></svg>`;
  openCard(`<h2 id="cardTitle">${tally.wave ? t('hordeOver', { n: tally.wave }) : t(down ? 'repairTitle' : 'report')}</h2><div class="report">${body}<div><p class="repTip"><b>${t(tip, { part })}</b></p>
    <p>${log.took ? t('repTook', { n: Math.round(log.took) }) : t('repClean')}<br>${t('repBlocks', { n: tally.blocks })}</p><p>${t('repDealt', { n: log.dealt })}${log.fired ? '<br>' + t('repHits', { n: log.landed, of: log.fired }) : ''}</p>
    <p class="note">${tally.wave ? `🧟 ${tally.bots} · 🛡️ ${tally.blocks}<br>${t('bestWave', { n: S.best.wave })}` : `🎯 ${tally.targets} · 🤖 ${tally.bots} · 🛡️ ${tally.blocks}<br>${t('best', { t: S.best.targets, b: S.best.bots })}`}</p></div></div>
    <div class="row"><button class="btn" type="button" data-act="${down ? 'toLab' : 'close'}">${t(down ? 'repairGo' : 'close')}</button><button class="btn${fix ? '' : ' go'}" type="button" data-act="again">${t('tryAgain')}</button>${fix ? `<button class="btn go" type="button" data-fix="${fix}">${fix === 'weapon' ? t('repWeapon') : t('repFix', { part: part.toLowerCase() })}</button>` : ''}</div>`, { esc: down ? 'toLab' : 'close' });
}
// its button goes straight to the part to work on
$('#card').addEventListener('click', e => {
  const f = e.target.closest('[data-fix]')?.dataset.fix; if (!f) return; const s = suit(); closeCard(); goLab();
  if (f !== 'weapon') return openArea(f);
  openArea('weapons', 'w-' + (D.HANDS.find(h => s.weapons[h] === 'custom' ? !FORGE.isSlab(s.made['w-' + h].custom.base) : D.weapon(s.weapons[h]) && D.weapon(s.weapons[h]).kind !== 'shield') || 'right'));
});
// a hit that landed on him
function took(r, n) { const w = H.log.where[r] = H.log.where[r] || { n: 0, dmg: 0 }; w.n++; w.dmg += n; H.log.took += n; }

function hud() {
  const b = H.body;
  const meter = (id, k, txt) => { $('#' + id + 'F').style.width = Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'; $('#' + id + 'L').textContent = txt; };
  meter('hp', b.hp / stats.hp, `${t('hud.armor')} ${Math.ceil(b.hp)}`);
  meter('pw', stats.draw ? stats.power : 0, `${t('hud.power')} ${stats.draw ? Math.round(stats.power * 100) + '%' : '–'}`);
  meter('lf', stats.lift / 2, `${t('hud.lift')} ×${stats.lift.toFixed(1)}`);
  $('#hpM').classList.toggle('warn', b.hp / stats.hp < .3);
  $('#tally').innerHTML = H.horde ? `<b>${H.horde.rest > 0 ? t('waveNext', { n: Math.ceil(H.horde.rest) }) : t('wave', { n: H.horde.wave }) + ' · ' + t('waveLeft', { n: HORDE.left(H.horde) })}</b> · 🧟 ${H.tally.bots}` : `🎯 ${H.tally.targets} · 🤖 ${H.tally.bots} · 🛡️ ${H.tally.blocks}${H.tally.ducks ? ' · 🦆' : ''}`;
  if (H.horde) $('#tally').removeAttribute('aria-label'); else $('#tally').setAttribute('aria-label', `${t('tally.targets')} ${H.tally.targets}, ${t('tally.bots')} ${H.tally.bots}, ${t('tally.blocks')} ${H.tally.blocks}`);
}
let popT = 0;
function pop(text, x, y, z, cls = '') {
  const p = AL3D.hall.screen(x, y, z); if (!p.on) return;
  const el = $('#pop'); el.textContent = text; el.className = 'pop ' + cls; el.hidden = false;
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  clearTimeout(popT); popT = setTimeout(() => { el.hidden = true; }, 700);
}

// what the weapon hand does: a swing, a shot, a throw. With nothing in the
// right hand the mount fires, and with nothing at all it's a punch.
const MEND = .4;   // how much of his armor a rest between waves puts back
const PUNCH = { id: 'punch', kind: 'melee', reach: 1.2, dmg: 1, every: .4 };
function useWeapon(hand) {
  if (H.made[hand]) return useMade(hand);
  const s = suit(), w = D.weapon(s.weapons[hand]) || (hand === 'right' && !D.weapon(s.weapons.mount) && !Object.values(H.made).some(a => a.guns.length || a.dmg) ? PUNCH : null);
  if (!w || w.kind === 'shield' || H.cd[hand] > 0) return;
  H.cd[hand] = w.every || .5;
  const b = H.body, f = AL.facing(b.yaw);
  if (w.kind === 'gas') { gasCloud(b.x + f.x * w.range, b.z + f.z * w.range, w.radius, w.dmg); return; }
  if (w.kind === 'melee') {
    swingAt(w, b, f, hand);
    return;
  }
  // a shot: helped toward the nearest robot or target in front, so a young
  // player hits what he points at
  const from = { x: b.x + f.x * .5 - f.z * (hand === 'mount' ? .25 : .3), y: b.y + (hand === 'mount' ? 1.55 : 1.2), z: b.z + f.z * .5 + f.x * .3 };
  let aim = null, best = Infinity;
  const consider = (x, y, z) => { const dx = x - from.x, dz = z - from.z, d = Math.hypot(dx, dz); if (d < 1 || d > 30) return; if ((f.x * dx + f.z * dz) / d < .82) return; if (d < best) { best = d; aim = { x, y, z, d }; } };
  H.robots.forEach(r => { if (!hid(r)) consider(r.x, midOf(r), r.z); });
  H.targets.forEach(tg => { if (!tg.down) consider(tg.x, tg.h - .03, tg.z); });
  const sp = w.speed, g = w.grav || 0;
  let v;
  if (aim) { const tt = aim.d / sp; v = { x: (aim.x - from.x) / tt, y: (aim.y - from.y) / tt + AL.G * g * tt / 2, z: (aim.z - from.z) / tt }; }
  else v = { x: f.x * sp, y: w.lob ? sp * .45 : 0, z: f.z * sp };
  H.log.fired++;
  H.shots.push(AL.shot(from.x, from.y, from.z, v.x, v.y, v.z, { from: 'me', dmg: w.dmg, grav: g, look: w.glow ? 'glow' : w.id === 'darts' ? 'dart' : w.lob ? 'lob' : 'me', lob: !!w.lob }));
  H.aimT = .25;
  SFX.fire(); flash('fire');
}
// A made weapon: every barrel fires the way it points, each at its own pace,
// and kicks him the other way. Only the ones pointing ahead are helped onto
// a target. A weapon with a blade swings as well.
function useMade(hand) {
  const m = H.made[hand], b = H.body, f = AL.facing(b.yaw);
  if (m.dmg && H.cd[hand] <= 0) { H.cd[hand] = m.every; swingAt({ reach: m.reach, dmg: m.dmg }, b, f, hand); }
  const v = AL.volley(m, hand, b, stats, AL.aimAt(b, [...H.robots.filter(r => !hid(r)).map(r => ({ x: r.x, y: midOf(r), z: r.z })), ...H.targets.filter(tg => !tg.down).map(tg => ({ x: tg.x, y: tg.h - .03, z: tg.z }))], WORLD.boxes));
  for (const g of v.gas) gasCloud(g.x, g.z, g.r, g.dmg);
  if (v.shots.length) { H.shots.push(...v.shots); H.log.fired += v.shots.length; SFX.fire(); flash('fire'); H.aimT = .25; }
  while (H.shots.length > 150) H.shots.splice(H.shots.findIndex(s => s.from === 'me'), 1);
}
function swingAt(w, b, f, hand) {
  if (hand !== 'left') H.swing = 0; SFX.swing(); flash('fire');
  const bots = H.robots.filter(r => !hid(r));
  AL.melee(b, w, bots.map(r => ({ x: r.x, y: r.y, z: r.z, r: r.wide }))).forEach(i => hitBot(bots[i], w.dmg, f));
  AL.melee(b, w, H.targets.map(tg => ({ x: tg.x, y: tg.h - 1.5, z: tg.z, r: .5 }))).forEach(i => hitTarget(H.targets[i]));
  if (AL.melee(b, w, [{ x: H.duck.x, y: H.duck.y - 1, z: H.duck.z, r: .3 }]).length) findDuck(f);
}
function hitBot(r, dmg, push) {
  if (hid(r)) return;
  const got = r.zombie ? { off: HORDE.hit(H.horde, r, dmg, push) } : FOES.hit(r, dmg, push), off = got.off, top = r.y + r.tall;
  if (got.block) { SFX.block(); AL3D.hall.burst({ x: r.x + Math.sin(r.yaw) * r.wide, y: r.y + r.tall * .6, z: r.z + Math.cos(r.yaw) * r.wide }, 12); pop(t(got.broke ? 'guardGone' : 'blocked'), r.x, top + .2, r.z, 'block'); return; }
  H.log.dealt += dmg;
  for (const part of off) {
    const o = AL.loose(r.x, partY(r, part), r.z, (push?.x || 0) * 3 + (Math.random() - .5) * 3, 2 + Math.random() * 2.5, (push?.z || 0) * 3 + (Math.random() - .5) * 3, part.startsWith('leg') ? .3 : .25);
    o.kind = part; o.foe = r; H.loose.push(o);
  }
  AL3D.hall.burst({ x: r.x, y: midOf(r), z: r.z }, 20);
  SFX.crunch(); pop(t('hit'), r.x, top + .2, r.z, 'hit');
  if (r.down) {
    H.tally.bots++; SFX.down(); if (!r.zombie) r.gone = true;
    if (!r.zombie && !H.robots.some(q => !q.down)) { H.level++; H.next = 3; }
  }
  while (H.loose.length > 40) H.loose.shift();
}
// the duck: hit it and it squeaks and tumbles off (once a test)
function findDuck(push) {
  const d = H.duck;
  if (!d.found) { d.found = true; H.tally.ducks = 1; pop(t('duckFound'), d.x, d.y + .6, d.z, 'block'); }
  SFX.squeak();
  Object.assign(d, { vx: (push?.x || 0) * 3 + (Math.random() - .5) * 2, vy: 4, vz: (push?.z || 0) * 3 + (Math.random() - .5) * 2, wx: 6, wy: 9, wz: 4, still: 0, loose: true });
}
// a green cloud: every robot in it is knocked about, targets fall over
function gasCloud(x, z, radius, dmg, why) {
  SFX.fart();
  AL3D.hall.burst({ x, y: .6, z }, 60, 'gas');
  pop(t(why === 'idle' ? 'oops' : 'pfft'), x, 2.4, z, 'gas');
  H.robots.forEach(rb => { if (!hid(rb) && rb.y < 3 && Math.hypot(rb.x - x, rb.z - z) < radius) { hitBot(rb, dmg, { x: (rb.x - x) / radius, z: (rb.z - z) / radius }); pop(t('ew'), rb.x, 2.6, rb.z, 'gas'); } });
  H.targets.forEach(tg => { if (Math.hypot(tg.x - x, tg.z - z) < radius) hitTarget(tg); });
}
function hitTarget(tg) {
  if (tg.down) return;
  tg.down = true; tg.w = 5; tg.back = 5;
  H.tally.targets++; SFX.ding();
  AL3D.hall.burst({ x: tg.x, y: tg.h, z: tg.z }, 12);
}

// ---------- The zombies ----------
// They come apart and are hit like the robots, by horde.js' own rules.
const hid = r => r.zombie ? HORDE.hidden(r) : FOES.hidden(r), midOf = r => r.zombie ? HORDE.mid(r) : FOES.mid(r), touchBot = (r, s) => r.zombie ? HORDE.touches(r, s) : FOES.touches(r, s);
// where on it a part was, for the piece that comes off
const partY = (r, part) => { const y = r.y + r.size * { head: 1.85, chest: 1.35, armL: 1.4, armR: 1.4, legL: .6, legR: .6 }[part]; return !r.zombie ? y : HORDE.low(r) ? .4 : y * r.tall / 2; };
let calmT = 0;
function stepHorde(dt) {
  const h = H.horde, b = H.body, was = h.wave, o = HORDE.step(h, [{ id: 'me', x: b.x, y: b.y, z: b.z, down: false }], dt, WORLD); H.robots = h.list;
  for (const [f, x, z] of o.fx) hordeSound(f, x, z); for (const q of o.bumps) bumped(q);
  if (h.wave !== was) { say(t('wave', { n: h.wave })); S.best.wave = Math.max(S.best.wave || 0, h.wave); }
}
const say = (text, ms = 2600) => { msg(text); clearTimeout(calmT); calmT = setTimeout(hideMsg, ms); };
function hordeSound(f, x, z) {
  const at = { x, y: .1, z }, d = Math.hypot(H.body.x - x, H.body.z - z);
  if (f === 'wave') SFX.wave(); else if (f === 'groan') SFX.groan(d); else if (f === 'swipe') SFX.swing(); else if (f === 'rise') { SFX.dig(); AL3D.hall.burst(at, 26, 'smoke'); }
  else if (f === 'slam') { SFX.thud(); AL3D.hall.shake(.2); AL3D.hall.burst(at, 40, 'smoke'); }
  // a rest: some of his armor is mended, so the next wave is a fair one
  else if (f === 'clear') { SFX.done(); H.body.hp = Math.min(stats.hp, H.body.hp + stats.hp * MEND); say(t('waveClear')); }
}

// ---------- Controls ----------
// Keyboard: arrows or WASD move, Space (A) jumps and held flies, X (B) the
// weapon, C (X) the shield, Q and E turn the view (and spin the suit in the
// lab). A controller presses the same keys (RDG.pad, the standard).
const held = new Set();
let jumpHit = false;
const stick = RDG.stick('#pad', '#knob');
const btns = RDG.buttons({ a: t('btnJump'), b: t('btnFire'), x: t('btnShield') });
btns.el.hidden = true;
addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (mode === 'hall' && !cardOpen()) {
    if (k === 'Escape') { e.preventDefault(); $('#menuBtn')?.click(); return; }
    if (k === 'h') { toggleHelp(); return; }
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
    if (k === ' ' && !e.repeat) jumpHit = true;
    held.add(k);
    return;
  }
  if (mode === 'creator' && !cardOpen() && CREATOR.keyed(e)) return;
  if (mode === 'creator' && !cardOpen()) { const tt = AL3D.creator.tt; if (k === 'q') tt.turn(.25); else if (k === 'e') tt.turn(-.25); else if (k === 'h') toggleHelp(); }
  if (mode === 'lab' && !cardOpen() && !busy) {
    if (k === 'q') AL3D.lab.tt.turn(.25);
    else if (k === 'e') AL3D.lab.tt.turn(-.25);
    else if (k === 'h') toggleHelp();
    else if (k === 'Escape' && zoomed) wholeSuit();
    else if (k === 'Escape' && AL3D.lab.exploded()) { AL3D.lab.explode(false); SFX.snap(); renderActs(); }
  }
});
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; held.delete(k); });
addEventListener('blur', () => held.clear());
RDG.pad({ standard: true, stick, l: 'q', r: 'e', menu: () => cardOpen() || mode !== 'hall', look: (x) => { if (H) H.look = x; } });
RDG.noZoom(() => mode === 'hall' && !cardOpen(), ['#pad', btns.el]);

// zoom in the lab: + and −, the keys; the turntable has its own pinch and wheel
let zoomer = null;

function stepHall(dt, now) {
  const b = H.body, keys = k => held.has(k);
  let f = 0, r = 0;
  if (keys('ArrowUp') || keys('w')) f += 1;
  if (keys('ArrowDown') || keys('s')) f -= 1;
  if (keys('ArrowRight') || keys('d')) r += 1;
  if (keys('ArrowLeft') || keys('a')) r -= 1;
  if (stick.on) { f = -stick.y; r = stick.x; }
  const cy = AL3D.hall.camYaw(), F = { x: -Math.sin(cy), z: -Math.cos(cy) }, R = { x: Math.cos(cy), z: -Math.sin(cy) };
  let mx = F.x * f + R.x * r, mz = F.z * f + R.z * r;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const input = { mx, mz, jump: keys(' '), jumpHit };
  jumpHit = false;
  const ev = AL.stepBody(b, input, stats, dt, WORLD);
  if (ev.includes('jump')) SFX.jump();
  if (ev.includes('thud')) { SFX.thud(); AL3D.hall.shake(.25); pop(t('thud'), b.x, b.y + .3, b.z, 'thud'); AL3D.hall.burst({ x: b.x, y: .05, z: b.z }, 24, 'smoke'); }
  H.shield = keys('c') && stats.shield > 0;
  if (keys('x') && !H.shield) { useWeapon('right'); useWeapon('mount'); if (H.made.left) useMade('left'); }
  for (const h of D.HANDS) H.cd[h] = Math.max(0, H.cd[h] - dt);
  for (const m of Object.values(H.made)) m.cd = m.cd.map(k => Math.max(0, k - dt));
  if (H.swing >= 0) { H.swing += dt / .35; if (H.swing >= 1) H.swing = -1; }
  H.aimT = Math.max(0, H.aimT - dt);

  // the robots, or the zombies
  if (H.horde) stepHorde(dt); else {
  H.next = Math.max(0, H.next - dt);
  H.robots = H.robots.filter(r => !r.gone || H.next > 0 || H.robots.some(q => !q.down));
  if (!H.robots.some(r => !r.down) && H.next <= 0) H.robots = FOES.squad(S.foes, H.level);
  for (const rb of H.robots) { const o = FOES.step(rb, b, dt, WORLD); H.shots.push(...o.shots); for (const f of o.fx) foeSound(f, rb); if (o.bump) bumped(o.bump); }
  }

  // shots
  for (const s of H.shots) {
    AL.stepShot(s, dt, WORLD);
    if (s.dead && s.lob && s.floor) {
      // a grenade bursts where it lands
      AL3D.hall.burst({ x: s.x, y: .2, z: s.z }, 40, 'smoke'); AL3D.hall.burst({ x: s.x, y: .2, z: s.z }, 30); SFX.thud();
      H.robots.forEach(rb => { if (rb.y < 2 && Math.hypot(rb.x - s.x, rb.z - s.z) < 2.4) hitBot(rb, s.dmg, null); });
      H.targets.forEach(tg => { if (Math.hypot(tg.x - s.x, tg.z - s.z) < 2.4) hitTarget(tg); });
    }
    if (s.dead) continue;
    if (s.from === 'me') {
      for (const rb of H.robots) if (touchBot(rb, s)) { s.dead = true; if (!s.bounced && !s.pet) H.log.landed++; hitBot(rb, s.dmg, { x: s.vx / 30, z: s.vz / 30 }); break; }
      if (!s.dead) for (const tg of H.targets) if (!tg.down && Math.hypot(s.x - tg.x, s.y - (tg.h - .03), s.z - tg.z) < .55) { s.dead = true; if (!s.bounced && !s.pet) H.log.landed++; hitTarget(tg); break; }
      if (!s.dead && Math.hypot(s.x - H.duck.x, s.y - H.duck.y, s.z - H.duck.z) < .4) { s.dead = true; findDuck({ x: s.vx / 30, z: s.vz / 30 }); }
    } else if (AL.touches(s, b.x, b.y, b.z, .45, 1.85)) {
      const r = AL.whereHit(b, s, { x: s.vx, z: s.vz }), was = b.hp, whole = s.dmg; s.dmg *= H.regions[r].take;
      const res = AL.hitSuit(b, stats, s, H.shield); if (res === 'block') s.dmg = whole; else took(r, was - b.hp);
      if (res === 'block') { H.tally.blocks++; SFX.block(); flash('block'); pop(t('blocked'), b.x, b.y + 2, b.z, 'block'); AL3D.hall.burst({ x: s.x, y: s.y, z: s.z }, 16); }
      else { SFX.hit(); flash('hit'); AL3D.hall.shake(.12); pop('-' + Math.round(AL.HIT * s.dmg), b.x, b.y + 2, b.z, 'ouch'); }
    }
  }
  H.shots = H.shots.filter(s => !s.dead);
  // targets fall over and stand back up a while later
  for (const tg of H.targets) {
    if (tg.down) {
      tg.w += 14 * dt; tg.ang += tg.w * dt;
      if (tg.ang > Math.PI / 2) { tg.ang = Math.PI / 2; tg.w = -tg.w * .25; if (Math.abs(tg.w) < .4) tg.w = 0; }
      tg.back -= dt; if (tg.back <= 0) { tg.down = false; }
    } else if (tg.ang > 0) tg.ang = Math.max(0, tg.ang - dt * 2.5);
  }
  for (const o of H.loose) AL.stepLoose(o, dt, WORLD);
  if (H.duck.loose) AL.stepLoose(H.duck, dt, WORLD);
  stepDog(dt);

  if (b.hp <= 0) return repair();
  hud();
  AL3D.hall.frame(dt, { body: b, shield: H.shield, swing: H.swing, aim: H.aimT > 0 ? 1 : 0, robots: H.robots, targets: H.targets, shots: H.shots, loose: H.loose, look: H.look || ((keys('q') ? -1 : 0) + (keys('e') ? 1 : 0)), dog: H.dog, duck: H.duck, bored: H.bored }, now);
}
// a bad guy ran into him: a shield up toward it takes the blow
function bumped(q) {
  const b = H.body, f = AL.facing(b.yaw);
  if (H.shield && !q.up && f.x * -q.x + f.z * -q.z > .4) { H.tally.blocks++; SFX.block(); flash('block'); pop(t('blocked'), b.x, b.y + 2, b.z, 'block'); return; }
  const r = q.up ? 'legs' : AL.whereHit(b, { x: b.x, y: b.y + 1.2, z: b.z }, q), n = AL.HIT * q.dmg * H.regions[r].take, was = b.hp;
  b.hp = Math.max(0, b.hp - n); took(r, was - b.hp); b.vx += q.x * 5; b.vz += q.z * 5; if (q.up) { b.vy = q.up; b.ground = false; }
  SFX.hit(); flash('hit'); AL3D.hall.shake(.25); pop('-' + Math.round(n), b.x, b.y + 2, b.z, 'ouch');
}
// what each one sounds like, and the dust it kicks up
function foeSound(f, r) {
  const at = { x: r.x, y: .1, z: r.z };
  if (f === 'dig') { SFX.dig(); AL3D.hall.burst(at, 30, 'smoke'); } else if (f === 'rumble') { SFX.rumble(); AL3D.hall.shake(.12); } else if (f === 'burst') { SFX.thud(); AL3D.hall.burst(at, 50, 'smoke'); AL3D.hall.burst(at, 30); }
  else if (f === 'screech') SFX.screech(); else if (f === 'wind') SFX.wind(); else if (f === 'fade') SFX.fade(); else if (f === 'eyes') SFX.eyes();
}
// The corgi keeps beside the suit, a little behind on its right. With
// jets it flies up alongside; without, it waits underneath and barks.
function stepDog(dt) {
  const b = H.body, d = H.dog, v = AL.petFire(H.pet, d, H.robots.filter(r => !hid(r)).map(r => ({ x: r.x, y: midOf(r), z: r.z })), WORLD.boxes, dt);
  if (v) { for (const g of v.gas) gasCloud(g.x, g.z, g.r, g.dmg); if (v.shots.length) { H.shots.push(...v.shots); SFX.pet(); d.kick = 1; } }
  d.kick = Math.max(0, (d.kick || 0) - dt * 6); AL.follow(d, b, H.dogFlies, dt, WORLD);
  d.barkT -= dt;
  if (d.barkT <= 0) {
    d.barkT = 3 + Math.random() * 4;
    if (suit().buddy !== 'none' && H.robots.some(r => !r.down && Math.hypot(r.x - d.x, r.z - d.z) < 10)) { buddySound(); pop(t('says.' + suit().buddy), d.x, d.y + .9, d.z, 'thud'); }
  }
}
function repair() {
  const { log, tally, regions, horde } = H;
  leaveHall(); reportCard(log, { ...tally, wave: horde?.wave }, regions, true);
  mode = 'lab'; AL3D.mode = 'lab';
}

// ---------- The frame ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!window.AL3D?.ok || AL3D.lost) return;
  idleFart(dt);
  try {
    if (mode === 'hall' && H) { if (!cardOpen()) stepHall(AL3D.hall.ready() ? dt : 0, now); else AL3D.hall.frame(0, { body: H.body, shield: false, swing: -1, aim: 0, robots: H.robots, targets: H.targets, shots: H.shots, loose: H.loose, look: 0, dog: H.dog, duck: H.duck, bored: H.bored }, now); }
    else if (mode === 'creator') { if (!cardOpen()) CREATOR.step(dt); AL3D.creator.frame(dt); }
    else { AL3D.lab.frame(dt, now); drawLabels(); }
  } catch (e) { console.error(e); }
}

// ---------- Start ----------
// The 3D is a module (main3d.js), which loads after this. It says when it's
// ready; opened from a file, or with no WebGL2, it never is, and a card says so.
function ready() {
  if (!window.AL3D?.ok) {
    openCard(`<h2 id="cardTitle">${t('noGLTitle')}</h2><p>${t('noGL')}</p><div class="row"><a class="btn go" href="../">${t('ok')}</a></div>`, { esc: false });
    return;
  }
  AL3D.warmed = () => { if (mode !== 'hall') AL3D.hall.ahead(COURSES.IDS.includes(S.course) ? S.course : 'hall'); };
  AL3D.onTap = (x, y) => { if (mode !== 'lab' || busy || cardOpen()) return; const id = AL3D.lab.pick(x, y); if (id) { SFX.pick(); selectPiece(id); } };
  AL3D.busy = () => busy || cardOpen();
  const base = 4.2;
  AL3D.lab.tt.limits(1.3, 8.6);
  AL3D.lab.tt.dist = base / S.zoom;
  // in the creator the same buttons bring that part closer
  const near = () => mode === 'creator', far = () => AL3D.creator.far;
  zoomer = RDG.zoom({ get: () => near() ? far() / AL3D.creator.tt.dist : base / AL3D.lab.tt.dist, set: z => { if (near()) { AL3D.creator.tt.dist = far() / z; return; } AL3D.lab.tt.dist = base / z; S.zoom = z; save(); }, buttons: ['#zoomIn', '#zoomOut'], active: () => (mode === 'lab' || near()) && !busy });
  requestAnimationFrame(frame);
  titleScreen();
}
let started = false;
const go = () => { if (started) return; started = true; ready(); };
addEventListener('al3d', go);
if (window.AL3D) go();
setTimeout(go, 5000);
