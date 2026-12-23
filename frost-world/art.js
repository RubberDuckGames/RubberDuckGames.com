// Frost Runes: the art and the screen. Everything is drawn here in code, from
// the shapes and colours agreed in DESIGN.md (frosted moss and lichen on a
// log at sunrise); nothing is traced from the reference photos.
//
// The look, from the approved mockup (8 Dec): a 320 x 180 picture of hard
// pixels with tinted outlines, sunrise light in clean bands, and over that,
// at screen size, soft glows on the crystals, a sun bloom, drifting motes
// and a macro lens that blurs the top and bottom.
const PAL = {
  bark: ['#2a1d15', '#3a2a20', '#4a3629', '#5a4433', '#6e5541'],
  moss: ['#2d3d18', '#3f5a1d', '#5f7d24', '#7f9e2e', '#a7c43e', '#c8de5a'],
  lichen: '#cfe4c8', frost: '#f2fbff', dirt: ['#3a2a20', '#4b382c', '#6a5240', '#8a6e56'],
  canyon: ['#0b0706', '#120b08', '#1d130e'],
  cup: ['#6a4528', '#9a6e45', '#d8b48a'], jelly: ['#3a1e10', '#5e341b', '#c08350', '#f6e2c8'],
  crystal: {
    clear: ['#f4fbff', '#cfe3ee', '#9fbccc'], pink: ['#ffe3ee', '#f3b8cf', '#c98aa6'],
    mint: ['#e4fff2', '#b2ecd2', '#7fbfa2'], lilac: ['#f0e8ff', '#cdb8f3', '#9a86c6'],
    sky: ['#e6f4ff', '#b4d8f6', '#7ea6c9'],
    rainbow: [['#ffd1dc', '#f59ab6', '#c76b8f'], ['#fff6c4', '#ffd86b', '#c9a23c'], ['#cdf3ff', '#8fd3f5', '#5a9fc4']],
  },
  glow: { clear: '170,215,255', pink: '255,190,215', mint: '180,255,220', lilac: '210,190,255', sky: '170,210,255', rainbow: '255,210,180' },
};
const RARITY_SPARKS = { clear: 0, pastel: 1, rainbow: 3 };
const T = 16;   // a tile, in pixels

