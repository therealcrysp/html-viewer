"use strict";
/* ---------- Der Chat ----------
   show(v) zeichnet, was dieses Gerät gerade sehen darf. v kommt von Lead.look, bei Gästen geprüft von Lead.readLook.
   sync vergleicht jede Liste mit dem, was schon dasteht: Nur Neues wird gebaut, Unverändertes bleibt stehen. So springt nichts unter dem Finger weg. */
let seen = null, before = null, until = 0; // seen: was zu sehen ist, before: was davor zu sehen war, until: Ende der Frist auf der Uhr dieses Geräts
const myId = () => solo ? 0 : me, isMe = p => p?.id === myId(), personOf = (v, id) => v.cast.find(p => p.id === id), nameOf = p => !p ? "?" : p.bot ? T.bots[p.bot].name : p.name, faceOf = p => face(p.id, p.bot || petOf(p));
/* Name in Listen mit Hinweis auf sich selbst. Wer allein keinen Namen eingegeben hat, heißt schon „du“ und steht dort als „Du“. */
const rowName = p => !isMe(p) ? nameOf(p) : p.name === T.you ? T.you[0].toUpperCase() + T.you.slice(1) : nameOf(p) + T.youTag;
const brief = p => p && {id: p.id, name: p.name, pet: p.pet, bot: p.bot}, titleOf = v => v.named === null ? T.groups[v.title] || T.groups[0] : cardText(v.named), waitsOn = v => v.phase === "write" ? v.cast.filter(p => !p.gone && !p.away && p.id !== v.admin && !p.sent) : [];

/* list: [Schlüssel, Stand, bauen]. Ein Element mit set übernimmt einen neuen Stand selbst, die anderen werden dann neu gebaut. */
function sync(box, list) {
  const keys = new Set(list.map(([key]) => key)), old = new Map(); for (const e of [...box.children]) if (keys.has(e.dataset.key)) old.set(e.dataset.key, e); else e.remove();
  let at = box.firstElementChild;
  for (const [key, state, build] of list) {
    const sign = JSON.stringify(state); let e = old.get(key);
    if (!e || e.sign !== sign && !e.set) { const fresh = build(state); fresh.dataset.key = key; if (e) { if (at === e) at = fresh; e.replaceWith(fresh); } else if (before) fresh.classList.add("new"); e = fresh; e.set?.(state); } else if (e.sign !== sign) e.set(state);
    e.sign = sign; if (at === e) at = e.nextElementSibling; else box.insertBefore(e, at);
  }
}

