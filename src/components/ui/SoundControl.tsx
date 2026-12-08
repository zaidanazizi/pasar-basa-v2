import { useEffect, useId, useRef, useState } from 'react'
import { useSoundOptional } from '../../features/audio/SoundContext'
import { IconButton } from './Button'
import { Icon } from './Icon'

export function SoundControl() {
  const sound = useSoundOptional()
  const [open, setOpen] = useState(false)
  const popoverId = useId()
  const bgmSliderId = useId()
  const ambienceSliderId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [open])

  if (!sound) return null

  const { prefs, setBgmVolume, toggleBgmMuted, setAmbienceVolume, toggleAmbienceMuted, unlock } = sound
  const bgmSilent = prefs.bgmMuted || prefs.bgmVolume === 0
  const ambienceSilent = prefs.ambienceMuted || prefs.ambienceVolume === 0
  const allSilent = bgmSilent && ambienceSilent

  return (
    <div className="ui-sound" ref={rootRef}>
      <IconButton
        ref={triggerRef}
        className="ui-sound-trigger"
        label="Pengaturan suara"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-haspopup="dialog"
        data-muted={allSilent ? 'true' : undefined}
        icon={<Icon name={allSilent ? 'volumeOff' : 'volume'} />}
        onClick={() => {
          unlock()
          setOpen(prev => !prev)
        }}
      />
      {open && (
        <div
          id={popoverId}
          className="ui-sound-popover"
          role="dialog"
          aria-label="Pengaturan suara"
        >
          <div className="ui-sound-row" data-muted={bgmSilent ? 'true' : undefined}>
            <div className="ui-sound-row-head">
              <label htmlFor={bgmSliderId} className="ui-sound-label">
                <Icon name="music" size={18} />
                <span>Musik latar</span>
              </label>
              <span className="ui-sound-value" aria-live="off">
                {prefs.bgmMuted ? 'Mati' : `${prefs.bgmVolume}%`}
              </span>
            </div>
            <div className="ui-sound-controls">
              <button
                type="button"
                className="ui-sound-mute"
                aria-pressed={prefs.bgmMuted}
                aria-label={prefs.bgmMuted ? 'Aktifkan musik latar' : 'Bisukan musik latar'}
                data-muted={prefs.bgmMuted ? 'true' : undefined}
                onClick={toggleBgmMuted}
              >
                <Icon name={prefs.bgmMuted ? 'volumeOff' : 'volume'} size={18} />
              </button>
              <input
                id={bgmSliderId}
                type="range"
                className="ui-sound-slider"
                min={0}
                max={100}
                step={1}
                value={prefs.bgmVolume}
                aria-label="Volume musik latar"
                aria-valuetext={`${prefs.bgmVolume}%`}
                onChange={event => setBgmVolume(Number(event.target.value))}
              />
            </div>
          </div>

          <div className="ui-sound-row" data-muted={ambienceSilent ? 'true' : undefined}>
            <div className="ui-sound-row-head">
              <label htmlFor={ambienceSliderId} className="ui-sound-label">
                <Icon name="store" size={18} />
                <span>Suasana pasar</span>
              </label>
              <span className="ui-sound-value" aria-live="off">
                {prefs.ambienceMuted ? 'Mati' : `${prefs.ambienceVolume}%`}
              </span>
            </div>
            <div className="ui-sound-controls">
              <button
                type="button"
                className="ui-sound-mute"
                aria-pressed={prefs.ambienceMuted}
                aria-label={prefs.ambienceMuted ? 'Aktifkan suasana pasar' : 'Bisukan suasana pasar'}
                data-muted={prefs.ambienceMuted ? 'true' : undefined}
                onClick={toggleAmbienceMuted}
              >
                <Icon name={prefs.ambienceMuted ? 'volumeOff' : 'volume'} size={18} />
              </button>
              <input
                id={ambienceSliderId}
                type="range"
                className="ui-sound-slider"
                min={0}
                max={100}
                step={1}
                value={prefs.ambienceVolume}
                aria-label="Volume suasana pasar"
                aria-valuetext={`${prefs.ambienceVolume}%`}
                onChange={event => setAmbienceVolume(Number(event.target.value))}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
