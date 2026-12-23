import * as THREE from 'three'
import { world, allLots } from '../world.js'
import { approach, clamp } from '../utilities.js'
import { scene, layout, plotPosition, onFrame } from './scene.js'
import { heightOf } from './buildings.js'

// РАСТЕНИЯ — вся листва квартала одним InstancedMesh. У каждого участка
// 8 ярусов по числу plants. На пустой земле ярусы складываются в куст
// и дерево, а на доме те же листья ползут плющом по стенам к крыше

export const plants = {
  leavesPerLevel: 9,
  growSpeed: 5,
  flashDecay: 2.2,
  flashStrength: 1.3,
  // высота дерева на пустом участке
  treeHeight: 1.5,
  sway: 0.018,
  mesh: null,
  material: null,
  items: []
}

const random = (min, max) => min + Math.random() * (max - min)

// Камера видит стены +x и +z, поэтому почти весь плющ растёт на них
function wallPlace() {
  const half = layout.footprint / 2
  const along = random(-half, half)
  const side = Math.random()

  if (side < 0.45) return { x: half, z: along }
  if (side < 0.9) return { x: along, z: half }
  return side < 0.95 ? { x: -half, z: along } : { x: along, z: -half }
}

function createLeaf(level) {
  const angle = random(0, Math.PI * 2)
  const height = (level + Math.random()) / world.maxPlants
  // нижние ярусы — широкий куст, верхние — крона, сходящаяся к макушке
  const radius = random(0.1, 0.52) * (1 - height * 0.5)
  // с середины роста часть листьев — лианы: стелются по земле на дорогу
  const creeper = level >= 3 && Math.random() < 0.35
  const reach = creeper ? random(0.5, 0.65 + level * 0.07) : radius
  const half = layout.footprint / 2

  return {
    level,
    height: creeper ? random(0.01, 0.06) : height,
    creeper,
    phase: random(0, Math.PI * 2),
    size: random(0.075, 0.15),
    shade: random(0.75, 1.2),
    // от холодной зелени к желтоватой
    warmth: random(0.7, 1.35),
    spin: new THREE.Euler(random(0, 3), random(0, 3), random(0, 3)),
    bush: { x: Math.cos(angle) * reach, z: Math.sin(angle) * reach },
    wall: wallPlace(),
    // два верхних яруса растут уже на крыше
    roof: level >= world.maxPlants - 2 && {
      x: random(-half, half),
      z: random(-half, half)
    },
    grown: 0
  }
}

function createItem(lot) {
  return {
    lot,
    ...plotPosition(lot.street, lot.plot),
    flash: 0,
    leaves: Array.from(
      { length: world.maxPlants * plants.leavesPerLevel },
      (_, index) => createLeaf(Math.floor(index / plants.leavesPerLevel))
    )
  }
}

export function flashPlants(lots) {
  lots.forEach((lot) => {
    plants.items[lot.street * world.plots + lot.plot].flash = 1
  })
}

const matrix = new THREE.Matrix4()
const position = new THREE.Vector3()
const rotation = new THREE.Quaternion()
const scale = new THREE.Vector3()
const color = new THREE.Color()

function placeLeaf(item, leaf, house, now) {
  // onHouse: 0 — листва стоит деревом, 1 — обвивает дом
  // лианы остаются на земле в любом случае
  const onHouse = leaf.creeper ? 0 : clamp(house / layout.floorHeight, 0, 1)
  const wall = leaf.roof || leaf.wall
  const treeY = leaf.height * plants.treeHeight
  const houseY = leaf.roof ? house : leaf.height * 1.2 * house
  const y = treeY + (houseY - treeY) * onHouse

  // дерево качается сильнее, чем плющ, и макушка сильнее, чем корни
  const wind =
    Math.sin(now * 1.6 + leaf.phase + item.x) *
    plants.sway *
    (1 + y * (1.5 - onHouse))

  position.set(
    item.x + leaf.bush.x + (wall.x - leaf.bush.x) * onHouse + wind,
    layout.plotHeight + y,
    item.z + leaf.bush.z + (wall.z - leaf.bush.z) * onHouse
  )
}

function update(dt, look) {
  const now = performance.now() / 1000
  const step = approach(dt, plants.growSpeed)
  let index = 0

  plants.material.color.copy(look.leaf)
  plants.material.emissive.copy(look.leaf).multiplyScalar(look.leafGlow)

  plants.items.forEach((item) => {
    const house = heightOf(item.lot)
    item.flash *= Math.exp(-dt * plants.flashDecay)

    item.leaves.forEach((leaf) => {
      const target = item.lot.plants > leaf.level ? 1 : 0
      leaf.grown += (target - leaf.grown) * step

      placeLeaf(item, leaf, house, now)
      rotation.setFromEuler(leaf.spin)
      scale.setScalar(leaf.size * leaf.grown * (1 + item.flash * 0.35))
      plants.mesh.setMatrixAt(index, matrix.compose(position, rotation, scale))

      color
        .setRGB(leaf.warmth, 1, 1)
        .multiplyScalar(leaf.shade * (1 + item.flash * plants.flashStrength))
      plants.mesh.setColorAt(index, color)
      index++
    })
  })

  plants.mesh.instanceMatrix.needsUpdate = true
  plants.mesh.instanceColor.needsUpdate = true
}

export function initPlants() {
  plants.items = allLots().map(createItem)
  plants.material = new THREE.MeshLambertMaterial({ flatShading: true })
  plants.mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    plants.material,
    plants.items.length * world.maxPlants * plants.leavesPerLevel
  )
  plants.mesh.castShadow = true
  plants.mesh.receiveShadow = true
  // листва всегда в кадре, а границы у растущих экземпляров меняются
  plants.mesh.frustumCulled = false
  scene.node.add(plants.mesh)

  onFrame(update)
}
