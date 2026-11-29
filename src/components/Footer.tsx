import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#718096]">
        <span>Malawi Flood Risk Information System (MFRIS)</span>
        <span>Likoma District · Likoma &amp; Chizumulu Islands</span>
      </div>
    </footer>
  );
};
