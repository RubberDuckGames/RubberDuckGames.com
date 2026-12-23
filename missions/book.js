'use strict';
// Mission Directive: How to play, the picture book (RDG.book, the standard
// in shared/DESIGN-howto.md, Armor Lab's book the model). Built 23 Dec: the
// game had no help at all, only a line of keys on the title card and the
// weapons wall. Each page is a small copy of the real screen, drawn with the
// game's own code (the painted ground, drawHq, drawBuilding, unit,
// drawCopter, drawGunIcon, drawMini), with the stick and the round Use, Fire
// and C4 buttons where a phone has them, and a hand that presses them.
// Loaded after game.js, so it reads that file's functions and state.

// the book's words; the ? help's and the welcome card's are in game.js STR,
// since the title card is drawn before this file loads
const BOOK_STR = {
  labels: { title: 'How to play', page: 'Page {n} of {of}', next: 'Next', back: 'Back', done: 'Done', close: 'Close' },
  pages: [
    { id: 'walk', title: 'Walk', text: 'Push the stick to walk.' },
    { id: 'folder', title: 'Mission folder', text: 'At the desk, tap Use. The folder shows your mission.' },
    { id: 'wall', title: 'Weapons wall', text: 'At the wall, tap Use. Tap a gun to pick it.' },
    { id: 'copter', title: 'Fly in', text: 'Walk out to the copter. Tap Use to fly in.' },
    { id: 'fire', title: 'Fire', text: 'Hold Fire to shoot a guard.' },
    { id: 'alarm', title: 'Alarm', text: 'A ! means he is hurt. Take him down before he sounds the alarm.' },
    { id: 'boom', title: 'C4', text: 'Tap C4 by the target. Run out of the ring before it blows.' },
    { id: 'gun', title: 'Take a gun', text: 'Tap Use by a dropped gun to take it.' },
    { id: 'prisoner', title: 'Prisoners', text: 'Hands up? Tap Use. He follows you to the copter.' },
    { id: 'out', title: 'Fly out', text: 'Back at the copter, tap Use. Fly out and get paid.' },
  ],
};

