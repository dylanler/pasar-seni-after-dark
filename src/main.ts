import './style.css'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { pipeline } from './render'
import { station } from './station'
import { service } from './train'
import { city } from './sky'
import { Sound } from './sound'
import { shared } from './light'
import { hud } from './ui'
import { atmosphere } from './weather'
import { defaultTuning, MOODS, stepMoodBlend } from './moods'
import { createEasterEggs, EASTER_EGGS } from './easterEggs'
import { createStudioHud, type StudioPerfSnapshot } from './studio'

const canvas = document.querySelector('canvas')!
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 160)
camera.layers.enable(1)
const { resize, render, isCPU, surface, grading, governFrameTime, getMetrics, dispose } = pipeline(canvas)
const controls = new OrbitControls(camera, canvas)
controls.enablePan = false
controls.minDistance = 3
controls.maxDistance = 123
controls.maxPolarAngle = Math.PI * 0.54
controls.zoomSpeed = 0.79
controls.rotateSpeed = 0.62
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
controls.enableDamping = !isCPU && !reducedMotion.matches
reducedMotion.addEventListener('change', () => {
  controls.enableDamping = !isCPU && !reducedMotion.matches
})

const sound = new Sound()
const sky = city(scene)
const { board, gates, sway, commuters } = station(scene)
const skyAspect = 2400 / 1400
const weather = atmosphere(surface!)
const tuning = { ...defaultTuning }
let weatherIndex = 0

const train = service(scene, sound, gates, (stage, sec) => {
  board(stage, sec)
  ui.report(stage, sec)
})

let dirty = true,
  index = 0

const ui = hud(
  sound,
  changeCamera,
  (n) => {
    weatherIndex = n
    weather.set(n)
    sound.setWeather(n)
    sound.playUiTick()
    dirty = true
  },
  train.call,
)

const eggs = createEasterEggs(scene, sound, (egg, isNew, totalFound) => {
  studioHud.renderEggs()
  studioHud.showToast(
    isNew ? `✦ KL Secret Discovered (${totalFound}/${EASTER_EGGS.length})` : `✦ KL Secret (${totalFound}/${EASTER_EGGS.length})`,
    egg.title,
    egg.subtitle,
  )
  dirty = true
})

const studioHud = createStudioHud(tuning, eggs.found, {
  onTuningChange: () => {
    dirty = true
  },
  onVolumeChange: (v) => {
    sound.setVolume(v)
  },
  onTogglePhotoMode: () => togglePhotoMode(),
  onFocusEgg: (egg) => {
    ui.setCamera(egg.cameraPreset)
    changeCamera(egg.cameraPreset)
    eggs.trigger(egg.id)
  },
  onTriggerLightning: () => {
    weather.triggerLightning((heavy) => sound.triggerThunder(heavy))
    dirty = true
  },
  onUiTick: (bright) => sound.playUiTick(bright),
})

const studioToggleBtn = document.querySelector<HTMLButtonElement>('#studio-toggle')
if (studioToggleBtn) studioToggleBtn.onclick = () => studioHud.toggle()

function togglePhotoMode(force?: boolean) {
  const next = force ?? !tuning.photoMode
  studioHud.setPhotoMode(next)
  ui.setHidden(next)
  if (next) {
    studioHud.showToast('PHOTO MODE · CLEAN FRAME', 'Pasar Seni After Dark', 'Press P or Esc to restore controls')
  }
}

type Shot = { eye: T.Vector3; target: T.Vector3; fov: number }
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
// Zero-GC scratch objects hoisted at module scope for camera spring interpolation & rumble.
const _targetScratch = new T.Vector3()
const _offsetScratch = new T.Vector3()
const _eyeScratch = new T.Vector3()
const _startSph = new T.Spherical()
const _endSph = new T.Spherical()
const _baseCamPos = new T.Vector3()
const _rumbleOffset = new T.Vector3()
const _frameShot: Shot = { eye: _eyeScratch, target: _targetScratch, fov: 24 }

