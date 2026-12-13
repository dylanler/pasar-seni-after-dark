import { shared } from './light'
import { streetY } from './layout'
import { Model, glow, metal, aluminium, steel, pi, random, pick, type Paint, type V, sign } from './kit'

// The bridge is clear for nine strides. Move the root by distance travelled,
// then solve the two leg angles from the planted/swinging ankle position.
function bridgeWalker(m: Model, coat: number, pants: number, skin: number) {
  const parts = [-1, 1].map((d) => {
    const thigh = m.child(0.097 * d, 0.877, 0)
    thigh.rod(pants, [0, 0, 0], [0, -0.406, 0], 0.092)
    thigh.orb(pants, 0, -0.406, 0, 0.091)
    const shin = thigh.child(0, -0.406, 0)
    shin.rod(pants, [0, 0, 0], [0, -0.406, 0], 0.073)
    const foot = shin.child(0, -0.406, 0)
    foot.round(0xeee8df, 0, -0.077, 0.039, 0.161, 0.057, 0.295, 0.026)
    foot.round(0x253345, 0, -0.025, 0.03, 0.158, 0.104, 0.271, 0.048)
    const arm = m.child(0.189 * d, 1.328, 0)
    arm.rod(coat, [0, 0, 0], [d * 0.071, -0.286, -0.044], 0.076)
    arm.orb(coat, d * 0.071, -0.286, -0.044, 0.077)
    arm.rod(coat, [d * 0.071, -0.286, -0.044], [d * 0.084, -0.529, 0.059], 0.059)
    arm.orb(skin, d * 0.084, -0.549, 0.067, 0.048, 0.072, 0.051)
    for (const part of [thigh, shin, foot, arm]) part.finish()
    return { thigh, shin, foot, arm }
  })
  m.traverse((o) => (o.userData.walker = true))
  return (t: number) => {
    const stride = 1.02
    const segment = (t + 3.1) % 20
    const phase = segment % 10
    const direction = segment < 10 ? 1 : -1
    const travel = smooth(phase / 8.55) * 9
    const weight = smooth(phase / 0.76) * smooth((8.55 - phase) / 0.76)
    m.position.z = -9.66 + direction * (travel - 4.5) * stride
    m.rotation.y = (direction < 0 ? pi : 0) + pi * smooth((phase - 8.55) / 1.45)
    const bob = 0.024 * Math.cos(travel * 4 * pi) * weight
    m.position.y = 0.014 - bob
    shared.walker.value = m.position.z
    parts.forEach(({ thigh, shin, foot, arm }, i) => {
      const f = (travel + i * 0.5) % 1
      const swing = Math.max(0, (f - 0.55) / 0.45)
      const dz = (0.275 - f + smooth(swing)) * stride * weight
      const dy = 0.763 - bob - 0.102 * Math.sin(pi * swing) * weight
      const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.812))
      thigh.rotation.x = -Math.atan2(dz, dy) - bend
      shin.rotation.x = bend * 2
      foot.rotation.x = -thigh.rotation.x - shin.rotation.x + 0.23 * Math.sin(2 * pi * swing) * weight
      arm.rotation.x = dz * 1.18
    })
  }
}
function smooth(u: number) {
  const t = Math.min(1, Math.max(0, u))
  return t * t * (3 - 2 * t)
}

