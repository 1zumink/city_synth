import * as Tone from 'tone'
import { t } from '../i18n.js'

// ДВОРЫ — аккорды, тёплый фон квартала. У каждого участка свой аккорд
// ля минора. Цепочка: фильтр → хорус → реверб → канал

export const dvory = {
  id: 'dvory',
  title: t('dvory.title'),
  hint: t('dvory.hint'),
  key: 'Digit2',
  color: '#2bb673',
  chords: [
    ['A3', 'C4', 'E4'], // Am
    ['C4', 'E4', 'G4'], // C
    ['D4', 'F4', 'A4'], // Dm
    ['E4', 'G4', 'B4'], // Em
    ['F3', 'A3', 'C4'], // F
    ['G3', 'B3', 'D4'], // G
    ['A3', 'C4', 'E4', 'G4'], // Am7
    ['F3', 'A3', 'C4', 'E4'] // Fmaj7
  ],
  // аккорды тяжёлые: на шаге звучит один дом — самый высокий
  voicesPerStep: 1,
  noteLength: '8n',
  synth: {
    volume: -14,
    maxPolyphony: 32,
    options: {
      oscillator: {
        type: 'fatsawtooth',
        count: 2,
        spread: 24
      },
      envelope: {
        attack: 0.02,
        decay: 0.4,
        sustain: 0.3,
        release: 0.6
      }
    },
    node: null
  },
  filter: {
    type: 'lowpass',
    frequency: 1800,
    Q: 0.7,
    node: null
  },
  chorus: {
    wet: 0.5,
    frequency: 1.5,
    delayTime: 3.5,
    depth: 0.6,
    node: null
  },
  reverb: {
    wet: 0.35,
    decay: 3,
    node: null
  },
  channel: {
    volume: -8,
    pan: -0.3,
    mute: false,
    node: null
  },
  fx: { title: t('dvory.fx'), key: 'reverb' }
}

export function initDvory(output) {
  dvory.synth.node = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: dvory.synth.maxPolyphony,
    volume: dvory.synth.volume,
    options: dvory.synth.options
  })
  dvory.filter.node = new Tone.Filter(dvory.filter)
  dvory.chorus.node = new Tone.Chorus(dvory.chorus).start()
  dvory.reverb.node = new Tone.Reverb(dvory.reverb)
  dvory.channel.node = new Tone.Channel(dvory.channel).connect(output)

  dvory.synth.node.chain(
    dvory.filter.node,
    dvory.chorus.node,
    dvory.reverb.node,
    dvory.channel.node
  )
}

export function playDvory(building, time, velocity) {
  dvory.synth.node.triggerAttackRelease(
    dvory.chords[building.plot],
    dvory.noteLength,
    time,
    velocity
  )
}
