import * as Tone from 'tone'

// Мастер: каналы голосов → Gain → компрессор → лимитер → выход.
// Рекордер слушает мастер после лимитера — записывается ровно то, что слышно

export const mixer = {
  master: {
    gain: 1,
    node: null
  },
  compressor: {
    threshold: -18,
    ratio: 3,
    attack: 0.01,
    release: 0.2,
    node: null
  },
  limiter: {
    threshold: -1,
    node: null
  },
  recorder: {
    node: null
  }
}

export function initMixer() {
  mixer.master.node = new Tone.Gain(mixer.master.gain)
  mixer.compressor.node = new Tone.Compressor(mixer.compressor)
  mixer.limiter.node = new Tone.Limiter(mixer.limiter)
  mixer.recorder.node = new Tone.Recorder()

  mixer.master.node.chain(
    mixer.compressor.node,
    mixer.limiter.node,
    Tone.getDestination()
  )

  mixer.limiter.node.connect(mixer.recorder.node)
}
