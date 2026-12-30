import * as Tone from 'tone'
import { initWorld, onWorldChange, scatter } from './world.js'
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
import { initKeyboard } from './keyboard.js'
import { effects, toggleEffect } from './effects.js'
import { initPanelUI, togglePlay, renderPlay, nudgeLevel } from './panel.js'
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
    ArrowUp: () => nudgeLevel('city', 1),
    ArrowDown: () => nudgeLevel('city', -1),
    ArrowRight: () => nudgeLevel('plants', 1),
    ArrowLeft: () => nudgeLevel('plants', -1),
    KeyR: scatter,
    KeyN: toggleTheme,
    KeyP: savePicture,
    KeyM: toggleRecording,
    Slash: toggleKeys,
    ...Object.fromEntries(
      effects.map((effect) => [effect.code, () => toggleEffect(effect)])
    )
  })
}

// Браузер разрешает звук только после действия пользователя, поэтому
// запускаем его по первому клику или клавише — тем же нажатием, которое
// впервые тянет полосу. Слушаем на погружении (capture), чтобы транспорт
// успел запуститься раньше, чем сработает сам клик.
// Квартал запускается от любого нажатия, кроме кнопки ▶ и пробела — иначе
// они тут же бы его остановили. Шапка (тема, язык) музыку тоже не включает
function initAudioUnlock() {
  function unlock(e) {
    document.removeEventListener('pointerdown', unlock, true)
    document.removeEventListener('keydown', unlock, true)

    Tone.start()
    // подсказка «кликни, чтобы услышать» больше не нужна
    document.getElementById('hint').classList.add('hidden')

    const startsCity =
      e.type === 'keydown'
        ? e.code !== 'Space'
        : !e.target.closest('.PlayButton, .Header')
    if (startsCity) {
      play()
      renderPlay()
    }
  }

  // на телефоне касание ещё не считается действием, считается отпускание:
  // пробуем, пока звук не пойдёт
  const releases = ['pointerup', 'touchend', 'click']
  async function resume() {
    await Tone.start()
    if (Tone.getContext().state !== 'running') return
    releases.forEach((type) => document.removeEventListener(type, resume, true))
  }

  document.addEventListener('pointerdown', unlock, true)
  document.addEventListener('keydown', unlock, true)
  releases.forEach((type) => document.addEventListener(type, resume, true))
}

export function initSketch() {
  initWorld()
  initSound()
  initGraphics()
  initUI()
  initAudioUnlock()
}
