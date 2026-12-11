import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  MapPin,
  Users,
} from 'lucide-react';
import { CompanyLogo } from '../components/CompanyLogo';
import type { AppRoute } from '../components/Navbar';
import type { Job } from '../types/index';
import { formatPostedDate } from '../utils/jobFilters';
import { isSafeHttpUrl } from '../utils/validation';

interface JobDetailsPageProps {
  job: Job | undefined;
  isSaved: boolean;
  hasApplied: boolean;
  onNavigate: (route: AppRoute) => void;
  onApply: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
}

export function JobDetailsPage({
  job,
  isSaved,
  hasApplied,
  onNavigate,
  onApply,
  onToggleSave,
}: JobDetailsPageProps) {
  if (!job) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Opening Not Found</h1>
        <p className="text-sm text-slate-600">
          This listing may have been closed or removed by the recruiter.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'jobs' })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Job Listings
        </button>
      </div>
    );
  }

  const safeWebsite = job.companyWebsite && isSafeHttpUrl(job.companyWebsite) ? job.companyWebsite : '';

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'jobs' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to all jobs
          </button>
        </div>

        {/* Job Header Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <CompanyLogo companyName={job.companyName} logoKey={job.companyLogoKey} size="lg" />
              <div className="space-y-2">
                <div className="text-xs font-semibold text-blue-700">{job.category}</div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {job.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-600">
                  <span className="font-semibold text-slate-900">{job.companyName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    {job.location}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{job.jobType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Posted {formatPostedDate(job.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleSave(job.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-blue-300'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    Save Job
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onApply(job)}
                disabled={hasApplied}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  hasApplied
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                    : 'bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
                }`}
              >
                {hasApplied ? 'Application Submitted' : 'Apply for this Job'}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Compensation</div>
                <div className="text-sm font-semibold text-slate-900 tabular-nums">{job.salary}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Employment Type</div>
                <div className="text-sm font-semibold text-slate-900">{job.jobType}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Experience Required</div>
                <div className="text-sm font-semibold text-slate-900">{job.experience}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Description + Company Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900">Job Description</h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {job.description}
              </p>
            </section>

            {job.responsibilities.length > 0 && (
              <section className="space-y-3 pt-6 border-t border-slate-100">
                <h2 className="font-display text-xl font-bold text-slate-900">Key Responsibilities</h2>
                <ul className="space-y-2.5">
                  {job.responsibilities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {job.qualifications.length > 0 && (
              <section className="space-y-3 pt-6 border-t border-slate-100">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Qualifications & Experience
                </h2>
                <ul className="space-y-2.5">
                  {job.qualifications.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-slate-500 shrink-0 mt-1" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-3 pt-6 border-t border-slate-100">
              <h2 className="font-display text-xl font-bold text-slate-900">Required Skills</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-md"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <CompanyLogo companyName={job.companyName} logoKey={job.companyLogoKey} />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">{job.companyName}</h2>
                <p className="text-xs text-slate-500">{job.companyIndustry}</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{job.companyDescription}</p>

            <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  Industry
                </span>
                <span className="font-medium text-slate-900">{job.companyIndustry}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  Company Size
                </span>
                <span className="font-medium text-slate-900">{job.companySize}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  Location
                </span>
                <span className="font-medium text-slate-900 text-right">{job.location}</span>
              </div>
            </div>

            <div className="pt-3 space-y-2.5">
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                >
                  Company Website
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'jobs', query: job.companyName })}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                View All Roles at {job.companyName}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
