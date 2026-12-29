"use strict";
/* TEXTE VON UM DIE ECKE, RUSSISCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm «…», nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   Hinter // steht der deutsche Text zum Vergleichen.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in umdieecke/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "За углом", // Um die Ecke

  /* ---------- Startseite ---------- */
  hungry: "Чего хочется?", // Worauf hast du Appetit?
  hungryNote: "Рестораны, кафе и закусочные, куда можно дойти пешком.", // Restaurants, Cafés und Imbisse, die du zu Fuß erreichst.
  locate: "Искать рядом со мной", // Meinen Standort nutzen
  locating: "Определяем место …", // Standort wird bestimmt …
  or: "или", // oder
  address: "Адрес", // Adresse
  addressHint: "Улица, город", // Straße, Ort
  searchIt: "Найти", // Suchen
  showSample: "Посмотреть пример", // Beispiel ansehen
  openSettings: "Открыть настройки", // Einstellungen öffnen

  // Schalte dafür in den Einstellungen „Lokale über OpenStreetMap suchen“ ein. Dann geht dein auf etwa 1 km
  // gerundeter Standort an Private.coffee.
  needSource: paragraph`
    Для этого включи в настройках «Искать заведения через OpenStreetMap». Тогда твоё место, округлённое
    примерно до 1 км, получит Private.coffee.
  `,

  // Schalte dafür in den Einstellungen „Adressen suchen“ ein. Dann geht die eingegebene Adresse an Nominatim, die
  // Suche von OpenStreetMap.
  needAddress: paragraph`
    Для этого включи в настройках «Искать адреса». Тогда введённый адрес получит Nominatim, поиск
    OpenStreetMap.
  `,

  // Trage dafür in den Einstellungen deinen Google-Schlüssel ein oder schalte „Über Google suchen“ aus.
  needKey: "Для этого введи в настройках свой ключ Google или выключи «Искать через Google».",

  goesNothing: "Все службы выключены, с устройства ничего не уходит.", // Alle Dienste sind ausgeschaltet, nichts verlässt dein Gerät.

  // Deinen Standort sendet die App nur für die Suche und auf etwa 1 km gerundet an Private.coffee.
  goesOsm: paragraph`
    Твоё место приложение отправляет только для поиска, округлив примерно до 1 км, в Private.coffee.
  `,

  // Deinen Standort sendet die App nur für die Suche und auf etwa 1 km gerundet an Google.
  goesGoogle: "Твоё место приложение отправляет только для поиска, округлив примерно до 1 км, в Google.",

  goesAddress: "Введённый адрес получает Nominatim от OpenStreetMap.", // Eine eingegebene Adresse geht an Nominatim von OpenStreetMap.

  // Der Standort wurde nicht freigegeben. Du kannst stattdessen eine Adresse eingeben.
  positionDenied: "Доступ к местоположению не разрешён. Вместо этого можно ввести адрес.",

  // Dein Standort konnte nicht bestimmt werden. Versuche es noch einmal oder gib eine Adresse ein.
  noPosition: "Не удалось определить, где ты. Попробуй ещё раз или введи адрес.",

  addressEmpty: "Введи адрес.", // Bitte gib eine Adresse ein.
  addressUnknown: "Такой адрес не найден.", // Diese Adresse wurde nicht gefunden.
  addressFailed: "Поиск адресов сейчас недоступен.", // Die Adresssuche ist gerade nicht erreichbar.

  /* ---------- Ergebnisse ---------- */
  here: "Где ты сейчас", // Dein Standort
  change: "Изменить", // Ändern
  typeLabel: "Вид заведения", // Art des Lokals
  minutesLabel: "Сколько минут пешком", // Fußweg in Minuten
  rankLabel: "Порядок", // Sortierung
  byPopularity: "Популярные", // Beliebteste
  byDistance: "Ближайшие", // Nächste
  minutes: n => `${n} мин`, // ${n} Min.

  tabs: {
    restaurant: "Рестораны", // Restaurants
    cafe: "Кафе", // Cafés
    snack: "Закусочные", // Imbisse
  },

  types: {
    restaurant: ["ресторан", "ресторана", "ресторанов"], // Restaurant, Restaurants
    cafe: ["кафе"], // Café, Cafés
    snack: ["закусочная", "закусочные", "закусочных"], // Imbiss, Imbisse
  },

  walk: (minutes, way) => `около ${minutes} мин · ${way}`, // ca. ${minutes} Min. · ${way}
  meters: n => `${n} м`, // ${n} m
  kilometers: n => `${n} км`, // ${n} km
  searching: "Ищем …", // Suche läuft …
  retry: "Попробовать ещё раз", // Noch einmal versuchen
  showMore: "Показать ещё", // Mehr anzeigen
  nothingShort: "Здесь ничего не нашлось. Выбери путь подлиннее.", // Hier wurde nichts gefunden. Wähle einen längeren Fußweg.
  nothing: "Рядом ничего не нашлось.", // In der Nähe wurde nichts gefunden.

  // Die Suche antwortet gerade nicht. Prüfe deine Internetverbindung oder versuche es später noch einmal.
  searchFailed: "Поиск сейчас не отвечает. Проверь интернет или попробуй позже.",

  isOff: "Эта служба выключена в настройках.", // Dieser Dienst ist in den Einstellungen ausgeschaltet.

  // Google nennt je Suche höchstens 20 Lokale. Hier können deshalb welche fehlen.
  fullGoogle: "Google за один поиск называет не больше 20 заведений. Здесь может быть не всё.",

  // Google hat die Suche abgelehnt. Prüfe den Schlüssel und ob „Places API (New)“ dafür eingeschaltet ist.
  googleRefused: "Google отклонил поиск. Проверь ключ и включена ли для него служба «Places API (New)».",

  googleLimit: "Лимит Google исчерпан. Попробуй позже.", // Das Google-Kontingent ist aufgebraucht. Versuche es später noch einmal.
  osmData: "Данные:", // Daten:
  osmPeople: "участники OpenStreetMap", // OpenStreetMap-Mitwirkende

  /* ---------- Einzelheiten ---------- */
  openNow: "Открыто", // Geöffnet
  closedNow: "Закрыто", // Geschlossen
  always: "Круглосуточно", // Rund um die Uhr
  startRoute: "Проложить путь", // Route starten
  loadMore: "Загрузить фото и отзывы", // Fotos und Bewertungen laden

  // Dafür wird ein Baustein von Google geladen. Das zählt zu deinem Google-Kontingent.
  loadMoreNote: "Для этого загружается модуль Google. Это расходует твой лимит Google.",

  loading: "Загружается …", // Wird geladen …

  // Der Baustein von Google lädt nicht. Prüfe deine Internetverbindung oder versuche es später noch einmal.
  kitFailed: "Модуль Google не загружается. Проверь интернет или попробуй позже.",

  // Google zeigt Fotos und Bewertungen gerade nicht. Prüfe, ob der Schlüssel stimmt und „Places UI Kit“ dafür
  // eingeschaltet ist. Vielleicht ist auch das Tageslimit erreicht.
  kitRefused: paragraph`
    Google сейчас не показывает фото и отзывы. Проверь ключ и включена ли для него служба «Places UI
    Kit». Возможно, исчерпан дневной лимит.
  `,

  // So kürzt OpenStreetMap die Tage ab, links steht die Abkürzung
  days: {
    Mo: "Пн", // Mo
    Tu: "Вт", // Di
    We: "Ср", // Mi
    Th: "Чт", // Do
    Fr: "Пт", // Fr
    Sa: "Сб", // Sa
    Su: "Вс", // So
    PH: "праздники", // Feiertag
    SH: "каникулы", // Schulferien
    off: "закрыто", // geschlossen
    closed: "закрыто", // geschlossen
  },

  extras: {
    wheelchair: "Доступно на коляске", // Rollstuhlgerecht
    outdoor_seating: "Столики на улице", // Plätze draußen
    takeaway: "Еда с собой", // Zum Mitnehmen
    "diet:vegetarian": "Есть вегетарианское", // Vegetarisch
    "diet:vegan": "Есть веганское", // Vegan
  },

  // Küchen, links steht die Bezeichnung in OpenStreetMap. Was hier fehlt, wird nicht angezeigt.
  cuisines: {
    german: "Немецкая кухня", // Deutsch
    regional: "Местная кухня", // Regional
    bavarian: "Баварская кухня", // Bayerisch
    austrian: "Австрийская кухня", // Österreichisch
    italian: "Итальянская кухня", // Italienisch
    pizza: "Пицца", // Pizza
    pasta: "Паста", // Pasta
    greek: "Греческая кухня", // Griechisch
    turkish: "Турецкая кухня", // Türkisch
    kebab: "Дёнер", // Döner
    arab: "Арабская кухня", // Arabisch
    lebanese: "Ливанская кухня", // Libanesisch
    falafel: "Фалафель", // Falafel
    indian: "Индийская кухня", // Indisch
    asian: "Азиатская кухня", // Asiatisch
    chinese: "Китайская кухня", // Chinesisch
    japanese: "Японская кухня", // Japanisch
    sushi: "Суши", // Sushi
    thai: "Тайская кухня", // Thailändisch
    vietnamese: "Вьетнамская кухня", // Vietnamesisch
    korean: "Корейская кухня", // Koreanisch
    mexican: "Мексиканская кухня", // Mexikanisch
    american: "Американская кухня", // Amerikanisch
    burger: "Бургеры", // Burger
    steak_house: "Стейк-хаус", // Steakhaus
    french: "Французская кухня", // Französisch
    spanish: "Испанская кухня", // Spanisch
    tapas: "Тапас", // Tapas
    russian: "Русская кухня", // Russisch
    ukrainian: "Украинская кухня", // Ukrainisch
    georgian: "Грузинская кухня", // Georgisch
    polish: "Польская кухня", // Polnisch
    balkan: "Балканская кухня", // Balkanküche
    international: "Разные кухни", // International
    fish: "Рыба", // Fisch
    seafood: "Морепродукты", // Meeresfrüchte
    chicken: "Курица", // Hähnchen
    sausage: "Колбаски", // Bratwurst
    friture: "Картошка фри", // Pommes
    sandwich: "Сэндвичи", // Sandwiches
    salad: "Салаты", // Salate
    coffee_shop: "Кофе", // Kaffee
    tea: "Чай", // Tee
    cake: "Пироги", // Kuchen
    ice_cream: "Мороженое", // Eis
    breakfast: "Завтраки", // Frühstück
  },

  /* ---------- Einstellungen ---------- */
  settings: "Настройки", // Einstellungen
  close: "Закрыть", // Schließen

  // Die App fragt nur Dienste, die du hier einschaltest. Jeder davon sieht dabei auch deine IP-Adresse.
  servicesNote: "Приложение обращается только к службам, которые включены здесь. Каждая из них видит и твой IP-адрес.",

  osmSwitch: "Искать заведения через OpenStreetMap", // Lokale über OpenStreetMap suchen

  // Sendet deinen auf etwa 1 km gerundeten Standort und den Umkreis an Private.coffee.
  osmNote: paragraph`
    Отправляет твоё место, округлённое примерно до 1 км, и радиус поиска в Private.coffee.
  `,

  addressSwitch: "Искать адреса", // Adressen suchen

  // Sendet die eingegebene Adresse an Nominatim, die Suche von OpenStreetMap.
  addressNote: "Отправляет введённый адрес в Nominatim, поиск OpenStreetMap.",

  googleSwitch: "Искать через Google", // Über Google suchen

  // Ersetzt OpenStreetMap und zeigt auch Bewertungen, Preise und Fotos. Sendet deinen auf etwa 1 km gerundeten
  // Standort, den Umkreis und deinen Schlüssel an Google. Jedes Vorschaubild in der Liste zählt als eine Abfrage zu
  // deinem Google-Kontingent.
  googleNote: paragraph`
    Заменяет OpenStreetMap и показывает ещё оценки, цены и фото. Отправляет твоё место, округлённое
    примерно до 1 км, радиус поиска и твой ключ в Google. Каждая миниатюра в списке расходует один
    запрос из твоего лимита Google.
  `,

  key: "Твой ключ Google", // Dein Google-Schlüssel

  // Der Schlüssel wird nur in diesem Browser gespeichert und nur an Google gesendet. Gib ihn niemandem weiter.
  keyNote: "Ключ хранится только в этом браузере и отправляется только в Google. Никому его не давай.",

  keyWrong: "Похоже, ключ с ошибкой. Скопируй его целиком.", // Dieser Schlüssel sieht nicht richtig aus. Bitte kopiere ihn vollständig.
  keyHow: "Как получить ключ", // So bekommst du einen Schlüssel

  // Am einfachsten: Der kostenlose Demo-Schlüssel braucht keine Zahlungsdaten. Vorschaubilder kommen damit von
  // selbst, Bewertungen und mehr Fotos lädst du in den Einzelheiten eines Lokals. Die Zahl der Abfragen pro Tag ist begrenzt.
  keyTry: paragraph`
    Проще всего: бесплатный демо-ключ не требует платёжных данных. Миниатюры с ним появляются сами,
    отзывы и другие фото загружаются в подробностях о заведении. Число запросов в день ограничено.
  `,

  keyTryLink: "Получить демо-ключ", // Demo-Schlüssel holen
  keyFull: "Чтобы запросов в день было больше:", // Für mehr Abfragen pro Tag:

  // Lege in der Google Cloud Console ein Projekt mit Rechnungskonto an.
  keyStep1: "Создай в Google Cloud Console проект с платёжным аккаунтом.",

  // Schalte dort „Places API (New)“, „Maps JavaScript API“ und „Places UI Kit“ ein.
  keyStep2: "Включи там «Places API (New)», «Maps JavaScript API» и «Places UI Kit».",

  // Erstelle einen API-Schlüssel und beschränke ihn auf diese Dienste, aber nicht auf Webseiten.
  keyStep3: "Создай ключ API и ограничь его этими службами, но не веб-сайтами.",

  keyStep4: "Поставь дневной лимит, чтобы не было неожиданных расходов.", // Setze ein Tageslimit, damit keine unerwarteten Kosten entstehen.
  keyFullLink: "Открыть Google Cloud Console", // Google Cloud Console öffnen
  route: "Путь", // Route
  routeWith: "Открывать путь в", // Route öffnen mit
  appleMaps: "Карты Apple", // Apple Karten
  notSaved: "Не удалось сохранить настройки.", // Die Einstellungen konnten nicht gespeichert werden.

  /* ---------- Beispiel ---------- */
  samplePlace: "Место для примера", // Beispielort
  sampleNote: "Эти заведения выдуманы.", // Diese Lokale sind erfunden.
  sampleRoute: "Для настоящих заведений здесь откроются карты.", // Bei echten Lokalen öffnet sich hier deine Karten-App.

  samples: [
    {
      name: "Траттория «Пример»", // Trattoria Beispiel
      kind: "Итальянская кухня", // Italienisch

      // Hausgemachte Pasta, Pizza aus dem Steinofen und wechselnde Tagesgerichte.
      about: "Домашняя паста, пицца из каменной печи и блюда дня.",

    },
    {
      name: "Трактир «Образец»", // Zum Musterwirt
      kind: "Немецкая кухня", // Deutsch
      about: "Шницель, шпецле с сыром и сезонные блюда.", // Schnitzel, Käsespätzle und saisonale Gerichte aus der Region.
    },
    {
      name: "Сакура Проба", // Sakura Muster
      kind: "Японская кухня", // Japanisch
      about: "Суши, рамен и маленькие горячие закуски на всех.", // Sushi, Ramen und kleine warme Vorspeisen zum Teilen.
    },
    {
      name: "Кафе «Проба»", // Café Probe
      kind: "Кафе", // Café
      about: "Фильтр-кофе, пироги и завтраки до самого вечера.", // Filterkaffee, Kuchen und Frühstück bis in den Nachmittag.
    },
    {
      name: "Чайная «Вымысел»", // Teestube Fiktiv
      kind: "Чайная", // Teehaus
      about: "Больше 40 сортов чая, сконы и домашнее варенье.", // Über 40 Teesorten, Scones und hausgemachte Marmelade.
    },
    {
      name: "Фалафель «Например»", // Falafel Exempel
      kind: "Фалафель", // Falafel
      about: "Фалафель в хлебе или на тарелке, с хумусом и салатом.", // Falafel im Brot oder als Teller mit Hummus und frischem Salat.
    },
    {
      name: "Бургер «Шаблон»", // Burger Vorlage
      kind: "Бургеры", // Burger
      about: "Бургеры с говядиной или веганские, с картошкой и лимонадом.", // Burger mit Rind oder vegan, dazu Pommes und Limonade.
    },
  ],
});
