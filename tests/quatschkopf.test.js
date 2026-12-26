/* Regeln und Karten von Quatschkopf ohne Browser prüfen: node --test tests/quatschkopf.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read, packOf} = require("./laden.js");
const {T} = packOf(["gemeinsam/sprache/*.js", "quatschkopf/karten/*.js"], "de");
/* Alles, was die Regeln brauchen, mit Zufall aus einer Startzahl */
function table(seed = 1) {
  const x = new Function("T", "whole", "cleanName", `${read("quatschkopf/karten.js")}; ${read("quatschkopf/regeln.js")}; return {ASKS, CARDS, Rules, cardText}`)(T, n => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0, n => String(n ?? "").slice(0, 12)); let s = seed;
  x.Rules.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return x;
}
const people = (n, bots = 0) => [...Array(n + bots).keys()].map(i => i < n ? {id: i, name: `Person ${i}`, pet: "toast"} : {id: 10 + i - n, name: `Bot ${i}`, pet: "", bot: "oma"});
/* Alle schicken das, was choose aussucht, dann öffnet sich alles */
const answerAll = (x, g, choose = hand => hand) => { for (const p of x.Rules.missing(g)) assert.ok(x.Rules.send(g, p.id, choose(x.Rules.handFor(g, p.id), p).slice(0, x.Rules.needOf(g.ask)))); assert.ok(x.Rules.gather(g)); while (g.phase === "open") x.Rules.reveal(g); };
const playRound = (x, g, choose) => { assert.ok(x.Rules.ask(g, g.admin, 0)); answerAll(x, g, choose); assert.ok(x.Rules.pin(g, g.admin, Math.floor(x.Rules.random() * g.order.length))); };

test("Der Stapel reicht für viele Runden, auch ohne die frechen Karten", () => {
  const {ASKS, CARDS} = table(); assert.ok(ASKS.length >= 200 && CARDS.length >= 450, `${ASKS.length} Fragen, ${CARDS.length} Antworten`); for (const wild of [false, true]) assert.ok(["thing", "line"].every(half => CARDS.filter(c => c.half === half && (!c.wild || wild)).length > 7 * 8 * 2) && ASKS.filter(c => !c.wild || wild).length > 3 * 40);
});

test("Keine Karte gibt es doppelt, und jede passt in eine Sprechblase", () => {
  const {ASKS, CARDS} = table(), plain = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  for (const list of [ASKS, CARDS]) { const seen = new Map(); for (const {text} of list) { assert.ok(!seen.has(plain(text)), `„${text}“ gibt es schon als „${seen.get(plain(text))}“`); seen.set(plain(text), text); } }
  for (const {text} of [...ASKS, ...CARDS]) assert.doesNotMatch(text, /\b(?:Kind(?!er?garten)|Baby|Enkel|Schul(?!d)|Klassen)/, `Freche Karten kommen zu jeder Frage, deshalb keine Kinder: ${text}`);
  for (const {text} of CARDS) assert.ok(text.length >= 2 && text.length <= 62 && text === text.trim(), text); for (const {text} of ASKS) assert.ok(text.length >= 12 && text.length <= 78, text);
  for (const {text, kind} of ASKS) if (kind !== "pair") assert.match(text, /[?!:]$/, text);
  for (const {text, kind} of CARDS) if (kind === "line" && !/[\p{Extended_Pictographic}\ufe0f]$/u.test(text)) assert.match(text, /[.?!)]$|^(?:Gesendet von|LG |Wie macht man hier)/, text); else if (kind === "thing") assert.match(text, /^[\p{Lu}\d]/u, text);
});

