import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowCounterClockwise'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowRight'
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowsClockwise'
import { ArrowUpIcon } from '@phosphor-icons/react/dist/ssr/ArrowUp'
import { BookOpenIcon } from '@phosphor-icons/react/dist/ssr/BookOpen'
import { CameraIcon } from '@phosphor-icons/react/dist/ssr/Camera'
import { ChatCircleDotsIcon } from '@phosphor-icons/react/dist/ssr/ChatCircleDots'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle'
import { CheckIcon } from '@phosphor-icons/react/dist/ssr/Check'
import { ConfettiIcon } from '@phosphor-icons/react/dist/ssr/Confetti'
import { CrosshairIcon } from '@phosphor-icons/react/dist/ssr/Crosshair'
import { InfoIcon } from '@phosphor-icons/react/dist/ssr/Info'
import { MinusIcon } from '@phosphor-icons/react/dist/ssr/Minus'
import { MusicNotesIcon } from '@phosphor-icons/react/dist/ssr/MusicNotes'
import { PauseIcon } from '@phosphor-icons/react/dist/ssr/Pause'
import { PlayIcon } from '@phosphor-icons/react/dist/ssr/Play'
import { PlusIcon } from '@phosphor-icons/react/dist/ssr/Plus'
import { QuestionMarkIcon } from '@phosphor-icons/react/dist/ssr/QuestionMark'
import { SpeakerHighIcon } from '@phosphor-icons/react/dist/ssr/SpeakerHigh'
import { SpeakerSlashIcon } from '@phosphor-icons/react/dist/ssr/SpeakerSlash'
import { StorefrontIcon } from '@phosphor-icons/react/dist/ssr/Storefront'
import { WarningCircleIcon } from '@phosphor-icons/react/dist/ssr/WarningCircle'
import { XIcon } from '@phosphor-icons/react/dist/ssr/X'
import type { Icon as PhosphorIcon, IconWeight } from '@phosphor-icons/react'

const icons = {
  book: { component: BookOpenIcon, weight: 'fill' },
  volume: { component: SpeakerHighIcon, weight: 'fill' },
  volumeOff: { component: SpeakerSlashIcon, weight: 'fill' },
  music: { component: MusicNotesIcon, weight: 'fill' },
  store: { component: StorefrontIcon, weight: 'fill' },
  pause: { component: PauseIcon, weight: 'fill' },
  play: { component: PlayIcon, weight: 'fill' },
  close: { component: XIcon, weight: 'bold' },
  check: { component: CheckIcon, weight: 'bold' },
  checkCircle: { component: CheckCircleIcon, weight: 'fill' },
  confetti: { component: ConfettiIcon, weight: 'fill' },
  gaze: { component: CrosshairIcon, weight: 'bold' },
  camera: { component: CameraIcon, weight: 'fill' },
  info: { component: InfoIcon, weight: 'fill' },
  alert: { component: WarningCircleIcon, weight: 'fill' },
  arrow: { component: ArrowRightIcon, weight: 'bold' },
  arrowUp: { component: ArrowUpIcon, weight: 'bold' },
  back: { component: ArrowLeftIcon, weight: 'bold' },
  help: { component: QuestionMarkIcon, weight: 'bold' },
  rotate: { component: ArrowsClockwiseIcon, weight: 'bold' },
  plus: { component: PlusIcon, weight: 'bold' },
  minus: { component: MinusIcon, weight: 'bold' },
  reset: { component: ArrowCounterClockwiseIcon, weight: 'bold' },
  chat: { component: ChatCircleDotsIcon, weight: 'fill' },
} satisfies Record<string, { component: PhosphorIcon; weight: IconWeight }>

export type IconName = keyof typeof icons

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const { component: Glyph, weight } = icons[name]
  return <Glyph aria-hidden="true" focusable="false" size={size} weight={weight} />
}
