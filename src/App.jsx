import { useState } from 'react'
import { Header } from './components/Header'
import { Assessment } from './pages/Assessment'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { DISTRICT_LOCATIONS } from './data/sampleData'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [selectedLocation, setSelectedLocation] = useState(DISTRICT_LOCATIONS[0])

  return (
    <div className="app-shell">
      <Header page={page} onNavigate={setPage} />
      <main className="page-content">
        {page === 'home' && (
          <Home
            selectedLocation={selectedLocation}
            onSelectLocation={setSelectedLocation}
            onOpenAssessment={() => setPage('assessment')}
          />
        )}
        {page === 'assessment' && (
          <Assessment location={selectedLocation} />
        )}
        {page === 'history' && <History />}
      </main>
      <footer className="app-footer">
        <span>MFRIS · Likoma District</span>
        <span>Assessment data is unavailable until the GIS service is connected.</span>
      </footer>
    </div>
  )
}

export default App
