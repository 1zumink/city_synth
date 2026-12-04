import { euclid, randomInt, clamp } from './utilities.js'

// МОДЕЛЬ КВАРТАЛА — 4 улицы по 8 участков. Улица задаёт голос,
// номер участка — ноту, этажи — сколько ударов в такте у петли дома.
// Квартал ничего не знает про звук и графику: он только хранит этажи
// и сообщает подписчикам, что что-то поменялось

export const city = {
  streets: 4,
  plots: 8,
  maxFloors: 8,
  // шагов в петле дома: 16 шестнадцатых = 1 такт
  steps: 16,
  buildings: [],
  listeners: []
}

function createBuilding(street, plot) {
  return {
    street,
    plot,
    floors: 0,
    rotation: randomInt(0, city.steps - 1),
    pattern: []
  }
}

function updatePattern(building) {
  building.pattern = euclid(building.floors, city.steps, building.rotation)
}

function notify(changed) {
  writeHash()
  city.listeners.forEach((listener) => listener(changed))
}

// подписка на изменения: в колбэк приходят изменённые дома
export function onCityChange(listener) {
  city.listeners.push(listener)
}

export function getBuilding(street, plot) {
  return city.buildings[street]?.[plot]
}

export function allBuildings() {
  return city.buildings.flat()
}

export function setFloors(building, floors) {
  const next = clamp(floors, 0, city.maxFloors)
  if (next === building.floors) return

  building.floors = next
  updatePattern(building)
  notify([building])
}

export function raise(building) {
  setFloors(building, building.floors + 1)
}

export function lower(building) {
  setFloors(building, building.floors - 1)
}

// много маленьких домов и мало высоких — так квартал звучит не кашей
export function randomizeCity() {
  allBuildings().forEach((building) => {
    building.floors =
      Math.random() < 0.4
        ? 0
        : Math.ceil(Math.pow(Math.random(), 1.6) * city.maxFloors)
    building.rotation = randomInt(0, city.steps - 1)
    updatePattern(building)
  })

  notify(allBuildings())
}

// высоты те же, но удары у каждого дома сдвигаются — новый грув
export function shuffleRotations() {
  allBuildings().forEach((building) => {
    building.rotation = randomInt(0, city.steps - 1)
    updatePattern(building)
  })

  notify(allBuildings())
}

export function clearCity() {
  allBuildings().forEach((building) => {
    building.floors = 0
    updatePattern(building)
  })

  notify(allBuildings())
}

// ССЫЛКА НА КВАРТАЛ — этажи (по цифре на дом) и сдвиги (по hex-цифре)
// хранятся в адресе: #40012000…-3a0f…  Открыл ссылку — тот же квартал

function writeHash() {
  const buildings = allBuildings()
  const floors = buildings.map((b) => b.floors).join('')
  const rotations = buildings.map((b) => b.rotation.toString(16)).join('')

  history.replaceState(null, '', `#${floors}-${rotations}`)
}

function readHash() {
  const count = city.streets * city.plots
  const match = location.hash.match(
    new RegExp(`^#([0-${city.maxFloors}]{${count}})-([0-9a-f]{${count}})$`)
  )

  if (!match) return false

  allBuildings().forEach((building, index) => {
    building.floors = Number(match[1][index])
    building.rotation = parseInt(match[2][index], 16)
  })

  return true
}

export function initCity() {
  city.buildings = Array.from({ length: city.streets }, (_, street) =>
    Array.from({ length: city.plots }, (_, plot) =>
      createBuilding(street, plot)
    )
  )

  readHash()
  allBuildings().forEach(updatePattern)

  // вставили в адрес чужую ссылку на квартал — перестраиваемся без перезагрузки
  window.addEventListener('hashchange', () => {
    if (!readHash()) return
    allBuildings().forEach(updatePattern)
    notify(allBuildings())
  })
}
