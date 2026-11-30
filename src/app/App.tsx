import { lazy, Suspense, useState } from 'react'
import { Icon } from '../components/ui/Icon'
import { CameraScreen } from '../features/ar/CameraScreen'
import { VocabularyChallenge } from '../features/ar/VocabularyChallenge'
import type { VocabularyId } from '../features/ar/vocabulary'
import type { VocabularyProgress } from '../features/journey/checkpoint'
import { MissionBriefing } from '../features/briefing/MissionBriefing'
import { clearCheckpoint, readCheckpoint, saveCheckpoint } from '../features/journey/checkpoint'
import { vocabulary } from '../features/ar/vocabulary'
import { LearningResults } from '../features/results/LearningResults'
import { StageBoundary } from '../features/journey/StageBoundary'
import { initialStage } from '../features/journey/stages'
import type { JourneyStage } from '../features/journey/stages'
import { WelcomeScreen } from '../features/welcome/WelcomeScreen'
import { MarketTransition } from '../features/market/MarketTransition'
import { freshMission, missionComplete, missionTurns } from '../features/market/mission'
import type { JourneyProgress } from '../features/journey/checkpoint'
import './journey.css'

const MarketExplorer = lazy(() => import('../features/market/MarketExplorer'))

export function App() {
  const [checkpoint, setCheckpoint] = useState(readCheckpoint)
  const [returningToWelcome, setReturningToWelcome] = useState(false)

  function goTo(stage: JourneyStage, progress: VocabularyProgress = checkpoint.progress,
    market: Partial<Omit<JourneyProgress, 'progress'>> = {}) {
    const next = { marketScene: checkpoint.marketScene, marketHelpSeen: checkpoint.marketHelpSeen, mission: checkpoint.mission, ...market, progress }
    const result = saveCheckpoint(stage, next)
    setReturningToWelcome(stage === initialStage)
    setCheckpoint({ stage, status: result === 'saved' ? 'restored' : result, ...next })
  }

  const mission = checkpoint.mission ?? freshMission

  function answerMission(step: number, choice: number) {
    const turn = missionTurns[step]
    const choices = mission.attempts[step] ?? []
    if (checkpoint.stage !== 'shopping-mission' || step !== mission.step || !turn?.options[choice] || choices.includes(turn.answer)) return
    const attempts = [...mission.attempts]
    attempts[step] = [...choices, choice]
    goTo('shopping-mission', checkpoint.progress, { mission: { ...mission, step, attempts } })
  }

  function confirmVocabulary(id: VocabularyId) {
    if (checkpoint.progress.completed.includes(id)) return
    goTo('ar-vocabulary', { ...checkpoint.progress, completed: [...checkpoint.progress.completed, id] })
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
    setReturningToWelcome(true)
    setCheckpoint({ stage: initialStage, progress: { completed: [], correct: 0 }, status: result === 'saved' ? 'new' : result })
    return true
  }

  const notice = checkpoint.status === 'unsupported'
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
      screen = <CameraScreen completed={checkpoint.progress.completed} onConfirm={confirmVocabulary}
        onChallenge={() => { if (checkpoint.progress.completed.length === vocabulary.length) goTo('vocabulary-challenge') }} onBack={() => goTo('briefing')}
        onTracking={() => goTo('ar-vocabulary')} notice={notice} />
      break
    case 'vocabulary-challenge':
      screen = <VocabularyChallenge correct={checkpoint.progress.correct} attempts={checkpoint.progress.attempts} notice={notice}
        onAnswer={answerVocabulary} onContinue={() => {
          if (checkpoint.progress.correct === vocabulary.length) goTo('market-transition')
        }} />
      break
    case 'market-transition':
      screen = <MarketTransition onEnter={() => goTo('vr-exploration')} onBack={() => goTo(checkpoint.progress.correct === 3 ? 'vocabulary-challenge' : 'briefing')} notice={notice} />
      break
    case 'vr-exploration':
    case 'shopping-mission':
      screen = <Suspense fallback={<p className="journey-boundary" role="status">Menyiapkan pasar…</p>}>
        <MarketExplorer initialScene={checkpoint.stage === 'shopping-mission' ? 'kios-sayur' : checkpoint.marketScene ?? 'pintu'} helpSeen={checkpoint.marketHelpSeen === true || checkpoint.stage === 'shopping-mission'}
          mission={mission} missionOpen={checkpoint.stage === 'shopping-mission'} onAnswer={answerMission}
          onAdvance={step => {
            if (checkpoint.stage === 'shopping-mission' && step === mission.step && mission.attempts[step]?.includes(missionTurns[step]?.answer)) {
              goTo('shopping-mission', checkpoint.progress, { mission: { ...mission, step: step + 1 } })
            }
          }}
          onMissionOpen={() => goTo('shopping-mission', checkpoint.progress, { marketScene: 'kios-sayur', mission })}
          onMissionClose={() => goTo('vr-exploration')}
          onResults={() => { if (missionComplete(mission)) goTo('learning-results') }}
          onScene={(marketScene, marketHelpSeen) => goTo(checkpoint.stage, checkpoint.progress, { marketScene, marketHelpSeen })}
          onExit={() => goTo('market-transition')} notice={notice} />
      </Suspense>
      break
    case 'learning-results':
      screen = <LearningResults progress={checkpoint.progress} mission={mission} onRestart={restartLearning} notice={notice} />
      break
    default:
      screen = <StageBoundary stage={checkpoint.stage} notice={notice} />
  }

  return (
    <main className="journey-page ui-ambient">
      <header className="journey-header">
        <span className="journey-brand-mark"><Icon name="book" /></span>
        <span>Pasar Basa</span>
      </header>
      {screen}
    </main>
  )
}
