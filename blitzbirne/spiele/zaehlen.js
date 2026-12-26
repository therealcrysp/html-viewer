"use strict";
/* Minispiele zum Zählen und Rechnen */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color), star = (x, y, r = 1) => flat(`M${x} ${y - 2 * r}q${.3 * r} ${1.7 * r} ${2 * r} ${2 * r}-${1.7 * r} ${.3 * r}-${2 * r} ${2 * r}-${.3 * r}-${1.7 * r}-${2 * r}-${2 * r} ${1.7 * r}-${.3 * r} ${2 * r}-${2 * r}z`, "#fff6c4");
  const NIGHT = full("#3a2d8f") + dot(80, 22, 11, "#ffe98a") + dot(84.500, 19, 9.500, "#3a2d8f") + star(14, 16, 1.4) + star(36, 30) + star(58, 14, 1.3) + star(24, 46) + star(66, 42, .9) + star(90, 50, 1.2) + full("#2c7d74", "M0 70Q26 54 52 66t48-6v60H0z") + full("#3fa85c", "M0 88q50-9 100 0v32H0z");
  const plank = x => `<path d="M${x} 65v29" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M${x} 65v29" stroke="#f3c078" stroke-width="3.4" stroke-linecap="round"/>`, FENCE = `<path d="M37 73h26M37 84h26" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M37 73h26M37 84h26" stroke="#e0a566" stroke-width="3.2" stroke-linecap="round"/>${plank(42)}${plank(50)}${plank(58)}`;

  /* Schafe springen über den Zaun, dazwischen mogeln sich andere Tiere mit */
  GAMES.sheep = {
    kind: "count", icon: () => headArt("sheep", {shut: true}),
    plan(dice) { const right = 5 + dice(4), guests = range(1 + dice(3)).map(() => oneOf(dice, ["pig", "cow", "dog"])); return {flock: mixed(dice, [...Array(right).fill("sheep"), ...guests]), right, offers: guesses(dice, right, {least: 3})}; },
    async play(stage, {flock, right, offers}) {
      stage.paint(NIGHT); stage.paint(FENCE, "scenery front");
      for (const [i, kind] of flock.entries()) {
        const e = stage.put(beastArt(kind), -15, 82, 27, {name: "beast"}), n = 26, step = t => { const x = -15 + 130 * t, over = Math.max(0, 1 - ((x - 50) / 33) ** 2), trot = over ? 0 : Math.abs(Math.sin(t * 26)) * 2.4; return {translate: stage.spot(x, 82 - 38 * over - trot), rotate: `${over ? (x - 50) * .7 : Math.sin(t * 26) * 5}deg`}; };
        e.animate(range(n + 1).map(k => step(k / n)), {duration: 1750, easing: "linear", fill: "forwards"}).onfinish = () => e.remove(); stage.wait(640).then(() => sound.hop(i)); await stage.wait(i < 2 ? 640 : 450);
      }
      await stage.wait(1250); stage.write(T.howMany, 50, 34, 9.500, {name: "shout"}); stage.choose(offers, right);
    }
  };

  /* Wie viele Beine hat die ganze Gesellschaft? Schlangen und Fische haben keine */
  GAMES.legs = {
    kind: "count", icon: () => beastArt("spider"),
    plan(dice) { const crew = mixed(dice, [oneOf(dice, ["spider", "ant"]), oneOf(dice, ["snake", "fish", "stool"]), ...some(dice, ["hen", "cow", "pig", "dog", "cat", "elephant", "sheep"], 1 + dice(2))]), right = crew.reduce((n, k) => n + LEGS[k], 0); return {crew, right, offers: guesses(dice, right, {step: 2, least: 1})}; },
    play(stage, {crew, right, offers}) {
      stage.paint(full("#8fe0ff") + full("#fff", "M12 22q2-9 11-7 5-9 14-3 9-1 9 8 0 5-6 5H17q-6 0-5-3zM66 14q2-6 8-5 4-5 9-1 6 0 6 5 0 4-4 4H70q-4 0-4-3z") + full("#8bd450", "M0 36q30-9 56-2t44-4v90H0z") + full("#79c440", "M0 80q40-10 100 2v38H0z"));
      crew.forEach((kind, i) => { const e = stage.put(beastArt(kind), crew.length < 4 && i === 2 ? 50 : i % 2 ? 73 : 27, i < 2 ? 29 : 70, 37, {name: "beast"}); stage.show(e, i * 80); }); stage.choose(offers, right);
    }
  };

  /* Münzen antippen, bis der Preis stimmt. Zu viel ist nicht schlimm, dann nimmt man wieder eine weg. */
  const COINS = {1: "#f0a35c", 2: "#f0a35c", 5: "#dfe5f2", 10: "#ffd21f"}, money = n => sym(disc(50, 54, 42, INK, 42) + disc(50, 49, 42, COINS[n]) + `<circle cx="50" cy="49" r="33" fill="none" stroke="${INK}" stroke-width="2.4" opacity=".4"/>` + gleam("M18 44q3-16 17-21", 5, .8), 100);
  GAMES.coins = {
    kind: "count", icon: () => money(10),
    plan(dice) { const purse = mixed(dice, [1, 1, 2, 2, 5, 5, 10, 10].filter((_, i) => i !== dice(8))), n = 3 + dice(2), price = purse.slice(0, n).reduce((a, b) => a + b, 0); return {ware: oneOf(dice, Object.keys(FOOD)), purse: mixed(dice, purse), price}; },
    play(stage, {ware, purse, price}) {
      stage.paint(full("#ffb0c9") + turnsOf(6, (_, i) => flat(`M${i * 17} 0h8.500v13q-4.250 6-8.500 0z`, "#ff5c9a") + flat(`M${i * 17 + 8.500} 0H${i * 17 + 17}v13q-4.250 6-8.500 0z`, "#fffaf0")) + full("#c98a50", "M0 60h100v8H0z") + full("#a8672f", "M0 68h100v3H0z") + full("#7a4a86", "M0 71h100v49H0z"));
      const food = stage.put(thingArt(ware), 31, 43, 31), tag = stage.put(sym(blob("M4 50L26 22h66q4 0 4 4v48q0 4-4 4H26z", "#fffaf0") + disc(22, 50, 5, "#ff5c9a"), 100), 70, 41, 34, {name: "tag"}); tag.append(make("b", "", String(price))); stage.show(food);
      const paid = new Set(), sum = stage.write("0", 50, 81, 9, {name: "sum"}), list = purse.map((n, i) => { const wide = 4, row = i < wide ? 0 : 1, many = row ? purse.length - wide : Math.min(wide, purse.length); const e = stage.put(money(n), 50 + ((row ? i - wide : i) - (many - 1) / 2) * 23, row ? 111 : 95, 18, {name: "coinage", label: String(n), tap: () => {
        const on = !paid.has(i); on ? paid.add(i) : paid.delete(i); e.classList.toggle("on", on); sound.coin(); stage.beat(e, [{transform: "none"}, {transform: "translateY(-14%)"}, {transform: "none"}], 200); const total = [...paid].reduce((a, k) => a + purse[k], 0); sum.textContent = total; sum.classList.toggle("over", total > price); if (total === price) stage.win(food);
      }}); e.append(make("b", "", String(n))); return e; }); list.forEach((e, i) => stage.show(e, i * 35));
    }
  };

  /* Der Bus hält dreimal. Wer von rechts kommt, steigt ein, wer nach links geht, ist ausgestiegen. */
  const BUS = `<svg viewBox="0 0 160 92" aria-hidden="true">${blob("M5 78V18Q5 6 17 6h118q10 0 13 10l8 28v34z", "#ff5c9a")}${blob("M15 18h20v24H15zM41 18h20v24H41zM67 18h20v24H67zM125 18h11l8 24h-19z", "#7ed0ff")}${flat("M5 54h150v7H5z", "#fffaf0")}${blob("M93 18h25v60H93z", "#ffe27a")}${inked("M105.500 18v60", 2.400)}${[34, 137].map(x => disc(x, 78, 12, INK) + dot(x, 78, 5, "#c3cade")).join("")}${gleam("M20 24l8-3", 3, .8)}</svg>`;
  GAMES.bus = {
    kind: "count", icon: () => BUS,
    plan(dice) { const stops = [{on: 2 + dice(3), off: 0}]; let right = stops[0].on; while (stops.length < 3) { const off = dice(Math.min(3, right)), on = dice(4); if (on + off && right + on - off < 9) { stops.push({on, off}); right += on - off; } } return {stops, right, offers: guesses(dice, right, {least: 1})}; },
    async play(stage, {stops, right, offers}) {
      stage.paint(full("#8fe0ff") + full("#fff", "M10 16q3-9 12-7 5-7 14-2 9 0 9 7 0 5-6 5H15q-6 0-5-3z") + full("#8bd450", "M0 50q50-8 100 0v40H0z") + full("#5b5676", "M0 70h100v22H0z") + nib("M4 81h92", "#ffe98a", 1.6, ' stroke-dasharray="8 7"') + full("#79c440", "M0 92h100v28H0z")); const DOOR = [62.500, 58], bus = stage.put(BUS, 50, 52, 80), sign = stage.put(sym(inked("M50 40v56", 7) + disc(50, 26, 22, "#ffd21f") + `<text x="50" y="37" text-anchor="middle" font-size="31" font-weight="900" fill="${INK}">H</text>`, 100), 115, 56, 19, {z: 2}); let n = 0; const seats = [];
      const drive = to => { stage.beat(bus, [0, -2, 0, -2, 0].map(y => ({transform: `translateY(${y}%)`})), 480); return stage.glide(sign, to, 56, 480, {ease: "linear"}); };
      for (const {on, off} of stops) {
        stage.place(sign, 115, 56); await drive(93); for (let i = 0; i < off; i++) { const e = stage.put(headArt(seats.shift()), ...DOOR, 16, {name: "rider", z: 4}); sound.hop(0); stage.glide(e, -12, 86, 800, {high: 5}).then(() => e.remove()); await stage.wait(430); }
        for (let i = 0; i < on; i++) { const kind = KINDS[n++ % KINDS.length], e = stage.put(headArt(kind), 112, 86, 16, {name: "rider", z: 4}); seats.push(kind); stage.glide(e, ...DOOR, 620, {high: 5}).then(() => { sound.tock(); e.remove(); }); await stage.wait(430); } await stage.wait(420); await drive(-15);
      }
      stage.write(T.howMany, 50, 17, 9.500, {name: "shout"}); stage.choose(offers, right);
    }
  };
}