/* ---------- Bausteine ---------- */
const pill = (text, kind = "") => make("p", `pill ${kind}`, text);
function dots(p) { const e = make("div", `msg typing${p ? ` p${p.id % 8}` : ""}`), ava = make("span", "ava"), b = make("div", "bubble"); ava.append(p ? faceOf(p) : face(0, "?")); b.append(make("i"), make("i"), make("i")); e.append(ava, b); e.setAttribute("aria-hidden", "true"); return e; }
/* Verschlossene Nachrichten: Es ist zu sehen, wie viele da sind, aber nicht, von wem. */
function sealed() { const e = make("div", "sealed"); e.setAttribute("role", "img"); e.set = n => { e.setAttribute("aria-label", `${n} × ${T.sealed}`); sync(e, [...Array(n).keys()].map(i => [`s${i}`, 0, () => { const s = make("span", "seal"); s.innerHTML = LOCKART; s.append(make("i"), make("i")); return s; }])); }; return e; }
/* Sprachnachricht mit Knopf und Balken. key: Name des Geräusches oder Startzahl für Gebrabbel */
function voice(key, label) {
  const e = make("div", "voice"), b = button("", "play", ev => { ev.stopPropagation(); e.play(); }); b.innerHTML = PLAYART; b.setAttribute("aria-label", T.play(label)); let timer;
  e.play = () => { const long = Noises.play(key); e.style.setProperty("--long", `${long}s`); e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); clearTimeout(timer); timer = setTimeout(() => e.classList.remove("on"), long * 1000); };
  e.append(b, wave(typeof key === "number" ? key : label.length * 31 + label.charCodeAt(0)), make("small", "", label)); return e;
}
/* Eine Karte in einer Sprechblase. n: ihre Nummer, wenn es zwei sind */
function cardView(c, n) { const card = typeof c === "number" ? CARDS[c] : null; if (card?.kind === "sound") return voice(card.group, card.text); const p = make("p", "", cardText(c)); if (n) p.prepend(make("i", "nth", n)); return p; }
const cardsView = cards => cards.map((c, i) => cardView(c, cards.length > 1 ? i + 1 : 0));
/* Die Frage des Admins. Manche bringen ein Bild, eine Sprachnachricht oder ein Zeichen mit. */
const TAGS = {photo: () => T.photo, gone: () => T.deleted, missed: () => T.missedCall, voice: () => T.voiceNote, place: () => T.location, rename: () => T.renameIt, pair: () => T.twoCards};
function question(ask, p) {
  const {text, kind} = ASKS[ask], e = make("div", `msg ask ${kind}${isMe(p) ? " mine" : ""} p${p.id % 8}`), ava = make("span", "ava"), bubble = make("div", "bubble"), body = make("div", "body"); ava.append(faceOf(p)); body.append(make("b", "who", nameOf(p)));
  if (kind === "photo" || kind === "place") { const pic = make("span", "shot"); pic.innerHTML = kind === "photo" ? blurry(ask) : townMap(ask); bubble.append(pic); } else if (BADGES[kind]) { const pic = make("span", "badge"); pic.innerHTML = BADGES[kind]; bubble.append(pic); }
  if (TAGS[kind] && kind !== "voice") body.append(make("small", "tag", TAGS[kind]())); if (kind === "voice") body.append(voice(ask, T.voiceNote)); body.append(make("p", "", text)); bubble.append(body); e.append(ava, bubble); return e;
}
/* Eine Antwort. Von wem sie ist, steht erst da, wenn die Runde entschieden ist. m.act: was ein Tipp bewirkt, "laugh", "pick" oder nichts */
function message(n) {
  const e = make("div", "msg"), ava = make("span", "ava"), bubble = make("div", "bubble"), who = make("b", "who"), body = make("div", "body"), react = button("", "react", () => tapMessage(n)), count = make("b"), mark = make("span", "mark"); let now = {};
  react.innerHTML = LAUGHART; react.setAttribute("aria-label", T.laughAt); react.append(count); mark.innerHTML = PINART; bubble.append(who, body, mark); bubble.onclick = () => { if (now.act) tapMessage(n); }; e.append(ava, bubble, react);
  e.set = m => {
    if (JSON.stringify(m.cards) !== JSON.stringify(now.cards)) body.replaceChildren(...cardsView(m.cards)); if (!now.cards || JSON.stringify(m.by) !== JSON.stringify(now.by)) { ava.replaceChildren(m.by ? faceOf(m.by) : face(0, "?")); who.textContent = m.by ? m.mine ? T.you : nameOf(m.by) : ""; if (now.cards && m.by) e.classList.add("told"); if (m.by) e.classList.add(`p${m.by.id % 8}`); }
    e.classList.toggle("mine", m.mine); e.classList.toggle("best", m.best); e.classList.toggle("rest", m.rest); e.classList.toggle("picked", m.picked); e.classList.toggle("can", !!m.act); react.hidden = m.act !== "laugh" && !m.laughs; react.disabled = m.act !== "laugh"; react.setAttribute("aria-pressed", m.laughed);
    count.textContent = m.laughs || ""; if (now.cards && m.laughs > now.laughs && !calm.matches) react.animate([{transform: "scale(1)"}, {transform: "scale(1.35) rotate(-12deg)", offset: .4}, {transform: "none"}], {duration: 320, easing: "ease-out"}); now = m;
  };
  return e;
}
function remark({p, n}) { const e = make("div", `msg say p${p.id % 8}`), ava = make("span", "ava"), bubble = make("div", "bubble"); ava.append(faceOf(p)); bubble.append(make("b", "who", nameOf(p)), make("p", "", T.bots[p.bot].says[n])); e.append(ava, bubble); return e; }
/* Wer den Pin bekommen hat und warum */
function verdict(v, r = v) {
  const by = personOf(v, r.list[r.best]?.by), admin = personOf(v, r.admin), name = isMe(by) ? T.you : nameOf(by); if (!by) return "";
  return r.how === "group" ? T.byGroup(name) : r.how === "dice" ? T.byDice(name) : isMe(admin) ? T.youPinned(name) : isMe(by) ? T.pinnedMine(nameOf(admin)) : T.pinnedBy(nameOf(admin), name);
}

/* ---------- Eine Runde ----------
   r ist entweder der laufende Stand oder ein Eintrag aus dem Verlauf. */
