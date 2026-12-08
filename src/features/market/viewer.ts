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
  getPitch: () => number
  getYaw: () => number
  lookAt: (pitch: number, yaw: number, hfov: number | undefined, duration: number | false) => void
  isOrientationSupported: () => boolean
  startOrientation: () => void
  stopOrientation: () => void
  isOrientationActive: () => boolean
}

type Hotspot = { pitch: number; yaw: number; cssClass: string; createTooltipFunc: (node: HTMLElement) => void }
type InitialView = { yaw: number; pitch: number }

export function createViewer(
  container: HTMLElement,
  panorama: string,
  hotSpots: Hotspot[],
  initialView: InitialView = { yaw: 0, pitch: 5 },
) {
  const { pannellum } = window as Window & {
    pannellum?: { viewer: (element: HTMLElement, config: Record<string, unknown>) => PanoramaViewer }
  }
  if (!pannellum) throw new Error('Pannellum did not initialize')
  return pannellum.viewer(container, {
    type: 'equirectangular', panorama, hotSpots, autoLoad: true,
    yaw: initialView.yaw, pitch: initialView.pitch, hfov: 90, minPitch: -75, maxPitch: 85,
    minHfov: 45, maxHfov: 110, ignoreGPanoXMP: true,
    showControls: false, disableKeyboardCtrl: false, escapeHTML: true,
  })
}
