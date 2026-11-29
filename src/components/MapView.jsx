import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet'

export function MapView({ locations, selectedLocation, onSelectLocation, large = false }) {
  const center = selectedLocation?.approximateCoordinates ?? [-12.04, 34.68]

  return (
    <div className={`map-canvas${large ? ' map-canvas--large' : ''}`}>
      <MapContainer
        key={selectedLocation?.id ?? 'district'}
        center={center}
        zoom={selectedLocation ? 9 : 8}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {locations.map((location) => (
          <CircleMarker
            key={location.id}
            center={location.approximateCoordinates}
            radius={selectedLocation?.id === location.id ? 8 : 6}
            pathOptions={{
              color: '#2878B5',
              fillColor: '#6BAED6',
              fillOpacity: 0.9,
              weight: 2,
            }}
            eventHandlers={{ click: () => onSelectLocation?.(location) }}
          >
            <Tooltip>{location.name} (approximate)</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}