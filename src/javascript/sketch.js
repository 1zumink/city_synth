import * as Tone from 'tone'
import {
  initWorld,
  onWorldChange,
  randomizeWorld,
  shuffleRotations
} from './world.js'
import { initMixer, mixer } from './mixer.js'
import {
  initVoices,
  initSequencer,
  onStep,
  onPlants,
  play
} from './sequencer.js'
import { initScene } from './scene/scene.js'
import {
  initBuildings,
  growBuildings,
  flashBuildings
} from './scene/buildings.js'
import { initPlants, flashPlants } from './scene/plants.js'
import { initPicker } from './scene/picker.js'
import { initKeyboard, moveCursorTo } from './keyboard.js'
import { add, remove, toggleKind, toggleLife } from './hand.js'
import { initPanelUI, togglePlay, toggleVoice, renderPlay } from './panel.js'
import { initThemeUI, setTheme, toggleTheme, savedTheme } from './theme.js'
import { initExportUI, savePicture, toggleRecording } from './export.js'
import { createButton, createToggleSet } from './ui/controls.js'
import { lang, langOptions, setLang, t, applyStaticText } from './i18n.js'

// СБОРКА ИНСТРУМЕНТА: мир → звук → сцена → интерфейс → клавиши

// WEB AUDIO AND TONE STUFF

function initSound() {
  initMixer()
  initVoices(mixer.master.node)
  initSequencer()
}

// GRAPHICS

function initGraphics() {
  initScene('scene', savedTheme())
  initBuildings()
  initPlants()

  initPicker({
    onPick: (lot, isRemove) => {
      moveCursorTo(lot)
      isRemove ? remove(lot) : add(lot)
    },
    onHover: (lot) => {
      if (lot) moveCursorTo(lot)
    }
  })

  onWorldChange(growBuildings)
  onStep((step, hits) => flashBuildings(hits))
  onPlants(flashPlants)
}

// UI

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
  initPanelUI()
  initThemeUI('themeSwitch')
  initLangUI()
  initExportUI('saveActions')
  setTheme(savedTheme())
  const toggleKeys = initKeysHelp()

  initKeyboard({
    Space: togglePlay,
    Digit1: () => toggleVoice(0),
    Digit2: () => toggleVoice(1),
    KeyT: toggleKind,
    KeyL: toggleLife,
    KeyR: randomizeWorld,
    KeyS: shuffleRotations,
    KeyN: toggleTheme,
    KeyP: savePicture,
    KeyM: toggleRecording,
    Slash: toggleKeys
  })
}

// Браузер разрешает звук только после действия пользователя, поэтому
// запускаем его по первому клику или клавише — тем же нажатием, которое
// впервые вмешивается в мир. Слушаем на погружении (capture), чтобы транспорт
// успел запуститься раньше, чем сработает сам клик.
// Квартал сам запускается от клика по сцене или от клавиши; клик по кнопке
// и пробел не запускают — иначе тот же клик тут же бы его остановил
function initAudioUnlock() {
  const canvas = document.querySelector('#scene canvas')

  function unlock(e) {
    document.removeEventListener('pointerdown', unlock, true)
    document.removeEventListener('keydown', unlock, true)

    Tone.start()
    // подсказка «кликни, чтобы услышать» больше не нужна
    document.getElementById('hint').classList.add('hidden')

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
  initWorld()
  initSound()
  initGraphics()
  initUI()
  initAudioUnlock()
}
