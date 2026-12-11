import { ArrowRight, BarChart3, Briefcase, Code2, Layers, MapPin, Megaphone, Search, Settings2, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { CompanyLogo } from '../components/CompanyLogo';
import { JobCard } from '../components/JobCard';
import type { AppRoute } from '../components/Navbar';
import type { CompanySummary, Job, JobCategory, PlatformStats } from '../types/index';

interface HomePageProps {
  jobs: Job[];
  loading?: boolean;
  companies: CompanySummary[];
  stats: PlatformStats;
  savedJobIds: string[];
  appliedJobIds: string[];
  onNavigate: (route: AppRoute) => void;
  onApply: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
}

const CATEGORIES: Array<{ name: JobCategory; subtitle: string; icon: React.ComponentType<{ className?: string }> }> = [
  { name: 'Engineering', subtitle: 'Frontend, Backend & Systems', icon: Code2 },
  { name: 'Product & Design', subtitle: 'UX, UI & Product Strategy', icon: Layers },
  { name: 'Data & AI', subtitle: 'ML, Analytics & Pipelines', icon: BarChart3 },
  { name: 'Marketing', subtitle: 'Growth, Content & Brand', icon: Megaphone },
  { name: 'Finance', subtitle: 'FP&A, Treasury & Accounting', icon: Briefcase },
  { name: 'Operations', subtitle: 'Data Ops & Business Systems', icon: Settings2 },
];

export function HomePage({
  jobs,
  loading = false,
  companies,
  stats,
  savedJobIds,
  appliedJobIds,
  onNavigate,
  onApply,
  onToggleSave,
}: HomePageProps) {
  const [titleQuery, setTitleQuery] = useState('');
  const [skillsQuery, setSkillsQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [listingTab, setListingTab] = useState<'featured' | 'latest'>('featured');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({
      page: 'jobs',
      query: titleQuery.trim(),
      skills: skillsQuery.trim(),
      location: locationQuery.trim(),
    });
  };

  const featuredJobs = jobs.filter((j) => j.featured).slice(0, 6);
  const latestJobs = [...jobs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);
  const visibleJobs = listingTab === 'featured' ? featuredJobs : latestJobs;

  const categoryCounts = new Map<string, number>();
  for (const job of jobs) {
    categoryCounts.set(job.category, (categoryCounts.get(job.category) || 0) + 1);
  }

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-blue-50/75 via-slate-50/50 to-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-sm font-semibold text-blue-700 tracking-wide">
                  Verified employers · Transparent compensation
                </p>
                <h1
                  className="font-display font-extrabold text-slate-900 tracking-tight leading-[1.12] max-w-2xl"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Find Your Dream Job Today
                </h1>
                <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                  Explore full-time, part-time, and internship roles across technology, design,
                  analytics, and finance—or publish openings and track candidates in one workspace.
                </p>
              </div>

              {/* 3-field Job Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm"
                aria-label="Search job openings"
              >
                <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr_1fr_auto] gap-2.5">
                  <div className="relative">
                    <label htmlFor="hero-job-title" className="sr-only">
                      Job Title or Keyword
                    </label>
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-job-title"
                      type="text"
                      value={titleQuery}
                      onChange={(e) => setTitleQuery(e.target.value)}
                      placeholder="Job title or company"
                      className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="relative">
                    <label htmlFor="hero-skills" className="sr-only">
                      Skills
                    </label>
                    <Sparkles
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-skills"
                      type="text"
                      value={skillsQuery}
                      onChange={(e) => setSkillsQuery(e.target.value)}
                      placeholder="Skills (React, SQL)"
                      className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="relative">
                    <label htmlFor="hero-location" className="sr-only">
                      Location
                    </label>
                    <MapPin
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-location"
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="City or Remote"
                      className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      className="w-full h-11 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Search Jobs
                    </button>
                  </div>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'register', defaultRole: 'seeker' })}
                  className="font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  Create Job Seeker Profile
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'register', defaultRole: 'recruiter' })}
                  className="font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                >
                  Hire Talent as a Recruiter
                </button>
              </div>
            </div>

            {/* Right Visual Showcase — cleanly framed to architectural atrium panel */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[260px] lg:min-h-[360px]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_career_workspace_1796997217892.jpg"
                    alt="Modern collaborative workplace atrium with natural daylight"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-left scale-[1.6] origin-left"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-50 via-slate-100 to-blue-100 flex flex-col items-center justify-center p-8 text-center">
                    <Briefcase className="w-10 h-10 text-blue-700 mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-slate-900">Modern Hiring Workspace</p>
                    <p className="text-sm text-slate-600 mt-1">Connecting candidates and hiring teams</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Website Statistics Strip */}
          <div className="mt-10 bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5 sm:p-6">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 tabular-nums">
                {loading ? '—' : stats.totalJobs}
              </div>
              <div className="text-sm text-slate-600 mt-1">Active Open Jobs</div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 tabular-nums">
                {loading ? '—' : stats.totalCompanies}
              </div>
              <div className="text-sm text-slate-600 mt-1">Hiring Companies</div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 tabular-nums">
                {loading ? '—' : stats.totalCandidates.toLocaleString()}
              </div>
              <div className="text-sm text-slate-600 mt-1">Registered Candidates</div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="text-2xl sm:text-3xl font-display font-bold text-blue-700 tabular-nums">
                {loading ? '—' : stats.totalApplications}
              </div>
              <div className="text-sm text-slate-600 mt-1">Applications Tracked</div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Job Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Popular Job Categories
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Browse openings organized by discipline and team function.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'jobs' })}
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            Explore all categories
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = categoryCounts.get(cat.name) || 0;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onNavigate({ page: 'jobs', category: cat.name })}
                className="group text-left bg-slate-50 hover:bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors duration-150 flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 group-hover:border-blue-200 group-hover:bg-blue-50 flex items-center justify-center text-blue-700 shrink-0 transition-colors">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {cat.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">{cat.subtitle}</div>
                  </div>
                </div>
                <div className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                  {count} {count === 1 ? 'role' : 'roles'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured & Latest Job Listings */}
      <section className="bg-slate-50 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Featured & Latest Openings
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-1">
                Verified roles posted directly by hiring teams on CareerConnect.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex p-1 rounded-lg bg-slate-200/75" role="tablist" aria-label="Job feed filter">
                <button
                  type="button"
                  role="tab"
                  aria-selected={listingTab === 'featured'}
                  onClick={() => setListingTab('featured')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    listingTab === 'featured'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Featured Jobs
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={listingTab === 'latest'}
                  onClick={() => setListingTab('latest')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    listingTab === 'latest'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Latest Jobs
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleJobs.map((job) => (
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

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'jobs' })}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Browse All {jobs.length} Open Positions
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Companies Hiring Section */}
      <section id="companies-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Companies Actively Hiring
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Select an employer to view all of their current openings.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {companies.map((company) => (
            <button
              key={company.name}
              type="button"
              onClick={() => onNavigate({ page: 'jobs', query: company.name })}
              className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3">
                <CompanyLogo companyName={company.name} logoKey={company.logoKey} />
                <div>
                  <h3 className="font-display font-semibold text-slate-900">{company.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{company.industry}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">{company.size}</span>
                <span className="font-semibold text-blue-700 tabular-nums">
                  {company.openRoles} {company.openRoles === 1 ? 'opening' : 'openings'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
