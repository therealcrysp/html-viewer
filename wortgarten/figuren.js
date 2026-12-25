"use strict";
/* Die Figuren im Wettrennen: nur das Aussehen, die Regeln sind für alle gleich. Das Feld ist 120 × 90, der Boden liegt bei 86, alle laufen nach rechts.
   Was sie anhaben, trägt die Farbe des Spielers (--p). Im Code heißt das Futter immer hay. */
const eyeAt = (x, y, r = 4.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a1a14"/><circle cx="${(x + r * .34).toFixed(1)}" cy="${(y - r * .36).toFixed(1)}" r="${(r * .38).toFixed(1)}" fill="#fff"/>`;
/* Ein Bein von der Hüfte (x, y) aus h lang und w dick, mit Huf oder Pfote in der Farbe foot. b: Es schwingt gegengleich. */
const limb = (x, y, h, w, coat, foot, b) => `<g class="leg${b ? " b" : ""}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y}v${h}" stroke="${coat}" stroke-width="${w}" stroke-linecap="round"/>${foot ? `<path d="M${x - w / 2} ${y + h - w * .15}h${w}v${w * .35}q0 ${w * .32}${-w * .32} ${w * .32}h${-w * .36}q${-w * .32} 0${-w * .32}${-w * .32}z" fill="${foot}"/>` : ""}</g>`;
const PETS = {
  pferd: {snack: SNACKS.pferd, body: `<g class="far">${limb(43, 58, 21, 9, "#a5612f", "#4a2c1c", 1)}${limb(72, 58, 21, 9, "#a5612f", "#4a2c1c", 0)}</g>
<g class="body"><g class="tail" style="transform-origin:27px 45px"><path d="M29 42C15 38 8 48 8 66c5-1 8-4 9-8 1 4 0 8-1 11 9-4 13-14 14-24z" fill="#f6dda6"/><path d="M24 46c-6 2-8 8-8 13" fill="none" stroke="#e2bd78" stroke-width="2" stroke-linecap="round"/></g>
<path d="M26 50c0-11 8-15 19-15 9 0 16 2 22 0 8-3 9-12 14-19 5-6 14-7 20-1 5 5 10 13 13 19 3 7-3 13-11 11l-12-3c-3 0-5 2-6 6-2 8-3 14-9 17-8 4-18 0-29 2-12 2-21-4-21-17z" fill="#cd8145"/>
<path d="M27 54c4 9 16 8 27 7 12-1 22 3 28-7 1-3 2-6 3-10 1 9-2 18-9 21-8 4-18 0-29 2-11 1-18-5-20-13z" fill="#b56d36"/>
<path d="M99 15c4 5 9 12 12 19l3 6c1 3-1 6-4 6-1-9-9-20-15-29z" fill="#fff4e2"/><path d="M102 45c-3-5 0-11 6-13 4 5 8 10 3 13-2 1-6 1-9 0z" fill="#f0c49a"/><ellipse cx="110" cy="37.5" rx="1.5" ry="2" fill="#7a4526"/><path d="M102.5 42.5q3 2 6.5 0" fill="none" stroke="#7a4526" stroke-width="1.7" stroke-linecap="round"/>
<path d="M88 13c-1-6 1-9 4-11 4 3 5 7 4 12z" fill="#cd8145"/><path d="M90.5 12c0-4 0-5 1.5-6.5 1.5 2 2 4 1.5 6.5z" fill="#8c4f28"/>
<path d="M95 11c-8-6-16 0-20 9-3 7-5 12-13 16 6 3 13 2 17-2-1 3-2 5-4 7 9-1 13-9 15-17 1-5 4-7 8-7 0-2-1-4-3-6z" fill="#f6dda6"/><path d="M89 14c-6 3-8 9-10 15" fill="none" stroke="#e2bd78" stroke-width="2" stroke-linecap="round"/><ellipse cx="91" cy="33" rx="4.6" ry="3" fill="#ff8f7a" opacity=".45"/>${eyeAt(95.5, 24.5)}
<path d="M40 34c8 0 17 1 25 0 2 9 2 17 0 25-8 2-17 2-25 0-2-8-2-16 0-25z" fill="var(--p)"/><path d="M39.2 53.5c8 2 17 2 26.6 0L65 59c-8 2-17 2-25 0z" fill="#fff"/><path d="M52.5 37.5l2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.7-4.9 2.7 1-5.5-4-3.8 5.5-.7z" fill="#fff"/></g>
${limb(35, 58, 23, 9.5, "#cd8145", "#5c3826", 0)}${limb(78, 58, 23, 9.5, "#cd8145", "#5c3826", 1)}`},
  igel: {snack: SNACKS.igel, body: `<g class="far">${limb(38, 70, 11, 9, "#c08c5e", "", 0)}${limb(76, 70, 11, 9, "#c08c5e", "", 1)}</g>
<g class="body"><path d="M12 68l-8-3 8-4-8-6 10-2-6-8 10 1-3-10 9 5 0-11 8 8 3-11 6 9 7-10 4 10 8-8 2 11 9-6-1 11 9-3-3 10 7 1-4 9c0 16-10 20-32 20S14 82 12 68z" fill="#6b432d"/>
<path d="M19 68l-6-3 7-3-5-6 8 0-3-8 8 3 0-9 7 6 3-9 6 8 5-9 4 9 7-6 1 9 8-4-1 9 7 0-2 9c0 14-9 17-26 17S21 79 19 68z" fill="#94633d"/>
<path d="M29 55l-4-6M40 50l-2-8M52 50l1-8M34 66l-7-4M45 62l-4-7M57 60l0-7" stroke="#dcab7a" stroke-width="2.8" stroke-linecap="round"/>
<path d="M69 44c11-3 20 2 25 10 4 5 9 6 12 10 4 5 1 11-5 12-10 3-22 4-34 3-9 0-13-8-12-18 1-8 6-15 14-17z" fill="#fde6c6"/><path d="M57 70c9 7 32 5 50-1-1 4-3 6-7 7-10 3-22 4-33 3-5 0-8-4-10-9z" fill="#eecfa6"/>
<path d="M63 47c5-5 14-6 20-3-3 1-5 3-5 6-3-2-6-1-7 2-3-2-6 0-7 3-2-2-2-5-1-8z" fill="#94633d"/><circle cx="68.5" cy="55" r="6.2" fill="#fde6c6"/><circle cx="69" cy="55.5" r="3.5" fill="#f2a48d"/>
<ellipse cx="83" cy="69" rx="5.2" ry="3.4" fill="#ff9079" opacity=".6"/>${eyeAt(88, 60, 4.6)}<circle cx="107" cy="65.5" r="5.2" fill="#2a1a14"/><circle cx="108.7" cy="63.6" r="1.7" fill="#fff"/><path d="M94 71.5q4.5 3 8-.5" fill="none" stroke="#8a5a3c" stroke-width="1.9" stroke-linecap="round"/>
<g class="flap" style="transform-origin:54px 58px"><path d="M56 53C47 45 38 49 28 43c2 7 2 11-3 17 11 2 22 5 31 4z" fill="var(--p)"/><path d="M29.5 47C39 52 48 49 56 55l0 3c-9-5-18-3-26-7z" fill="#fff" opacity=".45"/></g><path d="M55 47c4-2 7-2 9-1-1 11 0 21 3 32-4 1-8 1-12 0-3-11-3-21 0-31z" fill="var(--p)"/><path d="M58.5 46.5l3-.5c-1 11 0 21 2.5 32l-3 .3c-3-11-3.5-21-2.5-31.8z" fill="#fff" opacity=".45"/></g>
${limb(32, 72, 11, 9.5, "#e6bd90", "", 1)}${limb(68, 72, 11, 9.5, "#fde6c6", "", 0)}`},
  hund: {snack: SNACKS.hund, body: `<g class="far">${limb(40, 58, 21, 9, "#dcc7ac", "", 1)}${limb(72, 58, 21, 9, "#dcc7ac", "", 0)}</g>
<g class="body"><g class="tail" style="transform-origin:28px 42px"><path d="M29 46C17 42 13 31 17 18c1-3 6-3 6 1-1 9 2 14 11 18z" fill="#fff6e8"/><path d="M17 18c1-3 6-3 6 1 0 3 0 5 1 7l-8 1c0-3 0-6 1-9z" fill="#b8692f"/></g>
<path d="M25 50c0-10 8-14 18-14h24c7 0 9-6 11-13 3-12 11-19 22-18 9 1 13 7 14 13l3 3c4 3 3 10-3 12-6 2-13 2-17 2-3 10-5 20-12 25-8 5-18 1-29 3-18 2-31-2-31-13z" fill="#fff6e8"/>
<path d="M26 54c5 7 16 6 28 5 13-1 25 2 34-9-1 5-4 8-7 10-8 5-18 1-29 3-14 2-23-1-26-9z" fill="#e9d6bb"/>
<path d="M33 37c8-2 19-1 25 0 1 10-4 16-12 16-9 0-14-7-13-16z" fill="#d98e4a"/><path d="M98 5c8 1 13 6 14 13-4 3-9 4-13 2-4-3-5-10-1-15z" fill="#d98e4a"/>
<g class="ear" style="transform-origin:90px 10px"><path d="M92 6c-9 0-15 8-17 20-1 8 2 13 7 12 7-1 9-9 11-17 2-6 3-11-1-15z" fill="#a85f2c"/><path d="M89 10c-6 3-9 9-10 17" fill="none" stroke="#c57d42" stroke-width="2.4" stroke-linecap="round"/></g>
${eyeAt(102, 18.5, 4.6)}<path d="M112 16c4-2 8 0 8 3s-3 5-6 4c-3 0-4-5-2-7z" fill="#2a1a14"/><circle cx="116.5" cy="18" r="1.3" fill="#fff"/><path d="M103 31c2 7 9 7 9 0z" fill="#ff7f8e"/><path d="M115 24c0 5-5 8-13 7" fill="none" stroke="#7a4526" stroke-width="1.9" stroke-linecap="round"/><ellipse cx="96" cy="28" rx="4.4" ry="2.9" fill="#ff9079" opacity=".5"/>
<path d="M71 36c7 6 15 9 24 8-1 5-3 9-5 12-3 5-8 9-13 13-3-10-8-19-14-27 3-1 6-3 8-6z" fill="var(--p)"/><path d="M71 36c7 6 15 9 24 8l-1.3 4.5c-9 1-18-2-25.7-9z" fill="#fff" opacity=".45"/><circle cx="82" cy="52" r="2.1" fill="#fff"/><circle cx="88" cy="50" r="1.7" fill="#fff"/><circle cx="79.5" cy="59" r="1.7" fill="#fff"/><circle cx="74.5" cy="50" r="1.6" fill="#fff"/></g>
${limb(34, 58, 23, 9.5, "#fff6e8", "", 0)}${limb(79, 60, 21, 9.5, "#fff6e8", "", 1)}`},
  maus: {snack: SNACKS.maus, body: `<g class="far">${limb(38, 70, 11, 8.5, "#dd8f9e", "", 1)}${limb(74, 70, 11, 8.5, "#dd8f9e", "", 0)}</g>
<g class="body"><path class="tail" style="transform-origin:18px 64px" d="M20 67C5 69 1 55 9 46c5-6 4-14-3-17" fill="none" stroke="#f2a3b1" stroke-width="4.4" stroke-linecap="round"/>
<path d="M12 60c0-18 15-27 34-27 10 0 19 3 27 7 12 6 23 13 31 21 6 6 2 14-6 15-20 4-54 5-71 3-10-1-15-9-15-19z" fill="#aab4c8"/><path d="M14 67c11 8 60 6 92-2-1 6-4 10-9 11-20 4-53 5-70 3-7-1-11-5-13-12z" fill="#f3f0ee"/>
<path d="M34 34.5c8-2 16-2 23 0 7 14 8 29 4 45-9 .6-18 .6-27 0 5-15 5-31 0-45z" fill="var(--p)"/><path d="M41.5 33.3l6-.3c5 15 5.5 31 2 47l-6.5 0c4-16 4-32-1.5-46.7zM53.5 33.6l3.5 1c7 14 8 29 4 45l-4.5.2c4-16 3-32-3-46.2z" fill="#fff" opacity=".6"/>
<circle cx="86" cy="29" r="14" fill="#8e99b0"/><circle cx="87" cy="30" r="9" fill="#dd8f9e"/><g class="ear" style="transform-origin:72px 44px"><circle cx="69" cy="27.5" r="17.5" fill="#aab4c8"/><circle cx="70" cy="28.5" r="11.8" fill="#ffc2cc"/><path d="M61 24q2-6 8-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></g>
<ellipse cx="82" cy="64" rx="5.6" ry="3.7" fill="#ff8fa6" opacity=".55"/>${eyeAt(87, 53, 5)}<circle cx="107" cy="65" r="5" fill="#f2788d"/><circle cx="108.5" cy="63.2" r="1.6" fill="#fff"/><path d="M93 71q5 3 9-.5" fill="none" stroke="#6b7389" stroke-width="1.9" stroke-linecap="round"/></g>
${limb(30, 72, 11, 9, "#f7b3bf", "", 0)}${limb(68, 72, 11, 9, "#f7b3bf", "", 1)}`},
  hase: {snack: SNACKS.hase, body: `<g class="far">${limb(46, 66, 15, 9, "#cbb08f", "", 1)}${limb(76, 62, 19, 8.5, "#cbb08f", "", 0)}</g>
<g class="body"><circle cx="17" cy="49" r="9.5" fill="#fff"/><path d="M12 45q3-4 7-3" fill="none" stroke="#e9e2d8" stroke-width="2" stroke-linecap="round"/><g class="ear b" style="transform-origin:86px 16px"><path d="M86 22C76 16 62 12 50 15c-3 1-3 4 0 6 9 6 22 9 35 9z" fill="#cbb08f"/></g>
<path d="M17 56c0-14 11-22 25-22 11 0 17 3 26 4 6 0 8-5 10-12 3-9 10-14 19-13 11 1 18 10 18 19 0 9-8 14-20 13-3 0-5 1-6 5-3 10-7 17-18 19-9 2-20 1-32 2-14 1-22-4-22-15z" fill="#ead5b6"/>
<path d="M54 68c14-2 27-2 35-18l2-1c-3 11-8 18-19 20-5 1-12 1-18 1z" fill="#d6bc97"/><path d="M96 45c-6-2-8-7-6-11 8 3 17 2 25-3 1 9-7 15-19 14z" fill="#fff6e8"/>
<g class="ear" style="transform-origin:90px 14px"><path d="M91 16C83 6 68-2 55 0c-4 1-4 5-1 8 8 8 22 14 36 17z" fill="#ead5b6"/><path d="M85 16C78 9 68 4 59 5c4 6 14 11 26 14z" fill="#ffbfb4"/></g>
${eyeAt(100, 23.5, 4.8)}<ellipse cx="92.5" cy="33" rx="5" ry="3.3" fill="#ff9079" opacity=".5"/><path d="M111.5 25.5c3-2 6 0 5 3-1 2-4 2.5-5.5.5-1-1-.7-2.5.5-3.5z" fill="#e8788a"/><path d="M113 30.5c0 4-3.5 6-8 5" fill="none" stroke="#8a6a4c" stroke-width="1.9" stroke-linecap="round"/>
<path d="M66 36c7 7 16 10 26 9 0 7-3 13-7 18-7 2-14 0-19-5-1-8-3-14-7-20 3 0 5-1 7-2z" fill="var(--p)"/><path d="M66 36c7 7 16 10 26 9l-.6 4.6c-11 1-21-3-28.8-12z" fill="#fff" opacity=".45"/><circle cx="82" cy="54" r="1.9" fill="#fff"/><circle cx="80" cy="60" r="1.9" fill="#fff"/></g>
<g class="leg" style="transform-origin:36px 60px"><path d="M21 60c-1-10 7-16 17-15s15 9 13 17c-1 5-5 8-5 12 0 3 3 3 7 4 4 0 4 6 0 6H35c-6 0-9-3-8-9-3-4-6-9-6-15z" fill="#f2e0c5"/><path d="M27 58c0-6 5-10 11-9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/></g>${limb(82, 60, 21, 9, "#ead5b6", "", 1)}`},
  katze: {snack: SNACKS.katze, body: `<g class="far">${limb(42, 60, 20, 8.5, "#d97b2a", "#f3dfc4", 1)}${limb(74, 60, 20, 8.5, "#d97b2a", "#f3dfc4", 0)}</g>
<g class="body"><g class="tail" style="transform-origin:28px 48px"><path d="M30 49C14 51 6 41 8 28c1-6 4-10 8-11" fill="none" stroke="#f59a3f" stroke-width="7.5" stroke-linecap="round"/><path d="M8.3 26c.7-5 3.7-8 7.7-9" fill="none" stroke="#fff1dc" stroke-width="7.5" stroke-linecap="round"/><path d="M6 36l7-1M11 44l5-5" stroke="#d26f1f" stroke-width="3" stroke-linecap="round"/></g>
<path d="M24 52c0-11 8-15 20-15 9 0 15 2 24 1 7-1 8-7 11-13 4-9 12-13 21-12 11 1 17 9 17 18 0 10-9 14-20 13-3 0-5 2-6 6-2 8-5 14-11 16-8 3-18 0-28 1-18 3-28-3-28-15z" fill="#f59a3f"/><path d="M25 56c6 8 18 6 30 5 14-1 26 2 33-8-2 6-4 11-9 13-8 3-18 0-28 1-15 2-24-2-26-11z" fill="#fff1dc"/>
<path d="M36 37.5l3 10M46 36.7l2 11M56 37.5l1 9" stroke="#d26f1f" stroke-width="4.2" stroke-linecap="round"/><path d="M80 24L79 5c0-3 3-4 5-2l12 11z" fill="#f59a3f"/><path d="M83 17l-1-9 8 7z" fill="#ffb7a8"/><path d="M99 13l9-10c2-2 5-1 5 2l-1 15z" fill="#f59a3f"/><path d="M103 13l6-6-1 9z" fill="#ffb7a8"/><path d="M91 14l1 6M97 13l0 6M103 14l-1 5" stroke="#d26f1f" stroke-width="2.8" stroke-linecap="round"/>
<path d="M97 44c-4-2-5-8 0-10 3-1 6 0 8 1 3-2 8-2 11 1-1 6-9 9-19 8z" fill="#fff6e8"/>${eyeAt(94.5, 27.5, 4.6)}${eyeAt(110, 27.5, 4.2)}<path d="M103 33.5h6l-3 3.6z" fill="#e8788a"/><path d="M106 37c0 3.5-5 4-6 1.5M106 37c0 3.5 4 3.5 5 1.5" fill="none" stroke="#7a4526" stroke-width="1.7" stroke-linecap="round"/><path d="M90 35l-10-1M90 38.5l-9 3" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
<path d="M69 36.5c7 7 15 10 24 9-1 6-4 11-8 15-8 0-15-4-20-10-1-4-2-8-4-12 3 0 6-1 8-2z" fill="var(--p)"/><path d="M69 36.5c7 7 15 10 24 9l-1.2 4.5c-10 1-19-3-26.8-12z" fill="#fff" opacity=".45"/><circle cx="85" cy="52" r="5" fill="#ffd23c" stroke="#c98a12" stroke-width="1.5"/><path d="M80.5 51.5h9M85 53v2.8" stroke="#8a5a0c" stroke-width="1.5" stroke-linecap="round"/></g>
${limb(34, 60, 22, 9, "#f59a3f", "#fff1dc", 0)}${limb(80, 60, 22, 9, "#f59a3f", "#fff1dc", 1)}`}
};
const PET = "wortrennen-figur", petOf = p => p?.id === me ? pet : cleanPet(p?.pet);
let pet = "pferd"; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
function horse(id, kind = pet) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 120 90"); s.setAttribute("class", `horse p${id}`); s.setAttribute("aria-hidden", "true");
  s.innerHTML = PETS[kind].body; return s;
}
