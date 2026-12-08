import { AmbientLight, Box3, DirectionalLight, Group, LoadingManager, Matrix4, Mesh, PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer } from 'three'
import type { Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import dracoWrapper from 'three/addons/libs/draco/gltf/draco_wasm_wrapper.js?url'
import dracoWasm from 'three/addons/libs/draco/gltf/draco_decoder.wasm?url'
import { Controller } from 'mind-ar/dist/mindar-image.prod.js'
import { CameraError } from './camera'
import { arAsset, vocabulary } from './vocabulary'
export type ModelPose = { angle: number; zoom: number }

async function fetchBytes(url: string, signal: AbortSignal, issue: 'models' | 'targets') {
  try {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.arrayBuffer()
  } catch {
    signal.throwIfAborted()
    throw new CameraError(issue)
  }
}

function disposeModel(root: Object3D) {
  const seen = new Set<unknown>()
  root.traverse(object => {
    if (!(object instanceof Mesh)) return
    if (!seen.has(object.geometry)) object.geometry.dispose()
    seen.add(object.geometry)
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (seen.has(material)) continue
      for (const value of Object.values(material)) {
        if (!(value instanceof Texture) || seen.has(value)) continue
        value.dispose()
        const bitmap = value.source.data
        if (typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap && !seen.has(bitmap)) bitmap.close()
        seen.add(bitmap)
        seen.add(value)
      }
      material.dispose()
      seen.add(material)
    }
  })
}

function fitModel(model: Object3D) {
  const bounds = new Box3().setFromObject(model)
  const size = bounds.getSize(new Vector3())
  const longest = Math.max(size.x, size.y, size.z)
  if (!Number.isFinite(longest) || longest <= 0) throw new CameraError('models')
  const fitted = new Group()
  fitted.scale.setScalar(0.7 / longest)
  fitted.position.copy(bounds.getCenter(new Vector3())).multiplyScalar(-fitted.scale.x)
  fitted.position.z += 0.1
  fitted.add(model)
  return fitted
}

export async function startTracking({ viewport, video, signal, onTarget, onError }: {
  viewport: HTMLElement
  video: HTMLVideoElement
  signal: AbortSignal
  onTarget: (index: number | null) => void
  onError: () => void
}) {
  const manager = new LoadingManager().setURLModifier(url => {
    if (url.endsWith('draco_wasm_wrapper.js')) return dracoWrapper
    if (url.endsWith('draco_decoder.wasm')) return dracoWasm
    return url
  })
  const draco = new DRACOLoader(manager).setDecoderConfig({ type: 'wasm' }).setWorkerLimit(1)
  const loader = new GLTFLoader().setDRACOLoader(draco)
  const models = new Set<Object3D>()
  let renderer: WebGLRenderer | undefined
  let observer: ResizeObserver | undefined
  let controller: Controller | undefined
  let shuttingDown = false
  let watchdog: number | undefined
  let workerDeadline: number | undefined
  let lastFrame = performance.now()

  function finishController() {
    window.clearTimeout(workerDeadline)
    controller?.dispose()
    controller = undefined
  }

  function cleanup() {
    if (shuttingDown) return
    shuttingDown = true
    observer?.disconnect()
    window.clearInterval(watchdog)
    if (controller) {
      controller.stopProcessVideo()
      // Let an in-flight inference release its frame tensor before closing the worker.
      workerDeadline = window.setTimeout(finishController, 300)
    }
    renderer?.setAnimationLoop(null)
    for (const model of models) disposeModel(model)
    models.clear()
    draco.dispose()
    renderer?.dispose()
    renderer?.forceContextLoss()
    renderer?.domElement.remove()
  }

  signal.addEventListener('abort', cleanup, { once: true })
  try {
    signal.throwIfAborted()
    const [targetBytes, fitted] = await Promise.all([
      fetchBytes(`${arAsset}targets.mind`, signal, 'targets'),
      Promise.all(vocabulary.map(async ({ model }) => {
        try {
          const bytes = await fetchBytes(`${arAsset}${model}`, signal, 'models')
          signal.throwIfAborted()
          const { scene } = await loader.parseAsync(bytes, '')
          if (signal.aborted || shuttingDown) {
            disposeModel(scene)
            signal.throwIfAborted()
            throw new CameraError('models')
          }
          models.add(scene)
          return fitModel(scene)
        } catch {
          signal.throwIfAborted()
          throw new CameraError('models')
        }
      })),
    ])
    signal.throwIfAborted()

    const scene = new Scene()
    const camera = new PerspectiveCamera()
    const pivots = fitted.map(model => {
      const pivot = new Group()
      model.position.z -= 0.1
      pivot.position.z = 0.1
      pivot.add(model)
      return pivot
    })
    const anchors = pivots.map(model => {
      const anchor = new Group()
      anchor.visible = false
      anchor.matrixAutoUpdate = false
      anchor.add(model)
      scene.add(anchor)
      return anchor
    })
    scene.add(new AmbientLight(0xffffff, 1.8))
    const key = new DirectionalLight(0xffffff, 2)
    key.position.set(1, 2, 4)
    scene.add(key)

    const markerSpace: Matrix4[] = []
    controller = new Controller({ inputWidth: video.videoWidth, inputHeight: video.videoHeight, onUpdate(update) {
      if (update.type === 'processDone') {
        lastFrame = performance.now()
        if (shuttingDown) finishController()
        return
      }
      if (shuttingDown) return
      const { targetIndex, worldMatrix } = update
      const anchor = anchors[targetIndex]
      if (!anchor) return
      const found = worldMatrix !== null
      if (worldMatrix) {
        anchor.matrix.fromArray(worldMatrix).multiply(markerSpace[targetIndex])
        anchor.matrixWorldNeedsUpdate = true
      }
      if (anchor.visible !== found) {
        anchor.visible = found
        onTarget(found ? targetIndex : null)
      }
    } })
    try {
      const { dimensions } = controller.addImageTargetsFromBuffer(targetBytes)
      if (dimensions.length !== anchors.length) throw new Error('Unexpected target count')
      for (const [width, height] of dimensions) {
        markerSpace.push(new Matrix4().makeScale(width, width, width).setPosition(width / 2, height / 2, 0))
      }
    } catch {
      throw new CameraError('targets')
    }

    video.width = video.videoWidth
    video.height = video.videoHeight
    camera.projectionMatrix.fromArray(controller.getProjectionMatrix())
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    renderer = new WebGLRenderer({ alpha: true, antialias: true })
    const surface = renderer
    surface.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    surface.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      if (!shuttingDown) onError()
    })
    viewport.append(surface.domElement)
    // Fit identical intrinsic video and canvas planes to preserve the tracking projection.
    function resize() {
      const scale = Math.min(viewport.clientWidth / video.width, viewport.clientHeight / video.height)
      surface.setSize(Math.max(1, video.width * scale), Math.max(1, video.height * scale))
    }
    observer = new ResizeObserver(resize)
    observer.observe(viewport)
    resize()
    controller.dummyRun(video)
    lastFrame = performance.now()
    controller.processVideo(video)
    surface.setAnimationLoop(() => surface.render(scene, camera))
    watchdog = window.setInterval(() => {
      if (performance.now() - lastFrame > 12_000) onError()
    }, 2000)
    return (index: number, pose: ModelPose) => {
      if (shuttingDown) return
      const pivot = pivots[index]
      pivot.rotation.y = pose.angle * Math.PI / 180
      pivot.scale.setScalar(pose.zoom)
    }
  } catch (error) {
    cleanup()
    throw error
  }
}
