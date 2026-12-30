import * as Tone from 'tone'
import { world, allLots } from '../world.js'
import { connectEffects } from '../effects.js'
import { mix, mixFrequency } from '../utilities.js'
import { t } from '../i18n.js'

// ГОЛОС РАСТЕНИЙ — мягкий и тягучий, живёт мимо сетки города. Его петля
// идёт пунктирными восьмыми (3 против 4), а нота на каждом шаге — дело
// случая: чем больше зелени, тем чаще, громче, гуще и длиннее.
// В густой зелени одиночные ноты срастаются в аккорды, а над ними
// с другой стороны стерео появляется высокий отблеск.
// Участок задаёт ноту, густые заросли поют октавой выше.
// Цепочка: слои → фильтр → эффекты (effects.js) → канал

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
  chance: [0.4, 0.95],
  chord: [1, 4],
  // длина ноты — в долях, случайное опоздание — в секундах
  noteLength: [0.8, 3.5],
  lateness: 0.09,
  velocity: [0.35, 0.85],
  synth: {
    volume: 7,
    maxPolyphony: 36,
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
  // отблеск октавой выше самой высокой ноты аккорда
  shimmer: {
    volume: -4,
    maxPolyphony: 16,
    from: 0.45,
    pan: -0.7,
    options: {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.5, decay: 0.3, sustain: 0.6, release: 1.6 }
    },
    node: null
  },
  filter: {
    type: 'lowpass',
    frequency: 900,
    range: [600, 4500],
    node: null
  },
  // channelCount: 2 — иначе Channel сводит хорус и пинг-понг в моно
  channel: { volume: -6, pan: 0.2, channelCount: 2, mute: false, node: null },
  // насыщенность, обновляется вместе с миром
  amount: 0
}

export function initPlantsVoice(output) {
  const { synth, shimmer, filter, channel } = plantsVoice

  synth.node = new Tone.PolySynth({
    voice: Tone.AMSynth,
    maxPolyphony: synth.maxPolyphony,
    volume: synth.volume,
    options: synth.options
  })
  shimmer.node = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: shimmer.maxPolyphony,
    volume: shimmer.volume,
    options: shimmer.options
  })
  filter.node = new Tone.Filter({
    type: filter.type,
    frequency: filter.frequency
  })
  channel.node = new Tone.Channel(channel).connect(output)

  synth.node.connect(filter.node)
  shimmer.node.chain(new Tone.Panner(shimmer.pan), filter.node)
  connectEffects(plantsVoice.id, filter.node, channel.node)
}

// случайный заросший участок: гуще заросли — выше шанс
function pickLot(lots) {
  let ticket =
    Math.random() * lots.reduce((total, lot) => total + lot.plants, 0)
  return lots.find((lot) => (ticket -= lot.plants) < 0)
}

// возвращает прозвучавшие участки: по ним вспыхивает листва
export function playPlants(time) {
  const { synth, shimmer, amount } = plantsVoice
  const green = allLots().filter((lot) => lot.plants > 0)
  if (!green.length || Math.random() > mix(plantsVoice.chance, amount)) {
    return []
  }

  const size = Math.round(
    mix(plantsVoice.chord, amount * (0.5 + Math.random() * 0.5))
  )
  const voices = new Map()
  for (let i = 0; i < size; i++) {
    const lot = pickLot(green)
    if (lot) voices.set(noteOf(lot), lot)
  }

  const length =
    mix(plantsVoice.noteLength, amount) * Tone.Time('4n').toSeconds()

  voices.forEach((lot, note) => {
    synth.node.triggerAttackRelease(
      note,
      length,
      time + Math.random() * plantsVoice.lateness,
      mix(plantsVoice.velocity, lot.plants / world.maxPlants) /
        Math.sqrt(voices.size)
    )
  })

  if (amount > shimmer.from) {
    const top = Math.max(
      ...[...voices.keys()].map((note) => Tone.Frequency(note).toFrequency())
    )
    const level = (amount - shimmer.from) / (1 - shimmer.from)
    shimmer.node.triggerAttackRelease(top * 2, length / 2, time, level * 0.6)
  }

  return [...voices.values()]
}

function noteOf(lot) {
  const note = Tone.Frequency(plantsVoice.notes[lot.plot])
  return note.transpose(lot.plants >= plantsVoice.octaveFrom ? 12 : 0).toNote()
}

// больше зелени — ярче тембр
export function tunePlantsVoice({ plants }) {
  const { filter } = plantsVoice
  plantsVoice.amount = plants
  filter.node.frequency.rampTo(mixFrequency(filter.range, plants), 0.3)
}