function preset(id: number): Shot {
  const aspect = camera.aspect
  // A steeper view along the rails gives the island more room in portrait.
  const portrait = 1 - T.MathUtils.smoothstep(aspect, 0.53, 1)
  const target = vec(2.28, 0.84, 0.71).lerp(vec(2.42, -1.48, -5.81), portrait)
  const fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.21, 0.332 / aspect)))
  const overview = vec(0.621, 0.267, 0.78)
    .lerp(vec(0.96, 0.75, 0.326), portrait)
    .normalize()
    .multiplyScalar(95)
    .add(target)
  const framing = T.MathUtils.radToDeg(2 * Math.atan(0.276 / aspect))
  const shots = [
    { eye: overview, target, fov: T.MathUtils.lerp(fov, framing, portrait) },
    { eye: vec(-7.964, 5.866, 0.874), target: vec(2.15, 6.11, 1.519), fov: 65 },
    { eye: vec(2.18, 1.71, 7.512), target: vec(0.286, 1.53, 2.24), fov: 59 },
    { eye: vec(25.374, 5.96, 3.54), target: vec(17.45, 5.78, 7.48), fov: 48 },
    { eye: vec(-2.955, -2.14, 15.58), target: vec(3.74, -1.033, 8.04), fov: 59 },
    {
      eye: vec(-0.482, 0.44, 0.811)
        .normalize()
        .multiplyScalar(101)
        .add(vec(-1.31, 0.38, 1.1)),
      target: vec(-1.31, 0.38, 1.1),
      fov,
    },
    { eye: vec(20.32, 5.256, -5.12), target: vec(10.512, 2.071, -12.836), fov: 57 },
    { eye: vec(8.49, 5.82, 3.14), target: vec(10.251, 6.017, 6.94), fov: 65 },
  ]
  const shot = shots[id]
  if (id > 0 && id !== 5 && aspect < 1) {
    shot.fov += 14
    if (id === 3) {
      shot.eye.set(26.8, 6.17, 3.41)
      shot.target.set(18.6, 5.77, 9.16)
    }
    if (id === 6) shot.target.x = 12.27
  }
  return shot
}
function apply(shot: Shot) {
  camera.position.copy(shot.eye)
  controls.target.copy(shot.target)
  camera.fov = shot.fov
  camera.updateProjectionMatrix()
  camera.lookAt(shot.target)
  dirty = true
}
let transition: { time: number; from: Shot; to: Shot } | undefined
const hudElement = document.querySelector('#hud')!
function changeCamera(n: number) {
  index = n
  hudElement.classList.toggle('close-up', n > 0 && n !== 5)
  sound.playCameraSwoosh()
  // Cancel residual orbit momentum before settling into a new lens.
  const damp = controls.enableDamping
  controls.enableDamping = false
  controls.update()
  controls.enableDamping = damp
  const from = { eye: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }
  const to = preset(n)
  if (isCPU || reducedMotion.matches) {
    transition = undefined
    apply(to)
  } else transition = { time: 0, from, to }
}

function frameCamera(dt: number) {
  if (transition) {
    // Closed-form critically damped spring, zero heap allocations per frame.
    const { from, to } = transition
    transition.time += dt
    const tau = transition.time * 8.6
    const t = 1 - (1 + tau) * Math.exp(-tau)
    if (tau > 13 || reducedMotion.matches) {
      apply(to)
      transition = undefined
    } else {
      _targetScratch.copy(from.target).lerp(to.target, t)
      _offsetScratch.copy(from.eye).sub(from.target)
      _startSph.setFromVector3(_offsetScratch)
      _offsetScratch.copy(to.eye).sub(to.target)
      _endSph.setFromVector3(_offsetScratch)
      const turn = Math.atan2(Math.sin(_endSph.theta - _startSph.theta), Math.cos(_endSph.theta - _startSph.theta))
      const radius = T.MathUtils.lerp(_startSph.radius, _endSph.radius, t)
      const phi = T.MathUtils.lerp(_startSph.phi, _endSph.phi, t)
      _eyeScratch.setFromSphericalCoords(radius, phi, _startSph.theta + turn * t).add(_targetScratch)
      _frameShot.fov = T.MathUtils.lerp(from.fov, to.fov, t)
      apply(_frameShot)
    }
  } else {
    controls.dampingFactor = 1 - Math.exp(-9.5 * dt)
    controls.update()
  }
  const near = 1 - T.MathUtils.smoothstep(camera.position.distanceTo(controls.target), 12, 68)
  sound.perspective(near, camera.position, controls.target, shared.trainPos.value)
  hudElement.classList.toggle('close-up', near > 0.43)
  const repeat = Math.min(1, camera.aspect / skyAspect)
  sky.repeat.x = repeat
  const portrait = 1 - T.MathUtils.smoothstep(camera.aspect, 0.6, 1.15)
  sky.offset.x = (1 - repeat) * (0.61 + 0.248 * portrait) + (0.669 - controls.getAzimuthalAngle()) * 0.125
  sky.repeat.y = Math.min(1, skyAspect / camera.aspect + 0.071)
  sky.offset.y = (1 - sky.repeat.y) * 0.963
  return near
}

let interacting = false,
  lastInput = -Infinity
controls.addEventListener('change', () => {
  dirty = true
  if (interacting) lastInput = performance.now()
})
controls.addEventListener('end', () => (interacting = false))
controls.addEventListener('start', () => {
  interacting = true
  lastInput = performance.now()
  transition = undefined
  if (index !== 5) {
    ui.setCamera(5)
    index = 5
  }
})

// Clean tap-vs-drag detection for interactive 3D Malaysian Easter eggs
let downX = 0,
  downY = 0
