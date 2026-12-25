"use strict";
/* Die Spielregeln zum Nachschlagen: welche Kapitel es gibt und welches Bild vor welchem Satz steht. Die Texte stehen im Sprachpaket unter guide. */
/* Ein echter Stein als Bild, mit look zum Beispiel mit Tau */
function sampleStone(letter, look = "", extra = "") { const t = tileOf(letter, BASE[letter] ?? ""); if (look) t.className += ` ${look}`; t.insertAdjacentHTML("beforeend", extra); if (look.includes("dew")) { const e = make("span", "bale"); e.innerHTML = DROP; t.firstChild.append(e); } return t; }
const WAVES = `<svg viewBox="0 0 40 40" aria-hidden="true">${[["#ffd75e", 14], ["#ffd75e", 17], ["#ffd75e", 20], ["#ffb04a", 28], ["#ff7d6b", 35]].map(([color, high], i) => `<rect x="${2 + i * 7.5}" y="${38 - high}" width="6" height="${high}" rx="2" fill="${color}" stroke="#14233a" stroke-opacity=".35"/>`).join("")}</svg>`; // Schwierigkeit: normal, schwer, sehr schwer
const FLAG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4v33" stroke="#7b5a3c" stroke-width="3.500" stroke-linecap="round"/><path d="M10.500 5.500h24v17h-24z" fill="#fff" stroke="#14233a" stroke-width="1.500" stroke-linejoin="round"/><path d="M10.500 5.500h6v5.700h-6zM22.500 5.500h6v5.700h-6zM16.500 11.200h6v5.700h-6zM28.500 11.200h6v5.700h-6zM10.500 16.900h6v5.600h-6zM22.500 16.900h6v5.600h-6z" fill="#14233a"/></svg>`;
const [ONE, TWO, THREE] = T.sampleWord; // Buchstaben für die Beispielsteine
/* Kapitel: für wen es gilt, sein Bild und seine Sätze. solo: nur allein, multi: nur im Rennen. g sind die Texte, rules die Einstellungen, nach denen gerade gespielt wird */
const CHAPTERS = {
  way: {only: "solo", art: () => document.querySelector("#solo-go .cloudy").cloneNode(true), parts: g => [
    tidbit(DROP, g.drop), tidbit(sampleStone(ONE, "hay dew"), g.dew(Rules.DEW)), tidbit(goalArt({type: "long", what: Rules.RAINBOW_AT}), g.free(Rules.RAINBOW_AT)), tidbit(HAND, g.ask),
    tidbit(sampleStone(THREE, "wanted"), g.letter), tidbit(ICON[Rules.STORM], g.finale), tidbit(WAVES, g.hard)]},
  things: {only: "solo", art: () => THING[PICTURE.block], parts: g => { const box = make("div", "shelf"); box.append(...Object.keys(T.hurdles).map(k => showcase(k, THING[PICTURE[k]]))); return [make("p", "", g.note), box]; }},
  words: {art: () => sampleStone(TWO), parts: g => [tidbit(HAND, g.pull), tidbit(sampleStone(g.odd), g.spell), tidbit(sampleStone("K" in BASE ? "K" : "К"), g.value), tidbit('<span class="pic long"><i>×2</i></span>', g.double(Rules.DOUBLE_AT))]},
  gifts: {if: rules => rules.extras, art: () => ICON[Rules.ROCKET], parts: g => [tidbit(HAND, g.leave), ...[[Rules.ROCKET, Rules.ROCKET_AT], [Rules.BOMB, Rules.BOMB_AT], [Rules.STORM, Rules.STORM_AT], [Rules.MINI]].map(([kind, n]) => tidbit(ICON[kind], make("b", "", NAME[kind]), n ? ` ${T.fromLetters(n)}` : "", make("br"), T.gifts[kind])), tidbit(THING.star, g.chain)]},
  free: {only: "solo", art: () => THING.star, title: () => T.freeGame, parts: g => [tidbit(FLAG, g.goal), tidbit(ICON[Rules.BOMB], g.boom), tidbit(stroke("M4 7h16M4 17h16M9 4.500v5M15 14.500v5"), g.save)]},
  shop: {only: "solo", art: () => make("i", "coin"), title: () => T.coinsShop, parts: g => [tidbit(make("i", "coin"), T.coinsNote), tidbit(ICON[Rules.BOMB], g.use), tidbit(ICON["?"], g.lens)]},
  race: {only: "multi", art: () => horse(1), title: () => T.together, parts: (g, rules, inside) => [tidbit(horse(2), g.start), tidbit(FLAG, inside ? g.goal(T.pts(rules.goal), T.within(rules.minutes)) : g.goal()), tidbit(PETS[pet].snack, g.food(T.pets[pet].food, Rules.HAY))]},
  net: {only: "multi", art: () => stroke("M2.500 9.500a14 14 0 0 1 19 0M6 13.500a9 9 0 0 1 12 0M9.500 17.200a4 4 0 0 1 5 0M12 20.200v.1"), title: () => T.connection.title, parts: () => { const g = T.connection; return [tidbit(stroke("M2.500 9.500a14 14 0 0 1 19 0M6 13.500a9 9 0 0 1 12 0M9.500 17.200a4 4 0 0 1 5 0M12 20.200v.1"), g.wifi), tidbit(stroke("M8 3.500h8a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 19V5A1.500 1.500 0 0 1 8 3.500zM11 17.500h2"), g.hotspot), tidbit(stroke("M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15"), g.lost)]; }},
  about: {art: () => stroke("M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5M12 7.800v.1"), parts: g => [make("p", "", g.local), make("p", "", T.serverNote), make("p", "", T.licenceNote)]}
};
const BASICS = {word: () => sampleStone(ONE, "", HAND), dew: () => sampleStone(TWO, "hay dew"), gift: () => ICON[Rules.ROCKET]};
/* Öffnet die Regeln. Im Spiel steht dort nur, was gerade gilt, im Menü alles. */
function openRules(e) {
  wake(); const rules = solo ? soloSettings : room?.options || cleanOptions(), mode = solo ? "solo" : room || step ? "multi" : "", inside = !!room && /^(lobby|race|done)$/.test(room.phase), extras = solo ? state.extras : rules.extras;
  $("basics").replaceChildren(...Object.entries(BASICS).filter(([k]) => k === "word" || (k === "gift" ? extras : mode !== "multi")).map(([k, art]) => showcase(k, art())));
  $("guide").replaceChildren(...Object.entries(CHAPTERS).filter(([, c]) => (!mode || !c.only || c.only === mode) && (!c.if || c.if({...rules, extras}))).map(([k, c]) => chapter(k, c.art(), c.title?.() || T.guide[k].title, ...c.parts(T.guide[k], rules, inside))));
  $("rules").showModal(); $("rules").scrollTop = 0; if (e?.currentTarget.dataset.help !== undefined) unroll(document.querySelector('#guide [data-key="net"]'), true);
}
