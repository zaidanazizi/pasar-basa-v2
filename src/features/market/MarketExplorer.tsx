import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { marketScenes, marketSpots } from './scenes'
import type { MarketScene, MarketSpot } from './scenes'
import { createViewer } from './viewer'
import type { PanoramaViewer } from './viewer'
import { SellerPanel } from './SellerPanel'
import type { MissionProgress } from './mission'

type Detail = 'help' | Extract<MarketSpot, { kind: 'word' }>

export default function MarketExplorer({ initialScene, helpSeen, onScene, onExit, notice,
  mission, missionOpen, onMissionOpen, onMissionClose, onAnswer, onAdvance, onResults }: {
  initialScene: MarketScene; helpSeen: boolean; onScene: (scene: MarketScene, helpSeen: boolean) => void
  onExit: () => void; notice?: string
  mission: MissionProgress; missionOpen: boolean; onMissionOpen: () => void; onMissionClose: () => void
  onAnswer: (step: number, choice: number) => void; onAdvance: (step: number) => void; onResults: () => void
}) {
  const [scene, setScene] = useState(initialScene)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [detail, setDetail] = useState<Detail | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const help = useRef<HTMLButtonElement>(null)
  const viewer = useRef<PanoramaViewer | null>(null)
  const loading = useRef(true)
  const previous = useRef(initialScene)
  const callbacks = useRef({ onScene, helpSeen, onMissionOpen })

  useEffect(() => { callbacks.current = { onScene, helpSeen, onMissionOpen } }, [onScene, helpSeen, onMissionOpen])
  useEffect(() => { back.current?.focus() }, [])
  useEffect(() => {
    if (phase === 'ready' && !detail && document.activeElement === document.body) host.current?.focus()
  }, [phase, detail])

  function navigate(destination: MarketScene) {
    if (loading.current || destination === scene) return
    loading.current = true
    setPhase('loading')
    setScene(destination)
  }

  useEffect(() => {
    const container = host.current!
    const abort = new AbortController()
    const { signal } = abort
    let instance: PanoramaViewer | undefined
    let observer: ResizeObserver | undefined
    let url: string | undefined
    const timeout = window.setTimeout(fail, 20_000)

    function fail() {
      if (signal.aborted) return
      cleanup()
      setPhase('error')
    }

    function ready() {
      if (signal.aborted) return
      window.clearTimeout(timeout)
      previous.current = scene
      loading.current = false
      setPhase('ready')
      if (!callbacks.current.helpSeen) {
        help.current?.focus()
        setDetail('help')
      }
      callbacks.current.onScene(scene, true)
    }

    function cleanup() {
      if (signal.aborted) return
      abort.abort()
      window.clearTimeout(timeout)
      observer?.disconnect()
      instance?.off('load', ready)
      instance?.off('error', fail)
      instance?.destroy()
      viewer.current = null
      if (url) URL.revokeObjectURL(url)
    }

    async function load() {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}assets/market/${scene}.jpg`, { signal })
        if (!response.ok) throw new Error('Panorama unavailable')
        const image = await response.blob()
        signal.throwIfAborted()
        url = URL.createObjectURL(image)
        const preview = new Image()
        preview.src = url
        await preview.decode()
        signal.throwIfAborted()
        instance = createViewer(container, url, marketSpots[scene].map(spot => ({
          pitch: spot.pitch, yaw: spot.yaw, cssClass: 'market-hotspot',
          createTooltipFunc(node) {
            const label = spot.kind === 'route' ? `Ke ${marketScenes[spot.destination].label}`
              : spot.kind === 'word' ? `Lihat arti ${spot.term}` : 'Temui Bu Sari'
            const control = document.createElement('button')
            control.type = 'button'
            control.className = 'market-hotspot-button'
            control.setAttribute('aria-label', label)
            control.title = label
            control.textContent = spot.kind === 'route' ? '↑' : spot.kind === 'word' ? 'Aa' : '…'
            if (spot.kind === 'route') {
              const caption = document.createElement('span')
              caption.className = 'market-hotspot-caption'
              caption.textContent = label
              control.append(caption)
            }
            control.addEventListener('focus', () => {
              const bounds = control.getBoundingClientRect()
              if (bounds.left < 0 || bounds.right > container.clientWidth || bounds.top < 0 || bounds.bottom > container.clientHeight) {
                instance?.lookAt(spot.pitch, spot.yaw, undefined, false)
              }
            })
            control.addEventListener('mousedown', event => event.stopPropagation())
            control.addEventListener('touchstart', event => event.stopPropagation(), { passive: true })
            control.onclick = () => {
              if (loading.current || signal.aborted) return
              if (spot.kind === 'route') navigate(spot.destination)
              else if (spot.kind === 'word') setDetail(spot)
              else callbacks.current.onMissionOpen()
            }
            node.append(control)
          },
        })))
        viewer.current = instance
        instance.on('load', ready)
        instance.on('error', fail)
        observer = new ResizeObserver(() => instance?.resize())
        observer.observe(container)
      } catch { fail() }
    }

    void load()
    return cleanup
  }, [scene, attempt])

  function zoom(delta: number) {
    const panorama = viewer.current
    if (!panorama) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    panorama.setHfov(panorama.getHfov() + delta, reduce ? false : 130)
  }

  const routes = marketSpots[scene].filter(spot => spot.kind === 'route')
  const atStall = scene === 'kios-sayur'
  const title = detail === 'help' ? 'Cara menjelajahi pasar' : detail?.term ?? ''
  const spotDetail = detail === 'help' ? null : detail

  return (
    <section className="market-explorer" aria-label="Jelajah pasar">
      <div className="market-panorama" data-phase={phase} ref={host} tabIndex={phase === 'ready' ? 0 : -1}
        aria-label="Panorama pasar 360 derajat. Gunakan tombol panah untuk melihat sekeliling." inert={phase !== 'ready' || missionOpen} />
      <div className="market-toolbar">
        <IconButton ref={back} label={missionOpen ? 'Kembali ke kios' : 'Kembali ke pengantar pasar'} icon={<Icon name="back" />} onClick={missionOpen ? onMissionClose : onExit} />
        <h1 className="market-location" aria-live="polite">{marketScenes[phase === 'ready' ? scene : previous.current].label}</h1>
        <IconButton ref={help} label="Bantuan navigasi pasar" aria-haspopup="dialog" icon={<Icon name="help" />} onClick={() => setDetail('help')} hidden={missionOpen} />
      </div>
      {phase === 'ready' && missionOpen && <SellerPanel mission={mission} onAnswer={onAnswer} onAdvance={onAdvance}
        onClose={() => { onMissionClose(); requestAnimationFrame(() => back.current?.focus()) }} onResults={onResults} />}
      {phase === 'ready' && !missionOpen && <>
        <div className="market-zoom" role="group" aria-label="Zoom panorama">
          <IconButton label="Perbesar panorama" icon={<Icon name="plus" />} onClick={() => zoom(-10)} />
          <IconButton label="Perkecil panorama" icon={<Icon name="minus" />} onClick={() => zoom(10)} />
        </div>
        <div className="market-guidance">
          <p>{marketScenes[scene].guidance}</p>
          {notice && <p role="status" className="text-supporting">{notice}</p>}
          <nav aria-label="Lokasi terhubung">
            {routes.map((route, index) => <Button key={route.destination} size="compact"
              variant={index === 0 && !atStall ? 'primary' : 'secondary'} onClick={() => navigate(route.destination)}>
              {marketScenes[route.destination].label} <Icon name={index === 0 && !atStall ? 'arrow' : 'back'} />
            </Button>)}
            {atStall && <Button size="compact" onClick={onMissionOpen}>Temui Bu Sari <Icon name="arrow" /></Button>}
          </nav>
        </div>
      </>}
      {phase === 'loading' && <p className="market-message" role="status">Memuat panorama {marketScenes[scene].label}…</p>}
      {phase === 'error' && <div className="market-message">
        <p role="alert">Panorama {marketScenes[scene].label} belum bisa dibuka. Periksa koneksi atau akselerasi grafis browser.</p>
        <Button onClick={() => { setPhase('loading'); setAttempt(value => value + 1) }}>Coba lagi</Button>
        {scene !== previous.current && <Button variant="quiet" onClick={() => { setPhase('loading'); setScene(previous.current) }}>Kembali ke lokasi sebelumnya</Button>}
      </div>}
      <Dialog open={detail !== null} onClose={() => setDetail(null)} title={title}
        actions={<Button onClick={() => setDetail(null)}>Lanjut menjelajah</Button>}>
        {detail === 'help' && 'Seret panorama atau gunakan tombol panah pada area panorama untuk melihat sekeliling. Gunakan + dan − untuk zoom. Pilih penanda arah atau nama lokasi untuk berpindah.'}
        {spotDetail?.kind === 'word' && <><span lang="jv">{spotDetail.term}</span> berarti {spotDetail.meaning}.</>}
      </Dialog>
    </section>
  )
}
