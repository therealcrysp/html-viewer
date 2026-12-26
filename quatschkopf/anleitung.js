"use strict";
/* Kapitel der Spielregeln. Wie sie entstehen, steht in gemeinsam/kapitel.js, die Texte stehen im Sprachpaket. */
const portraitOf = kind => { const e = face(0, kind); e.classList.add("small"); return e; };
const CHAPTERS = {
  how: {art: () => mascot("wow"), parts: g => [tidbit(portraitOf("ente"), g.ask), tidbit(stroke(PENCIL), g.send), tidbit(LOCKART.replace("glyph", "stroke"), g.open), tidbit(PINART, g.pin), tidbit(mascot(), g.win)]},
  cards: {art: () => stroke("M8.500 4.500h9a2 2 0 0 1 2 2v9M4.500 8.500h9a2 2 0 0 1 2 2v9h-11z"), parts: g => [tidbit(stroke("M8.500 4.500h9a2 2 0 0 1 2 2v9M4.500 8.500h9a2 2 0 0 1 2 2v9h-11z"), g.pool), tidbit(stroke("M4.500 7l7.500-3 7.500 3-7.500 3zM4.500 12l7.500 3 7.500-3M4.500 17l7.500 3 7.500-3"), g.used), tidbit(stroke(SWAP), g.swap), tidbit(stroke(PENCIL), g.own), tidbit(stroke("M4.500 5.500h6v13h-6zM13.500 5.500h6v13h-6z"), g.pair), tidbit(stroke(BACKWARD), g.back), tidbit(stroke(VOICE), g.sound)]},
  laugh: {art: () => LAUGHART, parts: g => [tidbit(LAUGHART, g.react), tidbit(PINART, g.vote), ...solo ? [] : [tidbit(stroke("M9 11V5.500a1.700 1.700 0 0 1 3.400 0V11l5 1.200q2 .5 1.600 2.600l-.9 5.200H10l-4.300-5.400q-1-1.400.4-2.200 1-.5 1.900.4zM4 5l1.500 1M9.500 2.500l.2-1M15.500 4.500l1.500-1"), g.nudge)]]},
  solo: {art: () => portraitOf("oma"), parts: g => [tidbit(portraitOf("kevin"), g.play), tidbit(portraitOf("chef"), g.taste), ...solo ? [] : [tidbit(portraitOf("herbert"), g.fill)]]},
  net: NETWORK, about: ABOUT
};
function openRules(e) { openGuide({}, CHAPTERS, {mode: solo || !$("path").hidden ? "solo" : room || step ? "multi" : "", rules: room?.options || {}, inside: !!room, help: e?.currentTarget.dataset.help !== undefined}); }
