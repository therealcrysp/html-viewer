/* Die Leitung von Quatschkopf ohne Browser prüfen: node --test tests/quatschkopf.leitung.test.js
   Die Uhr stellt der Test selbst, damit ganze Spiele in einem Augenblick vorbei sind. */
const test = require("node:test"), assert = require("node:assert/strict"), {read, packOf} = require("./laden.js");
const {T} = packOf(["gemeinsam/sprache/*.js", "quatschkopf/sprache/*.js", "quatschkopf/karten/*.js"], "de"), BOTS = Object.fromEntries(Object.keys(T.bots).map(k => [k, []]));
function host(seed = 1) {
  const clock = {at: 1e12}, FakeDate = {now: () => clock.at}, x = new Function("T", "BOTS", "Date", "whole", "cleanName", `${read("quatschkopf/karten.js")}; ${read("quatschkopf/regeln.js")}; ${read("quatschkopf/leitung.js")}; return {ASKS, CARDS, Rules, Lead, PACE, TASTES}`)(T, BOTS, FakeDate, n => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0, n => String(n ?? "").slice(0, 12));
  let s = seed; x.Rules.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* Lässt die Uhr laufen, höchstens so viele Sekunden, und hält an, sobald until zutrifft. each läuft bei jedem Schritt. */
  const run = (t, seconds, until = () => false, online, each) => { for (let i = 0; i < seconds * 4; i++) { if (until()) return i / 4; clock.at += 250; each?.(); x.Lead.tick(t, online); assert.ok(x.Rules.valid(t.g)); } return until() ? seconds : -1; };
  return {...x, clock, run};
}
const people = n => [...Array(n).keys()].map(id => ({id, name: `Person ${id}`, pet: "toast"})), act = (x, t, id, m) => x.Lead.perform(t, id, {r: t.g.round, ...m});
const sendsAll = (x, t) => { for (const p of x.Rules.missing(t.g)) if (!p.bot) assert.ok(act(x, t, p.id, {do: "send", cards: x.Rules.handFor(t.g, p.id).slice(0, x.Rules.needOf(t.g.ask))})); };

test("Jeder Kontakt hat einen Geschmack, einen Namen und Sprüche, und sein Geschmack passt zu den Karten", () => {
  const {TASTES, CARDS} = host(), groups = new Set([...CARDS.map(c => c.group), "sound"]); assert.deepEqual(Object.keys(TASTES).sort(), Object.keys(T.bots).sort());
  for (const [kind, taste] of Object.entries(TASTES)) { for (const g of Object.keys(taste)) assert.ok(groups.has(g), `${kind}: ${g}`); assert.ok(T.bots[kind].says.length >= 8); assert.equal(new Set(T.bots[kind].says).size, T.bots[kind].says.length); }
});

test("Allein: Ein ganzes Spiel läuft durch, ohne dass jemand drängt", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const x = host(seed), t = x.Lead.open({people: people(1), bots: ["oma", "kevin", "chef"].slice(0, 2 + seed % 2), goal: 3, wild: seed % 2 > 0, easy: true}), {g} = t; let rounds = 0; assert.notEqual(g.admin, 0, "Zuerst darf man selbst antworten");
    for (; g.phase !== "over"; rounds++) {
      assert.ok(rounds < 40); if (g.admin === 0) { assert.equal(x.run(t, 300, () => g.phase !== "ask"), -1, "Man darf in Ruhe aussuchen"); assert.ok(act(x, t, 0, {do: "ask", n: 1})); } else assert.ok(x.run(t, 5, () => g.phase === "write") >= 0);
      if (g.admin !== 0) { assert.equal(x.run(t, 300, () => g.phase !== "write"), -1, "Auch zum Schreiben ist Zeit"); assert.equal(x.Rules.missing(g).length, 1); sendsAll(x, t); } else assert.ok(x.run(t, 5, () => g.phase !== "write") >= 0, "Nur Kontakte: Das geht schnell");
      const took = x.run(t, 40, () => g.phase === "choose"); assert.ok(took >= 1 && took < 25, `${took} s zum Öffnen`); if (g.admin === 0) { assert.equal(x.run(t, 120, () => g.phase !== "choose"), -1); assert.ok(act(x, t, 0, {do: "pin", n: 0})); } else assert.ok(x.run(t, 6, () => g.phase === "pinned") >= 0);
      assert.ok(!act(x, t, 0, {do: "next"}), "Erst einmal freuen"); x.run(t, 2); if (g.phase === "pinned") assert.ok(act(x, t, 0, {do: "next"}));
    }
    assert.equal(x.Lead.winners(t).length, 1); assert.ok(!x.Lead.tick(t)); assert.equal(x.Lead.look(t, 0).log.length, rounds);
  }
});

