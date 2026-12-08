// Index order matches the compiled 7-target MindAR targets.mind file (0..6).
// `span` (meters) on R12.2.1 expanded items is used by the dev-only scale comparison harness.
// Note: `bayam` intentionally loads `parsley-bunch.glb` as a documented visual leafy-bunch stand-in,
// not a botanically accurate spinach model.
export const vocabulary = [
  { id: 'cabai', term: 'Lombok', meaning: 'Cabai', model: 'cabai.glb' },
  { id: 'tomat', term: 'Tomat', meaning: 'Tomat', model: 'tomat.glb' },
  { id: 'pisang', term: 'Gedhang', meaning: 'Pisang', model: 'pisang.glb' },
  { id: 'bawang-merah', term: 'Brambang', meaning: 'Bawang merah', span: 0.13, model: 'bawang-merah.glb' },
  { id: 'bawang-putih', term: 'Bawang', meaning: 'Bawang putih', span: 0.13, model: 'bawang-putih.glb' },
  { id: 'kentang', term: 'Kenthang', meaning: 'Kentang', span: 0.2, model: 'kentang.glb' },
  { id: 'bayam', term: 'Bayem', meaning: 'Bayam', span: 0.25, model: 'parsley-bunch.glb' },
] as const

export type VocabularyId = (typeof vocabulary)[number]['id']

// R12.2.1 / R12.5 expanded vegetable models with real-world spans for dev scale comparison.
export const expandedVocabulary = [
  vocabulary[3],
  vocabulary[4],
  vocabulary[5],
  vocabulary[6],
] as const

// Deterministic 3-option sets per vocabulary question (target + two plausible distractors).
export const challengeChoices: Record<VocabularyId, readonly [VocabularyId, VocabularyId, VocabularyId]> = {
  cabai: ['cabai', 'tomat', 'pisang'],
  tomat: ['cabai', 'tomat', 'kentang'],
  pisang: ['bayam', 'pisang', 'tomat'],
  'bawang-merah': ['bawang-merah', 'bawang-putih', 'cabai'],
  'bawang-putih': ['bawang-merah', 'bawang-putih', 'kentang'],
  kentang: ['tomat', 'kentang', 'bayam'],
  bayam: ['pisang', 'bawang-merah', 'bayam'],
}

export const arAsset = `${import.meta.env.BASE_URL}assets/ar/`
