// R12.4 automated unit checks for multi-seller assessment, recovery, and verified hotspot invariants.
import assert from 'node:assert/strict'
import {
  completedItems,
  completedSellers,
  createFreshMission,
  dialogueAssessment,
  missionComplete,
  restoreMission,
  sellerComplete,
  sellerFirstAttemptOutcomes,
  sellers,
  totalMissionTurns,
} from '../src/features/market/mission.ts'
import { marketSpots } from '../src/features/market/scenes.ts'

function perfectAttempts(sellerId) {
  return sellers[sellerId].turns.map(t => [t.answer])
}

function wrongChoice(turn) {
  return turn.options.findIndex((_, i) => i !== turn.answer)
}

// 1. Both sellers completed perfectly
{
  const m = {
    sellers: {
      'bu-sari': { step: 4, attempts: perfectAttempts('bu-sari') },
      'pak-budi': { step: 4, attempts: perfectAttempts('pak-budi') },
    },
  }
  assert.equal(totalMissionTurns, 8)
  assert.equal(sellerComplete(m, 'bu-sari'), true)
  assert.equal(sellerComplete(m, 'pak-budi'), true)
  assert.deepEqual(completedSellers(m), ['bu-sari', 'pak-budi'])
  assert.deepEqual(completedItems(m), ['cabai', 'tomat', 'pisang'])
  assert.equal(missionComplete(m), true)
  assert.deepEqual(dialogueAssessment(m), { known: true, correct: 8, total: 8 })
}

// 2. Bu Sari perfect, Pak Budi with retry (wrong first attempt must not count as first-attempt correct)
{
  const pakAttempts = perfectAttempts('pak-budi')
  pakAttempts[1] = [wrongChoice(sellers['pak-budi'].turns[1]), sellers['pak-budi'].turns[1].answer]
  const m = {
    sellers: {
      'bu-sari': { step: 4, attempts: perfectAttempts('bu-sari') },
      'pak-budi': { step: 4, attempts: pakAttempts },
    },
  }
  assert.equal(missionComplete(m), true)
  assert.deepEqual(sellerFirstAttemptOutcomes(m, 'bu-sari'), [true, true, true, true])
  assert.deepEqual(sellerFirstAttemptOutcomes(m, 'pak-budi'), [true, false, true, true])
  assert.deepEqual(dialogueAssessment(m), { known: true, correct: 7, total: 8 })
}

// 3. Pak Budi perfect, Bu Sari with multiple retries
{
  const sariAttempts = perfectAttempts('bu-sari')
  sariAttempts[0] = [wrongChoice(sellers['bu-sari'].turns[0]), wrongChoice(sellers['bu-sari'].turns[0]), sellers['bu-sari'].turns[0].answer]
  sariAttempts[3] = [wrongChoice(sellers['bu-sari'].turns[3]), sellers['bu-sari'].turns[3].answer]
  const m = {
    sellers: {
      'bu-sari': { step: 4, attempts: sariAttempts },
      'pak-budi': { step: 4, attempts: perfectAttempts('pak-budi') },
    },
  }
  assert.equal(missionComplete(m), true)
  assert.deepEqual(sellerFirstAttemptOutcomes(m, 'bu-sari'), [false, true, true, false])
  assert.deepEqual(sellerFirstAttemptOutcomes(m, 'pak-budi'), [true, true, true, true])
  assert.deepEqual(dialogueAssessment(m), { known: true, correct: 6, total: 8 })
}

// 4. One seller completed while the other remains unfinished (must NOT complete mission)
{
  const onlySari = {
    sellers: {
      'bu-sari': { step: 4, attempts: perfectAttempts('bu-sari') },
      'pak-budi': { step: 0, attempts: [] },
    },
  }
  assert.equal(sellerComplete(onlySari, 'bu-sari'), true)
  assert.equal(sellerComplete(onlySari, 'pak-budi'), false)
  assert.deepEqual(completedSellers(onlySari), ['bu-sari'])
  assert.deepEqual(completedItems(onlySari), ['cabai', 'tomat'])
  assert.equal(missionComplete(onlySari), false)

  const onlyBudi = {
    sellers: {
      'bu-sari': { step: 0, attempts: [] },
      'pak-budi': { step: 4, attempts: perfectAttempts('pak-budi') },
    },
  }
  assert.equal(sellerComplete(onlyBudi, 'bu-sari'), false)
  assert.equal(sellerComplete(onlyBudi, 'pak-budi'), true)
  assert.deepEqual(completedSellers(onlyBudi), ['pak-budi'])
  assert.deepEqual(completedItems(onlyBudi), ['pisang'])
  assert.equal(missionComplete(onlyBudi), false)
}

