"use strict";
/* TEXTE VON BLITZBIRNE, RUSSISCH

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
   in index.html bei STANDARD und in blitzbirne/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Шустрая груша", // Blitzbirne
  logo: ["Шустрая", "груша"], // Blitz / birne (Schriftzug, zwei Zeilen)

  /* ---------- Startseite ---------- */
  solo: "Один игрок", // Allein
  soloNote: "Улучшай своё время или тренируйся.", // Jage deine Bestzeit oder übe einzeln.
  soloBest: (time, n) => `Лучшее время ${time}, мини-игр: ${n}`, // Bestzeit … für … Minispiele
  race: "Вместе", // Zusammen
  raceNote: "Для 2–6 игроков, лучше в одной сети Wi‑Fi.", // Für 2 bis 6 Personen, am besten im selben WLAN.
  guest: "Участник", // Mitspieler
  youGuest: "Ты играешь с нами", // Du spielst mit
  stalls: "В игре", // Mit dabei (Überschrift über den Mitspielern)

  // Figuren
  pets: {
    banane: "Банан", // Banane
    tomate: "Помидор", // Tomate
    karotte: "Морковка", // Karotte
    avocado: "Авокадо", // Avocado
    aubergine: "Баклажан", // Aubergine
    ananas: "Ананас", // Ananas
  },

  /* ---------- Allein ---------- */
  lengthAsk: "Сколько мини-игр?", // Wie viele Minispiele?

  // Deine Bestzeit für … Minispiele: … / Für … Minispiele hast du noch keine Bestzeit.
  bestFor: (n, time) => (time ? `Твоё лучшее время за ${n} мини-игр: ${time}` : `За ${n} мини-игр рекорда пока нет.`),

  gamesN: n => many(n, ["мини-игра", "мини-игры", "мини-игр"]), // … Minispiele
  startRound: "Начать раунд", // Runde starten
  againstClock: n => `${T.gamesN(n)} на время!`, // … Minispiele gegen die Uhr! (vor dem Start)
  endless: "На выносливость", // Ausdauer
  endlessNote: "Три жизни, каждая ошибка отнимает одну. Как далеко зайдёшь?", // Drei Leben, jeder Fehler kostet eins. Wie weit kommst du?
  bestFar: n => `Твой рекорд: ${T.gamesN(n)}`, // Dein Bestwert: … Minispiele
  noFar: "Рекорда пока нет.", // Du hast noch keinen Bestwert.
  endlessGo: "Поехали", // Loslegen
  endlessSay: "Три жизни — и как можно дальше!", // Drei Leben, so weit du kommst! (vor dem Start)
  livesN: n => many(n, ["жизнь", "жизни", "жизней"]), // … Leben (unter den Herzen)
  practise: "Тренировка", // Einzeln üben
  practiseNote: "Выбери мини-игру и играй сколько хочешь.", // Tippe ein Minispiel an und spiel es, so oft du willst.

  /* ---------- Runde des Tages ----------
     Diese Texte ersetzen die gleichnamigen aus gemeinsam/sprache. */
  dailyTitle: "Раунд дня", // Runde des Tages
  dailyShort: "Раунд дня", // Tagesrunde (auf dem Kalenderblatt)
  dailyReward: () => "Пять мини-игр, сегодня у всех одинаковые.", // Fünf Minispiele, heute für alle dieselben.
  dailyNoStreak: "Пройди раунд и начни серию.", // Schaff die Runde und beginne eine Serie.
  dailyStamp: day => `${day}-е число, пройдено`, // …., geschafft (für die Vorlesefunktion)
  dailyBest: time => `Твоё лучшее время сегодня: ${time}`, // Deine Bestzeit heute: …
  building: "Сейчас начнём…", // Gleich geht es los …
  onceMore: "Ещё раз", // Noch einmal

  /* ---------- Lobby ---------- */
  lengthLabel: "Мини-игры", // Minispiele
  pranksLabel: "Шалости", // Streiche
  summary: race => `${T.gamesN(race.goal)}, шалости ${race.pranks ? "включены" : "выключены"}.`, // …, [mit Streichen | ohne Streiche].

  /* ---------- Im Rennen ---------- */
  gameLabel: "Мини-игра", // Minispiel
  solved: "пройдено", // geschafft
  time: "Время", // Zeit
  slipsLabel: "Ошибки", // Fehler
  firstOf: n => `Кто первым пройдёт все ${n}, победит!`, // Wer zuerst alle … schafft, gewinnt! (vor dem Start)
  slips: n => (n ? many(n, ["ошибка", "ошибки", "ошибок"]) : "без ошибок"), // … Fehler | ohne Fehler
  placeOf: (n, all) => `${n} из ${all}`, // … von …
  option: n => `Ответ ${n}`, // Antwort … (zum Vorlesen)
  yourTurn: "Теперь ты!", // Jetzt du!
  tapToGo: "Нажми — и вперёд", // Tippen und los (unter der Aufgabe)
  goAgain: "Ещё попытка", // Neuer Versuch
  // Zack! / Bäm! / Läuft! / Stark! / Wow! / Genial! / Blitzschnell! / Sauber!
  cheers: ["Бац!", "Бум!", "Отлично!", "Сильно!", "Вау!", "Гениально!", "Молния!", "Чисто!"],
  // Hoppla! / Autsch! / Daneben! / Nö! / Knapp vorbei! / Uiuiui! / Falsch!
  oops: ["Ой!", "Ай!", "Мимо!", "Не-а!", "Чуть-чуть!", "Ой-ой-ой!", "Неверно!"],

  home: place => (place ? `Готово, место: ${place}!` : "Готово!"), // Fertig, Platz …!
  othersRun: "Остальные ещё играют.", // Die anderen spielen noch.
  whyGoal: n => `Первым прошёл все мини-игры: ${n}.`, // Als Erstes alle … Minispiele geschafft.
  whyTime: "Время вышло, побеждает тот, кто прошёл больше мини-игр.", // Die Zeit ist um, die meisten Minispiele zählen.
  resultLine: p => `${p.finish ? T.clockTime(p.time) : T.placeOf(p.score, p.goal)} · ${T.slips(p.count)}`,
  clockTime: seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")} мин`,

  /* ---------- Am Ende einer Runde allein ---------- */
  roundDone: "Готово!", // Geschafft!
  newBest: "Новый рекорд!", // Neue Bestzeit!
  bestWas: time => `Твоё лучшее время: ${time}`, // Deine Bestzeit: …
  freshRound: "Начать заново", // Neu starten
  toOverview: "Назад к обзору", // Zurück zur Übersicht
  livesGone: "Вот и всё!", // Das war’s! (Ausdauer, kein neuer Bestwert)
  newFar: "Новый рекорд!", // Neuer Bestwert!
  giveUpFar: "Закончить? Твой рекорд сохранится.", // Aufhören? Dein Bestwert bleibt gespeichert.
  giveUp: "Прервать раунд? Тогда время не засчитается.", // Runde beenden? Deine Zeit zählt dann nicht.
  stop: "Прервать", // Aufhören

  /* ---------- Streiche ---------- */
  throwIt: "Устроить шалость", // Streich spielen
  throwAt: name => `цель: ${name}`, // trifft …
  streak: n => `Ещё ${n} без ошибок — и шалость`, // Noch … ohne Fehler bis zum Streich
  thrown: name => `Прямо в цель: ${name}!`, // Volltreffer bei …!

  // Was die Getroffenen lesen
  hitBy: {
    cake: name => `${name} бросает в тебя торт!`, // … wirft dir eine Torte zu!
    ducks: name => `${name} присылает уток!`, // … schickt dir die Enten!
    jelly: name => `Желе от игрока ${name}!`, // Wackelpudding von …!
    tiny: name => `${name} тебя уменьшает!`, // … schrumpft dich!
    flip: name => `${name} всё переворачивает!`, // … stellt dich auf den Kopf!
    mirror: name => `Зеркало от игрока ${name}!`, // … hält dir den Spiegel vor!
    bubbles: name => `${name} пускает пузыри!`, // … pustet Seifenblasen!
  },

  wipeIt: "Сотри крем!", // Wisch die Sahne weg!

  /* ---------- Minispiele ----------
     Erst der Name, dann die Aufgabe. | zeigt, wo ein langer Name umbrechen darf, zu sehen ist es nicht. */
  games: {
    // Schäfchen zählen: Zähl nur die Schafe!
    sheep: ["Считаем овец", "Считай только овечек!"],
    // Beinsalat: Wie viele Beine sind das?
    legs: ["Чьи ноги?", "Сколько здесь всего ног?"],
    // Kleingeld: Bezahle genau den Preis!
    coins: ["Без сдачи", "Заплати ровно столько, сколько стоит!"],
    // Sockenpaar: Finde die zwei gleichen Socken!
    socks: ["Пара носков", "Найди два одинаковых носка!"],
    // Steckbrief: Wen sucht die Polizei?
    wanted: ["Розыск", "Кого ищет полиция?"],
    // Ausreißer: Welche Ente ist anders?
    odd: ["Белая ворона", "Какая утка не такая, как все?"],
    // Schattenspiel: Wem gehört der Schatten?
    shadow: ["Театр теней", "Чья это тень?"],
    // Im Dunkeln: Leuchte mit dem Finger und finde 3 Katzen!
    cats: ["В темноте", "Свети пальцем и найди 3 кошек!"],
    // Hütchenspiel: Wo sind die Kirschen?
    cups: ["Напёрстки", "Где вишни?"],
    // Was fehlt? Merk dir alles! Was ist danach weg?
    gone: ["Что пропало?", "Запомни всё! Чего потом не станет?"],
    // Tierchor: Hör zu und sing nach!
    choir: ["Хор зверей", "Слушай и повторяй!"],
    // Mückenplage: Klatsch alle Mücken! Aber keinen Marienkäfer.
    flies: ["Комары", "Прихлопни всех комаров! Но не божью коровку."],
    // Gruppenfoto: Drück ab, wenn alle in die Kamera schauen!
    photo: ["Общее фото", "Снимай, когда все смотрят в камеру!"],
    // Dicke Luft: Pump den Ballon in den Ring und halte ihn dort!
    pump: ["Надуй шар", "Накачай шар до кольца и удержи его там!"],
    // Hüpf rüber: Bring den Frosch heil über die Straße!
    frog: ["Через дорогу", "Переведи лягушку через дорогу!"],
    // Toastregen: Fang 5 Toasts mit dem Teller!
    toast: ["Дождь из тостов", "Поймай тарелкой 5 тостов!"],
    // Farbensalat: Welche Farbe hat die Schrift?
    ink: ["Путаница цветов", "Какого цвета буквы?"],
    // Wippe: Wer ist schwerer?
    scales: ["Качели", "Кто тяжелее?"],
    // Zaubertrank: Misch den Trank aus zwei Farben!
    potion: ["Волшебное зелье", "Смешай зелье из двух цветов!"],
    // Zahlenballons: Lass sie platzen, die kleinste Zahl zuerst!
    balloons: ["Шары с числами", "Лопай шары, начиная с меньшего числа!"],
    // Wie spät? Finde die richtige Uhr!
    clock: ["Который час?", "Найди нужные часы!"],
    // Nimmersatt: Was frisst die Raupe als Nächstes?
    train: ["Обжора", "Что гусеница съест дальше?"],
    // Buchstabensuppe: Buchstabiere, was du siehst!
    letters: ["Буквенный суп", "Составь слово по картинке!"],
    // Burger, bitte! Stapel ihn wie auf dem Zettel, von unten nach oben!
    burger: ["Один бургер!", "Собери его как на листке, снизу вверх!"],
    // Fensterputzer: Wisch das Fenster sauber!
    window: ["Мойщик окон", "Протри окно дочиста!"],
    // Mäusejagd: Zieh die Maus zum Käse!
    maze: ["Мышка в лабиринте", "Доведи мышку до сыра!"],
    // Wasser marsch! Dreh die Rohre, bis die Wanne vollläuft!
    pipes: ["Дай воду!", "Крути трубы, пока вода не дойдёт до ванны!"],
    // Kabelsalat: Welcher Stecker gehört zur Lampe?
    cables: ["Клубок проводов", "Какая вилка от лампы?"],
    // Futterzeit: Nur Essbares ins Maul, der Rest in die Tonne!
    hungry: ["Кормёжка", "Еду — в рот, остальное — в бак!"],
    // Nächster Halt: Wie viele sitzen am Ende im Bus?
    bus: ["Остановка", "Сколько пассажиров осталось в автобусе?"],
    // Zugedeckt: Merk dir, was wo liegt!
    where: ["Где что?", "Запомни, что где лежит!"],
    // Puzzleteil: Welches Teil passt in die Lücke?
    puzzle: ["Кусочек пазла", "Какого кусочка не хватает?"],
    // Brückenbau: Halte gedrückt, bis die Brücke genau passt!
    bridge: ["Мостик", "Держи палец, пока мост не станет нужной длины!"],
    // Pfannkuchenturm: Tippe im richtigen Moment und stapel 5!
    pancakes: ["Гора блинов", "Нажимай вовремя и сложи 5 блинов!"],
    // Schmetterling: Tippe, bis beide Flügel gleich sind!
    butterfly: ["Бабочка", "Нажимай, пока крылья не станут одинаковыми!"],
    // Pfeilchaos: Wisch dem Pfeil nach! Pinke meinen das Gegenteil.
    arrows: ["Стрелки", "Веди пальцем по стрелке! Розовые — наоборот."],
    // Karottenpost: Zieh zurück und schieß dem Hasen Karotten zu!
    sling: ["Морковка зайцу", "Оттяни и запусти морковку зайцу!"],
    // Kitzelmonster: Kitzel es, bis es umfällt!
    tickle: ["Щекотка", "Щекочи монстра, пока он не упадёт!"],
  },

  howMany: "Сколько?", // Wie viele? (nachdem die Schafe durch sind)

  // Steckbrief
  wantedTitle: "Розыск", // Gesucht
  clue: {
    eyes: n => many(n, ["глаз", "глаза", "глаз"]), // … Augen
    // Hörner, Fühler, Zylinder, Schleife
    top: { horns: "рога", feelers: "усики", hat: "цилиндр", bow: "бантик" },
    // spitze Zähne, Zunge raus, breites Grinsen, kleiner Mund
    jaw: { fangs: "острые клыки", tongue: "высунут язык", grin: "широкая улыбка", tiny: "маленький рот" },
  },

  // Wippe
  scalesTask: { heavy: "Кто самый тяжёлый?", light: "Кто самый лёгкий?" }, // Wer ist am [schwersten | leichtesten]?

  // Farben als Wörter, geschrieben in einer anderen Farbe
  colors: { red: "Красный", blue: "Синий", yellow: "Жёлтый", white: "Белый" }, // Rot, Blau, Gelb, Weiß

  // Zaubertrank: die gewünschten Farben und die Flaschen
  // Orange, Grün, Lila, Rosa, Hellblau
  brews: { orange: "Оранжевое", green: "Зелёное", violet: "Фиолетовое", pink: "Розовое", sky: "Голубое" },
  juices: { red: "Красный", yellow: "Жёлтый", blue: "Синий", white: "Белый" }, // Rot, Gelb, Blau, Weiß

  // Uhrzeit: volle Stunde und Viertelstunden (0 bis 3)
  // Welche Uhr zeigt [… Uhr | Viertel nach … | halb … | Viertel vor …]?
  clockTask: (hour, quarter) => {
    const names = ["двенадцать", "час", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять"];
    names.push("одиннадцать");
    const parts = ["двенадцатого", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого"];
    parts.push("восьмого", "девятого", "десятого", "одиннадцатого");
    const now = names[hour % 12];
    const next = (hour + 1) % 12;
    const full = hour % 12 === 1 ? "ровно час" : `ровно ${now}`;
    const time = [full, `четверть ${parts[next]}`, `половина ${parts[next]}`, `без четверти ${names[next]}`][quarter];
    return `На каких часах ${time}?`;
  },

  // Buchstabensuppe: Wörter in Großbuchstaben, höchstens 7 lang
  spell: {
    cat: "КОШКА", // Katze
    dog: "СОБАКА", // Hund
    mouse: "МЫШКА", // Maus
    frog: "ЛЯГУШКА", // Frosch
    sheep: "ОВЦА", // Schaf
    hen: "КУРИЦА", // Huhn
    fox: "ЛИСА", // Fuchs
    rabbit: "ЗАЯЦ", // Hase
    apple: "ЯБЛОКО", // Apfel
    banana: "БАНАН", // Banane
    pizza: "ПИЦЦА", // Pizza
    cherry: "ВИШНЯ", // Kirsche
    duck: "УТКА", // Ente
    umbrella: "ЗОНТ", // Schirm
    fish: "РЫБА", // Fisch
    spider: "ПАУК", // Spinne
    hammer: "МОЛОТОК", // Hammer
    soap: "МЫЛО", // Seife
  },

  // Beschriftungen zum Vorlesen
  shutter: "Спуск", // Auslöser
  pumpIt: "Качать", // Pumpen
  hop: "Прыгнуть", // Springen
  dropIt: "Уронить", // Fallen lassen
  binIt: "В мусорный бак", // In die Tonne
  eatIt: "В рот", // Ins Maul

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags. */
  guide: {
    play: {
      title: "Как играть", // So geht’s
      // Alle bekommen dieselben Minispiele in derselben Reihenfolge, jeder auf seinem eigenen Handy.
      same: "У всех одни и те же мини-игры в одном порядке, каждый играет на своём телефоне.",
      read: "Прочитай задание. Нажми на экран — и сразу начинай.", // Lies kurz die Aufgabe. Mit einem Tipp geht es sofort los.

      // Vertan? Nach einer kleinen Zwangspause bekommst du eine neue Aufgabe. Jeder weitere Fehler dauert länger.
      slip: "Ошибка? После короткой паузы будет новое задание. С каждой ошибкой пауза длиннее.",

      // Wer zuerst alle Minispiele schafft, gewinnt. Schluss ist, wenn drei fertig sind.
      win: "Кто первым пройдёт все мини-игры, тот победил. Гонка заканчивается, когда готовы трое.",
    },

    solo: {
      // Allein spielst du gegen die Uhr. Für 5, 7, 10 und 15 Minispiele gibt es je eine Bestzeit.
      best: "В одиночку ты играешь на время. Для 5, 7, 10 и 15 мини-игр рекорд свой.",
      // Jeden Tag gibt es eine Runde aus fünf Minispielen, für alle dieselbe. Der Kalender zählt deine Serie.
      daily: "Каждый день новый раунд из пяти мини-игр, у всех одинаковый. Календарь считает твою серию.",
      // Bei der Ausdauer kommen die Minispiele ohne Ende. Nach drei Fehlern ist Schluss.
      endless: "На выносливость мини-игры идут без конца. После трёх ошибок игра окончена.",
      practise: "В разделе «Тренировка» можно попробовать каждую мини-игру.", // Unter „Einzeln üben“ kannst du jedes Minispiel ausprobieren.
    },

    pranks: {
      title: "Шалости", // Streiche
      // Drei Minispiele hintereinander ohne Fehler, und du darfst jemandem einen Streich spielen.
      earn: "Три мини-игры подряд без ошибок — и можно устроить кому-нибудь шалость.",
      aim: "Она всегда достаётся тому, кто впереди.", // Er trifft immer den, der gerade am weitesten ist.
      cake: "Торт: сотри крем, иначе ничего не видно.", // Torte: Wisch die Sahne weg, sonst siehst du nichts.
      // Enten, Pudding, Seifenblasen, Spiegel, Kopfstand und Schrumpfstrahl gehen nach ein paar Sekunden von selbst vorbei.
      rest: "Утки, желе, мыльные пузыри, зеркало, переворот и уменьшающий луч через несколько секунд проходят сами.",
    },
  },

  // Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
  // Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
  // Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
  // Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
  // Namen, Spielstände und Streiche gehen verschlüsselt von Gerät zu Gerät.
  serverNote: paragraph`
    При игре вместе войти в комнату помогает открытый сервер 0.peerjs.com.
    Он видит код комнаты и технические данные, например IP-адрес.
    Если устройства не сразу находят друг друга, помогает сервер Cloudflare, он видит только IP-адрес.
    Только если включить «Соединяться через сервер», игра идёт через серверы HiveMQ или EMQX.
    Имена, результаты и шалости идут с устройства на устройство в зашифрованном виде.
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
});
