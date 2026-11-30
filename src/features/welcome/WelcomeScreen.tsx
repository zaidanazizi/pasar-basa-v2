import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { NadiaGreeting } from './NadiaGreeting'

export function WelcomeScreen({ onStart, notice, focusStart }: {
  onStart: () => void; notice?: string; focusStart?: boolean
}) {
  return (
    <section className="welcome-stage" aria-labelledby="welcome-title">
      <h1 id="welcome-title" className="welcome-title" lang="jv">
        <span>Ayo, sinau</span>{' '}
        <span>basa Jawa.</span>
      </h1>
      <div className="welcome-actions">
        <p className="welcome-description">Kenali bahasa Jawa lewat petualangan di pasar.</p>
        <Button size="large" onClick={onStart} autoFocus={focusStart}>
          Mulai belajar <Icon name="arrow" />
        </Button>
        {notice && <p role="status" className="text-supporting">{notice}</p>}
      </div>
      <NadiaGreeting />
    </section>
  )
}
