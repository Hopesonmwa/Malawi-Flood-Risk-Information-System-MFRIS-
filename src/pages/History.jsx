import { useEffect, useState } from 'react'
import { ArrowRight, ClipboardList, RotateCw } from 'lucide-react'
import { getAssessmentHistory } from '../services/historyService'

export function History({ onViewAssessment, onGoToSearch }) {
  const [records, setRecords] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [retrySignal, setRetrySignal] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setIsLoading(true)
    setError('')

    getAssessmentHistory({ signal: controller.signal })
      .then((results) => {
        if (active) setRecords(results)
      })
      .catch((requestError) => {
        if (active && !controller.signal.aborted) {
          setError(requestError.message || 'Assessment history could not be loaded.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retrySignal])

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">Assessment history</span>
        <h1>Previous assessments</h1>
        <p>Saved assessments are retrieved from the MFRIS backend.</p>
      </div>
      {isLoading && <p className="service-state" role="status">Loading assessment history…</p>}
      {error && (
        <section className="panel history-empty" role="alert">
          <div>
            <p>{error}</p>
            <div className="service-actions service-actions--center">
              <button
                type="button"
                onClick={() => setRetrySignal((value) => value + 1)}
              >
                <RotateCw size={14} aria-hidden="true" />
                Retry
              </button>
              <button type="button" onClick={onGoToSearch}>
                Return to location search
              </button>
            </div>
          </div>
        </section>
      )}
      {!isLoading && !error && records.length === 0 && (
        <section className="panel history-empty" aria-live="polite">
          <div>
            <ClipboardList size={28} aria-hidden="true" />
            <h2>No saved assessments</h2>
            <p>The backend has not returned any saved assessment records.</p>
            <button type="button" className="button-primary" onClick={onGoToSearch}>
              Location search <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
      {!isLoading && !error && records.length > 0 && (
        <section className="panel history-table-wrap" aria-label="Saved assessment history">
          <div className="history-table-scroll">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Assessment ID</th>
                  <th>Location</th>
                  <th>Island</th>
                  <th>Assessment date</th>
                  <th>Score</th>
                  <th>Classification</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.id}</td>
                    <td>{record.locationName}</td>
                    <td>{record.island}</td>
                    <td>{record.assessmentDate}</td>
                    <td>{record.overallScore}</td>
                    <td>{record.overallClassification}</td>
                    <td>
                      <button
                        type="button"
                        className="history-view-button"
                        onClick={() => onViewAssessment(record.id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
