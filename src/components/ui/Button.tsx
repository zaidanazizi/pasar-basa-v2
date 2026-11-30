import type { ComponentPropsWithRef, ReactNode } from 'react'

type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'className'> & {
  variant?: 'primary' | 'secondary' | 'quiet'
  size?: 'compact' | 'regular' | 'large'
  busyLabel?: string
  className?: string
}

export function Button({
  variant = 'primary', size = 'regular', busyLabel, type = 'button',
  className = '', children, onClick, ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`ui-button ${className}`}
      data-variant={variant}
      data-size={size}
      type={type}
      aria-busy={busyLabel ? true : undefined}
      aria-disabled={busyLabel ? true : props['aria-disabled']}
      onClick={(event) => {
        if (busyLabel || props['aria-disabled'] === true || props['aria-disabled'] === 'true') {
          event.preventDefault()
          return
        }
        onClick?.(event)
      }}
    >
      {busyLabel ? <><span className="ui-spinner" aria-hidden="true" />{busyLabel}</> : children}
    </button>
  )
}

type IconButtonProps = Omit<ButtonProps, 'children' | 'variant' | 'aria-label' | 'busyLabel'> & {
  label: string
  icon: ReactNode
}

export function IconButton({ label, icon, className = '', ...props }: IconButtonProps) {
  return (
    <Button {...props} className={`ui-icon-button ${className}`} variant="secondary" aria-label={label} title={label}>
      {icon}
    </Button>
  )
}
