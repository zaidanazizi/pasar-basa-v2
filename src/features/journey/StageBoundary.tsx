import { useEffect, useRef } from 'react'
import { stageLabels } from './stages'
import type { JourneyStage } from './stages'

export function StageBoundary({ stage, notice }: { stage: JourneyStage; notice?: string }) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [stage])

  return (
    <section className="journey-boundary" aria-labelledby="stage-title">
      <h1 id="stage-title" ref={heading} tabIndex={-1} className="text-heading-screen">
        {stageLabels[stage]}
      </h1>
      <p className="text-body">Titik lanjutmu tersimpan. Tahap ini belum tersedia.</p>
      {notice && <p role="status" className="text-supporting">{notice}</p>}
    </section>
  )
}
