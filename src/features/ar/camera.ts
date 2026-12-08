export type CameraIssue = 'denied' | 'unavailable' | 'busy' | 'unsupported' | 'timeout' | 'targets' | 'models' | 'engine'

export class CameraError extends Error {
  constructor(readonly issue: CameraIssue) { super(issue) }
}

export const stopCamera = (stream: MediaStream) => stream.getTracks().forEach(track => track.stop())

// Permission prompts cannot be canceled. Keep the request exclusive until it settles.
let pendingCamera = false

export async function requestCamera(signal: AbortSignal) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported')
  if (pendingCamera) throw new CameraError('busy')
  pendingCamera = true
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
    })
    if (signal.aborted) {
      stopCamera(stream)
      signal.throwIfAborted()
    }
    return stream
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof DOMException) {
      if (['NotAllowedError', 'SecurityError'].includes(error.name)) throw new CameraError('denied')
      if (['NotFoundError', 'OverconstrainedError'].includes(error.name)) throw new CameraError('unavailable')
      if (['NotReadableError', 'AbortError'].includes(error.name)) throw new CameraError('busy')
    }
    throw error
  } finally {
    pendingCamera = false
  }
}
