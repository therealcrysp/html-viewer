"use strict";
/* ---------- Pinnwand ----------
   Jede angepinnte Nachricht bleibt auf diesem Gerät, die neuesten stehen oben. Gespeichert wird der Text und nicht die Nummer der Karte, denn mit neuen Karten ändern sich die Nummern. */
const WALL = `${GAME.id}-pinnwand`, WALLSIZE = 80; let pinned = [];
const plain = t => typeof t === "string" ? t.slice(0, 90) : "", textOf = c => CARDS[c]?.kind === "sound" ? `🔊 ${cardText(c)}` : cardText(c);
try { const kept = JSON.parse(localStorage.getItem(WALL)); if (Array.isArray(kept)) pinned = kept.filter(e => plain(e?.ask) && Array.isArray(e.cards)).slice(0, WALLSIZE).map(e => ({ask: plain(e.ask), cards: e.cards.slice(0, 2).map(plain), by: plain(e.by), mine: !!e.mine, key: plain(e.key)})); } catch (e) {}
const keepWall = () => { try { localStorage.setItem(WALL, JSON.stringify(pinned)); } catch (e) {} };
/* Hängt die Nachricht der Runde auf. key sorgt dafür, dass sie nur einmal hängt, auch wenn die Seite neu geladen wurde. */
function pinUp(v) {
  const m = v.list[v.best], by = m && personOf(v, m.by), key = `${solo ? "allein" : race?.id} ${v.round}`; if (!by || pinned.some(e => e.key === key)) return;
  pinned.unshift({ask: ASKS[v.ask].text, cards: m.cards.map(textOf), by: nameOf(by), mine: isMe(by), key}); pinned.length = Math.min(pinned.length, WALLSIZE); keepWall();
}
/* Eine Frage mit ihrer besten Antwort, auf der Pinnwand und am Ende eines Chats */
function note({ask, cards, by, mine}) {
  const e = make("article", "note"), pin = make("span", "mark"); pin.innerHTML = PINART; e.append(pin, make("p", "q", ask), ...cards.map((c, i) => { const p = make("p", "a", c); if (cards.length > 1) p.prepend(make("i", "nth", i + 1)); return p; }), make("small", "", mine ? T.byYou : T.sentBy(by))); return e;
}
function openWall() { $("wall-note").textContent = pinned.length ? T.wallNote : T.wallEmpty; $("wall-list").replaceChildren(...pinned.map(note)); $("wall-clear").hidden = !pinned.length; if (!$("wall").open) $("wall").showModal(); $("wall").scrollTop = 0; }
$("wall-open").onclick = openWall;
$("wall-clear").onclick = async () => { if (!await confirmed(T.clearAsk, T.clear)) return; pinned = []; keepWall(); openWall(); };
/* Teilt einen Text über das Menü des Handys, sonst wird er kopiert. b zeigt an, dass es geklappt hat. */
async function shareText(text, b) {
  if (navigator.share) try { return await navigator.share({text}); } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); const old = b.textContent; b.textContent = T.copied; setTimeout(() => { b.textContent = old; }, 1800); } catch (e) {}
}
