import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { JourneyStage } from '../journey/stages'
import { attachGlobalInteractionSfx } from './interactionSfx'

const STORAGE_KEY = 'pasar-basa:audio'
const STORAGE_VERSION = 1

export const DEFAULT_BGM_VOLUME = 4
export const DEFAULT_AMBIENCE_VOLUME = 2

// Direct 0..100% -> 0.00..1.00 linear gain mapping so 4% = 0.04 and 2% = 0.02 (appropriately quiet).
export const MAX_BGM_GAIN = 1
export const MAX_AMBIENCE_GAIN = 1
export const SPEECH_DUCK_FACTOR = 0.25

const BGM_URL = `${import.meta.env.BASE_URL}assets/audio/game-bgm.m4a`
const AMBIENCE_URL = `${import.meta.env.BASE_URL}assets/audio/market-ambience.m4a`

export type AudioPrefs = {
  version: typeof STORAGE_VERSION
  bgmVolume: number
  bgmMuted: boolean
  ambienceVolume: number
  ambienceMuted: boolean
}

const DEFAULT_PREFS: AudioPrefs = {
  version: STORAGE_VERSION,
  bgmVolume: DEFAULT_BGM_VOLUME,
  bgmMuted: false,
  ambienceVolume: DEFAULT_AMBIENCE_VOLUME,
  ambienceMuted: false,
}

function clampPercent(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(100, Math.max(0, Math.round(value)))
}

export function readAudioPrefs(): AudioPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFS
    const obj = parsed as Record<string, unknown>
    if (obj.version !== STORAGE_VERSION) return DEFAULT_PREFS
    return {
      version: STORAGE_VERSION,
      bgmVolume: clampPercent(obj.bgmVolume, DEFAULT_BGM_VOLUME),
      bgmMuted: typeof obj.bgmMuted === 'boolean' ? obj.bgmMuted : false,
      ambienceVolume: clampPercent(obj.ambienceVolume, DEFAULT_AMBIENCE_VOLUME),
      ambienceMuted: typeof obj.ambienceMuted === 'boolean' ? obj.ambienceMuted : false,
    }
  } catch {
    return DEFAULT_PREFS
  }
}

function saveAudioPrefs(prefs: AudioPrefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage failures in private browsing or restricted contexts.
  }
}

function isMarketStage(stage: JourneyStage): boolean {
  return stage === 'vr-exploration' || stage === 'shopping-mission'
}

type FadeState = {
  timerId: number | null
  rafId: number | null
}

function cancelFade(state: FadeState) {
  if (state.rafId !== null) {
    window.cancelAnimationFrame(state.rafId)
    state.rafId = null
  }
  if (state.timerId !== null) {
    window.clearTimeout(state.timerId)
    state.timerId = null
  }
}

function rampAudioVolume(
  el: HTMLAudioElement,
  target: number,
  durationMs: number,
  fade: FadeState,
  onComplete?: () => void,
) {
  cancelFade(fade)
  const clampedTarget = Math.min(1, Math.max(0, target))
  const startVolume = el.volume
  const delta = clampedTarget - startVolume

  if (durationMs <= 0 || Math.abs(delta) < 0.0005) {
    el.volume = clampedTarget
    onComplete?.()
    return
  }

  const startTime = performance.now()
  let finished = false

  const finish = () => {
    if (finished) return
    finished = true
    cancelFade(fade)
    el.volume = clampedTarget
    onComplete?.()
  }

  const step = (now: number) => {
    if (finished) return
    const progress = Math.min(1, (now - startTime) / durationMs)
    el.volume = Math.min(1, Math.max(0, startVolume + delta * progress))
    if (progress >= 1) {
      finish()
    } else {
      fade.rafId = window.requestAnimationFrame(step)
    }
  }

  fade.rafId = window.requestAnimationFrame(step)
  // Safety fallback ensures ramp completes even when rAF is throttled in headless/background tabs.
  fade.timerId = window.setTimeout(finish, durationMs + 60)
}

function computeTargetBgmGain(
  unlocked: boolean,
  docHidden: boolean,
  stage: JourneyStage,
  prefs: AudioPrefs,
  voiceActive: boolean,
): number {
  if (!unlocked || docHidden || !isMarketStage(stage) || prefs.bgmMuted || prefs.bgmVolume <= 0) return 0
  return (prefs.bgmVolume / 100) * MAX_BGM_GAIN * (voiceActive ? SPEECH_DUCK_FACTOR : 1)
}