test("Dinge klingen als Ding und als Fund richtig: kein „Ein Hund“, denn man findet „einen Hund“", () => {
  const male = /^(?:Der|Ein|Kein|Mein) (?!\S*(?:chen|lein)\b)(?:\S*er |\S*e )?(?:Hund|Mann|Kuchen|Fisch|Schuh|Hut|Tisch|Stuhl|Brief|Käse|Apfel|Kaffee|Tee|Wein|Schrank|Ofen|Baum|Ring|Anruf|Film|Witz|Traum|Zahn|Bart|Bauch|Sarg|Kater|Hamster|Drucker|Wecker|Schlüssel|Koffer|Computer|Fernseher|Pullover|Mantel|Vogel|Affe|Bär|Löwe|Igel|Dackel)\b/;
  for (const {text, kind} of table().CARDS) if (kind === "thing") { assert.doesNotMatch(text, /^Der /, text); assert.doesNotMatch(text, male, text); assert.doesNotMatch(text, /^(?:Omas|Opas|Mamas|Papas|Kevins|Tante Olgas|Onkel Herberts) \S+er [A-ZÄÖÜ]/, text); }
});

test("Dinge stehen auf Fragen immer richtig da: keine beginnt mit einem Wort, das einen anderen Fall oder eine Person verlangt", () => {
  for (const {text, half} of table().ASKS) if (half === "thing") assert.doesNotMatch(text, /(?:^|[.!:] )(?:Wer|Wem|Wen|Wann|Warum|Wovor|Womit|Wovon|Wozu|Wo|Mit) /, text);
});

test("Jede Karte liegt immer genau einmal irgendwo, auch über viele Spiele und mit allem, was passieren kann", () => {
  const x = table(7), {Rules: R} = x; let used = {}, rounds = 0;
  for (let game = 0; game < 40; game++) {
    const g = R.create({cast: people(3 + game % 4, game % 3), goal: 3 + game % 5, wild: game % 4 > 0, used, first: game % 3}); assert.ok(R.valid(g));
    for (let guard = 0; g.phase !== "over"; guard++, rounds++) {
      assert.ok(guard < 90); assert.ok(R.ask(g, g.admin, guard % g.offer.length)); assert.ok(R.valid(g));
      if (guard % 4 === 1) { const p = R.missing(g)[0], before = R.handFor(g, p.id), rest = g.hands[p.id].filter(c => !before.includes(c)), now = p.swaps > 0; assert.equal(R.swap(g, p.id), now); if (now) assert.ok(!g.hands[p.id].some(c => before.includes(c))); assert.ok(rest.every(c => g.hands[p.id].includes(c)), "Die andere Hälfte bleibt"); assert.ok(R.valid(g)); }
      if (guard % 5 === 2) { const p = R.missing(g).at(-1); R.leave(g, p.id); assert.ok(R.valid(g)); R.join(g, p); assert.equal(g.hands[p.id].length, 2 * R.HAND); assert.ok(R.valid(g)); }
      if (guard % 6 === 3 && g.cast.length < 8) { R.join(g, {id: 20 + guard, name: "Neu", pet: "toast"}); assert.ok(R.valid(g)); }
      const p = R.missing(g)[0], first = R.handFor(g, p.id).slice(0, R.needOf(g.ask)); assert.ok(R.send(g, p.id, first)); assert.ok(R.valid(g)); assert.ok(R.recall(g, p.id)); assert.ok(R.valid(g)); assert.equal(g.hands[p.id].length, 2 * R.HAND);
      answerAll(x, g); assert.ok(R.valid(g)); assert.ok(R.pin(g, g.admin, 0)); assert.ok(R.next(g)); assert.ok(R.valid(g)); for (const c of g.cast) if (g.phase !== "over" && !c.gone) assert.equal(new Set(g.hands[c.id]).size, 2 * R.HAND);
    }
    used = R.leftovers(g); const seen = new Set(used.cards); assert.ok(g.cards.draw.every(c => !seen.has(c))); assert.ok(g.log.length && g.cast.some(p => p.pins === g.goal));
  }
  assert.ok(rounds > 300);
});

