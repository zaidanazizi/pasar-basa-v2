import { useId } from 'react'
import type { ReactNode } from 'react'
import { AudioControl } from './AudioControl'
import { Icon } from './Icon'
import { LearningPanel } from './Surface'

export function SegmentedProgress({ label, completed, total }: {
  label: string; completed: number; total: number
}) {
  return (
    <div className="ui-progress">
      <div className="ui-progress-label text-supporting" aria-hidden="true">
        <span>{label}</span><span>{completed} dari {total}</span>
      </div>
      <div className="ui-progress-track" role="progressbar" aria-label={label}
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}
        aria-valuetext={`${completed} dari ${total}`}>
        {Array.from({ length: total }, (_, index) => (
          <span key={index} data-complete={index < completed} aria-hidden="true" />
        ))}
      </div>
    </div>
  )
}

export function AnswerFeedback({ outcome, children }: {
  outcome: 'correct' | 'incorrect' | null; children: ReactNode
}) {
  return (
    <div className="ui-answer-status" role="status" aria-atomic="true">
      {outcome && (
        <div className="ui-feedback" data-outcome={outcome}>
          <Icon name={outcome === 'correct' ? 'checkCircle' : 'alert'} size={20} />
          <p><strong>{outcome === 'correct' ? 'Tepat!' : 'Belum tepat.'}</strong> {children}</p>
        </div>
      )}
    </div>
  )
}

export function VocabularyPanel({ term, translation, image, audio, children }: {
  term: string
  translation: string
  image?: { src: string; alt: string }
  audio?: string
  children?: ReactNode
}) {
  const titleId = useId()
  return (
    <LearningPanel className="ui-vocabulary" aria-labelledby={titleId}>
      <div className="ui-vocabulary-label">
        <span className="ui-symbol"><Icon name="book" /></span><span>Kosakata pasar</span>
      </div>
      <div className="ui-vocabulary-content">
        <div className="ui-vocabulary-word">
          <p className="text-supporting">Bahasa Jawa</p>
          <h2 id={titleId} className="text-display" lang="jv">{term}</h2>
          <p className="ui-vocabulary-translation">{translation}</p>
        </div>
        {image && <div className="ui-vocabulary-visual"><img src={image.src} alt={image.alt} /></div>}
      </div>
      {audio && <AudioControl key={audio} src={audio} word={term} />}
      {children}
    </LearningPanel>
  )
}
