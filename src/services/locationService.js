import { ApiError, apiRequest } from './api'

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function getCoordinatePair(location) {
  const coordinates = location.coordinates
  let lat
  let lng

  if (Array.isArray(coordinates)) {
    ;[lat, lng] = coordinates
  } else if (isRecord(coordinates)) {
    lat = coordinates.lat ?? coordinates.latitude
    lng = coordinates.lng ?? coordinates.lon ?? coordinates.longitude
  } else {
    lat = location.latitude
    lng = location.longitude
  }

  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return undefined
  }

  return [lat, lng]
}

function normalizeLocation(value) {
  if (
    !isRecord(value) ||
    (typeof value.id !== 'string' && typeof value.id !== 'number') ||
    typeof value.name !== 'string' ||
    typeof value.island !== 'string' ||
    !value.name.trim() ||
    !value.island.trim()
  ) {
    throw new ApiError('The MFRIS service returned location data in an unexpected format.')
  }

  const coordinates = getCoordinatePair(value)

  return {
    id: value.id,
    name: value.name,
    island: value.island,
    ...(coordinates ? { coordinates } : {}),
    source: 'backend',
  }
}

function getLocationList(response) {
  if (Array.isArray(response)) return response
  if (isRecord(response) && Array.isArray(response.data)) return response.data
  if (isRecord(response) && Array.isArray(response.locations)) return response.locations

  throw new ApiError('The MFRIS service returned an unexpected location list.')
}

export async function searchLocations({ search = '', island = '', signal } = {}) {
  const params = {}
  if (search.trim()) params.search = search.trim()
  if (island.trim()) params.island = island.trim()

  const response = await apiRequest('locations', { params, signal })
  return getLocationList(response).map(normalizeLocation)
}

export async function getLocationById(id, { signal } = {}) {
  if (id === undefined || id === null || id === '') {
    throw new ApiError('A location ID is required.')
  }

  const response = await apiRequest(`locations/${encodeURIComponent(id)}`, { signal })
  const location =
    isRecord(response) && isRecord(response.data)
      ? response.data
      : isRecord(response) && isRecord(response.location)
        ? response.location
        : response

  return normalizeLocation(location)
}
