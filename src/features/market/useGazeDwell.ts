import { useEffect, useRef, useState } from 'react'
import { playInteractionTap } from '../audio/interactionSfx'

export const GAZE_DWELL_MS = 1200
export const GAZE_REARM_COOLDOWN_MS = 350
export const GAZE_TRANSITION_GRACE_MS = 450

export type GazeDwellPhase = 'idle' | 'dwelling' | 'locked'
export type GazeDwellMode = 'panorama' | 'interface'

export type GazeDwellVisual = {
  phase: GazeDwellPhase
  progress: number
  targetId: string | null
}

type UseGazeDwellOptions = {
  enabled: boolean
  active: boolean
  mode?: GazeDwellMode
  contextKey: string
  dwellMs?: number
  getPoint?: () => { x: number; y: number }
}

type InternalState = {
  phase: GazeDwellPhase
  targetId: string | null
  targetEl: HTMLElement | null
  startedAt: number
  cooldownUntil: number
}

const IDLE_VISUAL: GazeDwellVisual = {
  phase: 'idle',
  progress: 0,
  targetId: null,
}

const INTERACTIVE_INTERFACE_SELECTOR = 'button, a[href], summary, input, select, textarea, [role="button"]'

function isTargetUsable(el: HTMLElement, mode: GazeDwellMode): boolean {
  if (!el.isConnected) return false
  if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') return false
  if (el.hasAttribute('hidden') || el.closest('[hidden]') || el.closest('[inert]')) return false
  if (mode === 'interface' && !el.matches(INTERACTIVE_INTERFACE_SELECTOR)) return false
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') return false
  return true
}

