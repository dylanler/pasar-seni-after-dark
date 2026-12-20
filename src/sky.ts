import * as T from 'three'
import { canvas, type Ctx, random, pick, rect } from './kit'

function halo(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
// Soft banks of monsoon cloud built from progressively finer noise.
function cloudBank(c: Ctx, w: number) {
  const n = document.createElement('canvas')
  n.width = 1024
  n.height = 256
  const ctx = n.getContext('2d')!
  const pixels = ctx.createImageData(n.width, n.height)
  const noise = new Float32Array(256 * 256)
  for (let i = 0; i < noise.length; i++) noise[i] = random()
  const at = (x: number, y: number) => noise[(x & 255) + ((y & 255) << 8)]
  const fade = (f: number) => f * f * (3 - 2 * f)
  for (let y = 0; y < n.height; y++) {
    for (let x = 0; x < n.width; x++) {
      let sum = 0
      for (let step = 128; step >= 1; step /= 2) {
        const u = (x + y * 0.64) / step,
          v = (y * 1.92) / step
        const a = Math.floor(u),
          b = Math.floor(v)
        const dx = fade(u - a),
          dy = fade(v - b)
        const f =
          (at(a, b) * (1 - dx) + at(a + 1, b) * dx) * (1 - dy) + (at(a, b + 1) * (1 - dx) + at(a + 1, b + 1) * dx) * dy
        sum += Math.abs(f - 0.56) * Math.sqrt(step)
      }
      const i = 4 * (x + n.width * y)
      pixels.data[i] = 5
      pixels.data[i + 1] = 12
      pixels.data[i + 2] = 36
      pixels.data[i + 3] = T.MathUtils.smoothstep(sum, 3, 13) * 187
    }
  }
  ctx.putImageData(pixels, 0, 0)
  c.drawImage(n, 0, 0, w, 648)
}

function landmarks(c: Ctx) {
  // Twin towers. Ring beams taper to stacked, illuminated steel pinnacles.
  c.save()
  c.translate(1708, 51)
  halo(c, 0, 166, 351, '#88baff65')
  rect(c, -62, 228, 124, 14, '#50889a')
  rect(c, -59, 231, 118, 4, '#acd8fd')
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 66, 0)
    c.strokeStyle = '#799fbb'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(0, 311)
    c.lineTo(-side * 67, 241)
    c.stroke()
    for (let j = 0; j < 60; j++) {
      const y = 69 + j * 6
      const w = j < 3 ? 13 : j < 7 ? 19 : j < 12 ? 24 : j < 21 ? 31 : j < 31 ? 36 : 42
      rect(c, -w, y, 2 * w, 6, '#19344f')
      rect(c, -w, y, 2 * w, 1.8, j < 12 ? '#c6eaff' : '#679fc4')
      for (let b = -w + 1; b < w - 3; b += 5)
        if (random() > 0.61) rect(c, b, y + 2, 3, 2, random() > 0.77 ? '#ffd699' : '#78dcff')
      for (const d of [-1, 1]) {
        rect(c, d * w * 0.64 - 5, y, 10, 6, '#1c3852')
        rect(c, d * w * 0.64 - 4, y, 3, 6, '#83caea')
        rect(c, d * w * 0.64, y + 1, 4, 1.7, '#e3ffff')
        rect(c, d * w - 1, y, 2, 5, '#93dbff')
      }
      rect(c, -3, y, 6, 6, '#32618a')
    }
    for (let j = 0; j < 6; j++) rect(c, -11 + j * 1.4, 65 - j * 6, 22 - j * 2.8, 4, '#c9f4ff')
    rect(c, -1.6, 0, 3.2, 44, '#c9ecff')
    halo(c, 0, 48, 61, '#7be2ff66')
    halo(c, 0, 0, 17, '#ff355ba6')
    rect(c, -2, -1, 4, 4, '#ff7469')
    c.restore()
  }
  c.restore()
  // Menara KL with its observation deck catching the warm city haze.
  c.save()
  c.translate(895, 103)
  halo(c, 0, 143, 185, '#ffa17454')
  rect(c, -8, 126, 16, 290, '#284263')
  rect(c, -5, 126, 3, 290, '#ffc891')
  rect(c, -1.6, 0, 3.2, 126, '#edc6ac')
  rect(c, -4, 68, 8, 30, '#fd8274')
  for (let i = 0; i < 14; i++) {
    const r = i < 4 ? 15 + i * 5 : i < 7 ? 34 : 34 - (i - 7) * 3.2
    rect(c, -r, 91 + 4 * i, r * 2, 4, i === 4 || i === 6 ? '#fff4b3' : i < 4 ? '#ec8e76' : '#693b50')
  }
  for (let i = 0; i < 5; i++) rect(c, -5, 8 + i * 13, 10, 3, '#f45151')
  halo(c, 0, 0, 23, '#ff4a56')
  c.restore()
}

