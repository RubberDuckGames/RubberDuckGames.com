// Pinball: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). Before it, Pick a table had a
// folded list of keys and rules, and the title screen had no How to play.
//
// Each page is the game's own picture: the real table and backbox, drawn by
// drawTable() with a pretend game put in for that moment (where the ball is,
// which flipper is up, what the score screen says), then copied onto the
// page. The ranch pages run on the ranch, the rocket and multiball on the
// Zombies table. The layout globals are swapped in for the drawing and the
// real ones put back straight after (grab, put), so a game left under the
// Menu is untouched, and its own drawing carries on behind the card.
//
// The page is the upright phone screen, 110 x 200, not the kit's 200 x 120:
// the cabinet is tall, and a wide page could only show a strip of it, while
// the left and right halves of the screen (the flippers) need the whole
// width. The backbox sits on top and the table below at half size, so with
// the book's scale of 2 a table pixel is one screen pixel, whole and sharp.
// The hand taps a half of the screen, and that half lights.
(() => {
  const PW = 110, PH = 200, OX = 10, OY = 38, BY = 4, MID = PW / 2;
  const q01 = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
  // [[t, x, y], ...] in table pixels: where the ball is at k, or null
  // before the first time and after the last
  const route = (k, pts) => {
    if (k < pts[0][0] || k > pts[pts.length - 1][0]) return null;
    for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) {
      const [t0, x0, y0] = pts[i - 1], [t1, x1, y1] = pts[i], q = t1 > t0 ? (k - t0) / (t1 - t0) : 1;
      return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q];
    }
    return null;
  };
  const tap = (t, x, y, len = .25) => [[t, x, y, 1], [t + len, x, y]];

  // ---------- Swapping tables in and out ----------
  function grab() {
    const c = document.createElement('canvas'); c.width = W; c.height = TH; c.getContext('2d').drawImage(bg, 0, 0);
    return { TB, LAY, BANKS, BUMPERS, SPIN, POSTS, RAMP, MOUTH, PORCH, BARN, POP, HOLES, ROCKET, MB, MISSIONS, walls: walls.slice(), C: { ...C }, bg: c };
  }
  function put(s) {
    ({ TB, LAY, BANKS, BUMPERS, SPIN, POSTS, RAMP, MOUTH, PORCH, BARN, POP, HOLES, ROCKET, MB, MISSIONS } = s);
    walls.length = 0; walls.push(...s.walls);
    Object.keys(C).forEach(k => delete C[k]); Object.assign(C, s.C);
    const b = bg.getContext('2d'); b.clearRect(0, 0, W, TH); b.drawImage(s.bg, 0, 0);
  }
  let demo = null, real = null;
  // each table built once, the first time the book opens
  function makeDemos() {
    const keep = grab(), page = document.documentElement.dataset.table;
    demo = {};
    for (const id of Object.keys(TABLES)) { useTable(id); demo[id] = grab(); }
    put(keep); document.documentElement.dataset.table = page;
  }

  // One page's picture: the table `id` with a pretend game, `set(k)` placing
  // the ball and the rest, then the copy onto the page and `extra` on top.
  function scene(pg, id, now, h, set, extra) {
    const keep = { G, B, BALLS, RK, lanes: LANES.slice(), flips: FLIPS.map(f => [f.a, f.held, f.w]) };
    put(demo[id]);
    let jolt = 0;
    try {
      G = { fuel: 0, flights: 0, score: 0, ball: 1, mult: 1, bonus: 0, saveT: 0, pull: 0, pulling: false, msg: null, msgT: 0, comboT: 0, frenzy: 0, stash: [], locks: 0, multi: false, jackpot: 0, tilted: false, mis: null, shakeT: 0 };
      BALLS = []; B = null; RK = null; LANES.fill(false);
      FLIPS.forEach(f => { f.a = f.rest; f.held = false; f.w = 0; });
      BANKS.forEach(b => { b.reset = 0; b.open = 0; b.ducks.forEach(d => d.down = false); });
      BUMPERS.forEach(b => b.flash = 0); HOLES.forEach(o => o.flash = 0); POP.flash = 0;
      // a pressing hand holds the flipper on its half, unless the table is tilted
      const flipBy = () => { if (h && h.down && !G.tilted) FLIPS[h.x < MID ? 0 : 1].a = FLIPS[h.x < MID ? 0 : 1].up; };
      jolt = set({ flipBy }) || 0;
      drawTable(now);
      pg.fillStyle = C.cabDark; pg.fillRect(0, 0, PW, PH);
      pg.drawImage(box, OX, BY + jolt, W / 2, BOX / 2);
      pg.drawImage(cv, OX, OY + jolt, W / 2, TH / 2);
      if (h && h.down && !G.tilted) { pg.fillStyle = 'rgba(255,255,255,.14)'; pg.fillRect(h.x < MID ? 0 : MID, 0, MID, PH); }
      if (extra) extra(pg, jolt);
    } finally {
      put(real);
      ({ G, B, BALLS, RK } = keep);
      keep.lanes.forEach((v, i) => LANES[i] = v);
      FLIPS.forEach((f, i) => [f.a, f.held, f.w] = keep.flips[i]);
    }
  }
  // a piece of the table at twice the size, in a framed box: for the parts
  // that are only a few pixels at the page's size (the plunger, the porch)
  const inset = (pg, sx, sy, sw, sh, dx, dy, from = cv) => {
    pg.fillStyle = '#16121a'; pg.fillRect(dx - 2, dy - 2, sw + 4, sh + 4);
    pg.drawImage(from, sx, sy, sw, sh, dx, dy, sw, sh);
    pg.strokeStyle = '#fff6e4'; pg.lineWidth = 1; pg.strokeRect(dx - 1.5, dy - 1.5, sw + 3, sh + 3);
  };
  // a swipe leaves a streak under the finger while it goes up, so a still
  // picture of the hand says it moved
  const streak = (pg, h, y0) => {
    if (!h || !h.down || h.y > y0 - 4) return;
    pg.strokeStyle = 'rgba(255,255,255,.75)'; pg.lineWidth = 1.5;
    for (const dx of [-6, -10]) { pg.beginPath(); pg.moveTo(h.x + dx, h.y + 6); pg.lineTo(h.x + dx, y0 + 4); pg.stroke(); }
  };
  const ball = (p, o = {}) => { if (!p) return null; const b = { x: p[0], y: p[1], vx: 0, vy: 0, live: true, launched: true, mode: null, ...o }; BALLS.push(b); return b; };
  const say = (k, on, text) => { if (on) { G.msg = text; G.msgT = 1; } };
  // where a ball rests on each flipper, held down
  const CRADLE_L = [66, 283], CRADLE_R = [100, 283];
  const LT = [22, 120], RT = [78, 120], PARK = [MID, 199];

  const pages = [
    // the ball starts on the plunger: hold the right half, let go
    { title: STR.bkShootT, text: STR.bkShoot, loop: 4.5,
      way: [[0, 40, 199], [.6, 80, 120, 1], [2, 80, 120, 1], [2.05, 80, 120], [2.8, 40, 199], [4.5, 40, 199]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, () => {
          if (k < 2) {
            const pull = k >= .6 ? q01(k, .6, 1.7) : 0;
            G.pulling = pull > 0; G.pull = pull;
            ball([167, TUNE.plungerY - TUNE.r + pull * TUNE.plungerDrop], { launched: false });
          } else {
            ball(route(k, [[2, 167, 315], [2.3, 167, 110], [2.45, 150, 40], [2.6, 100, 14], [2.8, 62, 50], [3.05, 58, 92], [3.4, 40, 160], [3.8, 45, 230], [4.1, 66, 283], [4.5, 66, 283]]));
            BUMPERS[0].flash = k > 3.05 && k < 3.2 ? .1 : 0;
            if (k > 3.05) G.score = 100;
          }
        }, pg2 => { if (k < 2.5) inset(pg2, 148, 246, 28, 74, 70, 44); });
      } },
    // the flippers: each half of the screen is one
    { title: STR.bkFlipT, text: STR.bkFlip, loop: 4.4,
      way: [[0, ...PARK], [.75, ...LT], ...tap(.92, ...LT, .2), [2.4, ...RT], ...tap(2.57, ...RT, .2), [3.6, ...PARK], [4.4, ...PARK]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          flipBy();
          ball(route(k, [[0, 40, 215], [.95, 62, 279], [1.35, 105, 140], [1.6, 120, 50], [1.9, 145, 100], [2.3, 125, 230], [2.6, 104, 279], [2.95, 62, 130], [3.2, 40, 60], [3.7, 30, 160], [4.4, 40, 215]]));
        });
      } },
    // the fence ramp, from the right flipper
    { title: STR.bkRampT, text: STR.bkRamp, loop: 5.5,
      way: [[0, ...PARK], [.7, ...RT], ...tap(.85, ...RT), [1.8, ...PARK], [5.5, ...PARK]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          flipBy();
          if (k < 1.15) ball(route(k, [[0, ...CRADLE_R], [.9, ...CRADLE_R], [1.15, 44, 188]]));
          else if (k < 2.6) { const p = along(RAMP, RAMP.len * q01(k, 1.15, 2.6)); ball([p[0], p[1]], { mode: 'ramp' }); }
          else ball(route(k, [[2.6, 154, 232], [3, ...CRADLE_R], [5.5, ...CRADLE_R]]));
          say(k, k > 2.6 && k < 4.2, t('dRamp', { v: fmt(2000) }));
          if (k > 2.6) G.score = 2000;
        });
      } },
    // the barn: down the tunnel, under the porch, past a lost thing
    { title: STR.bkBarnT, text: STR.bkBarn, loop: 6,
      way: [[0, ...PARK], [.7, ...LT], ...tap(.85, ...LT), [1.8, ...PARK], [6, ...PARK]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          flipBy();
          const hole = HOLES.find(o => o.id === 'barn'), way = hole.way;
          // how far along the tunnel the first lost thing lies (the boot, at STASH_X[0])
          let sFind = 0; while (sFind < way.len && !(along(way, sFind)[0] <= STASH_X[0] && along(way, sFind)[1] < 96)) sFind++;
          const t0 = 1.7, t1 = 3.4, s = way.len * q01(k, t0, t1);
          if (k < 1.25) ball(route(k, [[0, ...CRADLE_L], [.9, ...CRADLE_L], [1.1, 105, 215], [1.25, 125, 183]]));
          else if (k < t0) { ball([hole.x, hole.y], { mode: 'hole' }); hole.flash = .1; }
          else if (k < t1) { const p = along(way, s); ball([p[0], p[1]], { mode: 'tunnel', hole }); }
          else ball(route(k, [[t1, 13, 106], [3.6, 45, 125], [4.1, 40, 220], [4.5, ...CRADLE_L], [6, ...CRADLE_L]]));
          const found = k >= t1 || (k >= t0 && s >= sFind);
          if (found) G.stash = [TB.STASH[0].id];
          say(k, k > 1.25 && k < 2.6 && !found, t('dBarn'));
          say(k, found && k < 4.6, t('dFound', { thing: TB.STASH[0].name }));
          G.score = (k > 1.25 ? 1000 : 0) + (found ? 5000 : 0);
        }, pg2 => {
          // the porch is a few pixels at this size, so while the ball is
          // under it a box shows it twice as big, the lost things and all
          if (k < 1.7 || k > 4.6) return;
          inset(pg2, 6, 40, 36, 62, 62, 48);
        });
      } },
    // missions: NEW MISSION on the score screen, then its count and clock
    { title: STR.bkMissionT, text: STR.bkMission, loop: 6.5,
      way: [[0, ...PARK], [1.15, ...RT], ...tap(1.3, ...RT), [2.3, ...PARK], [6.5, ...PARK]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          flipBy();
          const hits = [1.75, 2.1, 2.45];
          ball(route(k, [[0, ...CRADLE_R], [1.4, ...CRADLE_R], [1.75, 90, 147], [2.1, 66, 112], [2.45, 100, 112], [2.9, 125, 200], [3.4, ...CRADLE_R], [6.5, ...CRADLE_R]]));
          [2, 0, 1].forEach((b, i) => { BUMPERS[b].flash = k > hits[i] && k < hits[i] + .12 ? .1 : 0; });
          const got = 7 + hits.filter(x => k >= x).length;
          if (k < 1.4) say(k, true, t('dMission'));
          else if (got < 10) G.mis = { id: 'bumpers', need: 10, got, t: 30 - (k - 1.4), lit: null };
          else say(k, k < 4.6, t('dMisDone', { v: fmt(TUNE.misPay) }));
          G.score = 700 + 100 * (got - 7) + (got >= 10 ? TUNE.misPay : 0);
        }, pg2 => {
          // the mission's name, count and seconds are the score screen's
          // small line, so its left part is shown twice as big under it
          if (k > 1.4 && k < 2.6) inset(pg2, 0, BOX - DMD + 1, 102, 10, 4, 40, box);
        });
      } },
    // a nudge: a fast swipe up jolts the table and the ball hops
    { title: STR.bkNudgeT, text: STR.bkNudge, loop: 4,
      way: [[0, 60, 199], [1, 60, 150], [1.1, 60, 150, 1], [1.25, 60, 105, 1], [1.45, 60, 105], [2.1, 60, 199], [4, 60, 199]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          flipBy();
          ball(route(k, [[0, 83, 180], [1.2, 83, 255], [1.6, 70, 190], [2, 55, 140], [3, 75, 150], [4, 83, 180]]));
          return k > 1.2 && k < 1.32 && !calm ? -1.5 : 0;
        }, pg2 => streak(pg2, h, 150));
      } },
    // too many: TILT WARNING, LAST WARNING, TILT, and the flippers are dead
    { title: STR.bkTiltT, text: STR.bkTilt, loop: 4.5,
      way: [[0, 60, 199], [.3, 60, 150], [.35, 60, 150, 1], [.5, 60, 115, 1], [.62, 60, 115], [.8, 60, 150], [.85, 60, 150, 1], [1, 60, 115, 1], [1.12, 60, 115],
        [1.3, 60, 150], [1.35, 60, 150, 1], [1.5, 60, 115, 1], [1.62, 60, 115], [2.3, ...LT], ...tap(2.4, ...LT), [3.3, 60, 199], [4.5, 60, 199]],
      draw(pg, k, now, h) {
        scene(pg, 'pepper', now, h, ({ flipBy }) => {
          G.tilted = k > 1.5;
          flipBy();
          ball(route(k, [[0, 40, 120], [1, 70, 150], [2, 60, 200], [3, 83, 265], [3.5, 83, 330]]));
          say(k, k > .5 && k < 1, t('dWarn'));
          say(k, k > 1 && k < 1.5, t('dWarnLast'));
          say(k, k >= 1.5, t('dTilt'));
          return [.45, .95, 1.45].some(x => k > x && k < x + .12) && !calm ? -1.5 : 0;
        }, pg2 => { if (k < 2) streak(pg2, h, 150); });
      } },
    // the Zombies table: fuel the rocket, shoot its hatch, and it flies
    { title: STR.bkRocketT, text: STR.bkRocket, loop: 7,
      way: [[0, ...PARK], [.2, ...LT], ...tap(.3, ...LT), [1.9, ...LT], ...tap(2, ...LT), [3, ...PARK], [7, ...PARK]],
      draw(pg, k, now, h) {
        const F = TUNE.fly;
        let up = -1, down = -1;
        scene(pg, 'zombies', now, h, ({ flipBy }) => {
          flipBy();
          G.fuel = k < .8 ? 2 : k < 6.6 ? 3 : 0;
          if (k < 2.4) ball(route(k, [[0, ...CRADLE_L], [.35, ...CRADLE_L], [.8, 112, 112], [1.6, ...CRADLE_L], [2.05, ...CRADLE_L], [2.4, 83, 137]]));
          BUMPERS[1].flash = k > .8 && k < .92 ? .1 : 0;
          if (k >= 2.4 && k < 3.6) { RK = { t: .1, h: {}, dir: 1, v: TUNE.flight }; say(k, true, String(3 - Math.floor((k - 2.4) / .4))); }
          else if (k >= 3.6 && k < 6.6) { RK = { t: F.count + .1, h: {}, dir: 1, v: TUNE.flight }; if (k < 5.4) up = k - 3.6; else down = q01(k, 5.4, 6.6); }
          say(k, k > .8 && k < 2.3, t('dRocketReady'));
          say(k, k >= 3.6 && k < 4.6, t('dLiftOff'));
          say(k, k >= 4.6 && k < 5.8, t('dOrbit', { v: fmt(TUNE.flight) }));
          G.score = k >= 4.6 ? TUNE.flight + 1000 : k >= 2.4 ? 1000 : 0;
        }, pg2 => {
          // the rocket off the pad: up out of the top of the page, then back down
          if (up < 0 && down < 0) return;
          const img = demo.zombies.TB.rocket[3], x = OX + (ROCK_AT.x - 1) / 2, y0 = OY + (ROCK_AT.y - 1) / 2;
          const y = up >= 0 ? y0 - up * up * 70 : y0 - (1 - down) * (1 - down) * 140;
          pg2.drawImage(img, x, y, img.width / 2, img.height / 2);
          pg2.fillStyle = (now / 60 | 0) % 2 ? '#e8b33c' : '#fff4c2';
          pg2.fillRect(x + img.width / 4 - 1.5, y + img.height / 2, 3, 2 + (now / 50 | 0) % 2);
        });
      } },
    // multiball on the Zombies table: two balls locked in the crate, the third lets all three out
    { title: STR.bkMultiT, text: STR.bkMulti, loop: 7.5,
      way: [[0, ...PARK], [.25, ...RT], ...tap(.4, ...RT), [2.05, ...RT], ...tap(2.2, ...RT), [3.85, ...RT], ...tap(4, ...RT), [5, ...PARK], [7.5, ...PARK]],
      draw(pg, k, now, h) {
        scene(pg, 'zombies', now, h, ({ flipBy }) => {
          flipBy();
          const crate = HOLES.find(o => o.id === 'dish');
          const shot = (t0, t1) => route(k, [[t0, ...CRADLE_R], [t1 - .4, ...CRADLE_R], [t1, crate.x, crate.y]]);
          let p = k < .8 ? shot(-1, .8) : k >= 1.6 && k < 2.6 ? shot(1.6, 2.6) : k >= 3.4 && k < 4.4 ? shot(3.4, 4.4) : null;
          if (p) ball(p);
          if ((k >= .8 && k < 1.1) || (k >= 2.6 && k < 2.9)) { ball([crate.x, crate.y], { mode: 'hole' }); crate.flash = .1; }
          G.locks = k >= 4.4 ? 0 : k >= 2.6 ? 2 : k >= .8 ? 1 : 0;
          G.multi = k >= 4.4;
          if (G.multi) [[4.5, [[4.5, 42, 183], [5.2, 90, 150], [6, 120, 230], [6.8, ...CRADLE_R], [7.5, ...CRADLE_R]]],
            [4.8, [[4.8, 42, 183], [5.5, 120, 110], [6.3, 150, 160], [7.5, 104, 260]]],
            [5.1, [[5.1, 42, 183], [5.8, 60, 90], [6.6, 40, 160], [7.5, 50, 230]]]].forEach(([t0, pts]) => { if (k >= t0) ball(route(k, pts)); });
          say(k, k > .8 && k < 2, t('dLock', { n: 1, of: TUNE.locks }));
          say(k, k > 2.6 && k < 3.8, t('dLock', { n: 2, of: TUNE.locks }));
          say(k, k > 4.5 && k < 6.2, t('dMulti'));
          G.score = 1500 * ((k >= .8) + (k >= 2.6) + (k >= 4.4));
        });
      } },
    // the initials card, after a game that made the list
    { title: STR.bkHighT, text: STR.bkHigh, loop: 6,
      way: [[0, 70, 199], [.6, 34, 64], ...tap(.7, 34, 64, .2), [1.2, 34, 64], ...tap(1.3, 34, 64, .2), [2.6, 62, 158], ...tap(2.7, 62, 158, .2), [3.6, 70, 199], [6, 70, 199]],
      draw(pg, k, now, h) {
        const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
        const ink = css('--ink'), panel = css('--panel'), line = css('--line'), accent = css('--accent');
        pg.fillStyle = css('--bg'); pg.fillRect(0, 0, PW, PH);
        pg.fillStyle = panel; pg.fillRect(6, 22, 98, 156); pg.strokeStyle = ink; pg.lineWidth = 2; pg.strokeRect(6, 22, 98, 156);
        const mid = (s, y, c, z = 1) => RDG.text(pg, s, Math.round((PW - RDG.textWidth(s, z)) / 2), y, c, z);
        mid(STR.hsEnterH.toUpperCase(), 30, ink);
        mid(fmt(52000), 42, ink, 2);
        const saved = k >= 2.8, first = k < .7 ? 'A' : k < 1.3 ? 'B' : 'C';
        if (!saved) {
          [first, 'A', 'A'].forEach((ch, i) => {
            const x = 30 + i * 25, upOn = h && h.down && i === 0 && h.y < 80;
            const btn = (y, dir, on) => {
              pg.fillStyle = on ? line : panel; pg.fillRect(x - 10, y, 20, 16); pg.strokeStyle = line; pg.lineWidth = 1.5; pg.strokeRect(x - 10, y, 20, 16);
              pg.fillStyle = ink; pg.beginPath(); pg.moveTo(x - 5, y + 8 - 3 * dir); pg.lineTo(x + 5, y + 8 - 3 * dir); pg.lineTo(x, y + 8 + 3 * dir); pg.closePath(); pg.fill();
            };
            // the ▲ stands well above its letter, so the hand pressing it
            // doesn't hide the letter changing
            btn(56, -1, upOn);
            RDG.text(pg, ch, x - 4, 98, ink, 3);
            if (i === 0) { pg.fillStyle = accent; pg.fillRect(x - 7, 116, 14, 2); }
            btn(122, 1, false);
          });
          pg.fillStyle = h && h.down && h.y > 140 ? ink : accent; pg.fillRect(26, 150, 58, 18);
          RDG.text(pg, STR.dSave, Math.round((PW - RDG.textWidth(STR.dSave)) / 2), 157, '#ffffff');
        } else {
          mid(STR.dHigh, 72, ink);
          [['1', 'CAA', 52000], ['2', 'RDG', 31500], ['3', 'AAA', 18000]].forEach(([r, i, s], j) => {
            const y = 88 + j * 12, c = j ? ink : accent;
            RDG.text(pg, r, 16, y, c); RDG.text(pg, i, 28, y, c); RDG.text(pg, fmt(s), 94 - RDG.textWidth(fmt(s)), y, c);
          });
          RDG.text(pg, STR.hsNew.toUpperCase(), 16, 128, accent);
        }
      } },
  ];
  // the rocket's spot on the launch pad layout (the layout data, not the
  // swapped ROCKET, which is put back to the open table's after each draw)
  const ROCK_AT = LAYOUTS.launch.rocket;

  const book = RDG.book({ w: PW, h: PH, scale: 2, pages,
    labels: { title: STR.howH, page: STR.bkPage, next: STR.bkNext, back: STR.back, done: STR.bkDone, close: STR.bkClose },
    onClose: closeBook });

  // The book has its own cover over the game's card, so the card under it
  // (the title, Pick a table, the initials wheels) stays as it was and comes
  // back as it was, and a game left under the Menu is paused, not ended.
  const bCover = document.createElement('div'), bCard = document.createElement('div');
  bCover.className = 'cover'; bCover.hidden = true;
  bCard.className = 'card'; bCard.setAttribute('role', 'dialog'); bCard.setAttribute('aria-modal', 'true'); bCard.setAttribute('aria-labelledby', 'cardTitle');
  bCover.append(bCard); document.body.append(bCover);
  let back = null, under = null;
  window.openBook = function openBook() {
    if (bookOn) return;
    if (!demo) makeDemos();
    real = grab(); bookOn = true; letGoAll();
    back = document.activeElement;
    // the card's own heading gives up its id while the book's is up
    under = $('#card').querySelector('#cardTitle'); if (under) under.id = '';
    $('#cover').inert = true; bCover.hidden = false;
    book.show(bCard, 0);
  };
  function closeBook() {
    bCover.hidden = true; bCard.innerHTML = ''; bookOn = false;
    if (under) under.id = 'cardTitle';
    $('#cover').inert = false;
    if (back && back.isConnected) back.focus();
  }
  RDG.howto(() => openBook());
  // for drawing the pages as still frames from the console when checking timing
  window.PINBOOK = { pages, w: PW, h: PH, ready: () => { if (!demo) makeDemos(); real = grab(); } };
})();