test("Abgelegte Karten kommen erst wieder, wenn der Nachziehstapel leer ist, und auch dann nicht sofort", () => {
  const x = table(3), {Rules: R} = x, g = R.create({cast: people(6), goal: 999}), born = new Map(); let turn = 0, mixed = 0, soonest = Infinity;
  for (; mixed < 4; turn++) {
    const before = g.cards.draw.length, held = new Map(g.cast.map(p => [p.id, new Set(g.hands[p.id])])), out = new Set(g.cards.used); playRound(x, g, hand => [...hand].reverse()); for (const c of Object.values(g.sent).flat()) born.set(c, turn); const late = [...born].filter(([, t]) => t === turn).map(([c]) => c);
    R.next(g); const drawn = g.cast.flatMap(p => g.hands[p.id].filter(c => !held.get(p.id).has(c))); if (g.cards.draw.length > before) mixed++; else for (const c of drawn) assert.ok(!out.has(c) && !late.includes(c), "Aus dem Ablagestapel wird nicht gezogen"); for (const c of drawn) if (born.has(c)) soonest = Math.min(soonest, turn - born.get(c));
  }
  assert.ok(turn > 150, `${turn} Runden`); assert.ok(soonest >= 4, `Frühestens nach ${soonest} Runden wieder da`);
});

test("Was gestern dran war, liegt heute auf dem Ablagestapel", () => {
  const x = table(5), {Rules: R} = x, g = R.create({cast: people(5), goal: 3}); while (g.phase !== "over") { playRound(x, g); R.next(g); }
  const used = R.leftovers(g), seen = new Set(used.cards), today = R.create({cast: people(5), used}); assert.ok(used.cards.length > 40 && used.asks.length > 8); assert.ok(R.valid(today)); for (const h of Object.values(today.hands)) for (const c of h) assert.ok(!seen.has(c)); for (const a of today.offer) assert.ok(!used.asks.includes(a));
  assert.ok(R.valid(R.create({cast: people(3), used: {asks: [1, 1, -4, "x", 99999], cards: "Unsinn"}}))); const all = R.create({cast: people(8), used: {asks: x.ASKS.map((_, i) => i), cards: x.CARDS.map((_, i) => i)}}); assert.ok(R.valid(all)); assert.equal(all.hands[7].length, 14);
});

test("Ohne freche Karten taucht keine auf", () => {
  const x = table(9), g = x.Rules.create({cast: people(4), goal: 9, wild: false}); while (g.phase !== "over") { for (const c of [...Object.values(g.hands).flat(), ...g.cards.draw]) assert.ok(!x.CARDS[c].wild); for (const a of g.offer) assert.ok(!x.ASKS[a].wild); playRound(x, g); x.Rules.next(g); }
});

test("Zu jeder Frage sieht man sieben Karten, und alle passen. Jede Auswahl hat drei verschiedene Arten von Fragen", () => {
  const x = table(11), g = x.Rules.create({cast: people(7), goal: 12}); for (let i = 0; g.phase !== "over"; i++) { assert.equal(new Set(g.offer.map(a => x.ASKS[a].kind)).size, 3); assert.deepEqual(x.Rules.viewFor(g, g.admin ? 0 : 1).hand, []);
    playRound(x, g, (hand, p) => { const {kind, half} = x.ASKS[g.ask]; assert.deepEqual(x.Rules.viewFor(g, p.id).hand, hand); assert.equal(hand.length, 7); assert.ok(hand.every(c => x.CARDS[c].half === half), kind); const wrong = g.hands[p.id].find(c => !hand.includes(c)); assert.ok(!x.Rules.send(g, p.id, [wrong, hand[0]].slice(0, x.Rules.needOf(g.ask))), "Was nicht passt, geht nicht hinaus"); return hand; }); x.Rules.next(g); }
});

