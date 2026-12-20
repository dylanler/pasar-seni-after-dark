import * as T from 'three'
import { Model, canvas, dark, glow, gold, metal, pi, rect, steel, type V } from './kit'
import { streetY } from './layout'

// Cobalt borders, a four-petal rosette and corner leaves on glazed tiles.
export const tiles = canvas(1024, 128, (c, w, h) => {
  rect(c, 0, 0, w, h, '#103252')
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate(64 + 128 * i, 64)
    rect(c, -61, -61, 122, 122, '#ffdb95')
    rect(c, -58, -58, 116, 116, '#117d81')
    for (let j = 0; j < 4; j++) {
      c.rotate(pi / 2)
      c.fillStyle = '#174266'
      c.beginPath()
      c.moveTo(-56, -56)
      c.quadraticCurveTo(-48, -13, -19, -19)
      c.quadraticCurveTo(-13, -48, -56, -56)
      c.fill()
      c.fillStyle = '#81ebca'
      c.beginPath()
      c.ellipse(-40, -40, 16, 6, pi / 4, 0, pi * 2)
      c.fill()
      for (let k = 0; k < 2; k++) {
        c.fillStyle = k ? (i % 2 ? '#e04038' : '#ffb543') : '#fff0bb'
        c.beginPath()
        c.ellipse(0, -26, k ? 10 : 16, k ? 15 : 25, 0, 0, pi * 2)
        c.fill()
      }
    }
    rect(c, -11, -11, 22, 22, '#ffeeaf', 11)
    c.restore()
  }
})

const jalur = canvas(896, 448, (c, w, h) => {
  rect(c, 0, 0, w, h, '#fff9ea')
  for (let i = 0; i < 7; i++) rect(c, 0, i * 64, w, 32, '#ea1636')
  rect(c, 0, 0, 448, 256, '#101f67')
  for (const [x, r, ink] of [
    [181, 99, '#ffce19'],
    [204, 85, '#101f67'],
  ] as const) {
    c.beginPath()
    c.arc(x, 128, r, 0, 2 * pi)
    c.fillStyle = ink
    c.fill()
  }
  c.beginPath()
  for (let j = 0; j < 28; j++) {
    const a = (j * pi) / 14,
      r = j % 2 ? 34 : 81
    c.lineTo(283 + Math.sin(a) * r, 128 - Math.cos(a) * r)
  }
  c.fillStyle = '#ffce19'
  c.fill()
})

function flag(root: Model, x: number, y: number, z: number, yaw: number) {
  const m = root.child(x, y, z, yaw)
  m.cyl(steel, 0, 1.27, 0, 0.034, 2.54)
  m.orb(gold, 0, 2.56, 0, 0.064)
  const fabric = new T.PlaneGeometry(1.63, 0.815, 30, 8)
  fabric.translate(0.82, 2.04, 0)
  m.addPart(fabric, [0xffffff, 1.14, 13], [0, 0, 0], undefined, undefined, jalur)
  m.finish()
  for (const obj of m.children) {
    if (obj instanceof T.Mesh && obj.material.uniforms.image.value) obj.material.side = T.DoubleSide
  }
}

const brass = metal(0xb87928)
// Lathed paper shade, wrapped silk ribs, stamped brass caps and fringe.
function shade(amber: boolean) {
  const l = new Model()
  const profile = []
  for (let i = -10; i <= 10; i++) {
    const y = i * 0.024,
      r = 0.319 * Math.sqrt(1 - (i / 11) ** 2)
    profile.push(new T.Vector2(r - (i % 2 ? 0 : 0.008), y - 0.384))
  }
  l.addPart(new T.LatheGeometry(profile, 20), [amber ? 0xff6a11 : 0xff0916, amber ? 2.26 : 1.98, 12], [0, 0, 0])
  l.cyl(dark, 0, -0.077, 0, 0.017, 0.154)
  for (const y of [-0.14, -0.625]) {
    l.cyl(brass, 0, y, 0, 0.152, 0.067, 0.145, 18)
    l.cyl(gold, 0, y, 0, 0.154, 0.023, 0.154, 18)
  }
  l.orb(gold, 0, -0.694, 0, 0.045)
  l.cyl(glow(0xff4916, 0.89), 0, -0.8, 0, 0.039, 0.172, 0.025, 8)
  return l.finish()
}

