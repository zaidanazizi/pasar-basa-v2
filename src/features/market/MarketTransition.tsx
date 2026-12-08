import { useEffect, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Surface'
import './market.css'

export function MarketTransition({ onEnter, onBack, notice }: {
  onEnter: () => void; onBack: () => void; notice?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  return (
    <section className="market-transition" aria-labelledby="market-transition-title">
      <h1 id="market-transition-title" className="text-display" lang="jv" ref={heading} tabIndex={-1}>Wayahé menyang pasar.</h1>
      <p className="text-body">Kamu sudah mengenali tujuh kosakata. Sekarang, gunakan yang kamu pelajari untuk memenuhi titipan Ibu di pasar.</p>
      <Panel className="market-reminder" aria-labelledby="market-reminder-title">
        <span className="ui-symbol"><Icon name="book" /></span>
        <div><h2 id="market-reminder-title" className="text-heading-section">Daftar belanja Ibu</h2><p className="text-supporting">Cabai, tomat, dan tiga buah pisang</p></div>
      </Panel>
      <div className="market-transition-actions">
        <Button size="large" onClick={onEnter}>Masuk ke pasar <Icon name="arrow" /></Button>
        <Button variant="quiet" onClick={onBack}><Icon name="back" /> Kembali ke misi</Button>
      </div>
      {notice && <p role="status" className="text-supporting">{notice}</p>}
    </section>
  )
}