test("Erst wenn alle geschickt haben, öffnen sich die Nachrichten, einzeln und in zufälliger Reihenfolge", () => {
  const orders = new Set();
  for (let seed = 1; seed < 60; seed++) {
    const x = table(seed), {Rules: R} = x, g = R.create({cast: people(5), first: 0}); assert.equal(g.admin, 0); assert.ok(!R.gather(g)); while (R.needOf(g.offer[0]) > 1) g.offer.push(g.offer.shift()); R.ask(g, 0, 0); assert.ok(!R.reveal(g));
    for (const p of [1, 2, 3, 4]) { assert.ok(!R.gather(g), "Es fehlt noch jemand"); assert.equal(R.viewFor(g, 0).list.length, 0); assert.ok(R.send(g, p, [R.handFor(g, p)[0]])); } assert.ok(R.gather(g)); orders.add(g.order.join(""));
    for (let i = 1; i <= 4; i++) { assert.ok(!R.pin(g, 0, 0), "Angepinnt wird erst, wenn alles offen ist"); assert.ok(R.reveal(g)); assert.equal(R.viewFor(g, 2).list.length, i); assert.equal(R.viewFor(g, 2).total, 4); } assert.equal(g.phase, "choose");
  }
  assert.ok(orders.size > 18, `${orders.size} verschiedene Reihenfolgen`);
});

test("Kein Gerät erfährt zu viel: fremde Karten, ungeöffnete Nachrichten und Absender bleiben geheim", () => {
  const x = table(21), {Rules: R} = x, g = R.create({cast: people(5), first: 0}); while (R.needOf(g.offer[0]) > 1) g.offer.push(g.offer.shift());
  const own = R.viewFor(g, 0), other = R.viewFor(g, 1); assert.equal(own.offer.length, 3); assert.deepEqual(other.offer, []); assert.deepEqual(other.hand, []); R.ask(g, 0, 0); assert.deepEqual(R.viewFor(g, 1).hand, R.handFor(g, 1));
  const secret = "ganz geheim"; R.send(g, 1, [secret]); R.send(g, 2, [R.handFor(g, 2)[0]]); const seen = JSON.stringify(R.viewFor(g, 3)); assert.ok(!seen.includes(secret)); assert.ok(R.viewFor(g, 3).cast[1].sent && !R.viewFor(g, 3).cast[4].sent); assert.deepEqual(R.viewFor(g, 1).sent, [secret]); assert.equal(R.viewFor(g, 3).total, 2);
  for (const id of [0, 3, 4]) { const v = JSON.stringify(R.viewFor(g, id)), foreign = g.hands[(id + 1) % 5 || 1]; assert.ok(!v.includes(JSON.stringify(foreign).slice(1, -1))); for (const k of ["draw", "used", "hands", "order"]) assert.ok(!v.includes(`"${k}"`), k); }
  R.send(g, 3, [R.handFor(g, 3)[0]]); R.send(g, 4, [R.handFor(g, 4)[0]]); R.gather(g); R.reveal(g); const v = R.viewFor(g, 0); assert.equal(v.list.length, 1); assert.equal(v.list[0].by, undefined); assert.ok(!("by" in v.list[0])); assert.equal(v.list[0].mine, false); while (g.phase === "open") R.reveal(g);
  assert.equal(R.viewFor(g, 1).list.filter(m => m.mine).length, 1); assert.ok(R.viewFor(g, 0).list.every(m => !("by" in m))); R.pin(g, 0, 2); assert.deepEqual(R.viewFor(g, 0).list.map(m => m.by), g.order); assert.equal(R.viewFor(g, 0).best, 2);
});

