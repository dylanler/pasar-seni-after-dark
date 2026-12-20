import * as T from 'three'
import { Model, metal, steel, dark, aluminium, glow, pi, canvas, label, rect, type Paint, type V } from './kit'
import { shared } from './light'
import { carCenters, carPitch, doorOffsets, doorTravel, railY, serviceTrack, viaductEnd } from './layout'
import type { Sound } from './sound'

const white: Paint = [0xf5f5ed, 0, 8],
  red: Paint = [0xcf1025, 0.12, 8],
  navy: Paint = [0x10328e, 0.12, 8],
  black = metal(0x0a111a),
  tint: Paint = [0x10202f, 0, 4],
  lining = glow(0xffe1ae, 0.77),
  tube = glow(0xffdfa6, 4.6)
const logo = canvas(768, 176, (c, w, h) => {
  rect(c, 0, 0, w, h, '#f5f5ed')
  label(c, 'rapid', 222, 85, 178, '#cc1623', 'center', 'italic 900', 440)
  label(c, 'KL', 596, 88, 174, '#081c55', 'center', 'italic 900', 280)
})
const number = canvas(216, 124, (c, w, h) => {
  rect(c, 0, 0, w, h, '#f5f5ed')
  label(c, '127', 108, 67, 118, '#0c1016')
})
function destination(text: string) {
  return canvas(816, 120, (c, w, h) => {
    rect(c, 0, 0, w, h, '#0a0807')
    label(c, text, w / 2, 65, 106, '#ffb442', 'center', '900', w - 44)
    for (let x = 0; x < w; x += 6) rect(c, x, 0, 1, h, '#130e08')
    for (let y = 0; y < h; y += 6) rect(c, 0, y, w, 1, '#130e08')
  })
}
const gombak = destination('GOMBAK'),
  putra = destination('PUTRA HEIGHTS')

