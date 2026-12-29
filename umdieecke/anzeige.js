"use strict";
/* ---------- Anzeige ----------
   Namen, Texte und Adressen der Lokale kommen von fremden Servern und gelangen nur als Text in die Seite. */
fillTexts(); for (const e of document.querySelectorAll('[placeholder*="{{"]')) e.placeholder = e.placeholder.replace(/\{\{(\w+)\}\}/g, (_, k) => T[k]);
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
/* Eigene Zeichnungen, nie fremder Text */
const SIGNS = {
  restaurant: '<path d="M8 3v7M5 3v4.500a3 3 0 0 0 6 0V3M8 10.500V21M17 21v-7M17 14c-2.500 0-3-2-3-5 0-3.500 1.200-6 3-6z"/>',
  cafe: '<path d="M4.500 9h12v6a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4zM16.500 10.500h1.500a2.500 2.500 0 0 1 0 5h-1.500M8 3.500v2.500M12.500 3.500v2.500"/>',
  snack: '<path d="M4 11c0-4 3.500-6 8-6s8 2 8 6zM4 14.500h16M5 18h14a0 0 0 0 1 0 0 2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/>',
  walk: '<circle cx="13" cy="4.500" r="1.700"/><path d="M12.500 8.500L11 14l3.500 2.500 1 4.500M11 14l-3 6.500M12.500 8.500L9 10.500 8 13.500M12.500 8.500l2.500 3 3 .8"/>',
  star: '<path class="full" d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/>',
  pin: '<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  phone: '<path d="M7 3.500l2.500 4.500-2 2a12 12 0 0 0 6.500 6.500l2-2 4.500 2.500c0 2.500-1.500 4-3.500 4C10 21 3 14 3 7c0-2 1.500-3.500 4-3.500z"/>', web: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.800v.1"/>',
};
function sign(name) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = SIGNS[name]; return s; }
let toastTimer; function toast(text) { clearTimeout(toastTimer); (document.querySelector("dialog[open]") || document.body).append($("toast")); $("toast").textContent = text; $("toast").hidden = false; toastTimer = setTimeout(() => { $("toast").hidden = true; }, 5000); }

const walkText = m => T.walk(num(Math.max(1, Math.round(m / PACE))), m < 1000 ? T.meters(num(Math.round(m / 10) * 10)) : T.kilometers((m / 1000).toLocaleString(LOCALE, {maximumFractionDigits: 1})));
const kindText = p => (Array.isArray(p.kind) ? p.kind.map(k => T.cuisines[k]).filter(Boolean).slice(0, 3).join(", ") : p.kind) || T.types[p.type][0];
const isOpen = p => p.hours ? openNow(p.hours, new Date()) : p.open ?? null;
function stateOf(p) { const open = isOpen(p); return open === null ? [] : [el("span", {className: open ? "open" : "shut", textContent: open ? T.openNow : T.closedNow})]; }
function ratingOf(p) { return p.stars ? [el("span", {className: "stars"}, sign("star"), `${p.stars.toLocaleString(LOCALE, {minimumFractionDigits: 1, maximumFractionDigits: 1})}${p.count ? ` (${num(p.count)})` : ""}`)] : []; }
const dots = (...parts) => parts.flat().flatMap((p, i) => i ? [" · ", p] : [p]);
/* Öffnungszeiten aus OpenStreetMap: eine Zeile je Regel, die Tage in der gewählten Sprache */
const hoursOf = p => p.week.length ? p.week : p.hours.split(";").map(r => r.trim()).filter(Boolean).map(r => r.replace(/^24\/7$/, T.always).replace(/\b(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH|off|closed)\b/g, d => T.days[d]).replace(/,(?=\S)/g, ", "));

function card(p) {
  const pic = el("span", {className: `pic ${p.type}`}, sign(p.type)), facts = dots(ratingOf(p), p.price ? "€".repeat(p.price) : [], kindText(p));
  const b = el("button", {type: "button", className: "card"}, pic, el("span", {className: "text"}, el("b", {textContent: p.name}), el("span", {className: "facts"}, ...facts), el("span", {className: "walk"}, sign("walk"), ...dots(walkText(p.meters), stateOf(p)))));
  b.onclick = () => openDetails(p); return b;
}

