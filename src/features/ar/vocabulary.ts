// Index order matches the original compiled MindAR targets.
export const vocabulary = [
  { id: 'cabai', term: 'Lombok', meaning: 'Cabai' },
  { id: 'tomat', term: 'Tomat', meaning: 'Tomat' },
  { id: 'pisang', term: 'Gedhang', meaning: 'Pisang' },
] as const

export type VocabularyId = (typeof vocabulary)[number]['id']
export const arAsset = `${import.meta.env.BASE_URL}assets/ar/`
