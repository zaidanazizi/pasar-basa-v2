import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

export function Instruction({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ui-utility">
      <span className="ui-symbol"><Icon name="camera" /></span>
      <div><h3 className="text-heading-section">{title}</h3><p className="text-supporting">{children}</p></div>
    </div>
  )
}

export function LoadingState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ui-utility" role="status">
      <span className="ui-symbol" aria-hidden="true"><span className="ui-spinner" /></span>
      <div><h3 className="text-heading-section">{title}</h3><p className="text-supporting">{children}</p></div>
    </div>
  )
}

export function RecoveryState({ title, children, retry }: {
  title: string; children: ReactNode; retry: () => void
}) {
  return (
    <div className="ui-utility" data-recovery>
      <span className="ui-symbol"><Icon name="alert" /></span>
      <div><h3 className="text-heading-section">{title}</h3><p className="text-supporting">{children}</p></div>
      <Button size="compact" variant="secondary" onClick={retry}>Coba lagi</Button>
    </div>
  )
}