function computeTargetAmbienceGain(
  unlocked: boolean,
  docHidden: boolean,
  stage: JourneyStage,
  prefs: AudioPrefs,
  voiceActive: boolean,
): number {
  if (!unlocked || docHidden || !isMarketStage(stage) || prefs.ambienceMuted || prefs.ambienceVolume <= 0) return 0
  return (prefs.ambienceVolume / 100) * MAX_AMBIENCE_GAIN * (voiceActive ? SPEECH_DUCK_FACTOR : 1)
}

function syncTrack(
  el: HTMLAudioElement | null,
  url: string,
  targetGain: number,
  fade: FadeState,
  rampMs: number,
  onBlocked: () => void,
) {
  if (!el) return

  if (targetGain <= 0) {
    if (!el.getAttribute('src') || el.paused) {
      cancelFade(fade)
      el.volume = 0
    } else {
      rampAudioVolume(el, 0, rampMs, fade, () => el.pause())
    }
    return
  }

  // Assign src lazily only when playback is actually requested inside the VR market.
  if (!el.getAttribute('src')) {
    el.setAttribute('src', url)
  }

  if (el.paused) {
    el.volume = 0
    const playPromise = el.play()
    if (playPromise && typeof playPromise.then === 'function') {
      void playPromise
        .then(() => {
          rampAudioVolume(el, targetGain, Math.max(rampMs, 200), fade)
        })
        .catch(() => {
          // Gracefully handle autoplay blocks or playback failures without console errors.
          el.volume = 0
          onBlocked()
        })
    } else {
      rampAudioVolume(el, targetGain, Math.max(rampMs, 200), fade)
    }
  } else {
    rampAudioVolume(el, targetGain, rampMs, fade)
  }
}

export type SoundContextValue = {
  prefs: AudioPrefs
  unlocked: boolean
  voiceActive: boolean
  inMarket: boolean
  setBgmVolume: (volume: number) => void
  setBgmMuted: (muted: boolean) => void
  toggleBgmMuted: () => void
  setAmbienceVolume: (volume: number) => void
  setAmbienceMuted: (muted: boolean) => void
  toggleAmbienceMuted: () => void
  setSpeechPlaying: (playerId: string, playing: boolean) => void
  unlock: () => void
}

const SoundContext = createContext<SoundContextValue | null>(null)

