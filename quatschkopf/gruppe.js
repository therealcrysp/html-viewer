"use strict";
/* ---------- Zusammen spielen ----------
   Der Host führt den ganzen Chat, siehe leitung.js. Die anderen schicken ihm, was sie tun, und bekommen zurück, was sie sehen dürfen. Hier steht, was lobby.js und verbindung.js dafür brauchen. */
const OPTIONS = {
  goal: {label: T.goalLabel, start: 5, values: [3, 5, 7, 10].map(n => [n, String(n)])}, limit: {label: T.limitLabel, start: 60, values: [[30, T.seconds(30)], [60, T.seconds(60)], [90, T.seconds(90)], [0, T.noLimit]]},
  bots: {label: T.botsLabel, start: 0, values: [0, 1, 2, 3].map(n => [n, String(n)])}, wild: {label: T.wildLabel, start: true, values: [[true, T.on], [false, T.off]]},
  minutes: {start: 600, values: [[600]]} // Ein Chat hat kein Zeitlimit
};
let settings = null, solo = false; // solo: allein mit den Kontakten
const progressNow = () => ({}), PILES = `${GAME.id}-ablage`;
/* Der Ablagestapel überlebt das Spiel: Was gestern dran war, kommt heute zuletzt. Mit neuen Karten beginnt er von vorn, weil sich ihre Nummern ändern. */
const oldPiles = () => { let k = {}; try { k = parse(localStorage.getItem(PILES)); } catch (e) {} return k.version === GAME.version ? k : {}; }, keepPiles = t => { try { localStorage.setItem(PILES, JSON.stringify({version: GAME.version, ...Rules.leftovers(t.g)})); } catch (e) {} };
/* Nach jeder Änderung auf dem Gerät des Hosts */
function moved() { const t = room.game.table; if (t.g.phase !== "over") return net.change(); keepPiles(t); net.finish(Lead.winners(t), "goal"); }
/* pending: Was ein Gast getan hat, zeigt sein Handy sofort, auch wenn der Host es noch nicht bestätigt hat. Bleibt die Bestätigung aus, schickt er es noch einmal. */
let pending = null;
const settled = (v, m) => m.r !== v.round || ({ask: v.phase !== "ask", send: v.phase !== "write" || v.sent.length > 0, recall: v.phase !== "write" || !v.sent.length, swap: v.phase !== "write" || v.swaps !== m.n, laugh: v.list[m.n]?.laughed === m.on, pin: v.phase !== "choose", open: v.phase !== "open" || v.list.length > m.n, next: v.phase !== "pinned"}[m.do] ?? true);
const foresee = (v, m) => m.do === "send" ? {...v, sent: m.cards, hand: v.hand.filter(c => !m.cards.includes(c)), total: v.total + 1} : m.do === "recall" ? {...v, sent: [], hand: [...v.hand, ...v.sent.filter(Number.isInteger)], total: Math.max(0, v.total - 1)} : m.do === "laugh" ? {...v, list: v.list.map((x, i) => i === m.n ? {...x, laughed: m.on, laughs: Math.max(0, x.laughs + (m.on ? 1 : -1))} : x)} : v;
function lookNow() {
  if (solo) return own && Lead.look(own, 0); if (!room?.game) return null; if (net?.host) return Lead.look(room.game.table, 0); const v = Lead.readLook(room.game.view); if (!v || !pending) return v;
  if (settled(v, pending.m)) { pending = null; return v; } if (Date.now() - pending.at > 1700 * (pending.tries + 1) && !net?.lost) { if (++pending.tries > 6) { pending = null; return v; } net.act(pending.m); } return foresee(v, pending.m);
}
/* Alles, was man im Chat tun kann, läuft hier durch. m.do: siehe DEEDS in leitung.js */
function act(m) {
  if (!seen) return; m = {...m, r: seen.round}; if (solo) { if (own && Lead.perform(own, 0, m)) soloMoved(); return; } if (!net || room?.phase !== "race") return;
  if (!net.host) pending = {m, at: Date.now(), tries: 0}; net.act(m); if (!net.host) show(lookNow());
}
/* Wer mit dem Code anklopft, während der Chat schon läuft, erscheint über der Zeile zum Schreiben. */
function drawKnocks() { const asking = net?.host && room.phase === "race" ? net.asking() : []; if ($("under").previousElementSibling !== $("requests") && !$("invite").open) $("under").before($("requests")); showRequests(asking); }
Object.assign(GAME, {
  face, home() { noteSolo(); if (!$("sample-chat").firstChild) sample(false); },
  showing() { const put = (id, ...kinds) => $(id).firstElementChild.replaceChildren(...kinds.map(([n, k]) => face(n, k))); put("multi-go", [0, "gurke"], [1, "ente"], [2, "toast"]); put("solo-go", [3, "oma"], [4, "kevin"], [5, "chef"]); put("be-host", [6, "teekanne"]); put("be-guest", [7, "socke"]); $("wait").innerHTML = mascot("wink"); },
  deal: () => ({table: Lead.open({...room.options, people: room.players.map(({id, name, pet}) => ({id, name, pet})), used: oldPiles()})}), tell: ({id, table}, you) => ({id, view: Lead.look(table, you)}),
  act(id, m) { const t = room.game?.table; if (t && Lead.perform(t, id, m)) moved(); }, joined({id, name, pet}) { const t = room.game?.table; if (t) Lead.join(t, {id, name, pet}); }, left({id}) { const t = room.game?.table; if (t) Lead.leave(t, id); },
  enter() { solo = false; race = {id: room.game.id}; pending = null; openChat(); awake(); }, leave() { closeChat(); $("code-card").after($("requests")); }, forget() {},
  render() { if (room.phase === "race" || room.phase === "done") { show(lookNow()); drawKnocks(); $("net").hidden = !net?.lost; } },
  tick() { const t = net?.host && room.game.table; if (t && Lead.tick(t, id => room.players.find(p => p.id === id)?.online)) moved(); else drawClock(); },
  result() { if (seen) showEnd(seen, race.id); }, applause() {}
});

/* ---------- Wer ist in der Gruppe? ---------- */
function openInfo() {
  const v = seen; if (!v) return; $("info-title").textContent = titleOf(v);
  $("roster").replaceChildren(...v.cast.filter(p => !p.gone).map(p => {
    const row = make("div", `row p${p.id % 8}`), text = make("span", "name", nameOf(p) + (isMe(p) ? T.youTag : "")), pins = make("b", "count"), laughs = make("b", "count"); if (p.bot) text.append(make("small", "", T.bots[p.bot].likes)); else if (p.away) text.append(make("small", "", T.offline));
    laughs.innerHTML = LAUGHART; laughs.append(p.laughs); laughs.setAttribute("aria-label", T.laughs(p.laughs)); pins.innerHTML = PINART; pins.append(p.pins); pins.setAttribute("aria-label", T.pins(p.pins)); row.append(faceOf(p), text, laughs, pins);
    if (!solo && net?.host && !p.bot && !isMe(p)) { const b = button("", "out", async () => { if (!await confirmed(T.kickAsk(nameOf(p)), T.kickIt)) return; const r = room?.players.find(x => x.id === p.id); if (r) net.remove(r); shut($("info")); }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'; b.setAttribute("aria-label", T.kick(nameOf(p))); row.append(b); }
    return row;
  }));
  $("info-note").textContent = solo ? T.whoNote : T.nudgeNote; $("info-invite").hidden = solo || !net?.host; $("info").showModal(); $("info").scrollTop = 0;
}
$("group").onclick = openInfo; $("info-invite").onclick = () => { $("info").close(); openInvite(); };
