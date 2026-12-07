import * as Tone from 'tone'
import {
  initCity,
  onCityChange,
  raise,
  lower,
  allBuildings,
  randomizeCity,
  shuffleRotations
} from './city.js'
import { initMixer, mixer } from './mixer.js'
import { initStreets, initSequencer, onStep, play } from './sequencer.js'
import { initScene } from './scene/scene.js'
import {
  initBuildings,
  growBuildings,
  flashBuildings
} from './scene/buildings.js'
import { initPicker } from './scene/picker.js'
import { initKeyboard, moveCursorTo } from './keyboard.js'
import { initPanelUI, togglePlay, toggleStreet, renderPlay } from './panel.js'
import { initThemeUI, setTheme, toggleTheme, savedTheme } from './theme.js'
import { initExportUI, savePicture, toggleRecording } from './export.js'
import { createButton, createToggleSet } from './ui/controls.js'
import { lang, langOptions, setLang, t, applyStaticText } from './i18n.js'

// СБОРКА ИНСТРУМЕНТА: квартал → звук → сцена → интерфейс → клавиши

// WEB AUDIO AND TONE STUFF

function initSound() {
  initMixer()
  initStreets(mixer.master.node)
  initSequencer()
}

// GRAPHICS

function initGraphics() {
  initScene('scene', savedTheme())
  initBuildings()

  initPicker({
    onPick: (building, isLower) => {
      moveCursorTo(building)
      isLower ? lower(building) : raise(building)
    },
    onHover: (building) => {
      if (building) moveCursorTo(building)
    }
  })

  onCityChange(growBuildings)
  onStep((step, hits) => flashBuildings(hits))
}

// UI

// подсказка «кликни по участку» уходит, как только в квартале есть дом
function initHint() {
  const hint = document.getElementById('hint')

  function render() {
    hint.classList.toggle(
      'hidden',
      allBuildings().some((b) => b.floors > 0)
    )
  }

  onCityChange(render)
  render()
}

// список клавиш спрятан и открывается по «?» — в шапке или клавишей
function initKeysHelp() {
  const keys = document.getElementById('keys')
  const toggleKeys = () => keys.classList.toggle('open')

  const button = createButton('?', toggleKeys)
  button.title = t('keys.title')
  document.getElementById('keysToggle').appendChild(button)

  return toggleKeys
}

// ru / en в шапке — рядом с днём и ночью
function initLangUI() {
  const control = createToggleSet(langOptions, lang, setLang)
  control.element.classList.add('lang')
  control.element.title = t('lang.title')
  document.getElementById('langSwitch').appendChild(control.element)
}

function initUI() {
  applyStaticText()
  initPanelUI('transport', 'streets')
  initThemeUI('themeSwitch')
  initLangUI()
  initExportUI('saveActions')
  setTheme(savedTheme())
  initHint()
  const toggleKeys = initKeysHelp()

  initKeyboard({
    Space: togglePlay,
    Digit1: () => toggleStreet(0),
    Digit2: () => toggleStreet(1),
    Digit3: () => toggleStreet(2),
    Digit4: () => toggleStreet(3),
    KeyR: randomizeCity,
    KeyS: shuffleRotations,
    KeyN: toggleTheme,
    KeyP: savePicture,
    KeyM: toggleRecording,
    Slash: toggleKeys
  })
}

// Браузер разрешает звук только после действия пользователя, поэтому
// запускаем его по первому клику или клавише — тем же нажатием, которое
// строит первый этаж. Слушаем на погружении (capture), чтобы транспорт
// успел запуститься раньше, чем сработает сам клик.
// Квартал сам запускается от клика по сцене или от клавиши; клик по кнопке
// и пробел не запускают — иначе тот же клик тут же бы его остановил
function initAudioUnlock() {
  const canvas = document.querySelector('#scene canvas')

  function unlock(e) {
    document.removeEventListener('pointerdown', unlock, true)
    document.removeEventListener('keydown', unlock, true)

    Tone.start()

    const startsCity =
      e.type === 'keydown' ? e.code !== 'Space' : e.target === canvas
    if (startsCity) {
      play()
      renderPlay()
    }
  }

  document.addEventListener('pointerdown', unlock, true)
  document.addEventListener('keydown', unlock, true)
}

export function initSketch() {
  initCity()
  initSound()
  initGraphics()
  initUI()
  initAudioUnlock()
}
