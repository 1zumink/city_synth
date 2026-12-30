import { clamp } from '../utilities.js'

// ПОЛОСА — вертикальный фейдер во всю высоту сцены. Тянуть можно из любого
// места: полоса заполняется до курсора. value — от 0 до 1.
// Возвращает элемент, render (показать значение) и flash (вспышка на ноте)

export function createFader({ title, color, onInput }) {
  const element = document.createElement('div')
  element.className = 'Fader'
  element.style.setProperty('--accent', color)
  element.innerHTML = `
    <span class="title">${title}</span>
    <div class="track" role="slider" aria-label="${title}"
      aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100">
      <div class="fill"></div>
    </div>
    <span class="value"></span>
  `

  const track = element.querySelector('.track')
  const fill = element.querySelector('.fill')
  const valueLabel = element.querySelector('.value')
  let dragging = false

  function render(value) {
    const percent = Math.round(value * 100)
    element.style.setProperty('--level', value)
    track.setAttribute('aria-valuenow', percent)
    valueLabel.innerText = percent
  }

  function drag(event) {
    const { bottom, height } = track.getBoundingClientRect()
    onInput(clamp((bottom - event.clientY) / height, 0, 1))
  }

  track.addEventListener('pointerdown', (event) => {
    dragging = true
    track.setPointerCapture(event.pointerId)
    drag(event)
  })
  track.addEventListener('pointermove', (event) => {
    if (dragging) drag(event)
  })
  const release = () => (dragging = false)
  track.addEventListener('pointerup', release)
  track.addEventListener('pointercancel', release)

  function flash(duration) {
    fill.animate([{ opacity: 1 }, { opacity: 0.75 }], {
      duration,
      easing: 'ease-out'
    })
  }

  return { element, render, flash }
}
