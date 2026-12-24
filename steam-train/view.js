// Which view Steam Line plays in, and the start of the game. Loaded last.
// The 3D (?3d for now) opens in the background and takes over once it's
// ready. If it can't open, or the device takes the picture away, the flat map
// carries on with the same railway.
let view3 = null;
function chooseView() {
  const v = view3 && !view3.lost && screen !== 'maker' ? view3 : VIEW2;   // maps are still made on the flat one
  if (v === VIEW) return;
  const m = VIEW.middle(); if (VIEW.hide) VIEW.hide();
  VIEW = v; if (v.show) v.show(); v.resize(); v.changed(null);
  if (G) for (const tr of G.trains) stretch(tr);
  v.focus((m.x + .5) * T, (m.y + .5) * T); zoomButtons();
  if (driving) renderDrive();   // only the 3D has Look out
}
if (TRY3D) {
  let late = false; const no = why => { if (!view3) { late = true; console.warn('no 3D:', why); say(t('no3d'), null, 6000); } };
  const wait = setTimeout(() => no('took too long'), 8000);
  import('./view3d.js').then(m => m.open()).then(v => { clearTimeout(wait); if (!late) view3 = v; }, e => { clearTimeout(wait); no(e); });
}
addEventListener('resize', () => VIEW.resize());
new ResizeObserver(() => VIEW.insets()).observe($('#panel'));

useMap(null); hud(); VIEW.resize(); titleScreen();
requestAnimationFrame(frame);
