import * as Tone from 'tone'
import { world, balance, onWorldChange } from './world.js'
import { live } from './life.js'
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

// СЕКВЕНСОР — три петли на одном транспорте:
// город бьёт шестнадцатыми, растения поют пунктирными восьмыми,
// а раз в четверть мир делает вдох (life.js). Рисунки читаются заново
// на каждом шаге, поэтому изменения мира слышны сразу

export const sequencer = {
  subdivision: '16n',
  lifeInterval: '4n',
  bpm: 100,
  stepListeners: [],
  plantListeners: [],
  idleTimer: null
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
  const shares = balance()
  tuneCityVoice(shares)
  tunePlantsVoice(shares)
}

export function initVoices(output) {
  initCityVoice(output)
  initPlantsVoice(output)

  onWorldChange(tuneVoices)
  tuneVoices()
}

export function initSequencer() {
  const transport = Tone.getTransport()
  transport.bpm.value = sequencer.bpm

  // мир вдыхает чуть раньше доли — на саму долю он уже новый
  transport.scheduleRepeat(live, sequencer.lifeInterval, '16n')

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

  // до первого клика звука нет, но мир уже живёт — в том же темпе
  sequencer.idleTimer = setInterval(live, 60000 / sequencer.bpm)
}

export function isPlaying() {
  return Tone.getTransport().state === 'started'
}

export function play() {
  clearInterval(sequencer.idleTimer)
  Tone.getTransport().start()
}

// стоп останавливает и музыку, и мир: они одно и то же
export function stop() {
  Tone.getTransport().stop()
  sequencer.stepListeners.forEach((listener) => listener(-1, []))
}

export function setTempo(bpm) {
  Tone.getTransport().bpm.rampTo(bpm, 0.1)
}

export function setVoiceMute({ channel }, mute) {
  channel.mute = mute
  channel.node.mute = mute
}