export function SoundProvider({ stage, children }: { stage: JourneyStage; children: ReactNode }) {
  const [prefs, setPrefs] = useState<AudioPrefs>(readAudioPrefs)
  const [unlocked, setUnlocked] = useState(false)
  const [docHidden, setDocHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  const [voiceActive, setVoiceActive] = useState(false)

  const bgmRef = useRef<HTMLAudioElement>(null)
  const ambienceRef = useRef<HTMLAudioElement>(null)
  const bgmFadeRef = useRef<FadeState>({ timerId: null, rafId: null })
  const ambienceFadeRef = useRef<FadeState>({ timerId: null, rafId: null })
  const activeSpeechRef = useRef<Set<string>>(new Set())
  const prevVoiceActiveRef = useRef(false)
  const latestRef = useRef({ stage, prefs, docHidden, voiceActive })

  useEffect(() => {
    latestRef.current = { stage, prefs, docHidden, voiceActive }
  }, [stage, prefs, docHidden, voiceActive])

  // Attach subtle global interaction SFX across all app stages.
  useEffect(() => attachGlobalInteractionSfx(), [])

  const handleBlocked = useCallback(() => {
    setUnlocked(false)
  }, [])

  // Start eligible VR market tracks synchronously inside a trusted user gesture.
  const primeFromGesture = useCallback(() => {
    const { stage: curStage, prefs: curPrefs, docHidden: hidden, voiceActive: speaking } = latestRef.current
    setUnlocked(true)
    const bgmGain = computeTargetBgmGain(true, hidden, curStage, curPrefs, speaking)
    const ambGain = computeTargetAmbienceGain(true, hidden, curStage, curPrefs, speaking)
    if (bgmGain > 0) {
      syncTrack(bgmRef.current, BGM_URL, bgmGain, bgmFadeRef.current, 240, handleBlocked)
    }
    if (ambGain > 0) {
      syncTrack(ambienceRef.current, AMBIENCE_URL, ambGain, ambienceFadeRef.current, 260, handleBlocked)
    }
  }, [handleBlocked])

  const updatePrefs = useCallback((updater: (prev: AudioPrefs) => AudioPrefs) => {
    setPrefs(prev => {
      const next = updater(prev)
      saveAudioPrefs(next)
      return next
    })
  }, [])

  // Unlock background audio strictly after the first user interaction.
  useEffect(() => {
    if (unlocked) return
    const onGesture = () => primeFromGesture()
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true })
    window.addEventListener('keydown', onGesture, { capture: true, passive: true })
    return () => {
      window.removeEventListener('pointerdown', onGesture, { capture: true })
      window.removeEventListener('keydown', onGesture, { capture: true })
    }
  }, [unlocked, primeFromGesture])

  // Pause both tracks when tab/document becomes hidden; resume when visible if in VR market.
  useEffect(() => {
    const handleVisibility = () => setDocHidden(document.hidden)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // Clean up timers, rAF loops, and audio elements on unmount.
  useEffect(() => {
    const bgmFade = bgmFadeRef.current
    const ambienceFade = ambienceFadeRef.current
    const bgmEl = bgmRef.current
    const ambienceEl = ambienceRef.current
    return () => {
      cancelFade(bgmFade)
      cancelFade(ambienceFade)
      bgmEl?.pause()
      ambienceEl?.pause()
    }
  }, [])

  const setSpeechPlaying = useCallback((playerId: string, playing: boolean) => {
    const set = activeSpeechRef.current
    if (playing) set.add(playerId)
    else set.delete(playerId)
    setVoiceActive(set.size > 0)
  }, [])

  const inMarket = isMarketStage(stage)
  const targetBgmGain = computeTargetBgmGain(unlocked, docHidden, stage, prefs, voiceActive)
  const targetAmbienceGain = computeTargetAmbienceGain(unlocked, docHidden, stage, prefs, voiceActive)

  useEffect(() => {
    const speechTransition = prevVoiceActiveRef.current !== voiceActive
    const bgmRamp = docHidden ? 0 : speechTransition ? (voiceActive ? 160 : 260) : 240
    const ambRamp = docHidden ? 0 : speechTransition ? (voiceActive ? 160 : 260) : 240
    syncTrack(bgmRef.current, BGM_URL, targetBgmGain, bgmFadeRef.current, bgmRamp, handleBlocked)
    syncTrack(ambienceRef.current, AMBIENCE_URL, targetAmbienceGain, ambienceFadeRef.current, ambRamp, handleBlocked)
    prevVoiceActiveRef.current = voiceActive
  }, [targetBgmGain, targetAmbienceGain, docHidden, voiceActive, handleBlocked])

  const setBgmVolume = useCallback(
    (volume: number) => {
      const clamped = clampPercent(volume, DEFAULT_BGM_VOLUME)
      setUnlocked(true)
      updatePrefs(prev => ({ ...prev, bgmVolume: clamped }))
    },
    [updatePrefs],
  )

  const setBgmMuted = useCallback(
    (muted: boolean) => {
      setUnlocked(true)
      updatePrefs(prev => ({ ...prev, bgmMuted: muted }))
    },
    [updatePrefs],
  )

  const toggleBgmMuted = useCallback(() => {
    setUnlocked(true)
    updatePrefs(prev => ({ ...prev, bgmMuted: !prev.bgmMuted }))
  }, [updatePrefs])

  const setAmbienceVolume = useCallback(
    (volume: number) => {
      const clamped = clampPercent(volume, DEFAULT_AMBIENCE_VOLUME)
      setUnlocked(true)
      updatePrefs(prev => ({ ...prev, ambienceVolume: clamped }))
    },
    [updatePrefs],
  )

  const setAmbienceMuted = useCallback(
    (muted: boolean) => {
      setUnlocked(true)
      updatePrefs(prev => ({ ...prev, ambienceMuted: muted }))
    },
    [updatePrefs],
  )

  const toggleAmbienceMuted = useCallback(() => {
    setUnlocked(true)
    updatePrefs(prev => ({ ...prev, ambienceMuted: !prev.ambienceMuted }))
  }, [updatePrefs])

  const value = useMemo<SoundContextValue>(
    () => ({
      prefs,
      unlocked,
      voiceActive,
      inMarket,
      setBgmVolume,
      setBgmMuted,
      toggleBgmMuted,
      setAmbienceVolume,
      setAmbienceMuted,
      toggleAmbienceMuted,
      setSpeechPlaying,
      unlock: primeFromGesture,
    }),
    [
      prefs,
      unlocked,
      voiceActive,
      inMarket,
      setBgmVolume,
      setBgmMuted,
      toggleBgmMuted,
      setAmbienceVolume,
      setAmbienceMuted,
      toggleAmbienceMuted,
      setSpeechPlaying,
      primeFromGesture,
    ],
  )

  return (
    <SoundContext.Provider value={value}>
      {children}
      <audio ref={bgmRef} loop preload="none" aria-hidden="true" data-audio-track="bgm" />
      <audio ref={ambienceRef} loop preload="none" aria-hidden="true" data-audio-track="ambience" />
    </SoundContext.Provider>
  )
}

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext)
  if (!ctx) throw new Error('useSound must be used inside SoundProvider')
  return ctx
}

export function useSoundOptional(): SoundContextValue | null {
  return useContext(SoundContext)
}
