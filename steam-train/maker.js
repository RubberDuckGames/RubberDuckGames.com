// ---------- The map maker ----------
// Round 4 (12 Dec), from Randi's land question ("should we include a map
// builder too?"). Loaded after game.js, the way Conquest's maker.js is.
// Randi's picks the same day:
// - Shared by link, Conquest's way: Share saves the map in the studio's
//   shared `maps` table (db/0003_maps.sql, tagged 'steam-train') and gives a
//   link, ?map=<id>. Nobody can browse other people's maps. Names come from
//   two word lists, stored as two numbers, so no typed text from anyone
//   shows up on another device; towns and the city are named the same way.
// - A made map plays in Orders or Free build, with all of it yours (no land
//   for sale) and no first line built for you, so Orders starts with more
//   coins (TUNE.madeStart).
// A map is { w, h, rows, places, name }: rows is one letter a tile (GROUND),
// places is [kind, x, y, a, b] (a and b name a town or the city). Maps made
// or opened here are kept on this device under `steam-train-maps`, saved as
// you go, each with a `key`. Changing a map that a line has been played on
// gives it a new key, so the next game on it starts a fresh line and the old
// one keeps its own copy (w.map). A shared map can't change: sharing after an
// edit makes a new link. Every map that loads goes through cleanMap, since
// anyone can call map_create.

Object.assign(STR, {
  makerT: 'Map maker', makerIntro: 'Make your own railway map, then play it or share a link so friends can play it too.',
  myMaps: 'Your maps', noMaps: 'No maps yet.', newMap: 'New map', makeIt: 'Make it',
  sizeT: 'Size', startT: 'Start with',
  sizes: { s: 'Small (32 by 20)', m: 'Medium (48 by 30)', l: 'Big (64 by 42)' },
  starts: { grass: 'All grass', island: 'An island', copy: 'A copy of the main map' },
  mapLine: '{w} by {h} · {n} places', shared: 'Shared',
  edit: 'Edit', play: 'Play', share: 'Share', remove: 'Remove', done: 'Done', rename: 'New name',
  removeT: 'Remove {n}?', removeNote: 'It goes from this device. If you shared a link, the link still works.',
  mk: {
    move: 'Move', grass: 'Grass', trees: 'Trees', hills: 'Hills', mountains: 'Mountains', cliffs: 'Cliffs', water: 'Water', sea: 'Sea', beach: 'Beach',
    erase: 'Remove a place', brush: 'Big brush', small: 'Small brush',
  },
  mkSay: {
    move: 'Drag to look around the map.', paint: 'Drag on the map to paint {g}.', place: 'Tap the map to put a {k} there.',
    erase: 'Tap a place to take it away.',
  },
  kinds: { town: 'Town', city: 'City', farm: 'Farm', mine: 'Mine', lumber: 'Lumber camp', quarry: 'Quarry', fish: 'Fishing village', port: 'Port' },
  oneOnly: 'There can only be one {k}.', noRoom: 'It doesn\'t fit there.',
  probs: { two: 'Put at least two places on the map.', port: 'The port needs to be right next to the sea.', ok: 'Ready to play!' },
  sharing: 'Saving the map…', shareT: 'Share {n}', shareNote: 'Anyone with this link can play your map:', copy: 'Copy the link', copied: 'Copied!',
  shareFail: 'The map couldn\'t be saved just now. Try again in a bit.', openFail: 'That map couldn\'t be opened.', opened: 'You got a map: {n}! Pick a file to play it.',
  pickToPlay: 'Pick a file to play {n}.',
});

const MAP_KEY = KEY + '-maps', MAP_KEEP = 20;
const SIZES = { s: [32, 20], m: [48, 30], l: [64, 42] };
const MAP_MIN = [20, 14], MAP_MAX = [80, 60];
const PAINT = { grass: '.', trees: 't', hills: 'h', mountains: 'm', cliffs: 'c', water: 'w', sea: 's', beach: 'b' };
const MK_TOOLS = ['move', ...Object.keys(PAINT)];
const ROLL = () => [Math.random() * NAME_A.length | 0, Math.random() * NAME_B.length | 0];
const newKey = () => 'm' + Date.now().toString(36) + (Math.random() * 1e6 | 0).toString(36);
const mapName = m => m && m.name ? `${NAME_A[m.name[0]]} ${NAME_B[m.name[1]]}` : t('mapMain');