const ART = (() => {
  // Sprites as rows of letters (RDG.sprite gives each a dark outline).
  const forager = {
    h: '#5f9a3a', H: '#3f6e26', f: '#f2d6b8', e: '#1b1420', c: '#7a5a8c', C: '#5a3f6a', p: '#c98f4f', b: '#3a1e10',
  };
  const R = {
    down0: ['....H....', '...hhH...', '..hhhhh..', '.hhhhhhh.', '.hfffffh.', '.hfefefh.', '..fffff..', '.cccCccc.', 'ccccCcccp', 'ccccCcccp', '.cccCccc.', '..b...b..'],
    down1: ['....H....', '...hhH...', '..hhhhh..', '.hhhhhhh.', '.hfffffh.', '.hfefefh.', '..fffff..', '.cccCccc.', 'ccccCcccp', 'ccccCcccp', '.cccCccc.', '...b.b...'],
    up0: ['....H....', '...hhH...', '..hhhhh..', '.hhhhhhh.', '.hhhHhhh.', '.hhhHhhh.', '..hhhhh..', '.cccCccc.', 'pcccCcccc', 'pcccCcccc', '.cccCccc.', '..b...b..'],
    up1: ['....H....', '...hhH...', '..hhhhh..', '.hhhhhhh.', '.hhhHhhh.', '.hhhHhhh.', '..hhhhh..', '.cccCccc.', 'pcccCcccc', 'pcccCcccc', '.cccCccc.', '...b.b...'],
    side0: ['...H.....', '..hhH....', '.hhhhh...', 'hhhhhhh..', 'hhhhfff..', 'hhhffef..', '.hhffff..', '.cccccc..', 'pccCccc..', 'pccCcccf.', '.cccccc..', '..b..b...'],
    side1: ['...H.....', '..hhH....', '.hhhhh...', 'hhhhhhh..', 'hhhhfff..', 'hhhffef..', '.hhffff..', '.cccccc..', 'pccCccc..', 'pccCcccf.', '.cccccc..', '.b....b..'],
  };
  // a beetle seen from above, facing right
  const bug = { s: '#26212d', S: '#3b344a', l: '#26212d', e: '#7ef0ff', k: '#9fd6f2', K: '#e8f8ff' };
  const plain = { s: '#22403a', S: '#3f7a5e', l: '#1c2a26', e: '#d8f0c0' };
  const beetle = ['.l...l...l.', '..l..l..l..', '..sssssss..', '.sSSSsSSss.', '.sSSSsSSsse', '.sSSSsSSss.', '..sssssss..', '..l..l..l..', '.l...l...l.'];
  const beetleFrost = ['..K..K.....', '.kKlkKl.K..', '..skskssk..', '.sSkSsSkss.', '.sSSSsSSsse', '.sSkSsSSss.', '..sssksss..', '..l..l..l..', '.l...l...l.'];
  // the peddler, side on, with a shell piled with wares
  const ped = { s: '#26212d', S: '#4a3f5e', l: '#26212d', e: '#ffe9a8', w: '#c98f4f', W: '#9a6e45', P: '#f3b8cf', G: '#b2ecd2', Y: '#ffd86b', B: '#b4d8f6', r: '#b0623a' };
  const peddler = ['......wwwww.....', '....wwBWwYww....', '...wPwwwwwGww...', '...wwwrBwwwww...', '....sssssssss...', '..ssSSSSSSSssse.', '.ssSSSSSSSSsss..', '..l.l.l..l.l.l..', '.l..l.l..l..l.l.'];
  const C = {};
  const make = (name, rows, cols, line) => { C[name] = { rows, cols, line }; };
  Object.keys(R).forEach(k => make('forager_' + k, R[k], forager, '#1b1420'));
  make('beetle', beetle, plain, '#0f1714');
  make('beetle_frost', beetleFrost, bug, '#0d0b14');
  make('peddler', peddler, ped, '#140e10');
  // the beetle face to face, for first person (version 2): from the front
  // its eyes show, from behind only its shell's seam, from the side its
  // legs (drawn facing right; flipped for the left)
  const bFront = ['..l.....l..', '...sssss...', '.sSSSSSSSs.', 'sSSSSSSSSSs', 'sSeSSSSSeSs', '.sSSSSSSSs.', 'l.sssssss.l', '.l.l...l.l.'];
  const bBack = ['...sssss...', '.sSSSsSSSs.', 'sSSSSsSSSSs', 'sSSSSsSSSSs', 'sSSSSsSSSSs', '.sSSSsSSSs.', 'l.sssssss.l', '.l.l...l.l.'];
  const bSide = ['....sssss..', '..sSSSSSSs.', '.sSSSSSSSSe', 'sSSSSSSSSs.', '.sssssssss.', '.l.l.l.l...', 'l..l..l....'];
  const frosted = rows => rows.map((r, y) => [...r].map((c, x) => c === 'S' && (x * 7 + y * 3) % 5 === 0 ? 'k' : c === 's' && (x + y) % 6 === 0 ? 'K' : c).join(''));
  [['front', bFront], ['back', bBack], ['side', bSide]].forEach(([k, rows]) => { make('beetle_' + k, rows, plain, '#0f1714'); make('beetle_frost_' + k, frosted(rows), bug, '#0d0b14'); });
  // the frost moth, side on facing right, wings up and wings down; and the
  // thread spider, round and fuzzy on purpose (some people can't look at a
  // real one), its eyes shut while it holds still. Each has its thawed self.
  const mothCol = { w: '#7f97b8', W: '#dbe8f6', k: '#9fd6f2', s: '#a99bb8', S: '#e6dcee', e: '#7ef0ff', a: '#cfc4d8' }, mothPlain = { w: '#a07a4c', W: '#ecd6ac', k: '#f2b873', s: '#7a5a3c', S: '#c9a878', e: '#1b1420', a: '#c9a878' };
  // wings big and up behind the back, or swept down over it, and feathery
  // feelers (the first one, wings small and level, read as a little dog)
  const mothA = ['.www.........', 'wWWWww...a.a.', 'wWkkWWw..aa..', 'wWkkWWWw.a...', '.wWWWWWWwss..', '..wWWWWWsSSs.', '...wWWWsSSSe.', '..sSsSSSSSs..', '..sSSSSss....', '...sss.......'], mothB = ['.............', '.........a.a.', '.........aa..', '.........a...', '...ssssssss..', '..sSSSSSsSSs.', '.wwWWWWWsSSe.', 'wWWWkkWWWss..', 'wWWkkWWWw....', '.wwwwwww.....'];
  [['a', mothA], ['b', mothB]].forEach(([k, rows]) => { make('moth_frost_' + k, rows, mothCol, '#1a1826'); make('moth_' + k, rows, mothPlain, '#2a1a10'); });
  const spCol = { s: '#3a3560', S: '#5b5590', f: '#8a84c0', k: '#d4f0ff', e: '#7ef0ff', E: '#e9fdff', x: '#14121f', l: '#3a3560' }, spPlain = { s: '#8a4f68', S: '#c98aa2', f: '#e6b6c6', k: '#f6dbe4', e: '#2a1420', E: '#ffffff', x: '#2a1420', l: '#8a4f68' };
  const spider = ['....f.f.f....', '...sSSkSSs...', '.fsSSSSSSSsf.', '.sSSkSSSSSSs.', 'fSSEeSSSEeSSf', '.SSeeSSSeeSS.', 'fsSSSSSSSSSsf', '.sSSSSxSSkSs.', '..sSSSSSSSs..', '.l.sssssss.l.', 'l..l.l.l.l..l'], shut = spider.map((r, y) => y === 4 ? 'fSSSSSSSSSSSf' : y === 5 ? '.SSxxSSSxxSS.' : r);
  make('spider_frost', spider, spCol, '#14121f'); make('spider_frost_shut', shut, spCol, '#14121f'); make('spider', spider, spPlain, '#2a1420');
  // Sorrel, in the pages' pictures only: your shape in other colours
  const sorrel = { h: '#c9803a', H: '#8f5222', f: '#c98f6a', e: '#1b1420', c: '#5f7d6a', C: '#456052', p: '#e8c98a', b: '#3a1e10' };
  ['side0', 'side1', 'down0', 'up0'].forEach(k => make('sorrel_' + k, R[k], sorrel, '#2a1a10'));
  return C;
})();

// spr(name, { flip }) returns a kept canvas.
function spr(name, o = {}) {
  const a = ART[name];
  if (a) return RDG.sprite(a.rows, a.cols, { flip: !!o.flip, line: a.line });
  return PIX[name] ? PIX[name](o) : null;
}

