export const journeyStages = [
  'welcome',
  'briefing',
  'camera-preparation',
  'ar-vocabulary',
  'vocabulary-challenge',
  'market-transition',
  'vr-exploration',
  'shopping-mission',
  'learning-results',
] as const

export type JourneyStage = (typeof journeyStages)[number]

export const initialStage = journeyStages[0]

export const stageLabels: Record<JourneyStage, string> = {
  welcome: 'Awal perjalanan',
  briefing: 'Pengarahan',
  'camera-preparation': 'Persiapan kamera',
  'ar-vocabulary': 'Kosakata AR',
  'vocabulary-challenge': 'Tantangan kosakata',
  'market-transition': 'Peralihan ke pasar',
  'vr-exploration': 'Jelajah pasar',
  'shopping-mission': 'Misi belanja',
  'learning-results': 'Hasil belajar',
}

export function isJourneyStage(value: unknown): value is JourneyStage {
  return journeyStages.some((stage) => stage === value)
}
