"use strict";
/* ---------- Töne ----------
   Kurze Signale wie in einem Messenger. Die Karten mit Geräuschen stehen in geraeusche.js. */
const sound = {
  tap: () => tone(620, {to: 700, long: .06, volume: .07, type: "triangle"}), send: () => { rush(700, 3600, {long: .2, volume: .1}); tone(520, {to: 1040, long: .16, volume: .12}); }, undo: () => tone(880, {to: 440, long: .16, volume: .1}),
  pop: (n = 0) => tone(420 + n % 7 * 36, {to: 660 + n % 7 * 48, long: .1, volume: .14, type: "triangle"}), open: (n = 0) => { tone(560 + n * 40, {long: .07, volume: .13, type: "triangle"}); tone(840 + n * 60, {at: .07, long: .15, volume: .13, type: "triangle"}); },
  ask: () => { tone(784, {long: .1, volume: .14, type: "triangle"}); tone(1047, {at: .11, long: .1, volume: .14, type: "triangle"}); tone(1319, {at: .22, long: .22, volume: .13, type: "triangle"}); }, turn: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, {at: i * .08, long: .18, volume: .15, type: "triangle"})),
  laugh: () => { for (let i = 0; i < 4; i++) tone(620 - i * 30, {at: i * .08, to: 760 - i * 40, long: .06, volume: .1, type: "triangle"}); },
  pin: mine => { rush(2600, 300, {long: .09, volume: .35, type: "lowpass"}); tone(190, {to: 90, long: .1, volume: .24, type: "triangle"}); (mine ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047]).forEach((f, i) => tone(f, {at: .12 + i * .08, long: .24, volume: .14, type: "triangle"})); },
  poke: () => { for (const at of [0, .16, .32]) tone(170, {at, long: .11, volume: .22, type: "square"}); }, late: () => { tone(330, {to: 200, long: .3, volume: .12, type: "triangle"}); },
  end: () => { [523, 523, 523, 698, 880, 784, 698, 1047].forEach((f, i) => { const at = [0, .11, .22, .33, .55, .77, .88, .99][i]; tone(f, {at, long: i === 7 ? .7 : .2, volume: .16, type: "triangle"}); tone(f / 2, {at, long: .18, volume: .07, type: "square"}); }); for (let i = 0; i < 14; i++) rush(1300 + Math.random() * 1300, 2600, {at: 1.100 + i * .06 + Math.random() * .04, long: .07, volume: .09}); }
};
