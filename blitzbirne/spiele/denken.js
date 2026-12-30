"use strict";
/* Minispiele zum Mitdenken */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);
  /* Weiche Hintergründe: wash ist eine Fläche mit Verlauf von oben nach unten, glow ein Lichtschein, cloud eine Wolke */
  const wash = (id, from, to, d) => `<linearGradient id="wash-${id}" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>` + full(`url(#wash-${id})`, d);
  const glow = (id, x, y, r, color, opacity = .6) => `<radialGradient id="glow-${id}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>` + dot(x, y, r, `url(#glow-${id})`);
  const cloud = (x, y, k = 1, name = "") => `<g class="${name}"><g transform="translate(${x} ${y}) scale(${k})">${dot(1, 5, 15, "#bfe6fb", 4)}${[[-9, 1, 6], [-1, -3, 8.500], [9, 0, 7]].map(([a, b, r]) => dot(a, b, r, "#fff")).join("")}${dot(0, 4, 15, "#fff", 4)}</g></g>`;
  const table = (id, y) => wash(`table-${id}`, "#d99a5e", "#b87840", `M0 ${y}h100V120H0z`) + nib(`M0 ${y + .8}h100`, "#efb880", 1.600) + nib(`M8 ${y + 6}q18 2 34 0M58 ${y + 9}q16-2 32 0`, "#a56a36", .9);
  /* Dieselbe Stelle für eigene Bewegungen, in Bildpunkten */
  const spotOf = (stage, e, x, y) => { const u = stage.box.clientWidth / WIDE; return `${(x * u - e.offsetWidth / 2).toFixed(1)}px ${(y * u - e.offsetHeight / 2).toFixed(1)}px`; }, late = (e, s) => { e.style.setProperty("--late", `${s}s`); return e; };

  /* Das Wort sagt Rot, geschrieben ist es blau */
  const TINTS = {red: "#ff4747", blue: "#3f8cff", yellow: "#ffd21f", white: "#fffaf0"};
  GAMES.ink = {
    kind: "think", icon: () => tileArt("iconPaint"),
    plan(dice) { const names = Object.keys(TINTS), rounds = []; while (rounds.length < 5) { const word = oneOf(dice, names), tint = oneOf(dice, names.filter(n => n !== word)); if (rounds.at(-1)?.tint !== tint) rounds.push({word, tint}); } return {rounds, order: mixed(dice, names)}; },
    play(stage, {rounds, order}) {
      stage.paint(wash("ink", "#6a54ab", "#4a3a7d") + glow("ink", 50, 32, 52, "#a48bea", .55) + wash("ink-table", "#4a3a82", "#33275c", "M0 71Q50 63 100 71V120H0z") + nib("M0 71Q50 63 100 71", "#7a65bd", 1.400) + [[12, 14, 5, "#ff4747"], [90, 20, 4, "#ffd21f"], [84, 9, 2.500, "#3f8cff"], [8, 52, 3, "#3f8cff"], [94, 50, 3.500, "#ff4747"], [18, 23, 2, "#ffd21f"]].map(([x, y, r, c]) => dot(x, y, r, c, r, ' opacity=".45"')).join("")); let at = 0; const word = stage.write("", 50, 34, 21, {name: "paintword"}), marks = rounds.map((_, i) => stage.put("", 50 + (i - 2) * 8, 60, 5, {name: "mark"}));
      const show = () => { word.textContent = T.colors[rounds[at].word]; word.style.color = TINTS[rounds[at].tint]; stage.fit(word, 23, 80); stage.beat(word, [{transform: "scale(.5) rotate(-7deg)", opacity: 0}, {transform: "scale(1.1) rotate(2deg)", opacity: 1, offset: .6}, {transform: "none", opacity: 1}], 240); }; show();
      order.forEach((tint, i) => { const e = stage.put(tileArt(`${tint}Paint`), 28 + i % 2 * 44, i < 2 ? 81.500 : 105, 25, {name: "tint", label: T.colors[tint], tap: () => { if (tint !== rounds[at].tint) return stage.lose(e); marks[at].classList.add("on"); if (++at === rounds.length) return stage.win(e); sound.good(at); stage.hop(e); stage.hop(marks[at - 1]); stage.burst(e.at.x, e.at.y, [TINTS[tint]], 7, 14); show(); }}); stage.show(e, i * 40); });
    }
  };

  /* Zwei Wippen verraten, wer am schwersten ist */
  const seesaw = (x, y, down) => dot(x, y + 20.500, 15, "#2a1745", 1.800, ' opacity=".18"') + `<path d="M${x - 1.600} ${y + 1.500}q1.600-2.600 3.200 0l7.200 15.500q1 3-2 3H${x - 6.800}q-3 0-2-3z" fill="#ff8a2b" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/>${nib(`M${x - 1} ${y + 7}l-3.500 8`, "#ffc48a", 1.500)}<g class="beam" style="transform-origin:${x}px ${y}px;transform:rotate(${down * 13}deg)">${nib(`M${x - 33} ${y}h66`, INK, 6) + nib(`M${x - 33} ${y}h66`, "#ffd21f", 3.200) + nib(`M${x - 32} ${y - .8}h62`, "#fff3b0", .9)}</g>${dot(x, y, 2.300, INK) + dot(x, y, 1.100, "#fff")}`;
  const SWING = "cubic-bezier(.35, 1.7, .5, 1)";
  GAMES.scales = {
    kind: "think", icon: () => `<svg viewBox="6 8 88 88" aria-hidden="true">${seesaw(50, 68, -1)}<g transform="translate(5 26) scale(.45)">${head("elephant")}</g><g transform="translate(62 20) scale(.34)">${head("mouse")}</g></svg>`,
    plan(dice) { const order = some(dice, KINDS, 3), pairs = mixed(dice, [[0, 1], [1, 2]]).map(p => dice(2) ? p : [...p].reverse()), ask = oneOf(dice, ["heavy", "light"]); return {ask, pairs: pairs.map(p => p.map(i => order[i])), sinks: pairs.map(([a, b]) => a < b ? -1 : 1), right: order[ask === "heavy" ? 0 : 2], offers: mixed(dice, order)}; }, // order: von schwer nach leicht
    task: plan => T.scalesTask[plan.ask],
    play(stage, {pairs, sinks, right, offers}) {
      stage.paint(wash("scales", "#7fd4ff", "#d5f3ff") + cloud(18, 8, .6) + cloud(82, 12, .7) + full("#a9e07a", "M0 42Q22 30 46 40T100 36V70H0z") + wash("scales-near", "#93d95a", "#7cc743", "M0 46q50-9 100 0v44H0z") + wash("scales-front", "#7ecb46", "#5fae34", "M0 87q50-9 100 0v33H0z") + nib("M8 60q1-3 2-4M11 60q0-3-1-5M90 62q1-3 2-4M93 62q0-3-1-5", "#66b235", 1) + seesaw(50, 30, sinks[0]) + seesaw(50, 71, sinks[1])); pairs.forEach((pair, n) => pair.forEach((kind, i) => { const side = i ? 1 : -1, e = stage.put(headArt(kind), 50 + side * 28, [30, 71][n] - 11 + side * sinks[n] * 6.500, 21); stage.show(e, 60 + n * 90); if (!calm.matches) e.animate([{translate: spotOf(stage, e, e.at.x, [30, 71][n] - 11)}, {translate: spotOf(stage, e, e.at.x, e.at.y)}], {duration: 480, delay: 200 + n * 90, fill: "backwards", easing: SWING}); }));
      if (!calm.matches) stage.box.querySelectorAll(".beam").forEach((b, n) => b.animate([{transform: "rotate(0deg)"}, {transform: b.style.transform}], {duration: 480, delay: 200 + n * 90, fill: "backwards", easing: SWING})); // Wippe und Tiere kippen gemeinsam
      stage.choose(offers, right, {face: kind => headArt(kind), w: 22, y: 106});
    }
  };

  /* Aus zwei Farben wird eine dritte */
  const JUICE = {red: "#ff4747", yellow: "#ffd21f", blue: "#3f8cff", white: "#fffaf0"}, BREWS = {orange: ["red", "yellow", "#ff9326"], green: ["blue", "yellow", "#4fbf4a"], violet: ["blue", "red", "#9a5cff"], pink: ["red", "white", "#ff9ac0"], sky: ["blue", "white", "#a9d8ff"]};
  const bottle = name => tileArt(`${name}Bottle`), CAULDRON = sym(tile("cauldron") + `<ellipse class="brew" cx="50" cy="36" rx="35" ry="7.500" fill="#cfd6ea" stroke="${INK}" stroke-width="2.600"/><g fill="#fff" stroke="${INK}" stroke-width="1.400">${[[34, 35, 4], [62, 37, 3], [50, 33, 3.500]].map(([x, y, r], i) => `<circle class="fizz" cx="${x}" cy="${y}" r="${r}" style="--late:${-i * .6}s;transform-origin:${x}px ${y}px"/>`).join("")}</g>`, 100);
  GAMES.potion = {
    kind: "think", icon: () => bottle("green"),
    plan: dice => ({wishes: some(dice, Object.keys(BREWS), 2), guest: oneOf(dice, KINDS), shelf: mixed(dice, Object.keys(JUICE))}),
    play(stage, {wishes, guest, shelf}) {
      stage.paint(wash("potion", "#8763bf", "#5b3f8c") + glow("potion", 50, 60, 46, "#d6a8ff", .5) + [[10, 10], [92, 58], [36, 5], [8, 62], [95, 8]].map(([x, y], i) => dot(x, y, 1 + i % 2 * .5, "#ffe9a8", undefined, ' opacity=".7"')).join("") + wash("potion-floor", "#4a3379", "#33225a", "M0 84Q50 77 100 84V120H0z") + dot(50, 90, 24, "#1f1438", 3.500, ' opacity=".35"') + table("potion", 113)); const host = stage.put(`<svg viewBox="0 -34 100 134">${head(guest)}${tile("wizardHat", 0, -49)}</svg>`, 22, 30, 32, {name: "idle"}), bubble = stage.put(tileArt("speech"), 69, 29, 48), wish = stage.put("", 69, 19.500, 17), name = stage.write("", 69, 35, 6.200, {name: "dark-text", w: 46}), pot = stage.put(CAULDRON, 50, 71, 40), brew = pot.querySelector(".brew"); let at = 0, first = null, busy = false;
      const ask = () => { const w = wishes[at]; wish.innerHTML = bottle(w); name.textContent = T.brews[w]; stage.fit(name, 6.200, 39); stage.show(wish); stage.hop(host); }; ask();
      /* Die Flasche fliegt über den Kessel, kippt und kommt zurück. Unterwegs fängt sie keine Berührung ab. */
      const pour = e => { const side = e.at.x < 50 ? -1 : 1, home = spotOf(stage, e, e.at.x, e.at.y), over = spotOf(stage, e, 50 + side * 12, 52); if (calm.matches) return void stage.beat(e, [{transform: "none"}, {transform: "rotate(-24deg)"}, {transform: "none"}], 340); e.style.zIndex = 3; e.style.pointerEvents = "none"; stage.beat(e, [{translate: home, rotate: "0deg", easing: "cubic-bezier(.3, .7, .4, 1)"}, {translate: over, rotate: `${side * -105}deg`, offset: .4, easing: "ease-in-out"}, {translate: over, rotate: `${side * -118}deg`, offset: .62, easing: "cubic-bezier(.5, 0, .4, 1)"}, {translate: home, rotate: "0deg"}], 440, {easing: "linear"}).onfinish = () => { e.style.zIndex = e.style.pointerEvents = ""; }; };
      const stir = () => stage.beat(pot, [{transform: "none"}, {transform: "scale(1.05, .95)", offset: .4}, {transform: "scale(.98, 1.03)", offset: .7}, {transform: "none"}], 320, {delay: 120});
      shelf.forEach((c, i) => { const e = stage.put(bottle(c), 17 + i * 22, 105, 19, {name: "bottle", label: T.juices[c], tap: async () => {
        if (busy || first === c) return; sound.pour(); pour(e); if (!first) { first = c; e.classList.add("on"); brew.setAttribute("fill", JUICE[c]); stir(); stage.wait(170).then(() => stage.burst(50, 64, [JUICE[c]], 5, 9)); return; }
        const made = Object.values(BREWS).find(b => b.includes(c) && b.includes(first))?.[2] || "#fff0c0", right = BREWS[wishes[at]][2] === made; brew.setAttribute("fill", made); stir(); stage.wait(170).then(() => stage.burst(50, 62, [made, "#fff"], 10, 15)); for (const b of stage.box.querySelectorAll(".bottle")) b.classList.remove("on"); first = null; if (!right) return stage.lose(pot); if (++at === wishes.length) return stage.win(pot); sound.good(2); busy = true; await stage.wait(420); busy = false; brew.setAttribute("fill", "#cfd6ea"); ask();
      }}); });
    }
  };

  /* Ballons zerplatzen, die kleinste Zahl zuerst. Manche tragen eine Rechnung. */
  const HULLS = ["#ff5c9a", "#ffd21f", "#74d444", "#4fb3ff", "#ff8a2b", "#b98bff"]; // Farben der Fetzen beim Platzen
  GAMES.balloons = {
    kind: "order", icon: () => `${tileArt("balloon1")}<b>1</b>`,
    plan(dice) { const values = some(dice, range(19, 2), 6), sums = mixed(dice, range(6)).slice(0, 2); return {labels: values.map((v, i) => ({value: v, text: sums.includes(i) ? (n => v > 11 || dice(2) ? `${v - n}+${n}` : `${v + n}−${n}`)(1 + dice(Math.min(4, v - 1))) : String(v)}))}; },
    play(stage, {labels}) {
      stage.paint(wash("balloons", "#5cc3ff", "#c4eeff") + glow("balloons", 88, 8, 30, "#fff6c4", .9) + cloud(24, 27, 1.100, "drifting") + cloud(76, 58, .8, "drifting slow") + cloud(70, 101, 1.150, "drifting") + cloud(12, 78, .7, "drifting slow")); const order = [...labels].sort((a, b) => a.value - b.value); let at = 0;
      labels.forEach((l, i) => { const e = stage.put(tileArt(`balloon${i}`), 20 + i % 3 * 30 + (i > 2 ? 2 : -2), i < 3 ? 34 : 84, 30, {name: "float", label: l.text, tap: () => { if (l !== order[at]) return stage.lose(e); at++; sound.bang(); stage.burst(e.at.x, e.at.y - 4, [HULLS[i], "#fff"], 10, 17); if (at === order.length) return stage.win(e); e.remove(); }}); e.append(make("b", l.text.length > 2 ? "long" : "", l.text)); e.style.animationDelay = `${-i * .5}s`; e.animate([{scale: .4}, {scale: 1.080, offset: .6}, {scale: 1}], {duration: 280, easing: "ease-out"}); });
    }
  };

  /* Welche Uhr zeigt die gesuchte Zeit? */
  const face = (h, q) => { const hand = (turn, long, w) => `<path d="M50 50V${50 - long}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" class="hand" style="--turn:${turn}deg"/>`; return sym(tile("dial") + hand(h * 30 + q * 7.500, 21, 6.500) + hand(q * 90, 33, 4.200) + dot(50, 50, 4.500, "#ff4747") + dot(48.700, 48.700, 1.300, "#fff"), 100); };
  GAMES.clock = {
    kind: "think", icon: () => face(10, 1),
    plan(dice) { const hour = 1 + dice(12), quarter = dice(4), key = (h, q) => `${(h + 11) % 12 + 1}:${q}`, right = key(hour, quarter), near = [[hour + 1, quarter], [hour - 1, quarter], [hour, (quarter + 2) % 4], [hour, (quarter + 1) % 4], [quarter * 3 || 12, hour % 3 ? (hour % 4) : hour / 3 % 4]].map(([h, q]) => key(h, q)); return {hour, quarter, right, offers: mixed(dice, [right, ...some(dice, [...new Set(near)].filter(k => k !== right), 3)])}; },
    task: ({hour, quarter}) => T.clockTask(hour, quarter),
    play(stage, {right, offers}) {
      stage.paint(wash("clock", "#ffd596", "#ffae52") + [[26, 32], [74, 32], [26, 87], [74, 87]].map(([x, y]) => dot(x, y, 24.500, "#fff", 24.500, ' opacity=".28"') + dot(x, y + 2.200, 21.500, "#a8590f", 21.500, ' opacity=".22"')).join("")); offers.forEach((k, i) => { const [h, q] = k.split(":").map(Number), e = stage.put(face(h, q), i % 2 ? 74 : 26, i < 2 ? 32 : 87, 43, {name: "dial", label: T.option(i + 1), tap: () => k === right ? stage.win(e) : stage.lose(e)}); stage.show(e, i * 60); });
    }
  };

  /* Die Raupe frisst nach einem Muster. Was kommt als Nächstes? */
  GAMES.train = {
    kind: "think", icon: () => tileArt("iconTrain"),
    plan(dice) { const [a, b, c, d] = some(dice, FOOD, 4), rule = oneOf(dice, [[a, b, c], [a, a, b], [a, b, b], [a, b, c, b], [a, a, b, b], [a, b, a, c]]), shift = dice(rule.length), row = range(8).map(i => rule[(i + shift) % rule.length]); return {row: row.slice(0, 7), right: row[7], offers: mixed(dice, [a, b, c, d].filter((k, i) => i < 3 || !rule.includes(c)).slice(0, 3))}; },
    play(stage, {row, right, offers}) {
      stage.paint(wash("train", "#ffe08f", "#fff6d8") + glow("train", 50, 40, 55, "#fff", .55) + full("#cdea8c", "M0 82Q26 70 52 80T100 74V120H0z") + wash("train-near", "#a8dc5c", "#7fc03f", "M0 87q50-9 100 0v33H0z") + nib("M9 91q1-3 2-4M12 91q0-3-1-5M88 89q1-3 2-4M91 89q0-3-1-5", "#6eae33", 1)); const spot = i => i < 4 ? [15 + i * 23, 22 + (i % 2) * 5] : [86 - (i - 4) * 21.500, 58 + (i % 2) * 5];
      row.forEach((_, i) => { const [x, y] = spot(i), // Was näher am Kopf ist, liegt oben
          e = stage.put(tileArt(`caterpillar${i % 2}`), x, y, 27, {name: "segment"}), f = stage.put(tileArt(row[i]), x, y, 16, {name: "segment", z: 2}); for (const part of [e, f]) late(part, i * .13 - 2); stage.show(e, i * 45); stage.show(f, 40 + i * 45); }); const head = late(stage.put(sym(tile("caterpillarHead", -9.5, -19, 119), 100), 17, 60, 34, {name: "segment", z: 3}), -1.090); stage.show(head, 340);
      stage.choose(offers, right, {face: tileArt, w: 25, y: 101, hit(e) { const bite = stage.put(tileArt(right), e.at.x, e.at.y, 18, {z: 5}); sound.munch(); stage.glide(bite, 17, 66, 260, {high: 8}).then(() => { bite.remove(); stage.beat(head, [{transform: "none"}, {transform: "scale(1.14, .88)", offset: .3}, {transform: "scale(.94, 1.08)", offset: .65}, {transform: "none"}], 320); }); }});
    }
  };

  /* Ein Bild, ein Haufen Buchstaben */
  const SPELL = ["cat", "dog", "mouse", "frog", "sheep", "hen", "fox", "rabbit", "apple", "banana", "pizza", "cherry", "duck", "umbrella", "fish", "spider", "hammer", "soap"], picture = key => EYES[key] ? headArt(key) : key in LEGS ? beastArt(key) : tileArt(key);
  GAMES.letters = {
    kind: "order", icon: () => sym(blob("M20 14h32q10 0 10 10v32q0 10-10 10H20q-10 0-10-10V24q0-10 10-10z", "#fffaf0") + blob("M50 40h32q10 0 10 10v32q0 10-10 10H50q-10 0-10-10V50q0-10 10-10z", "#ffd21f") + gleam("M16 29q0-9 8-9M46 55q0-9 8-9", 3.400, .9) + `<g font-size="42" font-weight="900" fill="${INK}" text-anchor="middle"><text x="34" y="54">A</text><text x="66" y="81">B</text></g>`, 100),
    plan(dice) { const thing = oneOf(dice, SPELL), word = [...T.spell[thing]]; let order = mixed(dice, range(word.length)); if (order.map(i => word[i]).join("") === word.join("")) order = order.reverse(); return {thing, word: word.join(""), pile: order.map(i => word[i])}; },
    play(stage, {thing, word, pile}) {
      stage.paint(wash("letters", "#a9f0dc", "#6fd6b8") + glow("letters", 50, 27, 44, "#fff", .7) + dot(50, 47, 17, "#2f9b80", 2.600, ' opacity=".22"') + table("letters", 109)); const pic = stage.put(picture(thing), 50, 27, 42); stage.show(pic); const n = word.length, w = Math.min(15, 92 / n - 1.6), slots = range(n).map(i => stage.put("", 50 + (i - (n - 1) / 2) * (w + 1.6), 62, w, {name: "slot"})); let at = 0;
      const wide = n > 4 ? Math.ceil(n / 2) : n; pile.forEach((l, i) => { const row = i < wide ? 0 : 1, many = row ? n - wide : wide, e = stage.put("", 50 + ((row ? i - wide : i) - (many - 1) / 2) * 20, n > 4 ? 84 + row * 21 : 93, 17, {name: "letter", text: l, tap: () => { if (e.used) return; if (l !== word[at]) return stage.lose(e); e.used = true; const s = slots[at++]; e.style.zIndex = 3; e.style.pointerEvents = "none"; e.style.fontSize = ""; stage.glide(e, s.at.x, s.at.y, 210, {ease: "cubic-bezier(.3, .6, .3, 1)", high: 3}); stage.beat(s, [{transform: "none"}, {transform: "scale(1.14)", offset: .5}, {transform: "none"}], 220, {delay: 150}); e.style.width = `${w}cqw`; e.style.setProperty("--letter", `${w * .66}cqw`); sound.good(at); if (at === n) { stage.hop(pic); stage.win(e); } }}); stage.show(e, 80 + i * 40); });
    }
  };

  /* Der rechte Flügel soll das Spiegelbild des linken werden */
  const SPOTS = [[17, 36], [34, 41], [21, 54], [35, 74], [24, 87]], mark = n => tileArt(`mark${n}`);
  GAMES.butterfly = {
    kind: "think", icon: () => tileArt("butterfly"),
    plan(dice) { const left = SPOTS.map(() => dice(3)), wrong = some(dice, range(5), 4); return {left, start: left.map((m, i) => wrong.includes(i) ? (m + 1 + dice(2)) % 3 : m)}; },
    play(stage, {left, start}) {
      stage.paint(wash("butterfly", "#c9f3c0", "#94dd90") + glow("butterfly", 50, 56, 56, "#fbffe0", .75) + full("#a2e29a", "M0 96Q24 84 52 94T100 90V120H0z") + wash("butterfly-near", "#86d684", "#62bd68", "M0 103q50-10 100 0v17H0z") + [[12, 110], [82, 112], [50, 115]].map(([x, y]) => turnsOf(5, a => dot(x, y - 2.800, 1.700, "#fff", 2.300, ` transform="rotate(${a} ${x} ${y})"`)) + dot(x, y, 1.700, "#ffd21f") + dot(x - .5, y - .5, .5, "#fff6c0")).join("")); const body = stage.put(tileArt("butterfly"), 50, 60, 98), parts = [], now = [...start];
      /* Fertig: Der Falter schlägt mit den Flügeln, die Zeichen gehen mit */
      const flap = () => { if (calm.matches) return; const how = {duration: 620, easing: "ease-in-out"}, wide = [1, .62, 1, .7, 1]; body.animate(wide.map(k => ({transform: `scaleX(${k})`})), how); for (const e of parts) e.animate(wide.map(k => ({translate: spotOf(stage, e, 50 + (e.at.x - 50) * k, e.at.y), scale: `${k} 1`})), how); };
      SPOTS.forEach(([x, y], i) => { parts.push(stage.put(mark(left[i]), x, y, 14)); const e = stage.put(mark(now[i]), 100 - x, y, 14, {name: "spot", label: T.option(i + 1), tap: () => { now[i] = (now[i] + 1) % 3; e.innerHTML = mark(now[i]); sound.good(now[i]); stage.beat(e, [{transform: "scale(.55) rotate(-25deg)"}, {transform: "scale(1.16) rotate(5deg)", offset: .6}, {transform: "none"}], 240); if (now.every((m, k) => m === left[k])) { stage.win(e); flap(); } }}); parts.push(e); });
    }
  };

  /* Wischen, wohin der Pfeil zeigt. Pinke Pfeile sind durcheinander und meinen das Gegenteil. */
  const TURNS = [[0, -1], [1, 0], [0, 1], [-1, 0]], arrow = (way, dizzy) => sym(`<g transform="rotate(${way * 90} 50 50)">${tile(dizzy ? "arrowPink" : "arrowBlue")}</g>` + tile(dizzy ? "arrowDizzy" : "arrowFace"), 100);
  GAMES.arrows = {
    kind: "think", icon: () => arrow(1, true),
    plan(dice) { const list = []; while (list.length < 7) { const way = dice(4), dizzy = list.length > 1 && !!dice(2); if (list.at(-1)?.way !== way) list.push({way, dizzy}); } if (!list.some(a => a.dizzy)) list[4].dizzy = true; return {list}; },
    play(stage, {list}) {
      stage.paint(wash("arrows", "#fff6d6", "#ffe3a0") + [47, 36, 25].map(r => dot(50, 62, r, "#ffd06b", r, ' opacity=".28"')).join("") + glow("arrows", 50, 62, 34, "#fff", .8)); let at = 0, from = null; const marks = list.map((_, i) => stage.put("", 50 + (i - 3) * 8, 8, 5, {name: "mark"})), bring = () => { const e = stage.put(arrow(list[at].way, list[at].dizzy), 50, 62, 50, {name: list[at].dizzy ? "arrow woozy" : "arrow"}); stage.beat(e, [{scale: .3, opacity: 0}, {scale: 1.080, opacity: 1, offset: .65}, {scale: 1, opacity: 1}], 230); return e; }; let e = bring();
      const pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 4}); stage.drag(pad, {down: p => { from = p; }, up() { from = null; const {transform} = e.style; if (transform) { e.style.transform = ""; stage.beat(e, [{transform}, {transform: "none"}], 180); } }, move: p => {
        if (!from) return; if (Math.hypot(p.x - from.x, p.y - from.y) < 12) return void (e.style.transform = `translate(${((p.x - from.x) * .5).toFixed(2)}cqw, ${((p.y - from.y) * .5).toFixed(2)}cqw)`); // Der Pfeil geht schon ein Stück mit
        const x = p.x - from.x, y = p.y - from.y, went = Math.abs(x) > Math.abs(y) ? x > 0 ? 1 : 3 : y > 0 ? 2 : 0, {way, dizzy} = list[at], old = e; from = null; if (went !== (dizzy ? (way + 2) % 4 : way)) return stage.lose(e);
        marks[at].classList.add("on"); stage.hop(marks[at]); sound.whoosh(); if (++at === list.length) return stage.win(e); const [dx, dy] = TURNS[went]; old.style.zIndex = 1; stage.glide(old, 50 + dx * 90, 62 + dy * 100, 240, {ease: "cubic-bezier(.5, 0, .9, .6)"}).then(() => old.remove()); e = bring();
      }});
    }
  };
}