// Loft the end cap around a rounded cross section. The screen follows the
// rake of the cab, narrowing to a shallow V at its lower edge.
function cab(m: Model, rear: boolean) {
  const tip = (y: number) => 5.34 - 0.045 * (y - 0.92) ** 2 - 0.24 * Math.max(0, y - 2.63) ** 2 * 5
  const width = (y: number) => 1.35 - 0.21 * Math.pow(Math.max(0, (y - 2.63) / 0.44), 2)
  const point = (y: number, z: number, lift = 0): V => {
    const q = Math.min(1, Math.abs(z) / width(y))
    return [tip(y) - 0.77 * (1 - Math.sqrt(1 - q * q)) + lift, y, z]
  }
  const heights = [-0.07, 0.1, 0.39, 0.72, 1.12, 1.56, 2, 2.44, 2.63, 2.74, 2.85, 2.96, 3.02, 3.07]
  const shell = new T.PlaneGeometry(1, 1, 40, heights.length - 1)
  const positions = shell.attributes.position
  for (let row = 0; row < heights.length; row++) {
    const y = heights[heights.length - 1 - row]
    for (let i = 0; i <= 40; i++) {
      const z = width(y) * Math.cos((pi * i) / 40)
      positions.setXYZ(row * 41 + i, ...point(y, z))
    }
  }
  shell.computeVertexNormals()
  m.addPart(shell, white, [0, 0, 0])
  for (const d of [-1, 1]) {
    for (let i = 1; i < heights.length; i++) {
      const side = (y: number, join: boolean): V => (join ? [4.04, y, d * width(y)] : point(y, d * width(y)))
      const a = heights[i - 1],
        b = heights[i]
      m.face(white, [side(a, true), side(a, false), side(b, false), side(b, true)])
    }
    // Nested wraparound blue mask, rubber seal and smoked windscreen.
    for (const [w, b, h, lift, paint] of [
      [1.21, 0.54, 2.98, 0.012, navy],
      [1.165, 0.76, 2.95, 0.032, black],
      [1.102, 0.91, 2.615, 0.055, [0x143042, 0, 11] as Paint],
    ] as const) {
      // One continuous curved pane across both sides avoids reflection seams.
      if (d < 0) continue
      const pane = new T.PlaneGeometry(2, 1, 48, 24)
      const coords = pane.attributes.position
      for (let i = 0; i < coords.count; i++) {
        const u = coords.getX(i),
          v = coords.getY(i) + 0.5
        const y = b + (h - b) * v + (1 - v) * (0.135 * Math.abs(u) + 0.105 * u ** 6) - v * 0.136 * u * u
        const z = -u * w * (0.702 + 0.298 * v)
        coords.setXYZ(i, ...point(y, z, lift))
      }
      pane.computeVertexNormals()
      m.addPart(pane, paint, [0, 0, 0])
    }
    // Red pinstripe below the mask, paired projector lamps and an LED running strip.
    for (let i = 0; i < 10; i++) {
      const p = (u: number, h: number) => point(0.47 + 0.17 * u + 0.09 * u ** 6 + h, d * u * 0.96, 0.016)
      m.face(red, [p(i / 10, 0), p(i / 10, 0.043), p((i + 1) / 10, 0.043), p((i + 1) / 10, 0)])
    }
    for (const h of [0.93, 1.185]) {
      const pt = point(h, d * (h < 1 ? 0.99 : 1.05), 0.035)
      m.orb(black, ...pt, 0.075, 0.107, 0.095)
      m.orb(aluminium, pt[0] + 0.036, h, pt[2], 0.058, 0.086, 0.08)
      m.orb(rear ? glow(0xfe1023, 3) : glow(0xeaffff, 10), pt[0] + 0.078, h, pt[2], 0.038, 0.064, 0.061)
    }
    for (let j = 0; j < 9; j++)
      m.orb(rear ? red : glow(0xe0f6ff, 4), ...point(0.381 + j * 0.012, d * (0.54 + 0.041 * j), 0.022), 0.023)
    m.orb(glow(0xf71028, rear ? 6 : 1.3), ...point(2.703, d * 0.889, 0.063), 0.045, 0.071, 0.071)
    m.panel(number, 4.438, 1.26, d * 1.356, 0.502, 0.29, 0.8, d > 0 ? 0 : pi)
  }
  const display = new T.PlaneGeometry(1, 1, 20, 2)
  const led = display.attributes.position
  for (let i = 0; i < led.count; i++) {
    const z = -led.getX(i) * 1.405
    led.setXYZ(i, ...point(2.733 + led.getY(i) * 0.206 - 0.061 * z * z, z, 0.051))
  }
  display.computeVertexNormals()
  m.addPart(display, [0xffffff, 3.3], [0, 0, 0], [1, 1, 1], [0, 0, 0], rear ? putra : gombak)
  for (let i = 0; i < 40; i++) {
    const a = point(3.07, width(3.07) * Math.cos((pi * i) / 40))
    const b = point(3.07, width(3.07) * Math.cos((pi * (i + 1)) / 40))
    m.face(white, [[4.02, 3.07, a[2]], a, b, [4.02, 3.07, b[2]]])
  }
  // The wiper arm stands off the curved screen.
  m.line(
    black,
    [
      [5.395, 0.72, 0.07],
      [5.449, 1.13, 0.26],
      [5.24, 1.97, 0.74],
    ],
    0.024,
  )
  m.line(
    black,
    [
      [5.365, 1.24, 0.58],
      [5.24, 1.97, 0.74],
      [5.069, 2.37, 0.823],
    ],
    0.028,
  )
  m.round(black, 5.186, 0.014, 0, 0.373, 0.277, 1.97, 0.097)
  m.box(dark, 5.57, -0.16, 0, 0.68, 0.215, 0.32)
  m.round(aluminium, 5.834, -0.164, 0, 0.173, 0.335, 0.51, 0.042)
  for (const d of [-1, 1]) m.cyl(black, 5.93, -0.164, 0.116 * d, 0.097, 0.054, 0.097, 16, 0, pi / 2)
}
function saloon(m: Model, end: number, variant: number) {
  m.box(lining, -0.24, 2.51, 0, 9.4, 0.112, 2.55)
  m.box(glow(0x998573, 0.4), 0, 0.051, 0, 9.81, 0.073, 2.62)
  for (const s of [-1, 1]) {
    m.box(lining, -0.24, 2.344, s * 1.182, 9.28, 0.237, 0.088)
    m.box(tube, -0.24, 2.422, s * 0.74, 9.33, 0.052, 0.172)
    m.rod(aluminium, [-4.79, 2.241, s * 0.731], [end, 2.241, s * 0.731], 0.024)
    for (let i = -7; i <= 6; i++) {
      const x = 0.61 * i
      m.box(black, x, 2.195, s * 0.731, 0.078, 0.103, 0.046)
      m.line(
        lining,
        [
          [x - 0.034, 2.16, s * 0.731],
          [x - 0.097, 1.99, s * 0.731],
          [x + 0.097, 1.99, s * 0.731],
          [x + 0.034, 2.16, s * 0.731],
        ],
        0.018,
      )
    }
    for (const x of [-3.41, -1.65, 1.65, 3.41]) {
      m.cyl(aluminium, x, 1.237, s * 0.805, 0.027, 2.297)
      m.rod(aluminium, [x, 1.108, s * 0.805], [x, 1.108, s * 1.22], 0.023)
    }
    for (const x of [-4.13, 0, 3.89]) {
      const len = x === 0 ? 3.1 : x > 0 ? 0.834 : 1.277
      m.box(steel, x, 0.34, s * 1.023, len, 0.421, 0.433)
      m.round(metal(0x397598), x, 0.555, s * 1.02, len, 0.098, 0.454, 0.041)
      m.round(metal(0x347896), x, 0.789, s * 1.197, len, 0.53, 0.104, 0.044)
    }
    // Seated silhouettes are inside the cabin, behind the glazing.
    for (const x of s > 0 ? [-1.08] : [0.58, -0.51, -4.12]) {
      const cloth = [0x364056, 0x9a483d, 0x415054, 0x965d3e][(variant + (x < 0 ? 1 : 0) + (s > 0 ? 1 : 0)) % 4]
      m.orb(cloth, x, 0.903, s * 1.016, 0.225, 0.357, 0.156)
      m.orb(0xb87d55, x, 1.362, s * 0.977, 0.133, 0.171, 0.142)
      m.orb(0x17151c, x, 1.432, s * 0.997, 0.14, 0.129, 0.149)
      for (const d of [-1, 1]) {
        m.rod(black, [x + d * 0.1, 0.625, s * 1.04], [x + d * 0.112, 0.582, s * 0.559], 0.097)
        m.rod(black, [x + d * 0.112, 0.582, s * 0.559], [x + d * 0.134, 0.135, s * 0.531], 0.08)
        m.line(
          cloth,
          [
            [x + d * 0.18, 1.109, s * 0.99],
            [x + d * 0.269, 0.84, s * 0.948],
            [x + d * 0.078, 0.808, s * 0.693],
          ],
          0.061,
        )
      }
    }
  }
}

