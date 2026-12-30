import * as Tone from 'tone'
import { mixer } from './mixer.js'
import { scene } from './scene/scene.js'
import { createButton, createLinks } from './ui/controls.js'
import { download, timestampName } from './utilities.js'
import { writeHash } from './world.js'
import { t, shareUrl } from './i18n.js'

// СОХРАНЕНИЕ КВАРТАЛА — картинка (PNG холста), звук (запись мастера
// в .webm) и ссылка (квартал уже лежит в адресе страницы, см. world.js)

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
    : t('export.record')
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
  writeHash()
  // язык кладём и в адрес — если буфер обмена недоступен, ссылку берут оттуда
  const url = shareUrl()
  history.replaceState(null, '', url)

  try {
    await navigator.clipboard.writeText(url)
    button.innerText = t('export.copied')
  } catch {
    button.innerText = t('export.linkInAddress')
  }

  setTimeout(() => {
    button.innerText = t('export.link')
  }, 1500)
}

export function initExportUI(containerId) {
  const container = document.getElementById(containerId)

  exporter.buttons.picture = createButton(t('export.picture'), savePicture)
  exporter.buttons.record = createButton(t('export.record'), toggleRecording)
  exporter.buttons.link = createButton(t('export.link'), copyLink)

  container.appendChild(createLinks(Object.values(exporter.buttons)))
}
