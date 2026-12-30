"use strict";
/* Kapitel der Spielregeln. Wie sie entstehen, steht in gemeinsam/kapitel.js, die Texte stehen im Sprachpaket. */
const isRussianRule = rules => rules.rule === "russian";
const CHAPTERS = {
  how: {art: () => face(0, "papagei"), parts: (g, rules) => isRussianRule(rules) ? [tidbit(face(1, "krabbe"), g.move)]
    : [tidbit(stroke("M5 5h14v14H5zM9 9v.1M15 15v.1M12 12v.1"), g.roll), tidbit(face(1, "krabbe"), g.move), tidbit(stroke("M5 12.500l5 5L19.500 7"), g.six), tidbit(face(2, "schildkroete"), g.kick)]},
  house: {art: () => stroke("M4 11l8-7 8 7v9H4z"), parts: (g, rules) => (isRussianRule(rules) ? [g.clear] : [g.out, g.clear, g.three]).map(text => make("p", "", text))},
  goal: {art: () => face(2, "krabbe"), parts: g => [g.exact, g.jump, g.win].map(text => make("p", "", text))},
  russian: {if: rules => rules.rule !== "classic", art: () => stroke("M4 4h9v9H4zM11 11h9v9h-9zM8.500 8.500v.1M15.500 15.500v.1"), parts: g => [g.open, g.dice, g.each, g.out, g.catch, g.through, g.buy, g.may, g.win].map(text => make("p", "", text))},
  multi: {only: "multi", art: () => face(3, "schildkroete"), parts: g => [tidbit(face(0, "krabbe"), g.turn), tidbit(face(2, "papagei"), g.watch), tidbit(face(1, "schildkroete"), g.away)]},
  net: NETWORK, about: ABOUT
};
/* Im Spiel gilt das Regelwerk der Partie, im Raum das der Einstellung, im Menü steht alles da */
function openRules(e) {
  const rule = !$("game").hidden && seen ? seen.rule ?? "classic" : room ? room.options.rule ?? "classic" : undefined;
  const chapters = rule === "russian" ? {russian: CHAPTERS.russian, ...CHAPTERS} : CHAPTERS;
  openGuide({}, chapters, {mode: solo || !$("path").hidden ? "solo" : room || step ? "multi" : "", rules: {...room?.options, rule}, inside: !!room, help: e?.currentTarget.dataset.help !== undefined});
}
