import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Surface'
import { vocabulary } from '../ar/vocabulary'
import type { VocabularyProgress } from '../journey/checkpoint'
import { completedItems, dialogueAssessment } from '../market/mission'
import type { MissionProgress } from '../market/mission'
import './results.css'

export function LearningResults({
  progress,
  mission,
  onRestart,
  notice,
}: {
  progress: VocabularyProgress
  mission: MissionProgress
  onRestart: () => boolean
  notice?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const [confirming, setConfirming] = useState(false)
  const [restartFailed, setRestartFailed] = useState(false)
  const learned = vocabulary.filter(item => progress.completed.includes(item.id))
  const vocabularyKnown = vocabulary.every((_, index) => progress.attempts?.[index]?.length)
  const vocabularyCorrect = vocabulary.filter((item, index) => progress.attempts?.[index]?.[0] === item.id).length
  const dialogue = dialogueAssessment(mission)

  useEffect(() => {
    heading.current?.focus()
  }, [])
  useEffect(() => {
    if (confirming) cancel.current?.focus()
  }, [confirming])

  return (
    <section className="results-screen" aria-labelledby="results-title">
      <div className="results-intro">
        <span className="results-success"><Icon name="check" size={24} /></span>
        <h1 id="results-title" ref={heading} tabIndex={-1} lang="jv" className="text-display">Misi rampung!</h1>
        <p>Kamu berhasil memenuhi titipan Ibu.</p>
      </div>
      <Panel className="results-panel" aria-labelledby="results-summary">
        <h2 id="results-summary" className="text-heading-section">Ringkasan belajar</h2>
        <dl className="results-completion">
          <div><dt>Kosakata dipelajari</dt><dd>{learned.length} dari {vocabulary.length}</dd></div>
          <div><dt>Jenis barang dibeli</dt><dd>{completedItems(mission).length} dari 3</dd></div>
        </dl>
        <div className="results-accuracy">
          <h3>Benar pada percobaan pertama</h3>
          <dl>
            <div><dt>Tantangan kosakata</dt><dd>{vocabularyKnown ? `${vocabularyCorrect} dari ${vocabulary.length}` : 'Data tidak tersedia'}</dd></div>
            <div><dt>Percakapan di pasar</dt><dd>{dialogue.known ? `${dialogue.correct} dari ${dialogue.total}` : 'Data tidak tersedia'}</dd></div>
          </dl>
        </div>
        {learned.length > 0 && (
          <div className="results-recap">
            <h3>Kosakata yang kamu pelajari</h3>
            <dl>
              {learned.map(item => (
                <div key={item.id} data-note={item.id === 'pisang' || undefined}>
                  <dt>
                    <img src={`${import.meta.env.BASE_URL}assets/produce/${item.id}.svg`} alt="" width={36} height={25} />
                    <span lang="jv">{item.term}</span>
                  </dt>
                  <dd>
                    {item.id === 'pisang' ? (
                      <>Pisang · <span lang="jv">gedhang</span> (ngoko), <span lang="jv">pisang</span> (krama)</>
                    ) : (
                      item.meaning
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Panel>
      <Button size="large" aria-haspopup="dialog" onClick={() => { setRestartFailed(false); setConfirming(true) }}>
        Belajar lagi <Icon name="rotate" />
      </Button>
      {notice && <p role="status" className="text-supporting">{notice}</p>}
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Mulai sesi baru?"
        actions={
          <>
            <Button ref={cancel} variant="secondary" onClick={() => setConfirming(false)}>Batal</Button>
            <Button onClick={() => { if (!onRestart()) setRestartFailed(true) }}>Mulai lagi</Button>
          </>
        }
      >
        Progres dan hasil dari sesi ini akan dihapus.
        {restartFailed && <p role="alert">Progres belum bisa dihapus. Coba lagi atau kembali ke hasil belajar.</p>}
      </Dialog>
    </section>
  )
}
