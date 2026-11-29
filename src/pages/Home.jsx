import { useCallback, useState } from 'react'
import { ArrowRight, Info } from 'lucide-react'
import { LocationSearch } from '../components/LocationSearch'
import { MapView } from '../components/MapView'
import { DISTRICT_LOCATIONS } from '../data/sampleData'

export function Home({ selectedLocation, onSelectLocation, onOpenAssessment }) {
  const [mapLocations, setMapLocations] = useState([])
  const handleLocationsChange = useCallback((locations) => {
    setMapLocations(locations)
  }, [])
  const usingSampleLocations = mapLocations.some(
    (location) => location.source === 'sample'
  )

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Location search</span>
        <h1>Flood susceptibility assessment</h1>
        <p>Search backend locations in Likoma District to prepare an assessment request.</p>
      </div>
      <div className="home-grid">
        <div>
          <LocationSearch
            locations={DISTRICT_LOCATIONS}
            selectedLocation={selectedLocation}
            onSelectLocation={onSelectLocation}
            onLocationsChange={handleLocationsChange}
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
            <span className="map-status">
              {usingSampleLocations
                ? 'Development sample data'
                : mapLocations.length > 0
                  ? 'Backend locations'
                  : 'Awaiting backend locations'}
            </span>
          </div>
          <MapView
            locations={mapLocations}
            selectedLocation={selectedLocation}
            onSelectLocation={onSelectLocation}
          />
          <p className="map-note">
            <Info size={13} aria-hidden="true" />
            {usingSampleLocations
              ? 'Only the island markers have approximate positions; small-area sample coordinates are not verified. No flood zones are shown.'
              : 'Only backend locations with returned coordinates are mapped. Susceptibility zones appear after an assessment returns GeoJSON.'}
          </p>
        </section>
      </div>
    </>
  )
}