// Device orientation ownership controller and screen-compensated sample foundation for Pasar Basa VR.
// Phase 2A (with iOS permission-safe correction):
// - Strategy A ('app-owned', permission-gated browsers such as iOS Safari):
//   The application is the sole owner of the deviceorientation listener in BOTH panorama and
//   interface modes, requesting permission at most once from a trusted user gesture and NEVER
//   calling Pannellum startOrientation(). In panorama mode, verified quaternion samples drive
//   the active viewer via lookAt(pitch, yaw, undefined, false).
// - Strategy B ('pannellum-builtin', browsers without requestPermission APIs such as Android Chrome):
//   Pannellum owns orientation in panorama mode via its synchronous startOrientation()/stopOrientation()
//   API, while the application owns a single deviceorientation listener strictly in interface mode.

export type OrientationOwnership = 'inactive' | 'panorama' | 'interface'

export type OrientationStrategy = 'app-owned' | 'pannellum-builtin'

export type OrientationAvailability =
  | 'unsupported'
  | 'insecure-context'
  | 'permission-required'
  | 'permission-denied'
  | 'sensor-unavailable'
  | 'ready'

export type PermissionOutcome = 'granted' | 'denied' | 'error'

export type OrientationViewerAdapter = {
  isOrientationSupported: () => boolean
  startOrientation: () => void
  stopOrientation: () => void
  isOrientationActive: () => boolean
  lookAt: (pitch: number, yaw: number, hfov: number | undefined, duration: number | false) => void
  getYaw?: () => number
  getPitch?: () => number
}

export type InterfaceCalibrationConfig = {
  // Provisional half-range angles (degrees) for mapping relative head tilt to [-1, 1].
  // NOT yet validated on physical iOS/Android devices; tune during device QA in Phase 2B.
  maxYawDeg: number
  maxPitchDeg: number
  deadzoneDeg: number
  // Provisional pitch bounds matching viewer.ts (minPitch: -75, maxPitch: 85).
  minPanoramaPitchDeg: number
  maxPanoramaPitchDeg: number
}

export const DEFAULT_INTERFACE_CALIBRATION: Readonly<InterfaceCalibrationConfig> = {
  maxYawDeg: 24,
  maxPitchDeg: 18,
  deadzoneDeg: 1.5,
  minPanoramaPitchDeg: -75,
  maxPanoramaPitchDeg: 85,
}

export type NormalizedOrientationSample = {
  timestamp: number
  screenAngle: number
  deltaYawDeg: number
  deltaPitchDeg: number
  deltaRollDeg: number
  normalizedX: number
  normalizedY: number
}

export type OrientationSnapshot = {
  strategy: OrientationStrategy
  ownership: OrientationOwnership
  availability: OrientationAvailability
  permissionGranted: boolean
  hasValidSample: boolean
  calibrated: boolean
  screenAngle: number
  latestSample: NormalizedOrientationSample | null
  lastError: string | null
}

type DeviceOrientationCtor = {
  requestPermission?: () => Promise<'granted' | 'denied' | string>
}

export type OrientationEnvironment = {
  isSecureContext: () => boolean
  hasDeviceOrientationEvent: () => boolean
  hasRequestPermission: () => boolean
  requestPermission: () => Promise<'granted' | 'denied' | string>
  hasDeviceMotionRequestPermission: () => boolean
  getScreenAngle: () => number
  addDeviceOrientationListener: (listener: (event: DeviceOrientationEvent) => void) => void
  removeDeviceOrientationListener: (listener: (event: DeviceOrientationEvent) => void) => void
  addScreenOrientationListener: (listener: () => void) => () => void
  now: () => number
}

type Quaternion = {
  w: number
  x: number
  y: number
  z: number
}

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI
const SQRT_HALF = Math.SQRT1_2

function multiplyQuaternions(a: Quaternion, b: Quaternion): Quaternion {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y,
    y: a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z,
    z: a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x,
  }
}

function normalizeQuaternion(q: Quaternion): Quaternion {
  const norm = Math.hypot(q.w, q.x, q.y, q.z)
  if (!Number.isFinite(norm) || norm === 0) {
    return { w: 1, x: 0, y: 0, z: 0 }
  }
  return { w: q.w / norm, x: q.x / norm, y: q.y / norm, z: q.z / norm }
}

