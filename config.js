// Все публичные настройки сайта. Не вставляйте пароли и секретные ключи.
window.SITE = {
  brand: "Форма",
  contact: {
    phone: "",                 // номер с кодом страны
    email: "",                 // публичный адрес, не управляет доставкой
    telegram: ""               // имя пользователя без @
  },
  form: {
    provider: "yandex",     // "formspree" или "yandex"
    endpoint: "",              // полный адрес https://formspree.io/f/...
    yandexUrl: "https://forms.yandex.ru/u/6b239e53902902fd1b6c4a6d/",             // публичная ссылка на вашу Яндекс Форму
    quoteField: "answer_short_text_9008996752466262"             // идентификатор поля «Расчёт» в Яндекс Формах
  },
  metrikaId: 115162096,                // замените 0 номером счётчика
  operator: {
    name: "",                  // ФИО или полное наименование оператора
    address: "",               // адрес оператора
    email: "",                 // адрес для отзыва согласия и обращений
    retention: "",             // срок хранения и порядок удаления
    processors: ""             // исполнители и места обработки данных
  },
  prices: {
    site: 4990, direct: 2990, bundle: 6990,
    catalog: 990, calculator: 990, graphics: 990, animation: 490,
    section: 490, copy: 990, metrika: 490, domain: 490
  }
};
