"use strict";
/* ---------- Einladen ----------
   Der Link öffnet das Spiel im Browser: #Code-Losung, dazu die Sprache, wenn alle dieselbe brauchen. Was hinter dem # steht, bleibt auf den Geräten.
   Wer die Losung mitbringt, ist gleich drin und muss nicht erst zugelassen werden. INVITED: die Einladung, mit der diese Seite geöffnet wurde */
const GUEST = "M9 11.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400zM2.500 19.500c.4-4 3-6 6.500-6s6.100 2 6.500 6M18.500 7.500v6M15.500 10.500h6", INVITED = /^#(\d{4})-([\da-f]{6})/.exec(location.hash) || [];
const inviteLink = () => `${packs.ort || location.origin + location.pathname}#${room.code}-${room.pass}${GAME.lang ? `-${GAME.lang}` : ""}`;
{
  const d = make("dialog"), top = make("div", "top"), title = make("h2", "", T.invite), close = button(T.done), note = make("p"), code = make("div"), guests = make("p"), send = button("", "wide", sendInvite), open = button("", "", openInvite);
  const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  d.id = "invite"; title.id = "invite-title"; note.id = "invite-note"; code.id = "qr"; guests.id = "guests"; send.id = "invite-send"; open.id = "invite-open"; close.dataset.close = "";
  d.setAttribute("aria-labelledby", title.id); code.setAttribute("role", "img"); code.setAttribute("aria-label", T.qrLabel); guests.setAttribute("role", "status");
  send.innerHTML = icon("M12 14.500V3.500M7.500 8L12 3.500 16.500 8M6 12.500v6.500a1.500 1.500 0 0 0 1.500 1.500h9a1.500 1.500 0 0 0 1.500-1.500v-6.500"); send.append(make("span")); open.innerHTML = icon(GUEST); open.append(T.invite); top.append(title, close); d.append(top, note, code, send, guests);
  d.onclose = () => $("code-card").after($("requests")); document.body.append(d); $("code-card").append(open);
}
/* Das Muster in ganzen Bildpunkten, damit die Kamera es gut lesen kann. Die drei Ecken sind abgerundet. */
function drawQr(rows, room) {
  const n = rows.length, eye = (x, y) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.700" fill="none" stroke="currentColor"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".8"/>`, corner = (x, y) => (x < 7 || x > n - 8) && y < 7 || x < 7 && y > n - 8;
  const dots = rows.map((row, y) => row.map((on, x) => on && !corner(x, y) ? `M${x} ${y}h1v1h-1z` : "").join("")).join("");
  return `<svg viewBox="0 0 ${n} ${n}" width="${Math.max(3, Math.floor(room / n)) * n}" aria-hidden="true"><path shape-rendering="crispEdges" d="${dots}"/>${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}</svg>`;
}
function openInvite() {
  const d = $("invite"); $("invite-note").textContent = T.inviteNote; $("qr").innerHTML = drawQr(qr(inviteLink()), Math.min(236, innerWidth - 110, innerHeight * .46)); $("invite-send").lastChild.textContent = navigator.share ? T.sendLink : T.copyLink;
  $("qr").before($("requests")); d.showModal(); d.scrollTop = 0; // Wer anklopft, ist auch hier zu sehen
}
/* Wer schon da ist, steht unter dem QR-Code. */
function showGuests() {
  const names = room.players.filter(p => p.id).map(p => p.name), text = names.length ? T.joined(names) : T.nobodyYet, e = $("guests"); if (e.textContent === text) return;
  e.textContent = text; e.classList.toggle("some", !!names.length); if (names.length && !calm.matches) e.animate([{transform: "scale(.7)"}, {transform: "scale(1.12)", offset: .6}, {transform: "none"}], {duration: 380, easing: "ease-out"});
}
/* Verschickt den Link über das Menü des Handys. Geht das nicht, wird er kopiert, und geht auch das nicht, steht er da. */
async function sendInvite() {
  const url = inviteLink(), text = $("invite-send").lastChild;
  if (navigator.share) try { return await navigator.share({title: T.title, text: T.inviteText, url}); } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); text.textContent = T.linkCopied; setTimeout(() => { text.textContent = T.copyLink; }, 2000); } catch (e) { $("invite-note").textContent = url; }
}
/* Mit einer Einladung geht es gleich zum Beitreten, nach dem Code fragt dann niemand mehr. Wer in dieser Lobby schon war, kann stattdessen weiterspielen. */
function followInvite() { if (!INVITED[1] || recall()?.code === INVITED[1]) return; $("code").value = INVITED[1]; setStep("guest"); $("step-title").textContent = T.invited; $("code-step").className = "invited"; }
/* Wer drin ist, braucht die Einladung nicht mehr. Die Adresse der Seite führt dann wieder zum Start, auch als Lesezeichen. */
function usedInvite() { if (INVITED[1]) history.replaceState(null, "", location.pathname); }
addEventListener("hashchange", () => location.reload()); // Eine neue Einladung in derselben Seite
/* Wer die eigene Seite des Spiels geöffnet hat, etwa über eine Einladung, findet von hier aus die anderen. Im Launcher führt der Griff zu ihnen. */
if (!packs.sprache) $("mode").querySelector(".center").append(button(T.allGames, "link", () => { location.href = new URL("../", location.href).href; }));
