// Frost Runes: How to play, the picture book (RDG.book, on the How to play
// standard, shared/DESIGN-howto.md, 23 Dec). The book before it was twelve
// scenes of what happens (the forager walks, the moth settles) with no
// buttons and no hand, so it never said what to press. Each page here is a
// small copy of the screen where the move happens, drawn with the game's own
// tiles and sprites (art.js, loaded first): the nook from above, the road side
// on, the tangle flat in first person, so the book opens before the 3D does.
// The stick sits bottom left and the round A, B and X buttons bottom right, as
// on a phone; in the tangle a second stick looks and the buttons sit over it
// at three quarters, as game.css puts them (html.fp).
//
// Every layout here is made up. The book must not show where anything really
// is (marks, caches, pages, the spider's corner, the way through the tangle),
// the journal's cover, or the pages' words; the line says only that pages are
// kept in the journal.
//
// Drawn in 200 x 120 at twice the size. The nook and the road are at 2 x that
// (a view of 100 x 60 sprite pixels), so a sprite pixel is 4 screen pixels.
function BOOK_PAGES() {
  const SC = 2, STK = [26, 94], BTN = [138, 58];
  const U = 60 / 10.5, AT = { a: [BTN[0] + 8 * U, BTN[1] + 5.5 * U], b: [BTN[0] + 4.05 * U, BTN[1] + 8.25 * U], x: [BTN[0] + 4.55 * U, BTN[1] + 1.75 * U] };
  const A = AT.a, B = AT.b, X = AT.x;
  // the tangle: the walk stick left, the look stick right, the buttons over it
  const LOOK = [176, 100], FB = [146, 26], FU = 45 / 10.5;
  const FAT = { a: [FB[0] + 8 * FU, FB[1] + 5.5 * FU], b: [FB[0] + 4.05 * FU, FB[1] + 8.25 * FU], x: [FB[0] + 4.55 * FU, FB[1] + 1.75 * FU] };
  const ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q);
  const lerp = (a, b, q) => a + (b - a) * ease(q);
  const lin = (a, b, q) => a + (b - a) * Math.max(0, Math.min(1, q));
  const word = k => t('ctrl.' + k);
  // the button under a pressing hand, so the scene lights it from the hand
  const pressed = (h, at = AT) => { if (!h || !h.down) return null; for (const k of ['a', 'b', 'x']) if (Math.hypot(h.x - at[k][0], h.y - at[k][1]) < 12) return k; return null; };
  // where a hand on a stick pushes its knob
  const knob = (h, at) => h && h.down && Math.hypot(h.x - at[0], h.y - at[1]) < 22 ? [Math.max(-1, Math.min(1, (h.x - at[0]) / 10)), Math.max(-1, Math.min(1, (h.y - at[1]) / 10))] : [0, 0];
  const pad = (g, o) => RDG.book.pad(g, { stick: STK, btns: BTN, x: word('run'), ...o });
  // the tangle's controls: two sticks, and the buttons smaller over the right one
  function fpPad(g, o) {
    RDG.book.pad(g, { stick: STK, push: o.walk });
    RDG.book.pad(g, { stick: LOOK, push: o.look });
    RDG.book.pad(g, { btns: FB, size: 45, x: word('run'), a: o.a, b: o.b, press: o.press });
  }

  // ---- the places ----
  const scene = (g, fn) => { g.save(); g.scale(SC, SC); fn(); g.restore(); };
  // the nook's floor from above: bark, with moss along the top
  function nook(g, v = 'frost') { for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) g.drawImage(groundTile(y === 0 ? 'm' : 'b', v, 15), x * 16, y * 16); }
  // the road side on: the dark growth behind, a back layer a step up, the path
  // in front; o.back lights the back layer (you're on it) and dims the path
  function road(g, o = {}) {
    g.fillStyle = '#2a3148'; g.fillRect(0, 0, 100, 60);
    g.fillStyle = '#1e2030'; for (let i = 0; i < 8; i++) g.fillRect(i * 14 + 3, 0, 6, 14);
    const strip = (y, h) => { for (let x = 0; x < 100; x += 16) { g.drawImage(groundTile('m', 'frost', 15), 0, 0, 16, 6, x, y, 16, 6); for (let yy = y + 6; yy < y + h; yy += 16) g.drawImage(groundTile('b', 'frost', 15), 0, 0, 16, Math.min(16, y + h - yy), x, yy, 16, Math.min(16, y + h - yy)); } };
    strip(12, 12);
    for (let i = 0; i < 6; i++) if (!o.stones || Math.abs(i * 18 + 4 - o.stones) > 10) g.drawImage(rockArt(8, 6, i % 4), i * 18 + 2, 20);
    if (!o.back) { g.fillStyle = 'rgba(30,40,62,.45)'; g.fillRect(0, 10, 100, 16); }
    strip(26, 34);
    if (o.back) { g.fillStyle = 'rgba(30,40,62,.4)'; g.fillRect(0, 26, 100, 34); }
    // stepping stones up through a gap in the plants
    if (o.stones) [[0, 33], [3, 28], [6, 23]].forEach(([d, y]) => { g.fillStyle = '#4c5462'; g.fillRect(o.stones - 6 + d, y, 10, 3); g.fillStyle = '#9aa3ae'; g.fillRect(o.stones - 6 + d, y, 10, 1); });
  }
  // a sprite with its feet at (x, y), in sprite pixels
  function stand(g, name, x, y, o = {}) {
    const img = spr(name, o); if (!img) return y;
    g.fillStyle = 'rgba(10,15,24,.3)'; g.fillRect(Math.round(x - img.width / 2 + 1), Math.round(y - 1), img.width - 2, 2);
    g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height - (o.lift || 0)));
    return Math.round(y - img.height - (o.lift || 0));
  }
  const step = (k, on, f = 6) => on && Math.floor(k * f) % 2 ? 1 : 0;
  const me = (g, x, y, face, k, on, flip, f) => stand(g, 'forager_' + face + step(k, on, f), x, y, { flip });
  const cr = (g, c, x, y, h) => { const img = crystalArt(c, h); g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height)); };
  // the first-person tangle, flat: two walls of growth, a floor of frosted
  // dirt and fog down the way. pitch > 0 looks up (the horizon drops), yaw
  // turns, walk moves the floor's speckles toward you.
  const TEX = {};
  function tex(ch) {
    if (TEX[ch]) return TEX[ch];
    const w = wallTex(ch), c = document.createElement('canvas'); c.width = w.w; c.height = w.h;
    c.getContext('2d').putImageData(new ImageData(w.d, w.w, w.h), 0, 0); return (TEX[ch] = c);
  }
  function tangle(g, o = {}) {
    const p = o.pitch || 0, hz = 52 + p, cx = 100 - (o.yaw || 0), near = 150, far = 18;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#141e12'; g.fillRect(0, 0, 200, 120);
    // a gap in the canopy with light down it
    g.fillStyle = '#d29678'; g.fillRect(cx - 10, hz - 70, 20, 10);
    g.fillStyle = 'rgba(236,244,255,.14)'; g.beginPath(); g.moveTo(cx - 10, hz - 60); g.lineTo(cx + 10, hz - 60); g.lineTo(cx + 24, hz + 30); g.lineTo(cx - 24, hz + 30); g.fill();
    // the floor between the walls' feet
    g.fillStyle = '#4b382c'; g.beginPath(); g.moveTo(cx - near, hz + near * .8); g.lineTo(cx - far, hz + far * .8); g.lineTo(cx + far, hz + far * .8); g.lineTo(cx + near, hz + near * .8); g.fill();
    // frost on the floor, coming nearer as you walk
    g.fillStyle = '#cfe3ee';
    for (let i = 0; i < 30; i++) {
      const d = ((i * .37 + (o.walk || 0)) % 1), w = far + d * d * (near - far), sx = ((i * 53) % 100 - 50) / 50;
      g.fillRect(Math.round(cx + sx * w * .9), Math.round(hz + w * .8), 1 + Math.round(d * 2), 1);
    }
    if (o.prints) { const pr = PIX.print(); [[1, 1], [-1, 1.5], [1, 2.1], [-1, 2.9]].forEach(([dx, sc], i) => { g.globalAlpha = .8; g.drawImage(pr, Math.round(cx + dx * 3 * sc - pr.width * sc / 2), Math.round(hz + far + 2 + i * i * 7), pr.width * sc, pr.height * sc); }); g.globalAlpha = 1; }
    // the walls, a column at a time: moss on the left, bark on the right
    for (const [side, ch] of [[-1, 'm'], [1, 'k']]) {
      const img = tex(ch);
      for (let w = far; w < near; w += 2) {
        const x = cx + side * w - (side < 0 ? 2 : 0), u = Math.floor((40 / w) * 40 + (o.walk || 0) * 16) % 16;
        g.drawImage(img, u, 0, 1, 32, x, hz - w * 1.2, 2, w * 2);
      }
      // nearer is lighter: darken the far end
      const gr = g.createLinearGradient(cx + side * far, 0, cx + side * near, 0); gr.addColorStop(0, 'rgba(10,14,24,.7)'); gr.addColorStop(1, 'rgba(10,14,24,0)');
      g.fillStyle = gr; g.fillRect(Math.min(cx + side * far, cx + side * near), 0, near - far, 120);
    }
    // fog down the way
    g.fillStyle = 'rgba(30,40,62,.9)'; g.fillRect(cx - far, hz - far * 1.2, far * 2, far * 2);
  }
  // a little card, as the game's cards look: pale panel, dark edge
  function card(g, x, y, w, h, title) {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 200, 120);
    g.fillStyle = '#eef6f8'; g.fillRect(x, y, w, h); g.strokeStyle = '#1b2230'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    if (title) font(g, title, x + w / 2, y + 8, 6, '#1b2230');
  }
  function font(g, s, x, y, size, col, align = 'center') { g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px "Press Start 2P", monospace`; g.fillText(s, x, y); }
  // a button as the game draws them: .btn, or .btn.go (go)
  function btn(g, s, x, y, w, go, on) {
    g.fillStyle = '#0a0f18'; g.fillRect(x + 2, y + 2, w, 12);
    g.fillStyle = go ? '#2c5a7a' : '#eef6f8'; g.fillRect(x, y + (on ? 1 : 0), w, 12);
    g.strokeStyle = on ? '#ffd86b' : go ? '#2c5a7a' : '#7ea6c9'; g.lineWidth = 1.5; g.strokeRect(x, y + (on ? 1 : 0), w, 12);
    font(g, s, x + w / 2, y + 6.5 + (on ? 1 : 0), 5, go ? '#fff' : '#1b2230');
  }
  // the energy pill from the top bar
  function energy(g, e, x = 6, y = 4) {
    g.fillStyle = '#eef6f8'; g.fillRect(x, y, 66, 11); g.strokeStyle = '#7ea6c9'; g.lineWidth = 1; g.strokeRect(x, y, 66, 11);
    font(g, t('energy'), x + 3, y + 6, 4, '#1b2230', 'left');
    g.fillStyle = '#c9d6e0'; g.fillRect(x + 38, y + 3, 24, 5); g.fillStyle = '#5f9a3a'; g.fillRect(x + 38, y + 3, Math.round(24 * Math.max(0, e)), 5);
  }
  // a ring of white filling up while A is held to free something
  function holdRing(g, x, y, q) { if (q <= 0 || q >= 1) return; g.strokeStyle = '#f4fbff'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 4, -1.57, -1.57 + q * 6.28); g.stroke(); }
  function chips(g, x, y, q) { g.fillStyle = '#bfe4f6'; for (let i = 0; i < 6; i++) { const a = i * 1.05; g.fillRect(Math.round(x + Math.cos(a) * q * 9), Math.round(y + Math.sin(a) * q * 6 - q * 4), 1, 1); } }

  // a tap on a spot: in, press, up, and away to the bottom edge
  const tap = (at, t0, park = [150, 118]) => [[t0 - .6, park[0], park[1]], [t0, at[0], at[1], 1], [t0 + .3, at[0], at[1]], [t0 + .9, park[0], park[1]]];

  const SCENES = [
    // push the stick: the forager walks across the nook
    { loop: 5, way: [[0, 40, 116], [.5, 26, 94], [.6, 26, 94, 1], [.9, 37, 94, 1], [3.2, 37, 94, 1], [3.3, 26, 94], [3.9, 40, 116], [5, 40, 116]],
      draw(g, k, now, h) {
        const push = knob(h, STK), x = lin(18, 70, (k - .9) / 2.3), on = push[0] > .5;
        scene(g, () => { nook(g); g.drawImage(PIX.bed(), 6, 6); g.drawImage(PIX.stash(), 44, 4); stand(g, 'forager_side' + step(k, on), x, 42); });
        pad(g, { push });
      } },
    // tap Take by a crystal; the sunlight creeping in melts the one it reaches
    { loop: 6, way: [[0, 150, 118], ...tap(A, 1.2), [6, 150, 118]],
      draw(g, k, now, h) {
        const taken = k > 1.2, sun = Math.min(1, k / 5);
        scene(g, () => {
          nook(g); me(g, 40, 40, 'side', 0);
          if (!taken) cr(g, 'mint', 52, 41);
          else if (k < 2.4) { g.globalAlpha = 1 - (k - 1.2) / 1.2; cr(g, 'mint', 52, 30 - (k - 1.2) * 6); g.globalAlpha = 1; }
          // the light comes in from the top right
          if (k > 3.4) g.drawImage(PIX.dew(), 82, 16); else cr(g, 'pink', 85, 22);
          g.fillStyle = 'rgba(255,190,110,.22)'; g.beginPath(); g.moveTo(100, 0); g.lineTo(100 - sun * 40, 0); g.lineTo(100, sun * 46); g.fill();
        });
        pad(g, { a: taken ? '' : word('take'), press: pressed(h) });
      } },
    // tap Open at the bench, then Make: a frost pick
    { loop: 7, way: [[0, 150, 118], [.6, A[0], A[1]], [.8, A[0], A[1], 1], [1.1, A[0], A[1]], [1.9, 100, 84], [2.4, 100, 84], [2.6, 100, 84, 1], [2.9, 100, 84], [3.6, 150, 118], [7, 150, 118]],
      draw(g, k, now, h) {
        scene(g, () => { nook(g); g.drawImage(PIX.bench(), 34, 10); me(g, 49, 44, 'up', 0); g.drawImage(PIX.res_bark_chip(), 18, 40); });
        pad(g, { a: word('open'), press: pressed(h) });
        if (k < 1 || k > 6.2) return;
        card(g, 56, 10, 88, 86, t('cards.benchT'));
        const made = k > 2.6, pk = PIX.pick();
        g.drawImage(pk, 92, 24, 16, 16);
        g.drawImage(PIX.res_bark_chip(), 74, 46); g.drawImage(PIX.res_lichen_thread(), 96, 45); g.drawImage(PIX.res_moss_fiber(), 116, 46);
        if (made) { font(g, t('cards.made'), 100, 66, 5, '#2c5a7a'); g.strokeStyle = '#ffd86b'; g.lineWidth = 1; g.strokeRect(89, 21, 22, 22); }
        else btn(g, t('cards.make'), 80, 78, 40, true, h && h.down && Math.abs(h.x - 100) < 20);
      } },
    // tap Pack: what you carry
    { loop: 6, way: [[0, 150, 118], ...tap([180, 12], 1.2), [6, 150, 118]],
      draw(g, k, now, h) {
        scene(g, () => { nook(g); g.drawImage(PIX.bed(), 6, 6); me(g, 46, 40, 'down', 0); });
        btn(g, t('pack'), 164, 6, 32, false, h && h.down && h.y < 20);
        if (k < 1.4 || k > 5.6) return;
        card(g, 40, 14, 120, 76, t('cards.packT'));
        const items = [() => crystalArt('mint'), () => crystalArt('pink'), PIX.res_bark_chip, PIX.res_lichen_thread, PIX.pick, PIX.dew];
        for (let i = 0; i < 8; i++) {
          const x = 50 + (i % 4) * 26, y = 28 + Math.floor(i / 4) * 28;
          g.fillStyle = '#eef6f8'; g.fillRect(x, y, 22, 22); g.strokeStyle = '#7ea6c9'; g.lineWidth = 1.5; g.setLineDash(i < items.length ? [] : [2, 2]); g.strokeRect(x, y, 22, 22); g.setLineDash([]);
          if (i < items.length) { const img = items[i](); g.drawImage(img, Math.round(x + 11 - img.width / 2), Math.round(y + 11 - img.height / 2)); }
        }
      } },
    // tap Map: the places you've found, not the way between them
    { loop: 6, way: [[0, 150, 118], ...tap([180, 12], 1.2), [6, 150, 118]],
      draw(g, k, now, h) {
        scene(g, () => { nook(g); g.drawImage(PIX.bed(), 6, 6); me(g, 46, 40, 'down', 0); });
        btn(g, t('map'), 166, 6, 28, false, h && h.down && h.y < 20);
        if (k < 1.4 || k > 5.6) return;
        card(g, 44, 10, 112, 86, t('cards.mapT'));
        g.fillStyle = '#1a2230'; g.fillRect(52, 22, 96, 66);
        const blob = (x, y, rx, ry, col, label, you) => {
          g.fillStyle = `rgba(${col},.75)`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
          RDG.text(g, label, x - RDG.textWidth(label) / 2, y - 2, '#eef6f8');
          if (you) { g.strokeStyle = '#ffd86b'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, rx + 3, ry + 3, 0, 0, 7); g.stroke(); RDG.text(g, t('mapLabel.here'), x - RDG.textWidth(t('mapLabel.here')) / 2, y + ry + 5, '#ffd86b'); }
        };
        blob(76, 38, 16, 9, '75,56,44', t('mapLabel.nook'), true); blob(118, 60, 22, 14, '63,90,29', t('mapLabel.tangle'));
      } },
    // the road: walk to the stones, push up to go in, push down to come out
    { loop: 7, way: [[0, 40, 116], [.4, 26, 94], [.5, 26, 94, 1], [.7, 37, 94, 1], [1.7, 37, 94, 1], [1.8, 26, 94, 1], [2.2, 26, 83, 1], [2.8, 26, 83, 1], [2.9, 26, 94, 1], [4.3, 26, 94, 1], [4.6, 26, 105, 1], [5.1, 26, 105, 1], [5.2, 26, 94], [5.8, 40, 116], [7, 40, 116]],
      draw(g, k, now, h) {
        const push = knob(h, STK), x = lin(20, 50, (k - .7) / 1), up = k > 2.2 && k < 4.6, hop = up ? ease((k - 2.2) / .4) : k >= 4.6 ? 1 - ease((k - 4.6) / .4) : 0;
        scene(g, () => { road(g, { stones: 52, back: up }); stand(g, 'forager_side' + step(k, k > .7 && k < 1.7), x + hop * 4, 36 - hop * 19, { lift: Math.sin(Math.min(1, hop) * Math.PI) * 4 * (k > 2.2 && k < 2.6 || k > 4.6 && k < 5 ? 1 : 0) }); });
        pad(g, { push, a: k > 1.7 ? word(up ? 'comeOut' : 'goIn') : '' });
      } },
    // tap Read at a rune; its twin mark is somewhere in the tangle
    { loop: 7, way: [[0, 150, 118], ...tap(A, 1), [7, 150, 118]],
      draw(g, k, now, h) {
        const big = (c, x, y, n) => g.drawImage(c, x, y, c.width * n, c.height * n);
        if (k < 3.8) {
          scene(g, () => { road(g); g.fillStyle = '#59606a'; g.fillRect(58, 22, 14, 14); g.drawImage(PIX.rune(1), 59, 23); me(g, 46, 36, 'side', 0); });
          pad(g, { a: word('read'), press: pressed(h) });
          if (k > 1.3) { card(g, 66, 12, 68, 76, t('cards.runeT')); big(PIX.rune(1), 76, 26, 4); }
        } else {
          // the twin: the same glyph in lichen on a wall of the tangle
          tangle(g, { pitch: 0 }); big(PIX.mark(1), 34, 30, 2.5);
          if (k > 4.6) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.strokeRect(31, 27, 36, 36); }
          fpPad(g, { a: '' });
        }
      } },
    // the tangle: the left stick walks, the right one looks round
    { loop: 7, way: [[0, 40, 116], [.4, 26, 94], [.5, 26, 94, 1], [.8, 26, 84, 1], [2.6, 26, 84, 1], [2.7, 26, 94], [3.3, 176, 100], [3.4, 176, 100, 1], [3.9, 166, 100, 1], [4.6, 166, 100, 1], [5.1, 186, 100, 1], [5.8, 186, 100, 1], [6, 176, 100, 1], [6.1, 176, 100], [6.6, 190, 118], [7, 40, 116]],
      draw(g, k, now, h) {
        const walk = knob(h, STK), look = knob(h, LOOK);
        const yaw = k < 3.4 ? 0 : k < 3.9 ? lerp(0, -22, (k - 3.4) / .5) : k < 4.6 ? -22 : k < 5.4 ? lerp(-22, 22, (k - 4.6) / .8) : k < 6 ? 22 : lerp(22, 0, (k - 6) / .6);
        tangle(g, { yaw, walk: Math.max(0, Math.min(1.8, k - .8)) * .6, prints: k > 2 });
        fpPad(g, { walk, look });
      } },
    // tap Run: fast, it costs energy, and a beetle hears it from behind
    { loop: 7, way: [[0, 150, 118], ...tap(X, 1.2), [7, 150, 118]],
      draw(g, k, now, h) {
        const run = k > 1.2, x = run ? 26 + (k - 1.2) * 9 : 14 + k * 10, heard = run && k > 2.4;
        scene(g, () => {
          road(g);
          stand(g, 'beetle_frost_side', 70, 36, { flip: heard });
          if (heard) { g.fillStyle = '#ffd86b'; g.fillRect(69, 19, 2, 5); g.fillRect(69, 25, 2, 2); }
          stand(g, 'forager_side' + step(k, true, run ? 10 : 5), Math.min(x, 56), 36);
          if (run) { g.fillStyle = '#cfe3ee'; for (let i = 0; i < 3; i++) g.fillRect(Math.round(Math.min(x, 56) - 9 - i * 5), 27 + i * 3, 4, 1); }
        });
        energy(g, run ? .8 - (k - 1.2) * .09 : .82 - k * .01);
        pad(g, { push: [1, 0], x: word(run ? 'walk' : 'run'), press: pressed(h) });
      } },
    // a frostbit beetle sees and stings in front: come up behind, hold Free
    { loop: 8, way: [[0, 40, 116], [.4, 26, 94], [.5, 26, 94, 1], [.8, 16, 94, 1], [2.2, 16, 94, 1], [2.3, 26, 94], [2.9, A[0], A[1]], [3, A[0], A[1], 1], [5.5, A[0], A[1], 1], [5.6, A[0], A[1]], [6.2, 150, 118], [8, 150, 118]],
      draw(g, k, now, h) {
        const push = knob(h, STK), x = lin(72, 58, (k - .8) / 1.4), q = (k - 3) / 2.5, free = k > 5.5;
        scene(g, () => {
          road(g);
          // its sight, faintly, ahead of it (it faces left)
          if (!free) { g.fillStyle = 'rgba(170,230,255,.13)'; g.beginPath(); g.moveTo(44, 31); g.lineTo(6, 20); g.lineTo(6, 42); g.fill(); }
          stand(g, free ? 'beetle_side' : 'beetle_frost_side', 48, 36, { flip: true });
          if (k > 3 && !free) chips(g, 48, 29, (k * 2) % 1);
          if (free) { g.fillStyle = '#f3b8c8'; g.fillRect(47, 22 - Math.round((k - 5.5) * 3), 3, 2); }
          stand(g, 'forager_side' + step(k, push[0] < -.5), x, 36, { flip: true });
        });
        holdRing(g, 96, 46, q);
        pad(g, { push, a: x < 60 && !free ? word('free') : '', b: x < 60 && !free ? word('hit') : '', press: pressed(h) });
      } },
    // tap Hit three times: the frost pick shatters it into crystals
    { loop: 7, way: [[0, 150, 118], [.6, B[0], B[1]], [.8, B[0], B[1], 1], [1, B[0], B[1]], [1.4, B[0], B[1], 1], [1.6, B[0], B[1]], [2, B[0], B[1], 1], [2.2, B[0], B[1]], [2.9, 150, 118], [7, 150, 118]],
      draw(g, k, now, h) {
        const hits = k > 2 ? 3 : k > 1.4 ? 2 : k > .8 ? 1 : 0, gone = hits >= 3, flash = h && h.down;
        scene(g, () => {
          road(g);
          if (!gone) { stand(g, 'beetle_frost_side', 48, 36, { flip: true }); if (flash) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(41, 27, 14, 9); } }
          else { const q = Math.min(1, (k - 2) / .6); chips(g, 48, 31, q); ['clear', 'pink', 'clear'].forEach((c, i) => cr(g, c, 34 + i * 10, 36 - Math.round((1 - q) * 6), 6)); }
          // the pick swings down on each press
          const pk = PIX.pick(); g.drawImage(pk, 52, flash ? 21 : 16);
          stand(g, 'forager_side0', 60, 36, { flip: true });
        });
        pad(g, { a: gone ? '' : word('free'), b: gone ? '' : word('hit'), press: pressed(h) });
      } },
    // run and the moth comes; stand still and it settles; hold Free
    { loop: 9, way: [[0, 40, 116], [.3, 26, 94], [.4, 26, 94, 1], [.6, 37, 94, 1], [2.4, 37, 94, 1], [2.5, 26, 94], [3.1, 60, 116], [3.6, A[0], A[1]], [3.8, A[0], A[1], 1], [6.3, A[0], A[1], 1], [6.4, A[0], A[1]], [7, 150, 118], [9, 150, 118]],
      draw(g, k, now, h) {
        const push = knob(h, STK), going = push[0] > .5, x = lin(14, 52, (k - .6) / 1.8), l = Math.max(0, Math.min(1, (k - 2.6) / 1)), free = k > 6.3;
        const mx = k < 2.6 ? lin(104, 74, (k - .2) / 2.4) : free ? 64 + (k - 6.3) * 20 : lerp(74, 64, l), my = k < 2.6 ? 8 + Math.sin(k * 3) * 3 : free ? 26 - (k - 6.3) * 12 : lerp(10, 26, l);
        scene(g, () => {
          road(g);
          stand(g, 'forager_side' + step(k, going, 10), x, 36);
          const flap = Math.floor(k * (l < 1 || free ? 9 : 1.5)) % 2 ? 'b' : 'a';
          const img = spr((free ? 'moth_' : 'moth_frost_') + flap, { flip: true }); g.drawImage(img, Math.round(mx - img.width / 2), Math.round(my - img.height / 2));
        });
        holdRing(g, 128, 38, (k - 3.8) / 2.5);
        pad(g, { push, x: word(k < 2.5 ? 'walk' : 'run'), a: l >= 1 && !free ? word('free') : '', press: pressed(h) });
      } },
    // look up at a spider and it shuts its eyes; tap Cut and it drops
    { loop: 8, way: [[0, 190, 118], [.5, 176, 100], [.6, 176, 100, 1], [1.4, 176, 90, 1], [2.4, 176, 90, 1], [2.6, 176, 100, 1], [2.7, 176, 100], [3.4, FAT.b[0], FAT.b[1]], [3.6, FAT.b[0], FAT.b[1], 1], [3.9, FAT.b[0], FAT.b[1]], [4.6, 190, 118], [8, 190, 118]],
      draw(g, k, now, h) {
        const look = knob(h, LOOK), pitch = k < .6 ? 0 : k < 1.4 ? lerp(0, 40, (k - .6) / .8) : k < 4.2 ? 40 : lerp(40, 10, (k - 4.2) / .6);
        const seen = k > 1.6, cut = k > 3.6, drop = cut ? Math.min(1, (k - 3.6) / .4) : 0;
        tangle(g, { pitch });
        // the spider, high on its thread, until the thread is cut
        const sy = -30 + pitch + drop * (100 - pitch), img = spr(seen ? 'spider_frost_shut' : 'spider_frost');
        if (!cut) { g.fillStyle = '#dff2ff'; g.fillRect(100, -40, 1, sy + 40 - 4); }
        g.drawImage(img, 100 - img.width, Math.round(sy) - img.height, img.width * 2, img.height * 2);
        fpPad(g, { look, a: cut && drop >= 1 ? word('free') : '', b: cut ? '' : word('cut'), press: pressed(h, FAT) });
      } },
    // tap Read at a page: it's kept in the journal
    { loop: 7, way: [[0, 150, 118], ...tap(A, 1), [7, 150, 118]],
      draw(g, k, now, h) {
        scene(g, () => { nook(g); if (k < 1) g.drawImage(PIX.page(), 56, 34); me(g, 44, 44, 'side', 0); });
        pad(g, { a: k < 1 ? word('read') : '', press: pressed(h) });
        if (k < 1.3 || k > 5.4) return;
        // an open journal: its words left out on purpose, only the scribble of lines
        const fly = k > 4.4 ? ease((k - 4.4) / 1) : 0, s = 1 - fly * .8, cx = lerp(100, 180, fly * 1.4), cy = lerp(50, 12, fly * 1.4);
        g.save(); g.translate(cx, cy); g.scale(s, s);
        g.fillStyle = '#5b3a24'; g.fillRect(-60, -38, 120, 76);
        g.fillStyle = '#efe0ba'; g.fillRect(-56, -34, 54, 68); g.fillRect(2, -34, 54, 68);
        g.drawImage(spr('sorrel_side0'), -40, -22, 18, 26); g.drawImage(PIX.res_moss_fiber(), -20, -6);
        g.fillStyle = '#8a744c'; for (let i = 0; i < 5; i++) { g.fillRect(-50, 12 + i * 4, 40 - (i % 2) * 10, 1); g.fillRect(8, -26 + i * 7, 42 - (i % 3) * 8, 1); }
        g.restore();
      } },
    // tap Talk at the peddler and sell crystals for coins
    { loop: 7, way: [[0, 150, 118], [.6, A[0], A[1]], [.8, A[0], A[1], 1], [1.1, A[0], A[1]], [1.9, 92, 66], [2.4, 92, 66], [2.6, 92, 66, 1], [2.9, 92, 66], [3.6, 92, 66, 1], [3.9, 92, 66], [4.6, 150, 118], [7, 150, 118]],
      draw(g, k, now, h) {
        scene(g, () => { road(g); stand(g, 'peddler', 62, 36); me(g, 44, 36, 'side', 0); });
        pad(g, { a: word('talk'), press: pressed(h) });
        if (k < 1.1 || k > 6.2) return;
        const sold = (k > 2.6 ? 1 : 0) + (k > 3.6 ? 1 : 0);
        card(g, 50, 10, 100, 80, t('cards.traderT'));
        cr(g, 'pink', 74, 46); if (sold < 2) cr(g, 'pink', 82, 46);
        font(g, t('money', { m: 10 + sold * 4 }), 120, 38, 5, '#2c5a7a');
        btn(g, t('cards.sell'), 66, 60, 52, true, h && h.down && h.y > 55 && h.y < 75 && h.x < 120);
      } },
    // when the sun is up, tap Sleep: a new frost brings new crystals
    { loop: 7, way: [[0, 150, 118], ...tap(A, 1.2), [7, 150, 118]],
      draw(g, k, now, h) {
        const night = k > 1.5 && k < 4.2, dawn = k >= 4.2;
        scene(g, () => {
          nook(g, dawn ? 'frost' : 'lit'); g.drawImage(PIX.bed(), 30, 18);
          if (dawn) [[60, 54, 'lilac'], [84, 30, 'clear'], [44, 48, 'mint'], [16, 28, 'sky']].forEach(([x, y, c]) => cr(g, c, x, y));
          if (k < 1.5) { g.fillStyle = 'rgba(255,190,110,.28)'; g.fillRect(0, 0, 100, 60); me(g, 52, 46, 'up', 0); }
          else { const f = spr('forager_down0'); g.drawImage(f, 0, 0, f.width, 8, 33, 21, f.width, 8); }
        });
        if (night) { g.fillStyle = `rgba(8,12,24,${Math.min(.75, (k - 1.5) * 1.5)})`; g.fillRect(0, 0, 200, 120); RDG.text(g, 'Z', 100, 40 - ((k * 6) % 10), '#f2fbff', 2); }
        if (dawn && k < 4.8) { g.fillStyle = `rgba(8,12,24,${.75 - (k - 4.2) * 1.25})`; g.fillRect(0, 0, 200, 120); }
        pad(g, { a: k < 1.5 ? word('sleep') : '', press: pressed(h) });
      } },
  ];
  return SCENES.map((p, i) => ({ title: STR.book.pages[i][0], text: STR.book.pages[i][1], loop: p.loop, way: p.way, draw: p.draw }));
}
