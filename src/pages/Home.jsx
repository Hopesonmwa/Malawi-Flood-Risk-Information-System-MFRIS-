import { ArrowRight, Info } from 'lucide-react'
import { LocationSearch } from '../components/LocationSearch'
import { MapView } from '../components/MapView'
import { DISTRICT_LOCATIONS } from '../data/sampleData'

export function Home({ selectedLocation, onSelectLocation, onOpenAssessment }) {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Location search</span>
        <h1>Flood susceptibility assessment</h1>
        <p>Select an island in Likoma District to prepare an assessment request.</p>
      </div>
      <div className="home-grid">
        <div>
          <LocationSearch
            locations={DISTRICT_LOCATIONS}
            selectedLocation={selectedLocation}
            onSelectLocation={onSelectLocation}
          />
          <button type="button" className="button-primary" style={{ marginTop: 14 }} onClick={onOpenAssessment}>
            Continue to assessment <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <section className="panel map-panel" aria-labelledby="map-preview-title">
          <div className="panel-header">
            <div>
              <h2 id="map-preview-title">Likoma District map preview</h2>
              <p>Likoma Island and Chizumulu Island</p>
            </div>
            <span className="map-status">Approximate markers</span>
          </div>
          <MapView
            locations={DISTRICT_LOCATIONS}
            selectedLocation={selectedLocation}
            onSelectLocation={onSelectLocation}
          />
          <p className="map-note"><Info size={13} aria-hidden="true" /> Map points are approximate orientation markers, not settlement data or district boundaries.</p>
        </section>
      </div>
    </>
  )
}