function conjugateQuaternion(q: Quaternion): Quaternion {
  return { w: q.w, x: -q.x, y: -q.y, z: -q.z }
}

// Mirrors Pannellum 2.5.7's Tait-Bryan Z-X'-Y'' quaternion conversion (pannellum.js lines 1553-1583)
// so world/screen reference conventions remain consistent between panorama and interface modes.
export function computeScreenCompensatedQuaternion(
  alphaDeg: number,
  betaDeg: number,
  gammaDeg: number,
  screenAngleDeg: number,
): Quaternion {
  const halfBeta = (betaDeg * DEG_TO_RAD) / 2
  const halfGamma = (gammaDeg * DEG_TO_RAD) / 2
  const halfAlpha = (alphaDeg * DEG_TO_RAD) / 2

  const c0 = Math.cos(halfBeta)
  const c1 = Math.cos(halfGamma)
  const c2 = Math.cos(halfAlpha)
  const s0 = Math.sin(halfBeta)
  const s1 = Math.sin(halfGamma)
  const s2 = Math.sin(halfAlpha)

  let q: Quaternion = {
    w: c0 * c1 * c2 - s0 * s1 * s2,
    x: s0 * c1 * c2 - c0 * s1 * s2,
    y: c0 * s1 * c2 + s0 * c1 * s2,
    z: c0 * c1 * s2 + s0 * s1 * c2,
  }

  // World transform: aligns upright handheld viewing with the horizon (-90 deg around X).
  q = multiplyQuaternions(q, { w: SQRT_HALF, x: -SQRT_HALF, y: 0, z: 0 })

  // Screen orientation compensation: rotates around the screen normal by -screenAngleDeg.
  const halfScreen = (-screenAngleDeg * DEG_TO_RAD) / 2
  q = multiplyQuaternions(q, { w: Math.cos(halfScreen), x: 0, y: -Math.sin(halfScreen), z: 0 })

  return normalizeQuaternion(q)
}

// Extracts [pitchDeg, rollDeg, yawDeg] using Pannellum 2.5.7's Euler convention (pannellum.js lines 1536-1543, 1604-1606).
function quaternionToEulerAnglesDeg(q: Quaternion): { pitchDeg: number; rollDeg: number; yawDeg: number } {
  const phi = Math.atan2(2 * (q.w * q.x + q.y * q.z), 1 - 2 * (q.x * q.x + q.y * q.y))
  const sinTheta = Math.max(-1, Math.min(1, 2 * (q.w * q.y - q.z * q.x)))
  const theta = Math.asin(sinTheta)
  const psi = Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z))
  return {
    pitchDeg: phi * RAD_TO_DEG,
    rollDeg: -theta * RAD_TO_DEG,
    yawDeg: -psi * RAD_TO_DEG,
  }
}

function wrapYawDeg(yawDeg: number): number {
  return ((((yawDeg + 180) % 360) + 360) % 360) - 180
}

function clampPitchDeg(pitchDeg: number, minDeg: number, maxDeg: number): number {
  return Math.max(minDeg, Math.min(maxDeg, pitchDeg))
}

function applyDeadzoneAndNormalize(deltaDeg: number, maxDeg: number, deadzoneDeg: number): number {
  if (!Number.isFinite(deltaDeg) || maxDeg <= 0) return 0
  const abs = Math.abs(deltaDeg)
  if (abs <= deadzoneDeg) return 0
  const effectiveRange = Math.max(0.001, maxDeg - deadzoneDeg)
  const scaled = (abs - deadzoneDeg) / effectiveRange
  return Math.max(-1, Math.min(1, Math.sign(deltaDeg) * scaled))
}

export function normalizeScreenAngle(angle: number | undefined | null): number {
  if (typeof angle !== 'number' || !Number.isFinite(angle)) return 0
  return ((angle % 360) + 360) % 360
}

