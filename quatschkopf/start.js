"use strict";
/* Knöpfe, Menüs und der Start */
for (const b of document.querySelectorAll("[data-rules],[data-help]")) b.onclick = openRules;
$("settings-open").onclick = () => { $("settings").showModal(); $("settings").scrollTop = 0; };
const mutes = document.querySelectorAll("[data-mute]"), showSound = () => { for (const b of mutes) { b.setAttribute("aria-pressed", loud); b.querySelector("span").textContent = loud ? T.soundOn : T.soundOff; } };
for (const b of mutes) b.onclick = () => { loud = !loud; try { localStorage.setItem(SOUNDS, loud ? "an" : "aus"); } catch (e) {} showSound(); if (loud) { listen(); sound.open(); } else Noises.hush(); }; showSound();
/* Vorlesen lassen, wenn das Handy es kann */
if (canSpeak) { const s = setting("aloud", {label: T.aloud, values: [[true, T.on], [false, T.off]]}, "aloud", on => { reads = on; try { localStorage.setItem(ALOUD, on ? "an" : "aus"); } catch (e) {} if (on) aloud(T.title); else speechSynthesis.cancel(); }); s.querySelector("span").append(make("small", "", T.aloudNote)); $("more-settings").append(s); showSetting("aloud", reads); } else $("more-settings").hidden = true;
/* Schriftzug und Quatschkopf */
{ const logo = document.querySelector(".logo"); T.logo.forEach((word, n) => { const line = make("span", `line l${n}`); line.append(...bricks(word)); if (n) { const m = make("span", "mascot"); m.innerHTML = mascot(); line.append(m); } logo.append(line); }); $("group-art").innerHTML = mascot(); }
/* Auf der Startseite steht eine Kostprobe. Jeder Tipp würfelt eine neue Frage mit einer neuen Antwort zusammen. */
const tried = new Set();
function sample(fresh = true) {
  const draw = (list, fits) => { const free = list.map((c, i) => i).filter(i => !list[i].wild && fits(list[i])), i = free[Math.floor(Math.random() * free.length)]; return i; }, box = $("sample-chat"), kinds = Object.keys(PETS); let ask, card, n = 0;
  do { ask = draw(ASKS, a => ["any", "thing", "line"].includes(a.kind)); card = draw(CARDS, c => c.kind !== "sound" && (ASKS[ask].kind === "any" || c.kind === ASKS[ask].kind)); } while (tried.has(`${ask} ${card}`) && n++ < 9); tried.add(`${ask} ${card}`);
  const a = kinds[ask % kinds.length], b = kinds[(card + 1 + (card % kinds.length === ask % kinds.length)) % kinds.length], q = make("div", "msg ask p1"), r = make("div", "msg p3"), part = (e, kind, id, text) => { const ava = make("span", "ava"), bubble = make("div", "bubble"); ava.append(face(id, kind)); bubble.append(make("p", "", text)); e.append(ava, bubble); return e; };
  part(q, a, 1, ASKS[ask].text); part(r, b === a ? kinds[(kinds.indexOf(a) + 5) % kinds.length] : b, 3, cardText(card)); if (fresh) { q.classList.add("new"); r.classList.add("new", "second"); sound.open(1); setTimeout(() => sound.open(3), calm.matches ? 0 : 420); } box.replaceChildren(q, r);
}
$("sample-more").onclick = () => sample();
showPet(); showHome(); followInvite();
