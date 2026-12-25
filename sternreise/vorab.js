"use strict";
/* Welten: nur das Aussehen, jeder wählt für sich. Muss vor dem ersten Zeichnen stehen. */
const LOOKS = T.worldNames;
{ let look = ""; try { look = localStorage.getItem("steinrennen-darstellung"); } catch (e) {} document.documentElement.dataset.look = Object.hasOwn(LOOKS, look) ? look : "galaxie"; }
