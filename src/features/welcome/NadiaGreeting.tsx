import { useEffect, useRef, useState } from 'react'

const poster = `${import.meta.env.BASE_URL}assets/nadia/welcome-poster.webp`
const clip = `${import.meta.env.BASE_URL}assets/nadia/welcome.webm`
const reducedMotion = '(prefers-reduced-motion: reduce)'

export function NadiaGreeting() {
  const video = useRef<HTMLVideoElement>(null)
  const [usePoster, setUsePoster] = useState(() => window.matchMedia(reducedMotion).matches)
  const [posterAvailable, setPosterAvailable] = useState(true)

  useEffect(() => {
    const preference = window.matchMedia(reducedMotion)
    function respectMotionPreference(event: MediaQueryListEvent) {
      if (event.matches) setUsePoster(true)
    }
    preference.addEventListener('change', respectMotionPreference)
    return () => preference.removeEventListener('change', respectMotionPreference)
  }, [])

  useEffect(() => {
    const player = video.current
    if (usePoster || !player) return
    let active = true
    void player.play().catch(() => {
      if (active) setUsePoster(true)
    })
    return () => {
      active = false
      player.pause()
    }
  }, [usePoster])

  return (
    <div className="welcome-art">
      {usePoster
        ? posterAvailable && (
          <img src={poster} width={720} height={1280} alt="" onError={() => setPosterAvailable(false)} />
        )
        : (
          <video ref={video} src={clip} poster={poster} width={720} height={1280} aria-hidden="true"
            autoPlay muted playsInline loop preload="auto" onError={() => setUsePoster(true)} />
        )}
    </div>
  )
}
