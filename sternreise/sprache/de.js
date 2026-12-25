"use strict";
/* Deutsch: Texte von Sternreise. Dieselben Schlüssel stehen in ru.js. */
Object.assign(T, {
  title: "Sternreise", logo: ["Stern", "Reise"],
  /* Seite */
  solo: "Solo", race: "Wettrennen", raceNote: "Für 2 bis 6 Personen im selben WLAN.", worlds: "Welten", worldsSounds: "Welten und Töne", worldSounds: "Welt und Töne", guest: "Mitspieler", youGuest: "Du fliegst mit", stalls: "Am Start",
  timeLeft: "Restzeit", pickWorld: "Welt wählen", movesLabel: "Züge", longestRow: "Längste Reihe", record: "Rekord", bestMove: "Bester Zug", chain: "Kette", shopUse: "Einsetzen: Tippe das Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll.",
  worldNames: {galaxie: "Galaxie", lagune: "Lagune", vulkan: "Vulkan", bonbon: "Bonbon", mono: "Monochrom"}, pets: {ufo: "Ufo", krake: "Krake", robo: "Robo", shuttle: "Shuttle"},
  /* Regeln */
  swap: "Steine tauschen", swapText: "Wisch über einen Stein oder tippe zwei Nachbarn nacheinander an. Der Tausch gilt, wenn dabei drei gleiche in einer Linie oder vier im Quadrat liegen. Geht nichts mehr, wird von selbst gemischt.",
  rulePath: "Auf dem Weg fliegst du Level für Level nach oben. Jedes Level hat ein eigenes Feld, eigene Aufgaben und einen Tank. Schaffst du es, steigst du eine Stufe auf. Sonst versuchst du es einfach noch einmal.",
  ruleFuel: '<b>Treibstoff:</b> Jeder Zug verbraucht 1. Räumst du einen Stein mit Energie ab, bekommst du <b data-rule="REFILL"></b> zurück. So bleibst du länger im Spiel.',
  ruleCode: "<b>Farbfolge:</b> Räume Gruppen in der gezeigten Reihenfolge der Farben. Andere Gruppen dazwischen schaden nicht.",
  ruleHard: "<b>Schwere Level:</b> Jedes fünfte ist schwer, jedes zehnte sehr schwer. Danach wird es erst einmal wieder leichter, aber jede Welle liegt höher als die vorige. Du erkennst sie an den Ringen um den Planeten.",
  ruleFree: "<b>Freies Spiel:</b> Hier brauchst du keinen Treibstoff, und es kracht ständig. Neue Steine fallen in Schwärmen einer Farbe, und platzt etwas neben einem Extra, zündet es mit. Was von selbst verschwindet, zählt dafür nur halb. Erreiche dein Punkteziel mit möglichst wenigen Zügen.",
  ruleFinale: "<b>Finale:</b> Ist ein Level geschafft, wird jeder übrige Treibstoff zu einem zufälligen Extra irgendwo im Feld. Starke sind selten. Dann zünden alle. Auch sonst zünden am Schluss alle Extras, die noch liegen. Das zählt mit und kann ein Level retten.",
  ruleShop: "Tippe ein Extra unter dem Feld an und dann einen Stein: Dort kommt es hin. Der Stein verschwindet ohne Punkte, einen Zug kostet das nicht. Die Rakete dreht sich beim zweiten Antippen. Für den Rekord im freien Spiel zählen nur Spiele ohne gekaufte Extras, im Wettrennen gibt es sie nicht.",
  obstacles: "Hindernisse",
  ruleRace: 'Alle starten mit demselben Feld. <span data-room="yes">Wer zuerst <b id="rule-goal"></b> hat, gewinnt. Schluss ist, wenn drei im Ziel sind, spätestens nach <b id="rule-minutes"></b>.</span><span data-room="no">Wer zuerst im Ziel ist, gewinnt. Schluss ist, wenn drei im Ziel sind oder die Zeit um ist.</span> Wer mehrere vor sich hat, bekommt je Zug bis zu 5 Punkte Aufholhilfe.',
  rulePoints: 'Jeder Stein zählt 1 Punkt. Bei vier auf einmal zählt jeder doppelt, ab fünf dreifach. Ein Stein mit Energie bringt <b data-rule="HAY"></b> Punkte extra.',
  ruleChain: '<b>Kette:</b> Passt nach dem Nachrutschen wieder etwas zusammen, zählt die zweite Runde doppelt, die dritte dreifach, höchstens <b data-rule="MAX_FACTOR"></b>-fach. Im freien Spiel gilt das nicht.',
  ruleLongest: "<b>Längste Reihe:</b> die meisten gleichen Steine, die auf einmal zusammen verschwunden sind.",
  formsExtras: "Formen und Extras", ruleForms: "Jede Form hinterlässt ein eigenes Extra. Tippe es an oder tausche es mit einem Nachbarn.", stronger: "Zusammen stärker", mixTwo: "Tausche zwei Extras miteinander:",
  mixRainbow: "<b>Regenbogen</b> macht aus einer ganzen Farbe das andere Extra. Zwei Regenbogen räumen alles ab.", mixComet: "<b>Komet</b> bringt das andere Extra gleich an zwei Ziele. Zwei Kometen fliegen zu dritt los.", mixRest: "<b>Rakete, Bombe, Laser und Nova</b> treffen gemeinsam einen viel größeren Bereich.",
  serverNote: "Der öffentliche Server 0.peerjs.com vermittelt beim Beitreten. Er sieht den Lobby-Code und technische Daten wie die IP-Adresse. Namen, Züge und Punkte gehen direkt von Gerät zu Gerät.",
  licenceNote: "Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0), creativecommons.org/licenses/by-nc-sa/4.0/deed.de. Ohne Garantie.",
  hurdles: {
    "2": ["Block", "Hält fallende Steine auf. Jede Gruppe direkt daneben nimmt ihm eine Lage, ein Extra zertrümmert ihn sofort."],
    s: ["Schleim", "Räume direkt daneben etwas ab. Triffst du ihn in einem Zug nicht, verschluckt er einen weiteren Stein."],
    "&": ["Kapsel", "Bring sie ganz nach unten: Räume unter ihr ab oder tausche sie."]
  },
  shapes: {
    "%": ["Quadrat", "räumt seine Nachbarn und fliegt dann irgendwohin, wo er noch einmal einschlägt."], "|": ["Vierer", "räumt eine ganze Reihe oder Spalte, quer zur Linie."], "*": ["L", "trifft alles im Umkreis von zwei Steinen."], x: ["T", "trifft beide Diagonalen bis zum Rand."],
    "@": ["Fünfer", "räumt die Farbe des Steins, mit dem du ihn tauschst."], "$": ["Plus", "trifft in alle acht Richtungen. Auch L und T ab sechs Steinen werden zur Nova."]
  },
  /* Feld und Aufgaben */
  tips: "Hilfe durch wackelnde Steine", fieldLabel: n => `Spielfeld mit ${n} mal ${n} Steinen`, hint: goal => `${goal ? `Sammle ${T.pts(goal)}. ` : ""}Tausche zwei Nachbarn, bis drei gleiche in einer Linie oder vier im Quadrat liegen.`,
  names: {"-": "Rakete", "|": "Rakete", "*": "Bombe", "@": "Regenbogen", "%": "Komet", x: "Laser", "$": "Nova", "+": "Raketenkreuz", "#": "Raketenbombe", O: "Riesenbombe", X: "Superlaser", N: "Supernova", "!": "Alles weg"},
  forms: {"%": ["Komet", "Kometen"], "-": ["Rakete", "Raketen"], "*": ["Bombe", "Bomben"], x: ["Laser", "Laser"], "@": ["Regenbogen", "Regenbogen"], "$": ["Nova", "Novas"]},
  piles: {a: "Herzen", b: "Rauten", c: "Achtecke", d: "Sterne", e: "Dreiecke", f: "Planeten", g: "Tropfen"},
  /* Mehrere Aufgaben als ein Satz. Ein Verb gilt für alle Farben, die hintereinander stehen. */
  tasks: goals => goals.map((g, i) => ({
    color: () => `${g.need} ${T.piles[g.what]}${goals[i + 1]?.type === "color" ? "" : " sammeln"}`, score: () => `${T.pts(g.need)} holen`, block: () => `${many(g.need, ["Block", "Blöcke"])} zertrümmern`, code: () => `${many(g.need, ["Gruppe", "Gruppen"])} in der gezeigten Farbfolge räumen`,
    energy: () => `${g.need} Energie sammeln`, form: () => `${many(g.need, T.forms[FORM_KIND[g.what]])} bauen`, pod: () => `${many(g.need, ["Kapsel", "Kapseln"])} nach unten bringen`, slime: () => "allen Schleim entfernen"
  })[g.type]()).join(", ").replace(/, ([^,]*)$/, " und $1"),
  fuel: "Treibstoff", fuelUnit: " Treibstoff", fuelN: n => `${num(n)} Treibstoff`, moves: n => many(n, ["Zug", "Züge"]), longestLabel: n => n ? `Längste Reihe: ${n} Steine` : "Längste Reihe: noch keine", noMove: "Kein Zug mehr", mixing: "Die Steine werden gemischt", onceMore: "Nochmal",
  /* Shop und Extras */
  goods: {"|": "Räumt eine Spalte, gedreht eine Reihe.", "%": "Räumt seine Nachbarn, fliegt los und schlägt noch einmal ein.", x: "Trifft beide Diagonalen bis zum Rand.", "*": "Trifft alles im Umkreis von zwei Steinen.", "$": "Trifft in alle acht Richtungen.", "@": "Räumt eine ganze Farbe ab."},
  aim: kind => kind === "|" ? "Tippe auf einen Stein. Noch ein Tipp auf die Rakete dreht sie." : `Tippe auf einen Stein: Dort kommt ${kind === "-" ? "die Rakete quer" : `${/[*$]/.test(kind) ? "die" : "der"} ${T.names[kind]}`} hin.`,
  onlyStone: "Das geht nur auf einem Spielstein.", placed: kind => `Zünde ${/[-|*$]/.test(kind) ? "sie" : "ihn"}, wann du willst: antippen oder tauschen.`,
  /* Zug */
  praise: ["Super!", "Klasse!", "Wahnsinn!", "Unglaublich!"], chainOf: n => `Kette aus ${n}`, chainTimes: n => `Kette ×${n}`, strongChain: "Starke Kette!", allOf: kind => `Lauter ${T.forms[kind][1]}!`, cometWith: kind => `Komet mit ${T.names[kind]}`, threeComets: "Drei Kometen",
  fuelPlus: n => `+${n} Treibstoff`, energy: "Energie!", podSaved: "Kapsel gerettet!", spare: n => `${num(n)} Treibstoff übrig: Daraus ${n > 1 ? "werden Extras" : "wird ein Extra"}!`, lastChance: "Treibstoff leer. Letzte Chance: alle Extras!", saved: "Nachgetankt, du bist wieder im Spiel.",
  /* Schlussbilder und Weg */
  soloNote: "Fliege Level für Level den Weg hinauf.", building: "Level entsteht …", fields: n => `${n} Felder`,
  freeDone: (score, moves, old, bought) => `Geschafft! ${T.pts(score)} mit ${many(moves, ["Zug", "Zügen"])}.${old ? ` Neuer Rekord, bisher waren es ${old}!` : ""}${bought ? " Mit gekauften Extras zählt es nicht als Rekord." : ""}`,
  levelDone: (stage, spare) => `Stufe ${num(stage)} geschafft!${spare ? `\n${spare > 1 ? `${num(spare)} Treibstoff wurden` : "1 Treibstoff wurde"} zu Extras.` : ""}`,
  levelLost: goals => `Der Treibstoff ist leer.\nEs fehlt noch: ${goals.map(g => T.tasks([g])).join(", ")}.`,
  resultLine: p => `${T.moves(p.count)}${p.top ? `, bester: ${T.pts(p.top)}` : ""}`
});
