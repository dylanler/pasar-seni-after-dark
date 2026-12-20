import * as T from 'three'
import { Model, glow, gold, pi } from './kit'
import { railY, streetY } from './layout'
import { shared } from './light'
import type { Sound } from './sound'

export type EggId = 'oyen' | 'teksi' | 'ramly' | 'milo' | 'wau'

export interface EggDef {
  id: EggId
  title: string
  subtitle: string
  hint: string
  cameraPreset: number
  worldPos: [number, number, number]
  hitRadius: number
}

export const EASTER_EGGS: EggDef[] = [
  {
    id: 'oyen',
    title: 'Oyen Kopitiam',
    subtitle: 'Resident kucing oren guarding the warm roti bakar counter',
    hint: 'Spot a sleepy ginger cat curled on the Kopitiam awning edge',
    cameraPreset: 4,
    worldPos: [-16.25, streetY + 1.18, 8.95],
    hitRadius: 1.05,
  },
  {
    id: 'teksi',
    title: 'Teksi WMB 4711',
    subtitle: '"Boss, nak pergi mana?" — classic KL red-and-white high-beam greet',
    hint: 'Tap the red-and-white KL taxi idling along Jalan Sultan Mohamed',
    cameraPreset: 4,
    worldPos: [-14.65, streetY + 0.9, 11.57],
    hitRadius: 2.35,
  },
  {
    id: 'ramly',
    title: 'Ramly Daging Special',
    subtitle: 'Extra sos cili, mayonis & telur bungkus sizzling in the monsoon',
    hint: 'Inspect the glowing Ramly Burger stall under the viaduct exit',
    cameraPreset: 4,
    worldPos: [8.7, streetY + 1.4, 7.45],
    hitRadius: 2.3,
  },
  {
    id: 'milo',
    title: 'MILO Ais Kaw',
    subtitle: 'Ice-cold platform vending fuel for the last train to Gombak',
    hint: 'Click the green MILO vending machine beside the platform bench',
    cameraPreset: 1,
    worldPos: [-10.92, railY + 1.15, 1.61],
    hitRadius: 1.35,
  },
  {
    id: 'wau',
    title: 'Wau Bulan Klang',
    subtitle: 'Illuminated heritage moon-kite soaring above Central Market 1888',
    hint: 'Tap Central Market’s 1888 pediment (or type W-A-U on your keyboard)',
    cameraPreset: 6,
    worldPos: [13.03, 4.95, -16.2],
    hitRadius: 3.4,
  },
]

const STORAGE_KEY = 'pasar-seni-eggs-v1'

function buildOyen(scene: T.Scene) {
  // Articulated ginger kampung cat perched cleanly on the Kopitiam counter corner.
  const root = new Model()
  root.position.set(-16.28, streetY + 1.16, 8.95)
  root.rotation.y = 0.58

  const orange = 0xe87a24
  const cream = 0xffe4bd
  const darkStripe = 0x9c410d
  const nose = 0xf2938c

  // Torso (breathing group)
  const body = root.child(0, 0.14, 0)
  body.orb(orange, 0, 0, 0, 0.17, 0.14, 0.24)
  body.orb(cream, 0, -0.02, 0.14, 0.11, 0.095, 0.11)
  body.orb(darkStripe, 0, 0.075, -0.04, 0.14, 0.055, 0.045)
  body.orb(darkStripe, 0, 0.08, 0.05, 0.135, 0.05, 0.04)
  // Tucked paws
  for (const s of [-1, 1]) {
    body.orb(cream, s * 0.068, -0.085, 0.18, 0.048, 0.036, 0.065)
    body.orb(orange, s * 0.11, -0.06, -0.08, 0.065, 0.065, 0.095)
  }
  // Collar + golden loceng (bell)
  body.cyl(0xd91b4c, 0, 0.045, 0.155, 0.078, 0.03, 0.078, 12, 0.35)
  body.orb(gold, 0, 0.015, 0.23, 0.026)
  body.finish()

  // Head
  const head = root.child(0, 0.26, 0.21)
  head.orb(orange, 0, 0, 0, 0.125, 0.112, 0.118)
  head.orb(cream, 0, -0.03, 0.078, 0.072, 0.048, 0.056)
  head.orb(nose, 0, -0.01, 0.126, 0.018, 0.013, 0.014)
  for (const s of [-1, 1]) {
    // Ears
    head.cyl(orange, s * 0.078, 0.105, -0.01, 0.042, 0.092, 0.008, 6, 0, -s * 0.22)
    head.cyl(nose, s * 0.075, 0.1, 0.006, 0.022, 0.058, 0.005, 6, 0, -s * 0.22)
    // Glowing amber night eyes
    head.orb(glow(0xffd34e, 2.4), s * 0.048, 0.018, 0.104, 0.02, 0.022, 0.012)
    head.orb(0x111216, s * 0.048, 0.018, 0.114, 0.008, 0.018, 0.008)
  }
  head.finish()

  // Articulated swishing tail
  const tail = root.child(0, 0.15, -0.21)
  tail.line(
    orange,
    [
      [0, 0, 0],
      [0.03, 0.09, -0.1],
      [0.06, 0.22, -0.14],
      [0.02, 0.31, -0.09],
    ],
    0.028,
  )
  tail.orb(cream, 0.02, 0.32, -0.085, 0.03)
  tail.finish()

  scene.add(root)
  return { root, body, head, tail }
}

