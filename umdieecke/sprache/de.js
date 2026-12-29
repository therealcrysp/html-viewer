"use strict";
/* TEXTE VON UM DIE ECKE, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in umdieecke/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Um die Ecke",

  /* ---------- Startseite ---------- */
  hungry: "Worauf hast du Appetit?",
  hungryNote: "Restaurants, Cafés und Imbisse, die du zu Fuß erreichst.",
  locate: "Meinen Standort nutzen",
  locating: "Standort wird bestimmt …",
  or: "oder",
  address: "Adresse",
  addressHint: "Straße, Ort",
  searchIt: "Suchen",
  showSample: "Beispiel ansehen",
  openSettings: "Einstellungen öffnen",

  needSource: paragraph`
    Schalte dafür in den Einstellungen „Lokale über OpenStreetMap suchen“ ein. Dann geht dein auf etwa 1
    km gerundeter Standort an Private.coffee.
  `,

  needAddress: paragraph`
    Schalte dafür in den Einstellungen „Adressen suchen“ ein. Dann geht die eingegebene Adresse an
    Nominatim, die Suche von OpenStreetMap.
  `,

  needKey: paragraph`
    Trage dafür in den Einstellungen deinen Google-Schlüssel ein oder schalte „Über Google suchen“ aus.
  `,

  goesNothing: "Alle Dienste sind ausgeschaltet, nichts verlässt dein Gerät.",

  goesOsm: paragraph`
    Deinen Standort sendet die App nur für die Suche und auf etwa 1 km gerundet an Private.coffee.
  `,

  goesGoogle: "Deinen Standort sendet die App nur für die Suche und auf etwa 1 km gerundet an Google.",
  goesAddress: "Eine eingegebene Adresse geht an Nominatim von OpenStreetMap.",
  positionDenied: "Der Standort wurde nicht freigegeben. Du kannst stattdessen eine Adresse eingeben.",
  noPosition: "Dein Standort konnte nicht bestimmt werden. Versuche es noch einmal oder gib eine Adresse ein.",
  addressEmpty: "Bitte gib eine Adresse ein.",
  addressUnknown: "Diese Adresse wurde nicht gefunden.",
  addressFailed: "Die Adresssuche ist gerade nicht erreichbar.",

  /* ---------- Ergebnisse ---------- */
  here: "Dein Standort",
  change: "Ändern",
  typeLabel: "Art des Lokals",
  minutesLabel: "Fußweg in Minuten",
  rankLabel: "Sortierung",
  byPopularity: "Beliebteste",
  byDistance: "Nächste",
  minutes: n => `${n} Min.`,

  tabs: {
    restaurant: "Restaurants",
    cafe: "Cafés",
    snack: "Imbisse",
  },

  types: {
    restaurant: ["Restaurant", "Restaurants"],
    cafe: ["Café", "Cafés"],
    snack: ["Imbiss", "Imbisse"],
  },

  walk: (minutes, way) => `ca. ${minutes} Min. · ${way}`,
  meters: n => `${n} m`,
  kilometers: n => `${n} km`,
  searching: "Suche läuft …",
  retry: "Noch einmal versuchen",
  showMore: "Mehr anzeigen",
  nothingShort: "Hier wurde nichts gefunden. Wähle einen längeren Fußweg.",
  nothing: "In der Nähe wurde nichts gefunden.",

  searchFailed: paragraph`
    Die Suche antwortet gerade nicht. Prüfe deine Internetverbindung oder versuche es später noch
    einmal.
  `,

  isOff: "Dieser Dienst ist in den Einstellungen ausgeschaltet.",
  fullGoogle: "Google nennt je Suche höchstens 20 Lokale. Hier können deshalb welche fehlen.",

  googleRefused: paragraph`
    Google hat die Suche abgelehnt. Prüfe den Schlüssel und ob „Places API (New)“ dafür eingeschaltet
    ist.
  `,

  googleLimit: "Das Google-Kontingent ist aufgebraucht. Versuche es später noch einmal.",
  osmData: "Daten:",
  osmPeople: "OpenStreetMap-Mitwirkende",

  /* ---------- Einzelheiten ---------- */
  openNow: "Geöffnet",
  closedNow: "Geschlossen",
  always: "Rund um die Uhr",
  startRoute: "Route starten",
  loadMore: "Fotos und Bewertungen laden",
  loadMoreNote: "Dafür wird ein Baustein von Google geladen. Das zählt zu deinem Google-Kontingent.",
  loading: "Wird geladen …",

  kitFailed: paragraph`
    Der Baustein von Google lädt nicht. Prüfe deine Internetverbindung oder versuche es später noch
    einmal.
  `,

  kitRefused: paragraph`
    Google zeigt Fotos und Bewertungen gerade nicht. Prüfe, ob der Schlüssel stimmt und „Places UI Kit“
    dafür eingeschaltet ist. Vielleicht ist auch das Tageslimit erreicht.
  `,

  // So kürzt OpenStreetMap die Tage ab, links steht die Abkürzung
  days: {
    Mo: "Mo",
    Tu: "Di",
    We: "Mi",
    Th: "Do",
    Fr: "Fr",
    Sa: "Sa",
    Su: "So",
    PH: "Feiertag",
    SH: "Schulferien",
    off: "geschlossen",
    closed: "geschlossen",
  },

  extras: {
    wheelchair: "Rollstuhlgerecht",
    outdoor_seating: "Plätze draußen",
    takeaway: "Zum Mitnehmen",
    "diet:vegetarian": "Vegetarisch",
    "diet:vegan": "Vegan",
  },

  // Küchen, links steht die Bezeichnung in OpenStreetMap. Was hier fehlt, wird nicht angezeigt.
  cuisines: {
    german: "Deutsch",
    regional: "Regional",
    bavarian: "Bayerisch",
    austrian: "Österreichisch",
    italian: "Italienisch",
    pizza: "Pizza",
    pasta: "Pasta",
    greek: "Griechisch",
    turkish: "Türkisch",
    kebab: "Döner",
    arab: "Arabisch",
    lebanese: "Libanesisch",
    falafel: "Falafel",
    indian: "Indisch",
    asian: "Asiatisch",
    chinese: "Chinesisch",
    japanese: "Japanisch",
    sushi: "Sushi",
    thai: "Thailändisch",
    vietnamese: "Vietnamesisch",
    korean: "Koreanisch",
    mexican: "Mexikanisch",
    american: "Amerikanisch",
    burger: "Burger",
    steak_house: "Steakhaus",
    french: "Französisch",
    spanish: "Spanisch",
    tapas: "Tapas",
    russian: "Russisch",
    ukrainian: "Ukrainisch",
    georgian: "Georgisch",
    polish: "Polnisch",
    balkan: "Balkanküche",
    international: "International",
    fish: "Fisch",
    seafood: "Meeresfrüchte",
    chicken: "Hähnchen",
    sausage: "Bratwurst",
    friture: "Pommes",
    sandwich: "Sandwiches",
    salad: "Salate",
    coffee_shop: "Kaffee",
    tea: "Tee",
    cake: "Kuchen",
    ice_cream: "Eis",
    breakfast: "Frühstück",
  },

  /* ---------- Einstellungen ---------- */
  settings: "Einstellungen",
  close: "Schließen",
  servicesNote: "Die App fragt nur Dienste, die du hier einschaltest. Jeder davon sieht dabei auch deine IP-Adresse.",
  osmSwitch: "Lokale über OpenStreetMap suchen",

  osmNote: paragraph`
    Sendet deinen auf etwa 1 km gerundeten Standort und den Umkreis an Private.coffee.
  `,

  addressSwitch: "Adressen suchen",
  addressNote: "Sendet die eingegebene Adresse an Nominatim, die Suche von OpenStreetMap.",
  googleSwitch: "Über Google suchen",

  googleNote: paragraph`
    Ersetzt OpenStreetMap und zeigt auch Bewertungen, Preise und Fotos. Sendet deinen auf etwa 1 km
    gerundeten Standort, den Umkreis und deinen Schlüssel an Google. Jedes Vorschaubild in der Liste
    zählt als eine Abfrage zu deinem Google-Kontingent.
  `,

  key: "Dein Google-Schlüssel",

  keyNote: paragraph`
    Der Schlüssel wird nur in diesem Browser gespeichert und nur an Google gesendet. Gib ihn niemandem
    weiter.
  `,

  keyWrong: "Dieser Schlüssel sieht nicht richtig aus. Bitte kopiere ihn vollständig.",
  keyHow: "So bekommst du einen Schlüssel",

  keyTry: paragraph`
    Am einfachsten: Der kostenlose Demo-Schlüssel braucht keine Zahlungsdaten. Vorschaubilder
    kommen damit von selbst, Bewertungen und mehr Fotos lädst du in den Einzelheiten eines Lokals. Die Zahl
    der Abfragen pro Tag ist begrenzt.
  `,

  keyTryLink: "Demo-Schlüssel holen",
  keyFull: "Für mehr Abfragen pro Tag:",
  keyStep1: "Lege in der Google Cloud Console ein Projekt mit Rechnungskonto an.",
  keyStep2: "Schalte dort „Places API (New)“, „Maps JavaScript API“ und „Places UI Kit“ ein.",
  keyStep3: "Erstelle einen API-Schlüssel und beschränke ihn auf diese Dienste, aber nicht auf Webseiten.",
  keyStep4: "Setze ein Tageslimit, damit keine unerwarteten Kosten entstehen.",
  keyFullLink: "Google Cloud Console öffnen",
  route: "Route",
  routeWith: "Route öffnen mit",
  appleMaps: "Apple Karten",
  notSaved: "Die Einstellungen konnten nicht gespeichert werden.",

  /* ---------- Beispiel ---------- */
  samplePlace: "Beispielort",
  sampleNote: "Diese Lokale sind erfunden.",
  sampleRoute: "Bei echten Lokalen öffnet sich hier deine Karten-App.",

  samples: [
    {
      name: "Trattoria Beispiel",
      kind: "Italienisch",
      about: "Hausgemachte Pasta, Pizza aus dem Steinofen und wechselnde Tagesgerichte.",
    },
    {
      name: "Zum Musterwirt",
      kind: "Deutsch",
      about: "Schnitzel, Käsespätzle und saisonale Gerichte aus der Region.",
    },
    {
      name: "Sakura Muster",
      kind: "Japanisch",
      about: "Sushi, Ramen und kleine warme Vorspeisen zum Teilen.",
    },
    {
      name: "Café Probe",
      kind: "Café",
      about: "Filterkaffee, Kuchen und Frühstück bis in den Nachmittag.",
    },
    {
      name: "Teestube Fiktiv",
      kind: "Teehaus",
      about: "Über 40 Teesorten, Scones und hausgemachte Marmelade.",
    },
    {
      name: "Falafel Exempel",
      kind: "Falafel",
      about: "Falafel im Brot oder als Teller mit Hummus und frischem Salat.",
    },
    {
      name: "Burger Vorlage",
      kind: "Burger",
      about: "Burger mit Rind oder vegan, dazu Pommes und Limonade.",
    },
  ],
});
