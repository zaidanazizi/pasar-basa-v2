import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Surface'
import { Dialog } from '../../components/ui/Dialog'
import { SegmentedProgress, VocabularyPanel } from '../../components/ui/Learning'
import { CameraError, requestCamera, stopCamera } from './camera'
import type { CameraIssue } from './camera'
import type { ModelPose } from './session'
import { arAsset, vocabulary } from './vocabulary'
import type { VocabularyId } from './vocabulary'
import './camera.css'

const recovery: Record<CameraIssue, string> = {
  denied: 'Izinkan kamera di pengaturan situs, lalu coba lagi.',
  unavailable: 'Sambungkan kamera atau periksa pengaturan perangkat, lalu coba lagi.',
  busy: 'Tutup aplikasi atau tab lain yang memakai kamera. Jika ada permintaan izin yang masih terbuka, selesaikan dulu.',
  unsupported: 'Buka Pasar Basa lewat HTTPS atau localhost di browser yang mendukung kamera.',
  timeout: 'Kamera atau pelacak belum siap. Selesaikan permintaan izin jika masih terbuka, lalu coba lagi.',
  targets: 'Berkas penanda kartu gagal dimuat. Periksa koneksi, lalu coba lagi.',
  models: 'Model 3D gagal dimuat. Periksa koneksi, lalu coba lagi.',
  engine: 'Pelacak kartu gagal berjalan. Pastikan akselerasi grafis browser aktif, lalu coba lagi.',
}

type View = { phase: 'prepare' | 'loading' } | { phase: 'error'; issue: CameraIssue }
  | { phase: 'tracking' }
const neutralPose = { angle: 0, zoom: 1 }

