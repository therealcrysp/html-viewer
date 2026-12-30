"use strict";
/* Am Ende: Treppchen, Rangliste und Konfetti, allein wie zusammen. */
let ended = null; // Für diese Partie gab es den Tusch schon
function showEnd(g, key) {
  const d = $("result"), ranks = Rules.ranking(g), who = id => g.cast.find(p => p.id === id);
  const won = ranks.filter(r => r.rank === 1).map(r => who(r.id));
  $("result-title").textContent = won.length > 1 ? T.draw(won.map(nameOf)) : isMe(won[0]) ? T.won : T.hasWon(nameOf(won[0]));
  $("result-why").textContent = T.whyEnd;
  redraw("podium", [key, ranks], () => {
    const stairs = ranks.filter(r => r.rank <= 3), line = [2, 1, 3].flatMap(n => stairs.filter(r => r.rank === n));
    return line.map(r => {
      const p = who(r.id), e = make("div", `step s${r.rank} p${p.tint}`), stone = make("span", "block", String(r.rank));
      e.style.setProperty("--wait", `${(3 - r.rank) * .18}s`); e.append(faceOf(p), make("span", "name", nameOf(p)), stone); return e;
    });
  });
  redraw("ranking", [key, ranks, g.cast.map(p => p.auto)], () => ranks.map(r => {
    const p = who(r.id), row = make("div", `row p${p.tint}`), text = make("span", "name", `${r.rank}. ${nameOf(p)}${isMe(p) && p.name !== T.you ? T.youTag : ""}`);
    text.append(make("small", "", `${T.inGoal(inGoal(p))}${p.auto ? `, ${T.standIn}` : ""}`));
    row.append(faceOf(p), text); return row;
  }));
  const lead = solo || net?.host;
  $("again").hidden = !lead; $("result-wait").hidden = !!lead; $("again").textContent = solo ? T.again : T.nextRace;
  $("leave-result").textContent = solo ? T.toOverview : T.leaveLobby;
  if (d.open) return;
  for (const x of document.querySelectorAll("dialog[open]")) x.close();
  d.showModal(); d.scrollTop = 0;
  if (ended === key) return;
  ended = key; sound.end(); if (!calm.matches) setTimeout(rain, 500);
}
/* Konfetti fällt von oben über das Ergebnis */
function rain() {
  const box = $("podium"); if (!$("result").open) return;
  for (let i = 0; i < 40; i++) {
    const s = make("i", "confetti");
    s.style.cssText = `left:${Math.random() * 100}%;top:-14px;--c:${["#b3261e", "#e9c46a", "#2c6e3f", "#27508f", "#c98a00", "#7a5426"][i % 6]}`;
    box.append(s);
    s.animate([{transform: "none"}, {transform: `translate(${Math.random() * 60 - 30}px,${box.clientHeight + 30}px) rotate(${Math.random() * 700 - 350}deg)`}],
      {duration: 1500 + Math.random() * 1600, delay: Math.random() * 900, easing: "cubic-bezier(.3,.2,.7,1)", fill: "backwards"}).onfinish = () => s.remove();
  }
}
