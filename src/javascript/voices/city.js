import * as Tone from 'tone'
import { world } from '../world.js'
import { t } from '../i18n.js'

// ГОЛОС ГОРОДА — жёсткий короткий щипок, строго по сетке шестнадцатых.
// Улица задаёт регистр (ближняя — бас, дальняя — верх), участок — ноту,
// этажи — сколько раз дом бьёт за такт (евклидов ритм, см. world.js).
// Цепочка: фильтр → искажение → канал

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
    maxPolyphony: 16,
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
  // срез едет вместе с миром: от заросшего квартала к застроенному
  filter: {
    type: 'lowpass',
    frequency: 1500,
    range: [600, 7000],
    node: null
  },
  distortion: {
    wet: 0.3,
    distortion: 0.45,
    oversample: '2x',
    node: null
  },
  channel: { volume: -6, pan: -0.2, mute: false, node: null },
  fx: { title: t('city.fx'), key: 'distortion' }
}

export function initCityVoice(output) {
  const { synth, filter, distortion, channel } = cityVoice

  synth.node = new Tone.PolySynth({
    voice: Tone.MonoSynth,
    maxPolyphony: synth.maxPolyphony,
    volume: synth.volume,
    options: synth.options
  })
  filter.node = new Tone.Filter({
    type: filter.type,
    frequency: filter.frequency
  })
  distortion.node = new Tone.Distortion(distortion)
  channel.node = new Tone.Channel(channel).connect(output)

  synth.node.chain(filter.node, distortion.node, channel.node)
}

// выше дом — громче удар; плющ на стенах его глушит
function velocityOf(lot) {
  const height = 0.5 + (lot.floors / world.maxFloors) * 0.5
  const ivy = 1 - (lot.plants / world.maxPlants) * 0.65
  return height * ivy
}

// На каждой улице звучит один дом — самый высокий из тех, у кого удар.
// Возвращает прозвучавшие участки: по ним вспыхивают окна
export function playCityStep(step, time) {
  const hits = world.lots
    .map(
      (street) =>
        street
          .filter((lot) => lot.floors > 0 && lot.pattern[step])
          .sort((a, b) => b.floors - a.floors)[0]
    )
    .filter(Boolean)

  // несколько домов разом звучат тише каждого по отдельности
  const mix = 1 / Math.sqrt(Math.max(hits.length, 1))

  hits.forEach((lot) => {
    const note = Tone.Frequency(cityVoice.scale[lot.plot])
      .transpose(12 * (lot.street + 1))
      .toNote()
    // верхние регистры тише баса
    const register = 1 - lot.street * 0.08

    cityVoice.synth.node.triggerAttackRelease(
      note,
      cityVoice.noteLength,
      time,
      velocityOf(lot) * register * mix
    )
  })

  return hits
}

// больше города — звук открытее и злее, больше зелени — глуше
export function tuneCityVoice({ city, plants }) {
  const [low, high] = cityVoice.filter.range
  const open = Math.min(Math.max(0.15 + city * 1.6 - plants * 0.35, 0), 1)
  cityVoice.filter.node.frequency.rampTo(low * Math.pow(high / low, open), 0.6)
}
