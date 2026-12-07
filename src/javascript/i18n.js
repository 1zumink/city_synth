// ЯЗЫК — русский или английский. Порядок: ?lang=en|ru в адресе (его
// передаёт портфолио, когда встраивает синт в iframe) → сохранённый
// в localStorage выбор → языки браузера (ru* → ru, иначе en).
// Квартал живёт в #хеше (city.js), язык — в query, они не мешают друг другу

const LANGS = ['ru', 'en']
const STORAGE_KEY = 'lang'

function storageGet() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storageSet(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // приватный режим или iframe без доступа к хранилищу — просто не запоминаем
  }
}

function detectLang() {
  const param = new URLSearchParams(location.search).get('lang')
  if (LANGS.includes(param)) {
    storageSet(param)
    return param
  }

  const saved = storageGet()
  if (LANGS.includes(saved)) return saved

  const browser = navigator.languages?.length
    ? navigator.languages
    : [navigator.language || '']
  return browser[0]?.toLowerCase().startsWith('ru') ? 'ru' : 'en'
}

export const lang = detectLang()
document.documentElement.lang = lang

const strings = {
  ru: {
    hint: 'клик — этаж · shift+клик — снести',

    'keys.title': 'Клавиши',
    'keys.plot': 'участок',
    'keys.floorKey': 'enter / ⌫',
    'keys.floor': 'этаж + / −',
    'keys.street': 'улица вкл / выкл',
    'keys.spaceKey': 'пробел',
    'keys.play': 'старт / стоп',
    'keys.random': 'случайный квартал',
    'keys.shuffle': 'перемешать ритм',
    'keys.theme': 'день / ночь',
    'keys.picture': 'картинка',
    'keys.record': 'запись',
    'keys.help': 'эта подсказка',

    'export.picture': 'картинка',
    'export.record': 'запись',
    'export.link': 'ссылка',
    'export.copied': 'скопировано',
    'export.linkInAddress': 'ссылка в адресе',

    'theme.day': 'день',
    'theme.night': 'ночь',

    'play.label': 'квартал',
    'play.start': 'Запустить',
    'play.stop': 'Остановить',
    tempo: 'темп',
    random: 'случайно',
    rhythm: 'ритм',
    clear: 'снести',
    volume: 'громкость',
    streetKey: 'клавиша',

    'metro.title': 'Метро',
    'metro.hint': 'бас · моно',
    'metro.fx': 'Грязь',
    'okna.title': 'Окна',
    'okna.hint': 'арпеджио · FM',
    'okna.fx': 'Эхо',
    'dvory.title': 'Дворы',
    'dvory.hint': 'аккорды · пэд',
    'dvory.fx': 'Реверб',
    'stroyka.title': 'Стройка',
    'stroyka.hint': 'перкуссия · 909',
    'stroyka.fx': 'Крошка',

    'lang.title': 'Язык'
  },

  en: {
    hint: 'click — add floor · shift+click — demolish',

    'keys.title': 'Keys',
    'keys.plot': 'plot',
    'keys.floorKey': 'enter / ⌫',
    'keys.floor': 'floor + / −',
    'keys.street': 'street on / off',
    'keys.spaceKey': 'space',
    'keys.play': 'start / stop',
    'keys.random': 'random block',
    'keys.shuffle': 'shuffle rhythm',
    'keys.theme': 'day / night',
    'keys.picture': 'picture',
    'keys.record': 'record',
    'keys.help': 'this help',

    'export.picture': 'picture',
    'export.record': 'record',
    'export.link': 'link',
    'export.copied': 'copied',
    'export.linkInAddress': 'link is in the address bar',

    'theme.day': 'day',
    'theme.night': 'night',

    'play.label': 'the block',
    'play.start': 'Start',
    'play.stop': 'Stop',
    tempo: 'tempo',
    random: 'random',
    rhythm: 'rhythm',
    clear: 'demolish',
    volume: 'volume',
    streetKey: 'key',

    'metro.title': 'Metro',
    'metro.hint': 'bass · mono',
    'metro.fx': 'Grit',
    'okna.title': 'Windows',
    'okna.hint': 'arpeggio · FM',
    'okna.fx': 'Echo',
    'dvory.title': 'Yards',
    'dvory.hint': 'chords · pad',
    'dvory.fx': 'Reverb',
    'stroyka.title': 'Building site',
    'stroyka.hint': 'percussion · 909',
    'stroyka.fx': 'Crush',

    'lang.title': 'Language'
  }
}

export function t(key) {
  return strings[lang][key] ?? strings.ru[key] ?? key
}

// статичный текст в index.html: элементы с data-i18n="ключ"
export function applyStaticText(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n)
  })
}

// переключение — через адрес: ?lang= сохраняется вместе с #кварталом,
// страница перезагружается и собирается уже на новом языке
export function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return
  storageSet(next)
  const url = new URL(location.href)
  url.searchParams.set('lang', next)
  location.replace(url.href)
}

// ссылка на квартал с языком — тот, кто откроет, увидит его на том же языке
export function shareUrl() {
  const url = new URL(location.href)
  url.searchParams.set('lang', lang)
  return url.href
}

export const langOptions = LANGS.map((id) => ({ id, title: id }))
