import * as T from 'three'
import { Model, aluminium, dark, glow, gold, metal, pi, sign, steel, type Paint, type V } from './kit'
import { streetY } from './layout'
import { tiles } from './heritage'

// Sections along the chassis describe the width, sill and bonnet line.
function teksi(root: Model) {
  const m = root.child(-14.65, streetY + 0.016, 11.57, -0.03)
  const red: Paint = [0xdc1022, 0.1, 8],
    pearl: Paint = [0xfff4e4, 0.12, 8]
  const rubber = 0x0a1018,
    glass: Paint = [0x18314c, 0, 11]
  const sections = [
    [-2.19, 0.692, 0.872],
    [-2.16, 0.78, 0.944],
    [-1.94, 0.839, 1.012],
    [-1.31, 0.871, 1.039],
    [-0.54, 0.882, 1.016],
    [0.69, 0.882, 0.988],
    [1.13, 0.864, 0.973],
    [1.91, 0.831, 0.856],
    [2.136, 0.777, 0.797],
    [2.19, 0.665, 0.707],
  ]
  const shell = new T.PlaneGeometry(1, 1, sections.length - 1, 12)
  const pos = shell.attributes.position
  sections.forEach(([x, width, top], i) => {
    const half = [
      [0, top + 0.014],
      [0.86, top],
      [0.966, top - 0.048],
      [1, top - 0.142],
      [0.993, 0.349],
      [0.93, 0.241],
      [0.85, 0.208],
    ]
    for (let j = -6; j <= 6; j++) {
      const [z, y] = half[Math.abs(j)]
      pos.setXYZ(i + (j + 6) * sections.length, x, y, z * width * Math.sign(j))
    }
  })
  shell.computeVertexNormals()
  m.addPart(shell, red, [0, 0, 0])
  m.round(red, -2.13, 0.613, 0, 0.139, 0.617, 1.432, 0.054)
  m.round(red, 2.128, 0.512, 0, 0.135, 0.463, 1.405, 0.067)
  for (const s of [-1, 1]) {
    m.round(red, 2.126 * s, 0.361, 0, 0.208, 0.224, 1.587, 0.071)
    m.round(rubber, 2.18 * s, 0.424, 0, 0.146, 0.092, 1.528, 0.034)
    m.round(rubber, 2.241 * s, 0.369, 0, 0.031, 0.164, 0.483, 0.019)
    m.panel(plate, 2.26 * s, 0.37, 0, 0.458, 0.128, 1.09, (s * pi) / 2)
    // Quarter glass, chrome belt moulding and separate A, B and C pillars.
    const low = (x: number): V => [x, 1.005 - 0.019 * x, s * 0.807]
    const high = (x: number): V => [x, 1.507, s * 0.672]
    const a = low(-1.454),
      b = high(-0.815),
      c = high(0.304),
      d = low(1.049)
    m.face(glass, [a, b, c, d])
    m.line(pearl, [a, b, c, d], 0.051)
    m.rod(aluminium, a, d, 0.023)
    m.rod(rubber, low(-0.181), high(-0.267), 0.05)
    m.rod(dark, low(-0.968), high(-0.785), 0.024)
    m.face(red, [a, b, low(-1.146)])
    for (const x of [-0.651, 0.338]) {
      m.round(pearl, x, 0.689, s * 0.865, 0.982, 0.618, 0.059, 0.039, 0, 0, -0.023)
      m.round(rubber, x - 0.31, 0.857, s * 0.904, 0.152, 0.043, 0.038, 0.013)
      m.box(dark, x, 0.49, s * 0.902, 0.981, 0.043, 0.03)
    }
    m.panel(side, 0.358, 0.694, 0.906 * s, 0.609, 0.232, 0.813, s < 0 ? pi : 0)
    m.rod(blackTrim, [0.675, 1.05, s * 0.798], [0.694, 1.099, s * 0.93], 0.022)
    m.orb(red, 0.69, 1.103, 0.978 * s, 0.103, 0.068, 0.118)
    m.orb(dark, 0.621, 1.108, 0.978 * s, 0.042, 0.053, 0.108)
    for (const x of [-1.46, 1.423]) {
      m.cyl(rubber, x, 0.347, 0.833 * s, 0.354, 0.211, 0.354, 24, pi / 2)
      m.cyl(steel, x, 0.347, 0.946 * s, 0.218, 0.024, 0.218, 24, pi / 2)
      m.cyl(dark, x, 0.347, 0.961 * s, 0.176, 0.024, 0.176, 24, pi / 2)
      for (let j = 0; j < 5; j++) m.box(aluminium, x, 0.347, 0.977 * s, 0.366, 0.041, 0.026, 0, 0, (j * pi) / 5)
      m.cyl(aluminium, x, 0.347, 0.988 * s, 0.081, 0.035, 0.076, 12, pi / 2)
      const arc: V[] = []
      for (let j = 0; j <= 16; j++)
        arc.push([x + 0.389 * Math.cos((j * pi) / 16), 0.348 + 0.389 * Math.sin((j * pi) / 16), s * 0.913])
      m.line(rubber, arc, 0.026)
    }
    m.round(blackTrim, 2.151, 0.637, 0.539 * s, 0.136, 0.211, 0.493, 0.047)
    m.round(glow(0xffecb9, 8), 2.224, 0.655, 0.533 * s, 0.045, 0.117, 0.373, 0.027)
    m.orb(gold, 2.18, 0.644, 0.747 * s, 0.051, 0.064, 0.076)
    m.round(glow(0xff1021, 4.5), -2.193, 0.76, 0.553 * s, 0.103, 0.17, 0.459, 0.044)
    m.box(red, -2.216, 0.836, 0.584 * s, 0.051, 0.031, 0.376)
  }
  for (const [bottom, top] of [
    [-1.454, -0.815],
    [1.049, 0.304],
  ]) {
    m.face(glass, [
      [bottom, 1.012 - 0.019 * bottom, -0.807],
      [bottom, 1.012 - 0.019 * bottom, 0.807],
      [top, 1.507, 0.672],
      [top, 1.507, -0.672],
    ])
    m.rod(blackTrim, [bottom, 1.025, -0.79], [bottom, 1.025, 0.79], 0.028)
  }
  m.round(blackTrim, 2.19, 0.639, 0, 0.065, 0.186, 0.589, 0.025)
  for (let j = -1; j <= 1; j++) m.box(aluminium, 2.226, 0.624 + j * 0.05, 0, 0.029, 0.013, 0.574)
  m.round(red, -0.256, 1.51, 0, 1.2, 0.113, 1.402, 0.066)
  m.round(dark, -0.123, 1.596, 0, 0.339, 0.086, 0.725, 0.043)
  m.round(glow(0xffe8a1, 2), -0.123, 1.702, 0, 0.293, 0.192, 0.676, 0.043)
  m.panel(topper, 0.029, 1.709, 0, 0.61, 0.155, 1.7, pi / 2)
  m.finish()
}
const plate = sign('WMB 4711', '#0a0f15', 'white', 3.5)
const side = sign('TEKSI  •  KL', '#fff8e8', '#ae1128', 3)
const topper = sign('TEKSI', '#ffe482', '#20212c', 4)
const blackTrim = metal(0x14191c)

