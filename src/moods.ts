import * as T from 'three'

export type MoodId = 'monsoon' | 'ember' | 'cyber' | 'subuh'

export interface MoodPreset {
  id: MoodId
  name: string
  subtitle: string
  exposure: number
  bloom: number
  saturation: number
  fogDensity: number
  rimBoost: number
  vignette: number
  shadowTint: [number, number, number]
  highlightTint: [number, number, number]
  fogColor: [number, number, number]
  moonColor: [number, number, number]
  ambientBoost: [number, number, number]
  beamWarmth: number
}

export const MOODS: MoodPreset[] = [
  {
    id: 'monsoon',
    name: 'Monsoon Noir',
    subtitle: 'Signature KL midnight squall',
    exposure: 1.08,
    bloom: 1.06,
    saturation: 1.11,
    fogDensity: 1.0,
    rimBoost: 1.18,
    vignette: 0.86,
    shadowTint: [0.93, 1.02, 1.08],
    highlightTint: [1.08, 1.0, 0.94],
    fogColor: [0.026, 0.094, 0.178],
    moonColor: [0.24, 0.48, 0.82],
    ambientBoost: [1.0, 1.0, 1.0],
    beamWarmth: 1.0,
  },
  {
    id: 'ember',
    name: 'Petaling Ember',
    subtitle: 'Lantern crimson & humid gold',
    exposure: 1.12,
    bloom: 1.24,
    saturation: 1.16,
    fogDensity: 1.18,
    rimBoost: 1.32,
    vignette: 0.94,
    shadowTint: [0.96, 0.94, 1.02],
    highlightTint: [1.16, 0.96, 0.84],
    fogColor: [0.072, 0.044, 0.068],
    moonColor: [0.34, 0.36, 0.62],
    ambientBoost: [1.14, 0.96, 0.88],
    beamWarmth: 1.35,
  },
  {
    id: 'cyber',
    name: 'Cyber Klang',
    subtitle: 'Rain-slick KLCC neon bounce',
    exposure: 1.1,
    bloom: 1.3,
    saturation: 1.2,
    fogDensity: 1.08,
    rimBoost: 1.45,
    vignette: 0.9,
    shadowTint: [0.86, 1.04, 1.14],
    highlightTint: [1.08, 0.94, 1.06],
    fogColor: [0.018, 0.088, 0.168],
    moonColor: [0.18, 0.64, 0.98],
    ambientBoost: [0.92, 1.06, 1.16],
    beamWarmth: 0.86,
  },
  {
    id: 'subuh',
    name: 'Dawn Before Subuh',
    subtitle: '5:45 AM misty violet horizon',
    exposure: 1.18,
    bloom: 0.94,
    saturation: 1.06,
    fogDensity: 1.3,
    rimBoost: 1.15,
    vignette: 0.72,
    shadowTint: [0.96, 0.98, 1.12],
    highlightTint: [1.12, 1.04, 0.96],
    fogColor: [0.068, 0.095, 0.195],
    moonColor: [0.46, 0.56, 0.92],
    ambientBoost: [1.1, 1.08, 1.2],
    beamWarmth: 1.05,
  },
]

export interface StudioTuning {
  moodIndex: number
  exposureOffset: number
  atmosphere: number
  bloomScale: number
  feelStrength: number
  volume: number
  photoMode: boolean
}

export const defaultTuning: StudioTuning = {
  moodIndex: 0,
  exposureOffset: 0,
  atmosphere: 1.0,
  bloomScale: 1.0,
  feelStrength: 1.0,
  volume: 0.78,
  photoMode: false,
}

// Reusable scratch colors to keep mood interpolation zero-GC.
const _targetShadow = new T.Color()
const _targetHighlight = new T.Color()
const _targetFog = new T.Color()
const _targetMoon = new T.Color()
const _targetAmbient = new T.Color()

export interface MoodUniformTargets {
  exposure: { value: number }
  bloom: { value: number }
  saturation: { value: number }
  vignette: { value: number }
  shadowTint: { value: T.Color }
  highlightTint: { value: T.Color }
  fogColor: { value: T.Color }
  fogDensity: { value: number }
  rimBoost: { value: number }
  moonColor: { value: T.Color }
  ambientBoost: { value: T.Color }
  atmosphere: { value: number }
}

export function stepMoodBlend(
  tuning: StudioTuning,
  targets: MoodUniformTargets,
  dt: number,
  immediate = false,
): boolean {
  const preset = MOODS[tuning.moodIndex] ?? MOODS[0]
  const k = immediate ? 1 : 1 - Math.exp(-5.5 * dt)

  const targetExp = T.MathUtils.clamp(preset.exposure + tuning.exposureOffset, 0.65, 1.65)
  const targetBloom = preset.bloom * tuning.bloomScale
  const targetFog = preset.fogDensity * tuning.atmosphere

  _targetShadow.setRGB(preset.shadowTint[0], preset.shadowTint[1], preset.shadowTint[2])
  _targetHighlight.setRGB(preset.highlightTint[0], preset.highlightTint[1], preset.highlightTint[2])
  _targetFog.setRGB(preset.fogColor[0], preset.fogColor[1], preset.fogColor[2])
  _targetMoon.setRGB(preset.moonColor[0], preset.moonColor[1], preset.moonColor[2])
  _targetAmbient.setRGB(preset.ambientBoost[0], preset.ambientBoost[1], preset.ambientBoost[2])

  const prevExp = targets.exposure.value
  const prevBloom = targets.bloom.value
  const prevFog = targets.fogDensity.value
  const prevAtmo = targets.atmosphere.value
  const prevColorSum =
    targets.fogColor.value.r +
    targets.fogColor.value.g +
    targets.fogColor.value.b +
    targets.shadowTint.value.r

  targets.exposure.value = T.MathUtils.lerp(targets.exposure.value, targetExp, k)
  targets.bloom.value = T.MathUtils.lerp(targets.bloom.value, targetBloom, k)
  targets.saturation.value = T.MathUtils.lerp(targets.saturation.value, preset.saturation, k)
  targets.vignette.value = T.MathUtils.lerp(targets.vignette.value, preset.vignette, k)
  targets.fogDensity.value = T.MathUtils.lerp(targets.fogDensity.value, targetFog, k)
  targets.rimBoost.value = T.MathUtils.lerp(targets.rimBoost.value, preset.rimBoost, k)
  targets.atmosphere.value = T.MathUtils.lerp(targets.atmosphere.value, tuning.atmosphere, k)

  targets.shadowTint.value.lerp(_targetShadow, k)
  targets.highlightTint.value.lerp(_targetHighlight, k)
  targets.fogColor.value.lerp(_targetFog, k)
  targets.moonColor.value.lerp(_targetMoon, k)
  targets.ambientBoost.value.lerp(_targetAmbient, k)

  const newColorSum =
    targets.fogColor.value.r +
    targets.fogColor.value.g +
    targets.fogColor.value.b +
    targets.shadowTint.value.r

  return (
    Math.abs(targets.exposure.value - prevExp) > 0.0005 ||
    Math.abs(targets.bloom.value - prevBloom) > 0.0005 ||
    Math.abs(targets.fogDensity.value - prevFog) > 0.0005 ||
    Math.abs(targets.atmosphere.value - prevAtmo) > 0.0005 ||
    Math.abs(newColorSum - prevColorSum) > 0.0005
  )
}
