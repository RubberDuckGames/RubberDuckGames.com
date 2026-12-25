// Conquest: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). The first book (6 Nov) was
// Conquest's own: twenty little moving scenes of a 5 by 3 map, with a ring
// where a tap would be, and no shop, panel, Teams card or End turn, so it
// showed what happens and not what to press. Each page is now a small copy of
// the game screen: the map drawn with game.js's own paintTiles, drawCity,
// drawFlag and drawUnit, the side panel on the right as panel() fills it,
// the bar's pills along the top, the Teams card as teamsCard() draws it, and
// the kit's hand tapping them, then what happens.
//
// Drawn in 200 x 120 at twice the size. A map square is 24 units (half of
// TS, the size paintTiles already paints at), so the map's own drawing code
// runs inside a half scale. Everything a page shows is worked out from k
// (seconds into the loop), so a frame drawn by itself is the same as one
// drawn while it plays. The game's cards aren't on RDG.card, so the book
// sits in the game's own card (`openBook`), the way the old one did.
Object.assign(STR, {
  b_move_t: 'Move', b_move: 'Tap your unit, then a light square.',
  b_look_t: 'Look around', b_look: 'Drag the map to look. Tap + or − to zoom.',
  b_fire_t: 'Fire', b_fire: 'Tap your unit, then an enemy in a red box.',
  b_end_t: 'End turn', b_end: 'Filled square: it can move. Empty: it can fire. Then tap End turn.',
  b_buy_t: 'Buy units', b_buy: 'Tap your city, then a unit in the list.',
  b_take_t: 'Take cities', b_take: 'Move onto a city to take it. It pays you every turn.',
  b_dist_t: 'Districts', b_dist: 'Tap your city, then a district. The first is free, then 1 each.',
  b_virus_t: 'Viruses', b_virus: 'A sick city makes half. Hospital cures it; Quarantine keeps it out.',
  b_build_t: 'Build guns', b_build: 'Tap open ground by your unit, then a gun. AA fires on its own.',
  b_ships_t: 'Ships', b_ships: 'Tap open water next to your unit, then a ship.',
  b_air_t: 'Planes', b_air: 'Planes carry 10 fuel. Land in your city to fill up.',
  b_rw_t: 'Runways', b_rw: 'Land planes on a runway. Tap it, then Take off.',
  b_bomb_t: 'Bombers', b_bomb: 'Fly next to a ground unit, then tap it to bomb.',
  b_carry_t: 'Transports', b_carry: 'Move a unit under it. Tap Drop off, then a green square.',
  b_teams_t: 'Teams', b_teams: 'Fire on a team and it likes you less. At −2 it’s your enemy.',
  b_ally_t: 'Make an ally', b_ally: 'Tap Teams, then Give 4 money twice. At +1 you’re allies.',
  b_mend_t: 'Mend an enemy', b_mend: 'Gifts bring an enemy back to neutral, never to allies.',
  b_lock_t: 'Lock down', b_lock: 'A sick ally can pass a virus down the trade route. Tap Lock down.',
  b_nuke_t: 'Nuclear bomber', b_nuke: 'One big bomb, 1 square away. It hits all around. Land to reload.',
  b_silo_t: 'Launch silo', b_silo: 'Tap your silo, then Launch, then a target. It takes turns to land.',
  b_treaty_t: 'Nuke treaty', b_treaty: 'In Teams, tap Sign nuke treaty. Break it, and all turn on you.',
  b_reactor_t: 'Reactor', b_reactor: 'Tap your reactor, then a Power. More pays more, but may blow up.',
  b_creative_t: 'Creative mode', b_creative: 'In creative mode, tap an empty square to put any unit there.',
  b_maker_t: 'Map maker', b_maker: 'Tap Map maker on the start card, then drag to paint.',
  b_level_t: 'Your level: {name}', b_level: 'You start with {m}. Computer teams get {pay} of their city money.',
  bTurns: 'Turns left: {n}', bStandoff: 'Standoff', bTreaty: 'Treaty', bCured: 'Cured', bFallout: 'Fallout',
});

