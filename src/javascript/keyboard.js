import { world, getLot } from './world.js'
import { add, remove } from './hand.js'
import { setCursor } from './scene/buildings.js'
import { clamp } from './utilities.js'

// КЛАВИАТУРА — курсор ходит по участкам стрелками, Enter добавляет
// этаж или росток, Backspace убирает. Остальные клавиши приходят из sketch.js.
// Используем e.code, а не e.key — раскладка (рус/англ) не важна

export const cursor = {
  street: 0,
  plot: 0
}

export function moveCursorTo(lot) {
  cursor.street = lot.street
  cursor.plot = lot.plot
  setCursor(lot)
}

function moveCursor(dStreet, dPlot) {
  cursor.street = clamp(cursor.street + dStreet, 0, world.streets - 1)
  cursor.plot = clamp(cursor.plot + dPlot, 0, world.plots - 1)
  setCursor(getLot(cursor.street, cursor.plot))
}

function cursorLot() {
  return getLot(cursor.street, cursor.plot)
}

const cursorKeys = {
  ArrowLeft: () => moveCursor(0, -1),
  ArrowRight: () => moveCursor(0, 1),
  // вверх — к дальней улице, как на экране
  ArrowUp: () => moveCursor(1, 0),
  ArrowDown: () => moveCursor(-1, 0),
  Enter: () => add(cursorLot()),
  Equal: () => add(cursorLot()),
  Backspace: () => remove(cursorLot()),
  Minus: () => remove(cursorLot())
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
