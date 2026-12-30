import * as Tone from 'tone'

// Мастер: каналы голосов → Gain → компрессор → лимитер → выход.
// Рекордер слушает самый конец — записывается ровно то, что слышно

export const mixer = {
  master: {
    // запас под все эффекты сразу
    gain: 0.7,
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
  // лимитер пропускает короткие пики, поэтому после него ещё запас
  output: {
    gain: 0.75,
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
  mixer.output.node = new Tone.Gain(mixer.output.gain)
  mixer.recorder.node = new Tone.Recorder()

  mixer.master.node.chain(
    mixer.compressor.node,
    mixer.limiter.node,
    mixer.output.node,
    Tone.getDestination()
  )

  mixer.output.node.connect(mixer.recorder.node)
}
