import { useCallback, useEffect, useRef } from 'react'
import { createInterfaceCursorMapper } from './gazeCursor'
import type { CursorPoint, InterfaceCursorConfig } from './gazeCursor'
import type { GazeOrientationController } from './gazeOrientation'

type UseInterfaceGazeCursorOptions = {
  controller: GazeOrientationController | null
  active: boolean
  contextKey: string
  screenAngle: number
  calibrated: boolean
  config?: Partial<InterfaceCursorConfig>
}

export function useInterfaceGazeCursor({
  controller,
  active,
  contextKey,
  screenAngle,
  calibrated,
  config,
}: UseInterfaceGazeCursorOptions) {
  const mapperRef = useRef(createInterfaceCursorMapper(config))
  const cursorPosRef = useRef<CursorPoint>(mapperRef.current.getPosition())
  const cursorElRef = useRef<HTMLDivElement | null>(null)

  const syncDom = useCallback((point: CursorPoint) => {
    cursorPosRef.current = point
    const el = cursorElRef.current
    if (!el) return
    el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%)`
    el.dataset.cursorX = String(Math.round(point.x))
    el.dataset.cursorY = String(Math.round(point.y))
  }, [])

  const resetCursorToCenter = useCallback(() => {
    if (typeof window === 'undefined') return
    const center = mapperRef.current.resetToCenter(window.innerWidth, window.innerHeight)
    syncDom(center)
  }, [syncDom])

  const bindCursorElement = useCallback(
    (node: HTMLDivElement | null) => {
      cursorElRef.current = node
      if (node) {
        syncDom(cursorPosRef.current)
      }
    },
    [syncDom],
  )

  // Reset cursor to viewport center whenever interface gaze activates, context transitions,
  // screen orientation changes, or calibration is invalidated (e.g. recenter).
  useEffect(() => {
    if (!active) {
      resetCursorToCenter()
      return
    }
    resetCursorToCenter()
  }, [active, contextKey, screenAngle, resetCursorToCenter])

  useEffect(() => {
    if (active && !calibrated) {
      resetCursorToCenter()
    }
  }, [active, calibrated, resetCursorToCenter])

  // Subscribe to normalized orientation samples ONLY while interface mode is active.
  useEffect(() => {
    if (!active || !controller) return

    const unsubscribe = controller.onSample(sample => {
      const next = mapperRef.current.applySample(sample, window.innerWidth, window.innerHeight)
      syncDom(next)
    })

    const handleResize = () => {
      const clamped = mapperRef.current.clampToViewport(window.innerWidth, window.innerHeight)
      syncDom(clamped)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      unsubscribe()
      window.removeEventListener('resize', handleResize)
    }
  }, [active, controller, syncDom])

  const getPoint = useCallback(() => cursorPosRef.current, [])

  return {
    getPoint,
    bindCursorElement,
    resetCursorToCenter,
  }
}
