import { footprints } from './shadow'
import { shared } from './light'
import { decorations, tiles } from './heritage'
import { streetLife } from './street'
import { life } from './people'
import * as T from 'three'
import { Model, metal, steel, dark, aluminium, ice, gold, glow, glass, pick, pi, sign, type Paint } from './kit'
import * as s from './signs'

import {
  carCenters,
  doorOffsets,
  edges,
  tracks,
  railY,
  viaductEnd,
  roofHeight,
  valley,
  halfSpan,
  roofStart,
  roofEnd,
  streetY,
  streetLamps,
  floodlights,
} from './layout'

const concrete = 0xd6d2bd,
  stripe: Paint = [0xffc313, 0.26],
  midnight = metal(0x132436)
const red = 0xb42723,
  cyan = glow(0x81edff, 2.7)
function railing(m: Model, a: number, b: number, y: number, z: number) {
  const n = Math.ceil((b - a) / 1.55)
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    m.box(steel, x, y + 0.56, z, 0.064, 1.12, 0.067)
    m.box(dark, x, y + 0.06, z, 0.127, 0.125, 0.126)
    if (i < n) {
      m.box(glass, x + ((b - a) / n) * 0.5, y + 0.574, z, (b - a) / n - 0.08, 0.862, 0.026)
      m.box(aluminium, x + ((b - a) / n) * 0.5, y + 0.909, z, (b - a) / n - 0.08, 0.023, 0.038)
    }
  }
  m.box(aluminium, (a + b) / 2, y + 1.126, z, b - a + 0.05, 0.057, 0.081)
  m.box(steel, (a + b) / 2, y + 0.127, z, b - a, 0.077, 0.055)
}
function lamp(m: Model, x: number, y: number, z: number) {
  m.cyl(midnight, x, y + 0.32, z, 0.145, 0.64, 0.106)
  m.cyl(steel, x, y + 2.27, z, 0.076, 4.54, 0.049)
  for (let i = 0; i < 3; i++) m.cyl(i === 1 ? stripe : dark, x, y + 0.71 + i * 0.21, z, 0.084, 0.21)
  m.line(
    steel,
    [
      [x, y + 4.49, z],
      [x, y + 4.77, z + 0.23],
      [x, y + 4.83, z + 1.19],
    ],
    0.059,
  )
  m.round(dark, x, y + 4.77, z + 1.23, 0.414, 0.188, 0.872, 0.073)
  m.box(glow(0xffc56b, 6), x, y + 4.67, z + 1.23, 0.371, 0.073, 0.738)
}
function viaduct(m: Model, z: number, dir: number) {
  const span = viaductEnd * 2
  m.box(concrete, 0, 3.176, z, span, 0.38, 3.14)
  m.box(0x535f69, 0, 3.386, z, span, 0.052, 3.07)
  for (const side of [-1, 1]) {
    m.box(0xb4b7ac, 0, 2.868, z + side * 1.063, span, 0.342, 0.43)
    m.box(steel, 0, 3.567, z + side * 0.89, span, 0.229, 0.138)
    m.box(aluminium, 0, 3.696, z + side * 0.89, span, 0.034, 0.176)
    m.box(dark, 0, 3.547, z + side * 1.284, span, 0.088, 0.149)
  }
  m.box(steel, 0, 3.56, z, span, 0.144, 0.535)
  for (let i = -40; i <= 40; i++) {
    const x = i * 0.617
    m.box(dark, x, 3.455, z, 0.143, 0.105, 2.819)
    for (const d of [-1, 1]) m.box(aluminium, x, 3.477, z + d * 0.895, 0.185, 0.077, 0.321)
  }
  const outside = z + dir * 1.653
  m.box(concrete, 0, 3.569, outside, span, 0.962, 0.213)
  m.box(steel, 0, 4.075, outside, span, 0.07, 0.247)
  m.box(0x263948, 0, 3.154, outside + 0.12 * dir, span, 0.19, 0.06)
  for (let i = -24; i <= 24; i += 2) {
    m.box(steel, i, 3.647, outside + dir * 0.112, 0.055, 0.849, 0.028)
    m.box(i % 4 ? red : glow(0xffdd86, 1.8), i, 3.856, outside + dir * 0.139, 0.175, 0.084, 0.031)
    m.box(steel, i, 4.431, outside, 0.046, 0.821, 0.054)
  }
  for (const h of [4.363, 4.805]) m.box(aluminium, 0, h, outside, span, 0.047, 0.056)
  for (const x of [-21.6, -16.6, -11.8, dir > 0 ? -3.22 : -6.09, 0, 6.09, 11.8, 16.6, 21.6]) {
    const long = Math.abs(x) > 12
    const base = long ? streetY - 0.43 : 0
    // Splayed pier head, bearing pads and concrete joint lines.
    m.round(concrete, x, (base + 2.39) / 2, z, 1.065, 2.39 - base, 1.27, 0.142)
    m.box(0x737e7d, x, base + 0.283, z, 1.205, 0.586, 1.419)
    for (const d of [-1, 1]) {
      m.box(concrete, x, 2.344, z + d * 0.803, 1.082, 0.49, 1.244, -d * 0.642)
      m.box(dark, x, 2.767, z + d * 0.728, 0.786, 0.248, 0.486)
    }
    m.box(concrete, x, 2.645, z, 1.22, 0.358, 3.046)
    m.box(0x929788, x, 1.873, z, 1.068, 0.031, 1.279)
    if (long) m.box(0x87908c, x, -1.62, z, 1.069, 0.04, 1.282)
  }
}

