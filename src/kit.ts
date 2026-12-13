import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { material } from './light'

export type V = [number, number, number]
export type Paint = number | [number, number, number?]
export const glow = (c: number, power = 2): Paint => [c, power]
export const metal = (c: number): Paint => [c, 0, 1]
export const steel = metal(0x718697),
  dark = metal(0x243345),
  aluminium = metal(0xadbac2)
export const ice = glow(0xafffff, 4.55),
  gold = glow(0xffb760, 4)
export const glass: Paint = [0x3998aa, 0, 4]
let seed = 6732
export function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)]
export const pi = Math.PI
const vect = (v: V) => new T.Vector3(...v)
const q = new T.Quaternion(),
  e = new T.Euler(),
  m = new T.Matrix4(),
  norm = new T.Matrix3(),
  vec = new T.Vector3(),
  col = new T.Color()
const yAxis = vect([0, 1, 0])
const cube = new T.BoxGeometry(),
  flat = new T.PlaneGeometry(),
  ball = new T.SphereGeometry(1, 10, 7)
const cache = new Map<string, T.BufferGeometry>()
function geo(key: string, cb: () => T.BufferGeometry) {
  if (!cache.has(key)) cache.set(key, cb())
  return cache.get(key)!
}
class Batch {
  p: number[] = []
  n: number[] = []
  uv: number[] = []
  info: number[] = []
  c: number[] = []
  indices: number[] = []
  add(g: T.BufferGeometry, color: Paint, scale: V, trans: V, rot: V | T.Quaternion) {
    const [base, em, kind = 0] = typeof color === 'number' ? [color, 0] : color
    col.setHex(base)
    const off = this.p.length / 3
    m.compose(vect(trans), rot instanceof T.Quaternion ? rot : q.setFromEuler(e.set(...rot)), vect(scale))
    norm.getNormalMatrix(m)
    const { position, normal, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      vec.fromBufferAttribute(position, i).applyMatrix4(m)
      this.p.push(vec.x, vec.y, vec.z)
      vec.fromBufferAttribute(normal, i).applyNormalMatrix(norm)
      this.n.push(vec.x, vec.y, vec.z)
      this.uv.push(uv.getX(i), uv.getY(i))
      this.c.push(col.r, col.g, col.b)
      this.info.push(em, kind)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.indices.push(g.index.getX(i) + off)
    else for (let i = 0; i < position.count; i++) this.indices.push(off + i)
  }
  make(tex?: T.Texture, transparent = false) {
    const g = new T.BufferGeometry()
    for (const [key, arr, size] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.uv, 2],
      ['tint', this.c, 3],
      ['info', this.info, 2],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, size))
    g.setIndex(this.indices)
    const mesh = new T.Mesh(g, material(tex, transparent))
    if (!tex && !transparent) mesh.layers.enable(3)
    return mesh
  }
}

export class Model extends T.Group {
  private batches = new Map<T.Texture | number, Batch>()
  addPart(g: T.BufferGeometry, paint: Paint, p: V, s: V = [1, 1, 1], r: V | T.Quaternion = [0, 0, 0], tex?: T.Texture) {
    const key = tex ?? (Array.isArray(paint) && paint[2] === 4 ? 1 : 0)
    if (!this.batches.has(key)) this.batches.set(key, new Batch())
    this.batches.get(key)!.add(g, paint, s, p, r)
  }
  finish() {
    for (const [key, b] of this.batches) this.add(b.make(typeof key === 'number' ? undefined : key, key === 1))
    this.batches.clear()
    return this
  }
  box(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    this.addPart(cube, p, [x, y, z], [w, h, d], [rx, ry, rz])
  }
  round(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, r: number, rx = 0, ry = 0, rz = 0) {
    const g = geo([w, h, d, r].join(' '), () => mergeVertices(new RoundedBoxGeometry(w, h, d, 1, r)))
    this.addPart(g, p, [x, y, z], [1, 1, 1], [rx, ry, rz])
  }
  orb(p: Paint, x: number, y: number, z: number, w: number, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    this.addPart(ball, p, [x, y, z], [w, h, d], [rx, ry, rz])
  }
  cyl(p: Paint, x: number, y: number, z: number, r: number, h: number, top = r, sides = 12, rx = 0, rz = 0) {
    const ratio = top / r
    this.addPart(
      geo('c' + [ratio, sides], () => new T.CylinderGeometry(ratio, 1, 1, sides)),
      p,
      [x, y, z],
      [r, h, r],
      [rx, 0, rz],
    )
  }
  rod(p: Paint, a: V, b: V, r = 0.035, square = false, depth = r) {
    const A = vect(a),
      B = vect(b),
      v = B.clone().sub(A)
    const k = q.setFromUnitVectors(yAxis, v.clone().normalize())
    this.addPart(
      square ? cube : geo('rod', () => new T.CylinderGeometry(1, 1, 1, 8)),
      p,
      A.lerp(B, 0.5).toArray(),
      [r, v.length(), depth],
      k,
    )
  }
  line(p: Paint, points: V[], r = 0.03, square = false) {
    for (let i = 1; i < points.length; i++) this.rod(p, points[i - 1], points[i], r, square)
  }
  face(p: Paint, vertices: V[], both = true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices.flat(), 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(vertices.map((v) => [v[0], v[1]]).flat(), 2))
    const indices: number[] = []
    for (let i = 2; i < vertices.length; i++) indices.push(0, i - 1, i)
    g.setIndex(indices)
    g.computeVertexNormals()
    this.addPart(g, p, [0, 0, 0])
    if (both) {
      g.setIndex(indices.reverse())
      g.computeVertexNormals()
      this.addPart(g, p, [0, 0, 0])
    }
  }
  panel(tex: T.Texture, x: number, y: number, z: number, w: number, h: number, brightness = 1, ry = 0, rx = 0, rz = 0) {
    this.addPart(flat, [0xffffff, brightness], [x, y, z], [w, h, 1], [rx, ry, rz], tex)
  }
  child(x = 0, y = 0, z = 0, ry = 0) {
    const g = new Model()
    g.position.set(x, y, z)
    g.rotation.y = ry
    this.add(g)
    return g
  }
}

export type Ctx = CanvasRenderingContext2D
export function canvas(w: number, h: number, paint: (c: Ctx, w: number, h: number) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')!
  paint(ctx, w, h)
  const tex = new T.CanvasTexture(el)
  tex.anisotropy = 8
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function label(
  c: Ctx,
  txt: string,
  x: number,
  y: number,
  size: number,
  color = 'white',
  align: CanvasTextAlign = 'center',
  font = 'bold',
  width?: number,
) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = font + ' ' + size + 'px Arial, sans-serif'
  c.fillText(txt, x, y, width)
}
export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string, r = 0) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
export function sign(text: string, bg = '#0b2345', ink = '#ffffff', aspect = 5, pad = 0.91) {
  return canvas(640, Math.round(640 / aspect), (c, w, h) => {
    rect(c, 0, 0, w, h, bg)
    label(c, text, w / 2, h * 0.54, h * 0.71, ink, 'center', 'bold', w * pad)
  })
}