test("Zusammen: Ohne ein einziges Tippen geht es trotzdem weiter, und die Handys schreiben von selbst", () => {
  const x = host(4), t = x.Lead.open({people: people(4), goal: 3, wild: true, limit: 30}), {g} = t; assert.equal(g.cast.length, 4); assert.ok(x.run(t, 26, () => g.phase === "write") > 24); assert.ok(x.run(t, 31, () => g.phase === "open") > 29); assert.equal(t.slow.length, 3); assert.equal(x.Lead.look(t, 1).slow.length, 3);
  x.run(t, 30, () => g.phase === "choose"); assert.ok(x.run(t, 46, () => g.phase === "pinned") > 44); assert.equal(g.how, "dice"); const first = g.admin; assert.ok(x.run(t, 9, () => g.phase === "ask") > 7); assert.notEqual(g.admin, first); assert.deepEqual(t.slow, []); x.run(t, 5000, () => g.phase === "over"); assert.equal(g.phase, "over"); assert.equal(Math.max(...g.cast.map(p => p.pins)), 3);
});

test("Zu zweit kommt ein Kontakt dazu, mehr auf Wunsch, aber nie mehr als acht", () => {
  const x = host(5), size = (n, bots) => x.Lead.open({people: people(n), bots, goal: 3}).g.cast; for (const [n, bots, all] of [[2, 0, 3], [2, 1, 3], [2, 3, 5], [3, 0, 3], [4, 2, 6], [7, 3, 8], [8, 3, 8], [8, 0, 8]]) { const cast = size(n, bots); assert.equal(cast.length, all, `${n} und ${bots}`); assert.equal(new Set(cast.map(p => p.id)).size, all); assert.equal(cast.filter(p => p.bot).length, all - n); }
});

test("Kontakte antworten passend, haben ihren Geschmack und lachen auch mal", () => {
  const x = host(6), kinds = {}, taste = {}; let laughs = 0, says = 0, all = 0;
  for (let game = 0; game < 12; game++) {
    const t = x.Lead.open({people: people(1), bots: ["kevin", "chef", "oma", "olga"], goal: 5, wild: true, easy: true}), {g} = t;
    x.run(t, 9000, () => g.phase === "over", undefined, () => {
      if (g.phase === "ask" && g.admin === 0) act(x, t, 0, {do: "ask", n: 0}); if (g.phase === "write" && g.admin !== 0 && !g.sent[0]) sendsAll(x, t); if (g.phase === "choose" && g.admin === 0) act(x, t, 0, {do: "pin", n: 0});
      if (g.phase === "pinned" && g.order.length && t.seen !== g.round) { t.seen = g.round; all++; laughs += Object.values(g.laughs).flat().length; const kind = x.ASKS[g.ask].kind; for (const p of g.cast) if (p.bot && g.sent[p.id]) { const c = x.CARDS[g.sent[p.id][0]]; if (kind === "thing" || kind === "line") (kinds[kind] ||= []).push(c.kind); for (const k of ["kevin", "chef", "oma", "olga"]) { const s = (taste[k] ||= {own: [], other: []})[p.bot === k ? "own" : "other"]; s.push(x.TASTES[k][c.kind === "sound" ? "sound" : c.group] > 0 ? 1 : 0); } } }
      if (g.phase === "pinned") says = Math.max(says, t.says.length); if (g.phase === "pinned" && g.admin === 0) act(x, t, 0, {do: "next"});
    });
    assert.equal(g.phase, "over");
  }
  const share = k => kinds[k].filter(c => c === k).length / kinds[k].length; assert.ok(share("thing") > .85 && share("line") > .8, `${share("thing")} ${share("line")}`); assert.ok(laughs / all > .5 && laughs / all < 4, `${laughs / all} Lacher je Runde`); assert.ok(says > 0 && says <= 2); const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  for (const [k, {own, other}] of Object.entries(taste)) assert.ok(mean(own) > 1.45 * mean(other), `${k} schickt ${mean(own).toFixed(2)} nach dem eigenen Geschmack, die anderen ${mean(other).toFixed(2)}`);
});

