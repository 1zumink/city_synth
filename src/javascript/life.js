import {
  world,
  allLots,
  neighbours,
  notify,
  updatePattern,
  balance
} from './world.js'
import { randomItem } from './utilities.js'

// ЖИЗНЬ МИРА — то, из-за чего инструмент играет сам. Город и растения
// устроены как жертва и хищник: растения едят дома, без домов голодают
// и редеют, на освободившейся земле город строится снова. Поэтому
// равновесия нет, и музыка всё время куда-то движется

export const life = {
  running: true,
  // все числа — вероятность события на участке за один такт
  rates: {
    // росток на своём участке и от соседей
    sprout: 0.12,
    spread: 0.9,
    // на голой земле без домов вокруг зелень почти не растёт
    barren: 0.1,
    wither: 0.9,
    // заросший дом теряет этаж
    collapse: 0.6,
    // город строит на расчищенной земле, охотнее рядом с домами
    build: 0.25,
    buildNear: 1.2
  },
  // при какой густоте зарослей на участке уже не строят
  buildLimit: 1,
  // за долю такта живёт только часть участков — мир меняется россыпью
  slices: 4
}

const chance = (probability) => Math.random() < probability

function average(lots, key, max) {
  return lots.reduce((sum, lot) => sum + lot[key], 0) / (lots.length * max)
}

// что произойдёт с участком: { floors, plants } — изменения на −1, 0, +1
function fate(lot) {
  const { rates } = life
  const around = neighbours(lot)
  const greenAround = average(around, 'plants', world.maxPlants)
  const cityAround = average(around, 'floors', world.maxFloors)
  const next = { floors: 0, plants: 0 }

  const food = lot.floors > 0 || cityAround > 0.2
  const pressure =
    (lot.plants > 0 ? rates.sprout : 0) + greenAround * rates.spread
  if (chance(food ? pressure : pressure * rates.barren)) next.plants = 1
  else if (!food && chance(rates.wither)) next.plants = -1

  if (lot.floors > 0 && lot.plants >= lot.floors) {
    if (chance(rates.collapse)) next.floors = -1
  } else if (lot.plants <= life.buildLimit) {
    if (chance(rates.build + cityAround * rates.buildNear)) next.floors = 1
  }

  return next
}

function apply(lot, delta) {
  const floors = Math.min(
    Math.max(lot.floors + delta.floors, 0),
    world.maxFloors
  )
  const plants = Math.min(
    Math.max(lot.plants + delta.plants, 0),
    world.maxPlants
  )
  if (floors === lot.floors && plants === lot.plants) return false

  lot.floors = floors
  lot.plants = plants
  updatePattern(lot)
  return true
}

// никто не вымирает насовсем: ветер приносит семя, приходят строители
function rescue() {
  const { city, plants } = balance()
  const changed = []

  if (plants === 0) {
    const lot = randomItem(allLots())
    lot.plants = 2
    changed.push(lot)
  }
  if (city === 0) {
    const lot = [...allLots()].sort((a, b) => a.plants - b.plants)[0]
    lot.plants = 0
    lot.floors = 2
    updatePattern(lot)
    changed.push(lot)
  }
  return changed
}

// один вздох мира — вызывается каждую четверть
export function live() {
  if (!life.running) return

  // сначала решаем судьбу всех, потом применяем: порядок обхода не важен
  const fates = allLots()
    .filter(() => chance(1 / life.slices))
    .map((lot) => [lot, fate(lot)])

  const changed = fates
    .filter(([lot, delta]) => apply(lot, delta))
    .map(([lot]) => lot)

  notify([...new Set([...changed, ...rescue()])])
}

export function setLife(running) {
  life.running = running
}
