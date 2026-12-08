import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { IconButton } from './Button'
import { Icon } from './Icon'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  actions: ReactNode
  closeGazeId?: string
  overlay?: ReactNode
}

function keepTabInDialog(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== 'Tab') return

  const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex], [contenteditable="true"]',
  )].filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length > 0)
  const first = focusable[0]
  const last = focusable.at(-1)
  const active = document.activeElement

  if (!first || !last) {
    event.preventDefault()
  } else if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !event.currentTarget.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

export function Dialog({ open, onClose, title, children, actions, closeGazeId, overlay }: DialogProps) {
  const element = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = element.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog className="ui-dialog" ref={element} aria-labelledby={titleId} aria-describedby={descriptionId}
      onClose={onClose} onKeyDown={keepTabInDialog}>
      <div className="ui-dialog-heading">
        <h2 id={titleId} className="text-heading-screen">{title}</h2>
        <IconButton
          label="Tutup dialog"
          icon={<Icon name="close" />}
          data-gaze-target={closeGazeId ? 'interface' : undefined}
          data-gaze-id={closeGazeId}
          onClick={() => element.current?.close()}
        />
      </div>
      <div className="text-body" id={descriptionId}>{children}</div>
      <div className="ui-dialog-actions">{actions}</div>
      {overlay}
    </dialog>
  )
}
