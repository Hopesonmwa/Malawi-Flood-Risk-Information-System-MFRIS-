import { MapPin, Search } from 'lucide-react'
import { useState } from 'react'

export function LocationSearch({ locations, selectedLocation, onSelectLocation }) {
  const [query, setQuery] = useState('')
  const filteredLocations = locations.filter((location) =>
    location.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <section className="panel" aria-labelledby="location-search-title">
      <div className="panel-header">
        <h2 id="location-search-title">Find a location</h2>
        <p>Search the two islands in Likoma District.</p>
      </div>
      <label className="search-box">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by island name"
          aria-label="Search by island name in Likoma District"
        />
      </label>
      {filteredLocations.length > 0 ? (
        <ul className="location-list">
          {filteredLocations.map((location) => (
            <li key={location.id}>
              <button
                type="button"
                className="location-option"
                aria-pressed={selectedLocation.id === location.id}
                onClick={() => onSelectLocation(location)}
              >
                <span>
                  <span className="location-name">{location.name}</span>
                  <span className="location-detail">{location.island} · Approximate map position</span>
                </span>
                <MapPin size={17} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-results">No matching island in Likoma District.</p>
      )}
    </section>
  )
}