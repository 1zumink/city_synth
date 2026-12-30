// ЯЗЫК — русский или английский. Порядок: ?lang=en|ru в адресе (его
// передаёт портфолио, когда встраивает синт в iframe) → сохранённый
// в localStorage выбор → языки браузера (ru* → ru, иначе en).
// Квартал живёт в #хеше (world.js), язык — в query, они не мешают друг другу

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
    title: 'Бетон и Плющ',
    hint: 'тяни полосы: слева город, справа растения',

    'keys.title': 'Клавиши',
    'keys.spaceKey': 'пробел',
    'keys.play': 'старт / стоп',
    'keys.cityFx': 'эффекты города',
    'keys.plantsFx': 'эффекты растений',
    'keys.scatter': 'разбросать заново',
    'keys.city': 'город больше / меньше',
    'keys.plants': 'растений больше / меньше',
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
    scatter: 'разбросать',
    'scatter.hint': 'Столько же, но на других участках',

    'city.title': 'Город',
    'city.hint': 'жёсткий щипок по сетке',
    'plants.title': 'Растения',
    'plants.hint': 'тягучий голос мимо сетки',
    'fx.overdrive': 'перегруз',
    'fx.overdrive.hint': 'звук рвётся и жужжит',
    'fx.crusher': '8 бит',
    'fx.crusher.hint': 'звук крошится, как в старой приставке',
    'fx.roll': 'дробь',
    'fx.roll.hint': 'удар рассыпается на мелкие',
    'fx.cityEcho': 'эхо',
    'fx.cityEcho.hint': 'удары отскакивают от стен',
    'fx.chorus': 'хорус',
    'fx.chorus.hint': 'голос раздваивается и плывёт',
    'fx.phaser': 'фейзер',
    'fx.phaser.hint': 'волна проходит по звуку',
    'fx.plantsEcho': 'эхо',
    'fx.plantsEcho.hint': 'ноты прыгают слева направо',
    'fx.reverb': 'реверб',
    'fx.reverb.hint': 'большое пустое пространство',

    'lang.title': 'Язык'
  },

  en: {
    title: 'Concrete & Ivy',
    hint: 'drag the bars: city on the left, plants on the right',

    'keys.title': 'Keys',
    'keys.spaceKey': 'space',
    'keys.play': 'start / stop',
    'keys.cityFx': 'city effects',
    'keys.plantsFx': 'plants effects',
    'keys.scatter': 'scatter again',
    'keys.city': 'more / less city',
    'keys.plants': 'more / less plants',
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
    scatter: 'scatter',
    'scatter.hint': 'Same amount, different plots',

    'city.title': 'City',
    'city.hint': 'hard pluck on the grid',
    'plants.title': 'Plants',
    'plants.hint': 'slow voice off the grid',
    'fx.overdrive': 'drive',
    'fx.overdrive.hint': 'the sound tears and buzzes',
    'fx.crusher': '8 bit',
    'fx.crusher.hint': 'crumbles like an old console',
    'fx.roll': 'roll',
    'fx.roll.hint': 'each hit scatters into tiny ones',
    'fx.cityEcho': 'echo',
    'fx.cityEcho.hint': 'hits bounce off the walls',
    'fx.chorus': 'chorus',
    'fx.chorus.hint': 'the voice doubles and drifts',
    'fx.phaser': 'phaser',
    'fx.phaser.hint': 'a wave sweeps through',
    'fx.plantsEcho': 'echo',
    'fx.plantsEcho.hint': 'notes jump left to right',
    'fx.reverb': 'reverb',
    'fx.reverb.hint': 'a large empty space',

    'lang.title': 'Language'
  }
}

export function t(key) {
  return strings[lang][key] ?? strings.ru[key] ?? key
}

// статичный текст в index.html: элементы с data-i18n="ключ"
export function applyStaticText(root = document) {
  document.title = t('title')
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
