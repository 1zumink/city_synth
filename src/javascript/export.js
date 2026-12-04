import * as Tone from 'tone'
import { mixer } from './mixer.js'
import { scene } from './scene/scene.js'
import { createButton, createLinks } from './ui/controls.js'
import { download, timestampName } from './utilities.js'

// СОХРАНЕНИЕ КВАРТАЛА — картинка (PNG холста), звук (запись мастера
// в .webm) и ссылка (квартал уже лежит в адресе страницы, см. city.js)

export const exporter = {
  recording: false,
  startedAt: 0,
  timer: null,
  buttons: {}
}

export function savePicture() {
  // свежий кадр, чтобы на картинке было ровно то, что на экране
  scene.renderer.render(scene.node, scene.camera)
  download(
    scene.renderer.domElement.toDataURL('image/png'),
    timestampName('png')
  )
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function renderRecording() {
  const button = exporter.buttons.record
  button.classList.toggle('recording', exporter.recording)

  button.innerText = exporter.recording
    ? `● ${formatTime(Tone.now() - exporter.startedAt)}`
    : 'запись'
}

export async function toggleRecording() {
  const recorder = mixer.recorder.node

  if (!exporter.recording) {
    recorder.start()
    exporter.recording = true
    exporter.startedAt = Tone.now()
    exporter.timer = setInterval(renderRecording, 500)
    renderRecording()
    return
  }

  exporter.recording = false
  clearInterval(exporter.timer)
  renderRecording()

  const blob = await recorder.stop()
  const url = URL.createObjectURL(blob)
  download(url, timestampName('webm'))
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function copyLink() {
  const button = exporter.buttons.link

  try {
    await navigator.clipboard.writeText(location.href)
    button.innerText = 'скопировано'
  } catch {
    button.innerText = 'ссылка в адресе'
  }

  setTimeout(() => {
    button.innerText = 'ссылка'
  }, 1500)
}

export function initExportUI(containerId) {
  const container = document.getElementById(containerId)

  exporter.buttons.picture = createButton('картинка', savePicture)
  exporter.buttons.record = createButton('запись', toggleRecording)
  exporter.buttons.link = createButton('ссылка', copyLink)

  container.appendChild(createLinks(Object.values(exporter.buttons)))
}