// ---------- Kept on this device ----------
function loadMaps() { try { const a = JSON.parse(localStorage.getItem(MAP_KEY)); return Array.isArray(a) ? a.map(e => ({ ...e, def: cleanMap(e.def) })).filter(e => e.def) : []; } catch (e) { return []; } }
function saveMaps(list) { try { localStorage.setItem(MAP_KEY, JSON.stringify(list.slice(0, MAP_KEEP).map(e => ({ ...e, def: packMap(e.def) })))); } catch (e) { } }
let MAPLIST = loadMaps();
// the maps to pick from on the way-to-play card (game.js asks)
function makerMaps() { return MAPLIST.map(e => Object.assign(e.def, { key: e.key })); }
const packMap = d => ({ w: d.w, h: d.h, rows: Array.isArray(d.rows) ? d.rows.join('') : d.rows, places: d.places.map(p => [...p]), name: [...d.name] });

// Checks a map from anywhere (this device or a link) and returns a clean
// copy, or null. Throws out anything that isn't one of the known letters,
// kinds and names, and any place off the map or on top of another.
function cleanMap(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const w = raw.w, h = raw.h;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < MAP_MIN[0] || h < MAP_MIN[1] || w > MAP_MAX[0] || h > MAP_MAX[1]) return null;
  const rows = [...String(raw.rows || '')].slice(0, w * h).map(c => GROUND.includes(c) ? c : '.');
  while (rows.length < w * h) rows.push('.');
  const taken = new Set(), places = [], one = new Set();
  for (const p of Array.isArray(raw.places) ? raw.places.slice(0, 40) : []) {
    if (!Array.isArray(p)) continue;
    const [kind, x, y] = p, K = KINDS[kind];
    if (!K || !Number.isInteger(x) || !Number.isInteger(y)) continue;
    const pw = K.w || 2, ph = K.h || 2;
    if (x < 0 || y < 0 || x + pw > w || y + ph > h) continue;
    if (K.one && one.has(kind)) continue;
    const cells = []; let clash = false;
    for (let yy = y; yy < y + ph; yy++) for (let xx = x; xx < x + pw; xx++) { const k = yy * w + xx; if (taken.has(k)) clash = true; cells.push(k); }
    if (clash) continue;
    cells.forEach(k => taken.add(k)); if (K.one) one.add(kind);
    const a = Number.isInteger(p[3]) && p[3] >= 0 && p[3] < NAME_A.length ? p[3] : 0, b = Number.isInteger(p[4]) && p[4] >= 0 && p[4] < NAME_B.length ? p[4] : 0;
    places.push([kind, x, y, a, b]);
  }
  const n = Array.isArray(raw.name) ? raw.name : [];
  const name = [Number.isInteger(n[0]) && n[0] >= 0 && n[0] < NAME_A.length ? n[0] : 0, Number.isInteger(n[1]) && n[1] >= 0 && n[1] < NAME_B.length ? n[1] : 0];
  return { w, h, rows: rows.join(''), places, name };
}
// what still stops a map from being played (empty when it's ready)
function mapProblems(d) {
  const out = [];
  if (d.places.length < 2) out.push(t('probs.two'));
  const port = d.places.find(p => p[0] === 'port');
  if (port) {
    let sea = false;
    for (let y = port[2] - 1; y <= port[2] + 2; y++) for (let x = port[1] - 1; x <= port[1] + 2; x++) if (x >= 0 && y >= 0 && x < d.w && y < d.h && d.rows[y * d.w + x] === 's') sea = true;
    if (!sea) out.push(t('probs.port'));
  }
  return out;
}

