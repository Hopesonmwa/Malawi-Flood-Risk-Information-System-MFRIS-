function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isPosition(value) {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    value[1] >= -90 &&
    value[1] <= 90
  )
}

function isPositionList(value) {
  return Array.isArray(value) && value.length > 0 && value.every(isPosition)
}

function isGeometry(value) {
  if (!isRecord(value) || typeof value.type !== 'string') return false
  if (value.type === 'GeometryCollection') {
    return Array.isArray(value.geometries) && value.geometries.every(isGeometry)
  }
  if (!Array.isArray(value.coordinates)) return false

  if (value.type === 'Point') return isPosition(value.coordinates)
  if (value.type === 'MultiPoint' || value.type === 'LineString') {
    return isPositionList(value.coordinates)
  }
  if (value.type === 'MultiLineString' || value.type === 'Polygon') {
    return (
      Array.isArray(value.coordinates) &&
      value.coordinates.length > 0 &&
      value.coordinates.every(isPositionList)
    )
  }
  if (value.type === 'MultiPolygon') {
    return (
      Array.isArray(value.coordinates) &&
      value.coordinates.length > 0 &&
      value.coordinates.every(
        (polygon) =>
          Array.isArray(polygon) &&
          polygon.length > 0 &&
          polygon.every(isPositionList)
      )
    )
  }
  return false
}

export function isFeatureCollection(value) {
  return (
    isRecord(value) &&
    value.type === 'FeatureCollection' &&
    Array.isArray(value.features) &&
    value.features.every(
      (feature) =>
        isRecord(feature) &&
        feature.type === 'Feature' &&
        isGeometry(feature.geometry)
    )
  )
}