test("Doppelt Geschicktes zählt einmal, Veraltetes und Unsinn gar nicht", () => {
  const x = host(7), t = x.Lead.open({people: people(3), goal: 3, limit: 0}), {g} = t, before = JSON.stringify(g); for (const m of [null, {}, {do: "constructor", r: 1}, {do: "toString", r: 1}, {do: "ask", r: 2, n: 0}, {do: "ask", r: 1, n: "0"}, {do: "ask", n: 0}, {do: 5, r: 1}, {do: "pin", r: 1, n: 0}, {do: "next", r: 1}, {do: "send", r: 1, cards: {length: 1}}]) assert.ok(!x.Lead.perform(t, g.admin, m), JSON.stringify(m)); assert.equal(JSON.stringify(g), before);
  assert.ok(act(x, t, g.admin, {do: "ask", n: 0})); const [a, b] = x.Rules.missing(g).map(p => p.id), hand = x.Rules.handFor(g, a); assert.ok(act(x, t, a, {do: "swap", n: 2})); assert.ok(!act(x, t, a, {do: "swap", n: 2}), "Zweimal geschickt, einmal getauscht"); assert.ok(!g.hands[a].some(c => hand.includes(c)));
  const cards = x.Rules.handFor(g, a).slice(0, x.Rules.needOf(g.ask)); assert.ok(act(x, t, a, {do: "send", cards})); assert.ok(!act(x, t, a, {do: "send", cards})); assert.ok(act(x, t, a, {do: "recall"})); assert.ok(!act(x, t, a, {do: "recall"})); assert.ok(act(x, t, a, {do: "send", cards})); act(x, t, b, {do: "send", cards: x.Rules.handFor(g, b).slice(0, x.Rules.needOf(g.ask))}); assert.equal(g.phase, "open");
  assert.ok(!act(x, t, a, {do: "open", n: 0}), "Das darf nur der Admin"); assert.ok(act(x, t, g.admin, {do: "open", n: 0})); assert.ok(!act(x, t, g.admin, {do: "open", n: 0}), "Zweimal geschickt, eine geöffnet"); assert.equal(g.shown, 1);
});

test("Wer nicht erreichbar ist, hält niemanden auf und darf jederzeit zurück", () => {
  const x = host(8), t = x.Lead.open({people: people(4), goal: 5, limit: 0}), {g} = t, gone = new Set(), online = id => !gone.has(id); act(x, t, g.admin, {do: "ask", n: 0}); const [a, b, c] = x.Rules.missing(g).map(p => p.id), send = id => act(x, t, id, {do: "send", cards: x.Rules.handFor(g, id).slice(0, x.Rules.needOf(g.ask))}); send(a); send(b); gone.add(c);
  const took = x.run(t, 60, () => g.phase !== "write", online); assert.ok(took > 19 && took < 22, `${took} s`); assert.equal(g.order.length, 2); gone.add(g.admin); assert.ok(x.run(t, 60, () => g.phase === "pinned", online) >= 0); gone.clear(); x.run(t, 1, undefined, online); assert.ok(g.cast.every(p => !p.away)); x.run(t, 12, () => g.phase === "ask", online); assert.equal(g.hands[c].length, 14);
  gone.add(g.admin); const admin = g.admin, wait = x.run(t, 60, () => g.phase === "write", online); assert.ok(wait >= 0 && wait < 26); assert.equal(g.admin, admin);
});

