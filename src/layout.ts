// Metres in the cutaway, with the concourse as the elevation datum.
export const streetY = -3.65
export const railY = 4.26
export const tracks = [-2.57, 8.15] as const
export const serviceTrack = tracks[1]
export const edges = [-1, 6.58] as const
export const viaductEnd = 25
export const carPitch = 10.12
export const carCenters = [-1.5, -0.5, 0.5, 1.5].map((n) => n * carPitch)
export const doorOffsets = [-carPitch / 4, carPitch / 4]
export const doorTravel = 0.74
export const cabX = carPitch * 1.5 + 5.34
export const roofStart = -20
export const roofEnd = 14.4
export const valley = (tracks[0] + tracks[1]) / 2
export const halfSpan = 3.92
export const roofHeight = (offset: number) => 4.19 + Math.sqrt(5.82 ** 2 - offset ** 2)
export const streetLamps = [-18.4, -11.91, -3.65, 11.914]
export const floodlights = [-16.43, -2.8, 13.64]