// ---------- Your maps ----------
function makerList() {
  screen = 'title'; G = null; MK = null; $('#panel').hidden = true; $('#panel').classList.remove('mk'); hud();
  const rows = MAPLIST.map(e => `<li class="rrow"><span><b>${esc(mapName(e.def))}</b><small>${t('mapLine', { w: e.def.w, h: e.def.h, n: e.def.places.length })}${e.shared ? ' · ' + t('shared') : ''}</small></span>
    <button class="btn small" type="button" data-mk="edit" data-k="${e.key}">${t('edit')}</button>
    <button class="btn small" type="button" data-mk="share" data-k="${e.key}"${mapProblems(e.def).length ? ' disabled' : ''}>${t('share')}</button>
    <button class="btn small" type="button" data-mk="del" data-k="${e.key}">${t('remove')}</button>
    <button class="btn small go" type="button" data-mk="play" data-k="${e.key}"${mapProblems(e.def).length ? ' disabled' : ''}>${t('play')}</button></li>`).join('');
  openCard(`<h2 id="cardTitle">${t('makerT')}</h2><p>${t('makerIntro')}</p><div class="row start"><button class="btn go" type="button" data-mk="new">${t('newMap')}</button></div>
    <h3>${t('myMaps')}</h3>${rows ? `<ul class="roster">${rows}</ul>` : `<p class="soft">${t('noMaps')}</p>`}
    <div class="row"><button class="btn" type="button" data-mk="back">${t('back')}</button></div>`, '[data-mk="new"]', '[data-mk="back"]');
}
let newSize = 'm', newStart = 'grass';
function newMapCard() {
  const opt = (grp, k, label, on) => `<button class="carbtn" type="button" data-mk="${grp}" data-k="${k}" aria-pressed="${on}">${label}</button>`;
  openCard(`<h2 id="cardTitle">${t('newMap')}</h2>
    <h3>${t('sizeT')}</h3><div class="cars">${Object.keys(SIZES).map(k => opt('size', k, t('sizes.' + k), k === newSize)).join('')}</div>
    <h3>${t('startT')}</h3><div class="cars">${['grass', 'island', 'copy'].map(k => opt('start', k, t('starts.' + k), k === newStart)).join('')}</div>
    <div class="row"><button class="btn" type="button" data-mk="list">${t('back')}</button><button class="btn go" type="button" data-mk="make">${t('makeIt')}</button></div>`, '[data-mk="make"]', '[data-mk="list"]');
}
function makeMap() {
  const [w, h] = SIZES[newSize];
  let rows = Array(w * h).fill('.'), places = [];
  if (newStart === 'island') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2 + .5) / (w / 2), (y - h / 2 + .5) / (h / 2));
    rows[y * w + x] = d > .9 ? 's' : d > .8 ? 'b' : '.';
  }
  if (newStart === 'copy') {
    // the main map, cut to the size from its middle, with its places that fit
    useMap(null);
    const ox = Math.floor((64 - w) / 2), oy = Math.floor((42 - h) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows[y * w + x] = TER[(y + oy) * 64 + x + ox];
    places = PLACES.filter(p => p.x >= ox && p.y >= oy && p.x + p.w <= ox + w && p.y + p.h <= oy + h).map(p => [p.kind, p.x - ox, p.y - oy, ...ROLL()]);
  }
  const e = { key: newKey(), def: { w, h, rows: rows.join(''), places, name: ROLL() }, shared: null };
  MAPLIST.unshift(e); saveMaps(MAPLIST);
  openMaker(e);
}