// 5. Both sellers partially completed (even when all 3 items are ordered, payment turns are unfinished)
{
  const partial = {
    sellers: {
      'bu-sari': { step: 2, attempts: perfectAttempts('bu-sari').slice(0, 2) },
      'pak-budi': { step: 2, attempts: perfectAttempts('pak-budi').slice(0, 2) },
    },
  }
  assert.deepEqual(completedItems(partial), ['cabai', 'tomat', 'pisang'])
  assert.deepEqual(completedSellers(partial), [])
  assert.equal(sellerComplete(partial, 'bu-sari'), false)
  assert.equal(sellerComplete(partial, 'pak-budi'), false)
  assert.equal(missionComplete(partial), false)
}

// 6. Completion order independence: identical final attempts produce identical scores regardless of object key order
{
  const pakAttempts = perfectAttempts('pak-budi')
  pakAttempts[2] = [wrongChoice(sellers['pak-budi'].turns[2]), sellers['pak-budi'].turns[2].answer]
  const orderA = restoreMission({
    sellers: {
      'bu-sari': { step: 4, attempts: perfectAttempts('bu-sari') },
      'pak-budi': { step: 4, attempts: pakAttempts },
    },
  })
  const orderB = restoreMission({
    sellers: {
      'pak-budi': { step: 4, attempts: pakAttempts },
      'bu-sari': { step: 4, attempts: perfectAttempts('bu-sari') },
    },
  })
  assert.deepEqual(dialogueAssessment(orderA), dialogueAssessment(orderB))
  assert.deepEqual(completedItems(orderA), completedItems(orderB))
  assert.deepEqual(completedSellers(orderA), completedSellers(orderB))
  assert.equal(missionComplete(orderA), missionComplete(orderB))
}

// 7. Recovery & sanitization: extra post-correct choices trimmed, invalid first choice marks uncertainFirst, step clamped
{
  const sariRaw = perfectAttempts('bu-sari')
  sariRaw[0] = [99, sellers['bu-sari'].turns[0].answer, 1, 2] // invalid first + extra trailing after answer
  const restored = restoreMission({
    activeSeller: 'bu-sari',
    sellers: {
      'bu-sari': { step: 99, attempts: sariRaw },
      'pak-budi': { step: 3, attempts: [[wrongChoice(sellers['pak-budi'].turns[0])]] }, // inflated step with 0 passed turns
    },
  })
  assert.equal(restored.activeSeller, 'bu-sari')
  assert.deepEqual(restored.sellers['bu-sari'].attempts[0], [sellers['bu-sari'].turns[0].answer])
  assert.deepEqual(restored.sellers['bu-sari'].uncertainFirst, [0])
  assert.equal(restored.sellers['bu-sari'].step, 4)
  assert.equal(restored.sellers['pak-budi'].step, 0)
  assert.equal(sellerComplete(restored, 'bu-sari'), true)
  assert.equal(sellerComplete(restored, 'pak-budi'), false)
  assert.equal(dialogueAssessment(restored).known, false)

  // Invalid activeSeller & null mission fall back safely
  assert.deepEqual(restoreMission(null), createFreshMission())
  assert.equal(restoreMission({ activeSeller: 'unknown', sellers: {} }).activeSeller, undefined)
}

// 8. Regression guard: all 4 VR scenes and all 15 verified hotspots (11 R12.2 + 4 R12.6 vocabulary) remain intact
{
  const totalSpots = Object.values(marketSpots).reduce((sum, list) => sum + list.length, 0)
  assert.deepEqual(Object.keys(marketSpots), ['pintu', 'lorong', 'kios-sayur', 'kios-buah'])
  assert.equal(totalSpots, 15)
}

console.log('R12.4 assessment & recovery unit checks passed (8/8 groups)')
