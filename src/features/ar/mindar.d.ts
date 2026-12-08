declare module 'mind-ar/dist/mindar-image.prod.js' {
  export type TrackingUpdate = { type: 'processDone' } | {
    type: 'updateMatrix'; targetIndex: number; worldMatrix: number[] | null
  }

  export class Controller {
    constructor(options: { inputWidth: number; inputHeight: number; onUpdate: (update: TrackingUpdate) => void })
    addImageTargetsFromBuffer(bytes: ArrayBuffer): { dimensions: [number, number][] }
    getProjectionMatrix(): number[]
    dummyRun(video: HTMLVideoElement): void
    processVideo(video: HTMLVideoElement): void
    stopProcessVideo(): void
    dispose(): void
  }
}
