import * as THREE from 'three'
import { world, allLots } from '../world.js'
import { cityVoice } from '../voices/city.js'
import { easeOutBack, easeOutCubic, clamp } from '../utilities.js'
import { scene, layout, plotPosition, onFrame } from './scene.js'

// ДОМА — у каждого участка плита и дом над ней. Дом — коробка, которую
// растягиваем по высоте. Окна — текстура одного этажа, повторённая
// столько раз, сколько этажей. На ударе окна вспыхивают цветом города

export const buildings = {
  growTime: 0.55,
  flashDecay: 7,
  flashStrength: 1.6,
  // дом слегка раздаётся вширь на ударе
  bump: 0.07,
  items: [],
  plotMaterial: null,
  roofMaterial: null,
  cursor: null,
  cursorMaterial: null,
  textures: {}
}

// одна текстура — один этаж: стена и три окна
function createFloorTexture(wall, window) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64

  const context = canvas.getContext('2d')
  context.fillStyle = wall
  context.fillRect(0, 0, 64, 64)
  context.fillStyle = window
  ;[8, 26, 44].forEach((x) => context.fillRect(x, 18, 12, 30))

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

function createItem(lot) {
  const { x, z } = plotPosition(lot.street, lot.plot)

  const plot = new THREE.Mesh(
    new THREE.BoxGeometry(
      layout.footprint + 0.12,
      layout.plotHeight,
      layout.footprint + 0.12
    ),
    buildings.plotMaterial
  )
  plot.position.set(x, layout.plotHeight / 2, z)
  plot.receiveShadow = true
  plot.userData.lot = lot
  scene.node.add(plot)

  const map = buildings.textures.wall.clone()
  const emissiveMap = buildings.textures.glow.clone()
  map.colorSpace = THREE.SRGBColorSpace

  const wallMaterial = new THREE.MeshLambertMaterial({ map, emissiveMap })

  // основание коробки — на плите, высота растёт вверх
  const geometry = new THREE.BoxGeometry(layout.footprint, 1, layout.footprint)
  geometry.translate(0, 0.5, 0)

  // грани коробки: +x, −x, верх, низ, +z, −z
  const mesh = new THREE.Mesh(geometry, [
    wallMaterial,
    wallMaterial,
    buildings.roofMaterial,
    buildings.roofMaterial,
    wallMaterial,
    wallMaterial
  ])
  mesh.position.set(x, layout.plotHeight, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.userData.lot = lot
  scene.node.add(mesh)

  return {
    lot,
    plot,
    mesh,
    wallMaterial,
    color: new THREE.Color(cityVoice.color),
    // при загрузке дома из ссылки вырастают волной, по очереди
    height: 0,
    from: 0,
    to: lot.floors,
    startTime: performance.now() / 1000 + 0.3 + (lot.street + lot.plot) * 0.05,
    flash: 0
  }
}

function createCursor() {
  const size = layout.footprint / 2 + 0.1
  const points = [
    [-size, -size],
    [size, -size],
    [size, size],
    [-size, size]
  ].map(([x, z]) => new THREE.Vector3(x, 0, z))

  buildings.cursorMaterial = new THREE.LineBasicMaterial()
  buildings.cursor = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    buildings.cursorMaterial
  )
  buildings.cursor.position.y = layout.plotHeight + 0.01
  buildings.cursor.visible = false
  scene.node.add(buildings.cursor)
}

export function setCursor(lot) {
  if (!lot) {
    buildings.cursor.visible = false
    return
  }

  const { x, z } = plotPosition(lot.street, lot.plot)
  buildings.cursor.position.x = x
  buildings.cursor.position.z = z
  buildings.cursor.visible = true
}

function itemOf(lot) {
  return buildings.items[lot.street * world.plots + lot.plot]
}

// высота дома на сцене прямо сейчас — по ней ползёт плющ
export function heightOf(lot) {
  return Math.max(itemOf(lot).height, 0) * layout.floorHeight
}

// запустить рост (или снос) дома к новой высоте
export function growBuildings(changed) {
  const now = performance.now() / 1000

  changed.forEach((lot) => {
    const item = itemOf(lot)
    if (item.to === lot.floors) return

    item.from = item.height
    item.to = lot.floors
    item.startTime = now
  })
}

export function flashBuildings(hits) {
  hits.forEach((lot) => {
    itemOf(lot).flash = 1
  })
}

const glow = new THREE.Color()
const flashColor = new THREE.Color()

function updateItem(item, dt, look, now) {
  // рост: вверх — с перелётом, вниз — мягко, чтобы не уйти под землю
  const t = clamp((now - item.startTime) / buildings.growTime, 0, 1)
  const ease = item.to > item.from ? easeOutBack(t) : easeOutCubic(t)
  item.height = item.from + (item.to - item.from) * ease

  const height = Math.max(item.height, 0.001)
  item.mesh.visible = item.height > 0.01
  item.mesh.scale.y = height * layout.floorHeight
  item.wallMaterial.map.repeat.y = height
  item.wallMaterial.emissiveMap.repeat.y = height

  item.flash *= Math.exp(-dt * buildings.flashDecay)
  const bump = 1 + item.flash * buildings.bump
  item.mesh.scale.x = bump
  item.mesh.scale.z = bump

  // окна: ровный тёплый свет ночью + вспышка цветом города на ударе
  flashColor
    .copy(item.color)
    .multiplyScalar(item.flash * buildings.flashStrength)
  glow.copy(look.windowColor).multiplyScalar(look.windowGlow).add(flashColor)

  item.wallMaterial.color.copy(look.wall)
  item.wallMaterial.emissive.copy(glow)
}

export function initBuildings() {
  buildings.textures.wall = createFloorTexture('#ffffff', '#8a8a8a')
  buildings.textures.glow = createFloorTexture('#000000', '#ffffff')
  buildings.plotMaterial = new THREE.MeshLambertMaterial()
  buildings.roofMaterial = new THREE.MeshLambertMaterial()

  buildings.items = allLots().map(createItem)
  createCursor()

  onFrame((dt, look) => {
    const now = performance.now() / 1000

    buildings.plotMaterial.color.copy(look.plot)
    buildings.roofMaterial.color.copy(look.roof)
    buildings.cursorMaterial.color.copy(look.cursor)

    buildings.items.forEach((item) => updateItem(item, dt, look, now))
  })
}

// меши, по которым можно кликнуть: плиты и дома
export function pickableMeshes() {
  return buildings.items.flatMap((item) => [item.plot, item.mesh])
}
