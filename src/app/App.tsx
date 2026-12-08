import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { CelebrationBurst } from '../components/ui/CelebrationBurst'
import type { CelebrationEvent, CelebrationTier } from '../components/ui/CelebrationBurst'
import { CameraScreen } from '../features/ar/CameraScreen'
import { VocabularyChallenge } from '../features/ar/VocabularyChallenge'
import type { VocabularyId } from '../features/ar/vocabulary'
import { SoundProvider } from '../features/audio/SoundContext'
import type { JourneyProgress, VocabularyProgress } from '../features/journey/checkpoint'
import { MissionBriefing } from '../features/briefing/MissionBriefing'
import { clearCheckpoint, readCheckpoint, saveCheckpoint } from '../features/journey/checkpoint'
import { vocabulary } from '../features/ar/vocabulary'
import { LearningResults } from '../features/results/LearningResults'
import { StageBoundary } from '../features/journey/StageBoundary'
import { initialStage } from '../features/journey/stages'
import type { JourneyStage } from '../features/journey/stages'
import { WelcomeScreen } from '../features/welcome/WelcomeScreen'
import { MarketTransition } from '../features/market/MarketTransition'
import { createFreshMission, missionComplete, sellerComplete, sellers } from '../features/market/mission'
import type { MissionProgress } from '../features/market/mission'
import type { SellerId } from '../features/market/scenes'
import './journey.css'

const MarketExplorer = lazy(() => import('../features/market/MarketExplorer'))

