'use strict';
// Math Force: How to play, the picture book (RDG.book, the standard in
// shared/DESIGN-howto.md, Armor Lab's book the model). Built 23 Dec: until
// then the only help was the ? bar of keys, which opened by itself the first
// time each file started and said nothing about the town, the glitch or the
// reloads. Each page is a small copy of the real screen, drawn with the
// game's own draw(), drawTown() and drawPlayer(), with the stick and the
// game's own round Use, Wrench and Fire buttons where a phone has them, and
// a hand that presses them. Those are its real buttons, a row of three in
// the game's cyan, not the kit's A, B and X: Math Force isn't on the controls
// standard yet, and the book shows the screen the player will see.
// Loaded after game.js, so it reads that file's functions and state.

const BOOK_STR = {
  labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
  pages: [
    { id: 'walk', title: 'Walk', text: 'Push the stick to walk around town.' },
    { id: 'glitch', title: 'Follow the glitch', text: 'Follow the purple glitch. The biggest patch is the warehouse.' },
    { id: 'goin', title: 'Go in', text: 'At the warehouse door, tap Use to go in.' },
    { id: 'fire', title: 'Fire', text: 'Tap Fire. The Debug Blaster restores the Error.' },
    { id: 'reload', title: 'Reload', text: 'Out of charge? Tap the right answer to reload.' },
    { id: 'wrench', title: 'Wrench', text: 'Armored Error? Tap Wrench up close. Then tap Fire.' },
    { id: 'use', title: 'Use', text: 'By a door, tap Use. It drops and blocks Errors.' },
    { id: 'bubbles', title: 'Bubbles', text: 'Up top: shields, charge, wrench, Math Bucks, Errors left.' },
    { id: 'town', title: 'Next town', text: 'Restore every Error. Then tap Go to town.' },
    { id: 'shop', title: 'Shops', text: 'At a shop door, tap Use. Spend your Math Bucks.' },
  ],
  restored: 'Sector 1 restored!', stats: '6 Errors restored · 4 of 4 reloads right', toTown: 'Go to town',
  reloadLbl: 'QUICK RELOAD', spend: 'Spend Math Bucks: 💰 {n}', back: 'Back to town',
};

