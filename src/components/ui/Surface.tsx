import type { ComponentPropsWithoutRef, ReactNode } from 'react'

export function Panel({ className = '', ...props }: ComponentPropsWithoutRef<'section'>) {
  return <section {...props} className={`ui-panel ${className}`} />
}

export function LearningPanel({ className = '', ...props }: ComponentPropsWithoutRef<'section'>) {
  return <Panel {...props} className={`ui-learning-panel ${className}`} />
}

export function AmbientBackground({
  children, tone = 'market', className = '',
}: { children: ReactNode; tone?: 'market' | 'garden' | 'harvest'; className?: string }) {
  return <div className={`ui-ambient ${className}`} data-ambient={tone}>{children}</div>
}
