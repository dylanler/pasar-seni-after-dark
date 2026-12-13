import { streetY, railY } from './layout'
import * as T from 'three'

/** Bake the footprint of static geometry on each floor, then blur for penumbra. */
export function footprints(root: T.Object3D) {
  const heights = [streetY, 0.01, railY]
  const rows = 912,
    width = 1104
  const field = new Uint8Array(width * rows * 3).fill(255)
  const tmp = new Uint8Array(field.length)
  const v = new T.Vector3()
  root.updateMatrixWorld()
  root.traverse((object) => {
    if (!(object instanceof T.Mesh) || object.material.transparent || object.userData.walker) return
    const g = object.geometry as T.BufferGeometry
    const xyz = g.getAttribute('position'),
      index = g.index
    if (!index) return
    const pos = new Float32Array(xyz.count * 3)
    for (let i = 0; i < xyz.count; i++)
      v.fromBufferAttribute(xyz, i)
        .applyMatrix4(object.matrixWorld)
        .toArray(pos, i * 3)
    for (let j = 0; j < index.count; j += 3) {
      const a = index.getX(j) * 3,
        b = index.getX(j + 1) * 3,
        c = index.getX(j + 2) * 3
      const y = Math.max(pos[a + 1], pos[b + 1], pos[c + 1])
      const level = y > railY ? 2 : y > 0 ? 1 : 0
      const height = y - heights[level]
      if (height < 0.079 || height > 1.975) continue
      const x1 = Math.floor((23 + Math.min(pos[a], pos[b], pos[c])) * 24)
      const x2 = Math.ceil((23 + Math.max(pos[a], pos[b], pos[c])) * 24)
      const z1 = Math.floor((23 + Math.min(pos[a + 2], pos[b + 2], pos[c + 2])) * 24)
      const z2 = Math.ceil((23 + Math.max(pos[a + 2], pos[b + 2], pos[c + 2])) * 24)
      if ((x2 - x1) * (z2 - z1) > 4200) continue
      const value = Math.min(249, 58 + height * 127)
      for (let z = Math.max(0, z1); z < Math.min(rows, z2); z++)
        for (let x = Math.max(0, x1); x < Math.min(width, x2); x++) {
          const i = (z + level * rows) * width + x
          field[i] = Math.min(field[i], value)
        }
    }
  })
  // Slide a box filter within each level. Padding with white keeps the
  // opposite edge and neighbouring floors out of the penumbra.
  function blur(src: Uint8Array, dest: Uint8Array, stride: number, radius: number) {
    const horizontal = stride === 1
    const length = horizontal ? width : rows
    const lines = horizontal ? rows : width
    const count = radius * 2 + 1
    for (let level = 0; level < heights.length; level++)
      for (let row = 0; row < lines; row++) {
        const offset = level * width * rows + row * (horizontal ? width : 1)
        let value = 255 * radius
        for (let k = 0; k <= radius; k++) value += src[offset + k * stride]
        for (let j = 0; j < length; j++) {
          const i = offset + j * stride
          dest[i] = value / count
          value += j + radius + 1 >= length ? 255 : src[i + (radius + 1) * stride]
          value -= j < radius ? 255 : src[i - radius * stride]
        }
      }
  }
  blur(field, tmp, 1, 2)
  blur(tmp, field, width, 2)
  const tight = field.slice()
  blur(field, tmp, 1, 10)
  blur(tmp, field, width, 10)
  for (let i = 0; i < field.length; i++) field[i] = tight[i] * 0.52 + 0.48 * field[i]
  const tex = new T.DataTexture(field, width, 3 * rows, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// The entire miniature fits in one stable light frustum. Use a comparison
// texture so each tap in the lighting shader filters four depth tests.
export const moonDirection = new T.Vector3(-0.48, 0.83, -0.41).normalize()
const moon = new T.OrthographicCamera(-32, 32, 32, -32, 1, 95)
moon.position.copy(moonDirection).multiplyScalar(46)
moon.lookAt(0, 0, 0)
moon.layers.set(3)
moon.updateMatrixWorld()
export const moonVP = new T.Matrix4().multiplyMatrices(moon.projectionMatrix, moon.matrixWorldInverse)
const size = 2048
export const shadowDepth = new T.DepthTexture(size, size)
shadowDepth.compareFunction = T.LessEqualCompare
shadowDepth.magFilter = shadowDepth.minFilter = T.LinearFilter
const map = new T.WebGLRenderTarget(size, size, { depthTexture: shadowDepth, count: 1 })
const depthOnly = new T.MeshDepthMaterial({ colorWrite: false, side: T.DoubleSide })
export function drawShadow(renderer: T.WebGLRenderer, scene: T.Scene, includeTrain: boolean) {
  moon.layers.set(3)
  if (includeTrain) moon.layers.enable(4)
  scene.overrideMaterial = depthOnly
  renderer.setRenderTarget(map)
  renderer.render(scene, moon)
  scene.overrideMaterial = null
}
