"use strict";
/* Rückfragen und Einstellungen, in beiden Spielen gleich */
{
  const d = make("dialog"), two = make("div", "two"), yes = make("button"), no = make("button", "second", T.cancel); d.id = "ask"; d.setAttribute("aria-labelledby", "ask-title"); yes.id = "ask-yes"; yes.type = no.type = "button"; no.dataset.close = "";
  const title = make("h2"), note = make("p"); title.id = "ask-title"; note.id = "ask-note"; two.append(no, yes); d.append(title, note, two); d.onclick = e => { if (e.target === d || e.target === no) shut(d); }; document.body.append(d);
}
/* Fragt nach. Bis zum Fragezeichen ist der Text die Überschrift, der Rest steht klein darunter. Ergibt true, wenn der Knopf mit der Aufschrift yes gedrückt wurde. */
function confirmed(text, yes) {
  const d = $("ask"), end = text.indexOf("?") + 1, note = text.slice(end).trim(); $("ask-title").textContent = text.slice(0, end); $("ask-note").textContent = note; $("ask-note").hidden = !note; $("ask-yes").textContent = yes;
  return new Promise(done => { let said = false; $("ask-yes").onclick = () => { said = true; shut(d); }; d.onclose = () => done(said); d.showModal(); });
}
/* Eine Einstellung: Ja und Nein als Schalter, alles andere als Reihe von Knöpfen. change(Wert) läuft beim Umstellen */
function setting(key, {label, values}, name, change) {
  const onOff = typeof values[0][0] === "boolean", set = make(onOff ? "label" : "fieldset", onOff ? "switch" : ""); set.dataset.option = key;
  if (onOff) { const input = make("input"); input.type = "checkbox"; input.name = name; input.setAttribute("role", "switch"); input.onchange = () => change(input.checked); set.append(make("span", "", label), input, make("i")); return set; }
  const row = make("div", "choice"); for (const [value, text] of values) { const box = make("label"), input = make("input"); input.type = "radio"; input.name = name; input.value = String(value); input.onchange = () => change(value); box.append(input, make("span", "", text)); row.append(box); }
  set.append(make("legend", "", label), row); return set;
}
const showSetting = (name, value) => { for (const i of document.querySelectorAll(`[name="${name}"]`)) i.checked = i.type === "checkbox" ? value : i.value === String(value); };
