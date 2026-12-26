"use strict";
/* ---------- Verbindung ----------
   Der öffentliche PeerJS-Server vermittelt nur den Verbindungsaufbau, danach sprechen die Geräte direkt miteinander.
   Zuerst ruft der Gast an, und beide suchen sich nur im eigenen Netz. Das reicht im gemeinsamen WLAN oder Hotspot. Steht
   nach RETRY noch nichts, rufen sich beide gegenseitig an und fragen dafür auch STUN nach ihrer Adresse im Internet. So klappt es auch aus
   verschiedenen Netzen und mit Browsern, die nur in einer der beiden Rollen einen Weg finden. Ist auf beiden
   Geräten „Über Server verbinden“ an, öffnen sie dann auch den Umweg aus umweg.js, er braucht gar keinen direkten Weg. Die erste Leitung, die steht, gilt.
   Schweigt eine Leitung, sucht der Gast schon eine neue, während die alte noch offen bleibt. Was ankommen muss, wiederholt er, bis der Host es bestätigt.
   Der Host führt das Rennen und schickt jede Sekunde den ganzen Stand. Geht eine Nachricht verloren, stimmt spätestens
   der nächste Stand wieder. Start und Ende sind feste Zeitpunkte auf der Uhr des Hosts. Jedes Gerät rechnet sie einmal auf
   seine eigene Uhr um, zählt dann selbst und stellt auch den Ablauf selbst fest. Es gibt kein Startsignal, das zu spät
   kommen könnte. */
/* Was ein Spiel zu jedem Mitspieler zusätzlich führt, steht in GAME.extra. Zusammen spielen nur gleiche Fassungen.
   In den Rennen spielt jedes Gerät für sich und meldet nur seinen Stand. Führt dagegen der Host das ganze Spiel, sagt GAME, wie: deal() legt zu Beginn den Stand an, er liegt in room.game. tell(game, id) sucht heraus, was das Gerät von id davon sehen darf.
   act(id, m) bekommt, was jemand über net.act tut. joined(player) und left(player) melden, wer dazukommt und wer geht. Mit late darf man auch in ein laufendes Spiel hinein. seats und countdown: Plätze im Raum und Wartezeit vor dem Start, wenn sie anders sind als sonst. */
const SERVER = "wss://0.peerjs.com/peerjs", PREFIX = `${GAME.id}-`, VERSION = GAME.version, SEATS = GAME.seats || 6, MISSED = 6, QUIET = 3, COUNTDOWN = 5000, GRACE = 1200, ALONE = 5000;
const SEARCH = 30, RETRY = 2500; // So viele Sekunden sucht ein Gast die Lobby, nach so vielen Millisekunden folgt der zweite Versuch
/* STUN nennt einem Gerät seine Adresse im Internet. Mehr als die sieht der Server dabei nicht. */
const STUN = [{urls: "stun:stun.cloudflare.com:3478"}];
/* Seit Android 17 darf Chrome erst dann mit Geräten im eigenen WLAN oder Hotspot sprechen, wenn man „Geräte in der Nähe“ erlaubt hat. Direktverbindungen scheitern sonst still. Nach der Erlaubnis fragt Chrome nur bei einem gewöhnlichen
   Aufruf im eigenen Netz, deshalb diese Adressen. Gesperrt ist immer nur der Bereich, in dem das Gerät selbst liegt, also braucht es aus jedem der drei privaten Bereiche eine. Dort ist niemand, und ins Internet führen sie nicht. */
const NEIGHBOURS = ["192.168.255.253", "172.31.255.253", "10.255.255.253"];
const askNearby = () => { if (/^Android (\d+)/.exec(device)?.[1] >= 17) for (const ip of NEIGHBOURS) fetch(`https://${ip}/`, {mode: "no-cors"}).catch(() => {}); };
/* Was höchstens ankommen darf, sonst ist es keine Nachricht des Spiels: Zeichen vom Gast und vom Host, Nachrichten eines Gastes und Anrufe je Sekunde, Wege je Leitung */
const GUEST_SIZE = 8e3, HOST_SIZE = 25e4, MOST_HEARD = 120, MOST_CALLS = 50, MOST_WAYS = 60;
const randomId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
const newPass = () => randomId().slice(0, 6); // Losung der Einladung
const newCode = () => String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0");
const cleanName = n => String(n ?? "").replace(/\s+/g, " ").trim().slice(0, 12);
const cleanPet = p => typeof p === "string" && Object.hasOwn(PETS, p) ? p : GAME.pet;

