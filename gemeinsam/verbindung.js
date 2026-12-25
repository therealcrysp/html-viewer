"use strict";
/* ---------- Verbindung ----------
   Der öffentliche PeerJS-Server vermittelt nur den Verbindungsaufbau, danach sprechen die Geräte direkt miteinander.
   Ohne STUN- und TURN-Server geht das nur im gemeinsamen WLAN oder Hotspot. Der Host führt das Rennen und schickt
   jede Sekunde den ganzen Stand. Geht eine Nachricht verloren, stimmt spätestens der nächste Stand wieder.
   Start und Ende sind feste Zeitpunkte auf der Uhr des Hosts. Jedes Gerät rechnet sie einmal auf seine eigene Uhr um,
   zählt dann selbst und stellt auch den Ablauf selbst fest. Es gibt kein Startsignal, das zu spät kommen könnte. */
/* Was ein Spiel zu jedem Mitspieler zusätzlich führt, steht in GAME.extra. Zusammen spielen nur gleiche Fassungen. */
const SERVER = "wss://0.peerjs.com/peerjs", PREFIX = `${GAME.id}-`, VERSION = GAME.version, SEATS = 6, MISSED = 6, COUNTDOWN = 5000, GRACE = 1200, ALONE = 5000;
const randomId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
const newCode = () => String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0");
const cleanName = n => String(n ?? "").replace(/\s+/g, " ").trim().slice(0, 12);
const cleanPet = p => typeof p === "string" && Object.hasOwn(PETS, p) ? p : GAME.pet;

function signal(id, on) {
  const ws = new WebSocket(`${SERVER}?key=peerjs&id=${id}&token=${randomId()}&version=1.5.5`); let beat;
  ws.onmessage = e => { const m = parse(e.data); if (m.type === "OPEN") beat = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000); on(m); };
  ws.onclose = () => { clearInterval(beat); on({type: "CLOSED"}); };
  return {send: (type, dst, sdp, connectionId) => {
    // Der Server trennt jeden, dessen Nachricht nicht wie die der PeerJS-Bibliothek aufgebaut ist.
    const payload = {sdp, type: "data", connectionId, ...(type === "OFFER" && {label: connectionId, reliable: true, serialization: "json"})};
    if (ws.readyState === 1) ws.send(JSON.stringify({type, payload, dst}));
  }, close: () => { clearInterval(beat); ws.onclose = ws.onmessage = null; ws.close(); }};
}
async function describe(pc, description) {
  const gathered = new Promise(done => { pc.addEventListener("icecandidate", e => { if (!e.candidate) done(); }); setTimeout(done, 4000); });
  await pc.setLocalDescription(description); await gathered;
  return {type: pc.localDescription.type, sdp: pc.localDescription.sdp};
}
/* Wer im Ziel ist, trägt in finish seinen Platz. War beim Ablauf der Zeit niemand dort, zählen die Punkte. */
const best = players => { const first = players.find(p => p.finish === 1); return first ? [first.id] : leaders(players); };
const leaders = players => { const left = players.filter(p => !p.gone), top = Math.max(...left.map(p => p.score)); return left.filter(p => p.score === top).map(p => p.id); };
const post = (dc, m) => { if (dc?.readyState === "open") try { dc.send(JSON.stringify(m)); } catch (e) {} };

/* Alle außer dem Host müssen sich vor jedem Rennen bereit machen. unready: wer noch fehlt */
const unready = () => room.players.filter(p => p.id && !p.gone && !p.ready);

/* room: der gemeinsame Stand. Beim Host ist er das Original, bei den anderen die letzte Kopie. */
let room = null, me = 0, net = null;
const SESSION = `${GAME.id}-sitzung`;
const remember = data => { try { data ? localStorage.setItem(SESSION, JSON.stringify({...data, at: Date.now()})) : localStorage.removeItem(SESSION); } catch (e) {} };
function recall() { let s = {}; try { s = parse(localStorage.getItem(SESSION)); } catch (e) {} return /^\d{4}$/.test(s.code) && Date.now() - s.at < 36e5 ? s : null; }
function cleanOptions(o) { return Object.fromEntries(Object.entries(OPTIONS).map(([k, d]) => [k, d.values.some(([v]) => v === o?.[k]) ? o[k] : d.start])); }

