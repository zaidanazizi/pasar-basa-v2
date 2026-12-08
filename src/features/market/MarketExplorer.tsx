import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, IconButton } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { GazeCursor } from '../../components/ui/GazeCursor'
import { GazeReticle } from '../../components/ui/GazeReticle'
import { Icon } from '../../components/ui/Icon'
import { SoundControl } from '../../components/ui/SoundControl'
import { marketScenes, marketSpots, sellerDialogueView, sellerForScene } from './scenes'
import type { MarketScene, MarketSpot, SellerId } from './scenes'
import { createViewer } from './viewer'
import type { PanoramaViewer } from './viewer'
import { SellerPanel } from './SellerPanel'
import { createGazeOrientationController } from './gazeOrientation'
import type { GazeOrientationController, OrientationAvailability, OrientationSnapshot } from './gazeOrientation'
import { useGazeDwell } from './useGazeDwell'
import { useInterfaceGazeCursor } from './useInterfaceGaze'
import { missionComplete, sellerComplete, sellers } from './mission'
import type { MissionProgress } from './mission'

type Detail = 'help' | Extract<MarketSpot, { kind: 'word' }>
type HotspotMount = { key: string; spot: MarketSpot; node: HTMLElement }

const sceneOrder: MarketScene[] = ['pintu', 'lorong', 'kios-sayur', 'kios-buah']

function spotKey(scene: MarketScene, spot: MarketSpot, index: number) {
  if (spot.kind === 'route') return `${scene}:route:${spot.destination}`
  if (spot.kind === 'word') return `${scene}:word:${spot.term}`
  return `${scene}:seller:${spot.seller}:${index}`
}

function marketGuidance(scene: MarketScene, mission: MissionProgress) {
  if (missionComplete(mission)) {
    return 'Semua titipan Ibu sudah dibeli. Kamu siap melihat hasil belajar.'
  }
  const buSariDone = sellerComplete(mission, 'bu-sari')
  const pakBudiDone = sellerComplete(mission, 'pak-budi')
  switch (scene) {
    case 'pintu':
      return 'Masuk lewat lorong untuk menuju kios sayur dan kios buah.'
    case 'lorong':
      return buSariDone
        ? 'Lewati Kios Sayur untuk menuju Kios Buah milik Pak Budi.'
        : 'Cari Kios Sayur untuk membeli cabai dan tomat dari Bu Sari.'
    case 'kios-sayur':
      return buSariDone
        ? 'Transaksi Bu Sari selesai. Lanjutkan ke Kios Buah untuk menemui Pak Budi.'
        : 'Pilih Ngobrol dengan Bu Sari untuk memesan cabai dan tomat.'
    case 'kios-buah':
      return pakBudiDone
        ? 'Transaksi Pak Budi selesai. Kembali ke Kios Sayur untuk menemui Bu Sari.'
        : 'Pilih Ngobrol dengan Pak Budi untuk memesan tiga buah pisang.'
  }
}

function recommendedRoute(scene: MarketScene, mission: MissionProgress): MarketScene | undefined {
  if (missionComplete(mission)) return undefined
  const buSariDone = sellerComplete(mission, 'bu-sari')
  const pakBudiDone = sellerComplete(mission, 'pak-budi')
  switch (scene) {
    case 'pintu':
      return 'lorong'
    case 'lorong':
      return 'kios-sayur'
    case 'kios-sayur':
      return buSariDone && !pakBudiDone ? 'kios-buah' : undefined
    case 'kios-buah':
      return pakBudiDone && !buSariDone ? 'kios-sayur' : undefined
  }
}

