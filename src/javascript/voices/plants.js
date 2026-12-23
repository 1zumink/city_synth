import * as Tone from 'tone'
import { world, allLots } from '../world.js'
import { t } from '../i18n.js'

// ГОЛОС РАСТЕНИЙ — мягкий и тягучий, живёт мимо сетки города. Его петля
// идёт пунктирными восьмыми (3 против 4), а нота на каждом шаге — дело
// случая: чем больше зелени, тем чаще, громче, гуще и длиннее.
// Участок задаёт ноту, густые заросли поют октавой выше.
// Цепочка: фильтр → хорус → эхо → реверб → канал

export const plantsVoice = {
  id: 'plants',
  title: t('plants.title'),
  hint: t('plants.hint'),
  color: '#3fae5a',
  notes: ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'],
  interval: '8n.',
  // с какой густоты участок поёт октавой выше
  octaveFrom: 6,
  // [почти нет зелени, всё заросло]
  chance: [0.15, 0.95],
  chord: [1, 3],
  // длина ноты и случайное опоздание, в секундах
  noteLength: [0.5, 2.6],
  lateness: 0.09,
  velocity: [0.35, 0.85],
  synth: {
    volume: 11,
    maxPolyphony: 24,
    options: {
      harmonicity: 1.5,
      oscillator: { type: 'triangle' },
      modulation: { type: 'sine' },
      envelope: { attack: 0.35, decay: 0.4, sustain: 0.7, release: 1.8 },
      modulationEnvelope: {
        attack: 0.8,
        decay: 0.2,
        sustain: 0.8,
        release: 1.2
      }
    },
    node: null
  },
  filter: {
    type: 'lowpass',
    frequency: 900,
    range: [600, 4500],
    node: null
  },
  chorus: { wet: 0.5, frequency: 0.6, delayTime: 4, depth: 0.7, node: null },
  pingPongDelay: {
    wet: 0.25,
    delayTime: '4n.',
    maxDelay: 2,
    feedback: 0.3,
    range: [0.15, 0.5],
    node: null
  },
  reverb: { wet: 0.45, decay: 6, node: null },
  channel: { volume: -6, pan: 0.2, mute: false, node: null },
  fx: { title: t('plants.fx'), key: 'reverb' },
  // доля зелени в квартале, обновляется вместе с миром
  share: 0
}

const between = ([from, to], amount) => from + (to - from) * amount

export function initPlantsVoice(output) {
  const { synth, filter, chorus, pingPongDelay, reverb, channel } = plantsVoice

  synth.node = new Tone.PolySynth({
    voice: Tone.AMSynth,
    maxPolyphony: synth.maxPolyphony,
    volume: synth.volume,
    options: synth.options
  })
  filter.node = new Tone.Filter({
    type: filter.type,
    frequency: filter.frequency
  })
  chorus.node = new Tone.Chorus(chorus).start()
  pingPongDelay.node = new Tone.PingPongDelay({
    wet: pingPongDelay.wet,
    delayTime: pingPongDelay.delayTime,
    maxDelay: pingPongDelay.maxDelay,
    feedback: pingPongDelay.feedback
  })
  reverb.node = new Tone.Reverb(reverb)
  channel.node = new Tone.Channel(channel).connect(output)

  synth.node.chain(
    filter.node,
    chorus.node,
    pingPongDelay.node,
    reverb.node,
    channel.node
  )
}

// случайный заросший участок: гуще заросли — выше шанс
function pickLot(lots) {
  let ticket =
    Math.random() * lots.reduce((total, lot) => total + lot.plants, 0)
  return lots.find((lot) => (ticket -= lot.plants) < 0)
}

// возвращает прозвучавшие участки: по ним вспыхивает листва
export function playPlants(time) {
  const { share } = plantsVoice
  const green = allLots().filter((lot) => lot.plants > 0)
  if (!green.length || Math.random() > between(plantsVoice.chance, share)) {
    return []
  }

  const size = Math.round(between(plantsVoice.chord, share * Math.random()))
  const voices = new Map()
  for (let i = 0; i < size; i++) {
    const lot = pickLot(green)
    if (lot) voices.set(noteOf(lot), lot)
  }

  voices.forEach((lot, note) => {
    plantsVoice.synth.node.triggerAttackRelease(
      note,
      between(plantsVoice.noteLength, share),
      time + Math.random() * plantsVoice.lateness,
      between(plantsVoice.velocity, lot.plants / world.maxPlants) /
        Math.sqrt(voices.size)
    )
  })

  return [...voices.values()]
}

function noteOf(lot) {
  const note = Tone.Frequency(plantsVoice.notes[lot.plot])
  return note.transpose(lot.plants >= plantsVoice.octaveFrom ? 12 : 0).toNote()
}

// больше зелени — ярче тембр и длиннее эхо
export function tunePlantsVoice({ plants }) {
  const { filter, pingPongDelay } = plantsVoice
  plantsVoice.share = plants

  const [low, high] = filter.range
  filter.node.frequency.rampTo(low * Math.pow(high / low, plants), 0.6)
  pingPongDelay.node.feedback.rampTo(between(pingPongDelay.range, plants), 0.6)
}
