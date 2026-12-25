// Armor Lab's part creator, the screen (round 2, 23 Dec). Randi, from the
// kid testers' first round: a creator for one part at a time; "let them drag
// or draw on it and shape the elements"; ready-made ones to start from, that
// they can then change; pick a piece and take it off or add to it; colours
// only for the piece being worked on; and far fewer words. The rules are
// forge.js's, the 3D creator3d.js's. game.js opens and closes it.
//
//   CREATOR.open('helmet'); CREATOR.close(); CREATOR.isOpen()
const CREATOR = (() => {
  const F = FORGE, $ = q => document.querySelector(q);
  // tools: what a finger on the part does. move: tap to pick, drag to turn
  const TOOLS = ['move', 'plate', 'line', 'cut', 'pull', 'push', 'smooth'];
  let on = false, pid = null, pc = null, c = null, sel = null, tool = 'move', both = true, tray = 'presets', wide = 22, past = [], next = [], dirty = false, host = null;
  const V = () => AL3D.creator, has = () => sel !== null && sel >= 0, part = () => has() ? c.parts[sel] : null;   // (null >= 0 is true)

  const tube = () => F.isTube(c.base), dirAt = p => F.dirOf(p.at[0], p.at[1], c.base);
  // how far up or down a piece can go
  const slab = () => F.isSlab(c.base), upTo = v => tube() && c.base.cap ? F.clamp(v, -199, 199) : tube() || slab() ? F.clamp(v, -100, 100) : F.clamp(v, c.neck <= -89 ? -89 : -56, 89);
  // a finger covers more of an arm than of a head
  const finger = () => wide * (tube() ? F.clamp(F.nom(c.base) / F.R0, c.base.cap ? .2 : .4, 1) : 1), show = () => [MAKE.far(pid, c), MAKE.lie(pid, c)], arms = () => !!MAKE[pid].weapon;

  // ---------- Undo ----------
  // keep() before a change. A drag or a slider keeps once, at its start.
  const shot = () => JSON.stringify({ c, pc: { mat: pc.mat, paint: pc.paint, wear: pc.wear, light: pc.light, beat: pc.beat } });
  function keep() { past.push(shot()); if (past.length > 50) past.shift(); next = []; dirty = true; }
  function put(s) { const o = JSON.parse(s), other = o.c.base.form !== c.base.form; c = o.c; Object.assign(pc, o.pc); sel = null; V().set(c, pc, host.power(), ...(other ? show() : [])); done(); }
  function undo(a = past, b = next) { if (!a.length) return; b.push(shot()); put(a.pop()); SFX.none(); }
  // after a change: the suit has it and it's saved, and the panel is right
  function done() {
    if (dirty) { pc.shape = 'custom'; pc.custom = c; c.rev = Date.now() % 1e9; host.save(); }
    render();
  }

  // ---------- Fingers on the part ----------
  let act = null;   // what the finger down is doing
  const reach = () => matchMedia('(pointer: coarse)').matches ? 30 : 16;
  const flip = (d, s) => s < 0 ? [-d[0], d[1], d[2]] : d;
  const hands = {
    down(x, y) {
      if (has() && F.isDrawn(part()) && (tool === 'move')) { const i = V().dotAt(x, y, reach()); if (i !== null) { keep(); act = { k: 'dot', i }; return true; } }
      const h = V().at(x, y);
      if (!h) return false;   // beside the part: turn it
      if (tool === 'move') {
        if (sel === null || sel < 0 || h.part !== sel) return false;
        // a hold on the picked piece drags it over the part
        const p = part(), s = p.both && Math.sign(h.dir[0]) !== Math.sign(dirAt(p)[0]) ? -1 : 1;
        act = { k: 'drag', s, from: flip(h.dir, s), at: dirAt(p), x, y, went: false }; return true;
      }
      if (['plate', 'line', 'cut'].includes(tool)) { act = { k: 'ink', list: [h] }; return true; }
      keep(); act = { k: 'clay' }; clay(h); return true;
    },
    move(x, y) {
      if (!act) return;
      if (act.k === 'ink') { const h = V().at(x, y); if (!h) return; const l = act.list[act.list.length - 1]; if (F.gap(l.dir, h.dir, c.base) < .02) return; act.list.push(h); V().draw(act.list, both); return; }
      if (act.k === 'clay') { const h = V().at(x, y); if (h) act.next = h; return; }
      const d = V().onShell(x, y); if (!d) return;
      const p = part(); if (!p) return;
      if (act.k === 'dot') {
        const f = F.frame(p, c.base), near = p.both && Math.sign(d[0]) !== Math.sign(f.c[0]) && Math.abs(d[0]) > .15 ? flip(d, -1) : d, q = F.toLocal(f, near);
        p.pts[act.i] = [q[0] / p.s[0], q[1] / p.s[1]];
        // a piece across the middle stays even on both sides
        if (both && !p.both && Math.abs(f.c[0]) < .02 && p.k === 'plate' && !p.turn) { const m = act.twin ??= twin(p, act.i); if (m >= 0 && m !== act.i) p.pts[m] = [-p.pts[act.i][0], p.pts[act.i][1]]; }
        V().part(sel); V().dots(); return;
      }
      if (act.k === 'drag') {
        if (!act.went) { if (Math.hypot(x - act.x, y - act.y) < 6) return; keep(); act.went = true; }
        // the piece keeps its place under the finger
        const e = flip(d, act.s), t = v => Math.atan2(v[0], v[2]) / F.DEG; let a, el;
        if (tube()) { a = t(act.at) + t(e) - t(act.from); el = F.aeOf([0, act.at[1] + e[1] - act.from[1], 1], c.base)[1]; a = ((a + 540) % 360) - 180; }
        else if (slab()) { [a, el] = F.aeOf([0, 1, 2].map(i => act.at[i] + e[i] - act.from[i]), c.base); a = F.clamp(a, -100, 100); }
        else [a, el] = F.aeOf(F.norm([0, 1, 2].map(i => act.at[i] + e[i] - act.from[i])));
        p.at = [Math.round(a * 10) / 10, Math.round(upTo(el) * 10) / 10];
        // a piece near the middle snaps to it
        if (both && !p.both && Math.abs(p.at[0]) < 5) p.at[0] = 0;
        V().part(sel); V().dots();
      }
    },
    up(x, y) {
      const a = act; act = null; V().ring(null); if (!a) return;
      if (a.k === 'ink') {
        V().draw(null);
        const lift = a.list.map(h => h.lift).sort((m, n) => m - n)[a.list.length >> 1];
        const p = c.parts.length < F.MAX_PARTS ? F.fromStroke(a.list.map(h => h.dir), { kind: tool, both, lift: lift < .002 ? 0 : lift, base: c.base }) : null;
        if (!p) { SFX.none(); if (a.list.length < 4) pick(a.list[0].part); return; }
        keep(); c.parts.push(p); sel = c.parts.length - 1; V().rebuild(); V().select(sel); SFX.build(); done(); return;
      }
      if (a.k === 'clay') { V().shell(); done(); return; }
      if (a.k === 'drag' && !a.went) { const h = V().at(x, y); pick(h ? h.part : null); return; }
      done();
    },
    cancel() { const a = act; act = null; V().draw(null); V().ring(null); if (a && (a.k === 'clay' || a.k === 'dot' || a.went)) undo(); },
  };
  // the point that mirrors point i on an even piece
  function twin(p, i) { const [x, y] = p.pts[i]; let best = -1, far = .08; p.pts.forEach((q, k) => { const d = Math.hypot(q[0] + x, q[1] - y); if (d < far) { far = d; best = k; } }); return best; }
  // push and pull go on while the finger is held, a little every frame
  function clay(h) { act.next = h; }
  let clayT = 0;
  function step(dt) {
    if (!on || act?.k !== 'clay' || !act.next) return;
    clayT += dt; if (clayT < .03) return;
    const h = act.next, k = Math.min(.06, clayT); clayT = 0;
    if (tool === 'smooth') F.smooth(c, h.dir, finger() * 1.2, both); else F.sculpt(c, h.dir, (tool === 'pull' ? .045 : -.045) * k * F.clamp(F.nom(c.base) / .14, .4, 1), finger(), both);
    V().shell(true); V().ring(h, finger());
  }

  // ---------- Picking and changing ----------
  function pick(i) {
    if (i === null || i === undefined) { if (sel === null) return; sel = null; } else sel = i === sel ? null : i;
    V().select(sel); if (sel !== null) SFX.pick(); render();
  }
  function change(fn, whole) { keep(); fn(part()); if (has() && !whole) { V().part(sel); V().dots(); } else V().rebuild(), V().select(sel); done(); }
  const drawnTools = () => ['plate', 'line', 'cut'].includes(tool);

  // the sliders for what's picked: [key, icon, low, high, get, set]
  const deg = v => Math.round(v), usual = () => c.base.u ? { w: c.base.u[0], h: c.base.u[1], d: c.base.u[2] } : MAKE[pid].base || { w: .14, h: .165, d: .158 };
  // a plane wing sticks out from the shell, but to whoever's making it that's
  // its width, so those two change places
  const SLIDES = {
    piece: [['wide', .3, 2.6, p => p.k === 'aero' ? p.t : p.s[0], (p, v) => { if (p.k === 'aero') p.t = v; else p.s[0] = v; }], ['tall', .3, 2.6, p => p.s[1], (p, v) => { p.s[1] = v; }], ['deep', 0, 1, p => F.isDrawn(p) ? Math.sqrt((p.t - .001) / .049) : ((p.k === 'aero' ? p.s[0] : p.t) - .3) / 2.2, (p, v) => { if (p.k === 'aero') { p.s[0] = .3 + v * 2.2; return; } p.t = F.isDrawn(p) ? .001 + v * v * .049 : .3 + v * 2.2; }], ['turn', -180, 180, p => p.turn, (p, v) => { p.turn = deg(v); }]],
    shell: [['wide', .65, 1.5, () => c.base.w / usual().w, (_, v) => { c.base.w = usual().w * v; }], ['tall', .7, 1.35, () => c.base.h / usual().h, (_, v) => { c.base.h = usual().h * v; }], ['deep', .65, 1.5, () => c.base.d / usual().d, (_, v) => { c.base.d = usual().d * v; }], ['boxy', 0, 1, () => (Math.min(c.base.p || 2, 9) - 2) / 7, (_, v) => { c.base.p = 2 + v * 7; if (!tube()) c.base.q = c.base.p; }]],
  };

  // ---------- The panel ----------
  const btn = (attr, icon, word, { cls = '', on: lit, off } = {}) => `<button class="tool ${cls}" type="button" ${attr} aria-label="${esc(word)}" title="${esc(word)}"${lit === undefined ? '' : ` aria-pressed="${!!lit}"`}${off ? ' disabled' : ''}>${icon}</button>`;
  // ---------- What it adds up to ----------
  // This part in numbers, and how that's changed since it was opened (Randi:
  // "how to make them better?"): a longer bar is more, and the arrow says
  // which way his last changes took it.
  let began = null;
  function numbers() {
    const w = F.weigh(c, pc, D.mat); if (!arms()) return { armor: w.armor, kg: w.kg };
    if (pid === 'dgun') return { ...AL.petTally(c), kg: w.kg };
    const s = F.tally(c, w.kg); if (s.shield) return { armor: s.shield, kg: w.kg }; const o = { power: s.power, rate: s.rate }; if (s.reach) o.reach = s.reach; if (s.kick > .5) o.kick = s.kick; o.kg = w.kg; return o;
  }
  const FULL = { power: 24, rate: 24, reach: 4, kick: 80, kg: 12 }, PICT = { armor: 'armor', kg: 'kg', power: 'power', rate: 'fast', reach: 'wide', kick: 'push' };
  function statRows() {
    const n = numbers(); began = began || n;
    return `<div class="pstats">${Object.entries(n).map(([k, v]) => { const full = k === 'armor' ? (arms() ? 20 : 45) : FULL[k], r = x => k === 'reach' || k === 'kg' || x < 10 ? x.toFixed(1) : String(Math.round(x)), d = +r(v) - +r(began[k] ?? v), word = t('stat.' + k), says = d ? t(d > 0 ? 'statMore' : 'statLess', { n: r(Math.abs(d)) }) : ''; return `<div class="bar2" title="${esc(word)}"><span class="bl">${ICON(PICT[k])}<span class="sr">${esc(word)}</span></span><span class="bt"><i data-w="${Math.round(Math.min(1, v / full) * 100)}"></i></span><span class="bv">${esc(t('statPer.' + k, { n: r(v) }))}${d ? ` <b class="${d > 0 ? 'up' : 'dn'}" aria-label="${esc(says)}" title="${esc(says)}">${d > 0 ? '▲' : '▼'}${r(Math.abs(d))}</b>` : ''}</span></div>`; }).join('')}</div>`;
  }
  const drawStats = () => { const el = $('#fPanel .pstats'); if (el) { el.outerHTML = statRows(); widths(); } }, widths = () => $('#fPanel').querySelectorAll('[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
  function render() {
    if (!on) return;
    $('#fTools').innerHTML = TOOLS.map(k => btn(`data-tool="${k}"`, ICON(k), t('forge.' + k), { on: k === tool })).join('');
    $('#fTop').innerHTML = btn('data-do="undo"', ICON('undo'), t('forge.undo'), { off: !past.length }) + btn('data-do="redo"', ICON('redo'), t('forge.redo'), { off: !next.length }) + btn('data-do="both"', ICON(both ? 'both' : 'one'), t('forge.both'), { on: both });
    // the other pieces of this part of the body (an arm's three)
    const p = part(); let h = (sel === null ? host.tabs() : '') + statRows();
    if (['pull', 'push', 'smooth'].includes(tool)) h += slide('brush', 8, 45, wide);
    if (sel === null) {
      // nothing picked: somewhere to start, and pieces to add
      h += `<div class="ftabs">${btn('data-tray="presets"', ICON('presets'), t('forge.presets'), { on: tray === 'presets' })}${btn('data-tray="add"', ICON('add'), t('forge.add'), { on: tray === 'add' })}</div>`;
      if (tray === 'presets') h += `<div class="shapes">${MAKE.ids(pid).map(k => tile(`data-preset="${k}"`, null, t((arms() ? 'arms.' : pid === 'helmet' || pid === 'dhelm' ? 'presets.' : 'sets.') + k), false, 'p:' + k)).join('')}${tile('data-do="none"', '', t('shapes.none'))}</div>`;
      else h += `<div class="shapes">${F.kitsFor(pid).map(k => tile(`data-kit="${k}"`, null, t('kit.' + k), c.parts.length >= F.MAX_PARTS || (F.KIT[k].gun && F.gunCount(c) >= F.MAX_GUNS), 'k:' + k)).join('')}</div>`;
    } else {
      h += SLIDES[sel < 0 ? 'shell' : 'piece'].map(([k, lo, hi, get]) => slide(k, lo, hi, get(p))).join('');
      if (p) h += `<div class="frowb">${p.k === 'plate' || p.k === 'line' ? btn('data-do="sharp"', ICON(p.sharp ? 'sharp' : 'round'), t(p.sharp ? 'forge.sharp' : 'forge.round'), { on: p.sharp }) : ''}${btn('data-do="pboth"', ICON(p.both ? 'both' : 'one'), t('forge.both'), { on: p.both })}${btn('data-do="copy"', ICON('copy'), t('forge.copy'), { off: c.parts.length >= F.MAX_PARTS })}${btn('data-do="bin"', ICON('bin'), t('forge.bin'), { cls: 'bin' })}</div>`;
      // its finish: what it's made of (metal, glass, glow, an opening), then
      // the metal or the light
      const f = p ? { ...pc, ...(p.fin || {}) } : pc, role = p ? p.role : 'm';
      // its light and how it glows: first for a part that is one, else last
      let glows = ''; if (role === 'l' || role === 'g' || F.KIT[p?.k]?.draw) glows = `<div class="sws">${D.LIGHTS.map(l => sw(`data-light="${l.id}"`, 'lightsw', l.c, l.id === f.light, t('lights.' + l.id))).join('')}</div>${role !== 'g' || F.KIT[p?.k]?.draw ? beatRow(f.beat, (D.LIGHTS.find(l => l.id === f.light) || D.LIGHTS[0]).c) : ''}`;
      const first = role === 'l' || F.KIT[p?.k]?.draw; if (first) h += glows;
      if (p) h += `<div class="sws">${[['m', 'metal', '#b9c0c8'], ['t', 'metal', '#5d636c'], ['g', 'glass', ''], ['l', 'lightsw', ''], ['d', 'hole', '#0b0c0f']].map(([r, cls, col]) => sw(`data-role="${r}"`, cls, col || (D.LIGHTS.find(l => l.id === f.light) || D.LIGHTS[0]).c, r === role, t('roles.' + r))).join('')}</div>`;
      if (role === 'm' || role === 't') h += `<div class="sws">${D.MATS.map(m => sw(`data-mat="${m.id}"`, 'metal', m.look.c, m.id === f.mat, t('mats.' + m.id))).join('')}</div>`;
      if (role === 'm') h += `<div class="sws">${D.PAINTS.map(m => sw(`data-paint="${m.id}"`, 'paint', m.c, m.id === f.paint, t('paints.' + m.id))).join('')}</div>`;
      if (role === 'm' || role === 't') h += `<div class="sws">${D.WEARS.map(w => sw(`data-wear="${w}"`, 'wear-' + w, '', w === f.wear, t('wears.' + w))).join('')}</div>`;
      if (!first) h += glows;
      if (!p) h += `<div class="frowb">${btn('data-do="all"', ICON('suit'), t('allPieces'))}</div>`;
    }
    const box = $('#fPanel'), was = document.activeElement, key = box.contains(was) && Object.entries(was.dataset)[0];
    box.innerHTML = h; widths(); box.querySelectorAll('[data-c]').forEach(b => b.style.setProperty('--c', b.dataset.c));
    // the button just pressed was drawn again: it keeps the focus
    if (key) box.querySelector(`[data-${key[0]}="${CSS.escape(key[1])}"]`)?.focus({ preventScroll: true });
    fill(); $('#cv').classList.toggle('drawing', drawnTools());
  }
  // Pictures are made one a frame, after the panel is up: eight chests at
  // once held a phone still for a second.
  let filling = 0;
  function fill() {
    const me = ++filling, next = () => { if (me !== filling || !on) return; const b = $('#fPanel [data-pic]'); if (!b) return; const [k, id] = b.dataset.pic.split(':'), src = k === 'p' ? host.pic(id) : host.kitPic(id); b.removeAttribute('data-pic'); b.innerHTML = src ? `<img src="${src}" alt="">` : ''; requestAnimationFrame(next); };
    requestAnimationFrame(next);
  }
  const tile = (attr, src, word, off, later) => `<button class="shape" type="button" ${later ? `data-pic="${later}" ` : ''}${attr} aria-label="${esc(word)}" title="${esc(word)}"${off ? ' disabled' : ''}>${later ? '' : src ? `<img src="${src}" alt="">` : '<b aria-hidden="true">✕</b>'}</button>`;
  const sw = (attr, cls, col, lit, word) => `<button class="sw ${cls}" type="button" ${attr} aria-pressed="${lit}" aria-label="${esc(word)}" title="${esc(word)}"${col ? ` data-c="${col}"` : ''}></button>`;
  const slide = (k, lo, hi, v) => `<label class="slide" title="${esc(t('forge.' + k))}">${ICON(k)}<input type="range" data-slide="${k}" min="${lo}" max="${hi}" step="${(hi - lo) / 100}" value="${v}" aria-label="${esc(t('forge.' + k))}"></label>`;

  // where the camera starts: a gun or a blade from the side, since end on
  // (how adding a barrel leaves it) the next one picked can't be made out
  function stand() { const v = V().tt; v.yaw = arms() && !slab() ? 1.05 : .55; v.pitch = MAKE[pid].neck > -20 ? .6 : arms() ? .22 : .08; }
  function setFin(key, v) {
    if (sel < 0) { change(() => { pc[key] = v; }, true); return; }
    change(p => { p.fin = { ...(p.fin || {}), [key]: v }; });
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled || !on) return;
    const d = b.dataset, p = part();
    if (d.piece) return host.piece(d.piece);
    if (d.do === 'all') { host.all(pc); SFX.done(); return; }
    if (d.tool) { tool = d.tool; if (tool !== 'move' && sel !== null) { sel = null; V().select(null); } SFX.pick(); render(); return; }
    if (d.tray) { tray = d.tray; SFX.pick(); render(); return; }
    if (d.preset) { keep(); c = F.preset(d.preset, pid); sel = null; tool = 'move'; if (arms()) stand(); V().set(c, pc, host.power(), ...(arms() ? show() : [])); V().room(MAKE.far(pid, c)); SFX.done(); done(); return; }
    if (d.kit) { keep(); c.parts.push(F.free(c, F.addPart(d.kit, 'm', pid, c.base))); sel = c.parts.length - 1; tool = 'move'; V().rebuild(); V().select(sel); if (d.kit === 'aero') stand(); else V().face(part()); V().room(MAKE.far(pid, c)); SFX.build(); done(); return; }
    if (d.role) { change(q => { q.role = d.role; if (d.role === 'd' && q.k === 'plate') q.t = .001; else if (q.k === 'plate' && q.t < .002) q.t = .008; }); SFX.pick(); return; }
    for (const k of ['mat', 'paint', 'wear', 'light', 'beat']) if (d[k]) { setFin(k, d[k]); SFX.pick(); return; }
    if (d.do === 'undo') return undo();
    if (d.do === 'redo') return undo(next, past);
    if (d.do === 'both') { both = !both; SFX.pick(); render(); return; }
    if (d.do === 'none') return host.none();
    if (d.do === 'sharp') { change(q => { q.sharp = !q.sharp; }); SFX.pick(); return; }
    if (d.do === 'pboth') { change(q => { q.both = !q.both; }); SFX.pick(); return; }
    if (d.do === 'copy') { keep(); const q = JSON.parse(JSON.stringify(p)); q.at[1] = upTo(q.at[1] > -30 ? q.at[1] - 18 : q.at[1] + 18); c.parts.push(q); sel = c.parts.length - 1; V().rebuild(); V().select(sel); SFX.build(); done(); return; }
    if (d.do === 'bin') { bin(); }
  }
  function bin() { if (!has()) return; keep(); c.parts.splice(sel, 1); sel = null; V().rebuild(); V().select(null); SFX.none(); done(); }
  // a slider moves the piece as it goes, and is one step to undo
  let sliding = null;
  function slid(e) {
    const k = e.target.dataset.slide; if (!k) return; const v = +e.target.value;
    if (k === 'brush') { wide = v; return; }
    if (sliding !== k) { keep(); sliding = k; }
    SLIDES[sel < 0 ? 'shell' : 'piece'].find(s => s[0] === k)[4](part(), v);
    if (sel < 0) V().shell(false); else { V().part(sel); V().dots(); } drawStats();
  }
  // Arrows nudge a picked piece, Delete takes it off, Ctrl or Cmd Z undoes.
  function keyed(e) {
    if (!on) return false;
    const k = e.key, p = part(), typing = e.target.matches?.('input');
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? undo(next, past) : undo(); return true; }
    if (k === 'Escape') { if (sel !== null) pick(null); else host.close(); return true; }
    if (typing || !p) return false;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); bin(); return true; }
    const go = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[k];
    if (go && !e.target.closest?.('button')) { e.preventDefault(); if (!e.repeat) keep(); p.at = [p.at[0] + go[0], upTo(p.at[1] + go[1])]; V().part(sel); V().dots(); done(); return true; }
    return false;
  }
  let wired = false;
  function wire() {
    if (wired) return; wired = true;
    for (const q of ['#fTools', '#fTop', '#fPanel']) $(q).addEventListener('click', click);
    $('#fPanel').addEventListener('input', slid);
    $('#fPanel').addEventListener('change', () => { if (sliding) { sliding = null; V().room(MAKE.far(pid, c)); done(); } });
    Object.assign(V().tool, hands);
    V().onTap = (x, y) => { if (act) return; const h = V().at(x, y); if (tool !== 'move') return; pick(h ? h.part : null); };
  }
  return {
    // host: { power(), save(), pic(preset), kitPic(kind), tabs(), piece(id),
    // all(finish), none(), close() }
    open(id, piece, h) {
      host = h; pid = id; pc = piece; on = true; dirty = false; past = []; next = []; sel = null; tool = 'move'; act = null; began = null; both = !['shoulders', 'upper', 'elbow', 'forearm', 'gloves', 'thigh', 'knee', 'shin', 'dboots'].includes(id);   // an arm's two sides aren't alike
      c = piece.shape === 'custom' && F.clean(piece.custom) || F.preset(MAKE.opensAs(id, piece.shape, D.piece(id) && D.shape(id, piece.shape).style), id); tray = 'presets';
      wire(); stand(); V().set(c, pc, host.power(), ...show());
      $('#forge').hidden = false; render();
    },
    close() { on = false; act = null; $('#forge').hidden = true; $('#cv').classList.remove('drawing'); return dirty; },
    isOpen: () => on, step, keyed, get custom() { return c; }, get piece() { return pid; },
  };
})();