/* ---------- Einzelheiten ---------- */
function routeUrl(p) {
  const to = `${p.lat},${p.lng}`; return settings.maps === "apple" ? `https://maps.apple.com/?${new URLSearchParams({daddr: to, dirflg: "w"})}` : `https://www.google.com/maps/dir/?${new URLSearchParams({api: 1, destination: to, travelmode: "walking"})}`;
}
const row = (icon, ...content) => el("div", {className: "row"}, sign(icon), el("div", {}, ...content));
const link = (href, text, className = "") => el("a", {href, textContent: text, className, target: "_blank", rel: "noopener noreferrer"});
let shown = null; // Dieses Lokal ist gerade offen
function openDetails(p) {
  shown = p; const hours = hoursOf(p), rows = [row("walk", walkText(p.meters))];
  if (hours.length) rows.push(row("clock", ...stateOf(p).map(s => el("p", {}, s)), ...hours.map(l => el("p", {textContent: l}))));
  if (p.address) rows.push(row("pin", p.address)); if (p.phone) rows.push(row("phone", el("a", {href: `tel:${p.phone.replace(/[^\d+]/g, "")}`, textContent: p.phone}))); if (p.website) rows.push(row("web", link(p.website, new URL(p.website).hostname.replace(/^www\./, ""))));
  $("details-title").textContent = p.name;
  $("details-body").replaceChildren(el("p", {className: "lead"}, ...dots(ratingOf(p), p.price ? "€".repeat(p.price) : [], kindText(p))), ...p.about ? [el("p", {textContent: p.about})] : [], el("div", {className: "group"}, ...rows),
    ...p.extras.length ? [el("div", {className: "tags"}, ...p.extras.map(k => el("span", {textContent: T.extras[k]})))] : [], ...p.by === "google" ? [moreButton(p)] : [], el("p", {className: "small"}, ...creditOf(p.by)));
  $("details-foot").replaceChildren(p.by ? link(routeUrl(p), T.startRoute, "button wide") : el("button", {type: "button", className: "wide", textContent: T.startRoute, onclick: () => toast(T.sampleRoute)}));
  $("details").showModal(); $("details").scrollTop = 0;
}
function moreButton(p) {
  const box = el("div", {id: "extra"}), b = el("button", {type: "button", className: "second wide", textContent: T.loadMore}); box.append(b, el("p", {className: "small", textContent: T.loadMoreNote}));
  b.onclick = async () => {
    b.disabled = true; b.textContent = T.loading;
    try { p.more ||= await loadMore(p.id); if (shown === p) box.replaceChildren(...moreOf(p.more)); } catch (e) { toast(e instanceof SearchError ? e.message : T.searchFailed); b.disabled = false; b.textContent = T.loadMore; }
  };
  if (p.more) box.replaceChildren(...moreOf(p.more)); return box;
}
function moreOf({about, photos, reviews}) {
  const pics = photos.map(f => { const i = el("img", {alt: "", crossOrigin: "anonymous", referrerPolicy: "no-referrer", loading: "lazy"}), box = el("figure", {}, i, ...f.by ? [el("figcaption", {textContent: T.photoBy(f.by)})] : []); i.onerror = () => box.remove(); i.src = f.url; return box; });
  const list = [...about ? [el("p", {textContent: about})] : [], ...pics.length ? [el("div", {className: "photos"}, ...pics)] : [], ...reviews.map(r => el("article", {}, el("p", {className: "facts"}, el("b", {textContent: r.by}), ...r.when ? [` · ${r.when}`] : []), el("p", {className: "facts"}, ...ratingOf(r)), el("p", {textContent: r.text})))];
  return list.length ? list : [el("p", {className: "small", textContent: T.nothingMore})];
}
const creditOf = by => by === "osm" ? [`${T.osmData} © `, link("https://www.openstreetmap.org/copyright", T.osmPeople)] : by === "google" ? ["Google Maps"] : [T.sampleNote];

/* ---------- Beispiel ----------
   Erfundene Lokale, ihre Namen stehen in den Sprachpaketen. Sie brauchen keinen Dienst. */
const SAMPLES = [["restaurant", 4, 4.6, 312, 2, "11:30-22:30"], ["restaurant", 9, 4.3, 188, 2, "17:00-23:00"], ["restaurant", 14, 4.8, 540, 3, "12:00-22:00"], ["cafe", 3, 4.7, 226, 1, "08:00-18:00"], ["cafe", 12, 4.5, 97, 2, "10:00-19:00"], ["snack", 5, 4.4, 410, 1, "11:00-23:00"], ["snack", 8, 4.2, 275, 2, "11:30-22:00"]];
const SAMPLE_SPOT = {lat: 0, lng: 0};
const samples = ({type, rank}) => ({by: "", full: false, places: SAMPLES.map(([type, minutes, stars, count, price, hours], i) => ({...T.samples[i], id: `sample-${i}`, type, lat: minutes * PACE / DETOUR / 111195, lng: 0, stars, count, price, hours, address: "", phone: "", website: "", week: [], extras: []}))
  .filter(p => p.type === type).sort((a, b) => rank === "DISTANCE" ? 0 : b.count - a.count)});
