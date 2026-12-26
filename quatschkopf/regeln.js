"use strict";
/* ---------- Die Regeln ----------
   g ist der ganze Stand eines Spiels, ein einfaches Objekt, das sich speichern lässt. Nur die Funktionen hier verändern es. Es liegt auf einem einzigen Gerät: auf dem des Hosts, allein auf dem eigenen.
   Die anderen Geräte bekommen über viewFor nur, was dort zu sehen sein darf: die eigene Hand, aber keine fremde, und Nachrichten erst, wenn sie offen sind.

   Karten: Jede gibt es genau einmal. Sie liegt auf dem Nachziehstapel (draw), auf dem Ablagestapel (used), auf einer Hand oder im Chat. Gezogen wird nur vom Nachziehstapel.
   Erst wenn dort nichts Passendes mehr liegt, kommt das Passende vom Ablagestapel wieder darunter. Was zuletzt abgelegt wurde, bleibt dabei liegen, damit es nicht gleich wiederkommt.
   Eine Hand hat zwei Hälften, sieben Dinge und sieben Sätze. Zu sehen und zu spielen ist nur die Hälfte, die zur Frage passt (handFor).

   Eine Runde (phase): ask: Der Admin wählt eine von drei Fragen. write: Alle anderen schicken eine Nachricht, lesen kann sie noch niemand.
   open: Sind alle da, öffnen sie sich nacheinander in zufälliger Reihenfolge. choose: Der Admin pinnt die lustigste an. pinned: Jetzt sehen alle, von wem was war. over: Jemand hat genug Pins. */
