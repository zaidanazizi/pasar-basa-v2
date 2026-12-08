import { useEffect, useRef } from 'react'
import { Icon } from './Icon'

export type CelebrationTier = 'milestone' | 'finale'

export type CelebrationEvent = {
  id: number
  tier: CelebrationTier
}

// Strict Pasar Basa brand palette only (weighted slightly toward Gold & Terracotta for warm pop).
const PALETTE = [
  '#25372A', // Forest Dark
  '#374B36', // Forest Green
  '#F8F2E5', // Cream
  '#D9AE62', // Gold
  '#B5532F', // Terracotta
  '#D9AE62', // Gold (accent weight)
  '#B5532F', // Terracotta (accent weight)
] as const

type ParticleShape = 'ribbon' | 'dot' | 'diamond'

type Particle = {
  originX: number
  originY: number
  vx: number
  vy: number
  size: number
  aspect: number
  color: string
  shape: ParticleShape
  rotation: number
  spin: number
  flipSpeed: number
  flipPhase: number
  swayAmp: number
  swayFreq: number
  delayMs: number
  lifeMs: number
}

const TIER_CONFIG: Record<CelebrationTier, { count: number; durationMs: number }> = {
  milestone: { count: 30, durationMs: 1600 },
  finale: { count: 46, durationMs: 1850 },
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Deterministic seeded LCG so bursts are balanced, reproducible, and lightweight.
function createRng(seed: number) {
  let state = (seed * 1664525 + 1013904223) >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function buildParticles(event: CelebrationEvent, width: number, height: number): Particle[] {
  const { count, durationMs } = TIER_CONFIG[event.tier]
  const isFinale = event.tier === 'finale'
  const compact = width < 640
  const rng = createRng(event.id * 97 + (isFinale ? 31 : 7))
  const shapes: ParticleShape[] = ['ribbon', 'ribbon', 'diamond', 'dot']
  const particles: Particle[] = []

  const leftOriginX = width * (compact ? 0.1 : 0.17)
  const rightOriginX = width * (compact ? 0.9 : 0.83)
  const baseOriginY = height * (isFinale ? 0.82 : 0.78)
  const speedScale = Math.min(1.15, Math.max(0.72, Math.min(width, height) / 760))

  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0
    const waveTwo = isFinale && i >= count - 14
    const baseAngleDeg = fromLeft
      ? -62 + (rng() - 0.5) * 44
      : -118 + (rng() - 0.5) * 44
    const angle = (baseAngleDeg * Math.PI) / 180
    const baseSpeed = (isFinale ? 800 : 660) + rng() * (isFinale ? 440 : 340)
    const speed = baseSpeed * speedScale * (waveTwo ? 1.08 : 1)

    const shape = shapes[i % shapes.length]
    const size =
      shape === 'dot'
        ? 5 + rng() * 2.5
        : shape === 'diamond'
          ? 6.8 + rng() * 3.2
          : 9.5 + rng() * 4.5

    const delayMs = waveTwo ? 95 + rng() * 75 : rng() * 55
    const lifeMs = durationMs - delayMs - rng() * 140

    particles.push({
      originX: (fromLeft ? leftOriginX : rightOriginX) + (rng() - 0.5) * 18,
      originY: baseOriginY + (rng() - 0.5) * 16,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size,
      aspect: shape === 'ribbon' ? 0.42 + rng() * 0.18 : 1,
      color: PALETTE[(i + Math.floor(rng() * PALETTE.length)) % PALETTE.length],
      shape,
      rotation: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 7.5,
      flipSpeed: 4.5 + rng() * 5,
      flipPhase: rng() * Math.PI * 2,
      swayAmp: 10 + rng() * 16,
      swayFreq: 2.2 + rng() * 2.4,
      delayMs,
      lifeMs: Math.max(850, lifeMs),
    })
  }

  return particles
}

export function CelebrationBurst({
  event,
  onComplete,
}: {
  event: CelebrationEvent | null
  onComplete: (id: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches

  useEffect(() => {
    if (!event) return

    const { durationMs } = TIER_CONFIG[event.tier]
    const eventId = event.id

    // Reduced-motion mode: skip all flying particles and clear the static accent cleanly.
    if (reducedMotion) {
      const timer = window.setTimeout(() => onCompleteRef.current(eventId), durationMs)
      return () => window.clearTimeout(timer)
    }

    const canvas = canvasRef.current
    if (!canvas) {
      const timer = window.setTimeout(() => onCompleteRef.current(eventId), durationMs)
      return () => window.clearTimeout(timer)
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      const timer = window.setTimeout(() => onCompleteRef.current(eventId), durationMs)
      return () => window.clearTimeout(timer)
    }

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const particles = buildParticles(event, width, height)
    const startTime = performance.now()
    const drag = 1.48
    const gravity = 490
    let rafId: number | null = null
    let finished = false

    const finish = () => {
      if (finished) return
      finished = true
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      ctx.clearRect(0, 0, width, height)
      onCompleteRef.current(eventId)
    }

    const drawFrame = (now: number) => {
      if (finished) return
      const elapsed = now - startTime
      ctx.clearRect(0, 0, width, height)

      let anyVisible = false

      for (const p of particles) {
        const localMs = elapsed - p.delayMs
        if (localMs < 0 || localMs >= p.lifeMs) continue
        anyVisible = true

        const t = localMs / 1000
        const progress = localMs / p.lifeMs
        const dragFactor = (1 - Math.exp(-drag * t)) / drag
        const sway = Math.sin(t * p.swayFreq + p.flipPhase) * p.swayAmp * progress

        const x = p.originX + p.vx * dragFactor + sway
        const y = p.originY + p.vy * dragFactor + 0.5 * gravity * t * t

        // Smooth fade-in (first 6%) and gentle ease-out fade (last 40%).
        const fadeIn = Math.min(1, progress / 0.06)
        const fadeOut = progress > 0.6 ? Math.max(0, 1 - (progress - 0.6) / 0.4) : 1
        const alpha = fadeIn * fadeOut * fadeOut
        if (alpha <= 0.01) continue

        ctx.save()
        ctx.globalAlpha = alpha
        ctx.translate(x, y)
        ctx.rotate(p.rotation + p.spin * t)
        ctx.fillStyle = p.color

        if (p.shape === 'dot') {
          ctx.beginPath()
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2)
          ctx.fill()
        } else if (p.shape === 'diamond') {
          const flutter = 0.45 + 0.55 * Math.abs(Math.cos(t * p.flipSpeed + p.flipPhase))
          ctx.scale(1, flutter)
          const half = p.size * 0.55
          ctx.beginPath()
          ctx.moveTo(0, -half)
          ctx.lineTo(half * 0.78, 0)
          ctx.lineTo(0, half)
          ctx.lineTo(-half * 0.78, 0)
          ctx.closePath()
          ctx.fill()
        } else {
          const flutter = 0.28 + 0.72 * Math.abs(Math.cos(t * p.flipSpeed + p.flipPhase))
          const w = p.size
          const h = p.size * p.aspect * flutter
          ctx.fillRect(-w * 0.5, -h * 0.5, w, Math.max(1.2, h))
          // Subtle forest outline on cream ribbons so they stay crisp over white surfaces.
          if (p.color === '#F8F2E5') {
            ctx.strokeStyle = 'rgba(37, 55, 42, 0.22)'
            ctx.lineWidth = 0.75
            ctx.strokeRect(-w * 0.5, -h * 0.5, w, Math.max(1.2, h))
          }
        }
        ctx.restore()
      }

      if (elapsed >= durationMs || (!anyVisible && elapsed > 200)) {
        finish()
      } else {
        rafId = window.requestAnimationFrame(drawFrame)
      }
    }

    rafId = window.requestAnimationFrame(drawFrame)
    // Safety timer guarantees teardown even if rAF is throttled in background/headless tabs.
    const safetyTimer = window.setTimeout(finish, durationMs + 150)

    return () => {
      finished = true
      window.removeEventListener('resize', resize)
      window.clearTimeout(safetyTimer)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      ctx.clearRect(0, 0, width, height)
    }
  }, [event, reducedMotion])

  if (!event) return null

  return (
    <div
      className="ui-celebration"
      data-celebration-id={event.id}
      data-celebration-tier={event.tier}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      aria-hidden="true"
    >
      {reducedMotion ? (
        <span className="ui-celebration-badge" data-tier={event.tier}>
          <Icon name="confetti" size={20} />
        </span>
      ) : (
        <canvas ref={canvasRef} className="ui-celebration-canvas" />
      )}
    </div>
  )
}
