// Live play by link (23 Dec, Randi: "a sharable link to a battle ground and
// whoever has it can join the arena"). A test first, two players, to see how
// smooth it is between two houses before the arena is built on it.
//
// Two ways to talk, and it uses the first that works:
// - direct: browser to browser (WebRTC). Quick, and costs nothing. Some home
//   internet won't allow it.
// - server: through the studio database's live channel (Supabase Realtime).
//   Always works, but the free plan counts every message sent and every copy
//   delivered, 100 a second and 2 million a month: with n players sending r
//   a second that's n x n x r, so four players get about 6 a second and 6
//   hours a month. That's why direct comes first.
// The channel is also how players find each other and swap suits.
//
// There's no list of rooms: a room is a random code in the link. No names,
// no typed text. What arrives comes from another browser, so whoever uses
// this checks it before use (arena.js cleanSuit, readNews).
const LIVE = (() => {
  // The same project and public key as RDG.rpc in the kit. It moves in there if
  // the arena goes ahead; a change to the kit means a new date in every game.
  const URL_ = 'wss://hybjirpyeyomedhluvvl.supabase.co/realtime/v1/websocket?apikey=sb_publishable_3n3_7kk6BSLnDQ1_FLdOHA_xyXEJm8P&vsn=1.0.0';
  const JOIN = 6000, GONE = 7000;
  // six is short enough for a kid to type, and still one in 700 million: a
  // room only lasts while someone's in it
  const code = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
  const now = () => performance.now();

  // ---------- Smoothing ----------
  // News arrives unevenly, so the other suit is shown a moment in the past,
  // gliding between two places it really was. How far back follows how
  // uneven the news is. A place is [x, y, z, yaw, ...the rest].
  function track() {
    const buf = [], late = []; let back = 100, shown = -Infinity;
    return {
      push(t, s, at = now()) {
        late.push([at, at - t]); while (late.length > 1 && at - late[0][0] > 4000) late.shift();
        let i = buf.length; while (i && buf[i - 1].t > t) i--;
        if (i && buf[i - 1].t === t) return; buf.splice(i, 0, { t, s }); while (buf.length > 40) buf.shift();
      },
      at(at = now()) {
        if (!buf.length) return null;
        const d = late.map(l => l[1]).sort((a, b) => a - b), base = d[0], uneven = d[Math.floor((d.length - 1) * .92)] - base, n = buf.length, gap = n > 4 ? (buf[n - 1].t - buf[0].t) / (n - 1) : 60;
        const want = Math.max(50, Math.min(350, gap * 1.2 + uneven)); back += (want - back) * .03;
        let t = at - base - back; if (t < shown) t = shown; shown = t;   // never backwards
        let i = n - 1; while (i > 0 && buf[i].t > t) i--;
        const a = buf[i], b = buf[i + 1]; if (!b || t <= a.t) {
          if (t <= a.t || n < 2 || !i) return a.s;
          // nothing newer yet: carry on the way it was going, a fifth of a second at most
          const p = buf[i - 1], k = Math.min(200, t - a.t) / Math.max(1, a.t - p.t), s = a.s.slice(); if (a.t - p.t < 300) for (let j = 0; j < 3; j++) s[j] += (a.s[j] - p.s[j]) * k; if (s[1] < 0) s[1] = 0; return s;
        }
        const k = (t - a.t) / (b.t - a.t), s = a.s.slice(); if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 5) return b.s;   // back on his feet somewhere else: no gliding across
        for (let j = 0; j < 3; j++) s[j] += (b.s[j] - a.s[j]) * k;
        let q = b.s[3] - a.s[3]; q = Math.atan2(Math.sin(q), Math.cos(q)); s[3] += q * k; return s;
      },
      get back() { return back; },
    };
  }

  // ---------- A room ----------
  // o: { room, hello, max, server: true to skip direct, on: { state(word),
  // join(id, hello), leave(id), news(id, data, sentAt) } }
  function open(o) {
    const id = code(8), topic = 'realtime:arena-' + o.room, peers = new Map();
    let ws = null, up = false, over = false, tries = 0, beat = 0, seq = 0, last = 0, ref = 1, heardAt = 0;
    const say = (k, p = {}) => { if (up && ws.readyState === 1) ws.send(JSON.stringify({ topic, event: 'broadcast', ref: null, join_ref: '1', payload: { type: 'broadcast', event: k, payload: { from: id, ...p } } })); };
    // who he still has goes along, so someone who lost him while he had us asleep
    // (or the other way round) starts over instead of each thinking it's fine
    const hi = () => say('hi', { hello: o.hello, have: [...peers.keys()] });
    function dial() {
      if (over) return; o.on.state('joining'); up = false;
      const w = ws = new WebSocket(URL_), tm = setTimeout(() => w.close(), JOIN);
      w.onopen = () => w.send(JSON.stringify({ topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } }));
      w.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; } heardAt = now();
        if (m.event === 'phx_reply' && m.ref === '1') { clearTimeout(tm); if (m.payload?.status !== 'ok') return w.close(); up = true; tries = 0; o.on.state('in'); hi(); }
        else if (m.event === 'phx_error' || m.event === 'phx_close') w.close();
        else if (m.event === 'broadcast' && m.topic === topic) heard(m.payload?.event, m.payload?.payload);
      };
      w.onclose = () => { clearTimeout(tm); if (w !== ws || over) return; up = false; o.on.state('lost'); setTimeout(dial, Math.min(8000, 800 * 2 ** tries++)); };
    }
    function heard(k, p) {
      if (!p || typeof p.from !== 'string' || p.from.length > 12 || p.from === id || (p.to && p.to !== id)) return;
      const from = p.from;
      if (k === 'hi' || k === 'here') {
        const old = peers.get(from);
        if (old && !(k === 'hi' && Array.isArray(p.have) && !p.have.includes(id))) { old.heard = now(); return; }
        if (old) drop(from);
        if (peers.size >= o.max - 1) { if (k === 'hi') say('full', { to: from }); return; }
        const peer = { id: from, way: 'server', heard: now(), rtt: [], times: [], got: 0, first: null, top: -1, seen: null, pc: null, dc: null, wait: [] };
        peers.set(from, peer); if (k === 'hi') say('here', { to: from, hello: o.hello });
        o.on.join(from, p.hello); if (!o.server) meet(peer, id < from);
      } else if (k === 'full') { if (!peers.size) { over = true; ws.close(); o.on.state('full'); } }
      else if (k === 'bye') drop(from);
      else if (k === 'sig') { const q = peers.get(from); if (q) sig(q, p.d); }
      else if (k === 'n') { const q = peers.get(from); if (q) news(q, p.m); }
    }
    function drop(from) { const p = peers.get(from); if (!p) return; peers.delete(from); try { p.pc?.close(); } catch (e) { } o.on.leave(from); }

    // ---- direct: one offers, the other answers, both through the channel
    function meet(p, offer) {
      if (typeof RTCPeerConnection === 'undefined') return;
      try {
        // the STUN server only tells a browser its own outside address
        const pc = p.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] });
        pc.onicecandidate = e => { if (e.candidate) say('sig', { to: p.id, d: { ice: e.candidate.toJSON() } }); };
        pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) p.way = 'server'; };
        const use = dc => { p.dc = dc; dc.onopen = () => { p.way = 'direct'; }; dc.onclose = () => { p.way = 'server'; }; dc.onmessage = e => { try { if (e.data.length < 60000) news(p, JSON.parse(e.data)); } catch (x) { } }; };
        // old news is no use, so nothing is sent again and nothing waits its turn
        if (offer) { use(pc.createDataChannel('n', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then(d => pc.setLocalDescription(d)).then(() => say('sig', { to: p.id, d: { sdp: pc.localDescription } })).catch(() => { }); }
        else pc.ondatachannel = e => use(e.channel);
      } catch (e) { p.pc = null; }
    }
    async function sig(p, d) {
      const pc = p.pc; if (!pc || !d) return;
      try {
        if (d.sdp) { await pc.setRemoteDescription(d.sdp); if (d.sdp.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); say('sig', { to: p.id, d: { sdp: pc.localDescription } }); } for (const i of p.wait.splice(0)) await pc.addIceCandidate(i); }
        else if (d.ice) pc.remoteDescription ? await pc.addIceCandidate(d.ice) : p.wait.push(d.ice);
      } catch (e) { }
    }

    // ---- news: { q: count, t: when, e: { id: [their last t, how long held] }, d }
    function news(p, m) {
      if (!m || typeof m.t !== 'number' || typeof m.q !== 'number') return;
      const at = now(); p.heard = at; p.seen = [m.t, at]; p.got++; if (p.first === null) p.first = m.q; p.top = Math.max(p.top, m.q);
      p.times.push(at); while (at - p.times[0] > 5000) p.times.shift();
      const e = m.e?.[id]; if (Array.isArray(e)) { const r = at - e[0] - e[1]; if (r >= 0 && r < 20000) { p.rtt.push(r); if (p.rtt.length > 60) p.rtt.shift(); } }
      o.on.news(p.id, m.d, m.t);
    }
    const rate = () => { const n = peers.size + 1; return [...peers.values()].every(p => p.way === 'direct') ? 30 : Math.max(5, Math.min(12, Math.floor(60 / (n * n)))); };
    dial(); beat = setInterval(() => {
      if (up) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }));
    }, 20000);
    const watch = setInterval(() => { for (const p of [...peers.values()]) if (now() - p.heard > GONE) drop(p.id); }, 1000);
    const bye = () => { say('bye'); }; addEventListener('pagehide', bye);
    return {
      id, peers, rate,
      // called every frame: sends when it's time. make() gives what to send
      send(make) {
        const at = now(); if (!peers.size || at - last < 1000 / rate() - 4) return false; last = at;
        const e = {}; for (const p of peers.values()) if (p.seen) e[p.id] = [p.seen[0], at - p.seen[1]];
        const m = { q: seq++, t: at, e, d: make() }, s = JSON.stringify(m); let relay = false;
        for (const p of peers.values()) { if (p.way === 'direct' && p.dc?.readyState === 'open') { try { if (p.dc.bufferedAmount < 60000) p.dc.send(s); } catch (x) { relay = true; } } else relay = true; }
        if (relay) say('n', { m }); return true;
      },
      // how it's going with one player: delay there and back, news a second,
      // the longest wait between news in the last 5 s, and the share lost
      report(pid) {
        const p = peers.get(pid); if (!p) return null;
        const r = p.rtt.slice().sort((a, b) => a - b), at = now(), g = p.times.map((t, i, a) => (a[i + 1] ?? at) - t), span = p.times.length > 1 ? at - p.times[0] : 0, sent = p.first === null ? 0 : p.top - p.first + 1;
        return { way: p.way, delay: r.length ? Math.round(r[r.length >> 1]) : null, hz: span ? Math.round(p.times.length * 1000 / span) : 0, wait: g.length ? Math.round(Math.max(...g)) : null, lost: sent ? Math.max(0, Math.round((1 - p.got / sent) * 100)) : 0 };
      },
      // Back from another app (a phone stops the page there): the others gave up
      // on him after GONE, and nothing used to bring him back. fresh: start over
      // with everyone. A line that died meanwhile doesn't always say so, so if
      // nothing answers it's dialled again.
      wake(fresh) {
        if (over) return; if (fresh) for (const p of [...peers.values()]) drop(p.id); if (!up) return;
        const t = now(), w = ws; hi(); try { w.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); } catch (e) { }
        setTimeout(() => { if (w === ws && !over && heardAt < t) { w.close(); if (w.readyState !== 3) w.onclose?.(); } }, 3000);
      },
      close() { over = true; bye(); clearInterval(beat); clearInterval(watch); removeEventListener('pagehide', bye); for (const p of [...peers.values()]) drop(p.id); setTimeout(() => ws.close(), 100); },
    };
  }
  return { open, code, track };
})();
if (typeof module === 'object') module.exports = LIVE;
