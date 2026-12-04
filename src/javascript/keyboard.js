import { city, getBuilding, raise, lower } from './city.js'
import { setCursor } from './scene/buildings.js'
import { clamp } from './utilities.js'

// КЛАВИАТУРА — курсор ходит по участкам стрелками, Enter строит этаж,
// Backspace сносит. Остальные клавиши приходят из sketch.js.
// Используем e.code, а не e.key — раскладка (рус/англ) не важна

export const cursor = {
  street: 0,
  plot: 0
}

export function moveCursorTo(building) {
  cursor.street = building.street
  cursor.plot = building.plot
  setCursor(building)
}

function moveCursor(dStreet, dPlot) {
  cursor.street = clamp(cursor.street + dStreet, 0, city.streets - 1)
  cursor.plot = clamp(cursor.plot + dPlot, 0, city.plots - 1)
  setCursor(getBuilding(cursor.street, cursor.plot))
}

function cursorBuilding() {
  return getBuilding(cursor.street, cursor.plot)
}

const cursorKeys = {
  ArrowLeft: () => moveCursor(0, -1),
  ArrowRight: () => moveCursor(0, 1),
  // вверх — к дальней улице, как на экране
  ArrowUp: () => moveCursor(1, 0),
  ArrowDown: () => moveCursor(-1, 0),
  Enter: () => raise(cursorBuilding()),
  Equal: () => raise(cursorBuilding()),
  Backspace: () => lower(cursorBuilding()),
  Minus: () => lower(cursorBuilding())
}

// actions — { 'KeyR': () => …, … } — действия из остального инструмента
export function initKeyboard(actions) {
  const bindings = { ...cursorKeys, ...actions }

  document.addEventListener('keydown', (e) => {
    if (e.repeat && !e.code.startsWith('Arrow')) return
    if (e.metaKey || e.ctrlKey || e.altKey) return

    const action = bindings[e.code]
    if (!action) return

    e.preventDefault()
    action()
  })
}
