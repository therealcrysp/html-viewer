"use strict";
/* Die Spielregeln zum Nachschlagen: welche Kapitel es gibt und welches Bild vor welchem Satz steht. Die Texte stehen im Sprachpaket unter guide. */
/* Ein echter Stein als Bild, mit look zum Beispiel mit Tau */
function sampleStone(letter, look = "", extra = "") { const t = tileOf(letter, BASE[letter] ?? ""); if (look) t.className += ` ${look}`; t.insertAdjacentHTML("beforeend", extra); if (look.includes("dew")) { const e = make("span", "bale"); e.innerHTML = DROP; t.firstChild.append(e); } return t; }
const WAVES = `<svg viewBox="0 0 40 40" aria-hidden="true">${[["#ffd75e", 14], ["#ffd75e", 17], ["#ffd75e", 20], ["#ffb04a", 28], ["#ff7d6b", 35]].map(([color, high], i) => `<rect x="${2 + i * 7.5}" y="${38 - high}" width="6" height="${high}" rx="2" fill="${color}" stroke="#14233a" stroke-opacity=".35"/>`).join("")}</svg>`; // Schwierigkeit: normal, schwer, sehr schwer
const [ONE, TWO, THREE] = T.sampleWord; // Buchstaben für die Beispielsteine
/* Kapitel: für wen es gilt, sein Bild und seine Sätze. g sind die Texte, rules die Einstellungen, nach denen gerade gespielt wird */
const CHAPTERS = {
  way: {only: "solo", art: () => document.querySelector("#solo-go .cloudy").cloneNode(true), parts: g => [
    tidbit(DROP, g.drop), tidbit(sampleStone(ONE, "hay dew"), g.dew(Rules.DEW)), tidbit(ICON[Rules.ROCKET], g.fire), tidbit(HAND, T.askGoal),
    tidbit(sampleStone(THREE, "wanted"), g.letter), tidbit(ICON[Rules.STORM], g.finale), tidbit(WAVES, g.hard)]},
  things: {only: "solo", art: () => THING[PICTURE.block], parts: g => { const box = make("div", "shelf"); box.append(...Object.keys(T.hurdles).map(k => showcase(k, THING[PICTURE[k]]))); return [make("p", "", T.tapToSee), box]; }},
  words: {art: () => sampleStone(TWO), parts: g => [tidbit(HAND, g.pull), tidbit(sampleStone(g.odd), g.spell), tidbit(sampleStone("K" in BASE ? "K" : "К"), g.value), tidbit('<span class="pic long"><i>×2</i></span>', g.double(Rules.DOUBLE_AT))]},
  gifts: {if: rules => rules.extras, art: () => ICON[Rules.ROCKET], parts: g => [tidbit(HAND, g.leave), ...[[Rules.ROCKET, Rules.ROCKET_AT], [Rules.BOMB, Rules.BOMB_AT], [Rules.STORM, Rules.STORM_AT], [Rules.MINI]].map(([kind, n]) => tidbit(ICON[kind], make("b", "", NAME[kind]), n ? ` ${T.fromLetters(n)}` : "", make("br"), T.gifts[kind])), tidbit(THING.star, g.chain)]},
  free: {only: "solo", art: () => THING.star, title: () => T.freeGame, parts: g => [tidbit(CHEQUERED, g.goal), tidbit(stroke("M7 8.500c-5 0-5 7 0 7 3 0 7-7 10-7 5 0 5 7 0 7-3 0-7-7-10-7z"), g.endless), tidbit(ICON[Rules.BOMB], g.boom), tidbit(stroke(SLIDERS), T.saveNote)]},
  shop: {only: "solo", art: () => make("i", "coin"), title: () => T.coinsShop, parts: g => [tidbit(make("i", "coin"), T.coinsNote), tidbit(ICON[Rules.BOMB], g.use), tidbit(ICON["?"], g.lens)]},
  race: {only: "multi", art: () => horse(1), title: () => T.together, parts: (g, rules, inside) => [tidbit(horse(2), g.start), tidbit(CHEQUERED, inside ? T.raceGoal(T.pts(rules.goal), T.within(rules.minutes)) : T.raceGoal()), tidbit(PETS[pet].snack, g.food(T.pets[pet].food, Rules.HAY))]},
  net: NETWORK, about: ABOUT
};
const BASICS = {word: {art: () => sampleStone(ONE, "", HAND)}, dew: {only: "solo", art: () => sampleStone(TWO, "hay dew")}, gift: {if: rules => rules.extras, art: () => ICON[Rules.ROCKET]}};
function openRules(e) {
  wake(); const rules = solo ? {...soloSettings, extras: state.extras} : room?.options || cleanOptions();
  openGuide(BASICS, CHAPTERS, {mode: solo ? "solo" : room || step ? "multi" : "", rules, inside: !!room && /^(lobby|race|done)$/.test(room.phase), help: e?.currentTarget.dataset.help !== undefined});
}
