"use strict";
/* TEXTE VON STERNREISE, RUSSISCH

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
   in index.html bei STANDARD und in sternreise/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Звёздный рейс", // Sternreise
  logo: ["Звёздный", "Рейс"], // Stern / Reise (Schriftzug, zwei Zeilen)

  /* ---------- Startseite und Anzeigen ---------- */
  solo: "Один игрок", // Solo
  race: "Гонка", // Wettrennen
  raceNote: "Для 2–6 игроков, лучше в одной сети Wi‑Fi.", // Für 2 bis 6 Personen, am besten im selben WLAN.
  worlds: "Миры", // Welten
  worldsSounds: "Миры и звук", // Welten und Töne
  fresh: "Заново", // Neu starten (Knopf im Menü)
  guest: "Участник", // Mitspieler
  youGuest: "Ты летишь с нами", // Du fliegst mit
  stalls: "На старте", // Am Start (Überschrift über den Mitspielern)
  timeLeft: "Осталось времени", // Restzeit
  movesLabel: "Ходы", // Züge
  longestRow: "Лучший ряд", // Längste Reihe
  record: "Рекорд", // Rekord
  bestMove: "Лучший ход", // Bester Zug
  chain: "Цепочка", // Kette

  // Einsetzen: Tippe das Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll. Das kostet einen Zug.
  shopUse: "Как использовать: нажми на бонус под полем, а потом на камешек, вместо которого он встанет. Это стоит один ход.",

  // Welten
  worldNames: {
    galaxie: "Галактика", // Galaxie
    lagune: "Лагуна", // Lagune
    vulkan: "Вулкан", // Vulkan
    bonbon: "Карамель", // Bonbon
    mono: "Монохром", // Monochrom
  },

  // Figuren
  pets: {
    ufo: "НЛО", // Ufo
    krake: "Осьминог", // Krake
    robo: "Робот", // Robo
    shuttle: "Шаттл", // Shuttle
    astro: "Космонавт", // Astro
    wal: "Кит", // Wal
  },

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags.
     n kommt aus den Spielregeln. */
  guide: {
    way: {
      title: "Уровни", // Level

      // Jeder Zug verbraucht 1 Treibstoff.
      // Schaffst du alle Aufgaben, bevor der Tank leer ist, geht es weiter zum nächsten Planeten.
      fuel: paragraph`
        Каждый ход тратит 1 литр топлива.
        Выполни все задания, пока бак не опустел, и полетишь к следующей планете.
      `,

      // Räumst du einen Stein mit Energie ab, kommen … Treibstoff dazu.
      energy: n => `Убери камешек с энергией и получи ещё ${many(n, ["литр", "литра", "литров"])} топлива.`,

      // Farbfolge: Räume Gruppen in der gezeigten Reihenfolge. Andere Farben dazwischen schaden nicht.
      code: "Порядок цветов: убирай группы так, как показано. Другие цвета между ними не мешают.",

      // Rätsel: wenige Züge, und nichts fällt nach.
      // Sammle den ganzen Sternenstaub ein. Jeder Versuch beginnt mit demselben Feld.
      riddle: paragraph`
        Загадка: ходов мало, и новые камешки не падают.
        Собери всю звёздную пыль. Каждая попытка начинается с одного и того же поля.
      `,

      // Zum Schluss zünden alle Extras im Feld.
      // Ist das Level geschafft, wird vorher jeder übrige Treibstoff zu einem weiteren.
      finale: paragraph`
        В конце взрываются все бонусы на поле.
        Если уровень пройден, каждый оставшийся литр топлива сначала тоже превращается в бонус.
      `,

      // Jedes fünfte Level ist schwer, jedes zehnte sehr schwer. Du erkennst sie an den Ringen um den Planeten.
      hard: "Каждый пятый уровень сложный, каждый десятый очень сложный. Их видно по кольцам вокруг планеты.",
    },

    things: { title: "Препятствия и особые камешки" }, // Hindernisse und besondere Steine

    stones: {
      title: "Камешки и очки", // Steine und Punkte

      // Wische über einen Stein oder tippe zwei Nachbarn nacheinander an.
      swap: "Проведи пальцем по камешку или нажми по очереди на двух соседей.",

      // Drei gleiche in einer Linie oder vier im Quadrat verschwinden.
      // Geht nichts mehr, wird von selbst gemischt.
      match: paragraph`
        Три одинаковых в ряд или четыре квадратом исчезают.
        Когда ходов больше нет, поле перемешивается само.
      `,

      // Jeder Stein zählt 1 Punkt. Bei vier auf einmal zählt jeder doppelt, ab fünf dreifach.
      points: "Каждый камешек даёт 1 очко. Если их сразу четыре, каждый считается вдвойне, от пяти — втройне.",

      // Passt danach von selbst wieder etwas, zählt es doppelt, dann dreifach, höchstens …-fach.
      chain: n => `Если потом само совпало что-то ещё, очки удваиваются, затем утраиваются, но не больше чем ×${n}.`,
    },

    gifts: {
      title: "Фигуры и бонусы", // Formen und Extras

      // Jede Form hinterlässt ein eigenes Extra. Tippe es an oder tausche es mit einem Nachbarn, dann zündet es.
      leave: "Каждая фигура оставляет свой бонус. Нажми на него или поменяй местами с соседом, и он сработает.",
    },

    mixes: {
      title: "Два бонуса вместе", // Zwei Extras zusammen
      two: "Поменяй местами два бонуса: вместе они намного сильнее.", // Tausche zwei Extras miteinander: Zusammen sind sie viel stärker.

      // Der Pulsar macht aus einer ganzen Farbe das andere Extra. Zwei Pulsare räumen alles ab.
      pulsar: "Пульсар превращает целый цвет во второй бонус. Два пульсара убирают всё.",

      // Der Komet bringt das andere Extra gleich an zwei Ziele. Zwei Kometen fliegen zu dritt los.
      comet: "Комета доставляет второй бонус сразу в два места. Из двух комет получаются три.",

      // Rakete, Bombe, Laser und Nova treffen gemeinsam einen viel größeren Bereich.
      rest: "Ракета, бомба, лазер и вспышка вместе накрывают гораздо больше места.",
    },

    free: {
      // Erreiche das Punkteziel mit möglichst wenigen Zügen. Treibstoff brauchst du hier nicht.
      goal: "Набери нужные очки как можно меньшим числом ходов. Топливо здесь не нужно.",

      // Mit „Endlos“ gibt es kein Ziel. Gezählt wird nur bis zur nächsten Münze.
      endless: "В режиме «Без конца» цели нет. Очки считаются только до следующей монеты.",

      // Ein Extra neben einer Explosion zündet manchmal mit, und neue Steine fallen gern in Schwärmen.
      boom: "Бонус рядом со взрывом иногда срабатывает сам, а новые камешки часто падают стайками.",
    },

    shop: {
      // Tippe ein Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll.
      // Das kostet einen Zug.
      use: paragraph`
        Нажми на бонус под полем, а потом на камешек, вместо которого он встанет.
        На это уходит один ход.
      `,

      // Die Rakete räumt eine Spalte. Tippst du sie noch einmal an, räumt sie eine Reihe.
      turn: "Ракета убирает столбец. Нажми на неё ещё раз, и она уберёт ряд.",
    },

    race: {
      // Alle starten mit demselben Feld. Gekaufte Extras gibt es hier nicht.
      start: "Все начинают с одинаковым полем. Купленных бонусов здесь нет.",

      energy: n => `Камешек с энергией даёт ещё ${many(n, ["очко", "очка", "очков"])}.`, // Ein Stein mit Energie bringt … Punkte extra.

      // Liegen mehrere vor dir, bekommst du je Zug bis zu 5 Punkte Aufholhilfe.
      help: "Если впереди несколько игроков, получаешь за ход до 5 очков помощи.",
    },
  },

  // Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
  // Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
  // Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
  // Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
  // Namen, Züge und Punkte gehen verschlüsselt von Gerät zu Gerät.
  serverNote: paragraph`
    При игре вместе войти в комнату помогает открытый сервер 0.peerjs.com.
    Он видит код комнаты и технические данные, например IP-адрес.
    Если устройства не сразу находят друг друга, помогает сервер Cloudflare, он видит только IP-адрес.
    Только если включить «Соединяться через сервер», игра идёт через серверы HiveMQ или EMQX.
    Имена, ходы и очки идут с устройства на устройство в зашифрованном виде.
  `,

  // Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
  // kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
  // creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
  // Ohne Garantie.
  licenceNote: paragraph`
    Автор: therealcrysp, github.com/therealcrysp/html-viewer, лицензия Creative Commons «С указанием авторства —
    Некоммерческая — С сохранением условий» 4.0 Международная (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.ru.
    Без гарантий.
  `,

  // Grundlagen: Name, Beschreibung. Stehen neben der Vorführung vor den ersten drei Leveln
  basics: {
    // Steine tauschen: Wische von einem Stein zu seinem Nachbarn.
    // Liegen dann drei gleiche in einer Linie oder vier im Quadrat, verschwinden sie.
    swap: [
      "Меняй камешки местами",
      paragraph`
        Проведи пальцем от камешка к соседнему.
        Если три одинаковых встанут в ряд или четыре — в квадрат, они исчезнут.
      `,
    ],

    // Energie: Jeder Zug verbraucht 1 Treibstoff. Räumst du einen Stein mit Energie ab, kommen 3 dazu.
    energy: ["Энергия", "Каждый ход тратит 1 литр топлива. Убери камешек с энергией и получи ещё 3."],

    // Extras: Vier oder mehr auf einmal lassen ein Extra liegen.
    // Tippe es an, dann zündet es: Die Rakete räumt ihre ganze Bahn.
    gift: [
      "Бонусы",
      paragraph`
        Четыре камешка сразу или больше оставляют бонус.
        Нажми на него, и он сработает: ракета очистит всю свою линию.
      `,
    ],
  },

  // Hindernisse und besondere Steine: Name, Beschreibung. Stehen in den Regeln und vor dem Level, in dem sie zum ersten
  // Mal vorkommen
  hurdles: {
    // Block: Hält fallende Steine auf.
    // Jede Gruppe direkt daneben nimmt ihm eine Lage, ein Extra zertrümmert ihn sofort.
    block: [
      "Блок",
      paragraph`
        Держит падающие камешки.
        Каждая группа рядом снимает с него один слой, а бонус разбивает сразу.
      `,
    ],

    // Schleim: Räume direkt daneben etwas ab, und zwar schnell:
    // Nach jedem Zug verschluckt jeder Schleim einen weiteren Stein.
    slime: [
      "Слизь",
      paragraph`
        Убирай камешки рядом с ней, и поскорее:
        после каждого хода каждая слизь глотает ещё один камешек.
      `,
    ],

    // Kapsel: Bring sie ganz nach unten: Räume unter ihr ab oder tausche sie.
    pod: ["Капсула", "Спусти её в самый низ: убирай камешки под ней или меняй её местами."],

    // Sternenstaub: Liegt unter den Steinen. Räume genau dort etwas ab, dann ist er eingesammelt.
    dust: ["Звёздная пыль", "Лежит под камешками. Убери что-нибудь прямо над ней, и она собрана."],

    // Eingefrorener Stein: Steckt fest, passt aber zu seiner Farbe.
    // Räumst du ihn mit ab, schmilzt das Eis, und der Stein ist wieder frei.
    frost: [
      "Замёрзший камешек",
      paragraph`
        Не двигается, но подходит к своему цвету.
        Если убрать его вместе с группой, лёд растает, и камешек снова свободен.
      `,
    ],

    // Generator und Kraftfeld: Dem Kraftfeld kann nichts etwas anhaben.
    // Schalte alle Generatoren aus, indem du daneben etwas abräumst: Dann bricht es zusammen.
    core: [
      "Генератор и силовое поле",
      paragraph`
        Силовое поле ничем не пробить.
        Выключи все генераторы, убирая камешки рядом с ними, — и поле исчезнет.
      `,
    ],

    // Wurmloch: Was unten hineinfällt, kommt oben am Wurmloch mit derselben Farbe wieder heraus.
    warp: ["Червоточина", "Что упало в неё снизу, вылетит сверху из червоточины того же цвета."],

    prism: ["Призма", "Подходит к любому цвету, даже к двум сразу."], // Prisma: Passt zu jeder Farbe, sogar zu zweien auf einmal.

    // Magma: Sinkt nach jedem Zug ein Feld tiefer und zerstört, was dort liegt.
    // Du kannst es immer zur Seite tauschen und so lenken.
    magma: [
      "Магма",
      paragraph`
        После каждого хода опускается на клетку и уничтожает всё, что там лежит.
        Её всегда можно сдвинуть вбок и так направлять.
      `,
    ],

    // Frostling: Räume direkt neben ihm, jeder Treffer kostet ihn einen Eiszacken.
    // Nach jedem Zug springt er weiter, und wo er saß, friert ein Stein ein.
    imp: [
      "Ледышка",
      paragraph`
        Убирай камешки рядом с ней: каждое попадание сбивает одну сосульку.
        После каждого хода она прыгает дальше, а там, где она сидела, замерзает камешек.
      `,
    ],

    // Schwerkraft: Hier fallen die Steine nicht nach unten. Die Pfeile am Rand zeigen, wohin sie fallen.
    pull: ["Гравитация", "Камешки падают здесь не вниз. Стрелки по краю показывают, куда."],

    // Rätsel: Wenige Züge, und nichts fällt nach. Sammle den ganzen Sternenstaub ein.
    riddle: ["Загадка", "Ходов мало, и новые камешки не падают. Собери всю звёздную пыль."],
  },

  // Formen in den Regeln und was ihr Extra macht
  shapes: {
    // Quadrat: räumt seine Nachbarn, fliegt davon und schlägt woanders noch einmal ein.
    "%": ["Квадрат", "убирает соседей, улетает и взрывается ещё раз в другом месте."],

    // Vierer: räumt eine ganze Reihe oder Spalte, quer zur Linie.
    "|": ["Четвёрка", "убирает целый ряд или столбец поперёк линии."],

    "*": ["Уголок", "задевает всё в двух клетках вокруг."], // L: trifft alles im Umkreis von zwei Steinen.
    x: ["Буква Т", "бьёт по обеим диагоналям до края."], // T: trifft beide Diagonalen bis zum Rand.

    // Fünfer: räumt die Farbe des Steins, mit dem du ihn tauschst.
    "@": ["Пятёрка", "убирает цвет того камешка, с которым её поменяли."],

    // Plus: trifft in alle acht Richtungen.
    // Auch L und T ab sechs Steinen werden zur Nova.
    "$": ["Плюс", "бьёт во все восемь сторон. Уголок и буква Т от шести камешков тоже дают вспышку."],
  },

  /* ---------- Feld und Aufgaben ---------- */
  tips: "Подсказка: камешки подпрыгивают", // Hilfe durch hüpfende Steine
  fieldLabel: n => `Игровое поле ${n} на ${n} камешков`, // Spielfeld mit … mal … Steinen

  // [Hol … Punkte mit möglichst wenigen Zügen. | Tausche zwei Nachbarn, bis drei gleiche in einer Linie liegen.]
  hint: goal =>
    goal ? `Набери ${T.pts(goal)} за как можно меньше ходов.` : "Меняй соседей местами, чтобы вышло три одинаковых в ряд.",

  // Namen der Extras
  names: {
    "-": "Ракета", // Rakete
    "|": "Ракета", // Rakete
    "*": "Бомба", // Bombe
    "@": "Пульсар", // Pulsar
    "%": "Комета", // Komet
    x: "Лазер", // Laser
    "$": "Вспышка", // Nova
    "+": "Крест из ракет", // Raketenkreuz
    "#": "Ракетная бомба", // Raketenbombe
    O: "Мегабомба", // Riesenbombe
    X: "Суперлазер", // Superlaser
    N: "Сверхновая", // Supernova
    "!": "Чистое небо", // Alles weg
  },

  // Extras, die man bauen soll
  forms: {
    "%": ["комету", "кометы", "комет"], // Komet / Kometen
    "-": ["ракету", "ракеты", "ракет"], // Rakete / Raketen
    "*": ["бомбу", "бомбы", "бомб"], // Bombe / Bomben
    x: ["лазер", "лазера", "лазеров"], // Laser / Laser
    "@": ["пульсар", "пульсара", "пульсаров"], // Pulsar / Pulsare
    "$": ["вспышку", "вспышки", "вспышек"], // Nova / Novas
  },

  // Steine, die man sammeln soll
  piles: {
    a: ["сердце", "сердца", "сердец"], // Herzen
    b: ["ромб", "ромба", "ромбов"], // Rauten
    c: ["восьмиугольник", "восьмиугольника", "восьмиугольников"], // Achtecke
    d: ["звезду", "звезды", "звёзд"], // Sterne
    e: ["треугольник", "треугольника", "треугольников"], // Dreiecke
    f: ["планету", "планеты", "планет"], // Planeten
    g: ["каплю", "капли", "капель"], // Tropfen
  },

  // 20 Herzen und 15 Sterne sammeln, 100 Punkte holen, … Blöcke zertrümmern, … Gruppen in der gezeigten Farbfolge
  // räumen, … Energie sammeln, … Bomben bauen, … Kapseln nach unten bringen, allen Schleim entfernen, allen Sternenstaub
  // einsammeln, … Steine auftauen, … Generatoren ausschalten, Frostlinge …-mal treffen
  // (Mehrere Aufgaben als ein Satz, ein Verb gilt für alle Farben hintereinander. goal.need: wie viele, goal.what:
  // welche Steine)
  tasks: goals =>
    listed(
      goals.map((goal, i) => {
        const verb = goals[i - 1]?.type === "color" ? "" : "собери "; // Bei mehreren Farben hintereinander nur einmal
        const texts = {
          color: () => `${verb}${many(goal.need, T.piles[goal.what])}`,
          score: () => `набери ${T.pts(goal.need)}`,
          block: () => `разбей ${many(goal.need, ["блок", "блока", "блоков"])}`,
          code: () => `убери ${many(goal.need, ["группу", "группы", "групп"])} в показанном порядке цветов`,
          energy: () => `собери ${many(goal.need, ["заряд", "заряда", "зарядов"])} энергии`,
          form: () => `построй ${many(goal.need, T.forms[FORM_KIND[goal.what]])}`,
          pod: () => `спусти вниз ${many(goal.need, ["капсулу", "капсулы", "капсул"])}`,
          slime: () => "убери всю слизь",
          dust: () => "собери всю звёздную пыль",
          frost: () => `разморозь ${many(goal.need, ["камешек", "камешка", "камешков"])}`,
          core: () => `выключи ${many(goal.need, ["генератор", "генератора", "генераторов"])}`,
          imp: () => `попади по ледышкам ${many(goal.need, ["раз", "раза", "раз"])}`,
        };
        return texts[goal.type]();
      }),
    ),

  fuelN: n => `${num(n)} л топлива`, // … Treibstoff

  // Noch … Treibstoff. Jeder Zug kostet 1. Energie bringt … dazu.
  tankNote: (n, back) => `Осталось ${num(n)} л топлива. Ход стоит 1 литр. Энергия даёт ещё ${back}.`,

  goalDone: "Готово", // Geschafft (eine einzelne Aufgabe)
  moves: n => many(n, ["ход", "хода", "ходов"]), // Zug / Züge
  riddle: "Загадка", // Rätsel

  // Schwerkraft eines Levels: nach unten (kein Hinweis), oben, links, rechts
  // Hier fällt alles nach oben. / Hier fällt alles nach links. / Hier fällt alles nach rechts.
  pulls: ["", "Здесь всё падает вверх.", "Здесь всё падает влево.", "Здесь всё падает вправо."],

  // Sammle mit … Zügen den ganzen Sternenstaub ein.
  riddleTask: moves => `Собери всю звёздную пыль за ${T.moves(moves)}.`,

  // [Längste Reihe: … Steine | Längste Reihe: noch keine]
  longestLabel: n =>
    n ? `Самый длинный ряд: ${many(n, ["камешек", "камешка", "камешков"])}` : "Самый длинный ряд: пока нет",

  noMove: "Ходов больше нет", // Kein Zug mehr
  mixing: "Перемешиваем камешки", // Die Steine werden gemischt
  onceMore: "Ещё раз", // Noch einmal (nach einem verlorenen Level)

  /* ---------- Shop und Extras ---------- */
  // Beschreibung der Extras im Shop
  goods: {
    "|": "Убирает столбец, а если повернуть — ряд.", // Räumt eine Spalte, gedreht eine Reihe.

    // Räumt seine Nachbarn, fliegt los und schlägt noch einmal ein.
    "%": "Убирает соседей, летит дальше и взрывается ещё раз.",

    x: "Бьёт по обеим диагоналям до края.", // Trifft beide Diagonalen bis zum Rand.
    "*": "Задевает всё в двух клетках вокруг.", // Trifft alles im Umkreis von zwei Steinen.
    "$": "Бьёт во все восемь сторон.", // Trifft in alle acht Richtungen.
    "@": "Убирает целый цвет.", // Räumt eine ganze Farbe ab.
  },

  // [Tippe auf einen Stein. Noch ein Tipp auf die Rakete dreht sie. | Tippe auf einen Stein: Dort kommt die Rakete
  // quer hin. | Tippe auf einen Stein: Dort kommt der … hin.]
  aim: kind => {
    if (kind === "|") return "Нажми на камешек. Ещё раз на ракету — и она повернётся.";
    if (kind === "-") return "Нажми на камешек: туда встанет ракета поперёк.";
    return `Нажми на камешек: туда встанет ${T.names[kind].toLowerCase()}.`;
  },

  onlyStone: "Так можно только с камешком.", // Das geht nur auf einem Spielstein.

  // Zünde [sie | ihn], wann du willst: antippen oder tauschen.
  placed: kind => `Взорви ${/[x@]/.test(kind) ? "его" : "её"}, когда захочешь: нажми или поменяй местами.`,

  /* ---------- Meldungen beim Spielen ---------- */
  // Super! / Klasse! / Wahnsinn! / Unglaublich!
  // (Lob, von gut bis unglaublich)
  praise: ["Супер!", "Класс!", "Вот это да!", "Невероятно!"],

  chainOf: n => `Цепочка: ${n}`, // Kette aus …
  chainTimes: n => `Цепочка ×${n}`, // Kette ×…
  strongChain: "Мощная цепочка!", // Starke Kette!

  // Lauter …!
  allOf: kind => {
    const names = {"-": "ракеты", "*": "бомбы", "%": "кометы", x: "лазеры", "$": "вспышки"};
    return `Сплошные ${names[kind]}!`;
  },

  cometWith: kind => `Комета и ${T.names[kind].toLowerCase()}`, // Komet mit …
  threeComets: "Три кометы", // Drei Kometen
  fuelPlus: n => `+${n} л топлива`, // +… Treibstoff
  energy: "Энергия!", // Energie!
  catchUp: n => `+${n} за отставание`, // +… Aufholhilfe
  podSaved: "Капсула спасена!", // Kapsel gerettet!
  shieldDown: "Поле отключено!", // Kraftfeld aus!

  // … Treibstoff übrig: Daraus [werden Extras | wird ein Extra]!
  spare: n => `В запасе ${num(n)} л топлива: ${n > 1 ? "получай бонусы" : "получай бонус"}!`,

  lastChance: "Бак пуст. Последний шанс: все бонусы!", // Treibstoff leer. Letzte Chance: alle Extras!
  saved: "Заправились, ты снова в игре.", // Nachgetankt, du bist wieder im Spiel.

  /* ---------- Schlussbilder und Weg ---------- */
  soloNote: "Лети в космосе от планеты к планете.", // Fliege von Planet zu Planet durchs All.
  building: "Прокладываем курс…", // Der Kurs wird berechnet …

  // Sektoren auf der Sternkarte, alle zehn Stufen ein neuer
  sectors: {
    home: "Солнечная система", // Sonnensystem
    belt: "Пояс астероидов", // Asteroidengürtel
    ice: "Ледяные кольца", // Eisringe
    mist: "Туманное море", // Nebelmeer
    comet: "Путь комет", // Kometenbahn
    crystal: "Кристальное облако", // Kristallwolke
    twin: "Двойное солнце", // Doppelsonne
    yard: "Космоверфь", // Raumwerft
    cradle: "Колыбель звёзд", // Sternenwiege
    hole: "Чёрная дыра", // Schwarzes Loch
  },

  // Ab dem elften Sektor setzt das Spiel die Namen aus zwei Teilen zusammen: "Драконий" und "око" wird "Драконье око".
  // Hier stehen die Anfänge in der männlichen Form, darunter die Enden. Jeder Anfang muss zu jedem Ende passen.
  // Smaragd, Saphir, Rubin, Bernstein, Silber, Kupfer, Gold, Azur, Purpur, Opal, Perlen, Polar, Dämmer, Schatten,
  // Geister, Drachen, Schwanen, Adler, Löwen, Titan, Kobalt, Samt, Nacht, Funken, Flammen, Frost, Spiral, Zauber,
  // Sturm, Wirbel, Delfin, Jade
  sectorHeads: [
    "Изумрудный", "Сапфировый", "Рубиновый", "Янтарный", "Серебряный", "Медный", "Золотой", "Лазурный", "Пурпурный",
    "Опаловый", "Жемчужный", "Полярный", "Сумеречный", "Теневой", "Призрачный", "Драконий", "Лебединый", "Орлиный",
    "Львиный", "Титановый", "Кобальтовый", "Бархатный", "Ночной", "Искристый", "Огненный", "Морозный", "Спиральный",
    "Волшебный", "Штормовой", "Вихревой", "Дельфиний", "Нефритовый",
  ],

  sectorTails: {
    home: ["система", "круг", "гавань", "сад", "остров"], // system, kreis, hafen, garten, insel
    belt: ["пояс", "риф", "дуга", "поле", "поток"], // gürtel, riff, bogen, feld, strom
    ice: ["кольцо", "ледник", "корона", "тундра", "вуаль"], // ring, gletscher, krone, tundra, schleier
    mist: ["туманность", "море", "вуаль", "глубина", "лагуна"], // nebel, meer, schleier, tiefe, lagune
    comet: ["трасса", "шлейф", "поток", "дорога", "полёт"], // bahn, schweif, strom, straße, flug
    crystal: ["облако", "грот", "поле", "сад", "корона"], // wolke, grotte, feld, garten, krone
    twin: ["солнце", "танец", "пара", "сияние", "свет"], // sonne, tanz, paar, licht, schein
    yard: ["верфь", "гавань", "док", "станция", "кузница"], // werft, hafen, dock, station, schmiede
    cradle: ["колыбель", "гнездо", "сад", "источник", "цветок"], // wiege, nest, garten, quelle, blüte
    hole: ["бездна", "водоворот", "портал", "око", "воронка"], // schlund, strudel, tor, auge, trichter
  },

  // Die zehn Planeten jedes Sektors, der Reihe nach
  planets: {
    // Mond, Venus, Mars, Jupiter, Saturn, Titan, Uranus, Neptun, Triton, Pluto
    home: ["Луна", "Венера", "Марс", "Юпитер", "Сатурн", "Титан", "Уран", "Нептун", "Тритон", "Плутон"],

    // Ceres, Vesta, Pallas, Juno, Hygiea, Eunomia, Psyche, Iris, Hebe, Eros
    belt: ["Церера", "Веста", "Паллада", "Юнона", "Гигея", "Эвномия", "Психея", "Ирида", "Геба", "Эрос"],

    // Europa, Enceladus, Ganymed, Kallisto, Rhea, Dione, Tethys, Mimas, Iapetus, Oberon
    ice: ["Европа", "Энцелад", "Ганимед", "Каллисто", "Рея", "Диона", "Тефия", "Мимас", "Япет", "Оберон"],

    // Lyra, Perseus, Carina, Pegasus, Orion, Phönix, Cygnus, Kassiopeia, Helix, Andromeda
    mist: ["Лира", "Персей", "Карина", "Пегас", "Орион", "Феникс", "Лебедь", "Кассиопея", "Геликс", "Андромеда"],

    // Halley, Encke, Borrelly, Tempel, Biela, Wild, Tschuri, Hyakutake, Neowise, Hale-Bopp
    comet: ["Галлей", "Энке", "Боррелли", "Темпель", "Биэла", "Вильд", "Чурюмов", "Хякутакэ", "Неовайз", "Хейл-Бопп"],

    // Quarz, Opal, Topas, Achat, Jade, Amethyst, Beryll, Rubin, Saphir, Diamant
    crystal: ["Кварц", "Опал", "Топаз", "Агат", "Нефрит", "Аметист", "Берилл", "Рубин", "Сапфир", "Алмаз"],

    // Vega, Castor, Pollux, Mizar, Algol, Albireo, Capella, Spica, Antares, Sirius
    twin: ["Вега", "Кастор", "Поллукс", "Мицар", "Алголь", "Альбирео", "Капелла", "Спика", "Антарес", "Сириус"],

    // Sputnik, Wostok, Gemini, Apollo, Sojus, Voyager, Galileo, Cassini, Rosetta, Hubble
    yard: ["Спутник", "Восток", "Джемини", "Аполлон", "Союз", "Вояджер", "Галилео", "Кассини", "Розетта", "Хаббл"],

    // Maia, Elektra, Taygeta, Merope, Alkione, Kelaino, Asterope, Atlas, Plejone, Aldebaran
    cradle: ["Майя", "Электра", "Тайгета", "Меропа", "Альциона", "Келено", "Астеропа", "Атлас", "Плейона", "Альдебаран"],

    // Styx, Nyx, Hydra, Kerberos, Charon, Lethe, Erebos, Orkus, Hades, Sagittarius
    hole: ["Стикс", "Никта", "Гидра", "Кербер", "Харон", "Лета", "Эреб", "Орк", "Аид", "Стрелец"],
  },

  // Die Planeten der weiteren Sektoren heißen nach Anfang und Ende: "Вел" und "ора" wird "Велора" (Velora)
  // Vel, Tar, Om, Kest, Zeph, Il, Mir, Ard, Cor, Drak, El, Fen, Gal, Hel, Ir, Jor, Cas, Lun, Mor, Nar, Orv, Pal,
  // Quor, Rhun, Sol, Thal, Um, Vor, Xan, Zor
  planetHeads: [
    "Вел", "Тар", "Ом", "Кест", "Зеф", "Ил", "Мир", "Ард", "Лор", "Драк", "Эл", "Фен", "Гал", "Хел", "Ир", "Йор",
    "Кас", "Лун", "Мор", "Нар", "Орв", "Пал", "Квор", "Рун", "Сол", "Тал", "Аст", "Вор", "Ксел", "Зор",
  ],

  // ara, ea, idon, ix, ora, une, ios, anth, eris, ula, ion, ameda, yra, us, oria, enta, ados, ella, ivar, aris, omir,
  // eon
  planetTails: [
    "ара", "ея", "идон", "икс", "ора", "уна", "иос", "ант", "ерис", "ула", "ион", "амеда", "ира", "ус", "ория",
    "ента", "адос", "елла", "ивар", "арис", "омир", "еон",
  ],

  earth: "Земля", // Erde
  sectorDone: sector => `${sector}: всё изучено!`, // … erkundet!
  sectorNext: sector => `Дальше: ${sector}`, // Als Nächstes: …
  map: "Звёздная карта", // Sternkarte
  book: "Бортжурнал", // Logbuch
  bookNote: "Нажми на сектор и пролети над ним ещё раз.", // Tippe auf einen Sektor und flieg noch einmal darüber.
  bookEmpty: "Сюда попадёт каждая пройденная планета.", // Jeder geschaffte Planet wird hier eingetragen.
  beenThere: "Уже изучено", // Schon besucht
  noEnd: "А дальше тебя ждут всё новые секторы.", // Dahinter warten immer neue Sektoren.
  planetsN: n => word(n, ["планета пройдена", "планеты пройдены", "планет пройдено"]), // Planeten besucht
  visitedN: n => many(n, ["планета пройдена", "планеты пройдены", "планет пройдено"]), // … Planeten besucht
  visitedOf: (n, all) => `пройдено ${n} из ${all}`, // … von … besucht
  fromStage: n => `с уровня ${num(n)}`, // ab Stufe …
  stonesN: n => word(n, ["камень собран", "камня собрано", "камней собрано"]), // Steine geräumt
  longestChain: "Самая длинная цепочка", // Längste Kette
  toNow: "К текущей планете", // Zum aktuellen Planeten
  freeShort: "Свободно", // Freies Spiel

  // … Punkte mit … Zügen. [Neuer Rekord, bisher waren es …!] [Mit gekauften Extras zählt es nicht als
  // Rekord.]
  freeDone: (score, moves, old, bought) => {
    const record = old ? ` Новый рекорд, раньше было ${old}!` : "";
    const helped = bought ? " С купленными бонусами это не рекорд." : "";
    return `${T.pts(score)} за ${T.moves(moves)}.${record}${helped}`;
  },

  logged: name => `Новое в бортжурнале: ${name}`, // Neu im Logbuch: … (Planet geschafft)
  riddleDone: "Загадка решена!", // Rätsel gelöst!
  tankEmpty: "Топливо закончилось", // Der Tank ist leer

  // Karte vor einem Level, in dem etwas zum ersten Mal vorkommt
  news: "Новое на этом уровне", // Neu in diesem Level

  gotIt: "Поехали", // Los geht’s

  yourLongest: "Твой самый длинный ряд", // Deine längste Reihe (steht nach einem Level über den Steinen)

  // … Züge[ · bester +…] (bester Zug)
  resultLine: player => `${T.moves(player.count)}${player.top ? ` · лучший +${num(player.top)}` : ""}`,
});