const MFBOOK = (() => {
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  // The touch controls as the phone lays them out: the stick bottom left,
  // the buttons in a row bottom right with Fire on the end. In town Fire and
  // Wrench are hidden (hud()), so Use slides to the end, as it does there.
  const ST = [24, 95], R = 10.5, PARK = [104, 114];
  const SPOT = { use: [130, 99], wrench: [154, 99], fire: [178, 99], townUse: [178, 99] };
  const at = (p, t, down) => [t, p[0], p[1], down ? 1 : 0];
  const tap = (p, t) => [at(p, t, 1), at(p, t + .3)];
  const near = (h, p, r) => h && h.down && Math.hypot(h.x - p[0], h.y - p[1]) < r;
  function stick(g, h) {
    const on = near(h, ST, 22);
    const push = on ? [Math.max(-1, Math.min(1, (h.x - ST[0]) / 9.9)), Math.max(-1, Math.min(1, (h.y - ST[1]) / 9.9))] : [0, 0];
    RDG.book.pad(g, { stick: ST, push });
  }
  // one of the game's .tbtn buttons: a cyan circle, the icon over the word
  function btn(g, p, label, o = {}) {
    const [x, y0] = p, y = y0 + (o.on ? .6 : 0);
    if (o.ready) { g.fillStyle = 'rgba(255,201,60,.45)'; g.beginPath(); g.arc(x, y, R + 1.6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(11,18,38,.6)'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.fillStyle = o.on ? 'rgba(65,227,255,.6)' : 'rgba(65,227,255,.25)'; g.fill();
    g.strokeStyle = o.ready || o.on ? '#ffc93c' : '#41e3ff'; g.lineWidth = o.on ? 1.6 : 1; g.stroke();
    const sp = label.indexOf(' '), icon = label.slice(0, sp), word = label.slice(sp + 1);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8f1ff';
    g.font = '5px sans-serif'; g.fillText(icon, x, y - 3.4);
    let fs = 4; g.font = `800 ${fs}px Lexend, sans-serif`;
    while (g.measureText(word).width > R * 1.8 && fs > 2.6) { fs -= .2; g.font = `800 ${fs}px Lexend, sans-serif`; }
    g.fillText(word, x, y + 2.6);
  }
  // the maze's buttons; o.use is its label ('🛠 Use' until something is in reach)
  function mazeBtns(g, h, o = {}) {
    btn(g, SPOT.use, o.use || '🛠 Use', { on: near(h, SPOT.use, R + 2), ready: !!o.use });
    btn(g, SPOT.wrench, '🔧 Wrench', { on: near(h, SPOT.wrench, R + 2) });
    btn(g, SPOT.fire, '⚡ Fire', { on: near(h, SPOT.fire, R + 2) });
  }
  // the HUD's bubbles (.hud .pill), top left; hi is the one ringed in gold
  function pills(g, list, hi = -1) {
    g.font = '700 4.6px Lexend, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    let x = 4;
    list.forEach((s, i) => {
      const w = g.measureText(s).width + 7;
      g.fillStyle = 'rgba(16,26,54,.82)'; g.strokeStyle = i === hi ? '#ffc93c' : '#2b3d6e'; g.lineWidth = i === hi ? 1.4 : 1;
      g.beginPath(); g.roundRect(x, 4, w, 9, 4.5); g.fill(); g.stroke();
      g.fillStyle = '#e8f1ff'; g.fillText(s, x + 3.5, 8.8);
      x += w + 2.5;
    });
  }
  const shield = n => `🛡️ ${'■'.repeat(n)}${'□'.repeat(3 - n)}`;
  // the game's card look (.card, .btn, .btn.go)
  function card(g, x, y, w, hh) {
    g.fillStyle = '#18254a'; g.strokeStyle = '#2b3d6e'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(x, y, w, hh, 7); g.fill(); g.stroke();
  }
  function cardBtn(g, x, y, w, s, o = {}) {
    g.fillStyle = o.go ? '#41e3ff' : '#18254a'; g.strokeStyle = o.on ? '#ffc93c' : o.go ? '#41e3ff' : '#2b3d6e'; g.lineWidth = o.on ? 1.5 : 1;
    g.globalAlpha = o.dim ? .45 : 1;
    g.beginPath(); g.roundRect(x, y, w, 10, 4); g.fill(); g.stroke();
    g.fillStyle = o.go ? '#081226' : '#e8f1ff'; g.font = '700 4.2px Lexend, sans-serif'; g.textBaseline = 'middle';
    if (o.right) { g.textAlign = 'left'; g.fillText(s, x + 3, y + 5.3); g.textAlign = 'right'; g.fillText(o.right, x + w - 3, y + 5.3); }
    else { g.textAlign = 'center'; g.fillText(s, x + w / 2, y + 5.3); }
    g.globalAlpha = 1;
  }
  function words(g, s, x, y, size, col, weight = 700) {
    g.font = `${weight} ${size}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y);
  }

  // ---- drawing with the game's own code ----
  // draw() and drawTown() paint the canvas `cx` at tile size `T` from the
  // running sector `G`, so a page points all three at a canvas of its own and
  // a pretend sector while it draws, then puts the real ones back. Nothing
  // else runs in between, so the game's own frame is never mid-draw.
  const TS = 32, OFF = document.createElement('canvas');
  OFF.width = MW * TS; OFF.height = MH * TS;
  function paint(Gx, fn, now) {
    const keep = [G, T, cx, cv];
    G = Gx; T = TS; cv = OFF; cx = OFF.getContext('2d');
    try { fn(now); } finally { [G, T, cx, cv] = keep; }
  }
  // show w tiles across, centred on (x, y) on the game's screen, and return
  // where a world point lands on the page
  function blit(g, x, y, w, cam = { x: 0, y: 0 }) {
    const hh = w * .6, sx = Math.max(0, Math.min(MW - w, x - cam.x - w / 2)), sy = Math.max(0, Math.min(MH - hh, y - cam.y - hh / 2));
    g.imageSmoothingEnabled = true;
    g.drawImage(OFF, sx * TS, sy * TS, w * TS, hh * TS, 0, 0, 200, 120);
    g.imageSmoothingEnabled = false;
    return (px, py) => [(px - cam.x - sx) * 200 / w, (py - cam.y - sy) * 200 / w];
  }
  // a sector: the real MAP, its worms wriggling where they live
  const WORMS = find('W').flatMap(([x, y], i) => [0, 1].map(j => ({ x: x - .6 + j * 1.1, y: y + .4 - j * .7, a: i + j * 2.5 })));
  const err = (x, y, o = {}) => Object.assign({ x, y, armored: false, hp: 1, jit: 3 }, o);
  function sector(p, o = {}, now = 0) {
    return Object.assign({
      n: 1, errs: [], bolts: [], ebolts: [], fx: [], restored: [], worms: WORMS.map(w => Object.assign({}, w, { t: now / 1000 })),
      p: Object.assign({ aim: 0, shield: 3, hurtT: 0 }, p), fireT: 0, swingT: 0, terminalUsed: false,
      tiles: MAP.map(r => [...r]), closed: new Set(), powered: false, crate: false, gem: null,
    }, o);
  }
  function maze(g, Gx, x, y, w, now) { paint(Gx, draw, now); return blit(g, x, y, w); }
  // the towns are made once a page load: the first town, and one after a sector
  let T1 = null, T2 = null;
  const town1 = () => T1 || (T1 = makeTown(true));
  const town2 = () => T2 || (T2 = makeTown());
  function townG(tw, p, o = {}) {
    return Object.assign({}, tw, { town: true, n: 0, errs: [], worms: [], friends: [], bolts: [], ebolts: [], fx: [], restored: [],
      p: Object.assign({ aim: 0, shield: 3, hurtT: 0 }, p), cam: { x: 0, y: 0 }, swingT: 0, fireT: 0, spinT: 0, gift: false, closed: new Set(), lost: 0 }, o);
  }
  function town(g, Gx, x, y, w, now) { paint(Gx, drawTown, now); return blit(g, x, y, w, Gx.cam); }
  // sparks as the game's spark() throws them, worked out from when they began
  function sparks(x, y, c, n, dt) {
    if (dt < 0 || dt > .4) return [];
    return Array.from({ length: n }, (_, i) => { const a = i * 2.4, s = 1.5 + (i % 3); return { x: x + Math.cos(a) * s * dt, y: y + Math.sin(a) * s * dt, t: dt, c }; });
  }
  // a bolt fired at tf from p along aim, 14 tiles a second, as fire() sends it
  const boltAt = (p, aim, tf, k) => { const d = .45 + 14 * (k - tf); return { x: p.x + Math.cos(aim) * d, y: p.y + Math.sin(aim) * d, vx: Math.cos(aim), vy: Math.sin(aim) }; };
  const fireKick = (tf, k) => k >= tf && k < tf + .1 ? .1 - (k - tf) : 0;
  const swingOf = (tw, k) => k >= tw && k < tw + .2 ? .2 - (k - tw) : 0;

  // the warehouse door and the spot outside it, in the first town
  function doorOf(tw) {
    const nw = tw.warehouses.at(-1), y = nw.y + nw.h;
    const dir = nw.dx - 7 > 1.5 ? 1 : -1;
    return { x: nw.dx + .5, y: y + .5, lane: y + 1.5, from: nw.dx + .5 - 7 * dir };
  }

  const SCENES = {
    // the stick walks the player along a street of the first town
    walk: { loop: 5, way: [at(PARK, 0), at(ST, .6), at(ST, .8, 1), at([ST[0] + 9, ST[1]], 1.1, 1), at([ST[0] + 9, ST[1]], 3.4, 1), at(ST, 3.6, 1), at(ST, 3.7), at(PARK, 4.3), at(PARK, 5)],
      draw(g, k, now, h) {
        const tw = town1(), [sx, sy] = tw.start, dir = sx + 4 < tw.W - 1.5 ? 1 : -1;
        const x = sx + 3.5 * dir * ease((k - 1.1) / 2.3);
        town(g, townG(tw, { x, y: sy, aim: dir > 0 ? 0 : Math.PI }), sx + 1.75 * dir, sy - 1, 10, now);
        stick(g, h);
        btn(g, SPOT.townUse, '🛠 Use', {});
      } },
    // along the street and up to the door, through the purple patches
    glitch: { loop: 6, way: [at(PARK, 0), at(ST, .5), at(ST, .7, 1), at([ST[0] + (doorOf(town1()).from < doorOf(town1()).x ? 9 : -9), ST[1]], .9, 1), at([ST[0] + (doorOf(town1()).from < doorOf(town1()).x ? 9 : -9), ST[1]], 3.2, 1), at([ST[0], ST[1] - 9], 3.4, 1), at([ST[0], ST[1] - 9], 4.2, 1), at(ST, 4.35, 1), at(ST, 4.45), at(PARK, 5), at(PARK, 6)],
      draw(g, k, now, h) {
        const tw = town1(), d = doorOf(tw), a = ease((k - .9) / 2.3), b = ease((k - 3.4) / .8);
        const x = d.from + (d.x - d.from) * a, y = d.lane - (d.lane - d.y) * b;
        const aim = b > 0 && b < 1 ? -Math.PI / 2 : d.from < d.x ? 0 : Math.PI;
        town(g, townG(tw, { x, y, aim }), x, d.y - 1.5, 14, now);
        stick(g, h);
        btn(g, SPOT.townUse, k > 4.2 ? '🏭 Next warehouse' : '🛠 Use', { ready: k > 4.2 });
      } },
    // Use at the door: inside, the sector and its Errors
    goin: { loop: 5, way: [at(PARK, 0), at(SPOT.townUse, .6), ...tap(SPOT.townUse, .8), at(PARK, 1.6), at(PARK, 5)],
      draw(g, k, now, h) {
        if (k < 1.15) {
          const tw = town1(), d = doorOf(tw);
          town(g, townG(tw, { x: d.x, y: d.y, aim: -Math.PI / 2 }), d.x, d.y - 1.5, 14, now);
          stick(g, null);
          btn(g, SPOT.townUse, '🏭 Next warehouse', { ready: true, on: near(h, SPOT.townUse, R + 2) });
        } else {
          const errs = [...find('E').map(([x, y]) => err(x, y)), ...find('A').map(([x, y]) => err(x, y, { armored: true, hp: 3 }))];
          // a step in from the start, so the bubbles don't sit on the player
          maze(g, sector({ x: 2.2, y: 2.6 }, { errs }, now), 7.5, 4.9, 13, now);
          stick(g, null); mazeBtns(g, null);
          pills(g, [shield(3), '⚡ 6', '🔧 6', `👾 ${errs.length}`]);
        }
        if (k > 1.15 && k < 1.6) { g.fillStyle = `rgba(8,13,30,${1 - (k - 1.15) / .45})`; g.fillRect(0, 0, 200, 120); }
      } },
    // tap Fire: the bolt flies, the Error turns green and floats up, happy
    fire: { loop: 5, way: [at(PARK, 0), at(SPOT.fire, .7), ...tap(SPOT.fire, .9), at(PARK, 1.7), at(PARK, 5)],
      draw(g, k, now, h) {
        const p = { x: 9.5, y: 8.5 }, tf = .9, hit = tf + (13.28 - 9.95 - .4 * tf) / 14.4, ex = 13.6 - .4 * Math.min(k, hit);
        const Gx = sector(p, { fireT: fireKick(tf, k) }, now);
        if (k < hit) { Gx.errs.push(err(ex, 8.5)); if (k > tf) Gx.bolts.push(boltAt(p, 0, tf, k)); }
        else { Gx.restored.push({ x: ex, y: 8.5, t: k - hit }); Gx.fx = sparks(ex, 8.5, '#ff4fa3', 6, k - hit); }
        maze(g, Gx, 11.5, 8.5, 8.5, now);
        stick(g, null); mazeBtns(g, h);
        pills(g, [k > tf ? '⚡ 5' : '⚡ 6', k > hit ? '💰 2' : '💰 0']);
      } },
    // the last charge goes into the wall; the question comes up; the right answer fills it
    reload: { loop: 6, way: [at(PARK, 0), at(SPOT.fire, .6), ...tap(SPOT.fire, .8), at([100, 108.5], 1.9), ...tap([100, 108.5], 2.5), at(PARK, 3.3), at(PARK, 6)],
      draw(g, k, now, h) {
        const p = { x: 9.5, y: 8.5 }, tf = .8, wallAt = tf + (15 - 9.95) / 14, open = k > wallAt + .25 && k < 2.65;
        const Gx = sector(p, { fireT: fireKick(tf, k) }, now);
        if (k > tf && k < wallAt) Gx.bolts.push(boltAt(p, 0, tf, k));
        Gx.fx = sparks(14.9, 8.5, '#41e3ff', 4, k - wallAt);
        maze(g, Gx, 11.5, 8.5, 8.5, now);
        stick(g, null); mazeBtns(g, open ? null : h);
        pills(g, [k < tf ? '⚡ 1' : k < 2.65 ? '⚡ 0' : '⚡ 6', k < 2.65 ? '💰 2' : '💰 3']);
        if (!open) return;
        // the #reload panel, at the bottom over the buttons as on a phone
        g.fillStyle = 'rgba(16,26,54,.96)'; g.strokeStyle = '#41e3ff'; g.lineWidth = 1;
        g.beginPath(); g.roundRect(50, 56, 100, 60, 8); g.fill(); g.stroke();
        words(g, BOOK_STR.reloadLbl, 100, 63, 3.8, '#41e3ff');
        words(g, '7 + 5 = ?', 100, 74, 9, '#e8f1ff', 800);
        g.fillStyle = '#0b1226'; g.strokeStyle = '#2b3d6e'; g.beginPath(); g.roundRect(82, 81, 36, 10, 3); g.fill(); g.stroke();
        [[10, 74], [12, 100], [13, 126]].forEach(([v, x]) => {
          const on = near(h, [x, 102], 9);
          g.fillStyle = '#18254a'; g.strokeStyle = on ? '#41e3ff' : '#2b3d6e'; g.lineWidth = on ? 1.5 : 1;
          g.beginPath(); g.roundRect(x - 10, 96, 20, 13, 4); g.fill(); g.stroke();
          words(g, String(v), x, 102.8, 6.5, '#e8f1ff', 800);
        });
      } },
    // Wrench cracks the armor off; then Fire restores what's under it
    wrench: { loop: 6, way: [at(PARK, 0), at(SPOT.wrench, .6), ...tap(SPOT.wrench, .8), at(SPOT.fire, 1.8), ...tap(SPOT.fire, 2.2), at(PARK, 3), at(PARK, 6)],
      draw(g, k, now, h) {
        const p = { x: 9.5, y: 8.5 }, tw = .8, off = tw + .1, tf = 2.2, hit = tf + (10.38 - 9.95) / 14, ex = 10.7;
        const Gx = sector(p, { swingT: swingOf(tw, k), fireT: fireKick(tf, k) }, now);
        if (k < hit) { Gx.errs.push(err(ex, 8.5, k < off ? { armored: true, hp: 3 } : {})); if (k > tf) Gx.bolts.push(boltAt(p, 0, tf, k)); }
        else { Gx.restored.push({ x: ex, y: 8.5, t: k - hit }); Gx.fx = sparks(ex, 8.5, '#ff4fa3', 6, k - hit); }
        if (k > off && k < off + .4) Gx.fx = sparks(ex, 8.5, '#9aa7b8', 12, k - off);
        maze(g, Gx, 11, 8.5, 8, now);
        stick(g, null); mazeBtns(g, h);
        pills(g, [k > off ? '🔧 5' : '🔧 6', k > tf ? '⚡ 5' : '⚡ 6']);
      } },
    // Use by the blast door: it drops, and the Error on the far side waits there
    use: { loop: 5.4, way: [at(PARK, 0), at(SPOT.use, .6), ...tap(SPOT.use, .8), at(PARK, 1.6), at(PARK, 5.4)],
      draw(g, k, now, h) {
        const shut = k > .85, ex = Math.max(8.55, 12.5 - 1.2 * k);
        const Gx = sector({ x: 6.4, y: 9.5, aim: 0 }, { errs: [err(ex, 9.5)] }, now);
        if (shut) Gx.closed.add('7,9');
        maze(g, Gx, 8.5, 8.8, 10, now);
        stick(g, null); mazeBtns(g, h, { use: '🚪 Door' });
      } },
    // the bubbles up top, each in turn, and what changes it
    bubbles: { loop: 6.5,
      draw(g, k, now) {
        const i = Math.min(4, Math.floor(k / 1.2)), from = i * 1.2;
        const p = { x: 9.5, y: 8.5, aim: 0, hurtT: k > .3 && k < 1.2 ? 1 : 0 };
        const errs = [err(12.6, 9.6), err(13.4, 7.6, { armored: true, hp: 3 })];
        if (i < 4) errs.push(err(11.8, 8.5));
        const Gx = sector(p, { errs, fireT: i === 1 ? fireKick(from + .2, k) : 0, swingT: i === 2 ? swingOf(from + .2, k) : 0 }, now);
        if (i === 1 && k > from + .2 && k < from + .35) Gx.bolts.push(boltAt(p, 0, from + .2, k));
        if (i === 4) Gx.restored.push({ x: 11.8, y: 8.5, t: k - from });
        maze(g, Gx, 11, 8.5, 10, now);
        stick(g, null); mazeBtns(g, null);
        pills(g, [shield(k < .3 ? 3 : 2), i < 1 ? '⚡ 6' : '⚡ 5', i < 2 ? '🔧 6' : '🔧 5', i < 3 ? '💰 4' : '💰 5', i < 4 ? '👾 3' : '👾 2'], i);
        // the ? in the top right, as in the game
        g.fillStyle = 'rgba(16,26,54,.82)'; g.strokeStyle = '#2b3d6e'; g.lineWidth = 1; g.beginPath(); g.arc(191, 9, 6, 0, 7); g.fill(); g.stroke();
        words(g, '?', 191, 9.4, 6, '#e8f1ff', 800);
      } },
    // the last Error restored, the card, Go to town, and out by the fixed warehouse
    town: { loop: 7, way: [at(PARK, 0), at(SPOT.fire, .5), ...tap(SPOT.fire, .7), at(PARK, 1.4), at([100, 86], 2.6), ...tap([100, 86], 3), at(PARK, 3.8), at(PARK, 7)],
      draw(g, k, now, h) {
        if (k < 3.1) {
          const p = { x: 9.5, y: 8.5 }, tf = .7, hit = tf + (12.18 - 9.95) / 14, ex = 12.5;
          const Gx = sector(p, { fireT: fireKick(tf, k) }, now);
          if (k < hit) { Gx.errs.push(err(ex, 8.5)); if (k > tf) Gx.bolts.push(boltAt(p, 0, tf, k)); }
          else { Gx.restored.push({ x: ex, y: 8.5, t: k - hit }); Gx.fx = sparks(ex, 8.5, '#ff4fa3', 6, k - hit); }
          maze(g, Gx, 11.5, 8.5, 8.5, now);
          stick(g, null); mazeBtns(g, k < 1.6 ? h : null);
          pills(g, [k < hit ? '👾 1' : '👾 0']);
          if (k > 1.6) {
            const s = ease((k - 1.6) / .3);
            g.fillStyle = `rgba(8,13,30,${.82 * s})`; g.fillRect(0, 0, 200, 120);
            g.globalAlpha = s; card(g, 40, 34, 120, 62);
            words(g, BOOK_STR.restored, 100, 47, 8, '#e8f1ff', 800);
            words(g, BOOK_STR.stats, 100, 59, 3.6, '#9fb2cc', 400);
            cardBtn(g, 74, 81, 52, BOOK_STR.toTown, { go: true, on: near(h, [100, 86], 12) });
            g.globalAlpha = 1;
          }
        } else {
          const tw = town2(), [sx, sy] = tw.start, friends = [[-2.5, .3], [1.8, .6], [3.4, -.2]].map(([a, b], i) => ({ x: sx + a, y: sy + b, t: now / 1000 + i }));
          town(g, townG(tw, { x: sx, y: sy, aim: Math.PI / 2 }, { n: 1, friends }), sx, sy - 2, 12, now);
          stick(g, null); btn(g, SPOT.townUse, '🛠 Use', {});
          pills(g, ['🏘 Town']);
          if (k < 3.5) { g.fillStyle = `rgba(8,13,30,${1 - (k - 3.1) / .4})`; g.fillRect(0, 0, 200, 120); }
        }
      } },
    // Use at the tool shop's door, then buy the next wrench with Math Bucks
    shop: { loop: 6.4, way: [at(PARK, 0), at(SPOT.townUse, .6), ...tap(SPOT.townUse, .8), at([100, 66], 1.9), ...tap([100, 66], 2.4), at(PARK, 3.2), at(PARK, 6.4)],
      draw(g, k, now, h) {
        const tw = town1(), b = tw.shops[0], x = b.dx + .5, y = b.y + b.h + .5, inside = k > .85, bought = k > 2.45;
        town(g, townG(tw, { x, y, aim: -Math.PI / 2 }), x, y - 1.5, 12, now);
        stick(g, null);
        btn(g, SPOT.townUse, `🚪 ${b.shop.name}`, { ready: true, on: near(h, SPOT.townUse, R + 2) });
        pills(g, [bought ? '💰 5' : '💰 20']);
        if (!inside) return;
        g.fillStyle = 'rgba(8,13,30,.82)'; g.fillRect(0, 0, 200, 120);
        card(g, 30, 18, 140, 86);
        words(g, b.shop.name, 100, 29, 8, '#e8f1ff', 800);
        words(g, b.shop.hello, 100, 39, 4, '#9fb2cc', 400);
        words(g, BOOK_STR.spend.replace('{n}', bought ? 5 : 20), 100, 51, 4.4, '#e8f1ff', 700);
        // the first wrench upgrade, then the next one, too dear for what's left
        const [t1, t2] = ['t1', 't2'].map(id => SHOP.find(s => s.id === id));
        if (!bought) cardBtn(g, 38, 61, 124, t1.name, { right: `💰 ${t1.cost}`, on: near(h, [100, 66], 14) });
        else cardBtn(g, 38, 61, 124, t2.name, { right: `💰 ${t2.cost}`, dim: true });
        cardBtn(g, 74, 88, 52, BOOK_STR.back, { go: true });
      } },
  };
  // drawn in 200 x 120, shown at twice the size (RDG.book's scale)
  const pages = () => BOOK_STR.pages.map(p => ({ title: p.title, text: p.text, loop: SCENES[p.id].loop, way: SCENES[p.id].way, draw: SCENES[p.id].draw }));
  return { pages, SCENES };
})();

// ---- Where the book is opened: the title screen, the ? bar and Menu. It
// goes in the title screen's card, so the keys don't reach the game while
// it's up (the keydown handler stops for TITLE). Opened during play, the
// sector stops and starts again on Close.
let bookFrom = null, bookWasRunning = false;
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: MFBOOK.pages(), labels: BOOK_STR.labels, onClose: () => {
  if (bookFrom === 'title') return titleScreen();
  TITLE.close();
  if (G && bookWasRunning) G.running = true;
} });
function openBook(from) {
  help(false);
  // Menu's How to play while the title screen is up closes back to it
  bookFrom = TITLE.isOpen() ? 'title' : from;
  if (bookFrom !== 'title') { bookWasRunning = !!G?.running; if (G) G.running = false; }
  TITLE.open('<div id="book"></div>', { esc: false });
  book.show(document.getElementById('book'), 0);
}
$('#infoBook').onclick = () => openBook('help');
RDG.howto(() => openBook('help'));