/* Prüft, was über den Vermittler hereinkommt, bevor es jemand anfasst */
const isGuest = new RegExp(`^${PREFIX}gast-[\\da-f]{24}$`), isCall = p => typeof p?.connectionId === "string" && /^dc_[\da-f]{24}$/.test(p.connectionId) && (p.sdp === undefined || typeof p.sdp?.sdp === "string" && p.sdp.sdp.length < 2e4);

/* Betriebssystem und Browser für die Fehlermeldung, sofern der Browser sie nennt. Sie werden nur angezeigt. */
let device = "";
navigator.userAgentData?.getHighEntropyValues(["platformVersion"]).then(d => { device = `${d.platform} ${parseInt(d.platformVersion) || ""} ${d.brands.map(b => `${b.brand} ${b.version}`).find(b => /^(?!Chromium|.*Not).*\w/.test(b)) || ""}`.trim(); }).catch(() => {});

/* Meldet das Gerät beim Vermittler an. Wer sich mit demselben Schlüssel noch einmal meldet, bekommt seinen Platz sofort zurück, auch wenn die alte Verbindung dort noch als offen gilt. */
function signal(id, key, on) {
  const ws = new WebSocket(`${SERVER}?key=peerjs&id=${id}&token=${key}&version=1.5.5`); let beat;
  ws.onmessage = e => { if (typeof e.data !== "string" || e.data.length > 5e4) return; const m = parse(e.data); if (m.type === "OPEN") beat = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000); on(m); };
  ws.onclose = () => { clearInterval(beat); on({type: "CLOSED"}); };
  // Der Server trennt jeden, dessen Nachricht nicht wie die der PeerJS-Bibliothek aufgebaut ist.
  return {send: (type, dst, payload) => { if (ws.readyState === 1) ws.send(JSON.stringify({type, payload: {...payload, type: "data"}, dst})); },
    close: () => { clearInterval(beat); ws.onclose = ws.onmessage = null; ws.close(); }};
}
/* Eine Leitung zum anderen Gerät. say(type, inhalt) geht über den Vermittler, got(channel) meldet den Kanal, sobald es ihn gibt. far: mit STUN. metadata: was mit dem Angebot mitgeht. Beim Gast, wie lange der Host mit allem Weiteren warten soll, dazu Raum und öffentlicher Schlüssel für den Umweg, wenn sein Schalter an ist. Beim Host, ob seiner an ist, und sein öffentlicher Schlüssel.
   Gefundene Wege gehen einzeln hinterher, niemand wartet, bis alle beisammen sind. */
