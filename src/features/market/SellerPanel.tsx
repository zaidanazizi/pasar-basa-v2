import { useEffect, useRef } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { AnswerFeedback, SegmentedProgress } from '../../components/ui/Learning'
import { Panel } from '../../components/ui/Surface'
import { completedItems, missionComplete, missionTurns } from './mission'
import type { MissionProgress } from './mission'

export function SellerPanel({ mission, onAnswer, onAdvance, onClose, onResults }: {
  mission: MissionProgress; onAnswer: (step: number, choice: number) => void
  onAdvance: (step: number) => void; onClose: () => void; onResults: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const { step } = mission
  const turn = missionTurns[step]
  const complete = missionComplete(mission)
  const last = mission.attempts[step]?.at(-1)
  const correct = last !== undefined && last === turn?.answer
  useEffect(() => { heading.current?.focus() }, [step])
  useEffect(() => { if (correct) next.current?.focus() }, [correct])

  return (
    <Panel className="seller-panel" aria-labelledby="seller-title">
      <div className="seller-header">
        <div className="seller-identity">
          <img src={`${import.meta.env.BASE_URL}assets/market/bu-sari.webp`} alt="" width={52} height={52} />
          <div><p className="text-supporting">Kios Sayur</p><h2 id="seller-title" ref={heading} tabIndex={-1} className="text-heading-screen">
          {complete ? 'Titipan Ibu lengkap!' : 'Bu Sari'}
        </h2></div></div>
        <IconButton label="Kembali melihat kios" icon={<Icon name="close" />} onClick={onClose} />
      </div>
      <SegmentedProgress label={complete ? 'Barang dibeli' : 'Barang dipesan'} completed={completedItems(mission).length} total={3} />
      {complete ? <>
        <p>Cabai, tomat, dan tiga buah pisang sudah dibeli. Kamu juga sudah membayar dan berterima kasih kepada Bu Sari.</p>
        <Button size="large" onClick={onResults}>Lihat hasil belajar <Icon name="arrow" /></Button>
      </> : <>
        <div className="seller-speech">
          <p lang="jv">{turn.line}</p>
          <p className="text-supporting">{turn.translation}</p>
        </div>
        <div className="seller-options" role="group" aria-labelledby="seller-goal">
          <p id="seller-goal">{turn.goal}</p>
          {turn.options.map(([response], index) => <Button key={response} variant="secondary" lang="jv" disabled={correct}
            data-answer-state={last === index ? (correct ? 'correct' : 'incorrect') : undefined}
            onClick={() => onAnswer(step, index)}>{correct && last === index && <Icon name="check" />}{response}</Button>)}
        </div>
        <AnswerFeedback outcome={last === undefined ? null : correct ? 'correct' : 'incorrect'}>
          {last !== undefined && turn.options[last][1]}
        </AnswerFeedback>
        {correct && <Button ref={next} onClick={() => onAdvance(step)}>
          {step + 1 === missionTurns.length ? 'Selesaikan belanja' : 'Lanjutkan'} <Icon name="arrow" />
        </Button>}
      </>}
    </Panel>
  )
}