function kopitiam(root: Model) {
  const m = root.child(-17.795, streetY, 8.27)
  const teak = 0x915031,
    enamel = metal(0x158783)
  m.round(enamel, 0, 0.561, 0, 3.414, 1.045, 1.836, 0.07)
  m.box(teak, 0, 1.297, -0.886, 3.374, 2.59, 0.116)
  for (let i = -1; i <= 1; i++) {
    m.panel(tiles, i * 1.104, 0.244, 0.937, 1.103, 0.167, 0.86)
    for (let k = 0; k < 3; k++) {
      const x = i * 1.08 + k * 0.301 - 0.382
      m.cyl(k === 1 ? 0xf2d28c : steel, x, 1.41, -0.506, 0.108, 0.513)
      m.cyl(dark, x, 1.692, -0.506, 0.112, 0.065)
    }
  }
  m.round(teak, 0, 1.108, 0, 3.657, 0.125, 2.054, 0.039)
  m.box(gold, 0, 1.036, 0.963, 3.485, 0.046, 0.034)
  for (const x of [-1.639, 1.639]) {
    m.cyl(steel, x, 1.84, 0.763, 0.043, 1.522)
    m.orb(glow(0xffd789, 5), x * 0.83, 2.092, 0.569, 0.116, 0.177, 0.116)
  }
  m.box(enamel, 0, 2.465, 0, 3.674, 0.194, 2.059)
  for (let i = -7; i <= 7; i++) {
    const color = i % 2 ? 0xffe2a8 : enamel
    m.box(color, i * 0.247, 2.355, 0.954, 0.248, 0.078, 0.848, 0.35)
    m.orb(color, i * 0.247, 2.147, 1.339, 0.125, 0.154, 0.036)
  }
  m.box(dark, 0, 2.742, 0.837, 3.394, 0.56, 0.14)
  m.panel(sign('KOPI  •  TEH TARIK', '#064345', '#ffd898', 6.35), 0, 2.746, 0.919, 3.288, 0.508, 1.88)
  m.panel(sign('ROTI BAKAR   RM3', '#671819', '#ffebbe', 5), 0, 0.677, 0.926, 2.594, 0.471, 1.28)
  for (let j = 0; j < 3; j++) {
    m.cyl(0xffefcc, -0.769 + j * 0.24, 1.286, 0.665, 0.076, 0.219, 0.096)
    m.cyl(0x5c2d15, -0.769 + j * 0.24, 1.397, 0.665, 0.084, 0.012)
  }
  m.cyl(aluminium, 0.73, 1.412, 0.592, 0.244, 0.493)
  m.cyl(dark, 0.73, 1.66, 0.592, 0.216, 0.026)
  for (let i = -2; i <= 2; i++) m.box(teak, 0.73 + i * 0.083, 1.757, 0.593, 0.031, 0.342, 0.03, 0.29, 0, -i * 0.18)
  m.finish()
}

export function streetLife(root: Model) {
  teksi(root)
  kopitiam(root)
  for (const z of [-9, 0.18, 4.04, 12.61]) {
    root.box(dark, 21.29, streetY + 0.205, z, 1.861, 0.41, 2.18)
    root.box(steel, 21.29, streetY + 0.411, z, 1.938, 0.081, 2.246)
    root.box(0x302725, 21.29, streetY + 0.454, z, 1.895, 0.035, 2.187)
  }
}