// ---------- Painted things (pixel by pixel, kept by RDG.tile) ----------
function line(set, x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) { set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
// a crystal of three shards, h pixels tall; the rarity's sparkles are drawn
// over it while it twinkles (drawSparks)
// A frosted stone for the levels of plants and rocks along the tangle's
// walls and the road's edges (2b build 2): a rounded lump, light from the
// top right like the sun, darker underneath, rime on its top.
function rockArt(w, h, v = 0) {
  return RDG.tile(`rock:${w}:${h}:${v}`, w, h, (set, fill, rnd) => {
    const cx = w / 2, cy = h * .62, rx = w / 2 - .5, ry = h * .62;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = dx * dx + dy * dy;
      if (d > 1 - rnd() * .12) continue;
      const lit = dx - dy * 1.3;   // up and to the right is lit
      set(x, y, d > .8 ? '#3a3e45' : lit > .6 ? '#8d939b' : lit > -.2 ? '#6b7078' : lit > -.9 ? '#575c64' : '#43474e');
    }
    for (let i = 0; i < Math.max(2, w / 3); i++) { const x = Math.floor(rnd() * w), y = Math.floor(h * .15 + rnd() * h * .2); set(x, y, i % 2 ? '#d6e8f2' : '#a9c2d2'); }
  });
}
function crystalArt(color, h = 9) {
  return RDG.tile(`cr:${color}:${h}`, 11, h + 2, (set) => {
    const shards = [[2, .75, 0], [5, 1, 1], [8, .7, 2]];
    shards.forEach(([cx, k, i]) => {
      const c = color === 'rainbow' ? PAL.crystal.rainbow[i] : PAL.crystal[color];
      const top = Math.round(h * (1 - k)) + 1, base = h + 1, w = 2;
      for (let y = top; y <= base; y++) {
        const f = (y - top) / Math.max(1, base - top), half = Math.max(0, Math.round(w * f));
        for (let x = -half; x <= half; x++) set(cx + x, y, x < 0 ? c[0] : x === 0 ? c[1] : c[2]);
      }
      set(cx, top - 1, c[0]);
    });
    for (let x = 1; x < 10; x++) set(x, h + 1, '#2a3540');
  });
}
const PIX = {
  dew: () => RDG.tile('dew', 7, 6, set => {
    const c = ['#46607e', '#7fb3cf', '#bfe3f2'];
    [[2, 0], [3, 0], [4, 0], [1, 1], [5, 1], [0, 2], [6, 2], [0, 3], [6, 3], [1, 4], [5, 4], [2, 5], [3, 5], [4, 5]].forEach(([x, y]) => set(x, y, c[0]));
    for (let y = 1; y < 5; y++) for (let x = 1; x < 6; x++) if (!((y === 1 || y === 4) && (x === 1 || x === 5))) set(x, y, c[1]);
    set(2, 1, '#ffffff'); set(2, 2, c[2]);
  }),
  res_moss_fiber: () => RDG.tile('res_moss', 10, 8, set => {
    const g = PAL.moss;
    for (let i = 0; i < 4; i++) line(set, 1 + i * 2, 7, 3 + i * 2, 1, i % 2 ? g[3] : g[4]);
    line(set, 0, 6, 9, 5, g[2]); set(8, 1, PAL.frost); set(3, 0, PAL.frost);
  }),
  res_lichen_thread: () => RDG.tile('res_lichen', 10, 9, set => {
    line(set, 5, 8, 5, 3, PAL.lichen); line(set, 5, 5, 2, 2, PAL.lichen); line(set, 5, 4, 8, 1, PAL.lichen);
    line(set, 2, 2, 1, 0, PAL.lichen); line(set, 8, 1, 9, 0, PAL.lichen); set(1, 0, '#ffffff'); set(9, 0, '#ffffff'); set(5, 3, '#ffffff');
    line(set, 3, 8, 7, 8, '#7f9a78');
  }),
  res_bark_chip: () => RDG.tile('res_bark', 10, 7, set => {
    // pale fresh wood with a dark bark edge: the first chip was bark brown
    // all over and vanished on the nook's brown floor (Randi, 8 Dec)
    const b = PAL.bark;
    for (let y = 1; y < 6; y++) for (let x = 1 + (y % 2); x < 9 - (y === 5 ? 2 : 0); x++) set(x, y, '#d9a868');
    line(set, 2, 2, 7, 2, '#f2d39c'); line(set, 2, 4, 6, 4, '#b98450');
    line(set, 1, 1, 8, 1, b[1]); for (let y = 1; y < 6; y++) { set(1 + (y % 2), y, b[1]); set(8 - (y === 5 ? 2 : 0), y, b[1]); } line(set, 2, 5, 6, 5, b[1]);
  }),
  res_dew: () => PIX.dew(),
  pick: () => RDG.tile('pick', 12, 12, set => {
    line(set, 2, 11, 8, 4, '#77583f'); line(set, 3, 11, 9, 4, '#5b4535');
    line(set, 5, 2, 11, 7, '#cfe3ee'); line(set, 6, 2, 11, 6, '#f4fbff'); set(4, 1, '#9fbccc'); set(11, 8, '#9fbccc');
  }),
  bed: () => RDG.tile('bed', 32, 22, (set, fill) => {
    fill(1, 6, 30, 14, PAL.cup[0]); fill(2, 5, 28, 13, PAL.cup[1]);
    fill(4, 7, 24, 9, '#7f9e2e'); for (let i = 0; i < 24; i += 3) line(set, 4 + i, 7, 6 + i, 15, '#a7c43e');
    fill(5, 8, 8, 5, '#f2d6b8'); fill(6, 8, 6, 2, '#ffffff');
    line(set, 2, 5, 29, 5, PAL.cup[2]); line(set, 1, 20, 30, 20, PAL.bark[0]);
    fill(15, 9, 12, 6, '#7a5a8c'); line(set, 15, 9, 26, 9, '#9a7aac');
  }),
  stash: () => RDG.tile('stash', 18, 18, (set, fill) => {
    fill(2, 6, 14, 11, PAL.cup[0]); fill(3, 5, 12, 11, PAL.cup[1]);
    for (let y = 7; y < 16; y += 3) line(set, 3, y, 14, y, PAL.cup[0]);
    fill(2, 2, 14, 4, '#3f5a1d'); line(set, 2, 2, 15, 2, '#7f9e2e'); set(5, 1, PAL.frost); set(11, 1, PAL.frost);
    fill(8, 7, 2, 3, '#ffd86b');
  }),
  bench: () => RDG.tile('bench', 30, 20, (set, fill) => {
    fill(1, 6, 28, 5, PAL.bark[4]); line(set, 1, 6, 28, 6, PAL.bark[4]); line(set, 1, 10, 28, 10, PAL.bark[1]);
    fill(3, 11, 3, 8, PAL.bark[2]); fill(24, 11, 3, 8, PAL.bark[2]);
    // a crystal, a lichen coil and a hammer on top
    line(set, 8, 5, 8, 2, '#cfe3ee'); line(set, 9, 5, 10, 3, '#9fbccc'); set(7, 4, '#f4fbff');
    line(set, 14, 5, 19, 5, PAL.lichen); line(set, 15, 4, 18, 4, PAL.lichen);
    line(set, 22, 5, 26, 2, '#77583f'); fill(24, 1, 4, 2, '#9fbccc');
  }),
  icewall: o => RDG.tile('ice' + (o.crack || 0), 32, 36, (set, fill) => {
    const c = PAL.crystal.clear;
    for (let x = 0; x < 32; x++) { const top = 6 + Math.round(Math.abs(Math.sin(x * .9)) * 6); for (let y = top; y < 36; y++) set(x, y, (x + y) % 9 === 0 ? c[0] : x % 7 < 3 ? c[1] : c[2]); }
    for (let i = 0; i < 6; i++) line(set, 3 + i * 5, 30, 6 + i * 5, 10, c[0]);
    const k = o.crack || 0;
    if (k > 0) line(set, 16, 8, 12, 34, '#46607e');
    if (k > 1) { line(set, 16, 16, 24, 30, '#46607e'); line(set, 12, 22, 5, 30, '#46607e'); }
  }),
  bridge: () => RDG.tile('bridge', 48, 20, (set, fill) => {
    // the near half of an old carved bridge, its far half fallen into the canyon
    fill(0, 8, 26, 5, '#77583f'); line(set, 0, 8, 25, 8, '#9a6e45'); line(set, 0, 12, 25, 12, '#3a2a20');
    for (let x = 2; x < 24; x += 4) { set(x, 10, '#c08350'); set(x + 1, 9, '#c08350'); set(x + 1, 11, '#c08350'); }   // the carvings
    line(set, 26, 8, 31, 14, '#5b4535'); line(set, 26, 12, 30, 18, '#3a2a20');
    fill(36, 14, 12, 4, '#5b4535'); line(set, 36, 14, 47, 12, '#77583f');
  }),
  // one of Sorrel's pages, lying about: a scrap of pale bark with ink on it
  page: () => RDG.tile('page', 10, 11, (set, fill) => {
    fill(1, 1, 8, 9, '#f0e2bd'); fill(1, 9, 8, 1, '#c9b283'); line(set, 0, 2, 0, 8, '#c9b283'); line(set, 9, 1, 9, 8, '#8a744c'); line(set, 1, 10, 8, 10, '#8a744c'); line(set, 1, 0, 7, 0, '#fff6dc');
    [3, 5, 7].forEach((y, i) => line(set, 3, y, 7 - i % 2, y, '#5a4433'));
  }),
  // your footprints in the frost (2b build 1): two little pressed-in marks,
  // drawn toes up, laid flat on the floor and turned the way you walked
  print: () => RDG.tile('print', 6, 8, (set, fill) => {
    fill(0, 2, 2, 4, '#5a6f86'); set(0, 1, '#7d93a8'); set(1, 1, '#7d93a8');
    fill(4, 4, 2, 4, '#5a6f86'); set(4, 3, '#7d93a8'); set(5, 3, '#7d93a8');
  }),
  // The marks in the tangle and the runes on the road (2b build 2): one
  // glyph per pair, a rune on the road and its twin mark in the tangle drawn
  // alike, so a rune points to its mark. Glyph 0 is the first mark's, under
  // the root behind the ice wall (build 1), which has no rune. A mark is pale
  // lichen in the bark; a rune is the same glyph cut into grey stone. The
  // glyphs are ours.
  mark: (g = 0) => RDG.tile('mark:' + g, 12, 12, (set, fill) => { fill(0, 0, 12, 12, PAL.bark[2]); glyph(set, g, '#cfe8c8', '#8fb08a'); }),
  rune: (g = 0) => RDG.tile('rune:' + g, 12, 12, (set, fill) => { fill(0, 0, 12, 12, '#59606a'); fill(0, 0, 12, 1, '#727a85'); glyph(set, g, '#d8efe2', '#9fb8a8'); }),
};
function glyph(set, g, c, d) {
  if (g === 0) {   // a cross with a ring of dots
    for (let i = 2; i < 10; i++) { set(6, i, c); set(i, 6, i % 2 ? d : c); }
    [[3, 3], [8, 3], [3, 8], [8, 8], [2, 2], [9, 2], [2, 9], [9, 9]].forEach(([x, y], k) => set(x, y, k < 4 ? c : d));
    set(6, 1, d); set(6, 10, d); set(1, 6, d); set(10, 6, d);
  } else if (g === 1) {   // a ring with a line down through it
    [[4, 2], [5, 2], [6, 2], [7, 2], [3, 3], [8, 3], [2, 4], [9, 4], [2, 5], [9, 5], [2, 6], [9, 6], [2, 7], [9, 7], [3, 8], [8, 8], [4, 9], [5, 9], [6, 9], [7, 9]].forEach(([x, y]) => set(x, y, c));
    for (let y = 1; y < 11; y++) { set(5, y, d); set(6, y, c); }
  } else {   // a fork: a stem and two branches, three dots over it
    for (let y = 5; y < 11; y++) set(6, y, c);
    for (let k = 0; k < 4; k++) { set(5 - k, 5 - k, c); set(7 + k, 5 - k, c); }
    [[3, 1], [6, 1], [9, 1]].forEach(([x, y]) => set(x, y, d));
  }
}
// ---------- Sorrel's pages: the pictures ----------
// Drawn with the game's own sprites on pale bark, 112 x 56. state is what
// became of the friend (FW.pageState): whole adds the second picture, of the
// two of them, beside the first; torn is the same page with that side ripped
// away. Page 2 is the only one with a friend in build 2.
const PAGE_ART = (() => {
  const ink = '#5a4433', put = (g, n, x, y, o) => g.drawImage(spr(n, o), x, y);
  const ground = (g, x, y, w) => { g.fillStyle = '#b99f6c'; g.fillRect(x, y, w, 2); g.fillStyle = '#8fa05a'; for (let i = 0; i < w; i += 5) g.fillRect(x + i, y - 1, 2, 1); };
  return {
    p1(g) { ground(g, 12, 46, 88); g.drawImage(PIX.bed(), 22, 24); put(g, 'sorrel_down0', 58, 34); g.fillStyle = '#e8954a'; g.fillRect(84, 38, 6, 5); g.fillStyle = '#ffd86b'; g.fillRect(86, 35, 2, 6); g.fillStyle = '#7f9e2e'; g.fillRect(82, 43, 10, 3); },
    p2(g, state) {
      const two = state === 'whole';
      ground(g, 6, 46, two ? 48 : 70); put(g, 'sorrel_side0', 10, 34); put(g, 'beetle_side', 28, 37); g.fillStyle = '#c98f4f'; g.fillRect(31, 31, 7, 6); g.fillStyle = ink; g.fillRect(31, 33, 7, 1);
      if (two) { g.fillStyle = '#f7dfa8'; g.fillRect(60, 6, 46, 42); g.fillStyle = '#ffd86b'; g.beginPath(); g.arc(92, 20, 7, 0, 7); g.fill(); ground(g, 60, 44, 46); put(g, 'sorrel_side0', 66, 32); put(g, 'beetle_side', 78, 35); g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(59.5, 5.5, 47, 43); }
    },
    p3(g) { ground(g, 16, 46, 80); put(g, 'beetle_frost_back', 50, 37); put(g, 'sorrel_side0', 34, 34); g.strokeStyle = '#5a9fc4'; g.lineWidth = 2; g.beginPath(); g.arc(57, 28, 6, -1.57, 3); g.stroke(); g.fillStyle = '#7ea6c9'; [[66, 33], [70, 38], [48, 32], [68, 28]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); },
    p4(g) { g.fillStyle = '#6a5240'; g.fillRect(12, 10, 88, 16); g.fillStyle = '#8fa05a'; g.fillRect(12, 9, 88, 2); g.fillStyle = '#2a1d15'; g.beginPath(); g.ellipse(62, 40, 34, 13, 0, 0, 7); g.fill(); g.fillStyle = '#c08350'; [[34, 26, 14], [48, 26, 8], [80, 26, 12]].forEach(([x, y, h]) => g.fillRect(x, y, 2, h)); g.fillStyle = 'rgba(255,216,107,.45)'; g.beginPath(); g.arc(46, 42, 8, 0, 7); g.fill(); put(g, 'sorrel_side0', 40, 38); },
  };
})();
function pagePic(id, state) {
  const w = 112, h = 56, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = FW.rng(FW.hash(id));
  // no ground of its own: the journal's paper shows through
  for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? '#e4d2a6' : '#f8ecce'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2 + Math.floor(r() * 5), 1); }
  PAGE_ART[id](g, state);
  // torn: the cover's leather shows past the rip
  if (state === 'torn') { let x = 72; for (let y = 0; y < h; y++) { x = Math.max(66, Math.min(80, x + Math.floor(r() * 5) - 2)); g.fillStyle = '#5b3a24'; g.fillRect(x, y, w, 1); g.fillStyle = '#c9b283'; g.fillRect(x - 1, y, 1, 1); } }
  const k = 4, o = document.createElement('canvas'); o.width = w * k; o.height = h * k; const q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, w * k, h * k); return o.toDataURL();
}
// The journal's cover: leather with the tangle's marks pressed into it as
// hints (Randi, 22 Dec: "have runes pressed into the leather cover as
// hints"). Each sits where its mark is in the tangle, with a notch at the top
// edge for each way in from the road; a line over it means look up, a line
// under it look down; and it's gold once you've spotted the mark. Nothing on
// screen says so: working that out is the point.
function coverPic(spotted) {
  const w = 96, h = 112, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), r = FW.rng(41), T = FW_WORLD.AREAS.tangle, dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  g.fillStyle = '#6b452b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) dot(Math.floor(r() * w), Math.floor(r() * h), r() < .5 ? '#5f3c25' : '#775033');
  g.fillStyle = '#4a2d1a'; g.fillRect(0, 0, 9, h); g.fillStyle = '#8a5f3e'; g.fillRect(9, 0, 1, h);   // the spine
  for (let x = 14; x < w - 5; x += 4) { g.fillStyle = '#d8b884'; g.fillRect(x, 5, 2, 1); g.fillRect(x, h - 6, 2, 1); }   // stitches
  for (let y = 7; y < h - 6; y += 4) { g.fillRect(13, y, 1, 2); g.fillRect(w - 5, y, 1, 2); }
  const X = tx => Math.round(18 + tx / T.w * (w - 28)), Y = ty => Math.round(16 + ty / T.h * (h - 26));
  // pressed in: dark, with the light catching the lower right edge
  const press = (x0, y0, draw, col) => { draw((x, y) => dot(x0 + x + 1, y0 + y + 1, '#94694a')); draw((x, y) => dot(x0 + x, y0 + y, col)); };
  T.exits.forEach(e => press(X(e.x + .5), 9, set => { for (let y = 0; y < 5; y++) set(0, y); set(-2, 3); set(2, 3); }, '#33200f'));
  T.marks.forEach(m => {
    const on = !!(spotted && spotted[m.id]), a = on ? '#ffd86b' : '#33200f', x = X(m.x + .5) - 6, y = Y(m.y + .5) - 6;
    press(x, y, set => glyph((gx, gy) => set(gx, gy), m.glyph, a, a), a);
    press(x, m.on === 'roof' ? y - 2 : y + 13, set => { for (let i = 1; i < 11; i++) set(i, 0); }, a);
  });
  const k = 4, o = document.createElement('canvas'); o.width = w * k; o.height = h * k; const q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, w * k, h * k); return o.toDataURL();
}
function crystalSprite(id) { const it = FW_WORLD.ITEMS[id]; return crystalArt(it.color); }
// a picture for a card or the quick bar
function itemPic(id) {
  const it = FW_WORLD.ITEMS[id];
  if (it && it.kind === 'crystal') return crystalArt(it.color, 11);
  if (id === 'frost_pick') return PIX.pick();
  if (id === 'dew_tea') return RDG.tile('tea', 10, 10, (set, fill) => { fill(1, 3, 7, 6, '#9a6e45'); fill(2, 4, 5, 3, '#b2ecd2'); line(set, 8, 4, 9, 6, '#9a6e45'); set(3, 1, '#ffffff'); set(5, 0, '#ffffff'); });
  if (id === 'seed_cake') return RDG.tile('cake', 10, 8, (set, fill) => { fill(1, 2, 8, 5, '#c08350'); line(set, 1, 2, 8, 2, '#f6e2c8'); [[2, 4], [5, 3], [7, 5], [4, 5]].forEach(([x, y]) => set(x, y, '#5e341b')); });
  if (id === 'pouch') return RDG.tile('pouch', 10, 10, (set, fill) => { fill(1, 3, 8, 6, '#c98f4f'); line(set, 2, 2, 7, 2, '#7f9e2e'); line(set, 1, 8, 8, 8, '#9a6e45'); set(4, 5, '#ffd86b'); });
  const p = PIX['res_' + id]; return p ? p() : PIX.dew();
}
function picURL(id) { const c = itemPic(id), k = 4, o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL(); }

