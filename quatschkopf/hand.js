"use strict";
/* ---------- Die eigene Hand ----------
   Unten im Chat: die Zeile zum Schreiben, darunter die Karten. Ein Tipp legt eine Karte in die Zeile, abgeschickt wird sie mit dem Knopf daneben.
   draft: was gerade in der Zeile steht, choice: die Nachricht, die der Admin anpinnen will */
let draft = [], choice = null;
/* ask: Ich suche eine Frage aus. wait: jemand anderes tut es. write: Ich bin dran. sent: Meine Nachricht ist weg. watch: Ich warte auf die anderen. Danach heißt es wie die Phase. */
const modeOf = v => { const mine = v.admin === myId(); return v.phase === "ask" ? mine ? "ask" : "wait" : v.phase !== "write" ? v.phase : mine ? "watch" : v.sent.length ? "sent" : v.hand.length ? "write" : "watch"; };
function lineOf(v, mode) {
  const admin = personOf(v, v.admin), boss = isMe(admin), name = nameOf(admin), need = v.ask === null ? 1 : Rules.needOf(v.ask), open = waitsOn(v).filter(p => !isMe(p)), waiting = open.length ? open.length > 1 ? T.writesMany(open.length) : T.writesOne(nameOf(open[0])) : "";
  if (mode === "ask") return {hint: T.askNow}; if (mode === "wait") return {hint: T.asksNow(name)}; if (mode === "watch") return {hint: open.length ? T.wroteOf(v.total, v.total + open.length) : T.allThere};
  if (mode === "write") return {cards: draft, hint: !draft.length ? need > 1 ? T.tapTwo : T.tapCard : draft.length < need ? T.tapSecond : "", go: [T.sendIt, "send", draft.length === need && sendDraft]};
  if (mode === "sent") return {cards: v.sent, hint: waiting || T.allThere, go: open.length ? [T.takeBack, "quiet", () => { sound.undo(); act({do: "recall"}); }] : null};
  if (mode === "open") return {hint: T.opens, go: boss ? [T.openNext, "", () => act({do: "open", n: v.list.length})] : null};
  if (mode === "choose") return !boss ? {hint: `${T.picks(name)} ${v.list.some(m => !m.mine) ? T.laughNow : ""}`} : choice === null ? {hint: T.pickBest} : {cards: v.list[choice]?.cards || [], hint: T.pinThis, go: [T.pinIt, "pinit", () => act({do: "pin", n: choice})]};
  return {hint: verdict(v), go: mode === "pinned" && (boss || solo) ? [T.next, "", () => act({do: "next"})] : null};
}
/* Was in der Zeile steht, zwei Antworten sind nummeriert. */
function draftView(cards, two) { const box = make("div", "draft"); box.append(...cards.map((c, i) => { const p = make("p", "", cardText(c)); if (CARDS[c]?.kind === "sound") p.insertAdjacentHTML("afterbegin", glyph(VOICE)); if (two) p.prepend(make("i", "nth", i + 1)); return p; })); return box; }
function drawUnder(v) {
  const mode = modeOf(v), box = $("under"); draft = mode === "write" ? draft.filter(c => typeof c === "string" || v.hand.includes(c)) : []; if (mode !== "write" && $("own").open) $("own").close(); box.dataset.mode = mode;
  const {hint, cards = [], go} = lineOf(v, mode), b = $("go");
  redraw("draft", [mode, hint, cards], () => [...cards.length ? [draftView(cards, Rules.needOf(v.ask) > 1)] : [], ...hint ? [make("span", "hint", hint)] : []]);
  b.hidden = !go; if (go) { const [label, kind, action] = go; redraw("go", [label, kind], () => { const text = make("span", "", label); if (kind !== "send" && kind !== "pinit") return [text]; const art = make("i"); art.innerHTML = kind === "send" ? SENDART : PINART; return [art, text]; }); b.className = kind; b.disabled = !action; b.onclick = action || null; }
  drawHand(v, mode);
}
function drawHand(v, mode) {
  const kind = mode === "ask" ? "asks" : mode === "write" || mode === "wait" && v.hand.length ? "cards" : "", live = mode === "write", box = $("hand"); box.dataset.kind = kind; box.hidden = !kind; box.classList.toggle("idle", !live && kind === "cards");
  redraw("hand", [kind, kind === "asks" ? v.offer : v.hand, live && [v.swaps, v.jokers]], () => kind === "asks" ? v.offer.map((a, n) => { const b = button("", `offer ${ASKS[a].kind}`, () => { if (b.disabled) return; for (const x of box.children) x.disabled = true; sound.send(); act({do: "ask", n}); }), tag = TAGS[ASKS[a].kind]; if (tag) b.append(make("small", "", tag())); b.append(make("span", "", ASKS[a].text)); return b; })
    : !kind ? [] : [...v.hand.map(c => { const b = button(cardText(c), `chip ${CARDS[c].kind}`, () => pickCard(c)); b.dataset.card = c; if (CARDS[c].kind === "sound") b.insertAdjacentHTML("afterbegin", glyph(VOICE)); return b; }), ...live && v.jokers ? [extra(PENCIL, T.writeOwn, "", openOwn)] : [], ...live && v.swaps ? [extra(SWAP, T.newCards, T.stillN(v.swaps), swapHand)] : []]);
  for (const b of box.querySelectorAll(".chip")) { const at = draft.indexOf(+b.dataset.card); b.disabled = !live; b.setAttribute("aria-pressed", at >= 0); }
}
const extra = (d, label, note, action) => { const b = button("", "extra", action); b.innerHTML = glyph(d); b.append(make("span", "", label)); if (note) b.append(make("small", "", note)); return b; };

