// Frost Runes: the page. Saves, the frame loop, input, the bar, the quick
// bar and every card. The views (top.js, fp.js, road.js) draw and move;
// the rules (rules.js) decide. See DESIGN.md for what the game is.
FW.use(FW_WORLD);
const W = FW_WORLD, TUNE = W.TUNE;
const $ = q => document.querySelector(q);
const cv = $('#cv'), px = document.createElement('canvas');
px.width = 320; px.height = 180;
const gpx = px.getContext('2d'); gpx.imageSmoothingEnabled = false;
const esc = s => SaveFiles.esc(String(s));
const itemName = id => STR.items[id] || id;

// ---------- Saves ----------
// Three save files, the rule for every new game. A file is the forager:
// the day, the bars, the pack and stash, the tangle seen, what's taken and opened,
// what happened to each beetle, and the counts of what you've done.
// Sound and having seen the picture book are the device's.
const KEY = 'frost-world';
const DEV = { sound: true, seenBook: false };
const store = SaveFiles.split(KEY, Object.keys(DEV));
const S = Object.assign(FW.newSave(), DEV, store.settings());
let me = null;
function save() { if (me) store.save(me, S); }
addEventListener('pagehide', save);

const SFX = (() => {
  const tone = RDG.sound({ on: () => S.sound });
  return {
    take: () => { tone(988, .06); tone(1319, .09, 'square', .06); },
    rare: () => { [880, 1109, 1319, 1760].forEach((f, i) => tone(f, .1, 'triangle', i * .07, .05)); },
    page: () => { tone(420, .05, 'triangle', 0, .03, 300); tone(300, .07, 'triangle', .05, .03, 520); },
    dew: () => tone(660, .08, 'sine', 0, .06, 440),
    hit: () => tone(220, .07, 'square', 0, .05, 110),
    crack: () => { tone(1500, .05, 'square', 0, .03); tone(900, .08, 'square', .04, .03); },
    hurt: () => tone(180, .25, 'sawtooth', 0, .05, 90),
    coin: () => { tone(1319, .05); tone(1760, .08, 'square', .05); },
    make: () => { tone(523, .07); tone(659, .07, 'square', .07); tone(784, .12, 'square', .14); },
    no: () => tone(150, .12, 'square', 0, .04),
    step: () => tone(90, .03, 'triangle', 0, .02),
  };
})();