// ---------- Making a map ----------
let MK = null;   // { e: the map being made, rows: its letters as an array, tool, brush }
function openMaker(e) {
  closeCard();
  MK = { e, rows: [...e.def.rows], tool: 'move', brush: 1, dirty: false };
  screen = 'maker'; G = null; driving = null;
  useMap(liveDef()); hud();
  $('#panel').hidden = false; $('#panel').classList.add('mk'); $('#drive').hidden = true; $('#tools').hidden = false;
  renderMaker(); VIEW.resize(); VIEW.focus(LW / 2, LH / 2);
}
const liveDef = () => ({ ...MK.e.def, rows: MK.rows.join(''), key: MK.e.key });
function renderMaker() {
  const tb = (k, label, img) => `<button class="tool" type="button" data-mk="tool" data-k="${k}" aria-pressed="${MK.tool === k}"><img src="${img || swatchPic(k)}" alt="">${label}</button>`;
  $('#tools').innerHTML = tb('move', t('mk.move'), toolPic('look')) + Object.keys(PAINT).map(k => tb(k, t('mk.' + k))).join('')
    + KIND_KEYS.map(k => tb('place:' + k, t('kinds.' + k), kindPic(k))).join('') + tb('erase', t('mk.erase'), toolPic('up'));
  const probs = mapProblems(liveDef());
  const box = $('#orders'); box.hidden = false;
  box.innerHTML = `<h2>${esc(mapName(MK.e.def))}</h2><p class="soft">${t('mapLine', { w: MK.e.def.w, h: MK.e.def.h, n: MK.e.def.places.length })}</p>
    <p class="${probs.length ? 'warn' : 'soft'}">${esc(probs[0] || t('probs.ok'))}</p>
    <div class="row start"><button class="btn small" type="button" data-mk="brush" aria-pressed="${MK.brush > 1}">${MK.brush > 1 ? t('mk.brush') : t('mk.small')}</button><button class="btn small" type="button" data-mk="rename">${t('rename')}</button><button class="btn small" type="button" data-mk="done">${t('done')}</button><button class="btn small go" type="button" data-mk="playNow"${probs.length ? ' disabled' : ''}>${t('play')}</button></div>`;
}
// a paint tool's picture is its own ground tile
const swatchPic = k => pic('sw' + k, () => terrainTile(PAINT[k], 1, 1));
const kindPic = k => pic('k' + k, () => { const n = k === 'city' ? 48 : 32, c = document.createElement('canvas'); c.width = c.height = n; drawPlace(c.getContext('2d'), KINDS[k].art, 0, 0, 3); return c; });
// keep what was made: the map's letters, and its key changed if a line has
// been played on it (see the top), and its share link dropped
function keepMap() {
  if (!MK) return;
  const e = MK.e;
  e.def.rows = MK.rows.join('');
  if (MK.dirty) {
    e.shared = null;
    if (e.played) { e.key = newKey(); e.played = false; }
    MK.dirty = false;
  }
  saveMaps(MAPLIST);
}
function changed() { MK.dirty = true; useMap(liveDef()); renderMakerSoon(); }
let renderT = 0;
function renderMakerSoon() { clearTimeout(renderT); renderT = setTimeout(() => { if (screen === 'maker') renderMaker(); }, 150); }
function setMkTool(k) {
  MK.tool = k; renderMaker();
  const kind = k.startsWith('place:') && k.slice(6);
  say(kind ? t('mkSay.place', { k: t('kinds.' + kind).toLowerCase() }) : k === 'move' ? t('mkSay.move') : k === 'erase' ? t('mkSay.erase') : t('mkSay.paint', { g: t('mk.' + k).toLowerCase() }), null, 2200);
}
// paint a square of the brush's size round a tile
function paintAt(x, y) {
  const g = PAINT[MK.tool]; if (!g) return;
  const d = MK.e.def, r = MK.brush > 1 ? 1 : 0;
  for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (xx >= 0 && yy >= 0 && xx < d.w && yy < d.h) MK.rows[yy * d.w + xx] = g;
  changed();
}
function placeAt(x, y) {
  const d = MK.e.def, kind = MK.tool.slice(6), K = KINDS[kind], pw = K.w || 2, ph = K.h || 2;
  const px = x - Math.floor((pw - 1) / 2), py = y - Math.floor((ph - 1) / 2);
  if (K.one && d.places.some(p => p[0] === kind)) { say(t('oneOnly', { k: t('kinds.' + kind).toLowerCase() })); return; }
  if (px < 0 || py < 0 || px + pw > d.w || py + ph > d.h || d.places.some(p => { const Q = KINDS[p[0]]; return px < p[1] + (Q.w || 2) && p[1] < px + pw && py < p[2] + (Q.h || 2) && p[2] < py + ph; })) { say(t('noRoom')); return; }
  d.places.push([kind, px, py, ...ROLL()]); SFX.place(); changed(); renderMaker();
}
function eraseAt(x, y) {
  const d = MK.e.def, n = d.places.findIndex(p => { const Q = KINDS[p[0]]; return x >= p[1] && x < p[1] + (Q.w || 2) && y >= p[2] && y < p[2] + (Q.h || 2); });
  if (n < 0) return;
  d.places.splice(n, 1); SFX.up(); changed(); renderMaker();
}
// the ghost of the place a place tool would put down
function makerCursor() {
  const at = hover; if (!at || !MK) return;
  if (MK.tool.startsWith('place:')) {
    const K = KINDS[MK.tool.slice(6)], pw = K.w || 2, ph = K.h || 2, px = at.x - Math.floor((pw - 1) / 2), py = at.y - Math.floor((ph - 1) / 2);
    cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(px * T, py * T, pw * T, ph * T);
    cx.strokeStyle = '#fff'; cx.lineWidth = 1; cx.strokeRect(px * T + .5, py * T + .5, pw * T - 1, ph * T - 1);
  } else if (MK.tool !== 'move') {
    const r = MK.brush > 1 && PAINT[MK.tool] ? 1 : 0;
    cx.strokeStyle = MK.tool === 'erase' ? C.r : C.y; cx.lineWidth = 1; cx.strokeRect((at.x - r) * T + .5, (at.y - r) * T + .5, (2 * r + 1) * T - 1, (2 * r + 1) * T - 1);
  }
}

