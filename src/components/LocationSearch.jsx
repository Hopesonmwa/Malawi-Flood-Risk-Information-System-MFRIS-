import { MapPin, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { searchLocations } from '../services/locationService'

export function LocationSearch({
  locations,
  selectedLocation,
  onSelectLocation,
  onLocationsChange,
}) {
  const [query, setQuery] = useState('')
  const [islandFilter, setIslandFilter] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [useSampleData, setUseSampleData] = useState(false)
  const [retrySignal, setRetrySignal] = useState(0)

  const sampleLocations = useMemo(
    () =>
      locations
        .filter((location) => {
          const matchesQuery = location.name
            .toLowerCase()
            .includes(query.trim().toLowerCase())
          const matchesIsland = !islandFilter || location.island === islandFilter
          return matchesQuery && matchesIsland
        })
        .map((location) => ({ ...location, source: 'sample' })),
    [locations, query, islandFilter]
  )

  useEffect(() => {
    if (useSampleData) {
      setError('')
      setIsLoading(false)
      setSuggestions(sampleLocations)
      onLocationsChange(sampleLocations)
      return undefined
    }

    const controller = new AbortController()
    let active = true
    setIsLoading(true)
    setError('')

    const timer = setTimeout(() => {
      searchLocations({
        search: query,
        island: islandFilter,
        signal: controller.signal,
      })
        .then((results) => {
          if (!active) return
          setSuggestions(results)
          onLocationsChange(results)
        })
        .catch((requestError) => {
          if (!active || controller.signal.aborted) return
          setSuggestions([])
          onLocationsChange([])
          setError(requestError.message || 'Locations could not be loaded.')
        })
        .finally(() => {
          if (active) setIsLoading(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    query,
    islandFilter,
    useSampleData,
    retrySignal,
    sampleLocations,
    onLocationsChange,
  ])

  return (
    <section className="panel" aria-labelledby="location-search-title">
      <div className="panel-header">
        <h2 id="location-search-title">Find a location</h2>
        <p>Search verified locations in Likoma District.</p>
      </div>
      <label className="search-box">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for an island or small area"
          aria-label="Search islands and small areas by name"
        />
      </label>
      <label className="island-filter">
        <span>Island</span>
        <select
          value={islandFilter}
          onChange={(event) => setIslandFilter(event.target.value)}
          aria-label="Filter locations by island"
        >
          <option value="">All islands</option>
          <option value="Likoma Island">Likoma Island</option>
          <option value="Chizumulu Island">Chizumulu Island</option>
        </select>
      </label>

      {useSampleData && (
        <p className="service-state service-state--sample" role="status">
          Development sample data is in use. These locations are not
          backend-verified and cannot produce assessment results.
          <button type="button" onClick={() => setUseSampleData(false)}>
            Return to backend search
          </button>
        </p>
      )}
      {!useSampleData && error && (
        <div className="service-state service-state--error" role="alert">
          <p>{error}</p>
          <div className="service-actions">
            <button type="button" onClick={() => setRetrySignal((value) => value + 1)}>
              Retry
            </button>
            {import.meta.env.DEV && (
              <button type="button" onClick={() => setUseSampleData(true)}>
                Use development sample data
              </button>
            )}
          </div>
        </div>
      )}
      {isLoading && <p className="service-state" role="status">Loading locations…</p>}
      {!isLoading && !error && suggestions.length > 0 && (
        <ul className="location-list">
          {suggestions.map((location) => (
            <li key={location.id}>
              <button
                type="button"
                className="location-option"
                aria-pressed={selectedLocation?.id === location.id}
                onClick={() => onSelectLocation(location)}
              >
                <span>
                  <span className="location-name">{location.name}</span>
                  <span className="location-detail">
                    {location.island}
                    {location.source === 'sample'
                      ? location.approximateCoordinates
                        ? ' · Approximate development sample'
                        : ' · Development sample; coordinates not verified'
                      : location.coordinates
                        ? ' · Backend location'
                        : ' · Backend location; coordinates unavailable'}
                  </span>
                </span>
                <MapPin size={17} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!isLoading && !error && suggestions.length === 0 && (
        <p className="empty-results">No matching locations were returned.</p>
      )}
    </section>
  )
}