function wire(say, far, got, metadata) {
  const pc = new RTCPeerConnection({iceServers: far ? STUN : []}), mine = [], theirs = [], ways = [0, 0]; let told = null; // ways: Zahl der eigenen Wege und der des anderen
  const tell = candidate => say("CANDIDATE", {candidate});
  pc.onicecandidate = ({candidate: c}) => { if (!c?.candidate) return; ways[0]++; if (told) tell(c); else mine.push(c); };
  async function describe(type, description) {
    await pc.setLocalDescription(await description); await new Promise(done => setTimeout(done, 250)); // Die ersten Wege passen noch hinein
    if (pc.signalingState === "closed") return;
    told = () => say(type, {sdp: {type: pc.localDescription.type, sdp: pc.localDescription.sdp}, ...(type === "OFFER" && {metadata, label: "rennen", reliable: true, serialization: "json"})});
    told(); mine.forEach(tell);
  }
  return {
    ways, call() { got(pc.createDataChannel("rennen")); return describe("OFFER", pc.createOffer()); },
    async take(type, {sdp, candidate}) {
      if (type === "CANDIDATE") { if (typeof candidate?.candidate !== "string" || ++ways[1] > MOST_WAYS) return; if (pc.remoteDescription) await pc.addIceCandidate(candidate); else theirs.push(candidate); return; }
      if (type === "OFFER") { // Safari sucht beim Abnehmen nur nach Wegen, wenn es selbst schon einen Kanal angelegt hat. Er bleibt leer.
        pc.createDataChannel("still"); pc.ondatachannel = e => { if (e.channel.label === "rennen") got(e.channel); };
      } else if (pc.signalingState !== "have-local-offer") return; // Antwort auf ein wiederholtes Angebot
      await pc.setRemoteDescription({type: type.toLowerCase(), sdp: String(sdp?.sdp)});
      for (const c of theirs.splice(0)) pc.addIceCandidate(c).catch(() => {});
      if (type === "OFFER") await describe("ANSWER", pc.createAnswer());
    },
    again: () => told?.(), close: () => pc.close()
  };
}
/* Ruft work jede Sekunde auf und sofort, wenn die Seite wieder zu sehen ist. away: Das Gerät hat dazwischen geschlafen oder das Netz gewechselt. */
function pulse(work) {
  let last = Date.now(); const run = () => { const now = Date.now(), away = now - last > 4000; last = now; work(away); }, seen = () => { if (!document.hidden) run(); }, online = () => { last = 0; run(); };
  const timer = setInterval(run, 1000); document.addEventListener("visibilitychange", seen); addEventListener("pageshow", seen); addEventListener("online", online);
  return () => { clearInterval(timer); document.removeEventListener("visibilitychange", seen); removeEventListener("pageshow", seen); removeEventListener("online", online); };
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
  const own = detour.pair(); let calls = 0; me = 0; askNearby();
  room = saved?.room || {phase: "lobby", options: cleanOptions(settings), players: [{id: 0, token, name: name || T.player(1), pet, score: 0, count: 0, ...GAME.extra()}], game: null, winners: []};
  room.code = saved?.code || newCode(); room.pass ??= newPass(); room.players.forEach(p => { p.online = p.id === 0; }); room.players[0].pet = pet;
  const seat = () => [...Array(SEATS).keys()].find(id => !room.players.some(p => p.id === id));
  const snapshot = you => ({type: "state", you, phase: room.phase, options: room.options, game: room.game && GAME.tell ? GAME.tell(room.game, you) : room.game, winners: room.winners, why: room.why,
    now: Date.now(), startsAt: room.startsAt, endsAt: room.endsAt, heard: room.players.find(p => p.id === you)?.heard, players: room.players.map(({token, missed, heard, ...p}) => p)});
  /* Über den Server geht der Stand nur, wenn sich etwas geändert hat, sonst alle fünf Sekunden. Dass wir noch da sind, sagt die Antwort auf die Frage nach der Uhr. */
  const share = () => {
    for (const p of peers) if (p.player) {
      const s = snapshot(p.player.id); if (p.dc?.relay) { const key = JSON.stringify({...s, now: 0}); if (key === p.told && Date.now() - p.at < 5000) continue; p.told = key; p.at = Date.now(); }
      post(p.dc, s);
    }
  };
  const change = () => { remember({role: "host", code: room.code, token, room}); share(); apply(); };
  const dismiss = (peer, reason) => { post(peer.dc, {type: "no", reason, version: VERSION}); peer.player = null; asking = asking.filter(a => a !== peer); setTimeout(() => drop(peer), 600); };
  function drop(peer) {
    peers.delete(peer); asking = asking.filter(a => a !== peer); peer.dc?.close(); peer.wire?.close(); peer.player = null; // Als weg gilt erst, wer MISSED Sekunden schweigt
  }
  function seated(peer, player) {
    for (const old of [...peers]) if (old !== peer && old.player === player) { old.player = null; drop(old); }
    peer.player = player; player.missed = 0; player.online = true; player.gone = false; if (room.phase === "race") GAME.joined?.(player); change();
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
    if (++peer.heard > MOST_HEARD) return drop(peer); peer.missed = 0; if (peer.player) { peer.player.missed = 0; peer.player.online = true; }
    if (Number.isSafeInteger(m.serial) && peer.player) { if (m.serial <= peer.player.heard) return; peer.player.heard = m.serial; } // Schon gehört, der Gast wiederholt es nur
    if (m.type === "hello" && !peer.token) {
      for (const old of [...peers]) if (old !== peer && old.src === peer.src) drop(old); // Der Gast hat sich für diese Leitung entschieden
      peer.token = String(m.token); peer.name = cleanName(m.name); peer.pet = cleanPet(m.pet);
      const known = room.players.find(p => p.id && p.token === peer.token);
      if (m.version !== VERSION) return dismiss(peer, "version"); if (GAME.lang !== m.lang) return dismiss(peer, "language");
      if (known) { known.pet = peer.pet; return seated(peer, known); }
      if (room.phase === "race" && !GAME.late) return dismiss(peer, "running");
      if (seat() === undefined || asking.length > 7) return dismiss(peer, "full");
      for (const old of asking) if (old.token === peer.token) drop(old); // Wer noch wartet und neu anruft, fragt nicht zweimal
      asking.push(peer); peer.invited = m.pass === room.pass; if (peer.invited && room.phase !== "done") return self.admit(peer);
      post(peer.dc, {type: "ask"}); apply();
    } else if (m.type === "clock") post(peer.dc, {type: "clock", t: m.t, now: Date.now()});
    else if (m.type === "me" && peer.player) progress(peer.player, m);
    else if (m.type === "act") { if (peer.player && room.phase === "race") GAME.act?.(peer.player.id, m); }
    else if (m.type === "ready") { if (peer.player && room.phase === "lobby" && peer.player.ready !== !!m.ready) { peer.player.ready = !!m.ready; change(); } }
    else if (m.type === "pet") { peer.pet = cleanPet(m.pet); if (peer.player && peer.player.pet !== peer.pet) { peer.player.pet = peer.pet; change(); } }
    else if (m.type === "bye") {
      const p = peer.player; drop(peer);
      if (p) { p.gone = true; p.online = false; if (room.phase === "race") GAME.left?.(p); if (room.phase === "lobby") room.players = room.players.filter(x => x !== p); if (!decided()) change(); } else apply();
    }
  }
  /* Neue Leitung zu einem Gast. src: seine Kennung beim Vermittler, id: die der Leitung */
  function attach(peer, channel) { peer.dc = channel; channel.onmessage = e => { if (peers.has(peer) && typeof e.data === "string" && e.data.length < GUEST_SIZE) heard(peer, parse(e.data)); }; channel.onclose = () => { if (net === self && peers.has(peer)) { drop(peer); apply(); } }; }
  function connect(src, id, far, metadata) {
    const peer = {src, id, missed: 0, heard: 0}; peers.add(peer);
    peer.wire = wire((type, payload) => link.send(type, src, {...payload, connectionId: id}), far, channel => attach(peer, channel), metadata); return peer;
  }
  const joined = src => net !== self || [...peers].some(p => p.src === src && p.dc?.readyState === "open");
  function relay(src, m, pair) { const line = detour.open(m.room, pair, m.key, 0), peer = {src, id: m.room, missed: 0, heard: 0, wire: line}; peers.add(peer); line.onopen = () => { if (peers.has(peer)) attach(peer, line); }; }
  function called({type, src, payload}) {
    if (!isGuest.test(src) || !isCall(payload) || type === "OFFER" && ++calls > MOST_CALLS) return;
    const id = String(payload.connectionId), m = payload.metadata, known = [...peers].find(p => p.src === src && p.id === id);
    if (known) { if (type === "OFFER") known.wire.again(); else known.wire.take(type, payload).catch(() => {}); return; }
    if (type !== "OFFER") return;
    if (peers.size >= 40) { const old = [...peers].find(p => !p.dc); if (!old) return; drop(old); }
    const again = [...peers].some(p => p.src === src); for (const p of [...peers]) if (p.src === src && p.missed > 3 && !p.wire.relay && p.dc?.readyState !== "open") drop(p); // Frühere Versuche desselben Gastes
    const peer = connect(src, id, again); peer.since = [...peers].find(p => p.src === src && p.since)?.since || Date.now(); peer.server = !!m?.room; peer.wire.take(type, payload).catch(() => drop(peer));
    setTimeout(async () => {
      const pair = viaServer && await own; if (joined(src)) return;
      const back = connect(src, `dc_${randomId()}`, true, {server: !!pair, ...(pair && {key: pair.key})}); back.wire.call().catch(() => drop(back));
      if (pair && detour.isRoom(m?.room) && detour.isKey(m.key) && ![...peers].some(p => p.id === m.room)) relay(src, m, pair);
    }, again ? 0 : Math.min(whole(m?.wait ?? RETRY), RETRY));
  }
  function listen() {
    clearTimeout(timer); link?.close();
    link = signal(PREFIX + room.code, token, m => {
      if (m.type === "OPEN") { opened = true; tries = 0; self.ready = true; change(); }
      else if (m.type === "ID-TAKEN" && !opened && tries++ < 8) { room.code = newCode(); listen(); }
      else if (/^(OFFER|ANSWER|CANDIDATE)$/.test(m.type) && m.src && m.payload) called(m);
      else if (m.type === "EXPIRE") { for (const p of [...peers]) if (p.src === m.src && !p.dc) drop(p); } // Der Gast ist schon wieder weg
      else if (/^(CLOSED|ID-TAKEN|ID-TAKEOVER|ERROR)$/.test(m.type)) {
        link.close(); self.ready = false;
        if (!opened) return quit(T.noServer);
        timer = setTimeout(listen, 3000); apply(); // Code behalten, damit alle zurückfinden
      }
    });
  }
  /* Nach einer Pause, etwa zum Verschicken des Codes, gilt die Anmeldung beim Vermittler oft nicht mehr. */
  const stop = pulse(away => {
    if (away) { listen(); detour.renew(); } calls = 0; for (const p of peers) p.heard = 0;
    for (const p of room.players) if (p.id && ++p.missed > MISSED) p.online = false;
    for (const p of [...peers]) if (++p.missed > (p.dc ? 15 : SEARCH)) drop(p);
    share(); apply();
  });
  const referee = setInterval(() => {
    if (room.phase !== "race" || Date.now() < room.endsAt + GRACE) return;
    finish(best(room.players), room.players.some(p => p.finish) ? "goal" : "time");
  }, 200);
  const self = net = {
    host: true, ready: false, change, finish, switched() { if (!viaServer) for (const p of [...peers]) if (p.wire.relay) drop(p); apply(); }, /* Kommt gerade jemand nicht herein? Dann true oder false, je nachdem, ob sein Schalter an ist */
    stuck: () => { const p = [...peers].find(p => p.since < Date.now() - 5000 && !joined(p.src)); return p && p.server; }, ways: () => [...peers].filter(p => p.player).map(p => [p.player, !!p.dc.relay]).sort(([a], [b]) => a.id - b.id), asking: () => asking, act: m => GAME.act?.(0, m),
    admit(peer) {
      asking = asking.filter(a => a !== peer); const id = seat();
      if (id === undefined) return dismiss(peer, "full");
      const player = {id, token: peer.token, name: peer.name || T.player(id + 1), pet: peer.pet, score: 0, count: 0, ...GAME.extra()};
      room.players.push(player); room.players.sort((a, b) => a.id - b.id); seated(peer, player);
    },
    refuse(peer) { dismiss(peer, "refused"); apply(); },
    remove(player) { const peer = [...peers].find(p => p.player === player); room.players = room.players.filter(p => p !== player); if (room.phase === "race") GAME.left?.(player); if (peer) dismiss(peer, "removed"); room.pass = newPass(); change(); }, // Die alte Einladung öffnet dann nicht mehr von selbst
    start() {
      if (unready().length || room.players.length < 2) return;
      if (!GAME.late) for (const p of [...asking]) dismiss(p, "running");
      room.players = room.players.filter(p => !p.gone); room.players.forEach(p => Object.assign(p, {score: 0, count: 0, ...GAME.extra(), finish: 0, ready: false}));
      room.game = {id: randomId(), seed: crypto.getRandomValues(new Int32Array(1))[0], ...GAME.deal?.()}; room.winners = [];
      room.startsAt = Date.now() + (GAME.countdown ?? COUNTDOWN); room.endsAt = room.startsAt + room.options.minutes * 60000; room.phase = "race"; change();
    },
    lobby() { room.players = room.players.filter(p => !p.gone); for (const p of room.players) p.ready = false; room.phase = "lobby"; for (const p of [...asking]) if (p.invited) self.admit(p); change(); },
    pet() { room.players[0].pet = pet; change(); },
    report: m => progress(room.players[0], m),
    close() { stop(); clearInterval(referee); clearTimeout(timer); link.close(); for (const p of peers) post(p.dc, {type: "bye"}); setTimeout(() => peers.forEach(p => p.wire?.close()), 400); }
  };
  listen(); apply();
}

