import React from 'react';
import {
  SUSCEPTIBILITY_LEVELS,
  SUSCEPTIBILITY_META,
} from '../data/likomaData';
import { SusceptibilityLevel } from '../types/mfris';

interface MapLegendProps {
  activeFilter?: SusceptibilityLevel | null;
  onToggleFilter?: (level: SusceptibilityLevel) => void;
  compact?: boolean;
}

export const MapLegend: React.FC<MapLegendProps> = ({
  activeFilter = null,
  onToggleFilter,
  compact = false,
}) => {
  return (
    <div
      className={`bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-md ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-xs font-semibold text-[#263445] whitespace-nowrap">
          Flood Susceptibility
        </span>
        {activeFilter && onToggleFilter && (
          <button
            type="button"
            onClick={() => onToggleFilter(activeFilter)}
            className="text-[11px] font-medium text-[#2878B5] hover:underline whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>

      <ul className="space-y-1">
        {SUSCEPTIBILITY_LEVELS.map((level) => {
          const meta = SUSCEPTIBILITY_META[level];
          const isSelected = activeFilter === level;
          const isDimmed = activeFilter !== null && !isSelected;

          return (
            <li key={level}>
              {onToggleFilter ? (
                <button
                  type="button"
                  onClick={() => onToggleFilter(level)}
                  className={`w-full flex items-center justify-between gap-3 px-1.5 py-0.5 rounded text-left transition-opacity ${
                    isSelected
                      ? 'bg-[#DCEEFF]/70 font-semibold'
                      : 'hover:bg-slate-100'
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15"
                      style={{ backgroundColor: meta.fillHex }}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-[#263445] whitespace-nowrap">
                      {level}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#718096]">
                    {meta.rangeLabel}
                  </span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-3 px-1 py-0.5">
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15"
                      style={{ backgroundColor: meta.fillHex }}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-[#263445] whitespace-nowrap">
                      {level}
                    </span>
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
