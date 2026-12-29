"use strict";
/* Alle Bilder des Wortgartens außer den Figuren: Extras, Hindernisse, Aufgaben, Futter und die besonderen Steine der Jahreszeiten. Sie liegen in tiles/, welche Zelle was ist, steht in tiles/liste.js. */
for (const sheet of ["extras", "hindernisse", "zeichen"]) laySheet(sheet, `.cut.${sheet}`);
const ICON = {"%": cut("mini"), "*": cut("bomb"), "^": cut("rocket"), "!": cut("storm"), "?": cut("lens")};
const DROP = cut("drop");
/* Die Biene besteht aus zwei Bildern, damit ihre Flügel im Flug schlagen */
const THING = {
  1: cut("iceCracked"), 2: cut("iceChipped"), 3: cut("ice"), "&": cut("seed"), "+": cut("bloom"), "#": cut("weed"), [VINE]: cut("vine"), 5: cut("root"), 6: cut("rootThick"), 7: cut("gnome1"), 8: cut("gnome2"), 9: cut("gnome3"), [BUDS[0]]: cut("budOpen"), [BUDS[1]]: cut("budHalf"), [BUDS[2]]: cut("budShut"), [WORM]: cut("worm"), "frost": cut("frost"), "dry": cut("dry"),
  bee: `<span class="duo">${cut("beeWings").replace('class="cut', 'class="wings cut')}${cut("bee")}</span>`, honey: cut("honey"), chain: cut("chain"), riddle: cut("riddle"), star: cut("star")
};
const SNACKS = Object.fromEntries(["pferd", "igel", "hund", "maus", "hase", "katze"].map(k => [k, cut(`${k}Food`)]));
const STARS = Object.fromEntries(["weihnachten", "halloween", "sommer", "fruehling"].map(k => [k, cut(k)]));
