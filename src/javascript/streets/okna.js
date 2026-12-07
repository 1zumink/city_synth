import * as Tone from 'tone'
import { t } from '../i18n.js'

// ОКНА — арпеджио, мерцающие огоньки сверху. FM-колокольчик,
// цепочка: пинг-понг-эхо → реверб → канал

export const okna = {
  id: 'okna',
  title: t('okna.title'),
  hint: t('okna.hint'),
  key: 'Digit3',
  color: '#ffb020',
  notes: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'],
  voicesPerStep: 3,
  noteLength: '16n',
  synth: {
    volume: -12,
    maxPolyphony: 24,
    options: {
      harmonicity: 3,
      modulationIndex: 6,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: {
        attack: 0.002,
        decay: 0.3,
        sustain: 0.05,
        release: 0.6
      },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.2,
        sustain: 0,
        release: 0.2
      }
    },
    node: null
  },
  pingPongDelay: {
    wet: 0.3,
    delayTime: '8n.',
    maxDelay: 1,
    feedback: 0.35,
    node: null
  },
  reverb: {
    wet: 0.3,
    decay: 2.5,
    node: null
  },
  channel: {
    volume: -8,
    pan: 0.3,
    mute: false,
    node: null
  },
  fx: { title: t('okna.fx'), key: 'pingPongDelay' }
}

export function initOkna(output) {
  okna.synth.node = new Tone.PolySynth({
    voice: Tone.FMSynth,
    maxPolyphony: okna.synth.maxPolyphony,
    volume: okna.synth.volume,
    options: okna.synth.options
  })
  okna.pingPongDelay.node = new Tone.PingPongDelay(okna.pingPongDelay)
  okna.reverb.node = new Tone.Reverb(okna.reverb)
  okna.channel.node = new Tone.Channel(okna.channel).connect(output)

  okna.synth.node.chain(
    okna.pingPongDelay.node,
    okna.reverb.node,
    okna.channel.node
  )
}

export function playOkna(building, time, velocity) {
  okna.synth.node.triggerAttackRelease(
    okna.notes[building.plot],
    okna.noteLength,
    time,
    velocity
  )
}