// ---------- Ground tiles ----------
// tile(letter, variant, mask): 16 x 16, 'frost' or 'lit'. mask says which
// sides touch the same kind (1 up, 2 right, 4 down, 8 left), so moss and
// lichen cushions round off where they meet bark.
function groundTile(ch, v, mask = 15, vr = 0) {
  return RDG.tile(`g:${ch}:${v}:${mask}:${vr}`, T, T, (set, fill, rnd) => {
    const frost = v === 'frost';
    const barkFill = () => {
      // bark grain runs along the log: long wavy lines, a few light flecks,
      // and a little rime in the shade
      fill(0, 0, T, T, PAL.bark[2]);
      for (let k = 0; k < 2; k++) { let y = 2 + Math.floor(rnd() * 12); for (let x = 0; x < 16; x++) { set(x, y, PAL.bark[1]); if (rnd() < .18) y += rnd() < .5 ? -1 : 1; } }
      for (let i = 0; i < 4; i++) { const x = Math.floor(rnd() * 14), y = Math.floor(rnd() * 16); set(x, y, PAL.bark[3]); set(x + 1, y, PAL.bark[3]); }
      if (rnd() < .5) { const x = Math.floor(rnd() * 13), y = Math.floor(rnd() * 15); set(x, y, PAL.bark[4]); set(x + 1, y, PAL.bark[4]); set(x + 2, y, PAL.bark[3]); }
      if (frost) for (let i = 0; i < 3; i++) set(Math.floor(rnd() * 16), Math.floor(rnd() * 16), i ? '#8fa6b4' : '#cfe3ee');
    };
    const round = (x, y) => {   // outside the cushion's rounded corners?
      const L = !(mask & 8), Rr = !(mask & 2), U = !(mask & 1), D = !(mask & 4);
      const cx = x < 6 && L ? 6 - x : x > 9 && Rr ? x - 9 : 0, cy = y < 6 && U ? 6 - y : y > 9 && D ? y - 9 : 0;
      return cx * cx + cy * cy > 36 || (L && x < 1) || (Rr && x > 14) || (U && y < 1) || (D && y > 14);
    };
    if (ch === 'b' || ch === 'c') {
      barkFill();
      if (ch === 'c') {   // a cup fungus
        for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) { const dx = (x - 7.5) / 5, dy = (y - 8.5) / 4; const d = dx * dx + dy * dy; if (d < 1) set(x, y, d < .45 ? PAL.cup[0] : PAL.cup[1]); }
        line(set, 4, 6, 9, 5, PAL.cup[2]); if (frost) { set(5, 6, PAL.frost); set(10, 6, PAL.frost); }
      }
    } else if (ch === 'd') {
      fill(0, 0, T, T, PAL.dirt[1]);
      for (let i = 0; i < 10; i++) { const x = Math.floor(rnd() * 15), y = Math.floor(rnd() * 16); set(x, y, i % 3 ? PAL.dirt[0] : PAL.dirt[2]); if (i % 4 === 0) set(x + 1, y, PAL.dirt[3]); }
      if (frost) for (let i = 0; i < 5; i++) set(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#cfe3ee');
    } else if (ch === 'm' || ch === 'l' || ch === 'j') {
      barkFill();
      const base = ch === 'm' ? [PAL.moss[0], PAL.moss[1]] : [PAL.jelly[0], PAL.jelly[1]];
      // lichen grows straight on the bark, so it has no cushion under it
      if (ch !== 'l') for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (!round(x, y)) set(x, y, (x * 3 + y * 5 + (rnd() < .2 ? 1 : 0)) % 7 < 3 ? base[0] : base[1]);
      if (ch === 'm') {   // moss: little star sprigs, frosted at the tips in the shade
        for (let i = 0; i < 7; i++) {
          const x = 2 + Math.floor(rnd() * 12), y = 2 + Math.floor(rnd() * 12); if (round(x, y)) continue;
          const c = frost ? (i % 3 ? PAL.moss[3] : PAL.moss[2]) : (i % 2 ? PAL.moss[4] : PAL.moss[5]);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => set(x + a, y + b, c));
          set(x, y, PAL.moss[2]);
          if (frost) { set(x + 2, y, PAL.frost); set(x, y - 2, '#ffffff'); }
        }
      } else if (ch === 'l') {   // lichen: pale branching coral, with a shadow under each branch
        for (let i = 0; i < 4; i++) {
          let x = 2 + Math.floor(rnd() * 12), y = 14;
          const pts = [];
          for (let k = 0; k < 9; k++) { pts.push([x, y]); y--; x += rnd() < .5 ? -1 : 1; x = Math.max(1, Math.min(14, x)); }
          pts.forEach(([a, b]) => set(a + 1, b + 1, '#2f3a2c'));
          pts.forEach(([a, b], k) => { set(a, b, PAL.lichen); if (k === 3 || k === 6) { set(a + 1, b - 1, PAL.lichen); set(a + 2, b - 2, '#ffffff'); } });
          set(x, y, '#ffffff');
        }
      } else {   // jelly fungus: brown folds with a shine
        for (let i = 0; i < 3; i++) line(set, 3, 5 + i * 3, 12, 4 + i * 3, PAL.jelly[0]);
        set(5, 4, PAL.jelly[2]); set(6, 4, PAL.jelly[2]); set(5, 3, PAL.jelly[3]);
        if (frost) { set(11, 3, PAL.frost); set(3, 11, PAL.frost); }
      }
    } else if (ch === 'x') {
      fill(0, 0, T, T, PAL.canyon[1]);
      for (let i = 0; i < 5; i++) set(Math.floor(rnd() * 16), Math.floor(rnd() * 16), PAL.canyon[2]);
      if (!(mask & 1)) { line(set, 0, 0, 15, 0, PAL.bark[1]); for (let x = 0; x < 16; x += 2) set(x, 1, frost ? '#e8f2f4' : PAL.bark[3]); }
    }
  });
}

