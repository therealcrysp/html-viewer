"use strict";
/* TEXTE DES APP-LAUNCHERS, RUSSISCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm «…», nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["очко", "очка", "очков"]) wählt die Form zur Zahl: 1 очко, 2 очка, 5 очков. n ist immer eine Zahl.
   Hinter // steht der deutsche Text zum Vergleichen, dahinter in Klammern, wo er vorkommt.
   … steht dort für etwas Eingesetztes, [a | b] für eine Auswahl.
*/
Object.assign(T, {
  title: "Лаунчер", // App-Launcher
  and: "и", // und
  language: "Язык", // Sprache

  // Namen und Beschreibung der mitgelieferten Apps
  standards: {
    wortgarten: {
      title: "Сад слов", // Wortgarten

      // Verbinde Buchstaben und lass Gärten blühen
      text: "Соединяй буквы в слова, и сады расцветут",
    },

    sternreise: {
      title: "Звёздный рейс", // Sternreise

      // Tausche Steine und reise von Planet zu Planet
      text: "Меняй камешки и лети от планеты к планете",
    },

    blitzbirne: {
      title: "Шустрая груша", // Blitzbirne

      // Das Partyspiel: verrückte Minispiele um die Wette
      text: "Смешные задания наперегонки для компании",
    },

    quatschkopf: {
      title: "Quatschkopf", // Quatschkopf

      // Das Kartenspiel als Gruppenchat
      text: "Карты в общем чате, игра на немецком",
    },

    wuerfeln: {
      title: "Würfeln", // Würfeln

      // Der Würfelklassiker mit echtem Block
      text: "Кости и настоящий блокнот, игра на немецком",
    },

    rauswurf: {
      title: "Rauswurf", // Rauswurf

      // Würfeln, laufen, rauswerfen
      text: "Бросай, ходи, выбивай, игра на немецком",
    },

    umdieecke: {
      title: "За углом", // Um die Ecke

      // Restaurants, Cafés und Imbisse zu Fuß finden
      text: "Рестораны, кафе и закусочные рядом",
    },
  },

  /* ---------- Startseite ---------- */
  apps: "Приложения", // Apps
  aboutTitle: "Для чего это?", // Wofür ist diese App?
  edit: "Править", // Bearbeiten
  done: "Готово", // Fertig
  add: "Добавить", // Hinzufügen
  pickHtml: "Выбрать HTML-файл", // HTML-Datei auswählen
  emptyTitle: "Чем займёмся?", // Worauf hast du Lust?

  emptyText: "Нажми на приложение, и начнём.", // Tippe auf eine App, dann geht es los.
  moreGames: "Другие приложения", // Weitere Apps
  hide: "Скрыть", // Ausblenden
  isNew: "Новое или обновлено", // Neu oder aktualisiert (vorgelesen, wenn vor dem Namen ein blauer Punkt steht)

  // Hinweis zum Installieren. Der eine steht auf dem iPhone, der andere auf Android und am Computer
  tipTitle: "Добавь значок на главный экран", // Hol dir das Symbol auf den Startbildschirm

  // Tippe auf … Teilen (siehst du es nicht, erst auf •••) und dann auf Zum Home-Bildschirm.
  // Mach es am besten vor dem ersten Spiel, denn Spielstände aus dem Browser kommen nicht mit.
  tipShare: icon => paragraph`
    Нажми на ${icon} <b>Поделиться</b> (если не видно, сначала на <b>•••</b>), а потом на
    <b>На экран «Домой»</b>.
    Лучше сделать это до первой игры: сохранения из браузера туда не переносятся.
  `,

  // Dann startet der App-Launcher im Vollbild, wie jede andere App.
  tipInstall: "Тогда лаунчер будет открываться на весь экран, как обычное приложение.",

  install: "Установить", // Installieren

  /* ---------- Datenschutz und Hinweise ---------- */
  privacy: "Данные и примечания", // Datenschutz und Hinweise

  // Die HTML-Dateien, die du hier auswählst, lädt diese Seite nicht hoch.
  // Sie und die Daten der Apps werden nur in diesem Browser gespeichert.
  // Safari kann sie löschen, wenn du die Seite länger nicht besuchst.
  // Behalte deshalb immer das Original.
  privacy1: paragraph`
    Эта страница никуда не отправляет HTML-файлы, которые ты здесь выбираешь.
    Они и данные приложений хранятся только в этом браузере.
    Safari может их удалить, если долго не заходить на страницу.
    Поэтому всегда сохраняй оригинал.
  `,

  // Die Seite selbst liegt bei GitHub Pages.
  // Beim Aufruf kann GitHub technische Zugriffsdaten wie deine IP-Adresse verarbeiten.
  // Mehr dazu steht in der Datenschutzerklärung von GitHub.
  privacy2: paragraph`
    Сама страница размещена на GitHub Pages.
    При открытии GitHub может обрабатывать технические данные, например твой IP-адрес.
    Подробнее — в <a
    href="https://docs.github.com/ru/site-policy/privacy-policies/github-general-privacy-statement"
    target="_blank" rel="noopener">заявлении GitHub о конфиденциальности</a>.
  `,

  // Öffne nur Dateien, denen du vertraust, und gib in fremden Apps nichts Persönliches ein.
  privacy3: "Открывай только те файлы, которым доверяешь, и не вводи личные данные в чужих приложениях.",

  // Die mitgelieferten Spiele kommen von dieser Seite.
  // Sie laden keine Daten von dir hoch, Spielstände und Einstellungen bleiben in diesem Browser.
  // Eine Ausnahme betrifft nur das Verbinden: Spielst du mit anderen zusammen, sieht der öffentliche
  // Server 0.peerjs.com den Lobby-Code und technische Daten wie deine IP-Adresse.
  // Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
  // Nur wenn du im Spiel „Über Server verbinden“ einschaltest, läuft es über Server von HiveMQ oder EMQX.
  // Namen, Spielzüge und Punkte gehen verschlüsselt an die Geräte deiner Mitspieler.
  privacy4: paragraph`
    Игры, которые уже есть в лаунчере, загружаются с этой страницы.
    Они ничего не отправляют о тебе, игры и настройки остаются в этом браузере.
    Есть одно исключение, и только для соединения: если играть с другими, открытый сервер 0.peerjs.com
    видит код комнаты и технические данные, например твой IP-адрес.
    Если устройства не сразу находят друг друга, помогает сервер Cloudflare, он видит только IP-адрес.
    Только если включить в игре «Соединяться через сервер», она идёт через серверы HiveMQ или EMQX.
    Имена, ходы и очки идут на устройства других игроков в зашифрованном виде.
    «За углом» обращается только к службам, которые включены в его настройках. Там же написано, кто что получает.
  `,

  // Gehören Bilder, CSS oder Skripte als eigene Dateien dazu?
  // Dann wähle alle zusammen aus.
  privacy5: "К файлу относятся картинки, CSS или скрипты? Тогда выбери их все вместе.",

  // App-Launcher und Spiele von therealcrysp sind lizenziert unter Creative Commons Namensnennung - Nicht
  // kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International, ohne Garantie.
  // Ausnahmen und Einzelheiten stehen in der Lizenzübersicht.
  // Deine eigenen Dateien sind davon nicht betroffen.
  privacy6: paragraph`
    <a href="https://github.com/therealcrysp/html-viewer" target="_blank" rel="noopener">Лаунчер</a> и
    игры от therealcrysp распространяются по лицензии <a
    href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ru" target="_blank" rel="noopener">Creative
    Commons «С указанием авторства — Некоммерческая — С сохранением условий» 4.0 Международная</a>, без гарантий.
    Исключения и подробности — в <a href="https://github.com/therealcrysp/html-viewer/blob/main/LIZENZ.md"
    target="_blank" rel="noopener">обзоре лицензий</a> (на немецком).
    Твоих собственных файлов это не касается.
  `,

  /* ---------- Menü am Griff ---------- */
  handle: "Меню: все приложения, перезагрузить", // Menü: alle Apps, neu laden
  allApps: "Все приложения", // Alle Apps
  reload: "Перезагрузить", // Neu laden
  allowNet: "Разрешить интернет", // Internet erlauben
  netStandard: "Интернет только для игры с другими", // Internet nur zum Spielen mit anderen
  netChosen: "Интернет только для служб, включённых в приложении", // Internet nur für Dienste, die du in der App einschaltest
  netList: list => `Интернет: ${list.join(", ")}`, // Internet: …
  netNone: "Нет доступа к интернету", // Kein Zugriff aufs Internet
  peer: "Другие устройства, напрямую", // Andere Geräte, direkt verbunden

  // Über den Griff am Rand kommst du zurück zu allen Apps.
  // Du kannst ihn verschieben.
  greeting: "Полоска у края возвращает ко всем приложениям. Её можно передвинуть.",

  /* ---------- Fenster einer App ---------- */
  name: "Название", // Name
  emoji: "Эмодзи вместо значка (необязательно)", // Emoji als Symbol (optional)
  cancel: "Отмена", // Abbrechen
  save: "Сохранить", // Sichern
  resetNet: "Сбросить доступ к интернету", // Internetfreigaben zurücksetzen
  newVersion: "Выбрать новую версию", // Neue Version auswählen
  deleteApp: "Удалить приложение", // App löschen
  removeApp: "Убрать приложение", // App entfernen
  deleteAll: "Удалить вместе с данными?", // Mit allen App-Daten löschen?
  removeAll: "Убрать вместе с данными?", // Mit allen App-Daten entfernen?
  standardApp: version => `версия ${version}`, // Version …
  openedAt: date => `последний запуск: ${date}`, // zuletzt geöffnet am …
  neverOpened: "ещё не открывали", // noch nicht geöffnet

  /* ---------- Wofür ist diese App ---------- */
  // Hier findest du fünf Spiele für zwischendurch, allein oder zusammen mit anderen.
  // Außerdem kannst du eigene kleine Programme hinzufügen, zum Beispiel ein Spiel, eine Liste oder einen Rechner.
  // Sie liegen dann wie Apps auf dieser Seite.
  aboutText: paragraph`
    Здесь есть пять игр, чтобы сыграть в свободную минуту, в одиночку или вместе с другими, и приложение, чтобы найти кафе рядом.
    А ещё сюда можно добавить свои небольшие программы: игру, список или калькулятор.
    Они будут лежать на этой странице, как приложения.
  `,

  ownTitle: "Как сделать своё приложение", // So baust du eine eigene App

  // Kopiere den Text unten in deine KI und ergänze am Ende deine Idee.
  step1: "Скопируй текст ниже в свой ИИ и допиши в конце свою идею.",

  step2: "Сохрани готовый HTML-файл на своём устройстве.", // Speichere die fertige HTML-Datei auf deinem Gerät.
  step3: "Добавь его сюда как приложение.", // Füge sie hier als App hinzu.
  promptTitle: "Текст для ИИ", // Text für die KI

  // Erstelle eine kleine App als eine einzige HTML-Datei.
  // CSS und JavaScript stehen direkt in dieser Datei, ohne externe Dateien oder Bibliotheken.
  // Die App soll ohne Internet funktionieren und sich auf dem Smartphone gut mit dem Finger bedienen lassen.
  // Speichere Daten nur mit localStorage.
  // Gib mir die vollständige Datei zum Herunterladen. / Das soll die App können:
  // (Eine leere Zeile ergibt hier einen Absatz)
  prompt: paragraph`
    Создай небольшое приложение в виде одного HTML-файла.
    CSS и JavaScript должны быть прямо в этом файле, без внешних файлов и библиотек.
    Приложение должно работать без интернета, и на смартфоне им должно быть удобно пользоваться пальцем.
    Сохраняй данные только через localStorage.
    Дай мне весь файл целиком для скачивания.

    Что должно уметь приложение:
  `,

  copy: "Скопировать текст", // Text kopieren
  copied: "Скопировано", // Kopiert
  copyYourself: "Текст выделен, скопируй его вручную", // Text ist markiert, bitte selbst kopieren
  close: "Закрыть", // Schließen

  /* ---------- Hinzufügen ---------- */
  addApp: "Добавить приложение", // App hinzufügen
  ownFile: "Открыть свой HTML-файл", // Eigene HTML-Datei öffnen
  ownHow: "Как сделать своё приложение?", // Eigene App bauen, so geht’s
  takesOver: "Обновит твоё приложение, данные останутся", // Aktualisiert deine vorhandene App, ihre Daten bleiben
  loading: "Загружаем…", // Wird geladen …
  updating: name => `Обновляем «${name}»…`, // „…“ wird aktualisiert …

  // „…“ konnte nicht geladen werden.
  // Prüfe deine Internetverbindung.
  loadFailed: name => `Не удалось загрузить «${name}». Проверь подключение к интернету.`,

  sameName: name => `У приложения «${name}» такое же имя файла`, // „…“ hat denselben Dateinamen

  // Ersetze sie nur, wenn die Datei eine neue Version derselben App ist.
  // Sie erhält dann Zugriff auf alle gespeicherten Daten der App, auch auf Zugangsschlüssel, und behält ihre
  // Internetfreigaben.
  sameText: paragraph`
    Заменяй его, только если это новая версия того же приложения.
    Она получит доступ ко всем сохранённым данным приложения, в том числе к ключам доступа, и к разрешённым
    адресам в интернете.
  `,

  addNew: "Добавить как новое", // Als neue App hinzufügen
  replace: "Заменить старое", // Bestehende App ersetzen

  /* ---------- Rückfragen, bevor eine App etwas darf ---------- */
  no: "Не разрешать", // Nicht erlauben
  yes: "Разрешить", // Erlauben
  netTitle: "Пустить в интернет?", // Ins Internet lassen?

  // „…“ möchte diese Adressen erreichen und kann dorthin alles schicken, was du in der App eingibst.
  // Erlaube es nur, wenn du der Datei vertraust.
  netText: name => paragraph`
    «${name}» хочет связаться с этими адресами и может отправить туда всё, что ты введёшь в приложении.
    Разрешай, только если доверяешь файлу.
  `,

  keepOut: "Не пускать", // Gesperrt lassen

  restartTitle: "Перезапустить приложение?", // App neu starten?

  // „…“ kann die Adressen erst nach einem Neustart erreichen.
  // Was du in der App noch nicht gespeichert hast, geht dabei verloren.
  // Du kannst sie auch später neu starten, im Menü am Griff mit „Neu laden“.
  restartText: name => paragraph`
    «${name}» сможет связаться с этими адресами только после перезапуска.
    Всё, что ещё не сохранено в приложении, пропадёт.
    Перезапустить можно и позже: полоска у края, затем «Перезагрузить».
  `,

  later: "Позже", // Später
  restart: "Перезапустить", // Neu starten

  // Die Auswahl gilt nur bis zum Schließen, sie konnte nicht gespeichert werden.
  netNotSaved: "Выбор действует только до закрытия, сохранить его не удалось.",

  openLink: host => `Открыть ${host}?`, // … öffnen?
  mail: "Написать письмо?", // E-Mail schreiben?
  call: "Позвонить?", // Anrufen?
  sms: "Написать сообщение?", // Nachricht schreiben?

  // Das möchte „…“.
  // Die Adresse kann Angaben aus der App enthalten.
  linkText: name => `Этого хочет «${name}». В адресе могут быть данные из приложения.`,

  chars: n => `(символов: ${n})`, // (… Zeichen) (gekürzte Adresse)
  open: "Открыть", // Öffnen
  file: "Файл", // Datei (Name, falls eine Datei keinen hat)
  saveTitle: "Сохранить файл?", // Datei sichern?

  // „…“ möchte diese Datei auf deinem Gerät ablegen.
  saveText: name => `«${name}» хочет сохранить этот файл на твоём устройстве.`,

  kb: "КБ", // KB (Dateigröße)
  mb: "МБ", // MB (Dateigröße)
  pasteTitle: "Прочитать буфер обмена?", // Zwischenablage lesen?

  // „…“ möchte lesen, was du zuletzt kopiert hast.
  // Das kann auch ein Passwort sein.
  pasteText: name => `«${name}» хочет прочитать то, что было скопировано последним. Это может быть и пароль.`,

  geoTitle: "Показать, где ты?", // Standort verwenden?

  // „…“ möchte wissen, wo du bist.
  // Die Erlaubnis gilt, bis du die App schließt.
  geoText: name => `«${name}» хочет знать, где ты находишься. Разрешение действует, пока приложение открыто.`,

  /* ---------- Kurze Meldungen ---------- */
  // Nicht mit ausgewählt: …[ und … mehr]
  notPicked: list =>
    `Не выбраны файлы: ${list.slice(0, 4).join(", ")}${list.length > 4 ? ` и ещё ${list.length - 4}` : ""}`,

  notPickedOne: name => `Файл «${name}» не был выбран.`, // „…“ wurde nicht mit ausgewählt.

  // „…“ hat sich ständig neu geladen und wurde geschlossen.
  looping: name => `«${name}» всё время перезагружалось, поэтому его закрыли.`,

  // Die App ist geöffnet, konnte aber nicht für später gespeichert werden.
  openNotSaved: "Приложение открыто, но сохранить его на потом не удалось.",

  notHtml: "Это не HTML-файл.", // Das ist keine HTML-Datei.
  cannotOpen: "Не удалось открыть файл.", // Die Datei konnte nicht geöffnet werden.
  cannotRead: (name, why) => `Не удалось прочитать «${name}»: ${why}`, // „…“ konnte nicht gelesen werden: …
  appFailed: "Не удалось открыть приложение.", // Die App konnte nicht geöffnet werden.
  notSaved: "Не удалось сохранить изменение.", // Die Änderung konnte nicht gespeichert werden.
  deleteFailed: "Не удалось удалить.", // Löschen fehlgeschlagen.
  dataNotSaved: "Не удалось сохранить данные приложения.", // Die Daten der App konnten nicht gespeichert werden.
  unexpected: why => `Неожиданная ошибка: ${why}`, // Unerwarteter Fehler: …
  backAgain: "Нажми «Назад» ещё раз, чтобы закрыть приложение.", // Noch einmal zurück, um die App zu schließen.
  full: "Память приложения заполнена.", // Der Speicher der App ist voll. (Meldung für die geöffnete App)
  denied: "Не разрешено.", // Nicht erlaubt. (Meldung für die geöffnete App)
});
