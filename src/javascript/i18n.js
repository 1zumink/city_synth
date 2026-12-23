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
    hint: 'мир живёт сам · клик — услышать и вмешаться',

    'keys.title': 'Клавиши',
    'keys.plot': 'участок',
    'keys.floorKey': 'enter / ⌫',
    'keys.floor': 'добавить / убрать',
    'keys.voice': 'город / растения вкл / выкл',
    'keys.kind': 'дом / росток',
    'keys.life': 'мир сам / вручную',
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
    clear: 'расчистить',
    volume: 'громкость',
    voiceKey: 'клавиша',
    share: 'сколько в квартале',

    'life.title': 'мир',
    'life.auto': 'живёт сам',
    'life.manual': 'вручную',
    'hand.title': 'клик',
    'hand.floors': 'дом',
    'hand.plants': 'росток',

    'city.title': 'Город',
    'city.hint': 'жёсткий щипок по сетке',
    'city.fx': 'грязь',
    'plants.title': 'Растения',
    'plants.hint': 'тягучий голос мимо сетки',
    'plants.fx': 'реверб',

    'lang.title': 'Язык'
  },

  en: {
    hint: 'the world lives by itself · click to hear and step in',

    'keys.title': 'Keys',
    'keys.plot': 'plot',
    'keys.floorKey': 'enter / ⌫',
    'keys.floor': 'add / remove',
    'keys.voice': 'city / plants on / off',
    'keys.kind': 'house / sprout',
    'keys.life': 'world auto / manual',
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
    clear: 'clear',
    volume: 'volume',
    voiceKey: 'key',
    share: 'share of the block',

    'life.title': 'world',
    'life.auto': 'on its own',
    'life.manual': 'manual',
    'hand.title': 'click',
    'hand.floors': 'house',
    'hand.plants': 'sprout',

    'city.title': 'City',
    'city.hint': 'hard pluck on the grid',
    'city.fx': 'grit',
    'plants.title': 'Plants',
    'plants.hint': 'slow voice off the grid',
    'plants.fx': 'reverb',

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
