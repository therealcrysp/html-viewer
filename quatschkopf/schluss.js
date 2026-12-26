"use strict";
/* ---------- Am Ende ----------
   Wer der Quatschkopf ist, wer die meisten Lacher hatte, und alle angepinnten Nachrichten zum Nachlesen. */
let ended = null; // Für dieses Spiel gab es den Tusch schon
function showEnd(v, key) {
  const d = $("result"), order = v.cast.filter(p => !p.gone || p.pins).sort((a, b) => b.pins - a.pins || b.laughs - a.laughs), first = order[0]; if (!first) return;
  const top = k => { const most = Math.max(...order.map(p => p[k])), who = order.filter(p => p[k] === most); return most > 1 && who.length === 1 ? who[0].id : null; }, crowd = top("laughs"), quick = top("quick"), best = v.log.filter(e => e.list[0]).map(e => { const by = personOf(v, e.list[0].by); return {ask: ASKS[e.ask].text, cards: e.list[0].cards.map(textOf), by: nameOf(by), mine: isMe(by)}; });
  $("result-title").textContent = isMe(first) ? T.youCrowned : T.crowned(nameOf(first)); $("result-why").textContent = v.phase === "over" ? T.whyPins(v.goal) : T.whyEnded;
  redraw("podium", [key, brief(first)], () => { const e = make("div", `champ p${first.id % 8}`), crown = make("span", "crown"); crown.innerHTML = mascot("wow"); e.append(faceOf(first), crown); return [e]; });
  redraw("ranking", [key, order.map(p => [brief(p), p.pins, p.laughs]), crowd, quick], () => order.map(p => {
    const row = make("div", `row p${p.id % 8}`), text = make("span", "name", nameOf(p) + (isMe(p) ? T.youTag : "")), prizes = [p.id === crowd && T.crowdPrize, p.id === quick && T.quickPrize].filter(Boolean), pins = make("b", "count"), laughs = make("b", "count"); if (prizes.length) text.append(make("small", "", prizes.join(" · ")));
    pins.innerHTML = PINART; pins.append(p.pins); pins.setAttribute("aria-label", T.pins(p.pins)); laughs.innerHTML = LAUGHART; laughs.append(p.laughs); laughs.setAttribute("aria-label", T.laughs(p.laughs)); row.append(faceOf(p), text, laughs, pins); return row;
  }));
  $("best-of").hidden = !best.length; redraw("best-list", [key, best], () => best.map(note)); $("share-all").onclick = () => shareText([`${T.title}: ${titleOf(v)}`, ...best.map(b => `${b.ask}\n➜ ${b.cards.join(" / ")} (${b.by})`)].join("\n\n"), $("share-all"));
  const lead = solo || net?.host; $("again").hidden = !lead; $("result-wait").hidden = lead; $("again").textContent = solo ? T.again : T.nextRace; $("leave-result").textContent = solo ? T.toOverview : T.leaveLobby;
  if (d.open) return; for (const x of document.querySelectorAll("dialog[open]")) x.close(); d.showModal(); d.scrollTop = 0; if (ended === key) return; ended = key; sound.end(); if (!calm.matches) setTimeout(rain, 500);
}
/* Konfetti fällt von oben über das Ergebnis. */
function rain() { const box = $("podium"); if (!$("result").open) return; for (let i = 0; i < 40; i++) { const s = make("i", "confetti"), x = Math.random() * 100, turn = Math.random() * 700 - 350; s.style.cssText = `left:${x}%;top:-14px;--c:${["#ff7a4d", "#ffd23f", "#5fd0bd", "#a78bf0", "#ff6f9f", "#5cb8ff"][i % 6]}`; box.append(s); s.animate([{transform: "none", opacity: 1}, {transform: `translate(${Math.random() * 60 - 30}px,${box.clientHeight + 30}px) rotate(${turn}deg)`, opacity: 1}], {duration: 1500 + Math.random() * 1600, delay: Math.random() * 900, easing: "cubic-bezier(.3,.2,.7,1)", fill: "backwards"}).onfinish = () => s.remove(); } }