function itemsOf(v, r, live) {
  const admin = personOf(v, r.admin), told = r.phase === "pinned" || r.phase === "over", items = []; if (!admin) return items;
  items.push(["head", [r.round, brief(admin)], () => pill(`${T.roundN(r.round)} · ${isMe(admin) ? T.youAdmin : T.isAdmin(nameOf(admin))}`, "head")]);
  if (r.phase === "ask") { if (!isMe(admin)) items.push(["think", brief(admin), dots]); return items; }
  items.push(["ask", [r.ask, brief(admin)], ([ask, p]) => question(ask, p)]); if (r.phase === "write") { if (r.total) items.push(["sealed", r.total, sealed]); return items; }
  for (const id of r.slow || []) { const p = personOf(v, id); if (p) items.push([`slow${id}`, nameOf(p), () => pill(isMe(p) ? T.slowMe : T.slowPhone(nameOf(p)))]); }
  r.list.forEach((m, i) => items.push([`m${i}`, {cards: m.cards, laughs: m.laughs, laughed: m.laughed, mine: m.mine, by: told ? brief(personOf(v, m.by)) || null : null, best: told && r.best === i, rest: told && r.best !== i, picked: live && choice === i && r.phase === "choose", act: !live || r.phase === "over" ? "" : isMe(admin) ? r.phase === "choose" ? "pick" : "" : m.mine ? "" : "laugh"}, () => message(i)]));
  if (r.phase === "open") { items.push(["dots", 0, () => dots()]); if (r.total - r.list.length > 1) items.push(["sealed", r.total - r.list.length - 1, sealed]); }
  if (told) { items.push(["verdict", verdict(v, r), text => pill(text, "verdict")]); if (ASKS[r.ask].kind === "rename" && r.list[r.best]) items.push(["renamed", r.list[r.best].cards[0], c => pill(T.renamed(cardText(c)))]); (r.says || []).forEach((s, i) => { const p = personOf(v, s.by); if (p) items.push([`say${i}`, {p: brief(p), n: s.n}, remark]); }); }
  return items;
}
const KEPTROUNDS = 8, chapters = new Map(); // chapters: die Runden, die im Chat stehen, mit ihrer letzten Phase
function section(round) { let s = chapters.get(round); if (!s) { s = {box: make("section", "round"), phase: ""}; chapters.set(round, s); const next = [...chapters].filter(([r]) => r > round).sort(([a], [b]) => a - b)[0]; $("log").insertBefore(s.box, next?.[1].box || null); } return s; }
function drawChat(v) {
  /* Wer eine Runde verpasst hat, bekommt sie aus dem Verlauf. Was schon entschieden dasteht, bleibt, auch mit den Sprüchen danach. */
  if (v.phase !== "over") for (const e of v.log) if (e.round < v.round && chapters.get(e.round)?.phase !== "pinned") { const s = section(e.round); sync(s.box, itemsOf(v, {...e, phase: "pinned"}, false)); s.phase = "pinned"; }
  const s = section(v.round); sync(s.box, itemsOf(v, v, true)); if (s.phase !== v.phase && v.phase === "pinned") for (const c of s.box.querySelectorAll(".msg")) c.classList.remove("new"); s.phase = v.phase === "over" ? "pinned" : v.phase;
  const old = [...chapters.keys()].sort((a, b) => a - b).slice(0, -KEPTROUNDS); if (old.length) { const chat = $("chat"), high = chat.scrollHeight; for (const r of old) { chapters.get(r).box.remove(); chapters.delete(r); } chat.scrollTop -= high - chat.scrollHeight; }
}

