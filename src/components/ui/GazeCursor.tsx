import { forwardRef } from 'react'
import type { GazeDwellPhase } from '../../features/market/useGazeDwell'

const RING_RADIUS = 14
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

type GazeCursorProps = {
  phase: GazeDwellPhase
  progress: number
}

// Fixed screen-space gaze cursor for Phase 2B interface gaze.
// Positioned via transform3d on the DOM node outside React render cycles; pointer-events are disabled.
export const GazeCursor = forwardRef<HTMLDivElement, GazeCursorProps>(function GazeCursor(
  { phase, progress },
  ref,
) {
  const clamped = Math.min(1, Math.max(0, progress))
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped)

  return (
    <div
      ref={ref}
      className="ui-gaze-cursor"
      data-gaze-phase={phase}
      data-gaze-progress={clamped.toFixed(2)}
      aria-hidden="true"
    >
      <svg className="ui-gaze-reticle-svg" viewBox="0 0 40 40" width={40} height={40} focusable="false">
        <circle className="ui-gaze-track-halo" cx="20" cy="20" r={RING_RADIUS} />
        <circle className="ui-gaze-track" cx="20" cy="20" r={RING_RADIUS} />
        <circle
          className="ui-gaze-progress"
          cx="20"
          cy="20"
          r={RING_RADIUS}
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
        <circle className="ui-gaze-dot" cx="20" cy="20" r="3" />
      </svg>
    </div>
  )
})
