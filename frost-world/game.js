// Frost Runes: the page. Saves, the frame loop, input, the bar, the quick
// bar and every card. The views (top.js, fp.js, side.js) draw and move;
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
// 'side' (the walk along the log).
let mode = 'title', here = 'area:base';
function go(where, opt = {}) {
  const from = here; here = where;
  const [kind, id] = where.split(':');
  if (kind === 'area') { VIEWS.top.enter(id, from, opt.at); mode = 'top'; }
  else if (kind === 'tangle') { VIEWS.first.enter(opt.at); mode = 'first'; }
  else if (kind === 'journey') { VIEWS.side.enter(opt.x); mode = 'side'; }
  S.where = { area: where };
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
  const stick = RDG.stick('#pad', '#knob');
  let point = null;
  const k = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener('keydown', e => {
    const key = k(e);
    if (cardOpen()) { if (key === 'Escape') cardEscape(); return; }
    if (!$('#help').hidden && (key === 'Escape' || key === 'h' || key === '?')) { e.preventDefault(); toggleHelp(false); return; }
    if (mode === 'title') return;
    if (e.target.closest && e.target.closest('button, a') && (key === ' ' || key === 'Enter')) return;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) e.preventDefault();
    if (!held.has(key)) taps.add(key);
    held.add(key);
    if (key === 'i') packCard();
    else if (key === 'm') mapCard();
    else if (key === 'h' || key === '?') toggleHelp();
    else if ('1234'.includes(key)) useQuick(+key - 1);
  });
  addEventListener('keyup', e => held.delete(k(e)));
  addEventListener('blur', () => { held.clear(); stick.letGo(); point = null; });
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 320, y: (e.clientY - r.top) / r.height * 180 }; };
  cv.addEventListener('pointerdown', e => { if (mode === 'title' || cardOpen()) return; point = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (err) { } cv.focus({ preventScroll: true }); });
  cv.addEventListener('pointermove', e => { if (point) point = pos(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cv.addEventListener(ev, () => { point = null; }));
  const btn = (sel, key) => {
    const b = $(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('held'); if (!held.has(key)) taps.add(key); held.add(key); });
    const up = () => { b.classList.remove('held'); held.delete(key); };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, up));
  };
  btn('#actBtn', ' '); btn('#useBtn', 'e');
  RDG.pad({ a: ' ', b: 'Escape', x: 'e', y: 'h', l: 'i', r: 'm', start: 'm', stick });
  RDG.noZoom(() => mode !== 'title' && !cardOpen(), ['#pad', '#actBtn', '#useBtn']);
  const any = (...ks) => ks.some(x => held.has(x));
  return {
    stick, get point() { return point; },
    dir() {
      let x = (any('ArrowRight', 'd') ? 1 : 0) - (any('ArrowLeft', 'a') ? 1 : 0);
      let y = (any('ArrowDown', 's') ? 1 : 0) - (any('ArrowUp', 'w') ? 1 : 0);
      if (stick.on) { x = stick.x; y = stick.y; }
      return { x, y };
    },
    tap: key => taps.has(key),
    held: key => held.has(key),
    act: () => taps.has(' ') || taps.has('Enter'),
    use: () => held.has('e'),
    endFrame() { taps.clear(); },
    clear() { held.clear(); taps.clear(); stick.letGo(); point = null; },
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
  $('#healthLbl').textContent = t('health'); $('#energyLbl').textContent = t('energy');
  meter('#healthPill', '#healthFill', t('health'), S.health, TUNE.healthMax);
  meter('#energyPill', '#energyFill', t('energy'), S.energy, TUNE.energyMax);
  $('#moneyPill').textContent = t('money', { m: S.money });
  $('#mapBtn').textContent = t('map');
  $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
  $('#soundBtn').setAttribute('aria-label', S.sound ? t('soundOn') : t('soundOff'));
  $('#packBtn').textContent = t('pack');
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
$('#mapBtn').addEventListener('click', () => mapCard());
$('#soundBtn').addEventListener('click', () => { S.sound = !S.sound; save(); hud(); });

// ---------- Cards ----------
let cardKind = null;
const cardOpen = () => !$('#cover').hidden;
function openCard(html, kind, focusSel) {
  // the top bar stays live over the day card; leaving it by the map, the
  // help or the file pill still starts the new day (it once left the day
  // stuck ending, so the sun never came up again)
  if (ending && kind !== 'day' && mode !== 'title') wakeUp();
  const card = $('#card'), top = card.scrollTop, same = kind === cardKind && cardOpen();
  cardKind = kind; card.classList.remove('book'); card.innerHTML = html; $('#cover').hidden = false;
  IN.clear(); setPrompt('');
  if (same) { card.scrollTop = top; return; }
  card.scrollTop = 0;
  const f = card.querySelector(focusSel || '.btn.go') || card.querySelector('button'); if (f) f.focus();
}
function closeCard() {
  const wasDay = cardKind === 'day';
  $('#cover').hidden = true; cardKind = null; cv.focus({ preventScroll: true });
  if (wasDay && ending) wakeUp();
}
function cardEscape() {
  if (cardKind === 'title') return;
  if (cardKind === 'day') return newDay();
  // the kit closes the book itself only when its own buttons have focus
  if (cardKind === 'book') { $('#card').classList.remove('book'); return bookFrom === 'title' ? titleCard() : closeCard(); }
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
  openCard(`<h2 id="cardTitle">${t('cards.packT')}</h2><p class="soft">${t('cards.slots', { n: used, max: S.pack.slots })}</p><div class="things">${tiles}</div><div class="row"><button class="btn go" type="button" data-act="close">${t('cards.close')}</button></div>`, 'pack');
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
  else if (a === 'newDay') newDay();
  else if (a === 'goto') { closeCard(); travel(id); }
  else if (a === 'book') openBook(b.dataset.from || 'welcome');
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
  if (FW.found(S, 'journey')) { g.fillStyle = 'rgba(119,88,63,.7)'; g.fillRect(20 * k, 4 * k, 18 * k, 2 * k); blob(38, 6, 5, 3, '90,63,106', t('mapLabel.trade'), mode === 'side'); }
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
function titleCard() {
  // Erase or Copy may change the open file under us, so nothing saves into
  // it until a file is picked again
  if (ending) wakeUp();
  save(); me = null;
  mode = 'title'; toggleHelp(false); hud();
  openCard(`<h2 id="cardTitle">${t('title')}</h2><p>${t('intro')}</p><div class="row" style="justify-content:flex-start"><button class="btn" type="button" data-act="book" data-from="title">${t('book.open')}</button></div><h3>${t('pickFile')}</h3><div id="who"></div>`, 'title', '#who button');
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
$('#actBtn').textContent = t('ctrl.act'); $('#useBtn').textContent = t('ctrl.use');
$('#actBtn').setAttribute('aria-label', t('ctrl.actLabel')); $('#useBtn').setAttribute('aria-label', t('ctrl.useLabel'));
$('#pad').setAttribute('aria-label', t('ctrl.move'));
cv.setAttribute('aria-label', t('title'));

let bookFrom = 'help';
const book = RDG.book({ w: 160, h: 96, pages: BOOK_PAGES(), labels: STR.book.labels, onClose: () => { $('#card').classList.remove('book'); bookFrom === 'title' ? titleCard() : closeCard(); } });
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
  const availW = vw - (upright ? .6 * rem : 12 * rem) - 8;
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
    if (!paused() && VIEWS[mode]) {
      FW.tick(S, dt, false);
      V.step(dt);
      if (S.health <= 0) endDay('faint');
      else if (S.t >= TUNE.morningSec) { msg('sunUp'); endDay('sun'); }
    } else if (!VIEWS[mode] || paused()) setPrompt(cardOpen() ? '' : promptNow);
    gpx.setTransform(1, 0, 0, 1, 0, 0);
    const o = V.draw(gpx) || {};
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
titleCard();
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
    { loop: 6, draw: (g, k) => {   // turning in the tangle: the view sweeps left, then right
      const turn = Math.sin(k / 6 * Math.PI * 2) * 40;
      g.fillStyle = '#1d2a16'; g.fillRect(0, 0, 160, 40); g.fillStyle = '#4b382c'; g.fillRect(0, 40, 160, 56);
      [[-1, 'm'], [1, 'k']].forEach(([s2, ch]) => { const t2 = wallTex(ch), c2 = document.createElement('canvas'); c2.width = t2.w; c2.height = t2.h; c2.getContext('2d').putImageData(new ImageData(t2.d, t2.w, t2.h), 0, 0); const x0 = 80 + turn + s2 * 30; g.drawImage(c2, s2 < 0 ? x0 - 70 : x0, 10, 70, 70); });
      g.fillStyle = 'rgba(30,40,62,.9)'; g.fillRect(50 + turn, 22, 60, 30);
      g.fillStyle = 'rgba(10,14,24,.85)'; g.fillRect(14 + turn, 30, 16, 26);
      const l = layer('frond', 40, false, 1); g.drawImage(l, 120 + turn, 70 - l.height);
      RDG.text(g, turn > 5 ? '<' : turn < -5 ? '>' : '^', 76, 80, '#f2fbff', 2);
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
    { loop: 5, draw: (g, k) => {
      floor(g, k < 3 ? 'lit' : 'frost'); g.drawImage(PIX.bed(), 60, 34);
      if (k < 3) { g.fillStyle = 'rgba(255,190,110,.3)'; g.fillRect(0, 0, 160, 96); g.fillStyle = '#ffd86b'; g.fillRect(140, 4, 12, 12); RDG.text(g, 'Z', 96, 26 - (k * 4) % 10, '#f2fbff'); }
      else [[24, 30, 'lilac'], [120, 70, 'clear'], [30, 80, 'mint']].forEach(([x, y, c]) => cr(g, c, x, y));
      g.drawImage(spr('forager_up0'), 72, 34);
    } },
  ];
  return pages.map((p, i) => ({ title: STR.book.pages[i][0], text: STR.book.pages[i][1], loop: p.loop, draw: p.draw }));
}