const MDBOOK = (() => {
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  // The round buttons as RDG.book.pad lays them out from btns [136, 56] at
  // its size 60: A right, B below, X above. The stick sits a little in from
  // the kit's model page so a soldier at the desk isn't under it.
  const BOX = [136, 56], U = 60 / 10.5;
  const A = [BOX[0] + 8 * U, BOX[1] + 5.5 * U], B = [BOX[0] + 4.05 * U, BOX[1] + 8.25 * U], X = [BOX[0] + 4.55 * U, BOX[1] + 1.75 * U];
  const ST = [26, 94], PARK = [100, 113];
  const at = (p, t, down) => [t, p[0], p[1], down ? 1 : 0];
  const tap = (p, t) => [at(p, t, 1), at(p, t + .3)];
  // which control the hand is on, from the hand itself (RDG.book.at)
  function pressed(h) {
    if (!h || !h.down) return null;
    const near = (p, r) => Math.hypot(h.x - p[0], h.y - p[1]) < r;
    return near(ST, 22) ? 'stick' : near(A, 15) ? 'a' : near(B, 14) ? 'b' : near(X, 12) ? 'x' : null;
  }
  function pad(g, h, o = {}) {
    const p = pressed(h);
    const push = p === 'stick' ? [Math.max(-1, Math.min(1, (h.x - ST[0]) / 9.9)), Math.max(-1, Math.min(1, (h.y - ST[1]) / 9.9))] : [0, 0];
    RDG.book.pad(g, { stick: ST, push, btns: o.btns === false ? null : BOX, a: o.a, b: o.b, x: o.x, press: p });
  }
  // The game's drawing code reads its globals (G, L, pick, next), so a scene
  // swaps in a pretend mission while it draws and puts the real one back.
  // Nothing else runs in between: the game's own frame is never mid-draw.
  function as(o, fn) {
    const keep = [G, L, pick, next];
    G = o.G; L = o.L; if (o.pick) pick = o.pick; if ('next' in o) next = o.next;
    try { return fn(); } finally { [G, L, pick, next] = keep; }
  }
  // the camera: (cx, cy) in the middle, z book units a tile (the game shows
  // about 24 x 14 tiles; this is a little closer, so the soldier reads)
  function world(g, Lx, cx, cy, z, fn) {
    g.save(); g.translate(100 - cx * z, 60 - cy * z); g.scale(z, z);
    g.imageSmoothingEnabled = true; g.drawImage(Lx.ground, 0, 0, Lx.w, Lx.h);
    fn(); g.restore();
    return (x, y) => [100 + (x - cx) * z, 60 + (y - cy) * z];
  }
  const man = (x, y, a, o = {}) => Object.assign({ x, y, a, side: 'NA', hp: 100, gun: STATS.guns.NA.rifle }, o);
  const guard = (x, y, a, o = {}) => man(x, y, a, Object.assign({ side: 'DE', gun: STATS.guns.DE.rifle, detect: STATS.troop.DE.detect }, o));
  // the copter and its shadow, as the game's draw() does them
  function copter(g, c) {
    const sc = 1 + c.alt * .25;
    g.save(); g.translate(c.x + .5 + c.alt * 1.2, c.y + .5 + c.alt * 1.6); g.rotate(c.a + Math.PI / 2); g.scale(sc, sc);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, .4, .7, 2, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(c.x, c.y); g.rotate(c.a + Math.PI / 2); g.scale(sc, sc); drawCopter(g, c.rotor); g.restore();
  }
  // a guard's yellow sight cone, stopping at walls like the game's
  function cone(g, u, alert) {
    const s = TUNE.sight * Math.PI / 180;
    g.beginPath(); g.moveTo(u.x, u.y);
    for (let i = 0; i <= 16; i++) { const e = rayEnd(u.x, u.y, u.a - s + 2 * s * i / 16, u.detect); g.lineTo(e.x, e.y); }
    g.closePath(); g.fillStyle = alert ? 'rgba(255,190,40,.28)' : 'rgba(255,230,80,.2)'; g.fill();
  }
  function tracer(g, a, b, k) {
    if (Math.floor(k * 14) % 2) return;
    g.strokeStyle = '#fff3a0'; g.lineWidth = .06; g.beginPath();
    g.moveTo(a.x + Math.cos(a.a) * .5, a.y + Math.sin(a.a) * .5); g.lineTo(b.x + Math.sin(k * 40) * .15, b.y + Math.cos(k * 33) * .15); g.stroke();
  }
  // the game's screen words (BOOM, ALARM!, the !, Use over the soldier)
  function word(g, s, x, y, col = '#fff', size = 5) {
    g.font = `${size}px "Press Start 2P", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size / 3; g.strokeStyle = '#1a1a1a'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  function bubble(g, s, x, y) {
    g.font = '600 4.5px Lexend, Verdana, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(s).width + 5, hh = 8, by = y - hh / 2;
    g.fillStyle = '#fff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = .8;
    g.beginPath(); g.roundRect(x - w / 2, by - hh / 2, w, hh, 3); g.moveTo(x - 1.5, by + hh / 2); g.lineTo(x, by + hh / 2 + 2.5); g.lineTo(x + 1.5, by + hh / 2); g.fill(); g.stroke();
    g.fillStyle = '#1a1a1a'; g.fillText(s, x, by + .3);
  }
  function boomFx(g, x, y, ft) {
    if (ft < 0 || ft > 1.1) return;
    const e = Math.min(1, ft / .35), r = 3.2 * (.25 + .75 * e), a = 1 - ft / 1.1;
    g.fillStyle = `rgba(255,150,40,${.55 * a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = `rgba(255,232,120,${.8 * a})`; g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill();
  }
  function pill(g, s, x, y, bg, fg, line) {
    g.font = '3.6px "Press Start 2P", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle';
    const w = g.measureText(s).width + 6;
    g.fillStyle = bg; g.fillRect(x - w, y - 4, w, 8); g.strokeStyle = line; g.lineWidth = .8; g.strokeRect(x - w, y - 4, w, 8);
    g.fillStyle = fg; g.fillText(s, x - 3, y + .3);
  }

  // ---- headquarters ----
  const hqG = (player, o = {}) => ({ kind: 'hq', folder: !!o.folder, guards: [], buildings: [], booms: [], fx: [], tracers: [], player,
    copter: o.copter || { x: HQ_PAD.x, y: HQ_PAD.y, a: -Math.PI / 2, alt: 0, rotor: .6 } });
  function hq(g, cx, cy, Gx, o = {}) {
    return as({ G: Gx, L: HQL, pick: o.pick }, () => world(g, HQL, cx, cy, 13, () => {
      drawHq(g);
      if (!Gx.player.gone) unit(g, Gx.player);
      copter(g, Gx.copter);
    }));
  }
  // the folder card: his map on graph paper, the way the desk's card shows it
  let mini = null;
  function folderCard(g, s) {
    if (!mini) { mini = document.createElement('canvas'); mini.width = 840; mini.height = 555; as({ G, L, next: { kind: 'barracks', target: 2 } }, () => drawMini(mini)); }
    g.save(); g.translate(100, 56); g.scale(s, s); g.translate(-100, -56);
    g.fillStyle = '#e6c77a'; g.strokeStyle = '#5a4613'; g.lineWidth = 1.5;
    g.beginPath(); g.rect(36, 10, 36, 8); g.fill(); g.stroke();
    g.beginPath(); g.rect(36, 16, 128, 84); g.fill(); g.stroke();
    g.fillStyle = '#e6c77a'; g.fillRect(37, 15, 34, 3);
    g.fillStyle = '#1f2418'; g.font = '3.6px "Press Start 2P", monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t('folderTab', { n: 1 }), 39, 14.3);
    g.fillStyle = '#fff'; g.fillRect(42, 21, 116, 56); g.strokeStyle = '#b8963f'; g.lineWidth = 1; g.strokeRect(42, 21, 116, 56);
    g.imageSmoothingEnabled = true; g.drawImage(mini, 0, 0, 840, 555, 59, 22, 82, 54);
    g.fillStyle = '#fff'; g.fillRect(42, 81, 116, 15); g.strokeRect(42, 81, 116, 15);
    g.fillStyle = '#1f2418'; g.font = '700 4px "Courier New", monospace'; g.fillText(t('directiveHead').toUpperCase(), 45, 85);
    g.fillStyle = '#9a9a8e'; g.fillRect(45, 89, 100, 1.6); g.fillRect(45, 92.5, 70, 1.6);
    g.restore();
  }
  // the weapons wall card: his guns on the pegboard; the two to buy are dimmed
  const HANG = [['rifle', 46], ['minigun', 72], ['heavy', 98], ['pump', 124]];
  function wallBoard(g, picked, close) {
    g.fillStyle = '#a07c50'; g.fillRect(24, 8, 152, 100);
    g.fillStyle = '#5c4128'; for (let y = 12; y < 106; y += 6) for (let x = 28; x < 174; x += 6) { g.beginPath(); g.arc(x, y, .7, 0, 7); g.fill(); }
    g.strokeStyle = '#5c3d22'; g.lineWidth = 3; g.strokeRect(24, 8, 152, 100);
    g.fillStyle = '#1f1f1f'; g.font = '3.6px "Press Start 2P", monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const tw = g.measureText(t('pickTitle')).width; g.fillRect(30, 13, tw + 5, 7); g.fillStyle = '#f5f0dc'; g.fillText(t('pickTitle'), 32.5, 16.7);
    for (const [kind, x] of HANG) {
      const locked = !!STATS.guns.NA[kind].cost && !owns(kind);
      g.globalAlpha = locked ? .5 : 1;
      if (picked === kind) { g.strokeStyle = '#f5c938'; g.lineWidth = 1.5; g.strokeRect(x - 11, 24, 22, 50); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 11, 24, 22, 50); }
      g.save(); g.translate(x, 46); g.scale(7.5, 7.5); drawGunIcon(g, kind, 'NA'); g.restore();
      g.fillStyle = '#1f1f1f'; g.fillRect(x - 10, 64, 20, 8); g.fillStyle = '#fff'; g.font = '700 3.3px Lexend, sans-serif'; g.textAlign = 'center'; g.fillText(t(kind), x, 68.3);
      g.globalAlpha = 1;
    }
    for (const [kind, y] of [['c4', 36], ['strike', 58]]) {
      if (kind === 'c4') { g.strokeStyle = '#f5c938'; g.lineWidth = 1.5; g.strokeRect(146, y - 9, 20, 18); }
      g.save(); g.translate(156, y); g.scale(9, 9); drawGunIcon(g, kind, 'NA'); g.restore();
    }
    g.fillStyle = close ? '#4a78e8' : '#1f4fc9'; g.fillRect(140, 88, 30, 12); g.fillStyle = '#fff'; g.font = '3.6px "Press Start 2P", monospace'; g.textAlign = 'center'; g.fillText(t('close'), 155, 94.3);
  }

  // ---- the base ----
  const baseG = (player, o = {}) => Object.assign({ kind: 'barracks', targetDown: false, guards: [], booms: [], fx: [], tracers: [], drops: [], player,
    copter: { x: LZ.x, y: LZ.y, a: 0, alt: 0, rotor: .6, mode: 'landed' } }, o);
  function base(g, cx, cy, Gx, o = {}) {
    return as({ G: Gx, L: MAPL }, () => world(g, MAPL, cx, cy, o.z || 13, () => {
      for (const b of o.buildings || BUILDINGS) drawBuilding(g, b);
      for (const k of Gx.booms) {
        g.save(); g.translate(k.x, k.y); drawBoomIcon(g, k.kind); g.restore();
        // thicker than the game's .08: drawn this small, that line all but vanished
        g.setLineDash([.9, .6]); g.lineWidth = .3; g.strokeStyle = 'rgba(226,72,58,.95)'; g.beginPath(); g.arc(k.x, k.y, k.splash, 0, 7); g.stroke(); g.setLineDash([]);
      }
      for (const u of Gx.guards) if (u.hp > 0 && u.state !== 'surrender') cone(g, u, o.alert);
      for (const d of Gx.drops) { const gi = gunOf(d.gun); g.save(); g.translate(d.x, d.y); g.rotate(d.a || 0); g.scale(.25, .25); drawGunIcon(g, gi.kind, gi.side); g.restore(); }
      for (const u of Gx.guards) if (!u.gone) unit(g, u);
      if (!Gx.player.gone) unit(g, Gx.player);
      if (o.more) o.more();
      if (Gx.copter && !o.noCopter) copter(g, Gx.copter);
    }));
  }
  const target = hp => BUILDINGS.map((b, i) => i === 2 ? Object.assign({}, b, { side: 'DE', hp, target: true }) : b);

  const SCENES = {
    // the stick walks the soldier from the room to the front of the desk
    walk: { loop: 5, way: [at(PARK, 0), at(ST, .6), at(ST, .8, 1), at([ST[0] - 7, ST[1] - 5], 1.1, 1), at([ST[0] - 7, ST[1] - 5], 3.3, 1), at(ST, 3.5, 1), at(ST, 3.6), at(PARK, 4.3), at(PARK, 5)],
      draw(g, k, now, h) {
        const q = ease((k - 1) / 2.3), x = 9.5 - 4.5 * q, y = 10.6 - 1.8 * q, there = k > 3.3;
        const p = man(x, y, k < 1 ? -Math.PI / 2 : Math.atan2(-1.8, -4.5));
        if (there) p.a = -Math.PI / 2;
        const s = hq(g, 8, 7.6, hqG(p));
        if (there) word(g, t('useTouch'), ...s(x, y - 1));
        pad(g, h, { a: there ? t('use') : '' });
      } },
    // Use at the desk: the folder comes off it and opens
    folder: { loop: 5.4, way: [at(PARK, 0), at(A, .7), ...tap(A, .9), at(PARK, 1.8), at(PARK, 5.4)],
      draw(g, k, now, h) {
        const took = k > .95, p = man(5, 8.8, -Math.PI / 2);
        const s = hq(g, 8, 7.6, hqG(p, { folder: took }));
        if (!took) { word(g, t('useTouch'), ...s(5, 7.8)); pad(g, h, { a: t('use') }); }
        else folderCard(g, .7 + .3 * ease((k - .95) / .4));
      } },
    // Use at the wall, then tap the minigun: it's the one you carry
    wall: { loop: 6.4, way: [at(PARK, 0), at(A, .6), ...tap(A, .8), at([72, 46], 1.7), ...tap([72, 46], 1.9), at([155, 94], 2.8), ...tap([155, 94], 3), at(PARK, 3.9), at(PARK, 6.4)],
      draw(g, k, now, h) {
        const open = k > .85 && k < 3.05, gun = k > 1.95 ? 'minigun' : 'rifle';
        const p = man(9.5, 2.7, -Math.PI / 2, { gun: STATS.guns.NA[gun] });
        const s = hq(g, 11, 5, hqG(p, { folder: true }), { pick: { gun, boom: 'c4' } });
        if (open) { wallBoard(g, gun, k > 3 && k < 3.05); return; }
        if (k > 3.05) { const hold = Math.max(0, 1 - (k - 3.05) / 1.2); if (hold) { g.globalAlpha = hold; word(g, t(gun), ...s(9.5, 1.5 + (1 - hold)), '#f5c938', 4.5); g.globalAlpha = 1; } }
        if (k < .85) word(g, t('useTouch'), ...s(9.5, 3.7));
        pad(g, h, { a: t('use') });
      } },
    // Use at the pad: the soldier gets in and the copter takes off
    copter: { loop: 6, way: [at(PARK, 0), at(A, .7), ...tap(A, .9), at(PARK, 1.8), at(PARK, 6)],
      draw(g, k, now, h) {
        const inside = k > .95, up = ease((k - 1.4) / 1.4), go = ease((k - 2.6) / 1.8);
        const p = man(18.2, 7.6, 0, { gone: inside });
        const c = { x: HQ_PAD.x + go * 5, y: HQ_PAD.y - go * 9, a: -Math.PI / 2 + go * .5, alt: up, rotor: inside ? k * 18 : .6 };
        const s = hq(g, 16.3, 7, hqG(p, { folder: true, copter: c }));
        if (!inside) { word(g, t('useTouch'), ...s(18.2, 6.6)); pad(g, h, { a: t('use') }); }
        else pad(g, h, { a: '' });
      } },
    // hold Fire: tracers, the guard flashes, tips over and fades
    fire: { loop: 5.6, way: [at(PARK, 0), at(B, .7), at(B, .9, 1), at(B, 2.6, 1), at(B, 2.7), at(PARK, 3.4), at(PARK, 5.6)],
      draw(g, k, now, h) {
        const firing = pressed(h) === 'b', downAt = 2.3, dT = k - downAt;
        const p = man(27, 11.2, Math.atan2(-2, 5.5)), gd = guard(32.5, 9.2, -Math.PI / 2 + .6);
        if (dT > 0) { gd.hp = 0; gd.downT = dT; } else if (firing) gd.flash = Math.floor(k * 10) % 2;
        const drops = dT > .5 ? [{ x: 32.6, y: 9.6, a: 1.2, gun: STATS.guns.DE.rifle }] : [];
        const Gx = baseG(p, { guards: [gd], drops });
        const s = base(g, 31, 10, Gx, { noCopter: true, more: () => { if (firing && dT < 0) tracer(g, p, gd, k); } });
        if (k > 1.05 && dT < 0) word(g, '!', ...s(32.5, 8.2), '#ffd23f');
        pad(g, h, { a: '', b: t('fire'), x: t('c4') });
      } },
    // one short burst: the ! stays up, then ALARM! and the red pill
    alarm: { loop: 5.6, way: [at(PARK, 0), at(B, .7), at(B, .9, 1), at(B, 1.2, 1), at(B, 1.3), at(PARK, 2), at(PARK, 5.6)],
      draw(g, k, now, h) {
        const firing = pressed(h) === 'b', hurt = k > 1, alarm = k > 3.2;
        const p = man(27, 11.2, Math.atan2(-2, 5.5)), gd = guard(32.5, 9.2, hurt ? Math.atan2(2, -5.5) : -Math.PI / 2 + .6);
        if (firing) gd.flash = Math.floor(k * 10) % 2;
        const s = base(g, 31, 10, baseG(p, { guards: [gd] }), { noCopter: true, alert: alarm, more: () => { if (firing) tracer(g, p, gd, k); } });
        if (hurt && !alarm) word(g, '!', ...s(32.5, 8.2), Math.floor(k * 3) % 2 ? '#ffd23f' : '#fff3a0');
        if (alarm && k < 5) word(g, t('alarm'), ...s(32.5, 8.1), '#ff5a4a');
        if (alarm) pill(g, t('alarmPill'), 196, 8, '#b3261e', '#fff', '#5c120e');
        pad(g, h, { a: '', b: t('fire'), x: t('c4') });
      } },
    // tap C4: it lands against the barracks wall with its ring; push the
    // stick and run out of the ring; the 20 seconds go by in a few
    boom: { loop: 6.6, way: [at(PARK, 0), at(X, .6), ...tap(X, .8), at(ST, 1.5), at(ST, 1.7, 1), at([ST[0] - 9, ST[1]], 1.9, 1), at([ST[0] - 9, ST[1]], 3.3, 1), at(ST, 3.45, 1), at(ST, 3.5), at(PARK, 4.1), at(PARK, 6.6)],
      draw(g, k, now, h) {
        const thrown = k > .85, run = ease((k - 1.9) / 1.4), blown = k > 4.2, c4 = STATS.boom.c4;
        const p = man(36.6 - 11.6 * run, 12.4 - .4 * run, run > 0 && run < 1 ? Math.PI : Math.PI / 2);
        const spot = as({ G, L: MAPL }, () => rayEnd(36.6, 12.4, Math.PI / 2, TUNE.throwAhead));
        const left = Math.max(1, Math.ceil(c4.timer * (1 - (k - .85) / (4.2 - .85))));
        const Gx = baseG(p, { booms: thrown && !blown ? [{ kind: 'c4', x: spot.x, y: spot.y, splash: c4.splash }] : [], targetDown: blown });
        const s = base(g, 36.75, 15.35, Gx, { z: 7, noCopter: true, buildings: target(blown ? 0 : undefined), more: () => boomFx(g, spot.x, spot.y + .6, k - 4.2) });
        if (thrown && !blown) word(g, String(left), ...s(spot.x, spot.y - 2.2), '#fff', 4.5);
        if (blown && k < 5.1) word(g, t('boom'), ...s(spot.x, spot.y + .6), '#ffd23f', 6);
        pad(g, h, { a: '', b: t('fire'), x: t('c4') });
      } },
    // Use by a dropped gun: it's in his hands
    gun: { loop: 5, way: [at(PARK, 0), at(A, .7), ...tap(A, .9), at(PARK, 1.8), at(PARK, 5)],
      draw(g, k, now, h) {
        const took = k > .95, gun = STATS.guns.DE.minigun;
        const p = man(30.5, 10.6, 0, { gun: took ? gun : STATS.guns.NA.rifle });
        const s = base(g, 31, 10, baseG(p, { drops: took ? [] : [{ x: 31.6, y: 10.4, a: 1.2, gun }] }), { noCopter: true });
        if (!took) word(g, t('takeTouch', { gun: t('minigun') }), ...s(30.5, 9.4), '#fff', 4);
        pad(g, h, { a: took ? '' : t('use'), b: t('fire'), x: t('c4') });
      } },
    // Use by a guard with his hands up: he follows you back to the copter
    prisoner: { loop: 6.4, way: [at(PARK, 0), at(A, .7), ...tap(A, .9), at(ST, 1.9), at(ST, 2.1, 1), at([ST[0] - 9, ST[1]], 2.3, 1), at([ST[0] - 9, ST[1]], 4.2, 1), at(ST, 4.35, 1), at(ST, 4.4), at(PARK, 5), at(PARK, 6.4)],
      draw(g, k, now, h) {
        const taken = k > .95, walk = ease((k - 2.3) / 1.9);
        const p = man(31.2 - 5 * walk, 10.8, walk > 0 && walk < 1 ? Math.PI : -Math.PI / 2);
        const lag = ease((k - 2.6) / 1.9), gd = guard(31.2 - 5 * lag + (lag > 0 ? 1.1 : 0), 9.6 + (lag > 0 ? .3 : 0), lag > 0 && lag < 1 ? Math.PI : Math.PI / 2, { state: 'surrender' });
        const s = base(g, 29, 10.4, baseG(p, { guards: [gd] }));
        if (!taken) word(g, t('prisonerTouch'), ...s(31.2, 11.9), '#fff', 4);
        if (taken && k < 2.6) bubble(g, SAY.follow[0], ...s(gd.x, gd.y - .9));
        pad(g, h, { a: taken ? '' : t('use'), b: t('fire'), x: t('c4') });
      } },
    // Use at the copter with the target down: up, away, and paid
    out: { loop: 6, way: [at(PARK, 0), at(A, .7), ...tap(A, .9), at(PARK, 1.8), at(PARK, 6)],
      draw(g, k, now, h) {
        const inside = k > .95, up = ease((k - 1.3) / 1.2), go = ease((k - 2.4) / 1.8);
        const p = man(21.6, 12.3, -Math.PI / 2, { gone: inside });
        const c = { x: LZ.x - go * 14, y: LZ.y + go * 2, a: inside ? -up * Math.PI : 0, alt: up, rotor: inside ? k * 18 : .6 };
        const s = base(g, 22, 10, baseG(p, { copter: c, targetDown: true }));
        if (!inside) { word(g, t('useTouch'), ...s(21.6, 11.3)); pad(g, h, { a: t('use'), b: t('fire') }); }
        else pad(g, h, { btns: false });
        if (k > 3.6) { const r = ease((k - 3.6) / .6); g.globalAlpha = r; word(g, t('moneyWon', { n: STATS.money.perMission }), 100, 56 - 8 * r, '#f5c938', 9); g.globalAlpha = 1; }
      } },
  };
  // drawn in 200 x 120, shown at twice the size (RDG.book's scale)
  const pages = () => BOOK_STR.pages.map(p => ({ title: p.title, text: p.text, loop: SCENES[p.id].loop, way: SCENES[p.id].way, draw: SCENES[p.id].draw }));
  return { pages, SCENES };
})();

// ---- Where the book is opened: the welcome card, the title card, the ?
// help and Menu. It goes in the game's own card (#cover), so the game stops
// while it's up as it does for every card. Opened over another card (the
// title card, or the folder from Menu), that card's own nodes are put back
// afterwards, listeners and all, instead of being drawn again.
let bookFrom = null, bookKept = null;
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: MDBOOK.pages(), labels: BOOK_STR.labels, onClose: () => {
  const k = bookKept; bookKept = null;
  if (bookFrom !== 'welcome' && k) { card.replaceChildren(...k.nodes); card.className = k.cls; card.dataset.tab = k.tab; const f = card.querySelector('.row .btn:last-child'); if (f) f.focus(); }
  else hideCard();
} });
function openBook(from) {
  toggleHelp(false);
  bookFrom = from;
  bookKept = cover.hidden ? null : { nodes: [...card.childNodes], cls: card.className, tab: card.dataset.tab };
  showCard('<div id="book"></div>', 'bookCard');
  book.show(document.getElementById('book'), 0);
}
RDG.howto(() => openBook('help'));
