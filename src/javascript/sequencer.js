import * as Tone from 'tone'
import { world, saturation, onWorldChange } from './world.js'
import { initEffects, tuneEffects, tuneDelays } from './effects.js'
import {
  cityVoice,
  initCityVoice,
  playCityStep,
  tuneCityVoice
} from './voices/city.js'
import {
  plantsVoice,
  initPlantsVoice,
  playPlants,
  tunePlantsVoice
} from './voices/plants.js'

// СЕКВЕНСОР — две петли на одном транспорте: город бьёт шестнадцатыми,
// растения поют пунктирными восьмыми. Рисунки читаются заново на каждом
// шаге, поэтому изменения квартала слышны сразу

export const sequencer = {
  subdivision: '16n',
  bpm: 100,
  stepListeners: [],
  plantListeners: []
}

export const voices = [cityVoice, plantsVoice]

// подписка на шаги города: (step, участки) — вспышки окон и индикатор
export function onStep(listener) {
  sequencer.stepListeners.push(listener)
}

// подписка на ноты растений: (участки) — вспышки листвы
export function onPlants(listener) {
  sequencer.plantListeners.push(listener)
}

// подсветка — в такт со звуком, а не раньше
function draw(time, callback) {
  Tone.getDraw().schedule(callback, time)
}

function tuneVoices() {
  const amounts = saturation()
  tuneCityVoice(amounts)
  tunePlantsVoice(amounts)
  tuneEffects(amounts)
}

export function initVoices(output) {
  // темп задаём до эффектов: их задержки считаются от него
  Tone.getTransport().bpm.value = sequencer.bpm

  initCityVoice(output)
  initPlantsVoice(output)
  initEffects()

  onWorldChange(tuneVoices)
  tuneVoices()
}

export function initSequencer() {
  new Tone.Sequence(
    (time, step) => {
      const hits = playCityStep(step, time)
      draw(time, () =>
        sequencer.stepListeners.forEach((listener) => listener(step, hits))
      )
    },
    Array.from({ length: world.steps }, (_, step) => step),
    sequencer.subdivision
  ).start(0)

  new Tone.Loop((time) => {
    const lots = playPlants(time)
    if (!lots.length) return
    draw(time, () =>
      sequencer.plantListeners.forEach((listener) => listener(lots))
    )
  }, plantsVoice.interval).start(0)
}

export function isPlaying() {
  return Tone.getTransport().state === 'started'
}

export function play() {
  Tone.getTransport().start()
}

export function stop() {
  Tone.getTransport().stop()
  sequencer.stepListeners.forEach((listener) => listener(-1, []))
}

export function setTempo(bpm) {
  Tone.getTransport().bpm.value = bpm
  tuneDelays()
}
