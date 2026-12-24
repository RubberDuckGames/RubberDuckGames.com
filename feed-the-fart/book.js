// Feed the Fart: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). Until then the game had no book:
// each place's ? help was a paragraph naming keys, and the title screen had
// no How to play. Seven places with different buttons in each, so the book
// goes in the order a player meets them: the start scene, dinner, then a page
// or three per place showing that place's own buttons.
//
// Each scene is a small copy of the place, drawn in the game's own colours
// with its own sprites: the food (SPRITES), the dinner faces (SCENE_SPRITES),
// the start scene's pictures and his front-on figure (made in start.js and
// kept in the kit's sprite cache), and the house kit's top-down him, family,
// pets and gas. The levels' own draw() functions paint the shared play canvas
// from state private to each level, so they can't be borrowed for a page the
// way Tugboat's book borrows its harbor; the rooms here are drawn again,
// simplified. The dinner table is an SVG in the game; a canvas copy stands in.
//
// The top-down places are drawn at 1.5 times (a game pixel is 3 screen
// pixels): about 133 x 80 game pixels. The stick covers the bottom left and
// the round buttons the bottom right, so the action stays in the top half.
// The house's buttons are the kit's: Use is A (gentle), Fart is B (forceful).
//
// Every text key here starts with book: the levels all Object.assign one
// shared T, and a reused key silently replaces another level's (26 Nov).
Object.assign(T, {
  bookLabels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
  bookOpen: 'How to play',
  bookMmm: 'Mmm!', bookEw: 'Ewww!', bookGot: 'Got it!', bookAhh: 'Ahh!', bookTrapped: 'Trapped!', bookShh: 'Shhh!', bookUgh: 'Ugh!',
  bookNobody: 'Nobody noticed.', bookDing: 'Ding!', bookYum: 'Ooh!', bookBlorp: 'BLORP!', bookDone: 'Done!', bookAlert: 'Shart alert!',
  bookFartBar: 'Fart bar', bookMeter: 'Fart meter', bookHaha: 'HA HA!',
  bookPages: {
    places: { title: 'Pick a place', text: 'Tap a picture to go there.' },
    poke: { title: 'Poke him', text: 'Tap him. He farts.' },
    feed: { title: 'Feed him', text: 'Tap a food. The fart meter fills.' },
    pull: { title: 'Pull my finger', text: 'Finger out? Tap Pull my finger.' },
    walk: { title: 'The house', text: 'Push the stick. Walk into food to grab it.' },
    fart: { title: 'Fart', text: 'Tap Fart near someone. The gas knocks them out.' },
    door: { title: 'Doors', text: 'Tap Close by a door. The gas stays in.' },
    lock: { title: 'The van', text: 'Tap Lock. Nobody can roll a window down.' },
    rest: { title: 'Restroom', text: 'Shart alert! Steer to the restroom at the back.' },
    wed: { title: 'The wedding', text: 'Hold it in. Tap Fart when the strip is yellow.' },
    talk: { title: 'The movies', text: 'Stand behind a talker. Tap Fart.' },
    shush: { title: 'Shush', text: 'Next to a talker? Tap Shush.' },
    usher: { title: 'The usher', text: 'Wait for the flashlight to pass. Then fart.' },
    heat: { title: 'Date night', text: 'Tap Fridge. Then tap Put in at the oven.' },
    serve: { title: 'Serve', text: 'At the ding, tap Take out. Tap Serve at the table.' },
    back: { title: 'Back door', text: 'Open the back door. Fart out of it.' },
    work: { title: 'On the job', text: 'Tap Work fast. Every tap fills the fart bar.' },
    pipe: { title: 'The pipe', text: 'Fart into a pipe. The foreman finds it later.' },
    dock: { title: 'Dock door', text: 'Open the dock door. Fart out of it.' },
  },
});

