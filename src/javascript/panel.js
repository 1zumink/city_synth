import { city, randomizeCity, shuffleRotations, clearCity } from './city.js'
import {
  sequencer,
  streets,
  onStep,
  isPlaying,
  play,
  stop,
  setTempo,
  setStreetMute
} from './sequencer.js'
import {
  createSlider,
  createPlayToggle,
  createButton,
  createLinks
} from './ui/controls.js'
import { t } from './i18n.js'

// ПАНЕЛЬ — одна строка: транспорт (старт, шаги такта, темп, рандом)
// и колонки улиц. Клик по названию улицы глушит её

export const panel = {
  playToggle: null,
  tempoLabel: null,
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

  panel.stepElements = Array.from({ length: city.steps }, (_, index) => {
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

  container.appendChild(
    createLinks([
      createButton(t('random'), randomizeCity),
      createButton(t('rhythm'), shuffleRotations),
      createButton(t('clear'), clearCity)
    ])
  )
}

// УЛИЦЫ

export function toggleStreet(street) {
  setStreetMute(street, !streets[street].config.channel.mute)
  renderStreet(street)
}

function renderStreet(street) {
  const { mute } = streets[street].config.channel
  panel.columns[street].element.classList.toggle('off', mute)
}

function createStreetColumn({ config }, street) {
  const element = document.createElement('div')
  element.className = 'Street'
  element.style.setProperty('--accent', config.color)
  element.innerHTML = `
    <button class="name" title="${config.hint} · ${t('streetKey')} ${street + 1}">
      <span class="mark"></span>${config.title}
    </button>
  `

  element
    .querySelector('.name')
    .addEventListener('click', () => toggleStreet(street))

  const channel = config.channel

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

  const effect = config[config.fx.key]
  element.appendChild(
    createSlider(
      config.fx.title.toLowerCase(),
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

  return { element, mark: element.querySelector('.mark') }
}

function initStreetsUI(container) {
  // слева направо — от ближней улицы (внизу слева на экране) к дальней
  panel.columns = streets.map(createStreetColumn)
  panel.columns.forEach(({ element }) => container.appendChild(element))

  streets.forEach((_, street) => renderStreet(street))
}

function showStep(step, hits) {
  panel.stepElements.forEach((element, index) => {
    element.classList.toggle('current', index === step)
  })

  // метка улицы вспыхивает на ударе — как окна её домов
  new Set(hits.map((building) => building.street)).forEach((street) => {
    panel.columns[street].mark.animate([{ opacity: 1 }, { opacity: 0.35 }], {
      duration: 240,
      easing: 'ease-out'
    })
  })
}

export function initPanelUI(transportId, streetsId) {
  initTransportUI(document.getElementById(transportId))
  initStreetsUI(document.getElementById(streetsId))

  onStep(showStep)
}