export function decorations(root: Model) {
  const shades = [shade(false), shade(true)]
  const lanterns: T.Group[] = []
  function hang(x: number, y: number, z: number, size: number, color: number) {
    const l = shades[color].clone()
    l.position.set(x, y, z)
    l.scale.setScalar(size)
    l.userData.dynamic = true
    root.add(l)
    lanterns.push(l)
  }
  function garland(x0: number, x1: number, y: number, z: number, count: number, size: number) {
    const pt = (u: number): V => [T.MathUtils.lerp(x0, x1, u), y - 0.54 * Math.sin(pi * u), z]
    for (let i = 0; i < count * 4; i++) {
      const u = i / (count * 4)
      root.rod(dark, pt(u), pt((i + 1) / (count * 4)), 0.016)
      if (i % 4 === 2) hang(...pt(u), size, i % 8 === 2 ? 0 : 1)
      else if (i % 4 !== 0) root.orb(glow(0xffbd65, 7), ...pt(u), 0.044, 0.064, 0.044)
    }
  }
  for (const x of [-18, -12, -6, 0, 6, 12]) {
    root.box(steel, x, 2.92, 10.12, 0.083, 0.12, 0.69)
    garland(x, x + 6, 2.91, 10.411, 3, 1.02)
  }
  root.box(steel, 18, 2.92, 10.12, 0.083, 0.12, 0.69)
  for (const x of [-12, -6, 0, 6, 12]) {
    root.box(dark, x, 1.56, 9.993, 0.346, 2.97, 0.123)
    root.panel(tiles, x, 1.56, 10.06, 2.78, 0.33, 0.82, 0, 0, pi / 2)
    for (const d of [-1, 1]) root.box(brass, x + d * 0.177, 1.56, 10.063, 0.026, 2.86, 0.028)
  }
  // Framed art deco return wall, illuminated cornices and ceramic courses.
  const turquoise = metal(0x238797)
  const ivory = 0xe5e2c9
  const warm = glow(0xffac51, 2.6)
  const mark = root.child(13.03, 0, -16.928)
  for (const d of [-1, 1]) {
    const x = d * 5.875
    for (let j = -3; j <= 3; j++)
      for (let k = -3; k <= 3; k++) {
        const lum = 0.18 + 0.29 * (1 + Math.sin(j * 16.75 + k * 12.2 + d))
        mark.box(glow(0xffa954, lum), x + j * 0.395, 2.58 + k * 0.389, 0.145, 0.353, 0.346, 0.009)
      }
    mark.panel(tiles, x, 0.813, 0.218, 3.15, 0.394, 0.86)
    mark.box(ivory, x, 4.171, 0.212, 3.33, 0.158, 0.35)
    mark.box(warm, x, 4.083, 0.34, 3.07, 0.041, 0.051)
    for (const side of [-1, 1]) {
      mark.box(turquoise, x + side * 1.601, 2.523, 0.14, 0.138, 3.09, 0.19)
      hang(13.03 + x + side * 1.36, 4.094, -16.491, 0.84, 0)
    }
    for (let i = 0; i < 3; i++) {
      mark.box(turquoise, 8 * d, 2.489, -0.21 - i * 1.936, 0.203, 4.878, 0.243)
      mark.box(ivory, 8 * d, 4.782 - i * 0.112, -2.226, 0.32, 0.066, 4.566)
    }
    for (const z of [-1.17, -3.11]) {
      mark.box(turquoise, d * 8.012, 2.61, z, 0.126, 3.06, 1.532)
      for (let j = -2; j <= 2; j++) mark.box(glow(0xff9a44, 0.52), d * 8.081, 2.61, z + j * 0.272, 0.013, 2.763, 0.203)
      for (let k = 0; k <= 12; k++) mark.box(dark, d * 8.106, 1.263 + k * 0.226, z, 0.047, 0.066, 1.45, 0.327)
      mark.panel(tiles, 8.026 * d, 0.59, z, 1.66, 0.32, 0.92, (pi / 2) * d)
    }
    mark.box(ivory, d * 6, 5.571, -2.17, 4.014, 0.085, 4.913)
    mark.box(warm, d * 6, 5.517, 0.289, 3.984, 0.039, 0.035)
    mark.box(glow(0x42ebff, 2.3), d * 8.08, 4.92, -2.16, 0.028, 0.069, 4.697)
    mark.box(turquoise, d * 7.53, -0.26, -0.42, 0.203, 0.391, 8.449)
    mark.box(warm, d * 7.53, -0.28, -0.42, 0.219, 0.053, 8.449)
  }
  for (let i = 0; i < 4; i++) mark.box(ivory, 0, 5.65 + i * 0.211, 0.542, 8.66 - i * 0.669, 0.053, 0.057)
  mark.box(warm, 0, 4.313, 0.617, 7.93, 0.046, 0.083)
  mark.finish()
  flag(root, 15.307, 0.38, -15.313, -0.33)
  flag(root, 8.192, 0.02, -15.613, pi + 0.42)
  flag(root, 20.38, 4.269, 1.414, 0.74)
  flag(root, -13.83, streetY, 9.547, -0.32)
  // Linked lamps run along the river walk. Their reflections break on the ripples.
  for (const x of [13.269, 20.129]) {
    const side = x < 16 ? 1 : -1
    root.box(glow(0x0fceee, 1.95), x + side * 0.2, streetY + 0.12, 1.1, 0.035, 0.083, 26.67)
    for (let z = -11; z < 15; z += 3) {
      root.cyl(dark, x, streetY + 0.62, z, 0.077, 0.96)
      root.cyl(gold, x, streetY + 1.16, z, 0.088, 0.225)
      root.cyl(brass, x, streetY + 1.296, z, 0.127, 0.057, 0.067)
    }
  }
  return (time: number) => {
    lanterns.forEach((l, i) => {
      l.rotation.z = 0.097 * Math.sin(time * 1.62 + i * 0.81) + 0.04 * Math.sin(time * 2.43 + i)
      l.rotation.x = 0.078 * Math.sin(time * 1.8 + i * 0.42)
    })
  }
}
