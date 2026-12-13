import { canvas, label, rect, sign, type Ctx } from './kit'

export const station = canvas(1536, 264, (c, w, h) => {
  rect(c, 0, 0, w, h, '#0d2851')
  rect(c, 0, h - 13, w, 13, '#ec145a')
  rect(c, 24, 27, 333, 197, '#dd0455', 27)
  label(c, 'KJ14', 191, 136, 138, 'white', 'center', 'bold', 306)
  label(c, 'PASAR SENI', 939, 136, 182, '#f5fbff', 'center', 'bold', 1068)
})
export const directions = canvas(1024, 156, (c, w, h) => {
  rect(c, 0, 0, w, h, '#092248')
  label(c, '←   Arah Gombak', 239, 84, 68, 'white', 'center', 'bold', 438)
  rect(c, 488, 23, 2, 111, '#accfe7')
  label(c, 'Putra Heights   →', 746, 84, 68, 'white', 'center', 'bold', 458)
  rect(c, 0, h - 8, w, 8, '#ef1462')
})
export const exit = sign('←   Keluar   EXIT', '#ffbf0c', '#151617', 4.7)
export const touch = canvas(420, 275, (c, w, h) => {
  rect(c, 0, 0, w, h, '#1246a7')
  label(c, 'Touch', 210, 75, 95, 'white', 'center', 'italic 900')
  label(c, '’n Go', 210, 168, 112, '#ffcf17', 'center', 'italic 900')
  label(c, 'MyRapid', 210, 245, 45, 'white')
})
export const map = canvas(360, 512, (c, w, h) => {
  rect(c, 0, 0, w, h, '#e6e6e5')
  rect(c, 0, 0, w, 49, '#213c6d')
  label(c, 'Peta Transit  /  Rail Map', w / 2, 27, 24)
  for (let i = 0; i < 6; i++) {
    const ink = ['#0da37f', '#f3295d', '#fd8b24', '#3f7fe1', '#e475fc', '#459e23'][i]
    let x = 19 + i * 57,
      y = 84
    for (let l = 1; l < 14; l++) {
      c.strokeStyle = ink
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(x, y)
      y += 27
      if ((l + i) % 3 === 0) x += i >= 3 ? -45 : 45
      c.lineTo(x, y)
      c.stroke()
      rect(c, x - 5, y - 5, 10, 10, ink, 5)
      rect(c, x - 2, y - 2, 4, 4, 'white', 2)
      rect(c, x + 6, y - 2, 18, 3, '#34354e')
    }
  }
  rect(c, 0, h - 29, w, 29, '#cc1c58')
})
export const milo = canvas(512, 194, (c, w, h) => {
  rect(c, 0, 0, w, h, '#00b357')
  c.beginPath()
  c.ellipse(w / 2, h / 2, 204, 77, -0.096, 0, Math.PI * 2)
  c.fillStyle = 'white'
  c.fill()
  c.translate(256, 99)
  c.rotate(-0.1)
  label(c, 'MILO', 0, 0, 126, '#004c21', 'center', 'italic 900', 333)
})
export const plus = canvas(512, 194, (c, w, h) => {
  rect(c, 0, 0, w, h, '#eaffff')
  for (const [i, col] of ['#159deb', '#ff292a', '#04b971'].entries()) rect(c, 0, 40 + i * 42, w, 36, col)
  rect(c, 88, 15, 336, 164, '#eaffff', 76)
  label(c, '100', 254, 88, 144, '#1a2949', 'center', 'italic 900', 264)
  label(c, 'PLUS', 256, 156, 41, '#11284b', 'center', 'italic 900', 202)
})
export const burger = canvas(1024, 188, (c, w, h) => {
  rect(c, 0, 0, w, h, '#c5151d')
  rect(c, 8, 8, w - 16, h - 16, '#ffca54', 18)
  rect(c, 14, 14, w - 28, h - 28, '#c5151d', 16)
  rect(c, 35, 24, 295, 138, '#fff5c5', 70)
  label(c, 'Ramly', 178, 96, 79, '#bb1705', 'center', 'italic 900', 247)
  label(c, 'BURGER', 663, 103, 148, '#fff1a6', 'center', '900', 606)
})
export const menu = canvas(512, 640, (c, w, h) => {
  rect(c, 0, 0, w, h, '#340f16')
  label(c, 'BURGER SPECIAL', w / 2, 58, 49, '#ffc854')
  for (let i = 0; i < 7; i++) {
    label(
      c,
      ['Ayam', 'Daging', 'Ayam Special', 'Daging Special', 'Double Cheese', 'Teh Ais', 'Milo Ais'][i],
      32,
      154 + 68 * i,
      34,
      '#ffeed8',
      'left',
    )
    label(c, 'RM ' + [5, 5, 6, 6, 8, 3, 4][i] + '.00', 478, 154 + 68 * i, 32, '#ffdd84', 'right')
  }
})
export function arrivalBoard() {
  const led = canvas(800, 170, () => {})
  const c: Ctx = led.image.getContext('2d')!
  let previous = ''
  const change = (state: string, sec: number) => {
    const txt =
      state === 'Approaching'
        ? '00:0' + sec + '  -  GOMBAK'
        : state === 'Departing'
          ? 'BERLEPAS   →'
          : state === 'Arrived'
            ? 'TIBA   •   GOMBAK'
            : state === 'Doors closing'
              ? 'PINTU DITUTUP'
              : '01 MIN - GOMBAK'
    if (previous === txt) return
    previous = txt
    rect(c, 0, 0, 800, 170, '#110f0f')
    label(c, 'KJ   •   LALUAN KELANA JAYA', 24, 29, 30, '#ff8c25', 'left')
    label(c, '23:47', 776, 29, 32, '#ff9925', 'right')
    c.font = 'bold 90px monospace'
    c.textAlign = 'center'
    c.fillStyle = '#ff9817'
    c.fillText(txt, 400, 105, 760)
    for (let x = 0; x < 800; x += 6) rect(c, x, 0, 1, 170, '#1d0c0c')
    for (let y = 0; y < 170; y += 6) rect(c, 0, y, 800, 1, '#1d0c0c')
    led.needsUpdate = true
  }
  change('', 0)
  return { led, change }
}

