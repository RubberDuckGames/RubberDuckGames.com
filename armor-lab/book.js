// Armor Lab: How to play, the picture book (RDG.book, the 6 Dec standard).
// Little scenes, one line each, drawn flat in the lab's own colours: a suit
// seen from the front, built of the same plates the 3D one is. Flat, not 3D,
// so the book opens at once even before the 3D has loaded (from the title
// card). Redrawn 23 Dec (Randi: "the how to needs to picture and movements
// that show how to do it"): the first scenes showed what happens, not what
// to press. Now each is a small copy of the real screen, with the real
// buttons (icons.js) where they are, and a hand that does it: it moves,
// taps (a ring), holds and drags. Drawn in 200 x 120 at twice the size.
const ALBOOK = (() => {
  const CY = '#4fe3ff', NAVY = '#1f2d55', STEEL = '#b9c0c8', DARK = '#2c323c', BG = '#0a0f18', ORANGE = '#ff8a2a', GOLD = '#f0b429';
  const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
  function bg(g) {
    g.fillStyle = BG; g.fillRect(0, 0, 200, 120);
    g.strokeStyle = 'rgba(79,227,255,.12)'; g.lineWidth = 1;
    for (let x = 0; x <= 200; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 120); g.stroke(); }
    for (let y = 0; y <= 120; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(200, y); g.stroke(); }
  }
  function stand(g, x, y) {
    g.fillStyle = '#1a2130'; g.beginPath(); g.ellipse(x, y, 24, 6, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = CY; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 24, 6, 0, 0, Math.PI * 2); g.stroke();
  }
  // a rounded block; wire: only a glowing outline (a blueprint)
  function plate(g, x, y, w, h, c, wire, r = 3) {
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r);
    if (wire) { g.strokeStyle = CY; g.lineWidth = 1; g.setLineDash([2, 2]); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(79,227,255,.12)'; g.fill(); }
    else { g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke(); }
  }
  // the suit, feet at (x, y), about 60 px tall at s = 1.
  // o: { under, plates, helmet (0 round, 1 box, 2 knight), light, wire: set
  //      of part names drawn as blueprint, cape, jets, shield, armUp }
  function suit(g, x, y, s = 1, o = {}) {
    const u = o.under || DARK, p = o.plates === false ? null : o.plates || STEEL, wire = o.wire || new Set(), L = o.light || CY;
    g.save(); g.translate(x, y); g.scale(s, s);
    if (o.cape) { g.fillStyle = '#8a2a22'; g.beginPath(); g.moveTo(-10, -48); g.lineTo(10, -48); g.lineTo(14, -14); g.lineTo(-14, -14); g.fill(); }
    // the body under it all
    plate(g, 0, -36, 18, 22, u); plate(g, -5, -12, 6, 24, u); plate(g, 5, -12, 6, 24, u);
    plate(g, -12, -36, 5, 22, u); plate(g, 12, -36, 5, 22, u); plate(g, 0, -53, 11, 11, u, false, 5);
    if (p) {
      plate(g, 0, -38, 20, 18, p, wire.has('chest'));
      plate(g, -12, -42, 9, 7, p, wire.has('shoulders')); plate(g, 12, -42, 9, 7, p, wire.has('shoulders'));
      const ay = o.armUp ? -46 : -30;
      plate(g, -13, ay, 6, 11, p, wire.has('arms')); plate(g, 13, -30, 6, 11, p, wire.has('arms'));
      plate(g, -5, -17, 8, 10, p, wire.has('legs')); plate(g, 5, -17, 8, 10, p, wire.has('legs'));
      plate(g, -5, -4, 8, 8, p, wire.has('legs')); plate(g, 5, -4, 8, 8, p, wire.has('legs'));
      plate(g, -5, 1, 9, 4, p, wire.has('feet'), 2); plate(g, 5, 1, 9, 4, p, wire.has('feet'), 2);
      const hw = wire.has('helmet');
      if (o.helmet === 1) { plate(g, 0, -54, 15, 15, p, hw, 1); if (!hw) { g.fillStyle = '#111'; g.fillRect(-4, -55, 8, 2); g.fillRect(-1, -58, 2, 8); } }
      else if (o.helmet === 2) { plate(g, 0, -54, 14, 16, p, hw, 2); if (!hw) { g.fillStyle = '#111'; g.fillRect(-5, -56, 10, 2); } }
      else { plate(g, 0, -54, 14, 14, p, hw, 7); if (!hw) { g.fillStyle = L; g.fillRect(-4, -55, 3, 2); g.fillRect(1, -55, 3, 2); } }
      if (!wire.has('chest') && o.core !== false) { g.fillStyle = L; g.shadowColor = L; g.shadowBlur = 6; g.beginPath(); g.arc(0, -40, 2.4, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; }
    }
    if (o.jets) for (const fx of [-5, 5]) { const fl = 6 + Math.random() * 5; const gr = g.createLinearGradient(0, 3, 0, 3 + fl); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, CY); gr.addColorStop(1, 'rgba(79,227,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - 3, 3); g.lineTo(fx + 3, 3); g.lineTo(fx, 3 + fl); g.fill(); }
    if (o.shield) { g.fillStyle = '#2f6fd1'; g.beginPath(); g.arc(-18, -36, 10, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#f1f1ee'; g.lineWidth = 2; g.beginPath(); g.arc(-18, -36, 6, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }
  // ---- the hand. way: [seconds, x, y, down] in order; it glides from one to
  // the next and presses while down is set. Returns whether it's down.
  function hand(g, way, k) {
    let a = way[0], b = way[0]; for (const w of way) { if (w[0] <= k) a = w; b = w; if (w[0] > k) break; } if (b[0] <= k) b = a;
    const q = b === a ? 1 : ease((k - a[0]) / (b[0] - a[0])), x = a[1] + (b[1] - a[1]) * q, y = a[2] + (b[2] - a[2]) * q, down = !!a[3];
    if (down) { const r = 5 + ((k - a[0]) * 14) % 7; g.strokeStyle = `rgba(255,255,255,${1 - (r - 5) / 8})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    g.save(); g.translate(x, y + (down ? 0 : 3)); g.rotate(-.35); g.fillStyle = '#e8c9a8'; g.strokeStyle = '#3d2a1c'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-3, 2); g.arc(0, 2, 3, Math.PI, 0); g.lineTo(3, 11); g.lineTo(11, 13); g.quadraticCurveTo(14, 14, 13, 18); g.lineTo(11, 27); g.lineTo(-1, 27); g.quadraticCurveTo(-8, 20, -9, 15); g.quadraticCurveTo(-8, 12, -3, 16); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); for (const n of [6.3, 9.6]) { g.moveTo(n, 13); g.lineTo(n - .6, 18); } g.stroke(); g.restore(); return down;
  }
  // ---- the real buttons, small
  function icon(g, k, x, y, size, c) { g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24); g.strokeStyle = c; g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ICON.path(k))); g.restore(); }
  function key(g, k, x, y, on, w = 20, h = 17) { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 4); g.fillStyle = on ? CY : '#101a28'; g.fill(); g.strokeStyle = on ? '#fff' : '#2a6f8a'; g.lineWidth = 1; g.stroke(); if (k) icon(g, k, x, y, Math.min(w, h) - 4, on ? '#06202b' : CY); }
  function tile(g, x, y, on, draw) { g.beginPath(); g.roundRect(x - 11, y - 10, 22, 20, 4); g.fillStyle = '#101a28'; g.fill(); g.strokeStyle = on ? CY : '#2a4a5e'; g.lineWidth = on ? 2 : 1; g.stroke(); draw(); }
  function box(g, x, y, w, h) { g.beginPath(); g.roundRect(x, y, w, h, 5); g.fillStyle = 'rgba(10,20,34,.92)'; g.fill(); g.strokeStyle = '#2a6f8a'; g.lineWidth = 1; g.stroke(); }
  // a round button of the test hall
  function round(g, x, y, r, c, word, on) { g.fillStyle = c; g.beginPath(); g.arc(x, y, on ? r - 1.5 : r, 0, 7); g.fill(); g.strokeStyle = on ? '#fff' : 'rgba(0,0,0,.4)'; g.lineWidth = on ? 2 : 1; g.stroke(); g.fillStyle = '#fff'; g.font = '700 6.5px Lexend, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, x, y + .5); }
  // the panel of the whole suit: one icon a part
  const PARTS = ['head', 'chest', 'shoulders', 'arms', 'hands', 'legs', 'weapons', 'corgi'], partAt = i => [148 + i % 2 * 27, 19 + (i >> 1) * 20];
  function panel(g, on) { box(g, 131, 6, 61, 82); PARTS.forEach((k, i) => key(g, k, ...partAt(i), k === on, 24, 17)); }
  // the part creator's tools down the left
  const TOOLS = ['move', 'plate', 'line', 'pull', 'push'], toolAt = k => [15, 16 + TOOLS.indexOf(k) * 21];
  const tools = (g, on) => TOOLS.forEach(k => key(g, k, ...toolAt(k), k === on));
  // a helmet, big, in the middle of the creator. o: { c, look, pull, horns }
  function helm(g, x, y, s = 1, o = {}) {
    g.save(); g.translate(x, y); g.scale(s, s); const c = o.c || NAVY, b = (o.pull || 0) * 13;
    g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.2; g.beginPath();
    if (o.look === 'knight') { g.moveTo(-25, 32); g.lineTo(-26, -22); g.quadraticCurveTo(0, -33, 26, -22); g.lineTo(25, 32); g.quadraticCurveTo(0, 40, -25, 32); }
    else { g.moveTo(-21, 34); g.quadraticCurveTo(-34, -34, 0, -35); g.quadraticCurveTo(27, -34, 28, -10); g.quadraticCurveTo(28 + b * 1.6, 2, 25, 14); g.lineTo(21, 34); g.quadraticCurveTo(0, 40, -21, 34); }
    g.fill(); g.stroke(); const sh = g.createLinearGradient(-28, 0, 30, 0); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = sh; g.fill();
    if (o.look === 'knight') { g.fillStyle = '#0b1220'; g.fillRect(-19, -7, 38, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-1, -28, 2, 62); for (let i = 0; i < 4; i++) { g.fillStyle = '#0b1220'; g.fillRect(6 + i % 2 * 6, 8 + (i >> 1) * 7, 2, 3); } }
    else if (o.look === 'field') { g.fillStyle = c; g.beginPath(); g.ellipse(0, -8, 38, 7, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0b1220'; g.fillRect(-14, 2, 28, 10); }
    else { g.fillStyle = '#0b1220'; g.beginPath(); g.roundRect(-20, -10, 40, 14, 6); g.fill(); g.fillStyle = CY; g.beginPath(); g.roundRect(-16, -6, 32, 4, 2); g.globalAlpha = .7; g.fill(); }
    g.restore();
  }
  const horn = (g, x, y, side, s = 1) => { g.save(); g.translate(x, y); g.scale(side * s, s); g.fillStyle = STEEL; g.strokeStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(-4, 3); g.quadraticCurveTo(14, 2, 13, -18); g.quadraticCurveTo(5, -5, -4, -5); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  // the buddy, from the side
  function corgi(g, x, y, s, o = {}) {
    g.save(); g.translate(x, y); g.scale(s, s); const c = '#d98a3a', w = '#f6f1e6'; g.fillStyle = c; g.beginPath(); g.ellipse(0, -14, 18, 9, 0, 0, 7); g.fill(); g.fillStyle = w; g.beginPath(); g.ellipse(-20, -17, 4, 3, .5, 0, 7); g.fill(); for (const l of [-11, -6, 8, 13]) { g.fillStyle = c; g.fillRect(l - 2, -9, 4, 6); g.fillStyle = w; g.fillRect(l - 2, -4, 4, 4); }
    g.fillStyle = c; g.beginPath(); g.arc(18, -24, 8, 0, 7); g.fill(); for (const e of [13, 21]) { g.beginPath(); g.moveTo(e - 3, -29); g.lineTo(e, -39); g.lineTo(e + 3, -29); g.fill(); } g.fillStyle = w; g.beginPath(); g.ellipse(24, -21, 5, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(28, -22, 1.6, 0, 7); g.arc(20, -26, 1.2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; if (o.vest) { g.fillStyle = NAVY; g.beginPath(); g.roundRect(-11, -24, 22, 15, 4); g.fill(); g.stroke(); g.fillStyle = CY; g.fillRect(-6, -18, 12, 1.5); }
    if (o.helm) { g.fillStyle = NAVY; g.beginPath(); g.arc(17, -26, 9.5, Math.PI * .95, Math.PI * 1.95); g.lineTo(26, -24); g.lineTo(9, -20); g.closePath(); g.fill(); g.stroke(); }
    if (o.jet) { g.fillStyle = STEEL; g.beginPath(); g.roundRect(-13, -29, 16, 6, 2); g.fill(); g.stroke(); g.fillStyle = CY; g.beginPath(); g.moveTo(-13, -29); g.lineTo(-22 - Math.random() * 5, -26); g.lineTo(-13, -23); g.fill(); } g.restore();
  }
  function robot(g, x, y, armOff) {
    g.fillStyle = GOLD; g.fillRect(x - 9, y - 34, 18, 14); g.fillRect(x - 6, y - 44, 12, 9);
    g.fillStyle = '#6dff9a'; g.fillRect(x - 4, y - 41, 8, 2);
    g.fillStyle = '#22262d'; g.fillRect(x - 7, y - 20, 5, 20); g.fillRect(x + 2, y - 20, 5, 20);
    if (!armOff) g.fillRect(x - 15, y - 33, 5, 13);
    g.fillRect(x + 10, y - 33, 5, 13);
  }
  function arm(g, tx, ty) {
    g.strokeStyle = GOLD; g.lineWidth = 3; g.lineCap = 'round';
    const mx = (170 + tx) / 2 + 10, my = (ty) / 2 - 6;
    g.beginPath(); g.moveTo(170, 0); g.lineTo(mx, my); g.lineTo(tx, ty); g.stroke();
    g.fillStyle = '#20262f'; g.beginPath(); g.arc(mx, my, 3, 0, Math.PI * 2); g.fill();
  }
  function sparks(g, x, y, k) {
    for (let i = 0; i < 10; i++) { const a = i * 2.4 + k * 9, r = (k * 37 + i * 7) % 12; g.fillStyle = i % 2 ? '#ffd08a' : '#fff'; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r * .7 + r * .4, 1.5, 1.5); }
  }
  function bar(g, x, y, w, k, c) { g.fillStyle = '#1a2130'; g.fillRect(x, y, w, 5); g.fillStyle = c; g.fillRect(x, y, w * Math.max(0, Math.min(1, k)), 5); }

  function hall(g) { g.fillStyle = '#3a414c'; g.fillRect(0, 0, 200, 120); g.fillStyle = '#4a515c'; g.fillRect(0, 84, 200, 36); g.fillStyle = '#cfe6ff'; for (let x = 10; x < 200; x += 40) g.fillRect(x, 5, 22, 2.5); }
  function target(g, x, y, ang) { g.fillStyle = '#2b3038'; g.fillRect(x - 1, y, 3, 84 - y); g.save(); g.translate(x, y); g.rotate(ang); ['#d33a2c', '#f6f1e6', '#d33a2c'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(0, -10, 10 - i * 3.5, 0, 7); g.fill(); }); g.restore(); }

  // Each scene: way, what the hand does; draw(g, k) the rest, k seconds in.
  const SCENES = {
    // tap the head's icon: only the helmet, big; the arrow goes back
    pieces: { loop: 5.4, way: [[0, 110, 100], [1, 148, 19], [1.2, 148, 19, 1], [1.6, 148, 19], [2.2, 110, 90], [3, 110, 90], [3.8, 32, 14], [4, 32, 14, 1], [4.4, 32, 14], [5.4, 110, 100]],
      draw(g, k) { bg(g); const z = k < 1.3 ? 0 : k < 4.1 ? ease((k - 1.3) / .5) : 1 - ease((k - 4.1) / .4);
        if (z < .5) { stand(g, 66, 106); suit(g, 66, 102, 1.45, { plates: NAVY }); panel(g, k > 1.1 && k < 1.6 && 'head'); }
        else { helm(g, 100, 62, .5 + z * .6); key(g, 'back2', 32, 14, k > 3.9, 22, 18); } } },
    // tap a ready-made one
    ready: { loop: 5, way: [[0, 120, 100], [.8, 151, 38], [1, 151, 38, 1], [1.3, 151, 38], [2.2, 177, 38], [2.4, 177, 38, 1], [2.7, 177, 38], [3.6, 151, 62], [3.8, 151, 62, 1], [4.1, 151, 62], [5, 120, 100]],
      draw(g, k) { bg(g); const n = k < 1 ? 0 : k < 2.4 ? 1 : k < 3.8 ? 2 : 3, L = [['ace', NAVY], ['knight', STEEL], ['field', '#5b6236'], ['ace', '#b3261e']], at = Math.max(0, ...[1, 2.4, 3.8].filter(t => t <= k)), pop = 1 + .12 * Math.max(0, 1 - (k - at) * 4) * (at ? 1 : 0);
        helm(g, 76, 62, 1.15 * pop, { look: L[n][0], c: L[n][1] }); box(g, 134, 6, 60, 108); key(g, 'presets', 151, 16, true, 25, 13); key(g, 'add', 178, 16, false, 25, 13);
        [[151, 38, 1], [177, 38, 2], [151, 62, 3], [177, 62, 0]].forEach(([x, y, m]) => tile(g, x, y, m === n, () => helm(g, x, y, .21, { look: L[m][0], c: L[m][1] }))); } },
    // the plate tool, then an outline with the finger: it rises into armor
    draw: { loop: 5.4, way: [[0, 60, 100], [.8, 15, 37], [1, 15, 37, 1], [1.3, 15, 37], [2, 92, 36, 1], [2.45, 118, 34, 1], [2.9, 128, 48, 1], [3.35, 106, 55, 1], [3.8, 84, 48, 1], [4.1, 92, 36, 1], [4.15, 92, 36], [4.8, 150, 100], [5.4, 60, 100]],
      draw(g, k) { bg(g); const P = [[92, 36], [118, 34], [128, 48], [106, 55], [84, 48]], T_ = [2, 2.45, 2.9, 3.35, 3.8, 4.1], up = ease((k - 4.15) / .35); helm(g, 106, 68, 1.25); tools(g, k > .95 ? 'plate' : 'move');
        if (up > 0) { const path = (dx, dy) => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); g.closePath(); }; path(1.5, 3); g.fillStyle = 'rgba(0,0,0,.6)'; g.fill(); path(0, -2.5 * up); g.fillStyle = STEEL; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = .8; g.stroke(); }
        else if (k > 2) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(...P[0]); for (let i = 0; i < 5; i++) { const a = P[i], b = P[(i + 1) % 5], q = ease((k - T_[i]) / (T_[i + 1] - T_[i])); if (k > T_[i]) g.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); } g.stroke(); g.setLineDash([]); } } },
    // hold with Pull out and it swells; with Push in it goes back
    push: { loop: 6, way: [[0, 70, 104], [.7, 15, 79], [.9, 15, 79, 1], [1.2, 15, 79], [1.9, 136, 64, 1], [3.1, 146, 64, 1], [3.15, 146, 64], [3.9, 15, 100], [4.1, 15, 100, 1], [4.3, 15, 100], [4.8, 146, 64, 1], [5.6, 134, 64, 1], [5.7, 134, 64], [6, 70, 104]],
      draw(g, k) { bg(g); const p = k < 1.9 ? 0 : k < 3.1 ? ease((k - 1.9) / 1.2) : k < 4.8 ? 1 : 1 - ease((k - 4.8) / .8); helm(g, 106, 66, 1.25, { pull: p }); tools(g, k > 4.05 ? 'push' : k > .85 ? 'pull' : 'move'); } },
    // plus, then a horn, then drag it where it goes; the other side follows
    add: { loop: 5.6, way: [[0, 110, 104], [.7, 178, 16], [.9, 178, 16, 1], [1.2, 178, 16], [1.8, 151, 38], [2, 151, 38, 1], [2.3, 151, 38], [3, 92, 70, 1], [4, 96, 38, 1], [4.1, 96, 38], [5, 120, 104], [5.6, 110, 104]],
      draw(g, k) { bg(g); helm(g, 76, 66, 1.15); const on = k > 2, q = ease((k - 3) / 1), hx = 92 + 4 * q, hy = 70 - 32 * q; if (on) { horn(g, hx, hy, 1); horn(g, 152 - hx, hy, -1); if (k < 4.1) { g.strokeStyle = CY; g.lineWidth = 1.5; g.beginPath(); g.arc(hx + 4, hy - 6, 14, 0, 7); g.stroke(); } }
        box(g, 134, 6, 60, 108); key(g, 'presets', 151, 16, k < .9, 25, 13); key(g, 'add', 178, 16, k >= .9, 25, 13);
        if (k > .95) { tile(g, 151, 38, k > 2 && k < 2.4, () => horn(g, 148, 44, 1, .7)); tile(g, 177, 38, 0, () => { g.fillStyle = STEEL; g.beginPath(); g.moveTo(170, 45); g.lineTo(177, 30); g.lineTo(184, 45); g.fill(); }); tile(g, 151, 62, 0, () => { g.fillStyle = CY; g.beginPath(); g.arc(151, 62, 5, 0, 7); g.fill(); }); tile(g, 177, 62, 0, () => { g.fillStyle = STEEL; g.fillRect(170, 57, 14, 10); g.fillStyle = '#111'; for (let i = 0; i < 3; i++) g.fillRect(172, 59 + i * 2.5, 10, 1); }); } } },
    // plus, the wing, then the slider: it stretches, and he flies like a plane
    plane: { loop: 6.4, way: [[0, 110, 104], [.7, 151, 34], [.9, 151, 34, 1], [1.2, 151, 34], [2, 148, 62], [2.2, 148, 62, 1], [3.6, 182, 62, 1], [3.7, 182, 62], [4.6, 150, 108], [6.4, 110, 104]],
      draw(g, k) { bg(g); const on = k > .9, L = 14 + 24 * ease((k - 2.2) / 1.4), f = ease((k - 4.2) / .7), wing = s => { g.fillStyle = '#b3261e'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(8 * s, -45); g.lineTo((10 + L) * s, -40); g.lineTo((10 + L) * s, -35); g.lineTo(8 * s, -30); g.closePath(); g.fill(); g.stroke(); };
        g.save(); g.translate(64 + f * 6, 104 - f * 46); g.rotate(f * 1.35); g.translate(0, f * 34); g.scale(1.3, 1.3); if (on) { wing(1); wing(-1); } suit(g, 0, 0, 1, { plates: NAVY, jets: f > .3 }); g.restore(); if (f < .2) stand(g, 64, 108);
        if (f > .5) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { const x = (i * 47 - k * 160) % 130; g.beginPath(); g.moveTo((x + 130) % 130, 14 + i * 24); g.lineTo((x + 130) % 130 + 14, 14 + i * 24); g.stroke(); } }
        box(g, 134, 6, 60, 74); key(g, 'presets', 151, 14, false, 25, 11); key(g, 'add', 178, 14, true, 25, 11); tile(g, 151, 34, k > .9 && k < 1.6, () => { g.fillStyle = '#b3261e'; g.beginPath(); g.moveTo(143, 28); g.lineTo(159, 32); g.lineTo(159, 36); g.lineTo(143, 41); g.fill(); }); tile(g, 177, 34, 0, () => { g.strokeStyle = STEEL; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57; g.beginPath(); g.moveTo(177, 35); g.lineTo(177 + Math.cos(a) * 8, 35 + Math.sin(a) * 8); g.stroke(); } });
        if (on) { icon(g, 'wide', 141, 53, 9, CY); g.strokeStyle = '#2a6f8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(144, 62); g.lineTo(188, 62); g.stroke(); g.fillStyle = CY; g.beginPath(); g.arc(148 + 34 * ease((k - 2.2) / 1.4), 62, 4, 0, 7); g.fill(); } } },
    // tap a piece, then a color
    color: { loop: 5.6, way: [[0, 110, 104], [.8, 66, 40], [1, 66, 40, 1], [1.3, 66, 40], [2.1, 150, 50], [2.3, 150, 50, 1], [2.6, 150, 50], [3.4, 164, 66], [3.6, 164, 66, 1], [3.9, 164, 66], [5, 110, 104], [5.6, 110, 104]],
      draw(g, k) { bg(g); const n = k < 2.3 ? 0 : k < 3.6 ? 1 : 2, C = [STEEL, '#b3261e', '#f0c419'][n]; helm(g, 76, 66, 1.2); g.beginPath(); [[54, 38], [76, 30], [98, 38], [92, 49], [76, 44], [60, 49]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = C; g.fill(); g.strokeStyle = k > 1 && k < 4.6 ? CY : 'rgba(0,0,0,.5)'; g.lineWidth = k > 1 && k < 4.6 ? 2 : 1; g.stroke();
        if (k > 1.05) { box(g, 134, 20, 60, 62); [['#b9c0c8', 150, 34], ['#c48a4a', 164, 34], ['#2b2e33', 178, 34], ['#b3261e', 150, 50], ['#2f6fd1', 164, 50], ['#5b6236', 178, 50], ['#f1f1ee', 150, 66], ['#f0c419', 164, 66], ['#6c3fb0', 178, 66]].forEach(([c, x, y]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.strokeStyle = c === C ? '#fff' : 'rgba(255,255,255,.25)'; g.lineWidth = c === C ? 2 : 1; g.stroke(); }); } } },
    // a colour, then the way it glows; then he fires and they all flare
    lights: { loop: 6.8, way: [[0, 110, 106], [.7, 172, 32], [.9, 172, 32, 1], [1.2, 172, 32], [2, 184, 60], [2.2, 184, 60, 1], [2.5, 184, 60], [4.2, 172, 98], [4.4, 172, 98, 1], [5.5, 172, 98, 1], [5.6, 172, 98], [6.8, 110, 106]],
      draw(g, k) {
        bg(g); stand(g, 60, 108); const L = k < .9 ? CY : '#5dff8a', run = k > 2.2, hot = Math.max(0, Math.min(1, k < 4.4 ? 0 : k < 5.5 ? 1 : 1 - (k - 5.5) * 3)); suit(g, 60, 104, 1.45, { plates: NAVY, light: L });
        for (const [x, y] of [[-7, -6], [7, -6], [-7, -20], [7, -20], [-19, -44], [19, -44], [-17, -58], [17, -58], [0, -69]]) { const h = -y / 80, t = k * .75 - h, v = Math.max(hot, run ? .15 + .85 * Math.pow(.5 + .5 * Math.cos((t - Math.floor(t)) * 6.283), 4) : 1), r = 5 + 8 * v + hot * 5, q = g.createRadialGradient(60 + x, 104 + y, 0, 60 + x, 104 + y, r); q.addColorStop(0, '#fff'); q.addColorStop(.25, L); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = v; g.fillStyle = q; g.fillRect(60 + x - r, 104 + y - r, r * 2, r * 2); } g.globalAlpha = 1;
        if (hot) { g.fillStyle = L; for (let i = 0; i < 2; i++) { const p = (k * 1.6 + i / 2) % 1; g.fillRect(84 + p * 60, 56, 9, 2.5); } }
        box(g, 116, 18, 80, 58); ['#4fe3ff', '#ffb02e', '#ff4040', '#5dff8a'].forEach((c, i) => { const on = c === L; g.fillStyle = c; g.beginPath(); g.arc([128, 143, 158, 173][i], 32, 5.5, 0, 7); g.fill(); g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.25)'; g.lineWidth = on ? 2 : 1; g.stroke(); });
        ['steady', 'pulse', 'blink', 'chase'].forEach((b, i) => { const x = 128 + i * 18.6, on = run ? i === 3 : i === 0; g.beginPath(); g.roundRect(x - 8, 52, 16, 16, 4); g.fillStyle = '#101a28'; g.fill(); g.strokeStyle = on ? CY : '#2a4a5e'; g.lineWidth = on ? 2 : 1; g.stroke(); icon(g, 'beat-' + b, x, 60, 12, L); });
        if (k > 3.6) round(g, 172, 98, 13, '#c0392b', STR.btnFire, hot === 1);
      } },
    // each tap on the barrel adds one; then it fires every way at once
    weapons: { loop: 6, way: [[0, 110, 104], [.7, 151, 38], ...[.9, 1.4, 1.9, 2.4, 2.9, 3.4].flatMap(t => [[t, 151, 38, 1], [t + .25, 151, 38]]), [4.3, 120, 104], [6, 110, 104]],
      draw(g, k) { bg(g); const n = 2 + [.9, 1.4, 1.9, 2.4, 2.9, 3.4].filter(t => t <= k).length, out = k > 4.4 ? (k - 4.4) * 62 : -1, order = [0, 4, 2, 6, 1, 5, 3, 7];
        for (let i = 0; i < n; i++) { const a = order[i] * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), X = 72, Y = 62; g.strokeStyle = STEEL; g.lineWidth = 6; g.beginPath(); g.moveTo(X + c * 16, Y + s * 16); g.lineTo(X + c * 34, Y + s * 34); g.stroke(); g.strokeStyle = '#5d636c'; g.lineWidth = 8; g.beginPath(); g.moveTo(X + c * 31, Y + s * 31); g.lineTo(X + c * 35, Y + s * 35); g.stroke(); if (out >= 0) { g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(X + c * (38 + out), Y + s * (38 + out), 3, 0, 7); g.fill(); } }
        g.fillStyle = '#b3261e'; g.beginPath(); g.arc(72, 62, 20, 0, 7); g.fill(); g.strokeStyle = STEEL; g.lineWidth = 2; g.stroke();
        box(g, 134, 6, 60, 82); key(g, 'presets', 151, 16, false, 25, 13); key(g, 'add', 178, 16, true, 25, 13); tile(g, 151, 38, k > .9 && k < 3.7, () => { g.fillStyle = STEEL; g.fillRect(143, 35, 14, 6); g.fillStyle = '#5d636c'; g.fillRect(155, 33.5, 4, 9); }); tile(g, 177, 38, 0, () => { g.fillStyle = CY; g.fillRect(168, 36, 17, 4); }); tile(g, 151, 62, 0, () => { g.fillStyle = STEEL; g.beginPath(); g.moveTo(145, 69); g.lineTo(156, 55); g.lineTo(158, 58); g.lineTo(148, 70); g.fill(); }); tile(g, 177, 62, 0, () => { g.strokeStyle = '#2f8a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(170, 62); g.lineTo(178, 62); g.moveTo(180, 56); g.lineTo(184, 53); g.lineTo(184, 71); g.lineTo(180, 68); g.closePath(); g.stroke(); }); } },
    // the paw, then a piece at a time
    buddy: { loop: 5.8, way: [[0, 110, 104], [.7, 175, 79], [.9, 175, 79, 1], [1.2, 175, 79], [1.9, 148, 34], [2.1, 148, 34, 1], [2.4, 148, 34], [2.9, 174, 34], [3.1, 174, 34, 1], [3.4, 174, 34], [3.9, 148, 58], [4.1, 148, 58, 1], [4.4, 148, 58], [5.8, 110, 104]],
      draw(g, k) { bg(g); const up = ease((k - 4.4) / 1) * 24; stand(g, 66, 100); corgi(g, 62, 97 - up, 1.7, { helm: k > 2.1, vest: k > 3.1, jet: k > 4.1 });
        if (k < 1.1) panel(g, k > .85 && 'corgi'); else { box(g, 131, 18, 61, 56); tile(g, 148, 34, k > 2.1, () => { g.fillStyle = NAVY; g.strokeStyle = CY; g.beginPath(); g.arc(148, 38, 7, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); }); tile(g, 174, 34, k > 3.1, () => { g.fillStyle = NAVY; g.strokeStyle = CY; g.lineWidth = 1; g.beginPath(); g.roundRect(167, 29, 14, 10, 3); g.fill(); g.stroke(); }); tile(g, 148, 58, k > 4.1, () => { g.fillStyle = STEEL; g.beginPath(); g.roundRect(144, 54, 11, 5, 2); g.fill(); g.fillStyle = CY; g.beginPath(); g.moveTo(144, 54); g.lineTo(138, 57); g.lineTo(144, 59); g.fill(); }); } } },
    // the hammer: the arm turns the blue outline into metal
    build: { loop: 5, way: [[0, 110, 80], [.8, 148, 104], [1, 148, 104, 1], [1.3, 148, 104], [2, 120, 84], [5, 110, 80]],
      draw(g, k) { bg(g); stand(g, 66, 106); const done = k > 3; suit(g, 66, 102, 1.45, { plates: NAVY, wire: new Set(done ? [] : ['chest']) }); const r = ease((k - 1.2) / .8), b = ease((k - 3.2) / .8); if (k > 1.2) arm(g, 66 + 30 * (1 - r) + 60 * b, 47 - 40 * (1 - r) - 40 * b); if (k > 2 && k < 3.1) sparks(g, 68, 47, k); if (k > 3 && k < 3.4) { g.fillStyle = `rgba(255,255,255,${(3.4 - k)})`; g.beginPath(); g.arc(66, 47, 20, 0, 7); g.fill(); }
        key(g, 'build', 148, 104, k > .95 && k < 3, 24, 18); key(g, 'test', 176, 104, false, 24, 18); } },
    // too heavy: it only hops. More jets, and it flies
    lift: { loop: 6, way: [[0, 110, 104], [1.6, 151, 40], ...[1.8, 2.5, 3.2].flatMap(t => [[t, 151, 40, 1], [t + .3, 151, 40]]), [4.2, 122, 104], [6, 110, 104]],
      draw(g, k) { bg(g); const n = [1.8, 2.5, 3.2].filter(t => t <= k).length, y = k < 1.4 ? Math.max(0, Math.sin(k / .7 * Math.PI)) * 7 : ease((k - 3.5) / 2) * 34; suit(g, 58, 108 - y, 1.2, { plates: '#6d7076', helmet: 2, jets: n > 2 || (k < 1.4 && y > 1), core: n > 0 });
        icon(g, 'kg', 98, 38, 11, '#ff8a6a'); g.fillStyle = '#1a2130'; g.fillRect(94, 47, 9, 56); g.fillStyle = '#d33a2c'; g.fillRect(94, 47 + 56 * .35, 9, 56 * .65); icon(g, 'lift', 114, 38, 11, CY); g.fillStyle = '#1a2130'; g.fillRect(110, 47, 9, 56); const l = .25 + n * .22; g.fillStyle = l > .65 ? '#55ff7a' : CY; g.fillRect(110, 47 + 56 * (1 - l), 9, 56 * l);
        box(g, 134, 24, 34, 34); tile(g, 151, 40, n > 0 && k < 3.6, () => { g.fillStyle = STEEL; g.fillRect(146, 33, 10, 7); g.fillStyle = CY; g.beginPath(); g.moveTo(146, 40); g.lineTo(156, 40); g.lineTo(151, 48); g.fill(); }); } },
    // the burst: everything flies apart; tap a piece to work on it
    explode: { loop: 5.6, way: [[0, 110, 80], [.7, 176, 104], [.9, 176, 104, 1], [1.2, 176, 104], [2.6, 78, 14], [2.8, 78, 14, 1], [3.2, 78, 14], [4.4, 120, 90], [5.6, 110, 80]],
      draw(g, k) { bg(g); const big = ease((k - 3.1) / .5); if (big > .4) { helm(g, 90, 62, .3 + big * .85); return; } stand(g, 74, 110); const e = ease((k - 1) / .8), parts = [[0, -54, 0, -13, 14, 14], [0, -38, 0, 0, 20, 18], [-12, -42, -16, -6, 9, 7], [12, -42, 16, -6, 9, 7], [-5, -12, -12, 4, 8, 20], [5, -12, 12, 4, 8, 20]];
        g.save(); g.translate(74, 104); g.scale(1.35, 1.35); plate(g, 0, -36, 18, 22, DARK); for (const [x, y, dx, dy, w, h] of parts) { const px = x + dx * e, py = y + dy * e; if (e > .1) { g.strokeStyle = 'rgba(79,227,255,.6)'; g.lineWidth = .6; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); } plate(g, px, py, w, h, NAVY); if (y === -54) { g.fillStyle = CY; g.fillRect(px - 4, py - 1, 3, 2); g.fillRect(px + 1, py - 1, 3, 2); } } g.restore(); key(g, 'explode', 176, 104, k > .85 && k < 1.4, 24, 18); } },
    // the stick walks, Fly held goes up, Fire shoots
    hall: { loop: 6.4, way: [[0, 24, 98, 1], [.3, 30, 98, 1], [1.8, 30, 98, 1], [1.85, 30, 98], [2.5, 184, 92, 1], [3.9, 184, 92, 1], [3.95, 184, 92], [4.5, 160, 106], [4.6, 160, 106, 1], [5, 160, 106], [6.4, 90, 112]],
      draw(g, k) { hall(g); const x = 48 + ease((k - .2) / 1.7) * 34, fly = k > 2.5 && k < 3.95, y = 86 - (k < 2.5 ? 0 : ease((k - 2.5) / 1.2) * 28); const ang = k > 5.2 ? Math.min(1.57, (k - 5.2) * 6) : 0; target(g, 150, 40, ang); suit(g, x, y, .8, { plates: NAVY, jets: k > 2.5 }); if (k > 4.6 && k < 5.2) { const p = (k - 4.6) / .6; g.fillStyle = '#ffd34a'; g.fillRect(x + 12 + (148 - x - 12) * p - 3, y - 28 + (30 - y + 28) * p, 7, 2.5); }
        g.fillStyle = 'rgba(79,227,255,.18)'; g.strokeStyle = CY; g.lineWidth = 1.5; g.beginPath(); g.arc(24, 98, 15, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#d7e6ee'; g.beginPath(); g.arc(k < 1.85 ? 24 + 6 * ease(k / .3) : 24, 98, 7, 0, 7); g.fill(); round(g, 184, 92, 12, '#1f8a5a', STR.btnFly, fly); round(g, 160, 106, 11, '#b8402e', STR.btnFire, k > 4.6 && k < 5); } },
    // the robot's button, one from the row, then a slider: it grows
    foes: { loop: 6.4, way: [[0, 110, 104], [.7, 122, 104], [.9, 122, 104, 1], [1.2, 122, 104], [2, 163, 22], [2.2, 163, 22, 1], [2.5, 163, 22], [3.2, 142, 62], [3.4, 142, 62, 1], [4.6, 180, 62, 1], [4.7, 180, 62], [5.6, 120, 108], [6.4, 110, 104]],
      draw(g, k) { bg(g); const fly = k > 2.2, big = 1 + ease((k - 3.4) / 1.2) * .45, bot = (x, y, s, c, w) => { g.save(); g.translate(x, y); g.scale(s, s); robot(g, 0, 0); g.fillStyle = c; g.fillRect(-9, -34, 18, 14); g.fillRect(-6, -44, 12, 5); if (w) { g.strokeStyle = STEEL; g.lineWidth = 2; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(9 * q, -32); g.lineTo(24 * q, -38); g.stroke(); const r = 9 * Math.abs(Math.cos(k * 20)); g.beginPath(); g.moveTo(24 * q - r, -41); g.lineTo(24 * q + r, -41); g.stroke(); } } g.restore(); };
        if (k < 1.1) { stand(g, 60, 106); suit(g, 60, 102, 1.3, { plates: NAVY }); key(g, 'foe', 122, 104, k > .85, 24, 18); key(g, 'test', 150, 104, false, 24, 18); return; }
        bot(66, 100 - (fly ? 14 + Math.sin(k * 4) * 3 : 0), 1.02 * big, fly ? '#7fb8e6' : GOLD, fly); box(g, 124, 6, 70, 84); tile(g, 139, 22, !fly, () => bot(139, 31, .36, GOLD)); tile(g, 163, 22, fly, () => bot(163, 31, .36, '#7fb8e6', 1)); tile(g, 139 + 0, 44, 0, () => bot(139, 53, .36, '#5b6236')); tile(g, 163, 44, 0, () => bot(163, 53, .36, '#1d1f23'));
        g.strokeStyle = '#2a6f8a'; g.lineWidth = 2; for (const y of [62, 76]) { g.beginPath(); g.moveTo(142, y); g.lineTo(188, y); g.stroke(); } icon(g, 'wide', 132, 62, 9, CY); icon(g, 'fast', 132, 76, 9, CY); g.fillStyle = CY; g.beginPath(); g.arc(142 + 38 * ease((k - 3.4) / 1.2), 62, 4, 0, 7); g.arc(156, 76, 4, 0, 7); g.fill(); } },
    // zombies, and a friend who's down: stand close and his bar fills
    horde: { loop: 6.6, way: [[0, 24, 98], [.6, 24, 98, 1], [1, 30, 98, 1], [2.2, 30, 98, 1], [2.3, 30, 98], [3, 90, 114], [6.6, 24, 98]],
      draw(g, k) {
        g.fillStyle = '#17223a'; g.fillRect(0, 0, 200, 120); g.fillStyle = '#cfdcff'; g.beginPath(); g.arc(168, 20, 9, 0, 7); g.fill(); g.fillStyle = '#17223a'; g.beginPath(); g.arc(164, 17, 8, 0, 7); g.fill(); g.fillStyle = '#33452f'; g.fillRect(0, 70, 200, 50);
        const near = ease((k - .7) / 1.5), help = Math.max(0, Math.min(1, (k - 2.3) / 1.9)), up = k > 4.2, hx = 40 + near * 34;
        const zom = (x, y, s, seed, off) => { g.save(); g.translate(x, y); g.scale(s, s); const w = Math.sin(k * 4 + seed); g.rotate(w * .07 + .1); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#2b2f3a'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 3, -18); g.lineTo(q * 4 + q * w * 4, 0); g.stroke(); } g.fillStyle = seed % 2 ? '#7d6a35' : '#4c5a44'; g.beginPath(); g.roundRect(-8, -36, 16, 20, 4); g.fill(); g.strokeStyle = '#8fa283'; g.lineWidth = 4; for (const q of off ? [1] : [0, 5]) { g.beginPath(); g.moveTo(-5, -32 + q); g.lineTo(-20, -30 + q + w * 2); g.stroke(); } g.fillStyle = '#8fa283'; g.beginPath(); g.ellipse(-1, -43, 6, 7.5, 0, 0, 7); g.fill(); g.fillStyle = '#ffe9a0'; g.fillRect(-5, -45, 2.5, 2.5); g.fillRect(-.5, -45, 2.5, 2.5); g.restore(); };
        zom(190 - k * 3, 84, .8, 1); zom(172 - k * 4, 96, 1, 2, k > 5.2); zom(196 - k * 2, 104, 1.05, 5);
        g.strokeStyle = '#ffd23e'; g.lineWidth = 2.5; if (!up) { g.beginPath(); g.ellipse(100, 98, 36, 11, 0, 0, 7); g.stroke(); }
        suit(g, hx, 100, .9, { plates: NAVY }); if (up) suit(g, 104, 100, .9, { plates: '#b3261e' }); else { g.save(); g.translate(120, 97); g.rotate(-Math.PI / 2); suit(g, 0, 0, .8, { plates: '#b3261e' }); g.restore(); }
        if (!up || k < 5) { g.fillStyle = '#0b131e'; g.fillRect(82, 34, 40, 6); g.fillStyle = CY; g.fillRect(83, 35, 38 * (up ? 1 : help), 4); }
        if (k > 4.8) for (let i = 0; i < 2; i++) { const p = ((k - 4.8) * 1.5 + i / 2) % 1; g.fillStyle = '#ffd34a'; g.fillRect(116 + p * 36, 66, 7, 2.5); }
      } },
    // hold Shield: the robot's shot goes back where it came from
    shield: { loop: 5, way: [[0, 130, 112], [.8, 172, 104], [.9, 172, 104, 1], [3.6, 172, 104, 1], [3.7, 172, 104], [5, 130, 112]],
      draw(g, k) { hall(g); const up = k > .9 && k < 3.6, off = k > 2.9; suit(g, 50, 92, 1.05, { plates: NAVY, shield: up }); if (!up) { g.fillStyle = '#2f6fd1'; g.beginPath(); g.ellipse(33, 62, 3, 9, 0, 0, 7); g.fill(); } robot(g, 130, 88, off); let bx = null; if (k > 1.2 && k < 2.1) bx = 114 - (k - 1.2) / .9 * 82; else if (k >= 2.1 && k < 2.9) bx = 32 + (k - 2.1) / .8 * 86; if (bx != null) { g.fillStyle = ORANGE; g.beginPath(); g.arc(bx, 54, 3.5, 0, 7); g.fill(); } if (k > 2.05 && k < 2.35) sparks(g, 30, 54, k);
        if (off) { const p = Math.min(1, k - 2.9); g.fillStyle = '#22262d'; g.save(); g.translate(112 - p * 10, 60 + p * p * 30); g.rotate(p * 5); g.fillRect(-2, -6, 5, 13); g.restore(); } round(g, 172, 104, 13, '#2f5fb8', STR.btnShield, up); } },
    // the crossed swords, a code, a friend, and off you go
    battle: { loop: 6.6, way: [[0, 110, 104], [.7, 122, 104], [.9, 122, 104, 1], [1.2, 122, 104], [2, 138, 98], [2.2, 138, 98, 1], [2.5, 138, 98], [4, 120, 116], [6.6, 110, 104]],
      draw(g, k) { if (k < 1.1) { bg(g); stand(g, 60, 106); suit(g, 60, 102, 1.3, { plates: NAVY }); key(g, 'arena', 122, 104, k > .85, 24, 18); key(g, 'test', 150, 104, false, 24, 18); return; }
        if (k < 3.4) { bg(g); box(g, 34, 10, 132, 100); g.fillStyle = '#e8f6ff'; g.font = '700 8px Lexend, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(STR.battle, 100, 24); if (k > 2.2) { g.fillStyle = CY; g.font = '800 22px Lexend, sans-serif'; g.fillText('K7M4PX'.slice(0, Math.min(6, 1 + Math.floor((k - 2.2) * 9))).split('').join(' '), 100, 60); } else { [['#5f9446', 62], ['#8f9462', 100], ['#6a6d70', 138]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x - 15, 38, 30, 30); g.fillStyle = '#e8f6ff'; g.fillRect(x - 8, 50, 7, 3); g.fillRect(x + 2, 56, 7, 3); }); } g.fillStyle = k > 2.15 && k < 2.6 ? '#fff' : CY; g.beginPath(); g.roundRect(112, 90, 46, 14, 4); g.fill(); g.fillStyle = '#06202b'; g.font = '700 7px Lexend, sans-serif'; g.fillText(STR.foeGo, 135, 97.5); return; }
        g.fillStyle = '#9fcbea'; g.fillRect(0, 0, 200, 70); g.fillStyle = '#5f9446'; g.fillRect(0, 62, 200, 58); const q = ease((k - 3.4) / .8), sx = 34 + ease((k - 4.4) / 1.4) * 34; suit(g, sx, 100, .95, { plates: NAVY }); suit(g, 214 - q * 42, 100, .95, { plates: '#b3261e', shield: true }); for (const [x, y, c] of [[88, 84, '#2f6fd1'], [112, 96, '#f0c419'], [140, 82, '#d33a2c']]) { g.fillStyle = c; g.beginPath(); g.roundRect(x - 13, y - 15, 26, 17, 6); g.fill(); g.fillStyle = '#f6f1e6'; g.fillRect(x - 13, y - 8, 26, 3); }
        if (k > 4.4) for (let i = 0; i < 3; i++) { const p = ((k - 4.4) * 1.3 + i / 3) % 1; g.fillStyle = '#ffd34a'; g.fillRect(sx + 12 + p * (158 - sx), 64, 7, 2.5); } } },
    // Send makes a link; opened on the other one, the suit is there too
    send: { loop: 6, way: [[0, 60, 112], [.8, 50, 92], [1, 50, 92, 1], [1.3, 50, 92], [2.6, 158, 92], [2.8, 158, 92, 1], [3.1, 158, 92], [4.4, 120, 114], [6, 60, 112]],
      draw(g, k) { bg(g); g.strokeStyle = '#5b7080'; g.lineWidth = 2; for (const [x, y, w, h] of [[14, 14, 72, 90], [134, 22, 48, 82]]) { g.fillStyle = '#0b131e'; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); g.stroke(); } suit(g, 50, 78, .9, { plates: '#b3261e' }); g.fillStyle = k > .95 && k < 1.5 ? CY : '#1f8a5a'; g.beginPath(); g.roundRect(34, 85, 32, 13, 4); g.fill(); g.fillStyle = '#fff'; g.font = '700 7px Lexend, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(STR.rackSend, 50, 92);
        const q = ease((k - 1.3) / 1), here = ease((k - 3) / .5), lx = 50 + 108 * q, ly = 92 - Math.sin(q * Math.PI) * 50; if (k > 1.3 && k < 3) { g.strokeStyle = CY; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(lx + s * 5 - 6, ly - 4, 12, 8, 4); g.stroke(); } } if (here > 0) { g.globalAlpha = here; suit(g, 158, 96, .9 * (.7 + .3 * here), { plates: '#b3261e' }); g.globalAlpha = 1; } } },
  };
  // the hand goes on top of its scene, and it's all drawn at twice the size
  const pages = () => STR.book.pages.map(p => { const s = SCENES[p.id]; return { ...p, loop: s.loop, draw(g, k) { g.save(); g.scale(2, 2); s.draw(g, k); hand(g, s.way, k); g.restore(); } }; });
  return { pages, suit, SCENES };
})();
