import { change } from './world.js'
import { setLife, life } from './life.js'
import { createToggleSet } from './ui/controls.js'
import { t } from './i18n.js'

// РУКА ЧЕЛОВЕКА — чем он вмешивается в мир: строит дома или сажает
// растения, а ещё может остановить жизнь и играть вручную

export const hand = {
  kind: 'floors',
  controls: { kind: null, life: null }
}

export function add(lot) {
  change(lot, hand.kind, 1)
}

export function remove(lot) {
  change(lot, hand.kind, -1)
}

export function setKind(kind) {
  hand.kind = kind
  hand.controls.kind.select(kind)
}

export function toggleKind() {
  setKind(hand.kind === 'floors' ? 'plants' : 'floors')
}

function setMode(mode) {
  setLife(mode === 'auto')
  hand.controls.life.select(mode)
}

export function toggleLife() {
  setMode(life.running ? 'manual' : 'auto')
}

// строка «подпись  вариант / вариант»
function createRow(title, toggleSet) {
  const row = document.createElement('div')
  row.className = 'row'
  const label = document.createElement('span')
  label.className = 'title'
  label.innerText = title
  row.append(label, toggleSet.element)
  return row
}

export function createHandUI() {
  hand.controls.life = createToggleSet(
    [
      { id: 'auto', title: t('life.auto') },
      { id: 'manual', title: t('life.manual') }
    ],
    'auto',
    setMode
  )
  hand.controls.kind = createToggleSet(
    [
      { id: 'floors', title: t('hand.floors') },
      { id: 'plants', title: t('hand.plants') }
    ],
    hand.kind,
    setKind
  )

  return [
    createRow(t('life.title'), hand.controls.life),
    createRow(t('hand.title'), hand.controls.kind)
  ]
}
