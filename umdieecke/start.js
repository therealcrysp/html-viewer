"use strict";
/* ---------- Start, Ergebnisse und Einstellungen ---------- */
let stored = null; try { stored = localStorage.getItem(STORE); } catch (e) {}
const settings = readSettings(stored, /iPhone|iPad|Mac/.test(navigator.userAgent));
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch (e) { toast(T.notSaved); } };
/* Der Standort steht nur hier und wird nie gespeichert */
let position = null, sample = false, turn = 0, waiting = null, batch = [];
const STEP = 30; // So viele Karten kommen auf einmal dazu

function startError(text = "") { $("start-error").textContent = text; $("start-error").hidden = !text; $("need").hidden = true; }
/* Fehlt ein Schalter, steht hier, welcher und was er bewirkt. Ist er danach an, geht es von selbst weiter. */
function missing(next, address) {
  const text = [...address && !settings.address ? [T.needAddress] : [], ...source() ? [] : [settings.google ? T.needKey : T.needSource]]; if (!text.length) return false;
  startError(); $("need").firstElementChild.textContent = text.join(" "); $("need").hidden = false; waiting = {next, address}; return true;
}
function locate() {
  startError(); if (missing(locate)) return;
  if (!navigator.geolocation) return startError(T.noPosition);
  const label = $("locate").lastElementChild, mine = ++turn, done = () => { $("locate").disabled = false; label.textContent = T.locate; }; $("locate").disabled = true; label.textContent = T.locating;
  navigator.geolocation.getCurrentPosition(p => { done(); if (mine !== turn) return; if (spot(p.coords.latitude, p.coords.longitude)) begin({lat: p.coords.latitude, lng: p.coords.longitude}, T.here); else startError(T.noPosition); },
    e => { done(); if (mine === turn) startError(e.code === 1 ? T.positionDenied : T.noPosition); }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
}
async function goToAddress() {
  const q = $("address").value.trim(), b = $("address-form").querySelector("button"); startError(); if (!q) return startError(T.addressEmpty); if (missing(goToAddress, true) || b.disabled) return;
  const mine = ++turn; b.disabled = true;
  try { const at = await findAddress(q); if (mine === turn) { if (at) begin(at, q); else startError(T.addressUnknown); } } catch (e) { if (mine === turn) startError(e instanceof SearchError ? e.message : T.addressFailed); }
  b.disabled = false;
}
function begin(at, label) { startError(); waiting = null; position = at || SAMPLE_SPOT; sample = !at; found = {}; $("place").textContent = label; $("start").hidden = true; $("results").hidden = false; scrollTo(0, 0); show(); }

function message(text, retry) { $("message-text").textContent = text; $("retry").hidden = !retry; $("message").hidden = false; }
function addCards() { $("list").append(...batch.splice(0, STEP).map(card)); $("more").hidden = !batch.length; }
async function show() {
  const mine = ++turn, {type, minutes, rank} = settings, by = sample ? "" : source();
  for (const b of $("types").children) b.setAttribute("aria-pressed", String(b.value === type)); for (const b of $("minutes").children) b.setAttribute("aria-pressed", String(+b.value === minutes));
  $("rank").value = rank; $("rank").hidden = by === "osm"; $("message").hidden = $("more").hidden = $("note").hidden = true; $("list").replaceChildren(); $("credit").replaceChildren(); batch = [];
  if (!sample && !by) { $("summary").textContent = ""; return message(settings.google ? T.needKey : T.needSource); }
  $("summary").textContent = T.searching; $("list").setAttribute("aria-busy", "true");
  try {
    const result = sample ? samples() : await search(position); if (mine !== turn) return;
    batch = nearby(result.places.filter(p => p.type === type), position, minutes, by === "osm" || rank === "DISTANCE").map(p => ({...p, by}));
    $("summary").textContent = batch.length ? many(batch.length, T.types[type]) : ""; $("credit").replaceChildren(...creditOf(by));
    if (result.full.includes(type)) { $("note").textContent = T.fullGoogle; $("note").hidden = false; } // Nur Google kürzt seine Antworten
    if (!batch.length) message(minutes < MINUTES.at(-1) ? T.nothingShort : T.nothing); addCards();
  } catch (e) { if (mine === turn) { $("summary").textContent = ""; message(e instanceof SearchError ? e.message : T.searchFailed, true); } }
  if (mine === turn) $("list").removeAttribute("aria-busy");
}

/* ---------- Einstellungen ---------- */
let before = "";
function openSettings() {
  before = source() + settings.key; for (const [id, k] of [["osm", "osm"], ["nominatim", "address"], ["google", "google"]]) $(id).checked = settings[k];
  $("key").value = settings.key; $("maps").value = settings.maps; $("key-error").hidden = true; $("google-more").hidden = !settings.google; $("settings").showModal(); $("settings").scrollTop = 0;
}
for (const [id, k] of [["osm", "osm"], ["nominatim", "address"], ["google", "google"]]) $(id).onchange = e => { settings[k] = e.target.checked; save(); $("google-more").hidden = !settings.google; };
function readKey() { const key = $("key").value.trim(), good = !key || KEY.test(key); $("key-error").textContent = good ? "" : T.keyWrong; $("key-error").hidden = good; if (good && key !== settings.key) { settings.key = key; save(); } }
$("key").oninput = () => { if (!$("key-error").hidden || KEY.test($("key").value.trim())) readKey(); }; $("key").onchange = readKey; $("key").onkeydown = e => { if (e.key === "Enter") $("key").blur(); };
$("maps").onchange = e => { settings.maps = e.target.value; save(); };
$("settings").addEventListener("close", () => {
  if (kitKey && kitKey !== (settings.google ? settings.key : "")) return location.reload(); // Googles Baustein behält seinen Schlüssel, bis die Seite neu lädt
  drawPrivacy(); const next = waiting; if (!$("results").hidden) { if (!sample && before !== source() + settings.key) { found = {}; show(); } return; }
  if (next && source() && (!next.address || settings.address)) { waiting = null; next.next(); }
});
/* Auf der Startseite steht immer, was gerade an wen geht */
const drawPrivacy = () => { const on = source(), parts = [on === "osm" ? T.goesOsm : on === "google" ? T.goesGoogle : settings.google ? T.needKey : "", settings.address ? T.goesAddress : ""].filter(Boolean); $("privacy").textContent = parts.length ? parts.join(" ") : T.goesNothing; };

$("types").append(...Object.keys(KINDS).map(value => el("button", {type: "button", value, textContent: T.tabs[value]})));
$("minutes").append(...MINUTES.map(m => el("button", {type: "button", value: m, textContent: T.minutes(m)})));
$("rank").append(new Option(T.byPopularity, "POPULARITY"), new Option(T.byDistance, "DISTANCE")); $("maps").append(new Option(T.appleMaps, "apple"), new Option("Google Maps", "google"));
$("types").onclick = e => { if (e.target.value) { settings.type = e.target.value; save(); show(); } };
$("minutes").onclick = e => { if (e.target.value) { settings.minutes = +e.target.value; save(); show(); } };
$("rank").onchange = e => { settings.rank = e.target.value; save(); show(); };
$("retry").onclick = show; $("more").onclick = () => { const n = $("list").childElementCount; addCards(); $("list").children[n]?.firstElementChild.focus({preventScroll: true}); };
$("locate").onclick = locate; $("demo").onclick = () => begin(null, T.samplePlace);
$("address-form").onsubmit = e => { e.preventDefault(); $("address").blur(); goToAddress(); };
$("back").onclick = () => { turn++; position = null; found = {}; batch = []; $("list").replaceChildren(); $("results").hidden = true; $("start").hidden = false; scrollTo(0, 0); $("locate").focus({preventScroll: true}); };
$("open-settings").onclick = $("need-go").onclick = openSettings;
for (const id of ["settings", "details"]) sheet($(id));
drawPrivacy();