function platform(m: Model) {
  // Leave the stairwell open through both the wearing course and slab.
  function slab(a: number, b: number, c: number, d: number) {
    m.box(concrete, (a + b) / 2, 3.81, (c + d) / 2, b - a, 0.58, d - c)
    m.box([0x737779, 0, 3], (a + b) / 2, 4.174, (c + d) / 2, b - a, 0.172, d - c)
  }
  slab(-20.55, 20.55, edges[0], 3.49)
  slab(-20.55, -11.68, 3.49, 5.91)
  slab(-3.74, 20.55, 3.49, 5.91)
  slab(-20.55, 20.55, 5.91, edges[1])
  for (const x of [-18, -14, -11.65, -7.7, -3.8, 3.8, 7.7, 11.65, 14, 18]) {
    const base = Math.abs(x) > 12 ? streetY - 0.484 : 0
    m.box(concrete, x, (3.49 + base) / 2, 1.249, 0.661, 3.49 - base, 0.741)
    m.box(0x45555e, x, base + 0.357, 1.249, 0.741, 0.703, 0.84)
    m.box(0x1c3053, x, 1.682, 1.249, 0.67, 0.341, 0.759)
    m.box(red, x, 1.879, 1.249, 0.683, 0.061, 0.77)
    m.box(concrete, x, 3.257, 1.239, 1.27, 0.57, 2.81)
    if (x < -11.65 || x > -3.8) {
      m.box(concrete, x, (3.49 + base) / 2, 5.026, 0.661, 3.49 - base, 0.741)
      m.box(concrete, x, 3.257, 4.985, 1.27, 0.57, 2.81)
    }
  }
  for (const d of [-1, 1]) {
    const edge = m.child(d * 20.476, railY, valley, pi / 2)
    railing(edge, -3.72, 3.72, 0, 0)
    edge.finish()
  }
  for (const z of edges) {
    const dir = z < 0 ? 1 : -1
    m.box(0xb7b4a6, 0, 4.144, z + 0.073 * dir, 41.1, 0.247, 0.146)
    m.box(stripe, 0, 4.27, z + 0.069 * dir, 41.1, 0.026, 0.09)
    for (let i = -51; i <= 50; i++) {
      const x = (i + 0.5) * 0.402
      // Raised truncated domes with contrasting border and expansion gaps.
      m.box(stripe, x, 4.272, z + dir * 0.554, 0.397, 0.027, 0.388)
      for (let k = -1; k <= 1; k++)
        for (let j = -1; j <= 1; j++)
          m.cyl(0xffcf30, x + j * 0.117, 4.292, z + dir * 0.554 + k * 0.114, 0.023, 0.014, 0.019, 6)
    }
    for (const x of carCenters)
      for (const offset of doorOffsets) {
        const cx = x + offset
        m.panel(s.warning, cx, 4.264, z + dir * 0.927, 1.46, 0.164, 1.01, 0, -pi / 2, dir > 0 ? 0 : pi)
        for (const d of [-1, 1]) {
          m.box(0xf1e7bb, cx + d * 0.882, 4.265, z + dir * 1.073, 0.05, 0.009, 0.586)
          for (let j = 0; j < 4; j++)
            m.box(
              0xf2d16f,
              cx + d * (0.997 + j * 0.113),
              4.265,
              z + dir * 0.935,
              0.051,
              0.008,
              0.219,
              0,
              0.456 * dir * d,
            )
        }
      }
  }
}

function screenGates(m: Model) {
  const gates: Model[] = []
  for (const z of edges) {
    const dir = z < 0 ? 1 : -1,
      line = z + dir * 0.207
    const moving = [-1, 1].map((d) => {
      const g = m.child()
      g.userData = { side: d, start: 0 }
      return g
    })
    const panel = (part: Model, cx: number, w: number, zz: number, sliding: boolean) => {
      part.box(glass, cx, 4.895, zz, w, 1.068, 0.03)
      part.box(aluminium, cx, 5.438, zz, w, 0.047, 0.066)
      part.box(steel, cx, 4.355, zz, w, 0.139, 0.072)
      part.box(sliding ? red : 0x143364, cx, 5.101, zz, w, 0.043, 0.037)
      part.box(0xd0d5cb, cx, 5.054, zz, w, 0.014, 0.037)
      for (const d of [-1, 1])
        part.box(sliding ? dark : steel, cx + d * (w / 2 - 0.018), 4.893, zz, 0.038, 1.115, 0.061)
    }
    let left = -20.483
    const fixed = (right: number) => {
      const center = (left + right) / 2
      panel(m, center, right - left, line, false)
      if (right - left > 2) m.box(steel, center, 4.892, line, 0.045, 1.108, 0.066)
    }
    for (const x of carCenters)
      for (const offset of doorOffsets) {
        const cx = x + offset
        fixed(cx - 0.839)
        for (const [i, d] of [-1, 1].entries()) {
          const px = cx + d * 0.839
          m.box(steel, px, 4.864, line, 0.173, 1.194, 0.156)
          m.box(dark, px, 5.406, line, 0.179, 0.174, 0.163)
          m.box(glow(0xffb536, 2.2), px, 5.442, line + 0.088 * dir, 0.106, 0.036, 0.02)
          panel(dir === -1 ? moving[i] : m, cx + d * 0.388, 0.772, line - 0.115 * dir, true)
        }
        left = cx + 0.839
      }
    fixed(20.483)
    if (dir === -1)
      for (const g of moving) {
        g.finish()
        g.traverse((o) => o.layers.set(2))
        gates.push(g)
      }
  }
  return gates
}

