import { MapPin, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { JobCard } from '../components/JobCard';
import type { AppRoute } from '../components/Navbar';
import type { ExperienceLevel, Job, JobCategory, JobType } from '../types/index';
import { filterJobs, sortJobsForListing } from '../utils/jobFilters';

interface JobsPageProps {
  jobs: Job[];
  loading: boolean;
  initialFilters?: {
    query?: string;
    skills?: string;
    location?: string;
    category?: string;
  };
  savedJobIds: string[];
  appliedJobIds: string[];
  onNavigate: (route: AppRoute) => void;
  onApply: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
}

const CATEGORIES: Array<'All' | JobCategory> = [
  'All',
  'Engineering',
  'Product & Design',
  'Data & AI',
  'Marketing',
  'Finance',
  'Operations',
];

const JOB_TYPES: Array<'All' | JobType> = ['All', 'Full-Time', 'Part-Time', 'Internship'];

const EXPERIENCE_LEVELS: Array<'All' | ExperienceLevel> = [
  'All',
  'Entry Level',
  '1-3 Years',
  '3-5 Years',
  '5+ Years',
];

export function JobsPage({
  jobs,
  loading,
  initialFilters,
  savedJobIds,
  appliedJobIds,
  onNavigate,
  onApply,
  onToggleSave,
}: JobsPageProps) {
  const [query, setQuery] = useState(initialFilters?.query ?? '');
  const [skillsQuery, setSkillsQuery] = useState(initialFilters?.skills ?? '');
  const [location, setLocation] = useState(initialFilters?.location ?? '');
  const [category, setCategory] = useState<string>(initialFilters?.category || 'All');
  const [jobType, setJobType] = useState<string>('All');
  const [experience, setExperience] = useState<string>('All');

  const filteredJobs = useMemo(() => {
    const matched = filterJobs(jobs, {
      query,
      skillsQuery,
      location,
      category,
      jobType,
      experience,
    });
    return sortJobsForListing(matched);
  }, [jobs, query, skillsQuery, location, category, jobType, experience]);

  const resetFilters = () => {
    setQuery('');
    setSkillsQuery('');
    setLocation('');
    setCategory('All');
    setJobType('All');
    setExperience('All');
  };

  const hasActiveFilters =
    Boolean(query || skillsQuery || location) ||
    category !== 'All' ||
    jobType !== 'All' ||
    experience !== 'All';

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Search Header */}
      <section className="bg-white border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Browse Job Openings
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Filter by role, skills, location, job type, and experience level.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <label htmlFor="jobs-search-query" className="sr-only">
                Search by title or company
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="jobs-search-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Job title, company, or keyword..."
                className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-4 relative">
              <label htmlFor="jobs-search-skills" className="sr-only">
                Filter by skills
              </label>
              <Sparkles
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="jobs-search-skills"
                type="text"
                value={skillsQuery}
                onChange={(e) => setSkillsQuery(e.target.value)}
                placeholder="Skills (e.g. React, Python, Figma)"
                className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-3 relative">
              <label htmlFor="jobs-search-location" className="sr-only">
                Filter by location
              </label>
              <MapPin
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="jobs-search-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location or Remote"
                className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Sidebar Filters + Listings */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-display font-semibold text-slate-900 text-sm">
                <SlidersHorizontal className="w-4 h-4 text-blue-700" aria-hidden="true" />
                Filters
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">Job Type</span>
              <div className="grid grid-cols-2 gap-2">
                {JOB_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setJobType(type)}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border text-center transition-colors cursor-pointer whitespace-nowrap ${
                      jobType === type
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {type === 'All' ? 'All Types' : type}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="filter-experience" className="block text-xs font-semibold text-slate-700">
                Experience Level
              </label>
              <select
                id="filter-experience"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp === 'All' ? 'Any Experience' : exp}
                  </option>
                ))}
              </select>
            </div>
          </aside>

          {/* Job Grid */}
          <div className="lg:col-span-9 space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Showing{' '}
                <span className="font-semibold text-slate-900 tabular-nums">{filteredJobs.length}</span>{' '}
                {filteredJobs.length === 1 ? 'position' : 'positions'}
              </p>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 rounded-xl border border-slate-200 bg-white p-6 animate-pulse space-y-4"
                  >
                    <div className="h-5 bg-slate-200 rounded w-2/3" />
                    <div className="h-4 bg-slate-100 rounded w-1/3" />
                    <div className="h-12 bg-slate-100 rounded w-full" />
                  </div>
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  No matching jobs found
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Try clearing one of your active filters or broadening your location or skill search.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isSaved={savedJobIds.includes(job.id)}
                    hasApplied={appliedJobIds.includes(job.id)}
                    onViewDetails={(id) => onNavigate({ page: 'job-details', jobId: id })}
                    onApply={onApply}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
