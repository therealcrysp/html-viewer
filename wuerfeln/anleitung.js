"use strict";
/* Kapitel der Spielregeln. Wie sie entstehen, steht in gemeinsam/kapitel.js, die Texte stehen im Sprachpaket. */
const CHAPTERS = {
  how: {art: () => face(1, "brille"), parts: g => [tidbit(stroke("M5 5h14v14H5zM9 9v.1M15 15v.1M12 12v.1"), g.roll), tidbit(stroke("M9 7L4 12l5 5M4 12h11a5 5 0 0 0 5-5"), g.back),
    tidbit(stroke("M5 12.500l5 5L19.500 7"), g.keep), tidbit(face(2, "krone"), g.win), tidbit(profFace(), g.coach)]},
  sheet: {art: () => stroke("M5 3.500h14v17H5zM9 8h6M9 12h6M9 16h6"), parts: g => {
    const list = make("ul", "fields");
    list.append(...T.fields.map((name, i) => { const row = make("li"); row.append(make("b", "", name), make("span", "", T.notes[i])); return row; }));
    return [list, ...[g.bonus, g.full, g.streets, g.jackpot, g.strike].map(text => make("p", "", text))];
  }},
  multi: {only: "multi", art: () => face(3, "hase"), parts: g => [tidbit(face(0, "katze"), g.turn), tidbit(face(5, "koch"), g.watch), tidbit(face(4, "pirat"), g.away)]},
  net: NETWORK, about: ABOUT
};
function openRules(e) { openGuide({}, CHAPTERS, {mode: solo || !$("path").hidden ? "solo" : room || step ? "multi" : "", rules: room?.options || {}, inside: !!room, help: e?.currentTarget.dataset.help !== undefined}); }
