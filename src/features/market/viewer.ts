import 'pannellum'
import 'pannellum/build/pannellum.css'

type ViewerEvent = 'load' | 'error'
export type PanoramaViewer = {
  on: (event: ViewerEvent, listener: () => void) => void
  off: (event: ViewerEvent, listener: () => void) => void
  destroy: () => void
  resize: () => void
  getHfov: () => number
  setHfov: (value: number, duration: number | false) => void
  lookAt: (pitch: number, yaw: number, hfov: number | undefined, duration: number | false) => void
}

type Hotspot = { pitch: number; yaw: number; cssClass: string; createTooltipFunc: (node: HTMLElement) => void }

export function createViewer(container: HTMLElement, panorama: string, hotSpots: Hotspot[]) {
  const { pannellum } = window as Window & {
    pannellum?: { viewer: (element: HTMLElement, config: Record<string, unknown>) => PanoramaViewer }
  }
  if (!pannellum) throw new Error('Pannellum did not initialize')
  return pannellum.viewer(container, {
    type: 'equirectangular', panorama, hotSpots, autoLoad: true,
    yaw: 0, pitch: 5, hfov: 90, minPitch: -45, maxPitch: 85,
    minHfov: 45, maxHfov: 110, ignoreGPanoXMP: true,
    showControls: false, disableKeyboardCtrl: false, escapeHTML: true,
  })
}
