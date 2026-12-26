"use strict";
/* Minispiele zum Mitdenken */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);

  /* Das Wort sagt Rot, geschrieben ist es blau */
  const TINTS = {red: "#ff4747", blue: "#3f8cff", yellow: "#ffd21f", white: "#fffaf0"};
  GAMES.ink = {
    kind: "think", icon: () => sym(disc(34, 36, 24, TINTS.red) + disc(68, 40, 22, TINTS.blue) + disc(50, 70, 23, TINTS.yellow), 100),
    plan(dice) { const names = Object.keys(TINTS), rounds = []; while (rounds.length < 5) { const word = oneOf(dice, names), tint = oneOf(dice, names.filter(n => n !== word)); if (rounds.at(-1)?.tint !== tint) rounds.push({word, tint}); } return {rounds, order: mixed(dice, names)}; },
    play(stage, {rounds, order}) {
      stage.paint(full("#4a3a7d") + full("#584592", "M0 0h100v66H0z") + full("#3a2d66", "M0 66h100v3H0z")); let at = 0; const word = stage.write("", 50, 34, 21, {name: "paintword"}), marks = rounds.map((_, i) => stage.put("", 50 + (i - 2) * 8, 60, 5, {name: "mark"}));
      const show = () => { word.textContent = T.colors[rounds[at].word]; word.style.color = TINTS[rounds[at].tint]; stage.fit(word, 23, 80); stage.show(word); }; show();
      order.forEach((tint, i) => { const e = stage.put(sym(blob("M50 6c20-4 40 12 42 34 2 20-6 40-24 50-18 8-44 6-54-10C2 62 4 34 18 20 27 11 38 8 50 6z", TINTS[tint]) + gleam("M20 46q2-20 18-26", 6, .55), 100), 28 + i % 2 * 44, i < 2 ? 81.500 : 105, 25, {name: "tint", label: T.colors[tint], tap: () => { if (tint !== rounds[at].tint) return stage.lose(e); marks[at].classList.add("on"); if (++at === rounds.length) return stage.win(e); sound.good(at); stage.hop(e); show(); }}); });
    }
  };

  /* Zwei Wippen verraten, wer am schwersten ist */
  const seesaw = (x, y, down) => `<path d="M${x - 8} ${y + 20}L${x} ${y}l8 20z" fill="#ff8a2b" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/><g transform="rotate(${down * 13} ${x} ${y})"><path d="M${x - 33} ${y}h66" stroke="${INK}" stroke-width="5.400" stroke-linecap="round"/><path d="M${x - 33} ${y}h66" stroke="#ffd21f" stroke-width="2.800" stroke-linecap="round"/></g>`;
  GAMES.scales = {
    kind: "think", icon: () => `<svg viewBox="6 8 88 88" aria-hidden="true">${seesaw(50, 68, -1)}<g transform="translate(5 26) scale(.45)">${HEADS.elephant({})}</g><g transform="translate(62 20) scale(.34)">${HEADS.mouse({})}</g></svg>`,
    plan(dice) { const order = some(dice, KINDS, 3), pairs = mixed(dice, [[0, 1], [1, 2]]).map(p => dice(2) ? p : [...p].reverse()), ask = oneOf(dice, ["heavy", "light"]); return {ask, pairs: pairs.map(p => p.map(i => order[i])), sinks: pairs.map(([a, b]) => a < b ? -1 : 1), right: order[ask === "heavy" ? 0 : 2], offers: mixed(dice, order)}; }, // order: von schwer nach leicht
    task: plan => T.scalesTask[plan.ask],
    play(stage, {pairs, sinks, right, offers}) {
      stage.paint(full("#9fe3ff") + full("#8bd450", "M0 40q50-6 100 0v80H0z") + full("#79c440", "M0 84q50-6 100 0v36H0z") + seesaw(50, 30, sinks[0]) + seesaw(50, 71, sinks[1])); pairs.forEach((pair, n) => pair.forEach((kind, i) => { const side = i ? 1 : -1, e = stage.put(headArt(kind), 50 + side * 28, [30, 71][n] - 11 + side * sinks[n] * 6.500, 21); stage.show(e, 80 + n * 120); }));
      stage.choose(offers, right, {face: kind => headArt(kind), w: 22, y: 106});
    }
  };

  /* Aus zwei Farben wird eine dritte */
  const JUICE = {red: "#ff4747", yellow: "#ffd21f", blue: "#3f8cff", white: "#fffaf0"}, BREWS = {orange: ["red", "yellow", "#ff9326"], green: ["blue", "yellow", "#4fbf4a"], violet: ["blue", "red", "#9a5cff"], pink: ["red", "white", "#ff9ac0"], sky: ["blue", "white", "#a9d8ff"]};
  const bottle = c => sym(blob("M38 8h24v22q20 8 20 32 0 30-32 30T18 62q0-24 20-32z", "#e8f7ff") + flat("M22 58h56q3 30-28 30T22 58z", c) + blob("M36 4h28v9H36z", "#c98a50") + inked("M22 58h56", 2.600) + gleam("M28 50q3-10 11-14", 4.500, .9), 100), CAULDRON = sym(inked("M26 88l-7 9M74 88l7 9", 6) + blob("M10 36h80q8 58-40 58T10 36z", "#5b5676") + disc(50, 36, 45, "#746e96", 11) + `<ellipse class="brew" cx="50" cy="36" rx="35" ry="7.500" fill="#cfd6ea" stroke="${INK}" stroke-width="2.600"/>` + gleam("M20 56q2 16 12 25", 4.500, .4), 100);
  GAMES.potion = {
    kind: "think", icon: () => bottle(BREWS.green[2]),
    plan: dice => ({wishes: some(dice, Object.keys(BREWS), 2), guest: oneOf(dice, KINDS), shelf: mixed(dice, Object.keys(JUICE))}),
    play(stage, {wishes, guest, shelf}) {
      stage.paint(full("#6a4a9c") + full("#7b59b0", "M0 0h25v80H0zM50 0h25v80H50z") + full("#3d2a66", "M0 82h100v38H0z") + full("#c98a50", "M0 88h100v4H0z")); const host = stage.put(`<svg viewBox="0 -34 100 134">${HEADS[guest]({})}${blob("M16 20Q50 34 84 20 62 12 58-6L48-32 40-6Q36 12 16 20z", "#2c4bd8")}${flat(zigzag(5, 49, 4, 6, 2.600), "#ffd21f")}</svg>`, 22, 30, 32), bubble = stage.put(sym(blob("M8 2h84q6 0 6 6v64q0 6-6 6H34L10 96l6-18H8q-6 0-6-6V8q0-6 6-6z", "#fffaf0"), 100), 69, 29, 48), wish = stage.put("", 69, 19.500, 17), name = stage.write("", 69, 35, 6.200, {name: "dark-text", w: 46}), pot = stage.put(CAULDRON, 50, 71, 40), brew = pot.querySelector(".brew"); let at = 0, first = null, busy = false;
      const ask = () => { const w = wishes[at]; wish.innerHTML = bottle(BREWS[w][2]); name.textContent = T.brews[w]; stage.fit(name, 6.200, 39); stage.show(wish); stage.hop(host); }; ask();
      shelf.forEach((c, i) => { const e = stage.put(bottle(JUICE[c]), 17 + i * 22, 105, 19, {name: "bottle", label: T.juices[c], tap: async () => {
        if (busy || first === c) return; sound.pour(); stage.beat(e, [{transform: "none"}, {transform: "translateY(-30%) rotate(-24deg)"}, {transform: "none"}], 340); if (!first) { first = c; e.classList.add("on"); brew.setAttribute("fill", JUICE[c]); stage.burst(50, 58, [JUICE[c]], 5, 9); return; }
        const made = Object.values(BREWS).find(b => b.includes(c) && b.includes(first))?.[2] || "#fff0c0", right = BREWS[wishes[at]][2] === made; brew.setAttribute("fill", made); stage.burst(50, 56, [made, "#fff"], 10, 15); for (const b of stage.box.querySelectorAll(".bottle")) b.classList.remove("on"); first = null; if (!right) return stage.lose(pot); if (++at === wishes.length) return stage.win(pot); sound.good(2); busy = true; await stage.wait(420); busy = false; brew.setAttribute("fill", "#cfd6ea"); ask();
      }}); });
    }
  };

  /* Ballons zerplatzen, die kleinste Zahl zuerst. Manche tragen eine Rechnung. */
  const HULLS = ["#ff5c9a", "#ffd21f", "#74d444", "#4fb3ff", "#ff8a2b", "#b98bff"], hull = c => sym(`<path d="M50 87q-7 6 1 13" fill="none" stroke="${INK}" stroke-width="3"/>` + blob("M50 4c23 0 36 17 36 38 0 22-20 41-32 45h-8C34 83 14 64 14 42 14 21 27 4 50 4z", c) + gleam("M25 36q2-14 12-19", 5, .8), 100);
  GAMES.balloons = {
    kind: "order", icon: () => `${hull("#ffd21f")}<b>1</b>`,
    plan(dice) { const values = some(dice, range(19, 2), 6), sums = mixed(dice, range(6)).slice(0, 2); return {labels: values.map((v, i) => ({value: v, text: sums.includes(i) ? (n => v > 11 || dice(2) ? `${v - n}+${n}` : `${v + n}−${n}`)(1 + dice(Math.min(4, v - 1))) : String(v)}))}; },
    play(stage, {labels}) {
      stage.paint(full("#6fd0ff") + full("#fff", "M8 30q3-11 13-8 6-10 16-3 10 0 10 9 0 6-7 6H14q-7 0-6-4zM58 100q3-10 12-7 6-9 15-3 9 0 9 8 0 5-6 5H64q-7 0-6-3z")); const order = [...labels].sort((a, b) => a.value - b.value); let at = 0;
      labels.forEach((l, i) => { const e = stage.put(hull(HULLS[i]), 20 + i % 3 * 30 + (i > 2 ? 2 : -2), i < 3 ? 34 : 84, 30, {name: "float", label: l.text, tap: () => { if (l !== order[at]) return stage.lose(e); at++; sound.bang(); stage.burst(e.at.x, e.at.y - 4, [HULLS[i], "#fff"], 10, 17); if (at === order.length) return stage.win(e); e.remove(); }}); e.append(make("b", l.text.length > 2 ? "long" : "", l.text)); e.style.animationDelay = `${-i * .5}s`; });
    }
  };

  /* Welche Uhr zeigt die gesuchte Zeit? */
  const face = (h, q) => { const hand = (turn, long, w) => `<path d="M50 50V${50 - long}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${turn} 50 50)"/>`; return sym(disc(50, 50, 46, "#fffaf0") + turnsOf(12, (a, i) => `<path d="M50 9v${i % 3 ? 4 : 8}" stroke="${INK}" stroke-width="${i % 3 ? 2.400 : 4}" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`) + hand(h * 30 + q * 7.500, 21, 6.500) + hand(q * 90, 33, 4.200) + dot(50, 50, 4.500, "#ff4747"), 100); };
  GAMES.clock = {
    kind: "think", icon: () => face(10, 1),
    plan(dice) { const hour = 1 + dice(12), quarter = dice(4), key = (h, q) => `${(h + 11) % 12 + 1}:${q}`, right = key(hour, quarter), near = [[hour + 1, quarter], [hour - 1, quarter], [hour, (quarter + 2) % 4], [hour, (quarter + 1) % 4], [quarter * 3 || 12, hour % 3 ? (hour % 4) : hour / 3 % 4]].map(([h, q]) => key(h, q)); return {hour, quarter, right, offers: mixed(dice, [right, ...some(dice, [...new Set(near)].filter(k => k !== right), 3)])}; },
    task: ({hour, quarter}) => T.clockTask(hour, quarter),
    play(stage, {right, offers}) {
      stage.paint(full("#ffb454") + full("#ffc57a", "M0 0h50v60H0zM50 60h50v60H50z")); offers.forEach((k, i) => { const [h, q] = k.split(":").map(Number), e = stage.put(face(h, q), i % 2 ? 74 : 26, i < 2 ? 32 : 87, 43, {name: "dial", label: T.option(i + 1), tap: () => k === right ? stage.win(e) : stage.lose(e)}); stage.show(e, i * 60); });
    }
  };

  /* Die Raupe frisst nach einem Muster. Was kommt als Nächstes? */
  GAMES.train = {
    kind: "think", icon: () => sym(disc(20, 62, 16, "#74d444") + disc(42, 54, 17, "#8fe05a") + disc(70, 46, 25, "#74d444") + eye(62, 42, 7) + eye(79, 42, 7) + inked("M62 56q8 6 16 0M62 22l-5-12M78 22l6-11", 3.400), 100),
    plan(dice) { const [a, b, c, d] = some(dice, Object.keys(FOOD), 4), rule = oneOf(dice, [[a, b, c], [a, a, b], [a, b, b], [a, b, c, b], [a, a, b, b], [a, b, a, c]]), shift = dice(rule.length), row = range(8).map(i => rule[(i + shift) % rule.length]); return {row: row.slice(0, 7), right: row[7], offers: mixed(dice, [a, b, c, d].filter((k, i) => i < 3 || !rule.includes(c)).slice(0, 3))}; },
    play(stage, {row, right, offers}) {
      stage.paint(full("#ffe9a8") + full("#fff3cf", "M0 20q50-16 100 0v18q-50-16-100 0z") + full("#a8d957", "M0 82q50-8 100 0v38H0z")); const spot = i => i < 4 ? [15 + i * 23, 22 + (i % 2) * 5] : [86 - (i - 4) * 21.500, 58 + (i % 2) * 5];
      range(8).reverse().forEach(i => { const [x, y] = spot(i); if (i > 6) return; const e = stage.put(sym(disc(50, 50, 46, i % 2 ? "#74d444" : "#8fe05a"), 100), x, y, 27, {name: "segment"}), f = stage.put(thingArt(row[i]), x, y, 16, {z: 2}); stage.show(e, i * 50); stage.show(f, 40 + i * 50); }); const head = stage.put(sym(inked("M34 10L26-10M66 10l8-20", 4) + disc(26, -12, 5, "#ff5c9a") + disc(74, -12, 5, "#ff5c9a") + disc(50, 50, 47, "#74d444") + eye(32, 34, 10) + eye(68, 34, 10) + mouth(54, 24, true), 100), 17, 60, 34, {z: 3}); stage.show(head, 380);
      stage.choose(offers, right, {face: thingArt, w: 25, y: 101, hit(e) { const bite = stage.put(thingArt(right), e.at.x, e.at.y, 18, {z: 5}); sound.munch(); stage.glide(bite, 17, 66, 260, {high: 8}).then(() => bite.remove()); }});
    }
  };

  /* Ein Bild, ein Haufen Buchstaben */
  const SPELL = ["cat", "dog", "mouse", "frog", "sheep", "hen", "fox", "rabbit", "apple", "banana", "pizza", "cherry", "duck", "umbrella", "fish", "spider", "hammer", "soap"], picture = key => HEADS[key] ? headArt(key) : BEASTS[key] ? beastArt(key) : thingArt(key);
  GAMES.letters = {
    kind: "order", icon: () => sym(blob("M10 14h52v52H10z", "#fffaf0") + blob("M40 40h52v52H40z", "#ffd21f") + `<g font-size="42" font-weight="900" fill="${INK}" text-anchor="middle"><text x="34" y="54">A</text><text x="66" y="81">B</text></g>`, 100),
    plan(dice) { const thing = oneOf(dice, SPELL), word = [...T.spell[thing]]; let order = mixed(dice, range(word.length)); if (order.map(i => word[i]).join("") === word.join("")) order = order.reverse(); return {thing, word: word.join(""), pile: order.map(i => word[i])}; },
    play(stage, {thing, word, pile}) {
      stage.paint(full("#7be0c3") + full("#97ebd3", "M0 0h100v64H0z") + full("#c98a50", "M0 104h100v16H0z")); const pic = stage.put(picture(thing), 50, 27, 42); stage.show(pic); const n = word.length, w = Math.min(15, 92 / n - 1.6), slots = range(n).map(i => stage.put("", 50 + (i - (n - 1) / 2) * (w + 1.6), 62, w, {name: "slot"})); let at = 0;
      const wide = n > 4 ? Math.ceil(n / 2) : n; pile.forEach((l, i) => { const row = i < wide ? 0 : 1, many = row ? n - wide : wide, e = stage.put("", 50 + ((row ? i - wide : i) - (many - 1) / 2) * 20, n > 4 ? 84 + row * 21 : 93, 17, {name: "letter", text: l, tap: () => { if (e.used) return; if (l !== word[at]) return stage.lose(e); e.used = true; const s = slots[at++]; e.style.zIndex = 3; e.style.pointerEvents = "none"; e.style.fontSize = ""; stage.glide(e, s.at.x, s.at.y, 190); e.style.width = `${w}cqw`; e.style.setProperty("--letter", `${w * .66}cqw`); sound.good(at); if (at === n) { stage.hop(pic); stage.win(e); } }}); stage.show(e, 80 + i * 40); });
    }
  };

  /* Der rechte Flügel soll das Spiegelbild des linken werden */
  const SPOTS = [[17, 36], [34, 41], [21, 54], [35, 74], [24, 87]], MARKS = [disc(50, 50, 40, "#3f8cff"), blob(zigzag(10, 50, 54, 50, 24), "#ffd21f"), blob("M50 90C14 64 8 42 15 28 24 12 42 16 50 33 58 16 76 12 85 28 92 42 86 64 50 90z", "#ff4f6d")];
  const WINGS = both(blob("M49 40C40 6 6 2 4 30c-2 20 12 30 26 28C12 62 12 92 28 94c14 2 20-20 21-34z", "#c9a4ff") + flat("M44 40C36 14 12 12 10 30c0 14 12 22 34 18z", "#e2ceff")) + inked("M46 24Q42 10 34 8M54 24q4-14 12-16", 3) + disc(50, 50, 6, "#5b5676", 28);
  GAMES.butterfly = {
    kind: "think", icon: () => sym(WINGS, 100),
    plan(dice) { const left = SPOTS.map(() => dice(3)), wrong = some(dice, range(5), 4); return {left, start: left.map((m, i) => wrong.includes(i) ? (m + 1 + dice(2)) % 3 : m)}; },
    play(stage, {left, start}) {
      stage.paint(full("#a5e8a0") + full("#8bd98a", "M0 96q50-10 100 0v24H0z") + [[12, 110], [82, 112], [50, 115]].map(([x, y]) => turnsOf(5, a => `<g transform="rotate(${a} ${x} ${y})">${dot(x, y - 3, 2, "#fff")}</g>`) + dot(x, y, 1.700, "#ffd21f")).join("")); stage.put(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${WINGS}</svg>`, 50, 60, 98); const now = [...start];
      SPOTS.forEach(([x, y], i) => { stage.put(sym(MARKS[left[i]], 100), x, y, 14); const e = stage.put(sym(MARKS[now[i]], 100), 100 - x, y, 14, {name: "spot", label: T.option(i + 1), tap: () => { now[i] = (now[i] + 1) % 3; e.innerHTML = sym(MARKS[now[i]], 100); sound.good(now[i]); stage.show(e); if (now.every((m, k) => m === left[k])) stage.win(e); }}); });
    }
  };

  /* Wischen, wohin der Pfeil zeigt. Pinke Pfeile sind durcheinander und meinen das Gegenteil. */
  const TURNS = [[0, -1], [1, 0], [0, 1], [-1, 0]], arrow = (way, dizzy) => sym(`<g transform="rotate(${way * 90} 50 50)">${blob("M50 2l44 44H72v50H28V46H6z", dizzy ? "#ff7fb2" : "#4fb3ff")}</g>` + (dizzy ? inked("M34 38l10 10M44 38L34 48M56 38l10 10M66 38L56 48", 4) + mouth(58, 7, true) : eye(40, 44, 7) + eye(60, 44, 7) + inked("M41 60q9 8 18 0")), 100);
  GAMES.arrows = {
    kind: "think", icon: () => arrow(1, true),
    plan(dice) { const list = []; while (list.length < 7) { const way = dice(4), dizzy = list.length > 1 && !!dice(2); if (list.at(-1)?.way !== way) list.push({way, dizzy}); } if (!list.some(a => a.dizzy)) list[4].dizzy = true; return {list}; },
    play(stage, {list}) {
      stage.paint(full("#fff1c2") + full("#ffe49a", "M50 0l50 60-50 60L0 60z")); let at = 0, from = null; const marks = list.map((_, i) => stage.put("", 50 + (i - 3) * 8, 8, 5, {name: "mark"})), bring = () => { const e = stage.put(arrow(list[at].way, list[at].dizzy), 50, 62, 50, {name: "arrow"}); stage.show(e); return e; }; let e = bring();
      const pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 4}); stage.drag(pad, {down: p => { from = p; }, move: p => {
        if (!from || Math.hypot(p.x - from.x, p.y - from.y) < 12) return; const x = p.x - from.x, y = p.y - from.y, went = Math.abs(x) > Math.abs(y) ? x > 0 ? 1 : 3 : y > 0 ? 2 : 0, {way, dizzy} = list[at], old = e; from = null; if (went !== (dizzy ? (way + 2) % 4 : way)) return stage.lose(e);
        marks[at].classList.add("on"); sound.whoosh(); if (++at === list.length) return stage.win(e); const [dx, dy] = TURNS[went]; stage.glide(old, 50 + dx * 90, 62 + dy * 100, 200, {ease: "ease-in"}).then(() => old.remove()); e = bring();
      }});
    }
  };
}