// ---------- Input while making ----------
// Move drags the view; a paint tool paints as the finger moves (filling the
// line between pointer events, so a quick drag leaves no gaps); a place tool
// and Remove act on a tap.
let mkDrag = null;
cv.addEventListener('pointerdown', e => {
  if (screen !== 'maker' || cardOpen()) return;
  const { fx, fy } = VIEW.pick(e.clientX, e.clientY, true), x = Math.floor(fx), y = Math.floor(fy);
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  mkDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, to: VIEW.grab(e.clientX, e.clientY), x, y, moved: false };
  if (PAINT[MK.tool]) paintAt(x, y);
});
cv.addEventListener('pointermove', e => {
  if (screen !== 'maker' || !mkDrag || mkDrag.id !== e.pointerId) return;
  const dx = e.clientX - mkDrag.sx, dy = e.clientY - mkDrag.sy;
  if (Math.hypot(dx, dy) > 8) mkDrag.moved = true;
  if (MK.tool === 'move' || MK.tool.startsWith('place:') || MK.tool === 'erase') {
    if (mkDrag.moved) mkDrag.to(e.clientX, e.clientY);
    return;
  }
  const { fx, fy } = VIEW.pick(e.clientX, e.clientY, true), x = Math.floor(fx), y = Math.floor(fy);
  const n = Math.max(Math.abs(x - mkDrag.x), Math.abs(y - mkDrag.y));
  for (let s = 1; s <= n; s++) paintAt(Math.round(mkDrag.x + (x - mkDrag.x) * s / n), Math.round(mkDrag.y + (y - mkDrag.y) * s / n));
  mkDrag.x = x; mkDrag.y = y;
});
cv.addEventListener('pointerup', e => {
  if (screen !== 'maker' || !mkDrag || mkDrag.id !== e.pointerId) return;
  const d = mkDrag; mkDrag = null;
  if (PAINT[MK.tool]) { keepMap(); return; }
  if (d.moved) return;
  const { fx, fy } = VIEW.pick(e.clientX, e.clientY, true), x = Math.floor(fx), y = Math.floor(fy);
  if (MK.tool.startsWith('place:')) placeAt(x, y); else if (MK.tool === 'erase') eraseAt(x, y);
  keepMap();
});
cv.addEventListener('pointercancel', () => { mkDrag = null; });
addEventListener('keydown', e => {
  if (screen !== 'maker' || cardOpen()) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); VIEW.slide(d[0] * T * 2, d[1] * T * 2); }
  if (e.key === 'Escape') { keepMap(); makerList(); }
});