// ---------- First-person layers ----------
// layer(kind, h, lit, v): a canvas about h pixels tall, kept by size, so the
// same frond at the same depth costs nothing the next frame. Sizes go in
// steps of 2 pixels (and 6 beyond 60), which is the depth's "4 sizes" taken
// further so things don't pop as you walk.
function layer(kind, h, lit, v = 0) {
  h = h < 60 ? Math.max(4, Math.round(h / 2) * 2) : Math.round(h / 6) * 6;
  const w = kind === 'mound' ? Math.round(h * 2.4) : kind === 'stalk' ? Math.max(5, Math.round(h * .35)) : kind === 'crystal' ? Math.round(h * 1.1) : Math.round(h * .9);
  return RDG.tile(`L:${kind}:${h}:${lit ? 1 : 0}:${v}`, w + 2, h + 2, (set, fill, rnd) => {
    const cx = Math.floor(w / 2) + 1, bot = h + 1, th = Math.max(1, Math.round(h / 40));
    const thick = (x0, y0, x1, y1, c) => { for (let k = 0; k < th; k++) line(set, x0 + k, y0, x1 + k, y1, c); };
    if (kind === 'frond') {   // a moss frond: a stem with whorls of sprigs, frost on the tips
      thick(cx, bot, cx + (v - 1) * 2, bot - h * .9, PAL.moss[1]);
      const n = Math.max(3, Math.round(h / 9));
      for (let i = 0; i < n; i++) {
        const y = bot - h * (.2 + .75 * i / n), x = cx + (v - 1) * 2 * (bot - y) / h, len = (w / 2) * (1 - i / n * .6);
        const c = lit ? (i % 2 ? PAL.moss[4] : PAL.moss[5]) : (i % 2 ? PAL.moss[2] : PAL.moss[3]);
        for (let s = -1; s <= 1; s += 2) {
          const ex = x + s * len, ey = y - len * .45;
          thick(x, y, ex, ey, c);
          if (!lit) { set(Math.round(ex), Math.round(ey) - 1, PAL.frost); if (h > 40) set(Math.round(ex) + s, Math.round(ey) - 1, '#ffffff'); }
        }
      }
      if (!lit) set(Math.round(cx + (v - 1) * 2 * .9), Math.round(bot - h * .9) - 1, '#ffffff');
    } else if (kind === 'lichen') {   // a lichen coral
      const br = (x, y, a, len, d) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        thick(x, y, x2, y2, d > 2 ? '#e8f2e4' : PAL.lichen);
        if (d > 3 || len < 3) { set(Math.round(x2), Math.round(y2), '#ffffff'); return; }
        br(x2, y2, a - .5 - rnd() * .3, len * .68, d + 1); br(x2, y2, a + .4 + rnd() * .3, len * .66, d + 1);
      };
      for (let i = 0; i < 3; i++) br(cx, bot, -1.57 + (i - 1) * .45, h * .34, 0);
    } else if (kind === 'stalk') {   // a moss spore stalk with its capsule
      thick(cx, bot, cx + (v - 1), bot - h * .82, '#b0623a');
      const cy = Math.round(bot - h * .86), r = Math.max(1, Math.round(h * .07));
      for (let y = -r * 2; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x / (r * r) + y * y / (4 * r * r) <= 1) set(cx + (v - 1) + x, cy + y, x < 0 ? '#c97b3a' : '#7a3a1c');
      if (!lit) set(cx + (v - 1) - r, cy - r * 2, PAL.frost);
    } else if (kind === 'cup') {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w / 2), dy = (y - h * .6) / (h * .4); const d = dx * dx + dy * dy; if (d < 1 && y > h * .2) set(x + 1, y + 1, d < .4 ? PAL.cup[0] : PAL.cup[1]); }
      line(set, 2, Math.round(h * .5), w - 1, Math.round(h * .45), PAL.cup[2]);
    } else if (kind === 'mound') {   // a low moss cushion at the trail's edge
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w / 2), dy = (y - h) / h; if (dx * dx + dy * dy < 1) set(x + 1, y + 1, (x + y * 3) % 5 < 2 ? PAL.moss[1] : PAL.moss[0]); }
      for (let i = 0; i < w / 3; i++) { const x = 1 + Math.floor(rnd() * w), y = 1 + Math.floor(h * (.2 + rnd() * .7)); const dx = (x - w / 2) / (w / 2); if (dx * dx + ((y - h) / h) ** 2 >= 1) continue; set(x, y, lit ? PAL.moss[4] : PAL.moss[3]); set(x + 1, y, lit ? PAL.moss[5] : PAL.moss[2]); if (!lit && i % 3 === 0) set(x, y - 1, PAL.frost); }
    } else if (kind === 'wall') {   // the bark rising where a path ends
      fill(0, 0, w + 2, h + 2, PAL.bark[1]);
      for (let i = 0; i < w / 3; i++) { const x = Math.floor(rnd() * w); line(set, x, 0, x + (rnd() < .5 ? -2 : 2), h, PAL.bark[0]); }
      for (let i = 0; i < w; i++) set(Math.floor(rnd() * w), Math.floor(rnd() * h), PAL.bark[3]);
    }
  });
}

