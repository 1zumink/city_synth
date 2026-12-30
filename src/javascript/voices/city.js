import * as Tone from 'tone'
import { world } from '../world.js'
import { connectEffects } from '../effects.js'
import { clamp, mix, mixFrequency } from '../utilities.js'
import { t } from '../i18n.js'

// ГОЛОС ГОРОДА — жёсткий короткий щипок, строго по сетке шестнадцатых.
// Улица задаёт регистр (ближняя — бас, дальняя — верх), участок — ноту,
// этажи — сколько раз дом бьёт за такт (евклидов ритм, см. world.js).
// Чем больше домов, тем насыщеннее: к щипку добавляются широкий слой
// и суб-бас, фильтр открывается, на улице бьют уже два дома сразу.
// Цепочка: слои → фильтр → эффекты (effects.js) → канал

export const cityVoice = {
  id: 'city',
  title: t('city.title'),
  hint: t('city.hint'),
  color: '#ff6a3d',
  // участки слева направо: ля-минорная пентатоника, октава — от улицы
  scale: ['A0', 'C1', 'D1', 'E1', 'G1', 'A1', 'C2', 'D2'],
  noteLength: '32n',
  synth: {
    volume: -1,
    maxPolyphony: 32,
    options: {
      oscillator: { type: 'square' },
      filter: { type: 'lowpass', rolloff: -24, Q: 4 },
      envelope: { attack: 0.002, decay: 0.16, sustain: 0.08, release: 0.12 },
      filterEnvelope: {
        attack: 0.002,
        decay: 0.12,
        sustain: 0.1,
        release: 0.1,
        baseFrequency: 260,
        octaves: 5
      }
    },
    node: null
  },
  // расстроенные пилы поверх щипка; from — с какой насыщенности слышно
  wide: {
    volume: -5,
    maxPolyphony: 32,
    from: 0.2,
    options: {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 35 },
      envelope: { attack: 0.002, decay: 0.22, sustain: 0.1, release: 0.2 }
    },
    node: null
  },
  // синус октавой ниже самого низкого удара, но не глубже lowest
  sub: {
    volume: -5,
    maxPolyphony: 8,
    from: 0.5,
    lowest: 'A1',
    options: {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 0.25, sustain: 0.2, release: 0.15 }
    },
    node: null
  },
  // с какой насыщенности на улице бьют два дома
  pairsFrom: 0.6,
  // срез едет вместе с миром: от заросшего квартала к застроенному
  filter: {
    type: 'lowpass',
    frequency: 1500,
    range: [500, 8000],
    node: null
  },
  // channelCount: 2 — иначе Channel сводит эхо и дробь в моно
  channel: { volume: -6, pan: -0.2, channelCount: 2, mute: false, node: null },
  // насыщенность, обновляется вместе с миром
  amount: 0
}

export function initCityVoice(output) {
  const { synth, wide, sub, filter, channel } = cityVoice

  synth.node = new Tone.PolySynth({
    voice: Tone.MonoSynth,
    maxPolyphony: synth.maxPolyphony,
    volume: synth.volume,
    options: synth.options
  })
  ;[wide, sub].forEach((layer) => {
    layer.node = new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: layer.maxPolyphony,
      volume: layer.volume,
      options: layer.options
    })
  })
  filter.node = new Tone.Filter({
    type: filter.type,
    frequency: filter.frequency
  })
  channel.node = new Tone.Channel(channel).connect(output)

  synth.node.connect(filter.node)
  wide.node.connect(filter.node)
  sub.node.connect(filter.node)
  connectEffects(cityVoice.id, filter.node, channel.node)
}

// сила слоя: 0 до порога from, дальше растёт до 1
function layerLevel({ from }) {
  return clamp((cityVoice.amount - from) / (1 - from), 0, 1)
}

// выше дом — громче удар; плющ на стенах его глушит
function velocityOf(lot) {
  const height = 0.5 + (lot.floors / world.maxFloors) * 0.5
  const ivy = 1 - (lot.plants / world.maxPlants) * 0.45
  return height * ivy
}

function noteOf(lot) {
  return Tone.Frequency(cityVoice.scale[lot.plot])
    .transpose(12 * (lot.street + 1))
    .toNote()
}

// На каждой улице звучит самый высокий дом из тех, у кого удар,
// а в насыщенном квартале — два.
// Возвращает прозвучавшие участки: по ним вспыхивают окна
export function playCityStep(step, time) {
  const { synth, wide, sub, amount, noteLength } = cityVoice
  const perStreet = amount >= cityVoice.pairsFrom ? 2 : 1
  // дома одной высоты вступают по очереди — получается мелодия, а не одна нота
  const turn = (lot) => (lot.plot + step * 3) % world.plots
  const hits = world.lots.flatMap((street) =>
    street
      .filter((lot) => lot.floors > 0 && lot.pattern[step])
      .sort((a, b) => b.floors - a.floors || turn(a) - turn(b))
      .slice(0, perStreet)
  )

  // каждый из нескольких домов чуть тише одного, но вместе они громче
  const share = Math.pow(Math.max(hits.length, 1), -0.3)

  hits.forEach((lot) => {
    const note = noteOf(lot)
    // верхние регистры тише баса
    const register = 1 - lot.street * 0.08

    const velocity = velocityOf(lot) * register * share

    synth.node.triggerAttackRelease(note, noteLength, time, velocity)
    const level = layerLevel(wide)
    if (level > 0) {
      wide.node.triggerAttackRelease(note, '16n', time, velocity * level)
    }
  })

  // улицы идут от ближней: первый удар — самый низкий
  const level = layerLevel(sub)
  if (hits.length && level > 0) {
    const note = Math.max(
      Tone.Frequency(noteOf(hits[0])).transpose(-12).toFrequency(),
      Tone.Frequency(sub.lowest).toFrequency()
    )
    sub.node.triggerAttackRelease(
      note,
      '16n',
      time,
      velocityOf(hits[0]) * level * 0.7
    )
  }

  return hits
}

// больше города — звук открытее и злее, больше зелени — глуше
export function tuneCityVoice({ city, plants }) {
  const { filter } = cityVoice
  cityVoice.amount = city

  const open = clamp(mix([0.2, 1], city) - plants * 0.3, 0, 1)
  filter.node.frequency.rampTo(mixFrequency(filter.range, open), 0.3)
}
