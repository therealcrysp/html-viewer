"use strict";
/* Minispiele zum Zählen und Rechnen */
{
  /* soft: eine Fläche mit senkrechtem Verlauf. id gilt für das ganze Dokument. */
  const soft = (id, top, low, d = "M0 0h100v120H0z") => `<linearGradient id="count-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient>${flat(d, `url(#count-${id})`)}`, veil = n => ` opacity="${n}"`;
  const cloud = (x, y, r) => dot(x, y + .5 * r, 2.1 * r, "#cfeeff", .55 * r) + [[-1.2, .15, .72], [1.15, .1, .78], [.35, -.35, 1], [-.5, -.15, .85]].map(([a, b, k]) => dot(x + a * r, y + b * r, k * r, "#fff", k * r * .85)).join("") + dot(x, y + .35 * r, 1.8 * r, "#fff", .5 * r);
  const tuft = (x, y, color) => nib(`M${x - 1.6} ${y - 1.8}q1 .6 1.200 1.800M${x} ${y - 2.6}v2.600M${x + 1.6} ${y - 1.8}q-1 .6-1.200 1.800`, color, .8), bloom = (x, y, color) => dot(x - .9, y, .8, color) + dot(x + .9, y, .8, color) + dot(x, y - .9, .8, color) + dot(x, y + .9, .8, color) + dot(x, y, .7, "#fff6c4");
  const star = (x, y, r = 1) => flat(`M${x} ${y - 2 * r}q${.3 * r} ${1.7 * r} ${2 * r} ${2 * r}-${1.7 * r} ${.3 * r}-${2 * r} ${2 * r}-${.3 * r}-${1.7 * r}-${2 * r}-${2 * r} ${1.7 * r}-${.3 * r} ${2 * r}-${2 * r}z`, "#fff6c4");
  const NIGHT = soft("sky", "#2b2178", "#6a4fc0") + [22, 17].map(r => dot(80, 22, r, "#ffe98a", r, veil(.09))).join("") + flat("M78 11.200A11 11 0 1 0 90.600 25.200 9.500 9.500 0 0 1 78 11.200z", "#ffe98a") + star(14, 16, 1.4) + star(36, 30) + star(58, 14, 1.3) + star(24, 46) + star(66, 42, .9) + star(90, 50, 1.2)
    + soft("woods", "#38928a", "#1f655f", "M0 70Q26 54 52 66t48-6v60H0z") + nib("M0 70Q26 54 52 66t48-6", "#7fd0c0", 1, veil(.45)) + soft("lawn", "#52bd6b", "#2c8a4c", "M0 88q50-9 100 0v32H0z") + nib("M0 88q50-9 100 0", "#a4ebac", 1.200, veil(.6)) + [[12, 97], [31, 108], [66, 100], [88, 111], [51, 114]].map(([x, y]) => tuft(x, y, "#7edb8c")).join("");
  const plank = x => nib(`M${x} 65v29`, INK, 5.600) + nib(`M${x} 65v29`, "#f3c078", 3.400) + nib(`M${x - .8} 65.500v26`, "#fff", .8, veil(.6)), FENCE = dot(50, 96, 15, INK, 2.200, veil(.22)) + nib("M37 73h26M37 84h26", INK, 5.400) + nib("M37 73h26M37 84h26", "#e0a566", 3.200) + nib("M37 72.300h26M37 83.300h26", "#fff", .7, veil(.45)) + plank(42) + plank(50) + plank(58);

  /* Bewegt e Bild für Bild. pose(t), t von 0 bis 1, nennt Ort, Drehung und Größe. Das Versprechen löst sich bei der Ankunft ein. */
  const travel = (stage, e, ms, pose) => {
    const u = stage.box.clientWidth / 100, home = e.at; let from; e.style.willChange = "transform";
    const show = t => { const {x = home.x, y = home.y, turn = 0, wide = 1, tall = 1, clear = 1} = pose(t); e.style.transform = `translate3d(${((x - home.x) * u).toFixed(2)}px, ${((y - home.y) * u).toFixed(2)}px, 0) rotate(${turn.toFixed(2)}deg) scale(${wide.toFixed(3)}, ${tall.toFixed(3)})`; if (clear < 1 || e.style.opacity) e.style.opacity = clear.toFixed(2); };
    show(0); return new Promise(done => stage.every((dt, now) => { from ??= now; const t = Math.min(1, (now - from) / ms); show(t); if (t === 1) { done(); return false; } }));
  };
  const clamp = v => Math.max(0, Math.min(1, v)), gentle = t => t * t * (3 - 2 * t), spokesOf = x => `<g class="spokes" data-x="${x}">${turnsOf(5, a => `<path d="M${x} 69.800v-1.200" transform="rotate(${a} ${x} 78)" stroke="#a596c4" stroke-width="2.200" stroke-linecap="round"/><path d="M${x} 76v-1.500" transform="rotate(${a} ${x} 78)" stroke="#8f9ab5" stroke-width="1.500" stroke-linecap="round"/>`)}</g>`;

  /* Schafe springen über den Zaun, dazwischen mogeln sich andere Tiere mit */
  const SHADOW = `<svg viewBox="0 0 40 8" aria-hidden="true">${dot(20, 4, 19, INK, 3.500, veil(.24))}</svg>`;
  GAMES.sheep = {
    kind: "count", icon: () => headArt("sheep", {shut: true}),
    plan(dice) { const right = 5 + dice(4), guests = range(1 + dice(3)).map(() => oneOf(dice, ["pig", "cow", "dog"])); return {flock: mixed(dice, [...Array(right).fill("sheep"), ...guests]), right, offers: guesses(dice, right, {least: 3})}; },
    async play(stage, {flock, right, offers}) {
      stage.paint(NIGHT); stage.paint(FENCE, "scenery front");
      for (const [i, kind] of flock.entries()) {
        const shade = stage.put(SHADOW, -15, 95, 20), e = stage.put(beastArt(kind), -15, 82, 27, {name: "beast"});
        /* Zwei Trippelschritte, der Sprung von 17 bis 83, zwei Trippelschritte. Alles geht ohne Ruck ineinander über. */
        const at = t => { const x = -15 + 130 * t, over = Math.max(0, 1 - ((x - 50) / 33) ** 2), pace = Math.PI * (x - 17) / 16, lively = calm.matches ? 0 : 1, trot = over ? 0 : Math.abs(Math.sin(pace)) * lively, press = Math.max(0, 1 - Math.abs(Math.abs(x - 50) - 33) / 6) * .13 * lively; return {x, over, trot, press, turn: over ? (x - 50) * .62 * gentle(clamp(over * 2.5)) : Math.sin(pace * 2) * 3 * lively}; };
        travel(stage, shade, 1750, t => { const {x, over} = at(t); return {x, wide: 1 - .45 * over, tall: 1 - .45 * over, clear: .99 - .6 * over}; }).then(() => shade.remove());
        travel(stage, e, 1750, t => { const {x, over, trot, press, turn} = at(t); return {x, y: 82 - 38 * over - 2.6 * trot + 9 * press, turn, wide: 1 + press, tall: 1 - press}; }).then(() => e.remove());
        stage.wait(430).then(() => sound.hop(i)); await stage.wait(i < 2 ? 640 : 450);
      }
      await stage.wait(1250); stage.write(T.howMany, 50, 34, 9.500, {name: "shout"}); stage.choose(offers, right);
    }
  };

  /* Wie viele Beine hat die ganze Gesellschaft? Schlangen und Fische haben keine */
  GAMES.legs = {
    kind: "count", icon: () => beastArt("spider"),
    plan(dice) { const crew = mixed(dice, [oneOf(dice, ["spider", "ant"]), oneOf(dice, ["snake", "fish", "stool"]), ...some(dice, ["hen", "cow", "pig", "dog", "cat", "elephant", "sheep"], 1 + dice(2))]), right = crew.reduce((n, k) => n + LEGS[k], 0); return {crew, right, offers: guesses(dice, right, {step: 2, least: 1})}; },
    play(stage, {crew, right, offers}) {
      stage.paint(soft("day", "#6fd0ff", "#d6f5ff") + cloud(23, 18, 6.500) + cloud(76, 14, 5) + soft("hill", "#a6e36a", "#7fca49", "M0 36q30-9 56-2t44-4v90H0z") + nib("M0 36q30-9 56-2t44-4", "#e2ffb8", 1.200, veil(.7)) + soft("field", "#86d04f", "#5fae38", "M0 80q40-10 100 2v38H0z") + nib("M0 80q40-10 100 2", "#c9f59a", 1.200, veil(.6)) + [[8, 47], [50, 44], [93, 56], [6, 90], [50, 100], [94, 98]].map(([x, y]) => tuft(x, y, "#5ea838")).join("") + bloom(49, 56, "#fff") + bloom(94, 45, "#ffb0d0") + bloom(7, 101, "#ffb0d0") + bloom(91, 108, "#fff"));
      crew.forEach((kind, i) => { const e = stage.put(beastArt(kind), crew.length < 4 && i === 2 ? 50 : i % 2 ? 73 : 27, i < 2 ? 29 : 70, 37, {name: "beast"}); stage.show(e, i * 80); if (!calm.matches) { const body = e.firstChild; body.style.transformOrigin = "50% 92%"; stage.beat(body, [{transform: "none"}, {transform: "scale(1.018, .972)"}], 760 + i * 70, {delay: 380 + i * 130, iterations: Infinity, direction: "alternate", easing: "ease-in-out"}); } }); stage.choose(offers, right);
    }
  };

  /* Münzen antippen, bis der Preis stimmt. Zu viel ist nicht schlimm, dann nimmt man wieder eine weg. */
  const COINS = {1: "Copper", 2: "Copper", 5: "Silver", 10: "Gold"}, money = n => tileArt(`coin${COINS[n]}`);
  GAMES.coins = {
    kind: "count", icon: () => money(10),
    plan(dice) { const purse = mixed(dice, [1, 1, 2, 2, 5, 5, 10, 10].filter((_, i) => i !== dice(8))), n = 3 + dice(2), price = purse.slice(0, n).reduce((a, b) => a + b, 0); return {ware: oneOf(dice, FOOD), purse: mixed(dice, purse), price}; },
    play(stage, {ware, purse, price}) {
      const awning = (x, color) => flat(`M${x} 0h8.500v13.500c0 5.500-8.500 5.500-8.500 0z`, color);
      stage.paint(soft("wall", "#ffc6d9", "#ff9dbd") + range(6).map(i => flat(`M${i * 17 + 2} 24h5v36h-5z`, "#fff", veil(.1))).join("") + range(12).map(i => flat(`M${i * 8.5} 2h8.500v14.500c0 5.500-8.500 5.500-8.500 0z`, "#8a2a5c", veil(.2))).join("") + range(12).map(i => awning(i * 8.5, i % 2 ? "#fffaf0" : "#ff5c9a")).join("") + soft("fold", "#fff5", "#8a2a5c33", "M0 0h100v13H0z") + soft("front", "#8a5597", "#5b3569", "M0 68h100v52H0z") + soft("under", "#2a174566", "#2a174500", "M0 70h100v6H0z") + '<rect x="-3" y="60" width="106" height="11" rx="4" fill="#a8672f"/><rect x="-3" y="59.500" width="106" height="8.500" rx="4" fill="#d99b5f"/>' + nib("M0 61.500h100", "#ffe0b0", 1.200, veil(.7)) + dot(31, 62, 15, INK, 2, veil(.2)));
      const food = stage.put(tileArt(ware), 31, 43, 31), tag = stage.put(tileArt("priceTag"), 70, 41, 34, {name: "tag"}); tag.append(make("b", "", String(price))); stage.show(food); stage.beat(tag, [{transform: "scale(0) rotate(-14deg)"}, {transform: "scale(1.08) rotate(6deg)", offset: .5}, {transform: "scale(1) rotate(-3deg)", offset: .78}, {transform: "none"}], 480, {delay: 70, fill: "backwards"});
      const paid = new Set(), sum = stage.write("0", 50, 81, 9, {name: "sum"}), list = purse.map((n, i) => { const wide = 4, row = i < wide ? 0 : 1, many = row ? purse.length - wide : Math.min(wide, purse.length); const e = stage.put(money(n), 50 + ((row ? i - wide : i) - (many - 1) / 2) * 23, row ? 111 : 95, 18, {name: "coinage", label: String(n), tap: () => {
        const on = !paid.has(i); on ? paid.add(i) : paid.delete(i); e.classList.toggle("on", on); sound.coin(); stage.beat(e, [{transform: "none"}, {transform: "translateY(-13%) scale(.97, 1.04)", offset: .4}, {transform: "scale(1.04, .97)", offset: .8}, {transform: "none"}], 280); const total = [...paid].reduce((a, k) => a + purse[k], 0); sum.textContent = total; sum.classList.toggle("over", total > price); stage.beat(sum, [{transform: "scale(1.16)"}, {transform: "none"}], 220); if (total === price) stage.win(food);
      }}); e.append(make("b", "", String(n))); return e; }); list.forEach((e, i) => stage.show(e, i * 35));
    }
  };

  /* Der Bus hält dreimal. Wer von rechts kommt, steigt ein, wer nach links geht, ist ausgestiegen. */
  const BUS = `<svg viewBox="0 0 160 92" aria-hidden="true">${tile("bus", 0, -34, 160)}</svg>`;
  GAMES.bus = {
    kind: "count", icon: () => BUS,
    plan(dice) { const stops = [{on: 2 + dice(3), off: 0}]; let right = stops[0].on; while (stops.length < 3) { const off = dice(Math.min(3, right)), on = dice(4); if (on + off && right + on - off < 9) { stops.push({on, off}); right += on - off; } } return {stops, right, offers: guesses(dice, right, {least: 1})}; },
    async play(stage, {stops, right, offers}) {
      /* Von hinten nach vorn: Himmel, Hügel, Straße, Schild, Bus, Fahrgäste. Der Bus bleibt in der Mitte, die Welt zieht vorbei: jede Schicht wiederholt sich nach step Einheiten und läuft speed-mal so schnell wie die Straße. */
      const layers = [], layer = (art, step, speed) => { const e = stage.paint(range(Math.ceil(100 / step) + 2).map(i => `<g transform="translate(${(i - 1) * step} 0)">${art}</g>`).join("")); e.firstChild.style.overflow = "visible"; e.style.willChange = "transform"; layers.push([e, step, speed]); };
      stage.paint(soft("noon", "#6fd0ff", "#d6f5ff")); layer(cloud(22, 14, 6) + cloud(80, 23, 4.500), 100, .05);
      layer(flat("M-.200 50q25-9 50 0t50.400 0v22h-100.400z", "#a6e36a") + nib("M0 50q25-9 50 0t50 0", "#e2ffb8", 1.200, veil(.7)) + [[12, 58], [38, 62], [71, 60], [90, 65]].map(([x, y]) => tuft(x, y, "#6fb840")).join(""), 100, .25);
      stage.paint('<rect x="-4" y="65" width="108" height="29" rx="3" fill="#d9d3e6"/>' + soft("road", "#6b6588", "#4d4868", "M0 70h100v22H0z") + soft("verge", "#8ad452", "#5fae38", "M0 94h100v26H0z") + dot(50, 73.500, 39, INK, 2.200, veil(.28)));
      layer(nib("M3 81.500h7.500", "#ffe98a", 1.800), 16, 1); layer(tuft(9, 99, "#4f9a30") + tuft(33, 114, "#4f9a30") + bloom(20, 101, "#fff") + bloom(44, 98, "#ffb0d0"), 50, 1);
      const DOOR = [62.500, 58], sign = stage.put(sym(tile("busStop") + `<text x="50" y="37" text-anchor="middle" font-size="31" font-weight="900" fill="${INK}">H</text>`, 100), 93, 57.500, 19, {name: "halt"}), bus = stage.put(BUS.replace("</svg>", `${spokesOf(34)}${spokesOf(137)}</svg>`), 50, 52, 80, {name: "coach"}), wheels = [...bus.querySelectorAll(".spokes")], lively = calm.matches ? 0 : 1, u = stage.box.clientWidth / 100, NEXT = 130; let n = 0, way = 0; const seats = [];
      /* Fährt far Einheiten. lean: So stark nickt der Bus beim Anfahren (Heck tief) und beim Bremsen (Nase tief) */
      const drive = (from, far, ms, ease, lean) => { const start = way; return travel(stage, bus, ms, t => {
        const gone = far * ease(t), rush = Math.min(1, Math.sin(Math.PI * t) * 1.4) * lively; way = start + gone; let x = from - gone; if (x < -15) x += NEXT; sign.style.transform = `translate3d(${((x - 93) * u).toFixed(2)}px, 0, 0)`; sign.style.visibility = x > 115 || x < -15 ? "hidden" : "";
        if (lively) for (const [e, step, speed] of layers) e.style.transform = `translate3d(${(-(way * speed % step) * u).toFixed(2)}px, 0, 0)`; for (const g of wheels) g.setAttribute("transform", `rotate(${(way * 9.55 * lively % 360).toFixed(1)} ${g.dataset.x} 78)`);
        return {y: 52 - Math.abs(Math.sin(way * .16)) * .55 * rush, turn: lean(t) * lively};
      }); };
      const nod = (t, a, b, size) => t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * size : 0;
      /* Fahrgäste gehen vor dem Bus. An der Tür sind sie etwas kleiner, weil sie weiter hinten ist. */
      const walk = (e, to, ms, steps, inside) => { const {x, y} = e.at; return travel(stage, e, ms, t => { const near = inside ? 1 - t : t, size = .74 + .26 * gentle(clamp(near * 1.6)), hop = Math.abs(Math.sin(Math.PI * steps * t)) * lively; return {x: x + (to[0] - x) * t, y: y + (to[1] - y) * (inside ? t ** 1.6 : 1 - (1 - t) ** 2.4) - 4 * hop, turn: Math.sin(Math.PI * steps * t) * (inside ? -4 : 4) * lively, wide: size, tall: size, clear: clamp(near * 9)}; }).then(() => e.remove()); };
      await drive(93 + 48, 48, 560, t => 1 - (1 - t) ** 2, t => nod(t, .35, 1, 1.1));
      for (const [i, {on, off}] of stops.entries()) {
        for (let k = 0; k < off; k++) { sound.hop(0); walk(stage.put(headArt(seats.shift()), ...DOOR, 16, {name: "rider", z: 4}), [-12, 86], 800, 4, false); await stage.wait(430); }
        for (let k = 0; k < on; k++) { const kind = KINDS[n++ % KINDS.length]; seats.push(kind); walk(stage.put(headArt(kind), 112, 86, 16, {name: "rider", z: 4}), DOOR, 620, 3, true).then(() => sound.tock()); await stage.wait(430); } await stage.wait(420);
        if (i < stops.length - 1) await drive(93, NEXT, 960, gentle, t => nod(t, 0, .4, -1.1) + nod(t, .6, 1, 1.1));
      }
      drive(93, NEXT - 22, 900, gentle, t => nod(t, 0, .5, -1.1)); await stage.wait(480);
      stage.write(T.howMany, 50, 17, 9.500, {name: "shout"}); stage.choose(offers, right);
    }
  };
}
