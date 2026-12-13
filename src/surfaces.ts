import * as T from 'three'

// One seamless material sample contains linear albedo, roughness, and the two
// signed components of the relief normal. Mips average the relief at distance.
export function surfaceMap() {
  const canvas = document.createElement('canvas')
  const size = 512
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(size, size)
  const elevation = new Float32Array(size * size)
  let seed = 447
  function rand() {
    seed = Math.imul(seed, 1664525) + 1013904223
    return (seed >>> 0) / 4294967296
  }
  const lerp = T.MathUtils.lerp
  const index = (x: number, y: number) => (x & 511) + (y & 511) * size
  for (let step = 128; step >= 1; step /= 2) {
    const grid = new Float32Array(size * size)
    for (let y = 0; y < size; y += step)
      for (let x = 0; x < size; x += step) grid[index(x, y)] = rand() - 0.5
    for (let y = 0; y < size; y++) {
      const b = y - (y % step)
      const v = T.MathUtils.smoothstep(y - b, 0, step)
      for (let x = 0; x < size; x++) {
        const a = x - (x % step)
        const u = T.MathUtils.smoothstep(x - a, 0, step)
        const top = lerp(grid[index(a, b)], grid[index(a + step, b)], u)
        const bottom = lerp(grid[index(a, b + step)], grid[index(a + step, b + step)], u)
        elevation[index(x, y)] += lerp(top, bottom, v) * (step < 4 ? 0.84 : 1)
      }
    }
  }
  for (let i = 0; i < elevation.length; i++) {
    const x = i % size, y = i >> 9
    const h = elevation[i]
    const pore = T.MathUtils.smoothstep(-h, 0.65, 1.56)
    pixels.data[i * 4] = 157 + 42 * h - 32 * pore
    pixels.data[i * 4 + 1] = 118 - 41 * h + 47 * pore + 32 * (rand() - 0.5)
    pixels.data[i * 4 + 2] = 128 + 94 * (elevation[index(x - 1, y)] - elevation[index(x + 1, y)])
    pixels.data[i * 4 + 3] = 128 + 94 * (elevation[index(x, y - 1)] - elevation[index(x, y + 1)])
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.flipY = false
  return map
}

// Linear radiance panorama for reflections. The bright sources need headroom
// above white so they remain visible on brushed steel after GGX filtering.
export const probeSize = 128
export function nightProbe(renderer: T.WebGLRenderer) {
  const w = probeSize * 4, h = probeSize * 2
  const pixels = new Float32Array(w * h * 4)
  const sky = new T.Color(), wall = new T.Color(), lamp = new T.Color()
  const hash = (i: number) => T.MathUtils.euclideanModulo(Math.sin(i * 546.45 + 9.1) * 693.2, 1)
  for (let x = 0; x < w; x++) {
    const u = x / w
    const district = Math.floor(x / 11)
    const height = 0.025 + 0.115 * hash(district)
    const amber = hash(district + 57) > 0.51
    lamp.setHex(amber ? 0xff9d49 : 0x60e6ff)
    for (let y = 0; y < h; y++) {
      const v = y / h - 0.5
      sky.setRGB(0.018, 0.055, 0.14)
      sky.multiplyScalar(1.3 + 3.4 * Math.exp(-15 * Math.abs(v)))
      const shaft = Math.exp(-120 * ((u - 0.19) ** 2 + (v - 0.24) ** 2))
      sky.r += 1.4 * shaft
      sky.g += 2.1 * shaft
      sky.b += 3.1 * shaft
      if (v < height) {
        const light = x % 3 !== 0 && y % 3 !== 0 && hash(Math.floor(x / 3) + 97 * Math.floor(y / 3)) > 0.63
        wall.copy(lamp).multiplyScalar(light ? 1.4 + hash(x) * 3 : 0.023)
        sky.multiplyScalar(0.12).add(wall.multiplyScalar(v < -0.01 ? Math.exp(v * 18) * 0.32 : 1))
      }
      if (v > 0 && (y === 168 || y === 170 || y === 192) && x % 39 < 34)
        sky.setRGB(3.6, 6.9, 9)
      if (y === 131 && x % 20 < 15) sky.setRGB(6, 0.32, 0.095)
      const i = (y * w + x) * 4
      sky.toArray(pixels, i)
      pixels[i + 3] = 1
    }
  }
  const env = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  const generator = new T.PMREMGenerator(renderer)
  const result = generator.fromEquirectangular(env)
  generator.dispose()
  env.dispose()
  return result
}
