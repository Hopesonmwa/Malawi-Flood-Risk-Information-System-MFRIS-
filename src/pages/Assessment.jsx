import { useState } from 'react'
import { Info, Play } from 'lucide-react'
import { MapView } from '../components/MapView'
import { Sidebar } from '../components/Sidebar'
import { DISTRICT_LOCATIONS } from '../data/sampleData'
import { requestAssessment } from '../services/api'

export function Assessment({ location }) {
  const [message, setMessage] = useState('Assessment service is not configured. No results or boundaries are available.')
  const [isRequesting, setIsRequesting] = useState(false)

  async function handleAssessmentRequest() {
    setIsRequesting(true)
    try {
      await requestAssessment(location.id)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsRequesting(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Flood susceptibility assessment</span>
        <h1>{location.name}</h1>
        <p>{location.island} · Likoma District</p>
      </div>
      <div className="assessment-layout">
        <section className="panel assessment-map" aria-labelledby="assessment-map-title">
          <div className="panel-header">
            <div>
              <h2 id="assessment-map-title">Selected location</h2>
              <p>Verified geographical boundary data is not connected.</p>
            </div>
            <button type="button" className="button-primary" onClick={handleAssessmentRequest} disabled={isRequesting}>
              <Play size={15} aria-hidden="true" />
              {isRequesting ? 'Requesting…' : 'Assess Flood Susceptibility'}
            </button>
          </div>
          <MapView locations={DISTRICT_LOCATIONS} selectedLocation={location} large />
          <p className="map-note">Approximate island marker only. No geographical boundary or susceptibility zones are displayed.</p>
        </section>
        <div>
          <div className="status-banner" role="status">
            <Info size={16} aria-hidden="true" />
            {message}
          </div>
          <div style={{ marginTop: 14 }}><Sidebar /></div>
        </div>
      </div>
    </>
  )
}