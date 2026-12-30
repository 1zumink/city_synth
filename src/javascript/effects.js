import * as Tone from 'tone'
import { world, scheduleHash, onWorldChange } from './world.js'
import { mix } from './utilities.js'

// ЭФФЕКТЫ — по четыре на голос, каждый на своей клавише. На старте все
// выключены: кнопка вводит эффект на ближайшей доле, повторная — уводит.
// Сила растёт вместе с насыщенностью голоса: range — [мало, много].
// Перегруз, 8 бит, хорус и фейзер стоят в разрыв (меняется wet), а дробь,
// эхо и реверб получают посыл: закрыли его — хвост спокойно дозвучивает.
// Кто включён, записано в world.effects: это тоже часть ссылки на квартал

export const effects = [
  {
    id: 'overdrive',
    voice: 'city',
    code: 'KeyA',
    label: 'A',
    range: [0.35, 0.9],
    options: { distortion: 0.7, oversample: '2x' },
    create: (options) => new Tone.Distortion(options),
    node: null
  },
  {
    id: 'crusher',
    voice: 'city',
    code: 'KeyS',
    label: 'S',
    range: [0.5, 1],
    options: { bits: 3 },
    create: ({ bits }) => new Tone.BitCrusher(bits),
    node: null
  },
  {
    // удар рассыпается на тридцать вторые
    id: 'roll',
    voice: 'city',
    code: 'KeyD',
    label: 'D',
    send: true,
    delay: '32n',
    range: [0.4, 0.8],
    options: { feedback: 0.7, maxDelay: 1 },
    create: (options) => new Tone.FeedbackDelay(options),
    node: null
  },
  {
    id: 'cityEcho',
    voice: 'city',
    code: 'KeyF',
    label: 'F',
    send: true,
    delay: '8n.',
    range: [0.3, 0.65],
    options: { feedback: 0.45, maxDelay: 2 },
    create: (options) => new Tone.FeedbackDelay(options),
    node: null
  },
  {
    id: 'chorus',
    voice: 'plants',
    code: 'KeyG',
    label: 'G',
    range: [0.4, 0.8],
    options: { frequency: 1.2, delayTime: 5, depth: 0.9 },
    create: (options) => new Tone.Chorus(options).start(),
    node: null
  },
  {
    id: 'phaser',
    voice: 'plants',
    code: 'KeyH',
    label: 'H',
    range: [0.5, 0.9],
    options: { frequency: 0.4, octaves: 4, baseFrequency: 300, Q: 6 },
    create: (options) => new Tone.Phaser(options),
    node: null
  },
  {
    id: 'plantsEcho',
    voice: 'plants',
    code: 'KeyJ',
    label: 'J',
    send: true,
    delay: '4n.',
    range: [0.35, 0.75],
    options: { feedback: 0.5, maxDelay: 2 },
    create: (options) => new Tone.PingPongDelay(options),
    node: null
  },
  {
    id: 'reverb',
    voice: 'plants',
    code: 'KeyK',
    label: 'K',
    send: true,
    range: [0.5, 1.2],
    options: { decay: 7 },
    create: (options) => new Tone.Reverb(options),
    node: null
  }
]

// плавность входа и выхода: без щелчка, но всё ещё в долю
const FADE = 0.04

const listeners = []

// подписка на включение и выключение — для кнопок в панели
export function onEffectsChange(listener) {
  listeners.push(listener)
}

export function isEffectOn(effect) {
  return Boolean(world.effects & (1 << effects.indexOf(effect)))
}

// ставит эффекты голоса между источником и каналом
export function connectEffects(voiceId, source, output) {
  let last = source

  effects
    .filter(({ voice }) => voice === voiceId)
    .forEach((effect) => {
      effect.node = effect.create(effect.options)

      if (!effect.send) {
        effect.amount = effect.node.wet
        effect.amount.value = 0
        last.connect(effect.node)
        last = effect.node
        return
      }

      // посыл рядом с сухим звуком, дальше они идут вместе
      const send = new Tone.Gain(0)
      const sum = new Tone.Gain(1)
      effect.amount = send.gain
      effect.node.wet.value = 1
      last.connect(sum)
      last.chain(send, effect.node, sum)
      last = sum
    })

  last.connect(output)
}

// ближайшая доля; пока квартал стоит — сразу
function nextBeat() {
  const transport = Tone.getTransport()
  return transport.state === 'started'
    ? transport.nextSubdivision('4n')
    : Tone.now()
}

function apply(effect) {
  const value = isEffectOn(effect)
    ? mix(effect.range, effect.saturation ?? 0)
    : 0
  if (value === effect.value) return

  effect.value = value
  // изменился квартал, а эффект ещё ждёт своей доли — ждём вместе с ним
  const time = Math.max(Tone.now(), effect.startsAt ?? 0)
  effect.amount.rampTo(value, FADE, time)
}

export function toggleEffect(effect) {
  world.effects ^= 1 << effects.indexOf(effect)
  effect.startsAt = nextBeat()
  apply(effect)
  scheduleHash()
  listeners.forEach((listener) => listener())
}

// вызывается, когда меняется квартал: { city, plants } от 0 до 1
export function tuneEffects(saturation) {
  effects.forEach((effect) => {
    effect.saturation = saturation[effect.voice]
    apply(effect)
  })
}

// задержки считаются от темпа, поэтому едут вместе с ним
export function tuneDelays() {
  effects
    .filter(({ delay }) => delay)
    .forEach(({ node, delay }) => {
      node.delayTime.rampTo(Tone.Time(delay).toSeconds(), 0.1)
    })
}

export function initEffects() {
  tuneDelays()
  // открыли чужую ссылку — кнопки показывают её эффекты
  onWorldChange(() => listeners.forEach((listener) => listener()))
}
