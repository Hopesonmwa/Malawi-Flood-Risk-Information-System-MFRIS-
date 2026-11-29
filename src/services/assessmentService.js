import { ApiError, apiRequest } from './api'
import { isFeatureCollection } from '../utils/geojson'

const SUSCEPTIBILITY_CLASSES = new Set([
  'Very Low',
  'Low',
  'Moderate',
  'High',
  'Very High',
])

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null)
}

function unwrapAssessment(response) {
  if (!isRecord(response)) return response
  if (isRecord(response.assessment)) return response.assessment
  if (isRecord(response.data)) {
    return isRecord(response.data.assessment)
      ? response.data.assessment
      : response.data
  }
  return response
}

function normalizeLocation(value) {
  if (
    !isRecord(value) ||
    (typeof value.id !== 'string' && typeof value.id !== 'number') ||
    typeof value.name !== 'string' ||
    typeof value.island !== 'string'
  ) {
    throw new ApiError('The assessment response is missing valid location details.')
  }

  const location = {
    id: value.id,
    name: value.name,
    island: value.island,
    source: 'backend',
  }
  const coordinates = value.coordinates

  if (
    Array.isArray(coordinates) &&
    coordinates.length >= 2 &&
    typeof coordinates[0] === 'number' &&
    typeof coordinates[1] === 'number' &&
    Number.isFinite(coordinates[0]) &&
    Number.isFinite(coordinates[1])
  ) {
    location.coordinates = coordinates
  } else if (
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude)
  ) {
    location.coordinates = [value.latitude, value.longitude]
  }

  return location
}

function normalizeItemList(value, kind) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    throw new ApiError(`The assessment response contains invalid ${kind} data.`)
  }

  return value.map((item) => {
    if (typeof item === 'string') {
      return { title: item, detail: '' }
    }
    if (!isRecord(item)) {
      throw new ApiError(`The assessment response contains invalid ${kind} data.`)
    }
    return {
      title: String(item.title ?? item.name ?? item.factor ?? item.priority ?? 'Details'),
      detail: String(item.description ?? item.detail ?? item.value ?? ''),
    }
  })
}

export function normalizeAssessment(response) {
  const value = unwrapAssessment(response)
  if (!isRecord(value)) {
    throw new ApiError('The MFRIS service returned an empty assessment response.')
  }

  const id = firstValue(value.id, value.assessment_id)
  const score = firstValue(
    value.overall_susceptibility_score,
    value.overall_score,
    value.overallScore
  )
  const classification = firstValue(
    value.overall_susceptibility_classification,
    value.overall_classification,
    value.overallClassification
  )
  const locationValue = firstValue(value.location, value.selected_location)
  const createdAt = firstValue(value.created_at, value.assessment_date, value.createdAt)

  if (
    (typeof id !== 'string' && typeof id !== 'number') ||
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    typeof classification !== 'string' ||
    !SUSCEPTIBILITY_CLASSES.has(classification)
  ) {
    throw new ApiError('The MFRIS service returned assessment data in an unexpected format.')
  }

  const location = normalizeLocation(locationValue)
  const geoJSON = firstValue(
    value.zones_geojson,
    value.zonesGeoJSON,
    value.geojson,
    value.geoJSON
  )
  const factors = firstValue(value.contributing_factors, value.contributingFactors)
  const recommendations = value.recommendations

  return {
    id,
    location,
    overallScore: score,
    overallClassification: classification,
    geoJSON: isFeatureCollection(geoJSON) ? geoJSON : null,
    geometryState:
      geoJSON === undefined || geoJSON === null
        ? 'missing'
        : isFeatureCollection(geoJSON)
          ? 'available'
          : 'invalid',
    contributingFactors: normalizeItemList(factors, 'contributing factor'),
    recommendations: normalizeItemList(recommendations, 'recommendation'),
    createdAt: typeof createdAt === 'string' ? createdAt : '',
  }
}

export async function createAssessment(locationId, { signal } = {}) {
  if (locationId === undefined || locationId === null || locationId === '') {
    throw new ApiError('Select a location returned by the MFRIS service before assessing.')
  }

  const response = await apiRequest('assessments', {
    method: 'POST',
    data: { location_id: locationId },
    signal,
  })
  return normalizeAssessment(response)
}

export async function getAssessmentById(id, { signal } = {}) {
  if (id === undefined || id === null || id === '') {
    throw new ApiError('An assessment ID is required.')
  }

  const response = await apiRequest(`assessments/${encodeURIComponent(id)}`, { signal })
  return normalizeAssessment(response)
}
