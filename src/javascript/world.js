import { euclid, randomInt, saturate } from './utilities.js'

// МОДЕЛЬ МИРА — квартал 4 × 8 участков. На каждом участке живут двое:
// город (floors — этажи дома) и растения (plants — густота зарослей).
// Человек задаёт только, сколько всего того и другого, а по участкам оно
// раскладывается случайно. Мир ничего не знает про звук и графику: он хранит
// числа и сообщает подписчикам, какие участки поменялись

export const world = {
  streets: 4,
  plots: 8,
  maxFloors: 8,
  maxPlants: 8,
  // шагов в петле дома: 16 шестнадцатых = 1 такт
  steps: 16,
  lots: [],
  // включённые эффекты, по биту на каждый (см. effects.js)
  effects: 0,
  listeners: []
}

// голос → что ему принадлежит на участке, сколько этого помещается
// и насколько охотно оно появляется именно здесь
const sides = {
  city: { key: 'floors', luck: 'cityLuck', max: world.maxFloors },
  plants: { key: 'plants', luck: 'plantsLuck', max: world.maxPlants }
}

// везучих участков мало: на них встают башни и густые заросли,
// остальные отстают — силуэт получается неровным, как у города
const randomLuck = () => 0.04 + Math.pow(Math.random(), 2.5)

function createLot(street, plot) {
  return {
    street,
    plot,
    floors: 0,
    plants: 0,
    cityLuck: randomLuck(),
    plantsLuck: randomLuck(),
    rotation: randomInt(0, world.steps - 1),
    pattern: []
  }
}

// этажи — сколько ударов в такте у дома
function updatePattern(lot) {
  lot.pattern = euclid(lot.floors, world.steps, lot.rotation)
}

function notify(changed) {
  if (!changed.length) return
  world.listeners.forEach((listener) => listener(changed))
}

// подписка на изменения: в колбэк приходят изменённые участки
export function onWorldChange(listener) {
  world.listeners.push(listener)
}

export function allLots() {
  return world.lots.flat()
}

function total({ key }) {
  return allLots().reduce((sum, lot) => sum + lot[key], 0)
}

function capacity({ max }) {
  return world.streets * world.plots * max
}

// сколько в квартале города и растений, от 0 до 1 — положение полос
export function levels() {
  const level = (side) => total(side) / capacity(side)
  return { city: level(sides.city), plants: level(sides.plants) }
}

// насколько густо звучит каждый голос, от 0 до 1
export function saturation() {
  const { city, plants } = levels()
  return { city: saturate(city), plants: saturate(plants) }
}

// случайный участок с учётом везения; weightOf — вес участка в розыгрыше
function draw(lots, weightOf) {
  let ticket = Math.random() * lots.reduce((sum, lot) => sum + weightOf(lot), 0)
  return lots.find((lot) => (ticket -= weightOf(lot)) < 0) ?? lots[0]
}

// Добавляет или убирает по одному, пока в квартале не станет сколько просили.
// Лишнее раньше уходит оттуда, где не везёт. На краях случайности нет:
// ноль — пусто, единица — полно везде
function fill(side, level) {
  const { key, luck, max } = side
  const changed = new Set()
  let difference = Math.round(level * capacity(side)) - total(side)

  while (difference !== 0) {
    const step = Math.sign(difference)
    const lot =
      step > 0
        ? draw(
            allLots().filter((lot) => lot[key] < max),
            (lot) => lot[luck]
          )
        : draw(
            allLots().filter((lot) => lot[key] > 0),
            (lot) => 1 / lot[luck]
          )
    lot[key] += step
    changed.add(lot)
    difference -= step
  }

  return changed
}

// id — 'city' или 'plants', level — от 0 до 1
export function setLevel(id, level) {
  const changed = [...fill(sides[id], level)]
  if (!changed.length) return

  changed.forEach(updatePattern)
  scheduleHash()
  notify(changed)
}

// столько же города и растений, но на других участках и в другом ритме
export function scatter() {
  const now = levels()

  allLots().forEach((lot) => {
    Object.assign(lot, createLot(lot.street, lot.plot))
  })
  fill(sides.city, now.city)
  fill(sides.plants, now.plants)

  allLots().forEach(updatePattern)
  scheduleHash()
  notify(allLots())
}

// ССЫЛКА НА КВАРТАЛ — #этажи-сдвиги-растения-эффекты: по одной цифре
// на участок (сдвиги в hex) и две hex-цифры на восемь эффектов. У старых
// ссылок последних частей нет — там просто нет зелени и эффектов

export function writeHash() {
  const lots = allLots()
  const floors = lots.map((lot) => lot.floors).join('')
  const rotations = lots.map((lot) => lot.rotation.toString(16)).join('')
  const plants = lots.map((lot) => lot.plants).join('')
  const effects = world.effects.toString(16).padStart(2, '0')

  history.replaceState(null, '', `#${floors}-${rotations}-${plants}-${effects}`)
}

// пока тянут полосу, мир меняется десятки раз в секунду, а браузеры
// ограничивают частые правки адреса — пишем, когда всё успокоилось
let hashTimer = null

export function scheduleHash() {
  clearTimeout(hashTimer)
  hashTimer = setTimeout(writeHash, 200)
}

function readHash() {
  const count = world.streets * world.plots
  const match = location.hash.match(
    new RegExp(
      `^#([0-${world.maxFloors}]{${count}})-([0-9a-f]{${count}})` +
        `(?:-([0-${world.maxPlants}]{${count}})(?:-([0-9a-f]{2}))?)?$`
    )
  )

  if (!match) return false

  world.effects = parseInt(match[4] ?? '0', 16)
  allLots().forEach((lot, index) => {
    lot.floors = Number(match[1][index])
    lot.rotation = parseInt(match[2][index], 16)
    lot.plants = Number(match[3]?.[index] ?? 0)
    updatePattern(lot)
  })

  return true
}

export function initWorld() {
  // без ссылки квартал пустой: обе полосы на нуле
  world.lots = Array.from({ length: world.streets }, (_, street) =>
    Array.from({ length: world.plots }, (_, plot) => createLot(street, plot))
  )
  readHash()

  // вставили в адрес чужую ссылку — перестраиваемся без перезагрузки
  window.addEventListener('hashchange', () => {
    if (readHash()) notify(allLots())
  })
}
