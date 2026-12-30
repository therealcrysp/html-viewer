"use strict";
/* Zusammen spielen: Der Gastgeber führt den Stand, siehe leitung.js. Hier steht, was lobby.js und verbindung.js dafür brauchen. */
const OPTIONS = {
  bots: {label: T.botsLabel, start: 0, values: [0, 1, 2, 3].map(n => [n, String(n)])},
  minutes: {start: 600, values: [[600]]} // Eine Partie hat kein Zeitlimit
};
let settings = null, solo = false, endTimer = 0;
const progressNow = () => ({});

/* Nach jeder Änderung auf dem Gerät des Gastgebers */
function moved() {
  const t = room.game.table;
  if (t.g.phase !== "over") return net.change();
  net.finish(Lead.winners(t), "goal");
}
function lookNow() {
  if (solo) return own && own.g;
  if (!room?.game) return null;
  if (net?.host) return room.game.table.g;
  return Lead.readLook(room.game.view) ?? seen;
}
const table = () => room.game?.table;

Object.assign(GAME, {
  face,
  home() { noteSolo(); },
  showing() {
    const put = (id, ...kinds) => $(id).firstElementChild.replaceChildren(...kinds.map(([n, k]) => face(n, k)));
    put("multi-go", [0, "katze"], [1, "krone"], [2, "hase"]); put("solo-go", [3, "brille"], [1, "pirat"], [0, "koch"]);
    put("be-host", [2, "krone"]); put("be-guest", [3, "hase"]); $("wait").replaceChildren(face(0));
  },
  deal: () => ({table: Lead.open({bots: room.options.bots, people: room.players.map(({id, name, pet}) => ({id, name, pet}))})}),
  tell: ({id, table}) => ({id, view: Lead.look(table)}),
  act(id, m) { const t = table(); if (t && Lead.perform(t, id, m)) moved(); },
  joined({id}) { const t = table(); if (t) Lead.back(t, id); },
  left({id}) { const t = table(); if (t) Lead.leave(t, id); },
  enter() { solo = false; race = {id: room.game.id}; openGame(); awake(); },
  leave() { endTimer = 0; closeGame(); },
  forget() {},
  render() { if (room.phase === "race" || room.phase === "done") { showGame(lookNow()); $("net").hidden = !net?.lost; } },
  tick() { const t = net?.host && table(); if (t && Lead.tick(t, id => room.players.find(p => p.id === id)?.online)) moved(); },
  result() {
    if ($("result").open) { showEnd(seen, race.id); return; }
    if (endTimer || !seen) return;
    /* Erst die Fahrt zu Ende zeigen, dann die Siegerehrung */
    const id = race.id;
    endTimer = 1;
    quiet().then(() => setTimeout(() => { endTimer = 0; if (race?.id === id && seen?.phase === "over") showEnd(seen, id); }, 600));
  },
  applause() {}
});