export function CameraScreen({ onBack, onTracking, onConfirm, onChallenge, completed, notice }: {
  onBack: () => void; onTracking: () => void; onConfirm: (id: VocabularyId) => void
  onChallenge: () => void; completed: VocabularyId[]; notice?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const attempt = useRef<AbortController | null>(null)
  const [view, setView] = useState<View>({ phase: 'prepare' })
  const [tracked, setTracked] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [help, setHelp] = useState(false)
  const [pose, setPose] = useState<ModelPose>(neutralPose)
  const dismissed = useRef<number | null>(null)
  const updateModel = useRef<((index: number, pose: ModelPose) => void) | null>(null)
  const scanHeading = useRef<HTMLHeadingElement>(null)
  const allDone = completed.length === vocabulary.length
  const current = selected === null ? undefined : vocabulary[selected]
  const isLive = selected !== null && selected === tracked
  const active = view.phase === 'loading' || view.phase === 'tracking'

  useEffect(() => {
    heading.current?.focus()
    return () => attempt.current?.abort()
  }, [])

  useEffect(() => {
    if (view.phase === 'tracking') scanHeading.current?.focus()
  }, [view.phase])

  function stop() {
    attempt.current?.abort()
    attempt.current = null
    updateModel.current = null
    setTracked(null)
    setHelp(false)
  }

  function changePose(next: ModelPose) {
    if (selected === null) return
    updateModel.current?.(selected, next)
    setPose(next)
  }

  function beginChallenge() {
    stop()
    onChallenge()
  }

  async function activate() {
    const player = video.current
    const surface = viewport.current
    if (attempt.current || !player || !surface) return
    setSelected(null)
    dismissed.current = null
    setPose(neutralPose)
    const controller = new AbortController()
    attempt.current = controller
    const { signal } = controller
    setView({ phase: 'loading' })

    function fail(issue: CameraIssue) {
      if (signal.aborted) return
      stop()
      setView({ phase: 'error', issue })
      heading.current?.focus()
    }

    function resumeManually() {
      stop()
      setView({ phase: 'prepare' })
    }

    const timeout = window.setTimeout(() => fail('timeout'), 30_000)
    function stopWhenHidden() {
      if (document.visibilityState === 'hidden') resumeManually()
    }
    document.addEventListener('visibilitychange', stopWhenHidden, { signal })
    window.addEventListener('pagehide', resumeManually, { signal })
    signal.addEventListener('abort', () => window.clearTimeout(timeout), { once: true })

    try {
      const stream = await requestCamera(signal)
      if (signal.aborted) stopCamera(stream)
      signal.throwIfAborted()
      signal.addEventListener('abort', () => {
        stopCamera(stream)
        player.pause()
        player.srcObject = null
      }, { once: true })
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => fail('unavailable'), { signal })
      }
      player.srcObject = stream
      await player.play()
      signal.throwIfAborted()
      if (!player.videoWidth || !player.videoHeight) throw new CameraError('unavailable')

      const { startTracking } = await import('./session')
      signal.throwIfAborted()
      updateModel.current = await startTracking({ viewport: surface, video: player, signal,
        onTarget: index => {
          if (signal.aborted) return
          setTracked(index)
          if (index !== null && index !== dismissed.current) {
            dismissed.current = null
            setSelected(previous => previous ?? index)
          }
        },
        onError: () => fail('engine'),
      })
      signal.throwIfAborted()
      window.clearTimeout(timeout)
      setView({ phase: 'tracking' })
      onTracking()
    } catch (error) {
      fail(error instanceof CameraError ? error.issue : 'engine')
    }
  }

  function closeVocabulary() {
    if (selected !== null) updateModel.current?.(selected, neutralPose)
    setPose(neutralPose)
    dismissed.current = selected
    setSelected(tracked !== selected ? tracked : null)
    scanHeading.current?.focus()
  }

  const tracking = view.phase === 'tracking'

  return (
    <section className="camera-stage" aria-labelledby={tracking ? 'scan-title' : 'camera-title'} data-active={active} data-tracking={tracking}>
      <div hidden={!active} className="camera-view" ref={viewport} aria-hidden="true">
        <video ref={video} muted playsInline />
      </div>
      {tracking ? <>
        <div className="ar-toolbar">
          <IconButton label="Kembali ke persiapan kamera" icon={<Icon name="back" />} onClick={() => { stop(); setView({ phase: 'prepare' }); requestAnimationFrame(() => heading.current?.focus()) }} />
          <SegmentedProgress label="Kosakata dipelajari" completed={completed.length} total={vocabulary.length} />
          <IconButton label="Bantuan pemindaian" icon={<Icon name="help" />} onClick={() => setHelp(true)} />
        </div>
        {!current && !allDone && <div className="ar-scan-guide" aria-hidden="true" />}
        <div className="ar-scan-status" data-ready={allDone && !current}>
          <h1 id="scan-title" ref={scanHeading} tabIndex={-1}>{current ? 'Amati dan kenali' : allDone ? 'Tujuh kosakata sudah dipelajari' : 'Pindai kartu belajar'}</h1>
          <p role="status">{current ? (isLive ? `Kartu ${current.meaning} terdeteksi.` : 'Arahkan kembali kartunya untuk melihat model.') : allDone ? 'Uji pemahamanmu sebelum ke pasar.' : 'Arahkan satu kartu ke kamera.'}</p>
          {allDone && !current && <Button onClick={beginChallenge}>Mulai tantangan <Icon name="arrow" /></Button>}
        </div>
        {current ? <div className="ar-word-panel">
          <VocabularyPanel term={current.term} translation={`Artinya ${current.meaning.toLowerCase()}`} audio={`${arAsset}${current.id}.wav`}>
            <div className="ar-model-controls" role="group" aria-label="Kontrol model 3D">
              <IconButton label="Putar model" icon={<Icon name="rotate" />} disabled={!isLive}
                onClick={() => changePose({ ...pose, angle: (pose.angle + 30) % 360 })} />
              <IconButton label="Perbesar model" icon={<Icon name="plus" />} disabled={!isLive || pose.zoom >= 1.4}
                onClick={() => changePose({ ...pose, zoom: Math.min(1.4, pose.zoom + 0.15) })} />
              <IconButton label="Perkecil model" icon={<Icon name="minus" />} disabled={!isLive || pose.zoom <= 0.7}
                onClick={() => changePose({ ...pose, zoom: Math.max(0.7, pose.zoom - 0.15) })} />
              <IconButton label="Reset model" icon={<Icon name="reset" />} disabled={!isLive}
                onClick={() => changePose(neutralPose)} />
            </div>
            <Button onClick={() => { onConfirm(current.id); closeVocabulary() }}>
              {completed.includes(current.id) ? 'Kembali memindai' : 'Sudah paham'} <Icon name="check" />
            </Button>
            {!completed.includes(current.id) && <Button variant="quiet" size="compact" onClick={closeVocabulary}>Tutup kosakata</Button>}
          </VocabularyPanel>
        </div> : !allDone && tracked !== null && <div className="ar-next">
          <Button variant="secondary" onClick={() => setSelected(tracked)}>Lihat kosakata lagi</Button>
        </div>}
        <Dialog open={help} onClose={() => setHelp(false)} title="Bantuan pemindaian"
          actions={<Button onClick={() => setHelp(false)}>Kembali memindai</Button>}>
          Gunakan satu kartu dalam cahaya yang cukup. Jika kartu sulit terbaca, ubah jaraknya. Kamu bisa membaca dan mendengarkan kata meski kartu keluar dari kamera.
        </Dialog>
      </> : <>
      <div className="camera-intro">
        <h1 id="camera-title" className="text-display" ref={heading} tabIndex={-1}>
          Siapkan kameramu.
        </h1>
        <p className="text-body">Gunakan kamera untuk menemukan nama bahan belanja dalam bahasa Jawa. Gambar kamera diproses di perangkatmu.</p>
      </div>
      <Panel className="camera-panel" aria-labelledby="camera-panel-title">
        {!active && <>
          <span className="camera-symbol"><Icon name="camera" size={24} /></span>
          <div>
            <h2 id="camera-panel-title" className="text-heading-section">Siapkan kartu belajar</h2>
            <p className="text-supporting">Arahkan satu kartu belajar ke kamera di tempat terang. Jika belum terbaca, ubah jarak kartu.</p>
          </div>
        </>}
        {active && <h2 id="camera-panel-title" className="text-heading-section">Pratinjau kamera</h2>}
        {view.phase === 'loading' && <p role="status">Menyiapkan kamera dan pelacak kartu…</p>}
      </Panel>
      <div className="camera-actions">
        {view.phase === 'error' && <p role="alert" className="camera-recovery">{recovery[view.issue]}</p>}
        <div className="camera-buttons">
          <IconButton label="Kembali ke misi" icon={<Icon name="back" />} onClick={() => { stop(); onBack() }} />
          {active
            ? <Button size="large" onClick={() => { stop(); setView({ phase: 'prepare' }); heading.current?.focus() }}>
                Batalkan
              </Button>
            : <Button size="large" onClick={() => void activate()}>
                <Icon name="camera" /> {view.phase === 'error' ? 'Coba lagi' : 'Aktifkan kamera'}
              </Button>}
          {!active && allDone && <Button variant="secondary" onClick={beginChallenge}>Mulai tantangan</Button>}
        </div>
        {notice && <p role="status" className="text-supporting">{notice}</p>}
      </div>
      </>}
    </section>
  )
}