/* pass: die Losung aus einer Einladung */
function enterLobby(code, name, token = randomId(), pass) {
  const dst = PREFIX + code, lines = new Map(); let link, dc, line, first, missed = 0, known = false, admitted = false, timer, since = Date.now(), attempt = 0, clock = null, push;
  let opened = false, waited = 0, sign = "", relayed = false, theirs, register = null; // Stand der Suche. sign: was der Vermittler gemeldet hat, "none" oder "answered". relayed: Ein Server für den Umweg war erreichbar. theirs: was der Host zum Umweg sagt, null bei einer alten Fassung
  let number = Date.now(), open = []; // Was der Host noch nicht bestätigt hat. Die Nummern steigen auch nach dem Neuladen weiter
  const tell = m => { m = {...m, serial: ++number}; open = [...open.slice(-19), m]; post(dc, m); };
  room = {phase: "connect", code, players: [], options: cleanOptions(), winners: []}; me = -1; askNearby();
  /* Beendet die Suche. Die Leitung, die gerade gilt, bleibt. */
  function settle() { attempt++; clearTimeout(timer); link?.close(); for (const [k, l] of lines) if (l !== line) { l.close(); lines.delete(k); } link = first = register = null; }
  /* known: Der Host hat uns schon einmal gehört. Dann suchen wir weiter, statt aufzugeben. */
  function failed(message) {
    if (!known) return quit(message); if (Date.now() - since > 6e5) return quit(T.hostGone);
    settle(); timer = setTimeout(search, 1500);
  }
  function search() {
    settle(); const id = `${PREFIX}gast-${randomId()}`, key = randomId(), mine = attempt, current = () => net === self && mine === attempt;
    const meeting = randomId(), delay = self.relay ? 0 : known ? 1000 : RETRY; let own = null; theirs = undefined; const made = detour.pair().then(p => { own = p; }); opened = relayed = false; waited = 0; sign = "";
    /* Sobald ein Kanal offen ist, gilt er, außer die bisherige Leitung hat sich inzwischen wieder gemeldet. */
    function use(l, channel) {
      const ready = () => {
        if (!current()) { if (dc !== channel) l.close(); return; }
        if (dc) dc.onclose = dc.onmessage = null; dc = channel; line = l; self.relay = !!channel.relay; settle(); missed = 0;
        channel.onclose = () => { if (net !== self || dc !== channel) return; line = dc = null; if (known) search(); else failed(T.hostBroke); };
        post(dc, {type: "hello", name, pet, token, pass, version: VERSION, lang: GAME.lang});
      };
      channel.onopen = ready; channel.onmessage = e => { if (net === self && dc === channel && typeof e.data === "string" && e.data.length < HOST_SIZE) heard(parse(e.data)); }; if (channel.readyState === "open") ready();
    }
    function dial(connection, far) { const w = wire((type, payload) => link?.send(type, dst, {...payload, connectionId: connection}), far, channel => use(w, channel), {wait: delay, ...(viaServer && own && {room: meeting, key: own.key})}); lines.set(connection, w); return w; }
    /* Ruft den Host an. Bei jedem weiteren Mal ganz von vorn, denn inzwischen kann eine Erlaubnis oder ein anderes Netz dazugekommen sein. */
    function call(far) { if (!current()) return; if (far) for (const [k, l] of lines) if (l !== line && l.age > 3) { l.close(); lines.delete(k); } first = dial(`dc_${randomId()}`, far); first.call().catch(() => { if (current() && !far) failed(T.failed); }); }
    const relay = () => { if (viaServer && own && theirs?.server === true && detour.isKey(theirs.key) && !lines.has(meeting)) { const l = detour.open(meeting, own, theirs.key, 1); lines.set(meeting, l); use(l, l); } };
    push = () => { for (const l of lines.values()) if (!l.relay) l.age = (l.age || 0) + 1; if (waited && waited % 6 === 0 && sign === "answered") call(true); relay(); };
    register = () => {
      link?.close(); clearTimeout(timer);
      link = signal(id, key, m => {
        if (!current()) return;
        const p = m.payload || {}, w = lines.get(p.connectionId);
        if (m.type === "OPEN" && opened) first?.again();
        else if (m.type === "OPEN") { opened = true; made.then(() => call(false)); }
        else if (m.type === "EXPIRE") { if (!sign) { sign = "none"; advise(); } }
        else if (m.type === "CLOSED") { if (opened) timer = setTimeout(register, 1000); else failed(trouble()); }
        else if (m.src !== dst || !isCall(p) || lines.size > 12) return;
        else if (w) {
          if (m.type === "ANSWER" && sign !== "answered") { sign = "answered"; waited = 0; advise(); setTimeout(call, RETRY, true); }
          w.take(m.type, p).catch(() => {});
        } else if (m.type === "OFFER") { theirs = p.metadata ?? null; sign = "answered"; relay(); dial(p.connectionId, true).take(m.type, p).catch(() => {}); }
      });
    };
    register();
  }
  /* Was der Suche gerade im Weg steht. Es erscheint erst als Hinweis und zuletzt als Grund, warum es nicht ging. Dahinter steht zum Abfotografieren, welcher Schritt geklappt hat und welcher nicht. */
  function trouble(last) {
    if (sign === "none") return T.noLobby; const count = i => [...lines.values()].reduce((n, l) => Math.max(n, l.ways?.[i] || 0), 0);
    const why = !opened ? T.noServer : !sign ? T.silent : theirs === null ? T.reasons.oldHost : last ? `${T.notFound} ${serverNeed()}` : T.notFound;
    return `${why} ${T.steps({server: opened, host: !!sign, mine: count(0), theirs: count(1), relay: !viaServer ? "off" : theirs?.server === false ? "hostOff" : relayed ? "silent" : "no", device: `${GAME.id} ${VERSION}${device && `, ${device}`}`})}`;
  }
  function advise() { const text = !known && (sign === "none" || waited >= 8) ? trouble() : ""; if (room.hint !== text) { room.hint = text; apply(); } }
  const askClock = () => post(dc, {type: "clock", t: Date.now()});
  /* Abstand zur Uhr des Hosts. Die schnellste Antwort ist die genaueste. */
  function setClock(m) {
    const now = Date.now(), trip = now - m.t;
    if (trip >= 0 && Number.isFinite(m.now) && (!clock || trip <= clock.trip || now - clock.at > 30000)) clock = {trip, at: now, offset: m.now + trip / 2 - now};
  }
  function heard(m) {
    missed = 0; since = Date.now(); if (register) settle(); // Die alte Leitung geht doch noch
    if (self.lost) { self.lost = false; apply(); }
    if (m.type === "clock") return setClock(m);
    if (m.type === "ask") { known = true; room.phase = "ask"; room.hint = ""; apply(); }
    else if (m.type === "no") quit(T.reasons[m.reason === "version" ? m.version > VERSION ? packs.sprache ? "old" : "oldPage" : "oldHost" : m.reason] || T.noEntry);
    else if (m.type === "bye") quit(T.hostClosed);
    else if (m.type === "state" && Array.isArray(m.players) && ["lobby", "race", "done"].includes(m.phase)) {
      const now = Date.now(), fixed = room.startsAt && room.game?.id === m.game?.id, own = t => t - (clock ? clock.offset : m.now - now); // Einmal umgerechnet bleibt der Zeitpunkt fest
      if (!admitted) { known = admitted = true; remember({role: "guest", code, token, name}); usedInvite(); for (let i = 0; i < 6; i++) setTimeout(askClock, i * 150); }
      open = open.filter(o => !(o.serial <= m.heard)); me = m.you;
      room = {code, phase: m.phase, options: cleanOptions(m.options), game: m.game, winners: m.winners || [], why: m.why, startsAt: fixed ? room.startsAt : own(m.startsAt), endsAt: fixed ? room.endsAt : own(m.endsAt),
        players: m.players.filter(p => Number.isInteger(p?.id) && p.id >= 0 && p.id < SEATS).slice(0, SEATS).map(p => ({id: p.id, name: cleanName(p.name), pet: cleanPet(p.pet), score: whole(p.score), count: whole(p.count), ...GAME.extra(p), online: !!p.online, gone: !!p.gone, ready: !!p.ready, finish: whole(p.finish)}))};
      apply(); self.report(progressNow());
    }
  }
  const stop = pulse(away => {
    // Der Host schweigt nach dem Ablauf: Ergebnis selbst aus dem letzten bekannten Stand bilden, bis er wieder da ist
    if (room.phase === "race" && Date.now() > room.endsAt + ALONE) { const mine = room.players.find(p => p.id === me); if (mine) Object.assign(mine, GAME.mine()); room = {...room, phase: "done", winners: best(room.players), why: "alone"}; apply(); }
    if (away) { since = Math.max(since, Date.now() - 5e5); detour.renew(); } // Wer lange weg war, bekommt trotzdem noch Zeit zurückzufinden
    askClock(); for (const m of open) post(dc, m); missed = away && dc ? Math.max(missed + 1, QUIET) : missed + 1; relayed ||= detour.up();
    if (known && missed > MISSED && !self.lost) { self.lost = true; apply(); }
    if (register) {
      if (++waited > (known ? 12 : SEARCH)) return failed(trouble(true)); advise();
      if (away || !opened && waited % 6 === 0) register(); else if (sign !== "answered" && waited % 3 === 0) first?.again(); push?.(); // Hängt die Anmeldung, hilft oft ein neuer Versuch
    } else if (dc && missed > QUIET) { if (known) search(); else if (missed > MISSED) failed(T.silent); }
  });
  const self = net = {host: false, lost: false, relay: false, hostSwitch: () => theirs ? theirs.server === true : undefined, switched() { if (!viaServer && line?.relay) { line.close(); line = dc = null; self.relay = false; search(); } else if (register) push(); apply(); }, report: m => post(dc, {type: "me", ...m}), act: m => tell({...m, type: "act"}), pet: () => tell({type: "pet", pet}), prepare: on => tell({type: "ready", ready: on}),
    close() { stop(); clearTimeout(timer); post(dc, {type: "bye"}); attempt++; link?.close(); setTimeout(() => { for (const l of lines.values()) l.close(); }, 400); }};
  search(); apply();
}
function quit(message = "") {
  net?.close(); net = room = null; remember(null); leaveRace();
  $("error").textContent = message; $("error").hidden = !message; showHome();
}