function buildWauBulan(scene: T.Scene) {
  // Iconic Malaysian Wau Bulan (moon kite) with glowing gold songket filigree.
  const kite = new Model()
  const crimson = glow(0xe81c52, 1.35)
  const teal = glow(0x16b8c4, 1.15)
  const goldTrim = glow(0xffcf56, 2.8)
  const ivory = glow(0xfff4d6, 0.95)

  // Central bamboo spine & horizontal spar
  kite.rod(goldTrim, [0, -1.55, 0], [0, 1.45, 0], 0.032)
  kite.rod(goldTrim, [-1.95, 0.38, 0], [1.95, 0.38, 0], 0.026)

  // Swept upper wings (left & right symmetrical lobes)
  for (const s of [-1, 1]) {
    kite.face(crimson, [
      [0, 0.95, 0],
      [s * 0.95, 1.05, -0.04],
      [s * 1.92, 0.62, -0.12],
      [s * 1.58, 0.12, -0.06],
      [0, 0.16, 0],
    ])
    kite.face(goldTrim, [
      [s * 0.45, 0.72, 0.015],
      [s * 1.38, 0.66, -0.06],
      [s * 1.18, 0.34, -0.04],
      [s * 0.38, 0.36, 0.015],
    ])
    // Wingtip tassels
    kite.orb(goldTrim, s * 1.96, 0.62, -0.12, 0.07)
    // Lower crescent moon lobes
    kite.face(teal, [
      [0, -0.25, 0],
      [s * 0.56, -0.44, -0.03],
      [s * 1.38, -1.16, -0.08],
      [s * 0.88, -1.52, -0.06],
      [0, -1.12, 0],
    ])
    kite.face(ivory, [
      [s * 0.38, -0.78, 0.015],
      [s * 1.04, -1.16, -0.05],
      [s * 0.76, -1.36, -0.04],
      [s * 0.25, -0.96, 0.015],
    ])
  }
  // Head crest & center floral medallion
  kite.face(goldTrim, [
    [0, 1.52, 0],
    [0.24, 1.12, 0],
    [0, 0.92, 0],
    [-0.24, 1.12, 0],
  ])
  kite.orb(goldTrim, 0, 0.48, 0.02, 0.16, 0.16, 0.04)
  kite.orb(crimson, 0, 0.48, 0.035, 0.09, 0.09, 0.03)
  kite.finish()

  kite.scale.setScalar(1.05)
  kite.position.set(13.0, 13.5, -16.5)
  kite.visible = false
  scene.add(kite)
  return kite
}

export interface EasterEggSystem {
  found: Set<EggId>
  trigger: (id: EggId) => boolean
  update: (t: number, dt: number) => boolean
  pickAt: (ndcX: number, ndcY: number, camera: T.PerspectiveCamera) => EggId | null
  hasHover: (ndcX: number, ndcY: number, camera: T.PerspectiveCamera) => boolean
}

const _raycaster = new T.Raycaster()
const _ndc = new T.Vector2()
const _sphere = new T.Sphere()
const _hitPoint = new T.Vector3()

