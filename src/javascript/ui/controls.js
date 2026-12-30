import { t } from '../i18n.js'

// Мелкие элементы управления, которые собираются из JS.
// Нейминг классов: компонент с заглавной (Slider, Link, PlayButton),
// состояние — строчными модификаторами (.active)

// бегунок в одну строку: подпись | бегунок | значение.
// --fill — доля пройденного пути, CSS закрашивает по ней трек
export function createSlider(
  title,
  { min, max, step, value, format = (v) => v },
  onInput
) {
  const element = document.createElement('label')
  element.className = 'Slider'
  element.innerHTML = `
    <span class="title">${title}</span>
    <input type="range" min="${min}" max="${max}" step="${step}" />
    <span class="value"></span>
  `

  const input = element.querySelector('input')
  const valueLabel = element.querySelector('.value')

  function render(newValue) {
    valueLabel.innerText = format(newValue)
    input.style.setProperty('--fill', (newValue - min) / (max - min))
  }

  function set(newValue) {
    render(newValue)
    onInput(newValue)
  }

  input.value = value
  render(value)

  input.addEventListener('input', (e) => set(Number(e.target.value)))

  // двойной клик — вернуть значение по умолчанию
  input.addEventListener('dblclick', () => {
    input.value = value
    set(value)
  })

  // стрелки на бегунке не должны двигать курсор по кварталу
  input.addEventListener('keydown', (e) => e.stopPropagation())

  return element
}

// иконка: выключено — треугольник «играть», включено — квадрат «стоп»
export function playIcon(playing) {
  const shape = playing
    ? '<rect x="2" y="2" width="10" height="10" />'
    : '<path d="M3 1.5 L12.5 7 L3 12.5 Z" />'

  return `<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">${shape}</svg>`
}

// кнопка ▶ / ■ — только иконка; label — что включаем, для подсказки.
// Возвращает элемент и setActive, чтобы состояние меняли и клавиши
export function createPlayToggle(label, active, onToggle) {
  const element = document.createElement('button')
  element.className = 'PlayButton'

  function setActive(value) {
    element.classList.toggle('active', value)
    element.innerHTML = playIcon(value)
    element.title = `${t(value ? 'play.stop' : 'play.start')} ${label}`
    element.setAttribute('aria-label', element.title)
  }

  setActive(active)

  element.addEventListener('click', () => {
    onToggle(!element.classList.contains('active'))
  })

  return { element, setActive }
}

// текстовая кнопка-ссылка
export function createButton(title, onClick) {
  const element = document.createElement('button')
  element.className = 'Link'
  element.innerText = title
  element.addEventListener('click', onClick)

  return element
}

// строка текстовых кнопок через разделитель: «картинка · запись · ссылка»
export function createLinks(buttons, separator = '·') {
  const element = document.createElement('div')
  element.className = 'Links'

  buttons.forEach((button, index) => {
    if (index > 0) {
      const dot = document.createElement('span')
      dot.className = 'separator'
      dot.innerText = separator
      element.appendChild(dot)
    }
    element.appendChild(button)
  })

  return element
}

// взаимоисключающие варианты через «/»: выбранный — основным цветом
export function createToggleSet(options, selected, onSelect) {
  const buttons = options.map((option) => ({
    id: option.id,
    button: createButton(option.title, () => onSelect(option.id))
  }))

  const element = createLinks(
    buttons.map(({ button }) => button),
    '/'
  )

  function select(id) {
    buttons.forEach(({ id: buttonId, button }) => {
      button.classList.toggle('active', buttonId === id)
    })
  }

  select(selected)

  return { element, select }
}

// кнопка эффекта: буква клавиши, название и линия силы под ними
export function createEffectButton(label, title, onClick) {
  const element = document.createElement('button')
  element.className = 'Effect'
  element.innerHTML = `
    <span class="label">${label}</span>
    <span class="title">${title}</span>
  `
  element.addEventListener('click', onClick)

  return element
}
