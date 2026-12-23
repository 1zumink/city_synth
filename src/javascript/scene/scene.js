import * as THREE from 'three'
import { world } from '../world.js'
import { approach } from '../utilities.js'

// СЦЕНА — ортографическая камера смотрит на квартал сверху под 45°
// и под 45° сбоку, поэтому дома не уменьшаются вдаль, как на макете.
// Здесь рендерер, свет, земля с дорогами, темы и цикл кадров

export const layout = {
  // шаг участков вдоль улицы и шаг улиц (с дорогой между ними)
  pitch: 1.15,
  streetPitch: 1.75,
  footprint: 0.8,
  floorHeight: 0.34,
  plotHeight: 0.05
}

export function plotPosition(street, plot) {
  return {
    x: (plot - (world.plots - 1) / 2) * layout.pitch,
    // улица 0 — ближняя к зрителю
    z: ((world.streets - 1) / 2 - street) * layout.streetPitch
  }
}

// ТЕМЫ — значения, к которым сцена плавно перетекает при переключении
export const palettes = {
  day: {
    background: '#f3f2ee',
    ground: '#f3f2ee',
    road: '#e6e4de',
    plot: '#dcdad4',
    wall: '#c9c8c4',
    roof: '#e2e1dd',
    leaf: '#6fae5c',
    // собственное свечение листвы, чтобы ночью она не сливалась с землёй
    leafGlow: 0,
    cursor: '#111111',
    hemisphereSky: '#ffffff',
    hemisphereGround: '#b9b6ad',
    hemisphere: 1.6,
    sun: 2.2,
    shadow: 0.16,
    // фоновое свечение окон и его цвет
    windowGlow: 0,
    windowColor: '#ffcf80'
  },
  night: {
    background: '#0c1120',
    ground: '#0c1120',
    road: '#141b2e',
    plot: '#283252',
    wall: '#3b4256',
    roof: '#4a5268',
    leaf: '#86d69a',
    leafGlow: 0.13,
    cursor: '#ffffff',
    hemisphereSky: '#6a7bb0',
    hemisphereGround: '#0c1120',
    hemisphere: 0.5,
    sun: 0.35,
    shadow: 0.4,
    windowGlow: 0.45,
    windowColor: '#ffcf80'
  }
}

export const scene = {
  container: null,
  renderer: null,
  camera: null,
  node: null,
  hemisphere: null,
  sun: null,
  materials: {},
  // текущий вид: цвета THREE.Color и числа, плавно догоняют палитру
  look: null,
  target: null,
  updaters: [],
  lastTime: 0
}

function toLook(palette) {
  return Object.fromEntries(
    Object.entries(palette).map(([key, value]) => [
      key,
      typeof value === 'string' ? new THREE.Color(value) : value
    ])
  )
}

export function setPalette(name) {
  scene.target = toLook(palettes[name])
  if (!scene.look) scene.look = toLook(palettes[name])
}

function blendLook(dt) {
  const k = approach(dt, 5)

  Object.keys(scene.target).forEach((key) => {
    const target = scene.target[key]
    if (target instanceof THREE.Color) {
      scene.look[key].lerp(target, k)
    } else {
      scene.look[key] += (target - scene.look[key]) * k
    }
  })

  const { look, materials } = scene
  scene.node.background.copy(look.background)
  materials.ground.color.copy(look.ground)
  materials.road.color.copy(look.road)
  materials.shadow.opacity = look.shadow
  scene.hemisphere.color.copy(look.hemisphereSky)
  scene.hemisphere.groundColor.copy(look.hemisphereGround)
  scene.hemisphere.intensity = look.hemisphere
  scene.sun.intensity = look.sun
}

function createLights() {
  scene.hemisphere = new THREE.HemisphereLight()
  scene.node.add(scene.hemisphere)

  // солнце слева сверху: тени падают вправо-вниз, видно объём домов
  scene.sun = new THREE.DirectionalLight('#ffffff')
  scene.sun.position.set(-6, 12, 4)
  scene.sun.castShadow = true
  scene.sun.shadow.mapSize.set(2048, 2048)
  scene.sun.shadow.bias = -0.0005

  const shadowCamera = scene.sun.shadow.camera
  shadowCamera.left = -9
  shadowCamera.right = 9
  shadowCamera.top = 9
  shadowCamera.bottom = -9
  shadowCamera.near = 1
  shadowCamera.far = 40

  scene.node.add(scene.sun)
}

