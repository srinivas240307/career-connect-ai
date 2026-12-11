import { Bookmark, BookmarkCheck, MapPin } from 'lucide-react';
import type { Job } from '../types/index';
import { formatPostedDate } from '../utils/jobFilters';
import { CompanyLogo } from './CompanyLogo';

interface JobCardProps {
  job: Job;
  isSaved?: boolean;
  hasApplied?: boolean;
  onViewDetails: (jobId: string) => void;
  onApply: (job: Job) => void;
  onToggleSave?: (jobId: string) => void;
}

export function JobCard({
  job,
  isSaved = false,
  hasApplied = false,
  onViewDetails,
  onApply,
  onToggleSave,
}: JobCardProps) {
  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-blue-300 transition-colors duration-150">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <CompanyLogo companyName={job.companyName} logoKey={job.companyLogoKey} />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onViewDetails(job.id)}
                className="text-left font-display text-lg font-semibold text-slate-900 hover:text-blue-700 transition-colors leading-snug cursor-pointer"
              >
                {job.title}
              </button>
              <p className="text-sm text-slate-600 font-medium mt-0.5">{job.companyName}</p>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job.id)}
              className={`shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-blue-700 hover:border-blue-200'
              }`}
              aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Unboxed metadata row with clean typographic separators */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            {job.location}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-blue-700">{job.jobType}</span>
          <span aria-hidden="true">·</span>
          <span>{job.experience}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-slate-500">{formatPostedDate(job.createdAt)}</span>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{job.description}</p>

        {/* Subtle skill labels (rectangular, non-pill) */}
        <div className="flex flex-wrap gap-1.5">
          {job.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="px-2 py-0.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-slate-900 tabular-nums">{job.salary}</div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onViewDetails(job.id)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => onApply(job)}
            disabled={hasApplied}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              hasApplied
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                : 'bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
            }`}
          >
            {hasApplied ? 'Applied' : 'Apply Now'}
          </button>
        </div>
      </div>
    </article>
  );
}