function carriage(parent: Model, x: number, index: number, doors: Model[]) {
  const reverse = index < 2,
    isCab = index === 0 || index === 3
  const m = parent.child(x, railY, serviceTrack, reverse ? pi : 0)
  const end = isCab ? 4.085 : 4.91
  const mid = (end - 4.91) / 2,
    len = end + 4.91
  m.round(dark, 0, -0.23, 0, 9.91, 0.55, 2.37, 0.104)
  m.round(white, mid, 2.784, 0, len + 0.083, 0.57, 2.704, 0.22)
  m.round(navy, mid, -0.021, 0, len, 0.186, 2.675, 0.075)
  saloon(m, end, index)
  for (const s of [-1, 1]) {
    const platformSide = (s === -1) !== reverse
    const angle = s > 0 ? 0 : pi
    m.box(black, mid, 2.505, s * 1.332, len, 0.083, 0.036)
    m.box(aluminium, mid, 2.628, s * 1.341, len, 0.037, 0.035)
    m.box(steel, mid, 3.049, s * 1.067, len, 0.044, 0.055)
    for (const [a, b] of [
      [-4.91, -3.31],
      [-1.75, 1.75],
      [3.31, end],
    ]) {
      const cx = (a + b) / 2,
        span = b - a
      m.box(glow(0xffcd86, 0.43), cx, 0.58, s * 1.224, span, 0.889, 0.068)
      m.box(white, cx, 0.473, s * 1.291, span, 0.836, 0.122)
      m.box(aluminium, cx, 0.099, s * 1.357, span, 0.036, 0.028)
      m.box(navy, cx, 0.934, s * 1.301, span, 0.159, 0.119)
      m.box(navy, cx, 2.424, s * 1.301, span, 0.122, 0.119)
      if (span > 2) m.box(black, cx, 1.67, s * 1.306, 0.087, 1.39, 0.084)
      for (const d of [-1, 1]) {
        m.box(navy, cx + d * (span * 0.5 - 0.061), 1.677, s * 1.303, 0.124, 1.44, 0.114)
        m.box(black, cx + d * (span * 0.5 - 0.14), 1.677, s * 1.303, 0.054, 1.443, 0.092)
      }
      m.box(tint, cx, 1.685, s * 1.32, span - 0.308, 1.377, 0.018)
      m.box(black, cx, 2.08, s * 1.329, span - 0.293, 0.043, 0.034)
      m.box(aluminium, cx, 2.065, s * 1.347, span - 0.303, 0.012, 0.012)
      // Continuous red waist stripe rolls down towards the sill at the cab.
      const roll = (u: number) => (isCab && a > 0 ? 0.609 * u * u : 0)
      for (let k = 0; k < 8; k++) {
        const p = (u: number, y: number): V => [a + span * u, y - roll(u), s * 1.357]
        m.face(red, [p(k / 8, 0.67), p((k + 1) / 8, 0.67), p((k + 1) / 8, 0.794), p(k / 8, 0.794)])
        if (a > 0 && isCab) {
          const bluePoint = (u: number, y: number): V => [a + span * u, y - 0.285 * u * u, s * 1.363]
          m.face(navy, [
            bluePoint(k / 8, 0.851),
            bluePoint((k + 1) / 8, 0.851),
            bluePoint((k + 1) / 8, 0.985),
            bluePoint(k / 8, 0.985),
          ])
        }
      }
      if (a < 0 && b > 0) m.panel(logo, 0, 0.381, s * 1.356, 1.953, 0.45, 0.88, angle)
    }
    for (const center of doorOffsets) {
      m.box(black, center, 2.496, s * 1.333, 1.731, 0.124, 0.096)
      m.box(aluminium, center, 0.09, s * 1.31, 1.56, 0.057, 0.26)
      for (const d of [-1, 1]) {
        m.box(black, center + d * 0.795, 1.29, s * 1.32, 0.057, 2.417, 0.117)
        const door = m.child(center + d * 0.39, 0, s * 1.414)
        if (platformSide) doors.push(door)
        door.userData = { side: d, start: door.position.x }
        door.box(white, 0, 0.476, 0, 0.771, 0.837, 0.07)
        door.box(red, 0, 0.732, s * 0.039, 0.77, 0.124, 0.017)
        door.box(navy, 0, 0.947, 0, 0.771, 0.151, 0.07)
        door.box(navy, 0, 2.39, 0, 0.771, 0.145, 0.07)
        // Hollow out the door window by building its black gasket from four bars.
        for (const edge of [-1, 1]) {
          door.box(navy, edge * 0.346, 1.65, 0, 0.08, 1.409, 0.087)
          door.box(black, edge * 0.295, 1.65, s * 0.022, 0.025, 1.397, 0.061)
        }
        door.box(tint, 0, 1.662, s * 0.025, 0.568, 1.329, 0.02)
        door.box(black, 0, 1.84, s * 0.04, 0.59, 0.027, 0.021)
        door.box(black, -d * 0.382, 1.263, s * 0.035, 0.023, 2.399, 0.055)
        door.box(aluminium, 0, 0.085, s * 0.04, 0.764, 0.051, 0.023)
        door.finish()
      }
      for (let j = -1; j <= 1; j++) m.orb([0xff112c, 3, 14], center + j * 0.066, 2.577, s * 1.367, 0.029, 0.029, 0.024)
    }
    for (const ax of [-3.54, -2.43, 2.43, 3.54]) {
      m.cyl(black, ax, -0.347, s * 0.891, 0.244, 0.202, 0.244, 16, pi / 2)
      m.cyl(steel, ax, -0.347, s * 1.014, 0.146, 0.046, 0.146, 16, pi / 2)
    }
  }
  for (const px of [-2.881, 1.976]) {
    m.round(white, px, 3.132, 0, 3.26, 0.274, 1.946, 0.101)
    for (let i = -7; i <= 7; i++) m.box(dark, px + i * 0.165, 3.269, 0, 0.107, 0.021, 1.145)
    for (const s of [-1, 1]) {
      m.box(dark, px, 3.145, s * 0.974, 2.495, 0.087, 0.019)
      for (let i = -8; i <= 8; i++) m.box(aluminium, px + i * 0.14, 3.145, s * 0.989, 0.017, 0.086, 0.016)
    }
  }
  if (isCab) cab(m, reverse)
  m.finish()
}
export function makeTrain(scene: T.Scene) {
  const train = new Model()
  scene.add(train)
  const doors: Model[] = []
  carCenters.forEach((x, i) => carriage(train, x, i, doors))
  for (const x of [-carPitch, 0, carPitch]) {
    for (let i = -3; i <= 3; i++)
      train.box(i % 2 ? dark : black, x + i * 0.049, 5.711, serviceTrack, 0.047, 2.865, i % 2 ? 2.52 : 2.448)
    train.box(steel, x, 4.246, serviceTrack, 0.358, 0.137, 2.4)
  }
  train.finish()
  train.traverse((obj) => {
    const opaque = obj.layers.isEnabled(3)
    obj.layers.set(2)
    if (opaque) obj.layers.enable(4)
  })
  return { train, doors }
}
const smooth = (p: number) => (p < 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p))
export function service(
  scene: T.Scene,
  sound: Sound,
  gates: Model[],
  report: (state: string, seconds: number) => void,
) {
  const { train, doors } = makeTrain(scene)
  doors.push(...gates)
  const travel = viaductEnd + carPitch * 2 + 1
  let time = 0,
    initial = true,
    last = '',
    active = false,
    startOpen = 1,
    sliding = false,
    currentSpeed = 0,
    bufferedCallUntil = 0
  function call() {
    if (active) {
      bufferedCallUntil = performance.now() + 240
      return
    }
    startOpen = initial ? smooth((time - 2.45) / 1.4) : 1
    time = 0
    initial = false
    active = true
    bufferedCallUntil = 0
    sound.chime()
  }
  function update(dt: number) {
    time += dt
    if (!active && bufferedCallUntil > performance.now()) call()
    if ((initial && time > 32) || (!initial && time > 43)) call()
    let pos = 0,
      open = 0,
      stage = '',
      sec = 0,
      speed = 0
    if (initial) open = smooth((time - 2.45) / 1.4)
    else {
      open = startOpen * (1 - smooth((time - 0.68) / 1.3))
      if (time < 2.2) stage = 'Doors closing'
      else if (time < 6.8) {
        stage = 'Departing'
        const v = (time - 2.2) / 4.6
        pos = travel * v * v
        speed = v
      } else if (time < 13.5) {
        stage = 'Approaching'
        const v = (13.5 - time) / 6.7
        pos = -travel * v * v
        sec = Math.ceil(13.5 - time)
        speed = v
      } else if (time < 15.6) {
        stage = 'Arrived'
        open = smooth((time - 14) / 1.35)
      } else {
        active = false
        open = 1
      }
    }
    if (initial && time >= 2.1 && time - dt < 2.1) sound.chime()
    if (last !== stage) {
      if (stage === 'Arrived') sound.chime()
      if (stage === 'Approaching') sound.brakes()
      last = stage
    }
    const inMotion = open > 0 && open < 1
    if (inMotion && !sliding) sound.slide()
    sliding = inMotion
    shared.doorLight.value =
      inMotion || stage === 'Doors closing' ? (Math.sin(time * 17.2) > 0 ? 3.4 : 0.18) : open === 1 ? 0.12 : 0.6
    currentSpeed = speed
    sound.move(speed)
    train.position.x = shared.trainPos.value = pos
    for (const d of doors) d.position.x = d.userData.start + open * d.userData.side * doorTravel
    report(stage, sec)
    return active || inMotion
  }
  return { call, update, getSpeed: () => currentSpeed }
}
