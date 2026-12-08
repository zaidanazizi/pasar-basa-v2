import { useEffect, useId, useRef, useState } from 'react'
import { useSoundOptional } from '../../features/audio/SoundContext'
import { IconButton } from './Button'
import { Icon } from './Icon'

export function AudioControl({ src, word }: { src: string; word: string }) {
  const playerId = useId()
  const sound = useSoundOptional()
  const setSpeechPlaying = sound?.setSpeechPlaying
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const player = audio.current
    return () => {
      player?.pause()
      setSpeechPlaying?.(playerId, false)
    }
  }, [playerId, setSpeechPlaying])

  async function togglePlayback() {
    const player = audio.current
    if (!player) return
    if (!player.paused) {
      player.pause()
      return
    }

    setFailed(false)
    if (player.error) player.load()
    try {
      await player.play()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true)
    }
  }

  return (
    <div className="ui-audio">
      <div className="ui-audio-control">
        <IconButton
          label={`${playing ? 'Jeda' : 'Putar'} pelafalan ${word}`}
          icon={<Icon name={playing ? 'pause' : 'volume'} />}
          onClick={() => void togglePlayback()}
        />
        <span aria-hidden="true">{playing ? 'Jeda audio' : 'Dengarkan pelafalan'}</span>
      </div>
      <audio ref={audio} src={src} preload="none"
        onPlaying={() => { setPlaying(true); sound?.setSpeechPlaying(playerId, true) }}
        onPause={() => { setPlaying(false); sound?.setSpeechPlaying(playerId, false) }}
        onEnded={() => { setPlaying(false); sound?.setSpeechPlaying(playerId, false) }}
        onError={() => { setPlaying(false); setFailed(true); sound?.setSpeechPlaying(playerId, false) }}
      />
      <p className="ui-audio-status text-supporting" role="status">{failed && 'Audio belum bisa diputar. Coba lagi.'}</p>
    </div>
  )
}