/* ---------- Kopf und Mitglieder ---------- */
function noteOf(v) {
  const admin = personOf(v, v.admin), open = waitsOn(v).filter(p => !isMe(p)); if (v.phase === "ask" && admin && !isMe(admin)) return T.writesOne(nameOf(admin)); if (open.length) return open.length > 1 ? T.writesMany(open.length) : T.writesOne(nameOf(open[0]));
  return v.cast.filter(p => !p.gone).map(p => isMe(p) ? T.you[0].toUpperCase() + T.you.slice(1) : nameOf(p)).join(", ");
}
function member() {
  const e = button("", "mem", () => tapMember(e.who)), pic = make("span", "pic"), pins = make("span", "pins"), name = make("small"), tick = make("span", "tick"), crown = make("span", "crown"), busy = make("span", "busy"), n = make("b"); let now = {}; tick.innerHTML = TICKART; crown.innerHTML = CROWNART; pins.innerHTML = PINART; pins.append(n); busy.append(make("i"), make("i"), make("i")); e.append(pic, crown, tick, busy, pins, name);
  e.set = m => {
    e.who = m.p.id; if (JSON.stringify(m.p) !== JSON.stringify(now.p)) { pic.replaceChildren(faceOf(m.p)); name.textContent = m.me ? T.you : nameOf(m.p); e.classList.add(`p${m.p.id % 8}`); } n.textContent = m.pins; pins.classList.toggle("none", !m.pins); for (const k of ["admin", "sent", "away", "late", "busy"]) e.classList.toggle(k, m[k]);
    e.setAttribute("aria-label", `${m.late ? T.nudge(nameOf(m.p)) : nameOf(m.p)}, ${T.pins(m.pins)}${m.admin ? ", Admin" : ""}${m.sent ? `, ${T.sentIt}` : ""}`); if (now.p && m.pins > now.pins && !calm.matches) pins.animate([{transform: "none"}, {transform: "scale(1.9) rotate(-8deg)", offset: .35}, {transform: "none"}], {duration: 620, delay: 500, easing: "cubic-bezier(.3,1.5,.5,1)"}); now = m;
  };
  return e;
}
/* late: Auf diese Person warten alle, ein Tipp stupst sie an. */
function drawMembers(v) {
  const mine = personOf(v, myId()), done = isMe({id: v.admin}) || mine?.sent || v.sent.length > 0, waits = waitsOn(v), open = v.phase === "write" ? done ? waits.map(p => p.id) : [] : v.phase === "ask" || v.phase === "choose" ? [v.admin] : [];
  sync($("members"), v.cast.filter(p => !p.gone).map(p => [`${p.id}`, {p: brief(p), pins: p.pins, me: isMe(p), admin: p.id === v.admin, sent: v.phase === "write" && (p.sent || isMe(p) && v.sent.length > 0), busy: waits.includes(p), away: p.away, late: !p.bot && !isMe(p) && open.includes(p.id)}, member]));
}
function drawHead(v) { redraw("group-name", titleOf(v), () => [titleOf(v)]); redraw("group-note", noteOf(v), () => [noteOf(v)]); }

/* ---------- Scrollen ----------
   Neues rückt von unten nach, außer man liest gerade weiter oben. Dann erscheint ein Knopf, der wieder nach unten führt. */
const nearEnd = (room = 70) => { const c = $("chat"); return c.scrollHeight - c.scrollTop - c.clientHeight < room; }; let sticks = true;
function toEnd(smooth = true) { const c = $("chat"); sticks = true; c.scrollTo({top: c.scrollHeight, behavior: smooth && !calm.matches ? "smooth" : "auto"}); $("down").hidden = true; }
$("chat").addEventListener("scroll", () => { if (nearEnd()) { sticks = true; $("down").hidden = true; } }, {passive: true});
for (const type of ["touchmove", "wheel"]) $("chat").addEventListener(type, () => { sticks = nearEnd(); $("down").hidden = sticks; }, {passive: true});
$("down").onclick = () => toEnd();
new ResizeObserver(() => { if (sticks && seen) $("chat").scrollTop = $("chat").scrollHeight; }).observe($("chat"));

