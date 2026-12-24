'use strict';
// Steam Line: How to play, the picture book (RDG.book, the standard in
// shared/DESIGN-howto.md, Armor Lab's book the model). Redrawn 23 Dec: the
// first book (12 Dec, 16 pages over six rounds) showed trains moving but
// never the tool panel or what to press, so a player saw a switch flip and
// didn't know it was a tap. Each page is now a small copy of the real
// screen, drawn with the game's own painters (paintCell, drawPlace,
// drawVehicle, drawShed, toolCanvas), with the tool panel top right where
// the game has it, the game's cards drawn small over the map, and the kit's
// hand doing the move. Loaded last, after rival.js, trials.js and maker.js,
// whose pieces are used only when they're there (typeof checks, as game.js
// does).
//
// The oldest kid tester's trains are his own drawings (his/*.png). An
// earlier redraw in code hurt him, so a page shows one only once its
// pictures have loaded (hisImg), never drawHis's stand-in.

const SLBOOK = (() => {
  const W = 200, H = 120, PANEL = 141;
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const at = (p, t, down) => [t, p[0], p[1], down ? 1 : 0];
  const tap = (p, t) => [at(p, t, 1), at(p, t + .3)];
  const tc = (x, y) => [x * T + 8, y * T + 8];   // the middle of a tile
  const PARK = [124, 114];
  const B = STR.book;
  const COL = { panel: '#fbf4e2', line: '#8a5a2e', ink: '#1d1a16', gold: '#f2c230', accent: '#b8302f', shadow: '#2e2416', soft: '#55503f' };
  const pressing = (h, r) => h && h.down && h.x >= r[0] && h.x <= r[0] + r[2] && h.y >= r[1] && h.y <= r[1] + r[3];
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];

  // ---- words, buttons and cards, drawn the way game.css draws them ----
  function words(g, s, x, y, o = {}) {
    g.font = o.pix ? `${o.size || 3.6}px "Press Start 2P", monospace` : `${o.weight || 700} ${o.size || 4.6}px Lexend, Verdana, sans-serif`;
    g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.fillStyle = o.col || COL.ink; g.fillText(s, x, y);
  }
  // a .btn: cream (or red with .go), a brown edge and a dark shadow
  function btn(g, r, label, o = {}) {
    const [x, y, w, h] = r, on = o.press;
    if (!on) { g.fillStyle = COL.shadow; g.fillRect(x + 1.2, y + 1.2, w, h); }
    const dx = on ? .6 : 0;
    g.fillStyle = o.go ? COL.accent : o.pressed ? COL.gold : COL.panel; g.fillRect(x + dx, y + dx, w, h);
    g.strokeStyle = o.go ? COL.accent : o.pressed ? COL.ink : COL.line; g.lineWidth = 1; g.strokeRect(x + dx + .5, y + dx + .5, w - 1, h - 1);
    if (o.img) { const im = o.img, s = Math.min((h - 3) / im.height, 14 / im.width, 1); g.drawImage(im, x + dx + 2, y + dx + (h - im.height * s) / 2, im.width * s, im.height * s); }
    words(g, label, o.img ? x + dx + 18 : x + dx + w / 2, y + dx + h / 2 + .3, { pix: !o.plain, size: o.size || 3.2, align: o.img ? 'left' : 'center', col: o.go ? '#fff' : COL.ink, weight: 700 });
  }
  // a card over the map: the cover dims what's under it
  function card(g, r, title) {
    g.fillStyle = 'rgba(20,16,10,.45)'; g.fillRect(0, 0, W, H);
    const [x, y, w, h] = r;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 2, y + 2, w, h);
    g.fillStyle = COL.panel; g.fillRect(x, y, w, h); g.strokeStyle = COL.ink; g.lineWidth = 1.5; g.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5);
    if (title) words(g, title, x + 5, y + 8, { pix: true, size: 4.2 });
  }
  // a white row in a list, with a picture
  function row(g, r, img, text, sub, o = {}) {
    const [x, y, w, h] = r;
    g.fillStyle = o.pressed ? COL.gold : '#fff'; g.fillRect(x, y, w, h); g.strokeStyle = o.pressed || o.next ? COL.ink : COL.line; g.lineWidth = .8; g.strokeRect(x + .4, y + .4, w - .8, h - .8);
    let tx = x + 4;
    const pw = o.pic || 22;
    if (img) { const s = Math.min((h - 2) / img.height, pw / img.width, 1); g.drawImage(img, x + 2, y + (h - img.height * s) / 2, img.width * s, img.height * s); tx = x + pw + 4; }
    words(g, text, tx, y + (sub ? h / 2 - 2.6 : h / 2), { size: o.size || 4.4 });
    if (sub) words(g, sub, tx, y + h / 2 + 3, { size: 3.6, weight: 400, col: COL.soft });
  }
  const heading = (g, s, x, y) => words(g, s, x, y, { size: 4.6, weight: 800 });

  // ---- the tool panel, top right, as #tools lays it out: two columns ----
  const TOOL_R = {};
  TOOLS.forEach((k, n) => { TOOL_R[k] = [PANEL + 2 + (n % 2) * 28, 4 + Math.floor(n / 2) * 25, 26, 23]; });
  const toolAt = k => [TOOL_R[k][0] + 13, TOOL_R[k][1] + 10];
  function tools(g, sel, h, list = TOOLS, R = TOOL_R, label = k => t('tools.' + k), icon = toolCanvas, size = 3.7) {
    for (const k of list) {
      const [x, y, w, hh] = R[k], on = pressing(h, R[k]), lit = on || k === sel;
      if (!on) { g.fillStyle = COL.shadow; g.fillRect(x + 1, y + 1, w, hh); }
      const d = on ? .5 : 0;
      g.fillStyle = lit ? COL.gold : COL.panel; g.fillRect(x + d, y + d, w, hh);
      g.strokeStyle = lit ? COL.ink : COL.line; g.lineWidth = 1.2; g.strokeRect(x + d + .6, y + d + .6, w - 1.2, hh - 1.2);
      const im = icon(k), s = Math.min((hh - 9) / im.height, (w - 4) / im.width);
      g.drawImage(im, x + d + (w - im.width * s) / 2, y + d + 2, im.width * s, im.height * s);
      words(g, label(k), x + d + w / 2, y + d + hh - 3.6, { size, align: 'center' });
    }
  }

  // ---- the map ----
  const GRASS = Array(8).fill('.........');
  function land(g, rows = GRASS, track = {}) {
    const ch = (x, y) => { const c = (rows[y] || '')[x]; return c == null ? null : c; };
    for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) paintCell(g, x * T, y * T, ch(x, y) || '.', track[x + ',' + y] || 0, d => ch(x + DX[d], y + DY[d]));
  }
  // a straight run of track along row y (or down column x), buffer stops at the ends
  function line(y, x0, x1, into = {}) {
    if (x1 < x0) return into;
    for (let x = x0; x <= x1; x++) into[x + ',' + y] = x0 === x1 ? 10 : (x > x0 ? 8 : 0) | (x < x1 ? 2 : 0);
    return into;
  }
  function column(x, y0, y1, into = {}) {
    for (let y = y0; y <= y1; y++) into[x + ',' + y] = (y > y0 ? 1 : 0) | (y < y1 ? 4 : 0);
    return into;
  }
  // a train facing right (dir 1) or left, its front `x` tiles along row y;
  // back: the engine faces the other way, pushing, as after turning back
  function train(g, kind, x, y, dir, cars, hide, back) {
    const vs = [{ eng: true, back }, ...cars.map(c => ({ car: c }))];
    if (back) vs.reverse();
    vs.forEach((v, k) => {
      v.x = (x - dir * (HALF + k * SP)) * T; v.y = y * T + 8; v.ang = dir > 0 ? 0 : Math.PI;
      if (!hide || !hide(v.x / T)) drawVehicle(g, v, kind);
    });
  }
  // there and back along a line: u from 0 to 2, a pause at each end
  function shuttle(g, kind, u, a, b, y, cars) {
    const q = u % 2 < 1 ? u % 1 : 1 - u % 1, f = q < .12 ? 0 : q > .88 ? 1 : (q - .12) / .76, x = a + (b - a) * f;
    if (u % 2 < 1) train(g, kind, x, y, 1, cars);
    else train(g, kind, x - trainLen({ kind, cars }), y, -1, cars, null, true);
  }
  function puffs(g, x, y, n = 3) {
    for (let i = 0; i < n; i++) { const px = x - i * 6, r = 1.5 + i; g.fillStyle = `rgba(240,240,236,${.8 - i * .2})`; g.fillRect(Math.round(px - r), Math.round(y - r - i * 3), Math.round(r * 2), Math.round(r * 2)); }
  }
  function floatText(g, s, x, y, col = C.y) {
    g.fillStyle = C.k; g.fillRect(x - 1, y - 1, RDG.textWidth(s) + 2, 7); RDG.text(g, s, x, y, col);
  }
  const worker = job => spr('worker', { colors: job === 'fireman' ? { ...C, b: C.r, y: C.D } : job === 'repair' ? { ...C, b: '#d08a20' } : C });
  const placeImg = {};
  const placeCan = art => placeImg[art] || (placeImg[art] = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; drawPlace(c.getContext('2d'), art, 0, 0); return c; })());
  const hisReady = k => ENGINES[k] && ENGINES[k].parts && ENGINES[k].parts.every(hisImg);

  // ---- the drive box, which takes the tools' place while you drive ----
  const DRV = { faster: [PANEL + 3, 28, 26, 13], slower: [PANEL + 31, 28, 26, 13], left: [PANEL + 3, 44, 26, 13], right: [PANEL + 31, 44, 26, 13], whistle: [PANEL + 3, 60, 26, 13], out: [PANEL + 31, 60, 26, 13] };
  function driveBox(g, h, kind, thr) {
    const D = STR.drive;
    g.fillStyle = COL.shadow; g.fillRect(PANEL + 1, 3, 59, 75); g.fillStyle = COL.panel; g.fillRect(PANEL, 2, 59, 75);
    g.strokeStyle = COL.line; g.lineWidth = 1.2; g.strokeRect(PANEL + .6, 2.6, 57.8, 73.8);
    words(g, t('engines.' + kind + '.0'), PANEL + 4, 9, { pix: true, size: 3.2 });
    g.fillStyle = COL.ink; g.fillRect(PANEL + 3, 15, 54, 7); g.fillStyle = '#e9dfc4'; g.fillRect(PANEL + 4, 16, 52, 5); g.fillStyle = COL.accent; g.fillRect(PANEL + 4, 16, 52 * thr / 3, 5);
    const lab = { faster: D.faster, slower: D.slower, left: D.left, right: D.right, whistle: D.whistle, out: D.out };
    for (const k in DRV) btn(g, DRV[k], lab[k], { go: k === 'faster', press: pressing(h, DRV[k]), size: 2.7 });
  }

  // ---- the pages, in the order a player meets things ----
  const P = {};

  // Track: tap it, then drag; the track follows the finger
  const lay0 = tc(2, 3), lay1 = tc(5, 3);
  P.track = { loop: 6, way: [at(PARK, 0), at(toolAt('track'), .5), ...tap(toolAt('track'), .7), at(lay0, 1.4), at(lay0, 1.6, 1), at(lay1, 3.2, 1), at(lay1, 3.4), at(PARK, 4.2), at(PARK, 6)],
    draw(g, k, now, h) {
      const n = k < 1.6 ? 0 : k >= 3.2 ? 5 : clamp(Math.floor(h.x / T), 2, 5);
      land(g, GRASS, n ? line(3, 2, n) : {});
      drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 6 * T, 2 * T);
      tools(g, k >= .7 ? 'track' : 'look', h);
    } };

  // Trains: Trains, Buy an engine, pick one, tap the track; off it goes
  const CARD = [24, 10, 112, 100];
  const BUY = [30, 22, 52, 12], TANKROW = [30, 50, 100, 17], PUT = tc(3, 3);
  P.trains = { loop: 8.4, way: [at(PARK, 0), at(toolAt('trains'), .5), ...tap(toolAt('trains'), .7), at(mid(BUY), 1.4), ...tap(mid(BUY), 1.6), at(mid(TANKROW), 2.3), ...tap(mid(TANKROW), 2.5), at(PUT, 3.3), ...tap(PUT, 3.5), at(PARK, 4.2), at(PARK, 8.4)],
    draw(g, k, now, h) {
      land(g, GRASS, line(3, 2, 5));
      drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 6 * T, 2 * T);
      if (k >= 3.5) shuttle(g, 'tank', (k - 3.5) / 2.3, 3.5, 5.9, 3, [{ k: 'grain' }]);
      tools(g, k >= .7 && k < 3.5 ? 'trains' : 'look', h);
      if (k >= 1 && k < 1.9) {
        card(g, CARD, t('rosterT'));
        btn(g, BUY, t('buyEngine'), { go: true, press: pressing(h, BUY), size: 2.9 });
        if (typeof trialsCard === 'function') btn(g, [86, 22, 44, 12], t('trialsBtn'), { size: 2.9 });
        btn(g, [100, 94, 30, 11], t('close'), { size: 2.9 });
      } else if (k >= 1.9 && k < 2.8) {
        card(g, CARD, t('shopT'));
        // his trains are first in the shop; one shows here only as his own drawing
        if (hisReady('farmer')) row(g, [30, 22, 100, 17], engSpr('farmer'), t('engines.farmer.0'), t('cost', { c: ENGINES.farmer.cost }));
        else words(g, t('oursT'), 30, 30, { size: 4.4, weight: 800 });
        row(g, TANKROW, engSpr('tank'), t('engines.tank.0'), t('cost', { c: ENGINES.tank.cost }), { pressed: pressing(h, TANKROW) });
        row(g, [30, 70, 100, 17], engSpr('american'), t('engines.american.0'), t('cost', { c: ENGINES.american.cost }));
        btn(g, [100, 94, 30, 11], t('back'), { size: 2.9 });
      } else if (k >= 2.8 && k < 3.5) {
        g.strokeStyle = C.y; g.lineWidth = 1; g.strokeRect(3 * T + .5, 3 * T + .5, T - 1, T - 1);
      }
    } };

  // Places: tap one to see what it makes and wants
  const FARM = [16, 46], PCLOSE = [96, 92, 34, 12];
  P.places = { loop: 6, way: [at(PARK, 0), at(FARM, .5), ...tap(FARM, .7), at(mid(PCLOSE), 2.9), ...tap(mid(PCLOSE), 3.1), at(PARK, 3.9), at(PARK, 6)],
    draw(g, k, now, h) {
      land(g, GRASS, line(3, 2, 5));
      drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 6 * T, 2 * T);
      if (k < 1 || k >= 3.4) train(g, 'tank', 3.6 + (k >= 3.4 ? ease((k - 3.4) / 2) * 2.3 : 0), 3, 1, [{ k: 'grain', load: k >= 3.4 ? 1 : null }]);
      tools(g, 'look', h);
      if (k >= 1 && k < 3.4) {
        card(g, CARD, t('places.farm'));
        g.drawImage(placeCan('farm'), 64, 15);
        heading(g, t('makes'), 30, 54);
        row(g, [30, 58, 100, 12], spr('grain'), t('cargoCap.grain') + ' · ' + t('waiting', { n: 3 }));
        heading(g, t('wants'), 30, 78);
        words(g, t('nothing'), 30, 85, { size: 4.2 });
        btn(g, PCLOSE, t('close'), { go: true, press: pressing(h, PCLOSE), size: 2.9 });
      }
    } };

  // Hills and rivers: drag over them, a tunnel and a bridge, then a train through
  const HILLS = Array(8).fill('..hh.w...'), h0 = tc(0, 3), h1 = tc(7, 3);
  P.land = { loop: 7, way: [at(PARK, 0), at(h0, .6), at(h0, .8, 1), at(h1, 3, 1), at(h1, 3.2), at(PARK, 3.8), at(PARK, 7)],
    draw(g, k, now, h) {
      const n = k < .8 ? -1 : k >= 3 ? 7 : clamp(Math.floor(h.x / T), 0, 7);
      land(g, HILLS, line(3, 0, n));
      if (k >= 3.3) train(g, 'express', -1 + (k - 3.3) * 3, 3, 1, [{ k: 'people', load: 1 }], fx => fx >= 2 && fx < 4);
      if (n >= 2 && k < 3.6) floatText(g, '-' + COST.h, 2 * T + 2, 2 * T + 2 - Math.min(4, (k - 1.4) * 4));
      tools(g, 'track', h);
    } };

  // Switches: tap where three tracks meet, and the train takes the other way
  const SW = tc(5, 2);
  P.switch = { loop: 7, way: [at(PARK, 0), at(SW, .6), ...tap(SW, .8), at(PARK, 1.6), at(PARK, 7)],
    draw(g, k, now, h) {
      const tr = line(2, 0, 8); tr['5,2'] = 2 | 4 | 8; column(5, 3, 7, tr); tr['5,3'] |= 1;
      land(g, GRASS, tr);
      const down = k >= .8, X = 5 * T, Y = 2 * T;
      g.fillStyle = C.k; g.fillRect(X + 6, Y + 6, 4, 4); g.fillStyle = C.y; g.fillRect(X + 7, Y + 7, 2, 2);
      const m = down ? [8, 12] : [12, 8]; g.fillStyle = C.k; g.fillRect(X + m[0] - 2, Y + m[1] - 2, 4, 4); g.fillStyle = C.y; g.fillRect(X + m[0] - 1, Y + m[1] - 1, 2, 2);
      const s = Math.max(0, k - 1.4) * 2;   // tiles from the left edge
      const cars = [{ k: 'coal', load: 1 }];
      if (s < 5.5) train(g, 'tank', s, 2, 1, cars);
      else {
        const along = s - 5.5;
        for (const q of [{ eng: true, d: 0 }, { car: cars[0], d: SP }]) {
          const yy = Y + 8 + (along - q.d) * T;
          drawVehicle(g, yy > Y + 8 ? { ...q, x: X + 8, y: yy, ang: Math.PI / 2 } : { ...q, x: X + 8 - (Y + 8 - yy), y: Y + 8, ang: 0 }, 'tank');
        }
      }
      tools(g, 'look', h);
    } };

  // Drive: the train's card, Drive it, then Faster
  const DTRAIN = tc(3, 4), DRIVEIT = [94, 92, 38, 12];
  const posAt = k => 3.2 + (k < 2.6 ? 0 : Math.min(k, 3.2) - 2.6) * .6 + Math.max(0, k - 3.2) * 1.05;
  P.drive = { loop: 7.2, way: [at(PARK, 0), at(DTRAIN, .5), ...tap(DTRAIN, .7), at(mid(DRIVEIT), 1.3), ...tap(mid(DRIVEIT), 1.5), at(mid(DRV.faster), 2.4), ...tap(mid(DRV.faster), 2.6), ...tap(mid(DRV.faster), 3.2), at(PARK, 4), at(PARK, 7.2)],
    draw(g, k, now, h) {
      land(g, GRASS, line(4, 0, 8));
      const x = posAt(k), thr = k < 2.6 ? 0 : k < 3.2 ? 1 : 2;
      train(g, 'express', x, 4, 1, [{ k: 'people', load: 1 }]);
      if (thr) puffs(g, (x - .3) * T, 4 * T + 4, 2 + thr);
      if (k < 1.8) tools(g, 'look', h); else driveBox(g, h, 'express', thr);
      if (k >= 1 && k < 1.8) {
        card(g, CARD, t('trainName', { n: 1, e: t('engines.express.0') }));
        g.drawImage(engSpr('express'), 62, 20);
        words(g, t('engines.express.1'), 30, 50, { size: 3.8, weight: 400, col: COL.soft });
        btn(g, [30, 92, 28, 12], t('close'), { size: 2.6 });
        btn(g, [61, 92, 30, 12], t('takeOff'), { size: 2.4 });
        btn(g, DRIVEIT, t('driveIt'), { go: true, press: pressing(h, DRIVEIT), size: 2.6 });
      }
    } };

  // the train's card for the next pages, opened from a tap on the train
  function trainCardTop(g, kind) {
    card(g, CARD, t('trainName', { n: 1, e: t('engines.' + kind + '.0') }));
    g.drawImage(engSpr(kind), 104, 20);
  }
  // Cars: tap a car, and what it carries changes
  const CAR = [[30, 44, 30, 24], [64, 44, 30, 24]], CCLOSE = [100, 92, 30, 12];
  const carOf = k => k < 1.2 ? 'coal' : k < 2 ? 'logs' : 'grain';
  P.cars = { loop: 6.4, way: [at(PARK, 0), at(mid(CAR[1]), .9), ...tap(mid(CAR[1]), 1.1), ...tap(mid(CAR[1]), 1.9), at(mid(CCLOSE), 2.7), ...tap(mid(CCLOSE), 2.9), at(PARK, 3.6), at(PARK, 6.4)],
    draw(g, k, now, h) {
      land(g, GRASS, line(4, 0, 8));
      const cars = [{ k: 'goods', load: 1 }, { k: carOf(k), load: 1 }];
      train(g, 'ten', 3.6 + Math.max(0, k - 3.2) * 1.1, 4, 1, cars);
      tools(g, 'look', h);
      if (k < 3.2) {
        trainCardTop(g, 'ten');
        heading(g, t('carsT'), 30, 36);
        cars.forEach((c, n) => {
          const [x, y, w, hh] = CAR[n], on = pressing(h, CAR[n]);
          g.fillStyle = on ? COL.gold : '#fff'; g.fillRect(x, y, w, hh); g.strokeStyle = COL.line; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, hh - 1);
          const s = spr(c.k); g.drawImage(s, x + (w - s.width) / 2, y + 3);
          words(g, t('cargoCap.' + c.k), x + w / 2, y + hh - 5, { size: 3.8, align: 'center' });
        });
        btn(g, CCLOSE, t('close'), { press: pressing(h, CCLOSE), size: 2.9 });
      }
    } };

  // Duties: tap Work train, and it goes to clear a fallen tree
  const DUTY_R = {}; DUTIES.forEach((d, n) => { DUTY_R[d] = [30 + (n % 2) * 50, 40 + Math.floor(n / 2) * 20, 46, 17]; });
  const DCLOSE = [100, 92, 30, 12];
  P.duty = { loop: 7.4, way: [at(PARK, 0), at(mid(DUTY_R.work), .9), ...tap(mid(DUTY_R.work), 1.1), at(mid(DCLOSE), 1.9), ...tap(mid(DCLOSE), 2.1), at(PARK, 2.8), at(PARK, 7.4)],
    draw(g, k, now, h) {
      const kk = k - 2.4;   // seconds since the card closed
      land(g, ['.........', '.........', '....ttt..', '....ttt..', '.........', '.........', '.........', '.........'], line(4, 0, 8));
      const wx = kk < 0 ? 1.4 : kk < 1.8 ? 1.4 + kk * 1.6 : 4.3;
      train(g, 'tank', wx, 4, 1, [{ k: k < 1.1 ? 'goods' : 'crane' }]);
      if (kk < 3.6) { const s = spr('tree'); g.drawImage(s, 5 * T + 8 - (s.width >> 1), 4 * T + 8 - (s.height >> 1)); }
      if (kk >= 1.8 && kk < 3.6) g.drawImage(spr('crane'), (wx - 1.4) * T, 4 * T - 10 + Math.round(Math.sin(k * 8)));
      tools(g, 'look', h);
      if (k < 2.4) {
        trainCardTop(g, 'tank');
        heading(g, t('dutyT'), 30, 34);
        for (const d of DUTIES) row(g, DUTY_R[d], spr(DUTY[d][0]), t('duties.' + d), null, { pressed: d === (k < 1.1 ? 'freight' : 'work'), pic: 12, size: 3.8 });
        btn(g, DCLOSE, t('close'), { press: pressing(h, DCLOSE), size: 2.9 });
      }
    } };

  // Schedules: Add a stop, pick a place; the train goes there by itself
  const ADD = [86, 92, 44, 12], OAKROW = [30, 48, 100, 18], SBACK = [30, 92, 30, 12];
  P.sched = { loop: 8, way: [at(PARK, 0), at(mid(ADD), .8), ...tap(mid(ADD), 1), at(mid(OAKROW), 1.7), ...tap(mid(OAKROW), 1.9), at(mid(SBACK), 2.6), ...tap(mid(SBACK), 2.8), at(PARK, 3.5), at(PARK, 8)],
    draw(g, k, now, h) {
      land(g, GRASS, line(3, 2, 5));
      drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 6 * T, 2 * T);
      const go = Math.max(0, k - 3.1);
      if (go < 2.6) train(g, 'american', 3.4 + ease(go / 2.2) * 2.5, 3, 1, [{ k: 'grain', load: 1 }]);
      else train(g, 'american', 5.9 - ease((go - 2.6) / 2.2) * 2.5 - trainLen({ kind: 'american', cars: [{ k: 'grain' }] }), 3, -1, [{ k: 'grain' }], null, true);
      tools(g, 'look', h);
      const two = k >= 1.9;
      if (k < 1.3 || (k >= 2.2 && k < 3.1)) {
        card(g, CARD, t('scheduleT'));
        const next = two && go > 2.6 ? 0 : two ? 1 : 0;
        row(g, [30, 20, 100, 13], null, '1. ' + t('places.farm'), null, { next: next === 0 });
        if (two) row(g, [30, 36, 100, 13], null, '2. ' + t('places.oak'), null, { next: next === 1 });
        btn(g, SBACK, t('back'), { press: pressing(h, SBACK), size: 2.9 });
        btn(g, ADD, t('addStop'), { go: true, press: pressing(h, ADD), size: 2.9 });
      } else if (k >= 1.3 && k < 2.2) {
        card(g, CARD, t('stopPick'));
        row(g, [30, 26, 100, 18], placeCan('farm'), t('places.farm'));
        row(g, OAKROW, placeCan('oak'), t('places.oak'), null, { pressed: pressing(h, OAKROW) });
      }
    } };

  // The crew: Crew, then Hire; a new driver joins the list
  const HIRE = [30, 60, 70, 12], WCLOSE = [96, 92, 34, 12];
  P.crew = { loop: 6, way: [at(PARK, 0), at(toolAt('crew'), .5), ...tap(toolAt('crew'), .7), at(mid(HIRE), 1.5), ...tap(mid(HIRE), 1.7), at(mid(WCLOSE), 2.9), ...tap(mid(WCLOSE), 3.1), at(PARK, 3.8), at(PARK, 6)],
    draw(g, k, now, h) {
      land(g, GRASS, line(4, 0, 8));
      const leave = Math.max(0, k - 3.6);
      train(g, 'ten', 4 + leave * leave * .5, 4, 1, [{ k: 'coal', load: 1 }]);
      tools(g, k >= .7 && k < 3.4 ? 'crew' : 'look', h);
      if (k >= 1 && k < 3.4) {
        card(g, CARD, t('crewT'));
        heading(g, t('jobs.driver'), 30, 28);
        row(g, [30, 32, 100, 12], worker('driver'), NAMES[0] + ' · ' + t('traits.careful.0'));
        if (k >= 1.7) row(g, [30, 46, 100, 12], worker('driver'), NAMES[1] + ' · ' + t('traits.speedy.0'));
        btn(g, HIRE, t('hire', { n: k >= 1.7 ? NAMES[2] : NAMES[1] }), { press: pressing(h, HIRE), size: 2.9 });
        btn(g, WCLOSE, t('close'), { go: true, press: pressing(h, WCLOSE), size: 2.9 });
      }
    } };

  // Trouble: tap the rock slide, send a repair crew, and the line is clear
  const ROCK = tc(5, 3), SEND = [30, 90, 100, 13];
  P.trouble = { loop: 7.4, way: [at(PARK, 0), at(ROCK, .6), ...tap(ROCK, .8), at(mid(SEND), 1.5), ...tap(mid(SEND), 1.7), at(PARK, 2.4), at(PARK, 7.4)],
    draw(g, k, now, h) {
      land(g, ['hhhh.....', 'hhhhh....', 'hhhhh....', '.........', '.........', '.........', '.........', '.........'], line(3, 0, 8));
      const clear = k >= 4.6, x = clear ? 4.1 + (k - 4.6) * 2 : 4.1;
      train(g, 'ten', x, 3, 1, [{ k: 'coal', load: 1 }, { k: 'logs', load: 1 }]);
      if (!clear) { const s = spr('rock'); g.drawImage(s, 5 * T + 8 - (s.width >> 1), 3 * T + 8 - (s.height >> 1)); }
      if (k >= 2.1 && k < 4.6) {
        const walk = ease((k - 2.1) / 1), b = Math.round(Math.sin(now / 150));
        g.drawImage(worker('repair'), 5 * T - 3, 7 * T - walk * 3.6 * T + b);
        g.drawImage(worker('repair'), 6 * T - 2, 7.4 * T - walk * 3.8 * T - b);
      }
      tools(g, 'look', h);
      if (k >= 1 && k < 2.1) {
        card(g, CARD, t('troubleT.rock'));
        const s = spr('rock'); g.drawImage(s, 80 - s.width, 30, s.width * 2, s.height * 2);
        btn(g, SEND, t('sendCrewFree'), { go: true, press: pressing(h, SEND), size: 2.9 });
      }
    } };

  // Engine sheds: the tool, a tap on a straight track; a worn engine comes out mended
  const SHED = tc(4, 3);
  P.shed = { loop: 7, way: [at(PARK, 0), at(toolAt('shed'), .5), ...tap(toolAt('shed'), .7), at(SHED, 1.3), ...tap(SHED, 1.5), at(PARK, 2.2), at(PARK, 7)],
    draw(g, k, now, h) {
      land(g, GRASS, line(3, 0, 8));
      const built = k >= 1.5, x = -1 + Math.max(0, k - 2) * 2.1, past = x - HALF > 5;
      train(g, 'mogul', x, 3, 1, [{ k: 'goods', load: 1 }], built ? fx => fx >= 4 && fx < 5 : null);
      if (built) drawShed(g, 4 * T, 3 * T, 10);
      const ex = (x - HALF) * T;
      if (k >= 2 && (ex < 4 * T || ex > 5 * T)) g.drawImage(spr(past ? 'star' : 'wrench'), Math.round(ex) - 3, 3 * T - 8 + Math.round(Math.sin(now / 250)));
      tools(g, k >= .7 && k < 1.5 ? 'shed' : 'look', h);
    } };

  // New land: the FOR SALE sign, Buy it, and the shade lifts
  const SIGN = [40, 46], BUYIT = [62, 90, 68, 13];
  const MTN = ['mmmmm....', 'mmmmm....', '.........', '.........', '.c.......', '.c.......', '.........', '.........'];
  P.land2 = { id: 'land', loop: 6.4, way: [at(PARK, 0), at(SIGN, .6), ...tap(SIGN, .8), at(mid(BUYIT), 1.6), ...tap(mid(BUYIT), 1.8), at(PARK, 2.5), at(PARK, 6.4)],
    draw(g, k, now, h) {
      const bought = k >= 2.1, n = bought ? Math.min(4, Math.floor((k - 2.4) * 3)) : 0;
      land(g, MTN, line(3, 5 - Math.max(0, n), 8));
      drawPlace(g, 'quarry', 0, 2 * T);
      if (!bought) {
        g.fillStyle = 'rgba(30,26,16,.45)'; g.fillRect(0, 0, 5 * T, 8 * T);
        const s = t('forSale'), w = RDG.textWidth(s), X = SIGN[0] - w / 2;
        g.fillStyle = C.k; g.fillRect(X - 3, SIGN[1] - 5, w + 6, 11); g.fillStyle = C.r; g.fillRect(X - 2, SIGN[1] - 4, w + 4, 9); RDG.text(g, s, X, SIGN[1] - 2, '#fff');
      }
      tools(g, 'look', h);
      if (k >= 1 && k < 2.1) {
        card(g, CARD, t('lands.north.0'));
        words(g, t('landAsk', { c: BUILTIN_LAND.north.cost }), 30, 30, { size: 4.2 });
        btn(g, [30, 90, 28, 13], t('close'), { size: 2.9 });
        btn(g, BUYIT, t('buyLand', { c: BUILTIN_LAND.north.cost }), { go: true, press: pressing(h, BUYIT), size: 2.6 });
      }
    } };

  // Make a map: the maker's tools in three columns; paint, then put a town down
  const MK = typeof PAINT === 'object' ? ['move', 'grass', 'trees', 'hills', 'mountains', 'cliffs', 'water', 'sea', 'town'] : [];
  const MK_R = {}; MK.forEach((k, n) => { MK_R[k] = [PANEL + 2 + (n % 3) * 19, 4 + Math.floor(n / 3) * 21, 18, 19]; });
  const mkAt = k => [MK_R[k][0] + 9, MK_R[k][1] + 8];
  const mkIcon = k => k === 'move' ? toolCanvas('look') : k === 'town' ? placeCan('oak') : terrainTile(PAINT[k], 1, 1);
  const p0 = tc(0, 1), p1 = tc(6, 1), TOWN = tc(3.5, 4.5);
  P.maker = { loop: 7.4, way: MK.length ? [at(PARK, 0), at(mkAt('mountains'), .5), ...tap(mkAt('mountains'), .7), at(p0, 1.3), at(p0, 1.5, 1), at(p1, 3, 1), at(p1, 3.2), at(mkAt('town'), 3.8), ...tap(mkAt('town'), 4), at(TOWN, 4.6), ...tap(TOWN, 4.8), at(PARK, 5.5), at(PARK, 7.4)] : [at(PARK, 0)],
    draw(g, k, now, h) {
      const rows = GRASS.map(r => (r + '....').split(''));
      const n = k < 1.5 ? -1 : k >= 3 ? 6 : clamp(Math.floor(h.x / T), 0, 6);
      for (let x = 0; x <= n; x++) rows[1][x] = 'm';
      for (let y = 5; y < 8; y++) for (let x = 6; x < 13; x++) rows[y][x] = 's';
      land(g, rows.map(r => r.join('')));
      if (k >= 4.8) drawPlace(g, 'oak', 3 * T, 4 * T);
      if (!MK.length) return;
      const sel = k < .7 ? 'move' : k < 4 ? 'mountains' : 'town';
      tools(g, sel, h, MK, MK_R, k => k === 'town' ? t('kinds.town') : t('mk.' + k), mkIcon, 2.9);
    } };

  // The rival: its road and truck, then the Deconstruction train tears the road up
  const DECO = tc(4, 0);
  P.rival = { loop: 8, way: [at(PARK, 0), at(DECO, 2.2), ...tap(DECO, 2.4), at(PARK, 3.1), at(PARK, 8)],
    draw(g, k, now, h) {
      land(g, GRASS, column(4, 0, 7));
      drawPlace(g, 'farm', 0, 2 * T); drawPlace(g, 'oak', 6 * T, 2 * T);
      const torn = k > 4.9;
      for (let x = 2; x <= 5; x++) {
        if (torn && x >= 3 && x <= 5) continue;
        g.fillStyle = '#7a7468'; g.fillRect(x * T, 3 * T + 3, T, 10); g.fillStyle = C.y; g.fillRect(x * T + 2, 3 * T + 7.5, 12, 1);
        if (x === 4) g.drawImage(trackTile(5), x * T, 3 * T);
      }
      if (typeof drawTruck === 'function') {
        const tx = !torn ? 2.4 + ((k % 2.6) / 2.6) * 2.8 : 2.4;
        drawTruck(g, tx * T, 3 * T + 8, torn ? Math.PI : 0, k < 2.6 ? 'grain' : null);
      }
      // his Deconstruction train, as his drawing, coming down the track
      if (k >= 2.4 && hisReady('deco')) {
        let y = -1 * T + (k - 2.4) * 1.6 * T;
        for (const part of ENGINES.deco.parts) { drawVehicle(g, { part, eng: part === ENGINES.deco.parts[0], x: 4 * T + 8, y: y - part[1] / 2, ang: Math.PI / 2 }, 'deco'); y -= part[1] + 1; }
      }
      if (k > 4.9 && k < 6) RDG.text(g, 'CRUNCH', 4 * T - 6, 2 * T + 4, C.r);
      tools(g, 'trains', h);
      if (k < 2.4 && hisReady('deco')) {
        // the message line the game shows while a bought engine waits to go on
        g.fillStyle = COL.panel; g.fillRect(4, 100, 134, 16); g.strokeStyle = COL.ink; g.lineWidth = 1; g.strokeRect(4.5, 100.5, 133, 15);
        g.drawImage(engSpr('deco'), 6, 102, 22, 12);
        words(g, t('placeTrain', { e: t('engines.deco.0') }), 31, 108, { size: 3 });
      }
    } };

  // Speed trials: tap Shovel coal to keep the needle in the green; it wins
  const SHOVEL = [128, 96, 64, 16], TAPS = [.9, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5];
  const trialWay = [at(PARK, 0), at(mid(SHOVEL), .7)];
  for (const s of TAPS) trialWay.push(...tap(mid(SHOVEL), s));
  trialWay.push(at(PARK, 5.4), at(PARK, 7.4));
  P.trials = { loop: 7.4, way: trialWay,
    draw(g, k, now, h) {
      g.fillStyle = '#8fd17a'; g.fillRect(0, 0, W, H);
      const endX = 170;
      for (let y = 0; y < 84; y += 4) { g.fillStyle = (y / 4) % 2 ? '#fff' : C.k; g.fillRect(endX, y, 3, 4); }
      const last = TAPS.filter(s => s <= k).pop();
      const p = last == null ? Math.max(30, 60 - k * 30) : Math.max(40, 82 - (k - last) * 22);   // pressure, 0 to 100
      const run = t2 => 20 + t2 * 26;
      [['express', 1.08], ['american', .96], ['horse', 1]].forEach(([kind, sp], n) => {
        const y = 6 + n * 26;
        g.fillStyle = '#6b4423'; for (let x = 0; x < W; x += 5) g.fillRect(x, y + 13, 2, 7);
        g.fillStyle = '#c8ccd4'; g.fillRect(0, y + 14, W, 1); g.fillRect(0, y + 18, W, 1);
        const s = engSpr(kind, true), X = Math.min(endX + 18, run(Math.max(0, k - .9) * sp * (n ? 1 : 1.12)));
        g.drawImage(s, Math.round(X - s.width), y + 20 - s.height);
      });
      // the gauge: red low, green sweet, red too high
      const gx = 8, gy = 100, gw = 100;
      words(g, t('pressure'), gx, gy - 6, { size: 4.2 });
      g.fillStyle = C.k; g.fillRect(gx - 1, gy - 1, gw + 2, 7); g.fillStyle = '#5a3818'; g.fillRect(gx, gy, gw, 5);
      g.fillStyle = '#3f8a3c'; g.fillRect(gx + gw * TRIALS.green[0] / 100, gy, gw * (TRIALS.green[1] - TRIALS.green[0]) / 100, 5);
      g.fillStyle = C.r; g.fillRect(gx + gw * .95, gy, gw * .05, 5);
      g.fillStyle = C.y; g.fillRect(gx + gw * p / 100 - 1, gy - 2, 2, 9);
      if (k > 6) floatText(g, STR.ranks[0], endX - 20, 10);
      btn(g, SHOVEL, t('shovel'), { go: true, press: pressing(h, SHOVEL), size: 3.2 });
    } };

  // the order a player meets them; the map maker, the rival and the speed
  // trials last, in the order their rounds came (the news card below
  // relies on it). A page whose file didn't load is left out.
  const ORDER = [['track', 'track'], ['trains', 'trains'], ['places', 'places'], ['land', 'land'], ['switch', 'switch'], ['drive', 'drive'],
    ['cars', 'cars'], ['duty', 'duty'], ['sched', 'sched'], ['crew', 'crew'], ['trouble', 'trouble'], ['shed', 'shed'],
    ['land2', 'newland'], ['maker', 'maker'], ['rival', 'rival'], ['trials', 'trials']];
  const need = { maker: () => MK.length, rival: () => typeof drawTruck === 'function', trials: () => typeof TRIALS === 'object' };
  const pages = () => ORDER.filter(([id]) => !need[id] || need[id]()).map(([id, s]) => {
    const pg = P[id];
    return { id: pg.id || (id === 'land' ? 'hills' : id), title: B[s][0], text: B[s][1], loop: pg.loop, way: pg.way, draw: pg.draw };
  });
  return { pages, P };
})();

