import React from 'react';

interface CompanyLogoProps {
  companyName: string;
  logoKey?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({ companyName, logoKey, size = 'md' }: CompanyLogoProps) {
  const dim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';
  const initials = companyName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (logoKey === 'northstar') {
    return (
      <div
        className={`${dim} shrink-0 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
        </svg>
      </div>
    );
  }

  if (logoKey === 'brightleaf') {
    return (
      <div
        className={`${dim} shrink-0 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-blue-700`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </div>
    );
  }

  if (logoKey === 'verve') {
    return (
      <div
        className={`${dim} shrink-0 rounded-lg bg-blue-700 flex items-center justify-center text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 6L12 19L20 6" />
          <path d="M9 6L12 11L15 6" />
        </svg>
      </div>
    );
  }

  if (logoKey === 'meridian') {
    return (
      <div
        className={`${dim} shrink-0 rounded-lg bg-slate-900 flex items-center justify-center text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4v16" />
          <path d="M4 12h16" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${dim} shrink-0 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-800 font-display font-bold text-sm`}
      aria-hidden="true"
    >
      {initials || 'CC'}
    </div>
  );
}
