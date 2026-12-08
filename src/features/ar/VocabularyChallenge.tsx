import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { AnswerFeedback, SegmentedProgress } from '../../components/ui/Learning'
import { Panel } from '../../components/ui/Surface'
import { challengeChoices, vocabulary } from './vocabulary'
import type { VocabularyId } from './vocabulary'

export function VocabularyChallenge({ correct, attempts, onAnswer, onComplete, onContinue, notice }: {
  correct: number; attempts?: VocabularyId[][]; onAnswer: (step: number, choice: VocabularyId) => void
  onComplete?: () => void; onContinue: () => void; notice?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [screen, setScreen] = useState(correct)
  const answered = correct > screen
  const question = vocabulary[screen]
  const options = question ? challengeChoices[question.id].map(id => vocabulary.find(item => item.id === id)!) : []
  const mistake = !answered ? attempts?.[screen]?.at(-1) : undefined

  useEffect(() => { heading.current?.focus() }, [screen])
  useEffect(() => { if (answered) next.current?.focus() }, [answered])

  return (
    <section className="vocabulary-challenge" aria-labelledby="challenge-title">
      <div className="camera-intro">
        <h1 id="challenge-title" ref={heading} tabIndex={-1} className="text-heading-screen">
          {question ? 'Ingat kosakatanya?' : 'Siap ke pasar!'}
        </h1>
        <p className="text-supporting">{question ? 'Pilih arti kata dalam bahasa Indonesia.' : 'Kamu sudah mengenali tujuh kosakata belanja dalam bahasa Jawa.'}</p>
      </div>
      {question ? <Panel className="challenge-panel" aria-labelledby="challenge-word">
        <SegmentedProgress label="Jawaban benar" completed={correct} total={vocabulary.length} />
        <h2 id="challenge-word" className="text-display" lang="jv">{question.term}</h2>
        <div className="challenge-options" role="group" aria-labelledby="challenge-word">
          {options.map(item => <Button key={item.id} variant="secondary" disabled={answered}
            data-answer-state={answered && item.id === question.id ? 'correct' : mistake === item.id ? 'incorrect' : undefined}
            onClick={() => onAnswer(screen, item.id)}>{answered && item.id === question.id && <Icon name="check" />}{item.meaning}</Button>)}
        </div>
        <AnswerFeedback outcome={answered ? 'correct' : mistake ? 'incorrect' : null}>
          {answered ? <><span lang="jv">{question.term}</span> berarti {question.meaning.toLowerCase()}.
            {question.id === 'pisang' && <> Dalam ngoko, sebut <span lang="jv">gedhang</span>. Dalam krama, sebut <span lang="jv">pisang</span>.</>}</>
            : 'Pilihan itu untuk bahan lain. Coba pilih arti yang berbeda.'}
        </AnswerFeedback>
        {answered && <Button ref={next} onClick={() => {
          const completing = screen < vocabulary.length && correct === vocabulary.length
          setScreen(correct)
          if (completing) onComplete?.()
        }}>
          {correct === vocabulary.length ? 'Selesaikan tantangan' : 'Soal berikutnya'} <Icon name="arrow" />
        </Button>}
      </Panel> : <Button size="large" onClick={onContinue}>Lanjut ke pasar <Icon name="arrow" /></Button>}
      {notice && <p className="text-supporting" role="status">{notice}</p>}
    </section>
  )
}