const FARTBOOK = (() => {
  const K = HOUSE.kit, TS = 16, SC = 1.5, INK = '#2a1a0e', GAS = '#9fc93a';
  const STK = [26, 94], BTN = [138, 58], U = 60 / 10.5;
  const A = [BTN[0] + 8 * U, BTN[1] + 5.5 * U], B = [BTN[0] + 4.05 * U, BTN[1] + 8.25 * U];
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  const clamp = v => Math.max(-1, Math.min(1, v));
  // which round button the hand is pressing, and where it pushes the stick
  const pressed = h => !h || !h.down ? null : Math.hypot(h.x - A[0], h.y - A[1]) < 14 ? 'a' : Math.hypot(h.x - B[0], h.y - B[1]) < 13 ? 'b' : null;
  const pushOf = h => h && h.down && Math.hypot(h.x - STK[0], h.y - STK[1]) < 22 ? [clamp((h.x - STK[0]) / 9), clamp((h.y - STK[1]) / 9)] : [0, 0];
  function pad(g, h, o = {}) { RDG.book.pad(g, { stick: o.stick === false ? null : STK, push: pushOf(h), btns: BTN, a: T.use, b: T.fart, press: pressed(h), ...o }); }
  // hand paths: a tap on a spot, a push on the stick
  const tap = (t, p) => [[t - .02, p[0], p[1]], [t, p[0], p[1], 1], [t + .25, p[0], p[1]]];
  const push = (t0, t1, dx = 10, dy = 0) => [[t0, STK[0], STK[1]], [t0 + .1, STK[0], STK[1], 1], [t0 + .3, STK[0] + dx, STK[1] + dy, 1], [t1, STK[0] + dx, STK[1] + dy, 1], [t1 + .05, STK[0], STK[1]]];

  // ---- pictures from the game ----
  const plain = {};
  function rowsCan(key, rows, pal) {   // SPRITES and SCENE_SPRITES rows, as spriteURL() draws them
    if (plain[key]) return plain[key];
    const w = Math.max(...rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w; c.height = rows.length;
    const x = c.getContext('2d');
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } }));
    return (plain[key] = c);
  }
  const food = id => rowsCan('food-' + id, SPRITES[id], PAL);
  const face = id => rowsCan('face-' + id, SCENE_SPRITES[id].rows, Object.assign({}, SCENE_PAL, SCENE_SPRITES[id].pal));
  // start.js made these for the start scene; the kit's cache hands them back
  const cached = key => K.sprite(key, 1, 1, () => {});
  const him = smug => cached('start-him-' + (smug ? 'himSmug' : 'himNormal'));
  const person = (who, hair, shirt, skin, out, walk) => K.targetSprite({ kind: 'person', who, hair, shirt, skin, out, walk }, performance.now() / 1000);
  const DAD = ['#8a4b22', '#3a6ea5', '#e9b88f'], MOM = ['#c9c9c9', '#7d4fa0', '#f0c9a0'], AUNT = ['#e8c35a', '#c2304a', '#f0c9a0'], BRO = ['#5a3a22', '#2f4f6f', '#e2a978'];
  function wife() {   // date.js's wifeSprite, drawn the same
    return K.sprite('fbook-wife', 12, 18, r => {
      const SKN = '#f0c9a0', HAIR = '#6b3a1e', TOP = '#3a8a8a', JEAN = '#3a4a7a';
      r(3, 13, 2, 4, JEAN); r(7, 13, 2, 4, JEAN); r(2, 17, 3, 1, '#2a1a10'); r(7, 17, 3, 1, '#2a1a10');
      r(2, 7, 8, 7, TOP); r(1, 8, 1, 4, SKN); r(10, 8, 1, 4, SKN);
      r(2, 1, 8, 6, SKN); r(2, 0, 8, 2, HAIR); r(1, 1, 2, 7, HAIR); r(9, 1, 2, 7, HAIR); r(6, 3, 1, 1, INK); r(4, 3, 1, 1, INK); r(4, 5, 3, 1, '#c25a5a');
    });
  }
  function foreman() {   // job.js's foreman: white hard hat, orange vest
    return K.sprite('fbook-foreman', 12, 18, r => {
      const legs = '#3a4a6a', top = '#4a6a8a', vest = '#f07a2a', skin = '#f0c9a0';
      r(3, 13, 2, 4, legs); r(7, 13, 2, 4, legs); r(2, 17, 3, 1, '#2a1a10'); r(7, 17, 3, 1, '#2a1a10');
      r(2, 7, 8, 7, top); r(2, 7, 2, 7, vest); r(8, 7, 2, 7, vest); r(2, 11, 8, 1, '#e8e8e0'); r(1, 8, 1, 4, skin); r(10, 8, 1, 4, skin);
      r(3, 1, 6, 6, skin); r(4, 3, 1, 1, INK); r(7, 3, 1, 1, INK); r(3, 0, 6, 2, '#f4f4f0'); r(2, 2, 8, 1, '#f4f4f0');
    });
  }
  function usher() {   // theater.js's usher
    return K.sprite('fbook-usher', 12, 15, r => {
      r(2, 0, 8, 3, '#8a1f2a'); r(1, 2, 10, 1, '#5a1018'); r(3, 3, 6, 3, '#e9b88f'); r(4, 4, 1, 1, INK); r(7, 4, 1, 1, INK);
      r(2, 6, 8, 6, '#8a1f2a'); r(5, 6, 2, 6, '#f2efe6'); r(6, 8, 1, 1, '#f5d34a'); r(1, 7, 1, 4, '#8a1f2a'); r(10, 7, 1, 4, '#8a1f2a'); r(3, 12, 2, 3, '#1d1d22'); r(7, 12, 2, 3, '#1d1d22');
    });
  }
  function seated(hair, shirt, talking) {   // theater.js: someone seen from behind
    return K.sprite(`fbook-seat-${hair}-${shirt}-${talking ? 1 : 0}`, 12, 12, r => {
      r(1, 7, 10, 5, shirt); r(3, 1, 6, 6, hair); r(4, 0, 4, 1, hair);
      if (talking) { r(9, 3, 1, 2, '#e9b88f'); r(10, 3, 2, 3, '#1d1d22'); }
    });
  }
  // a sprite with its feet at (x, y)
  const stand = (g, s, x, y) => { g.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height + 1)); return Math.round(y - s.height + 1); };
  const topDown = (g, dir, step, x, y) => stand(g, K.himSprite(dir, step, false), x, y);
  const walkStep = (k, on) => on ? [1, 0, 2, 0][Math.floor(k * 7) % 4] : 0;

  // ---- words and puffs ----
  function pop(g, s, x, y, size = 5) {   // the levels' floating score text: yellow on a dark shadow
    g.font = `${size}px "Press Start 2P", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = INK; g.fillText(s, x + .7, y + .7); g.fillStyle = '#ffe066'; g.fillText(s, x, y);
  }
  function bubble(g, s, x, y, size = 6) {   // a speech bubble, its bottom middle at (x, y)
    g.font = `600 ${size}px Lexend, sans-serif`; const w = Math.ceil(g.measureText(s).width) + 6, hgt = size + 5;
    const l = Math.max(1, Math.min(199 - w, Math.round(x - w / 2)));
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1; g.fillRect(l, y - hgt, w, hgt); g.strokeRect(l + .5, y - hgt + .5, w - 1, hgt - 1);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, l + w / 2, y - hgt / 2 + .5);
  }
  function puff(g, x, y, q, color = '#a0784a', r0 = 3, r1 = 14) {   // a fart's cloud growing and fading
    if (q < 0 || q > 1) return;
    g.globalAlpha = .75 * (1 - q * .6); g.fillStyle = color;
    for (const [dx, dy, s] of [[0, 0, 1], [-.7, -.4, .7], [.7, -.5, .75], [.2, -.9, .6]]) { const r = (r0 + (r1 - r0) * ease(q)) * s; g.beginPath(); g.arc(x + dx * r, y + dy * r, r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function gas(g, cells, a) {   // the house's gas: green squares, thicker is more opaque
    g.fillStyle = GAS;
    for (const [i, j, v] of cells) { g.globalAlpha = Math.min(.66, a * (v ?? 1)); g.fillRect(i * TS, j * TS, TS, TS); }
    g.globalAlpha = 1;
  }
  const stink = (g, x, y, k) => { g.fillStyle = '#9ac85a'; for (let n = 0; n < 3; n++) g.fillRect(Math.round(x - 4 + n * 4), Math.round(y - ((Math.floor(k * 6) + n) % 3)), 1, 2); };
  function bar(g, x, y, w, v, label) {   // the fart bar: the meter's green to orange
    if (label) { g.font = '600 5px Lexend, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.fillText(label, x, y - 1.5); }
    g.fillStyle = '#fffaf0'; g.fillRect(x, y, w, 5); g.strokeStyle = '#3a2414'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, 4);
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#7aa83a'); gr.addColorStop(.6, '#e0a526'); gr.addColorStop(1, '#c2410c');
    g.fillStyle = gr; g.fillRect(x + 1, y + 1, Math.round((w - 2) * Math.max(0, Math.min(1, v))), 3);
  }

  // ---- the house's look ----
  function floorTile(g, x, y, f) {
    if (f === '_') { g.fillStyle = '#8a4a4e'; g.fillRect(x, y, TS, TS); g.fillStyle = '#97585b'; for (let a = 0; a < TS; a += 2) for (let b = (a / 2) % 2 * 2; b < TS; b += 4) g.fillRect(x + b, y + a, 1, 1); return; }
    if (f === ',') { g.fillStyle = '#ddd6c8'; g.fillRect(x, y, TS, TS); g.fillStyle = '#b9b0a0'; g.fillRect(x, y, TS, 1); g.fillRect(x, y, 1, TS); return; }
    const hall = f === '='; g.fillStyle = hall ? '#c08a56' : '#b07a48'; g.fillRect(x, y, TS, TS);
    g.fillStyle = hall ? '#a47040' : '#946238'; for (let a = 3; a < TS; a += 4) g.fillRect(x, y + a, TS, 1);
  }
  // rows of the house map's letters: # wall, N window, . = _ , floors
  function rooms(g, rows) {
    const at = (i, j) => (rows[j] || '')[i] || '#';
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      const x = i * TS, y = j * TS;
      if (ch === '#' || ch === 'N') {
        g.fillStyle = '#5a3a24'; g.fillRect(x, y, TS, TS);
        const below = at(i, j + 1), front = below !== '#' && below !== 'N';
        if (front) { g.fillStyle = '#e2c896'; g.fillRect(x, y + 4, TS, 12); g.fillStyle = '#f2dcb0'; g.fillRect(x, y + 4, TS, 1); g.fillStyle = '#7a4a2a'; g.fillRect(x, y + 13, TS, 3); }
        if (ch === 'N') { g.fillStyle = '#f4ece0'; g.fillRect(x + 2, y + 5, 12, 7); g.fillStyle = '#a8d8f0'; g.fillRect(x + 3, y + 6, 10, 5); }
        return;
      }
      floorTile(g, x, y, ch);
    }));
  }
  // a door between rooms side by side: closed it stands in the gap, open it swings flat against the wall
  function door(g, i, j, shut) {
    const x = i * TS, y = j * TS; g.fillStyle = '#7a4522';
    if (shut) { g.fillRect(x + 3, y, 9, TS); g.fillStyle = '#9a6234'; g.fillRect(x + 4, y + 1, 7, TS - 2); g.fillStyle = '#e8c35a'; g.fillRect(x + 7, y + 12, 2, 2); }
    else g.fillRect(x - 10, y, 14, 3);
  }
  const zoomed = (g, fn) => { g.save(); g.scale(SC, SC); fn(); g.restore(); };

  // ---- the start scene ----
  const ITEMS = [['turkey', T.justDinner, 34, 6], ['start-house', T.playHouse, 100, 6], ['start-van', T.outBtn, 166, 6],
    ['start-popcorn', T.movBtn, 34, 44], ['start-invite', T.wedBtn, 166, 44], ['start-candles', T.dateBtn, 34, 82], ['start-toolbox', T.jobBtn, 166, 82]];
  function startScene(g, k, lit, smug) {
    g.fillStyle = '#f6e7cc'; g.fillRect(0, 0, 200, 120);
    g.fillStyle = '#fffaf0'; g.fillRect(4, 2, 192, 116); g.strokeStyle = '#3a2414'; g.lineWidth = 2; g.strokeRect(4, 2, 192, 116);
    for (const [key, name, cx, y] of ITEMS) {
      const on = lit === key, s = key === 'turkey' ? food('turkey') : cached(key), lift = on ? 2 : 0;
      if (on) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(cx - 28, y - 2, 56, 36); g.strokeStyle = '#3a2414'; g.lineWidth = 1; g.strokeRect(cx - 27.5, y - 1.5, 55, 35); }
      g.drawImage(s, Math.round(cx - s.width * .75), y - lift, Math.round(s.width * 1.5), Math.round(s.height * 1.5));
      g.font = '4px "Press Start 2P", monospace'; g.fillStyle = '#3a2414'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, cx, y + 29);
    }
    const f = him(smug); g.drawImage(f, 100 - Math.round(f.width * .8), 40, Math.round(f.width * 1.6), Math.round(f.height * 1.6));
  }
  // the van on the road, for where the van picture takes you
  function vanScene(g, k, o = {}) {
    const road = 82;
    g.fillStyle = '#9fd0f0'; g.fillRect(0, 0, 200, road);
    g.fillStyle = '#7fb06a'; for (let x = 0; x < 200; x += 2) { const hh = 10 + 6 * Math.sin((x + k * 10) / 23); g.fillRect(x, road - 22 - Math.round(hh), 2, Math.round(hh) + 22); }
    g.fillStyle = '#5a8a3a'; g.fillRect(0, road - 3, 200, 3); g.fillStyle = '#4a4a52'; g.fillRect(0, road, 200, 38);
    g.fillStyle = '#f5d34a'; for (let x = -((k * 60) % 32); x < 200; x += 32) g.fillRect(Math.round(x), road + 26, 16, 3);
    const vx = o.x ?? 20, vy = 34 + (Math.floor(k * 8) % 2), vw = 116;
    g.fillStyle = INK; g.fillRect(vx - 1, vy + 3, vw + 2, 41); g.fillRect(vx + 7, vy - 1, 92, 6);
    g.fillStyle = '#3a6ea5'; g.fillRect(vx, vy + 4, vw, 39); g.fillRect(vx + 8, vy, 90, 6);
    g.fillStyle = '#2f5a88'; g.fillRect(vx, vy + 32, vw, 11); g.fillStyle = '#f5d34a'; g.fillRect(vx + vw - 4, vy + 26, 4, 4); g.fillStyle = '#c2304a'; g.fillRect(vx, vy + 24, 3, 5);
    [[4, 36], [42, 34], [78, 28]].forEach(([wx, ww], n) => {
      const x = vx + wx, y = vy + 6, hh = 20, open = o.open && o.open(n);
      g.fillStyle = '#1d2a3a'; g.fillRect(x, y, ww, hh);
      g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip();
      if (n === 2) g.drawImage(K.himSprite('right', 0, false), x + 3, y + 3);
      if (n === 0) g.drawImage(person('mom', ...MOM, o.momOut), x + 8, y + 3);
      if (n === 1) { g.drawImage(person('kidA', '#e8c35a', '#e8742a', '#f0c9a0', o.momOut), x + 3, y + 7); g.drawImage(person('kidB', '#3a2414', '#7d4fa0', '#c68a5e', o.momOut), x + 17, y + 7); }
      if (o.gas) { g.globalAlpha = Math.min(.6, o.gas); g.fillStyle = GAS; g.fillRect(x, y, ww, hh); g.globalAlpha = 1; }
      const glass = open ? 3 : hh; g.globalAlpha = .28; g.fillStyle = '#cfeaf8'; g.fillRect(x, y + hh - glass, ww, glass); g.globalAlpha = 1;
      if (!open) { g.fillStyle = '#e8f6fc'; g.fillRect(x + 2, y + 2, 2, 6); g.fillRect(x + 5, y + 2, 1, 3); }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x - .5, y - .5, ww + 1, hh + 1);
      if (open && o.gas) { g.globalAlpha = .55; g.fillStyle = GAS; const f = Math.floor(k * 6) % 3; g.fillRect(x + ww / 2 - 2 + f, y - 4 - f * 2, 4, 3); g.fillRect(x + ww / 2 + 3 - f, y - 9 - f, 3, 3); g.globalAlpha = 1; }
    });
    if (o.locked) { g.fillStyle = '#c2304a'; g.fillRect(vx + 84, vy + 28, 4, 3); }
    for (const wx of [20, 92]) { const x = vx + wx, y = vy + 38; g.fillStyle = INK; g.fillRect(x - 8, y - 6, 16, 14); g.fillStyle = '#1d1d22'; g.fillRect(x - 7, y - 5, 14, 12); g.fillStyle = '#9a9aa6'; g.fillRect(x - 3, y - 2, 6, 6); }
    return { vx, vy };
  }

  // ---- dinner ----
  const DFOODS = ['turkey', 'mash', 'pie', 'eggnog'];
  const tileAt = n => [4 + n * 49, 92];
  const PULL = [140, 24, 56, 20];
  function dinner(g, k, o) {
    g.fillStyle = '#f1d7a6'; g.fillRect(0, 0, 200, 70); g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, 200, 3);
    g.fillStyle = '#e2bd83'; g.fillRect(0, 54, 136, 16); g.fillStyle = '#b88a52'; g.fillRect(0, 53, 136, 2);
    g.fillStyle = '#9a6a43'; g.fillRect(0, 70, 200, 20);
    // the family behind the table, then the table and the turkey
    const ew = o.ew;
    [['famA', 58, 26], ['famB', 78, 30], ['famC', 112, 27]].forEach(([id, x, y], n) => {
      g.fillStyle = ['#7d4fa0', '#3f8f5a', '#3a6ea5'][n]; g.fillRect(x + 1, y + 14, 13, 18);
      g.drawImage(face(id + (ew ? 'Ew' : '')), x, y);
    });
    g.fillStyle = '#b5733a'; g.fillRect(56, 50, 76, 4); g.fillStyle = '#8a5228'; g.fillRect(58, 54, 72, 6); g.fillStyle = '#7a4522'; g.fillRect(60, 60, 4, 22); g.fillRect(124, 60, 4, 22);
    g.drawImage(food('turkey'), 94, 38);
    // him, with his finger out once the meter's past the line
    const s = him(o.smug), w = Math.round(s.width * 1.4), hgt = Math.round(s.height * 1.4), x = 6, y = 82 - hgt;
    g.drawImage(s, x, y, w, hgt);
    if (o.eat) g.drawImage(face('himEat'), x + 1.4 * 5, y + 1.4, 16 * 1.4, 21 * 1.4);
    if (o.finger) { g.fillStyle = '#3d3d45'; g.fillRect(x + w - 6, y + 33, 14, 7); const p = face('handPoint'); g.drawImage(p, x + w + 6, y + 32, p.width * 1.4, p.height * 1.4); }
    // the meter and Pull my finger, on the right as at dinner
    bar(g, 140, 9, 56, o.meter, T.bookMeter);
    const [px, py, pw, ph] = PULL, ready = o.finger, down = o.pressPull;
    g.fillStyle = ready ? '#6b230b' : '#a8916f'; g.fillRect(px, py + 2, pw, ph);
    g.fillStyle = ready ? (down ? '#c2410c' : '#9a3412') : '#c9b597'; g.fillRect(px, py + (down ? 2 : 0), pw, ph);
    g.font = '4px "Press Start 2P", monospace'; g.fillStyle = ready ? '#fff' : '#4a3826'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Pull my', px + pw / 2, py + (down ? 2 : 0) + 7); g.fillText('finger', px + pw / 2, py + (down ? 2 : 0) + 13);
    // the food from the table
    DFOODS.forEach((id, n) => {
      const [tx, ty] = tileAt(n), on = o.tapped === n;
      g.fillStyle = on ? '#fff' : '#fffaf0'; g.fillRect(tx, ty, 45, 28); g.strokeStyle = on ? '#9a3412' : '#d9b98a'; g.lineWidth = 1.5; g.strokeRect(tx + .75, ty + .75, 43.5, 26.5);
      g.drawImage(food(id), tx + 14, ty + 2);
      g.font = '600 5px Lexend, sans-serif'; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FOODS.find(f => f.id === id).name.split(' ')[0], tx + 22.5, ty + 22);
    });
  }

  const P = T.bookPages, page = (id, o) => ({ title: P[id].title, text: P[id].text, ...o });
  const pages = () => [
    // the start scene: tap the van, and the van drives on
    page('places', { loop: 5.5, way: [[0, 150, 119], ...tap(1, [166, 14]), [1.9, 150, 119], [5.5, 150, 119]],
      draw(g, k) {
        if (k < 2.2) return startScene(g, k, k > 1 ? 'start-van' : null);
        vanScene(g, k, { x: lerp(-120, 30, (k - 2.2) / 1.2) });
        if (k < 2.6) { g.globalAlpha = 1 - (k - 2.2) / .4; startScene(g, k, 'start-van'); g.globalAlpha = 1; }
      } }),
    // poke him: the smug face, a cloud and a line
    page('poke', { loop: 4.5, way: [[0, 150, 119], ...tap(1, [102, 78]), [1.8, 150, 119], [4.5, 150, 119]],
      draw(g, k) {
        const on = k > 1 && k < 3.4; startScene(g, k, null, on);
        if (on) { puff(g, 74, 100, (k - 1) / 1.4, TYPES.sbd.color, 4, 14); bubble(g, T.pokeLines[1], 100, 38); }
      } }),
    // dinner: tap two foods, he eats them and the meter fills
    page('feed', { loop: 5.5, way: [[0, 120, 119], ...tap(.8, [26, 100]), [1.3, 70, 119], ...tap(2.6, [75, 100]), [3.2, 120, 119], [5.5, 120, 119]],
      draw(g, k) {
        const meter = k < .9 ? 0 : k < 2.7 ? lerp(0, .15, (k - .9) / .6) : lerp(.15, .3, (k - 2.7) / .6);
        const eat = (k > .9 && k < 1.8) || (k > 2.7 && k < 3.6);
        dinner(g, k, { meter, eat, tapped: k > .8 && k < 1.1 ? 0 : k > 2.6 && k < 2.9 ? 1 : null });
        if (eat) bubble(g, T.bookMmm, 28, 22);
      } }),
    // pull my finger: the cloud, the smug face, the family say ew
    page('pull', { loop: 5.5, way: [[0, 150, 119], ...tap(1, [168, 33]), [1.9, 150, 119], [5.5, 150, 119]],
      draw(g, k, now, h) {
        const after = k > 1.05 && k < 4.6;
        dinner(g, k, { meter: after ? lerp(.55, 0, (k - 1.05) / .5) : .55, finger: !after, smug: after, pressPull: h.down && k < 1.3, ew: k > 1.8 && k < 4.6 });
        if (after) { puff(g, 46, 66, (k - 1.05) / 1.6, TYPES.sbd.color, 4, 16); }
        if (k > 1.8 && k < 4.6) bubble(g, T.bookEw, 96, 24);
      } }),
    // the house: push the stick, walk into the turkey, it's his
    page('walk', { loop: 5, way: [[0, 40, 119], ...push(.5, 2.3), [2.9, 60, 119], [5, 40, 119]],
      draw(g, k, now, h) {
        const q = (k - .8) / 1.5, x = lerp(22, 74, q), on = q > 0 && q < 1, got = q >= 1;
        zoomed(g, () => {
          rooms(g, ['#########', '.........', '.........', '.........', '.........', '.........']);
          if (!got) g.drawImage(food('turkey'), 78, 28 + Math.round(Math.sin(k * 4) * 1.5));
          topDown(g, on ? 'right' : 'down', walkStep(k, on), x, 44);
          if (got && k < 4) pop(g, T.bookGot, x, 14 - (k - 2.3) * 4);
        });
        pad(g, h);
      } }),
    // tap Fart: the gas spreads and the dog passes out
    page('fart', { loop: 5.5, way: [[0, 150, 119], [.7, B[0], B[1]], [.9, B[0], B[1], 1], [1.15, B[0], B[1]], [1.8, 150, 119], [5.5, 150, 119]],
      draw(g, k, now, h) {
        const q = (k - .9) / 1.5, out = k > 2.4;
        zoomed(g, () => {
          rooms(g, ['####N####', '_________', '_________', '_________', '_________', '_________']);
          if (k > .9) { const cells = []; for (let j = 1; j < 6; j++) for (let i = 0; i < 6; i++) { const d = Math.hypot(i - 1.5, j - 2.3); if (d < ease(q) * 3.2) cells.push([i, j, 1 - d / 4]); } gas(g, cells, Math.min(1, (k - .9) * 1.5) * (k > 4.6 ? Math.max(0, 1 - (k - 4.6)) : 1)); }
          topDown(g, 'right', 0, 28, 46);
          if (k > .9) puff(g, 22, 40, (k - .9) / .8, TYPES.rumbler.color, 3, 9);
          const d = K.targetSprite({ kind: 'dog', out }, k); stand(g, d, 66, 46);
          if (!out && k > 1.4) stink(g, 66, 30, k);
          if (out && k < 4.2) pop(g, '+50', 66, 22 - (k - 2.4) * 4);
        });
        pad(g, h);
      } }),
    // a fart in the pantry: tap Close and it stays in, with Dad
    page('door', { loop: 6, way: [[0, 150, 119], [.7, A[0], A[1]], [.9, A[0], A[1], 1], [1.15, A[0], A[1]], [1.8, 150, 119], [6, 150, 119]],
      draw(g, k, now, h) {
        const shut = k > .95, out = k > 3;
        zoomed(g, () => {
          rooms(g, ['####N####', '....#....', '.........', '....#....', '....#....', '....#....']);
          g.fillStyle = '#5a3a24'; g.fillRect(4 * TS, 0, TS, TS);
          const thick = shut ? Math.min(1, .5 + (k - .95) * .4) : .5, cells = [];
          for (let j = 1; j < 6; j++) for (let i = 0; i < 4; i++) cells.push([i, j, 1]);
          if (!shut) cells.push([4, 2, .5], [5, 2, .3]);
          gas(g, cells, thick * (k > 5.2 ? Math.max(0, 1 - (k - 5.2)) : 1));
          door(g, 4, 2, shut);
          stand(g, person('dad', ...DAD, out), 30, 52);
          if (!out && k > .2) stink(g, 30, 30, k);
          topDown(g, 'left', 0, 92, 44);
          if (out && k < 5) pop(g, T.bookTrapped, 34, 20 - (k - 3) * 3);
        });
        pad(g, h, { a: shut ? T.open : T.close });
      } }),
    // out to dinner: Mom's window is down; Lock rolls them all up, and the gas stays in
    page('lock', { loop: 6, way: [[0, 150, 119], [.7, A[0], A[1]], [.9, A[0], A[1], 1], [1.15, A[0], A[1]], [1.8, 150, 119], [6, 150, 119]],
      draw(g, k, now, h) {
        const locked = k > .95, out = k > 3;
        const v = vanScene(g, k, { x: 6, open: n => n === 0 && !locked, locked, momOut: out, gas: locked ? Math.min(.6, .25 + (k - .95) * .2) : .25 });
        if (!locked && k > .2) bubble(g, T.unlockPlz[1], v.vx + 22, v.vy - 4);
        if (out) pop(g, 'z', v.vx + 18, v.vy + 4 - (k % 1) * 3);
        pad(g, h, { stick: false, a: locked ? T.unlock : T.lock });
      } }),
    // the restaurant: steer up to the restroom door before the time runs out
    page('rest', { loop: 6, way: [[0, 40, 119], ...push(.5, 2.8, 7, -7), [3.4, 60, 119], [6, 40, 119]],
      draw(g, k, now, h) {
        const q = (k - .8) / 2, x = lerp(44, 85, q), y = lerp(56, 24, q), on = q > 0 && q < 1, inside = q >= 1;
        zoomed(g, () => {
          for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { g.fillStyle = (i + j) % 2 ? '#c8423e' : '#f1e4c8'; g.fillRect(i * TS, j * TS, TS, TS); }
          g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 144, 10); g.fillStyle = '#e2c896'; g.fillRect(0, 4, 144, 6);
          // the restroom door at the back, with the toilet sign
          g.fillStyle = '#7a4522'; g.fillRect(76, 0, 18, 14); g.fillStyle = inside ? '#2b1a10' : '#9a6234'; g.fillRect(78, 1, 14, 13);
          g.fillStyle = '#fff'; g.fillRect(81, 2, 8, 8); g.fillStyle = '#3a6ea5'; g.fillRect(83, 3, 4, 2); g.fillRect(83, 5, 4, 3);
          // a table of diners
          g.fillStyle = '#f4f4f0'; g.fillRect(10, 30, 26, 8); stand(g, person('d1', ...AUNT), 16, 30); stand(g, person('d2', ...BRO), 30, 30);
          if (!inside) topDown(g, on ? 'up' : 'down', walkStep(k, on), x, y);
        });
        if (!inside) bubble(g, `${T.bookAlert} ${Math.max(1, Math.ceil(9 - k))}`, 60, 18);
        else if (k < 5.4) bubble(g, T.bookAhh, 128, 12);
        pad(g, h);
      } }),
    // the wedding: the strip slides by; Fart on the yellow, and nobody notices
    page('wed', { loop: 6.5, way: [[0, 150, 119], [1.9, B[0] - 8, B[1] - 8], [3.3, B[0] - 8, B[1] - 8], [3.45, B[0], B[1]], [3.5, B[0], B[1], 1], [3.75, B[0], B[1]], [4.3, 150, 119], [6.5, 150, 119]],
      draw(g, k, now, h) {
        const mark = 12 + Math.min(1, k / 6) * 112, loud = mark > 70 && mark < 100;
        g.fillStyle = '#2a1a10'; g.fillRect(0, 0, 200, 120);
        g.fillStyle = '#f4ecdc'; g.fillRect(6, 4, 130, 50); g.fillStyle = '#d9a878'; g.fillRect(6, 54, 130, 24);
        for (let x = 10; x < 136; x += 10) { g.fillStyle = '#f5d34a'; g.fillRect(x, 7, 2, 2); }
        // the head table: maid of honor, bride, groom, best man; the band's speakers on the right
        g.fillStyle = '#fff'; g.fillRect(30, 34, 76, 14); g.fillStyle = '#f0a8c0'; for (let x = 32; x < 104; x += 8) g.fillRect(x, 38, 4, 2);
        [['#c98ab0', '#6b3a1e'], ['#fff', '#e8c35a'], ['#1d1d22', '#3a2414'], ['#1d1d22', '#5a3a22']].forEach(([shirt, hair], n) => { const p = person('w' + n, hair, shirt, '#f0c9a0'); g.drawImage(p, 36 + n * 18, 17 + (loud && Math.floor(k * 6 + n) % 2 ? -1 : 0)); });
        g.fillStyle = '#2a2a30'; g.fillRect(112, 26, 20, 24); g.fillStyle = '#4a4a52'; g.fillRect(116, 30, 5, 5); g.fillRect(124, 30, 5, 5); g.fillRect(118, 40, 10, 6);
        if (loud) bubble(g, T.bookHaha, 66, 16, 5);
        // his table in front
        g.fillStyle = '#fff'; g.fillRect(40, 66, 60, 10); stand(g, person('mom', ...MOM), 52, 66); stand(g, K.himSprite('down', 0, false), 72, 66);
        // the strip: dark is quiet, green chatter, yellow loud, and the line that moves along it
        const segs = [[12, 40, '#2f3f5f'], [40, 70, '#8fc06a'], [70, 100, '#f0d050'], [100, 124, '#2f3f5f']];
        g.fillStyle = INK; g.fillRect(10, 82, 116, 9);
        for (const [a, b, c] of segs) { g.fillStyle = c; g.fillRect(a, 83, b - a, 7); }
        g.fillStyle = '#fff'; g.fillRect(Math.round(mark) - 1, 80, 2, 13);
        if (k > 3.5 && k < 5) puff(g, 74, 62, (k - 3.5) / 1.2, TYPES.trumpet.color, 2, 9);
        if (k > 3.8 && k < 6) bubble(g, T.bookNobody, 72, 50);
        pad(g, h, { stick: false, a: T.eat });
      } }),
    // the movies: tap Fart behind a talker, and they leave
    ...theaterPages(),
    // date night
    ...datePages(),
    // on the job
    ...jobPages(),
  ];

  // ---- the movies ----
  function theaterRoom(g, k, people) {
    g.fillStyle = '#2a1a24'; g.fillRect(0, 0, 144, 96);
    for (const y of [14, 58]) for (let x = 2; x < 144; x += 14) { g.fillStyle = '#8a2a2e'; g.fillRect(x, y, 12, 10); g.fillStyle = '#a83a3a'; g.fillRect(x, y, 12, 3); }
    for (const p of people) {
      if (p.gone) continue;
      const s = seated(p.hair, p.shirt, p.talking); g.drawImage(s, p.x - 7, p.y - 14);
      if (p.talking) { g.fillStyle = '#bfe8ff'; g.globalAlpha = .35 + .2 * Math.sin(k * 9); g.fillRect(p.x + 1, p.y - 13, 8, 8); g.globalAlpha = 1;
        const f = Math.floor(k * 3) % 3; g.fillStyle = '#fff'; g.fillRect(p.x - 6, p.y - 20, 14, 6); g.fillStyle = INK; for (let n = 0; n <= f; n++) g.fillRect(p.x - 4 + n * 4, p.y - 18, 2, 2); }
    }
  }
  function theaterPages() {
    const tap1 = [[0, 150, 119], [.7, B[0], B[1]], [.9, B[0], B[1], 1], [1.15, B[0], B[1]], [1.8, 150, 119]];
    return [
      page('talk', { loop: 5.5, way: [...tap1, [5.5, 150, 119]],
        draw(g, k, now, h) {
          const left = k > 2.6;
          zoomed(g, () => {
            theaterRoom(g, k, [{ x: 22, y: 24, hair: '#3a2414', shirt: '#3f8f5a' }, { x: 50, y: 24, hair: '#e8c35a', shirt: '#c2304a', talking: true, gone: left }, { x: 78, y: 24, hair: '#6a6a6a', shirt: '#3a6ea5' }]);
            if (k > .9) { const q = (k - .9) / 1.2, cells = []; for (let j = 0; j < 3; j++) for (let i = 2; i < 5; i++) if (Math.hypot(i - 3, j - 1.6) < ease(q) * 2) cells.push([i, j, .8]); gas(g, cells, Math.max(0, 1 - Math.max(0, k - 3.4))); }
            topDown(g, 'up', 0, 52, 46);
            if (left && k < 4.4) pop(g, '+100', 50, 10 - (k - 2.6) * 3);
          });
          if (k > 2.1 && k < 3.6) bubble(g, T.bookUgh, 112, 24);
          pad(g, h, { a: T.shush });
        } }),
      page('shush', { loop: 5, way: [[0, 150, 119], [.7, A[0], A[1]], [.9, A[0], A[1], 1], [1.15, A[0], A[1]], [1.8, 150, 119], [5, 150, 119]],
        draw(g, k, now, h) {
          const quiet = k > .95 && k < 4.4;
          zoomed(g, () => {
            theaterRoom(g, k, [{ x: 22, y: 24, hair: '#3a2414', shirt: '#3f8f5a' }, { x: 50, y: 24, hair: '#e8c35a', shirt: '#c2304a', talking: !quiet }, { x: 78, y: 24, hair: '#6a6a6a', shirt: '#3a6ea5' }]);
            topDown(g, 'left', 0, 64, 36);
          });
          if (quiet && k < 3) bubble(g, T.bookShh, 118, 50);
          pad(g, h, { a: T.shush });
        } }),
      // the usher's flashlight sweeps; the hand waits for it to pass, then farts
      page('usher', { loop: 6.5, way: [[0, 150, 119], [.6, B[0] - 8, B[1] - 8], [2.7, B[0] - 8, B[1] - 8], [2.9, B[0], B[1]], [3, B[0], B[1], 1], [3.25, B[0], B[1]], [3.9, 150, 119], [6.5, 150, 119]],
        draw(g, k, now, h) {
          const ang = 2.95 + (k < 5.4 ? ease(k / 2.6) : 1 - ease((k - 5.4) / 1)) * 1, left = k > 4.6 && k < 6.3;
          zoomed(g, () => {
            theaterRoom(g, k, [{ x: 36, y: 24, hair: '#e8c35a', shirt: '#c2304a', talking: true, gone: left }, { x: 120, y: 24, hair: '#6a6a6a', shirt: '#3a6ea5' }]);
            const ux = 96, uy = 40;
            g.globalAlpha = .22; g.fillStyle = '#fff2a0'; g.beginPath(); g.moveTo(ux, uy - 8); g.arc(ux, uy - 8, 80, ang - .45, ang + .45); g.closePath(); g.fill(); g.globalAlpha = 1;
            stand(g, usher(), ux, uy);
            if (k > 3) { const q = (k - 3) / 1.2, cells = []; for (let j = 0; j < 3; j++) for (let i = 1; i < 4; i++) if (Math.hypot(i - 2.2, j - 1.7) < ease(q) * 2) cells.push([i, j, .8]); gas(g, cells, Math.max(0, 1 - Math.max(0, k - 5.2))); }
            topDown(g, 'up', 0, 38, 46);
            if (left && k < 6) pop(g, '+100', 36, 8 - (k - 4.6) * 3);
          });
          pad(g, h, { a: T.shush });
        } }),
    ];
  }

  // ---- date night ----
  function kitchen(g, k, o) {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { g.fillStyle = (i + j) % 2 ? '#e8dcc0' : '#d6c6a4'; g.fillRect(i * TS, j * TS, TS, TS); }
    g.fillStyle = '#5a3a2a'; g.fillRect(0, 0, 144, 10); g.fillStyle = '#e8e0c8'; g.fillRect(0, 10, 144, 6);
    g.fillStyle = '#5a3a2a'; g.fillRect(0, 0, 8, 96);
    // the counter along the top: fridge, oven, microwave, toaster
    g.fillStyle = '#f2f2ee'; g.fillRect(10, 2, 20, 26); g.fillStyle = '#e4e4de'; g.fillRect(11, 3, 18, 11); g.fillRect(11, 15, 18, 12); g.fillStyle = '#9aa0a6'; g.fillRect(26, 6, 2, 6); g.fillRect(26, 17, 2, 6);
    g.fillStyle = '#b89a74'; g.fillRect(30, 12, 114, 14); g.fillStyle = '#e0cfae'; g.fillRect(30, 12, 114, 8);
    g.fillStyle = '#2a2a30'; g.fillRect(58, 10, 28, 16); g.fillStyle = '#18181c'; g.fillRect(60, 15, 24, 9);
    g.fillStyle = o.ovenOn ? '#e8822a' : '#3a2a24'; g.fillRect(62, 17, 20, 5); if (o.ovenOn) { g.globalAlpha = .4 + .2 * Math.sin(k * 8); g.fillStyle = '#ffd070'; g.fillRect(62, 17, 20, 5); g.globalAlpha = 1; }
    g.fillStyle = '#3a3a40'; g.fillRect(94, 11, 16, 9); g.fillStyle = '#20242a'; g.fillRect(95, 12, 10, 7);
    g.fillStyle = '#c9c9cf'; g.fillRect(118, 12, 10, 7);
    // the back door in the left wall (higher than in the game, clear of the stick)
    g.fillStyle = o.doorOpen ? '#1a1a2a' : '#8a5228'; g.fillRect(1, 22, 7, 24); if (o.doorOpen) { g.fillStyle = '#f4f4f0'; g.fillRect(3, 26, 1, 1); g.fillRect(5, 36, 1, 1); } else { g.fillStyle = '#e8c35a'; g.fillRect(5, 34, 2, 2); }
    // the table with two candles, between the stick and the buttons (in the game it's by the right wall)
    if (o.wife) stand(g, wife(), 46, 50);
    g.fillStyle = '#8a5a32'; g.fillRect(30, 48, 34, 14); g.fillStyle = '#a8703f'; g.fillRect(30, 48, 34, 3);
    g.fillStyle = '#f4f4f0'; g.fillRect(33, 44, 2, 6); g.fillRect(59, 44, 2, 6); g.fillStyle = '#f5d34a'; g.fillRect(33, 42, 2, 2); g.fillRect(59, 42, 2, 2);
    if (o.plate) g.drawImage(food('lasagna'), 39, 47, 16, 16);
  }
  function datePages() {
    const held = (g, x, top) => g.drawImage(food('lasagna'), Math.round(x - 6), top - 10, 12, 12);
    return [
      // Fridge: the lasagna in his hands; the stick to the oven; Put in: the oven's on
      page('heat', { loop: 6, way: [[0, 150, 119], ...tap(.8, A), [1.2, 60, 116], ...push(1.6, 2.8), [3.2, 120, 116], ...tap(3.6, A), [4.2, 150, 119], [6, 150, 119]],
        draw(g, k, now, h) {
          const has = k > .8 && k < 3.6, q = (k - 1.8) / 1, x = lerp(20, 72, q), y = 36, on = q > 0 && q < 1, oven = k > 3.6;
          zoomed(g, () => { kitchen(g, k, { ovenOn: oven }); const top = topDown(g, on ? 'right' : 'up', walkStep(k, on), x, y); if (has) held(g, x, top); });
          pad(g, h, { a: k < 1.6 ? T.useFridge : T.usePut });
        } }),
      // ding: Take out; the stick to the table; Serve, and she's pleased
      page('serve', { loop: 6.5, way: [[0, 150, 119], ...tap(.9, A), [1.3, 60, 116], ...push(1.7, 3, 0, 10), [3.4, 120, 116], ...tap(3.8, A), [4.4, 150, 119], [6.5, 150, 119]],
        draw(g, k, now, h) {
          const has = k > .9 && k < 3.8, q = (k - 1.9) / 1.1, x = lerp(72, 74, q), y = lerp(36, 60, q), on = q > 0 && q < 1, served = k > 3.8;
          zoomed(g, () => {
            kitchen(g, k, { ovenOn: k < .9, plate: served, wife: true });
            const top = topDown(g, on ? 'down' : served ? 'left' : 'up', walkStep(k, on), x, y); if (has) held(g, x, top);
            if (k < .9) pop(g, T.bookDing, 72, 6);
          });
          if (served && k < 6) bubble(g, T.bookYum, 69, 44);
          pad(g, h, { a: k < 1.7 ? T.useTake : T.useServe });
        } }),
      // Door: open to the night; Fart: the cloud goes outside
      page('back', { loop: 5.5, way: [[0, 150, 119], ...tap(.8, A), [1.2, 150, 116], [1.6, B[0], B[1]], [1.8, B[0], B[1], 1], [2.05, B[0], B[1]], [2.6, 150, 119], [5.5, 150, 119]],
        draw(g, k, now, h) {
          const open = k > .8;
          zoomed(g, () => {
            kitchen(g, k, { doorOpen: open });
            topDown(g, 'right', 0, 18, 42);
            if (k > 1.8) puff(g, lerp(12, -6, (k - 1.8) / 1.4), 34, (k - 1.8) / 1.4, TYPES.sbd.color, 3, 9);
            if (k > 2.6 && k < 4.6) pop(g, '+25', 30, 22 - (k - 2.6) * 3);
          });
          pad(g, h, { a: T.useDoor });
        } }),
    ];
  }

  // ---- on the job ----
  function store(g, k, o = {}) {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { g.fillStyle = '#eceae4'; g.fillRect(i * TS, j * TS, TS, TS); g.fillStyle = '#d6d4cc'; g.fillRect(i * TS, j * TS, TS, 1); g.fillRect(i * TS, j * TS, 1, TS); }
    if (o.back) { g.fillStyle = '#b8b4a8'; g.fillRect(0, 0, 144, 96); g.fillStyle = '#a8a498'; for (let x = 0; x < 144; x += 16) g.fillRect(x, 0, 1, 96); g.fillStyle = '#8a8678'; g.fillRect(102, 0, 42, 96);
      g.fillStyle = o.dock ? '#1a1a2a' : '#9aa0a6'; g.fillRect(102, 6, 16, 34); if (o.dock) { g.fillStyle = '#f4f4f0'; g.fillRect(106, 12, 1, 1); g.fillRect(112, 26, 1, 1); } else { g.fillStyle = '#7a8086'; for (let y = 8; y < 40; y += 4) g.fillRect(102, y, 16, 1); } return; }
    // the new freezer cases along the top
    for (let x = 0; x < 144; x += 18) { g.fillStyle = '#3a4a6a'; g.fillRect(x, 0, 18, 16); g.fillStyle = '#a8d0e8'; g.fillRect(x + 2, 2, 14, 11); g.fillStyle = ['#d8344f', '#3a74b8', '#e8c35a', '#8fd06a'][(x / 18) % 4]; g.fillRect(x + 7, 7, 3, 3); }
  }
  function jobPages() {
    const TAPS = [.8, 1.1, 1.4, 1.7, 2, 2.3, 2.6];
    const stub = (g, x, y) => { g.fillStyle = '#c87a3a'; g.fillRect(x, y, 3, 5); g.fillStyle = '#e8a05a'; g.fillRect(x - 1, y, 5, 1); };
    const work = (g, x, y, p) => { g.fillStyle = INK; g.fillRect(x - 10, y, 20, 4); g.fillStyle = '#8fd06a'; g.fillRect(x - 9, y + 1, Math.round(18 * p), 2); };
    return [
      // tap Work fast: the job's bar fills, and so does the fart bar
      page('work', { loop: 5, way: [[0, 150, 119], ...TAPS.flatMap(t => [[t - .02, A[0], A[1]], [t, A[0], A[1], 1], [t + .12, A[0], A[1]]]), [3.3, 150, 119], [5, 150, 119]],
        draw(g, k, now, h) {
          const n = TAPS.filter(t => k > t).length, done = n === TAPS.length;
          zoomed(g, () => {
            store(g, k); if (!done) stub(g, 52, 18);
            topDown(g, 'up', h.down ? 1 : 0, 53, 54);
            if (!done) work(g, 53, 27, n / TAPS.length); else if (k < 4.4) pop(g, T.bookDone, 53, 28 - (k - 2.6) * 3);
          });
          bar(g, 120, 40, 70, .2 + n * .08, T.bookFartBar);
          pad(g, h, { a: T.useWork });
        } }),
      // Fart by the pipe: it goes in; later the foreman tests it and BLORP
      page('pipe', { loop: 6.5, way: [[0, 150, 119], [.7, B[0], B[1]], [.9, B[0], B[1], 1], [1.15, B[0], B[1]], [1.8, 150, 119], [6.5, 150, 119]],
        draw(g, k, now, h) {
          const inPipe = k > 1.6, fx = lerp(120, 64, (k - 2.4) / 1.2), blorp = k > 4.2;
          zoomed(g, () => {
            store(g, k); stub(g, 52, 18);
            if (k > .9 && k < 1.9) puff(g, lerp(50, 53, (k - .9)), lerp(46, 22, k - .9), Math.min(1, (k - .9) * 1.2), GAS, 3, 6);
            if (inPipe && !blorp) { g.fillStyle = '#9ac85a'; g.fillRect(53, 14 + Math.round(Math.sin(k * 3) * 1.5), 2, 2); }
            topDown(g, k > 2.4 ? 'right' : 'up', 0, k > 2.4 ? 38 : 53, 54);
            if (k > 2.4) { stand(g, foreman(), fx, 50); if (blorp) stink(g, fx, 24, k); }
            if (blorp) puff(g, 54, 16, (k - 4.2) / 1, TYPES.trumpet.color, 2, 8);
            if (k < 2.4) work(g, 53, 27, .5);
          });
          if (blorp && k < 6.2) bubble(g, T.bookBlorp, 82, 18);
          pad(g, h, { a: T.useWork });
        } }),
      // Door: the dock door opens; Fart: it goes out into the night
      page('dock', { loop: 5.5, way: [[0, 150, 119], ...tap(.8, A), [1.2, 150, 116], [1.6, B[0], B[1]], [1.8, B[0], B[1], 1], [2.05, B[0], B[1]], [2.6, 150, 119], [5.5, 150, 119]],
        draw(g, k, now, h) {
          const open = k > .8;
          zoomed(g, () => {
            store(g, k, { back: true, dock: open });
            topDown(g, 'left', 0, 90, 36);
            if (k > 1.8) puff(g, lerp(98, 116, (k - 1.8) / 1.4), 28, (k - 1.8) / 1.4, TYPES.sbd.color, 3, 9);
          });
          pad(g, h, { a: T.useDock });
        } }),
    ];
  }
  return { pages };
})();

// Opening and closing. The book sits in the title screen's card (start.js's
// TITLE), which already covers the scene of places and the levels: opened from
// the title it goes back to the title, otherwise it closes where it was.
// Opened from the ? help or Menu inside a place, it opens at that place's
// first page, since that's the one being asked about.
const FARTBOOK_AT = { dinner: 2, house: 4, car: 7, rest: 8, wed: 9, movie: 10, date: 13, job: 16 };
let fartBook = null, fartBookFrom = 'help';
function openBook(from) {
  fartBookFrom = from;
  if (!$('#helpBox').hidden) toggleHelp(false);
  if (!fartBook) fartBook = RDG.book({ w: 200, h: 120, scale: 2, pages: FARTBOOK.pages(), labels: T.bookLabels, onClose: closeBook });
  TITLE.open('<div id="fartBook"></div>', { esc: false });
  fartBook.show($('#fartBook'), from === 'title' ? 0 : FARTBOOK_AT[mode] || 0);
}
function closeBook() {
  if (fartBookFrom === 'title') titleScreen(); else TITLE.close();
}
RDG.howto(() => openBook('help'));
