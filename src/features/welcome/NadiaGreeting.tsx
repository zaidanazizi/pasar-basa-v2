import { useEffect, useId, useRef, useState } from 'react'
import { IconButton } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'

const poster = `${import.meta.env.BASE_URL}assets/nadia/welcome-poster.webp`
const clip = `${import.meta.env.BASE_URL}assets/nadia/welcome.webm`
const reducedMotion = '(prefers-reduced-motion: reduce)'

export function NadiaGreeting() {
  const video = useRef<HTMLVideoElement>(null)
  const videoId = useId()
  const [usePoster, setUsePoster] = useState(() => window.matchMedia(reducedMotion).matches)
  const [posterAvailable, setPosterAvailable] = useState(true)
  const [playing, setPlaying] = useState(false)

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

  function togglePlayback() {
    const player = video.current
    if (!player) return
    if (player.paused) {
      void player.play().catch(() => setUsePoster(true))
    } else {
      player.pause()
    }
  }

  return (
    <div className="welcome-art">
      {usePoster
        ? posterAvailable && (
          <img src={poster} width={720} height={1280} alt="" onError={() => setPosterAvailable(false)} />
        )
        : (
          <>
            <video id={videoId} ref={video} src={clip} poster={poster} width={720} height={1280} aria-hidden="true"
              autoPlay muted playsInline loop preload="auto" onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)} onError={() => setUsePoster(true)} />
            <IconButton
              className="welcome-motion-toggle"
              aria-controls={videoId}
              label={playing ? 'Jeda animasi Nadia' : 'Putar animasi Nadia'}
              icon={<Icon name={playing ? 'pause' : 'play'} />}
              onClick={togglePlayback}
            />
          </>
        )}
    </div>
  )
}
