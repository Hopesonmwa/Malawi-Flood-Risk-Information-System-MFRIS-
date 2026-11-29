import { ApiError, apiRequest } from './api'

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null)
}

function normalizeHistoryItem(value) {
  const location = isRecord(value?.location) ? value.location : {}
  const id = firstValue(value?.id, value?.assessment_id)
  const locationName = firstValue(value?.location_name, location.name)
  const island = firstValue(value?.island, location.island)
  const score = firstValue(
    value?.overall_susceptibility_score,
    value?.overall_score,
    value?.overallScore
  )
  const classification = firstValue(
    value?.overall_susceptibility_classification,
    value?.overall_classification,
    value?.overallClassification
  )
  const assessmentDate = firstValue(
    value?.created_at,
    value?.assessment_date,
    value?.createdAt
  )

  if (
    !isRecord(value) ||
    (typeof id !== 'string' && typeof id !== 'number') ||
    typeof locationName !== 'string' ||
    typeof island !== 'string' ||
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    typeof classification !== 'string' ||
    typeof assessmentDate !== 'string'
  ) {
    throw new ApiError('The MFRIS service returned assessment history in an unexpected format.')
  }

  return {
    id,
    locationId: firstValue(value.location_id, location.id) ?? null,
    locationName,
    island,
    assessmentDate,
    overallScore: score,
    overallClassification: classification,
  }
}

export async function getAssessmentHistory({ signal } = {}) {
  const response = await apiRequest('assessments', { signal })
  let records

  if (Array.isArray(response)) {
    records = response
  } else if (isRecord(response) && Array.isArray(response.data)) {
    records = response.data
  } else if (isRecord(response) && Array.isArray(response.assessments)) {
    records = response.assessments
  } else {
    throw new ApiError('The MFRIS service returned an unexpected assessment history list.')
  }

  return records.map(normalizeHistoryItem)
}
