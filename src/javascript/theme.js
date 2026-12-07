import { setPalette } from './scene/scene.js'
import { createToggleSet } from './ui/controls.js'
import { t } from './i18n.js'

// ДЕНЬ И НОЧЬ — тема интерфейса (CSS-переменные через data-theme на body)
// и палитра сцены. Сцена перетекает в новую палитру плавно

export const theme = {
  current: 'day',
  storageKey: 'city-synth-theme',
  options: [
    { id: 'day', title: t('theme.day') },
    { id: 'night', title: t('theme.night') }
  ],
  control: null
}

export function setTheme(name) {
  theme.current = name
  document.body.dataset.theme = name
  setPalette(name)
  theme.control?.select(name)
  localStorage.setItem(theme.storageKey, name)
}

export function toggleTheme() {
  setTheme(theme.current === 'day' ? 'night' : 'day')
}

// тема, выбранная в прошлый раз; без неё — день
export function savedTheme() {
  return localStorage.getItem(theme.storageKey) === 'night' ? 'night' : 'day'
}

export function initThemeUI(containerId) {
  theme.control = createToggleSet(theme.options, theme.current, setTheme)
  theme.control.element.classList.add('theme')
  document.getElementById(containerId).appendChild(theme.control.element)
}
