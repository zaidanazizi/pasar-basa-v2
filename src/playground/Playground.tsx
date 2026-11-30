import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Icon } from '../components/ui/Icon'
import { AnswerFeedback, SegmentedProgress, VocabularyPanel } from '../components/ui/Learning'
import { AmbientBackground, Panel } from '../components/ui/Surface'
import { Instruction, LoadingState, RecoveryState } from '../components/ui/UtilityState'
import gedhangImage from './media/gedhang.jpg'
import gedhangAudio from './media/gedhang.mp3'

const answers = ['Pisang', 'Cabai', 'Tomat'] as const
type Answer = (typeof answers)[number]

export function Playground() {
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [cameraLoading, setCameraLoading] = useState(false)
  const [cameraChecked, setCameraChecked] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const cameraButton = useRef<HTMLButtonElement>(null)
  const firstAnswer = useRef<HTMLButtonElement>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function tryCamera() {
    if (cameraLoading) return
    setCameraLoading(true)
    timer.current = window.setTimeout(() => {
      setCameraLoading(false)
      setCameraChecked(true)
    }, 1150)
  }

  function retryCamera() {
    cameraButton.current?.focus()
    tryCamera()
  }

  function resetExercise() {
    setAnswer(null)
    firstAnswer.current?.focus()
  }

  const outcome = answer === null ? null : answer === 'Cabai' ? 'correct' : 'incorrect'

  return (
    <AmbientBackground className="playground">
      <header className="playground-header playground-width">
        <span className="playground-brand"><span className="ui-symbol"><Icon name="book" /></span>Pasar Basa</span>
        <span className="text-supporting">Pratinjau pengembangan</span>
      </header>

      <main className="playground-main playground-width">
        <div className="playground-intro">
          <h1 className="text-display">Ruang uji komponen</h1>
          <p className="text-body">Coba kosakata, umpan balik, dan kontrol untuk perjalanan belajar di pasar.</p>
        </div>

        <div className="playground-feature">
          <VocabularyPanel term="Gedhang" translation="Pisang" audio={gedhangAudio}
            image={{ src: gedhangImage, alt: 'Satu buah pisang kuning' }} />
          <Panel className="playground-exercise" aria-labelledby="exercise-heading">
            <div className="playground-exercise-heading">
              <h2 id="exercise-heading" className="text-heading-section">Latihan singkat</h2>
              <Button variant="quiet" size="compact" disabled={answer === null} onClick={resetExercise}>Reset latihan</Button>
            </div>
            <SegmentedProgress label="Kemajuan latihan" completed={outcome === 'correct' ? 3 : 2} total={3} />
            <div className="playground-question">
              <fieldset>
                <legend className="text-heading-screen">Apa arti <span lang="jv">lombok</span>?</legend>
                <div className="playground-answers">
                  {answers.map((choice, index) => (
                    <Button key={choice} variant="secondary" className="playground-answer"
                      ref={index === 0 ? firstAnswer : undefined}
                      aria-pressed={answer === choice}
                      data-answer={answer === choice ? outcome ?? undefined : undefined}
                      onClick={() => setAnswer(choice)}>
                      {choice}
                      {answer === choice && <Icon name={outcome === 'correct' ? 'check' : 'close'} />}
                    </Button>
                  ))}
                </div>
              </fieldset>
              <div className="playground-feedback">
                {outcome === null && <p className="text-supporting">Pilih satu jawaban.</p>}
                <AnswerFeedback outcome={outcome}>
                  {outcome === 'correct' ? 'Lombok berarti cabai.' : 'Pilih arti yang lain.'}
                </AnswerFeedback>
              </div>
            </div>
          </Panel>
        </div>

        <section className="playground-camera" aria-labelledby="camera-heading">
          <div>
            <h2 id="camera-heading" className="text-heading-screen">Simulasi kamera</h2>
            <p className="text-supporting">Uji petunjuk, pemuatan, dan pemulihan saat kamera belum tersedia.</p>
          </div>
          <Panel className="playground-camera-panel" aria-label="Kontrol dan status kamera">
            <div className="playground-camera-controls">
              <Instruction title="Siapkan penanda">Taruh penanda di tempat terang dan arahkan kamera ke penanda.</Instruction>
              <div className="playground-actions">
                <Button ref={cameraButton} className="playground-camera-button" size="large"
                  onClick={tryCamera} busyLabel={cameraLoading ? 'Menyiapkan kamera…' : undefined}>
                  Siapkan kamera <Icon name="arrow" />
                </Button>
                <Button variant="secondary" aria-haspopup="dialog" onClick={() => setHelpOpen(true)}>Lihat petunjuk</Button>
              </div>
              <p className="ui-visually-hidden" role="status">
                {cameraChecked && !cameraLoading ? 'Kamera belum terhubung. Periksa izin kamera, lalu coba lagi.' : ''}
              </p>
            </div>
            <div className="playground-camera-state">
              {cameraLoading
                ? <LoadingState title="Menyiapkan kamera">Pemeriksaan kamera sedang berjalan.</LoadingState>
                : <RecoveryState title="Kamera belum terhubung" retry={retryCamera}>Periksa izin kamera di browser, lalu coba lagi.</RecoveryState>}
            </div>
          </Panel>
        </section>

        <section className="playground-ambience" aria-labelledby="ambient-heading">
          <h2 id="ambient-heading" className="text-heading-screen">Suasana belajar</h2>
          <div className="playground-ambience-grid">
            <AmbientBackground tone="garden" className="playground-ambient-example">
              <div><h3 className="text-heading-section">Temukan kosakata</h3><p className="text-supporting">Nuansa hijau dan krem.</p></div>
            </AmbientBackground>
            <AmbientBackground tone="harvest" className="playground-ambient-example">
              <div><h3 className="text-heading-section">Masuk ke pasar</h3><p className="text-supporting">Nuansa emas dan terakota.</p></div>
            </AmbientBackground>
          </div>
        </section>
      </main>

      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} title="Petunjuk kamera"
        actions={<Button onClick={() => setHelpOpen(false)}>Mengerti</Button>}>
        Gunakan ruangan yang terang. Tunjukkan satu penanda setiap kali, dan beri jarak agar seluruh penanda terlihat.
      </Dialog>
    </AmbientBackground>
  )
}