const Rules = (() => {
  const HAND = 7, OFFER = 3, SWAPS = 2, JOKERS = 1, LEAST = 3, MOST = 8, LONG = 70, REST = 30, KEPT = 60, R = {random: Math.random};
  const shuffled = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const person = (g, id) => g.cast.find(p => p.id === id), seated = g => g.cast.filter(p => !p.gone && !p.away); // seated: wer gerade mitspielt
  const needOf = ask => ASKS[ask]?.kind === "pair" ? 2 : 1; // So viele Karten braucht eine Antwort
  const cleanText = t => [...String(t ?? "").replace(/(?:(?!\u200d)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s])+/gu, " ").trim()].slice(0, LONG).join("");
  const allowed = (cards, wild) => cards.flatMap((c, i) => wild || !c.wild ? [i] : []), numbers = sent => Object.values(sent).flat().filter(Number.isInteger);

  /* cast: wer mitspielt, {id, name, pet, bot}. used: der Ablagestapel vom letzten Mal, {asks, cards}. first: wer zuerst Admin ist. title: Nummer des Gruppennamens */
  function create({cast, goal = 5, wild = true, used = {}, first, title = 0}) {
    const pile = (cards, old) => { const all = allowed(cards, wild), known = new Set(all), gone = new Set((Array.isArray(old) ? old : []).filter(c => known.has(c))); return {draw: shuffled(all.filter(c => !gone.has(c))), used: [...gone]}; };
    const g = {goal, wild, title, named: null, round: 0, phase: "", admin: null, last: 0, ask: null, offer: [], sent: {}, order: [], shown: 0, laughs: {}, best: null, how: "", cast: [], hands: {}, asks: pile(ASKS, used?.asks), cards: pile(CARDS, used?.cards), log: []};
    for (const p of cast) join(g, p);
    const at = g.cast.findIndex(p => p.id === first); g.last = at < 0 ? g.cast.length - 1 : at - 1; startRound(g); return g;
  }
  /* Nimmt die oberste Karte vom Nachziehstapel, die zu fits passt */
  function take(pile, fits) {
    if (!pile.draw.some(fits)) { const old = pile.used.filter(fits), back = new Set(old.slice(0, old.length - Math.min(REST, old.length >> 1))); pile.draw = shuffled([...pile.draw, ...back]); pile.used = pile.used.filter(c => !back.has(c)); }
    const at = pile.draw.findLastIndex(fits); return at < 0 ? undefined : pile.draw.splice(at, 1)[0];
  }
  /* Füllt beide Hälften einer Hand auf */
  function deal(g, id) {
    const hand = g.hands[id] ||= [];
    for (const half of ["thing", "line"]) { const fits = c => CARDS[c].half === half; for (let n = hand.filter(fits).length; n < HAND; n++) { const card = take(g.cards, fits); if (card === undefined) break; hand.push(card); } }
  }
  const handFor = (g, id) => g.ask === null ? [] : g.hands[id].filter(c => CARDS[c].half === ASKS[g.ask].half); // Was von der Hand zur Frage passt
  function startRound(g) {
    g.cards.used.push(...numbers(g.sent)); g.asks.used.push(...g.offer); if (g.ask !== null) g.asks.used.push(g.ask);
    Object.assign(g, {sent: {}, order: [], shown: 0, laughs: {}, best: null, how: "", ask: null, offer: [], phase: "ask"}); g.round++;
    for (const p of g.cast) if (!p.gone) deal(g, p.id);
    /* Admin ist man reihum. Sind mindestens zwei Menschen dabei, bleiben sie unter sich. */
    const humans = seated(g).filter(p => !p.bot), pool = humans.length > 1 ? humans : seated(g), n = g.cast.length;
    for (let i = 1; i <= n; i++) if (pool.includes(g.cast[(g.last + i) % n])) { g.last = (g.last + i) % n; break; }
    g.admin = g.cast[(g.last + n) % n].id;
    for (let i = 0; i < OFFER; i++) { const kinds = g.offer.map(a => ASKS[a].kind), a = take(g.asks, a => !kinds.includes(ASKS[a].kind)); if (a !== undefined) g.offer.push(a); }
  }
  /* Der Admin stellt die n-te seiner drei Fragen, die anderen beiden werden abgelegt. */
  function ask(g, id, n) {
    if (g.phase !== "ask" || id !== g.admin || !Number.isInteger(n) || g.offer[n] === undefined) return false;
    g.ask = g.offer[n]; g.asks.used.push(...g.offer.filter((_, i) => i !== n)); g.offer = []; g.phase = "write"; return true;
  }
  /* cards: Nummern aus der eigenen Hand. Ein Text darin ist der Joker „Selbst schreiben“. */
  function send(g, id, cards) {
    const p = person(g, id), hand = g.hands[id]; if (g.phase !== "write" || !p || p.gone || id === g.admin || g.sent[id] || !Array.isArray(cards) || cards.length !== needOf(g.ask)) return false;
    const own = cards.filter(c => typeof c === "string"), mine = cards.filter(c => typeof c !== "string"); if (own.length > p.jokers || own.some(t => !cleanText(t)) || new Set(mine).size !== mine.length || mine.some(c => !handFor(g, id).includes(c))) return false;
    if (!Object.keys(g.sent).length) p.quick++; p.jokers -= own.length; g.hands[id] = hand.filter(c => !mine.includes(c)); g.sent[id] = cards.map(c => typeof c === "string" ? cleanText(c) : c); return true;
  }
  /* Zurückholen geht, solange noch jemand schreibt. */
  function recall(g, id) {
    const cards = g.sent[id]; if (g.phase !== "write" || !cards) return false; const p = person(g, id); delete g.sent[id];
    p.jokers += cards.filter(c => typeof c === "string").length; if (!Object.keys(g.sent).length) p.quick--; g.hands[id].push(...cards.filter(Number.isInteger)); return true;
  }
  /* Neue Karten für die Hälfte, die gerade zu sehen ist. Erst ziehen, dann ablegen: So kommt keine der alten Karten zurück. */
  function swap(g, id) {
    const p = person(g, id), old = p ? handFor(g, id) : []; if (g.phase !== "write" || !p?.swaps || p.gone || id === g.admin || g.sent[id]) return false;
    p.swaps--; g.hands[id] = g.hands[id].filter(c => !old.includes(c)); deal(g, id); g.cards.used.push(...old); return true;
  }
  const missing = g => g.phase === "write" ? seated(g).filter(p => p.id !== g.admin && !g.sent[p.id]) : [];
  /* Alle haben geschickt: Die Reihenfolge wird ausgelost, das Öffnen beginnt. */
  function gather(g) {
    if (g.phase !== "write" || missing(g).length || !Object.keys(g.sent).length) return false;
    g.order = shuffled(Object.keys(g.sent).map(Number)); g.shown = 0; g.phase = "open"; return true;
  }
  function reveal(g) { if (g.phase !== "open") return false; if (++g.shown >= g.order.length) g.phase = "choose"; return true; }
  /* Lachen über die n-te Nachricht oder das Lachen zurücknehmen (on: false). Der Admin lacht mit dem Pin, und über die eigene Nachricht lacht man nicht. */
  function laugh(g, id, n, on) {
    if (!["open", "choose", "pinned"].includes(g.phase) || !person(g, id) || id === g.admin || !(Number.isInteger(n) && n >= 0 && n < g.shown) || g.order[n] === id) return false;
    const who = g.laughs[n] ||= [], at = who.indexOf(id); if (at < 0 === !on) return false; if (on) who.push(id); else who.splice(at, 1); return true;
  }
  /* id: der Admin. Ohne id entscheidet die Gruppe, how sagt dann, wie. */
  function pin(g, id, n, how = "") {
    if (g.phase !== "choose" || id !== null && id !== g.admin || !(Number.isInteger(n) && n >= 0 && n < g.order.length)) return false;
    g.best = n; g.how = how; g.phase = "pinned"; person(g, g.order[n]).pins++; if (ASKS[g.ask].kind === "rename") g.named = g.sent[g.order[n]][0]; return true;
  }
  /* Was die Gruppe am lustigsten fand. Hat niemand gelacht oder steht es gleich, entscheidet das Los. */
  function auto(g) {
    const n = i => g.laughs[i]?.length || 0, top = Math.max(...g.order.map((_, i) => n(i))), best = g.order.flatMap((_, i) => n(i) === top ? [i] : []);
    return pin(g, null, best[Math.floor(R.random() * best.length)], top ? "group" : "dice");
  }
  /* Schließt die Runde ab und beginnt die nächste, wenn noch niemand am Ziel ist. */
  function next(g) {
    if (g.phase !== "pinned") return false;
    g.order.forEach((id, i) => { person(g, id).laughs += g.laughs[i]?.length || 0; });
    g.log.push({round: g.round, admin: g.admin, ask: g.ask, best: g.best, how: g.how, list: g.order.map((by, i) => ({by, cards: g.sent[by], laughs: g.laughs[i]?.length || 0}))}); if (g.log.length > KEPT) g.log.shift();
    if (g.cast.some(p => p.pins >= g.goal)) g.phase = "over"; else startRound(g); return true;
  }

  /* Wer dazukommt oder zurückkommt, spielt gleich mit. */
  function join(g, {id, name, pet, bot = ""}) {
    const old = person(g, id); if (old) Object.assign(old, {name, pet, gone: false, away: false}); else g.cast.push({id, name, pet, bot, pins: 0, laughs: 0, quick: 0, swaps: SWAPS, jokers: JOKERS, gone: false, away: false});
    deal(g, id);
  }
  /* Wer geht, legt die Hand ab. Eine schon geschickte Nachricht bleibt. */
  function leave(g, id) {
    const p = person(g, id); if (!p || p.gone) return; p.gone = true; g.cards.used.push(...g.hands[id]); g.hands[id] = [];
    if (g.phase === "ask" && g.admin === id && seated(g).length) { g.round--; startRound(g); }
  }

  /* Liegt jede Karte genau einmal irgendwo? Damit prüft sich auch ein gespeicherter Stand. */
  function valid(g) {
    const once = (list, cards) => { const all = allowed(cards, g.wild), known = new Set(all); return list.length === all.length && new Set(list).size === list.length && list.every(c => known.has(c)); };
    try { return once([...g.asks.draw, ...g.asks.used, ...g.offer, ...(g.ask === null ? [] : [g.ask])], ASKS) && once([...g.cards.draw, ...g.cards.used, ...Object.values(g.hands).flat(), ...numbers(g.sent)], CARDS) && g.cast.length > 0 && Array.isArray(g.log); } catch (e) { return false; }
  }
  /* Der Ablagestapel für das nächste Spiel: alles, was heute nicht mehr auf dem Nachziehstapel lag */
  const leftovers = g => { const seen = (cards, draw) => { const left = new Set(draw); return allowed(cards, g.wild).filter(c => !left.has(c)); }; return {asks: seen(ASKS, g.asks.draw), cards: seen(CARDS, g.cards.draw)}; };

  /* Was das Gerät von id sehen darf. Von wem eine Nachricht ist, steht erst dabei, wenn die Runde entschieden ist. */
  function viewFor(g, id) {
    const mine = person(g, id), told = g.phase === "pinned" || g.phase === "over", writing = g.phase === "write";
    return {
      round: g.round, phase: g.phase, admin: g.admin, goal: g.goal, title: g.title, named: g.named, ask: g.ask, offer: id === g.admin ? g.offer : [], total: Object.keys(g.sent).length, best: g.best, how: g.how,
      cast: g.cast.map(({id, name, pet, bot, pins, laughs, quick, gone, away}) => ({id, name, pet, bot, pins, laughs, quick, gone, away, sent: writing && !!g.sent[id]})),
      list: g.order.slice(0, g.shown).map((by, i) => ({cards: g.sent[by], laughs: g.laughs[i]?.length || 0, mine: by === id, laughed: !!g.laughs[i]?.includes(id), ...(told && {by})})),
      hand: mine && !mine.gone ? handFor(g, id) : [], sent: writing ? g.sent[id] || [] : [], swaps: mine?.swaps || 0, jokers: mine?.jokers || 0, log: g.phase === "over" ? g.log.map(({list, ...e}) => ({...e, best: 0, list: [list[e.best]]})) : g.log.slice(-2) // Am Ende zählen nur noch die angepinnten
    };
  }
  /* Liest, was der Host schickt. Übernommen wird nur, was die richtige Form hat. */
  function readView(v) {
    if (!["ask", "write", "open", "choose", "pinned", "over"].includes(v?.phase)) return null;
    const list = (l, n) => Array.isArray(l) ? l.slice(0, n) : [], some = (l, n) => list(l, n).filter(x => x && typeof x === "object"), below = (n, top) => Number.isInteger(n) && n >= 0 && n < top ? n : null, id = n => below(n, 30), text = t => typeof t === "string" ? t.slice(0, 20) : "";
    const card = c => typeof c === "string" ? cleanText(c) : below(c, CARDS.length), cards = (l, n) => list(l, n).map(card).filter(c => c !== null), askOf = a => below(a, ASKS.length), how = h => ["group", "dice"].includes(h) ? h : "";
    const item = m => ({cards: cards(m.cards, 2), laughs: whole(m.laughs), mine: !!m.mine, laughed: !!m.laughed, by: id(m.by)});
    return {
      round: whole(v.round), phase: v.phase, admin: id(v.admin), goal: whole(v.goal), title: whole(v.title), named: card(v.named), ask: askOf(v.ask), offer: list(v.offer, OFFER).map(askOf).filter(a => a !== null), total: Math.min(MOST, whole(v.total)), best: below(v.best, MOST), how: how(v.how),
      cast: some(v.cast, 16).filter(p => id(p.id) !== null).map(p => ({id: p.id, name: cleanName(p.name), pet: text(p.pet), bot: text(p.bot), pins: whole(p.pins), laughs: whole(p.laughs), quick: whole(p.quick), gone: !!p.gone, away: !!p.away, sent: !!p.sent})),
      list: some(v.list, MOST).map(item), hand: cards(v.hand, HAND), sent: cards(v.sent, 2), swaps: whole(v.swaps), jokers: whole(v.jokers),
      log: some(v.log, KEPT).filter(e => askOf(e.ask) !== null).map(e => ({round: whole(e.round), admin: id(e.admin), ask: e.ask, best: below(e.best, MOST), how: how(e.how), list: some(e.list, MOST).map(item)}))
    };
  }
  return Object.assign(R, {HAND, OFFER, SWAPS, JOKERS, LEAST, MOST, LONG, shuffled, create, ask, send, recall, swap, missing, handFor, gather, reveal, laugh, pin, auto, next, join, leave, valid, viewFor, readView, needOf, seated, leftovers, cleanText});
})();
