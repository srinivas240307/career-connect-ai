import type { CompanySummary, Job, JobFilterCriteria } from '../types/index.js';

/**
 * Filters jobs by keyword (title, company, skills, description),
 * specific skills query, location, category, job type, and experience level.
 */
export function filterJobs(jobs: Job[], criteria: JobFilterCriteria): Job[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const skillsQuery = (criteria.skillsQuery ?? '').trim().toLowerCase();
  const location = (criteria.location ?? '').trim().toLowerCase();
  const category = (criteria.category ?? '').trim();
  const jobType = (criteria.jobType ?? '').trim();
  const experience = (criteria.experience ?? '').trim();

  return jobs.filter((job) => {
    if (query) {
      const searchable = [
        job.title,
        job.companyName,
        job.category,
        job.description,
        ...job.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }

    if (skillsQuery) {
      const requestedTokens = skillsQuery
        .split(/[,\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const jobText = [...job.skills, job.title, job.description].join(' ').toLowerCase();
      const matchesAnyToken = requestedTokens.some((token) => jobText.includes(token));
      if (!matchesAnyToken) {
        return false;
      }
    }

    if (location) {
      if (!job.location.toLowerCase().includes(location)) {
        return false;
      }
    }

    if (category && category !== 'All') {
      if (job.category !== category) {
        return false;
      }
    }

    if (jobType && jobType !== 'All') {
      if (job.jobType !== jobType) {
        return false;
      }
    }

    if (experience && experience !== 'All') {
      if (job.experience !== experience) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Sorts jobs so featured jobs appear first, then newest postings by ISO date.
 */
export function sortJobsForListing(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Aggregates hiring companies from active jobs for the Companies Hiring section.
 */
export function summarizeCompanies(jobs: Job[]): CompanySummary[] {
  const map = new Map<string, CompanySummary>();
  for (const job of jobs) {
    const existing = map.get(job.companyName);
    if (existing) {
      existing.openRoles += 1;
    } else {
      map.set(job.companyName, {
        name: job.companyName,
        logoKey: job.companyLogoKey,
        industry: job.companyIndustry,
        size: job.companySize,
        location: job.location,
        openRoles: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.openRoles - a.openRoles);
}

/**
 * Formats an ISO date string into a clean relative label (e.g. "2d ago", "Today").
 */
export function formatPostedDate(isoDate: string, nowMs: number = Date.now()): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) {
    return 'Recently';
  }
  const diffDays = Math.max(0, Math.floor((nowMs - timestamp) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}
