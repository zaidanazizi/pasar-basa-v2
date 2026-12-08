// Screen-space cursor mapping for Phase 2B Interface Gaze.
// Consumes NormalizedOrientationSample from Phase 2A's gazeOrientation controller.
// All calibration values are configurable initial defaults and NOT yet validated on physical devices.
import type { NormalizedOrientationSample } from './gazeOrientation'

export type CursorPoint = {
  x: number
  y: number
}

export type InterfaceCursorConfig = {
  // Exponential moving average smoothing factor (0 < alpha <= 1). Provisional default: 0.28.
  emaAlpha: number
  // Maximum cursor travel in CSS pixels per incoming sensor event to prevent jumps. Provisional default: 60.
  maxStepPx: number
  // Viewport edge padding in CSS pixels so the cursor stays comfortably inside visible bounds. Provisional default: 16.
  edgePaddingPx: number
}

export const DEFAULT_INTERFACE_CURSOR_CONFIG: Readonly<InterfaceCursorConfig> = {
  emaAlpha: 0.28,
  maxStepPx: 60,
  edgePaddingPx: 16,
}

export type InterfaceCursorMapper = {
  getPosition: () => CursorPoint
  resetToCenter: (viewportWidth: number, viewportHeight: number) => CursorPoint
  clampToViewport: (viewportWidth: number, viewportHeight: number) => CursorPoint
  applySample: (
    sample: NormalizedOrientationSample,
    viewportWidth: number,
    viewportHeight: number,
  ) => CursorPoint
}

function clampCoord(value: number, size: number, padding: number): number {
  if (!Number.isFinite(size) || size <= 0) return 0
  const safePad = Math.max(0, Math.min(padding, size / 2))
  const min = safePad
  const max = size - safePad
  if (!Number.isFinite(value)) return size / 2
  return Math.max(min, Math.min(max, value))
}

export function createInterfaceCursorMapper(
  options?: Partial<InterfaceCursorConfig>,
  initialViewport?: { width: number; height: number },
): InterfaceCursorMapper {
  const config: InterfaceCursorConfig = {
    ...DEFAULT_INTERFACE_CURSOR_CONFIG,
    ...options,
  }
  const alpha = Number.isFinite(config.emaAlpha) ? Math.max(0.01, Math.min(1, config.emaAlpha)) : 0.28
  const maxStep = Number.isFinite(config.maxStepPx) && config.maxStepPx > 0 ? config.maxStepPx : 60
  const edgePad = Number.isFinite(config.edgePaddingPx) && config.edgePaddingPx >= 0 ? config.edgePaddingPx : 16

  const startW = initialViewport?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 0)
  const startH = initialViewport?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 0)

  let current: CursorPoint = {
    x: clampCoord(startW / 2, startW, edgePad),
    y: clampCoord(startH / 2, startH, edgePad),
  }

  function resetToCenter(viewportWidth: number, viewportHeight: number): CursorPoint {
    current = {
      x: clampCoord(viewportWidth / 2, viewportWidth, edgePad),
      y: clampCoord(viewportHeight / 2, viewportHeight, edgePad),
    }
    return { ...current }
  }

  function clampToViewport(viewportWidth: number, viewportHeight: number): CursorPoint {
    current = {
      x: clampCoord(current.x, viewportWidth, edgePad),
      y: clampCoord(current.y, viewportHeight, edgePad),
    }
    return { ...current }
  }

  function applySample(
    sample: NormalizedOrientationSample,
    viewportWidth: number,
    viewportHeight: number,
  ): CursorPoint {
    if (
      !sample ||
      typeof sample.normalizedX !== 'number' ||
      typeof sample.normalizedY !== 'number' ||
      !Number.isFinite(sample.normalizedX) ||
      !Number.isFinite(sample.normalizedY) ||
      !Number.isFinite(viewportWidth) ||
      !Number.isFinite(viewportHeight) ||
      viewportWidth <= 0 ||
      viewportHeight <= 0
    ) {
      return { ...current }
    }

    const safePadX = Math.min(edgePad, viewportWidth / 2)
    const safePadY = Math.min(edgePad, viewportHeight / 2)
    const centerX = viewportWidth / 2
    const centerY = viewportHeight / 2
    const usableHalfW = Math.max(0, centerX - safePadX)
    const usableHalfH = Math.max(0, centerY - safePadY)

    const normX = Math.max(-1, Math.min(1, sample.normalizedX))
    const normY = Math.max(-1, Math.min(1, sample.normalizedY))

    // Positive normalizedX = head turned right (+x); positive normalizedY = head tilted up (-y).
    const rawTargetX = centerX + normX * usableHalfW
    const rawTargetY = centerY - normY * usableHalfH

    // EMA smoothing from current position toward target.
    let dx = alpha * (rawTargetX - current.x)
    let dy = alpha * (rawTargetY - current.y)

    // Clamp single-event jump distance to prevent abrupt cursor leaps.
    const step = Math.hypot(dx, dy)
    if (step > maxStep) {
      const scale = maxStep / step
      dx *= scale
      dy *= scale
    }

    current = {
      x: clampCoord(current.x + dx, viewportWidth, edgePad),
      y: clampCoord(current.y + dy, viewportHeight, edgePad),
    }
    return { ...current }
  }

  return {
    getPosition: () => ({ ...current }),
    resetToCenter,
    clampToViewport,
    applySample,
  }
}
