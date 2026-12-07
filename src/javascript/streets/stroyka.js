import * as Tone from 'tone'
import kick from '../../samples/BT7A0D0.WAV'
import lowTom from '../../samples/LT3D3.WAV'
import midTom from '../../samples/MT3D3.WAV'
import snare from '../../samples/ST0T3S7.WAV'
import clap from '../../samples/HANDCLP1.WAV'
import rim from '../../samples/RIM127.WAV'
import closedHat from '../../samples/HHCD2.WAV'
import openHat from '../../samples/HHOD4.WAV'
import { t } from '../i18n.js'

// СТРОЙКА — перкуссия TR-909, стук квартала. Каждый участок — свой
// барабан, от бочки слева до открытого хэта справа.
// Цепочка: биткрашер → маленькая комната → канал

export const stroyka = {
  id: 'stroyka',
  title: t('stroyka.title'),
  hint: t('stroyka.hint'),
  key: 'Digit4',
  color: '#ff5a4e',
  samples: [kick, lowTom, midTom, snare, clap, rim, closedHat, openHat],
  voicesPerStep: 8,
  players: {
    volume: -4,
    node: null
  },
  bitCrusher: {
    wet: 0,
    bits: 6,
    node: null
  },
  jcReverb: {
    wet: 0.12,
    roomSize: 0.2,
    node: null
  },
  channel: {
    volume: -6,
    pan: 0,
    mute: false,
    node: null
  },
  fx: { title: t('stroyka.fx'), key: 'bitCrusher' }
}

export function initStroyka(output) {
  const urls = Object.fromEntries(
    stroyka.samples.map((url, index) => [index, url])
  )

  stroyka.players.node = new Tone.Players({
    urls,
    volume: stroyka.players.volume
  })
  stroyka.bitCrusher.node = new Tone.BitCrusher(stroyka.bitCrusher)
  stroyka.jcReverb.node = new Tone.JCReverb(stroyka.jcReverb)
  stroyka.channel.node = new Tone.Channel(stroyka.channel).connect(output)

  stroyka.players.node.chain(
    stroyka.bitCrusher.node,
    stroyka.jcReverb.node,
    stroyka.channel.node
  )
}

export function playStroyka(building, time, velocity) {
  const player = stroyka.players.node.player(String(building.plot))
  if (!player.loaded) return

  player.volume.setValueAtTime(Tone.gainToDb(velocity), time)
  player.start(time)
}
