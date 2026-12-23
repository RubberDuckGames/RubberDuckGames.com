// Armor Lab: How to play, the picture book (RDG.book, the 6 Dec standard).
// Seven little scenes, one line each, drawn flat on a 200 x 120 canvas in
// the lab's own colours: a suit seen from the front, built of the same
// plates the 3D one is. Flat, not 3D, so the book opens at once even before
// the 3D has loaded (from the title card).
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
  // a fingertip
  function hand(g, x, y) { g.fillStyle = '#e8c9a8'; g.strokeStyle = '#5a3d28'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - 4, y - 1, 8, 22, 4); g.fill(); g.stroke(); }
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

  const pages = () => STR.book.pages.map((p, i) => ({ ...p, ...SCENES[i] }));
  const SCENES = [
    // Pieces: the helmet changes shape, the tile picked moves along
    { loop: 3, draw(g, k) { bg(g); stand(g, 70, 104); const h = Math.floor(k) % 3; suit(g, 70, 100, 1.4, { helmet: h, plates: NAVY });
      for (let i = 0; i < 3; i++) { const x = 130 + i * 22, y = 40; g.fillStyle = i === h ? CY : '#1a2130'; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = i === h ? BG : STEEL; g.beginPath(); if (i === 1) g.rect(x - 5, y - 5, 10, 10); else if (i === 2) g.roundRect(x - 5, y - 6, 10, 12, 2); else g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); } } },
    // Draw: a finger draws on the helmet, and the outline rises into a plate
    { loop: 3.2, draw(g, k) { bg(g); const P = [[84, 30], [116, 30], [126, 46], [100, 54], [74, 46]], up = ease((k - 1.9) / .4);
      plate(g, 100, 62, 66, 74, NAVY, false, 30); plate(g, 100, 72, 46, 14, '#0b1220', false, 6);
      const n = Math.min(1, k / 1.6) * P.length, at = i => { const a = P[Math.floor(i) % 5], b = P[(Math.floor(i) + 1) % 5], q = i % 1; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
      if (up > 0) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + 1, y + 3 * up)); g.fill(); g.fillStyle = STEEL; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y - 2 * up)); g.fill(); }
      else { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(...P[0]); for (let i = 0; i <= n; i += .1) g.lineTo(...at(i)); g.stroke(); const [x, y] = at(n); hand(g, x, y); } } },
    // Push and pull: held, the helmet swells out under the finger
    { loop: 3.2, draw(g, k) { bg(g); const o = k < 1.5 ? ease(k / 1.4) : 1 - ease((k - 1.7) / 1.3), x = 100 + 33 + 22 * o;
      g.fillStyle = NAVY; g.beginPath(); g.moveTo(67, 100); g.quadraticCurveTo(62, 26, 100, 25); g.quadraticCurveTo(133, 26, 133, 46); g.quadraticCurveTo(x + 6 * o, 62, 133, 80); g.lineTo(130, 100); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
      plate(g, 88, 62, 30, 12, '#0b1220', false, 5); const cx = 133 + 14 * o; g.strokeStyle = CY; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, 62, 4, 14, 0, 0, 7); g.stroke();
      const s = k < 1.5 ? 1 : -1; g.beginPath(); g.moveTo(cx + 14 - 8 * s, 62); g.lineTo(cx + 14 + 8 * s, 62); g.moveTo(cx + 14 + 3 * s, 57); g.lineTo(cx + 14 + 8 * s, 62); g.lineTo(cx + 14 + 3 * s, 67); g.stroke(); hand(g, cx, 66); } },
    // Weapons: a ball grows barrels, then fires every way at once
    { loop: 3.6, draw(g, k) { bg(g); const n = Math.min(8, Math.floor(k / .22)), out = k > 2.1 ? (k - 2.1) * 70 : -1;
      for (let i = 0; i < n; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.strokeStyle = STEEL; g.lineWidth = 6; g.beginPath(); g.moveTo(100 + c * 16, 60 + s * 16); g.lineTo(100 + c * 34, 60 + s * 34); g.stroke(); g.strokeStyle = '#5d636c'; g.lineWidth = 8; g.beginPath(); g.moveTo(100 + c * 31, 60 + s * 31); g.lineTo(100 + c * 35, 60 + s * 35); g.stroke(); if (out >= 0) { g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(100 + c * (38 + out), 60 + s * (38 + out), 3, 0, 7); g.fill(); } }
      g.fillStyle = NAVY; g.beginPath(); g.arc(100, 60, 20, 0, 7); g.fill(); g.strokeStyle = STEEL; g.lineWidth = 2; g.stroke(); } },
    // Build: the chest is a blueprint until the arm has fitted it
    { loop: 3.6, draw(g, k) { bg(g); stand(g, 90, 104); const done = k > 2.4; suit(g, 90, 100, 1.4, { plates: NAVY, wire: new Set(done ? [] : ['chest']) });
      const reach = ease((k - .4) / 1), back = ease((k - 2.6) / .8), tx = 90 + 14 * (1 - reach) + 60 * back, ty = 47 - 30 * (1 - reach) - 30 * back;
      arm(g, tx, ty); if (k > 1.4 && k < 2.5) sparks(g, 92, 47, k); } },
    // Layers: under, then armor, then extras
    { loop: 4, draw(g, k) { bg(g); stand(g, 100, 104); const n = Math.min(3, Math.floor(k / 1.2) + 1);
      suit(g, 100, 100, 1.4, { plates: n >= 2 ? STEEL : false, cape: n >= 3, helmet: 2, core: false });
      for (let i = 0; i < 3; i++) { g.fillStyle = i < n ? CY : '#1a2130'; g.fillRect(20, 30 + i * 18, 12, 12); } } },
    // Lift: the heavy one hops and falls back; the light one flies
    { loop: 3, draw(g, k) { bg(g);
      const hop = Math.max(0, Math.sin(Math.min(1, k / .8) * Math.PI)) * 10, up = ease(k / 2.4) * 50;
      suit(g, 55, 104 - hop, 1.2, { plates: '#6d7076', helmet: 2, jets: k < .8, core: false });
      suit(g, 145, 104 - up, 1, { plates: NAVY, jets: true });
      bar(g, 30, 112, 50, .9, '#d33a2c'); bar(g, 30, 4, 50, .5, CY);
      bar(g, 120, 112, 50, .35, '#d33a2c'); bar(g, 120, 4, 50, .9, CY); } },
    // Explode: the pieces fly apart with tags, and snap back
    { loop: 4, draw(g, k) { bg(g); stand(g, 100, 108); const e = ease(k < 2 ? k / 1 : (4 - k) / 1) * 1;
      const parts = [[0, -54, 0, -18, 14, 14], [0, -38, 0, 0, 20, 18], [-12, -42, -16, -6, 9, 7], [12, -42, 16, -6, 9, 7], [-5, -12, -10, 10, 8, 20], [5, -12, 10, 10, 8, 20]];
      g.save(); g.translate(100, 104); g.scale(1.3, 1.3);
      plate(g, 0, -36, 18, 22, DARK);
      for (const [x, y, dx, dy, w, h] of parts) { const px = x + dx * e, py = y + dy * e; plate(g, px, py, w, h, NAVY); if (e > .5) { g.strokeStyle = 'rgba(79,227,255,.6)'; g.lineWidth = .6; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.fillStyle = CY; g.fillRect(px + w / 2 + 1, py - 2, 8, 4); } }
      g.restore(); } },
    // Test hall: fly past, fire, the target falls
    { loop: 3.2, draw(g, k) { g.fillStyle = '#3a414c'; g.fillRect(0, 0, 200, 120); g.fillStyle = '#4a515c'; g.fillRect(0, 96, 200, 24); g.fillStyle = '#cfe6ff'; for (let x = 10; x < 200; x += 40) g.fillRect(x, 8, 22, 3);
      const sx = 30 + k * 20, sy = 90 - ease(k / 1.2) * 40; suit(g, sx, sy, .8, { plates: NAVY, jets: true });
      const hit = k > 1.8, ang = hit ? Math.min(Math.PI / 2, (k - 1.8) * 6) : 0;
      g.fillStyle = '#2b3038'; g.fillRect(158, 60, 3, 36);
      g.save(); g.translate(159, 60); g.rotate(ang); g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(0, -10, 10, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f6f1e6'; g.beginPath(); g.arc(0, -10, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(0, -10, 3, 0, Math.PI * 2); g.fill(); g.restore();
      if (k > 1.2 && k < 1.8) { const p = (k - 1.2) / .6, x0 = sx + 10, y0 = sy - 30; g.fillStyle = '#ffd34a'; g.fillRect(x0 + (159 - x0) * p - 3, y0 + (50 - y0) * p - 1, 6, 2); } } },
    // Shield: the robot's shot bounces back and knocks its arm off
    { loop: 3.4, draw(g, k) { g.fillStyle = '#3a414c'; g.fillRect(0, 0, 200, 120); g.fillStyle = '#4a515c'; g.fillRect(0, 96, 200, 24);
      suit(g, 50, 96, 1.1, { plates: NAVY, shield: true });
      const off = k > 2.2; robot(g, 160, 96, off);
      let bx = null; if (k > .5 && k < 1.4) bx = 145 - (k - .5) / .9 * 115; else if (k >= 1.4 && k < 2.2) bx = 30 + (k - 1.4) / .8 * 115;
      if (bx != null) { g.fillStyle = ORANGE; g.beginPath(); g.arc(bx, 56, 3.5, 0, Math.PI * 2); g.fill(); }
      if (k > 1.35 && k < 1.6) sparks(g, 30, 56, k);
      if (off) { const p = k - 2.2; g.fillStyle = '#22262d'; g.save(); g.translate(140 - p * 10, 63 + p * p * 30); g.rotate(p * 5); g.fillRect(-2, -6, 5, 13); g.restore(); } } },
  ];
  return { pages, suit };
})();
