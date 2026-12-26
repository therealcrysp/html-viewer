"use strict";
/* Die Spielregeln zum Nachschlagen: welche Kapitel es gibt und welches Bild vor welchem Satz steht. Die Texte stehen im Sprachpaket unter guide. */
const sampleGem = (l, more = "") => `<span class="gem ${l}">${gemArt(l)}${more}</span>`, inset = (l, x, y, size) => `<g class="${l}">${gemArt(l).replace("<svg ", `<svg x="${x}" y="${y}" width="${size}" height="${size}" `)}</g>`; // inset: ein Stein als Teil eines größeren Bildes
const GAUGE = sym(`<circle cx="20" cy="20" r="18.500" fill="var(--sheet)" stroke="var(--rim)"/><path d="M10.100 29.900A14 14 0 1 1 29.900 29.900" pathLength="12" stroke-dasharray=".64 .36" fill="none" stroke="var(--energy)" stroke-width="5"/><path d="M22.500 10.500l-8.500 11h5.200L17 30l8.800-11.300h-5.300z" fill="var(--energy)"/>`);
const RINGS = sym(`<g transform="rotate(-20 20 20)" fill="none" stroke-width="2.200"><path d="M1.500 20a18.500 6.600 0 0 1 37 0" stroke="#ffb35c"/><path d="M5.500 20a14.500 4.400 0 0 1 29 0" stroke="#e4ecff"/></g><circle cx="20" cy="20" r="10.500" ${fillOf("oglass")}/><g transform="rotate(-20 20 20)" fill="none" stroke-width="2.200"><path d="M1.500 20a18.500 6.600 0 0 0 37 0" stroke="#ffb35c"/><path d="M5.500 20a14.500 4.400 0 0 0 29 0" stroke="#e4ecff"/></g>`); // So sieht ein sehr schweres Level auf der Karte aus
const SWAPPED = sym(`${inset("a", 0, 9, 21)}${inset("b", 19, 9, 21)}${nib("M11 6.500q9-6 18 0M29 6.500l-.6-4.500M29 6.500l-4.600.6M29 34.500q-9 6-18 0M11 34.500l.6 4.500M11 34.500l4.600-.6", "#fff", 2)}`), trio = gems => sym([...gems].map((l, i) => inset(l, i * 13, 12, 14)).join(""));
/* Eine Form und das Extra, das sie hinterlässt */
function recipe({kind, title, rows, text}) { const row = tidbit(pattern(rows), make("b", "", `${title}: ${NAME[kind]}`), make("br"), text[0].toUpperCase() + text.slice(1)); row.classList.add("recipe"); row.firstChild.after(emblem(ICON[kind])); return row; }
/* Kapitel: für wen es gilt, sein Bild und seine Sätze. g sind die Texte, rules die Einstellungen, nach denen gerade gespielt wird */
const CHAPTERS = {
  way: {only: "solo", art: () => RINGS, parts: g => [
    tidbit(GAUGE, g.fuel), tidbit(sampleGem("a", `<span class="bale">${ENERGY}</span>`), g.energy(Rules.REFILL)), tidbit(HAND, T.askGoal), tidbit(trio("aec"), g.code),
    tidbit(THING.riddle, g.riddle), tidbit(ICON["$"], g.finale), tidbit(RINGS, g.hard)]},
  things: {only: "solo", art: () => THING["2"], parts: () => { const box = make("div", "shelf"); box.append(...Object.keys(T.hurdles).map(k => showcase(k, PICTURE[k]))); return [make("p", "", T.tapToSee), box]; }},
  stones: {art: () => sampleGem("b"), parts: g => [tidbit(SWAPPED, g.swap), tidbit(trio("ddd"), g.match), tidbit(THING.score, g.points), tidbit('<b class="times">×2</b>', g.chain(Rules.MAX_FACTOR))]},
  gifts: {if: rules => rules.extras, art: () => ROCKET, parts: g => [make("p", "", g.leave), ...SHAPE.map(recipe)]},
  mixes: {if: rules => rules.extras, art: () => ICON["$"], parts: g => [tidbit(HAND, g.two), tidbit(ICON["@"], g.pulsar), tidbit(ICON["%"], g.comet), tidbit(ICON["*"], g.rest)]},
  free: {only: "solo", art: () => THING.score, title: () => T.freeGame, parts: g => [tidbit(CHEQUERED, g.goal), tidbit(ICON["*"], g.boom), tidbit(stroke(SLIDERS), T.saveNote)]},
  shop: {only: "solo", art: () => make("i", "coin"), title: () => T.coinsShop, parts: g => [tidbit(make("i", "coin"), T.coinsNote), tidbit(ICON["*"], g.use), tidbit(ROCKET, g.turn)]},
  race: {only: "multi", art: () => racer(1), title: () => T.race, parts: (g, rules, inside) => [tidbit(racer(2, "shuttle"), g.start), tidbit(CHEQUERED, inside ? T.raceGoal(T.pts(rules.goal), T.within(rules.minutes)) : T.raceGoal()), tidbit(ENERGY, g.energy(Rules.HAY)), tidbit(racer(3, "robo"), g.help)]},
  net: NETWORK, about: ABOUT
};
const BASICS = {swap: {art: () => SWAPPED}, energy: {only: "solo", art: () => sampleGem("d", `<span class="bale">${ENERGY}</span>`)}, gift: {if: rules => rules.extras, art: () => ROCKET}};
function openRules(e) {
  wake(); const rules = solo ? {...soloSettings, extras: state.extras} : room?.options || cleanOptions();
  openGuide(BASICS, CHAPTERS, {mode: solo ? "solo" : room || step ? "multi" : "", rules, inside: !!room && /^(lobby|race|done)$/.test(room.phase), help: e?.currentTarget.dataset.help !== undefined});
}
