import { MapLegend } from './MapLegend'
import { SusceptibilityCard } from './SusceptibilityCard'

export function Sidebar() {
  return (
    <aside className="assessment-sidebar" aria-label="Assessment information">
      <SusceptibilityCard />
      <section className="panel sidebar-section">
        <h2>Map classification</h2>
        <p className="small-muted">Colours are reserved for use when verified assessment zones are returned.</p>
        <MapLegend />
      </section>
      <section className="panel sidebar-section">
        <h2>Contributing factors</h2>
        <p className="small-muted">No GIS factors are available until the assessment service is connected.</p>
      </section>
      <section className="panel sidebar-section">
        <h2>Preparedness</h2>
        <p className="small-muted">Follow current local authority alerts and emergency guidance. No location-specific recommendation is available.</p>
      </section>
    </aside>
  )
}