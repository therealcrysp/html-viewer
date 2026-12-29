"use strict";
/* GEMEINSAME TEXTE ALLER SPIELE, RUSSISCH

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
   in index.html bei STANDARD und in angaben.js jedes Spiels, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  and: "и", // und (verbindet Aufzählungen)
  pts: n => many(n, ["очко", "очка", "очков"]), // Punkt / Punkte (Punkte mit Zahl)
  minutes: n => many(n, ["минута", "минуты", "минут"]), // Minute / Minuten (Dauer: … Minuten)
  within: n => many(n, ["минуту", "минуты", "минут"]), // Minute / Minuten (nach … Minuten)
  seconds: n => `${n} с`, // … s
  placeName: (first, second) => agree(first, second), // Lindenhof (Namen von Gegenden und Sektoren aus zwei Teilen)
  nextUp: "Дальше", // Als Nächstes

  /* ---------- Startseite und Beitreten ---------- */
  back: "Назад", // Zurück
  running: "Твоя гонка ещё идёт", // Dein Rennen läuft noch
  playOn: "Продолжить", // Weiterspielen
  dropRace: "Бросить гонку", // Rennen verwerfen
  rulesLink: "Правила", // Spielregeln
  allGames: "Все игры", // Alle Spiele
  whoAreYou: "Кто ты?", // Wer bist du?
  host: "Ведущий", // Spielleiter
  hostNote: "Ты открываешь гонку и тоже играешь.", // Du eröffnest das Rennen und spielst mit.
  guestNote: "Тебе дали код.", // Du hast einen Code bekommen.
  youHost: "Ты ведущий", // Du bist Spielleiter
  yourName: "Твоё имя", // Dein Name
  yourPet: "Твой герой", // Deine Figur
  hostCode: "Код от ведущего", // Code vom Spielleiter
  join: "Войти", // Mitspielen
  openRace: "Открыть гонку", // Rennen eröffnen
  sameWifi: "Лучше всем быть в одной сети Wi‑Fi.", // Am besten seid ihr alle im selben WLAN.
  connectHelp: "Помощь с подключением", // Hilfe beim Verbinden
  badCode: "Код состоит из 4 цифр.", // Der Code besteht aus 4 Ziffern.

  // Dieser Browser unterstützt keine Direktverbindungen.
  noRtc: "Этот браузер не умеет соединять устройства напрямую.",

  // Rennen verwerfen?
  // Du bist der Spielleiter, ohne dich können die anderen es nicht zu Ende bringen.
  dropHost: "Бросить гонку? Ты ведущий, без тебя остальные не смогут её закончить.",

  dropGuest: "Бросить гонку? Вернуться уже не получится.", // Rennen verwerfen? Du kannst dann nicht mehr zurück.

  /* ---------- Lobby ---------- */
  lost: "Связь прервалась…", // Verbindung unterbrochen …
  searching: "Ищем комнату…", // Lobby wird gesucht …
  asked: "Подожди, пока ведущий тебя впустит", // Warte, bis dich der Spielleiter reinlässt
  yourRace: "Твоя гонка", // Dein Rennen
  opening: "Открываем гонку…", // Rennen wird eröffnet …
  youreIn: "Ты в игре!", // Du bist dabei!
  code: code => `Код ${code}`, // Code …

  // Diesen Code geben die anderen ein. Lass das Spiel offen, bis alle da sind.
  codeNote: "Остальные вводят этот код. Держи игру открытой, пока все не войдут.",

  invited: "Тебя пригласили!", // Du bist eingeladen!
  invite: "Пригласить", // Einladen

  // Mit der Kamera scannen und im Browser mitspielen, ganz ohne Code.
  inviteNote: "Наведи камеру и играй прямо в браузере, код вводить не нужно.",

  qrLabel: "QR-код для входа в игру", // QR-Code zum Mitspielen
  sendLink: "Отправить ссылку", // Link verschicken
  copyLink: "Скопировать ссылку", // Link kopieren
  linkCopied: "Ссылка скопирована", // Link kopiert
  // Klappt es nicht, schalte dort vorher „Über Server verbinden“ ein. (Zusatz, wenn das beim Spielleiter an ist)
  inviteServer: "Если не выходит, включи там заранее «Соединяться через сервер».",

  inviteText: "Сыграем? Нажми на ссылку, и ты в игре.", // Spiel mit! Tippe auf den Link, dann bist du gleich dabei.
  joined: names => `В игре: ${listed(names)}`, // Dabei: …
  nobodyYet: "Пока никто не вошёл.", // Noch ist niemand dabei.

  readyNote: "Нажми «Готово», когда можно начинать.", // Tippe auf „Bereit“, wenn es für dich losgehen kann.
  hostWillStart: "Гонку начнёт ведущий.", // Der Spielleiter startet das Rennen.
  wantsIn: name => `${name || "Кто-то"} хочет играть`, // … möchte mitspielen (in der Lobby)
  refuse: "Отказать", // Ablehnen
  admit: "Впустить", // Zulassen
  free: "свободно", // frei
  offline: "нет связи", // nicht verbunden
  you: "ты", // du
  ready: "готово", // bereit (unter dem Namen in der Lobby)
  notReady: "ещё ждём", // nicht bereit
  getReady: "Готово", // Bereit (Knopf für alle außer dem Spielleiter)
  imReady: "Готово, ждём начала", // Du bist bereit (derselbe Knopf, nachdem man getippt hat)
  kick: name => `Удалить: ${name}`, // … entfernen
  theRace: "Гонка", // Das Rennen
  moreOptions: "Другие настройки", // Mehr einstellen
  startRace: "Начать гонку", // Rennen starten
  waiting: "Ждём игроков", // Warte auf Mitspieler

  // [Noch … nicht bereit | Warte auf …]
  waitFor: names => (names.length > 1 ? `Ещё не готовы: ${names.length}` : `Ждём: ${names[0]}`),

  leaveLobby: "Выйти из комнаты", // Lobby verlassen
  closeLobby: "Закрыть комнату для всех?", // Lobby für alle schließen?

  // … Minuten oder bis … Punkte. Schwierigkeit …. Feld … × …, [mit | ohne] Extras, [Hilfe nach … Sekunden | ohne
  // Hilfe][, gültige Wörter werden nicht hervorgehoben].
  // (Kurzfassung in der Lobby)
  summary: race => paragraph`
    ${T.minutes(race.minutes)} или до ${num(race.goal)} очков.
    Сложность: ${(T.levels[race.level] || T.levels.mittel).toLowerCase()}.
    Поле ${race.size} × ${race.size},
    ${race.extras ? "с бонусами" : "без бонусов"},
    ${race.tips ? `подсказка через ${race.wait} с` : "без подсказок"}${race.blue === false ? ", верные слова не подсвечиваются" : ""}.
  `,

  player: n => `Игрок ${n}`, // Spieler …

  /* ---------- Verbindung und Fehler ---------- */
  // Dieses Handy erreicht den Vermittlungsserver nicht. Hast du gerade Internet?
  // Auch ein Werbeblocker, ein VPN oder „Privates DNS“ kann 0.peerjs.com sperren.
  noServer: paragraph`
    Этот телефон не может связаться с сервером. Интернет сейчас работает?
    Адрес 0.peerjs.com может закрывать и блокировщик рекламы, VPN или «Персональный DNS».
  `,

  hostGone: "Ведущий больше не отвечает.", // Der Spielleiter ist nicht mehr erreichbar.

  // Was der Suche nach einer Lobby im Weg steht
  // Unter diesem Code ist gerade keine Lobby offen.
  // Stimmt der Code, und ist das Spiel auf dem anderen Handy noch offen?
  noLobby: paragraph`
    Комнаты с таким кодом сейчас нет.
    Код верный? И игра на другом телефоне ещё открыта?
  `,

  // Das andere Handy antwortet nicht. Dort muss das Spiel offen und der Bildschirm an sein.
  silent: "Другой телефон не отвечает. Там должна быть открыта игра и включён экран.",

  // Die Lobby ist da, aber eure Handys finden nicht direkt zueinander.
  // Android: Erlaube Chrome in den Einstellungen des Handys „Geräte in der Nähe“.
  notFound: paragraph`
    Комната есть, но телефоны не могут связаться напрямую.
    Android: разреши Chrome в настройках телефона «Устройства поблизости».
  `,

  // (…: Vermittler ja, Antwort ja, direkt nein 3/2, über Server nein)
  steps: s => paragraph`
    (${s.device}: сервер ${s.server ? "да" : "нет"},
    ответ ${s.host ? "да" : "нет"},
    напрямую нет ${s.mine}/${s.theirs},
    через сервер ${{off: "выключено", hostOff: "там выключено", silent: "нет ответа", no: "нет"}[s.relay]})
  `,

  viaServer: "Соединяться через сервер", // Über Server verbinden

  // Das Spiel läuft dann verschlüsselt über einen fremden Server im Internet, aber nur, wenn es direkt nicht klappt.
  viaServerNote: "Игра идёт в зашифрованном виде через чужой сервер в интернете, но только если напрямую не выходит.",

  // Kommt jemand nicht herein? Das hilft nur, wenn es der Spielleiter und der Mitspieler vorher beide einschalten.
  serverBoth: "Кто-то не может войти? Это поможет, только если заранее включат оба: и ведущий, и другой игрок.",

  // Beim Spielleiter, erst wenn der Schalter bei ihm aus ist, dann, wenn er an ist.
  // Jeweils: niemand hängt, jemand kommt nicht herein und hat den Schalter an, jemand kommt nicht herein und hat ihn aus
  serverHost: [
    [
      // Kommt jemand nicht herein? Dann schaltet das vorher beide ein: du hier und der Mitspieler beim Beitreten.
      "Кто-то не может войти? Тогда заранее включите это оба: ты здесь, а другой игрок при входе.",

      // Gerade kommt jemand nicht herein. Bei ihm ist „Über Server verbinden“ an. Schalte es hier auch ein.
      "Кто-то сейчас не может войти. У него «Соединяться через сервер» включено. Включи и здесь.",

      // Gerade kommt jemand nicht herein. Schaltet „Über Server verbinden“ beide ein: du hier und er auf seinem Handy.
      "Кто-то сейчас не может войти. Включите «Соединяться через сервер» оба: ты здесь, а он на своём телефоне.",
    ],
    [
      // Bei dir ist es an. Wer nicht hereinkommt, muss es beim Beitreten auch einschalten.
      "У тебя это включено. Кто не может войти, должен включить это при входе и у себя.",

      // Gerade verbindet sich jemand über den Server. Bei euch beiden ist alles eingeschaltet.
      "Кто-то сейчас соединяется через сервер. У вас обоих всё включено.",

      // Gerade kommt jemand nicht herein. Er muss „Über Server verbinden“ auf seinem Handy auch einschalten.
      "Кто-то сейчас не может войти. Ему нужно включить «Соединяться через сервер» и на своём телефоне.",
    ],
  ],

  // Beim Beitreten, erst wenn der Schalter hier aus ist, dann, wenn er an ist.
  // Jeweils: Stand beim Spielleiter unbekannt, dort an, dort aus
  serverGuest: [
    [
      // Klappt es nicht? Dann schaltet „Über Server verbinden“ vorher beide ein: du hier und der Spielleiter in seiner Lobby.
      "Не выходит? Тогда заранее включите «Соединяться через сервер» оба: ты здесь, а ведущий в своей комнате.",

      // Beim Spielleiter ist „Über Server verbinden“ schon an. Klappt es nicht, schalte es bei dir auch ein.
      "У ведущего «Соединяться через сервер» уже включено. Если не выходит, включи и у себя.",

      // „Über Server verbinden“ ist bei euch beiden aus. Schaltet es beide ein: du hier und der Spielleiter in seiner Lobby.
      "«Соединяться через сервер» у вас обоих выключено. Включите оба: ты здесь, а ведущий в своей комнате.",
    ],
    [
      // Bei dir ist „Über Server verbinden“ an. Der Spielleiter muss es in seiner Lobby auch einschalten.
      "У тебя «Соединяться через сервер» включено. Ведущему нужно включить это и в своей комнате.",

      // „Über Server verbinden“ ist bei dir und beim Spielleiter an. Mehr müsst ihr nicht umstellen.
      "«Соединяться через сервер» включено и у тебя, и у ведущего. Больше ничего переключать не нужно.",

      // Bei dir ist „Über Server verbinden“ an, beim Spielleiter aus. Er muss es in seiner Lobby einschalten.
      "У тебя «Соединяться через сервер» включено, а у ведущего нет. Ему нужно включить это в своей комнате.",
    ],
  ],

  way: relay => (relay ? "через сервер" : "напрямую"), // über Server, direkt
  ways: list => `Связь: ${list.join(", ")}`, // Verbindung: …

  hostBroke: "Связь с ведущим прервалась.", // Die Verbindung zum Spielleiter ist abgebrochen.
  failed: "Не удалось подключиться.", // Die Verbindung ist fehlgeschlagen.
  noEntry: "В эту комнату войти нельзя.", // Du kannst dieser Lobby nicht beitreten.
  hostClosed: "Ведущий закрыл комнату.", // Der Spielleiter hat die Lobby geschlossen.

  // Warum man nicht mitspielen kann
  reasons: {
    refused: "Ведущий тебя не впустил.", // Der Spielleiter hat dich nicht zugelassen.
    removed: "Ведущий удалил тебя из комнаты.", // Der Spielleiter hat dich aus der Lobby entfernt.

    // Dieses Rennen läuft schon.
    // Versuch es danach noch einmal.
    running: "Эта гонка уже идёт. Попробуй, когда она закончится.",

    full: "Комната уже полная.", // Die Lobby ist schon voll.

    // Dieses Rennen läuft auf Russisch.
    // Zusammen spielt ihr nur in derselben Sprache.
    // Du wählst sie im App-Launcher oben rechts bei der Flagge.
    language: paragraph`
      Эта гонка идёт на немецком.
      Вместе можно играть только на одном языке.
      Выбрать его можно в лаунчере, флажок справа вверху.
    `,

    // Deine Version von … ist veraltet.
    // Schließ den App-Launcher ganz und starte ihn mit Internet neu, dann wird sie aktualisiert.
    get old() {
      return paragraph`
        У тебя старая версия игры «${T.title}».
        Полностью закрой лаунчер и снова открой его с интернетом, тогда игра обновится.
      `;
    },

    // Deine Version von … ist veraltet. Lade die Seite neu, dann passt sie.
    get oldPage() {
      return paragraph`У тебя старая версия игры «${T.title}». Обнови страницу, и всё подойдёт.`;
    },

    // Der Spielleiter hat eine veraltete Version von ….
    // Dort muss der App-Launcher ganz geschlossen und mit Internet neu gestartet werden, danach das Rennen neu
    // eröffnen.
    get oldHost() {
      return paragraph`
        У ведущего старая версия игры «${T.title}».
        Пусть он полностью закроет лаунчер, снова откроет его с интернетом и начнёт гонку заново.
      `;
    },
  },

  /* ---------- Im Rennen und danach ---------- */
  leaveRace: "Выйти из гонки", // Rennen verlassen
  track: "Дорожки", // Rennbahn
  netLost: "Связь прервалась, играй дальше", // Verbindung unterbrochen, spiel weiter
  firstTo: n => `Кто первым наберёт ${T.pts(n)}, тот победит.`, // Wer zuerst … Punkte hat, gewinnt.

  // [Im Ziel, Platz …! | Im Ziel!]
  // (place: Platz im Ziel)
  home: place => (place ? `Финиш, ${place}-е место!` : "Финиш!"),

  othersRun: " Остальные ещё бегут.", // Die anderen laufen noch. (steht hinter „Im Ziel“)
  timeUp: "Время вышло.", // Die Zeit ist um.
  endRace: "Закончить гонку для всех?", // Rennen für alle beenden?
  quitRace: "Выйти из гонки? Вернуться уже не получится.", // Rennen verlassen? Du kannst nicht mehr zurück.
  draw: names => `Ничья: ${names.join(" и ")}`, // Gleichstand: …
  won: "Победа за тобой!", // Du hast gewonnen!
  hasWon: name => (name ? `Победа: ${name}` : "Никто не победил"), // … hat gewonnen
  whyGoal: n => `Первое место за ${T.pts(n)}.`, // Als Erstes … Punkte erreicht.

  // Die Zeit ist um.
  // Der Spielleiter ist nicht erreichbar, das Ergebnis ist vorläufig.
  whyAlone: "Время вышло. Ведущий не отвечает, это предварительный результат.",

  whyTime: "Время вышло, решает число очков.", // Die Zeit ist um, die meisten Punkte zählen.
  forShop: n => `+${num(n)} для магазина`, // +… für den Shop (Münzen nach dem Rennen)
  youTag: " (ты)", // (du) (hinter dem eigenen Namen)
  leftRace: ", уже не играет", // , ausgestiegen (hinter Punkten in der Rangliste)
  hostStarts: "Следующую гонку начнёт ведущий.", // Der Spielleiter startet das nächste Rennen.
  nextRace: "Следующая гонка", // Nächstes Rennen

  /* ---------- Im Spiel ---------- */
  toMenu: "В меню", // Zum Menü
  stage: "Уровень", // Stufe
  stageN: n => `Уровень ${num(n)}`, // Stufe …
  onward: n => `Дальше: уровень ${num(n)}`, // Weiter auf Stufe …
  newGame: "Новая игра", // Neues Spiel
  goals: "Задания", // Aufgaben
  board: "Игровое поле", // Spielfeld
  yourExtras: "Твои бонусы", // Deine Extras
  points: "Очки", // Punkte
  next: "Дальше", // Weiter
  go: "Вперёд!", // Los!
  left: "осталось", // übrig
  hard: ["", "Сложно", "Очень сложно"], // Schwer: Sehr schwer (normal, schwer, sehr schwer)
  reached: "Получилось!", // Geschafft!
  atGoal: "Цель взята!", // Am Ziel!
  finale: "Финал!", // Finale!
  allOut: "Взрываем всё!", // Alles raus!
  goesOn: "Играем дальше!", // Weiter geht’s!
  stageDone: n => `Уровень ${num(n)} пройден!`, // Stufe … geschafft!
  soClose: "Совсем чуть-чуть!", // Ganz knapp! (verloren, aber es fehlte nicht viel)
  notSolved: "Пока не решено", // Noch nicht gelöst (Rätsel verloren)
  stillOpen: "Не хватило вот этого:", // Das hat noch gefehlt: (darunter stehen die offenen Aufgaben)
  toWay: "Назад на карту", // Zurück zum Weg
  lastExtras: "А напоследок — все бонусы!", // Und zum Schluss alle Extras!

  // [Dieses Level neu beginnen? Eingesetzte Extras sind dann weg. | Dieses Level neu beginnen?]
  restartLevel: used => (used ? "Начать уровень заново? Потраченные бонусы не вернутся." : "Начать уровень заново?"),

  restartGame: "Начать новую игру? Очки обнулятся.", // Neues Spiel beginnen? Deine Punkte werden auf 0 gesetzt.

  /* ---------- Rätsel des Tages ---------- */
  dailyTitle: "Загадка дня", // Rätsel des Tages
  dailyShort: "Загадка дня", // Tagesrätsel (auf dem Kalenderblatt und über dem Feld)
  dailyStart: "Играть сегодня", // Heute spielen
  dailyReward: n => `За первое решение: ${many(n, ["монета", "монеты", "монет"])}.`, // Erstes Lösen: … Münzen
  dailySolved: "Сегодня уже решено.", // Heute schon gelöst.
  dailyStreak: n => `Дней подряд: ${n}`, // Serie: … Tage in Folge
  dailyNoStreak: "Реши загадку и начни серию.", // Löse das Rätsel und beginne eine Serie.
  dailyStamp: day => `${day}-е число, решено`, // …., gelöst (für die Vorlesefunktion)
  toCalendar: "К календарю", // Zum Kalender
  toStart: "На главную", // Zur Startseite

  /* ---------- Vorführung vor einem Level ---------- */
  skip: "Пропустить", // Überspringen
  howTo: "Как это работает", // So geht’s (Überschrift, wenn die Grundlagen gezeigt werden)
  pageOf: (page, all) => `${page} из ${all}`, // … von …
  showMe: name => `${name}: показать`, // …: vorführen (Knopf in den Regeln, zum Vorlesen)

  /* ---------- Menüs ---------- */
  done: "Готово", // Fertig
  menu: "Меню", // Menü
  cancel: "Отмена", // Abbrechen
  startOver: "Начать заново", // Neu beginnen (Knöpfe unter Rückfragen)
  drop: "Бросить", // Verwerfen
  close: "Закрыть", // Schließen
  end: "Завершить", // Beenden
  leave: "Выйти", // Verlassen
  soundOn: "Звук вкл.", // Ton an
  soundOff: "Звук выкл.", // Ton aus
  rules: "Правила", // Regeln
  freeGame: "Свободная игра", // Freies Spiel
  restart: "Начать заново", // Jetzt neu starten

  // Diese Änderungen gelten ab dem nächsten Spiel.
  // Startest du jetzt neu, endet dein laufendes Spiel.
  pending: "Изменения сработают в следующей игре. Если начать заново сейчас, текущая игра закончится.",

  onlyHere: "Действует только на твоём устройстве.", // Gilt nur auf deinem Gerät.
  sounds: "Звук", // Töne
  on: "Вкл.", // An
  off: "Выкл.", // Aus
  yes: "Да", // Ja
  no: "Нет", // Nein
  minutesLabel: "Время в минутах", // Zeit in Minuten
  goalLabel: "Цель в очках", // Ziel in Punkten
  soloGoal: "Цель в очках", // Punkteziel
  endless: "Без конца", // Endlos
  levelLabel: "Сложность", // Schwierigkeit

  // Schwierigkeiten
  levels: {
    leicht: "Лёгкая", // Leicht
    mittel: "Средняя", // Mittel
    schwer: "Высокая", // Schwer
  },

  sizeLabel: "Размер поля", // Feldgröße
  extras: "Бонусы", // Extras
  waitLabel: "Подсказка через", // Hilfe nach

  /* ---------- Shop ---------- */
  shop: "Магазин", // Shop
  coinsShop: "Монеты и магазин", // Münzen und Shop

  // In Leveln und Rennen bekommst du je 100 Punkte eine Goldmünze, im freien Spiel je 200.
  // Echtes Geld kostet hier nichts.
  shopNote: paragraph`
    На уровнях и в гонках каждые 100 очков дают золотую монету, в свободной игре — каждые 200.
    Настоящие деньги здесь не нужны.
  `,

  // In Leveln und im Wettrennen bekommst du je 100 Punkte eine Goldmünze, im freien Spiel je 200.
  // Im Shop tauschst du sie gegen Extras.
  coinsNote: paragraph`
    На уровнях и в гонках каждые 100 очков дают золотую монету, в свободной игре — каждые 200.
    В магазине их можно обменять на бонусы.
  `,

  shopLabel: n => `Магазин, ${many(n, ["золотая монета", "золотые монеты", "золотых монет"])}`, // Shop, … Goldmünzen
  useLabel: (name, n) => `${name}: использовать, осталось ${n}`, // … einsetzen, … übrig
  shopFor: name => `${name}: купить в магазине`, // … im Shop kaufen
  buyLabel: (name, price) => `${name}: купить за ${price} золотых монет`, // … für … Goldmünzen kaufen
  owned: n => `У тебя есть: ${n}`, // Du hast …

  /* ---------- Spielregeln ---------- */
  tapToSee: "Нажми на картинку, и увидишь, как это работает.", // Tippe etwas an, dann siehst du, wie es geht.

  // Tippe oben auf eine Aufgabe, dann steht darunter, was zu tun ist.
  askGoal: "Нажми на задание вверху, и под ним появится подсказка.",

  // Feldgröße, Schwierigkeit und Punkteziel wählst du im Menü. Dein Spielstand bleibt gespeichert.
  saveNote: "Размер поля, сложность и цель выбираешь в меню. Игра сохраняется сама.",

  // In der Lobby mit Punkten und Zeit, sonst ohne:
  // [Wer zuerst … hat, gewinnt. Schluss ist, wenn drei im Ziel sind, spätestens nach …. |
  // Wer zuerst im Ziel ist, gewinnt. Schluss ist, wenn drei im Ziel sind oder die Zeit um ist.]
  raceGoal: (points, time) =>
    points
      ? `Побеждает тот, кто первым наберёт ${points}. Конец, когда трое на финише, самое позднее через ${time}.`
      : "Побеждает тот, кто первым дойдёт до финиша. Конец, когда трое на финише или вышло время.",

  // Kapitel, die in allen Regeln stehen
  connection: {
    title: "Подключение", // Verbinden

    // Der Spielleiter tippt in der Lobby auf „Einladen“. Die anderen scannen den QR-Code oder geben den Code ein.
    join: "Ведущий нажимает в комнате «Пригласить». Остальные сканируют QR-код или вводят код комнаты.",

    // Am besten seid ihr im selben WLAN. Beim Beitreten braucht ihr alle Internet.
    wifi: "Лучше всего быть в одной сети Wi‑Fi. Для входа всем нужен интернет.",

    // Ohne WLAN geht es mit dem Hotspot eines Handys. Die anderen schalten dann ihre mobilen Daten aus.
    hotspot: "Без Wi‑Fi выручит точка доступа с телефона. Остальные тогда выключают мобильный интернет.",

    // Aus verschiedenen Netzen oder im Gäste-WLAN klappt es oft nur, wenn alle „Über Server verbinden“ einschalten.
    far: "Из разных сетей или из гостевой часто выходит, только если все включат «Соединяться через сервер».",

    // Android: Fragt Chrome nach Geräten in der Nähe, tippe auf „Zulassen“. Sonst findet es die anderen nicht.
    android: "Android: если Chrome спросит об устройствах поблизости, нажми «Разрешить». Иначе он не найдёт остальных.",

    // Reißt die Verbindung ab, spiel einfach weiter. Sie kommt von selbst zurück.
    lost: "Если связь прервётся, просто играй дальше. Она вернётся сама.",
  },

  privacy: {
    title: "Данные и лицензия", // Datenschutz und Lizenz

    // Spielstand und Einstellungen bleiben auf deinem Gerät.
    local: "Прогресс и настройки хранятся только на твоём устройстве.",
  },
});