function findGazeTarget(
  mode: GazeDwellMode,
  getPoint?: () => { x: number; y: number },
): { el: HTMLElement; id: string } | null {
  if (typeof document === 'undefined' || document.hidden) return null
  // Respect floating sound popover in both modes so background targets never activate behind it.
  if (document.querySelector('.ui-sound-popover')) return null

  const openDialog = document.querySelector<HTMLDialogElement>('dialog[open]')

  if (mode === 'panorama') {
    // Panorama hotspots must never activate while a modal dialog is open.
    if (openDialog) return null
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    const hit = document.elementFromPoint(cx, cy)
    if (!(hit instanceof Element)) return null

    const target = hit.closest<HTMLElement>('[data-gaze-target="panorama"]')
    if (!target) return null

    const id = target.getAttribute('data-gaze-id')
    if (!id || !isTargetUsable(target, 'panorama')) return null
    return { el: target, id }
  }

  // Interface mode: hit-test at the screen-space gaze cursor coordinates.
  const pt = getPoint ? getPoint() : { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null

  const hit = document.elementFromPoint(pt.x, pt.y)
  if (!(hit instanceof Element)) return null

  const target = hit.closest<HTMLElement>('[data-gaze-target="interface"]')
  if (!target) return null

  // Native top-layer modal containment: if a modal <dialog> is open, only targets inside it may activate.
  if (openDialog && !openDialog.contains(target)) return null

  const id = target.getAttribute('data-gaze-id')
  if (!id || !isTargetUsable(target, 'interface')) return null
  return { el: target, id }
}

export function useGazeDwell({
  enabled,
  active,
  mode = 'panorama',
  contextKey,
  dwellMs = GAZE_DWELL_MS,
  getPoint,
}: UseGazeDwellOptions): GazeDwellVisual {
  const [visual, setVisual] = useState<GazeDwellVisual>(IDLE_VISUAL)

  const stateRef = useRef<InternalState>({
    phase: 'idle',
    targetId: null,
    targetEl: null,
    startedAt: 0,
    cooldownUntil: 0,
  })
  const highlightedElRef = useRef<HTMLElement | null>(null)
  const lastVisualRef = useRef<GazeDwellVisual>(IDLE_VISUAL)
  const getPointRef = useRef(getPoint)

  useEffect(() => {
    getPointRef.current = getPoint
  }, [getPoint])

  useEffect(() => {
    const clearHighlight = () => {
      if (highlightedElRef.current) {
        highlightedElRef.current.removeAttribute('data-gaze-active')
        highlightedElRef.current = null
      }
    }

    const setHighlight = (el: HTMLElement | null) => {
      if (highlightedElRef.current === el) return
      clearHighlight()
      if (el && el.isConnected) {
        el.setAttribute('data-gaze-active', 'true')
        highlightedElRef.current = el
      }
    }

    const publishVisual = (next: GazeDwellVisual) => {
      const prev = lastVisualRef.current
      if (
        prev.phase === next.phase &&
        prev.targetId === next.targetId &&
        Math.abs(prev.progress - next.progress) < 0.015 &&
        next.progress !== 0 &&
        next.progress !== 1
      ) {
        return
      }
      lastVisualRef.current = next
      setVisual(next)
    }

    const resetState = (graceMs: number) => {
      clearHighlight()
      stateRef.current = {
        phase: 'idle',
        targetId: null,
        targetEl: null,
        startedAt: 0,
        cooldownUntil: graceMs > 0 ? performance.now() + graceMs : 0,
      }
      publishVisual(IDLE_VISUAL)
    }

    if (!enabled || !active) {
      resetState(0)
      return () => {
        clearHighlight()
      }
    }

    // Apply transition grace period whenever Gaze Mode enables or scene/overlay/mode changes.
    resetState(GAZE_TRANSITION_GRACE_MS)

    let rafId: number | null = null
    let cancelled = false

    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetState(0)
      } else {
        resetState(GAZE_TRANSITION_GRACE_MS)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const tick = () => {
      if (cancelled) return
      const now = performance.now()
      const state = stateRef.current

      if (document.hidden) {
        if (state.phase !== 'idle' || highlightedElRef.current) {
          resetState(0)
        }
        rafId = window.requestAnimationFrame(tick)
        return
      }

      const candidate = findGazeTarget(mode, getPointRef.current)

      // Locked state: same target cannot re-activate until gaze leaves it.
      if (state.phase === 'locked') {
        if (candidate && candidate.id === state.targetId && candidate.el === state.targetEl) {
          rafId = window.requestAnimationFrame(tick)
          return
        }
        // User looked away or target disappeared: enter re-arm cooldown.
        clearHighlight()
        stateRef.current = {
          phase: 'idle',
          targetId: null,
          targetEl: null,
          startedAt: 0,
          cooldownUntil: now + GAZE_REARM_COOLDOWN_MS,
        }
        publishVisual(IDLE_VISUAL)
        rafId = window.requestAnimationFrame(tick)
        return
      }

      // Respect transition grace period and re-arm cooldown.
      if (now < state.cooldownUntil) {
        if (highlightedElRef.current) clearHighlight()
        rafId = window.requestAnimationFrame(tick)
        return
      }

      // No valid target under reticle/cursor: cancel any in-progress dwell.
      if (!candidate) {
        if (state.phase !== 'idle' || highlightedElRef.current) {
          clearHighlight()
          stateRef.current = {
            phase: 'idle',
            targetId: null,
            targetEl: null,
            startedAt: 0,
            cooldownUntil: 0,
          }
          publishVisual(IDLE_VISUAL)
        }
        rafId = window.requestAnimationFrame(tick)
        return
      }

      // Target acquired or switched to a different target: start fresh 1200 ms dwell.
      if (state.phase === 'idle' || state.targetId !== candidate.id || state.targetEl !== candidate.el) {
        stateRef.current = {
          phase: 'dwelling',
          targetId: candidate.id,
          targetEl: candidate.el,
          startedAt: now,
          cooldownUntil: 0,
        }
        setHighlight(candidate.el)
        publishVisual({ phase: 'dwelling', progress: 0, targetId: candidate.id })
        rafId = window.requestAnimationFrame(tick)
        return
      }

      // Continuing dwell on the same target.
      const elapsed = now - state.startedAt
      if (elapsed >= dwellMs) {
        // Lock BEFORE activating to prevent duplicate triggers across re-renders or synchronous handlers.
        stateRef.current = {
          phase: 'locked',
          targetId: candidate.id,
          targetEl: candidate.el,
          startedAt: state.startedAt,
          cooldownUntil: 0,
        }
        publishVisual({ phase: 'locked', progress: 1, targetId: candidate.id })

        if (isTargetUsable(candidate.el, mode)) {
          // Trigger exactly one interaction tap (programmatic .click() has isTrusted=false so global SFX ignores it).
          playInteractionTap()
          candidate.el.click()
        }
      } else {
        const progress = Math.min(1, Math.max(0, elapsed / dwellMs))
        publishVisual({ phase: 'dwelling', progress, targetId: candidate.id })
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      clearHighlight()
    }
  }, [enabled, active, mode, contextKey, dwellMs])

  return visual
}