function openLobby(name, saved) {
  const token = saved?.token || randomId(), peers = new Set(); let link, timer, opened = !!saved, tries = 0, asking = [];
  me = 0;
  room = saved?.room || {phase: "lobby", options: cleanOptions(settings), players: [{id: 0, token, name: name || T.player(1), pet, score: 0, count: 0, ...GAME.extra()}], game: null, winners: []};
  room.code = saved?.code || newCode(); room.players.forEach(p => { p.online = p.id === 0; }); room.players[0].pet = pet;
  const seat = () => [...Array(SEATS).keys()].find(id => !room.players.some(p => p.id === id));
  const snapshot = you => ({type: "state", you, phase: room.phase, options: room.options, game: room.game, winners: room.winners, why: room.why,
    now: Date.now(), startsAt: room.startsAt, endsAt: room.endsAt, players: room.players.map(({token, ...p}) => p)});
  const share = () => { for (const p of peers) if (p.player) post(p.dc, snapshot(p.player.id)); };
  const change = () => { remember({role: "host", code: room.code, token, room}); share(); apply(); };
  const dismiss = (peer, reason) => { post(peer.dc, {type: "no", reason, version: VERSION}); peer.player = null; asking = asking.filter(a => a !== peer); setTimeout(() => drop(peer), 600); };
  function drop(peer) {
    peers.delete(peer); asking = asking.filter(a => a !== peer); peer.dc?.close(); peer.pc.close();
    if (peer.player && ![...peers].some(p => p.player === peer.player)) peer.player.online = false;
    peer.player = null;
  }
  function seated(peer, player) {
    for (const old of [...peers]) if (old !== peer && old.player === player) { old.player = null; drop(old); }
    peer.player = player; player.online = true; player.gone = false; change();
  }
  function finish(winners, why) { room.phase = "done"; room.winners = winners; room.why = why; change(); }
  /* Das Rennen läuft weiter, bis drei im Ziel sind oder nur noch eine Figur unterwegs ist. */
  function decided() {
    const home = room.players.filter(p => p.finish).length; if (room.phase !== "race" || !home || home < 3 && room.players.filter(p => !p.gone && !p.finish).length > 1) return false;
    finish(best(room.players), "goal"); return true;
  }
  function progress(player, m) {
    if (room.phase !== "race" || m.game !== room.game.id) return;
    player.score = Math.max(player.score, whole(m.score)); player.count = Math.max(player.count, whole(m.count)); Object.assign(player, GAME.extra(m, player));
    if (player.score < room.options.goal || player.finish) return renderRace();
    player.finish = 1 + room.players.filter(p => p.finish).length; if (!decided()) change();
  }
  function heard(peer, m) {
    if (net !== self) return; // Nachzügler nach dem Schließen
    peer.missed = 0;
    if (m.type === "hello" && !peer.token) {
      peer.token = String(m.token); peer.name = cleanName(m.name); peer.pet = cleanPet(m.pet);
      const known = room.players.find(p => p.id && p.token === peer.token);
      if (m.version !== VERSION) return dismiss(peer, "version"); if (GAME.lang !== m.lang) return dismiss(peer, "language");
      if (known) { known.pet = peer.pet; return seated(peer, known); }
      if (room.phase === "race") return dismiss(peer, "running");
      if (seat() === undefined) return dismiss(peer, "full");
      asking.push(peer); post(peer.dc, {type: "ask"}); apply();
    } else if (m.type === "clock") post(peer.dc, {type: "clock", t: m.t, now: Date.now()});
    else if (m.type === "me" && peer.player) { peer.player.online = true; progress(peer.player, m); }
    else if (m.type === "ready") { if (peer.player && room.phase === "lobby" && peer.player.ready !== !!m.ready) { peer.player.ready = !!m.ready; change(); } }
    else if (m.type === "pet") { peer.pet = cleanPet(m.pet); if (peer.player && peer.player.pet !== peer.pet) { peer.player.pet = peer.pet; change(); } }
    else if (m.type === "bye") {
      const p = peer.player; drop(peer);
      if (p) { p.gone = true; if (room.phase === "lobby") room.players = room.players.filter(x => x !== p); if (!decided()) change(); } else apply();
    }
  }
  async function welcome(m) {
    if (peers.size >= 12) return;
    const pc = new RTCPeerConnection({iceServers: []}), peer = {pc, missed: 0}; peers.add(peer);
    pc.ondatachannel = e => { peer.dc = e.channel; e.channel.onmessage = x => { if (peers.has(peer)) heard(peer, parse(x.data)); }; e.channel.onclose = () => { if (net === self && peers.has(peer)) { drop(peer); share(); apply(); } }; };
    try {
      await pc.setRemoteDescription({type: "offer", sdp: m.payload.sdp.sdp});
      link.send("ANSWER", m.src, await describe(pc, await pc.createAnswer()), m.payload.connectionId);
    } catch (e) { drop(peer); }
  }
  function listen() {
    link = signal(PREFIX + room.code, m => {
      if (m.type === "OPEN") { opened = true; tries = 0; self.ready = true; change(); }
      else if (m.type === "ID-TAKEN" && !opened && tries++ < 8) { link.close(); room.code = newCode(); listen(); }
      else if (m.type === "OFFER" && m.src && typeof m.payload?.sdp?.sdp === "string") welcome(m);
      else if (/^(CLOSED|ID-TAKEN|ERROR)$/.test(m.type)) {
        link.close(); self.ready = false;
        if (!opened) return quit(T.noServer);
        timer = setTimeout(listen, 3000); apply(); // Code behalten, damit alle zurückfinden
      }
    });
  }
  const beat = setInterval(() => {
    for (const p of [...peers]) { if (++p.missed > MISSED && p.player) p.player.online = false; if (p.missed > 15) drop(p); }
    share(); apply();
  }, 1000);
  const referee = setInterval(() => {
    if (room.phase !== "race" || Date.now() < room.endsAt + GRACE) return;
    finish(best(room.players), room.players.some(p => p.finish) ? "goal" : "time");
  }, 200);
  const self = net = {
    host: true, ready: false, change, asking: () => asking,
    admit(peer) {
      asking = asking.filter(a => a !== peer); const id = seat();
      if (id === undefined) return dismiss(peer, "full");
      const player = {id, token: peer.token, name: peer.name || T.player(id + 1), pet: peer.pet, score: 0, count: 0, ...GAME.extra()};
      room.players.push(player); room.players.sort((a, b) => a.id - b.id); seated(peer, player);
    },
    refuse(peer) { dismiss(peer, "refused"); apply(); },
    remove(player) { const peer = [...peers].find(p => p.player === player); room.players = room.players.filter(p => p !== player); if (peer) dismiss(peer, "removed"); change(); },
    start() {
      if (unready().length || room.players.length < 2) return;
      for (const p of [...asking]) dismiss(p, "running");
      room.players = room.players.filter(p => !p.gone); room.players.forEach(p => Object.assign(p, {score: 0, count: 0, ...GAME.extra(), finish: 0, ready: false}));
      room.game = {id: randomId(), seed: crypto.getRandomValues(new Int32Array(1))[0]}; room.winners = [];
      room.startsAt = Date.now() + COUNTDOWN; room.endsAt = room.startsAt + room.options.minutes * 60000; room.phase = "race"; change();
    },
    lobby() { room.players = room.players.filter(p => !p.gone); for (const p of room.players) p.ready = false; room.phase = "lobby"; change(); },
    pet() { room.players[0].pet = pet; change(); },
    report: m => progress(room.players[0], m),
    close() { clearInterval(beat); clearInterval(referee); clearTimeout(timer); link.close(); for (const p of peers) post(p.dc, {type: "bye"}); setTimeout(() => peers.forEach(p => p.pc.close()), 400); }
  };
  listen(); apply();
}

