import * as Tone from 'tone'
import { city } from './city.js'
import { metro, initMetro, playMetro } from './streets/metro.js'
import { dvory, initDvory, playDvory } from './streets/dvory.js'
import { okna, initOkna, playOkna } from './streets/okna.js'
import { stroyka, initStroyka, playStroyka } from './streets/stroyka.js'

// СЕКВЕНСОР КВАРТАЛА — одна петля на 16 шестнадцатых.
// На каждом шаге каждая улица смотрит на свои дома: у кого в рисунке
// удар, тот звучит. Рисунок дома читается заново на каждом шаге,
// поэтому достроенный этаж слышен уже со следующей шестнадцатой

export const sequencer = {
  subdivision: '16n',
  bpm: 100,
  current: -1,
  node: null,
  listeners: []
}

// порядок = номер улицы в квартале, от ближней к дальней
export const streets = [
  { config: metro, init: initMetro, play: playMetro },
  { config: dvory, init: initDvory, play: playDvory },
  { config: okna, init: initOkna, play: playOkna },
  { config: stroyka, init: initStroyka, play: playStroyka }
]

// выше дом — громче удар
function velocityOf(building) {
  return 0.55 + (building.floors / city.maxFloors) * 0.45
}

// кто звучит на шаге: дома с ударом, сначала самые высокие
function hitsAt(street, step) {
  return city.buildings[street]
    .filter((building) => building.pattern[step])
    .sort((a, b) => b.floors - a.floors)
}

function playStep(time, step) {
  const hits = []

  streets.forEach(({ config, play }, street) => {
    const playing = hitsAt(street, step).slice(0, config.voicesPerStep)

    // несколько домов разом звучат тише каждого по отдельности
    const balance = 1 / Math.sqrt(Math.max(playing.length, 1))

    playing.forEach((building) => {
      play(building, time, velocityOf(building) * balance)
      hits.push(building)
    })
  })

  // подсветка — в такт со звуком, а не раньше
  Tone.getDraw().schedule(() => {
    sequencer.current = step
    sequencer.listeners.forEach((listener) => listener(step, hits))
  }, time)
}

// подписка на шаги: (step, hits) — для вспышек домов и индикатора
export function onStep(listener) {
  sequencer.listeners.push(listener)
}

export function initStreets(output) {
  streets.forEach(({ init }) => init(output))
}

export function initSequencer() {
  Tone.getTransport().bpm.value = sequencer.bpm

  const indices = Array.from({ length: city.steps }, (_, i) => i)

  sequencer.node = new Tone.Sequence(
    playStep,
    indices,
    sequencer.subdivision
  ).start(0)
}

export function isPlaying() {
  return Tone.getTransport().state === 'started'
}

export function play() {
  Tone.getTransport().start()
}

export function stop() {
  Tone.getTransport().stop()
  sequencer.current = -1
  sequencer.listeners.forEach((listener) => listener(-1, []))
}

export function setTempo(bpm) {
  Tone.getTransport().bpm.rampTo(bpm, 0.1)
}

export function setStreetMute(street, mute) {
  const channel = streets[street].config.channel
  channel.mute = mute
  channel.node.mute = mute
}
