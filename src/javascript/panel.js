import {
  world,
  levels,
  setLevel,
  scatter,
  saturation,
  onWorldChange
} from './world.js'
import {
  sequencer,
  voices,
  onStep,
  onPlants,
  isPlaying,
  play,
  stop,
  setTempo
} from './sequencer.js'
import {
  effects,
  isEffectOn,
  toggleEffect,
  onEffectsChange
} from './effects.js'
import {
  createSlider,
  createPlayToggle,
  createButton,
  createEffectButton
} from './ui/controls.js'
import { createFader } from './ui/fader.js'
import { clamp } from './utilities.js'
import { t } from './i18n.js'

// УПРАВЛЕНИЕ — слева полоса города, справа полоса растений, снизу
// эффекты каждого под своей стороной, а между ними старт и темп

export const panel = {
  playToggle: null,
  stepElements: [],
  // id голоса → полоса и ряд эффектов
  faders: {},
  effectRows: {},
  effectButtons: [],
  // шаг полосы со стрелок
  nudge: 0.04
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
  const scatterButton = createButton(t('scatter'), scatter)
  scatterButton.title = t('scatter.hint')
  head.append(panel.playToggle.element, createSteps(), scatterButton)

  container.append(
    head,
    createSlider(
      'BPM',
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

// ПОЛОСЫ

export function nudgeLevel(id, direction) {
  const next = levels()[id] + direction * panel.nudge
  setLevel(id, clamp(next, 0, 1))
}

function initFaders() {
  voices.forEach((voice) => {
    const fader = createFader({
      title: voice.title,
      color: voice.color,
      onInput: (value) => setLevel(voice.id, value)
    })
    fader.element.title = voice.hint
    panel.faders[voice.id] = fader
    document.getElementById(`${voice.id}Fader`).appendChild(fader.element)
  })
}

// ЭФФЕКТЫ

function initEffectsUI() {
  voices.forEach((voice) => {
    const row = document.getElementById(`${voice.id}Effects`)
    row.style.setProperty('--accent', voice.color)
    panel.effectRows[voice.id] = row
  })

  effects.forEach((effect) => {
    const button = createEffectButton(effect.label, t(`fx.${effect.id}`), () =>
      toggleEffect(effect)
    )
    button.title = t(`fx.${effect.id}.hint`)
    panel.effectButtons.push({ effect, button })
    panel.effectRows[effect.voice].appendChild(button)
  })
}

function renderEffects() {
  panel.effectButtons.forEach(({ effect, button }) => {
    button.classList.toggle('active', isEffectOn(effect))
    button.setAttribute('aria-pressed', isEffectOn(effect))
  })
}

// полосы показывают, сколько всего в квартале, а линия под кнопкой — силу
// эффекта: она растёт вместе с насыщенностью голоса
function renderLevels() {
  const now = levels()
  const amounts = saturation()

  voices.forEach(({ id }) => {
    panel.faders[id].render(now[id])
    panel.effectRows[id].style.setProperty('--amount', amounts[id])
  })
}

function showStep(step, hits) {
  panel.stepElements.forEach((element, index) => {
    element.classList.toggle('current', index === step)
  })
  if (hits.length) panel.faders.city.flash(200)
}

export function initPanelUI() {
  initTransportUI(document.getElementById('transport'))
  initFaders()
  initEffectsUI()

  onWorldChange(renderLevels)
  renderLevels()

  onEffectsChange(renderEffects)
  renderEffects()

  onStep(showStep)
  onPlants(() => panel.faders.plants.flash(900))
}
