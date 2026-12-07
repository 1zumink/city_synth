import * as Tone from 'tone'
import { createClock } from '../utilities.js'
import { t } from '../i18n.js'

// МЕТРО — бас, гул под кварталом. Моносинт: на шаге звучит один дом —
// самый высокий из тех, у кого удар. Цепочка: фильтр → искажение → канал

export const metro = {
  id: 'metro',
  title: t('metro.title'),
  hint: t('metro.hint'),
  key: 'Digit1',
  color: '#4f7cff',
  // ноты участков слева направо: ля-минорная пентатоника
  notes: ['A1', 'C2', 'D2', 'E2', 'G2', 'A2', 'C3', 'D3'],
  // сколько домов улицы может прозвучать на одном шаге
  voicesPerStep: 1,
  noteLength: '16n',
  synth: {
    volume: -4,
    portamento: 0.02,
    oscillator: {
      type: 'sawtooth'
    },
    filter: {
      type: 'lowpass',
      rolloff: -24,
      Q: 3
    },
    envelope: {
      attack: 0.005,
      decay: 0.25,
      sustain: 0.4,
      release: 0.3
    },
    filterEnvelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.2,
      release: 0.3,
      baseFrequency: 120,
      octaves: 3.5
    },
    node: null
  },
  filter: {
    type: 'lowpass',
    frequency: 1400,
    node: null
  },
  distortion: {
    wet: 0.25,
    distortion: 0.5,
    oversample: '2x',
    node: null
  },
  channel: {
    volume: -6,
    pan: 0,
    mute: false,
    node: null
  },
  // какой эффект крутит бегунок «Эффект» на карточке улицы
  fx: { title: t('metro.fx'), key: 'distortion' },
  clock: createClock()
}

export function initMetro(output) {
  metro.synth.node = new Tone.MonoSynth(metro.synth)
  metro.filter.node = new Tone.Filter(metro.filter)
  metro.distortion.node = new Tone.Distortion(metro.distortion)
  metro.channel.node = new Tone.Channel(metro.channel).connect(output)

  metro.synth.node.chain(
    metro.filter.node,
    metro.distortion.node,
    metro.channel.node
  )
}

export function playMetro(building, time, velocity) {
  metro.synth.node.triggerAttackRelease(
    metro.notes[building.plot],
    metro.noteLength,
    metro.clock(time),
    velocity
  )
}