function district(m: Model) {
  const street = m.child(0, streetY, 0)
  // Roadway and embankments are lower than the glazed concourse.
  street.round(midnight, 0, -1.064, 1.104, 45.756, 1.024, 26.75, 0.198)
  street.round(steel, 0, -1.316, 1.104, 45.793, 0.097, 26.804, 0.044)
  street.box([0x384352, 0, 2], -4.768, -0.297, 1.1, 36.193, 0.594, 26.72)
  street.box([0x255465, 0, 9], 16.69, -0.489, 1.1, 6.72, 0.152, 26.69)
  street.box([0x495059, 0, 2], 21.45, -0.297, 1.1, 2.863, 0.594, 26.72)
  for (const x of [13.269, 20.129]) {
    street.box(concrete, x, -0.241, 1.1, 0.37, 0.71, 26.76)
    street.box(steel, x, 0.156, 1.1, 0.389, 0.09, 26.77)
    for (let i = -11; i <= 14; i++) street.box(dark, x, 0.597, i, 0.052, 0.913, 0.068)
    for (const y of [0.565, 1.036]) street.box(steel, x, y, 1.107, 0.072, 0.057, 26.636)
  }
  for (let i = 0; i < 35; i++) {
    const x = i - 21.984
    street.box(i % 2 ? 0xd9d6bb : 0x252e37, x, 0.054, 10.138, 0.991, 0.117, 0.197)
    street.box(steel, x, 0.014, 9.963, 0.861, 0.027, 0.142)
    for (let j = -3; j <= 3; j++) street.box(dark, x + j * 0.108, 0.031, 9.963, 0.041, 0.013, 0.131)
    if (i % 3 === 0) street.box(0xd8d1b5, x, 0.009, 12.381, 1.294, 0.017, 0.087)
    street.box(dark, x, -0.264, 14.481, 0.028, 0.486, 0.02)
    if (i % 4 === 0) street.box(i % 8 ? cyan : gold, x, -0.448, 14.489, 0.345, 0.046, 0.021)
  }
  for (const z of [10.456, 14.091]) street.box(0xffbd24, -4.785, 0.011, z, 35.236, 0.018, 0.078)
  for (let i = 0; i < 7; i++) street.box(0xd3d3ce, -8.34, 0.012, 10.756 + i * 0.488, 2.76, 0.016, 0.26)
  for (const x of streetLamps) lamp(street, x, 0, 10.14)
  for (const x of [-9.463, -4.78, 0.11, 7.64]) {
    street.box(steel, x, 3.133, 9.75, 3.82, 0.161, 0.325)
    street.box(glow(0xc4eaff, 4.34), x, 3.034, 9.75, 3.591, 0.065, 0.207)
  }
  street.box(steel, -10.217, 1.281, 9.645, 0.064, 2.563, 0.077)
  street.panel(s.road, -10.217, 2.475, 9.694, 2.671, 0.304, 1.26)
  street.finish()

  // Concourse raft with an opening for the street stair.
  const slab = (a: number, b: number, c: number, d: number) => {
    m.box(concrete, (a + b) / 2, -0.238, (c + d) / 2, b - a, 0.45, d - c)
    m.box([0x7c8288, 0, 10], (a + b) / 2, -0.013, (c + d) / 2, b - a, 0.046, d - c)
  }
  slab(-12.57, 12.57, -4.536, 6.98)
  slab(-12.57, -9.66, 6.98, 9.61)
  slab(-3.967, 12.57, 6.98, 9.61)
  slab(-12.57, 12.57, 9.61, 9.945)
  for (const x of [-11.716, -5.807, 0, 5.807, 11.716]) {
    for (const z of [-2.582, 2.758, 6.344]) {
      m.round(concrete, x, -1.955, z, 1.149, 3.435, 1.283, 0.133)
      m.box(concrete, x, -0.666, z, 1.485, 0.477, 3.214)
      m.box(0x636964, x, -3.448, z, 1.208, 0.456, 1.411)
      for (const d of [-1, 1]) m.box(concrete, x, -1.083, z + d * 0.832, 1.123, 0.447, 1.385, -d * 0.623)
    }
  }
  m.box(midnight, 0, -0.167, 9.951, 25.21, 0.427, 0.13)
  m.box(steel, 0, -0.363, 10.031, 25.227, 0.069, 0.049)
  m.box(0xd31836, 0, -0.009, 10.031, 25.23, 0.053, 0.041)
  for (let i = 0; i < 20; i++) {
    const x = -9.51 + i * 0.284,
      y = -0.183 * i - 0.087
    m.box(concrete, x, y, 8.29, 0.294, 0.217, 2.545)
    m.box(stripe, x + 0.123, y + 0.111, 8.29, 0.04, 0.019, 2.541)
  }
  for (const z of [7, 9.558]) {
    m.rod(0x226161, [-9.62, -0.112, z], [-3.962, -3.743, z], 0.292, true, 0.129)
    for (let i = 0; i <= 10; i++) m.box(steel, -9.584 + i * 0.556, 0.453 - i * 0.359, z, 0.049, 1.013, 0.058)
    m.rod(aluminium, [-9.616, 0.992, z], [-3.979, -2.652, z], 0.047)
  }
  railing(m, -9.64, -3.962, 0, 6.962)
  railing(m, -9.64, -3.962, 0, 9.61)
  const end = m.child(-3.957, 0, 8.297, pi / 2)
  railing(end, -1.309, 1.309, 0, 0)
  end.finish()
  m.box(midnight, -0.035, -1.039, 9.089, 5.993, 0.947, 0.197)
  m.panel(s.fascia, -0.035, -1.039, 9.196, 5.844, 0.823, 1.31)
  for (const x of [-2.317, 2.317]) m.box(steel, x, -0.489, 9.069, 0.046, 0.376, 0.072)
}
function curtain(m: Model, a: number, b: number, z: number) {
  const bays = Math.ceil((b - a) / 1.36),
    w = (b - a) / bays
  for (let i = 0; i <= bays; i++) {
    const x = a + i * w
    m.box(dark, x, 1.497, z, 0.065, 3, 0.107)
    if (i === bays) continue
    m.box([0x15344b, 0, 4], x + w / 2, 1.528, z, w - 0.052, 2.926, 0.022)
    m.box(midnight, x + w / 2, 0.192, z, w, 0.376, 0.089)
    m.box(steel, x + w / 2, 2.283, z, w, 0.045, 0.103)
  }
  m.box(steel, (a + b) / 2, 2.941, z, b - a, 0.152, 0.121)
}
function linkBridge(m: Model) {
  // Enclosed crossover from the rear concourse doors to the market forecourt.
  const b = m.child(10.023, 0, -9.53, pi / 2)
  b.box(concrete, 0, -0.207, 0, 11.281, 0.414, 2.652)
  b.box([0x687681, 0, 10], 0, 0.003, 0, 11.279, 0.021, 2.547)
  for (const d of [-1, 1]) {
    curtain(b, -5.553, 5.55, d * 1.252)
    b.box(steel, 0, 0.096, d * 1.313, 11.183, 0.26, 0.075)
    b.box(blueTrim, 0, 2.832, d * 1.288, 11.259, 0.307, 0.166)
    b.box(ice, 0, 2.661, d * 1.331, 11.179, 0.042, 0.055)
    for (let j = 0; j < 5; j++) {
      const x = -5.539 + j * 2.213
      b.rod(aluminium, [x, 0.252, d * 1.334], [x + 2.212, 2.689, d * 1.334], 0.066, true)
      b.rod(aluminium, [x + 2.212, 0.252, d * 1.334], [x, 2.689, d * 1.334], 0.059, true)
    }
  }
  b.box(metal(0x45687d), 0, 2.986, 0, 11.357, 0.16, 2.79)
  for (let i = -12; i <= 12; i++) b.box(steel, i * 0.466, 3.089, 0, 0.037, 0.061, 2.786)
  for (const x of [-2.85, 2.85]) {
    b.box(concrete, x, -2, 0, 1.053, 3.38, 1.554)
    b.box(ice, x, 2.861, 0, 3.812, 0.074, 0.206)
    for (const side of [-1, 1]) b.box(gold, x, 0.384, side * 1.21, 3.913, 0.024, 0.043)
  }
  b.finish()
  m.box(midnight, 10.02, 2.501, -3.873, 2.413, 0.529, 0.102)
  m.panel(s.bridge, 10.02, 2.501, -3.815, 2.334, 0.466, 1.28)
}
const blueTrim = metal(0x1f5990)
function market(m: Model) {
  const b = m.child(13.03, 0, -16.928)
  const aqua: Paint = [0x64aec8, 0.28],
    ivory: Paint = [0xe6e0cd, 0.193]
  b.box(midnight, 0, -2.686, -0.488, 16.041, 2.953, 8.437)
  b.box(concrete, 0, -0.638, -0.488, 16.059, 1.174, 8.516)
  b.box([0x798387, 0, 10], 0, -0.038, -0.488, 16.079, 0.077, 8.533)
  b.box(ivory, 0, 2.725, -2.228, 15.96, 5.449, 4.547)
  b.box(aqua, 0, 5.197, -2.206, 16.079, 0.713, 4.638)
  for (let i = 0; i < 4; i++) {
    b.box(aqua, 0, 5.53 + 0.211 * i, -0.68, 8.659 - i * 0.669, 0.272, 2.415)
    b.box(0xe0c690, 0, 0.073 + i * 0.135, 1.526 - 0.239 * i, 6.512, 0.137, 1.163)
    b.box(ivory, 0, 0.141 + i * 0.135, 2.099 - 0.239 * i, 6.53, 0.041, 0.061)
  }
  const entry = sign('PASAR SENI', '#102230', 'white', 4)
  b.box(midnight, 0, 2.062, 0.112, 4.441, 3.383, 0.149)
  b.box(glow(0xffbc73, 0.86), 0, 1.594, 0.204, 3.905, 2.103, 0.047)
  for (const d of [-1, 1]) {
    b.box(steel, d * 0.976, 1.581, 0.265, 1.944, 0.065, 0.063)
    b.box(aluminium, d * 0.16, 1.576, 0.319, 0.043, 0.645, 0.056)
    b.box([0x284461, 0, 4], d * 1.327, 1.603, 0.257, 1.221, 2.11, 0.015)
    b.box(dark, d * 2.691, 1.206, 0.643, 0.601, 1.306, 0.083)
    b.panel(d > 0 ? s.milo : s.plus, d * 2.691, 1.641, 0.686, 0.534, 0.207, 1.15)
    for (let j = 0; j < 5; j++) b.box(ivory, d * 2.691, 1.363 - j * 0.123, 0.693, 0.436, 0.024, 0.024)
  }
  b.panel(entry, 0, 3.067, 0.247, 2.91, 0.718, 1.116)
  for (let i = -4; i <= 4; i++) b.box(steel, i * 0.489, 1.638, 0.252, 0.061, 2.113, 0.053)
  for (let i = 0; i < 3; i++) b.box(0x172e36, 0, 3.751 + 0.191 * i, 0.173, 3.621 - i * 0.794, 0.262, 0.083)
  for (const d of [-1, 1]) {
    b.box(aqua, d * 3.245, 2.539, 0.247, 1.69, 5.074, 0.616)
    for (let j = 0; j < 4; j++) b.box(ivory, d * (2.141 + 0.095 * j), 2.372, 0.167 + 0.095 * j, 0.116, 3.897, 0.117)
    b.box(ivory, d * 3.308, 3.181, 0.602, 0.103, 0.962, 0.09)
    b.box(ivory, d * 3.164, 3.181, 0.602, 0.052, 0.962, 0.09)
    b.orb(ivory, d * 3.241, 3.722, 0.609, 0.218, 0.218, 0.061)
    b.orb(aqua, d * 3.241, 3.722, 0.635, 0.135, 0.135, 0.061)
    b.box(0x12323e, d * 5.875, 2.581, 0.085, 2.914, 2.952, 0.109)
    for (let k = -3; k <= 3; k++) b.box(steel, d * 5.875 + k * 0.396, 2.581, 0.158, 0.029, 2.948, 0.029)
    for (let k = -3; k <= 3; k++) b.box(steel, d * 5.875, 2.581 + k * 0.389, 0.158, 2.927, 0.032, 0.031)
    for (let k = 0; k < 27; k++) b.box(ivory, d * (4.058 + k * 0.144), 5.236, 0.146, 0.046, 0.503, 0.104)
    b.box(ivory, d * 5.962, 4.777, 0.133, 3.932, 0.092, 0.304)
    b.box(aqua, d * 5.96, 1.017, 0.17, 3.161, 0.113, 0.233)
    for (let j = -5; j <= 5; j++) b.box(dark, d * 5.96 + 0.217 * j, 0.46, 0.111, 0.147, 0.336, 0.088)
    b.box(glow(0xffdc8a, 3), d * 3.649, 0.246, 0.612, 0.434, 0.181, 0.233)
  }
  b.box(aqua, 0, 4.971, 0.238, 8.179, 1.618, 0.656)
  b.panel(s.market, 0, 5.052, 0.581, 6.102, 1.259, 0.87)
  b.finish()
}

