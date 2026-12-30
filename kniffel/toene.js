"use strict";
/* Die Töne von Kniffel, alle aus tone und rush. */
const sound = {
  shake: () => { for (let i = 0; i < 6; i++) rush(1800 + i % 2 * 900, 900, {at: i * .055, long: .05, volume: .14}); },
  hit: (at = 0) => { rush(2400, 500, {at, long: .05, volume: .2, type: "lowpass"}); tone(210, {at, to: 130, long: .07, volume: .16, type: "triangle"}); },
  keep: () => tone(560, {to: 880, long: .08, volume: .12, type: "triangle"}),
  back: () => tone(700, {to: 380, long: .1, volume: .1, type: "triangle"}),
  write: () => { rush(3200, 1400, {long: .12, volume: .1}); tone(660, {at: .08, long: .12, volume: .12, type: "triangle"}); tone(990, {at: .16, long: .18, volume: .12, type: "triangle"}); },
  strike: () => { rush(900, 2600, {long: .2, volume: .14}); tone(300, {to: 150, at: .08, long: .25, volume: .14, type: "triangle"}); },
  kniffel: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, {at: i * .09, long: .22, volume: .17, type: "square"})),
  turn: () => [523, 659, 784].forEach((f, i) => tone(f, {at: i * .09, long: .18, volume: .15, type: "triangle"})),
  end: () => { [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => tone(f, {at: [0, .12, .24, .36, .6, .84, .96][i], long: i === 6 ? .7 : .2, volume: .16, type: "triangle"})); for (let i = 0; i < 12; i++) rush(1500 + Math.random() * 1200, 2600, {at: 1.1 + i * .06, long: .07, volume: .09}); }
};