const BOOK = SLBOOK.pages();
let bookFrom = 'help';
const book = RDG.book({ w: 200, h: 120, scale: 2, pages: BOOK, labels: STR.book.labels, onClose: () => bookFrom === 'title' ? titleScreen() : closeCard() });
function openBook(from, page = 0) { bookFrom = from; toggleHelp(false); openCard('<div id="book"></div>'); book.show($('#book'), page); }
RDG.howto(() => openBook('help'));
// Someone who saw an older book gets one card about what's new, which opens
// the book at the first page they haven't seen. `seenVer` is the round of the
// book a device was shown (round 2 kept `seenNew`); NEW_FROM is the page each
// one starts at. Round 3 added New land, 4 the map maker, 5 the rival and 6
// the speed trials. The 23 Dec redraw kept the same topics, so BOOK_VER
// stays 6; it put round 2's pages (duties to sheds) before New land, so a
// round 1 device starts at Duties.
const BOOK_VER = 6, NEW_FROM = { 1: 'duty', 2: 'land', 3: 'maker', 4: 'rival', 5: 'trials' };
let NEW_PAGE = 0;
function newsCard() {
  if (NEW_PAGE < 0) NEW_PAGE = 0;
  openCard(`<h2 id="cardTitle">${t('book.newT')}</h2><p>${t('book.news')}</p><div class="row"><button class="btn" type="button" data-act="close">${t('book.start')}</button><button class="btn go" type="button" data-act="bookNew">${t('book.open')}</button></div>`);
}
