import { Mail, MapPin, Phone } from 'lucide-react';
import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="font-display text-lg font-bold text-white">CareerConnect</div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Connecting skilled professionals with verified employers through structured discovery,
              transparent compensation, and streamlined hiring.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">For Job Seekers</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'jobs' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Browse All Jobs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'register', defaultRole: 'seeker' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Create Candidate Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'seeker-dashboard' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Candidate Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">For Employers</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'register', defaultRole: 'recruiter' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Register as Recruiter
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'recruiter-dashboard' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Post a Job Opening
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'recruiter-dashboard' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Manage Applicants
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Contact</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                <span>support@careerconnect.example.com</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">+1 (415) 555-0100</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                <span>548 Market St, San Francisco, CA</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CareerConnect Employment Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'jobs' })}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Job Directory
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Account Sign In
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
