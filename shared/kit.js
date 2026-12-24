// The Rubber Duck Games kit: the parts every game shares. Decided 20 Nov: a
// new game starts from these instead of writing its own, and each part takes
// options, so a game changes only what it needs (anything it passes replaces
// the default). A fix made here reaches every game at once.
//
//   const tone = RDG.sound({ on: () => S.sound, type: 'sine', vol: .06 });
//   const stick = RDG.stick('#pad', '#knob');          // stick.x, stick.y, stick.on
//   RDG.noZoom(() => playing, ['#pad', '#goBtn']);
//   RDG.pad({ standard: true, stick });                  // a controller, the same in every game
//   RDG.buttons({ a: 'Take', b: 'Bark' });               // the round touch buttons
//   const img = RDG.sprite(ROWS, COLORS, { flip: true }); // pixel art from rows of letters
//   RDG.text(ctx, '$250', x, y, '#fff');                // the 3 x 5 pixel font
//   RDG.book({ pages }).show(el, 0);                     // How to play, a picture book
//   RDG.howto(() => openBook('help'));                   // Menu's How to play opens it
//   RDG.title(card, { name, text, onPlay, onHowto });    // the title screen every game opens on
//   const card = RDG.card(); card.open(html);            // a card over the game
//   RDG.zoom({ get, set, buttons: ['#zoomIn', '#zoomOut'], on: '#cv' }); // zoom in and out
const RDG = (() => {
  const el = q => typeof q === 'string' ? document.querySelector(q) : q;

  // ---------- Sound ----------
  // Chiptune beeps, no files. Returns tone(f, d, type, when, vol, to): a note
  // of f hertz for d seconds, sliding to `to` if given. Phones and Safari start
  // the sound engine paused and pause it again after the screen locks, so every
  // tap or key wakes it (found in Treasure Trail, 22 Oct).
  //   on:   asked before each note, so the game's sound button is obeyed
  //   d, type, vol: the game's own defaults for a note
  function sound(opt = {}) {
    const o = { on: () => true, d: .1, type: 'square', vol: .05, ...opt };
    let ac;
    const wake = () => {
      if (!o.on()) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state !== 'running') ac.resume();
      } catch (e) { }
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, wake, true));
    function tone(f, d = o.d, type = o.type, when = 0, vol = o.vol, to) {
      if (!o.on()) return;
      try {
        wake();
        const t0 = ac.currentTime + when, osc = ac.createOscillator(), g = ac.createGain();
        osc.type = type; osc.frequency.setValueAtTime(f, t0); if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + d);
        g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
        osc.connect(g).connect(ac.destination); osc.start(t0); osc.stop(t0 + d + .02);
      } catch (e) { }
    }
    tone.wake = wake;
    return tone;
  }

  // ---------- Stick ----------
  // A round thumb stick for touch screens. Returns { x, y, on, id, letGo }:
  // x and y run -1 to 1 the way it's pushed, and are 0 when no thumb is on it.
  // letGo() drops the thumb, e.g. when a card opens over the game.
  //   reach:  how far from the middle is a full push, as a share of the width
  //   travel: how far the knob moves, as a share of reach
  function stick(pad, knob, opt = {}) {
    const o = { reach: .42, travel: .7, ...opt };
    pad = el(pad); knob = el(knob);
    const s = { x: 0, y: 0, on: false, id: null };
    const upd = e => {
      const r = pad.getBoundingClientRect(), max = r.width * o.reach;
      if (!max) return;   // hidden (no size), so there's nothing to push
      let x = (e.clientX - r.left - r.width / 2) / max, y = (e.clientY - r.top - r.height / 2) / max;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      s.x = x; s.y = y; knob.style.transform = `translate(${x * max * o.travel}px,${y * max * o.travel}px)`;
    };
    s.letGo = () => {
      try { if (s.id != null) pad.releasePointerCapture(s.id); } catch (e) { }
      s.id = null; s.on = false; s.x = s.y = 0; knob.style.transform = '';
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); s.id = e.pointerId; s.on = true; try { pad.setPointerCapture(e.pointerId); } catch (err) { } upd(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === s.id) upd(e); });
    const end = e => { if (e.pointerId === s.id) s.letGo(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => pad.addEventListener(ev, end));
    return s;
  }

  // ---------- No zoom while playing ----------
  // A thumb on the stick and a thumb on a button look like a pinch to iPhone
  // Safari, and quick taps look like a double tap, so the page zoomed mid play
  // (Bread and Rodeo, 31 Oct to 2 Nov). Decided 15 Nov: every game blocks it the
  // same way, only while playing, so cards and start screens can still be zoomed.
  //   playing: asked on each touch
  //   targets: the stick and buttons the thumbs rest on
  function noZoom(playing, targets = []) {
    const stop = e => { if (playing() && e.cancelable) e.preventDefault(); };
    ['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, stop, { passive: false }));
    document.addEventListener('touchmove', e => { if (e.touches.length > 1) stop(e); }, { passive: false });
    targets.forEach(q => { const t = el(q); if (t) t.addEventListener('touchstart', stop, { passive: false }); });
    let lastEnd = 0;
    document.addEventListener('touchend', e => { const now = performance.now(); if (now - lastEnd < 350) stop(e); lastEnd = now; }, { passive: false });
  }

  // ---------- Game controller ----------
  // A Switch, Xbox or PlayStation controller (anything the browser reads as a
  // standard gamepad). Decided 20 Nov: it presses the keys the game already
  // knows, so a game only says which key each button is; nothing in the game's
  // own controls changes. Buttons are named by where they sit, Xbox style:
  // a bottom, b right, x left, y top (on a Switch controller the bottom button
  // is printed B). The cross pad is the arrow keys.
  //
  //   RDG.pad({ a: ' ', b: 'b', start: 'Enter', stick });
  //
  //   a, b, x, y, l, r, zl, zr, select, start: the key each button presses
  //   stick:    the game's RDG.stick; the left thumbstick steers it smoothly.
  //             Without one, the thumbstick presses the arrow keys too.
  //   deadzone: how far the thumbstick moves before it counts
  //   look:     look(x, y) is called each frame with the right thumbstick
  //   menu:     says when a card or menu is open; by default, when a .card or
  //             dialog shows
  //
  // On a card or menu, the cross pad moves between its buttons and A presses
  // the one picked, unless the game does that itself.
  //
  // The controls standard (#68, 18 Dec): every game the same, A gentle, B
  // forceful, X the one special, Start the Menu, Select How to play.
  //
  //   RDG.pad({ standard: true, stick });   // then only a game's exceptions
  //
  // With `standard`, a is Space, b is x, x is c, select is h and start is
  // 'menu', and the letters are the ones printed on the controller. The names
  // above go by where a button sits, Xbox style, and every game gave its main
  // action to the bottom one; on a Nintendo controller the bottom button is
  // printed B and the right one A, so "A is gentle" was only true on an Xbox.
  // The browser gives the controller's name, and Nintendo's (maker 057e) has
  // a and b, and x and y, the other way round. While a card is up, B is
  // Escape: back.
  //   'menu' as a button's value presses the Menu button (shared/menu.js), or
  //   closes the Menu card if it's up. A value can be a function that gives
  //   the key (or 'menu') for now: start: () => onTitle ? 'Enter' : 'menu'.
  // Without `standard` nothing here changes for a game.
  const BUTTON = { a: 0, b: 1, x: 2, y: 3, l: 4, r: 5, zl: 6, zr: 7, select: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };
  const NINTENDO = { ...BUTTON, a: 1, b: 0, x: 3, y: 2 };
  const STANDARD = { a: ' ', b: 'x', x: 'c', select: 'h', start: 'menu' };
  const FOCUSABLE = 'button:not([disabled]), a[href], input, select, [tabindex]:not([tabindex="-1"])';
  function pad(opt = {}) {
    const shown = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
    const o = {
      a: ' ', start: 'Enter', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', stick: null, deadzone: .25,
      menu: () => [...document.querySelectorAll('.card, dialog[open], [role="dialog"]')].some(shown),
      ...(opt.standard ? STANDARD : {}),
      ...opt,
    };
    const held = {};      // key -> true while a button or the thumbstick holds it
    let steering = false;  // the thumbstick is moving the game's stick
    function moveFocus(step) {
      const at = document.activeElement;
      const box = (at && at !== document.body && at.closest('.card, dialog, [role="dialog"]')) ||
        [...document.querySelectorAll('.card, dialog, [role="dialog"]')].filter(shown).pop() || document.body;
      const list = [...box.querySelectorAll(FOCUSABLE)].filter(shown);
      if (!list.length) return;
      const i = list.indexOf(at);
      list[i < 0 ? 0 : (i + step + list.length) % list.length].focus();
    }
    function send(type, key) {
      const before = document.activeElement;
      const e = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
      (before || document.body).dispatchEvent(e);
      if (type !== 'keydown') return;
      // What a real key would have done, if the game didn't use it. On a card
      // the controller has no Tab key, so it also steps in when the game took
      // the key but did nothing with the buttons (Math Force's start card uses
      // the arrows for walking, even under the card; found 20 Nov).
      const at = document.activeElement;
      const free = !e.defaultPrevented || (o.menu() && at === before);
      if (!free) return;
      if (key === ' ' || key === 'Enter') {
        if (at && at.matches('button, a[href]')) at.click();
        else if (o.menu()) moveFocus(1);   // nothing picked yet (Rodeo's events): pick the first
      }
      if (key === 'ArrowDown' || key === 'ArrowRight') moveFocus(1);
      if (key === 'ArrowUp' || key === 'ArrowLeft') moveFocus(-1);
    }
    function hold(key, down) {
      if (!key || !!held[key] === down) return;
      held[key] = down;
      send(down ? 'keydown' : 'keyup', key);
    }
    // Start on the standard: the Menu card, opened and closed by the same
    // button. menu.js closes its card on an Escape that isn't a real key.
    function toggleMenu() {
      const dlg = document.getElementById('menuDlg'), btn = document.getElementById('menuBtn');
      if (dlg && dlg.open) (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      else if (btn) btn.click();
    }
    let menuDown = false;
    function poll() {
      const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected);
      if (gp) {
        const want = {};
        const where = o.standard && /057e|nintendo|pro controller|joy-con/i.test(gp.id || '') ? NINTENDO : BUTTON;
        let menuNow = false;
        for (const [name, i] of Object.entries(where)) {
          const b = gp.buttons[i];
          if (!(o[name] && b && (b.pressed || b.value > .5))) continue;
          // a value may be a function, for a button that means different
          // things at different times (Start on a PRESS START screen starts
          // the game; in play it's the Menu)
          const v = typeof o[name] === 'function' ? o[name]() : o[name];
          if (!v) continue;
          if (v === 'menu') menuNow = true;
          else want[o.standard && name === 'b' && o.menu() ? 'Escape' : v] = true;
        }
        if (menuNow && !menuDown) toggleMenu();
        menuDown = menuNow;
        const lx = gp.axes[0] || 0, ly = gp.axes[1] || 0, far = Math.hypot(lx, ly) > o.deadzone;
        // look: the right thumbstick, for a game that looks around with it
        // (Frost Runes' 3D tangle, 9 Dec). Without the option nothing changes.
        if (o.look) { const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0, on = Math.hypot(rx, ry) > o.deadzone; o.look(on ? rx : 0, on ? ry : 0); }
        const s = o.stick;
        if (s && s.id == null) {           // a thumb on the touch stick wins
          if (far) { const l = Math.max(1, Math.hypot(lx, ly)); s.x = lx / l; s.y = ly / l; s.on = true; steering = true; }
          else if (steering) { s.x = s.y = 0; s.on = false; steering = false; }
        } else if (!s && far) {
          if (lx < -.5) want[o.left] = true;
          if (lx > .5) want[o.right] = true;
          if (ly < -.5) want[o.up] = true;
          if (ly > .5) want[o.down] = true;
        }
        for (const k of new Set([...Object.keys(held), ...Object.keys(want)])) hold(k, !!want[k]);
      }
      requestAnimationFrame(poll);
    }
    let started = false;
    const start = () => { if (!started) { started = true; requestAnimationFrame(poll); } };
    addEventListener('gamepadconnected', start);
    if ([...(navigator.getGamepads ? navigator.getGamepads() : [])].some(g => g)) start();
    // a controller unplugged mid-press lets go of everything
    addEventListener('gamepaddisconnected', () => { Object.keys(held).forEach(k => hold(k, false)); if (o.look) o.look(0, 0); if (o.stick && steering) { o.stick.x = o.stick.y = 0; o.stick.on = false; steering = false; } });
  }

  // ---------- Touch buttons ----------
  // The round buttons of the controls standard (#68, 18 Dec), where a
  // Nintendo controller has them: A on the right, B below it, X above it. A
  // is the gentle button, B the forceful one, X the one special; a game gives
  // each its word, and a button with no word isn't there.
  // They press the same keys the keyboard does (A is Space, B is x, X is c),
  // and a held button holds its key, so a game reads its actions in one
  // place. Before this each game wired its own buttons to its own functions,
  // eleven names for them across thirteen games.
  //   const btns = RDG.buttons({ a: 'Take', b: 'Bark', x: 'Stay' });
  //   btns.label('a', 'Read');   btns.label('x', '');   btns.el.hidden = true;
  //   keys: other keys for a, b, x;  host: an element to put them in
  // Their look and places are in base.css (.rdg-btns); a game sets --btn-a,
  // --btn-b and --btn-x only if its colours need it. They hide under a card.
  function buttons(opt = {}) {
    const keys = { a: ' ', b: 'x', x: 'c', ...(opt.keys || {}) };
    const host = opt.host ? el(opt.host) : document.body.appendChild(document.createElement('div'));
    host.classList.add('rdg-btns', 'under-card');
    const made = {};
    // Sent from the body, not from whatever has the focus: a game skips Space
    // on a focused button (that press is the button's), and a tap on ? before
    // a tap on Use left ? focused (found moving Feed the Fart, 19 Dec).
    const send = (type, k) => document.body.dispatchEvent(new KeyboardEvent(type, { key: keys[k], bubbles: true, cancelable: true }));
    for (const k of ['x', 'b', 'a']) {
      const b = made[k] = document.createElement('button');
      b.type = 'button'; b.className = 'rdg-btn rdg-' + k; b.dataset.btn = k;
      let down = false;
      const up = () => { if (!down) return; down = false; b.classList.remove('down'); send('keyup', k); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (down) return; down = true; b.classList.add('down'); send('keydown', k); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, up));
      // pressed with a keyboard or a switch, not a finger: one press and release
      b.addEventListener('click', e => { if (e.detail === 0) { send('keydown', k); send('keyup', k); } });
      host.append(b);
    }
    // the word is the button's name; a game may also set its text itself
    const label = (k, word) => { const b = made[k]; b.hidden = !word; b.textContent = word || ''; };
    for (const k of ['a', 'b', 'x']) label(k, opt[k] || '');
    return { label, el: host };
  }

  // ---------- Pixel sprites ----------
  // Moved here 22 Nov from Bread the Corgi, when The Mighty Pepper was the
  // second game to need it. A sprite is written out as rows of letters, one
  // letter a pixel, '.' see-through, and `colors` says which colour each
  // letter is. It gets a 1-pixel outline round its edge, the 8-bit look
  // (Bread, 28 Oct: smooth shapes still looked fuzzy). Returns a small canvas,
  // kept, so drawing the same sprite again costs nothing. The cache goes by
  // the rows and colours objects themselves, so build them once, not per frame.
  //   flip: mirrored left to right; outline: false for none; line: its colour
  const sprites = new WeakMap(), colorIds = new WeakMap();
  let nextColorId = 1;
  function sprite(rows, colors, opt = {}) {
    const o = { flip: false, outline: true, line: '#2a1a10', ...opt };
    if (!colorIds.has(colors)) colorIds.set(colors, nextColorId++);
    const key = colorIds.get(colors) + '|' + o.flip + o.outline + o.line;
    let byKey = sprites.get(rows);
    if (!byKey) sprites.set(rows, byKey = new Map());
    if (byKey.has(key)) return byKey.get(key);
    const m = o.outline ? 1 : 0;
    const w = Math.max(...rows.map(r => r.length)) + 2 * m, h = rows.length + 2 * m;
    const at = (x, y) => (rows[y - m] || '')[x - m] || '.';
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let col = null; const ch = at(x, y);
      if (ch !== '.') col = colors[ch];
      else if (o.outline && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) !== '.')) col = o.line;
      if (col) { g.fillStyle = col; g.fillRect(o.flip ? w - 1 - x : x, y, 1, 1); }
    }
    byKey.set(key, c);
    return c;
  }

  // ---------- Painted tiles ----------
  // tile(key, w, h, fn) paints a ground tile once and keeps it (Bread's 16-bit
  // backgrounds, 15 Nov). fn(set, fill, rand) draws it: set(x, y, colour) is a
  // pixel, fill(x, y, w, h, colour) a block, and rand() is seeded by the key,
  // so the same tile always comes out the same.
  const tiles = new Map();
  function tile(key, w, h, fn) {
    if (tiles.has(key)) return tiles.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const set = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const fill = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
    let n = [...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7) >>> 0 || 1;
    fn(set, fill, () => (n = n * 16807 % 2147483647) / 2147483647);
    tiles.set(key, c);
    return c;
  }

  // ---------- Pixel font ----------
  // A 3 x 5 pixel font for anything stamped, printed or painted in a scene.
  // Moved here 26 Nov from Barn Secrets, when The Flip Shop was the second game
  // to need it (its price tags and signs). text(g, s, x, y, colour, k) draws s
  // on the 2d context g, k pixels to a font pixel; textWidth(s, k) is how wide.
  const FONT = {};
  ('0:111101101101111 1:010110010010111 2:111001111100111 3:111001011001111 4:101101111001001 5:111100111001111 6:111100111101111 7:111001010010010 8:111101111101111 9:111101111001111 ' +
    'A:010101111101101 B:110101110101110 C:011100100100011 D:110101101101110 E:111100110100111 F:111100110100100 G:011100101101011 H:101101111101101 I:111010010010111 J:001001001101010 ' +
    'K:101101110101101 L:100100100100111 M:101111111101101 N:110101101101101 O:010101101101010 P:110101110100100 Q:010101101110011 R:110101110101101 S:011100010001110 T:111010010010010 ' +
    'U:101101101101111 V:101101101101010 W:101101111111101 X:101101010101101 Y:101101010010010 Z:111001010100111 $:011100010001110 .:000000000000010 ¢:010111100111010 -:000000111000000 ' +
    '+:000010111010000 =:000111000111000 *:000101010101000 !:010010010000010 ?:110001010000010 /:001001010100100 ,:000000000010100 \':010010000000000 ::000010000010000 %:101001010100101')
    .split(' ').forEach(p => { FONT[p[0]] = p.slice(2); });
  function text(g, s, x, y, c, k = 1) {
    let cx = Math.round(x); y = Math.round(y);
    g.fillStyle = c;
    for (const ch of String(s).toUpperCase()) {
      const gl = FONT[ch];
      if (gl) for (let i = 0; i < 15; i++) if (gl[i] === '1') g.fillRect(cx + (i % 3) * k, y + ((i / 3) | 0) * k, k, k);
      if (ch === '$') { g.fillRect(cx + k, y - k, k, k); g.fillRect(cx + k, y + 5 * k, k, k); }   // the stem, so it isn't an S
      cx += 4 * k;
    }
  }
  const textWidth = (s, k = 1) => String(s).length * 4 * k - k;

  // ---------- The studio database ----------
  // Decided 22 Nov: every game uses the one shared Supabase project
  // (RubberDuckGames; tables in db/). The publishable key is public by
  // design: browsers can only call the functions the database allows.
  // rpc(fn, args) calls one. Every request gives up after 8 seconds: found
  // in Conquest (10 Nov), where a phone that slept mid-request never got an
  // answer and stopped checking for turns.
  const DB_URL = 'https://hybjirpyeyomedhluvvl.supabase.co';
  const DB_KEY = 'sb_publishable_3n3_7kk6BSLnDQ1_FLdOHA_xyXEJm8P';
  async function rpc(fn, body = {}) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(`${DB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', signal: ctl.signal, headers: { apikey: DB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).finally(() => clearTimeout(tm));
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(j?.message || 'net');
    return j;
  }

  // Counts one open of this game for today (db/0002_plays.sql): the game's
  // folder name, the day and a number. Every game
  // that loads the kit is counted by itself, once per page load, and only on
  // rubberduckgames.com, so previews and a file opened from the disk aren't.
  function played(game = location.pathname.split('/').filter(Boolean)[0]) {
    if (played.done || !game || location.hostname !== 'rubberduckgames.com') return;
    played.done = true;
    rpc('play_add', { p_game: game }).catch(() => { });
  }
  played();

  // ---------- The picture book ----------
  // How to play, as pages of little moving scenes drawn with the game's own
  // sprites, one short line each. Decided 6 Dec (Randi): every game, now and
  // later, explains itself this way, not with a list of rules; testers skip
  // walls of text. Conquest, Ant Farm and The Flip Shop each built their own
  // first; this is the same card made once.
  //   const book = RDG.book({ w: 160, h: 96, pages: [
  //     { title: 'Feeding', text: 'Tap the food it eats.', loop: 4, draw(g, k, now) { ... } } ] });
  //   openCard('<div id="book"></div>'); book.show($('#book'), 0);
  // It fills an element the game gives it, inside the game's own card, so it
  // looks like the rest of the game: a heading, "Page 2 of 6 · Feeding", the
  // picture, the line, dots, then Close, Back and Next (Done on the last).
  // The game's .btn and .btn.go styles are used. draw(g, k, now) paints the
  // page on a w x h canvas, k being seconds into the page's loop. The left and
  // right arrows (a controller's cross pad, through RDG.pad) turn pages.
  // With reduced motion the scenes play at a third of the speed.
  //   labels: the words, from the game's own strings
  //   onClose(): Close, Done or Escape
  //   scale: the canvas is w x h times this; draw() still works in w x h
  // Since 23 Dec (Randi: "i want all games how-to's to be more like the armor
  // lab how to"), a page shows how to do it, not only what happens: a small
  // copy of the real screen and a hand that taps, holds and drags the real
  // buttons. The standard is shared/DESIGN-howto.md. A page gives `way`, the
  // hand's path, and the kit draws the hand over the scene:
  //   way: [[seconds, x, y, down], ...] in order; it glides from one to the
  //        next and presses (a ring) while down is set
  //        (x, y) is the fingertip, in the page's own units; the hand hangs
  //        down and right of it. A tap is two entries at one spot, a hold is
  //        down on both ends, a drag is down while x, y change. End where it
  //        began, or the hand jumps when the loop starts again.
  // draw(g, k, now, h) gets h = { x, y, down, since }, where the hand is, so a
  // scene lights the button under it from the hand, not from its own copy of
  // the times (in Armor Lab's, changing a way meant changing both).
  // RDG.book.at(way, k) works the same out anywhere; RDG.book.hand(g, way, k) draws it;
  // RDG.book.pad(g, o) draws the stick and the round A, B and X buttons the
  // way RDG.buttons shows them, for games that are steered.
  function book(opt = {}) {
    const o = { w: 160, h: 96, scale: 1, pages: [], onClose: () => {}, ...opt };
    const L = { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close', ...(opt.labels || {}) };
    const slow = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 / 3 : 1;
    let at = 0, t0 = 0, host = null, can = null, raf = 0;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function paint(now) {
      if (!can || !can.isConnected) { raf = 0; return; }
      raf = requestAnimationFrame(paint);
      const pg = o.pages[at], g = can.getContext('2d'), k = ((now - t0) / 1000 * slow) % (pg.loop || 4);
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, can.width, can.height);
      g.save(); g.scale(o.scale, o.scale);
      try { pg.draw(g, k, now, pg.way ? handAt(pg.way, k) : null); if (pg.way) hand(g, pg.way, k); } catch (e) { console.error(e); }
      g.restore();
    }
    function show(el, i = 0) {
      host = el || host; at = Math.max(0, Math.min(o.pages.length - 1, i)); t0 = performance.now();
      const pg = o.pages[at], last = at === o.pages.length - 1;
      const b = (act, label, go) => `<button class="btn${go ? ' go' : ''}" type="button" data-book="${act}">${esc(label)}</button>`;
      host.classList.add('book');
      host.innerHTML = `<h2 id="cardTitle">${esc(L.title)}</h2>
        <p class="book-step">${esc(L.page.replace('{n}', at + 1).replace('{of}', o.pages.length))} · ${esc(pg.title)}</p>
        <canvas class="book-pic" width="${o.w * o.scale}" height="${o.h * o.scale}" aria-hidden="true"></canvas>
        <p class="book-text">${esc(pg.text)}</p>
        <div class="book-dots" aria-hidden="true">${o.pages.map((_, j) => `<i class="${j === at ? 'on' : ''}"></i>`).join('')}</div>
        <div class="row">${b('close', L.close)}${at ? b('back', L.back) : ''}${b('next', last ? L.done : L.next, true)}</div>`;
      can = host.querySelector('canvas');
      if (!raf) raf = requestAnimationFrame(paint);
      host.querySelector('[data-book="next"]').focus();
      if (!host.bookWired) {
        host.bookWired = true;
        host.addEventListener('click', e => {
          const a = e.target.closest('[data-book]')?.dataset.book; if (!a) return;
          e.stopPropagation();
          if (a === 'close' || (a === 'next' && at === o.pages.length - 1)) { can = null; o.onClose(); }
          else show(null, at + (a === 'next' ? 1 : -1));
        });
        host.addEventListener('keydown', e => {
          if (e.key === 'ArrowRight' && at < o.pages.length - 1) { e.preventDefault(); show(null, at + 1); }
          else if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); show(null, at - 1); }
          else if (e.key === 'Escape') { e.preventDefault(); can = null; o.onClose(); }
        });
      }
    }
    return { show, get page() { return at; }, get count() { return o.pages.length; } };
  }
  // The hand, moved here from Armor Lab's book.js (23 Dec), where it was
  // drawn first. Sized for a page of about 200 x 120; it is about 30 tall.
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  function handAt(way, k) {
    let a = way[0], b = way[0];
    for (const w of way) { if (w[0] <= k) a = w; b = w; if (w[0] > k) break; }
    if (b[0] <= k) b = a;
    const q = b === a ? 1 : ease((k - a[0]) / (b[0] - a[0]));
    return { x: a[1] + (b[1] - a[1]) * q, y: a[2] + (b[2] - a[2]) * q, down: !!a[3], since: k - a[0] };
  }
  function hand(g, way, k) {
    const { x, y, down, since } = handAt(way, k);
    if (down) { const r = 5 + (since * 14) % 7; g.strokeStyle = `rgba(255,255,255,${1 - (r - 5) / 8})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    g.save(); g.translate(x, y + (down ? 0 : 3)); g.rotate(-.35); g.fillStyle = '#e8c9a8'; g.strokeStyle = '#3d2a1c'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-3, 2); g.arc(0, 2, 3, Math.PI, 0); g.lineTo(3, 11); g.lineTo(11, 13); g.quadraticCurveTo(14, 14, 13, 18); g.lineTo(11, 27); g.lineTo(-1, 27); g.quadraticCurveTo(-8, 20, -9, 15); g.quadraticCurveTo(-8, 12, -3, 16); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); for (const n of [6.3, 9.6]) { g.moveTo(n, 13); g.lineTo(n - .6, 18); } g.stroke(); g.restore();
    return down;
  }
  // The touch controls, small, as RDG.buttons and the stick lay them out on a
  // phone: the stick bottom left, A right, B below, X above (base.css .rdg-a,
  // .rdg-b, .rdg-x, read here as the box's 10.5 units). Colours come from the
  // game's --btn-a, --btn-b and --btn-x like the real ones.
  //   stick: [x, y] its middle; push: [dx, dy] from -1 to 1, where the knob is
  //   btns: [x, y] the top left of the buttons' box; size: the box (default 60; at 44 "Bark" no longer fit its button)
  //   a, b, x: the words on them (a button with no word isn't drawn)
  //   press: 'a', 'b' or 'x', drawn pushed in
  function pad(g, p = {}) {
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    if (p.stick) {
      const [sx, sy] = p.stick, [dx, dy] = p.push || [0, 0], r = (p.size || 60) * .3;
      g.fillStyle = 'rgba(255,255,255,.18)'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#e8eef2'; g.beginPath(); g.arc(sx + dx * r * .55, sy + dy * r * .55, r * .48, 0, 7); g.fill();
    }
    if (!p.btns) return;
    const [bx, by] = p.btns, u = (p.size || 60) / 10.5;
    const spots = { a: [8, 5.5, 2.5, '--btn-a', '#2f7d4f'], b: [4.05, 8.25, 2.25, '--btn-b', '#b3402e'], x: [4.55, 1.75, 1.75, '--btn-x', '#3b5fa8'] };
    for (const k of ['x', 'b', 'a']) {
      const word = p[k]; if (!word) continue;
      const [cx, cy, r, v, def] = spots[k], on = p.press === k, X = bx + cx * u, Y = by + cy * u + (on ? u * .2 : 0);
      if (!on) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(X, Y + u * .3, r * u, 0, 7); g.fill(); }
      g.fillStyle = css(v) || def; g.beginPath(); g.arc(X, Y, r * u, 0, 7); g.fill();
      g.strokeStyle = on ? '#fff' : 'rgba(0,0,0,.45)'; g.lineWidth = on ? 2 : 1.2; g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${Math.max(5, u * .85)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, X, Y + .5);
    }
  }
  book.at = handAt; book.hand = hand; book.pad = pad;

  // Menu's How to play (shared/menu.js) opens the book itself when a game
  // gives it the way: RDG.howto(() => openBook('help')). Before, it pressed
  // the game's ? and the player still had to find How to play in the list.
  let howtoFn = null;
  const howto = fn => { if (fn) howtoFn = fn; return howtoFn; };

  // ---------- The title screen ----------
  // Every game opens here (decided 23 Dec, Randi: "instead of landing in the
  // game with a pick a plyer, they land on game title screen with more info
  // and the how to play books"). The home page's cards went down to a
  // picture and a name, so the lines that said what a game is moved here.
  //   RDG.title(card, { name, text, list, art, onPlay, onHowto, labels })
  //   card:    the game's RDG.card
  //   name:    the game's name; text: one or two lines on what you do
  //   list:    places or modes, optional (Treasure Trail's four places)
  //   art:     a picture's address, the game's card.png by default (its home
  //            card picture), or false for none
  //   onPlay:  Play, which goes on to Pick a file
  //   onHowto: How to play, the picture book; no button if there's no book
  //   labels:  { play, howto, home } in the game's own words
  // ← All games sits on the left and Play on the right, the go button,
  // focused. The card can't be closed by Escape: it's the way in.
  function title(cardKit, opt = {}) {
    const L = { play: 'Play', howto: 'How to play', home: '← All games', ...(opt.labels || {}) };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const art = opt.art === false ? '' : `<img class="rdg-title-art" src="${esc(opt.art || 'card.png')}" alt="">`;
    const list = opt.list && opt.list.length ? `<ul class="rdg-title-list">${opt.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    cardKit.open(`<div class="rdg-title"><h2 id="cardTitle">${esc(opt.name || document.title.split(' · ')[0])}</h2>${art}<p class="rdg-title-text">${esc(opt.text || '')}</p>${list}
      <div class="row"><a class="btn rdg-title-home" href="../">${esc(L.home)}</a>${opt.onHowto ? `<button class="btn" type="button" data-rdgt="howto">${esc(L.howto)}</button>` : ''}<button class="btn go" type="button" data-rdgt="play">${esc(L.play)}</button></div></div>`, { esc: false, focus: '[data-rdgt="play"]' });
    const box = document.querySelector('.rdg-title');
    box.addEventListener('click', e => {
      const a = e.target.closest('[data-rdgt]')?.dataset.rdgt; if (!a) return;
      e.stopPropagation();
      if (a === 'play') opt.onPlay && opt.onPlay(); else opt.onHowto && opt.onHowto();
    });
  }

  // ---------- Cards ----------
  // One card for every game (#68, 18 Dec). A review of all 18 games found 17
  // home-made card systems that disagreed on Escape (it worked in 4), on a
  // controller's B, on where focus goes and on what sits on top: on a phone a
  // card's button could end up under the game's action button. The games
  // already shared the markup (#cover holding #card) and the call, so this
  // takes over that markup and each game keeps its own cards and its own
  // button handling.
  // It is not a <dialog>. A modal one switches off everything outside it, and
  // a card is up from the first second (the title card with Pick a file), so
  // All games, Menu, the file pill and sound would all stop working there.
  //   const card = RDG.card({ onOpen, onClose });
  //   card.open(html, { focus, keep, esc });  card.close();  card.isOpen();
  //   focus: selector of the button to focus (else .btn.go, else the first)
  //   keep:  the same card drawn again after a tap in it: it stays scrolled
  //          where it was and the button tapped keeps the focus
  //   esc:   data-act of the button Escape presses ('close'), or a selector
  //          for it ('[data-mk="back"]'); false for a card that has to be
  //          answered. A controller's B is Escape
  //          through RDG.pad.
  //   onOpen(), onClose(): the game lets go of its stick, or takes focus back
  // A game marks its stick, action buttons and zoom buttons .under-card, and
  // base.css hides them while a card is up. A game whose ? help lies over
  // the play area puts help-open on <html> while it's open, for the same
  // reason (The Mighty Pepper's help opened under the stick and buttons).
  function card(opt = {}) {
    const o = { cover: '#cover', card: '#card', onOpen: () => {}, onClose: () => {}, ...opt };
    const cover = el(o.cover), box = el(o.card), root = document.documentElement;
    let escAct = 'close';
    cover.classList.add('rdg-cover'); box.classList.add('rdg-card');
    const isOpen = () => !cover.hidden;
    const first = sel => [...box.querySelectorAll(sel)].find(b => !b.disabled);
    function open(html, opts = {}) {
      const top = box.scrollTop, was = opts.keep && box.contains(document.activeElement) ? document.activeElement : null;
      // the tapped button is gone once the card is drawn again, so it is found
      // by its data- attributes
      const same = was && Object.keys(was.dataset).length
        ? was.tagName + Object.entries(was.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('') : '';
      box.innerHTML = html; cover.hidden = false; root.classList.add('card-open');
      escAct = opts.esc === undefined ? 'close' : opts.esc;
      box.scrollTop = opts.keep ? top : 0;
      const f = (same && first(same)) || (opts.focus && first(opts.focus)) || first('.btn.go') || first('button, a[href], input, select');
      // Focus without scrolling: the main button is often at the bottom, and
      // scrolling to it cut the top off a long card (Blueprint's client card
      // opened on a phone with its heading out of sight).
      if (f) f.focus({ preventScroll: true });
      o.onOpen();
    }
    function close() {
      if (!isOpen()) return;
      cover.hidden = true; root.classList.remove('card-open');
      o.onClose();
    }
    // Escape belongs to the card while one is up, so the game under it doesn't
    // also put a tool down or hop out of a train. The picture book closes
    // itself and the Menu dialog has its own, so both are left alone.
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !isOpen() || e.defaultPrevented || box.querySelector('.book') || document.querySelector('dialog[open]')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      // a held key repeats: one press closes one card, not the whole stack
      // (Steam Line's stop picker, schedule and train card all went at once)
      if (e.repeat) return;
      const sel = escAct && (/^[\[.#]/.test(escAct) ? escAct : `[data-act="${CSS.escape(escAct)}"]`);
      const b = sel && [...box.querySelectorAll(sel)].find(x => !x.disabled);
      if (b) b.click();
    }, true);
    // Tab can't wander onto the game under the card; the top bar stays in reach.
    document.addEventListener('focusin', e => {
      if (!isOpen() || box.contains(e.target) || e.target.closest?.('.bar, dialog')) return;
      const f = first('.btn.go') || first('button, a[href], input, select');
      if (f) f.focus();
    });
    // escTo(act): a card that changes its own Back button after it opens
    // (The Flip Shop's tag card turns Back into Done) says so here
    return { open, close, isOpen, escTo(act) { escAct = act; } };
  }

  // The Menu card (shared/menu.js) is up. A game's clock stops for it the way
  // it stops for its own cards: its cardOpen is "a card, or the Menu".
  const menuOpen = () => document.documentElement.classList.contains('menu-open');

  // ---------- Zoom ----------
  // Decided 12 Dec (Randi): games are full screen, with zoom. Zoo Doom and
  // Blueprint each wrote their own; this is the same controls made once, for
  // the tile-world games that came next. The game keeps its own zoom number
  // and what it means (more tiles on screen, a bigger picture); the kit only
  // wires the ways in: the + and − buttons, the + and - keys, a two-finger
  // pinch on `on`, and the mouse wheel with Ctrl (how a trackpad pinch
  // arrives). Zooming never happens while a card is up.
  //   get(), set(z, x, y): the game's zoom, and setting it (x, y: the point
  //                        on the screen to keep still, if the game can)
  //   steps:   the stops the buttons and keys go to
  //   active(): asked first; false on a title card, say
  //   buttons: [in, out], disabled at the ends
  //   onPinch(): a second finger came down, so the game drops what the
  //              first finger was doing (walking toward it, drawing)
  // Returns { step(dir), update() }; update() after the game changes zoom itself.
  function zoom(opt = {}) {
    const o = { steps: [.5, .75, 1, 1.5, 2, 3], active: () => true, onPinch: () => {}, buttons: [], on: null,
      card: () => [...document.querySelectorAll('.cover, .card')].some(e => e.offsetParent !== null && !e.hidden), ...opt };
    const min = o.steps[0], max = o.steps[o.steps.length - 1];
    const ok = () => o.active() && !o.card();
    const [bin, bout] = o.buttons.map(el);
    const update = () => { const z = o.get(); if (bin) bin.disabled = z >= max - .001; if (bout) bout.disabled = z <= min + .001; };
    const to = (z, x, y) => { z = Math.max(min, Math.min(max, z)); if (Math.abs(z - o.get()) < .001) return; o.set(z, x, y); update(); };
    function step(dir) {
      if (!ok()) return;
      const z = o.get();
      to(dir > 0 ? (o.steps.find(v => v > z + .01) ?? max) : ([...o.steps].reverse().find(v => v < z - .01) ?? min));
    }
    if (bin) bin.addEventListener('click', () => step(1));
    if (bout) bout.addEventListener('click', () => step(-1));
    addEventListener('keydown', e => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.key === '+' || e.key === '=') { step(1); e.preventDefault(); }
      else if (e.key === '-' || e.key === '_') { step(-1); e.preventDefault(); }
    });
    const on = el(o.on);
    if (on) {
      on.addEventListener('wheel', e => { if (!e.ctrlKey || !ok()) return; e.preventDefault(); to(o.get() * Math.exp(-e.deltaY * .01), e.clientX, e.clientY); }, { passive: false });
      const fingers = new Map(); let p = null;
      const gap = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
      on.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch') return;
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size === 2 && ok()) { o.onPinch(); const g = gap(); p = { d0: g.d, z0: o.get() }; }
      });
      on.addEventListener('pointermove', e => {
        if (!fingers.has(e.pointerId)) return;
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (p && fingers.size >= 2) { const g = gap(); to(p.z0 * g.d / p.d0, g.x, g.y); }
      });
      const up = e => { fingers.delete(e.pointerId); if (fingers.size < 2) p = null; };
      ['pointerup', 'pointercancel'].forEach(ev => on.addEventListener(ev, up));
    }
    update();
    return { step, update, pinching: () => !!p };
  }

  return { sound, stick, noZoom, pad, buttons, sprite, tile, text, textWidth, rpc, played, book, howto, title, card, menuOpen, zoom };
})();
