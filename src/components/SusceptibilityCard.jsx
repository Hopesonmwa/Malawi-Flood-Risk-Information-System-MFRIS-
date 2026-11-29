import { Info } from 'lucide-react'

export function SusceptibilityCard() {
  return (
    <section className="panel susceptibility-card" aria-labelledby="summary-title">
      <h2 id="summary-title">Overall susceptibility</h2>
      <p className="score-placeholder">Not assessed</p>
      <p className="small-muted">A score and classification will appear when the GIS assessment service is available.</p>
      <div className="status-banner" style={{ marginTop: 14 }}>
        <Info size={16} aria-hidden="true" />
        No susceptibility result is being shown or inferred.
      </div>
    </section>
  )
}