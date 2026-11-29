import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, Waves, X } from 'lucide-react';
import { OverviewLeafletMap } from '../components/OverviewLeafletMap';
import { SUSCEPTIBILITY_META } from '../data/likomaData';
import { IslandName, Settlement } from '../types/mfris';

interface LocationSearchPageProps {
  settlements: Settlement[];
  selectedSettlement: Settlement;
  onSelectSettlement: (settlement: Settlement) => void;
  onStartAssessment: (settlement: Settlement) => void;
}

export const LocationSearchPage: React.FC<LocationSearchPageProps> = ({
  settlements,
  selectedSettlement,
  onSelectSettlement,
  onStartAssessment,
}) => {
  const [query, setQuery] = useState('');
  const [islandFilter, setIslandFilter] = useState<'All' | IslandName>('All');

  const filteredSettlements = useMemo(() => {
    const q = query.trim().toLowerCase();
    return settlements.filter((s) => {
      const matchesIsland =
        islandFilter === 'All' || s.island === islandFilter;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.island.toLowerCase().includes(q);
      return matchesIsland && matchesQuery;
    });
  }, [settlements, query, islandFilter]);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) return;

    const exactMatch = filteredSettlements.find(
      (settlement) => settlement.name.toLowerCase() === q
    );
    const onlyMatch =
      filteredSettlements.length === 1 ? filteredSettlements[0] : null;
    const match = exactMatch ?? onlyMatch;
    if (!match) return;

    const timer = setTimeout(() => {
      onSelectSettlement(match);
    }, 250);
    return () => clearTimeout(timer);
  }, [filteredSettlements, query, onSelectSettlement]);

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || filteredSettlements.length === 0) return;

    event.preventDefault();
    onSelectSettlement(filteredSettlements[0]);
  };

  return (
    <main className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Hero Title Block */}
      <section className="text-center max-w-2xl mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-xs mx-auto mb-4 flex items-center justify-center">
          <span className="w-8 h-8 rounded-xl bg-[#DCEEFF] text-[#2878B5] flex items-center justify-center">
            <Waves className="w-4.5 h-4.5" aria-hidden="true" />
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#263445] text-balance">
          Malawi Flood Risk Information System (MFRIS)
        </h1>
        <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#2878B5]">
          Flood Susceptibility Assessment – Likoma District
        </p>
        <p className="mt-2 text-sm text-[#718096]">
          Search for a location to assess its flood susceptibility across Likoma and Chizumulu Islands.
        </p>
      </section>

      {/* Search & Suggested Settlements Card */}
      <section className="max-w-[740px] mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Search Input Row */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4.5 h-4.5 text-[#2878B5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search for an area or settlement in Likoma District..."
              aria-label="Search for an area or settlement in Likoma District"
              className="w-full pl-10 pr-9 py-2.5 text-sm text-[#263445] placeholder:text-[#718096] bg-[#F5F7FA] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2878B5] focus:bg-white transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#718096] hover:text-[#263445] rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by island"
            className="inline-flex items-center p-1 bg-[#F5F7FA] border border-slate-200 rounded-xl shrink-0"
          >
            {(['All', 'Likoma Island', 'Chizumulu Island'] as const).map(
              (island) => (
                <button
                  key={island}
                  type="button"
                  onClick={() => setIslandFilter(island)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    islandFilter === island
                      ? 'bg-[#2878B5] text-white'
                      : 'text-[#718096] hover:text-[#263445]'
                  }`}
                >
                  {island === 'All'
                    ? 'All'
                    : island === 'Likoma Island'
                    ? 'Likoma'
                    : 'Chizumulu'}
                </button>
              )
            )}
          </div>
        </div>

        {/* List Header */}
        <div className="px-5 py-2.5 bg-[#F5F7FA]/60 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#718096]">
            Suggested Locations · Likoma District
          </span>
          <span className="font-mono-tabular font-medium text-[#2878B5]">
            {filteredSettlements.length}{' '}
            {filteredSettlements.length === 1 ? 'settlement' : 'settlements'}
          </span>
        </div>

        {/* Settlement Options */}
        {filteredSettlements.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm font-medium text-[#263445]">
              No matching settlements found in Likoma District.
            </p>
            <p className="text-xs text-[#718096] mt-1">
              Try searching for Mbamba, Chipyela, Ulisa, Same, Mchenga, Nkhwazi, or Yofu.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIslandFilter('All');
              }}
              className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-[#2878B5] bg-[#DCEEFF] rounded-lg hover:bg-[#6BAED6]/30 transition-colors"
            >
              Reset Search Filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredSettlements.map((settlement) => {
              const isSelected = settlement.id === selectedSettlement.id;
              const riskMeta =
                SUSCEPTIBILITY_META[settlement.overallSusceptibility];

              return (
                <li
                  key={settlement.id}
                  className={`flex items-center justify-between gap-4 px-5 py-3 transition-colors ${
                    isSelected ? 'bg-[#DCEEFF]/45' : 'hover:bg-[#F5F7FA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSettlement(settlement)}
                    className="flex-1 flex items-center gap-3 text-left min-w-0 focus-visible:outline-none"
                  >
                    <MapPin
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-[#2878B5]' : 'text-[#6BAED6]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#263445]">
                          {settlement.name}
                        </span>
                        <span className="text-[#718096]" aria-hidden="true">
                          —
                        </span>
                        <span className="text-sm text-[#718096]">
                          {settlement.island}
                        </span>
                      </div>
                      <div className="text-xs text-[#718096] mt-0.5 flex items-center gap-2">
                        <span className="font-mono-tabular">
                          {settlement.coordinates.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Latest: {settlement.overallSusceptibility} (
                          <span className="font-mono-tabular font-medium text-[#263445]">
                            {settlement.overallScore}/100
                          </span>
                          )
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium ${riskMeta.badgeBg} ${riskMeta.badgeText} ${riskMeta.badgeBorder}`}
                    >
                      <span
                        className="w-2 h-2 rounded-xs"
                        style={{ backgroundColor: riskMeta.fillHex }}
                        aria-hidden="true"
                      />
                      {settlement.overallSusceptibility}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartAssessment(settlement)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#2878B5] text-white hover:bg-[#1f6296]'
                          : 'bg-[#F5F7FA] text-[#2878B5] border border-slate-200 hover:bg-[#DCEEFF]'
                      }`}
                    >
                      <span>Assess</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Interactive District Map Preview */}
      <OverviewLeafletMap
        settlements={settlements}
        selectedSettlement={selectedSettlement}
        onSelectSettlement={onSelectSettlement}
        onAssessSettlement={onStartAssessment}
      />
    </main>
  );
};