function commuter(base: Model, x: number, y: number, z: number, a: number, coat: number, style = 'waiting') {
  const m = base.child(x, y, z, a)
  const skin = pick([0xc68057, 0xa76241, 0xf8ae7a, 0xd69369]),
    hair = 0x1b1720
  const pants = pick([0x243348, 0x242129, 0x364251])
  const seat = style === 'seat',
    umbrella = style === 'rain',
    vendor = style === 'cook',
    phone = style === 'phone' || seat
  const v = seat ? -0.353 : 0
  const tudung = coat === 0xcb4549 || coat === 0xefbf97 || coat === 0x195496
  const scarf = coat === 0xcb4549 ? 0xd68976 : 0x32837d
  // Tailored jacket with a broad shoulder yoke, hem piping and fasteners.
  m.round(coat, 0, 1.105 + v, 0, 0.424, 0.592, 0.323, 0.129)
  m.orb(coat, 0, 1.328 + v, 0, 0.235, 0.128, 0.166)
  m.round(coat, 0, 0.864 + v, 0, 0.431, 0.121, 0.321, 0.059)
  m.box(pants, 0, 1.104 + v, 0.163, 0.009, 0.397, 0.008)
  for (let j = 0; j < 4; j++) m.orb(0xe1cca2, 0.014, 0.97 + v + 0.092 * j, 0.164, 0.008)
  m.cyl(skin, 0, 1.435 + v, 0, 0.075, 0.165)
  const head = m.child(0, 1.462 + v, 0)
  head.rotation.x = phone ? 0.34 : 0.023
  head.userData.idle = x + z
  head.orb(skin, 0, 0.129, 0.025, 0.136, 0.174, 0.143)
  const crown = tudung ? scarf : hair
  head.orb(crown, 0, 0.214, -0.005, 0.153, 0.119, 0.164)
  head.orb(crown, 0, 0.138, -0.064, 0.144, 0.144, 0.098)
  for (const d of [-1, 1]) {
    head.orb(hair, d * 0.054, 0.141, 0.154, 0.012, 0.017, 0.009)
    head.orb(0xf9deb3, d * 0.057, 0.147, 0.162, 0.0038)
    head.orb(hair, d * 0.061, 0.171, 0.151, 0.026, 0.006, 0.008, 0, 0, d * 0.121)
    head.orb(skin, d * 0.132, 0.123, 0.012, 0.023, 0.039, 0.021)
    head.orb(crown, d * 0.121, 0.164, -0.019, 0.031, 0.08, 0.099)
  }
  head.orb(skin, 0, 0.104, 0.164, 0.015, 0.023, 0.019)
  head.orb(0x74362f, 0, 0.062, 0.158, 0.027, 0.006, 0.005)
  if (tudung) {
    head.orb(scarf, 0, 0.115, -0.081, 0.171, 0.214, 0.158)
    for (const d of [-1, 1]) head.orb(scarf, d * 0.125, 0.113, 0.048, 0.049, 0.165, 0.102, 0, 0, -0.145 * d)
    head.orb(scarf, 0, -0.034, 0.054, 0.172, 0.072, 0.159, 0.24)
    m.orb(scarf, -0.059, 1.354 + v, 0.124, 0.109, 0.218, 0.071, 0.18, 0, -0.49)
  } else if (coat === 0xe9d8b4 || coat === 0x8e3f63) {
    head.orb(hair, 0, 0.043, -0.092, 0.166, 0.22, 0.104)
    head.orb(hair, 0, 0.224, -0.116, 0.109, 0.126, 0.116)
  } else if (!vendor) {
    for (let j = 0; j < 5; j++) head.orb(hair, -0.087 + j * 0.038, 0.255, 0.087, 0.063, 0.064, 0.087, 0.17, 0, -0.56)
  }
  head.finish()
  if (vendor) {
    m.cyl(0xea2e11, 0, 1.771, 0, 0.164, 0.132, 0.144)
    m.orb(0xfd4525, 0, 1.718, 0.158, 0.14, 0.021, 0.124)
    m.round(0x522c28, 0, 0.994, 0.134, 0.341, 0.648, 0.095, 0.035)
  } else {
    const bag = pick([0x6f4431, 0x172435, 0xf3ba34])
    m.round(bag, 0, 1.127 + v, -0.231, 0.354, 0.475, 0.188, 0.073)
    m.round(0x31374a, 0, 1.027 + v, -0.324, 0.302, 0.171, 0.041, 0.02)
    for (const d of [-1, 1])
      m.line(
        bag,
        [
          [0.151 * d, 1.259 + v, -0.242],
          [0.142 * d, 1.434 + v, -0.048],
          [0.139 * d, 1.397 + v, 0.109],
          [0.154 * d, 1.16 + v, 0.139],
          [0.189 * d, 1.046 + v, -0.174],
        ],
        0.028,
      )
    m.box(0xe7b577, 0, 1.104 + v, -0.349, 0.249, 0.01, 0.009)
    m.box(0xb9c5c6, 0.066, 1.084 + v, -0.357, 0.018, 0.043, 0.01)
  }
  if (style === 'bridge') {
    m.finish()
    return bridgeWalker(m, coat, pants, skin)
  }
  for (const d of [-1, 1]) {
    const kx = 0.109 * d
    const step = seat ? 0.389 : style === 'walk' || umbrella ? 0.213 * d : 0.054 * d
    const knee: V = [kx, seat ? 0.51 : 0.462, seat ? 0.417 : step * 0.54]
    const ankle: V = [kx * 1.19, 0.116, step]
    m.rod(pants, [kx, 0.885 + v, 0], knee, 0.095)
    m.orb(pants, ...knee, 0.093)
    m.rod(pants, knee, ankle, 0.077)
    m.round(0xefe1c6, ankle[0], 0.073, step + 0.035, 0.183, 0.119, 0.294, 0.047)
    m.round(0x303344, ankle[0], 0.119, step + 0.033, 0.177, 0.124, 0.269, 0.044)
    const hand: V =
      umbrella && d === 1
        ? [0.237, 1.207, 0.186]
        : phone || vendor
          ? [0.093 * d, 1.172 + v, 0.378]
          : [0.274 * d, 0.828, -step * 0.82]
    const elbow: V = [0.266 * d, 1.049 + v, phone || vendor ? 0.096 : 0]
    m.rod(coat, [d * 0.184, 1.335 + v, 0], elbow, 0.079)
    m.orb(coat, ...elbow, 0.078)
    m.rod(vendor ? skin : coat, elbow, hand, 0.061)
    m.orb(skin, ...hand, 0.054, 0.066, 0.053)
    m.orb(skin, hand[0] - 0.041 * d, hand[1] + 0.018, hand[2] - 0.012, 0.026, 0.042, 0.023)
    if (phone && d === 1) m.box(glow(0xa8e2ff, 0.68), 0, 1.237 + v, 0.376, 0.103, 0.17, 0.028, 0.409)
  }
  if (umbrella) {
    const fabric = x < 0 ? 0xffb516 : 0xee2353
    m.cyl(aluminium, 0.237, 1.634, 0.186, 0.012, 1.046)
    m.cyl(steel, 0.092, 2.17, 0, 0.026, 0.135)
    for (let i = 0; i < 10; i++) {
      const p = (d: number, r: number, h: number): V => [
        0.092 + Math.cos((d * pi) / 5) * r,
        h,
        Math.sin((d * pi) / 5) * r,
      ]
      const color = i % 2 ? fabric : x < 0 ? 0xf08e17 : 0xd0274a
      const a = p(i, 0.389, 2.067),
        b = p(i + 1, 0.389, 2.067)
      m.face(color, [[0.092, 2.157, 0], a, b])
      m.face(color, [a, b, p(i + 1, 0.732, 1.893), p(i + 0.5, 0.723, 1.927), p(i, 0.732, 1.893)])
      m.rod(0x1d2832, p(i, 0.739, 1.89), a, 0.008)
    }
  }
  m.finish()
}
function palm(m: Model, x: number, z: number, h: number, r: number) {
  const p: V = [x + 0.24, h, z - 0.36]
  m.rod(0x543e2f, [x, 0.197, z], p, 0.112)
  for (let j = 0; j < 15; j++) {
    const t = j / 15
    m.cyl(0x342820, x + 0.24 * t, h * t, z - 0.36 * t, 0.127, 0.036, 0.12, 8)
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.3999,
      s = Math.sin(a),
      c = Math.cos(a)
    const len = r * (0.76 + random() * 0.38)
    const drop = i < 7 ? 1.32 : 2.09
    const along = (t: number, offset = 0, dy = 0): V => [
      p[0] + c * t * len - s * offset,
      p[1] + len * (1.46 * t - drop * t * t) + dy,
      p[2] + s * t * len + c * offset,
    ]
    const color = pick([0x146042, 0x27693c, 0x3b8e4f, 0x2c7541])
    const leaf: Paint = [color, 0, 5]
    m.line(leaf, [p, along(0.25), along(0.5), along(0.75), along(1)], 0.017)
    for (let j = 1; j <= 10; j++) {
      const t = 0.057 + j * 0.083
      const w = len * 0.164 * Math.sin(t * pi)
      for (const d of [-1, 1]) {
        const end = along(t + 0.104, w * d, -w * 0.81)
        m.face(leaf, [along(t - 0.061), along(t + 0.06), end, along(t + 0.018, w * 0.779 * d, -w * 0.446)])
      }
    }
  }
}
function bush(m: Model, x: number, y: number, z: number, scale: number) {
  for (let i = 0; i < 19; i++) {
    const a = random() * pi * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      h = scale * (0.34 + random() * 0.824)
    const w = scale * (0.189 + random() * 0.537),
      color: Paint = [pick([0x318542, 0x197755, 0x69a149, 0x247850]), 0, 5]
    const pt = (t: number, offset: number, dy: number): V => [
      x + c * t * w - s * offset,
      y + h * dy,
      z + s * t * w + c * offset,
    ]
    const middle = pt(0.53, 0, 0.856)
    for (const d of [-1, 1]) {
      const out = pt(0.553, 0.098 * d, 0.683)
      m.face(color, [[x, y, z], out, middle])
      m.face(color, [middle, out, pt(1, 0, 0.947 - w * 0.184)])
    }
  }
}
function planter(m: Model, x: number, z: number, w: number, d: number) {
  m.round(0x404e57, x, 0.245, z, w, 0.49, d, 0.068)
  m.box(metal(0x86949c), x, 0.469, z, w + 0.044, 0.087, d + 0.044)
  m.box(0x241e1a, x, 0.514, z, w - 0.091, 0.022, d - 0.091)
  for (let i = -w * 0.4; i <= w * 0.41; i += 0.406)
    for (let j = -d * 0.4; j <= d * 0.41; j += 0.43) bush(m, x + i, 0.507, z + j, 0.46 + random() * 0.381)
}
export function life(base: Model) {
  const m = base.child()
  commuter(m, -13.82, 4.26, 0.77, -2.87, 0x52718b, 'phone')
  commuter(m, 13.12, 4.26, 0.53, 2.41, 0x8e3f63, 'walk')
  commuter(m, 7.36, 4.26, 4.91, -1.67, 0xce6044, 'walk')
  commuter(m, -1.35, 4.26, 5.32, 0.1, 0x50719a, 'phone')
  commuter(m, -5.419, 4.262, 2.033, 2.42, 0xfc9d12, 'phone')
  commuter(m, -0.759, 4.26, 2.119, 0.26, 0xe9d8b4, 'seat')
  commuter(m, 3.957, 4.26, 0.558, 2.737, 0xcb4549)
  commuter(m, 5.028, 4.26, 0.611, -1.88, 0xdccab2, 'phone')
  commuter(m, 14.18, 4.26, 1.281, -1.88, 0x5f9f97, 'walk')
  commuter(m, -7.22, 2.416, 4.074, 1.38, 0xefbf97, 'walk')
  const street = m.child(0, streetY, 3.65)
  commuter(street, -5.715, 0.011, 6.239, -1.12, 0xf9a216, 'rain')
  commuter(street, -6.953, 0.011, 6.209, -1.14, 0x274a64, 'walk')
  commuter(m, -1.927, 0.011, 4.333, 2.814, 0xffeed7, 'walk')
  commuter(m, 1.898, 0.011, 2.524, 0.16, 0xcd4531, 'walk')
  commuter(street, 3.72, 0.011, 4.614, -0.688, 0x195496, 'rain')
  commuter(street, 8.815, 0.074, 3.713, 0.396, 0xfbf0ca, 'cook')
  commuter(street, 8.281, 0.014, 5.551, 2.88, 0xdcd9ce, 'phone')
  planter(street, -12.256, 2.469, 1.244, 5.008)
  planter(street, -9.146, 6.102, 2.96, 0.686)
  planter(street, 12.664, 0.012, 0.826, 5.88)
  palm(street, -12.442, 3.196, 3.146, 1.992)
  palm(street, -12.217, 0.132, 3.103, 1.737)
  palm(street, 12.62, 1.8, 4.56, 1.68)
  palm(street, 12.573, -2.054, 3.67, 1.287)
  for (const [x, z, y] of [
    [6.644, 5.229, 0],
    [11.977, 4.604, 0],
    [11.421, 2.933, 4.259],
    [-11.355, 2.822, 4.259],
    [-2.018, 2.877, 4.259],
  ]) {
    const root = y === 0 ? street : m
    root.cyl(0x575a65, x, y + 0.254, z, 0.209, 0.496, 0.324, 10)
    bush(root, x, y + 0.483, z, 0.786)
  }
  planter(m, 18.791, -14.075, 2.716, 1.134)
  palm(m, 18.661, -14.251, 3.956, 1.648)
  planter(m, 6.214, -14.166, 1.746, 1.151)
  palm(m, 6.259, -14.161, 4.18, 1.619)
  const walk = commuter(m, 9.961, 0.014, -10.954, 0, 0xb35837, 'bridge')!
  walk(0)
  street.finish()
  commuter(m, -17.97, streetY + 0.02, 8.647, 0.17, 0xf2debd, 'cook')
  commuter(m, -16.741, streetY + 0.02, 9.69, 2.92, 0x418889, 'phone')
  commuter(m, -2.77, 4.262, 4.953, -1.43, 0xd2b48c, 'walk')
  commuter(m, 5.31, 4.262, 5.287, 1.04, 0x6782a4, 'phone')
  commuter(m, 11.913, 4.262, 5.217, 0.156, 0xcb4549, 'phone')
  for (const z of [-9, 0.18, 4.04, 12.61]) {
    const plants = m.child(21.29, streetY + 0.472, z)
    for (let i = 0; i < 8; i++) bush(plants, 0.57 * Math.cos(i * 0.79), 0, 0.68 * Math.sin(i * 0.79), 0.92)
    if (z === -9 || z === 4.04) palm(plants, 0, 0, 3.64, 1.857)
    plants.finish()
  }
  // Street entrance totem
  m.box(steel, -9.354, 1.341, 6.082, 0.821, 2.668, 0.19)
  m.box(0x11244a, -9.354, 1.442, 6.193, 0.753, 2.47, 0.083)
  m.panel(sign('LRT', '#df0953', '#ffffff', 1.53), -9.354, 2.401, 6.243, 0.735, 0.511, 1.6)
  m.panel(sign('KJ14', '#112448', '#ffffff', 2), -9.354, 2.001, 6.243, 0.697, 0.302, 1.6)
  m.panel(sign('↑', '#112448', '#ffffff', 1), -9.354, 1.538, 6.243, 0.683, 0.698, 1.37)
  m.box(glow(0x9feaff, 3), -9.354, 2.706, 6.109, 0.82, 0.049, 0.226)
  m.finish()
  const faces: Model[] = []
  m.traverse((o) => {
    if (o instanceof Model && o.userData.idle !== undefined) faces.push(o)
  })
  return (time: number) => {
    walk(time)
    for (const face of faces) {
      const f = time * 0.76 + face.userData.idle
      face.rotation.y = 0.148 * Math.sin(f) * Math.sin(f * 0.34)
      face.rotation.z = 0.034 * Math.cos(f * 1.58)
    }
  }
}
