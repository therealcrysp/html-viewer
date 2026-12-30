"use strict";
/* Kapitel der Spielregeln. Wie sie entstehen, steht in gemeinsam/kapitel.js, die Texte stehen im Sprachpaket. */
const CHAPTERS = {
  how: {art: () => face(0, "brille"), parts: g => [tidbit(stroke("M5 5h14v14H5zM9 9v.1M15 15v.1M12 12v.1"), g.roll), tidbit(face(1, "katze"), g.move),
    tidbit(stroke("M5 12.500l5 5L19.500 7"), g.six), tidbit(face(2, "pirat"), g.kick)]},
  house: {art: () => stroke("M4 11l8-7 8 7v9H4z"), parts: g => [g.out, g.clear, g.three].map(text => make("p", "", text))},
  goal: {art: () => face(3, "krone"), parts: g => [g.exact, g.jump, g.win].map(text => make("p", "", text))},
  multi: {only: "multi", art: () => face(3, "hase"), parts: g => [tidbit(face(0, "katze"), g.turn), tidbit(face(2, "koch"), g.watch), tidbit(face(1, "pirat"), g.away)]},
  net: NETWORK, about: ABOUT
};
function openRules(e) { openGuide({}, CHAPTERS, {mode: solo || !$("path").hidden ? "solo" : room || step ? "multi" : "", rules: room?.options || {}, inside: !!room, help: e?.currentTarget.dataset.help !== undefined}); }
