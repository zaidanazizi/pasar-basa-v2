import type { GazeDwellPhase } from '../../features/market/useGazeDwell'

const RING_RADIUS = 14
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function GazeReticle({ phase, progress }: { phase: GazeDwellPhase; progress: number }) {
  const clamped = Math.min(1, Math.max(0, progress))
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped)

  return (
    <div
      className="ui-gaze-reticle"
      data-gaze-phase={phase}
      data-gaze-progress={clamped.toFixed(2)}
      aria-hidden="true"
    >
      <svg className="ui-gaze-reticle-svg" viewBox="0 0 40 40" width={40} height={40} focusable="false">
        {/* Cream outer halo + Forest Dark base track for contrast on both bright and dark market scenes */}
        <circle className="ui-gaze-track-halo" cx="20" cy="20" r={RING_RADIUS} />
        <circle className="ui-gaze-track" cx="20" cy="20" r={RING_RADIUS} />
        {/* Circular dwell progress arc (Gold while dwelling, Terracotta when locked) */}
        <circle
          className="ui-gaze-progress"
          cx="20"
          cy="20"
          r={RING_RADIUS}
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
        {/* Crisp center aiming dot */}
        <circle className="ui-gaze-dot" cx="20" cy="20" r="2.5" />
      </svg>
    </div>
  )
}
