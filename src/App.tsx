import { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { INITIAL_ASSESSMENT_HISTORY, SETTLEMENTS } from './data/likomaData';
import { AssessmentHistoryPage } from './pages/AssessmentHistoryPage';
import { FloodAssessmentPage } from './pages/FloodAssessmentPage';
import { LocationSearchPage } from './pages/LocationSearchPage';
import { AppPage, AssessmentRecord, Settlement } from './types/mfris';

const HISTORY_STORAGE_KEY = 'mfris_likoma_assessment_history_v1';

function formatTodayDate(): string {
  const now = new Date();
  return now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('search');
  const [selectedSettlement, setSelectedSettlement] = useState<Settlement>(
    SETTLEMENTS[0]
  );

  const [historyRecords, setHistoryRecords] = useState<AssessmentRecord[]>(
    () => {
      try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Fallback to initial seeded history
      }
      return INITIAL_ASSESSMENT_HISTORY;
    }
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(historyRecords)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [historyRecords]);

  const handleStartAssessment = (settlement: Settlement) => {
    setSelectedSettlement(settlement);
    setActivePage('assessment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewResultsFromHistory = (settlementId: string) => {
    const found = SETTLEMENTS.find((s) => s.id === settlementId);
    if (found) {
      setSelectedSettlement(found);
      setActivePage('assessment');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRecordAssessment = (settlement: Settlement) => {
    const newRecord: AssessmentRecord = {
      id: `hist-${settlement.id}-${Date.now()}`,
      settlementId: settlement.id,
      areaName: settlement.name,
      island: settlement.island,
      assessmentDate: formatTodayDate(),
      overallSusceptibility: settlement.overallSusceptibility,
      score: settlement.overallScore,
      zonesAssessed: settlement.zones.length,
      notes: settlement.summary,
    };

    setHistoryRecords((prev) => [newRecord, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#263445]">
      <Header
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        selectedSettlementName={selectedSettlement.name}
      />

      <div className="flex-1 flex flex-col">
        {activePage === 'search' && (
          <LocationSearchPage
            settlements={SETTLEMENTS}
            selectedSettlement={selectedSettlement}
            onSelectSettlement={setSelectedSettlement}
            onStartAssessment={handleStartAssessment}
          />
        )}

        {activePage === 'assessment' && (
          <FloodAssessmentPage
            settlements={SETTLEMENTS}
            settlement={selectedSettlement}
            onSelectSettlement={setSelectedSettlement}
            onBackToSearch={() => setActivePage('search')}
            onRecordAssessment={handleRecordAssessment}
          />
        )}

        {activePage === 'history' && (
          <AssessmentHistoryPage
            records={historyRecords}
            onViewResults={handleViewResultsFromHistory}
            onGoToSearch={() => setActivePage('search')}
          />
        )}
      </div>

      <Footer />
    </div>
  );
}
