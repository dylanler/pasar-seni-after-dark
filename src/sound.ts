import type { Vector3 } from 'three'
import { serviceTrack, valley, roofStart, roofEnd, halfSpan } from './layout'

export class Sound {
  private ctx?: AudioContext
  private bus!: GainNode
  private rain!: GainNode
  private train!: GainNode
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
  private weather = 0
  private chord = 0
  private nextChord = 0
  private nextThunder = 0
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
  ) {
    const env = this.gain(0),
      osc = this.oscillator(hz, env, kind)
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
    comp.connect(c.destination)
    this.bus = this.gain(0, comp)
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
    window.setInterval(() => this.tick(), 190)
  }
  async toggle() {
    if (!this.ctx) this.init()
    this.enabled = !this.enabled
    await this.ctx!.resume()
    this.bus.gain.setTargetAtTime(this.enabled ? 0.78 : 0, this.ctx!.currentTime, 0.21)
    this.tick()
    return this.enabled
  }
  setWeather(n: number) {
    this.weather = n
    if (this.ctx) this.rain.gain.setTargetAtTime([0.24, 0.55, 0][n], this.ctx.currentTime, 0.46)
  }
  chime() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    for (const [i, f] of [784, 988, 659.25].entries()) {
      this.note(f, t + i * 0.225, 1.03, 0.076)
      this.note(f * 2.01, t + i * 0.225, 0.596, 0.012)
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
