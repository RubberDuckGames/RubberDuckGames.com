// The Menu button and its card, in every game.
// Decided 14 Nov: the only way out of a game was "All games", so getting to
// the game's own start (new game, another save file) meant leaving and coming
// back in. Menu reloads the game at its plain address; the query is dropped
// on purpose, since Conquest's ?game=<id> would rejoin the online game.
// Decided 18 Dec (#68): Menu is now a card that holds what was spread along
// the bar. Every game's bar had All games, the file pill, its own numbers, ?
// and sound, up to ten things in a phone's 375 px, so each game shrank its
// pills (to 19 x 28 px) to fit one row. Bigger buttons needed fewer of them:
// the bar keeps Menu, the game's numbers and ?, like a console's Start
// button. The game's own All games link, file pill (#whoBtn) and sound
// button (#soundBtn) stay in the page, hidden from the bar, and the card
// presses them, so each game keeps its own sound, files and help.
// The card is a <dialog>, which blocks everything behind it; that is wanted
// here. <html> has menu-open while it's up (RDG.menuOpen() in the kit), so a
// game can stop its clock.
// A page with no .bar (Treasure Trail) keeps the plain question.
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // the game's book, if it gave Menu one (RDG.howto); Treasure Trail has no kit
  const howto = () => typeof RDG !== 'undefined' && RDG.howto && RDG.howto();
  const ASK = 'Go to the start of this game? What you\'re playing now stops. Your saved games stay.';
  const add = () => {
    const home = document.querySelector('#backLink, a.homelink, a.pill[href="../"]');
    if (!home || document.getElementById('menuBtn')) return;
    const bar = home.closest('.bar');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'menuBtn';
    btn.className = 'pill';
    btn.textContent = 'Menu';
    btn.setAttribute('aria-haspopup', 'dialog');
    if (bar) {
      home.before(btn); document.documentElement.classList.add('rdg-menu');
      // a game that measured its bar at load (Pinball) measures it again now
      // that the bar has changed
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
    else {
      home.after(btn);
      // On a phone held upright the old bar had no room for another button.
      // There the home link shows only its arrow.
      if (home.textContent.trim() === '← All games') {
        home.setAttribute('aria-label', 'All games');
        home.innerHTML = '<span aria-hidden="true">←</span><span class="rdgLong" aria-hidden="true"> All games</span>';
      }
    }

    const dlg = document.createElement('dialog');
    dlg.id = 'menuDlg';
    dlg.setAttribute('aria-label', 'Menu');
    const css = document.createElement('style');
    css.textContent =
      '#menuDlg{width:min(22rem,calc(100vw - 2rem));max-height:calc(100vh - 2rem);overflow:auto;padding:1.2rem;border:4px solid var(--line,#222);' +
      'background:var(--panel,#fffdf7);color:inherit;font:inherit;box-shadow:.4rem .4rem 0 rgba(0,0,0,.35)}' +
      '#menuDlg::backdrop{background:rgba(0,0,0,.55)}' +
      '#menuDlg p{margin:0 0 1rem;line-height:1.5}' +
      '#menuDlg .menuFile{font-weight:700;margin:0 0 .8rem}' +
      '.menuDlgList{display:grid;gap:.6rem}' +
      // a game's own .btn look wins over these; they are for a game without one
      ':where(#menuDlg) .btn{border:2px solid var(--line,#222);background:var(--panel,#fffdf7);padding:.5rem .9rem;color:inherit}' +
      '#menuDlg .btn{min-height:2.75rem;cursor:pointer;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center;margin:0}' +
      '.menuDlgRow{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}' +
      '@media (max-width:30rem){.rdgLong{display:none}}' +
      '#menuDlg .btn:focus-visible{outline:.2rem solid currentColor;outline-offset:.2rem}' +
      // the slimmer bar: these three are in the card now
      'html.rdg-menu .bar a.pill[href="../"],html.rdg-menu .bar #backLink,html.rdg-menu .bar #whoBtn,html.rdg-menu .bar #soundBtn{display:none!important}' +
      // what is left on the bar to tap is full size on touch
      '@media (pointer:coarse){html.rdg-menu .bar button.pill{min-height:2.75rem;min-width:2.75rem}}';
    document.head.append(css);
    document.body.append(dlg);

    const has = id => { const e = document.getElementById(id); return e && !e.hidden ? e : null; };
    // The game's sound button says its state in its own way: aria-pressed if
    // it has one, else its text (a struck bell or speaker, or the word off).
    const soundOn = b => b.hasAttribute('aria-pressed') ? b.getAttribute('aria-pressed') === 'true' : !/🔕|🔇|\boff\b/i.test(b.textContent);
    // data-rdgm, not data-menu: Feed the Fart's end cards already use data-menu
    // for their own button
    const b = (act, label, go) => `<button type="button" class="btn${go ? ' go' : ''}" data-rdgm="${act}">${esc(label)}</button>`;
    function list(focus = 'keep') {
      const who = has('whoBtn'), help = howto() || has('helpBtn'), sound = has('soundBtn');
      // "File 1: Ducky"; a file nobody named is "File 1", not "File 1: File 1"
      const file = who ? (who.getAttribute('aria-label') || '').replace(/\.\s*Change file\s*$/, '').replace(/^(File \d+): \1$/, '$1') : '';
      dlg.innerHTML = (file ? `<p class="menuFile">${esc(file)}</p>` : '') + '<div class="menuDlgList">' +
        b('keep', 'Keep playing', true) +
        (help ? b('help', 'How to play') : '') +
        (sound ? b('sound', 'Sound: ' + (soundOn(sound) ? 'on' : 'off')) : '') +
        (who ? b('file', 'Change file') : '') +
        b('start', 'Go to start') +
        `<a class="btn" data-rdgm="home" href="${esc(home.getAttribute('href'))}">← All games</a></div>`;
      const f = dlg.querySelector(`[data-rdgm="${focus}"]`); if (f) f.focus();
    }
    function ask() {
      dlg.innerHTML = `<p id="menuDlgText">${esc(ASK)}</p><div class="menuDlgRow">` + b(bar ? 'back' : 'keep', 'Cancel') + b('go', 'Go to start') + '</div>';
      dlg.querySelector('[data-rdgm]').focus();
    }
    // the class goes at once on a button (the close event comes a moment
    // later, and the game would sit stopped for a frame after Keep playing);
    // the event still covers Escape, which closes the dialog by itself
    const shut = () => { if (dlg.open) dlg.close(); document.documentElement.classList.remove('menu-open'); };
    dlg.addEventListener('close', () => document.documentElement.classList.remove('menu-open'));

    btn.addEventListener('click', () => {
      if (dlg.open) return;
      dlg.showModal(); document.documentElement.classList.add('menu-open');
      if (bar) list(); else ask();
    });
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { shut(); return; }   // the dimmed part around the card
      const t = e.target.closest('[data-rdgm]'), act = t && t.dataset.rdgm;
      if (act === 'keep') shut();
      else if (act === 'back') list('start');
      else if (act === 'start') ask();
      else if (act === 'go') location.href = location.pathname + (new URLSearchParams(location.search).has('3d') ? '?3d' : '');   // Steam Line's 3D plays on copies of the files while it's being built
      else if (act === 'sound') { has('soundBtn').click(); list('sound'); }
      else if (act === 'help') { shut(); if (howto()) howto()(); else has('helpBtn').click(); }
      else if (act === 'file') { shut(); has('whoBtn').click(); }
    });
    // The games listen for keys on the whole page (Space is a bark, a horn or
    // GO). While the card is open, keys belong to it.
    // A controller's B is an Escape sent by RDG.pad, which a dialog doesn't
    // close by itself the way it does for the real key.
    // Key-ups pass through: a key held when the card opened (walking, then a
    // click on Menu) has to be let go in the game, or it stays held.
    window.addEventListener('keydown', e => { if (!dlg.open) return; e.stopPropagation(); if (e.key === 'Escape' && !e.isTrusted) { e.preventDefault(); shut(); } }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
})();

// Visit counts with GoatCounter (decided 24 Nov): which game pages get played
// and which posts (tagged with utm_campaign) send people here. No cookies and
// nothing about the player. Loaded from here because every game loads
// menu.js, Treasure Trail included, which doesn't load the kit; a new game is
// counted without a line of its own. count.js is GoatCounter's own script,
// kept in shared/ so the page runs a pinned copy.
// The counted path is the game's folder only, never the query: Conquest's
// ?game=<id> is how a player rejoins an online game, so it stays off the
// list of pages. The home page loads count.js itself.
(() => {
  if (location.hostname !== 'rubberduckgames.com' || window.goatcounter) return;
  window.goatcounter = { path: location.pathname };
  const s = document.createElement('script');
  s.async = true;
  s.dataset.goatcounter = 'https://rubberduckgames.goatcounter.com/count';
  s.src = new URL('count.js?v=1', document.currentScript.src).href;
  document.head.appendChild(s);
})();