// ---------- Where you are ----------
// mode is the view on screen: 'title' while picking a file, or one of
// VIEWS: 'top' (the nook), 'first' (the tangle, first person, fp.js) and
// 'road' (the road along the log, side-on in 3D since 2b build 2).
let mode = 'title', here = 'area:base';
let waiting3d = false;
// The tangle and the road are drawn in 3D by modules that load after this
// file (fp3d.js, road3d.js). On a slow load you wait at the door until the
// view is ready. A browser with no 3D gets a card instead, and so does one
// where it hasn't come after 5 s (no import maps, a missing file, a page
// opened from disk): going in anyway was a blank fog you could walk in but
// not see (review, 9 Dec). One wait at a time; the 5 s is by the clock,
// since a hidden tab runs timers only once a second. True means go on in.
function need3d(view, where, from, opt) {
  const noGL = () => { here = from; openCard(`<h2 id="cardTitle">${t('cards.noGLT')}</h2><p>${t('cards.noGL')}</p><div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'noGL'); };
  if (window.FWGL && !FWGL.ok) { noGL(); return false; }
  if (view.ready) return true;
  const since = opt.since || performance.now();
  if (performance.now() - since >= 5000) { noGL(); return false; }
  here = from; if (waiting3d && !opt.since) return false; waiting3d = true;
  setTimeout(() => { waiting3d = false; if (here === from && !cardOpen()) go(where, { ...opt, since }); }, 100);
  return false;
}
function go(where, opt = {}) {
  const from = here; here = where;
  const [kind, id] = where.split(':');
  // the mouse is the tangle's alone: walking out with it captured left it
  // hidden in the nook, piling up a turn for the way back in (review, 9 Dec)
  if (kind !== 'tangle') IN.unlock();
  IN.toggleRun(false);   // each new place starts at a walk
  if (kind === 'area') { VIEWS.top.enter(id, from, opt.at); mode = 'top'; }
  else if (kind === 'tangle') { if (!need3d(VIEWS.first, where, from, opt)) return; VIEWS.first.enter(opt.at); mode = 'first'; }
  else if (kind === 'road') { if (!need3d(VIEWS.road, where, from, opt)) return; VIEWS.road.enter(opt); mode = 'road'; }
  S.where = { area: where };
  document.documentElement.classList.toggle('fp', mode === 'first');
  fit();
  hud();
}

// ---------- One line at a time ----------
let msgT = 0;
function msg(key, vars) { say(t(key, vars)); }
function say(text) { const m = $('#msg'); m.textContent = text; m.hidden = false; msgT = 3; }
let promptNow = '';
function setPrompt(text) { if (text === promptNow) return; promptNow = text; $('#prompt').textContent = text || ''; $('#prompt').hidden = !text; }

// ---------- Input ----------
// Keys, the stick, a held finger or mouse on the view, and a controller
// (RDG.pad presses the same keys). IN.dir() is where to go; IN.tap(k) is a
// key pressed since the last frame.
const IN = (() => {
  const held = new Set(), taps = new Set();
  const stick = RDG.stick('#pad', '#knob'), lookStick = RDG.stick('#lookPad', '#lookKnob');
  let point = null, lastA = null, lastB = null, run = false;
  // First person in 3D (2b, build 1, 9 Dec): the standard controls. W/S and
  // up/down walk, A/D sidestep, left/right turn, Page Up/Down look up and
  // down, and the mouse looks once the view has it (a click takes it, Esc
  // gives it back). On a phone, dragging on the view looks. The look comes
  // back as a change since the last frame (IN.look), so it never drifts.
  let mx = 0, my = 0, padLook = { x: 0, y: 0 }, drag = null, lockLost = -1e9;
  const locked = () => document.pointerLockElement === cv;
  const unlock = () => { if (locked() && document.exitPointerLock) document.exitPointerLock(); mx = my = 0; };
  document.addEventListener('pointerlockchange', () => { if (!locked()) lockLost = performance.now(); mx = my = 0; });
  addEventListener('mousemove', e => { if (locked()) { mx += e.movementX || 0; my += e.movementY || 0; } });
  const k = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  // an Esc the browser used to give the mouse back closes nothing else. It
  // listens first, in the capture phase, since the kit's card listens there
  // too (RDG.card, #68), and this one is added before it.
  addEventListener('keydown', e => { if (e.key === 'Escape' && performance.now() - lockLost < 100) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', e => {
    const key = k(e);
    if (cardOpen()) return;   // the kit's card has Escape and its buttons
    if (!$('#help').hidden && (key === 'Escape' || key === 'h' || key === '?')) { e.preventDefault(); toggleHelp(false); return; }
    if (mode === 'title') return;
    if (e.target.closest && e.target.closest('button, a') && (key === ' ' || key === 'Enter')) return;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(key)) e.preventDefault();
    if (!held.has(key)) taps.add(key);
    held.add(key);
    if (key === 'c' && !e.repeat) toggleRun();
    else if (key === 'i') packCard();
    else if (key === 'm') mapCard();
    else if (key === 'h' || key === '?') toggleHelp();
    else if ('1234'.includes(key)) useQuick(+key - 1);
  });
  addEventListener('keyup', e => held.delete(k(e)));
  addEventListener('blur', () => { held.clear(); stick.letGo(); lookStick.letGo(); point = null; drag = null; unlock(); });
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 320, y: (e.clientY - r.top) / r.height * 180 }; };
  cv.addEventListener('pointerdown', e => {
    if (mode === 'title' || cardOpen()) return;
    cv.focus({ preventScroll: true });
    if (mode === 'first') {
      // a mouse click takes the mouse for looking; a finger drags to look
      if (e.pointerType === 'mouse') { if (!locked() && cv.requestPointerLock) { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } return; }
      drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    } else point = pos(e);
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  });
  cv.addEventListener('pointermove', e => { if (drag) { drag.dx += e.clientX - drag.x; drag.dy += e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; } else if (point) point = pos(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cv.addEventListener(ev, () => { point = null; drag = null; }));
  // The controls standard (#68; Randi approved Frost Runes' mapping 19 Dec):
  // A is gentle (take, talk, read, open, and held behind a beetle, free it),
  // B is the pick (the ice wall, a beetle). The round buttons are the kit's
  // and press the keys (Space and X), so the views read keys only. Start is
  // the Menu and Select How to play (the standard); L the pack, R the map.
  // Until 19 Dec, A also swung the pick and X (E) held freed a beetle.
  const btns = RDG.buttons({ host: '#acts' });
  // X is the game's one special: speed mode, a switch and not a hold, since
  // in the tangle on a phone both thumbs are on the sticks (22 Dec).
  function toggleRun(on = !run) {
    if (on && FW.tired(S)) { SFX.no(); return msg('tooTired'); }
    run = on; runWords();
  }
  function runWords() {
    const word = t(run ? 'ctrl.walk' : 'ctrl.run');
    btns.label('x', word); $('#runBtn').textContent = word;
  }
  RDG.pad({ standard: true, l: 'i', r: 'm', stick, look: (x, y) => { padLook = { x, y }; } });
  RDG.noZoom(() => mode !== 'title' && !cardOpen(), ['#pad', '#acts', '#lookPad']);
  const any = (...ks) => ks.some(x => held.has(x));
  return {
    stick, get point() { return point; },
    dir() {
      let x = (any('ArrowRight', 'd') ? 1 : 0) - (any('ArrowLeft', 'a') ? 1 : 0);
      let y = (any('ArrowDown', 's') ? 1 : 0) - (any('ArrowUp', 'w') ? 1 : 0);
      if (stick.on) { x = stick.x; y = stick.y; }
      return { x, y };
    },
    // fwd is forward, side is right, turn is right; each -1 to 1. The
    // stick walks and sidesteps; only the arrow keys turn.
    walk() {
      let fwd = (any('ArrowUp', 'w') ? 1 : 0) - (any('ArrowDown', 's') ? 1 : 0);
      let side = (any('d') ? 1 : 0) - (any('a') ? 1 : 0);
      const turn = (any('ArrowRight') ? 1 : 0) - (any('ArrowLeft') ? 1 : 0);
      if (stick.on) { fwd = -stick.y; side = stick.x; }
      return { fwd, side, turn };
    },
    // The look since the last call, in radians: yaw to the right, pitch up.
    look(dt) {
      if (locked() && (mode !== 'first' || cardOpen() || !$('#help').hidden)) unlock();
      const T = FW_WORLD.TUNE, rate = (FX.reduce ? T.lookSlow : T.look) * dt;
      let yaw = mx * T.mouse, pitch = -my * T.mouse;
      mx = my = 0;
      pitch += ((any('PageUp') ? 1 : 0) - (any('PageDown') ? 1 : 0)) * rate;
      yaw += padLook.x * rate; pitch -= padLook.y * rate;
      // the phone's second stick, in the tangle only (html.fp shows it)
      if (lookStick.on) { yaw += lookStick.x * rate * T.lookStick; pitch -= lookStick.y * rate * T.lookStick; }
      if (drag) { yaw += drag.dx * T.mouse * 2; pitch -= drag.dy * T.mouse * 2; drag.dx = drag.dy = 0; }
      return { yaw, pitch };
    },
    get locked() { return locked(); },
    unlock,
    tap: key => taps.has(key),
    held: key => held.has(key),
    get run() { return run; }, toggleRun, runWords,
    act: () => taps.has(' ') || taps.has('Enter'),
    hit: () => taps.has('x'),
    use: () => held.has(' '),
    // the buttons' words for what A and B would do here (a view calls it each
    // frame with what's in reach); no word hides the button
    words(a, b) { if (a !== lastA) btns.label('a', lastA = a); if (b !== lastB) btns.label('b', lastB = b); },
    endFrame() { taps.clear(); },
    clear() { held.clear(); taps.clear(); stick.letGo(); lookStick.letGo(); point = null; drag = null; unlock(); },
  };
})();

// ---------- The bar and the quick bar ----------
function meter(id, fill, what, n, max) {
  const el = $(id); el.hidden = mode === 'title';
  el.setAttribute('aria-valuenow', Math.round(n)); el.setAttribute('aria-valuemax', max);
  el.setAttribute('aria-valuetext', t('meter', { what, n: Math.round(n), max }));
  $(fill).style.width = Math.max(0, Math.min(100, n / max * 100)) + '%';
  el.classList.toggle('low', n < max * .2);
}
function hud() {
  const play = mode !== 'title';
  ['#dayPill', '#moneyPill', '#mapBtn', '#helpBtn', '#panel', '#sun', '#ctrl'].forEach(q => { $(q).hidden = !play; });
  $('#dayPill').textContent = t('day', { d: S.day });
  $('#healthLbl').textContent = t('health'); $('#energyLbl').textContent = t(FW.tired(S) ? 'tiredLbl' : 'energy');
  $('#energyPill').classList.toggle('tired', FW.tired(S)); IN.runWords();
  meter('#healthPill', '#healthFill', t('health'), S.health, TUNE.healthMax);
  meter('#energyPill', '#energyFill', t('energy'), S.energy, TUNE.energyMax);
  $('#moneyPill').textContent = t('money', { m: S.money });
  $('#mapBtn').textContent = t('map');
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
  $('#soundBtn').setAttribute('aria-label', S.sound ? t('soundOn') : t('soundOff'));
  $('#packBtn').textContent = t('pack'); $('#packPill').textContent = t('pack');
  quickBar();
  if (!play) setPrompt('');
}
let quickSig = '';
function quickBar() {
  const sig = JSON.stringify([S.quick, S.pack.items]);
  if (sig === quickSig) return; quickSig = sig;
  $('#quick').innerHTML = S.quick.map((id, i) => {
    const n = id ? FW.count(S, id) : 0;
    return id
      ? `<button class="slot" type="button" data-q="${i}" ${n ? '' : 'disabled'} aria-label="${i + 1}: ${esc(itemName(id))}, ${n}"><span class="k">${i + 1}</span><img src="${picURL(id)}" alt=""><span>${esc(itemName(id))}</span><span class="n">${n}</span></button>`
      // Randi, 8 Dec: four boxes with a + in them didn't say what they were for
      : `<button class="slot empty" type="button" data-q="${i}" aria-label="${i + 1}: ${esc(t('quickEmptyLabel'))}"><span class="k">${i + 1}</span>${esc(t('quickEmpty'))}</button>`;
  }).join('');
}
$('#quickHead').textContent = t('quickHead');
$('#quick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) useQuick(+b.dataset.q); });
function useQuick(i) {
  const id = S.quick[i];
  if (!id) return packCard();
  if (W.ITEMS[id].energy) eatIt(id); else packCard();
}
function eatIt(id) {
  const before = S.energy;
  if (!FW.eat(S, id)) return;
  SFX.make(); msg('ate', { what: itemName(id), n: Math.round(S.energy - before) }); save(); hud();
}
$('#packBtn').addEventListener('click', () => packCard());
// back to the view after, or Space would press the button again
$('#runBtn').addEventListener('click', () => { IN.toggleRun(); cv.focus({ preventScroll: true }); });
$('#packPill').addEventListener('click', () => packCard());
$('#mapBtn').addEventListener('click', () => mapCard());
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });

// ---------- Cards ----------
// The card is the kit's (RDG.card, #68), since 20 Dec: it holds the focus,
// keeps itself above the stick and buttons, and Escape (a controller's B)
// presses its Close button, or Start the day on the day card. The title
// screen has to be answered; Escape on Pick a file goes back to it. Until
// then this game had its own.
let cardKind = null;
const CARD = RDG.card({
  // turning a page draws the card again; the thumb stays on the stick then
  onOpen() { if (!turning) IN.clear(); setPrompt(''); },
  onClose() { document.documentElement.classList.remove('journal-open'); cv.focus({ preventScroll: true }); },
});
const cardOpen = () => CARD.isOpen() || RDG.menuOpen();
function openCard(html, kind, focusSel) {
  // the top bar stays live over the day card; leaving it by the map, the
  // help or the file pill still starts the new day (it once left the day
  // stuck ending, so the sun never came up again)
  if (ending && kind !== 'day' && mode !== 'title') wakeUp();
  const same = kind === cardKind && CARD.isOpen();
  cardKind = kind; $('#card').classList.remove('book', 'journal'); document.documentElement.classList.toggle('journal-open', kind === 'journal');
  CARD.open(html, { focus: focusSel, keep: same, esc: kind === 'title' ? false : kind === 'day' ? 'newDay' : kind === 'files' ? 'toTitle' : 'close' });
}
// The round buttons say what A and B would do with what's in reach (the
// controls standard: A gentle, B the pick); nothing in reach hides them.
const A_WORD = { crystal: 'take', pcrystal: 'take', res: 'take', find: 'take', drop: 'take', cache: 'take', item: 'take', bed: 'sleep', stash: 'open', bench: 'open', bridge: 'read', rune: 'read', trader: 'talk', page: 'read', hollow: 'look2' };
function showWords(o, free) {
  const bug = o && (o.kind === 'beetle' || o.kind === 'moth' || o.kind === 'spider');
  const a = o && (bug ? (free ? 'free' : '') : A_WORD[o.kind]);
  // a spider on its thread is cut down first
  const b = o && (o.kind === 'spider' && o.b.st !== 'stunned' ? 'cut' : bug || o.kind === 'icewall' ? 'hit' : '');
  IN.words(a ? t('ctrl.' + a) : '', b ? t('ctrl.' + b) : '');
}
// The frost pick at a frostbit beetle (B), in the tangle and on the road
// (2b build 2: the road's beetle hits the same way, so it's one helper, not a
// copy). Three hits shatter it; its crystals drop where at(i) says, in the
// save under S.drops[where]. True when it shattered.
// The moth and the spider (b.foe) are smashed in their own list (FW.smashFoe).
function swingPick() {
  if (!FW.count(S, 'frost_pick')) { SFX.no(); msg('needPick'); return false; }
  if (!FW.work(S)) { SFX.no(); msg('tooTired'); return false; }
  return true;
}
function pickHit(b, where, at) {
  if (!swingPick()) return false;
  b.hits++; b.flash = .15; SFX.hit(); hud();
  if (b.hits < W.TUNE.pickHits) return false;
  S.drops[where] = S.drops[where] || [];
  (b.foe ? FW.smashFoe : FW.smash)(S, b.id).forEach((d, i) => S.drops[where].push({ id: d.id, n: d.n, ...at(i) }));
  SFX.crack(); save(); return true;
}
function closeCard() {
  const wasDay = cardKind === 'day';
  CARD.close(); cardKind = null;
  if (wasDay && ending) wakeUp();
}
function cardEscape() {
  if (cardKind === 'title') return;
  if (cardKind === 'files') return titleScreen();
  if (cardKind === 'day') return newDay();
  // the kit closes the book itself only when its own buttons have focus
  if (cardKind === 'book') { $('#card').classList.remove('book'); return bookFrom === 'title' ? titleScreen() : closeCard(); }
  closeCard();
}
const thingTile = (id, n, acts, extra = '') => `<div class="thing"><img src="${picURL(id)}" alt=""><span>${esc(itemName(id))}${n > 1 ? ` × ${n}` : ''}</span>${extra}<span class="acts">${acts}</span></div>`;
const actBtn = (act, id, label, go) => `<button class="btn${go ? ' go' : ''}" type="button" data-act="${act}" data-id="${id}">${esc(label)}</button>`;
const rarityLine = id => { const it = W.ITEMS[id]; return it.kind === 'crystal' ? `<span class="soft">${esc(STR.rarity[it.rarity])}</span>` : ''; };

function packCard() {
  if (mode === 'title') return;
  const items = S.pack.items, used = items.filter(Boolean).length;
  const tiles = items.map(it => {
    if (!it) return '<div class="thing empty" aria-hidden="true"></div>';
    const food = W.ITEMS[it.id].energy, inQ = S.quick.includes(it.id);
    return thingTile(it.id, it.n, (food ? actBtn('eat', it.id, t('cards.eat'), true) : '') + actBtn(inQ ? 'unquick' : 'quick', it.id, t(inQ ? 'cards.fromQuick' : 'cards.toQuick')), rarityLine(it.id));
  }).join('');
  openCard(`<h2 id="cardTitle">${t('cards.packT')}</h2><p class="soft">${t('cards.slots', { n: used, max: S.pack.slots })}</p><div class="things">${tiles}</div><div class="row">${FW.journal(S).length ? `<button class="btn" type="button" data-act="journal">${t('cards.journal')}</button>` : ''}<button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'pack');
}
function stashCard() {
  const inPack = S.pack.items.filter(Boolean).map(it => thingTile(it.id, it.n, actBtn('stash', it.id, t('cards.stashPut')), rarityLine(it.id))).join('');
  const inStash = Object.entries(S.stash).filter(([, n]) => n > 0).map(([id, n]) => thingTile(id, n, actBtn('unstash', id, t('cards.stashTake')), rarityLine(id))).join('');
  openCard(`<h2 id="cardTitle">${t('cards.stashT')}</h2><p class="soft">${t('cards.stashHint')}</p>
    <h3>${t('cards.inPack')}</h3><div class="things">${inPack || `<p class="soft">${t('cards.packEmpty')}</p>`}</div>
    <h3>${t('cards.inStash')}</h3><div class="things">${inStash || `<p class="soft">${t('cards.stashEmpty')}</p>`}</div>
    <div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'stash');
}
function benchCard() {
  const rows = W.RECIPES.map(r => {
    const done = r.upgrade && S.upgrades[r.upgrade], can = FW.canCraft(S, r.id);
    const needs = Object.entries(r.needs).map(([id, n]) => { const have = FW.count(S, id); return `<span class="${have < n ? 'short' : ''}"><b>${n} ${esc(itemName(id))}</b> (${t('cards.have', { n: have })})</span>`; }).join(', ');
    const what = r.upgrade === 'pack' ? t('cards.upgrade', { n: TUNE.packSlotsBig }) : '';
    return `<div class="recipe"><img src="${picURL(r.makes || r.id)}" alt=""><div class="what"><b>${esc(itemName(r.makes || r.id))}</b>${what ? `<br><span class="soft">${what}</span>` : ''}<div class="needs">${t('cards.needs')}: ${needs}</div>${done || can ? '' : `<div class="why">${t('cards.notYet')}</div>`}</div>${done ? `<span class="soft">${t('cards.made')}</span>` : `<button class="btn${can ? ' go' : ''}" type="button" data-act="make" data-id="${r.id}" ${can ? '' : 'disabled'}>${t('cards.make')}</button>`}</div>`;
  }).join('');
  openCard(`<h2 id="cardTitle">${t('cards.benchT')}</h2>${rows}<div class="row"><button class="btn" type="button" data-act="close">${t('cards.close')}</button></div>`, 'bench', '.btn.go, .btn');
}
// A rune on the road, drawn big: it's the clue, so it has no words of its
// own; its twin mark is somewhere in the tangle (2b build 2).
function runeCard(r) {
  const c = PIX.rune(r.glyph), k = 12, o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k;
  const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height);
  openCard(`<h2 id="cardTitle">${t('cards.runeT')}</h2><img class="bigpic" src="${o.toDataURL()}" alt="${esc(t('cards.runeT'))}"><div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'rune');
}
// Sorrel's journal: an open book (Randi, 22 Dec: "could we see the journal as
// a journal?"; it was a list with a Read button for each page). Two pages
// side by side, one at a time on a phone held upright. A page you pick up
// opens the book at that page; after that it's in the pack. The pictures are
// worked out each time, since freeing or smashing the friend a page names
// changes it (FW.pageState). Where a page is missing there's a torn stub.
// From the pack it opens on the shut cover (jAt -1), its runes the hints.
let jAt = 0, turning = false, centred = 0;
const jPer = () => matchMedia('(max-width:44rem)').matches ? 1 : 2;
function findPage(id) { if (FW.takePage(S, id)) { save(); SFX.rare(); } journalCard(FW.journal(S).findIndex(p => p.id === id)); }
function leaf(j) {
  if (!j) return '<div class="leaf"></div>';   // the blank side after the last page found
  if (!j.have) return `<div class="leaf stub"><p>${t('cards.pageMissing')}</p></div>`;
  const st = FW.pageState(S, j.id), p = STR.pages[j.id];
  return `<div class="leaf"><img src="${pagePic(j.id, st)}" alt="${esc(p[st] || p.alt)}"><p>${esc(p.say)}</p></div>`;
}
const closeRow = () => `<div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`;
function journalCard(at = -1) {
  if (at < 0) {
    jAt = -1; const n = W.AREAS.tangle.marks.filter(m => S.marks[m.id]).length;
    openCard(`<h2 id="cardTitle">${t('cards.journalT')}</h2><button class="jcover" type="button" data-act="jnext" aria-label="${esc(t('cards.openBook'))}" aria-describedby="jcoverPic"><img id="jcoverPic" src="${coverPic(S.marks)}" alt="${esc(t(n ? 'cards.coverAltLit' : 'cards.coverAlt', { n }))}"></button>${closeRow()}`, 'journal', '.jcover');   // A opens it
    return $('#card').classList.add('journal');
  }
  const J = FW.journal(S), per = jPer(), last = Math.floor((J.length - 1) / per) * per;
  jAt = Math.max(0, Math.min(last, Math.floor(at / per) * per));
  // the folded paper corners: what a finger, a mouse or Tab turns pages with
  const fold = (act, word) => `<button class="fold ${act}" type="button" data-act="${act}" aria-label="${esc(t(word))}"></button>`;
  const turn = fold('jback', 'cards.turnBack') + (jAt < last ? fold('jnext', 'cards.turnOn') : '');
  openCard(`<h2 id="cardTitle">${t('cards.journalT')}</h2><div class="leaves">${Array.from({ length: per }, (_, i) => leaf(J[jAt + i])).join('')}${turn}</div>${closeRow()}`, 'journal', turning ? '.fold' : null);
  $('#card').classList.add('journal');
}
const turnPage = d => {
  const was = jAt; turning = true;
  try { journalCard(jAt < 0 ? Math.min(0, jAt + d) : jAt + d * jPer()); } finally { turning = false; }
  if (jAt !== was) SFX.page();
};
// The stick turns the pages too, a phone's or a controller's (Randi, 22 Dec:
// "couldnt the joy stick directional act as the page turns instead of
// buttons?"). One push, one page: it has to sit in the middle a moment first,
// so the push that walked you to the page doesn't turn it.
function journalStick(dt) {
  if (cardKind !== 'journal' || !CARD.isOpen() || RDG.menuOpen()) { centred = 0; return; }
  const x = IN.stick.on ? IN.stick.x : 0;
  if (Math.abs(x) < .3) centred += dt;
  else if (Math.abs(x) > .6 && centred > .12) { centred = 0; turnPage(x > 0 ? 1 : -1); }
  else if (centred <= .12) centred = 0;
}
// the arrow keys turn the pages too, as in How to play
addEventListener('keydown', e => { if (cardKind === 'journal' && CARD.isOpen() && !RDG.menuOpen() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); turnPage(e.key === 'ArrowLeft' ? -1 : 1); } });
function traderCard() {
  const sell = S.pack.items.filter(Boolean).map(it => {
    const p = W.ITEMS[it.id].sell;
    return thingTile(it.id, it.n, actBtn('sell', it.id, t('cards.sell')) + (it.n > 1 ? actBtn('sellAll', it.id, t('cards.sellAll')) : ''), `<span class="soft">${t('cards.sellFor', { m: p })}</span>`);
  }).join('');
  const buy = W.SHOP.map(s => thingTile(s.id, 1, actBtn('buy', s.id, t('cards.buy')), `<span class="soft">${t('cards.price', { m: s.price })}</span>`)).join('');
  openCard(`<h2 id="cardTitle">${t('cards.traderT')}</h2><p>${t('cards.traderHi')}</p><p><b>${t('money', { m: S.money })}</b></p>
    <h3>${t('cards.sellH')}</h3><div class="things">${sell || `<p class="soft">${t('cards.nothingToSell')}</p>`}</div>
    <h3>${t('cards.buyH')}</h3><div class="things">${buy}</div>
    <div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'trader');
}
$('#card').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'close') closeCard();
  else if (a === 'eat') { eatIt(id); packCard(); }
  else if (a === 'quick') { const i = S.quick.indexOf(null); if (i >= 0) S.quick[i] = id; else S.quick[S.quick.length - 1] = id; save(); hud(); packCard(); }
  else if (a === 'unquick') { S.quick = S.quick.map(q => q === id ? null : q); save(); hud(); packCard(); }
  else if (a === 'stash') { const n = FW.count(S, id); FW.remove(S, id, n); S.stash[id] = (S.stash[id] || 0) + n; save(); hud(); stashCard(); }
  else if (a === 'unstash') { const got = FW.add(S, id, S.stash[id]); S.stash[id] -= got; if (!S.stash[id]) delete S.stash[id]; if (!got) msg('packFull'); save(); hud(); stashCard(); }
  else if (a === 'make') { const to = FW.craft(S, id); if (to) { SFX.make(); msg(to === 'stash' ? 'madeStash' : 'made', { what: itemName(W.RECIPES.find(r => r.id === id).makes || id) }); save(); hud(); } benchCard(); }
  else if (a === 'sell' || a === 'sellAll') { const m = FW.sell(S, id, a === 'sell' ? 1 : FW.count(S, id)); if (m) { SFX.coin(); msg('sold', { m }); } save(); hud(); traderCard(); }
  else if (a === 'buy') { if (FW.buy(S, id)) { SFX.coin(); msg('bought', { what: itemName(id) }); } else { SFX.no(); msg(S.money < W.SHOP.find(s => s.id === id).price ? 'noMoney' : 'packFull'); } save(); hud(); traderCard(); }
  else if (a === 'journal') journalCard();
  else if (a === 'jback') turnPage(-1);
  else if (a === 'jnext') turnPage(1);
  else if (a === 'newDay') newDay();
  else if (a === 'goto') { closeCard(); travel(id); }
  else if (a === 'book') openBook(b.dataset.from || 'welcome');
  else if (a === 'toTitle') titleScreen();
});

// ---------- The day ----------
// The morning ends when the sun is up, when you sleep, or when you faint.
let ending = false;
function endDay(how) {
  if (ending) return; ending = true;
  const before = FW.frostbit(S).length;
  const r = FW.endDay(S, how === 'faint');
  save(); hud();
  const lead = how === 'faint' ? t('cards.fainted') : how === 'bed' ? t('cards.daySlept') : t('cards.dayDone');
  const lost = r.lost.length ? `<p>${t('cards.lost')}</p><ul class="lost">${r.lost.map(l => `<li>${l.n} ${esc(itemName(l.id))}</li>`).join('')}</ul>` : '';
  const spread = FW.frostbit(S).length > before ? `<p>${t('cards.spread')}</p>` : '';
  if (how !== 'bed') SFX.hurt();
  openCard(`<h2 id="cardTitle">${t('cards.dayT', { d: r.day - 1 })}</h2><p>${lead}</p>${lost}<p>${t('cards.newFrost')}</p>${spread}<div class="row"><button class="btn go" type="button" data-act="newDay">${t('cards.start')}</button></div>`, 'day');
}
function wakeUp() { ending = false; here = 'area:none'; go('area:base', { at: { x: W.AREAS.base.spots.bed.x + 1, y: W.AREAS.base.spots.bed.y + 1 } }); msg('welcomeBack'); }
function newDay() { ending = false; closeCard(); wakeUp(); }

// ---------- Map ----------
// Version 2 (Randi, 8 Dec): the map is vague areas, never tiles: the nook,
// the tangle once you've been in it, the clearing inside it once you've
// seen it, and the log road to the peddler once walked. It marks the area
// you're in, and its one Go button is home; finding your way is the game.
function mapPic() {
  const k = 4, c = document.createElement('canvas');
  c.width = 44 * k; c.height = 30 * k; const g = c.getContext('2d');
  g.fillStyle = '#1b1a22'; g.fillRect(0, 0, c.width, c.height);
  const blob = (x, y, rx, ry, rgb, label, here) => {
    const gr = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, Math.max(rx, ry) * k);
    gr.addColorStop(0, `rgba(${rgb},.95)`); gr.addColorStop(.7, `rgba(${rgb},.6)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.save(); g.translate(x * k, y * k); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x * k, -y * k);
    g.fillStyle = gr; g.beginPath(); g.arc(x * k, y * k, Math.max(rx, ry) * k, 0, Math.PI * 2); g.fill(); g.restore();
    RDG.text(g, label, x * k - RDG.textWidth(label, 1) / 2, y * k - 3, '#eef6f8', 1);
    if (here) { g.strokeStyle = '#ffd86b'; g.lineWidth = 2; g.beginPath(); g.ellipse(x * k, y * k, rx * k * .8, ry * k * .8, 0, 0, Math.PI * 2); g.stroke(); RDG.text(g, t('mapLabel.here'), x * k - RDG.textWidth(t('mapLabel.here'), 1) / 2, y * k + 5, '#ffd86b', 1); }
  };
  const inTangle = mode === 'first', inRoom = inTangle && VIEWS.first.inRoom(Math.floor(VIEWS.first.P.x), Math.floor(VIEWS.first.P.y));
  blob(14, 5, 7, 4, '75,56,44', t('mapLabel.nook'), here === 'area:base');
  if (Object.keys(S.seen).length) blob(14, 17, 12, 8, '63,90,29', t('mapLabel.tangle'), inTangle && !inRoom);
  if (FW.found(S, 'clearing')) blob(16, 25, 7, 3.5, '150,170,120', t('mapLabel.clearing'), inRoom);
  if (FW.found(S, 'journey')) { g.fillStyle = 'rgba(119,88,63,.7)'; g.fillRect(20 * k, 4 * k, 18 * k, 2 * k); blob(38, 6, 5, 3, '90,63,106', t('mapLabel.trade'), mode === 'road'); }
  return c.toDataURL();
}
function mapCard() {
  if (mode === 'title') return;
  const home = here === 'area:base' ? '' : `<button class="btn" type="button" data-act="goto" data-id="area:base">${esc(STR.places.base)}</button>`;
  openCard(`<h2 id="cardTitle">${t('cards.mapT')}</h2><img class="map" src="${mapPic()}" alt="${esc(t('cards.mapHint'))}">${home ? `<div class="row" style="justify-content:flex-start">${home}</div>` : ''}<div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'map');
}
function travel(id) { go(id); }

// ---------- Title, Pick a file, help, the picture book ----------
function fileSum(d) { return d.day && d.v === 2 ? t('fileSum', { d: d.day, m: d.money ?? TUNE.money }) : t('fileNew'); }
function useFile(n, m) {
  me = n;
  for (const k in S) delete S[k];
  // a file from version 1 starts fresh (FW.fresh); sound and the book seen stay the device's
  const d = store.load(n), dev = {};
  for (const k in DEV) dev[k] = k in d ? d[k] : DEV[k];
  Object.assign(S, FW.fresh(Object.assign(FW.newSave(), d)), dev);
  // A reload picks the morning up where it was, in your nook: the clock and
  // what was taken today are saved. Starting it over (FW.resume) let a
  // reload bring back every crystal already in the pack.
  ending = false; here = 'area:none';
  SaveFiles.badge($('#whoBtn'), n, m);
  save();
}
function titleOff() {
  // Erase or Copy may change the open file under us, so nothing saves into
  // it until a file is picked again
  if (ending) wakeUp();
  save(); me = null;
  mode = 'title'; toggleHelp(false); hud();
}
// The game opens on the kit's title screen (23 Dec): what the game is, How
// to play and Play, then Pick a file. The intro and How to play used to sit
// on top of Pick a file. RDG.title opens the kit's card itself, so the
// card's kind is set here the way openCard would.
function titleScreen() {
  titleOff();
  cardKind = 'title'; $('#card').classList.remove('book', 'journal'); document.documentElement.classList.remove('journal-open');
  RDG.title(CARD, { name: t('title'), text: t('titleText'), onPlay: titleCard, onHowto: () => openBook('title'), labels: { play: t('play'), howto: t('book.open'), home: t('allGames') } });
}
function titleCard() {
  titleOff();
  openCard(`<h2 id="cardTitle">${t('title')}</h2><h3>${t('pickFile')}</h3><div id="who"></div><div class="row"><button class="btn" type="button" data-act="toTitle">${t('back')}</button></div>`, 'files', '#who button');
  SaveFiles.mount($('#who'), { game: KEY, summary: fileSum, onPick: (n, m) => { useFile(n, m); startPlay(); } });
  const f = $('#who button'); if (f) f.focus();
}
$('#whoBtn').addEventListener('click', () => { save(); titleCard(); });
function startPlay() {
  closeCard(); go('area:base');
  if (!S.seenBook) { S.seenBook = true; save(); openCard(`<h2 id="cardTitle">${t('book.welcomeT')}</h2><p>${t('book.welcome', { n: BOOK.length })}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="book">${t('book.open')}</button></div>`, 'welcome'); }
}
function toggleHelp(open = $('#help').hidden) {
  $('#help').hidden = !open; $('#helpBtn').setAttribute('aria-expanded', open);
  if (open) { IN.clear(); $('#helpTitle').textContent = t('helpTitle'); $('#helpList').innerHTML = STR.help.map(l => `<li>${esc(l)}</li>`).join(''); $('#helpClose').focus(); }
}
$('#helpBtn').addEventListener('click', () => toggleHelp());
$('#helpBtn').setAttribute('aria-label', t('helpBtn'));
$('#helpBook').textContent = t('book.open');
$('#helpBook').addEventListener('click', () => { toggleHelp(false); openBook('help'); });
$('#helpClose').addEventListener('click', () => { toggleHelp(false); cv.focus(); });
$('#helpClose').setAttribute('aria-label', t('closeHelp'));
$('#sun').setAttribute('aria-label', t('sunLabel'));
$('#pad').setAttribute('aria-label', t('ctrl.move')); $('#lookPad').setAttribute('aria-label', t('ctrl.look'));
cv.setAttribute('aria-label', t('title'));

let bookFrom = 'help';
const book = RDG.book({ w: 160, h: 96, pages: BOOK_PAGES(), labels: STR.book.labels, onClose: () => { $('#card').classList.remove('book'); bookFrom === 'title' ? titleScreen() : closeCard(); } });
const BOOK = STR.book.pages;
function openBook(from) { bookFrom = from; openCard('<div id="book"></div>', 'book'); book.show($('#book'), 0); }

// ---------- Fitting the screen ----------
// The view keeps 16:9 and fills what's left once the bar, the quick bar and
// (on a touch screen) the stick and buttons have their room. The canvas is
// drawn at a whole number of pixels per game pixel, then sized by CSS.
function fit() {
  const upright = matchMedia('(max-width:44rem),(orientation:portrait) and (max-width:60rem)').matches;
  const touch = matchMedia('(pointer:coarse)').matches;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const vw = document.documentElement.clientWidth || innerWidth, vh = document.documentElement.clientHeight || innerHeight;
  // a phone held sideways in the tangle has no quick bar beside the view
  const sideFp = touch && !upright && mode === 'first';
  const availW = vw - (upright ? .6 * rem : sideFp ? 0 : 12 * rem) - 8;
  const availH = vh - (upright ? 4.6 * rem + 4.4 * rem + (touch ? 10.5 * rem : 0) : 4.4 * rem) - 8;
  const s = Math.max(.5, Math.min(availW / 320, availH / 180));
  document.documentElement.style.setProperty('--cw', Math.floor(320 * s) + 'px');
  document.documentElement.style.setProperty('--ch', Math.floor(180 * s) + 'px');
  const k = Math.max(2, Math.min(4, Math.ceil(s * (devicePixelRatio || 1))));
  if (cv.width !== 320 * k) { cv.width = 320 * k; cv.height = 180 * k; }
}
addEventListener('resize', fit);

// ---------- The frame ----------
const paused = () => cardOpen() || document.hidden || mode === 'title' || !$('#help').hidden;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);   // first, so one bad frame can't stop the game
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const V = VIEWS[mode] || VIEWS.top;
  try {
    journalStick(dt);
    if (!paused() && VIEWS[mode]) {
      FW.tick(S, dt, false);
      const fresh = !FW.tired(S);
      V.step(dt);
      if (fresh && FW.tired(S)) { IN.toggleRun(false); SFX.no(); msg('tired'); hud(); }
      if (S.health <= 0) endDay('faint');
      else if (S.t >= TUNE.morningSec) { msg('sunUp'); endDay('sun'); }
    } else if (!VIEWS[mode] || paused()) setPrompt(cardOpen() ? '' : promptNow);
    gpx.setTransform(1, 0, 0, 1, 0, 0);
    // the view as it is now: a step can change it (the swing up a shaft ends
    // in the tangle), and drawing the old one showed a frame of the road
    // after every swing in (review, 20 Dec)
    const o = (VIEWS[mode] || VIEWS.top).draw(gpx) || {};
    FX.screen(px, cv, { ...o, sunP: FW.sun(S) });
  } catch (e) { console.error(e); }
  IN.endFrame();
  if (msgT > 0 && !paused()) { msgT -= dt; if (msgT <= 0) $('#msg').hidden = true; }
  $('#sunFill').style.width = (FW.sun(S) * 100).toFixed(1) + '%';
  $('#sun').setAttribute('aria-valuenow', Math.round(FW.sun(S) * 100));
  if (!paused() && Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) hud();
}
// the clock: save now and then, so a closed tab loses little
setInterval(() => { if (mode !== 'title') save(); }, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

fit();
VIEWS.top.enter('base', null);
titleScreen();
requestAnimationFrame(frame);

// ---------- How to play: the picture book ----------
// Six little scenes drawn with the game's own sprites and tiles (the 6 Dec
// standard: every game explains itself with RDG.book).
function BOOK_PAGES() {
  const floor = (g, v = 'frost') => { for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) g.drawImage(groundTile(y === 0 || x === 0 || x === 9 ? 'm' : 'b', v, 15), x * 16, y * 16); };
  const me = (g, x, y, k, f = 'down', flip) => g.drawImage(spr('forager_' + f + (Math.floor(Math.max(0, k) * 5) % 2), { flip }), Math.round(x), Math.round(y));
  const cr = (g, c, x, y) => { const img = crystalArt(c); g.drawImage(img, x, y - img.height); };
  const pages = [
    { loop: 4, draw: (g, k) => { floor(g); g.drawImage(PIX.bed(), 30, 34); me(g, 72 + Math.min(20, k * 10), 42, k < 2 ? 0 : k); [[20, 70], [120, 30], [140, 70]].forEach(([x, y], i) => cr(g, ['clear', 'pink', 'mint'][i], x, y)); g.fillStyle = 'rgba(20,26,42,.35)'; g.fillRect(0, 0, 160, 96); } },
    { loop: 6, draw: (g, k) => {   // in the 3D tangle (2b): looking up into a gap of light, footprints on the floor
      const up = Math.max(0, Math.sin(k / 6 * Math.PI * 2)) * 26, hz = 48 + up;   // the horizon drops as you look up
      const tex = ch => { const t2 = wallTex(ch), c2 = document.createElement('canvas'); c2.width = t2.w; c2.height = t2.h; c2.getContext('2d').putImageData(new ImageData(t2.d, t2.w, t2.h), 0, 0); return c2; };
      g.fillStyle = '#141e12'; g.fillRect(0, 0, 160, 96);
      g.fillStyle = '#4b382c'; g.beginPath(); g.moveTo(0, 96); g.lineTo(64, hz); g.lineTo(96, hz); g.lineTo(160, 96); g.fill();
      // the gap in the canopy, the sky through it and its shaft of light
      g.fillStyle = '#d29678'; g.fillRect(70, hz - 44, 20, 10);
      g.fillStyle = 'rgba(236,244,255,.25)'; g.beginPath(); g.moveTo(70, hz - 34); g.lineTo(90, hz - 34); g.lineTo(100, hz + 14); g.lineTo(60, hz + 14); g.fill();
      g.drawImage(tex('m'), 0, hz - 60, 52, 120); g.drawImage(tex('k'), 108, hz - 60, 52, 120);
      g.fillStyle = 'rgba(30,40,62,.85)'; g.fillRect(60, hz - 14, 40, 14);   // fog far down the way
      // your footprints, bigger as they come nearer
      const pr = PIX.print(); [[78, hz + 6, 1], [82, hz + 14, 1.4], [77, hz + 25, 2], [83, hz + 40, 2.8]].forEach(([x, y, sc]) => { g.globalAlpha = .85; g.drawImage(pr, x - pr.width * sc / 2, y, pr.width * sc, pr.height * sc); });
      g.globalAlpha = 1;
    } },
    { loop: 6, draw: (g, k) => {   // the road: walk to the stones, Up goes in over them, Down comes out
      g.fillStyle = '#2a3148'; g.fillRect(0, 0, 160, 96);
      g.fillStyle = '#1e2030'; for (let i = 0; i < 8; i++) g.fillRect(i * 22 + 4, 4, 10, 30);
      const shelf = (y, dim) => { for (let x = 0; x < 160; x += 16) { g.drawImage(groundTile('b', 'frost', 10), x, y + 8); g.drawImage(groundTile('m', 'frost', 10), 0, 0, 16, 10, x, y, 16, 10); } g.fillStyle = `rgba(30,40,62,${dim})`; g.fillRect(0, y, 160, 24); };
      const inside = k >= 2.4 && k < 4.6;
      shelf(34, inside ? 0 : .45); for (let i = 0; i < 6; i++) g.drawImage(rockArt(10, 7, i % 4), 8 + i * 27, 28);
      shelf(72, inside ? .45 : 0);
      [[88, 64, 22], [91, 56, 19], [94, 48, 16]].forEach(([x, y, w]) => { g.fillStyle = '#4c5462'; g.fillRect(x, y, w, 6); g.fillStyle = '#9aa3ae'; g.fillRect(x, y, w, 3); });
      // on the path, over the stones, along the layer and back, and out again
      const go = (a, b, f) => a + (b - a) * Math.max(0, Math.min(1, f));
      const x = k < 1.8 ? go(30, 92, k / 1.8) : k < 2.4 ? 92 : k < 3.5 ? go(92, 120, k - 2.4) : k < 4.6 ? go(120, 92, k - 3.5) : k < 5.2 ? 92 : go(92, 70, (k - 5.2) / .8);
      const y = k < 1.8 ? 60 : k < 2.4 ? go(60, 22, (k - 1.8) / .6) : k < 4.6 ? 22 : go(22, 60, (k - 4.6) / .6);
      me(g, Math.round(x), Math.round(y), k, 'side');
    } },
    { loop: 6, draw: (g, k) => {   // speed mode: walking, then running, the energy going down faster
      const run = k > 2.6, x = run ? 52 + (k - 2.6) * 34 : k * 20, e = run ? 40 - (k - 2.6) * 7 : 42 - k * .8;
      g.fillStyle = '#2a3148'; g.fillRect(0, 0, 160, 96);
      g.fillStyle = '#1e2030'; for (let i = 0; i < 8; i++) g.fillRect(i * 22 + 4, 14, 10, 50);
      for (let i = 0; i < 10; i++) { g.drawImage(groundTile('m', 'frost', 10), i * 16, 64); g.drawImage(groundTile('b', 'frost', 10), i * 16, 80); }
      me(g, x, 52, run ? k * 1.7 : k, 'side');
      if (run) { g.fillStyle = '#cfe3ee'; for (let i = 0; i < 3; i++) g.fillRect(Math.round(x - 8 - i * 7), 55 + i * 4, 5, 1); }
      g.fillStyle = '#0a0f18'; g.fillRect(56, 6, 46, 8); g.fillStyle = '#5f9a3a'; g.fillRect(58, 8, Math.round(e), 4);
    } },
    { loop: 6, draw: (g, k) => {   // a rune on the road, and its twin mark in the tangle with a cache under it
      g.fillStyle = '#20283a'; g.fillRect(0, 0, 160, 96);
      const big = (c, x, y, n) => g.drawImage(c, x, y, c.width * n, c.height * n);
      if (k < 3) { for (let x = 0; x < 160; x += 16) g.drawImage(groundTile('m', 'frost', 10), x, 72); big(PIX.rune(1), 56, 24, 4); me(g, 112, 62, 0, 'side', true); }
      else { g.fillStyle = '#4b382c'; g.fillRect(0, 50, 160, 46); for (let x = 0; x < 160; x += 16) g.drawImage(groundTile('b', 'frost', 15), x, 60); big(PIX.mark(1), 56, 34, 4); if (k > 4.2) { const c = crystalArt('lilac'); g.drawImage(c, 64, 44); g.drawImage(c, 76, 44); g.drawImage(c, 70, 40); } }
    } },
    { loop: 5, draw: (g, k) => {
      floor(g); const p = Math.min(1, k / 4);
      [[24, 30, 'clear'], [70, 50, 'sky'], [120, 40, 'pink'], [100, 80, 'clear']].forEach(([x, y, c]) => { const f = (1 - x / 160) * .55 + (y / 96) * .45; if (f < p * .8) g.drawImage(PIX.dew(), x, y - 6); else cr(g, c, x, y); });
      g.fillStyle = 'rgba(255,190,110,.25)'; g.beginPath(); g.moveTo(160, 0); g.lineTo(160 - p * 200, 0); g.lineTo(160, p * 120); g.fill();
      me(g, 40 + k * 4, 52, k, 'side');
    } },
    { loop: 4, draw: (g, k) => { floor(g); g.drawImage(PIX.bench(), 60, 30); me(g, 66, 50, 0, 'up'); ['res_bark_chip', 'res_lichen_thread'].forEach((n, i) => g.drawImage(PIX[n](), 30 + i * 90, 70)); cr(g, 'clear', 80, 84); if (k > 2) { const pk = PIX.pick(); g.drawImage(pk, 74, 8, 24, 24); } } },
    { loop: 6, draw: (g, k) => {
      floor(g); const freed = k > 4.5, bx = 100, by = 46;
      if (!freed) { g.fillStyle = 'rgba(170,230,255,.15)'; g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, 60, Math.PI - .44, Math.PI + .44); g.fill(); }
      g.drawImage(spr(freed ? 'beetle' : 'beetle_frost', { flip: true }), bx - 6, by - 6);
      const mx = Math.min(116, 20 + k * 30); me(g, mx, mx > 100 ? 40 : 70, k, 'side', mx > 112);
      if (k > 3.2 && !freed) { g.strokeStyle = '#f4fbff'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by - 12, 5, -1.57, -1.57 + (k - 3.2) / 1.3 * 6.28); g.stroke(); }
    } },
    { loop: 6, draw: (g, k) => {   // a page on the ground, picked up, and big
      floor(g); if (k < 2) g.drawImage(PIX.page(), 104, 56);
      me(g, 40 + Math.min(1, k / 1.8) * 52, 50, k < 1.8 ? k : 0, 'side');
      if (k > 2) { g.fillStyle = '#efe0ba'; g.fillRect(26, 8, 78, 46); g.fillStyle = '#c9b283'; g.fillRect(26, 52, 78, 2); g.drawImage(spr('sorrel_side0'), 40, 18); g.drawImage(spr('beetle_side'), 60, 21); g.fillStyle = '#5a4433'; g.fillRect(36, 36, 58, 2); g.fillRect(36, 42, 44, 2); }
    } },
    { loop: 8, draw: (g, k) => {   // run and the moth comes; stand still and it settles
      g.fillStyle = '#2a3148'; g.fillRect(0, 0, 160, 96);
      g.fillStyle = '#1e2030'; for (let i = 0; i < 8; i++) g.fillRect(i * 22 + 4, 14, 10, 50);
      for (let i = 0; i < 10; i++) { g.drawImage(groundTile('m', 'frost', 10), i * 16, 64); g.drawImage(groundTile('b', 'frost', 10), i * 16, 80); }
      const running = k < 2.5, x = running ? 16 + k * 24 : 76, l = Math.max(0, Math.min(1, (k - 3) / 1.5)), free = k > 7;
      me(g, x, 52, running ? k * 1.7 : 0, 'side');
      const mx = running ? 150 - k * 14 : 115 - l * 21, my = running ? 20 + k * 6 : 35 + l * 21;
      g.drawImage(spr((free ? 'moth_' : 'moth_frost_') + (Math.floor(k * (l < 1 ? 9 : 2)) % 2 ? 'b' : 'a'), { flip: true }), Math.round(mx), Math.round(my));
      if (k > 4.8 && !free) { g.strokeStyle = '#f4fbff'; g.lineWidth = 2; g.beginPath(); g.arc(mx + 7, my - 7, 5, -1.57, -1.57 + (k - 4.8) / 2.2 * 6.28); g.stroke(); }
    } },
    { loop: 7, draw: (g, k) => {   // looking up at the spider: its eyes shut, you pass; then its thread is cut
      g.fillStyle = '#20283a'; g.fillRect(0, 0, 160, 96); for (let i = 0; i < 10; i++) { g.drawImage(groundTile('m', 'frost', 15), i * 16, 0); g.drawImage(groundTile('b', 'frost', 15), i * 16, 80); }
      const cut = k > 4.5, y = cut ? Math.min(68, 26 + (k - 4.5) * 120) : 26, seen = k > 1.2 && !cut;
      if (!cut) { g.fillStyle = '#dff2ff'; g.fillRect(85, 14, 1, 14); }
      g.drawImage(spr(seen ? 'spider_frost_shut' : 'spider_frost'), 79, Math.round(y));
      me(g, k < 1 ? 20 + k * 20 : k < 2 ? 40 : 40 + Math.min(1, (k - 2) / 2) * 76, 66, k > 1 && k < 2 || k > 4 ? 0 : k, 'side', false);
      if (k > 1 && k < 2) { g.fillStyle = 'rgba(236,244,255,.7)'; for (let i = 0; i < 4; i++) g.fillRect(52 + i * 7, 62 - i * 8, 2, 2); }
    } },
    { loop: 5, draw: (g, k) => {
      floor(g, k < 3 ? 'lit' : 'frost'); g.drawImage(PIX.bed(), 60, 34);
      if (k < 3) { g.fillStyle = 'rgba(255,190,110,.3)'; g.fillRect(0, 0, 160, 96); g.fillStyle = '#ffd86b'; g.fillRect(140, 4, 12, 12); RDG.text(g, 'Z', 96, 26 - (k * 4) % 10, '#f2fbff'); }
      else [[24, 30, 'lilac'], [120, 70, 'clear'], [30, 80, 'mint']].forEach(([x, y, c]) => cr(g, c, x, y));
      g.drawImage(spr('forager_up0'), 72, 34);
    } },
  ];
  return pages.map((p, i) => ({ title: STR.book.pages[i][0], text: STR.book.pages[i][1], loop: p.loop, draw: p.draw }));
}
