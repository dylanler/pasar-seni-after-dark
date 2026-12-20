import type { Vector3 } from 'three'
import { serviceTrack, valley, roofStart, roofEnd, halfSpan } from './layout'

export class Sound {
  private ctx?: AudioContext
  private bus!: GainNode
  private send!: GainNode
  private rain!: GainNode
  private train!: GainNode
  private nightAir!: GainNode
  private stereo!: StereoPannerNode
  private rainFilter!: BiquadFilterNode
  private speed = 0
  private lastMix = -1
  private nextDrip = 0
  private nextJoint = 0
  private near = 0
  private motor!: OscillatorNode
  private noise!: AudioBuffer
  private enabled = false
  private hidden = false
  private masterVolume = 0.78
  private weather = 0
  private chord = 0
  private nextChord = 0
  private nextThunder = 0
  private tickTimer?: number
  private gain(level: number, out: AudioNode = this.bus) {
    const a = this.ctx!.createGain()
    a.gain.value = level
    a.connect(out)
    return a
  }
  private hiss(freq: number, type: BiquadFilterType, out: AudioNode, q = 0.4) {
    const ctx = this.ctx!,
      n = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    n.buffer = this.noise
    n.loop = true
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    n.connect(filter).connect(out)
    n.start(0, Math.random() * 4)
    return n
  }
  private oscillator(hz: number, out: AudioNode, kind: OscillatorType = 'sine') {
    const osc = this.ctx!.createOscillator()
    osc.type = kind
    osc.frequency.value = hz
    osc.connect(out)
    return osc
  }
  private note(
    hz: number,
    start: number,
    length: number,
    vol: number,
    attack = 0.017,
    kind: OscillatorType = 'sine',
    endHz = hz,
    wetSend = false,
  ) {
    const env = this.gain(0),
      osc = this.oscillator(hz, env, kind)
    if (wetSend && this.send) env.connect(this.send)
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(endHz, start + length)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(vol, start + attack)
    env.gain.exponentialRampToValueAtTime(0.00005, start + length)
    osc.start(start)
    osc.stop(start + length + 0.05)
    osc.onended = () => env.disconnect()
  }
  private tick() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    if (t + 0.25 >= this.nextChord) {
      const start = Math.max(t + 0.03, this.nextChord)
      const chords = [
        [41, 48, 55, 60, 64, 69],
        [40, 47, 55, 59, 62, 67],
        [38, 45, 53, 60, 64, 65],
        [43, 50, 53, 59, 62, 69],
        [36, 43, 52, 59, 62, 67],
        [45, 52, 55, 59, 60, 64],
        [38, 45, 53, 57, 60, 64],
        [43, 50, 53, 57, 59, 62],
      ]
      const notes = chords[this.chord % chords.length]
      notes.forEach((n, i) => {
        const f = 440 * 2 ** ((n - 69) / 12),
          delay = i * 0.031 + Math.random() * 0.018
        this.note(f, start + delay, 5.65, i === 0 ? 0.092 : 0.048, 0.037)
        this.note(f * 2.004, start + delay, 2.25, 0.012, 0.008)
        this.note(f * 3.011, start + delay, 0.8, 0.004, 0.009)
      })
      if (this.chord % 2 === 0) this.note(880 * 2 ** ((notes[4] - 69) / 12), start + 2.08, 2.7, 0.026, 0.035)
      for (let i = 0; i < 2; i++) this.note(103, start + 1.72 * i, 0.45, 0.064, 0.007, 'sine', 39)
      this.nextChord = start + 3.44
      this.chord++
    }
    if (this.weather !== 2 && t > this.nextDrip) {
      // Isolated drops hitting the metal roof, with small variations in pitch and pan.
      const delay = Math.random() * 0.14
      const pan = this.ctx.createStereoPanner()
      pan.pan.value = Math.random() * 1.8 - 0.9
      pan.connect(this.bus)
      const env = this.gain(0, pan)
      const pitch = 740 + Math.random() * 1290
      const drop = this.oscillator(pitch, env)
      drop.frequency.exponentialRampToValueAtTime(pitch * 1.37, t + delay + 0.047)
      env.gain.setValueAtTime(0, t + delay)
      env.gain.linearRampToValueAtTime(0.013 + 0.016 * this.near, t + delay + 0.003)
      env.gain.exponentialRampToValueAtTime(0.00001, t + delay + 0.104)
      drop.start(t + delay)
      drop.stop(t + delay + 0.114)
      drop.onended = () => {
        env.disconnect()
        pan.disconnect()
      }
      this.nextDrip = t + 0.24 + Math.random() * (this.weather === 1 ? 0.34 : 1.54)
    }
    if (this.speed > 0.073 && t > this.nextJoint) {
      for (const offset of [0, 0.071]) {
        const env = this.gain(0, this.train)
        const clack = this.hiss(338, 'lowpass', env, 1.2)
        env.gain.setValueAtTime(0.82, t + offset)
        env.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.113)
        clack.stop(t + offset + 0.126)
        clack.onended = () => env.disconnect()
      }
      this.nextJoint = t + 0.19 / this.speed
    }
    if (t > this.nextThunder && this.weather !== 2) {
      const env = this.gain(0)
      const n = this.hiss(85, 'lowpass', env, 1.6)
      env.gain.setTargetAtTime(this.weather === 1 ? 1.1 : 0.53, t, 0.69)
      env.gain.setTargetAtTime(0, t + 2.2, 1.28)
      n.stop(t + 10)
      n.onended = () => env.disconnect()
      this.nextThunder = t + 15 + Math.random() * 28
    }
  }
  private init() {
    const c = (this.ctx = new AudioContext())
    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 18
    comp.ratio.value = 4
    comp.attack.value = 0.008
    comp.release.value = 0.18
    comp.connect(c.destination)

    // Warm broadcast EQ shaping before limiter
    const warmLow = c.createBiquadFilter()
    warmLow.type = 'lowshelf'
    warmLow.frequency.value = 160
    warmLow.gain.value = 2.4
    const presence = c.createBiquadFilter()
    presence.type = 'peaking'
    presence.frequency.value = 2400
    presence.Q.value = 0.9
    presence.gain.value = 1.4
    warmLow.connect(presence).connect(comp)

    this.bus = this.gain(0, warmLow)

    // Spatial vaulted-station echo bus (subtle dark stereo feedback delay)
    const delay = c.createDelay(0.6)
    delay.delayTime.value = 0.28
    const fb = c.createGain()
    fb.gain.value = 0.24
    const damp = c.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 1850
    this.send = c.createGain()
    this.send.gain.value = 0.28
    this.send.connect(delay).connect(damp).connect(this.bus)
    damp.connect(fb).connect(delay)

    this.noise = c.createBuffer(2, c.sampleRate * 7, c.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = this.noise.getChannelData(channel)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    this.rainFilter = c.createBiquadFilter()
    this.rainFilter.type = 'lowpass'
    this.rainFilter.frequency.value = 5200
    this.rainFilter.connect(this.bus)
    this.rain = this.gain(0.27, this.rainFilter)
    this.hiss(980, 'lowpass', this.rain, 0.62)
    this.hiss(4800, 'bandpass', this.gain(0.123, this.rain))
    this.hiss(740, 'bandpass', this.gain(0.33, this.rain), 1.13)
    this.hiss(220, 'lowpass', this.gain(0.12))

    // Subtle Malaysian tropical night cicada shimmer + Klang viaduct hum
    this.nightAir = this.gain(0.018, this.bus)
    this.hiss(4450, 'bandpass', this.nightAir, 8.5)
    for (const f of [50, 100.4, 149.9]) this.oscillator(f, this.gain(0.009)).start()

    this.stereo = c.createStereoPanner()
    this.stereo.connect(this.bus)
    this.train = this.gain(0, this.stereo)
    this.hiss(139, 'lowpass', this.train, 1.34)
    this.hiss(1478, 'bandpass', this.gain(0.14, this.train))
    this.motor = this.oscillator(82, this.gain(0.14, this.train), 'triangle')
    this.motor.start()
    this.setWeather(this.weather)
    this.nextThunder = 9
    this.tickTimer = window.setInterval(() => this.tick(), 190)
  }
  private applyMasterGain(timeConstant = 0.18) {
    if (!this.ctx) return
    const target = this.enabled && !this.hidden ? this.masterVolume : 0
    this.bus.gain.setTargetAtTime(target, this.ctx.currentTime, timeConstant)
  }
  async toggle() {
    if (!this.ctx) this.init()
    this.enabled = !this.enabled
    await this.ctx!.resume()
    this.applyMasterGain(0.21)
    this.tick()
    return this.enabled
  }
  setVolume(v: number) {
    this.masterVolume = Math.max(0, Math.min(1, v))
    this.applyMasterGain(0.08)
  }
  setHidden(hidden: boolean) {
    this.hidden = hidden
    this.applyMasterGain(0.12)
  }
  isEnabled() {
    return this.enabled
  }
  setWeather(n: number) {
    this.weather = n
    if (this.ctx) {
      this.rain.gain.setTargetAtTime([0.24, 0.55, 0][n], this.ctx.currentTime, 0.46)
      if (this.nightAir) this.nightAir.gain.setTargetAtTime([0.014, 0.008, 0.028][n], this.ctx.currentTime, 0.6)
    }
  }
  chime() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    for (const [i, f] of [784, 988, 659.25].entries()) {
      this.note(f, t + i * 0.225, 1.03, 0.076, 0.014, 'sine', f, true)
      this.note(f * 2.01, t + i * 0.225, 0.596, 0.012, 0.012, 'sine', f * 2.01, true)
    }
  }
  triggerThunder(heavy = false) {
    if (!this.enabled || !this.ctx || this.weather === 2) return
    const delay = 0.95 + Math.random() * 1.15
    const t = this.ctx.currentTime + delay
    const env = this.gain(0)
    const n = this.hiss(heavy ? 98 : 78, 'lowpass', env, 1.5)
    env.gain.setValueAtTime(0, t)
    env.gain.setTargetAtTime(heavy ? 1.05 : 0.58, t, 0.42)
    env.gain.setTargetAtTime(0, t + 1.85, 1.15)
    n.stop(t + 8.5)
    n.onended = () => env.disconnect()
    this.nextThunder = t + 14 + Math.random() * 20
  }
  playUiTick(bright = false) {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    const jitter = 0.96 + Math.random() * 0.08
    const base = (bright ? 920 : 620) * jitter
    this.note(base, t, 0.065, 0.032, 0.004, 'triangle', base * 0.78)
  }
  playCameraSwoosh() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    const env = this.gain(0)
    const air = this.hiss(680, 'bandpass', env, 1.4)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.038, t + 0.08)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36)
    air.stop(t + 0.4)
    air.onended = () => env.disconnect()
  }
  playCatPurr() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    // Sweet rising kampung kitten meow + gentle purr rumble
    this.note(520, t, 0.36, 0.065, 0.05, 'triangle', 740, true)
    this.note(740, t + 0.28, 0.32, 0.052, 0.04, 'sine', 490, true)
    for (let i = 0; i < 6; i++) {
      this.note(68 + (i % 2) * 8, t + 0.06 + i * 0.14, 0.13, 0.042, 0.02, 'triangle', 58)
    }
  }
  playTaxiHorn() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    // Authentic Malaysian dual-tone Proton Saga Teksi double-beep
    for (const offset of [0, 0.21]) {
      this.note(392, t + offset, 0.14, 0.048, 0.01, 'sawtooth', 390, true)
      this.note(494, t + offset, 0.14, 0.042, 0.01, 'triangle', 492, true)
    }
  }
  playSizzle() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    const env = this.gain(0)
    const hiss = this.hiss(3900, 'highpass', env, 0.8)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.095, t + 0.09)
    env.gain.setTargetAtTime(0.028, t + 0.55, 0.45)
    env.gain.setTargetAtTime(0, t + 1.65, 0.38)
    hiss.stop(t + 2.8)
    hiss.onended = () => env.disconnect()
    // Spatula metal clinks on hot iron griddle
    for (const [i, hz] of [1840, 2210, 1980].entries()) {
      this.note(hz, t + 0.12 + i * 0.19, 0.16, 0.036, 0.004, 'triangle', hz * 0.94, true)
    }
  }
  playVendingDrop() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    // Coin clink + cold MILO can mechanical tumble
    this.note(2640, t, 0.14, 0.042, 0.003, 'sine', 2610, true)
    this.note(3120, t + 0.08, 0.12, 0.036, 0.003, 'sine', 3080, true)
    this.note(135, t + 0.36, 0.18, 0.095, 0.005, 'triangle', 58)
    this.note(172, t + 0.52, 0.14, 0.068, 0.005, 'triangle', 74)
  }
  playWauChime() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    // Malay Pelog pentatonic bronze gamelan shimmer
    const scale = [392, 440, 523.25, 659.25, 784, 1046.5]
    scale.forEach((f, i) => {
      this.note(f, t + i * 0.14, 2.2, 0.056, 0.015, 'sine', f * 0.997, true)
      this.note(f * 2.756, t + i * 0.14, 0.95, 0.014, 0.01, 'sine', f * 2.74, true)
    })
  }
  playEggDiscovery() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    for (const [i, f] of [587.33, 739.99, 880, 1174.66].entries()) {
      this.note(f, t + i * 0.095, 1.35, 0.052, 0.01, 'sine', f, true)
    }
  }
  dispose() {
    if (this.tickTimer !== undefined) window.clearInterval(this.tickTimer)
    try {
      this.ctx?.close()
    } catch {
      // ignore
    }
  }
  slide() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    const env = this.gain(0, this.stereo)
    const air = this.hiss(1730, 'bandpass', env, 0.81)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.058 + 0.075 * this.near, t + 0.18)
    env.gain.setTargetAtTime(0, t + 0.91, 0.133)
    air.stop(t + 1.56)
    air.onended = () => env.disconnect()
    this.note(124, t + 1.18, 0.17, 0.061, 0.004, 'triangle', 53)
  }
  brakes() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    for (const hz of [886, 1764, 2692]) {
      this.note(hz, t + 2.9, 3.84, (143 / hz) * 0.18, 1.88, 'sine', hz * 0.72)
    }
    const env = this.gain(0)
    const n = this.hiss(3100, 'bandpass', env, 1.3)
    env.gain.setTargetAtTime(0.092, t + 5.6, 0.22)
    env.gain.setTargetAtTime(0, t + 6.5, 0.26)
    n.stop(t + 8)
    n.onended = () => env.disconnect()
  }
  perspective(near: number, eye: Vector3, target: Vector3, trainX: number) {
    if (!this.enabled || !this.ctx || this.ctx.currentTime - this.lastMix < 0.05) return
    this.lastMix = this.ctx.currentTime
    this.near = near
    const underCover = eye.x > roofStart && eye.x < roofEnd && Math.abs(eye.z - valley) < halfSpan * 2 && eye.y < 8.6
    const x = eye.x - target.x,
      z = eye.z - target.z
    const dx = trainX - eye.x,
      dz = serviceTrack - eye.z
    const pan = (z * dx - x * dz) / (Math.hypot(x, z) * Math.hypot(dx, dz) + 0.001)
    this.stereo.pan.setTargetAtTime(pan * (0.28 + 0.57 * near), this.lastMix, 0.12)
    this.rainFilter.frequency.setTargetAtTime(5700 - (underCover ? 4300 : 0) * near, this.lastMix, 0.31)
  }
  move(speed: number) {
    if (!this.ctx || speed === this.speed) return
    this.speed = speed
    const t = this.ctx.currentTime
    this.train.gain.setTargetAtTime(speed > 0 ? 0.39 * Math.sin(speed * Math.PI) + 0.097 : 0, t, 0.15)
    this.motor.frequency.setTargetAtTime(71 + speed * 230, t, 0.21)
  }
}
