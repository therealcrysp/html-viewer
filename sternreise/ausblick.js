"use strict";
/* ---------- Der Ausblick ----------
   Was hinter Startseite, Lobby und Spiel zu sehen ist: der Himmel des Sektors und unten groß der Planet, über dem man gerade schwebt. Ein einziges stehendes Bild, darauf bleiben die Steine gut zu sehen.
   Auch das Feld nimmt die Farbe des Sektors an: --hull ist sein Rand, --pit der Boden unter den Steinen. */
function drawSky(stage = way.stage) {
  roof(stage); const box = $("sky"), key = `${stage} ${lookNow()}`; if (box.dataset.key === key) return; box.dataset.key = key; if ($("path").hidden) mixClouds();
  const {top, mid, mist, glow} = skyOf(stage), plain = {bonbon: ["#ffffff", "var(--field)"], mono: ["#bbbbbb", "#000000"]}[lookNow()], [hull, pit] = plain || [mixed(mist, glow, .42), mixed(mixed(top, mid, .35), "#060310", .42)], space = skyArt(stage), planet = make("div", "horizon");
  planet.innerHTML = `<svg viewBox="-40 -40 80 80">${globe(stage)}</svg>`; space.append(planet); box.replaceChildren(space); document.body.style.setProperty("--hull", hull); document.body.style.setProperty("--pit", pit);
}
/* Die Farbe ganz oben, damit die Statusleiste des iPhones nahtlos anschließt. Auf der Karte liegt dort noch ein Schleier (#mist). */
function roof(stage) {
  const {top} = skyOf(stage), light = lookNow() === "bonbon", color = $("path").hidden ? top : mixed(top, light ? "#ffffff" : "#080b1a", light ? .69 : .6); if (roof.last === color) return; roof.last = color;
  document.documentElement.style.setProperty("--roof", color); document.querySelector('meta[name="theme-color"]').content = color;
}
/* Rundes Bild eines Planeten vor dem Himmel seines Sektors: geschafft mit Fahne, sonst noch im Dunst. Für das freie Spiel ein großer Stern */
const portrait = (stage, art) => { const {top, mist} = skyOf(stage); return `<svg viewBox="-56 -68 112 112" style="background:linear-gradient(${top},${mist})">${row(16, i => ball((i * 37 % 104) - 52, (i * 53 % 100) - 62, i % 5 ? .7 : 1.3, "#ffffff", 'opacity=".7"'))}${art}</svg>`; };
const badge = (stage, done) => portrait(stage, `${globe(stage, done)}${done ? dyed(FLAG) : ""}`);
const trophy = () => portrait(way.stage, dyed(`<g transform="translate(0 -10)">${shape(twinkle(0, 0, 40), "#ffcf3f", 'stroke="#ffcf3f" stroke-width="5" stroke-linejoin="round"')}${shape(twinkle(0, 0, 24), "#fff3b8")}${shape(twinkle(34, -26, 11), "#ffe98a")}${shape(twinkle(-34, 24, 8), "#ffe98a")}</g>`));
