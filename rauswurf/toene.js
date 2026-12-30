"use strict";
/* Die Töne von Rauswurf, alle aus tone und rush. */
const sound = {
  shake: () => { for (let i = 0; i < 6; i++) rush(1800 + i % 2 * 900, 900, {at: i * .055, long: .05, volume: .14}); },
  hit: (at = 0) => { rush(2400, 500, {at, long: .05, volume: .2, type: "lowpass"}); tone(210, {at, to: 130, long: .07, volume: .16, type: "triangle"}); },
  hop: i => tone(420 + i * 55, {to: 520 + i * 55, long: .07, volume: .12, type: "triangle"}),
  /* Prügelei: Staubrauschen, Treffer durcheinander und am Ende das Pfeifen des Wegfliegenden */
  brawl: () => {
    rush(400, 1600, {long: .95, volume: .08});
    [0, .12, .23, .37, .49, .62, .74, .87].forEach((at, i) => { rush(i % 2 ? 2600 : 900, 250, {at, long: .09, volume: .2, type: "lowpass"}); tone(i % 3 ? 170 : 270, {at, to: 70, long: .1, volume: .13, type: "square"}); });
    tone(350, {at: 1, to: 1300, long: .4, volume: .14, type: "triangle"});
  },
  home: () => [659, 880, 1175].forEach((f, i) => tone(f, {at: i * .07, long: .16, volume: .14, type: "triangle"})),
  out: () => tone(300, {to: 760, long: .18, volume: .14, type: "triangle"}),
  turn: () => [523, 659, 784].forEach((f, i) => tone(f, {at: i * .09, long: .18, volume: .15, type: "triangle"})),
  end: () => { [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => tone(f, {at: [0, .12, .24, .36, .6, .84, .96][i], long: i === 6 ? .7 : .2, volume: .16, type: "triangle"})); for (let i = 0; i < 12; i++) rush(1500 + Math.random() * 1200, 2600, {at: 1.1 + i * .06, long: .07, volume: .09}); }
};
