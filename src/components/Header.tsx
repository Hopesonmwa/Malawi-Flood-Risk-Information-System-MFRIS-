import React from 'react';
import { Waves } from 'lucide-react';
import { AppPage } from '../types/mfris';

interface HeaderProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  selectedSettlementName: string;
}

export const Header: React.FC<HeaderProps> = ({
  activePage,
  onNavigate,
  selectedSettlementName,
}) => {
  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'search', label: 'Location Search' },
    { id: 'assessment', label: 'Flood Assessment' },
    { id: 'history', label: 'Assessment History' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('search')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5] rounded-lg py-1"
        >
          <span className="w-8 h-8 rounded-lg bg-[#DCEEFF] text-[#2878B5] flex items-center justify-center shrink-0">
            <Waves className="w-4.5 h-4.5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#263445]">
            MFRIS
          </span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5] ${
                  isActive
                    ? 'bg-[#2878B5] text-white'
                    : 'text-[#263445] hover:bg-[#DCEEFF]/60 hover:text-[#2878B5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="px-4 py-2 text-xs font-semibold text-[#2878B5] bg-[#DCEEFF] hover:bg-[#6BAED6]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5]"
          >
            Inspect {selectedSettlementName}
          </button>
        </div>
      </div>
    </header>
  );
};