test("Nur wer dran ist, darf etwas tun, und nur mit den eigenen Karten", () => {
  const x = table(33), {Rules: R} = x, g = R.create({cast: people(4), first: 2}); while (R.needOf(g.offer[0]) > 1) g.offer.push(g.offer.shift());
  assert.ok(!R.ask(g, 1, 0) && !R.ask(g, 2, 3) && !R.ask(g, 2, -1)); assert.ok(!R.send(g, 1, [R.handFor(g, 1)[0]])); assert.ok(R.ask(g, 2, 0)); assert.ok(!R.ask(g, 2, 0));
  assert.ok(!R.send(g, 2, [R.handFor(g, 2)[0]]), "Der Admin schreibt nicht mit"); for (const bad of [[R.handFor(g, 0)[0]], [], R.handFor(g, 1).slice(0, 2), null, [null], ["   "], [-1], [1.5]]) assert.ok(!R.send(g, 1, bad)); assert.ok(R.send(g, 1, [R.handFor(g, 1)[3]])); assert.ok(!R.send(g, 1, [R.handFor(g, 1)[0]])); assert.ok(!R.swap(g, 1), "Nach dem Schicken tauscht man nicht mehr"); assert.ok(!R.swap(g, 2));
  assert.ok(R.send(g, 0, ["  selbst\n\u202Egeschrieben " + "x".repeat(99)])); assert.equal(g.sent[0][0].length, R.LONG); assert.match(g.sent[0][0], /^selbst geschriebenx?/); assert.equal(g.cast[0].jokers, 0); assert.ok(R.recall(g, 0)); assert.equal(g.cast[0].jokers, 1); R.send(g, 0, ["Witz"]); assert.ok(R.send(g, 3, [R.handFor(g, 3)[0]])); assert.ok(R.gather(g)); assert.ok(!R.recall(g, 0));
  assert.ok(!R.laugh(g, 0, 0, true), "Noch nichts zu sehen"); while (g.phase === "open") R.reveal(g); const mine = g.order.indexOf(0); assert.ok(!R.laugh(g, 0, mine, true), "Nicht über sich selbst"); const other = (mine + 1) % 3; assert.ok(R.laugh(g, 0, other, true)); assert.ok(!R.laugh(g, 0, other, true), "Einmal genügt"); assert.equal(R.viewFor(g, 0).list[other].laughed, true); assert.equal(R.viewFor(g, 1).list[other].laughs, 1); assert.ok(R.laugh(g, 0, other, false)); assert.equal(R.viewFor(g, 1).list[other].laughs, 0); assert.ok(!R.laugh(g, 2, 0, true), "Der Admin pinnt"); for (const n of [7, -1, .5, "0"]) assert.ok(!R.laugh(g, 0, n, true));
  assert.ok(!R.pin(g, 1, 0) && !R.pin(g, 2, 3) && !R.pin(g, 2, -1)); assert.ok(R.pin(g, 2, mine)); assert.ok(!R.pin(g, 2, 0)); assert.equal(g.cast[0].pins, 1); R.next(g); assert.equal(g.admin, 3); assert.ok(R.valid(g));
});

test("Admin ist man reihum, unter Menschen bleiben sie unter sich", () => {
  const x = table(41), {Rules: R} = x, g = R.create({cast: people(3, 2), goal: 99, first: 1}), who = []; for (let i = 0; i < 7; i++) { who.push(g.admin); playRound(x, g); R.next(g); } assert.deepEqual(who, [1, 2, 0, 1, 2, 0, 1]);
  const solo = R.create({cast: people(1, 3), goal: 99, first: 10}), turns = []; for (let i = 0; i < 5; i++) { turns.push(solo.admin); playRound(x, solo); R.next(solo); } assert.deepEqual(turns, [10, 11, 12, 0, 10]);
  g.cast[1].away = true; const next = []; for (let i = 0; i < 4; i++) { next.push(g.admin); playRound(x, g); R.next(g); } assert.ok(!next.slice(1).includes(1), String(next)); g.cast[1].away = false;
});

test("Wer geht, hält niemanden auf: die Gruppe entscheidet, und fehlt der Admin bei der Frage, ist die nächste Person dran", () => {
  const x = table(51), {Rules: R} = x, g = R.create({cast: people(5), first: 0}); R.leave(g, 0); assert.equal(g.admin, 1); assert.equal(g.round, 1); assert.equal(g.phase, "ask"); assert.ok(R.valid(g)); while (R.needOf(g.offer[0]) > 1) g.offer.push(g.offer.shift()); R.ask(g, 1, 0); R.send(g, 2, [R.handFor(g, 2)[0]]); R.leave(g, 1); g.cast[4].away = true; assert.deepEqual(R.missing(g).map(p => p.id), [3]); R.send(g, 3, [R.handFor(g, 3)[0]]); assert.ok(R.gather(g)); while (g.phase === "open") R.reveal(g);
  const n = g.order.indexOf(3); R.laugh(g, 2, n, true); assert.ok(R.auto(g)); assert.equal(g.best, n); assert.equal(g.how, "group"); assert.equal(g.cast[3].pins, 1); R.next(g); assert.equal(g.admin, 2); assert.equal(g.cast[3].laughs, 1); assert.ok(R.valid(g)); assert.equal(g.hands[1].length, 0); R.join(g, {id: 1, name: "Wieder da", pet: "toast"}); assert.equal(g.hands[1].length, 14); assert.equal(g.cast.length, 5); assert.ok(R.valid(g));
});

