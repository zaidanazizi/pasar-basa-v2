import { useEffect, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Surface'
import './mission-briefing.css'

const shoppingList = [
  { name: 'Cabai', illustration: 'cabai.svg' },
  { name: 'Tomat', illustration: 'tomat.svg' },
  { name: 'Pisang', illustration: 'pisang.svg' },
]

export function MissionBriefing({ onContinue, onBack, notice }: {
  onContinue: () => void; onBack: () => void; notice?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { heading.current?.focus() }, [])

  return (
    <section className="mission-briefing" aria-labelledby="briefing-title">
      <div className="briefing-intro">
        <h1 id="briefing-title" className="text-display" ref={heading} tabIndex={-1} lang="jv">Titipan saka Ibu.</h1>
        <p className="text-body">Ibu minta kamu membeli tiga bahan di pasar. Kenali dulu nama-namanya dalam bahasa Jawa.</p>
      </div>

      <Panel className="briefing-list-panel" aria-labelledby="briefing-list-title">
        <h2 id="briefing-list-title" className="text-heading-section">Daftar belanja</h2>
        <ul className="briefing-list" role="list">
          {shoppingList.map(({ name, illustration }) => (
            <li key={name}>
              <img src={`${import.meta.env.BASE_URL}assets/produce/${illustration}`} alt="" width={400} height={280} />
              <span>{name}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="briefing-actions">
        <Button size="large" onClick={onContinue}>Siapkan kamera <Icon name="arrow" /></Button>
        <Button variant="quiet" size="compact" onClick={onBack}><Icon name="back" /> Kembali ke awal</Button>
        {notice && <p role="status" className="text-supporting">{notice}</p>}
      </div>
    </section>
  )
}