function stairs(base: Model) {
  const m = base.child(-15.41, 0, 0)
  m.scale.x = -1
  const z = 4.691
  m.box(concrete, -4.81, 4.072, z, 2.11, 0.375, 2.416)
  m.box([0x939497, 0, 3], -4.81, 4.217, z, 2.148, 0.086, 2.47)
  for (let i = 0; i < 23; i++) {
    const h = 4.26 - (i + 1) * 0.1848,
      x = -5.98 - i * 0.25
    m.box(0x626876, x, h - 0.134, z, 0.257, 0.256, 2.4)
    m.box(0x9d9b8d, x, h - 0.013, z, 0.263, 0.03, 2.4)
    m.box(stripe, x - 0.106, h + 0.012, z, 0.046, 0.023, 2.39)
    if (i % 4 === 0) m.box(glow(0xffbd62, 1.8), x - 0.138, h - 0.099, z, 0.023, 0.048, 1.904)
  }
  for (const off of [-1.22, 0, 1.22]) {
    const zz = z + off
    if (off !== 0) {
      m.box(0x008987, -8.61, 1.954, zz, 7.286, 0.414, 0.148, 0, 0, 0.637)
      m.box(0x28364b, -8.593, 1.818, zz + 0.028, 7.312, 0.068, 0.175, 0, 0, 0.637)
      m.box(glow(0xffb744, 1.8), -8.62, 2.035, zz + 0.055, 7.272, 0.037, 0.148, 0, 0, 0.637)
    }
    for (let j = 0; j <= 6; j++) {
      m.box(blueTrim, -5.883 - j * 0.938, 4.691 - j * 0.694, zz, 0.057, 1.07, 0.062)
      if (j !== 6 && off !== 0) m.box(glass, -6.351 - j * 0.938, 4.305 - j * 0.694, zz, 1.137, 0.763, 0.03, 0, 0, 0.637)
    }
    for (const h of [4.51, 5.215]) m.rod(aluminium, [-11.61, h - 4.235, zz], [-5.88, h, zz], 0.042)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 32; j++) {
      const y = 4.23 - j * 0.1286
      m.box(blueTrim, -5.901 - j * 0.175, y + 0.435, z + side * 1.22, 0.026, 0.929, 0.025)
    }
  }
  railing(m, -5.875, -3.782, 4.258, 5.907)
  const end = m.child(-3.78, 4.26, 4.665, pi / 2)
  railing(end, -1.23, 1.23, 0, 0)
  end.finish()
  for (const z of [3.466, 5.93]) {
    m.box(0x087a85, -8.601, 4.33, z, 5.724, 0.137, 0.137)
    m.box(0x0a5e64, -8.601, 4.645, z, 5.724, 0.521, 0.05)
    for (let j = 0; j < 9; j++) m.box(blueTrim, -11.43 + j * 0.705, 4.827, z, 0.043, 1.103, 0.064)
    m.box(aluminium, -8.601, 5.379, z, 5.724, 0.055, 0.072)
    m.box(blueTrim, -8.601, 4.912, z, 5.724, 0.042, 0.064)
  }
  m.box(midnight, -4.803, 4.839, 5.966, 1.995, 0.55, 0.076)
  m.finish()
  base.panel(s.exit, -10.607, 4.839, 6.01, 1.887, 0.438, 1.34)
}
function canopy(m: Model, led: T.Texture) {
  const length = roofEnd - roofStart,
    center = (roofStart + roofEnd) * 0.5
  const white = metal(0xe4e5db),
    blue = metal(0x233e66)
  const frames = Array.from({ length: 9 }, (_, i) => roofStart + (length * i) / 8)
  const eave = roofHeight(halfSpan)
  for (const x of frames) {
    for (const z of [valley - 7.064, valley, valley + 7.064]) {
      const centerPost = z === valley,
        y = centerPost ? 4.26 : 3.77
      const w = centerPost ? 0.425 : 0.203
      m.box(centerPost ? 0xd1d2ce : white, x, (y + eave) / 2, z, w, eave - y, w + 0.036)
      m.box(blue, x, y + 0.261, z, w + 0.065, 0.522, w + 0.107)
      m.box(aluminium, x, y + 0.539, z, w + 0.067, 0.063, w + 0.111)
      for (const d of [-1, 1]) {
        if ((x === roofStart && d < 0) || (x === roofEnd && d > 0)) continue
        m.rod(white, [x, 7.095, z], [x + d * 1.015, 8.077, z], 0.116, true)
      }
      if (centerPost) {
        for (const side of [-1, 1]) {
          m.box(blue, x, 6.46, z + side * 0.259, 0.44, 0.617, 0.06)
          m.panel(side < 0 ? one : two, x, 6.46, z + side * 0.294, 0.42, 0.577, 1.18, side > 0 ? 0 : pi)
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    const axis = valley + side * halfSpan
    // Parallel circular barrel vaults with a dark soffit, zinc skin and
    // regularly spaced standing seams running over the circular section.
    const n = 28
    for (let i = 0; i < n; i++) {
      const a = -halfSpan + (2 * halfSpan * i) / n,
        b = a + (2 * halfSpan) / n
      const ya = roofHeight(a),
        yb = roofHeight(b)
      const y = (ya + yb) * 0.5,
        z = axis + (a + b) * 0.5
      const arc = Math.hypot(b - a, yb - ya),
        angle = -Math.atan2(yb - ya, b - a)
      m.box([0x416a80, 0, 7], center, y, z, length, 0.09, arc + 0.014, angle)
      m.box(blue, center, y - 0.064, z, length, 0.052, arc + 0.011, angle)
      if (i % 4 === 1) m.box(steel, center, y - 0.154, z, length, 0.129, 0.086, angle)
      for (let j = 0; j <= 40; j++) {
        const x = roofStart + (length * j) / 40
        m.box(j % 5 ? steel : white, x, y + 0.063, z, j % 5 ? 0.029 : 0.082, 0.064, arc + 0.057, angle)
      }
      for (const x of frames) {
        m.box(white, x, y - 0.186, z, 0.172, 0.236, arc + 0.044, angle)
        m.box(white, x, y - 0.65, z, 0.137, 0.116, arc + 0.04, angle)
        if (i % 2 === 0) {
          const c = b + (2 * halfSpan) / n
          m.rod(white, [x, ya - 0.64, axis + a], [x, yb - 0.265, axis + b], 0.048, true)
          m.rod(white, [x, yb - 0.265, axis + b], [x, roofHeight(c) - 0.64, axis + c], 0.048, true)
        }
      }
    }
    const outer = axis + side * halfSpan
    m.box(blue, center, eave - 0.139, outer, length + 0.18, 0.356, 0.163)
    m.box(white, center, eave + 0.038, outer, length + 0.23, 0.053, 0.18)
    m.box(white, center, eave - 0.715, outer, length + 0.05, 0.146, 0.134)
    m.box(white, center, eave - 0.59, outer - 0.79 * side, length + 0.03, 0.197, 0.194)
    for (let i = 0; i < 40; i++) {
      const x = roofStart + (length * i) / 40
      m.line(
        white,
        [
          [x, eave - 0.68, outer],
          [x + 0.43, eave - 0.272, outer],
          [x + 0.86, eave - 0.68, outer],
        ],
        0.055,
        true,
      )
    }
    for (const offset of [-1.374, 1.24]) {
      const z = axis + offset
      // Continuous folded fluorescent trough with ballast gaps, twin tubes,
      // suspended conduit, louvres and round loudspeaker grilles.
      m.box(white, center, 7.982, z, length, 0.147, 0.538)
      m.box(steel, center, 7.897, z, length, 0.027, 0.431)
      m.rod(white, [roofStart, 8.122, z - 0.263], [roofEnd, 8.122, z - 0.263], 0.041)
      for (const x of frames) {
        m.box(white, x, 8.619, z, 0.058, 1.193, 0.103)
        m.cyl(white, x, 7.861, z, 0.167, 0.074, 0.167, 20)
        for (let j = -3; j <= 3; j++) m.box(dark, x, 7.822, z + j * 0.03, 0.193, 0.013, 0.012)
      }
      for (const d of [-1, 1]) {
        m.box(white, center, 7.888, z + d * 0.258, length, 0.082, 0.043)
        for (let i = 0; i < 16; i++) {
          const x = roofStart + ((i + 0.5) * length) / 16
          m.box(
            i === 7 && side < 0 ? [0xdfffff, 4.3, 6] : glow(0xe8f8ff, 4.3),
            x,
            7.866,
            z + d * 0.103,
            1.791,
            0.061,
            0.064,
          )
          for (const k of [-1, 1]) m.box(aluminium, x + k * 0.918, 7.854, z + d * 0.103, 0.057, 0.098, 0.116)
        }
      }
    }
  }
  for (const x of floodlights) {
    m.box(steel, x, 7.793, 10.693, 0.712, 0.193, 0.466)
    m.box(ice, x, 7.681, 10.73, 0.658, 0.045, 0.379)
  }
  m.cyl(steel, 16.74, 6.263, 3.212, 0.048, 4.004)
  m.rod(steel, [16.74, 8.282, 3.212], [16.74, 8.282, 2.72], 0.05)
  m.box(dark, 16.74, 8.264, 2.723, 0.546, 0.138, 0.523)
  m.box(gold, 16.74, 8.178, 2.723, 0.449, 0.058, 0.492)
  m.box(white, center, 8.025, valley, length, 0.245, 0.334)
  function hang(tex: T.Texture, x: number, y: number, z: number, w: number, h: number, angle = 0, from = 7.92) {
    const signboard = m.child(x, y, z, angle)
    for (const d of [-1, 1]) signboard.box(steel, w * 0.409 * d, (from - y) * 0.5, 0, 0.037, from - y, 0.048)
    signboard.box(midnight, 0, 0, 0, w + 0.104, h + 0.089, 0.142)
    for (const d of [-1, 1]) signboard.panel(tex, 0, 0, d * 0.076, w, h, tex === led ? 2.08 : 1.26, d > 0 ? 0 : pi)
    signboard.finish()
  }
  for (const x of [-11.5, 4.33]) {
    hang(s.station, x, 7.231, 2.48, 4.5, 0.78)
    hang(s.route, x, 6.511, 2.48, 4.5, 0.55)
    hang(s.directions, x, 7.21, 5.1, 3.8, 0.58)
  }
  hang(s.station, 10.172, 7.445, 6.1, 3.857, 0.642)
  hang(s.route, 10.172, 6.815, 6.1, 3.857, 0.465)
  for (const x of [-14.61, -2.35, 12.94]) hang(s.keluar, x, 6.961, 1.184, 1.765, 0.617, -pi / 2)
  for (const x of [-8.4, 3.6]) hang(led, x, 7.08, 0.455, 2.764, 0.582, -pi / 2)
  for (const side of [-1, 1]) {
    const z = valley + side * (2 * halfSpan + 0.136)
    hang(s.fascia, -8.71, 6.753, z, 10.14, 1.429, 0, eave - 0.336)
    hang(led, 3.331, 6.831, z, 5.1, 1.077, 0, eave - 0.336)
    if (side < 0) hang(s.station, 10.75, 6.952, z, 4.661, 0.804, 0, eave - 0.336)
    m.box(ice, -8.71, 5.984, z, 9.94, 0.033, 0.086)
  }
}
const one = sign('1', '#113662', 'white', 0.73),
  two = sign('2', '#113662', 'white', 0.73)

function bench(m: Model, x: number, z: number) {
  const stainless = metal(0xc1c9ca)
  for (const dx of [-0.924, 0.924]) {
    m.box(steel, x + dx, 4.458, z, 0.114, 0.414, 0.413)
    m.box(dark, x + dx, 4.305, z, 0.193, 0.083, 0.487)
  }
  m.box(steel, x, 4.655, z, 2.71, 0.123, 0.183)
  for (let i = 0; i < 4; i++) {
    const px = x - 0.987 + i * 0.658
    for (let j = 0; j < 7; j++)
      m.box(stainless, px, 4.739 + 0.0026 * (j - 3) ** 2, z - 0.223 + j * 0.079, 0.633, 0.047, 0.069)
    for (let j = 0; j < 7; j++)
      m.box(stainless, px, 4.829 + j * 0.072, z - 0.247 - 0.013 * j, 0.633, 0.062, 0.043, -0.156)
    for (const d of [-1, 1]) m.rod(steel, [px + d * 0.279, 4.661, z - 0.215], [px + d * 0.279, 5.291, z - 0.359], 0.028)
    if (i < 3)
      m.line(
        stainless,
        [
          [px + 0.33, 4.768, z + 0.157],
          [px + 0.33, 4.941, z + 0.157],
          [px + 0.33, 4.941, z - 0.273],
        ],
        0.025,
      )
  }
}

function vending(m: Model, x: number, z: number, milo: boolean) {
  const color = metal(milo ? 0x00764b : 0xdd3529),
    y = 4.26
  m.round(color, x, y + 1.09, z, 1.19, 2.194, 0.8, 0.073)
  m.box(midnight, x, y + 1.263, z + 0.407, 1.061, 0.965, 0.032)
  m.panel(milo ? s.milo : s.plus, x, y + 1.931, z + 0.419, 1.068, 0.393, 1.6)
  m.panel(milo ? s.milo : s.plus, x + 0.598, y + 1.142, z, 0.705, 0.296, 1.4, pi / 2)
  for (let j = 0; j < 3; j++) {
    m.box(ice, x, y + 0.867 + j * 0.292, z + 0.436, 0.893, 0.04, 0.047)
    for (let i = 0; i < 7; i++) {
      const px = x - 0.408 + i * 0.136
      m.cyl(
        glow(pick([0x2be481, 0xf56843, 0xf6c43b, 0x45bdfe, 0xe2f5ff]), 0.921),
        px,
        y + 1.016 + j * 0.292,
        z + 0.443,
        0.048,
        0.195,
      )
      m.cyl(0xffffff, px, y + 1.12 + j * 0.292, z + 0.443, 0.041, 0.02)
    }
  }
  m.box(midnight, x - 0.132, y + 0.384, z + 0.403, 0.689, 0.255, 0.071)
  m.box(dark, x + 0.386, y + 0.553, z + 0.42, 0.217, 0.343, 0.061)
  m.panel(s.touch, x + 0.387, y + 0.595, z + 0.462, 0.167, 0.121, 1.34)
  m.box(glow(0x16ff79, 2), x + 0.382, y + 0.469, z + 0.46, 0.117, 0.032, 0.022)
}
function concourse(m: Model) {
  m.box(midnight, -1.501, 1.48, -4.181, 19.42, 2.96, 0.356)
  m.box(0x9b9d9c, -1.501, 1.394, -3.904, 19.42, 2.708, 0.211)
  for (let x = -10; x < 9; x++) {
    m.box(steel, x, 1.448, -3.686, 0.048, 2.865, 0.112)
    m.box(x % 3 === 0 ? gold : cyan, x, 2.726, -3.658, 0.83, 0.065, 0.169)
  }
  for (let x = -9; x <= 7; x += 2) {
    m.panel(tiles, x, 0.357, -3.61, 2, 0.25, 0.79)
    m.panel(tiles, x, 2.487, -3.61, 2, 0.25, 0.79)
  }
  for (let i = -3; i <= 2; i++) {
    const x = i * 3.03
    m.box(midnight, x, 1.46, -3.61, 1.278, 1.794, 0.117)
    m.panel(s.map, x, 1.456, -3.542, 1.145, 1.661, 0.84)
    m.box(dark, x, 3.412, 2.744, 2.542, 0.146, 0.294)
    m.box(i === -2 ? gold : ice, x, 3.331, 2.744, 2.429, 0.062, 0.212)
  }

  for (const [x, tex] of [
    [0, s.directions],
    [-6.396, s.station],
    [5.478, s.exit],
  ] as const) {
    m.box(midnight, x, 2.751, 2.486, 3.68, 0.675, 0.169)
    m.panel(tex, x, 2.751, 2.587, 3.494, 0.532, 1.29)
    for (const d of [-1, 1]) m.box(steel, x + 1.33 * d, 3.205, 2.491, 0.046, 0.533, 0.05)
  }
  const green = glow(0x31ff9b, 4)
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.255
    m.round(aluminium, x, 0.554, 2.51, 0.457, 1.116, 1.812, 0.091)
    m.round(metal(0x064fba), x, 0.652, 3.373, 0.43, 0.935, 0.214, 0.069)
    m.round(metal(0x07377c), x, 1.099, 2.505, 0.495, 0.196, 1.834, 0.079)
    m.box(0x0b1627, x, 1.16, 3.113, 0.393, 0.138, 0.419, 0.332)
    m.panel(s.touch, x, 1.245, 3.146, 0.331, 0.248, 1.275, 0, -1.237)
    m.panel(s.touch, x, 0.627, 3.488, 0.325, 0.206, 1.22)
    m.box(midnight, x, 0.936, 3.486, 0.339, 0.209, 0.048)
    for (const d of [-1, 1])
      m.box(
        i === 2 ? glow(0xff1722, 3) : green,
        x + d * (i === 2 ? 0 : 0.042),
        0.934,
        3.515,
        0.044,
        0.129,
        0.023,
        0,
        0,
        -0.783 * d,
      )
    m.box(ice, x, 0.18, 3.47, 0.281, 0.036, 0.023)
    if (i < 2)
      for (const dir of [-1, 1]) {
        m.box(glass, x + 0.622 + dir * 0.196, 0.724, 2.223, 0.368, 0.681, 0.059)
        m.box(0xfa3734, x + 0.622 + dir * 0.196, 0.893, 2.223, 0.368, 0.113, 0.067)
      }
  }
  for (const dir of [-1, 1]) {
    for (const x of [4.585, 5.664]) {
      const xx = x * dir
      m.box(0x26587a, xx, 1.038, 2.272, 1.026, 2.079, 0.891)
      m.box(0x102539, xx, 1.315, 2.732, 0.909, 1.132, 0.143)
      m.panel(s.map, xx, 1.501, 2.822, 0.591, 0.62, 1.42)
      m.panel(s.touch, xx, 1.005, 2.819, 0.341, 0.161, 1.38)
      m.box(gold, xx, 1.991, 2.71, 0.947, 0.063, 0.081)
      m.box(midnight, xx, 0.613, 2.74, 0.566, 0.212, 0.066)
    }
  }
  for (let j = 0; j < 6; j++)
    for (let k = -1; k <= 1; k++) m.box(0xfdb622, 0.65 + k * 0.131, 0.038, 3.832 + j * 0.457, 0.071, 0.029, 0.417)
  for (const x of [-2.76, -1.48, 2.628, 3.946]) {
    m.cyl(steel, x, 0.531, 5.872, 0.066, 1.017)
    m.cyl(dark, x, 0.093, 5.872, 0.124, 0.131)
    m.cyl(gold, x, 0.885, 5.872, 0.071, 0.116)
    m.cyl(dark, x, 1.031, 5.872, 0.077, 0.079)
  }
}
function kiosk(m: Model) {
  const x = 8.707,
    z = 3.789
  const cream = 0xffc667
  m.box(0x752e23, x, 1.292, z - 0.881, 3.966, 2.571, 0.166)
  m.box(0xb32717, x, 0.528, z, 3.954, 1.029, 1.872)
  for (let i = -9; i <= 9; i++) m.box(0xe26723, x + 0.204 * i, 0.546, z + 0.956, 0.044, 0.889, 0.054)
  m.box(aluminium, x, 1.039, z, 4.213, 0.108, 2.109)
  m.box(gold, x, 0.96, z + 1.049, 3.894, 0.041, 0.037)
  m.panel(s.burger, x, 0.552, z + 0.992, 2.569, 0.498, 0.931)
  for (const d of [-1, 1]) {
    for (const b of [-1, 1]) m.box(steel, x + 1.954 * d, 1.723, z + b * 0.886, 0.082, 1.459, 0.082)
    if (d === 1) m.panel(s.menu, x + d * 1.396, 1.743, z - 0.779, 0.838, 1.119, 1.311)
    else m.panel(s.milo, x + d * 1.296, 1.889, z - 0.779, 1.117, 0.466, 1.38)
    m.box(glow(0xffac39, 4), x + 1.203 * d, 2.389, z + 0.665, 1.318, 0.089, 0.173)
  }
  m.box(0x4b2221, x, 2.635, z, 4.351, 0.224, 2.261)
  for (let i = -9; i <= 9; i++) {
    m.box(i % 2 === 0 ? red : cream, x + i * 0.229, 2.48, z + 1.097, 0.231, 0.066, 1.143, 0.394)
    m.box(i % 2 === 0 ? red : cream, x + i * 0.229, 2.147, z + 1.615, 0.231, 0.233, 0.051)
    m.orb(i % 2 === 0 ? red : cream, x + i * 0.229, 2.049, z + 1.615, 0.114, 0.062, 0.032)
    if (i % 2 === 0) m.orb(gold, x + i * 0.229, 2.016, z + 1.557, 0.056, 0.084, 0.056)
  }
  m.box(red, x, 2.944, z + 0.857, 4.318, 0.832, 0.194)
  m.panel(s.burger, x, 2.944, z + 0.961, 4.238, 0.771, 1.667)
  m.box(steel, x + 0.742, 1.207, z + 0.431, 1.038, 0.231, 0.717)
  m.box(midnight, x + 0.742, 1.341, z + 0.416, 0.992, 0.051, 0.636)
  for (let i = -2; i <= 2; i++) {
    m.cyl(i % 2 ? 0xf4bf52 : red, x - 1.457 + i * 0.154, 1.226, z + 0.711, 0.065, 0.25)
    m.cyl(cream, x - 1.457 + i * 0.154, 1.381, z + 0.711, 0.046, 0.097, 0.016)
    m.cyl(0x813a16, x + 0.77 + i * 0.176, 1.39, z + 0.512, 0.08, 0.023)
  }
  m.box(glass, x + 0.746, 1.628, z + 0.813, 1.152, 0.842, 0.049)
  for (const d of [-1, 1]) m.box(steel, x + 0.746 + d * 0.558, 1.621, z + 0.821, 0.046, 0.848, 0.05)
  m.panel(s.menu, x - 1.959, 1.536, z + 0.957, 0.689, 0.923, 1.025)
  for (const [xx, zz] of [
    [5.717, 5.271],
    [11.355, 2.876],
  ]) {
    m.cyl(steel, xx, 0.412, zz, 0.066, 0.767)
    m.cyl(0xd43821, xx, 0.812, zz, 0.581, 0.082)
    for (const d of [-1, 1]) {
      const u = xx + 0.659 * d,
        v = zz + 0.518
      m.cyl(red, u, 0.426, v, 0.268, 0.086)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.box(red, u + 0.136 * a, 0.219, v + 0.136 * b, 0.065, 0.413, 0.066, 0.1 * b, 0, -0.117 * a)
    }
    m.cyl(cream, xx, 0.953, zz, 0.069, 0.191, 0.092)
    m.cyl(red, xx, 1.122, zz, 0.011, 0.148)
  }
}
export function station(scene: T.Scene) {
  const m = new Model()
  const board = s.arrivalBoard()
  scene.add(m)
  district(m)
  market(m)
  linkBridge(m)
  tracks.forEach((z, i) => viaduct(m, z, i === 0 ? -1 : 1))
  platform(m)
  const gates = screenGates(m)
  curtain(m, -12.5, -9.65, 9.89)
  curtain(m, -3.96, 12.5, 9.89)
  for (const d of [-1, 1]) {
    const side = m.child(d * 12.5, 0, 2.68, pi / 2)
    curtain(side, -7.21, 7.21, 0)
    side.finish()
  }
  stairs(m)
  canopy(m, board.led)
  concourse(m)
  const street = m.child(0, streetY, 3.65)
  kiosk(street)
  street.finish()
  bench(m, -0.416, 1.872)
  bench(m, -14.214, 1.886)
  for (const x of [-17.179, 15.179]) bench(m, x, 2.026)
  for (const x of [1.3, 10.35, 17.2]) bench(m, x, 4.146)
  vending(m, -10.916, 1.61, true)
  vending(m, -9.644, 1.61, false)
  m.box(steel, -8.27, 5.529, 1.764, 1.056, 1.856, 0.11)
  m.panel(s.map, -8.27, 5.529, 1.834, 0.998, 1.715, 1.133)
  for (const x of [-11.8, 3.31]) {
    m.cyl(dark, x, 0.48, 3.146, 0.29, 0.93)
    m.cyl(steel, x, 0.805, 3.146, 0.311, 0.134)
    m.cyl(0x08101c, x, 0.955, 3.146, 0.216, 0.024)
  }
  streetLife(m)
  const commuters = life(m)
  const sway = decorations(m)
  m.finish()
  m.traverse((mesh) => {
    if (mesh instanceof T.Mesh && mesh.material.uniforms.image.value === board.led) mesh.layers.set(2)
  })
  shared.footprints.value = footprints(m)
  // Freeze world matrices on static architectural batches for 60fps CPU overhead reduction.
  m.updateMatrixWorld(true)
  const hasDynamicAncestor = (obj: T.Object3D) => {
    let cur: T.Object3D | null = obj
    while (cur) {
      if (
        cur.userData.dynamic ||
        cur.userData.walker ||
        cur.userData.idle !== undefined ||
        cur.userData.side !== undefined
      )
        return true
      cur = cur.parent
    }
    return false
  }
  m.traverse((obj) => {
    if (obj !== m && !hasDynamicAncestor(obj)) {
      obj.updateMatrix()
      obj.matrixAutoUpdate = false
    }
  })
  return { board: board.change, gates, sway, commuters }
}
