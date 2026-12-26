"use strict";
/* ---------- Klang ----------
   Alle Töne entstehen im Gerät. „ambient“ lässt laufende Musik weiterspielen und bleibt still, wenn das iPhone stumm geschaltet ist. Welche Töne es gibt, steht in toene.js des Spiels. */
const SOUNDS = `${GAME.id}-toene`; let ear = null, out = null, hiss = null, loud = true; try { loud = localStorage.getItem(SOUNDS) !== "aus"; } catch (e) {}
function listen() {
  if (!loud) return; const Ear = window.AudioContext || window.webkitAudioContext; if (!Ear) return;
  try { if (!ear) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ear = new Ear(); voices = 0; out = ear.createGain(); out.gain.value = .5; const soft = ear.createDynamicsCompressor(); out.connect(soft); soft.connect(ear.destination); hiss = ear.createBuffer(1, ear.sampleRate, ear.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ear.state !== "running" && !document.hidden) ear.resume().catch(() => {}); } catch (e) { ear = null; }
}
for (const type of ["pointerdown", "pointerup", "keydown"]) addEventListener(type, listen, true);
document.addEventListener("visibilitychange", () => { if (ear) (document.hidden ? ear.suspend() : ear.resume()).catch(() => {}); });
let voices = 0; const CHOIR = 44; // So viele Stimmen klingen höchstens gleichzeitig, mehr wäre nur Lärm und kostet Rechenzeit
const hears = () => loud && ear?.state === "running" && voices < CHOIR, sings = e => { voices++; e.onended = () => voices--; };
/* Ein Ton, der auf Wunsch nach to gleitet */
function tone(freq, {at = 0, long = .22, volume = .2, type = "sine", to = freq} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, o = ear.createOscillator(), g = ear.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(g); g.connect(out); sings(o); o.start(t); o.stop(t + long + .02);
}
/* Rauschen, dessen Klangfarbe von from nach to wandert */
function rush(from, to, {at = 0, long = .3, volume = .25, type = "bandpass"} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, n = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain(); n.buffer = hiss; f.type = type; f.Q.value = 1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * .5); sings(n); n.stop(t + long + .02);
}
