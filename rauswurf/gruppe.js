"use strict";
/* Zusammen spielen: Der Gastgeber führt den Stand, siehe leitung.js. Hier steht, was lobby.js und verbindung.js dafür brauchen. */
const RULES = [["classic", T.classic], ["russian", T.russian]];
const OPTIONS = {
  rule: {label: T.ruleLabel, start: "classic", values: RULES},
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

/* In der Lobby zählt die vergebene Farbe, nicht der Wunsch am Ende der Figur */
function seatFace(id, kind) {
  const i = room?.players.findIndex(p => p.id === id) ?? -1;
  return face(i >= 0 && /[0-3]$/.test(kind) ? Lead.paint(room.players)[i] : id, kind);
}
/* In der Lobby zeigen die Farbfelder die eigene vergebene Farbe und sperren die der anderen, sonst den Wunsch */
function showHues() {
  const seats = room?.phase === "lobby" ? room.players : [], tints = Lead.paint(seats), mine = seats.findIndex(p => p.id === me);
  /* War der angekommene Wunsch schon vergeben, wird die erhaltene Farbe zum Wunsch, sonst nähme sie ein Späterer weg.
     Gespeichert bleibt nur die selbst gewählte. */
  if (net && mine >= 0 && tints[mine] !== hue && seats[mine].pet.endsWith(hue)) { hue = tints[mine]; showPet(); net.pet(); return; }
  for (const input of document.querySelectorAll(".hues input")) {
    const tint = +input.value, lobby = mine >= 0 && !!input.closest("#pet-card");
    input.checked = tint === (lobby ? tints[mine] : hue);
    input.disabled = lobby && tints.some((t, i) => t === tint && i !== mine);
  }
}
new MutationObserver(showHues).observe($("people"), {childList: true});
document.querySelectorAll(".hues").forEach((box, n) => {
  T.colors.forEach((name, tint) => {
    const label = make("label"), input = make("input"), swatch = make("span");
    input.type = "radio"; input.name = `hue${n}`; input.value = tint; input.setAttribute("aria-label", name);
    swatch.append(make("i", `p${tint}`), make("b", "", name)); label.append(input, swatch); box.append(label);
    input.onchange = () => { hue = tint; try { localStorage.setItem(HUE, hue); } catch (e) {} showPet(); if (net) { net.pet(); apply(); } };
  });
});

Object.assign(GAME, {
  face: seatFace,
  home() { noteSolo(); },
  showing() {
    /* Die eigene Figur trägt die gewählte Farbe, auch in der Auswahl; so findet lobby.js den angehakten Knopf */
    pet = dressed(pet);
    for (const input of document.querySelectorAll(".pets input")) {
      input.value = dressed(input.value);
      input.nextElementSibling.querySelector(".face").className = `face p${hue}`;
    }
    const put = (id, ...kinds) => $(id).firstElementChild.replaceChildren(...kinds.map(([n, k]) => face(n, k)));
    put("multi-go", [0, "krabbe"], [1, "papagei"], [2, "schildkroete"]); put("solo-go", [3, "schildkroete"], [1, "krabbe"], [0, "papagei"]);
    put("be-host", [2, "papagei"]); put("be-guest", [3, "krabbe"]); $("wait").replaceChildren(face(hue));
    showHues();
  },
  deal: () => ({table: Lead.open({bots: room.options.bots, rule: room.options.rule, people: room.players.map(({id, name, pet}) => ({id, name, pet}))})}),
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
