import * as THREE from 'three'
import { scene } from './scene.js'
import { pickableMeshes } from './buildings.js'

// КЛИКИ ПО КВАРТАЛУ — луч из камеры через курсор мыши.
// Первый задетый меш (плита или дом) знает свой участок в userData

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

function pick(event) {
  const rect = scene.renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(pointer, scene.camera)
  const [hit] = raycaster.intersectObjects(pickableMeshes(), false)

  return hit?.object.userData.lot ?? null
}

// onPick(lot, lower) — клик: lower = true для Shift+клика и правой кнопки;
// onHover(lot | null) — участок под мышью
export function initPicker({ onPick, onHover }) {
  const canvas = scene.renderer.domElement

  canvas.addEventListener('pointerdown', (event) => {
    const lot = pick(event)
    if (!lot) return

    onPick(lot, event.shiftKey || event.button === 2)
  })

  canvas.addEventListener('pointermove', (event) => {
    const lot = pick(event)
    canvas.style.cursor = lot ? 'pointer' : 'default'
    onHover(lot)
  })

  // правая кнопка сносит этаж, а не открывает меню
  canvas.addEventListener('contextmenu', (event) => event.preventDefault())
}