export function createBrowserOrientationEnvironment(): OrientationEnvironment {
  return {
    isSecureContext() {
      if (typeof window === 'undefined') return false
      return window.isSecureContext !== false
    },
    hasDeviceOrientationEvent() {
      return typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined'
    },
    hasRequestPermission() {
      if (typeof window === 'undefined') return false
      const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationCtor | undefined
      return typeof ctor?.requestPermission === 'function'
    },
    async requestPermission() {
      const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationCtor | undefined
      if (typeof ctor?.requestPermission !== 'function') return 'granted'
      return ctor.requestPermission()
    },
    hasDeviceMotionRequestPermission() {
      if (typeof window === 'undefined') return false
      const ctor = (window as unknown as { DeviceMotionEvent?: DeviceOrientationCtor }).DeviceMotionEvent
      return typeof ctor?.requestPermission === 'function'
    },
    getScreenAngle() {
      if (typeof window === 'undefined') return 0
      const screenAngle = window.screen?.orientation?.angle
      if (typeof screenAngle === 'number' && Number.isFinite(screenAngle)) {
        return normalizeScreenAngle(screenAngle)
      }
      const legacy = (window as unknown as { orientation?: number }).orientation
      return normalizeScreenAngle(legacy)
    },
    addDeviceOrientationListener(listener) {
      if (typeof window === 'undefined') return
      window.addEventListener('deviceorientation', listener)
    },
    removeDeviceOrientationListener(listener) {
      if (typeof window === 'undefined') return
      window.removeEventListener('deviceorientation', listener)
    },
    addScreenOrientationListener(listener) {
      if (typeof window === 'undefined') return () => {}
      const cleanups: Array<() => void> = []
      const orientation = window.screen?.orientation
      if (orientation && typeof orientation.addEventListener === 'function') {
        orientation.addEventListener('change', listener)
        cleanups.push(() => orientation.removeEventListener('change', listener))
      }
      window.addEventListener('orientationchange', listener)
      cleanups.push(() => window.removeEventListener('orientationchange', listener))
      return () => {
        for (const fn of cleanups) fn()
      }
    },
    now() {
      return typeof performance !== 'undefined' ? performance.now() : Date.now()
    },
  }
}

export type GazeOrientationController = {
  getSnapshot: () => OrientationSnapshot
  subscribe: (listener: (snapshot: OrientationSnapshot) => void) => () => void
  onSample: (listener: (sample: NormalizedOrientationSample) => void) => () => void
  attachViewer: (viewer: OrientationViewerAdapter) => void
  detachViewer: (viewer: OrientationViewerAdapter) => void
  requestPermission: () => Promise<PermissionOutcome>
  enterPanorama: () => Promise<boolean>
  enterInterface: () => boolean
  deactivate: () => void
  recenter: () => void
  dispose: () => void
}