// Земля и дороги не освещаются (MeshBasic): так земля точно совпадает
// с фоном страницы в обеих темах. Тени от домов рисует прозрачная
// плоскость над ними (ShadowMaterial)
function createGround() {
  scene.materials.ground = new THREE.MeshBasicMaterial()
  scene.materials.road = new THREE.MeshBasicMaterial()
  scene.materials.shadow = new THREE.ShadowMaterial()

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    scene.materials.ground
  )
  ground.rotation.x = -Math.PI / 2
  scene.node.add(ground)

  const shadows = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    scene.materials.shadow
  )
  shadows.rotation.x = -Math.PI / 2
  shadows.position.y = 0.004
  shadows.receiveShadow = true
  scene.node.add(shadows)

  // дороги между улицами и по краям квартала
  const length = world.plots * layout.pitch + 1.2
  const width = layout.streetPitch - layout.footprint - 0.25

  for (let street = -1; street < world.streets; street++) {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(length, width),
      scene.materials.road
    )
    road.rotation.x = -Math.PI / 2
    road.position.set(
      0,
      0.002,
      plotPosition(street, 0).z - layout.streetPitch / 2
    )
    scene.node.add(road)
  }
}

// камера вписывает весь квартал (с самыми высокими домами) в окно
function fitCamera() {
  const { clientWidth: width, clientHeight: height } = scene.container
  if (!width || !height) return

  scene.renderer.setSize(width, height)

  // края дорог: они на 0.6 длиннее квартала и выходят за крайние улицы
  const halfX = (world.plots * layout.pitch) / 2 + 0.6
  const halfZ =
    ((world.streets + 1) * layout.streetPitch) / 2 -
    (layout.footprint + 0.25) / 2
  const top = world.maxFloors * layout.floorHeight

  const camera = scene.camera
  camera.updateMatrixWorld()

  const box = new THREE.Box3()
  for (const x of [-halfX, halfX]) {
    for (const z of [-halfZ, halfZ]) {
      for (const y of [0, top]) {
        box.expandByPoint(
          new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        )
      }
    }
  }

  const margin = 1.08
  const center = box.getCenter(new THREE.Vector3())
  let halfWidth = ((box.max.x - box.min.x) / 2) * margin
  let halfHeight = ((box.max.y - box.min.y) / 2) * margin

  // растягиваем по меньшей стороне под пропорции окна
  if (halfWidth / halfHeight > width / height) {
    halfHeight = halfWidth / (width / height)
  } else {
    halfWidth = halfHeight * (width / height)
  }

  camera.left = center.x - halfWidth
  camera.right = center.x + halfWidth
  camera.top = center.y + halfHeight
  camera.bottom = center.y - halfHeight
  camera.updateProjectionMatrix()
}

function frame(now) {
  const dt = Math.min((now - scene.lastTime) / 1000, 0.1)
  scene.lastTime = now

  blendLook(dt)
  scene.updaters.forEach((update) => update(dt, scene.look))
  scene.renderer.render(scene.node, scene.camera)

  requestAnimationFrame(frame)
}

// подписка на каждый кадр: (dt, look)
export function onFrame(update) {
  scene.updaters.push(update)
}

export function initScene(containerId, paletteName) {
  scene.container = document.getElementById(containerId)

  // preserveDrawingBuffer — чтобы холст можно было сохранить в PNG
  scene.renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  })
  scene.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  scene.renderer.shadowMap.enabled = true
  scene.renderer.shadowMap.type = THREE.PCFShadowMap
  scene.container.appendChild(scene.renderer.domElement)

  scene.node = new THREE.Scene()
  scene.node.background = new THREE.Color()

  // 45° сверху: по горизонтали до камеры √2, по высоте тоже √2
  scene.camera = new THREE.OrthographicCamera()
  scene.camera.position.set(20, 20 * Math.SQRT2, 20)
  scene.camera.near = 0.1
  scene.camera.far = 200
  scene.camera.lookAt(0, 0, 0)

  setPalette(paletteName)
  createLights()
  createGround()

  new ResizeObserver(fitCamera).observe(scene.container)
  fitCamera()

  scene.lastTime = performance.now()
  requestAnimationFrame(frame)
}
