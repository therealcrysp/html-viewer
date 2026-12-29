"use strict";
/* Alle Bilder der Sternreise: Steine, Extras, Hindernisse, besondere Steine und Aufgaben. Sie liegen in tiles/, welche Zelle was ist, steht in tiles/liste.js. */
laySheet("steine", ".cut.steine"); laySheet("extras", ".cut.extras,.coin::before,.flying.money"); laySheet("hindernisse", ".cut.hindernisse"); addStyle(`.coin::before,.flying.money{${SPOTS.coin.at};scale:1.06667}`);
const gemArt = l => cut(l), ENERGY = cut("energy"), FLYER = cut("rocket"), ROCKET = cut("rockets"), ICE = cut("ice"); // FLYER: die einzelne Rakete im Flug
const ICON = {"-": ROCKET, "|": ROCKET, "%": cut("comet"), x: cut("laser"), "$": cut("nova"), "*": cut("bomb"), "@": cut("pulsar")};
/* Was es nur in den Leveln gibt */
const THING = {
  "1": cut("cracked"), "2": cut("rock"), "3": cut("plate"), s: cut("slime"), "&": cut("pod"), "=": cut("shield"), u: cut("coreHurt"), v: cut("core"), w: cut("prism"), m: cut("magma"), p: cut("imp1"), q: cut("imp2"), r: cut("imp3"),
  dust: cut("dust"), warp: cut("warp"), riddle: cut("riddle"), score: cut("score")
};
/* Formen der Steine für die farbigen Splitter in effekte.js, im Feld 40 × 40 */
const SHAPES = {
  a: "M20 33C10 26 5 20 5 13.500A7.500 7.500 0 0 1 20 10a7.500 7.500 0 0 1 15 3.500C35 20 30 26 20 33z", b: "M20 4L35 19 20 34 5 19z", c: "M13 5h14l8 8v13l-8 8H13l-8-8V13z",
  d: "M20 3.500l4.700 10.200 11.100 1.300-8.200 7.600 2.200 11L20 28.100 10.200 33.600l2.200-11L4.200 15l11.100-1.300z", e: "M20 6l15 25H5z", f: "M20 4a15 15 0 1 0 .01 0z", g: "M20 3c5 8 11.500 13 11.500 19.500a11.500 11.500 0 0 1-23 0C8.500 16 15 11 20 3z"
};
const twinkle = (x, y, r) => `M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y}Q${x + r * .14} ${y + r * .14} ${x} ${y + r}Q${x - r * .14} ${y + r * .14} ${x - r} ${y}Q${x - r * .14} ${y - r * .14} ${x} ${y - r}z`; // Stern mit vier Zacken
/* Bilder zu Aufgaben, Regeln und Hinweisen */
const PULLED = sym(`${inset("b", 1, 8, 24)}${nib("M30 13.500l-6 6.500 6 6.500M37.500 13.500l-6 6.500 6 6.500", "#5ff5ff", 3.200)}`), arrowOf = pull => `<svg class="pull" viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(${[0, 180, 90, -90][pull]} 12 12)" d="M12 4v15M5.500 12.500L12 19l6.500-6.500"/></svg>`;
const PICTURE = {block: THING["2"], slime: THING.s, pod: THING["&"], dust: THING.dust, frost: `<span class="iced b">${gemArt("b")}${ICE}</span>`, core: THING.v, warp: THING.warp, prism: THING.w, magma: THING.m, imp: THING.r, pull: PULLED, riddle: THING.riddle, score: THING.score};
