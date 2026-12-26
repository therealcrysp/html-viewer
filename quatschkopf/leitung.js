"use strict";
/* ---------- Leitung ----------
   Ein einziges Gerät führt das Spiel: das des Hosts, allein das eigene. Es achtet auf die Zeit, öffnet die Nachrichten nacheinander und spielt für die automatischen Kontakte mit.
   t ist alles, was es dafür braucht, ein einfaches Objekt, das sich speichern lässt. g: der Stand nach regeln.js. limit: Sekunden zum Schreiben, 0 ohne Frist. easy: Allein drängt niemand.
   since: Seitdem läuft die Phase. until: Dann geht es spätestens weiter, 0 heißt nie. span: So lange ist die ganze Frist. plans: was die Kontakte noch vorhaben, [{at, id, do, …}]. says: ihre Sprüche nach der Runde. slow: für wen das Handy selbst geschrieben hat.
   off: seit wann jemand nicht erreichbar ist. nudge: wer zuletzt angestupst wurde. */
const PACE = {think: 25, choose: 45, rest: 8, away: 20}; // Sekunden: Frage aussuchen, anpinnen, danach freuen, und nach so langer Stille wartet niemand mehr
/* Was die Kontakte lustig finden. So viel ist ihnen eine Kartengruppe wert, alle anderen nichts. Wer sie kennt, kann ihnen etwas Passendes schicken. */
const TASTES = {
  oma: {food: 4, family: 3, daily: 2, wisdom: 1}, chef: {work: 5, dodge: 2, daily: 1}, kevin: {party: 4, body: 3, sound: 3, animals: 2}, olga: {love: 4, family: 2, phone: 2, food: 1},
  herbert: {food: 3, party: 3, home: 2, wisdom: 2}, schmitz: {home: 4, dodge: 2, daily: 2, dark: 1}, unbekannt: {odd: 4, dark: 3, phone: 2}, horst: {odd: 2, work: 2, phone: 3, sound: 2}
};
const Lead = (() => {
  const random = (from = 0, to = 1) => from + Rules.random() * (to - from), mix = Rules.shuffled, pick = list => list[Math.floor(random(0, list.length))], soon = (from, to) => Date.now() + 1000 * random(from, to), who = (g, id) => g.cast.find(p => p.id === id);
  const KINDS = Object.keys(BOTS), contact = kind => ({id: 10 + KINDS.indexOf(kind), name: "", pet: "", bot: kind});
  const wait = (t, seconds) => { t.since = Date.now(); t.span = Math.round(seconds * 1000); t.until = seconds ? t.since + t.span : 0; };

  /* people: die Menschen, {id, name, pet}. bots: so viele Kontakte kommen dazu, oder eine Liste, welche. Zu dritt muss man mindestens sein. */
  function open({people, bots = 0, goal, wild, limit = 0, used, easy = false}) {
    const count = Math.min(Rules.MOST - people.length, Math.max(bots, Rules.LEAST - people.length)), kinds = Array.isArray(bots) ? bots : mix(KINDS).slice(0, Math.max(0, count)), cast = [...people, ...kinds.map(contact)];
    const t = {g: Rules.create({cast, goal, wild, used, first: easy ? pick(cast.filter(p => p.bot)).id : pick(people).id, title: Math.floor(random(0, T.groups.length))}), limit, easy, until: 0, span: 0, plans: [], says: [], said: [], slow: [], off: {}, nudge: null}; enter(t); return t;
  }
  /* Was in einer neuen Phase ansteht */
  function enter(t) {
    const {g} = t, admin = who(g, g.admin), idle = admin.gone || admin.away, plan = (from, to, deed) => t.plans.push({at: soon(from, to), r: g.round, ...deed});
    t.plans = t.plans.filter(p => p.do === "laugh" && g.phase === "choose"); wait(t, 0);
    if (g.phase === "ask") { t.says = []; t.slow = []; if (admin.bot) plan(1.6, 3, {id: admin.id, do: "ask", n: Math.floor(random(0, g.offer.length))}); else if (!t.easy) wait(t, PACE.think); }
    else if (g.phase === "write") { wait(t, t.limit); for (const p of Rules.missing(g)) if (p.bot) plan(2.5, 13, {id: p.id, do: "write"}); hurry(t); }
    else if (g.phase === "open") wait(t, 1.3);
    else if (g.phase === "choose") { if (admin.bot) plan(2.6, 4.4, {id: admin.id, do: "choose"}); else if (idle || !t.easy) wait(t, idle ? 5 : PACE.choose); }
    else if (g.phase === "pinned") { let at = 1.3; for (const p of mix(Rules.seated(g).filter(p => p.bot && random() < .55)).slice(0, 2)) { plan(at, at + .8, {id: p.id, do: "say"}); at += 1.7; } if (!t.easy || admin.bot) wait(t, PACE.rest); }
  }
  /* Fehlen nur noch Kontakte, beeilen sie sich. */
  function hurry(t) { if (Rules.missing(t.g).every(p => p.bot)) for (const p of t.plans) if (p.do === "write") p.at = Math.min(p.at, soon(.8, 3.4)); }
  /* Zu zweit fehlt jemand: Dann springt ein Kontakt ein. */
  function fill(t) { const {g} = t; while (Rules.seated(g).length < Rules.LEAST) { const kind = pick(KINDS.filter(k => !g.cast.some(p => p.bot === k && !p.gone))); if (!kind) return; const p = contact(kind); Rules.join(g, p); if (g.phase === "write") t.plans.push({at: soon(1.5, 5), r: g.round, id: p.id, do: "write"}); } }
  /* Nach jeder Änderung: Sind alle Nachrichten da? Und beginnt eine neue Phase? */
  function settle(t, phase, round) { const {g} = t; if (g.phase === "write") Rules.gather(g); if (g.phase !== phase || g.round !== round) enter(t); else if (g.phase === "write") hurry(t); return true; }

  /* So lustig findet ein Kontakt das. Selbst Geschriebenes mag jeder. */
  const likes = (kind, cards) => cards.reduce((sum, c) => sum + (typeof c === "string" ? 3 : TASTES[kind]?.[CARDS[c].kind === "sound" ? "sound" : CARDS[c].group] || 0), 0) / cards.length;
  const FITS = {thing: ["thing"], photo: ["thing"], place: ["thing"], rename: ["thing"], line: ["line"], voice: ["sound", "line"]};
  function writes(g, p) { const fits = FITS[ASKS[g.ask].kind], score = c => likes(p.bot, [c]) + (!fits ? 0 : fits.includes(CARDS[c].kind) ? 4 : -2) + random(0, 2.2); return g.hands[p.id].map(c => [score(c), c]).sort((a, b) => b[0] - a[0]).slice(0, Rules.needOf(g.ask)).map(([, c]) => c); }
  function chooses(g, p) { const score = i => likes(p.bot, g.sent[g.order[i]]) + 1.3 * (g.laughs[i]?.length || 0) + random(0, 3.5); return g.order.map((_, i) => [score(i), i]).sort((a, b) => b[0] - a[0])[0][1]; }
  /* So lange bleibt eine Nachricht stehen, bis sich die nächste öffnet */
  const readTime = cards => Math.min(4.5, cards.reduce((sum, c) => sum + (CARDS[c]?.kind === "sound" ? 1.6 : .024 * cardText(c).length), 1.3));
  function reveal(t) {
    const {g} = t; if (!Rules.reveal(g)) return false; const n = g.shown - 1, cards = g.sent[g.order[n]]; if (g.phase === "open") wait(t, readTime(cards));
    for (const p of Rules.seated(g)) if (p.bot && p.id !== g.admin && p.id !== g.order[n] && random() < .12 + .12 * likes(p.bot, cards)) t.plans.push({at: soon(.7, 2.6), r: g.round, id: p.id, do: "laugh", n, on: true}); return true;
  }

  /* Alles, was jemand tun kann. m.r ist die Runde, zu der es gehört: Wer es wegen einer schlechten Verbindung zweimal schickt, tut es trotzdem nur einmal. */
  const DEEDS = {
    ask: ({g}, id, m) => Rules.ask(g, id, m.n), send: ({g}, id, m) => Rules.send(g, id, m.cards), recall: ({g}, id) => Rules.recall(g, id), swap: ({g}, id, m) => who(g, id)?.swaps === m.n && Rules.swap(g, id),
    laugh: ({g}, id, m) => Rules.laugh(g, id, m.n, !!m.on), pin: ({g}, id, m) => Rules.pin(g, id, m.n), open: (t, id, m) => id === t.g.admin && m.n === t.g.shown && reveal(t), next: ({g, easy, since}, id) => (easy || id === g.admin) && Date.now() - since > 1500 && Rules.next(g), // Erst dürfen sich alle freuen
    nudge: (t, id, m) => { const now = Date.now(), p = who(t.g, m.n); if (!who(t.g, id) || !p || p.bot || p.gone || m.n === id || now - (t.nudge?.at || 0) < 2000 || !waitsFor(t.g).includes(m.n)) return false; t.nudge = {to: m.n, by: id, at: now}; return true; }
  };
  /* Auf wen gerade alle warten */
  const waitsFor = g => g.phase === "write" ? Rules.missing(g).map(p => p.id) : g.phase === "ask" || g.phase === "choose" ? [g.admin] : [];
  function perform(t, id, m) { const {phase, round} = t.g; if (!Object.hasOwn(DEEDS, m?.do) || m.r !== round || !DEEDS[m.do](t, id, m)) return false; return settle(t, phase, round); }
  /* Ein Kontakt tut, was er sich vorgenommen hat. */
  function plays(t, {id, r, ...m}) {
    const {g} = t, p = who(g, id); if (!p || p.gone || r !== g.round) return false;
    if (m.do === "say") { const lines = T.bots[p.bot].says, free = lines.map((_, i) => `${p.bot} ${i}`).filter(s => !t.said.includes(s)), s = pick(free.length ? free : [`${p.bot} 0`]); t.said.push(s); t.says.push({by: id, n: +s.split(" ")[1]}); return true; }
    if (m.do === "write") return !g.sent[id] && perform(t, id, {do: "send", r, cards: writes(g, p)}); if (m.do === "choose") return perform(t, id, {do: "pin", r, n: chooses(g, p)}); return perform(t, id, {...m, r});
  }
  /* Die Frist ist um. */
  function late(t) {
    const {g} = t, {phase, round} = g; t.until = 0;
    if (phase === "ask") Rules.ask(g, g.admin, 0);
    else if (phase === "write") for (const p of Rules.missing(g)) { t.slow.push(p.id); Rules.send(g, p.id, mix(g.hands[p.id]).slice(0, Rules.needOf(g.ask))); } // Wer nichts geschickt hat, dessen Handy schreibt in der Hosentasche selbst
    else if (phase === "open") reveal(t); else if (phase === "choose") Rules.auto(g); else if (phase === "pinned") Rules.next(g);
    return settle(t, phase, round);
  }
  /* Läuft mehrmals in der Sekunde. online(id) sagt, wer erreichbar ist. Ergibt true, wenn sich etwas geändert hat. */
  function tick(t, online = () => true) {
    const {g} = t, now = Date.now(); let moved = false; if (g.phase === "over") return false;
    for (const p of g.cast) if (!p.bot && !p.gone) { if (online(p.id)) delete t.off[p.id]; else t.off[p.id] ??= now; const away = now - (t.off[p.id] ?? now) > PACE.away * 1000; if (away !== p.away) { p.away = away; moved = true; } }
    if (moved) absent(t);
    for (const p of [...t.plans]) if (p.at <= now && t.plans.includes(p)) { t.plans.splice(t.plans.indexOf(p), 1); moved = plays(t, p) || moved; }
    if (t.until && now >= t.until) moved = late(t); return moved;
  }
  /* Jemand fehlt oder ist wieder da. Ohne Admin entscheidet bald die Gruppe. */
  function absent(t) { const {g} = t, {phase, round} = g, admin = who(g, g.admin); fill(t); if ((admin.gone || admin.away) && ["ask", "choose"].includes(phase)) t.until = Math.min(t.until || Infinity, Date.now() + 4000); return settle(t, phase, round); }
  /* Wer dazukommt, kann gleich mitschreiben und bekommt dafür genug Zeit. */
  function join(t, p) { const {g} = t, {phase, round} = g; Rules.join(g, p); delete t.off[p.id]; if (phase === "write" && t.until && !g.sent[p.id]) t.until = Math.max(t.until, Date.now() + 25000); return settle(t, phase, round); }
  function leave(t, id) { const {g} = t, {admin} = g; Rules.leave(g, id); if (g.phase === "over") return true; if (g.admin === admin) return absent(t); fill(t); enter(t); return true; } // Fehlte der Admin bei der Frage, ist schon die nächste Person dran

  /* Was das Gerät von id zu sehen bekommt */
  const look = (t, id) => ({...Rules.viewFor(t.g, id), left: t.until ? Math.max(0, t.until - Date.now()) : 0, span: t.span, says: t.says, slow: t.slow, nudge: t.nudge?.to === id ? [t.nudge.by, t.nudge.at % 1e6] : null});
  /* Prüft, was der Host geschickt hat. */
  function readLook(v) {
    const view = Rules.readView(v); if (!view) return null; for (const p of view.cast) if (!KINDS.includes(p.bot)) p.bot = ""; const list = l => Array.isArray(l) ? l.slice(0, 12) : [], known = id => view.cast.find(p => p.id === id);
    return {...view, left: Math.min(whole(v.left), 6e5), span: Math.min(whole(v.span), 6e5), says: list(v.says).filter(s => Number.isInteger(s?.n) && T.bots[known(s.by)?.bot]?.says[s.n]).map(({by, n}) => ({by, n})), slow: list(v.slow).filter(known), nudge: list(v.nudge).length === 2 && known(v.nudge[0]) ? [v.nudge[0], whole(v.nudge[1])] : null};
  }
  const winners = ({g}) => { const top = Math.max(...g.cast.map(p => p.pins)); return g.cast.filter(p => p.pins === top).map(p => p.id); };
  return {open, perform, tick, join, leave, look, readLook, waitsFor, winners, KINDS};
})();