export function createEasterEggs(
  scene: T.Scene,
  sound: Sound,
  onDiscovery: (egg: EggDef, isNew: boolean, totalFound: number) => void,
): EasterEggSystem {
  const found = new Set<EggId>()
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (Array.isArray(saved)) {
      for (const id of saved) {
        if (EASTER_EGGS.some((e) => e.id === id)) found.add(id as EggId)
      }
    }
  } catch {
    // ignore storage failures in private contexts
  }

  const oyen = buildOyen(scene)
  const wau = buildWauBulan(scene)

  let oyenExcited = 0
  let taxiFlashTimer = 0
  let ramlyBurstTimer = 0
  let miloPulseTimer = 0
  let wauFlightTime = found.has('wau') ? 0.01 : -1

  if (found.has('wau')) {
    wau.visible = true
  }

  const spheres = EASTER_EGGS.map((e) => ({
    id: e.id,
    center: new T.Vector3(...e.worldPos),
    radius: e.hitRadius,
  }))

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(found)))
    } catch {
      // ignore
    }
  }

  function trigger(id: EggId): boolean {
    const def = EASTER_EGGS.find((e) => e.id === id)
    if (!def) return false
    const isNew = !found.has(id)
    if (isNew) {
      found.add(id)
      save()
    }

    switch (id) {
      case 'oyen':
        oyenExcited = 3.2
        sound.playCatPurr()
        break
      case 'teksi':
        taxiFlashTimer = 2.1
        sound.playTaxiHorn()
        break
      case 'ramly':
        ramlyBurstTimer = 3.5
        sound.playSizzle()
        break
      case 'milo':
        miloPulseTimer = 2.6
        sound.playVendingDrop()
        break
      case 'wau':
        wau.visible = true
        if (wauFlightTime < 0) wauFlightTime = 0
        sound.playWauChime()
        break
    }

    if (isNew) sound.playEggDiscovery()
    onDiscovery(def, isNew, found.size)
    return isNew
  }

  function raycastEggs(ndcX: number, ndcY: number, camera: T.PerspectiveCamera): EggId | null {
    _ndc.set(ndcX, ndcY)
    _raycaster.setFromCamera(_ndc, camera)
    let closestId: EggId | null = null
    let closestDist = Infinity
    for (const entry of spheres) {
      _sphere.set(entry.center, entry.radius)
      if (_raycaster.ray.intersectSphere(_sphere, _hitPoint)) {
        const d = _hitPoint.distanceTo(camera.position)
        if (d < closestDist) {
          closestDist = d
          closestId = entry.id
        }
      }
    }
    return closestId
  }

  // Secret keyboard sequence: typing "wau" launches the Wau Bulan heritage flight
  let keyBuf = ''
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key.length === 1) {
      keyBuf = (keyBuf + e.key.toLowerCase()).slice(-6)
      if (keyBuf.endsWith('wau')) trigger('wau')
      else if (keyBuf.endsWith('oyen')) trigger('oyen')
    }
  })

  function update(t: number, dt: number): boolean {
    let needsRepaint = false

    // Oyen breathing, head curiosity & tail swish
    const excitement = oyenExcited > 0 ? 1 : 0
    if (oyenExcited > 0) {
      oyenExcited = Math.max(0, oyenExcited - dt)
      needsRepaint = true
    }
    const breath = 1 + 0.038 * Math.sin(t * (2.6 + excitement * 2.4))
    oyen.body.scale.set(breath, 1 + (breath - 1) * 0.8, breath)
    oyen.head.rotation.y = 0.28 * Math.sin(t * (1.1 + excitement * 3.0))
    oyen.head.rotation.z = 0.11 * Math.sin(t * 1.9) + excitement * 0.14 * Math.sin(t * 9)
    oyen.tail.rotation.z = (0.28 + excitement * 0.45) * Math.sin(t * (2.8 + excitement * 4.5))
    oyen.tail.rotation.x = 0.12 * Math.cos(t * 2.1)

    // Teksi double high-beam flash pulse
    if (taxiFlashTimer > 0) {
      taxiFlashTimer = Math.max(0, taxiFlashTimer - dt)
      const phase = 2.1 - taxiFlashTimer
      const pulse =
        (phase < 0.24 ? Math.sin((phase / 0.24) * pi) : 0) +
        (phase > 0.36 && phase < 0.66 ? Math.sin(((phase - 0.36) / 0.3) * pi) : 0) +
        (phase > 0.72 ? Math.max(0, (2.1 - phase) / 1.38) * 0.35 : 0)
      shared.taxiFlash.value = pulse
      needsRepaint = true
    } else if (shared.taxiFlash.value > 0) {
      shared.taxiFlash.value = 0
      needsRepaint = true
    }

    // Ramly grill sizzle glow boost
    if (ramlyBurstTimer > 0) {
      ramlyBurstTimer = Math.max(0, ramlyBurstTimer - dt)
      shared.ramlyBoost.value = Math.sin((ramlyBurstTimer / 3.5) * pi)
      needsRepaint = true
    } else if (shared.ramlyBoost.value > 0) {
      shared.ramlyBoost.value = 0
      needsRepaint = true
    }

    // MILO vending pulse
    if (miloPulseTimer > 0) {
      miloPulseTimer = Math.max(0, miloPulseTimer - dt)
      shared.miloPulse.value = Math.abs(Math.sin(miloPulseTimer * 6.5)) * (miloPulseTimer / 2.6)
      needsRepaint = true
    } else if (shared.miloPulse.value > 0) {
      shared.miloPulse.value = 0
      needsRepaint = true
    }

    // Wau Bulan soaring figure-eight night flight above Pasar Seni & Central Market
    if (wauFlightTime >= 0) {
      wauFlightTime += dt
      const angle = wauFlightTime * 0.24
      wau.position.set(
        4.5 + Math.sin(angle) * 16.5,
        13.2 + Math.sin(angle * 2.0) * 1.9,
        -12.5 + Math.cos(angle) * 6.8,
      )
      wau.rotation.y = Math.atan2(Math.cos(angle) * 16.5, -Math.sin(angle) * 6.8) + pi * 0.5
      wau.rotation.z = 0.22 * Math.sin(wauFlightTime * 1.7)
      wau.rotation.x = 0.38 + 0.08 * Math.cos(wauFlightTime * 1.2)
      needsRepaint = true
    }

    return needsRepaint
  }

  return {
    found,
    trigger,
    update,
    pickAt: raycastEggs,
    hasHover: (nx, ny, cam) => raycastEggs(nx, ny, cam) !== null,
  }
}
