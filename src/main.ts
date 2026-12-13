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

const canvas = document.querySelector('canvas')!
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 160)
camera.layers.enable(1)
const { resize, render, isCPU, surface } = pipeline(canvas)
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
    weather.set(n)
    sound.setWeather(n)
    dirty = true
  },
  train.call,
)

type Shot = { eye: T.Vector3; target: T.Vector3; fov: number }
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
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
    // Closed-form critically damped spring, with the same response at any frame rate.
    const { from, to } = transition
    transition.time += dt
    const tau = transition.time * 8.6
    const t = 1 - (1 + tau) * Math.exp(-tau)
    if (tau > 13 || reducedMotion.matches) {
      apply(to)
      transition = undefined
    } else {
      const target = from.target.clone().lerp(to.target, t)
      // Orbit the focus on long moves so the camera never passes through it.
      const start = new T.Spherical().setFromVector3(from.eye.clone().sub(from.target))
      const end = new T.Spherical().setFromVector3(to.eye.clone().sub(to.target))
      const turn = Math.atan2(Math.sin(end.theta - start.theta), Math.cos(end.theta - start.theta))
      const radius = T.MathUtils.lerp(start.radius, end.radius, t)
      const phi = T.MathUtils.lerp(start.phi, end.phi, t)
      const eye = new T.Vector3().setFromSphericalCoords(radius, phi, start.theta + turn * t).add(target)
      apply({ eye, target, fov: T.MathUtils.lerp(from.fov, to.fov, t) })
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
apply(preset(0))
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  resize()
  transition = undefined
  if (index !== 5) apply(preset(index))
  dirty = true
})
let last = performance.now()
function animate(now: number) {
  const dt = Math.max(0, Math.min(isCPU ? 0.7 : 0.1, (now - last) / 1000))
  last = now
  shared.t.value += dt
  const moving = train.update(dt)
  frameCamera(dt)
  weather.update()
  if (!reducedMotion.matches) {
    sway(shared.t.value)
    commuters(shared.t.value)
  }

  render(scene, camera, weather.overlay, dirty, moving, dirty && now - lastInput < 190)
  dirty = false
  requestAnimationFrame(animate)
}
animate(performance.now())