test("Wird die Gruppe umbenannt, heißt sie danach wie die beste Antwort", () => {
  const x = table(61), {Rules: R, ASKS} = x, g = R.create({cast: people(4), first: 0, title: 3}), at = ASKS.findIndex(a => a.kind === "rename"); for (const pile of [g.asks.draw, g.asks.used, g.offer]) { const i = pile.indexOf(at); if (i >= 0) { pile[i] = g.offer[0]; g.offer[0] = at; break; } } assert.ok(R.valid(g)); assert.equal(g.named, null); R.ask(g, 0, 0); answerAll(x, g); R.pin(g, 0, 1); assert.equal(g.named, g.sent[g.order[1]][0]); assert.equal(g.title, 3);
});

test("Ein fremder Stand wird erst geprüft: Falsches fällt weg, Richtiges bleibt gleich", () => {
  const x = table(71), {Rules: R} = x, g = R.create({cast: people(5, 2), first: 0}); const same = () => { for (const id of [0, 1, 3]) { const v = R.viewFor(g, id), r = R.readView(JSON.parse(JSON.stringify(v))); assert.deepEqual({...r, list: r.list.map(({by, ...m}) => by === null ? m : {...m, by}), log: 0}, {...v, log: 0}); assert.equal(r.log.length, v.log.length); } };
  for (let i = 0; i < 3; i++) { same(); R.ask(g, g.admin, 0); same(); const p = R.missing(g)[0]; R.send(g, p.id, R.handFor(g, p.id).slice(0, R.needOf(g.ask))); same(); answerAll(x, g); same(); R.pin(g, g.admin, 0); same(); R.next(g); }
  for (const bad of [null, 5, "x", {}, {phase: "boese"}, {phase: "constructor"}]) assert.equal(R.readView(bad), null);
  const r = R.readView({phase: "open", round: -4, admin: "0", goal: 1e99, ask: 99999, offer: [1, "2", null, 4, 5, 6], total: 400, cast: [{id: 1, name: "x".repeat(99), pet: {}, pins: "9"}, null, {id: -1}, 7], list: [{cards: ["y".repeat(300), -1, 2]}, "x"], hand: {length: 9}, sent: "abc", log: [{ask: 1, list: [{cards: [1]}]}, {ask: -1}], best: 77, how: "<b>"});
  assert.deepEqual([r.round, r.admin, r.goal, r.ask, r.offer, r.total, r.best, r.how, r.hand, r.sent], [0, null, 0, null, [1], 8, null, "", [], []]); assert.equal(r.cast.length, 1); assert.equal(r.cast[0].name.length, 12); assert.equal(r.cast[0].pins, 0); assert.equal(r.list.length, 1); assert.equal(r.list[0].cards[0].length, 70); assert.equal(r.log.length, 1);
});

test("Ein beschädigter Spielstand fällt auf", () => {
  const x = table(81), {Rules: R} = x, g = R.create({cast: people(4)}), copy = change => { const c = JSON.parse(JSON.stringify(g)); change(c); return R.valid(c); }; assert.ok(copy(() => {}));
  for (const change of [c => c.cards.draw.pop(), c => c.hands[1].push(c.hands[2][0]), c => { c.cards.draw[0] = c.cards.draw[1]; }, c => { delete c.hands; }, c => { c.asks = null; }, c => { c.cast = []; }, c => c.cards.used.push("text"), c => { c.wild = false; }]) assert.ok(!copy(change), String(change));
});
