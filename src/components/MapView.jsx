import L from 'leaflet'
import { useEffect } from 'react'
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from 'react-leaflet'
import { useMap } from 'react-leaflet'
import { isFeatureCollection } from '../utils/geojson'

const CLASS_COLORS = {
  'Very Low': '#8BCF9B',
  Low: '#C9DF75',
  Moderate: '#F4D35E',
  High: '#F29E4C',
  'Very High': '#D9534F',
}

function getCoordinates(location) {
  if (
    Array.isArray(location?.coordinates) &&
    location.coordinates.length >= 2 &&
    location.coordinates.every(Number.isFinite)
  ) {
    return location.coordinates
  }
  if (
    Array.isArray(location?.approximateCoordinates) &&
    location.approximateCoordinates.length >= 2
  ) {
    return location.approximateCoordinates
  }
  return null
}

function getFeatureClassification(feature) {
  const properties = feature.properties ?? {}
  return (
    properties.classification ??
    properties.susceptibility_classification ??
    properties.susceptibilityClass ??
    'Unclassified'
  )
}

function getFeatureScore(feature) {
  const properties = feature.properties ?? {}
  return (
    properties.score ??
    properties.susceptibility_score ??
    properties.susceptibilityScore ??
    'Not provided'
  )
}

function getFeatureStyle(feature) {
  const classification = getFeatureClassification(feature)
  const color = CLASS_COLORS[classification] ?? '#6B7280'
  return {
    color,
    fillColor: color,
    fillOpacity: 0.65,
    weight: 2,
  }
}

function bindFeaturePopup(feature, layer) {
  const content = document.createElement('div')
  const classification = document.createElement('strong')
  classification.textContent = String(getFeatureClassification(feature))
  const score = document.createElement('div')
  score.textContent = `Score: ${String(getFeatureScore(feature))}`
  content.append(classification, score)
  layer.bindPopup(content)
}

function AssessmentGeoJSON({ data }) {
  const map = useMap()

  useEffect(() => {
    if (!isFeatureCollection(data) || data.features.length === 0) return
    const bounds = L.geoJSON(data).getBounds()
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [20, 20], maxZoom: 15 })
    }
  }, [data, map])

  return (
    <GeoJSON
      data={data}
      style={getFeatureStyle}
      onEachFeature={bindFeaturePopup}
    />
  )
}

export function MapView({
  locations = [],
  selectedLocation,
  onSelectLocation,
  large = false,
  geoJSON = null,
  showLocationMarkers = true,
}) {
  const selectedCoordinates = getCoordinates(selectedLocation)
  const firstLocationCoordinates = locations
    .map(getCoordinates)
    .find((coordinates) => coordinates !== null)
  const center = selectedCoordinates ?? firstLocationCoordinates ?? [-12.04, 34.68]
  const validGeoJSON = isFeatureCollection(geoJSON)

  return (
    <div className={`map-canvas${large ? ' map-canvas--large' : ''}`}>
      <MapContainer
        key={selectedLocation?.id ?? 'district'}
        center={center}
        zoom={selectedCoordinates ? 12 : 8}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validGeoJSON && geoJSON.features.length > 0 && (
          <AssessmentGeoJSON data={geoJSON} />
        )}
        {showLocationMarkers &&
          locations.map((location) => {
            const coordinates = getCoordinates(location)
            if (!coordinates) return null

            return (
              <CircleMarker
                key={location.id}
                center={coordinates}
                radius={selectedLocation?.id === location.id ? 8 : 6}
                pathOptions={{
                  color: '#2878B5',
                  fillColor: '#6BAED6',
                  fillOpacity: 0.9,
                  weight: 2,
                }}
                eventHandlers={{ click: () => onSelectLocation?.(location) }}
              >
                <Tooltip>
                  {location.name}
                  {location.source === 'sample' ? ' (approximate sample)' : ''}
                </Tooltip>
              </CircleMarker>
            )
          })}
      </MapContainer>
    </div>
  )
}