/* ---------- Was man tun kann ---------- */
function putCard(c) { const need = Rules.needOf(seen.ask), at = draft.indexOf(c); if (at >= 0) draft.splice(at, 1); else if (need === 1) draft = [c]; else { if (draft.length >= need) draft.pop(); draft.push(c); } drawUnder(seen); }
function pickCard(c) { if (seen && modeOf(seen) === "write") { sound.tap(); putCard(c); } }
function sendDraft() { if (draft.length !== Rules.needOf(seen.ask)) return; fly(); sound.send(); sticks = true; act({do: "send", cards: [...draft]}); }
function swapHand() { sound.pop(); if (!calm.matches) for (const [i, b] of [...$("hand").querySelectorAll(".chip")].entries()) b.animate([{transform: "none", opacity: 1}, {transform: `translateY(30px) rotate(${i % 2 ? 5 : -5}deg)`, opacity: 0}], {duration: 160, easing: "ease-in", fill: "forwards"}); const n = seen.swaps; draft = draft.filter(c => typeof c === "string"); setTimeout(() => act({do: "swap", n}), calm.matches ? 0 : 150); }
/* Die abgeschickte Nachricht fliegt aus der Zeile nach oben in den Chat. */
function fly() {
  const from = $("draft").querySelector(".draft"); if (!from || calm.matches) return; const r = from.getBoundingClientRect(), a = $("game").getBoundingClientRect(), e = from.cloneNode(true); e.classList.add("fly"); e.style.cssText = `left:${r.left - a.left}px;top:${r.top - a.top}px;width:${r.width}px`; $("game").append(e);
  e.animate([{transform: "none", opacity: 1}, {transform: "translateY(-90px) scale(.9)", opacity: 1, offset: .6}, {transform: "translateY(-130px) scale(.4)", opacity: 0}], {duration: 380, easing: "cubic-bezier(.3,.6,.4,1)"}).onfinish = () => e.remove();
}
function tapMessage(n) {
  const v = seen, m = v?.list[n]; if (!m) return; if (isMe({id: v.admin})) { if (v.phase !== "choose") return; choice = choice === n ? null : n; sound.tap(); drawChat(v); drawUnder(v); return; }
  if (m.mine || !["open", "choose", "pinned"].includes(v.phase)) return; if (!m.laughed) sound.laugh(); act({do: "laugh", n, on: !m.laughed});
}
/* Ein Tipp auf ein Mitglied stupst an, wenn alle darauf warten. Sonst zeigt er, wer in der Gruppe ist. */
function tapMember(id) { const e = $("members").querySelector(`[data-key="${id}"]`); if (!e?.classList.contains("late")) return openInfo(); act({do: "nudge", n: id}); sound.tap(); if (!calm.matches) e.animate([0, -5, 5, -4, 4, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 340}); }
/* Selbst schreiben. Der Text gilt wie eine Karte. */
function openOwn() { const t = $("own-text"); t.value = draft.find(c => typeof c === "string") || ""; $("own").showModal(); t.focus(); $("own-use").disabled = !Rules.cleanText(t.value); }
$("own-text").oninput = () => { $("own-use").disabled = !Rules.cleanText($("own-text").value); };
$("own-form").onsubmit = e => { e.preventDefault(); const text = Rules.cleanText($("own-text").value); if (!text || !seen || modeOf(seen) !== "write") return; $("own-text").blur(); shut($("own")); draft = draft.filter(c => typeof c !== "string"); putCard(text); };

/* Der Balken über der Zeile läuft ab. Er zeigt sich nur, wenn eine Frist gilt, die man selbst einhalten muss oder auf die alle warten. */
function drawClock() {
  const v = seen, on = v && until && ["ask", "write", "choose"].includes(v.phase), box = $("clock"); box.hidden = !on; if (!on) return; const left = Math.max(0, until - Date.now()); box.firstChild.style.transform = `scaleX(${Math.min(1, left / (v.span || 1))})`;
  const hurry = left < 10500, mine = v.phase === "write" ? modeOf(v) === "write" : v.admin === myId(); box.classList.toggle("hurry", hurry && mine); box.lastChild.textContent = hurry && mine ? Math.ceil(left / 1000) : "";
}
