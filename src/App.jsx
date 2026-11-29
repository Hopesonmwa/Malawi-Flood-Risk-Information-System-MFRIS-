import { useState } from 'react'
import { Header } from './components/Header'
import { Assessment } from './pages/Assessment'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { DISTRICT_LOCATIONS } from './data/sampleData'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [selectedLocation, setSelectedLocation] = useState({
    ...DISTRICT_LOCATIONS[0],
    source: 'sample',
  })
  const [assessmentId, setAssessmentId] = useState(null)

  function handleSelectLocation(location) {
    setSelectedLocation(location)
    setAssessmentId(null)
  }

  function handleOpenAssessment() {
    setAssessmentId(null)
    setPage('assessment')
  }

  function handleViewAssessment(id) {
    setAssessmentId(id)
    setPage('assessment')
  }

  return (
    <div className="app-shell">
      <Header page={page} onNavigate={setPage} />
      <main className="page-content">
        {page === 'home' && (
          <Home
            selectedLocation={selectedLocation}
            onSelectLocation={handleSelectLocation}
            onOpenAssessment={handleOpenAssessment}
          />
        )}
        {page === 'assessment' && (
          <Assessment
            key={assessmentId ?? `new-${selectedLocation.id}`}
            location={selectedLocation}
            assessmentId={assessmentId}
          />
        )}
        {page === 'history' && (
          <History
            onViewAssessment={handleViewAssessment}
            onGoToSearch={() => setPage('home')}
          />
        )}
      </main>
      <footer className="app-footer">
        <span>MFRIS · Likoma District</span>
        <span>Assessment scores and zones are returned by the configured MFRIS API.</span>
      </footer>
    </div>
  )
}

export default App
