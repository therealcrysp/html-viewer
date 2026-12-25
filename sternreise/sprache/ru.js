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
  raceNote: "Для 2–6 игроков в одной сети Wi‑Fi.", // Für 2 bis 6 Personen im selben WLAN.
  worlds: "Миры", // Welten
  worldsSounds: "Миры и звук", // Welten und Töne
  worldSounds: "Мир и звук", // Welt und Töne
  guest: "Участник", // Mitspieler
  youGuest: "Ты летишь с нами", // Du fliegst mit
  stalls: "На старте", // Am Start (Überschrift über den Mitspielern)
  timeLeft: "Осталось времени", // Restzeit
  pickWorld: "Выбрать мир", // Welt wählen
  movesLabel: "Ходы", // Züge
  longestRow: "Самый длинный ряд", // Längste Reihe
  record: "Рекорд", // Rekord
  bestMove: "Лучший ход", // Bester Zug
  chain: "Цепочка", // Kette

  // Einsetzen: Tippe das Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll.
  shopUse: "Как использовать: нажми на бонус под полем, а потом на камешек, вместо которого он встанет.",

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
  },

  /* ---------- Spielregeln ---------- */
  swap: "Меняй камешки местами", // Steine tauschen

  // Wisch über einen Stein oder tippe zwei Nachbarn nacheinander an.
  // Der Tausch gilt, wenn dabei drei gleiche in einer Linie oder vier im Quadrat liegen.
  // Geht nichts mehr, wird von selbst gemischt.
  swapText: paragraph`
    Проведи пальцем по камешку или нажми по очереди на двух соседей.
    Обмен засчитывается, если получилось три одинаковых в ряд или четыре квадратом.
    Когда ходов больше нет, поле перемешивается само.
  `,

  // Auf dem Weg fliegst du Level für Level nach oben.
  // Jedes Level hat ein eigenes Feld, eigene Aufgaben und einen Tank.
  // Schaffst du es, steigst du eine Stufe auf.
  // Sonst versuchst du es einfach noch einmal.
  rulePath: paragraph`
    Ты летишь по маршруту вверх, уровень за уровнем.
    У каждого своё поле, свои задания и свой бак.
    Справишься — поднимешься на уровень выше.
    Нет — просто попробуй ещё раз.
  `,

  // Treibstoff: Jeder Zug verbraucht 1.
  // Räumst du einen Stein mit Energie ab, bekommst du … zurück.
  // So bleibst du länger im Spiel.
  ruleFuel: paragraph`
    <b>Топливо:</b> каждый ход тратит 1 литр.
    Камешек с энергией возвращает литров: <b data-rule="REFILL"></b>.
    Так можно лететь дольше.
  `,

  // Farbfolge: Räume Gruppen in der gezeigten Reihenfolge der Farben.
  // Andere Gruppen dazwischen schaden nicht.
  ruleCode: paragraph`
    <b>Порядок цветов:</b> убирай группы в том порядке, который показан.
    Другие группы между ними не мешают.
  `,

  // Rätsel: Ab und zu kommt ein festes Feld mit nur wenigen Zügen.
  // Nichts fällt nach, und nur mit den richtigen Zügen verschwindet der ganze Sternenstaub.
  // Beim nächsten Versuch liegt alles wieder genauso da.
  ruleRiddle: paragraph`
    <b>Загадка:</b> иногда попадается готовое поле, а ходов совсем мало.
    Новые камешки не падают, и вся звёздная пыль исчезнет, только если ходить правильно.
    В следующей попытке всё лежит точно так же.
  `,

  // Schwere Level: Jedes fünfte ist schwer, jedes zehnte sehr schwer.
  // Danach wird es erst einmal wieder leichter, aber jede Welle liegt höher als die vorige.
  // Du erkennst sie an den Ringen um den Planeten.
  ruleHard: paragraph`
    <b>Сложные уровни:</b> каждый пятый сложный, каждый десятый очень сложный.
    После них становится легче, но каждая волна выше предыдущей.
    Такие уровни видно по кольцам вокруг планеты.
  `,

  // Freies Spiel: Hier brauchst du keinen Treibstoff, und es kracht öfter als in den Leveln.
  // Neue Steine fallen gern in Schwärmen einer Farbe, und platzt etwas neben einem Extra, zündet es manchmal mit.
  // Was von selbst verschwindet, zählt dafür nur halb.
  // Erreiche dein Punkteziel mit möglichst wenigen Zügen.
  ruleFree: paragraph`
    <b>Свободная игра:</b> топливо здесь не нужно, и взрывается всё чаще, чем на уровнях.
    Новые камешки любят падать стайками одного цвета, а бонус рядом со взрывом иногда срабатывает сам.
    Зато то, что исчезло само, считается вполовину.
    Набери нужные очки за наименьшее число ходов.
  `,

  // Finale: Ist ein Level geschafft, wird jeder übrige Treibstoff zu einem zufälligen Extra irgendwo im Feld.
  // Starke sind selten.
  // Dann zünden alle.
  // Auch sonst zünden am Schluss alle Extras, die noch liegen.
  // Das zählt mit und kann ein Level retten.
  ruleFinale: paragraph`
    <b>Финал:</b> когда уровень пройден, каждый оставшийся литр топлива превращается в случайный бонус где-нибудь
    на поле.
    Сильные попадаются редко.
    Потом все они взрываются.
    В конце игры тоже срабатывают все бонусы, которые ещё лежат.
    Их очки считаются и могут спасти уровень.
  `,

  // Tippe ein Extra unter dem Feld an und dann einen Stein: Dort kommt es hin.
  // Der Stein verschwindet ohne Punkte, einen Zug kostet das nicht.
  // Die Rakete dreht sich beim zweiten Antippen.
  // Für den Rekord im freien Spiel zählen nur Spiele ohne gekaufte Extras, im Wettrennen gibt es sie nicht.
  ruleShop: paragraph`
    Нажми на бонус под полем, а потом на камешек: туда он и встанет.
    Камешек исчезнет без очков, ход на это не тратится.
    Второе нажатие поворачивает ракету.
    В рекорд свободной игры идут только игры без купленных бонусов, а в гонке их нет.
  `,

  obstacles: "Препятствия и особые камешки", // Hindernisse und besondere Steine

  // Alle starten mit demselben Feld.
  // Wer zuerst … hat, gewinnt.
  // Schluss ist, wenn drei im Ziel sind, spätestens nach ….
  // Wer zuerst im Ziel ist, gewinnt.
  // Schluss ist, wenn drei im Ziel sind oder die Zeit um ist.
  // Wer mehrere vor sich hat, bekommt je Zug bis zu 5 Punkte Aufholhilfe.
  ruleRace: paragraph`
    Все начинают с одинаковым полем.
    <span data-room="yes">Кто первым наберёт <b id="rule-goal"></b>, тот победит.
    Гонка заканчивается, когда трое на финише, или через <b id="rule-minutes"></b>.</span>
    <span data-room="no">Побеждает тот, кто первым дойдёт до финиша.
    Гонка заканчивается, когда трое на финише или вышло время.</span>
    Кто отстаёт от нескольких игроков, получает за ход до 5 очков помощи.
  `,

  // Jeder Stein zählt 1 Punkt.
  // Bei vier auf einmal zählt jeder doppelt, ab fünf dreifach.
  // Ein Stein mit Energie bringt … Punkte extra.
  rulePoints: paragraph`
    Каждый камешек даёт 1 очко.
    Если их сразу четыре, каждый считается вдвойне, а от пяти — втройне.
    Камешек с энергией даёт дополнительные очки: <b data-rule="HAY"></b>.
  `,

  // Kette: Passt nach dem Nachrutschen wieder etwas zusammen, zählt die zweite Runde doppelt, die dritte dreifach,
  // höchstens …-fach.
  // Im freien Spiel gilt das nicht.
  ruleChain: paragraph`
    <b>Цепочка:</b> если после падения снова что-то совпало, второй раз считается вдвойне, третий — втройне, но не
    больше чем ×<b data-rule="MAX_FACTOR"></b>.
    В свободной игре этого нет.
  `,

  // Längste Reihe: die meisten gleichen Steine, die auf einmal zusammen verschwunden sind.
  ruleLongest: "<b>Самый длинный ряд:</b> больше всего одинаковых камешков, исчезнувших вместе за один раз.",

  formsExtras: "Фигуры и бонусы", // Formen und Extras

  // Jede Form hinterlässt ein eigenes Extra.
  // Tippe es an oder tausche es mit einem Nachbarn.
  ruleForms: "Каждая фигура оставляет свой бонус. Нажми на него или поменяй местами с соседом.",

  stronger: "Вместе сильнее", // Zusammen stärker
  mixTwo: "Поменяй местами два бонуса:", // Tausche zwei Extras miteinander:

  // Regenbogen macht aus einer ganzen Farbe das andere Extra.
  // Zwei Regenbogen räumen alles ab.
  mixRainbow: "<b>Радуга</b> превращает целый цвет во второй бонус. Две радуги убирают всё.",

  // Komet bringt das andere Extra gleich an zwei Ziele.
  // Zwei Kometen fliegen zu dritt los.
  mixComet: "<b>Комета</b> доставляет второй бонус сразу в два места. Из двух комет получаются три.",

  // Rakete, Bombe, Laser und Nova treffen gemeinsam einen viel größeren Bereich.
  mixRest: "<b>Ракета, бомба, лазер и вспышка</b> вместе накрывают гораздо больше места.",

  // Der öffentliche Server 0.peerjs.com vermittelt beim Beitreten.
  // Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
  // Namen, Züge und Punkte gehen direkt von Gerät zu Gerät.
  serverNote: paragraph`
    Войти в комнату помогает открытый сервер 0.peerjs.com.
    Он видит код комнаты и технические данные, например IP-адрес.
    Имена, ходы и очки идут прямо с устройства на устройство.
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

    // Energie: Jeder Zug verbraucht 1 Treibstoff. Räumst du einen Stein mit Energie ab, bekommst du 3 zurück.
    energy: ["Энергия", "Каждый ход тратит 1 литр топлива. Убери камешек с энергией — и получишь 3 литра обратно."],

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

    // Schleim: Räume direkt daneben etwas ab.
    // Triffst du ihn in einem Zug nicht, verschluckt er einen weiteren Stein.
    slime: [
      "Слизь",
      paragraph`
        Убери что-нибудь рядом с ней.
        Если за ход её не задеть, она проглотит ещё один камешек.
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

    // Frostling: Jeder Treffer kostet ihn einen Eiszacken, dann springt er davon.
    // Wo er saß, bleibt ein eingefrorener Stein zurück.
    imp: [
      "Ледышка",
      paragraph`
        Каждое попадание сбивает с неё одну сосульку, и она отпрыгивает.
        Там, где она сидела, остаётся замёрзший камешек.
      `,
    ],

    // Rätsel: Wenige Züge, und nichts fällt nach. Sammle den ganzen Sternenstaub ein.
    riddle: ["Загадка", "Ходов мало, и новые камешки не падают. Собери всю звёздную пыль."],
  },

  // Formen in den Regeln und was ihr Extra macht
  shapes: {
    // Quadrat: räumt seine Nachbarn und fliegt dann irgendwohin, wo er noch einmal einschlägt.
    "%": ["Квадрат", "убирает соседей, а потом летит куда-нибудь и взрывается ещё раз."],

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
  tips: "Подсказка: камешки подпрыгивают", // Hilfe durch wackelnde Steine
  fieldLabel: n => `Игровое поле ${n} на ${n} камешков`, // Spielfeld mit … mal … Steinen

  // [Sammle … Punkte. ]Tausche zwei Nachbarn, bis drei gleiche in einer Linie oder vier im Quadrat liegen.
  hint: goal =>
    `${goal ? `Набери ${T.pts(goal)}. ` : ""}Меняй соседей местами, чтобы вышло три одинаковых в ряд или четыре квадратом.`,

  // Namen der Extras
  names: {
    "-": "Ракета", // Rakete
    "|": "Ракета", // Rakete
    "*": "Бомба", // Bombe
    "@": "Радуга", // Regenbogen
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
    "@": ["радугу", "радуги", "радуг"], // Regenbogen / Regenbogen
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

  fuel: "Топливо", // Treibstoff
  fuelUnit: " л топлива", // Treibstoff (hinter der Zahl im Tank)
  fuelN: n => `${num(n)} л топлива`, // … Treibstoff
  moves: n => many(n, ["ход", "хода", "ходов"]), // Zug / Züge
  movesUnit: n => ` ${word(n, ["ход", "хода", "ходов"])}`, // [Zug | Züge] (hinter der Zahl der übrigen Züge in einem Rätsel)
  riddle: "Загадка", // Rätsel

  // Sammle mit … Zügen den ganzen Sternenstaub ein.
  riddleTask: moves => `Собери всю звёздную пыль за ${T.moves(moves)}.`,

  // [Längste Reihe: … Steine | Längste Reihe: noch keine]
  longestLabel: n =>
    n ? `Самый длинный ряд: ${many(n, ["камешек", "камешка", "камешков"])}` : "Самый длинный ряд: пока нет",

  noMove: "Ходов больше нет", // Kein Zug mehr
  mixing: "Перемешиваем камешки", // Die Steine werden gemischt
  onceMore: "Ещё раз", // Nochmal (nach einem verlorenen Level)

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
  placed: kind => `Взорви ${kind === "x" ? "его" : "её"}, когда захочешь: нажми или поменяй местами.`,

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

  // Geschafft! … Punkte mit … Zügen. [Neuer Rekord, bisher waren es …!] [Mit gekauften Extras zählt es nicht als
  // Rekord.]
  freeDone: (score, moves, old, bought) => {
    const record = old ? ` Новый рекорд, раньше было ${old}!` : "";
    const helped = bought ? " С купленными бонусами это не рекорд." : "";
    return `Получилось! ${T.pts(score)} за ${T.moves(moves)}.${record}${helped}`;
  },

  // Stufe … geschafft! / [… Treibstoff wurden zu Extras. | 1 Treibstoff wurde zu Extras.]
  levelDone: (stage, spare) => {
    const title = `Уровень ${num(stage)} пройден!`;
    return spare ? `${title}\n${num(spare)} л топлива — это новые бонусы.` : title;
  },

  riddleDone: stage => `Уровень ${num(stage)} пройден!\nЗагадка решена.`, // Stufe … geschafft! / Rätsel gelöst.

  // Noch nicht gelöst. / Auf … Feldern liegt noch Sternenstaub.
  // (left: Felder, auf denen noch Sternenstaub liegt)
  riddleLost: left => `Пока не решено.\nПыль осталась: ${many(left, ["клетка", "клетки", "клеток"])}.`,

  // Karte vor einem Level, in dem etwas zum ersten Mal vorkommt
  news: "Новое на этом уровне", // Neu in diesem Level

  gotIt: "Поехали", // Los geht’s

  // [Der Treibstoff ist leer. | Hier geht nichts mehr.] / Es fehlt noch: ….
  // (Was noch gefehlt hat)
  levelLost: (goals, blocked) => {
    const texts = {
      color: goal =>
        many(
          goal.need,
          {d: ["звезда", "звезды", "звёзд"], f: ["планета", "планеты", "планет"], g: ["капля", "капли", "капель"]}[
            goal.what
          ] || T.piles[goal.what],
        ),
      score: goal => T.pts(goal.need),
      block: goal => many(goal.need, ["блок", "блока", "блоков"]),
      code: goal => many(goal.need, ["группа", "группы", "групп"]),
      energy: goal => many(goal.need, ["заряд энергии", "заряда энергии", "зарядов энергии"]),
      form: goal =>
        many(goal.need, [T.names[FORM_KIND[goal.what]].toLowerCase(), ...T.forms[FORM_KIND[goal.what]].slice(1)]),
      pod: goal => many(goal.need, ["капсула", "капсулы", "капсул"]),
      slime: () => "слизь",
      dust: () => "звёздная пыль",
      frost: goal => many(goal.need, ["замёрзший камешек", "замёрзших камешка", "замёрзших камешков"]),
      core: goal => many(goal.need, ["генератор", "генератора", "генераторов"]),
      imp: goal => `ледышки, ${many(goal.need, ["попадание", "попадания", "попаданий"])}`,
    };
    return `${blocked ? "Ходить больше некуда." : "Бак пуст."}\nОсталось: ${goals.map(goal => texts[goal.type](goal)).join(", ")}.`;
  },

  // … Züge[, bester: … Punkte]
  resultLine: player => `${T.moves(player.count)}${player.top ? `, лучший: ${T.pts(player.top)}` : ""}`,
});
