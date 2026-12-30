"use strict";
/* Die Blockseite: oben, wer gerade würfelt, darunter der Würfelblock mit einer Spalte je Person. */
const Block = (() => {
  let marked = null, tossed = null, revealed = null;

  /* Die eigene Spalte zuerst, dann reihum die anderen */
  function order(g) {
    const i = Math.max(0, g.cast.findIndex(isMe));
    return [...g.cast.slice(i), ...g.cast.slice(0, i)];
  }
  const canWrite = g => mine(g) && g.kept && !locked();

  /* Was gerade eingetragen wurde, als Satz */
  function news(g) {
    const p = g.cast.find(q => q.id === g.last.id), {field, points} = g.last, what = T.fields[field];
    if (isMe(p)) return points ? T.youWrote(points, what) : T.youStruck(what);
    return points ? T.wrote(nameOf(p), points, what) : T.struck(nameOf(p), what);
  }

  function strip(g) {
    const p = Rules.active(g), box = $("strip"), row = make("span", "minis");
    row.append(...g.dice.map((d, i) => {
      const die = g.rolls ? Dice.pips("span", "mini", d) : make("span", "mini empty");
      if (g.rolls && g.place[i] === "kept") die.classList.add("kept");
      return die;
    }));
    const tip = Coach.field(g), told = g.phase === "wrote" && g.last;
    const call = tip === null ? T.tapField : Rules.score(g.dice, tip) ? T.coachTip(T.fields[tip]) : T.coachTipStrike(T.fields[tip]);
    const text = make("span", told ? "name news" : "name", told ? news(g) : canWrite(g) ? call : g.phase === "over" ? T.over : nameOf(p));
    box.replaceChildren(faceOf(p), text, row);
    box.classList.toggle("go", canWrite(g));
    if (tossed !== null && g.toss > tossed && !calm.matches)
      row.querySelectorAll(".mini:not(.kept)").forEach((die, i) => die.animate({transform: ["rotate(-25deg)", "rotate(20deg)", "rotate(-10deg)", "none"]}, {duration: 320, delay: i * 30}));
    tossed = g.toss;
  }

  async function enter(f) {
    const g = seen; if (!g || !canWrite(g)) return;
    const turn = g.turn, points = Rules.score(g.dice, f);
    if (!points && !await confirmed(T.strikeAsk(T.fields[f]), T.strike)) return;
    if (seen && seen.turn === turn && seen.kept) act({do: "write", f});
  }

  function table(g) {
    const list = order(g), write = canWrite(g), me = Rules.active(g);
    const offers = write ? me.card.map((v, f) => v === null ? Rules.score(g.dice, f) : null) : [];
    const most = Math.max(1, ...offers.filter(v => v !== null)), tip = Coach.field(g), turn = g.phase === "over" ? null : me.id;
    redraw("block", [LANG, myId(), list.map(p => [p.id, p.name, p.pet, p.bot, p.auto, p.card]), offers, tip, turn], () => {
      const cols = make("colgroup"), head = make("thead"), body = make("tbody"), top = make("tr");
      cols.append(make("col", "names"), ...list.map(() => make("col")));
      top.append(make("th", "corner"), ...list.map(p => {
        const th = make("th", `p${p.id}${isMe(p) ? " own" : ""}`);
        th.append(faceOf(p), make("span", "who", nameOf(p)));
        if (p.id === turn) { th.classList.add("turn"); th.setAttribute("aria-current", "true"); }
        if (p.auto) { th.classList.add("auto"); th.title = T.standIn; th.setAttribute("aria-label", `${nameOf(p)}, ${T.standIn}`); }
        return th;
      }));
      head.append(top);
      const line = (className, label, note, cell) => {
        const tr = make("tr", className), th = make("th"); th.scope = "row";
        th.append(make("b", "", label)); if (note) th.append(make("small", "", note));
        tr.append(th, ...list.map(p => { const td = make("td", isMe(p) ? "own" : ""); cell(td, p); return td; }));
        body.append(tr);
      };
      const field = f => line("", T.fields[f], T.notes[f], (td, p) => {
        const v = p.card[f]; td.dataset.player = p.id; td.dataset.field = f;
        if (v === 0) { td.append(make("s", "", "0")); }
        else if (v !== null) td.textContent = v;
        else if (write && p.id === me.id) {
          const mark = tip === null ? offers[f] === most && offers[f] > 0 ? " best" : "" : tip === f ? " tip" : "";
          const b = button(String(offers[f]), `open${mark}`, () => enter(f));
          b.setAttribute("aria-label", `${T.fields[f]}: ${offers[f]}${tip === f ? `, ${T.coachMark}` : ""}`); td.append(b);
        }
      });
      for (let f = 0; f < 6; f++) field(f);
      line("sum", T.sumRow, "", (td, p) => { td.textContent = Rules.sums(p.card).upper; });
      const own = list.find(isMe), missing = own ? 63 - Rules.sums(own.card).upper : 0;
      line("sum", T.bonusRow, missing > 0 ? T.toBonus(missing) : "35", (td, p) => { const s = Rules.sums(p.card); td.textContent = s.bonus || (p.card.slice(0, 6).includes(null) ? "" : 0); });
      for (let f = 6; f < Rules.FIELDS; f++) field(f);
      line("total", T.totalRow, "", (td, p) => { td.textContent = Rules.sums(p.card).total; });
      $("block").style.setProperty("--cols", list.length);
      return [cols, head, body];
    });
  }

  /* Ein neuer Eintrag springt kurz hervor */
  function celebrate(g) {
    if (g.phase !== "wrote" || !g.last) return;
    const key = `${g.turn}-${g.last.id}-${g.last.field}`; if (marked === key) return; marked = key;
    const cell = $("block").querySelector(`td[data-player="${g.last.id}"][data-field="${g.last.field}"]`); if (!cell) return;
    /* Nur senkrecht: Waagerecht rollt reveal, die stehenden Spalten würden das Ziel sonst verdecken */
    const pad = $("pad"), view = pad.getBoundingClientRect(), box = cell.getBoundingClientRect(), head = $("block").tHead.offsetHeight;
    if (pad.offsetWidth) pad.scrollTop += Math.min(0, box.top - view.top - head) + Math.max(0, box.bottom - view.bottom);
    if (!calm.matches) cell.animate([{transform: "scale(1)", background: "#ffd23f"}, {transform: "scale(1.45)", background: "#ffd23f", offset: .35}, {transform: "scale(1)"}], {duration: 900});
    if (g.last.field === 11 && g.last.points === 50) {
      sound.jackpot(); const shout = $("shout"); shout.hidden = false; clearTimeout(shout.timer); shout.timer = setTimeout(() => { shout.hidden = true; }, 1600);
    } else (g.last.points ? sound.write : sound.strike)();
  }

  /* Die Spalte der Person am Zug neben die eigene holen. Nur bei einem Wechsel, dazwischen gilt das eigene Wischen. */
  function reveal(g) {
    const pad = $("pad"), head = $("block").querySelector("th.turn"), own = $("block").querySelector("thead th.own");
    if (!pad.offsetWidth) { revealed = null; return; }
    const key = `${g.turn}.${g.phase}`;
    if (revealed === key || !head || !own) return;
    revealed = key;
    const left = head === own ? 0 : pad.scrollLeft + head.getBoundingClientRect().left - own.getBoundingClientRect().right;
    pad.scrollTo({left, behavior: calm.matches ? "auto" : "smooth"});
  }

  function render(g) { strip(g); table(g); celebrate(g); reveal(g); }
  function reset() { marked = tossed = revealed = null; delete drawn.block; $("shout").hidden = true; }

  /* Waagerechtes Wischen rollt den Block und darf allein nicht aus der Partie führen (gemeinsam/ansichten.js) */
  $("pad").addEventListener("touchstart", e => { if ($("pad").scrollWidth > $("pad").clientWidth) e.stopPropagation(); }, {passive: true});
  return {render, reset};
})();