canvas.addEventListener('pointerdown', (e) => {
  downX = e.clientX
  downY = e.clientY
})
canvas.addEventListener('pointermove', (e) => {
  if (interacting) return
  const nx = (e.clientX / innerWidth) * 2 - 1
  const ny = -(e.clientY / innerHeight) * 2 + 1
  canvas.classList.toggle('interactive', eggs.hasHover(nx, ny, camera))
})
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
  const nx = (e.clientX / innerWidth) * 2 - 1
  const ny = -(e.clientY / innerHeight) * 2 + 1
  const hit = eggs.pickAt(nx, ny, camera)
  if (hit) eggs.trigger(hit)
})

// Responsive studio & diorama keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'F2' || e.key === '\\') {
    e.preventDefault()
    studioHud.toggle()
    return
  }
  if (e.key === 'Escape' && tuning.photoMode) {
    togglePhotoMode(false)
    return
  }
  if (e.key === 'Escape' && studioHud.isOpen()) {
    studioHud.setOpen(false)
    return
  }
  if (e.repeat) return
  const k = e.key.toLowerCase()
  if (k >= '1' && k <= '8') {
    const idx = Number(k) - 1
    ui.setCamera(idx)
    changeCamera(idx)
  } else if (e.code === 'Space' || k === 't') {
    e.preventDefault()
    train.call()
  } else if (k === 'r') {
    weatherIndex = (weatherIndex + 1) % 3
    ui.setWeather(weatherIndex)
    weather.set(weatherIndex)
    sound.setWeather(weatherIndex)
    sound.playUiTick()
    dirty = true
  } else if (k === 'm') {
    void sound.toggle().then((on) => ui.setAudio(on))
  } else if (k === 'l') {
    weather.triggerLightning((heavy) => sound.triggerThunder(heavy))
    dirty = true
  } else if (k === 'p') {
    togglePhotoMode()
  }
})

// Visibility hygiene: duck audio & clamp clock cleanly across tab switches
document.addEventListener('visibilitychange', () => {
  sound.setHidden(document.hidden)
  if (!document.hidden) last = performance.now()
})

stepMoodBlend(tuning, grading, 0.016, true)
apply(preset(0))

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  resize()
  transition = undefined
  if (index !== 5) apply(preset(index))
  dirty = true
})
window.addEventListener('beforeunload', () => {
  sound.dispose()
  dispose()
})

let last = performance.now()
let lastPerfPublish = -Infinity

function publishPerf(now: number) {
  const m = getMetrics()
  const snap: StudioPerfSnapshot = {
    fps: m.fps,
    frameMs: m.frameMs,
    drawCalls: m.drawCalls,
    triangles: m.triangles,
    geometries: m.geometries,
    textures: m.textures,
    dpr: m.dpr,
    qualityTier: m.qualityTier,
    easterEggsFound: eggs.found.size,
    easterEggsTotal: EASTER_EGGS.length,
    mood: MOODS[tuning.moodIndex].name,
  }
  ;(window as unknown as { __STUDIO_PERF__: StudioPerfSnapshot }).__STUDIO_PERF__ = snap
  studioHud.updatePerf(snap)
  lastPerfPublish = now
}

function animate(now: number) {
  const rawMs = Math.max(0.5, now - last)
  // Strict dt clamp <= 0.05 prevents physics/animation discontinuities on tab switch.
  const dt = Math.min(0.05, rawMs / 1000)
  last = now
  governFrameTime(rawMs, now)

  shared.t.value += dt
  if (stepMoodBlend(tuning, grading, dt)) dirty = true
  const moving = train.update(dt)
  const near = frameCamera(dt)
  if (weather.update(dt, (heavy) => sound.triggerThunder(heavy))) dirty = true
  if (eggs.update(shared.t.value, dt)) dirty = true
  if (!reducedMotion.matches) {
    sway(shared.t.value)
    commuters(shared.t.value)
  }

  // Tactile micro-rumble when the 4-car RapidKL train rumbles past at close proximity
  const speed = train.getSpeed()
  const rumbleAmt =
    !reducedMotion.matches && tuning.feelStrength > 0 && speed > 0.04 && near > 0.12
      ? Math.sin(speed * Math.PI) * near * 0.018 * tuning.feelStrength
      : 0

  if (rumbleAmt > 0.0002) {
    _baseCamPos.copy(camera.position)
    _rumbleOffset.set(
      Math.sin(shared.t.value * 58) * rumbleAmt,
      Math.cos(shared.t.value * 71) * rumbleAmt * 0.85,
      Math.sin(shared.t.value * 47) * rumbleAmt * 0.6,
    )
    camera.position.add(_rumbleOffset)
  }

  render(scene, camera, weather.overlay, dirty, moving, dirty && now - lastInput < 190)

  if (rumbleAmt > 0.0002) {
    camera.position.copy(_baseCamPos)
  }

  dirty = false
  if (now - lastPerfPublish >= 250) publishPerf(now)
  requestAnimationFrame(animate)
}

animate(performance.now())
