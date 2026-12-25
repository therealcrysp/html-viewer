"use strict";
try { document.documentElement.dataset.look = /^(classic|mono)$/.exec(localStorage.getItem("wortregen-darstellung"))?.[0] || "normal"; if (localStorage.getItem("wortregen-steine") === "weiss") document.documentElement.dataset.plain = ""; if (localStorage.getItem("wortregen-eingerichtet") === null) document.documentElement.dataset.fresh = ""; } catch (e) { document.documentElement.dataset.look = "normal"; }

/* Themes: ohne eigene Wahl passend zum Datum. Muss vor dem ersten Zeichnen stehen. */
const SEASONS = T.seasons;
const seasonOf = (d = new Date()) => { const day = (d.getMonth() + 1) * 100 + d.getDate(); return day < 201 || day > 1115 ? "weihnachten" : day < 601 ? "fruehling" : day < 1001 ? "sommer" : "halloween"; };
const chosenSeason = () => { try { const v = localStorage.getItem("wortregen-thema"); return Object.hasOwn(SEASONS, v) ? v : ""; } catch (e) { return ""; } };
document.documentElement.dataset.season = chosenSeason() || seasonOf();
/* Oben schließt die Statusleiste mit der Farbe des Himmels an, über den Gärten mit der des Dunstes */
{ const metas = [...document.querySelectorAll('meta[name="theme-color"]')], tint = () => { const c = getComputedStyle(document.documentElement).getPropertyValue(document.body.dataset.view === "path" ? "--haze" : document.documentElement.dataset.look === "normal" ? "--sky1" : "--bg").trim(); metas.forEach(m => { m.content = c; }); };
  tint(); const look = new MutationObserver(tint); look.observe(document.documentElement, {attributes: true, attributeFilter: ["data-look", "data-season"]}); look.observe(document.body, {attributes: true, attributeFilter: ["data-view"]}); matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", tint); }