// ---------- Buttons ----------
async function shareMap(e) {
  if (!e.shared) {
    say(t('sharing'), null, 6000);
    try { e.shared = await RDG.rpc('map_create', { p_game: 'steam-train', p_map: packMap(e.def) }); saveMaps(MAPLIST); }
    catch (err) { say(t('shareFail'), null, 4000); return; }
  }
  const url = location.origin + location.pathname + '?map=' + e.shared;
  openCard(`<h2 id="cardTitle">${esc(t('shareT', { n: mapName(e.def) }))}</h2><p>${t('shareNote')}</p><p class="link"><code>${esc(url)}</code></p>
    <div class="row"><button class="btn" type="button" data-mk="list">${t('back')}</button><button class="btn go" type="button" data-mk="copyLink" data-url="${esc(url)}">${t('copy')}</button></div>`, null, '[data-mk="list"]');
}
function playMap(e) {
  e.played = true; saveMaps(MAPLIST);
  chosenMap = Object.assign(e.def, { key: e.key });
  if (me) { closeCard(); modeCard(); } else { pickCard(); say(t('pickToPlay', { n: mapName(e.def) }), null, 3600); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mk]'); if (!b || b.disabled) return;
  const a = b.dataset.mk, ent = MAPLIST.find(x => x.key === b.dataset.k);
  if (a === 'new') newMapCard();
  else if (a === 'size') { newSize = b.dataset.k; newMapCard(); }
  else if (a === 'start') { newStart = b.dataset.k; newMapCard(); }
  else if (a === 'make') makeMap();
  else if (a === 'list') makerList();
  else if (a === 'back') pickCard();
  else if (a === 'edit' && ent) openMaker(ent);
  else if (a === 'play' && ent) playMap(ent);
  else if (a === 'share' && ent) shareMap(ent);
  else if (a === 'del' && ent) openCard(`<h2 id="cardTitle">${esc(t('removeT', { n: mapName(ent.def) }))}</h2><p>${t('removeNote')}</p><div class="row"><button class="btn" type="button" data-mk="list">${t('back')}</button><button class="btn go" type="button" data-mk="delYes" data-k="${ent.key}">${t('remove')}</button></div>`, null, '[data-mk="list"]');
  else if (a === 'delYes' && ent) { MAPLIST = MAPLIST.filter(x => x !== ent); saveMaps(MAPLIST); if (chosenMap && chosenMap.key === ent.key) chosenMap = null; makerList(); }
  else if (a === 'copyLink') { navigator.clipboard?.writeText(b.dataset.url).then(() => say(t('copied'), null, 1600), () => { }); }
  else if (!MK) return;
  else if (a === 'tool') setMkTool(b.dataset.k);
  else if (a === 'brush') { MK.brush = MK.brush > 1 ? 1 : 3; renderMaker(); }
  else if (a === 'rename') { MK.e.def.name = ROLL(); MK.dirty = true; keepMap(); renderMaker(); }
  else if (a === 'done') { keepMap(); makerList(); }
  else if (a === 'playNow') { keepMap(); playMap(MK.e); }
});

// ---------- A shared map's link ----------
// ?map=<id> opens a shared map: it's checked, kept on this device, and
// picked for the next game, and the title card asks for a file.
(async () => {
  const id = new URLSearchParams(location.search).get('map');
  if (!id || !/^[0-9a-f]{16}$/.test(id)) return;
  try {
    const rows = await RDG.rpc('map_get', { p_id: id }), r = Array.isArray(rows) ? rows[0] : rows;
    const def = r && r.game === 'steam-train' && cleanMap(r.map);
    if (!def) throw new Error('bad');
    let e = MAPLIST.find(x => x.shared === id);
    if (!e) { e = { key: 's' + id, def, shared: id }; MAPLIST.unshift(e); saveMaps(MAPLIST); }
    chosenMap = Object.assign(e.def, { key: e.key });
    if (screen === 'title') say(t('opened', { n: mapName(def) }), null, 4200);
  } catch (err) { say(t('openFail'), null, 4000); }
})();
