"use strict";
/* TEXTE VON WORTGARTEN, RUSSISCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm «…», nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["очко", "очка", "очков"]) wählt die Form zur Zahl: 1 очко, 2 очка, 5 очков. n ist immer eine Zahl.
   Hinter // steht der deutsche Text zum Vergleichen, dahinter in Klammern, wo er vorkommt.
   … steht dort für etwas Eingesetztes, [a | b] für eine Auswahl.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in wortgarten/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Сад слов", // Wortgarten
  logo: ["САД", "СЛОВ"], // WORT / GARTEN (Schriftzug, zwei Zeilen)
  sampleWord: "ЛЕТО", // WORT (Wort im Beispiel)

  // SONNEHUTXWALDERKREGENJAPBLUMEDOFTIGERQUIWOLKE^SMÖWEBALLFISCH*GUT
  // (Beispielfeld beim ersten Start, 8 Steine je Zeile, ^ * sind Extras)
  sample: "СОЛНЦЕДАЩУКАЛЕСОРОМАШКАЮЯБЛОКОДУТИГРЫЭХООБЛАКО^МФОНАРИКОЗЕМЛЯ*КО",

  /* ---------- Startseite und Anzeigen ---------- */
  alone: "Один игрок", // Allein spielen
  together: "Играть вместе", // Zusammen spielen

  // Wettrennen für 2 bis 6 Personen, am besten im selben WLAN.
  togetherNote: "Гонка для 2–6 игроков, лучше в одной сети Wi‑Fi.",

  looks: "Вид", // Darstellung
  guest: "Игрок", // Spieler
  youGuest: "Ты игрок", // Du bist Spieler
  stalls: "На старте", // In den Startboxen (Überschrift über den Mitspielern)
  time: "Время", // Zeit
  words: "Слова", // Wörter
  fresh: "Заново", // Neu starten (Knopf im Menü)
  shuffle: "Перемешать", // Neu mischen
  longest: 'Самое длинное <b id="longest-points"></b>', // Längstes Wort …
  best: 'Лучшее слово <b id="best-points"></b>', // Meiste Punkte …
  lastWords: "Последние слова", // Letzte Wörter
  theme: "Время года", // Thema
  stones: "Буквы", // Steine
  colored: "Цветные", // Farbig
  white: "Белые", // Weiß
  grey: "Серые", // Grautöne

  // Im Spiel tippst du ein Extra unter dem Feld an und dann den Buchstaben, an dessen Stelle es soll.
  shopUse: "В игре нажми на бонус под полем, а потом на букву, вместо которой он встанет.",

  /* ---------- Mein Garten ---------- */
  myGarden: "Мой сад", // Mein Garten
  nursery: "Садовая лавка", // Gärtnerei
  nurseryNote: "Платишь своими золотыми монетами. Купленное остаётся у тебя.", // Bezahlt wird mit deinen Goldmünzen. Gekauftes bleibt dir.
  shed: "Сарай", // Schuppen
  putAway: "Убрать", // Wegräumen
  gardenEmpty: "Пока всё свободно. Загляни в садовую лавку.", // Noch ist alles frei. Hol dir etwas in der Gärtnerei.
  gardenHint: "Нажми на предмет, чтобы переставить или убрать его.", // Tippe auf etwas, um es zu versetzen oder wegzuräumen.
  placeHint: name => `${name}: нажми на место, где это поставить.`, // …: Tippe auf den Platz, wo es hin soll.
  moveHint: name => `${name}: нажми на новое место или убери.`, // …: Tippe auf den neuen Platz oder räume es weg.
  bedLabel: (n, what) => `Место ${n}: ${what}`, // Platz …
  bedFree: "свободно", // frei

  guestbook: "Книга гостей", // Gästebuch
  wasHere: "Уже в гостях бывали", // War schon zu Besuch
  neverSeen: "Пока не заглядывали", // War noch nicht da
  likes: what => `Манит: ${what}`, // Kommt gern: …
  // Gäste: Frosch, Ente, Schmetterling, Bienen, Vogel, Eichhörnchen, Katze, Eule, Igel
  visitors: {
    frog: "Лягушка", duck: "Утка", butterfly: "Бабочка", bee: "Пчёлы", bird: "Птичка", squirrel: "Белка",
    cat: "Кошка", owl: "Сова", hedgehog: "Ёжик",
  },
  visitorSays: {
    frog: "Ква! У воды так хорошо сидеть.", // Quak! Am Wasser sitzt es sich herrlich.
    duck: "Утка делает круг и довольно кивает.", // Die Ente dreht eine Runde und nickt zufrieden.
    butterfly: "Бабочка лакомится твоими цветами.", // Der Schmetterling nascht an deinen Blüten.
    bee: "Жу-жу! Пчёлам здесь вкусно.", // Summ, summ! Hier schmeckt es den Bienen.
    bird: "Птичка поёт тебе песенку.", // Der Vogel zwitschert dir ein kleines Lied.
    squirrel: "Белка спрятала здесь орешек.", // Das Eichhörnchen hat hier eine Nuss versteckt.
    cat: "Кошка мурчит и устраивается поудобнее.", // Die Katze schnurrt und macht es sich gemütlich.
    owl: "Уху! Сове нравится твой тёплый свет.", // Schuhu! Die Eule mag dein warmes Licht.
    hedgehog: "Ёжик принюхивается: ему тут уютно.", // Der Igel schnuppert und fühlt sich hier wohl.
  },

  // Dinge für den eigenen Garten
  decor: {
    flowers: "Цветы", // Blumen
    bush: "Цветущий куст", // Blütenbusch
    sunflowers: "Подсолнухи", // Sonnenblumen
    mushrooms: "Грибы", // Pilze
    tree: "Дерево", // Baum
    lantern: "Фонарь", // Laterne
    bench: "Скамейка", // Bank
    hive: "Улей", // Bienenstock
    well: "Колодец", // Brunnenhaus
    pond: "Пруд", // Teich
    fountain: "Фонтан", // Springbrunnen
    arbour: "Беседка", // Laube
  },

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags.
     n kommt aus den Spielregeln. */
  guide: {
    way: {
      title: "Уровни", // Level

      // Jedes Wort kostet einen Tropfen.
      // Schaffst du alle Aufgaben, bevor die Wolke leer ist, blüht der Garten auf.
      drop: paragraph`
        Каждое слово стоит одну каплю.
        Выполни все задания, пока облачко не опустело, и сад расцветёт.
      `,

      // Ein Buchstabe mit Tau bringt … Tropfen zurück.
      dew: n => `Буква с росой возвращает ${many(n, ["каплю", "капли", "капель"])}.`,

      // Wörter ab … Buchstaben sind gratis. Extras zünden kostet auch nichts.
      free: n => `Слова от ${n} букв бесплатные. Взрывать бонусы тоже бесплатно.`,

      // Fehlt nur noch ein Buchstabe, leuchtet er auf. Ein Wort damit liegt immer bereit.
      letter: "Когда не хватает одной буквы, она светится. Слово с ней всегда есть на поле.",

      // Zum Schluss zünden alle Extras im Feld.
      // Ist das Level geschafft, wird vorher jeder übrige Tropfen zu einem weiteren.
      finale: paragraph`
        В конце взрываются все бонусы на поле.
        Если уровень пройден, каждая оставшаяся капля сначала тоже превращается в бонус.
      `,

      // Jedes fünfte Level ist schwer, jedes zehnte sehr schwer.
      hard: "Каждый пятый уровень сложный, каждый десятый очень сложный.",
    },

    things: { title: "Препятствия и помощники" }, // Hindernisse und Helfer

    words: {
      title: "Слова и очки", // Wörter und Punkte
      odd: "Ё", // ß (Buchstabe auf dem Bild vor spell)

      // Zieh über benachbarte Buchstaben, auch schräg und um die Ecke.
      // Wackelt das Wort, geht es so nicht weiter.
      pull: paragraph`
        Веди пальцем по соседним буквам, можно по диагонали и за угол.
        Если слово дрожит, так дальше не получится.
      `,

      // ß legst du als SS. Geläufige Namen zählen auch.
      spell: "Ё считается как Е. Известные имена и города тоже подходят.",

      // Jeder Buchstabe bringt einen Punkt und dazu die Zahl auf seinem Stein.
      value: "Каждая буква даёт одно очко и ещё столько, сколько на ней написано.",

      double: n => `От ${n} букв все очки удваиваются.`, // Ab … Buchstaben zählt alles doppelt.
    },

    gifts: {
      title: "Бонусы", // Extras

      // Lange Wörter lassen ein Extra liegen. Tippe es an, dann zündet es.
      leave: "Длинное слово оставляет бонус. Нажми на него, и он сработает.",

      // Trifft ein Extra ein anderes, zündet das mit. Jedes weitere in der Kette bringt mehr Punkte.
      chain: "Если бонус задевает другой, тот тоже срабатывает. Каждый следующий в цепочке даёт больше очков.",
    },

    free: {
      // Erreiche das Punkteziel mit möglichst wenigen Wörtern. Tropfen gibt es hier nicht.
      goal: "Набери нужные очки как можно меньшим числом слов. Капель здесь нет.",

      // Ein Extra direkt neben deinem Wort zündet mit, und oft fallen brennende Extras nach.
      boom: "Бонус рядом с твоим словом срабатывает вместе с ним, а сверху часто падают горящие бонусы.",
    },

    shop: {
      // Tippe ein Extra unter dem Feld an und dann den Buchstaben, an dessen Stelle es soll.
      // Einen Tropfen kostet das nicht.
      use: paragraph`
        Нажми на бонус под полем, а потом на букву, вместо которой он встанет.
        Капля на это не тратится.
      `,

      // Die Lupe zieht das längste Wort für dich. Tippe auf die Kette, dann zählt es.
      lens: "Лупа сама находит самое длинное слово. Нажми на цепочку, и оно засчитается.",
    },

    race: {
      // Alle spielen mit denselben Buchstaben. Gekaufte Extras gibt es hier nicht.
      start: "Все играют с одинаковыми буквами. Купленных бонусов здесь нет.",

      food: (food, n) => `${food} в слове — это ещё ${many(n, ["очко", "очка", "очков"])}.`, // … im Wort bringt … Punkte extra.
    },
  },

  fromLetters: n => `от ${n} букв`, // ab … Buchstaben (so lang muss ein Wort für ein Extra sein)

  // Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
  // Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
  // Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
  // Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
  // Namen, Wörter und Punkte gehen verschlüsselt von Gerät zu Gerät.
  serverNote: paragraph`
    При игре вместе войти в комнату помогает открытый сервер 0.peerjs.com.
    Он видит код комнаты и технические данные, например IP-адрес.
    Если устройства не сразу находят друг друга, помогает сервер Cloudflare, он видит только IP-адрес.
    Только если включить «Соединяться через сервер», игра идёт через серверы HiveMQ или EMQX.
    Имена, слова и очки идут с устройства на устройство в зашифрованном виде.
  `,

  // Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
  // kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
  // creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
  // Ohne Garantie.
  // Die Wortliste steht unter GPL-3.0.
  licenceNote: paragraph`
    Автор: therealcrysp, github.com/therealcrysp/html-viewer, лицензия Creative Commons «С указанием авторства —
    Некоммерческая — С сохранением условий» 4.0 Международная (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.ru.
    Без гарантий.
    Список слов распространяется по лицензии CC BY-SA 4.0.
  `,

  // Beschreibung der Extras in den Regeln
  gifts: {
    "^": "Задевает весь ряд и весь столбец.", // Trifft die ganze Reihe und Spalte.
    "*": "Задевает всё вокруг.", // Trifft alles ringsum.
    "!": "Бьёт во все восемь сторон до края.", // Trifft in alle acht Richtungen bis zum Rand.

    // Liegt da, wo sonst kein Wort steckt. Trifft alles ringsum für halbe Punkte.
    "%": "Лежит там, где не осталось слов. Задевает всё вокруг за половину очков.",
  },

  // Kleines Feld der Vorführung: zwei Wörter mit drei Buchstaben, eins mit vier und 13 Buchstaben zum Auffüllen.
  // Das zweite Wort muss mit dem letzten Buchstaben des ersten beginnen, daran sieht man die Wortkette.
  demoWords: ["САД", "ДУБ", "РОЗА"], // Garten, Eiche, Rose
  demoRest: "МИНТЕБКОВПЫЯЧ",

  // Grundlagen: Name, Beschreibung. Stehen neben der Vorführung vor den ersten drei Leveln
  basics: {
    // Wörter ziehen: Ziehe mit dem Finger von Buchstabe zu Buchstabe, auch schräg und um die Ecke.
    // Ergibt es ein Wort, verschwindet es, und neue Buchstaben fallen nach.
    word: [
      "Собирай слова",
      paragraph`
        Веди пальцем от буквы к букве, можно наискосок и с поворотом.
        Если получилось слово, оно исчезнет, а сверху упадут новые буквы.
      `,
    ],

    // Tau: Jedes Wort kostet 1 Tropfen. Nutzt du einen Buchstaben mit Tau, bekommst du 3 zurück.
    dew: ["Роса", "Каждое слово стоит 1 каплю. Возьми в слово букву с росой — и получишь 3 капли обратно."],

    // Extras: Lange Wörter lassen ein Extra liegen.
    // Tippe es an, dann zündet es: Die Rakete räumt ihre Reihe und ihre Spalte.
    gift: [
      "Бонусы",
      paragraph`
        Длинные слова оставляют бонус.
        Нажми на него, и он сработает: ракета очистит свой ряд и столбец.
      `,
    ],
  },

  // Hindernisse und Besonderes: Name, Beschreibung. Stehen in den Regeln und vor dem Level, in dem sie zum ersten Mal
  // vorkommen
  hurdles: {
    // Eis: Ein Wort direkt daneben oder ein Extra nimmt ihm eine Schicht, die Flocke hat drei.
    // Eis hält auf, was darüber liegt, darunter wachsen neue Buchstaben.
    block: [
      "Лёд",
      paragraph`
        Слово рядом или бонус снимает один слой, у снежинки их три.
        Лёд держит всё, что над ним, а под ним вырастают новые буквы.
      `,
    ],

    // Samen: Er fällt mit den Buchstaben.
    // Ganz unten blüht er auf.
    seed: ["Семечко", "Падает вместе с буквами. В самом низу оно расцветает."],

    // Biene: Sie sitzt auf einem Buchstaben.
    // Baust du ihn in ein Wort ein, sammelt sie Honig und fliegt zum nächsten.
    bee: [
      "Пчела",
      paragraph`
        Она сидит на одной из букв.
        Используй эту букву в слове: пчела соберёт мёд и перелетит на другую.
      `,
    ],

    // Unkraut: Wörter direkt daneben und Extras jäten es.
    // Triffst du keins, wächst ein neues.
    weed: ["Сорняк", "Его убирают слова рядом и бонусы. Если не задеть ни одного, вырастет новый."],

    // Trockene Erde: Liegt unter den Buchstaben. Nutze einen Buchstaben, der darauf liegt: Dann ist sie gegossen.
    dry: ["Сухая земля", "Лежит под буквами. Используй букву, которая на ней стоит, и земля полита."],

    // Knospe: Jedes Wort direkt daneben und jedes Extra öffnet sie ein Stück.
    // Blüht sie auf, liegt an ihrer Stelle ein Extra.
    bud: [
      "Бутон",
      paragraph`
        Каждое слово рядом и каждый бонус понемногу раскрывают его.
        Когда бутон расцветёт, на его месте появится бонус.
      `,
    ],

    // Gefrorener Buchstabe: Er fällt nicht und hält auf, was über ihm liegt.
    // Du kannst ihn trotzdem in Wörtern verwenden: Dann taut er auf und bleibt noch einmal liegen.
    frost: [
      "Замёрзшая буква",
      paragraph`
        Она не падает и держит всё, что над ней.
        Но в словах её можно использовать: тогда лёд растает, а буква останется ещё на один раз.
      `,
    ],

    // Wurzel und Ranken: An die Ranken kommst du nicht heran.
    // Triff die Wurzeln mit Wörtern direkt daneben oder mit Extras: Sind alle weg, welken die Ranken.
    root: [
      "Корни и заросли",
      paragraph`
        Сами заросли не убрать.
        Бей по корням словами рядом или бонусами: когда корней не останется, заросли завянут.
      `,
    ],

    // Raupe: Sie frisst nach jedem Wort den Buchstaben unter sich.
    // Ganz unten wird sie zum Schmetterling und lässt dir ein Extra da.
    worm: [
      "Гусеница",
      paragraph`
        После каждого слова съедает букву под собой.
        В самом низу она станет бабочкой и оставит тебе бонус.
      `,
    ],

    // Wortkette: Jedes Wort beginnt mit dem letzten Buchstaben des vorigen, bei seltenen mit dem davor.
    // Welcher dran ist, steht oben.
    // Andere Wörter sind erlaubt, zählen aber nicht mit.
    chain: [
      "Цепочка слов",
      paragraph`
        Каждое слово начинается с последней буквы предыдущего, а если она редкая, то с той, что перед ней.
        Нужная буква показана вверху.
        Другие слова составлять можно, но они не считаются.
      `,
    ],

    // Frostwichtel: Wörter direkt daneben und Extras treffen ihn, jeder Treffer kostet ihn einen Stern.
    // Nach jedem Wort springt er weiter, und wo er saß, friert ein Buchstabe ein.
    gnome: [
      "Морозный гном",
      paragraph`
        В него попадают слова рядом и бонусы, каждое попадание отнимает одну звезду.
        После каждого слова он прыгает дальше, а там, где он сидел, замерзает буква.
      `,
    ],

    // Rätsel: Wenige Wörter, und nichts fällt nach. Gieße die ganze trockene Erde.
    riddle: ["Загадка", "Слов мало, и новые буквы не падают. Полей всю сухую землю."],
  },

  /* ---------- Einstellungen und erster Start ---------- */
  tips: "Подсказка: слова подпрыгивают", // Hilfe durch hüpfende Wörter
  blue: "Подсвечивать верные слова", // Gültige Wörter beim Ziehen hervorheben

  // Aussehen der Steine
  styles: {
    normal: "Обычный", // Normal
    classic: "Классика", // Klassisch
    mono: "Монохром", // Monochrom
  },

  auto: name => `Авто (${name.toLowerCase()})`, // Automatisch (…) (Name der Jahreszeit)

  // Jahreszeiten
  seasons: {
    fruehling: "Весна", // Frühling
    sommer: "Лето", // Sommer
    halloween: "Хэллоуин", // Halloween
    weihnachten: "Рождество", // Weihnachten
  },

  askStones: "Какие буквы?", // Welche Steine?
  askLook: "Какой вид выбрать?", // Wie soll es aussehen?
  letsGo: "Поехали!", // Los geht’s

  // Die Wortliste konnte nicht geladen werden.
  // Das Spiel braucht einen aktuellen Browser, auf dem iPhone mindestens iOS 16.4.
  noWords: "Не удалось загрузить список слов. Игре нужен современный браузер, на iPhone — iOS 16.4 или новее.",

  // Figuren und ihr Futter
  pets: {
    pferd: {name: "Лошадь", food: "Сено"}, // Pferd, Heu
    igel: {name: "Ёжик", food: "Яблоко"}, // Igel, Apfel
    hund: {name: "Пёс", food: "Косточка"}, // Hund, Knochen
    maus: {name: "Мышка", food: "Сыр"}, // Maus, Käse
    hase: {name: "Зайка", food: "Морковка"}, // Hase, Möhre
    katze: {name: "Кошка", food: "Рыбка"}, // Katze, Fisch
  },

  petLabel: pet => `${pet.name}, ${pet.food.toLowerCase()}`, // … mit …

  // Besonderer Stein je Jahreszeit
  stars: {
    weihnachten: "ёлочный шар", // Weihnachtskugel
    halloween: "тыква", // Kürbis
    sommer: "солнышко", // Sonne
    fruehling: "цветок", // Blume
  },

  /* ---------- Feld und Aufgaben ---------- */
  fieldLabel: n => `Игровое поле ${n} на ${n} букв`, // Spielfeld mit … mal … Buchstaben

  // [Sammle … Punkte. ]Zieh über benachbarte Buchstaben, auch schräg.
  hint: goal => `${goal ? `Набери ${T.pts(goal)}. ` : ""}Веди по соседним буквам, можно и по диагонали.`,

  // … Buchstaben + … Buchstabenwert = … Punkte
  sumLong: word =>
    `${many(word.length, ["буква", "буквы", "букв"])} + ${word.values} за буквы = ${T.pts(word.total)}`,

  sumHay: (n, food) => ` + ${n} ${food.toLowerCase()}`, // + … … (Futter im Wort)

  // Namen der Extras
  names: {
    "%": "Бомбочка", // Kleine Bombe
    "*": "Бомба", // Bombe
    "^": "Ракета", // Rakete
    "!": "Гроза", // Gewitter
    "?": "Лупа", // Lupe
  },

  collect: list => `собери ${listed(list)}`, // sammle … (mehrere Buchstaben auf einmal)
  then: ". А ещё: ", // . Und: (zwischen zwei Aufgaben)

  // Aufgaben. goal.need: wie viele, goal.what: welcher Buchstabe oder welche Länge, open: was davon noch fehlt
  goal: {
    score: goal => `набери ${T.pts(goal.need)}`, // hole … Punkte
    letter: goal => `собери ${goal.need} × ${goal.what}`, // sammle … × …

    // knacke … Eisblöcke mit Wörtern direkt daneben
    block: goal => `расколи ${many(goal.need, ["льдинку", "льдинки", "льдинок"])}, составляя слова рядом`,

    weed: () => "убери все сорняки, составляя слова рядом", // jäte alles Unkraut mit Wörtern direkt daneben

    // [finde Wörter, die mit … anfangen | finde ein Wort, das mit … anfängt]
    start: (goal, open) =>
      open.length > 1 ? `найди слова на буквы ${listed(open)}` : `найди слово на букву ${open[0] || goal.what}`,

    // finde … Wörter ab … Buchstaben
    long: goal => `найди ${many(goal.need, ["слово", "слова", "слов"])} от ${goal.what} букв`,

    // [finde je ein Wort mit … Buchstaben | finde ein Wort mit … Buchstaben]
    ladder: (goal, open) =>
      open.length > 1
        ? `найди по слову из ${listed(open)} букв`
        : `найди слово из ${open[0] || listed(goal.what)} букв`,

    // bring … Samen ganz nach unten
    seed: goal => `опусти ${many(goal.need, ["семечко", "семечка", "семечек"])} в самый низ`,

    boom: goal => `взорви ${many(goal.need, ["бонус", "бонуса", "бонусов"])}`, // zünde … Extras

    // Buchstaben für den Namen einer Pflanze sammeln
    // [sammle die Buchstaben für … | sammle die übrigen Buchstaben für … | sammle noch … für …]
    name: (goal, open) =>
      open.length === goal.what.length
        ? `собери буквы для слова ${goal.what}`
        : open.length > 3
          ? `собери остальные буквы для слова ${goal.what}`
          : `собери ещё ${listed(open)} для слова ${goal.what}`,

    // bau den Buchstaben mit der Biene in … Wörter ein
    bee: goal => `используй букву с пчелой в ${many(goal.need, ["слове", "словах", "словах"])}`,

    // lass … Knospen mit Wörtern direkt daneben aufblühen
    bud: goal => `помоги расцвести ${many(goal.need, ["бутону", "бутонам", "бутонам"])}, составляя слова рядом`,

    // goal.last: Damit muss das nächste Wort beginnen
    // [setz die Wortkette fort: Das nächste Wort beginnt mit … |
    // bilde eine Kette aus … Wörtern: Jedes beginnt mit dem letzten Buchstaben des vorigen]
    chain: goal =>
      goal.last
        ? `продолжи цепочку слов: следующее начинается на ${goal.last}`
        : `составь цепочку из ${many(goal.need, ["слова", "слов", "слов"])}: каждое начинается с последней буквы предыдущего`,

    // [gieße … trockene Felder mit Wörtern darauf | gieße das trockene Feld mit einem Wort darauf]
    dry: goal =>
      goal.need > 1
        ? `полей сухую землю: ${many(goal.need, ["клетка", "клетки", "клеток"])}, составляя слова на ней`
        : "полей последнюю сухую клетку словом на ней",

    // taue … Buchstaben auf, indem du sie in Wörtern verwendest
    frost: goal => `разморозь ${many(goal.need, ["букву", "буквы", "букв"])}, используя их в словах`,

    // zerstöre … Wurzeln mit Wörtern direkt daneben
    root: goal => `уничтожь ${many(goal.need, ["корень", "корня", "корней"])}, составляя слова рядом`,

    // triff den Frostwichtel noch [einmal | …-mal] mit Wörtern direkt daneben
    gnome: goal => `попади в морозного гнома ещё ${many(goal.need, ["раз", "раза", "раз"])}, составляя слова рядом`,
  },

  goalDone: "Готово", // Geschafft
  bestLabel: best => `Лучшее слово: ${best.word}, ${best.points}`, // Meiste Punkte: …, …
  newLetters: "Новые буквы для твоего задания", // Neue Buchstaben für deine Aufgabe
  noWord: "Слов больше нет.", // Hier steckt kein Wort mehr.

  /* ---------- Shop und Extras ---------- */
  // Beschreibung der Extras im Shop
  goods: {
    "*": "Убирает всех восьмерых соседей.", // Räumt alle acht Nachbarn ab.
    "^": "Убирает весь ряд и весь столбец.", // Räumt ihre ganze Reihe und Spalte ab.
    "!": "Бьёт во все восемь сторон.", // Räumt in alle acht Richtungen ab.
    "?": "Находит за тебя самое длинное и самое выгодное слово.", // Zieht für dich das längste und beste Wort.
  },

  lensLabel: (name, n) => `${name}: использовать, осталось ${n}`, // … benutzen, … übrig

  // Tippe auf einen Buchstaben: Dort kommt [das | die] … hin.
  aim: kind => `Нажми на букву: туда встанет ${T.names[kind].toLowerCase()}.`,

  onlyLetter: "Так можно только с буквой.", // Das geht nur auf einem Buchstaben.
  frozen: "Эта буква замёрзла.", // Dieser Buchstabe ist eingefroren.
  placed: () => "Нажми на неё, когда захочешь взорвать.", // Zünde [es | sie] durch Antippen, wann du willst.
  noneNow: "Сейчас здесь нет слов.", // Hier steckt gerade kein Wort.

  // Längstes Wort, … Punkte.
  // Tippe die Kette an!
  lensOnly: points => `Самое длинное слово, ${T.pts(points)}. Нажми на цепочку!`,

  // Bestes Wort: ….
  // Lupe: längstes mit …
  // (Zahlen sind Punkte)
  lensBest: (best, longest) => `Лучшее слово: ${best}. Лупа: длинное за ${longest}`,

  // Längstes Wort: ….
  // Lupe: bestes mit …
  // (Zahlen sind Punkte)
  lensLong: (longest, best) => `Длинное слово: ${longest}. Лупа: лучшее за ${best}`,

  /* ---------- Meldungen beim Spielen ---------- */
  // Lob nach Länge des Worts
  praise: {
    5: "Отлично!", // Stark!
    6: "Супер!", // Super!
    7: "Всё в цвету!", // Blütenpracht!
    8: "Вот это да!", // Wahnsinn!
    9: "Невероятно!", // Unglaublich!
    10: "Легенда!", // Legendär!
  },

  link: n => `Цепная реакция, звено ${n}`, // Kettenreaktion, …. Glied (n: Nummer in der Kette)

  // [Zum Schluss | Kettenreaktion mit] … Extras
  chain: (n, last) => `${last ? "Напоследок" : "Цепная реакция"}: ${many(n, ["бонус", "бонуса", "бонусов"])}`,

  chainCheer: n => `Цепь ×${n}!`, // Kette ×…!

  // … Tropfen übrig: Daraus [werden Extras | wird ein Extra]!
  spare: n => `В запасе ${many(n, ["капля", "капли", "капель"])}: ${n > 1 ? "получай бонусы" : "получай бонус"}!`,

  lastChance: "Капли закончились. Последний шанс: все бонусы!", // Keine Tropfen mehr. Letzte Chance: alle Extras!
  saved: "Росинка! Ты снова в игре.", // Ein Tautropfen! Du bist wieder im Spiel.
  withGift: name => ` и ${name.toLowerCase()}`, // und … (Extra, das ein Wort bringt)
  noCost: ", бесплатно", // , kostet nichts (hinter einem langen Wort)

  // Ein Wort braucht mindestens … Buchstaben
  tooShort: n => `В слове должно быть хотя бы ${many(n, ["буква", "буквы", "букв"])}`,

  notYet: "это ещё не слово", // ist noch kein ganzes Wort
  gain: (n, list) => (list.length ? `+${n}: ${list.join(" и ").toLowerCase()}` : `+${T.pts(n)}`), // +… [mit … | Punkte]
  tapGift: name => ` · ${name}: нажми!`, // · … antippen! (hinter einem neuen Extra)
  streak: n => `Длинных слов подряд: ${n}`, // … lange Wörter in Folge

  /* ---------- Schlussbilder und Weg ---------- */
  soloNote: "Сад за садом расцветает, и никто не торопит.", // Lass Garten für Garten aufblühen, ohne Zeitdruck.

  // … Punkte mit … Wörtern.
  freeDone: (score, words) => `${T.pts(score)} за ${many(words, ["слово", "слова", "слов"])}.`,

  nowBlooms: garden => `Расцвёл ещё один сад: ${garden}`, // Ein Garten mehr blüht: …
  riddleDone: "Загадка решена!", // Rätsel gelöst!
  noMore: "Слов больше нет", // Keine Wörter mehr (es liegen kaum noch Buchstaben im Feld)
  noDrops: "Капли закончились", // Keine Tropfen mehr
  onceMore: "Ещё раз", // Noch einmal (nach einem verlorenen Level)
  dropsN: n => many(n, ["капля", "капли", "капель"]), // … Tropfen

  // Noch … Tropfen. Jedes Wort kostet einen, ab … Buchstaben ist es gratis.
  tankNote: (n, free) => `Осталось капель: ${num(n)}. Слово стоит одну, а от ${free} букв оно бесплатное.`,

  wordsN: n => many(n, ["слово", "слова", "слов"]), // … Wörter (Vorrat in einem Rätsel)
  riddle: "Загадка", // Rätsel

  // Gieße mit … Wörtern alle trockenen Felder.
  riddleTask: words => `Полей всю сухую землю. У тебя ${many(words, ["слово", "слова", "слов"])}.`,

  news: "Новое в этом саду", // Neu in diesem Garten
  gotIt: "Поехали", // Los geht’s (Knopf unter den Neuigkeiten)

  // Gärten auf dem Weg
  gardens: {
    pond: "Сад с прудом", // Teichgarten
    kitchen: "Огород", // Gemüsegarten
    rose: "Сад роз", // Rosengarten
    apple: "Яблоневый сад", // Apfelgarten
    cherry: "Вишнёвый сад", // Kirschgarten
    fir: "Еловый сад", // Tannengarten
    fountain: "Сад с фонтаном", // Brunnengarten
    arbour: "Сад с беседкой", // Laubengarten
    palm: "Пальмовый сад", // Palmengarten
    bee: "Пасека", // Bienengarten
    snow: "Снежный сад", // Schneegarten
    pumpkin: "Тыквенный сад", // Kürbisgarten
    sun: "Солнечный сад", // Sonnengarten
    tulip: "Сад тюльпанов", // Tulpengarten
    light: "Сад огоньков", // Lichtergarten
    scarecrow: "Сад с пугалом", // Vogelscheuche
    swing: "Сад с качелями", // Schaukelgarten
    basket: "Сад урожая", // Erntegarten
    cart: "Фруктовый сад", // Obstgarten
    boat: "Сад с лодкой", // Bootsgarten
    duck: "Утиный пруд", // Ententeich
    boathouse: "Лодочный домик", // Bootshaus
    lavender: "Лавандовый сад", // Lavendelgarten
    well: "Колодец желаний", // Wunschbrunnen
    mill: "Ветряная мельница", // Windmühle
    mushroom: "Грибная поляна", // Pilzgarten
    stump: "Лисья нора", // Fuchsbau
    treehouse: "Домик на дереве", // Baumhaus
    vine: "Виноградник", // Rebengarten
    barrel: "Винный погреб", // Weinkeller
    manor: "Винодельня", // Weingut
    rock: "Сад камней", // Steingarten
    sheep: "Овечье пастбище", // Schafweide
    hut: "Горная хижина", // Almhütte
    koi: "Пруд с карпами", // Koiteich
    zen: "Песчаный сад", // Kiesgarten
    pagoda: "Чайный домик", // Teehaus
    beach: "Пляжный сад", // Strandgarten
    sandcastle: "Песочный замок", // Sandburg
    lighthouse: "Маяк", // Leuchtturm
    topiary: "Фигурный сад", // Formgarten
    urn: "Сад ваз", // Vasengarten
    castle: "Маленький замок", // Schlösschen
    fest: "Праздник в саду", // Gartenfest
  },

  // Gegenden, alle zehn Stufen eine neue
  lands: {
    farm: "Деревенский сад", // Bauerngarten
    orchard: "Фруктовые луга", // Obstwiese
    lake: "Берег озера", // Seeufer
    lavender: "Лавандовое поле", // Lavendelfeld
    forest: "Лесная поляна", // Waldlichtung
    vineyard: "Винные холмы", // Weinberg
    alps: "Горный луг", // Bergwiese
    japan: "Чайный сад", // Teegarten
    coast: "Морской берег", // Meeresküste
    palace: "Дворцовый парк", // Schlosspark
  },

  // Ab der elften Gegend setzt das Spiel die Namen aus zwei Teilen zusammen: "Рябиновый" und "усадьба" wird "Рябиновая усадьба".
  // Erst kommen die Anfänge in der männlichen Form, dann die Enden. Jeder Anfang muss zu jedem Ende passen.
  landParts: {
    // Bauerngarten
    farm: [
      // Ebereschen („липовый“ hieße auch „unecht“), Mühlen, Storchen, Sonnen, Klee, Rosen, Mohn, Kirsch, Honig, Flieder, Kornblumen, Spatzen, Gänse,
      // Kürbis, Himbeer, Birken
      [
        "Рябиновый", "Мельничный", "Аистиный", "Солнечный", "Клеверный", "Розовый", "Маковый", "Вишнёвый", "Медовый",
        "Сиреневый", "Васильковый", "Воробьиный", "Гусиный", "Тыквенный", "Малиновый", "Берёзовый",
      ],
      // hof, dorf, gut, acker, winkel
      ["хутор", "село", "усадьба", "нива", "уголок"],
    ],

    // Obstwiese
    orchard: [
      // Apfel, Birnen, Pflaumen, Quitten, Kirsch, Nuss, Mandel, Pfirsich, Bienen, Hummel, Honig, Hasen, Igel,
      // Sommer, Blumen, Gold
      [
        "Яблоневый", "Грушевый", "Сливовый", "Айвовый", "Вишнёвый", "Ореховый", "Миндальный", "Персиковый", "Пчелиный",
        "Шмелиный", "Медовый", "Заячий", "Ежиный", "Летний", "Цветочный", "Золотой",
      ],
      // hain, wiese, tal, hügel, anger
      ["роща", "лужайка", "долина", "холм", "луг"],
    ],

    // Seeufer
    lake: [
      // Schilf, Schwanen, Enten, Kranich, Libellen, Silber, Spiegel, Mond, Nebel, Weiden, Erlen, Perlen, Frosch,
      // Biber, Fischer, Forellen
      [
        "Камышовый", "Лебединый", "Утиный", "Журавлиный", "Стрекозиный", "Серебряный", "Зеркальный", "Лунный",
        "Туманный", "Ивовый", "Ольховый", "Жемчужный", "Лягушачий", "Бобровый", "Рыбацкий", "Форелевый",
      ],
      // see, weiher, ufer, steg, insel
      ["озеро", "пруд", "берег", "причал", "остров"],
    ],

    // Lavendelfeld
    lavender: [
      // Salbei, Thymian, Flieder, Veilchen, Iris, Rosmarin, Oliven, Zypressen, Hummel, Sonnen, Honig, Malven, Minz,
      // Abend, Samt, Kamillen
      [
        "Шалфейный", "Тимьяновый", "Сиреневый", "Фиалковый", "Ирисовый", "Розмариновый", "Оливковый", "Кипарисовый",
        "Шмелиный", "Солнечный", "Медовый", "Мальвовый", "Мятный", "Вечерний", "Бархатный", "Ромашковый",
      ],
      // feld, hügel, tal, hang, heide
      ["поле", "холм", "долина", "склон", "степь"],
    ],

    // Waldlichtung
    forest: [
      // Eichen, Tannen, Kiefern, Ahorn, Moos, Pilz, Eulen, Fuchs, Bären, Heidelbeer, Himbeer, Erdbeer, Nebel, Elfen,
      // Zauber, Hasel
      [
        "Дубовый", "Еловый", "Сосновый", "Кленовый", "Моховой", "Грибной", "Совиный", "Лисий", "Медвежий", "Черничный",
        "Малиновый", "Земляничный", "Туманный", "Эльфийский", "Волшебный", "Ореховый",
      ],
      // wald, hain, lichtung, pfad, grund
      ["лес", "роща", "поляна", "тропа", "дол"],
    ],

    // Weinberg
    vineyard: [
      // Trauben, Sonnen, Mandel, Feigen, Oliven, Rosen, Gold, Rubin, Muskat, Zypressen, Falken, Kastanien,
      // Bernstein, Herbst, Abend, Kupfer
      [
        "Виноградный", "Солнечный", "Миндальный", "Инжирный", "Оливковый", "Розовый", "Золотой", "Рубиновый",
        "Мускатный", "Кипарисовый", "Соколиный", "Каштановый", "Янтарный", "Осенний", "Вечерний", "Медный",
      ],
      // hang, hügel, tal, terrasse, gut
      ["склон", "холм", "долина", "терраса", "усадьба"],
    ],

    // Bergwiese
    alps: [
      // Adler, Falken, Murmel, Sternen, Wolken, Silber, Kristall, Donner, Wind, Ziegen, Glocken, Lärchen, Schnee,
      // Morgen, Sonnen, Stein
      [
        "Орлиный", "Соколиный", "Сурковый", "Звёздный", "Облачный", "Серебряный", "Хрустальный", "Громовой",
        "Ветреный", "Козий", "Колокольный", "Лиственничный", "Снежный", "Утренний", "Солнечный", "Каменный",
      ],
      // alm, joch, horn, tal, spitze
      ["луг", "перевал", "пик", "долина", "вершина"],
    ],

    // Teegarten
    japan: [
      // Blüten, Bambus, Lotos, Kranich, Ahorn, Jade, Seiden, Mond, Nebel, Karpfen, Kiefern, Päonien, Iris, Laternen,
      // Perlen, Morgen
      [
        "Цветочный", "Бамбуковый", "Лотосовый", "Журавлиный", "Кленовый", "Нефритовый", "Шёлковый", "Лунный",
        "Туманный", "Карповый", "Сосновый", "Пионовый", "Ирисовый", "Фонарный", "Жемчужный", "Утренний",
      ],
      // tempel, brücke, teich, hain, tal
      ["храм", "мостик", "пруд", "роща", "долина"],
    ],

    // Meeresküste
    coast: [
      // Möwen, Muschel, Bernstein, Perlen, Korallen, Palmen, Sonnen, Piraten, Kapitäns, Krabben, Sturm, Kiefern,
      // Silber, Türkis, Anker, Abend
      [
        "Чаячий", "Ракушечный", "Янтарный", "Жемчужный", "Коралловый", "Пальмовый", "Солнечный", "Пиратский",
        "Капитанский", "Крабовый", "Штормовой", "Сосновый", "Серебряный", "Бирюзовый", "Якорный", "Вечерний",
      ],
      // bucht, strand, küste, düne, insel
      ["бухта", "пляж", "берег", "дюна", "остров"],
    ],

    // Schlosspark
    palace: [
      // Rosen, Marmor, Löwen, Orangen, Königs, Ebereschen, Kastanien, Spiegel, Gold, Sternen, Tulpen, Zitronen, Pfauen,
      // Brunnen, Flieder, Silber
      [
        "Розовый", "Мраморный", "Львиный", "Апельсиновый", "Королевский", "Рябиновый", "Каштановый", "Зеркальный",
        "Золотой", "Звёздный", "Тюльпановый", "Лимонный", "Павлиний", "Фонтанный", "Сиреневый", "Серебряный",
      ],
      // schloss, park, allee, hof, terrasse
      ["замок", "парк", "аллея", "двор", "терраса"],
    ],
  },

  landDone: land => `${land} в полном цвету!`, // … in voller Blüte!
  landNext: land => `Дальше: ${land}`, // Als Nächstes: …
  map: "Дорога через сады", // Weg durch die Gärten
  book: "Книга сада", // Gartenbuch
  toNow: "К текущему саду", // Zum aktuellen Garten
  gardensN: n => word(n, ["сад цветёт", "сада цветут", "садов цветут"]), // Garten blüht
  bloomN: n => many(n, ["сад цветёт", "сада цветут", "садов цветут"]), // 1 Garten blüht
  bloomOf: (n, all) => `Цветут: ${n} из ${all}`, // 3 von 10 blühen
  fromStage: n => `с уровня ${num(n)}`, // ab Stufe 41
  wordsLaid: "слов составлено", // Wörter gelegt
  longestWord: "Самое длинное слово", // Längstes Wort
  yourLongest: "Твоё самое длинное слово", // Dein längstes Wort (steht nach einem Level über den Buchstaben)
  newLongest: "Твоё самое длинное слово!", // Dein bisher längstes Wort!
  bookNote: "Нажми на местность, чтобы пролететь над ней ещё раз.", // Tippe auf eine Gegend und flieg noch einmal darüber.
  bookEmpty: "С каждым пройденным уровнем здесь зацветёт ещё один сад.", // Mit jedem geschafften Level blüht hier ein Garten mehr.
  beenThere: "Уже цветут", // Schon erblüht
  noEnd: "А за ними тебя ждут всё новые места.", // Dahinter warten immer neue Gegenden.
  freeShort: "Свободно", // Freies Spiel
  looksShort: "Вид", // Aussehen
  building: "Сад готовится…", // Der Garten wird angelegt …

  // … Wörter[, längstes: …]
  resultLine: player =>
    `${many(player.count, ["слово", "слова", "слов"])}${player.longest ? `, самое длинное: ${player.longest.word}` : ""}`,

  /* ---------- Buchstaben: Spielwerte, keine Texte ----------
     Hier nur mit Bedacht ändern, davon hängt die Schwierigkeit ab. */
  letters: {
    // So viele Punkte bringt ein Buchstabe
    values: {
      "О": 1, "А": 1, "Е": 1, "И": 1, "Т": 1, "Н": 1, "С": 1, "Р": 1,
      "Л": 2, "К": 2, "В": 2, "П": 2, "Д": 2, "М": 2, "У": 2,
      "Я": 3, "Ы": 3, "Ь": 3, "З": 3, "Б": 3, "Г": 3,
      "Ч": 4, "Й": 4,
      "Ж": 6, "Х": 6, "Ш": 6,
      "Ю": 8, "Ц": 8, "Ф": 8,
      "Щ": 10, "Э": 10, "Ъ": 10,
    },

    // So oft fällt ein Buchstabe. Größere Zahl: öfter
    weights: {
      "О": 10, "А": 10, "Е": 8.5, "И": 7.5, "Т": 6, "Н": 6, "С": 5.7, "Р": 5.8,
      "Л": 5.2, "К": 4.2, "В": 4, "П": 3.3, "Д": 3.1, "М": 2.8, "У": 3, "Я": 2.2,
      "Ы": 2, "Ь": 2.2, "З": 1.8, "Б": 1.8, "Г": 1.6, "Ч": 1.3, "Й": 1.1, "Ж": 1,
      "Х": 0.9, "Ш": 1, "Ю": 0.7, "Ц": 0.6, "Ф": 0.6, "Щ": 0.4, "Э": 0.4, "Ъ": 0.1,
    },

    vowels: "ОАЕИУЯЫЮЭ", // Vokale
    hard: "ЖХШЮЦФЩЭЪ", // schwere Buchstaben, sie bleiben nur liegen, wenn ein Wort dazu passt
    rare: "ЦФЩЭЪ", // seltene, das Feld legt ihre Wörter öfter an
    rarest: "Ъ", // der seltenste, noch öfter
    idle: "ЪЫЬЙЭЮЯЩЦФХ", // damit geht eine Wortkette nicht weiter, weil zu wenige Wörter so beginnen
    codes: {}, // Ersatzzeichen, auf Russisch keine nötig

    // Aufgabe „sammle Buchstaben“: so viele davon werden ungefähr verlangt
    goals: {
      "О": 7, "А": 7, "Е": 6, "И": 6, "Т": 5, "Н": 5, "С": 5, "Р": 5,
      "Л": 4, "К": 4, "В": 3, "П": 3, "Д": 3, "М": 3,
    },

    // Aufgabe „Anfangsbuchstaben“: Zu jedem Buchstaben dieser Wörter sucht man ein Wort. Links steht die Länge.
    // Nur Buchstaben, mit denen viele Wörter beginnen, also zum Beispiel kein Ы, Ь oder Щ.
    mottos: {
      1: ["С", "П", "К"],
      2: ["НА", "ДО", "ОН"],
      3: ["САД", "ЛУГ", "МАК", "ДУБ", "СОН"],
      4: ["ЛУНА", "РОЗА", "ГОРА", "РОСА", "ПЛОД", "КРОТ", "СЛОН", "УТРО"],
      5: ["ТРАВА", "ГРОЗА", "САЛАТ", "ЗАБОР", "АРБУЗ", "ТОПОР"],
      6: ["ПОГОДА", "КЛУМБА", "ЛОПАТА", "ОГОРОД", "СУГРОБ"],
      7: ["КАПУСТА", "РАССАДА", "ВОДОПАД"],
      8: ["САМОСВАЛ", "ПАСТУШКА", "ВОДОСТОК"],
    },

    // Aufgabe „Pflanzenschild“: Diese Namen setzt man aus gesammelten Buchstaben zusammen, je Gegend die passenden.
    // 3 bis 9 Buchstaben, jede Länge kommt mindestens einmal vor. Nichts mit Ж, Х, Ш, Ю, Ц, Ф, Щ, Э oder Ъ, Ё als Е.
    plants: {
      farm: ["ЛУК", "РЕПА", "ТЫКВА", "ТОМАТ", "ВАСИЛЕК", "КУКУРУЗА", "КАЛЕНДУЛА"],
      orchard: ["ЛИПА", "СЛИВА", "ПЕРСИК", "МАЛИНА", "КЛУБНИКА", "СМОРОДИНА"],
      lake: ["ИВА", "ИРИС", "ОСОКА", "РОГОЗ", "КРАПИВА"],
      lavender: ["МЯТА", "АСТРА", "ЛАВАНДА", "БАЗИЛИК", "РОЗМАРИН"],
      forest: ["ДУБ", "КЛЕН", "СОСНА", "БЕРЕЗА", "РЯБИНА", "ЗЕМЛЯНИКА"],
      vineyard: ["РОЗА", "ОЛИВА", "ВИНОГРАД"],
      alps: ["МАК", "СОСНА", "АРНИКА", "КЛЕВЕР", "ГОРЕЧАВКА"],
      japan: ["КЛЕН", "ЛОТОС", "САКУРА", "БАМБУК", "МАГНОЛИЯ"],
      coast: ["АГАВА", "КАКТУС", "МИМОЗА", "КИПАРИС"],
      palace: ["РОЗА", "ПИОН", "ЛИЛИЯ", "ЛИМОН", "БЕГОНИЯ", "ПЕТУНИЯ", "ГОРТЕНЗИЯ", "ГЛАДИОЛУС"],
    },
  },
});
