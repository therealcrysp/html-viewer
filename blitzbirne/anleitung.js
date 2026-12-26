"use strict";
/* Kapitel der Spielregeln. Wie sie entstehen, steht in gemeinsam/kapitel.js, die Texte stehen im Sprachpaket. */
const SHEET = "M5 6h14v13.500H5zM5 10.500h14M9 4v4M15 4v4";
const CHAPTERS = {
  play: {art: () => bulbArt("wow"), parts: g => [tidbit(racer(2, "karotte"), g.same), tidbit(stroke("M4 5.500h16v10H10l-4 4v-4H4zM8 9h8M8 12h5"), g.read), tidbit(bulbArt("dizzy"), g.slip), tidbit(CHEQUERED, g.win)]},
  solo: {only: "solo", art: () => thingArt("clock"), title: () => T.solo, parts: g => [tidbit(thingArt("clock"), g.best), tidbit(stroke(SHEET), g.daily), tidbit(sym(HEART.replace("var(--heart)", "#ff4f6d"), 100), g.endless), tidbit(headArt("frog"), g.practise)]},
  pranks: {only: "multi", if: rules => rules.pranks !== false, art: () => THROWN[0](), parts: g => [tidbit(stroke("M13 3L5 13.500h6L9.500 21 18 10h-6z"), g.earn), tidbit(racer(4, "ananas"), g.aim), tidbit(THROWN[0](), g.cake), tidbit(THROWN[1](), g.rest)]},
  net: NETWORK, about: ABOUT
};
function openRules(e) { openGuide({}, CHAPTERS, {mode: solo || !$("path").hidden ? "solo" : room || step ? "multi" : "", rules: room?.options || {}, inside: !!room, help: e?.currentTarget.dataset.help !== undefined}); }
