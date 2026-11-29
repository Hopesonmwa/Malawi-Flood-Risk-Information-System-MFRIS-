import { MapLegend } from './MapLegend'

export function Sidebar({ assessment }) {
  return (
    <aside className="assessment-sidebar" aria-label="Assessment information">
      <section className="panel susceptibility-card" aria-labelledby="summary-title">
        <h2 id="summary-title">Overall susceptibility</h2>
        {assessment ? (
          <>
            <p className="score-placeholder">{assessment.overallScore}</p>
            <p className="small-muted">
              Classification: {assessment.overallClassification}
            </p>
            <p className="small-muted">Assessment ID: {assessment.id}</p>
            {assessment.createdAt && (
              <p className="small-muted">Created: {assessment.createdAt}</p>
            )}
          </>
        ) : (
          <p className="small-muted">
            Backend assessment results will appear here after an assessment is
            returned.
          </p>
        )}
      </section>
      <section className="panel sidebar-section">
        <h2>Map classification</h2>
        <p className="small-muted">
          Zone colours represent classifications returned by the backend.
        </p>
        <MapLegend />
      </section>
      <section className="panel sidebar-section">
        <h2>Contributing factors</h2>
        {assessment?.contributingFactors.length ? (
          <ul className="assessment-detail-list">
            {assessment.contributingFactors.map((factor, index) => (
              <li key={`${factor.title}-${index}`}>
                <strong>{factor.title}</strong>
                {factor.detail && <span>{factor.detail}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="small-muted">
            No contributing factors were included in the backend response.
          </p>
        )}
      </section>
      <section className="panel sidebar-section">
        <h2>Preparedness</h2>
        {assessment?.recommendations.length ? (
          <ul className="assessment-detail-list">
            {assessment.recommendations.map((recommendation, index) => (
              <li key={`${recommendation.title}-${index}`}>
                <strong>{recommendation.title}</strong>
                {recommendation.detail && <span>{recommendation.detail}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="small-muted">
            No preparedness recommendations were included in the backend
            response.
          </p>
        )}
      </section>
    </aside>
  )
}