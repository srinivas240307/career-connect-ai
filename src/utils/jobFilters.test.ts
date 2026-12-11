import test from 'node:test';
import assert from 'node:assert/strict';
import { filterJobs, formatPostedDate, sortJobsForListing, summarizeCompanies } from './jobFilters.js';
import { validateJobPostingForm, validateLoginForm, validateRegistrationForm } from './validation.js';
import type { Job } from '../types/index.js';

const SAMPLE_JOBS: Job[] = [
  {
    id: 'job-1',
    recruiterId: 'rec-1',
    title: 'Senior Frontend Engineer',
    companyName: 'Northstar Cloud',
    companyLogoKey: 'northstar',
    companyIndustry: 'Cloud Infrastructure',
    companySize: '250-500 employees',
    companyWebsite: 'https://northstar.example.com',
    companyDescription: 'Cloud platform.',
    location: 'San Francisco, CA (Hybrid)',
    salary: '$145,000 - $175,000',
    jobType: 'Full-Time',
    category: 'Engineering',
    experience: '3-5 Years',
    skills: ['React', 'TypeScript', 'Tailwind CSS'],
    description: 'Build modern interfaces for developer tooling.',
    responsibilities: ['Lead UI architecture'],
    qualifications: ['3+ years React'],
    featured: true,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'job-2',
    recruiterId: 'rec-2',
    title: 'Product Design Intern',
    companyName: 'Brightleaf Health',
    companyLogoKey: 'brightleaf',
    companyIndustry: 'Digital Health',
    companySize: '50-200 employees',
    companyWebsite: 'https://brightleaf.example.com',
    companyDescription: 'Patient portal.',
    location: 'Remote',
    salary: '$32/hr',
    jobType: 'Internship',
    category: 'Product & Design',
    experience: 'Entry Level',
    skills: ['Figma', 'User Research', 'Prototyping'],
    description: 'Design accessible clinical workflows.',
    responsibilities: ['Create interactive prototypes'],
    qualifications: ['Portfolio of UX projects'],
    featured: false,
    createdAt: '2026-12-09T10:00:00.000Z',
  },
];

test('filterJobs matches title, skills, location, category, and jobType', () => {
  const byTitle = filterJobs(SAMPLE_JOBS, { query: 'Frontend' });
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, 'job-1');

  const bySkill = filterJobs(SAMPLE_JOBS, { skillsQuery: 'Figma, Prototyping' });
  assert.equal(bySkill.length, 1);
  assert.equal(bySkill[0].id, 'job-2');

  const byLocation = filterJobs(SAMPLE_JOBS, { location: 'Remote' });
  assert.equal(byLocation.length, 1);
  assert.equal(byLocation[0].id, 'job-2');

  const byTypeAndCategory = filterJobs(SAMPLE_JOBS, {
    category: 'Engineering',
    jobType: 'Full-Time',
  });
  assert.equal(byTypeAndCategory.length, 1);
});

test('sortJobsForListing puts featured jobs first, then newest', () => {
  const sorted = sortJobsForListing([SAMPLE_JOBS[1], SAMPLE_JOBS[0]]);
  assert.equal(sorted[0].id, 'job-1');
  assert.equal(sorted[1].id, 'job-2');
});

test('summarizeCompanies aggregates open roles accurately', () => {
  const companies = summarizeCompanies([...SAMPLE_JOBS, { ...SAMPLE_JOBS[0], id: 'job-3' }]);
  assert.equal(companies.length, 2);
  assert.equal(companies[0].name, 'Northstar Cloud');
  assert.equal(companies[0].openRoles, 2);
});

test('formatPostedDate formats relative days cleanly', () => {
  const now = new Date('2026-12-11T12:00:00.000Z').getTime();
  assert.equal(formatPostedDate('2026-12-11T08:00:00.000Z', now), 'Today');
  assert.equal(formatPostedDate('2026-12-09T12:00:00.000Z', now), '2d ago');
});

test('validation enforces email, password, and recruiter company rules', () => {
  assert.equal(validateLoginForm('bad-email', '123').valid, false);
  assert.equal(validateLoginForm('alex@example.com', 'secret12').valid, true);

  const recFail = validateRegistrationForm({
    name: 'Sam',
    email: 'sam@corp.com',
    password: 'Password123',
    confirmPassword: 'Password123',
    role: 'recruiter',
    companyName: '',
  });
  assert.equal(recFail.valid, false);
  assert.ok(recFail.errors.companyName);

  const jobFail = validateJobPostingForm({
    title: 'Hi',
    companyName: '',
    location: '',
    salary: '',
    skills: '',
    description: 'Short',
  });
  assert.equal(jobFail.valid, false);
  assert.equal(Object.keys(jobFail.errors).length, 6);
});
