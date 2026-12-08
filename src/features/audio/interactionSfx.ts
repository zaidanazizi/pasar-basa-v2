// Lightweight synthesized tactile click SFX via Web Audio API.
// Independent of VR BGM/ambience and speech playback; degrades silently if AudioContext is unavailable.

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'summary',
  '[role="button"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="tab"]',
  'input[type="checkbox"]',
  'input[type="radio"]',
].join(', ')

const SFX_COOLDOWN_MS = 65
const SFX_PEAK_GAIN = 0.055

type AudioContextCtor = typeof AudioContext

let sharedContext: AudioContext | null = null
let lastSfxTimeMs = 0

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (sharedContext) return sharedContext
  try {
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    if (!Ctor) return null
    sharedContext = new Ctor()
    return sharedContext
  } catch {
    return null
  }
}

export function playInteractionTap(): void {
  const nowMs = performance.now()
  if (nowMs - lastSfxTimeMs < SFX_COOLDOWN_MS) return

  const ctx = getAudioContext()
  if (!ctx || ctx.state === 'closed') return

  lastSfxTimeMs = nowMs

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    // Warm, soft wooden tactile tap: pure sine with gentle downward pitch drop and smooth envelope.
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.028)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1400, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(SFX_PEAK_GAIN, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    osc.onended = () => {
      try {
        osc.disconnect()
        filter.disconnect()
        gain.disconnect()
      } catch {
        // Ignore teardown errors.
      }
    }

    osc.start(now)
    osc.stop(now + 0.046)
  } catch {
    // Never let interaction SFX failures interfere with UI navigation or gameplay.
  }
}

function findActionableElement(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null
  const el = target.closest(INTERACTIVE_SELECTOR)
  if (!el) return null
  if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') return null
  return el
}

export function attachGlobalInteractionSfx(): () => void {
  if (typeof document === 'undefined') return () => {}

  const handleClick = (event: MouseEvent) => {
    // Ignore programmatic synthetic clicks that are not user-initiated? Wait: keyboard activation
    // on native <button> dispatches trusted click events with detail === 0, so check isTrusted.
    if (!event.isTrusted) return
    if (!findActionableElement(event.target)) return
    playInteractionTap()
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!event.isTrusted || event.repeat) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    const el = findActionableElement(event.target)
    if (!el) return
    // Native buttons, links, summaries, and checkboxes/radios already emit a click event on Enter/Space.
    if (el.matches('button, a[href], summary, input')) return
    playInteractionTap()
  }

  document.addEventListener('click', handleClick, { capture: true, passive: true })
  document.addEventListener('keydown', handleKeyDown, { capture: true, passive: true })

  return () => {
    document.removeEventListener('click', handleClick, { capture: true })
    document.removeEventListener('keydown', handleKeyDown, { capture: true })
  }
}