// ---------- The tangle's walls, for first person (version 2) ----------
// Each wall tile is a 16 x 32 texture the ray caster samples column by
// column, so it's kept as raw pixels: m moss (fronds and frost tips), l
// lichen (pale coral), j jelly fungus (amber), k bark (grain), i the ice
// wall (cracks show as it's hit). 32 tall because the moss towers over you.
const WALLTEX = {};
// White corners round what A would act on: the mark that replaced the
// prompt line (Randi, 8 Dec: no words where a picture will do).
// Faint and short on purpose (Randi, 8 Dec: it "helped a bit but I don't
// want it to be that obvious"; she doesn't mind trying things to find out).
function markCorners(g, x0, y0, w, h) {
  const a = 2, x1 = x0 + w + 1, y1 = y0 + h + 1; x0 -= 2; y0 -= 2;
  g.fillStyle = 'rgba(244,251,255,.4)';
  [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, sx, sy]) => { g.fillRect(sx > 0 ? x : x - a + 1, y, a, 1); g.fillRect(x, sy > 0 ? y : y - a + 1, 1, a); });
}
function wallTex(ch, crack = 0) {
  const key = ch + crack;
  if (WALLTEX[key]) return WALLTEX[key];
  const w = 16, h = 32, d = new Uint8ClampedArray(w * h * 4), r = FW.rng(FW.hash('wall' + ch) + 5);
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4, v = typeof c === 'string' ? hex(c) : c; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = r();
    if (ch === 'm') set(x, y, (x + Math.floor(y / 3)) % 4 === 0 ? PAL.moss[2] : n < .3 ? PAL.moss[0] : PAL.moss[1]);
    else if (ch === 'l') set(x, y, n < .25 ? '#9fb39a' : (x * 3 + y) % 7 < 2 ? '#e8f2e4' : PAL.lichen);
    else if (ch === 'j') set(x, y, (y + Math.round(Math.sin(x / 2) * 2)) % 6 < 2 ? PAL.jelly[2] : n < .2 ? PAL.jelly[0] : PAL.jelly[1]);
    else if (ch === 'k') set(x, y, x % 5 === 0 || n < .08 ? PAL.bark[0] : n < .3 ? PAL.bark[2] : PAL.bark[1]);
    else if (ch === 'i') set(x, y, (x + y) % 9 === 0 ? '#f2fbff' : n < .3 ? '#9fd6f2' : '#bfe4f6');
  }
  if (ch === 'm') for (let i = 0; i < 18; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); set(x, y, PAL.moss[4]); set(x, y - 1, PAL.frost); }
  if (ch === 'l') for (let i = 0; i < 10; i++) set(Math.floor(r() * w), Math.floor(r() * h), '#ffffff');
  if (ch === 'i') for (let c = 0; c < crack; c++) { let x = 3 + c * 4, y = 4; while (y < h - 2) { set(x, y, '#ffffff'); set(x + 1, y, '#6fa8c8'); y++; if (r() < .4) x += r() < .5 ? -1 : 1; } }
  // frost along the top where the canopy meets it
  for (let x = 0; x < w; x++) { set(x, 0, PAL.frost); if (r() < .5) set(x, 1, '#cfe3ee'); }
  return (WALLTEX[key] = { w, h, d });
}
// Frosted strands hanging from the canopy over the trail.
function hangSprite(v) {
  return RDG.tile('hang' + v, 12, 40, set => {
    const r = FW.rng(v * 977 + 13);
    for (let s = 0; s < 4; s++) {
      let x = 1 + Math.floor(r() * 10); const l = 14 + Math.floor(r() * 24);
      for (let y = 0; y < l; y++) { set(x, y, y > l - 3 ? '#e8f4fa' : y % 5 === 0 ? '#6f8f3a' : '#4a6428'); if (y % 7 === 3) set(x + 1, y, '#cfe3ee'); if (r() < .15) x += r() < .5 ? -1 : 1; x = Math.max(0, Math.min(11, x)); }
    }
  });
}

