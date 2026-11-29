import { useEffect, useState } from 'react'
import { CheckCircle2, Info, Play } from 'lucide-react'
import { MapView } from '../components/MapView'
import { Sidebar } from '../components/Sidebar'
import {
  createAssessment,
  getAssessmentById,
} from '../services/assessmentService'

export function Assessment({ location, assessmentId = null }) {
  const [assessment, setAssessment] = useState(null)
  const [isLoadingAssessment, setIsLoadingAssessment] = useState(Boolean(assessmentId))
  const [isRequesting, setIsRequesting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!assessmentId) {
      setAssessment(null)
      setIsLoadingAssessment(false)
      setError('')
      setSuccess('')
      return undefined
    }

    const controller = new AbortController()
    let active = true
    setAssessment(null)
    setIsLoadingAssessment(true)
    setError('')
    setSuccess('')

    getAssessmentById(assessmentId, { signal: controller.signal })
      .then((result) => {
        if (active) setAssessment(result)
      })
      .catch((requestError) => {
        if (active && !controller.signal.aborted) {
          setError(requestError.message || 'The saved assessment could not be loaded.')
        }
      })
      .finally(() => {
        if (active) setIsLoadingAssessment(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [assessmentId])

  async function handleAssessmentRequest() {
    if (location.source !== 'backend') {
      setError('Choose a location returned by the backend before requesting an assessment.')
      return
    }

    setIsRequesting(true)
    setError('')
    setSuccess('')

    try {
      const result = await createAssessment(location.id)
      setAssessment(result)
      setSuccess(`Assessment ${result.id} was returned by the MFRIS service.`)
    } catch (requestError) {
      setError(requestError.message || 'The assessment could not be completed.')
    } finally {
      setIsRequesting(false)
    }
  }

  const displayLocation = assessment?.location ?? location
  const sampleLocation = location.source !== 'backend' && !assessment
  const geometryMessage =
    assessment?.geometryState === 'available' && assessment.geoJSON.features.length > 0
      ? ''
      : assessment?.geometryState === 'invalid'
        ? 'Assessment results were returned, but the zone geometry was not valid GeoJSON.'
        : assessment
          ? 'Assessment results were returned. Classified zone geometry is awaiting valid backend GeoJSON.'
          : 'Real assessment geometry is awaiting a backend assessment response.'

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Flood susceptibility assessment</span>
        <h1>{displayLocation.name}</h1>
        <p>{displayLocation.island} · Likoma District</p>
      </div>
      <div className="assessment-layout">
        <section className="panel assessment-map" aria-labelledby="assessment-map-title">
          <div className="panel-header">
            <div>
              <h2 id="assessment-map-title">Classified flood susceptibility zones</h2>
              <p>
                {assessment
                  ? `Backend assessment ${assessment.id}`
                  : 'Zones will appear when returned by the assessment service.'}
              </p>
            </div>
            <button
              type="button"
              className="button-primary"
              onClick={handleAssessmentRequest}
              disabled={
                isRequesting ||
                isLoadingAssessment ||
                sampleLocation ||
                Boolean(assessmentId)
              }
            >
              <Play size={15} aria-hidden="true" />
              {isLoadingAssessment
                ? 'Loading saved assessment…'
                : isRequesting
                  ? 'Requesting assessment…'
                  : assessmentId
                    ? 'Saved assessment'
                    : 'Assess Flood Susceptibility'}
            </button>
          </div>
          <MapView
            locations={[]}
            selectedLocation={displayLocation}
            large
            geoJSON={assessment?.geoJSON}
            showLocationMarkers={false}
          />
          <p className="map-note" role="status">{geometryMessage}</p>
        </section>
        <div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              <Info size={16} aria-hidden="true" />
              {error}
            </div>
          )}
          {success && (
            <div className="status-banner" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              {success}
            </div>
          )}
          {sampleLocation && !error && (
            <div className="status-banner" role="status">
              <Info size={16} aria-hidden="true" />
              This is a development sample location, not a backend record.
              Assessment requests are enabled only for locations returned by the
              backend.
            </div>
          )}
          {isLoadingAssessment && (
            <p className="service-state" role="status">Loading saved assessment…</p>
          )}
          <div style={{ marginTop: 14 }}>
            <Sidebar assessment={assessment} />
          </div>
        </div>
      </div>
    </>
  )
}