export const fascia = canvas(1792, 252, (c, w, h) => {
  rect(c, 0, 0, w, h, '#09244b')
  rect(c, 0, 0, 393, h, '#fffefa')
  label(c, 'rapid', 115, 124, 99, '#cd1626', 'center', 'italic 900', 215)
  label(c, 'KL', 299, 124, 99, '#091c61', 'center', 'italic 900', 145)
  rect(c, 428, 31, 283, 176, '#e00057', 18)
  label(c, 'KJ14', 570, 127, 110, 'white', 'center', '900', 250)
  label(c, 'PASAR SENI', 1246, 124, 169, 'white', 'center', 'bold', 970)
  rect(c, 393, h - 14, w - 393, 14, '#e2005c')
})
export const keluar = canvas(640, 224, (c, w, h) => {
  rect(c, 0, 0, w, h, '#123573')
  label(c, 'Keluar', 33, 83, 98, 'white', 'left')
  label(c, 'Exit', 36, 170, 63, 'white', 'left', 'normal')
  label(c, '↘', 530, 109, 182, 'white', 'center', 'bold')
})
export const route = canvas(2048, 250, (c, w, h) => {
  rect(c, 0, 0, w, h, '#eef0f2')
  rect(c, 0, 0, w, 77, '#cf065b')
  label(c, '5     LALUAN KELANA JAYA', 34, 42, 48, 'white', 'left')
  label(c, 'KELANA JAYA LINE', 2008, 42, 42, 'white', 'right')
  rect(c, 0, 123, w, 13, '#dc0061')
  const stops = ['Putra Heights', 'Bangsar', 'KL Sentral', 'Pasar Seni', 'Masjid Jamek', 'Dang Wangi', 'Gombak']
  stops.forEach((name, i) => {
    const x = 158 + 289 * i,
      here = i === 3
    rect(c, x - 18, 111, 36, 36, '#d4015f', 18)
    rect(c, x - 10, 119, 20, 20, 'white', 10)
    if (here) rect(c, x - 136, 163, 272, 67, '#d4015f', 9)
    label(c, name, x, 199, 39, here ? 'white' : '#15213a', 'center', 'bold', 260)
  })
  for (const x of [302, 1747]) label(c, '//', x, 131, 39, '#162741')
})
export const market = canvas(1536, 320, (c, w, h) => {
  rect(c, 0, 0, w, h, '#79bed7')
  c.shadowColor = '#184165'
  c.shadowBlur = 9
  c.shadowOffsetY = 8
  label(c, 'CENTRAL   MARKET', 768, 104, 150, '#fffde8', 'center', 'bold', 1490)
  label(c, 'S I N C E   1 8 8 8', 768, 248, 71, '#fffde8')
})
export const bridge = sign('Central Market    ↑', '#123573', '#ffffff', 5.1)
export const road = sign('JALAN SULTAN MOHAMED', '#0a4371', '#f8fcff', 8.9)
export const warning = sign('AWAS  •  MIND THE GAP', '#ffce32', '#191b24', 8.9)
