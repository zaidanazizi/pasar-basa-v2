import { useEffect, useRef } from 'react'
import { AudioControl } from '../../components/ui/AudioControl'
import { Button, IconButton } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { AnswerFeedback, SegmentedProgress } from '../../components/ui/Learning'
import { Panel } from '../../components/ui/Surface'
import { completedItems, missionComplete, sellerComplete, sellers } from './mission'
import type { MissionProgress } from './mission'
import type { SellerId } from './scenes'

export function SellerPanel({
  sellerId,
  mission,
  onAnswer,
  onAdvance,
  onClose,
  onResults,
}: {
  sellerId: SellerId
  mission: MissionProgress
  onAnswer: (seller: SellerId, step: number, choice: number) => void
  onAdvance: (seller: SellerId, step: number) => void
  onClose: () => void
  onResults: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const seller = sellers[sellerId]
  const tx = mission.sellers[sellerId]
  const { step } = tx
  const turn = seller.turns[step]
  const thisSellerComplete = sellerComplete(mission, sellerId)
  const allComplete = missionComplete(mission)
  const last = tx.attempts[step]?.at(-1)
  const correct = last !== undefined && last === turn?.answer
  const otherSeller = sellers[sellerId === 'bu-sari' ? 'pak-budi' : 'bu-sari']

  useEffect(() => {
    heading.current?.focus()
  }, [sellerId, step])
  useEffect(() => {
    if (correct) next.current?.focus()
  }, [correct])

  return (
    <Panel className="seller-panel" aria-labelledby="seller-title" data-complete={String(thisSellerComplete)}>
      <div className="seller-header">
        <div className="seller-identity">
          <img src={`${import.meta.env.BASE_URL}assets/market/${seller.portrait}`} alt="" width={44} height={44} />
          <div className="seller-identity-copy">
            <h2 id="seller-title" ref={heading} tabIndex={-1} className="seller-name">
              {allComplete ? 'Titipan Ibu lengkap!' : thisSellerComplete ? `Transaksi ${seller.name} selesai!` : seller.name}
            </h2>
            <p className="text-supporting seller-stall">{seller.stallLabel}</p>
          </div>
        </div>
        <div className="seller-progress">
          <SegmentedProgress label={allComplete ? 'Barang dibeli' : 'Barang dipesan'} completed={completedItems(mission).length} total={3} />
        </div>
        <IconButton
          className="seller-close"
          label="Kembali melihat kios"
          icon={<Icon name="close" />}
          data-gaze-target="interface"
          data-gaze-id={`seller:${sellerId}:close`}
          onClick={onClose}
        />
      </div>

      {thisSellerComplete ? (
        <div className="seller-complete-body">
          {allComplete ? (
            <>
              <p className="seller-complete-copy">
                Cabai dan tomat dari Bu Sari serta tiga buah pisang dari Pak Budi sudah dibeli. Semua transaksi selesai.
              </p>
              <Button
                data-gaze-target="interface"
                data-gaze-id={`seller:${sellerId}:results`}
                onClick={onResults}
              >
                Lihat hasil belajar <Icon name="arrow" />
              </Button>
            </>
          ) : (
            <>
              <p className="seller-complete-copy">
                {seller.completedSummary} Lanjutkan ke {otherSeller.stallLabel} untuk membeli {otherSeller.itemsSummary} dari{' '}
                {otherSeller.name}.
              </p>
              <Button
                data-gaze-target="interface"
                data-gaze-id={`seller:${sellerId}:continue`}
                onClick={onClose}
              >
                Lanjut menjelajah pasar <Icon name="arrow" />
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="seller-speech">
            <p className="seller-speech-line" lang="jv">{turn.line}</p>
            <p className="text-supporting seller-speech-translation">{turn.translation}</p>
            <AudioControl
              key={`${sellerId}-t${step}`}
              src={`${import.meta.env.BASE_URL}assets/market/audio/${sellerId}-t${step}.wav`}
              word={`dialog ${seller.name}`}
            />
          </div>
          <div className="seller-options" role="group" aria-labelledby="seller-goal">
            <p id="seller-goal" className="seller-goal">{turn.goal}</p>
            <div className="seller-choice-grid">
              {turn.options.map(([response], index) => (
                <Button
                  key={response}
                  variant="secondary"
                  lang="jv"
                  className="seller-choice"
                  disabled={correct}
                  data-answer-state={last === index ? (correct ? 'correct' : 'incorrect') : undefined}
                  data-gaze-target="interface"
                  data-gaze-id={`seller:${sellerId}:step:${step}:choice:${index}`}
                  onClick={() => onAnswer(sellerId, step, index)}
                >
                  {correct && last === index && <Icon name="check" size={18} />}
                  <span>{response}</span>
                </Button>
              ))}
            </div>
          </div>
          <div className="seller-footer" data-empty={String(last === undefined)}>
            <AnswerFeedback outcome={last === undefined ? null : correct ? 'correct' : 'incorrect'}>
              {last !== undefined && turn.options[last][1]}
            </AnswerFeedback>
            {correct && (
              <Button
                ref={next}
                className="seller-advance"
                data-gaze-target="interface"
                data-gaze-id={`seller:${sellerId}:step:${step}:advance`}
                onClick={() => onAdvance(sellerId, step)}
              >
                {step + 1 === seller.turns.length ? 'Selesaikan transaksi' : 'Lanjutkan'} <Icon name="arrow" />
              </Button>
            )}
          </div>
        </>
      )}
    </Panel>
  )
}