export function App() {
  const [checkpoint, setCheckpoint] = useState(readCheckpoint)
  const [returningToWelcome, setReturningToWelcome] = useState(false)
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null)
  const celebrationSeq = useRef(0)

  const triggerCelebration = useCallback((tier: CelebrationTier) => {
    celebrationSeq.current += 1
    setCelebration({ id: celebrationSeq.current, tier })
  }, [])

  const clearCelebration = useCallback((id: number) => {
    setCelebration(current => (current?.id === id ? null : current))
  }, [])

  function goTo(
    stage: JourneyStage,
    progress: VocabularyProgress = checkpoint.progress,
    market: Partial<Omit<JourneyProgress, 'progress'>> = {},
  ) {
    const next = {
      marketScene: checkpoint.marketScene,
      marketHelpSeen: checkpoint.marketHelpSeen,
      mission: checkpoint.mission,
      ...market,
      progress,
    }
    const result = saveCheckpoint(stage, next)
    setReturningToWelcome(stage === initialStage)
    setCheckpoint({ stage, status: result === 'saved' ? 'restored' : result, ...next })
  }

  const mission = checkpoint.mission ?? createFreshMission()

  function answerMission(seller: SellerId, step: number, choice: number) {
    const sellerTx = mission.sellers[seller]
    const turn = sellers[seller].turns[step]
    const choices = sellerTx.attempts[step] ?? []
    if (
      checkpoint.stage !== 'shopping-mission' ||
      mission.activeSeller !== seller ||
      step !== sellerTx.step ||
      !turn?.options[choice] ||
      choices.includes(turn.answer)
    ) {
      return
    }
    const attempts = [...sellerTx.attempts]
    attempts[step] = [...choices, choice]
    goTo('shopping-mission', checkpoint.progress, {
      mission: {
        ...mission,
        activeSeller: seller,
        sellers: { ...mission.sellers, [seller]: { ...sellerTx, step, attempts } },
      },
    })
  }

  function advanceMission(seller: SellerId, step: number) {
    const sellerTx = mission.sellers[seller]
    const turn = sellers[seller].turns[step]
    if (
      checkpoint.stage !== 'shopping-mission' ||
      mission.activeSeller !== seller ||
      step !== sellerTx.step ||
      !turn ||
      !sellerTx.attempts[step]?.includes(turn.answer)
    ) {
      return
    }
    const nextMission: MissionProgress = {
      ...mission,
      activeSeller: seller,
      sellers: { ...mission.sellers, [seller]: { ...sellerTx, step: step + 1 } },
    }
    const wasSellerComplete = sellerComplete(mission, seller)
    const isNowSellerComplete = sellerComplete(nextMission, seller)
    const wasMissionComplete = missionComplete(mission)
    const isNowMissionComplete = missionComplete(nextMission)

    goTo('shopping-mission', checkpoint.progress, { mission: nextMission })

    if (!wasMissionComplete && isNowMissionComplete) {
      triggerCelebration('finale')
    } else if (!wasSellerComplete && isNowSellerComplete) {
      triggerCelebration('milestone')
    }
  }

  function confirmVocabulary(id: VocabularyId) {
    if (checkpoint.progress.completed.includes(id)) return
    const prevCount = checkpoint.progress.completed.length
    const nextCompleted = [...checkpoint.progress.completed, id]
    goTo('ar-vocabulary', { ...checkpoint.progress, completed: nextCompleted })
    if (prevCount < vocabulary.length && nextCompleted.length === vocabulary.length) {
      triggerCelebration('milestone')
    }
  }

  function startLearning() {
    const latest = readCheckpoint()
    if (latest.stage !== initialStage) {
      setCheckpoint(latest)
      return
    }

    goTo('briefing')
  }

  function answerVocabulary(step: number, choice: VocabularyId) {
    const progress = checkpoint.progress
    if (checkpoint.stage !== 'vocabulary-challenge' || step !== progress.correct || !vocabulary[step]) return
    const attempts = Array.from({ length: step + 1 }, (_, index) => progress.attempts?.[index] ?? [])
    attempts[step] = [...attempts[step], choice]
    goTo('vocabulary-challenge', { ...progress, attempts, correct: step + Number(vocabulary[step].id === choice) })
  }

  function restartLearning() {
    const result = clearCheckpoint()
    if (result !== 'saved' && checkpoint.status !== result) return false
    setCelebration(null)
    setReturningToWelcome(true)
    setCheckpoint({ stage: initialStage, progress: { completed: [], correct: 0 }, status: result === 'saved' ? 'new' : result })
    return true
  }

  function handleBrandHome(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    if (checkpoint.stage === initialStage) {
      window.scrollTo({ top: 0 })
      return
    }
    setCelebration(null)
    goTo(initialStage)
  }

  const notice =
    checkpoint.status === 'unsupported'
      ? 'Titik lanjut dari versi lain tetap tersimpan.'
      : checkpoint.status === 'invalid'
        ? 'Titik lanjut sebelumnya tidak dapat dibaca.'
        : checkpoint.status === 'unavailable' && checkpoint.stage !== initialStage
          ? 'Browser ini tidak dapat menyimpan titik lanjut.'
          : undefined

  let screen
  switch (checkpoint.stage) {
    case initialStage:
      screen = <WelcomeScreen onStart={startLearning} notice={notice} focusStart={returningToWelcome} />
      break
    case 'briefing':
      screen = <MissionBriefing onBack={() => goTo(initialStage)} onContinue={() => goTo('camera-preparation')} notice={notice} />
      break
    case 'camera-preparation':
    case 'ar-vocabulary':
      screen = (
        <CameraScreen
          completed={checkpoint.progress.completed}
          onConfirm={confirmVocabulary}
          onChallenge={() => {
            if (checkpoint.progress.completed.length === vocabulary.length) goTo('vocabulary-challenge')
          }}
          onBack={() => goTo('briefing')}
          onTracking={() => goTo('ar-vocabulary')}
          notice={notice}
        />
      )
      break
    case 'vocabulary-challenge':
      screen = (
        <VocabularyChallenge
          correct={checkpoint.progress.correct}
          attempts={checkpoint.progress.attempts}
          notice={notice}
          onAnswer={answerVocabulary}
          onComplete={() => triggerCelebration('milestone')}
          onContinue={() => {
            if (checkpoint.progress.correct === vocabulary.length) goTo('market-transition')
          }}
        />
      )
      break
    case 'market-transition':
      screen = (
        <MarketTransition
          onEnter={() => goTo('vr-exploration')}
          onBack={() => goTo(checkpoint.progress.correct === vocabulary.length ? 'vocabulary-challenge' : 'briefing')}
          notice={notice}
        />
      )
      break
    case 'vr-exploration':
    case 'shopping-mission': {
      const activeSeller = checkpoint.stage === 'shopping-mission' ? mission.activeSeller : undefined
      const initialScene = activeSeller ? sellers[activeSeller].scene : checkpoint.marketScene ?? 'pintu'
      screen = (
        <Suspense fallback={<p className="journey-boundary" role="status">Menyiapkan pasar…</p>}>
          <MarketExplorer
            initialScene={initialScene}
            helpSeen={checkpoint.marketHelpSeen === true || Boolean(activeSeller)}
            mission={mission}
            activeSeller={activeSeller}
            onAnswer={answerMission}
            onAdvance={advanceMission}
            onMissionOpen={seller =>
              goTo('shopping-mission', checkpoint.progress, {
                marketScene: sellers[seller].scene,
                mission: { ...mission, activeSeller: seller },
              })
            }
            onMissionClose={() =>
              goTo('vr-exploration', checkpoint.progress, {
                mission: { ...mission, activeSeller: undefined },
              })
            }
            onResults={() => {
              if (missionComplete(mission)) {
                goTo('learning-results', checkpoint.progress, {
                  mission: { ...mission, activeSeller: undefined },
                })
              }
            }}
            onScene={(marketScene, marketHelpSeen) => goTo(checkpoint.stage, checkpoint.progress, { marketScene, marketHelpSeen })}
            onExit={() => goTo('market-transition')}
            notice={notice}
          />
        </Suspense>
      )
      break
    }
    case 'learning-results':
      screen = <LearningResults progress={checkpoint.progress} mission={mission} onRestart={restartLearning} notice={notice} />
      break
    default:
      screen = <StageBoundary stage={checkpoint.stage} notice={notice} />
  }

  return (
    <SoundProvider stage={checkpoint.stage}>
      <main className="journey-page ui-ambient">
        <header className="journey-header">
          <button
            type="button"
            className="journey-brand"
            aria-label="Pasar Basa, kembali ke beranda"
            aria-current={checkpoint.stage === initialStage ? 'page' : undefined}
            onClick={handleBrandHome}
          >
            Pasar Basa
          </button>
        </header>
        {screen}
      </main>
      <CelebrationBurst event={celebration} onComplete={clearCelebration} />
    </SoundProvider>
  )
}
