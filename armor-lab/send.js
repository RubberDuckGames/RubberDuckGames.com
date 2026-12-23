// Send my suit (Randi, 23 Dec: "yes include the send my suit link"). A suit
// lives in one browser, so to take it to another device it goes in a link:
// the suit is kept in the studio database's shared-link table (db/0003_maps.sql,
// the one Conquest's maps use) and the link holds its random code. Opening
// the link adds a copy to that device. No names go with it, and nobody can
// list what's been sent.
//
// It's squeezed first: that table takes 60 KB and a dragon suit is 72.
const SEND = (() => {
  const GAME = 'armor-lab-suit', MOST = 2e6, sent = new Map();   // sent: the same suit twice is the same link
  const run = async (bytes, stream) => {
    const w = stream.writable.getWriter(); w.write(bytes).catch(() => { }); w.close().catch(() => { });
    const r = stream.readable.getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MOST) { r.cancel(); throw new Error('too big'); } out.push(value); }
    const all = new Uint8Array(n); let at = 0; for (const o of out) { all.set(o, at); at += o.length; } return all;
  };
  async function pack(suit) {
    const { pic, built, n, ...s } = suit, z = await run(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('gzip'));
    let t = ''; for (let i = 0; i < z.length; i += 8192) t += String.fromCharCode(...z.subarray(i, i + 8192)); return { v: 1, z: btoa(t) };
  }
  // null if it isn't a suit
  async function unpack(m) {
    try { return AL.cleanSuit(JSON.parse(new TextDecoder().decode(await run(Uint8Array.from(atob(m.z), c => c.charCodeAt(0)), new DecompressionStream('gzip'))))); } catch (e) { return null; }
  }
  return {
    pack, unpack,
    async link(suit) {
      const p = await pack(suit); let id = sent.get(p.z);
      if (!id) { id = await RDG.rpc('map_create', { p_game: GAME, p_map: p }); sent.set(p.z, id); }
      return location.origin + location.pathname + '?suit=' + id;
    },
    // the suit in a link: a suit, null (gone or not one), or it throws (no answer)
    async get(id) { const rows = await RDG.rpc('map_get', { p_id: id }), r = Array.isArray(rows) ? rows[0] : rows; return r && r.game === GAME ? unpack(r.map) : null; },
  };
})();
if (typeof module === 'object') module.exports = SEND;
