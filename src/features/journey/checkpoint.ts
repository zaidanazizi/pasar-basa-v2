import { initialStage, isJourneyStage } from './stages'
import type { JourneyStage } from './stages'
import { vocabulary } from '../ar/vocabulary'
import type { VocabularyId } from '../ar/vocabulary'
import { isMarketScene, sellerForScene } from '../market/scenes'
import type { MarketScene } from '../market/scenes'
import {
  completedItems,
  completedSellers,
  missionComplete,
  restoreMission,
  sellerComplete,
  sellerFirstAttemptOutcomes,
  sellerIds,
} from '../market/mission'
import type { MissionProgress } from '../market/mission'

const storageKey = 'pasar-basa:checkpoint'
const version = 1

type CheckpointStatus = 'new' | 'restored' | 'invalid' | 'unsupported' | 'unavailable'
export type VocabularyProgress = { completed: VocabularyId[]; correct: number; attempts?: VocabularyId[][] }
type Checkpoint = {
  stage: JourneyStage
  status: CheckpointStatus
  progress: VocabularyProgress
  marketScene?: MarketScene
  marketHelpSeen?: boolean
  mission?: MissionProgress
}
export type JourneyProgress = Pick<Checkpoint, 'progress' | 'marketScene' | 'marketHelpSeen' | 'mission'>
type SaveResult = 'saved' | 'unavailable' | 'unsupported'
const emptyProgress: VocabularyProgress = { completed: [], correct: 0 }

function decodeCheckpoint(raw: string | null): Checkpoint {
  if (raw === null) return { stage: initialStage, status: 'new', progress: emptyProgress }

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { stage: initialStage, status: 'invalid', progress: emptyProgress }
  }

  if (typeof data === 'object' && data !== null && 'version' in data) {
    if (typeof data.version === 'number' && data.version !== version) {
      return { stage: initialStage, status: 'unsupported', progress: emptyProgress }
    }
    if (data.version === version && 'stage' in data && isJourneyStage(data.stage)) {
      const ids: unknown[] = 'completedVocabulary' in data && Array.isArray(data.completedVocabulary) ? data.completedVocabulary : []
      const completed = vocabulary.filter(item => ids.includes(item.id)).map(item => item.id)
      const count = 'correctVocabulary' in data ? data.correctVocabulary : undefined
      const correct =
        completed.length === vocabulary.length &&
        typeof count === 'number' &&
        Number.isInteger(count) &&
        count >= 0 &&
        count <= vocabulary.length
          ? count
          : 0
      const rawAttempts = 'vocabularyAttempts' in data && Array.isArray(data.vocabularyAttempts) ? data.vocabularyAttempts : []
      const attempts = vocabulary.map((question, index): VocabularyId[] => {
        const choices: unknown = rawAttempts[index]
        if (!Array.isArray(choices) || !choices.every(choice => vocabulary.some(item => item.id === choice))) return []
        const success = choices.indexOf(question.id)
        if (index < correct) return success < 0 ? [] : choices.slice(0, success + 1)
        return index === correct && completed.length === vocabulary.length ? choices.slice(0, success < 0 ? undefined : success) : []
      })
      let mission = 'mission' in data ? restoreMission(data.mission) : undefined
      const marketScene = 'marketScene' in data && isMarketScene(data.marketScene) ? data.marketScene : undefined
      let stage = data.stage
      if (stage === 'vocabulary-challenge' && completed.length !== vocabulary.length) stage = 'ar-vocabulary'
      if (stage === 'learning-results' && (!mission || !missionComplete(mission))) {
        stage = 'vr-exploration'
        if (mission) mission = { ...mission, activeSeller: undefined }
      }
      if (stage === 'shopping-mission' && !mission?.activeSeller) {
        const inferred = marketScene ? sellerForScene(marketScene) : undefined
        if (inferred && mission) mission = { ...mission, activeSeller: inferred }
        else stage = 'vr-exploration'
      }
      return {
        stage,
        status: 'restored',
        progress: { completed, correct, attempts },
        marketScene,
        mission,
        marketHelpSeen: 'marketHelpSeen' in data && data.marketHelpSeen === true,
      }
    }
  }

  return { stage: initialStage, status: 'invalid', progress: emptyProgress }
}

export function readCheckpoint(): Checkpoint {
  try {
    return decodeCheckpoint(window.localStorage.getItem(storageKey))
  } catch {
    return { stage: initialStage, status: 'unavailable', progress: emptyProgress }
  }
}

export function saveCheckpoint(stage: JourneyStage, { progress, marketScene, marketHelpSeen, mission }: JourneyProgress): SaveResult {
  try {
    const storage = window.localStorage
    const previous = decodeCheckpoint(storage.getItem(storageKey))
    if (previous.status === 'unsupported') return 'unsupported'

    const serializedMission =
      mission && {
        activeSeller: mission.activeSeller,
        sellers: Object.fromEntries(
          sellerIds.map(id => [
            id,
            {
              ...mission.sellers[id],
              complete: sellerComplete(mission, id),
              firstAttemptCorrect: sellerFirstAttemptOutcomes(mission, id),
            },
          ]),
        ),
        completedItems: completedItems(mission),
        completedSellers: completedSellers(mission),
        complete: missionComplete(mission),
        firstAttemptCorrect: sellerIds.flatMap(id => sellerFirstAttemptOutcomes(mission, id)),
      }

    storage.setItem(
      storageKey,
      JSON.stringify({
        version,
        stage,
        completedVocabulary: progress.completed,
        correctVocabulary: progress.correct,
        vocabularyAttempts: progress.attempts,
        marketScene,
        marketHelpSeen,
        mission: serializedMission,
      }),
    )
    return 'saved'
  } catch {
    return 'unavailable'
  }
}

export function clearCheckpoint(): SaveResult {
  try {
    const storage = window.localStorage
    if (decodeCheckpoint(storage.getItem(storageKey)).status === 'unsupported') return 'unsupported'
    storage.removeItem(storageKey)
    return 'saved'
  } catch {
    return 'unavailable'
  }
}
