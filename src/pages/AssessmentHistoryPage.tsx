import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  History,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { SUSCEPTIBILITY_META } from '../data/likomaData';
import { AssessmentRecord, IslandName } from '../types/mfris';

interface AssessmentHistoryPageProps {
  records: AssessmentRecord[];
  onViewResults: (settlementId: string) => void;
  onGoToSearch: () => void;
}

export const AssessmentHistoryPage: React.FC<AssessmentHistoryPageProps> = ({
  records,
  onViewResults,
  onGoToSearch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [islandFilter, setIslandFilter] = useState<'All Islands' | IslandName>(
    'All Islands'
  );
  const [previewRecord, setPreviewRecord] = useState<AssessmentRecord | null>(
    null
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesIsland =
        islandFilter === 'All Islands' || rec.island === islandFilter;
      const matchesQuery =
        !q ||
        rec.areaName.toLowerCase().includes(q) ||
        rec.island.toLowerCase().includes(q) ||
        rec.overallSusceptibility.toLowerCase().includes(q);
      return matchesIsland && matchesQuery;
    });
  }, [records, searchQuery, islandFilter]);

  return (
    <main className="max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header Section */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#2878B5]">
            Likoma District · Flood Risk Records
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#263445] tracking-tight">
            Assessment History
          </h1>
          <p className="mt-1 text-sm text-[#718096]">
            Revisit previous flood susceptibility assessments across Likoma and Chizumulu Islands.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-xl shadow-xs text-xs font-semibold text-[#263445] self-start sm:self-auto whitespace-nowrap">
          <History className="w-4 h-4 text-[#2878B5]" aria-hidden="true" />
          <span className="font-mono-tabular">{records.length}</span>
          <span>Assessments</span>
        </div>
      </section>

      {/* Filter Bar Card */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by area name (e.g., Mbamba, Same, Chipyela)..."
            aria-label="Search assessment history by area name"
            className="w-full pl-10 pr-9 py-2 text-sm text-[#263445] placeholder:text-[#718096] bg-[#F5F7FA] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2878B5] focus:bg-white transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#718096] hover:text-[#263445]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter assessments by island"
          className="inline-flex items-center p-1 bg-[#F5F7FA] border border-slate-200 rounded-xl shrink-0"
        >
          {(['All Islands', 'Likoma Island', 'Chizumulu Island'] as const).map(
            (island) => (
              <button
                key={island}
                type="button"
                onClick={() => setIslandFilter(island)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  islandFilter === island
                    ? 'bg-[#2878B5] text-white shadow-xs'
                    : 'text-[#718096] hover:text-[#263445]'
                }`}
              >
                {island}
              </button>
            )
          )}
        </div>
      </section>

      {/* Assessment Records Table */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#263445]">
              No assessment records match your current filter.
            </p>
            <p className="text-xs text-[#718096] mt-1">
              Clear your search filter or start a new location assessment.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIslandFilter('All Islands');
                }}
                className="px-3.5 py-2 text-xs font-semibold text-[#263445] bg-[#F5F7FA] border border-slate-200 rounded-lg hover:bg-slate-100"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={onGoToSearch}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2878B5] rounded-lg hover:bg-[#1f6296]"
              >
                Go to Location Search
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F7FA]/70 text-[11px] font-semibold tracking-wide text-[#718096]">
                  <th className="py-3.5 px-5">Area Name</th>
                  <th className="py-3.5 px-4">Island</th>
                  <th className="py-3.5 px-4">Assessment Date</th>
                  <th className="py-3.5 px-4">Overall Susceptibility</th>
                  <th className="py-3.5 px-4">Score</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((record) => {
                  const meta =
                    SUSCEPTIBILITY_META[record.overallSusceptibility];

                  return (
                    <tr
                      key={record.id}
                      onClick={() => setPreviewRecord(record)}
                      className="hover:bg-[#DCEEFF]/25 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#263445] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <MapPin
                            className="w-4 h-4 text-[#2878B5]"
                            aria-hidden="true"
                          />
                          {record.areaName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#718096] whitespace-nowrap">
                        {record.island}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#263445] whitespace-nowrap">
                        {record.assessmentDate}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
                        >
                          <span
                            className="w-2 h-2 rounded-xs"
                            style={{ backgroundColor: meta.fillHex }}
                            aria-hidden="true"
                          />
                          {record.overallSusceptibility}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular font-bold text-[#263445] whitespace-nowrap">
                        {record.score} / 100
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onViewResults(record.settlementId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2878B5] hover:bg-[#1f6296] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5]"
                        >
                          <span>View Results</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Assessment Summary Modal (matching reference modal) */}
      {previewRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
          onClick={() => setPreviewRecord(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#2878B5]">
                  {previewRecord.island}
                </p>
                <h2
                  id="history-modal-title"
                  className="font-display text-xl font-bold text-[#263445] mt-0.5"
                >
                  {previewRecord.areaName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                aria-label="Close summary"
                className="p-1.5 text-[#718096] hover:text-[#263445] hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 p-4 bg-[#F5F7FA] border border-slate-200/80 rounded-xl grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#718096]">Assessment Date</p>
                <p className="font-mono-tabular font-semibold text-[#263445] mt-1">
                  {previewRecord.assessmentDate}
                </p>
              </div>
              <div>
                <p className="text-[#718096]">Assessment Score</p>
                <p className="font-mono-tabular font-semibold text-[#263445] mt-1">
                  {previewRecord.score} / 100
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[#718096]">Overall Susceptibility</p>
                <p className="font-semibold text-[#263445] mt-1">
                  {previewRecord.overallSusceptibility} ({previewRecord.zonesAssessed} spatial zones evaluated)
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#718096] leading-relaxed">
              {previewRecord.notes}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="px-4 py-2 text-xs font-semibold text-[#263445] bg-[#F5F7FA] hover:bg-slate-200/70 border border-slate-200 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewRecord.settlementId;
                  setPreviewRecord(null);
                  onViewResults(id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2878B5] hover:bg-[#1f6296] rounded-lg transition-colors"
              >
                <span>Open Full Map Results</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
