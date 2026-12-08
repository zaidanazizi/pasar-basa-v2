import type { VocabularyId } from '../ar/vocabulary'

export type SellerId = 'bu-sari' | 'pak-budi'

export const marketScenes = {
  pintu: { label: 'Pintu Masuk', initialView: { yaw: 0, pitch: 5 } },
  lorong: { label: 'Lorong Pasar', initialView: { yaw: 0, pitch: 5 } },
  'kios-sayur': { label: 'Kios Sayur', initialView: { yaw: 0, pitch: 5 } },
  'kios-buah': { label: 'Kios Buah', initialView: { yaw: 24, pitch: -5 } },
} as const

// Verified seller-facing dialogue camera angles: keep each seller's face and stall framed above the bottom panel.
export const sellerDialogueView: Record<
  SellerId,
  { desktop: { pitch: number; yaw: number }; portrait: { pitch: number; yaw: number; hfov: number } }
> = {
  'bu-sari': {
    desktop: { pitch: -14, yaw: -1 },
    portrait: { pitch: -24, yaw: -1, hfov: 58 },
  },
  'pak-budi': {
    desktop: { pitch: -20, yaw: 18 },
    portrait: { pitch: -30, yaw: 16, hfov: 52 },
  },
}

export type MarketScene = keyof typeof marketScenes

export type MarketSpot = { pitch: number; yaw: number } & (
  | { kind: 'route'; destination: MarketScene }
  | { kind: 'word'; vocabularyId: VocabularyId; term: string; meaning: string; registerNote?: string }
  | { kind: 'seller'; seller: SellerId }
)

export const marketSpots: Record<MarketScene, MarketSpot[]> = {
  pintu: [{ kind: 'route', destination: 'lorong', pitch: -5.79, yaw: 15.14 }],
  lorong: [
    { kind: 'route', destination: 'kios-sayur', pitch: 3.11, yaw: 7.09 },
    { kind: 'route', destination: 'pintu', pitch: -9.99, yaw: 178.66 },
  ],
  'kios-sayur': [
    { kind: 'route', destination: 'kios-buah', pitch: -1.76, yaw: -90.8 },
    { kind: 'route', destination: 'lorong', pitch: -4.2, yaw: 85.78 },
    { kind: 'word', vocabularyId: 'cabai', term: 'Lombok', meaning: 'cabai', pitch: -23.12, yaw: -45.18 },
    { kind: 'word', vocabularyId: 'tomat', term: 'Tomat', meaning: 'tomat', pitch: -29.55, yaw: -28.77 },
    { kind: 'word', vocabularyId: 'bawang-merah', term: 'Brambang', meaning: 'bawang merah', pitch: -31.5, yaw: -1.5 },
    { kind: 'word', vocabularyId: 'bawang-putih', term: 'Bawang', meaning: 'bawang putih', pitch: -30.5, yaw: 24.2 },
    { kind: 'word', vocabularyId: 'kentang', term: 'Kenthang', meaning: 'kentang', pitch: -16.5, yaw: -44.8 },
    { kind: 'word', vocabularyId: 'bayam', term: 'Bayem', meaning: 'bayam', pitch: -11.0, yaw: 43.5 },
    { kind: 'seller', seller: 'bu-sari', pitch: -4.58, yaw: -0.8 },
  ],
  'kios-buah': [
    { kind: 'route', destination: 'kios-sayur', pitch: -2.09, yaw: -161.0 },
    {
      kind: 'word',
      vocabularyId: 'pisang',
      term: 'Gedhang',
      meaning: 'pisang',
      registerNote: 'Gedhang adalah bentuk ngoko, sedangkan pisang adalah bentuk krama.',
      pitch: -21.83,
      yaw: 39.76,
    },
    { kind: 'seller', seller: 'pak-budi', pitch: -19.11, yaw: 15.12 },
  ],
}

export function isMarketScene(value: unknown): value is MarketScene {
  return typeof value === 'string' && Object.hasOwn(marketScenes, value)
}

export function sellerForScene(scene: MarketScene): SellerId | undefined {
  const spot = marketSpots[scene].find(
    (entry): entry is Extract<MarketSpot, { kind: 'seller' }> => entry.kind === 'seller',
  )
  return spot?.seller
}