// ---------- Light ----------
// FX.sunBands paints the sunrise over the 320 x 180 picture: warm steps
// where the light has reached, a warm edge, cool shade beyond. f is where a
// pixel sits on the sun's line (the same formula as FW.lit: 0 at the top
// right corner, 1 at the bottom left); p how far the light has come.
const FX = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sunBands(px, p, at) {
    const g = px.getContext('2d'), d = g.getImageData(0, 0, 320, 180), a = d.data;
    for (let y = 0; y < 180; y++) for (let x = 0; x < 320; x++) {
      const f = at(x, y);
      let k, r, gg, b;
      if (f < p) { k = Math.min(3, Math.ceil((p - f) / .067)) * .11; r = 255; gg = 190; b = 110; }
      else if (f < p + .048) { k = .1; r = 255; gg = 170; b = 100; }
      else { k = Math.min(3, Math.ceil((f - p - .048) / .126)) * .05; r = 70; gg = 95; b = 160; }
      const i = (y * 320 + x) * 4;
      a[i] += (r - a[i]) * k; a[i + 1] += (gg - a[i + 1]) * k; a[i + 2] += (b - a[i + 2]) * k;
    }
    g.putImageData(d, 0, 0);
  }
  // FX.screen: the picture onto the screen canvas, then glows, the sun's
  // bloom, motes and the lens. The lens blur is made on a small copy and
  // scaled up, so it costs little each frame (a full-size blur filter, as the
  // mockup drew it once, would be heavy on a phone sixty times a second).
  const small = document.createElement('canvas'), mask = document.createElement('canvas');
  const LENS = { gentle: { k: 5, lo: .22, hi: .78 }, strong: { k: 11, lo: .34, hi: .66 } };
  const motes = Array.from({ length: 24 }, (_, i) => ({ x: (i * 97) % 320, y: (i * 53) % 180, v: .1 + (i % 5) * .05, p: i }));
  function screen(px, out, o = {}) {
    const W = out.width, H = out.height, s = W / 320, g = out.getContext('2d'), L = LENS[o.lens || 'gentle'];
    // the soft copy for the top and bottom
    const sw = Math.round(320 / (L.k / 2.2)), sh = Math.round(180 / (L.k / 2.2));
    if (small.width !== sw) { small.width = sw; small.height = sh; }
    const sg = small.getContext('2d'); sg.imageSmoothingEnabled = true; sg.filter = 'blur(1px)';
    sg.clearRect(0, 0, sw, sh); sg.drawImage(px, 0, 0, sw, sh); sg.filter = 'none';
    g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, W, H);
    // the sharp middle band
    if (mask.width !== W || mask.height !== H) { mask.width = W; mask.height = H; }
    const mg = mask.getContext('2d');
    mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, W, H); mg.imageSmoothingEnabled = false; mg.drawImage(px, 0, 0, W, H);
    mg.globalCompositeOperation = 'destination-in';
    const gr = mg.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(L.lo, '#000'); gr.addColorStop(L.hi, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    mg.fillStyle = gr; mg.fillRect(0, 0, W, H);
    g.drawImage(mask, 0, 0);
    // glows over the pixels
    g.save(); g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, rgb, a) => { const rg = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s); rg.addColorStop(0, `rgba(${rgb},${a})`); rg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = rg; g.fillRect((x - r) * s, (y - r) * s, r * 2 * s, r * 2 * s); };
    (o.glows || []).forEach(q => glow(q.x, q.y, q.r, q.rgb, q.a));
    if (o.sunP != null) glow(310, 4, 40 + 60 * o.sunP, '255,200,120', .1 + .2 * o.sunP);
    g.restore();
    // motes drifting in the light
    if (o.motes && !reduce && o.at) {
      const tt = performance.now() / 1000;
      motes.forEach(m => {
        const x = Math.round((m.x - tt * m.v * 8 + 640) % 320), y = Math.round((m.y + Math.sin(tt * .7 + m.p) * 3 + tt * m.v * 3) % 180);
        if (o.at(x, y) >= o.sunP + .1) return;
        g.fillStyle = `rgba(255,232,175,${.4 + .3 * Math.sin(tt + m.p)})`; g.fillRect(x * s, y * s, s, s);
      });
    }
  }
  // twinkles over crystals: a little cross of light, by rarity
  function sparks(g, x, y, n, seed) {
    if (!n) return;
    const tt = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      if (!reduce && Math.sin(tt * 2.2 + seed + i * 2.1) <= .6) continue;
      const sx = x - 4 + ((seed * 7 + i * 5) % 9), sy = y - 2 - ((seed * 3 + i * 4) % 6);
      g.fillStyle = '#ffffff'; g.fillRect(sx, sy - 1, 1, 3); g.fillRect(sx - 1, sy, 3, 1);
    }
  }
  return { sunBands, screen, sparks, reduce };
})();