/* ---------- Was dabei passiert ---------- */
function show(v) {
  if (!v) return; before = seen; seen = v; const o = before, end = v.left ? Date.now() + v.left : 0, high = $("chat").scrollHeight; if (!end || !until || Math.abs(end - until) > 500) until = end; if (v.phase !== "choose" || o?.round !== v.round) choice = null;
  drawHead(v); drawMembers(v); drawChat(v); drawUnder(v); drawClock();
  if (!o) toEnd(false); else if (v.phase === "pinned" && o.phase !== "pinned") toBest(); else if ($("chat").scrollHeight !== high) { if (sticks || v.round !== o.round) toEnd(); else $("down").hidden = nearEnd(); }
  if (o) reacts(o, v);
}
function reacts(o, v) {
  const same = o.round === v.round; if (v.nudge && v.nudge[1] !== o.nudge?.[1]) poked(personOf(v, v.nudge[0])); if (!same && v.admin === myId() && v.phase === "ask") { sound.turn(); buzz(60); }
  if (v.phase !== "ask" && (!same || o.phase === "ask")) { const e = chapters.get(v.round)?.box.querySelector(".ask .voice"); if (e) e.play(); else sound.ask(); aloud(ASKS[v.ask].text); }
  if (v.phase === "write" && v.total > (same ? o.total : 0) && !(v.sent.length && !o.sent.length)) sound.pop(v.total);
  if (["open", "choose"].includes(v.phase) && v.list.length > (same ? o.list.length : 0)) { const e = chapters.get(v.round).box.querySelector(`[data-key="m${v.list.length - 1}"] .voice`); if (e) e.play(); else { sound.open(v.list.length); aloud(v.list.at(-1).cards.map(cardText).join(". ")); } }
  if (v.phase === "write" && !same) draft = []; if (v.phase === "open" && o.phase === "write" && v.slow.length) sound.late();
  if (v.phase === "pinned" && (!same || o.phase !== "pinned")) { const m = v.list[v.best]; sound.pin(m?.mine); if (m?.mine) buzz([40, 60, 40]); pinUp(v); setTimeout(() => { const e = chapters.get(v.round)?.box.querySelector(".best .bubble"); if (e && seen?.round === v.round) burst(e, m?.mine ? 34 : 20); }, calm.matches ? 0 : 420); }
}
/* Die angepinnte Nachricht rückt in die Mitte. */
function toBest() { const c = $("chat"), e = chapters.get(seen.round)?.box.querySelector(".best"); if (!e) return; const r = e.getBoundingClientRect(), a = c.getBoundingClientRect(); c.scrollTo({top: c.scrollTop + r.top - a.top - (a.height - r.height) / 2, behavior: calm.matches ? "auto" : "smooth"}); }
const buzz = pattern => { try { navigator.vibrate?.(pattern); } catch (e) {} };
/* Jemand stupst mich an: Alles wackelt kurz. */
function poked(p) {
  if (!p) return; const e = $("poke"); e.textContent = T.nudgedBy(nameOf(p)); e.hidden = false; clearTimeout(e.timer); e.timer = setTimeout(() => { e.hidden = true; }, 2600); sound.poke(); buzz([90, 60, 90, 60, 90]);
  if (!calm.matches) $("game").animate([0, -9, 8, -7, 6, -4, 3, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 480, easing: "linear"});
}
/* Konfetti aus einer Sprechblase */
function burst(e, n) {
  if (calm.matches) return; const box = $("talk"), a = box.getBoundingClientRect(), r = e.getBoundingClientRect(), x0 = r.left - a.left + r.width / 2, y0 = r.top - a.top + r.height / 2; if (y0 < 0 || y0 > a.height) return;
  for (let i = 0; i < n; i++) {
    const s = make("i", "confetti"), side = i % 2 ? 1 : -1, x = side * (20 + Math.random() * r.width * .62), up = -46 - Math.random() * 74, turn = Math.random() * 800 - 400; s.style.cssText = `left:${x0 + side * Math.random() * r.width * .4}px;top:${y0}px;--c:${["#ff7a4d", "#ffd23f", "#5fd0bd", "#a78bf0", "#ff6f9f", "#5cb8ff"][i % 6]}`; box.append(s);
    s.animate([{transform: "scale(.3)", opacity: 1}, {transform: `translate(${x * .7}px,${up}px) rotate(${turn / 2}deg)`, opacity: 1, offset: .36, easing: "ease-in"}, {transform: `translate(${x}px,${110 + Math.random() * 60}px) rotate(${turn}deg)`, opacity: 0}], {duration: 1200 + Math.random() * 700, easing: "ease-out"}).onfinish = () => s.remove();
  }
}
/* Liest vor, was neu ist, wenn man es eingeschaltet hat. */
const ALOUD = `${GAME.id}-vorlesen`, canSpeak = "speechSynthesis" in window; let reads = false; try { reads = canSpeak && localStorage.getItem(ALOUD) === "an"; } catch (e) {}
function aloud(text) { if (!reads || !text) return; try { const u = new SpeechSynthesisUtterance(text), own = speechSynthesis.getVoices().find(x => /^de\b/i.test(x.lang)); u.lang = "de-DE"; if (own) u.voice = own; speechSynthesis.speak(u); } catch (e) {} }
/* Ein neuer Chat beginnt leer. */
function openChat() { seen = before = null; until = 0; draft = []; choice = null; sticks = true; chapters.clear(); $("log").replaceChildren(); $("members").replaceChildren(); $("poke").hidden = $("down").hidden = true; for (const id of ["hand", "draft", "go", "group-name", "group-note"]) delete drawn[id]; }
function closeChat() { openChat(); Noises.hush(); if (canSpeak) speechSynthesis.cancel(); }
