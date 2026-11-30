import type { ReactNode } from 'react'

const drawings = {
  book: <><path d="M12 6a6 6 0 0 0-4-1.5H4v13h4a6 6 0 0 1 4 1.5 6 6 0 0 1 4-1.5h4v-13h-4A6 6 0 0 0 12 6Z" /><path d="M12 6v13" /></>,
  volume: <><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" /></>,
  pause: <><path d="M9 5v14M15 5v14" /></>,
  play: <path d="m9 5 10 7-10 7V5Z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
  camera: <><path d="M4 7h4l2-2h4l2 2h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6 6-6-6 6-6" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9 9a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2.3m0 3h.01" /></>,
  rotate: <path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  reset: <path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5" />,
} satisfies Record<string, ReactNode>

export function Icon({ name }: { name: keyof typeof drawings }) {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {drawings[name]}
    </svg>
  )
}
