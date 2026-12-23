import {
  world,
  balance,
  onWorldChange,
  randomizeWorld,
  shuffleRotations,
  clearWorld
} from './world.js'
import {
  sequencer,
  voices,
  onStep,
  onPlants,
  isPlaying,
  play,
  stop,
  setTempo,
  setVoiceMute
} from './sequencer.js'
import {
  createSlider,
  createPlayToggle,
  createButton,
  createLinks
} from './ui/controls.js'
import { createHandUI } from './hand.js'
import { t } from './i18n.js'

// ПАНЕЛЬ — одна строка: транспорт, мир (сам или вручную, что сажаем)
// и колонки двух голосов. Клик по названию голоса глушит его

export const panel = {
  playToggle: null,
  stepElements: [],
  columns: []
}

// ТРАНСПОРТ

export function togglePlay() {
  if (isPlaying()) {
    stop()
  } else {
    play()
  }

  renderPlay()
}

export function renderPlay() {
  panel.playToggle.setActive(isPlaying())
}

function createSteps() {
  const element = document.createElement('div')
  element.className = 'Steps'

  panel.stepElements = Array.from({ length: world.steps }, (_, index) => {
    const step = document.createElement('div')
    step.className = 'step'
    // доли такта чуть заметнее
    if (index % 4 === 0) step.classList.add('beat')
    element.appendChild(step)
    return step
  })

  return element
}

function initTransportUI(container) {
  const head = document.createElement('div')
  head.className = 'head'

  panel.playToggle = createPlayToggle(t('play.label'), isPlaying(), togglePlay)
  head.appendChild(panel.playToggle.element)
  head.appendChild(createSteps())
  container.appendChild(head)

  container.appendChild(
    createSlider(
      t('tempo'),
      {
        min: 60,
        max: 160,
        step: 1,
        value: sequencer.bpm,
        format: (value) => `${value}`
      },
      setTempo
    )
  )
}

// МИР

function initWorldUI(container) {
  container.append(
    ...createHandUI(),
    createLinks([
      createButton(t('random'), randomizeWorld),
      createButton(t('rhythm'), shuffleRotations),
      createButton(t('clear'), clearWorld)
    ])
  )
}

// ГОЛОСА

export function toggleVoice(index) {
  const voice = voices[index]
  setVoiceMute(voice, !voice.channel.mute)
  panel.columns[index].element.classList.toggle('off', voice.channel.mute)
}

function createVoiceColumn(voice, index) {
  const element = document.createElement('div')
  element.className = 'Voice'
  element.style.setProperty('--accent', voice.color)
  element.innerHTML = `
    <div class="head">
      <button class="name" title="${voice.hint} · ${t('voiceKey')} ${index + 1}">
        <span class="mark"></span>${voice.title}
      </button>
      <div class="share" title="${t('share')}"><div class="fill"></div></div>
      <span class="value"></span>
    </div>
  `

  element
    .querySelector('.name')
    .addEventListener('click', () => toggleVoice(index))

  const { channel } = voice
  element.appendChild(
    createSlider(
      t('volume'),
      {
        min: -40,
        max: 6,
        step: 1,
        value: channel.volume,
        format: (value) => `${value}`
      },
      (value) => {
        channel.volume = value
        channel.node.volume.rampTo(value, 0.05)
      }
    )
  )

  const effect = voice[voice.fx.key]
  element.appendChild(
    createSlider(
      voice.fx.title,
      {
        min: 0,
        max: 1,
        step: 0.01,
        value: effect.wet,
        format: (value) => `${Math.round(value * 100)}`
      },
      (value) => effect.node.wet.rampTo(value, 0.05)
    )
  )

  return {
    id: voice.id,
    element,
    mark: element.querySelector('.mark'),
    fill: element.querySelector('.fill'),
    share: element.querySelector('.head .value')
  }
}

// сколько сейчас в квартале города и сколько растений
function renderShares() {
  const shares = balance()
  panel.columns.forEach(({ id, fill, share }) => {
    fill.style.transform = `scaleX(${shares[id]})`
    share.innerText = Math.round(shares[id] * 100)
  })
}

// метка голоса вспыхивает на ноте — как окна домов и листва
function flashMark(index, duration) {
  panel.columns[index].mark.animate([{ opacity: 1 }, { opacity: 0.35 }], {
    duration,
    easing: 'ease-out'
  })
}

function showStep(step, hits) {
  panel.stepElements.forEach((element, index) => {
    element.classList.toggle('current', index === step)
  })
  if (hits.length) flashMark(0, 240)
}

export function initPanelUI() {
  initTransportUI(document.getElementById('transport'))
  initWorldUI(document.getElementById('world'))

  panel.columns = voices.map(createVoiceColumn)
  document
    .getElementById('voices')
    .append(...panel.columns.map(({ element }) => element))

  onWorldChange(renderShares)
  renderShares()

  onStep(showStep)
  onPlants(() => flashMark(1, 900))
}