test("Kommen und gehen mitten im Spiel, in jeder Phase", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const x = host(seed), t = x.Lead.open({people: people(3 + seed % 3), goal: 6, limit: 30, bots: seed % 2}), {g} = t, phase = ["ask", "write", "open", "choose", "pinned"][seed % 5]; x.run(t, 200, () => g.phase === phase); assert.equal(g.phase, phase);
    if (seed % 3) { x.Lead.leave(t, g.admin); } else x.Lead.leave(t, g.cast.find(p => p.id !== g.admin && !p.bot).id); assert.ok(x.Rules.valid(g)); assert.ok(x.Rules.seated(g).length >= 3); x.run(t, 3); x.Lead.join(t, {id: 7, name: "Neu", pet: "ente"}); assert.ok(x.Rules.valid(g)); assert.equal(g.hands[7].length, 14);
    for (const p of g.cast.filter(p => !p.bot && !p.gone && p.id !== 7)) { x.run(t, 2 + seed % 9); x.Lead.leave(t, p.id); assert.ok(x.Rules.valid(g)); } assert.ok(x.Rules.seated(g).length >= 3); const round = g.round; assert.ok(x.run(t, 400, () => g.round > round + 2 || g.phase === "over") >= 0, "Es geht weiter"); 
  }
});

test("Wer dazukommt, während geschrieben wird, bekommt noch genug Zeit", () => {
  const x = host(9), t = x.Lead.open({people: people(3), goal: 6, limit: 30}), {g} = t; x.run(t, 40, () => g.phase === "write"); x.run(t, 26); assert.ok(x.Lead.look(t, 0).left < 5000); x.Lead.join(t, {id: 5, name: "Spät", pet: "ente"}); assert.ok(x.Lead.look(t, 5).left > 24000); assert.ok(x.Rules.missing(g).some(p => p.id === 5));
});

test("Anstupsen geht nur bei denen, auf die gewartet wird, und nicht ohne Pause", () => {
  const x = host(10), t = x.Lead.open({people: people(4), goal: 6, limit: 0}), {g} = t, admin = g.admin, other = (admin + 1) % 4; assert.ok(act(x, t, other, {do: "nudge", n: admin})); assert.deepEqual(x.Lead.look(t, admin).nudge[0], other); assert.equal(x.Lead.look(t, other).nudge, null); assert.ok(!act(x, t, other, {do: "nudge", n: admin}), "Nicht pausenlos"); x.run(t, 3); assert.ok(!act(x, t, admin, {do: "nudge", n: admin}), "Nicht sich selbst"); assert.ok(!act(x, t, admin, {do: "nudge", n: other}), "Auf die Person wartet niemand");
  act(x, t, admin, {do: "ask", n: 0}); assert.ok(act(x, t, admin, {do: "nudge", n: other})); assert.ok(!act(x, t, admin, {do: "nudge", n: 99}));
});

test("Was der Host schickt, wird geprüft: Richtiges bleibt gleich, Falsches fällt weg", () => {
  const x = host(11), t = x.Lead.open({people: people(3), bots: 3, goal: 3, limit: 30, wild: true}), {g} = t; let seen = 0;
  x.run(t, 4000, () => g.phase === "over", undefined, () => { const v = x.Lead.look(t, 1), r = x.Lead.readLook(JSON.parse(JSON.stringify(v))); for (const k of ["phase", "round", "admin", "says", "slow", "span", "hand", "ask"]) assert.deepEqual(r[k], v[k], k); assert.ok(Math.abs(r.left - v.left) < 1); seen += v.says.length > 0; }); assert.ok(seen > 0, "Kontakte haben auch etwas gesagt");
  const v = {...x.Lead.look(t, 1), left: 1e99, span: "x", says: [{by: 0, n: 0}, {by: 99, n: 1}, null, {by: g.cast.find(p => p.bot).id, n: "constructor"}], slow: [77, {}], nudge: [55, 1]}, r = x.Lead.readLook(v); assert.deepEqual([r.left, r.span, r.says, r.slow, r.nudge], [0, 0, [], [], null]); assert.equal(x.Lead.readLook({phase: "ask"})?.says.length, 0); assert.deepEqual(x.Lead.readLook({phase: "pinned", cast: [{id: 11, bot: "constructor"}], says: [{by: 11, n: 0}]}).says, []); assert.equal(x.Lead.readLook(null), null);
});
