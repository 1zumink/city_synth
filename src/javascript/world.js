import { euclid, randomInt, clamp } from './utilities.js'

// МОДЕЛЬ МИРА — квартал 4 × 8 участков. На каждом участке живут двое:
// город (floors — этажи дома) и растения (plants — густота зарослей).
// Мир ничего не знает про звук и графику: он хранит числа и сообщает
// подписчикам, какие участки поменялись. Правила жизни — в life.js

export const world = {
  streets: 4,
  plots: 8,
  maxFloors: 8,
  maxPlants: 8,
  // шагов в петле дома: 16 шестнадцатых = 1 такт
  steps: 16,
  lots: [],
  listeners: []
}

function createLot(street, plot) {
  return {
    street,
    plot,
    floors: 0,
    plants: 0,
    rotation: randomInt(0, world.steps - 1),
    pattern: []
  }
}

// этажи — сколько ударов в такте у дома
export function updatePattern(lot) {
  lot.pattern = euclid(lot.floors, world.steps, lot.rotation)
}

export function notify(changed) {
  if (!changed.length) return
  writeHash()
  world.listeners.forEach((listener) => listener(changed))
}

// подписка на изменения: в колбэк приходят изменённые участки
export function onWorldChange(listener) {
  world.listeners.push(listener)
}

export function getLot(street, plot) {
  return world.lots[street]?.[plot]
}

export function allLots() {
  return world.lots.flat()
}

// соседи по сторонам — через них расползаются и заросли, и стройка
export function neighbours({ street, plot }) {
  return [
    getLot(street - 1, plot),
    getLot(street + 1, plot),
    getLot(street, plot - 1),
    getLot(street, plot + 1)
  ].filter(Boolean)
}

// доля города и растений в квартале, от 0 до 1
export function balance() {
  const lots = allLots()
  const share = (key, max) =>
    lots.reduce((sum, lot) => sum + lot[key], 0) / (lots.length * max)

  return {
    city: share('floors', world.maxFloors),
    plants: share('plants', world.maxPlants)
  }
}

// kind — кого добавляем: 'floors' или 'plants'
export function change(lot, kind, delta) {
  const max = kind === 'floors' ? world.maxFloors : world.maxPlants
  const next = clamp(lot[kind] + delta, 0, max)
  if (next === lot[kind]) return

  lot[kind] = next
  if (kind === 'floors') updatePattern(lot)
  notify([lot])
}

// новый квартал: много маленьких домов, мало высоких и несколько ростков
function settle() {
  allLots().forEach((lot) => {
    lot.floors =
      Math.random() < 0.35
        ? 0
        : Math.ceil(Math.pow(Math.random(), 1.4) * world.maxFloors)
    lot.plants = Math.random() < 0.2 ? randomInt(1, 3) : 0
    lot.rotation = randomInt(0, world.steps - 1)
    updatePattern(lot)
  })
}

export function randomizeWorld() {
  settle()
  notify(allLots())
}

// высоты те же, но удары у каждого дома сдвигаются — новый грув
export function shuffleRotations() {
  allLots().forEach((lot) => {
    lot.rotation = randomInt(0, world.steps - 1)
    updatePattern(lot)
  })
  notify(allLots())
}

export function clearWorld() {
  allLots().forEach((lot) => {
    lot.floors = 0
    lot.plants = 0
    updatePattern(lot)
  })
  notify(allLots())
}

// ССЫЛКА НА КВАРТАЛ — #этажи-сдвиги-растения, по одной цифре на участок
// (сдвиги в hex). У старых ссылок третьей части нет — там просто нет зелени

function writeHash() {
  const lots = allLots()
  const floors = lots.map((lot) => lot.floors).join('')
  const rotations = lots.map((lot) => lot.rotation.toString(16)).join('')
  const plants = lots.map((lot) => lot.plants).join('')

  history.replaceState(null, '', `#${floors}-${rotations}-${plants}`)
}

function readHash() {
  const count = world.streets * world.plots
  const match = location.hash.match(
    new RegExp(
      `^#([0-${world.maxFloors}]{${count}})-([0-9a-f]{${count}})` +
        `(?:-([0-${world.maxPlants}]{${count}}))?$`
    )
  )

  if (!match) return false

  allLots().forEach((lot, index) => {
    lot.floors = Number(match[1][index])
    lot.rotation = parseInt(match[2][index], 16)
    lot.plants = Number(match[3]?.[index] ?? 0)
    updatePattern(lot)
  })

  return true
}

export function createLots() {
  world.lots = Array.from({ length: world.streets }, (_, street) =>
    Array.from({ length: world.plots }, (_, plot) => createLot(street, plot))
  )
}

export function initWorld() {
  createLots()
  if (!readHash()) settle()

  // вставили в адрес чужую ссылку — перестраиваемся без перезагрузки
  window.addEventListener('hashchange', () => {
    if (readHash()) notify(allLots())
  })
}
