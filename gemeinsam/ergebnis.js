"use strict";
/* ---------- Siegerehrung ----------
   Treppchen, Rangliste und Konfetti nach einem Rennen. detail(p): klein unter dem Namen, value(p): rechts in der Zeile, gold: verdiente Münzen, wenn es welche gibt. GAME.applause spielt den Tusch. */
let party = null;
function showResult({detail, value, gold}) {
  const {players, winners} = room, names = winners.map(id => players.find(p => p.id === id)?.name).filter(Boolean), d = $("result"), mine = winners.includes(me);
  $("result-title").textContent = winners.length > 1 ? T.draw(names) : mine ? T.won : T.hasWon(names[0]); $("result-why").textContent = room.why === "goal" ? T.whyGoal(room.options.goal) : room.why === "alone" ? T.whyAlone : T.whyTime; if (!d.open) GAME.applause(mine);
  if (gold) $("result-coins").textContent = T.forShop(gold); if (gold || gold === 0 && !d.open) $("result-coins").hidden = !gold;
  const order = [...players].sort((a, b) => (a.finish || 9) - (b.finish || 9) || winners.includes(b.id) - winners.includes(a.id) || a.gone - b.gone || b.score - a.score);
  const place = p => p.finish ? p.finish : winners.includes(p.id) ? 1 : 1 + order.filter(q => q.finish || winners.includes(q.id) || !p.gone && !q.gone && q.score > p.score || p.gone && (!q.gone || q.score > p.score)).length;
  redraw("podium", [room.game?.id, order.map(p => [p.id, place(p), petOf(p)])], () => [1, 0, 2].filter(i => order[i]).map(i => {
    const p = order[i], n = Math.min(3, place(p)), step = make("div", `step s${n}`), h = GAME.face(p.id, petOf(p)); step.style.setProperty("--wait", `${[1.5, .8, .1][n - 1]}s`); if (n === 1) h.classList.add("run"); // Erst Platz 3, dann 2, zuletzt der Sieg
    step.append(h, make("span", "name", p.name), make("div", "block", n)); return step;
  }));
  redraw("ranking", order, () => order.map(p => { const row = make("div", "row"), text = make("span", "name", p.name + (p.id === me ? T.youTag : "")); text.append(make("small", "", detail(p) + (p.gone ? T.leftRace : ""))); row.append(GAME.face(p.id, petOf(p)), text, make("b", "", value(p))); return row; }));
  $("again").hidden = !net.host; $("result-wait").hidden = net.host; if (party !== room.game?.id) { party = room.game?.id; setTimeout(confetti, 1900); }
  if (!d.open) { document.querySelectorAll("dialog[open]").forEach(x => x.close()); d.showModal(); d.scrollTop = 0; }
}
function confetti() {
  if (calm.matches || !$("result").open) return;
  for (let i = 0; i < 44; i++) {
    const s = make("i", "confetti"), side = i % 2 ? 1 : -1; s.style.setProperty("--c", ["#2f6bff", "#e2453c", "#1c9a57", "#ffb52e", "#a53fd6", "#ff5c9a"][i % 6]); $("podium").append(s); const x = side * (20 + Math.random() * 150), up = -40 - Math.random() * 90, turn = Math.random() * 900 - 450;
    s.animate([{transform: "none", opacity: 1}, {transform: `translate(${x * .7}px,${up}px) rotate(${turn / 2}deg)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${x}px,150px) rotate(${turn}deg)`, opacity: 0}], {duration: 1700 + Math.random() * 900, easing: "ease-out"}).onfinish = () => s.remove();
  }
}