function orientationFallbackCopy(
  ownership: OrientationSnapshot['ownership'],
  availability: OrientationAvailability,
): string | null {
  if (ownership === 'panorama') return 'Sensor gerak aktif. Arahkan pandangan untuk menatap tombol.'
  if (ownership === 'interface') return 'Sensor gerak siap untuk panel antarmuka.'
  switch (availability) {
    case 'permission-required':
      return 'Izinkan sensor gerak untuk menoleh otomatis, atau geser panorama secara manual.'
    case 'permission-denied':
      return 'Izin sensor gerak ditolak. Gunakan sentuhan, tetikus, atau tombol panah.'
    case 'insecure-context':
      return 'Sensor gerak memerlukan koneksi HTTPS. Gunakan sentuhan, tetikus, atau tombol panah.'
    case 'unsupported':
    case 'sensor-unavailable':
      return 'Sensor gerak tidak tersedia di perangkat ini. Geser panorama atau gunakan tombol panah.'
    default:
      return null
  }
}

export default function MarketExplorer({
  initialScene,
  helpSeen,
  onScene,
  onExit,
  notice,
  mission,
  activeSeller,
  onMissionOpen,
  onMissionClose,
  onAnswer,
  onAdvance,
  onResults,
}: {
  initialScene: MarketScene
  helpSeen: boolean
  onScene: (scene: MarketScene, helpSeen: boolean) => void
  onExit: () => void
  notice?: string
  mission: MissionProgress
  activeSeller?: SellerId
  onMissionOpen: (seller: SellerId) => void
  onMissionClose: () => void
  onAnswer: (seller: SellerId, step: number, choice: number) => void
  onAdvance: (seller: SellerId, step: number) => void
  onResults: () => void
}) {
  const [scene, setScene] = useState(initialScene)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [hotspots, setHotspots] = useState<HotspotMount[]>([])
  const [gazeEnabled, setGazeEnabled] = useState(false)
  const [recenterCount, setRecenterCount] = useState(0)
  const orientationControllerRef = useRef<GazeOrientationController | null>(null)
  if (!orientationControllerRef.current) {
    orientationControllerRef.current = createGazeOrientationController()
  }
  const [orientation, setOrientation] = useState<OrientationSnapshot>(() =>
    orientationControllerRef.current!.getSnapshot(),
  )
  const host = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const help = useRef<HTMLButtonElement>(null)
  const viewer = useRef<PanoramaViewer | null>(null)
  const loading = useRef(true)
  const pointerDown = useRef(false)
  const previous = useRef(initialScene)
  const callbacks = useRef({ onScene, helpSeen })
  const missionOpen = Boolean(activeSeller)

  useEffect(() => {
    callbacks.current = { onScene, helpSeen }
  }, [onScene, helpSeen])

  useEffect(() => {
    let controller = orientationControllerRef.current
    if (!controller) {
      controller = createGazeOrientationController()
      orientationControllerRef.current = controller
    }
    const unsubscribe = controller.subscribe(setOrientation)
    setOrientation(controller.getSnapshot())
    return () => {
      unsubscribe()
      controller.dispose()
      orientationControllerRef.current = null
    }
  }, [])

  useEffect(() => {
    const controller = orientationControllerRef.current
    if (!controller) return

    const syncOwnership = () => {
      if (!gazeEnabled || document.hidden || phase === 'loading') {
        controller.deactivate()
        return
      }
      if (missionOpen || detail !== null || phase === 'error') {
        controller.enterInterface()
        return
      }
      void controller.enterPanorama()
    }

    syncOwnership()

    const handleVisibilityChange = () => {
      syncOwnership()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [gazeEnabled, phase, missionOpen, detail, scene, orientation.permissionGranted])
  useEffect(() => {
    back.current?.focus()
  }, [])
  useEffect(() => {
    if (phase === 'ready' && !detail && !missionOpen && document.activeElement === document.body) {
      host.current?.focus()
    }
  }, [phase, detail, missionOpen])

  useEffect(() => {
    if (phase !== 'ready') return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!activeSeller) {
      if (window.innerHeight > window.innerWidth && viewer.current && viewer.current.getHfov() < 80) {
        viewer.current.setHfov(90, reduce ? false : 300)
      }
      return
    }
    const portrait = window.innerHeight > window.innerWidth
    const preset = sellerDialogueView[activeSeller]
    if (portrait) {
      viewer.current?.lookAt(preset.portrait.pitch, preset.portrait.yaw, preset.portrait.hfov, reduce ? false : 450)
    } else {
      viewer.current?.lookAt(preset.desktop.pitch, preset.desktop.yaw, undefined, reduce ? false : 450)
    }
  }, [phase, activeSeller])

  function navigate(destination: MarketScene) {
    if (loading.current || destination === scene) return
    loading.current = true
    setHotspots([])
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
    const mounts: HotspotMount[] = []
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
      if (instance) {
        orientationControllerRef.current?.attachViewer(instance)
      }
      setHotspots([...mounts])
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
      setHotspots([])
      observer?.disconnect()
      instance?.off('load', ready)
      instance?.off('error', fail)
      if (instance) {
        orientationControllerRef.current?.detachViewer(instance)
      }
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
        instance = createViewer(
          container,
          url,
          marketSpots[scene].map((spot, index) => ({
            pitch: spot.pitch,
            yaw: spot.yaw,
            cssClass: 'market-hotspot',
            createTooltipFunc(node) {
              mounts.push({ key: spotKey(scene, spot, index), spot, node })
            },
          })),
          marketScenes[scene].initialView,
        )
        viewer.current = instance
        instance.on('load', ready)
        instance.on('error', fail)
        observer = new ResizeObserver(() => instance?.resize())
        observer.observe(container)
      } catch {
        fail()
      }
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

  function closeSellerPanel() {
    onMissionClose()
    requestAnimationFrame(() => back.current?.focus())
  }

  function markPointerDown(event: { stopPropagation: () => void }) {
    event.stopPropagation()
    pointerDown.current = true
    requestAnimationFrame(() => {
      pointerDown.current = false
    })
  }

  function keepHotspotInView(spot: MarketSpot, control: HTMLButtonElement) {
    if (pointerDown.current) return
    const container = host.current
    if (!container) return
    const pnlm = control.closest<HTMLElement>('.pnlm-container')
    const shifted = Boolean(
      container.scrollLeft || container.scrollTop || pnlm?.scrollLeft || pnlm?.scrollTop,
    )
    if (shifted) {
      container.scrollTo(0, 0)
      pnlm?.scrollTo(0, 0)
    }
    const bounds = control.getBoundingClientRect()
    const hostBounds = container.getBoundingClientRect()
    if (
      shifted ||
      bounds.left < hostBounds.left ||
      bounds.right > hostBounds.right ||
      bounds.top < hostBounds.top ||
      bounds.bottom > hostBounds.bottom
    ) {
      viewer.current?.lookAt(spot.pitch, spot.yaw, undefined, false)
    }
  }

  function handleGazeToggle() {
    const next = !gazeEnabled
    setGazeEnabled(next)
    const controller = orientationControllerRef.current
    if (!controller) return
    if (!next) {
      controller.deactivate()
      return
    }
    // On browsers requiring DeviceOrientationEvent.requestPermission(), invoke directly from this click gesture.
    if (controller.getSnapshot().availability === 'permission-required') {
      void controller.requestPermission()
    }
  }

  function handleRequestOrientationPermission() {
    const controller = orientationControllerRef.current
    if (!controller) return
    void controller.requestPermission()
  }

  function activateSpot(spot: MarketSpot) {
    if (loading.current) return
    if (spot.kind === 'route') navigate(spot.destination)
    else if (spot.kind === 'word') setDetail(spot)
    else onMissionOpen(spot.seller)
  }

  const routes = marketSpots[scene].filter((spot): spot is Extract<MarketSpot, { kind: 'route' }> => spot.kind === 'route')
  const localSeller = sellerForScene(scene)
  const localSellerDone = localSeller ? sellerComplete(mission, localSeller) : false
  const allComplete = missionComplete(mission)
  const primaryDestination = recommendedRoute(scene, mission)
  const title = detail === 'help' ? 'Cara menjelajahi pasar' : detail?.term ?? ''
  const spotDetail = detail === 'help' ? null : detail
  const interfaceSurfaceOpen = missionOpen || detail !== null || phase === 'error'
  const panoramaGazeActive = gazeEnabled && phase === 'ready' && !missionOpen && detail === null
  const interfaceGazeActive = gazeEnabled && interfaceSurfaceOpen && orientation.ownership === 'interface'
  const gazeMode = interfaceGazeActive ? 'interface' : 'panorama'
  const sellerStep = activeSeller ? mission.sellers[activeSeller].step : -1
  const detailKey = detail === 'help' ? 'help' : detail ? detail.term : 'none'
  const gazeContextKey = `${scene}:${phase}:${gazeMode}:${activeSeller ?? 'none'}:${sellerStep}:${detailKey}:${orientation.screenAngle}:${recenterCount}`

  const interfaceCursor = useInterfaceGazeCursor({
    controller: orientationControllerRef.current,
    active: interfaceGazeActive,
    contextKey: gazeContextKey,
    screenAngle: orientation.screenAngle,
    calibrated: orientation.calibrated,
  })

  const gaze = useGazeDwell({
    enabled: gazeEnabled,
    active: panoramaGazeActive || interfaceGazeActive,
    mode: gazeMode,
    contextKey: gazeContextKey,
    getPoint: interfaceGazeActive ? interfaceCursor.getPoint : undefined,
  })
  const orientationMessage = gazeEnabled
    ? orientationFallbackCopy(orientation.ownership, orientation.availability)
    : null

  function handleRecenter() {
    orientationControllerRef.current?.recenter()
    interfaceCursor.resetCursorToCenter()
    setRecenterCount(count => count + 1)
  }

  return (
    <section
      className="market-explorer"
      aria-label="Jelajah pasar"
      data-orientation-ownership={orientation.ownership}
      data-orientation-availability={orientation.availability}
    >
      <div
        className="market-panorama"
        data-phase={phase}
        ref={host}
        tabIndex={phase === 'ready' ? 0 : -1}
        aria-label="Panorama pasar 360 derajat. Gunakan tombol panah untuk melihat sekeliling."
        inert={phase !== 'ready' || missionOpen}
      />
      {phase === 'ready' &&
        !missionOpen &&
        hotspots.map(({ key, spot, node }) => {
          if (spot.kind === 'route') {
            const label = `Ke ${marketScenes[spot.destination].label}`
            return createPortal(
              <button
                type="button"
                className="market-hotspot-control market-hotspot-route"
                data-hotspot-kind="route"
                data-gaze-target="panorama"
                data-gaze-id={key}
                aria-label={label}
                title={label}
                onFocus={event => keepHotspotInView(spot, event.currentTarget)}
                onPointerDown={markPointerDown}
                onMouseDown={markPointerDown}
                onTouchStart={markPointerDown}
                onClick={() => activateSpot(spot)}
              >
                <span className="market-hotspot-badge" aria-hidden="true">
                  <Icon name="arrowUp" size={20} />
                </span>
                <span className="market-hotspot-label">{label}</span>
              </button>,
              node,
              key,
            )
          }

          if (spot.kind === 'word') {
            const label = `Lihat arti ${spot.term}`
            return createPortal(
              <button
                type="button"
                className="market-hotspot-control market-hotspot-word"
                data-hotspot-kind="word"
                data-word={spot.term}
                data-gaze-target="panorama"
                data-gaze-id={key}
                aria-label={label}
                title={`${label} (${spot.meaning})`}
                onFocus={event => keepHotspotInView(spot, event.currentTarget)}
                onPointerDown={markPointerDown}
                onMouseDown={markPointerDown}
                onTouchStart={markPointerDown}
                onClick={() => activateSpot(spot)}
              >
                <span className="market-hotspot-badge" aria-hidden="true">
                  <img
                    className="market-hotspot-art"
                    src={`${import.meta.env.BASE_URL}assets/produce/${spot.vocabularyId}.svg`}
                    alt=""
                    width={25}
                    height={18}
                  />
                </span>
                <span className="market-hotspot-word-copy">
                  <span className="market-hotspot-term" lang="jv">
                    {spot.term}
                  </span>
                  <span className="market-hotspot-meta">Kosakata</span>
                </span>
              </button>,
              node,
              key,
            )
          }

          const done = sellerComplete(mission, spot.seller)
          const sellerName = sellers[spot.seller].name
          const visibleLabel = done ? `${sellerName} selesai` : `Ngobrol dengan ${sellerName}`
          const ariaLabel = done ? `Transaksi dengan ${sellerName} selesai` : visibleLabel

          return createPortal(
            <button
              type="button"
              className="market-hotspot-control market-hotspot-seller"
              data-hotspot-kind="seller"
              data-seller={spot.seller}
              data-completed={String(done)}
              data-gaze-target="panorama"
              data-gaze-id={key}
              aria-label={ariaLabel}
              title={ariaLabel}
              onFocus={event => keepHotspotInView(spot, event.currentTarget)}
              onPointerDown={markPointerDown}
              onMouseDown={markPointerDown}
              onTouchStart={markPointerDown}
              onClick={() => activateSpot(spot)}
            >
              <span className="market-hotspot-badge" aria-hidden="true">
                <Icon name={done ? 'checkCircle' : 'chat'} size={20} />
              </span>
              <span className="market-hotspot-label">{visibleLabel}</span>
            </button>,
            node,
            key,
          )
        })}
      <div className="market-toolbar">
        <IconButton
          ref={back}
          label={missionOpen ? 'Kembali ke kios' : 'Kembali ke pengantar pasar'}
          icon={<Icon name="back" />}
          onClick={missionOpen ? closeSellerPanel : onExit}
        />
        <h1 className="market-location" aria-live="polite">
          {marketScenes[phase === 'ready' ? scene : previous.current].label}
        </h1>
        <div className="market-toolbar-actions">
          <IconButton
            className="market-gaze-toggle"
            label={gazeEnabled ? 'Nonaktifkan mode tatap' : 'Aktifkan mode tatap'}
            aria-pressed={gazeEnabled}
            data-active={gazeEnabled ? 'true' : undefined}
            icon={<Icon name="gaze" />}
            onClick={handleGazeToggle}
            hidden={missionOpen}
          />
          {gazeEnabled && orientation.ownership === 'interface' && detail === null && (
            <IconButton
              className="market-gaze-recenter"
              label="Pusatkan ulang sensor"
              icon={<Icon name="reset" />}
              onClick={handleRecenter}
            />
          )}
          <SoundControl />
          <IconButton
            ref={help}
            label="Bantuan navigasi pasar"
            aria-haspopup="dialog"
            icon={<Icon name="help" />}
            onClick={() => setDetail('help')}
            hidden={missionOpen}
          />
        </div>
      </div>
      {panoramaGazeActive && <GazeReticle phase={gaze.phase} progress={gaze.progress} />}
      {interfaceGazeActive && detail === null && (
        <GazeCursor ref={interfaceCursor.bindCursorElement} phase={gaze.phase} progress={gaze.progress} />
      )}
      {phase === 'ready' && activeSeller && (
        <SellerPanel
          sellerId={activeSeller}
          mission={mission}
          onAnswer={onAnswer}
          onAdvance={onAdvance}
          onClose={closeSellerPanel}
          onResults={onResults}
        />
      )}
      {phase === 'ready' && !missionOpen && (
        <>
          <div className="market-zoom" role="group" aria-label="Zoom panorama">
            <IconButton label="Perbesar panorama" icon={<Icon name="plus" />} onClick={() => zoom(-10)} />
            <IconButton label="Perkecil panorama" icon={<Icon name="minus" />} onClick={() => zoom(10)} />
          </div>
          <div className="market-guidance">
            <p>{marketGuidance(scene, mission)}</p>
            {notice && (
              <p role="status" className="text-supporting">
                {notice}
              </p>
            )}
            {orientationMessage && (
              <div className="market-orientation-status" role="status">
                <span>{orientationMessage}</span>
                {orientation.availability === 'permission-required' && (
                  <Button size="compact" variant="secondary" onClick={handleRequestOrientationPermission}>
                    Izinkan sensor
                  </Button>
                )}
              </div>
            )}
            <nav aria-label="Lokasi terhubung">
              {routes.map(route => {
                const isPrimary = route.destination === primaryDestination
                const isForward = sceneOrder.indexOf(route.destination) > sceneOrder.indexOf(scene)
                const showForward = isForward || isPrimary
                return (
                  <Button
                    key={route.destination}
                    size="compact"
                    variant={isPrimary ? 'primary' : 'secondary'}
                    onClick={() => navigate(route.destination)}
                  >
                    {!showForward && <Icon name="back" />}
                    {marketScenes[route.destination].label}
                    {showForward && <Icon name="arrow" />}
                  </Button>
                )
              })}
              {localSeller && !localSellerDone && (
                <Button size="compact" variant="quiet" onClick={() => onMissionOpen(localSeller)}>
                  <Icon name="chat" size={18} /> Ngobrol dengan {sellers[localSeller].name}
                </Button>
              )}
              {localSeller && localSellerDone && (
                <Button
                  size="compact"
                  variant="quiet"
                  className="market-guidance-seller"
                  data-completed="true"
                  onClick={() => onMissionOpen(localSeller)}
                >
                  <Icon name="checkCircle" size={18} /> {sellers[localSeller].name} selesai
                </Button>
              )}
              {allComplete && (
                <Button size="compact" onClick={onResults}>
                  Lihat hasil belajar <Icon name="arrow" />
                </Button>
              )}
            </nav>
          </div>
        </>
      )}
      {phase === 'loading' && (
        <p className="market-message" role="status">
          Memuat panorama {marketScenes[scene].label}…
        </p>
      )}
      {phase === 'error' && (
        <div className="market-message">
          <p role="alert">Panorama {marketScenes[scene].label} belum bisa dibuka. Periksa koneksi atau akselerasi grafis browser.</p>
          <Button
            data-gaze-target="interface"
            data-gaze-id="market:error:retry"
            onClick={() => {
              setPhase('loading')
              setAttempt(value => value + 1)
            }}
          >
            Coba lagi
          </Button>
          {scene !== previous.current && (
            <Button
              variant="quiet"
              data-gaze-target="interface"
              data-gaze-id="market:error:previous"
              onClick={() => {
                setPhase('loading')
                setScene(previous.current)
              }}
            >
              Kembali ke lokasi sebelumnya
            </Button>
          )}
        </div>
      )}
      <Dialog
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={title}
        closeGazeId="market:dialog:close"
        overlay={
          interfaceGazeActive && detail !== null ? (
            <GazeCursor ref={interfaceCursor.bindCursorElement} phase={gaze.phase} progress={gaze.progress} />
          ) : null
        }
        actions={
          <Button
            data-gaze-target="interface"
            data-gaze-id="market:dialog:continue"
            onClick={() => setDetail(null)}
          >
            Lanjut menjelajah
          </Button>
        }
      >
        {detail === 'help' &&
          'Seret panorama atau gunakan tombol panah pada area panorama untuk melihat sekeliling. Gunakan + dan − untuk zoom. Pilih panah arah untuk berpindah lokasi, label kosakata bergambar untuk melihat arti bahan, dan tombol hijau untuk mengobrol dengan penjual.'}
        {spotDetail?.kind === 'word' && (
          <>
            <span lang="jv">{spotDetail.term}</span> berarti {spotDetail.meaning}.
            {spotDetail.registerNote && <> {spotDetail.registerNote}</>}
          </>
        )}
      </Dialog>
    </section>
  )
}
