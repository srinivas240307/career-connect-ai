import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export type AppRoute =
  | { page: 'home' }
  | { page: 'jobs'; query?: string; skills?: string; location?: string; category?: string }
  | { page: 'job-details'; jobId: string }
  | { page: 'seeker-dashboard' }
  | { page: 'recruiter-dashboard' }
  | { page: 'login' }
  | { page: 'register'; defaultRole?: 'seeker' | 'recruiter' }
  | { page: 'forgot-password' };

interface NavbarProps {
  currentPage: AppRoute['page'];
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardRoute: AppRoute =
    user?.role === 'recruiter' ? { page: 'recruiter-dashboard' } : { page: 'seeker-dashboard' };

  const handleLink = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLink({ page: 'home' });
          }}
          className="font-display text-xl font-bold tracking-tight text-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          CareerConnect
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLink({ page: 'home' });
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPage === 'home'
                ? 'text-blue-700 border-blue-700'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Home
          </a>
          <a
            href="#jobs"
            onClick={(e) => {
              e.preventDefault();
              handleLink({ page: 'jobs' });
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPage === 'jobs' || currentPage === 'job-details'
                ? 'text-blue-700 border-blue-700'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Find Jobs
          </a>
          <a
            href="#companies"
            onClick={(e) => {
              e.preventDefault();
              handleLink({ page: 'home' }, 'companies-section');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 hover:border-slate-300 transition-colors"
          >
            Companies
          </a>
          <a
            href="#recruiters"
            onClick={(e) => {
              e.preventDefault();
              if (user?.role === 'recruiter') {
                handleLink({ page: 'recruiter-dashboard' });
              } else {
                handleLink({ page: 'register', defaultRole: 'recruiter' });
              }
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPage === 'recruiter-dashboard'
                ? 'text-blue-700 border-blue-700'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            For Recruiters
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleLink(dashboardRoute)}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLink({ page: 'login' })}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'jobs' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Find Jobs
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'companies-section')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Companies
          </button>
          <button
            type="button"
            onClick={() =>
              handleLink(
                user?.role === 'recruiter'
                  ? { page: 'recruiter-dashboard' }
                  : { page: 'register', defaultRole: 'recruiter' }
              )
            }
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            For Recruiters
          </button>
          <div className="pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => handleLink(user ? dashboardRoute : { page: 'login' })}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors"
            >
              {user ? 'Open Dashboard' : 'Sign In / Register'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
