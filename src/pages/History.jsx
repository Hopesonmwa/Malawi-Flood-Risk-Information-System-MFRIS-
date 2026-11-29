import { ClipboardList } from 'lucide-react'

export function History() {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Assessment history</span>
        <h1>Previous assessments</h1>
        <p>Completed assessments will be listed here when the GIS service is connected.</p>
      </div>
      <section className="panel history-empty" aria-live="polite">
        <div>
          <ClipboardList size={28} aria-hidden="true" />
          <h2>No assessment records</h2>
          <p>There are no verified assessment results to display. This page does not include sample scores or fabricated records.</p>
        </div>
      </section>
    </>
  )
}