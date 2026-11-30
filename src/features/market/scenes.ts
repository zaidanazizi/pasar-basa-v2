export const marketScenes = {
  pintu: { label: 'Pintu Masuk', guidance: 'Masuk lewat lorong untuk menuju kios sayur.' },
  lorong: { label: 'Lorong Pasar', guidance: 'Cari kios sayur untuk mulai memenuhi titipan Ibu.' },
  'kios-sayur': { label: 'Kios Sayur', guidance: 'Kamu sudah sampai di tempat Bu Sari.' },
} as const

export type MarketScene = keyof typeof marketScenes
export type MarketSpot = { pitch: number; yaw: number } & (
  { kind: 'route'; destination: MarketScene } | { kind: 'word'; term: string; meaning: string } | { kind: 'stall' }
)

export const marketSpots: Record<MarketScene, MarketSpot[]> = {
  pintu: [{ kind: 'route', destination: 'lorong', pitch: -5.79, yaw: 15.14 }],
  lorong: [
    { kind: 'route', destination: 'kios-sayur', pitch: 3.11, yaw: 7.09 },
    { kind: 'route', destination: 'pintu', pitch: -9.99, yaw: 178.66 },
  ],
  'kios-sayur': [
    { kind: 'route', destination: 'lorong', pitch: -4.2, yaw: 85.78 },
    { kind: 'word', term: 'Lombok', meaning: 'cabai', pitch: -23.12, yaw: -45.18 },
    { kind: 'word', term: 'Tomat', meaning: 'tomat', pitch: -29.55, yaw: -28.77 },
    { kind: 'stall', pitch: -4.58, yaw: -0.80 },
  ],
}

export function isMarketScene(value: unknown): value is MarketScene {
  return typeof value === 'string' && Object.hasOwn(marketScenes, value)
}