function enterLobby(code, name, token = randomId()) {
  let link, pc, dc, missed = 0, admitted = false, timer, limit, since = Date.now(), attempt = 0, clock = null;
  room = {phase: "connect", code, players: [], options: cleanOptions(), winners: []}; me = -1;
  const hangUp = () => { clearTimeout(limit); link?.close(); if (dc) dc.onclose = dc.onmessage = null; pc?.close(); link = pc = dc = null; };
  function failed(message) {
    hangUp(); clearTimeout(timer);
    if (!admitted) return quit(message);
    if (Date.now() - since > 6e5) return quit(T.hostGone);
    self.lost = true; apply(); timer = setTimeout(dial, 1500);
  }
  function dial() {
    const mine = ++attempt, dst = PREFIX + code, id = `dc_${randomId()}`, current = () => net === self && mine === attempt && link;
    let opened = false;
    limit = setTimeout(() => { if (current()) failed(T.notFound); }, admitted ? 12000 : 20000);
    link = signal(`${PREFIX}gast-${randomId()}`, async m => {
      if (!current()) return;
      if (m.type === "OPEN") {
        opened = true; pc = new RTCPeerConnection({iceServers: []}); dc = pc.createDataChannel("rennen"); const channel = dc;
        pc.onconnectionstatechange = () => { if (current() && pc?.connectionState === "failed") failed(T.notFound); };
        dc.onopen = () => { clearTimeout(limit); missed = 0; post(channel, {type: "hello", name, pet, token, version: VERSION, lang: GAME.lang}); };
        dc.onmessage = e => { if (current()) heard(parse(e.data)); };
        dc.onclose = () => { if (current()) failed(T.hostBroke); };
        try { const sdp = await describe(pc, await pc.createOffer()); if (current()) link.send("OFFER", dst, sdp, id); } catch (e) { if (current()) failed(T.failed); }
      } else if (m.type === "ANSWER" && m.src === dst) pc.setRemoteDescription({type: "answer", sdp: String(m.payload?.sdp?.sdp)}).catch(() => { if (current()) failed(T.failed); });
      else if (m.type === "EXPIRE" && dc?.readyState !== "open") failed(T.noLobby);
      else if (m.type === "CLOSED" && dc?.readyState !== "open") failed(opened ? T.serverGone : T.noServer);
    });
  }
  const askClock = () => post(dc, {type: "clock", t: Date.now()});
  /* Abstand zur Uhr des Hosts. Die schnellste Antwort ist die genaueste. */
  function setClock(m) {
    const now = Date.now(), trip = now - m.t;
    if (trip >= 0 && Number.isFinite(m.now) && (!clock || trip <= clock.trip || now - clock.at > 30000)) clock = {trip, at: now, offset: m.now + trip / 2 - now};
  }
  function heard(m) {
    missed = 0; since = Date.now();
    if (m.type === "clock") return setClock(m);
    if (m.type === "ask") { room.phase = "ask"; apply(); }
    else if (m.type === "no") quit(T.reasons[m.reason === "version" ? m.version > VERSION ? "old" : "oldHost" : m.reason] || T.noEntry);
    else if (m.type === "bye") quit(T.hostClosed);
    else if (m.type === "state" && Array.isArray(m.players) && ["lobby", "race", "done"].includes(m.phase)) {
      const now = Date.now(), fixed = room.startsAt && room.game?.id === m.game?.id, own = t => t - (clock ? clock.offset : m.now - now); // Einmal umgerechnet bleibt der Zeitpunkt fest
      if (!admitted) { admitted = true; remember({role: "guest", code, token, name}); link.close(); for (let i = 0; i < 6; i++) setTimeout(askClock, i * 150); }
      self.lost = false; me = m.you;
      room = {code, phase: m.phase, options: cleanOptions(m.options), game: m.game, winners: m.winners || [], why: m.why, startsAt: fixed ? room.startsAt : own(m.startsAt), endsAt: fixed ? room.endsAt : own(m.endsAt),
        players: m.players.filter(p => Number.isInteger(p?.id) && p.id >= 0 && p.id < SEATS).slice(0, SEATS).map(p => ({id: p.id, name: cleanName(p.name), pet: cleanPet(p.pet), score: whole(p.score), count: whole(p.count), ...GAME.extra(p), online: !!p.online, gone: !!p.gone, ready: !!p.ready, finish: whole(p.finish)}))};
      apply(); self.report(progressNow());
    }
  }
  const beat = setInterval(() => {
    if (admitted && !self.lost) askClock();
    // Der Host schweigt nach dem Ablauf: Ergebnis selbst aus dem letzten bekannten Stand bilden, bis er wieder da ist
    if (room.phase === "race" && Date.now() > room.endsAt + ALONE) { const mine = room.players.find(p => p.id === me); if (mine) Object.assign(mine, GAME.mine()); room = {...room, phase: "done", winners: best(room.players), why: "alone"}; apply(); }
    if (admitted && !self.lost && dc && ++missed > MISSED) failed(); else if (room.phase === "ask") { post(dc, {type: "wait"}); if (++missed > MISSED * 2) missed = 0; } }, 1000);
  const self = net = {host: false, lost: false, report: m => post(dc, {type: "me", ...m}), pet: () => post(dc, {type: "pet", pet}), prepare: on => post(dc, {type: "ready", ready: on}), close() { clearInterval(beat); clearTimeout(timer); post(dc, {type: "bye"}); const old = pc; attempt++; clearTimeout(limit); link?.close(); setTimeout(() => old?.close(), 400); }};
  dial(); apply();
}
function quit(message = "") {
  net?.close(); net = room = null; remember(null); leaveRace();
  $("error").textContent = message; $("error").hidden = !message; showHome();
}