const CQBOOK = (() => {
  const INK = '#e8dfc8', SOFT = '#b9ad92', PANEL = '#3b382c', LINE = '#5d5843', GOLD = '#c9a44a', DARK = '#1b1a15', ROW = '#2f2d23', LIT = '#e8c35a', RED = '#e0553f', GREEN = '#7fb069', WARN = '#e3a07a';
  const S = 24, MX = 3, MY = 15, Q = S / TS;           // a square on the page, the map's corner, and the scale the game's drawing runs at
  const PARK = [104, 113];
  const ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
  const span = (k, a, b) => ease((k - a) / (b - a));   // 0 before a, 1 after b
  const in_ = (k, a, b) => k >= a && k < b;
  const tap = (s, x, y) => [[s, x, y, 1], [s + .22, x, y, 0]];
  const tc = (x, y) => [MX + x * S + S / 2, MY + y * S + S / 2];     // the middle of map square (x, y) on the page
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
  const hot = (h, r) => !!(h && h.down && h.x >= r[0] && h.x <= r[0] + r[2] && h.y >= r[1] && h.y <= r[1] + r[3]);
  const U = (type, side, x, y, more = {}) => ({ type, side, px: x, py: y, hp: UNITS[type].hp, fuel: FUEL, moved: false, acted: false, ang: side === 'green' ? Math.PI / 2 : -Math.PI / 2, cargo: [], ...more });

  // ---- words
  function say(g, s, x, y, o = {}) {
    const size = o.size || 4, face = o.pixel ? '"Press Start 2P", monospace' : 'Lexend, Verdana, sans-serif';
    g.font = `${o.weight || 400} ${size}px ${face}`;
    if (o.max && g.measureText(s).width > o.max) g.font = `${o.weight || 400} ${size * o.max / g.measureText(s).width}px ${face}`;
    g.fillStyle = o.c || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  function wrap(g, s, x, y, w, o = {}) {
    const size = o.size || 3.6, lh = size * 1.3;
    g.font = `400 ${size}px Lexend, Verdana, sans-serif`;
    let line = '', n = 0;
    for (const word of s.split(' ')) {
      const tr = line ? line + ' ' + word : word;
      if (g.measureText(tr).width > w && line) { say(g, line, x, y + n++ * lh, { ...o, size }); line = word; } else line = tr;
    }
    if (line) say(g, line, x, y + n * lh, { ...o, size });
    return y + (n + 1) * lh;
  }
  // a unit's picture fitted in a square, its middle at (x, y)
  function icon(g, type, side, x, y, size) {
    const sp = sprite(type, side); if (!sp) return;
    const q = Math.min(size / sp.width, size / sp.height);
    g.drawImage(sp, x - sp.width * q / 2, y - sp.height * q / 2, sp.width * q, sp.height * q);
  }

  // ---- the bar's pills, along the top, as the game's .pill draws them
  function pill(g, word, r, h, c) {
    const d = hot(h, r) ? .6 : 0;
    if (!d) { g.fillStyle = DARK; g.fillRect(r[0] + 1, r[1] + 1, r[2], r[3]); }
    g.fillStyle = PANEL; g.fillRect(r[0] + d, r[1] + d, r[2], r[3]);
    g.strokeStyle = d ? LIT : LINE; g.lineWidth = .8; g.strokeRect(r[0] + d + .4, r[1] + d + .4, r[2] - .8, r[3] - .8);
    say(g, word, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .2, { pixel: true, size: 3, align: 'center', max: r[2] - 3, c });
  }
  const MONEY = [3, 2, 40, 10], TEAMSR = [158, 2, 26, 10];
  const money = (g, m, c) => pill(g, typeof m === 'string' ? m : t('money', { m: fmt(m) }), MONEY, null, c);
  const teamsPill = (g, h) => pill(g, t('teams'), TEAMSR, h);

  // ---- the map: rows of letters as paintTiles reads them ('.' land, 'w'
  // water, 'f' forest, 'm' rock), cols x 4 squares; fn draws on it with the
  // game's own code, in the game's squares. o.ox shifts it (a drag), o.z zooms.
  const TILES = {};
  function map(g, rows, now, fn, o = {}) {
    const key = rows.join('/'), tiles = TILES[key] || (TILES[key] = paintTiles(rows, 31 + Object.keys(TILES).length));
    g.fillStyle = '#2b2a22'; g.fillRect(0, 0, 200, 120);   // the page behind it all, as the game's body
    g.fillStyle = DARK; g.fillRect(MX - 2, MY - 2, 5 * S + 4, 4 * S + 4);
    g.save(); g.beginPath(); g.rect(MX, MY, 5 * S, 4 * S); g.clip();
    g.fillStyle = '#2e4a62'; g.fillRect(MX, MY, 5 * S, 4 * S);
    if (o.z && o.z !== 1) { const cx = MX + 2.5 * S, cy = MY + 2 * S; g.translate(cx, cy); g.scale(o.z, o.z); g.translate(-cx, -cy); }
    g.translate(MX - (o.ox || 0), MY);
    g.drawImage(tiles, 0, 0, rows[0].length * S, rows.length * S);
    g.scale(Q, Q);
    fn && fn(g);
    g.restore();
  }
  // inside map(): the game's marks, in its squares
  const lit = (g, list) => { for (const [x, y] of list) { g.fillStyle = 'rgba(232,223,200,.22)'; g.fillRect(x * TS + 3, y * TS + 3, TS - 6, TS - 6); g.fillStyle = 'rgba(232,223,200,.7)'; g.fillRect(x * TS + TS / 2 - 2, y * TS + TS / 2 - 2, 4, 4); } };
  const greenSq = (g, list) => { for (const [x, y] of list) { g.fillStyle = 'rgba(127,176,105,.35)'; g.fillRect(x * TS + 3, y * TS + 3, TS - 6, TS - 6); } };
  const picked = (g, x, y) => brackets(x, y, LIT, 2, 10, 3, g);
  const redBox = (g, x, y) => brackets(x, y, RED, 1, 12, 4, g);
  const near = (x, y, n, skip = []) => { const out = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const d = Math.abs(i - x) + Math.abs(j - y); if (d && d <= n && !skip.some(([a, b]) => a === i && b === j)) out.push([i, j]); } return out; };
  function num(g, text, x, y, k, c = '#f2d98a') {
    if (k <= 0 || k >= 1) return;
    g.font = '12px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = DARK; g.fillText(text, x * TS + TS / 2 + 2, y * TS + 12 - k * 16 + 2);
    g.fillStyle = c; g.fillText(text, x * TS + TS / 2, y * TS + 12 - k * 16);
  }
  function shot(g, x0, y0, x1, y1, k) {
    if (k <= 0 || k >= 1) return;
    const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1), X0 = x0 * TS + TS / 2, Y0 = y0 * TS + TS / 2, X1 = x1 * TS + TS / 2, Y1 = y1 * TS + TS / 2;
    g.strokeStyle = '#f2d98a'; g.lineWidth = 3; g.beginPath();
    g.moveTo(X0 + (X1 - X0) * b, Y0 + (Y1 - Y0) * b); g.lineTo(X0 + (X1 - X0) * a, Y0 + (Y1 - Y0) * a); g.stroke();
  }
  function boom(g, x, y, k) {
    if (k <= 0 || k >= 1) return;
    const cx = x * TS + TS / 2, cy = y * TS + TS / 2, r = 6 + k * 22;
    for (let i = 0; i < 10; i++) { const an = i * .63, d = r * (.4 + (i % 3) * .3); g.fillStyle = i % 2 ? '#e0a040' : '#5a5040'; g.fillRect(cx + Math.cos(an) * d - 3, cy + Math.sin(an) * d - 3, 6, 6); }
  }
  function tag(g, text, x, y, c = INK) {      // a little label on a dark box, in the game's squares
    g.font = '10px "Press Start 2P", monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const w = g.measureText(text).width + 12;
    g.fillStyle = DARK; g.fillRect(x, y, w, 20); g.fillStyle = c; g.fillText(text, x + 6, y + 14);
  }
  const city = (g, x, y, owner, now, more = {}) => { drawCity({ x, y, ...more }, now, g); drawFlag({ x, y, owner }, g); };

  // ---- the side panel, right of the map, as panel() fills #info
  const SIDE = [127, 15, 70, 84], SX = 130, SW = 64;
  function side(g, title) {
    g.fillStyle = PANEL; g.fillRect(...SIDE); g.strokeStyle = LINE; g.lineWidth = 1; g.strokeRect(SIDE[0] + .5, SIDE[1] + .5, SIDE[2] - 1, SIDE[3] - 1);
    if (title) say(g, title, SX, 21, { pixel: true, size: 3.2, max: SW });
  }
  const sideHint = (g, title, line) => { side(g, title); wrap(g, line, SX, 28, SW, { c: SOFT }); };
  const grp = (g, word, y) => say(g, word, SX, y, { pixel: true, size: 2.6, c: GOLD });
  // a .buy row: the unit's picture, its name, and on the right its cost or button word
  const rowR = y => [SX, y, SW, 10];
  function buyRow(g, h, type, word, right, y, o = {}) {
    const r = rowR(y), d = hot(h, r) ? .5 : 0;
    g.globalAlpha = o.off ? .5 : 1;
    g.fillStyle = ROW; g.fillRect(r[0] + d, r[1] + d, r[2], r[3]);
    g.strokeStyle = d ? LIT : LINE; g.lineWidth = .8; g.strokeRect(r[0] + d + .4, r[1] + d + .4, r[2] - .8, r[3] - .8);
    icon(g, type, 'green', r[0] + 6 + d, r[1] + 5 + d, 8);
    say(g, word, r[0] + 12 + d, r[1] + 5.2 + d, { size: 3.4, max: 34 });
    say(g, String(right), r[0] + r[2] - 2 + d, r[1] + 5.2 + d, { pixel: true, size: 2.4, align: 'right', max: 20 });
    g.globalAlpha = 1;
    return r;
  }
  // a .dbtn: districts and power; on is picked (gold)
  function dbtn(g, h, word, r, on) {
    const d = hot(h, r) ? .5 : 0;
    g.fillStyle = on ? GOLD : ROW; g.fillRect(r[0] + d, r[1] + d, r[2], r[3]);
    g.strokeStyle = on ? DARK : d ? LIT : LINE; g.lineWidth = .8; g.strokeRect(r[0] + d + .4, r[1] + d + .4, r[2] - .8, r[3] - .8);
    say(g, word, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .2, { size: 3, align: 'center', max: r[2] - 2, c: on ? '#211f18' : INK });
  }
  // a .btn: gold with a dark shadow; quiet is the panel colour
  function btn(g, h, word, r, o = {}) {
    const d = hot(h, r) ? 1 : 0;
    g.globalAlpha = o.off ? .5 : 1;
    if (!d) { g.fillStyle = DARK; g.fillRect(r[0] + 1.2, r[1] + 1.2, r[2], r[3]); }
    g.fillStyle = o.quiet ? PANEL : GOLD; g.fillRect(r[0] + d, r[1] + d, r[2], r[3]);
    if (o.quiet) { g.strokeStyle = LINE; g.lineWidth = .8; g.strokeRect(r[0] + d + .4, r[1] + d + .4, r[2] - .8, r[3] - .8); }
    say(g, word, r[0] + r[2] / 2 + d, r[1] + r[3] / 2 + d + .3, { pixel: true, size: o.size || 3, align: 'center', max: r[2] - 3, c: o.quiet ? INK : '#211f18' });
    g.globalAlpha = 1;
  }
  const END = [143, 102, 54, 13];
  const endBtn = (g, h) => btn(g, h, t('endTurn'), END, { size: 3.2 });

  // ---- the Teams card over the screen, as teamsCard() draws it: one team's
  // row, its words on the left and its buttons in a column on the right
  const CARD = [14, 5, 172, 110], TBTN = i => [124, 40 + i * 13, 56, 10], DONE = [150, 100, 30, 11];
  function teamsCardOf(g, h, o) {
    g.fillStyle = 'rgba(20,18,12,.7)'; g.fillRect(0, 0, 200, 120);
    const [x, y, w, hh] = CARD;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 3, y + 3, w, hh);
    g.fillStyle = PANEL; g.fillRect(x, y, w, hh); g.strokeStyle = DARK; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, hh - 2);
    say(g, t('teamsTitle'), x + 7, y + 10, { pixel: true, size: 5.2, c: GOLD });
    g.fillStyle = LINE; g.fillRect(x + 7, 30, w - 14, 1);
    flagShape('red', x + 8, 35, 6, 5, g);
    say(g, tn('red'), x + 17, 37.6, { pixel: true, size: 3.4 });
    let yy = wrap(g, `${t('computer')} · ${o.rel}`, x + 8, 46, 96, { c: SOFT });
    yy = wrap(g, t('score', { n: o.score }), x + 8, yy + 1, 96, { c: o.scoreC || SOFT });
    for (const line of o.lines || []) yy = wrap(g, line.s, x + 8, yy + 1.5, 96, { c: line.c || SOFT });
    (o.btns || []).forEach((b, i) => btn(g, h, b.word, TBTN(i), { size: 2.6, off: b.off }));
    btn(g, h, t('done'), DONE, { size: 3 });
  }
  const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v));

  // ---- the pages, in the order a player meets things
  const LAND = ['.....', '...f.', '.....', '.f...'];
  const PAGES = [
    // Move: tap the tank, the light squares show, tap one, it drives there
    (() => {
      const A = tc(1, 2), B = tc(3, 2);
      return { key: 'move', loop: 5,
        way: [[0, ...PARK], [.6, ...A], ...tap(.7, ...A), [1.4, ...B], ...tap(1.6, ...B), [2.3, ...PARK], [5, ...PARK]],
        draw(g, k, now, h) {
          const on = in_(k, .7, 1.8), go = span(k, 1.7, 2.3);
          map(g, LAND, now, g => {
            if (on) { lit(g, near(1, 2, 2, [[3, 1], [1, 3]])); picked(g, 1, 2); }
            drawUnit(g, U('tank', 'green', 1 + go * 2, 2, { moved: k > 1.7 }), now, true);
            if (k > 2.3 && k < 3.4) picked(g, 3, 2);
          });
          if (k > .7 && k < 3.4) sideHint(g, `${UNITS.tank.name} · ${t('yours')}`, k < 1.7 ? t('canMove') : t('canFire'));
          else sideHint(g, tn('green'), t('pickHint'));
        } };
    })(),
    // Look around: drag the map left to see more, then + to zoom in
    (() => {
      const ROWS = ['..w...ww', '.f.w..w.', '...ww...', 'm..w.f..'], ZI = [MX + 108, MY + 2, 10, 10], ZO = [MX + 108, MY + 14, 10, 10];
      return { key: 'look', loop: 6,
        way: [[0, ...PARK], [.6, 90, 60], [.8, 90, 60, 1], [1.9, 50, 60, 1], [2.1, 50, 60], [2.9, ...mid(ZI)], ...tap(3, ...mid(ZI)), [3.7, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const ox = span(k, .8, 1.9) * 40 * (k < 5.4 ? 1 : 1 - span(k, 5.4, 5.9)), z = 1 + .25 * span(k, 3, 3.4) * (k < 5.4 ? 1 : 1 - span(k, 5.4, 5.9));
          map(g, ROWS, now, g => { city(g, 6, 2, 'green', now); drawUnit(g, U('soldier', 'green', 1, 2), now, false); drawUnit(g, U('tank', 'red', 7, 1), now, false); }, { ox, z });
          for (const [r, s] of [[ZI, '+'], [ZO, '−']]) pill(g, s, r, h);
          sideHint(g, tn('green'), t('pickHint'));
        } };
    })(),
    // Fire: tap your tank, the enemy gets a red box, tap it
    (() => {
      const A = tc(1, 1), B = tc(3, 1);
      return { key: 'fire', loop: 5,
        way: [[0, ...PARK], [.6, ...A], ...tap(.7, ...A), [1.4, ...B], ...tap(1.6, ...B), [2.3, ...PARK], [5, ...PARK]],
        draw(g, k, now, h) {
          const fired = k > 1.6;
          map(g, LAND, now, g => {
            if (in_(k, .7, 1.6)) { lit(g, near(1, 1, 2, [[3, 1]])); redBox(g, 3, 1); }
            if (in_(k, .7, 3.4)) picked(g, 1, 1);
            drawUnit(g, U('tank', 'red', 3, 1, { hp: k > 2 ? 1 : 2 }), now, false);
            drawUnit(g, U('tank', 'green', 1, 1, { acted: fired, moved: fired }), now, true);
            shot(g, 1, 1, 3, 1, (k - 1.6) / .35); num(g, '-1', 3, 1, (k - 1.9) / .9);
          });
          if (k > .7 && k < 3.4) sideHint(g, `${UNITS.tank.name} · ${t('yours')}`, fired ? t('unitDone') : t('canFire'));
          else sideHint(g, tn('green'), t('pickHint'));
        } };
    })(),
    // End turn: each unit shows what it has left; End turn, and next turn
    // they're all ready again
    (() => {
      const E = mid(END);
      return { key: 'end', loop: 5,
        way: [[0, ...PARK], [1.8, ...E], ...tap(2, ...E), [2.7, ...PARK], [5, ...PARK]],
        draw(g, k, now, h) {
          const fresh = k > 2.3;
          map(g, LAND, now, g => {
            drawUnit(g, U('tank', 'green', 1, 1), now, true);
            drawUnit(g, U('soldier', 'green', 2, 2, { moved: !fresh }), now, true);
            drawUnit(g, U('artillery', 'green', 3, 1, { moved: !fresh, acted: !fresh, ang: 0 }), now, true);
          });
          sideHint(g, tn('green'), t('pickHint'));
          endBtn(g, h);
        } };
    })(),
    // Buy units: tap your capital, then Tank in the shop; it waits on the city
    (() => {
      const C = tc(1, 2), TANK = 62;
      return { key: 'buy', loop: 5.5,
        way: [[0, ...PARK], [.6, ...C], ...tap(.7, ...C), [1.5, ...mid(rowR(TANK))], ...tap(1.7, ...mid(rowR(TANK))), [2.4, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const bought = k > 1.7, open = in_(k, .7, 3.6);
          map(g, LAND, now, g => {
            city(g, 1, 2, 'green', now, { hq: true });
            if (open) picked(g, 1, 2);
            if (bought) drawUnit(g, U('tank', 'green', 1, 2, { fresh: true }), now, false);
          });
          money(g, (LEVEL().start) - (bought ? UNITS.tank.cost : 0));
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, t('hqYours'));
          say(g, t('cityGives', { m: HQ_MONEY }), SX, 28, { c: SOFT, size: 3.4, max: SW });
          say(g, t('buyHere'), SX, 37, { size: 3.4, max: SW });
          grp(g, t('shopGround'), 44);
          [['soldier', 49], ['tank', TANK], ['tankDestroyer', 75]].forEach(([u, y]) => buyRow(g, h, u, UNITS[u].name, UNITS[u].cost, y, { off: bought && LEVEL().start - UNITS.tank.cost < UNITS[u].cost }));
          if (bought) wrap(g, t('newUnit'), SX, 89, SW, { c: SOFT, size: 3.2 });
        } };
    })(),
    // Take cities: walk onto a free city, its flag turns yours; End turn, +1
    (() => {
      const A = tc(1, 1), C = tc(3, 1), E = mid(END);
      return { key: 'take', loop: 6,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.2, ...C], ...tap(1.4, ...C), [2.2, ...E], ...tap(2.9, ...E), [3.6, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const go = span(k, 1.5, 2.1), ours = k > 2.1, paid = k > 3.1;
          map(g, LAND, now, g => {
            city(g, 3, 1, ours ? 'green' : null, now);
            if (in_(k, .6, 1.5)) { lit(g, near(1, 1, 2)); picked(g, 1, 1); }
            drawUnit(g, U('soldier', 'green', 1 + go * 2, 1, { moved: k > 1.5 && !paid }), now, true);
            num(g, '+' + CITY_MONEY, 3, 1, (k - 3.1) / 1.1);
          });
          money(g, LEVEL().start + (paid ? CITY_MONEY : 0));
          if (ours) sideHint(g, t('cityYours'), t('cityGives', { m: CITY_MONEY })); else sideHint(g, tn('green'), t('pickHint'));
          endBtn(g, h);
        } };
    })(),
    // Districts: tap your city, Industrial on District 1 (free), Hospital on
    // District 2 (1 money)
    (() => {
      const C = tc(2, 1), DB = (row, i) => [SX + i * 21.5, 36 + row * 16, 21, 9], ORDER = ['hospital', 'quarantine', 'industrial'];
      return { key: 'dist', loop: 6,
        way: [[0, ...PARK], [.5, ...C], ...tap(.6, ...C), [1.3, ...mid(DB(0, 2))], ...tap(1.5, ...mid(DB(0, 2))), [2.2, ...mid(DB(1, 0))], ...tap(2.4, ...mid(DB(1, 0))), [3.1, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const d = [k > 1.5 ? 'industrial' : null, k > 2.4 ? 'hospital' : null, null, null], open = in_(k, .6, 4.4);
          map(g, LAND, now, g => {
            city(g, 2, 1, 'green', now, { d });
            if (open) picked(g, 2, 1);
            drawUnit(g, U('soldier', 'green', 1, 1, { hp: k > 3.3 ? 1 : .4 }), now, false);
            num(g, '+' + fmt(HOSPITAL_HEAL), 1, 1, (k - 3.2) / .9, GREEN);
            num(g, '+' + fmt(INDUSTRY_MONEY), 2, 1, (k - 1.6) / .9);
          });
          money(g, LEVEL().start - (k > 2.4 ? DISTRICT_COST : 0));
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, t('cityYours')); grp(g, t('districts'), 28);
          for (let row = 0; row < 3; row++) {
            say(g, t('district', { n: row + 1 }), SX, 33 + row * 16, { size: 3.2 });
            ORDER.forEach((o, i) => dbtn(g, h, t('d_' + o), DB(row, i), d[row] === o));
          }
          say(g, k > 1.5 ? t('dCost', { m: fmt(DISTRICT_COST) }) : t('dFree'), SX, 93, { size: 3, c: SOFT, max: SW });
        } };
    })(),
    // Viruses: the sick city pays half and the soldier in it gets sick; tap
    // it, Hospital, cured
    (() => {
      const C = tc(2, 1), HB = [SX, 51, 21, 9];
      return { key: 'virus', loop: 6,
        // two taps on the city: the first picks the soldier standing in it, the second the city
        way: [[0, ...PARK], [1.4, ...C], ...tap(1.5, ...C), ...tap(2.1, ...C), [2.8, ...mid(HB)], ...tap(3, ...mid(HB)), [3.7, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const cured = k > 3, open = in_(k, 2.1, 4.6);
          map(g, LAND, now, g => {
            city(g, 2, 1, 'green', now, { sick: !cured, d: [cured ? 'hospital' : null, null, null, null] });
            if (k > 1.5 && k < 4.6) picked(g, 2, 1);
            num(g, '+' + fmt(CITY_MONEY / 2), 2, 1, (k - .2) / 1);
            drawUnit(g, U('soldier', 'green', 2, 1, { sick: cured ? 0 : 1, hp: UNITS.soldier.hp - (k > 1 ? VIRUS_HURT : 0) }), now, false);   // in the city, where it catches it
            num(g, '-' + fmt(VIRUS_HURT), 2, 1, (k - .9) / .9, RED);
            if (cured) tag(g, t('bCured'), 2 * TS - 4, TS * 2.2, GREEN);
          });
          if (in_(k, 1.5, 2.1)) { side(g, `${UNITS.soldier.name} · ${t('yours')}`); wrap(g, t('vUnit', { n: VIRUS_TURNS }), SX, 27, SW, { c: WARN, size: 3 }); return; }
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, t('cityYours'));
          if (!cured) wrap(g, t('vCity'), SX, 27, SW, { c: WARN, size: 3 });
          grp(g, t('districts'), 44);
          say(g, t('district', { n: 1 }), SX, 48, { size: 3.2 });
          ['hospital', 'quarantine', 'industrial'].forEach((o, i) => dbtn(g, h, t('d_' + o), [SX + i * 21.5, 51, 21, 9], cured && o === 'hospital'));
        } };
    })(),
    // Build guns: tap open ground by your soldier, then AA gun; a jet flies
    // in and the gun fires on it by itself
    (() => {
      const P = tc(2, 2), AA = 47;
      return { key: 'build', loop: 6.5,
        way: [[0, ...PARK], [.5, ...P], ...tap(.6, ...P), [1.4, ...mid(rowR(AA))], ...tap(1.6, ...mid(rowR(AA))), [2.3, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const built = k > 1.6, open = in_(k, .6, 2.6), jx = 4.6 - span(k, 2.6, 3.8) * 1.6, hit = k > 3.8;
          map(g, LAND, now, g => {
            if (open) { lit(g, [[2, 1], [1, 1], [2, 3], [0, 2], [1, 3]]); picked(g, 2, 2); }
            drawUnit(g, U('soldier', 'green', 1, 2, { moved: true }), now, true);
            if (built) drawUnit(g, U('aaGun', 'green', 2, 2, { ang: Math.PI / 2, fresh: true }), now, false);
            if (k > 2.6 && k < 5.4) drawUnit(g, U('attackJet', 'red', jx, 1, { hp: hit ? 1.5 : 3.5 }), now, false);
            shot(g, 2, 2, 3, 1, (k - 3.7) / .3); num(g, '-2', 3, 1, (k - 3.9) / .9);
          });
          if (!open) { sideHint(g, tn('green'), built ? t('autoFire') : t('pickHint')); return; }
          side(g, t('buildSpot')); wrap(g, t('buildHere'), SX, 27, SW, { c: SOFT, size: 3 });
          [['defenseGun', 37], ['aaGun', AA], ['missileAA', 57]].forEach(([u, y]) => buyRow(g, h, u, UNITS[u].name, UNITS[u].cost, y));
        } };
    })(),
    // Ships: tap open water by your soldier, then Destroyer
    (() => {
      const ROWS = ['..www', '..www', '..www', '...ww'], P = tc(2, 1), DS = 37;
      return { key: 'ships', loop: 6,
        way: [[0, ...PARK], [.5, ...P], ...tap(.6, ...P), [1.4, ...mid(rowR(DS))], ...tap(1.6, ...mid(rowR(DS))), [2.3, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const built = k > 1.6, open = in_(k, .6, 2.6);
          map(g, ROWS, now, g => {
            if (open) { lit(g, [[2, 0], [2, 1], [2, 2]]); picked(g, 2, 1); }
            drawUnit(g, U('soldier', 'green', 1, 1, { moved: true }), now, true);
            if (built) drawUnit(g, U('destroyer', 'green', 3, 1, { ang: Math.PI / 2, fresh: true }), now, false);   // bow at (3, 1), so it fills (2, 1) and (3, 1)
          });
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, t('buildSea')); wrap(g, t('buildShip'), SX, 27, SW, { c: SOFT, size: 3 });
          [['destroyer', DS], ['cruiser', 49], ['battleship', 61]].forEach(([u, y]) => buyRow(g, h, u, UNITS[u].name, UNITS[u].cost, y));
        } };
    })(),
    // Planes: a plane low on fuel; tap it, tap your city, it lands and fills up
    (() => {
      const ROWS = ['..www', '..www', '.wwww', '..www'], A = tc(3, 1), C = tc(0, 1);
      return { key: 'air', loop: 6,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.3, ...C], ...tap(1.5, ...C), [2.2, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const go = span(k, 1.6, 2.6), full = k > 3.4, fuel = full ? FUEL : 3 - Math.round(go * 3);
          map(g, ROWS, now, g => {
            city(g, 0, 1, 'green', now);
            if (in_(k, .6, 1.6)) { lit(g, near(3, 1, 3).filter(([x]) => x <= 3)); picked(g, 3, 1); }
            drawUnit(g, U('interceptor', 'green', 3 - go * 3, 1, { fuel, ang: k < 1.6 ? Math.PI / 2 : -Math.PI / 2, landed: k > 2.6 }), now, false);
          });
          side(g, `${UNITS.interceptor.name} · ${t('yours')}`);
          say(g, t('fuel'), SX, 29, { size: 3.4, c: SOFT });
          say(g, t('fuelOf', { n: fuel, max: FUEL }), SX + 24, 29, { size: 3.4, c: fuel <= 4 ? '#e0a040' : INK });
          g.fillStyle = DARK; g.fillRect(SX, 33, SW, 5); g.fillStyle = fuel <= 4 ? '#e0a040' : '#9fb8c8'; g.fillRect(SX + 1, 34, (SW - 2) * fuel / FUEL, 3);
          wrap(g, t(k > 2.6 ? 'landed' : 'lowFuel'), SX, 44, SW, { c: SOFT, size: 3.2 });
        } };
    })(),
    // Runways: tap the runway, Take off on a parked jet; it flies out
    (() => {
      const R = tc(1, 2), OFF = 44;
      return { key: 'rw', loop: 5.5,
        way: [[0, ...PARK], [.5, ...R], ...tap(.6, ...R), [1.4, ...mid(rowR(OFF))], ...tap(1.6, ...mid(rowR(OFF))), [2.3, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const off = k > 1.6, open = in_(k, .6, 3.6), up = span(k, 1.6, 2.4);
          map(g, LAND, now, g => {
            city(g, 0, 1, 'green', now);
            drawRunway({ sq: [[0, 2], [1, 2]], cx: 0, cy: 1 }, g, 'green');
            // the planes parked on it, small, as drawParked lays them
            [0, 1].slice(off ? 1 : 0).forEach(i => { const sp = sprite('interceptor', 'green'); if (sp) { g.save(); g.translate(18 + i * 30, 2 * TS + TS / 2); g.rotate(Math.PI / 2); g.drawImage(sp, -sp.width * .6, -sp.height * .6, sp.width * 1.2, sp.height * 1.2); g.restore(); } });
            if (open) { brackets(0, 2, LIT, 2, 10, 3, g); brackets(1, 2, LIT, 2, 10, 3, g); }
            if (off) drawUnit(g, U('interceptor', 'green', 1 + up, 2 - up), now, false);
          });
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, `${t('rwTitle')} · ${t('yours')}`);
          wrap(g, t('room', { n: off ? 2 : 4, of: RUNWAY_HOLDS }), SX, 28, SW, { c: SOFT, size: 3.2 });
          if (!off) buyRow(g, h, 'interceptor', UNITS.interceptor.name, t('takeOffBtn'), 56);
          buyRow(g, h, 'interceptor', UNITS.interceptor.name, t('takeOffBtn'), OFF, { off });
        } };
    })(),
    // Bombers: two squares away, no red box; fly next to it, then bomb
    (() => {
      const A = tc(1, 1), N = tc(2, 1), F = tc(3, 1);
      return { key: 'bomb', loop: 6,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.3, ...N], ...tap(1.5, ...N), [2.2, ...F], ...tap(2.6, ...F), [3.3, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const go = span(k, 1.6, 2.1);
          map(g, LAND, now, g => {
            drawUnit(g, U('tank', 'red', 3, 1, { hp: k > 3 ? UNITS.tank.hp - 1 : UNITS.tank.hp }), now, false);
            if (in_(k, .6, 1.6)) { lit(g, near(1, 1, 2, [[3, 1]])); picked(g, 1, 1); }
            if (in_(k, 2.1, 2.6)) { redBox(g, 3, 1); picked(g, 2, 1); }
            drawUnit(g, U('bomber', 'green', 1 + go, 1, { moved: k > 1.6, acted: k > 2.6 }), now, true);
            boom(g, 3, 1, (k - 2.7) / .7);
          });
          sideHint(g, `${UNITS.bomber.name} · ${t('yours')}`, t('bombNear'));
        } };
    })(),
    // Transports: move the soldier under the chopper, tap it, Drop off, a green square
    (() => {
      const A = tc(1, 2), C = tc(2, 2), DROP = 40, G2 = tc(3, 2);
      return { key: 'carry', loop: 6.5,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.2, ...C], ...tap(1.4, ...C), [2, ...C], ...tap(2.2, ...C), [2.9, ...mid(rowR(DROP))], ...tap(3.1, ...mid(rowR(DROP))), [3.8, ...G2], ...tap(4, ...G2), [4.7, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const walk = span(k, 1.5, 2), inside = k > 2 && k < 4.1, open = in_(k, 2.2, 4.1);
          map(g, LAND, now, g => {
            if (in_(k, .6, 1.5)) { lit(g, near(1, 2, 1)); picked(g, 1, 2); }
            if (open) picked(g, 2, 2);
            if (in_(k, 3.1, 4.1)) greenSq(g, [[3, 2], [2, 1], [2, 3]]);
            if (k < 2) drawUnit(g, U('soldier', 'green', 1 + walk, 2), now, true);
            if (k > 4.1) drawUnit(g, U('soldier', 'green', 3, 2, { moved: true, acted: true }), now, true);
            drawUnit(g, U('transportChopper', 'green', 2, 2, { cargo: inside ? [{}] : [] }), now, false);
          });
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, `${UNITS.transportChopper.name}`);
          say(g, t('room', { n: 1, of: UNITS.transportChopper.holds }), SX, 29, { size: 3, c: SOFT, max: SW });
          buyRow(g, h, 'soldier', UNITS.soldier.name, t('dropOff'), DROP);
          if (k > 3.1) wrap(g, t('dropWhere'), SX, 56, SW, { c: SOFT, size: 3.2 });
        } };
    })(),
    // Teams: fire on a red tank, and Red likes you less
    (() => {
      const A = tc(1, 1), B = tc(3, 1);
      return { key: 'teams', loop: 6,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.2, ...B], ...tap(1.4, ...B), [2.1, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          // after the shot the score keeps sliding down, the turns of fighting skipped, to the enemy end
          const v = k < 1.6 ? 0 : k < 2.6 ? -.5 : -.5 - 1.5 * span(k, 2.6, 4);
          map(g, LAND, now, g => {
            if (in_(k, .6, 1.4)) { picked(g, 1, 1); redBox(g, 3, 1); }
            drawUnit(g, U('tank', 'red', 3, 1, { hp: k > 1.8 ? 1 : 2 }), now, false);
            drawUnit(g, U('tank', 'green', 1, 1, { moved: k > 1.4, acted: k > 1.4 }), now, true);
            shot(g, 1, 1, 3, 1, (k - 1.4) / .35);
          });
          side(g, `${tn('red')}`);
          say(g, t(v <= FOE ? 'foe' : v < 0 ? 'unfriendly' : 'neutral'), SX, 29, { size: 3.4, c: v <= FOE ? RED : SOFT });
          say(g, t('score', { n: signed(Math.round(v * 2) / 2) }), SX, 36, { size: 3.4, max: SW });
          // the score line, −2 to +1, with Red's flag on it
          const X0 = SX + 3, X1 = SX + SW - 3, Y = 52, at = s => X0 + (s + 2) / 3 * (X1 - X0);
          g.fillStyle = '#c0502e'; g.fillRect(X0, Y - 1, at(-1.5) - X0, 2); g.fillStyle = '#8a826c'; g.fillRect(at(-1.5), Y - 1, at(.5) - at(-1.5), 2); g.fillStyle = GREEN; g.fillRect(at(.5), Y - 1, X1 - at(.5), 2);
          [[-2, '−2'], [0, '0'], [1, '+1']].forEach(([s, w]) => say(g, w, at(s), Y + 6, { size: 3, align: 'center' }));
          g.fillStyle = DARK; g.fillRect(at(v) - 4.5, Y - 9, 1, 9); flagShape('red', at(v) - 3.5, Y - 9, 6, 5, g);
        } };
    })(),
    // Make an ally: Teams, Give 4 money twice, Ally
    (() => {
      const GIVE = mid(TBTN(0)), D = mid(DONE), TP = mid(TEAMSR);
      return { key: 'ally', loop: 6.5,
        way: [[0, ...PARK], [.5, ...TP], ...tap(.6, ...TP), [1.3, ...GIVE], ...tap(1.5, ...GIVE), ...tap(2.3, ...GIVE), [3, ...D], ...tap(3.2, ...D), [3.9, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const gifts = (k > 1.5 ? 1 : 0) + (k > 2.3 ? 1 : 0), ally = gifts === 2;
          map(g, LAND, now, g => {
            city(g, 1, 2, 'green', now); city(g, 3, 2, 'red', now);
            drawUnit(g, U('tank', 'green', 1, 1), now, false); drawUnit(g, U('tank', 'red', 3, 1), now, false);
            if (k > 3.4) { g.setLineDash([6, 6]); g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.moveTo(1.8 * TS, 2.5 * TS); g.lineTo(3.2 * TS, 2.5 * TS); g.stroke(); g.setLineDash([]); num(g, '+' + ROUTE_MONEY, 1, 2, (k - 3.6) / 1.1); tag(g, t('ally'), 1.7 * TS, .1 * TS, GREEN); }
          });
          money(g, 8 - gifts * AID); teamsPill(g, h);
          if (k > 3.4) sideHint(g, tn('green'), t('routeOpen', { m: ROUTE_MONEY }));
          else sideHint(g, tn('green'), t('pickHint'));
          if (in_(k, .7, 3.4)) teamsCardOf(g, h, { rel: t(ally ? 'ally' : 'neutral'), score: signed(gifts * STEP), scoreC: ally ? GREEN : SOFT, btns: [{ word: t('give', { m: AID }) }, { word: t('treatyBtn') }] });
        } };
    })(),
    // Mend an enemy: four gifts take Red from −2 back to 0, and no further
    (() => {
      const GIVE = mid(TBTN(0)), TP = mid(TEAMSR);
      return { key: 'mend', loop: 6,
        way: [[0, ...PARK], [.5, ...TP], ...tap(.6, ...TP), [1.2, ...GIVE], ...tap(1.4, ...GIVE), ...tap(1.9, ...GIVE), ...tap(2.4, ...GIVE), ...tap(2.9, ...GIVE), [3.6, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const gifts = [1.4, 1.9, 2.4, 2.9].filter(s => k > s).length, v = FOE + gifts * STEP;
          map(g, LAND, now, g => { drawUnit(g, U('tank', 'green', 1, 1), now, false); drawUnit(g, U('tank', 'red', 3, 1), now, false); });
          money(g, 16 - gifts * AID); teamsPill(g, h);
          sideHint(g, tn('green'), t('pickHint'));
          if (k > .7) teamsCardOf(g, h, { rel: t(v <= FOE ? 'foe' : v < 0 ? 'unfriendly' : 'exFoe'), score: signed(v), scoreC: v <= FOE ? RED : SOFT, btns: [{ word: t('give', { m: AID }), off: v >= 0 }] });
        } };
    })(),
    // Lock down: an ally with a virus; the germ comes down the route until
    // Lock down shuts it
    (() => {
      const LK = mid(TBTN(0)), D = mid(DONE), TP = mid(TEAMSR);
      return { key: 'lock', loop: 6.5,
        way: [[0, ...PARK], [1.4, ...TP], ...tap(1.5, ...TP), [2.2, ...LK], ...tap(2.4, ...LK), [3.1, ...D], ...tap(3.3, ...D), [4, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const shut = k > 2.4, q = (k % 1.4) / 1.4;
          map(g, LAND, now, g => {
            city(g, 1, 2, 'green', now); city(g, 3, 2, 'red', now, { sick: true });
            g.setLineDash([6, 6]); g.strokeStyle = shut ? '#8a826c' : GREEN; g.lineWidth = 3; g.beginPath(); g.moveTo(1.8 * TS, 2.5 * TS); g.lineTo(3.2 * TS, 2.5 * TS); g.stroke(); g.setLineDash([]);
            if (!shut) { const gx = (3.1 - q * 1.2) * TS, gy = 2.5 * TS - 4; g.fillStyle = DARK; g.fillRect(gx - 4, gy - 4, 9, 9); g.fillStyle = '#7fc24a'; g.fillRect(gx - 3, gy - 3, 7, 7); }
            else { g.strokeStyle = RED; g.lineWidth = 4; const X = 2.5 * TS, Y = 2.5 * TS; g.beginPath(); g.moveTo(X - 8, Y - 8); g.lineTo(X + 8, Y + 8); g.moveTo(X + 8, Y - 8); g.lineTo(X - 8, Y + 8); g.stroke(); }
          });
          teamsPill(g, h);
          sideHint(g, tn('green'), t(shut ? 'routeShut' : 'routeOpen', { m: ROUTE_MONEY }));
          if (in_(k, 1.7, 3.5)) teamsCardOf(g, h, { rel: t('ally'), score: signed(1), scoreC: GREEN, lines: [{ s: t(shut ? 'routeShut' : 'routeRisk', { team: tn('red'), m: ROUTE_MONEY }), c: shut ? SOFT : WARN }], btns: [{ word: t(shut ? 'routeOpenBtn' : 'routeShutBtn') }, { word: t('treatyBtn') }, { word: t('give', { m: AID }) }] });
        } };
    })(),
    // Nuclear bomber: next to the tank, one bomb: 15 there, 5 all round, fallout
    (() => {
      const A = tc(2, 1), F = tc(3, 1);
      return { key: 'nuke', loop: 6.5,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.3, ...F], ...tap(1.5, ...F), [2.2, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const boomed = k > 1.6, hotC = k > 2;
          map(g, LAND, now, g => {
            city(g, 4, 2, 'red', now, { hot: hotC });
            if (!hotC) { drawUnit(g, U('tank', 'red', 3, 1), now, false); drawUnit(g, U('soldier', 'red', 4, 0), now, false); drawUnit(g, U('soldier', 'green', 2, 2), now, false); }
            if (in_(k, .6, 1.5)) { picked(g, 2, 1); redBox(g, 3, 1); }
            drawUnit(g, U('nuclearBomber', 'green', 2, 1, { spent: boomed, moved: true, acted: boomed }), now, true);
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) boom(g, 3 + dx, 1 + dy, (k - 1.6 - (dx || dy ? .15 : 0)) / .9);
            num(g, '-15', 3, 1, (k - 1.7) / .9);
            for (const [x, y] of [[4, 0], [2, 2]]) num(g, '-' + fmt(NUKE_SPLASH), x, y, (k - 1.8) / .9);
            if (k > 2.8) tag(g, t('bFallout'), 3.2 * TS, 3.4 * TS, '#e8c83a');
          });
          sideHint(g, `${UNITS.nuclearBomber.name} · ${t('yours')}`, boomed ? t('nukeSpent') : t('nukeOne', { m: NUKE_SPLASH }));
        } };
    })(),
    // Launch silo: tap it, Launch, a target far off; the missile takes turns
    (() => {
      const A = tc(0, 1), LB = [SX, 60, SW, 12], T2 = tc(4, 1);
      return { key: 'silo', loop: 7,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.3, ...mid(LB)], ...tap(1.5, ...mid(LB)), [2.2, ...T2], ...tap(2.4, ...T2), [3.1, ...PARK], [7, ...PARK]],
        draw(g, k, now, h) {
          const aim = in_(k, 1.5, 2.4), sent = k > 2.4, hop = k < 3.4 ? 0 : k < 4.4 ? 1 : 2, open = in_(k, .6, 2.6);
          map(g, LAND, now, g => {
            drawUnit(g, U('nuclearSilo', 'green', 0, 1, { ang: 0 }), now, false);
            if (k < 5.2) { drawUnit(g, U('tank', 'red', 4, 1), now, false); drawUnit(g, U('soldier', 'red', 4, 2), now, false); }
            if (open) picked(g, 0, 1);
            if (sent && k < 5.2) { drawTargetX(g, 4, 1, 2 - hop || null); if (hop) drawUnit(g, U('nuclearMissile', 'green', [.4, 1.6, 3][hop], 1), now, false); }
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 0; dx++) boom(g, 4 + dx, 1 + dy, (k - 5.2 - (Math.abs(dx) + Math.abs(dy)) * .12) / 1);
            if (sent && k < 5.2) tag(g, t('bTurns', { n: 2 - hop || 1 }), 4, 4);
          });
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, `${UNITS.nuclearSilo.name}`);
          wrap(g, t('siloLoaded', { n: UNITS.nuclearSilo.rng }), SX, 28, SW, { c: SOFT, size: 3.2 });
          btn(g, h, t('siloLaunch'), LB, { size: 3.2 });
          if (aim) wrap(g, t('siloAim', { n: UNITS.nuclearSilo.rng }), SX, 79, SW, { c: WARN, size: 3 });
        } };
    })(),
    // Nuke treaty: two teams with silos stand off; Teams, Sign nuke treaty
    (() => {
      const SG = mid(TBTN(0)), D = mid(DONE), TP = mid(TEAMSR);
      return { key: 'treaty', loop: 6,
        way: [[0, ...PARK], [1.1, ...TP], ...tap(1.2, ...TP), [1.9, ...SG], ...tap(2.1, ...SG), [2.8, ...D], ...tap(3, ...D), [3.7, ...PARK], [6, ...PARK]],
        draw(g, k, now, h) {
          const signed_ = k > 2.1;
          map(g, LAND, now, g => {
            city(g, 1, 1, 'green', now); city(g, 3, 1, 'red', now);
            drawUnit(g, U('nuclearSilo', 'green', 0, 2, { ang: 0 }), now, false); drawUnit(g, U('nuclearSilo', 'red', 4, 2, { ang: 0 }), now, false);
            if (signed_) tag(g, t('bTreaty'), 1.9 * TS, 2.3 * TS, GREEN); else tag(g, t('bStandoff'), 1.7 * TS, 2.3 * TS, '#e0a040');
          });
          teamsPill(g, h);
          sideHint(g, tn('green'), signed_ ? t('treatyOn') : t('pickHint'));
          if (in_(k, 1.4, 3.2)) teamsCardOf(g, h, { rel: t('neutral'), score: signed(0), lines: signed_ ? [{ s: t('treatyOn') }] : [], btns: signed_ ? [{ word: t('give', { m: AID }) }] : [{ word: t('treatyBtn') }, { word: t('give', { m: AID }) }] });
        } };
    })(),
    // Reactor: tap it, Power 5; End turn pays 5; then it blows
    (() => {
      const A = tc(2, 1), PB = n => [SX + ((n - 1) % 3) * 21.5, 50 + Math.floor((n - 1) / 3) * 11, 21, 9], E = mid(END);
      return { key: 'reactor', loop: 6.5,
        way: [[0, ...PARK], [.5, ...A], ...tap(.6, ...A), [1.3, ...mid(PB(5))], ...tap(1.5, ...mid(PB(5))), [2.2, ...E], ...tap(2.4, ...E), [3.1, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const pw = k > 1.5 ? 5 : 1, paid = k > 2.6, blown = k > 4, open = in_(k, .6, 2.4);
          map(g, LAND, now, g => {
            if (!blown) drawUnit(g, U('nuclearReactor', 'green', 2, 1, { ang: 0 }), now, false);
            if (open) picked(g, 2, 1);
            num(g, '+' + pw, 2, 1, (k - 2.6) / 1.1);
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) boom(g, 2 + dx, 1 + dy, (k - 4 - (dx || dy ? .15 : 0)) / 1);
          });
          money(g, LEVEL().start + (paid ? 5 : 0));
          endBtn(g, h);
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, `${UNITS.nuclearReactor.name}`);
          wrap(g, t('reactorHow', { m: pw, n: Math.round(1 / REACTOR_RISK[pw]) }), SX, 27, SW, { c: SOFT, size: 2.8 });
          for (let n = 1; n <= 5; n++) dbtn(g, h, t('reactorLvl', { n }), PB(n), pw === n);
        } };
    })(),
    // Creative mode: tap an empty square, Put a unit here, Tank
    (() => {
      const P = tc(2, 1), TK = 46;
      return { key: 'creative', loop: 5.5,
        way: [[0, ...PARK], [.5, ...P], ...tap(.6, ...P), [1.4, ...mid(rowR(TK))], ...tap(1.6, ...mid(rowR(TK))), [2.3, ...PARK], [5.5, ...PARK]],
        draw(g, k, now, h) {
          const put = k > 1.6, open = in_(k, .6, 3.4);
          map(g, LAND, now, g => {
            if (open) picked(g, 2, 1);
            if (put) drawUnit(g, U('tank', 'green', 2, 1), now, true);
          });
          money(g, t('moneyUnlimited'));
          if (!open) { sideHint(g, tn('green'), t('pickHint')); return; }
          side(g, t('spawnTitle'));
          say(g, t('spawnFor'), SX, 29, { size: 3.2 });
          ['green', 'red', 'yellow'].forEach((s, i) => dbtn(g, null, tn(s), [SX + 10 + i * 18, 25, 17, 8], s === 'green'));
          [['soldier', 34], ['tank', TK], ['bomber', 58]].forEach(([u, y]) => buyRow(g, h, u, UNITS[u].name, '', y));
        } };
    })(),
    // Map maker: the start card's Map maker, then drag to paint land on the sea
    (() => {
      const CARDR = [20, 18, 160, 84], MK = [26, 84, 40, 12], LAND_B = [SX, 27, 21, 9];
      const STROKE = [[1, 1], [2, 1], [2, 2], [3, 2], [3, 1]], TIMES = [2.4, 2.7, 3, 3.3, 3.6];
      return { key: 'maker', loop: 6.5,
        way: [[0, ...PARK], [.6, ...mid(MK)], ...tap(.8, ...mid(MK)), [1.7, ...tc(1, 1)], ...STROKE.map((p, i) => [TIMES[i], ...tc(...p), 1]), [3.8, ...tc(3, 1)], [4.4, ...PARK], [6.5, ...PARK]],
        draw(g, k, now, h) {
          const painted = STROKE.filter((_, i) => k >= TIMES[i]);
          const rows = ['wwwww', 'wwwww', 'wwwww', 'wwwww'].map((r, y) => [...r].map((c, x) => painted.some(p => p[0] === x && p[1] === y) ? '.' : c).join(''));
          map(g, rows, now);
          side(g, t('makerTitle'));
          ['land', 'water', 'rock', 'forest'].forEach((tl, i) => dbtn(g, null, t('tool_' + tl), [SX + (i % 3) * 21.5, 27 + Math.floor(i / 3) * 11, 21, 9], tl === 'land'));
          wrap(g, t('toolHow_land'), SX, 54, SW, { c: SOFT, size: 3.2 });
          if (k < 1.1) {     // the start card, as titleCard() draws it
            g.fillStyle = 'rgba(20,18,12,.7)'; g.fillRect(0, 0, 200, 120);
            const [x, y, w, hh] = CARDR;
            g.fillStyle = PANEL; g.fillRect(x, y, w, hh); g.strokeStyle = DARK; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, hh - 2);
            say(g, t('title'), x + 7, y + 12, { pixel: true, size: 6, c: GOLD });
            wrap(g, t('intro'), x + 7, y + 26, w - 14, { size: 4 });
            btn(g, h, t('makerBtn'), MK, { quiet: true, size: 2.8 });
            btn(g, h, t('howBtn'), [70, 84, 46, 12], { quiet: true, size: 2.8 });
            btn(g, h, t('start'), [120, 84, 28, 12], { size: 2.8 });
          }
        } };
    })(),
    // Your level: two cities pay, yours and a computer team's; the numbers
    // come from LEVELS, so they follow the level picked (or the one in play)
    (() => ({ key: 'level', loop: 4.5,   // nothing to press: it shows the numbers, so no hand
      draw(g, k, now) {
        const L = LEVEL();
        map(g, LAND, now, g => {
          city(g, 1, 1, 'green', now); city(g, 3, 1, 'red', now);
          num(g, '+' + CITY_MONEY, 1, 1, (k - .4) / 1.2); num(g, '+' + (CITY_MONEY * L.pay), 3, 1, (k - .4) / 1.2);
        });
        money(g, L.start);
        sideHint(g, tn('green'), t('pickHint'));
      } }))(),
  ];

  // ---- opening it
  let level = 'normal', last = 0;
  const LEVEL = () => LEVELS[level] || LEVELS.normal;
  const frac = v => t(v >= 1 ? 'frac_all' : v >= .75 ? 'frac_most' : 'frac_half');
  const textOf = p => p.key === 'level' ? t('b_level', { m: fmt(LEVEL().start), pay: frac(LEVEL().pay) }) : t('b_' + p.key);
  const titleOf = p => p.key === 'level' ? t('b_level_t', { name: t(level) }) : t('b_' + p.key + '_t');
  // back: what Close goes to (the title screen, the setup card, or the game);
  // keep: opened from the game, so the page it closes on is where ? opens next
  function open(back, at = 0, keep = false) {
    // the level is read before the card is replaced: the setup card's pick
    // first (G can still hold the last game there), else the game's
    level = $('#card').querySelector('input[name=lvl]:checked')?.value || (G ? G.level : PREFS.level);
    if (!(level in LEVELS)) level = 'normal';
    const book = RDG.book({ w: 200, h: 120, scale: 2,
      pages: PAGES.map(p => ({ ...p, title: titleOf(p), text: textOf(p) })),
      labels: { title: t('howBtn'), page: STR.gPage, next: t('gNext'), back: t('gBack'), done: t('done'), close: t('gClose') },
      onClose: () => { if (keep) last = book.page; back(); } });
    cardShow('<div id="book"></div>');
    book.show($('#book'), at);
  }
  return { open, get last() { return last; }, PAGES };
})();
// openBook(back, page, keep): the title screen, the start and setup cards, the
// ? in the bar and Menu all come here
function openBook(back, at, keep) { CQBOOK.open(back, at, keep); }