export function city(scene: T.Scene) {
  const sky = canvas(2400, 1400, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#102044')
    g.addColorStop(0.26, '#376994')
    g.addColorStop(0.51, '#183d61')
    g.addColorStop(0.8, '#081322')
    g.addColorStop(1, '#040813')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    halo(c, 1650, 375, 868, '#238cc2')
    halo(c, 792, 372, 615, '#d96379')
    halo(c, 493, 487, 460, '#ff9454')
    halo(c, 2158, 492, 455, '#bf5577')
    cloudBank(c, w)
    landmarks(c)
    const path = (a: number[][], fill: string) => {
      c.beginPath()
      a.forEach(([x, y]) => c.lineTo(x, y))
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    // Merdeka 118's faceted profile and illuminated off-centre spine.
    c.save()
    c.translate(1291, 90)
    c.scale(0.76, 0.76)
    halo(c, 0, 124, 164, '#529bc079')
    path(
      [
        [-64, 459],
        [-47, 216],
        [-21, 147],
        [14, 87],
        [47, 212],
        [59, 459],
      ],
      '#152e49',
    )
    path(
      [
        [-47, 216],
        [-21, 147],
        [14, 87],
        [26, 247],
        [-51, 309],
      ],
      '#234763',
    )
    path(
      [
        [14, 87],
        [47, 212],
        [59, 459],
        [19, 363],
      ],
      '#0b253f',
    )
    path(
      [
        [-47, 216],
        [26, 247],
        [-51, 309],
      ],
      '#153855',
    )
    for (let i = 0; i < 31; i++) {
      const y = 185 + i * 7
      for (let j = -3; j <= 4; j++) if (random() > 0.65) rect(c, j * 8, y, 4, 2, '#62869a')
    }
    c.lineWidth = 2.4
    c.strokeStyle = '#3c8eb5aa'
    c.beginPath()
    c.moveTo(-47, 219)
    c.lineTo(14, 87)
    c.lineTo(14, 7)
    c.lineTo(18, 207)
    c.lineTo(-53, 309)
    c.stroke()
    c.lineWidth = 1.6
    c.strokeStyle = '#6db8ca88'
    c.beginPath()
    c.moveTo(14, 50)
    c.lineTo(23, 150)
    c.lineTo(48, 227)
    c.stroke()
    halo(c, 14, 9, 23, '#ff3048')
    rect(c, 12, 7, 5, 5, '#ff6181')
    // Soft monsoon cloud haze veiling the base & faceted flank of Merdeka 118
    const veil = c.createLinearGradient(0, 40, 0, 460)
    veil.addColorStop(0, '#10284552')
    veil.addColorStop(0.55, '#0d223a66')
    veil.addColorStop(1, '#081529a8')
    c.fillStyle = veil
    c.fillRect(-70, 0, 140, 465)
    c.restore()
    for (let layer = 0; layer < 3; layer++) {
      let x = -10
      while (x < w) {
        const bw = 34 + random() * 98,
          y = 316 + layer * 128 + random() * 192 - 65 * Math.sin(x / 238)
        c.fillStyle = ['#203951', '#17273e', '#0b172b'][layer]
        c.fillRect(x, y, bw, h - y)
        c.fillRect(x + bw * 0.25, y - 10, bw * 0.47, 11)
        const cw = 5 + Math.ceil(random() * 5)
        c.fillStyle = '#49628153'
        c.fillRect(x, y + 1, bw * 0.17, h - y)
        if (random() < 0.46) {
          for (let i = 0; i < 6; i++) c.fillRect(x + 4, y + 3 + 6 * i, bw - 8, 1)
        }
        if (random() < 0.29) {
          rect(c, x + bw * 0.53, y - 26, 2, 18, '#18324f')
          halo(c, x + bw * 0.53, y - 27, 13, '#e82c51')
          rect(c, x + bw * 0.53, y - 27, 3, 3, '#ff3744')
        }
        if (random() < 0.25) rect(c, x + 4, y + 4, bw - 8, 2, pick(['#387391', '#ac3757', '#0c778a']))
        for (let t = y + 12; t < h * 0.66; t += 9) {
          const n = random() * 0.5
          for (let b = x + 5; b < x + bw - 8; b += cw)
            if (random() < n) {
              const col = pick(['#de975b', '#4c8aab', '#80c4d7', '#efe4ac', '#20a3cc'])
              c.globalAlpha = random() * 0.86 + 0.12
              rect(c, b, t, cw * 0.53, 3 + random() * 3, col)
              if (random() < 0.16) halo(c, b, t, 22, col + '64')
            }
        }
        c.globalAlpha = 1
        x += bw + (random() - 0.25) * 28
      }
      const fog = c.createLinearGradient(0, 157, 0, 1111)
      fog.addColorStop(0, '#16345700')
      fog.addColorStop(0.33, layer === 2 ? '#10243518' : '#35799629')
      fog.addColorStop(0.73, '#070f20')
      fog.addColorStop(1, '#070e1b')
      c.fillStyle = fog
      c.fillRect(0, 0, w, h)
    }
    halo(c, 125, 539, 489, '#e4594b40')
    halo(c, 2189, 493, 418, '#ff8c5344')
    for (let i = 0; i < 365; i++)
      halo(c, w * random(), 377 + random() * 525, 3 + random() ** 2 * 22, pick(['#ffac56c8', '#46d5ffc8', '#fc446a9e']))
    const v = c.createLinearGradient(0, 0, 0, h)
    v.addColorStop(0, '#05051c34')
    v.addColorStop(0.36, '#0713292b')
    v.addColorStop(0.61, '#091936a0')
    v.addColorStop(1, '#071227')
    c.fillStyle = v
    c.fillRect(0, 0, w, h)
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    const ct = el.getContext('2d')!
    ct.filter = 'blur(1.7px)'
    ct.drawImage(c.canvas, 0, 0)
    c.drawImage(el, 0, 0)
  })
  sky.wrapS = T.MirroredRepeatWrapping
  scene.background = sky
  return sky
}