export function createGazeOrientationController(options?: {
  env?: OrientationEnvironment
  calibration?: Partial<InterfaceCalibrationConfig>
}): GazeOrientationController {
  const env = options?.env ?? createBrowserOrientationEnvironment()
  const calibration: InterfaceCalibrationConfig = {
    ...DEFAULT_INTERFACE_CALIBRATION,
    ...options?.calibration,
  }

  let viewer: OrientationViewerAdapter | null = null
  let ownership: OrientationOwnership = 'inactive'
  let permissionGranted = false
  let permissionDenied = false
  let permissionInFlight: Promise<PermissionOutcome> | null = null
  let sensorUnavailable = false
  let lastError: string | null = null
  let disposed = false

  let appListenerAttached = false
  let removeScreenListener: (() => void) | null = null
  let neutralQuaternion: Quaternion | null = null
  let panoramaYawOffsetDeg: number | null = null
  let latestSample: NormalizedOrientationSample | null = null
  let hasValidSample = false
  let screenAngle = env.getScreenAngle()

  const stateListeners = new Set<(snapshot: OrientationSnapshot) => void>()
  const sampleListeners = new Set<(sample: NormalizedOrientationSample) => void>()

  function isPermissionGated(): boolean {
    return env.hasRequestPermission() || env.hasDeviceMotionRequestPermission()
  }

  function getStrategy(): OrientationStrategy {
    return isPermissionGated() ? 'app-owned' : 'pannellum-builtin'
  }

  function computeAvailability(): OrientationAvailability {
    if (!env.hasDeviceOrientationEvent()) return 'unsupported'
    if (!env.isSecureContext()) return 'insecure-context'
    if (isPermissionGated()) {
      if (permissionDenied) return 'permission-denied'
      if (!permissionGranted) return 'permission-required'
    }
    if (sensorUnavailable) return 'sensor-unavailable'
    return 'ready'
  }

  function getSnapshot(): OrientationSnapshot {
    return {
      strategy: getStrategy(),
      ownership,
      availability: computeAvailability(),
      permissionGranted: isPermissionGated()
        ? permissionGranted
        : env.hasDeviceOrientationEvent() && env.isSecureContext(),
      hasValidSample,
      calibrated: neutralQuaternion !== null,
      screenAngle,
      latestSample,
      lastError,
    }
  }

  function emitState() {
    if (disposed) return
    const snap = getSnapshot()
    for (const listener of stateListeners) {
      listener(snap)
    }
  }

  function invalidateCalibration() {
    neutralQuaternion = null
    panoramaYawOffsetDeg = null
    latestSample = null
  }

  function ensureAppListenersAttached() {
    if (!appListenerAttached) {
      screenAngle = env.getScreenAngle()
      env.addDeviceOrientationListener(handleDeviceOrientation)
      appListenerAttached = true
    }
    if (!removeScreenListener) {
      removeScreenListener = env.addScreenOrientationListener(handleScreenOrientationChange)
    }
  }

  function detachAppListeners() {
    if (appListenerAttached) {
      env.removeDeviceOrientationListener(handleDeviceOrientation)
      appListenerAttached = false
    }
    if (removeScreenListener) {
      removeScreenListener()
      removeScreenListener = null
    }
  }

  function handleScreenOrientationChange() {
    if (disposed || !appListenerAttached) return
    screenAngle = env.getScreenAngle()
    invalidateCalibration()
    emitState()
  }

  function handleDeviceOrientation(event: DeviceOrientationEvent) {
    if (disposed || !appListenerAttached || ownership === 'inactive') return
    const { alpha, beta, gamma } = event
    if (
      typeof alpha !== 'number' ||
      typeof beta !== 'number' ||
      typeof gamma !== 'number' ||
      !Number.isFinite(alpha) ||
      !Number.isFinite(beta) ||
      !Number.isFinite(gamma)
    ) {
      return
    }

    const currentScreenAngle = env.getScreenAngle()
    if (currentScreenAngle !== screenAngle) {
      screenAngle = currentScreenAngle
      invalidateCalibration()
    }

    const q = computeScreenCompensatedQuaternion(alpha, beta, gamma, screenAngle)
    hasValidSample = true

    // Strategy A panorama mode: drive active Pannellum viewer directly via verified lookAt() API.
    // Keeps high-frequency sensor updates completely outside React render cycles.
    if (ownership === 'panorama') {
      if (getStrategy() !== 'app-owned') return
      const activeViewer = viewer
      if (!activeViewer) return

      const { pitchDeg, yawDeg } = quaternionToEulerAnglesDeg(q)
      if (panoramaYawOffsetDeg === null) {
        let initialYaw = 0
        if (typeof activeViewer.getYaw === 'function') {
          try {
            const currentYaw = activeViewer.getYaw()
            if (typeof currentYaw === 'number' && Number.isFinite(currentYaw)) {
              initialYaw = currentYaw
            }
          } catch {
            initialYaw = 0
          }
        }
        panoramaYawOffsetDeg = initialYaw - yawDeg
      }

      const targetPitch = clampPitchDeg(
        pitchDeg,
        calibration.minPanoramaPitchDeg,
        calibration.maxPanoramaPitchDeg,
      )
      const targetYaw = wrapYawDeg(yawDeg + panoramaYawOffsetDeg)
      try {
        activeViewer.lookAt(targetPitch, targetYaw, undefined, false)
      } catch {
        // Ignore transient viewer errors during teardown; detachViewer handles cleanup.
      }
      return
    }

    // Interface mode (both Strategy A and Strategy B): compute relative normalized samples for Phase 2B.
    if (ownership === 'interface') {
      let justCalibrated = false
      if (!neutralQuaternion) {
        neutralQuaternion = q
        justCalibrated = true
      }

      const relative = multiplyQuaternions(conjugateQuaternion(neutralQuaternion), q)
      const { pitchDeg, rollDeg, yawDeg } = quaternionToEulerAnglesDeg(relative)

      const sample: NormalizedOrientationSample = {
        timestamp: env.now(),
        screenAngle,
        deltaYawDeg: yawDeg,
        deltaPitchDeg: pitchDeg,
        deltaRollDeg: rollDeg,
        normalizedX: applyDeadzoneAndNormalize(yawDeg, calibration.maxYawDeg, calibration.deadzoneDeg),
        normalizedY: applyDeadzoneAndNormalize(pitchDeg, calibration.maxPitchDeg, calibration.deadzoneDeg),
      }
      latestSample = sample

      if (justCalibrated) {
        emitState()
      }
      for (const listener of sampleListeners) {
        listener(sample)
      }
    }
  }

  function stopViewerOrientation(targetViewer: OrientationViewerAdapter | null): boolean {
    if (!targetViewer) return true
    try {
      targetViewer.stopOrientation()
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Failed to stop panorama orientation'
      return false
    }
    if (typeof targetViewer.isOrientationActive === 'function') {
      try {
        return !targetViewer.isOrientationActive()
      } catch {
        return false
      }
    }
    return true
  }

  function canUseOrientation(): boolean {
    if (disposed) return false
    if (!env.hasDeviceOrientationEvent()) return false
    if (!env.isSecureContext()) return false
    if (isPermissionGated() && !permissionGranted) return false
    return true
  }

  async function requestPermission(): Promise<PermissionOutcome> {
    if (disposed) return 'error'
    if (!env.hasDeviceOrientationEvent() || !env.isSecureContext()) {
      emitState()
      return 'denied'
    }
    if (!isPermissionGated()) {
      permissionGranted = true
      permissionDenied = false
      sensorUnavailable = false
      lastError = null
      emitState()
      return 'granted'
    }
    // Never request permission a second time if already granted or while a request is in flight.
    if (permissionGranted) {
      return 'granted'
    }
    if (permissionInFlight) {
      return permissionInFlight
    }

    const request = (async (): Promise<PermissionOutcome> => {
      try {
        const response = env.hasRequestPermission() ? await env.requestPermission() : 'granted'
        if (response === 'granted') {
          // Persist grant even if mode/scene transitions happened while the dialog was open.
          // Do NOT activate any viewer here; caller reconciles the latest desired state.
          permissionGranted = true
          permissionDenied = false
          sensorUnavailable = false
          lastError = null
          emitState()
          return 'granted'
        }
        permissionGranted = false
        permissionDenied = true
        lastError = 'Izin sensor gerak ditolak.'
        emitState()
        return 'denied'
      } catch (error) {
        permissionGranted = false
        permissionDenied = true
        lastError = error instanceof Error ? error.message : 'Gagal meminta izin sensor gerak.'
        emitState()
        return 'error'
      } finally {
        permissionInFlight = null
      }
    })()

    permissionInFlight = request
    return request
  }

  async function enterPanorama(): Promise<boolean> {
    if (disposed) return false

    const targetViewer = viewer
    if (!targetViewer) {
      detachAppListeners()
      ownership = 'inactive'
      emitState()
      return false
    }

    if (!canUseOrientation()) {
      detachAppListeners()
      if (getStrategy() === 'pannellum-builtin') {
        stopViewerOrientation(targetViewer)
      }
      ownership = 'inactive'
      emitState()
      return false
    }

    // Strategy A — Permission-gated browsers (iOS Safari / iPadOS):
    // App owns the single deviceorientation listener in BOTH panorama and interface modes.
    // NEVER call Pannellum startOrientation().
    if (getStrategy() === 'app-owned') {
      if (ownership === 'panorama' && appListenerAttached) {
        return true
      }
      panoramaYawOffsetDeg = null
      neutralQuaternion = null
      latestSample = null
      ensureAppListenersAttached()
      ownership = 'panorama'
      sensorUnavailable = false
      lastError = null
      emitState()
      return true
    }

    // Strategy B — Non-permission browsers (Android Chrome, desktop):
    // Pannellum owns orientation in panorama mode synchronously.
    if (ownership === 'panorama' && !appListenerAttached) {
      let alreadyActive = false
      try {
        alreadyActive = targetViewer.isOrientationActive()
      } catch {
        alreadyActive = false
      }
      if (alreadyActive) {
        return true
      }
    }

    // Rule: ALWAYS remove the application-owned listener BEFORE starting Pannellum orientation.
    detachAppListeners()
    invalidateCalibration()

    let supported = false
    try {
      supported = targetViewer.isOrientationSupported()
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Orientation support check failed'
      supported = false
    }

    if (!supported) {
      ownership = 'inactive'
      sensorUnavailable = true
      lastError = 'Sensor orientasi panorama tidak aktif pada browser atau perangkat ini.'
      emitState()
      return false
    }

    try {
      targetViewer.startOrientation()
    } catch (error) {
      stopViewerOrientation(targetViewer)
      ownership = 'inactive'
      sensorUnavailable = true
      lastError = error instanceof Error ? error.message : 'Gagal mengaktifkan orientasi panorama.'
      emitState()
      return false
    }

    let active = false
    try {
      active = targetViewer.isOrientationActive()
    } catch {
      active = false
    }

    if (!active) {
      stopViewerOrientation(targetViewer)
      ownership = 'inactive'
      sensorUnavailable = true
      lastError = 'Orientasi panorama tidak dapat diaktifkan.'
      emitState()
      return false
    }

    ownership = 'panorama'
    sensorUnavailable = false
    lastError = null
    emitState()
    return true
  }

  function enterInterface(): boolean {
    if (disposed) return false

    if (!canUseOrientation()) {
      detachAppListeners()
      if (getStrategy() === 'pannellum-builtin') {
        stopViewerOrientation(viewer)
      }
      ownership = 'inactive'
      emitState()
      return false
    }

    // Idempotent: already owning interface mode with listener attached.
    if (ownership === 'interface' && appListenerAttached) {
      return true
    }

    // Strategy A: reuse the single app listener and stop applying panorama camera updates.
    if (getStrategy() === 'app-owned') {
      invalidateCalibration()
      ensureAppListenersAttached()
      ownership = 'interface'
      sensorUnavailable = false
      lastError = null
      emitState()
      return true
    }

    // Strategy B: ALWAYS stop Pannellum orientation FIRST and verify it is inactive BEFORE attaching app listener.
    const stopped = stopViewerOrientation(viewer)
    if (!stopped) {
      detachAppListeners()
      ownership = 'inactive'
      sensorUnavailable = true
      lastError = 'Gagal menghentikan orientasi panorama sebelum beralih ke mode antarmuka.'
      emitState()
      return false
    }

    invalidateCalibration()
    ensureAppListenersAttached()

    ownership = 'interface'
    sensorUnavailable = false
    lastError = null
    emitState()
    return true
  }

  function deactivate() {
    detachAppListeners()
    invalidateCalibration()
    if (getStrategy() === 'pannellum-builtin') {
      stopViewerOrientation(viewer)
    }
    if (ownership !== 'inactive') {
      ownership = 'inactive'
    }
    emitState()
  }

  function attachViewer(nextViewer: OrientationViewerAdapter) {
    if (disposed) return
    if (viewer && viewer !== nextViewer && getStrategy() === 'pannellum-builtin') {
      stopViewerOrientation(viewer)
    }
    viewer = nextViewer
    // Re-anchor panorama yaw cleanly to the new viewer's initial view.
    panoramaYawOffsetDeg = null
  }

  function detachViewer(targetViewer: OrientationViewerAdapter) {
    if (getStrategy() === 'pannellum-builtin') {
      // Always stop orientation on the detached viewer (Pannellum 2.5.7 destroy() does not stop it).
      stopViewerOrientation(targetViewer)
    }
    // Ignore stale viewer detach calls that do not match the current viewer.
    if (viewer !== targetViewer) return
    viewer = null
    panoramaYawOffsetDeg = null
    if (ownership === 'panorama' && getStrategy() === 'pannellum-builtin') {
      ownership = 'inactive'
      emitState()
    }
  }

  function recenter() {
    if (disposed) return
    invalidateCalibration()
    emitState()
  }

  function dispose() {
    if (disposed) return
    detachAppListeners()
    invalidateCalibration()
    if (getStrategy() === 'pannellum-builtin') {
      stopViewerOrientation(viewer)
    }
    viewer = null
    ownership = 'inactive'
    disposed = true
    stateListeners.clear()
    sampleListeners.clear()
  }

  return {
    getSnapshot,
    subscribe(listener) {
      stateListeners.add(listener)
      return () => {
        stateListeners.delete(listener)
      }
    },
    onSample(listener) {
      sampleListeners.add(listener)
      return () => {
        sampleListeners.delete(listener)
      }
    },
    attachViewer,
    detachViewer,
    requestPermission,
    enterPanorama,
    enterInterface,
    deactivate,
    recenter,
    dispose,
  }
}
