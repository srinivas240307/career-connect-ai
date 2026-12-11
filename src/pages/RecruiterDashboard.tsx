import {
  Briefcase,
  Building2,
  Download,
  LogOut,
  Pencil,
  PlusCircle,
  Trash2,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type {
  ApplicationStatus,
  EnrichedApplication,
  ExperienceLevel,
  Job,
  JobCategory,
  JobType,
} from '../types/index';
import { formatPostedDate } from '../utils/jobFilters';
import { validateJobPostingForm } from '../utils/validation';

interface RecruiterDashboardProps {
  onNavigate: (route: AppRoute) => void;
  onJobsChanged: () => void;
}

type RecruiterTab = 'jobs' | 'post' | 'applicants' | 'profile';

interface JobWithCount extends Job {
  applicantCount: number;
}

export function RecruiterDashboard({ onNavigate, onJobsChanged }: RecruiterDashboardProps) {
  const { user, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<RecruiterTab>('jobs');
  const [myJobs, setMyJobs] = useState<JobWithCount[]>([]);
  const [applicants, setApplicants] = useState<EnrichedApplication[]>([]);
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('');
  const [loadingData, setLoadingData] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Job form state (used for both Create and Edit)
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [jobType, setJobType] = useState<JobType>('Full-Time');
  const [category, setCategory] = useState<JobCategory>('Engineering');
  const [experience, setExperience] = useState<ExperienceLevel>('1-3 Years');
  const [skills, setSkills] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [featured, setFeatured] = useState(false);
  const [jobErrors, setJobErrors] = useState<Record<string, string>>({});
  const [savingJob, setSavingJob] = useState(false);

  // Recruiter profile state
  const [recName, setRecName] = useState(user?.name || '');
  const [recLocation, setRecLocation] = useState(user?.location || '');
  const [recPhone, setRecPhone] = useState(user?.phone || '');
  const [recCompanyName, setRecCompanyName] = useState(user?.companyName || '');
  const [recIndustry, setRecIndustry] = useState(user?.companyIndustry || '');
  const [recSize, setRecSize] = useState(user?.companySize || '');
  const [recWebsite, setRecWebsite] = useState(user?.companyWebsite || '');
  const [recCompanyDesc, setRecCompanyDesc] = useState(user?.companyDescription || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.getRecruiterJobs(),
        api.getRecruiterApplicants(),
      ]);
      setMyJobs(jobsRes.jobs);
      setApplicants(appsRes.applicants);
    } catch {
      // handled gracefully
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'recruiter') {
      void loadDashboardData();
      setCompanyName(user.companyName || '');
      setRecName(user.name || '');
      setRecLocation(user.location || '');
      setRecPhone(user.phone || '');
      setRecCompanyName(user.companyName || '');
      setRecIndustry(user.companyIndustry || '');
      setRecSize(user.companySize || '');
      setRecWebsite(user.companyWebsite || '');
      setRecCompanyDesc(user.companyDescription || '');
    }
  }, [user, loadDashboardData]);

  if (!user || user.role !== 'recruiter') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Recruiter Dashboard</h1>
        <p className="text-sm text-slate-600">
          Sign in with a Recruiter account to post jobs and review candidate applications.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'login' })}
          className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const resetJobForm = () => {
    setEditingJobId(null);
    setTitle('');
    setCompanyName(user.companyName || '');
    setLocation('');
    setSalary('');
    setJobType('Full-Time');
    setCategory('Engineering');
    setExperience('1-3 Years');
    setSkills('');
    setDescription('');
    setResponsibilities('');
    setQualifications('');
    setFeatured(false);
    setJobErrors({});
  };

  const startEditJob = (job: Job) => {
    setEditingJobId(job.id);
    setTitle(job.title);
    setCompanyName(job.companyName);
    setLocation(job.location);
    setSalary(job.salary);
    setJobType(job.jobType);
    setCategory(job.category);
    setExperience(job.experience);
    setSkills(job.skills.join(', '));
    setDescription(job.description);
    setResponsibilities(job.responsibilities.join('\n'));
    setQualifications(job.qualifications.join('\n'));
    setFeatured(job.featured);
    setJobErrors({});
    setFeedback(null);
    setActiveTab('post');
  };

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const validation = validateJobPostingForm({
      title,
      companyName,
      location,
      salary,
      skills,
      description,
    });
    if (!validation.valid) {
      setJobErrors(validation.errors);
      return;
    }

    setJobErrors({});
    setSavingJob(true);
    try {
      const payload = {
        title: title.trim(),
        companyName: companyName.trim(),
        location: location.trim(),
        salary: salary.trim(),
        jobType,
        category,
        experience,
        skills,
        description: description.trim(),
        responsibilities,
        qualifications,
        featured,
      };

      if (editingJobId) {
        await api.updateJob(editingJobId, payload);
        setFeedback({ type: 'success', text: `Job "${title.trim()}" updated successfully.` });
      } else {
        await api.createJob(payload);
        setFeedback({ type: 'success', text: `Job "${title.trim()}" published successfully.` });
      }

      resetJobForm();
      await loadDashboardData();
      onJobsChanged();
      setActiveTab('jobs');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save job posting.',
      });
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    setFeedback(null);
    try {
      await api.deleteJob(jobId);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Job posting removed.' });
      await loadDashboardData();
      onJobsChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not delete job posting.',
      });
    }
  };

  const handleStatusChange = async (appId: string, nextStatus: ApplicationStatus) => {
    setFeedback(null);
    try {
      await api.updateApplicationStatus(appId, nextStatus);
      setApplicants((prev) =>
        prev.map((item) => (item.id === appId ? { ...item, status: nextStatus } : item))
      );
      setFeedback({ type: 'success', text: `Candidate status updated to ${nextStatus}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update status.',
      });
    }
  };

  const handleDownloadResume = async (app: EnrichedApplication) => {
    setFeedback(null);
    try {
      await api.downloadFile(`/api/applications/${app.id}/resume`, app.resumeName || 'resume.pdf');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to download candidate resume.',
      });
    }
  };

  const handleSaveRecruiterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: recName.trim(),
        location: recLocation.trim(),
        phone: recPhone.trim(),
        companyName: recCompanyName.trim(),
        companyIndustry: recIndustry.trim(),
        companySize: recSize.trim(),
        companyWebsite: recWebsite.trim(),
        companyDescription: recCompanyDesc.trim(),
      });
      setUser(res.user);
      setFeedback({ type: 'success', text: 'Recruiter and company profile updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const visibleApplicants = selectedJobFilter
    ? applicants.filter((a) => a.jobId === selectedJobFilter)
    : applicants;

  const shortlistedTotal = applicants.filter((a) => a.status === 'Shortlisted').length;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-6">
            <div className="flex items-center gap-3.5 pb-5 border-b border-slate-100">
              {user.avatarUrl && !avatarFailed ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-display font-bold flex items-center justify-center shrink-0">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="font-display font-bold text-slate-900 truncate">{user.name}</h1>
                <p className="text-xs text-slate-500 truncate">{user.companyName || 'Recruiter'}</p>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Recruiter Dashboard Navigation">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('jobs');
                  setFeedback(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'jobs'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  Manage Jobs
                </span>
                <span className="text-xs tabular-nums font-semibold">{myJobs.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetJobForm();
                  setActiveTab('post');
                  setFeedback(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'post'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                {editingJobId ? 'Edit Job Posting' : 'Post a New Job'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('applicants');
                  setFeedback(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'applicants'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  Applicants
                </span>
                <span className="text-xs tabular-nums font-semibold">{applicants.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('profile');
                  setFeedback(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
                Recruiter Profile
              </button>
            </nav>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onNavigate({ page: 'home' });
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-6">
            {/* Summary Metrics */}
            <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500">Active Job Postings</div>
                <div className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                  {myJobs.length}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500">Total Applicants</div>
                <div className="text-2xl font-display font-bold text-blue-700 tabular-nums mt-1">
                  {applicants.length}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500">Shortlisted Candidates</div>
                <div className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                  {shortlistedTotal}
                </div>
              </div>
            </div>

            {feedback && (
              <div
                className={`p-4 rounded-xl border text-sm font-medium ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Tab 1: Manage Posted Jobs */}
            {activeTab === 'jobs' && (
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">Manage Posted Jobs</h2>
                  <button
                    type="button"
                    onClick={() => {
                      resetJobForm();
                      setActiveTab('post');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" aria-hidden="true" />
                    Post a New Job
                  </button>
                </div>

                {loadingData ? (
                  <div className="p-8 text-sm text-slate-500">Loading your job postings...</div>
                ) : myJobs.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="font-display font-semibold text-slate-900">No jobs posted yet</p>
                    <p className="text-sm text-slate-600">
                      Publish your first opening to start receiving qualified candidate applications.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        resetJobForm();
                        setActiveTab('post');
                      }}
                      className="mt-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
                    >
                      Post First Job
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-6">Job Title</th>
                          <th className="py-3 px-4">Type</th>
                          <th className="py-3 px-4">Location</th>
                          <th className="py-3 px-4 text-right">Applicants</th>
                          <th className="py-3 px-6 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {myJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-6">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'job-details', jobId: job.id })}
                                className="font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                              >
                                {job.title}
                              </button>
                              <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                                {job.salary} · Posted {formatPostedDate(job.createdAt)}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{job.jobType}</td>
                            <td className="py-3.5 px-4 text-slate-600">{job.location}</td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedJobFilter(job.id);
                                  setActiveTab('applicants');
                                }}
                                className="text-xs font-semibold text-blue-700 hover:underline tabular-nums cursor-pointer"
                              >
                                {job.applicantCount} {job.applicantCount === 1 ? 'applicant' : 'applicants'}
                              </button>
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              {confirmDeleteId === job.id ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteJob(job.id)}
                                    className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => startEditJob(job)}
                                    aria-label={`Edit ${job.title}`}
                                    className="p-2 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(job.id)}
                                    aria-label={`Delete ${job.title}`}
                                    className="p-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: Post or Edit Job */}
            {activeTab === 'post' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {editingJobId ? 'Edit Job Posting' : 'Post a New Job'}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Complete the fields below to publish an opening to CareerConnect.
                    </p>
                  </div>
                  {editingJobId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetJobForm();
                        setActiveTab('jobs');
                      }}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleJobSubmit} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="job-title" className="block text-sm font-medium text-slate-800">
                        Job Title
                      </label>
                      <input
                        id="job-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Senior React Developer"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {jobErrors.title && <p className="text-xs text-red-600">{jobErrors.title}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-company" className="block text-sm font-medium text-slate-800">
                        Company Name
                      </label>
                      <input
                        id="job-company"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {jobErrors.companyName && (
                        <p className="text-xs text-red-600">{jobErrors.companyName}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-location" className="block text-sm font-medium text-slate-800">
                        Location
                      </label>
                      <input
                        id="job-location"
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Austin, TX or Remote"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {jobErrors.location && (
                        <p className="text-xs text-red-600">{jobErrors.location}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-salary" className="block text-sm font-medium text-slate-800">
                        Salary Range
                      </label>
                      <input
                        id="job-salary"
                        type="text"
                        value={salary}
                        onChange={(e) => setSalary(e.target.value)}
                        placeholder="e.g. $120,000 - $145,000"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {jobErrors.salary && <p className="text-xs text-red-600">{jobErrors.salary}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-category" className="block text-sm font-medium text-slate-800">
                        Category
                      </label>
                      <select
                        id="job-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as JobCategory)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="Engineering">Engineering</option>
                        <option value="Product & Design">Product & Design</option>
                        <option value="Data & AI">Data & AI</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Finance">Finance</option>
                        <option value="Operations">Operations</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-type" className="block text-sm font-medium text-slate-800">
                        Job Type
                      </label>
                      <select
                        id="job-type"
                        value={jobType}
                        onChange={(e) => setJobType(e.target.value as JobType)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Internship">Internship</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-experience" className="block text-sm font-medium text-slate-800">
                        Experience Required
                      </label>
                      <select
                        id="job-experience"
                        value={experience}
                        onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="Entry Level">Entry Level</option>
                        <option value="1-3 Years">1-3 Years</option>
                        <option value="3-5 Years">3-5 Years</option>
                        <option value="5+ Years">5+ Years</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="job-skills" className="block text-sm font-medium text-slate-800">
                        Required Skills (comma-separated)
                      </label>
                      <input
                        id="job-skills"
                        type="text"
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        placeholder="React, TypeScript, Node.js"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {jobErrors.skills && <p className="text-xs text-red-600">{jobErrors.skills}</p>}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="job-description" className="block text-sm font-medium text-slate-800">
                      Job Description
                    </label>
                    <textarea
                      id="job-description"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the team, role mission, and day-to-day work..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {jobErrors.description && (
                      <p className="text-xs text-red-600">{jobErrors.description}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="job-responsibilities"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Responsibilities (one per line)
                      </label>
                      <textarea
                        id="job-responsibilities"
                        rows={3}
                        value={responsibilities}
                        onChange={(e) => setResponsibilities(e.target.value)}
                        placeholder="Build accessible UI components&#10;Collaborate with product managers"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="job-qualifications"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Qualifications (one per line)
                      </label>
                      <textarea
                        id="job-qualifications"
                        rows={3}
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                        placeholder="2+ years with React and TypeScript&#10;Strong communication skills"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      Highlight in Featured Jobs section
                    </label>

                    <button
                      type="submit"
                      disabled={savingJob}
                      className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingJob
                        ? 'Publishing...'
                        : editingJobId
                          ? 'Save Job Changes'
                          : 'Publish Job Opening'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Tab 3: View Applicants & Update Status */}
            {activeTab === 'applicants' && (
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Candidate Applications
                  </h2>

                  <div className="flex items-center gap-2">
                    <label htmlFor="applicant-job-filter" className="text-xs font-medium text-slate-600">
                      Filter by job:
                    </label>
                    <select
                      id="applicant-job-filter"
                      value={selectedJobFilter}
                      onChange={(e) => setSelectedJobFilter(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">All Posted Jobs</option>
                      {myJobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {visibleApplicants.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="font-display font-semibold text-slate-900">No applicants yet</p>
                    <p className="text-sm text-slate-600">
                      When candidates apply to your job openings, their profiles and resumes will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {visibleApplicants.map((app) => (
                      <div
                        key={app.id}
                        className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-display font-bold text-slate-900">{app.seekerName}</h3>
                            <StatusLabel status={app.status} />
                          </div>
                          <p className="text-sm text-slate-700 font-medium">
                            Applied for <span className="text-blue-700">{app.jobTitle}</span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {app.seekerHeadline} · {app.seekerLocation} · {app.seekerEmail} ·{' '}
                            <span className="tabular-nums">{formatPostedDate(app.appliedAt)}</span>
                          </p>
                          {app.coverNote && (
                            <p className="text-sm text-slate-600 pt-1 leading-relaxed max-w-2xl">
                              “{app.coverNote}”
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDownloadResume(app)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-blue-300 hover:text-blue-700 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            Resume
                          </button>

                          <label className="sr-only" htmlFor={`status-${app.id}`}>
                            Application status for {app.seekerName}
                          </label>
                          <select
                            id={`status-${app.id}`}
                            value={app.status}
                            onChange={(e) =>
                              handleStatusChange(app.id, e.target.value as ApplicationStatus)
                            }
                            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Shortlisted">Shortlisted</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Tab 4: Recruiter Profile */}
            {activeTab === 'profile' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-lg font-bold text-slate-900 mb-5">
                  Recruiter & Company Profile
                </h2>

                <form onSubmit={handleSaveRecruiterProfile} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="rec-name" className="block text-sm font-medium text-slate-800">
                        Recruiter Name
                      </label>
                      <input
                        id="rec-name"
                        type="text"
                        value={recName}
                        onChange={(e) => setRecName(e.target.value)}
                        required
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="rec-company" className="block text-sm font-medium text-slate-800">
                        Company Name
                      </label>
                      <input
                        id="rec-company"
                        type="text"
                        value={recCompanyName}
                        onChange={(e) => setRecCompanyName(e.target.value)}
                        required
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="rec-industry" className="block text-sm font-medium text-slate-800">
                        Industry
                      </label>
                      <input
                        id="rec-industry"
                        type="text"
                        value={recIndustry}
                        onChange={(e) => setRecIndustry(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="rec-size" className="block text-sm font-medium text-slate-800">
                        Company Size
                      </label>
                      <input
                        id="rec-size"
                        type="text"
                        value={recSize}
                        onChange={(e) => setRecSize(e.target.value)}
                        placeholder="e.g. 50-200 employees"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="rec-website" className="block text-sm font-medium text-slate-800">
                        Company Website
                      </label>
                      <input
                        id="rec-website"
                        type="url"
                        value={recWebsite}
                        onChange={(e) => setRecWebsite(e.target.value)}
                        placeholder="https://company.example.com"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="rec-location" className="block text-sm font-medium text-slate-800">
                        Location
                      </label>
                      <input
                        id="rec-location"
                        type="text"
                        value={recLocation}
                        onChange={(e) => setRecLocation(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="rec-desc" className="block text-sm font-medium text-slate-800">
                      Company Overview
                    </label>
                    <textarea
                      id="rec-desc"
                      rows={4}
                      value={recCompanyDesc}
                      onChange={(e) => setRecCompanyDesc(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingProfile ? 'Saving...' : 'Save Company Profile'}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
