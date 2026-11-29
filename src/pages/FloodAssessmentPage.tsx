import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Compass,
  Layers,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { AssessmentLeafletMap } from '../components/AssessmentLeafletMap';
import {
  SUSCEPTIBILITY_LEVELS,
  SUSCEPTIBILITY_META,
} from '../data/likomaData';
import { Settlement, SpatialZone, SusceptibilityLevel } from '../types/mfris';

interface FloodAssessmentPageProps {
  settlements: Settlement[];
  settlement: Settlement;
  onSelectSettlement: (settlement: Settlement) => void;
  onBackToSearch: () => void;
  onRecordAssessment: (settlement: Settlement) => void;
}

export const FloodAssessmentPage: React.FC<FloodAssessmentPageProps> = ({
  settlements,
  settlement,
  onSelectSettlement,
  onBackToSearch,
  onRecordAssessment,
}) => {
  // Default to Zone M-08 for Mbamba (matching reference) or highest-elevation/first zone
  const defaultZone = useMemo(() => {
    const m08 = settlement.zones.find((z) => z.code === 'Zone M-08');
    return m08 ?? settlement.zones[0] ?? null;
  }, [settlement]);

  const [selectedZone, setSelectedZone] = useState<SpatialZone | null>(
    defaultZone
  );
  const [isAssessing, setIsAssessing] = useState(false);
  const [assessmentSavedNotice, setAssessmentSavedNotice] = useState<
    string | null
  >(null);

  // Sync default selected zone when settlement changes
  React.useEffect(() => {
    const m08 = settlement.zones.find((z) => z.code === 'Zone M-08');
    setSelectedZone(m08 ?? settlement.zones[0] ?? null);
    setAssessmentSavedNotice(null);
  }, [settlement]);

  const overallMeta = SUSCEPTIBILITY_META[settlement.overallSusceptibility];

  const zoneCounts = useMemo(() => {
    const counts: Record<SusceptibilityLevel, number> = {
      'Very Low': 0,
      Low: 0,
      Moderate: 0,
      High: 0,
      'Very High': 0,
    };
    settlement.zones.forEach((z) => {
      counts[z.classification] += 1;
    });
    return counts;
  }, [settlement]);

  const totalAreaKm2 = useMemo(
    () => settlement.zones.reduce((acc, z) => acc + z.areaKm2, 0),
    [settlement]
  );

  const handleRunAssessment = () => {
    setIsAssessing(true);
    setAssessmentSavedNotice(null);
    setTimeout(() => {
      setIsAssessing(false);
      onRecordAssessment(settlement);
      setAssessmentSavedNotice(
        `Assessment logged for ${settlement.name} (${settlement.overallScore}/100 · ${settlement.overallSusceptibility}).`
      );
    }, 350);
  };

  return (
    <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb & Action Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#718096] mb-1"
          >
            <button
              type="button"
              onClick={onBackToSearch}
              className="hover:text-[#2878B5] hover:underline font-medium"
            >
              Location Search
            </button>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[#263445] font-medium">{settlement.name}</span>
          </nav>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#263445] tracking-tight">
              {settlement.name}
            </h1>
            <span className="text-sm font-medium text-[#2878B5]">
              {settlement.island}
            </span>
            <span className="text-[#718096]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-xs text-[#718096]">
              {settlement.coordinates.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label
              htmlFor="settlement-switcher"
              className="text-xs font-medium text-[#718096] whitespace-nowrap"
            >
              Area:
            </label>
            <select
              id="settlement-switcher"
              value={settlement.id}
              onChange={(e) => {
                const next = settlements.find((s) => s.id === e.target.value);
                if (next) onSelectSettlement(next);
              }}
              className="px-3 py-2 text-xs font-semibold text-[#263445] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2878B5]"
            >
              {settlements.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.island})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleRunAssessment}
            disabled={isAssessing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2878B5] hover:bg-[#1f6296] disabled:opacity-70 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5]"
          >
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            <span>
              {isAssessing
                ? 'Calculating Zones...'
                : 'Assess Flood Susceptibility'}
            </span>
          </button>
        </div>
      </section>

      {assessmentSavedNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 bg-[#DCEEFF]/70 border border-[#6BAED6] rounded-xl text-xs sm:text-sm text-[#263445]"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="w-4 h-4 text-[#2878B5] shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">{assessmentSavedNotice}</span>
          </div>
          <span className="text-xs text-[#718096] whitespace-nowrap">
            Saved to Assessment History
          </span>
        </div>
      )}

      {/* Primary Map + Assessment Score Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <AssessmentLeafletMap
            settlement={settlement}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
          />
        </div>

        {/* Right Summary & Spatial Zone Index */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Overall Susceptibility Score Card */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#718096]">
                  Overall Flood Susceptibility
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-mono-tabular text-3xl font-bold text-[#263445]">
                    {settlement.overallScore}
                  </span>
                  <span className="font-mono-tabular text-sm text-[#718096]">
                    / 100
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${overallMeta.badgeBg} ${overallMeta.badgeText} ${overallMeta.badgeBorder}`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: overallMeta.fillHex }}
                  aria-hidden="true"
                />
                {settlement.overallSusceptibility}
              </span>
            </div>

            <p className="mt-3 text-xs text-[#718096] leading-relaxed">
              {settlement.summary}
            </p>

            {/* Key Quantitative Metadata */}
            <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
              <div>
                <dt className="text-[#718096]">Spatial Units</dt>
                <dd className="font-mono-tabular font-semibold text-[#263445] mt-0.5">
                  {settlement.zones.length} zones
                </dd>
              </div>
              <div>
                <dt className="text-[#718096]">Study Area</dt>
                <dd className="font-mono-tabular font-semibold text-[#263445] mt-0.5">
                  {totalAreaKm2.toFixed(2)} km²
                </dd>
              </div>
              <div>
                <dt className="text-[#718096]">Population</dt>
                <dd className="font-mono-tabular font-semibold text-[#263445] mt-0.5">
                  ~{settlement.populationEstimate.toLocaleString()}
                </dd>
              </div>
            </dl>

            {/* 5-Class Spatial Distribution Bar */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#263445]">
                  Zone Distribution by Risk Level
                </span>
                <span className="font-mono-tabular text-[#718096]">
                  {settlement.lastAssessed}
                </span>
              </div>

              <div
                className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100"
                role="img"
                aria-label="Distribution of spatial zones across the five susceptibility classes"
              >
                {SUSCEPTIBILITY_LEVELS.map((lvl) => {
                  const count = zoneCounts[lvl];
                  if (count === 0) return null;
                  const pct = (count / settlement.zones.length) * 100;
                  return (
                    <div
                      key={lvl}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: SUSCEPTIBILITY_META[lvl].fillHex,
                      }}
                      title={`${lvl}: ${count} zones`}
                    />
                  );
                })}
              </div>

              <div className="mt-2.5 grid grid-cols-5 gap-1 text-center">
                {SUSCEPTIBILITY_LEVELS.map((lvl) => (
                  <div key={lvl} className="text-[11px]">
                    <div className="font-mono-tabular font-bold text-[#263445]">
                      {zoneCounts[lvl]}
                    </div>
                    <div className="text-[#718096] truncate" title={lvl}>
                      {lvl.replace('Very ', 'V. ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Spatial Zones List */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2878B5]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-[#263445]">
                  Spatial Zones
                </h2>
              </div>
              <span className="text-xs text-[#718096]">
                Click to inspect
              </span>
            </div>

            <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {settlement.zones.map((zone) => {
                const isSelected = selectedZone?.id === zone.id;
                const meta = SUSCEPTIBILITY_META[zone.classification];
                return (
                  <li key={zone.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedZone(zone)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#DCEEFF]/55'
                          : 'hover:bg-[#F5F7FA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-[#2878B5]">
                            {zone.code}
                          </span>
                          <span className="text-xs font-medium text-[#263445] truncate">
                            {zone.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#718096] truncate mt-0.5">
                          {zone.elevationM} m ASL · {zone.areaKm2.toFixed(2)} km²
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-xs font-semibold text-[#263445]">
                          {zone.score.toFixed(2)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
                        >
                          <span
                            className="w-2 h-2 rounded-xs"
                            style={{ backgroundColor: meta.fillHex }}
                            aria-hidden="true"
                          />
                          {zone.classification}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </section>

      {/* Contributing Geographical Factors & Safety Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contributing Geographical Factors */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Compass
                className="w-4.5 h-4.5 text-[#2878B5]"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-bold text-[#263445]">
                Contributing Geographical Factors
              </h2>
            </div>
            <span className="text-xs text-[#718096]">
              Spatial weighted model
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {settlement.contributingFactors.map((factor) => {
              const impactStyles =
                factor.impact === 'Critical'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : factor.impact === 'High'
                  ? 'bg-orange-50 text-orange-800 border-orange-200'
                  : factor.impact === 'Moderate'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200';

              return (
                <div
                  key={factor.id}
                  className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#263445]">
                      {factor.name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-medium text-[#718096]">
                        Weight: {factor.weightPct}%
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${impactStyles}`}
                      >
                        {factor.impact} Impact
                      </span>
                    </div>
                  </div>

                  <p className="mt-1 font-mono-tabular text-xs font-medium text-[#2878B5]">
                    Observed: {factor.value}
                  </p>
                  <p className="mt-1 text-xs text-[#718096] leading-relaxed">
                    {factor.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Safety & Mitigation Recommendations */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <ShieldAlert
                className="w-4.5 h-4.5 text-[#2878B5]"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-bold text-[#263445]">
                Safety &amp; Mitigation Recommendations
              </h2>
            </div>
            <span className="text-xs text-[#718096]">
              Likoma District guidance
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {settlement.recommendations.map((rec) => {
              const priorityStyles =
                rec.priority === 'Immediate'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : rec.priority === 'Short-Term'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-[#DCEEFF] text-[#2878B5] border-[#6BAED6]/50';

              return (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200/80"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {rec.priority === 'Immediate' ? (
                        <AlertTriangle
                          className="w-4 h-4 text-red-600 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <MapPin
                          className="w-4 h-4 text-[#2878B5] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <h3 className="text-sm font-semibold text-[#263445]">
                        {rec.title}
                      </h3>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 ${priorityStyles}`}
                    >
                      {rec.priority}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#718096] leading-relaxed">
                    {rec.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
};
