import {
  Bookmark,
  Briefcase,
  Download,
  FileText,
  LogOut,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { JobCard } from '../components/JobCard';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { EnrichedApplication, Job } from '../types/index';
import { formatPostedDate } from '../utils/jobFilters';

interface SeekerDashboardProps {
  jobs: Job[];
  onNavigate: (route: AppRoute) => void;
  onApply: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
  applicationRefreshKey: number;
}

type SeekerTab = 'applied' | 'saved' | 'resume' | 'profile';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function SeekerDashboard({
  jobs,
  onNavigate,
  onApply,
  onToggleSave,
  applicationRefreshKey,
}: SeekerDashboardProps) {
  const { user, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SeekerTab>('applied');
  const [applications, setApplications] = useState<EnrichedApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [location, setLocation] = useState(user?.location || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [experienceYears, setExperienceYears] = useState(user?.experienceYears || '1-3 Years');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setHeadline(user.headline || '');
      setLocation(user.location || '');
      setPhone(user.phone || '');
      setExperienceYears(user.experienceYears || '1-3 Years');
      setSkillsText((user.skills || []).join(', '));
      setBio(user.bio || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoadingApps(true);
    api
      .getSeekerApplications()
      .then((res) => {
        if (active) setApplications(res.applications);
      })
      .catch(() => {
        if (active) setApplications([]);
      })
      .finally(() => {
        if (active) setLoadingApps(false);
      });
    return () => {
      active = false;
    };
  }, [applicationRefreshKey]);

  if (!user || user.role !== 'seeker') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Seeker Dashboard</h1>
        <p className="text-sm text-slate-600">Sign in with a Job Seeker account to access your applications and saved jobs.</p>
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

  const savedJobs = jobs.filter((j) => user.savedJobIds.includes(j.id));
  const appliedJobIds = applications.map((a) => a.jobId);
  const shortlistedCount = applications.filter((a) => a.status === 'Shortlisted').length;

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingResume(true);
    try {
      const base64 = await readFileAsBase64(file);
      const res = await api.uploadResume(file.name, base64);
      setUser(res.user);
      setFeedback({ type: 'success', text: `Resume "${res.resumeName}" uploaded successfully.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to upload resume.',
      });
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleDownloadOwnResume = async () => {
    setFeedback(null);
    try {
      await api.downloadFile('/api/seeker/resume/download', user.resumeName || 'resume.pdf');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to download resume.',
      });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: name.trim(),
        headline: headline.trim(),
        location: location.trim(),
        phone: phone.trim(),
        experienceYears,
        skills: skillsText,
        bio: bio.trim(),
      });
      setUser(res.user);
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'home' });
  };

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
                <p className="text-xs text-slate-500 truncate">{user.headline || 'Job Seeker'}</p>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Job Seeker Dashboard Navigation">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('applied');
                  setFeedback(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'applied'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  Applied Jobs
                </span>
                <span className="text-xs tabular-nums font-semibold">{applications.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('saved');
                  setFeedback(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'saved'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  Saved Jobs
                </span>
                <span className="text-xs tabular-nums font-semibold">{savedJobs.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('resume');
                  setFeedback(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'resume'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                Upload Resume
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
                <UserIcon className="w-4 h-4" aria-hidden="true" />
                Edit Profile
              </button>
            </nav>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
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
                <div className="text-xs font-medium text-slate-500">Applications Submitted</div>
                <div className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                  {applications.length}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500">Shortlisted Roles</div>
                <div className="text-2xl font-display font-bold text-blue-700 tabular-nums mt-1">
                  {shortlistedCount}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500">Saved Opportunities</div>
                <div className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                  {savedJobs.length}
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

            {/* Tab 1: Applied Jobs */}
            {activeTab === 'applied' && (
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">Applied Jobs</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'jobs' })}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Browse more openings
                  </button>
                </div>

                {loadingApps ? (
                  <div className="p-8 text-sm text-slate-500">Loading your applications...</div>
                ) : applications.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="font-display font-semibold text-slate-900">No applications yet</p>
                    <p className="text-sm text-slate-600">
                      Explore open roles and submit your first application to track status updates here.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'jobs' })}
                      className="mt-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
                    >
                      Find Jobs
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-6">Position</th>
                          <th className="py-3 px-4">Company</th>
                          <th className="py-3 px-4">Location</th>
                          <th className="py-3 px-4">Applied</th>
                          <th className="py-3 px-6 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {applications.map((app) => (
                          <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-6 font-medium text-slate-900">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'job-details', jobId: app.jobId })}
                                className="hover:text-blue-700 text-left cursor-pointer"
                              >
                                {app.jobTitle}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">{app.companyName}</td>
                            <td className="py-3.5 px-4 text-slate-600">{app.jobLocation}</td>
                            <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                              {formatPostedDate(app.appliedAt)}
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <StatusLabel status={app.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: Saved Jobs */}
            {activeTab === 'saved' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">Saved Jobs</h2>
                </div>
                {savedJobs.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                    <p className="font-display font-semibold text-slate-900">No saved jobs</p>
                    <p className="text-sm text-slate-600">
                      Bookmark roles while browsing so you can review and apply to them later.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'jobs' })}
                      className="mt-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
                    >
                      Explore Jobs
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {savedJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isSaved
                        hasApplied={appliedJobIds.includes(job.id)}
                        onViewDetails={(id) => onNavigate({ page: 'job-details', jobId: id })}
                        onApply={onApply}
                        onToggleSave={onToggleSave}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Tab 3: Upload Resume */}
            {activeTab === 'resume' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Resume Management</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Keep your resume current so recruiters can review and download it when you apply.
                  </p>
                </div>

                {user.resumeName ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {user.resumeName}
                        </div>
                        <div className="text-xs text-slate-600">Active profile resume</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadOwnResume}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-blue-200 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Download
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                    You have not uploaded a resume yet.
                  </div>
                )}

                <label className="flex flex-col items-center justify-center gap-2 p-8 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors text-center">
                  <Upload className="w-6 h-6 text-blue-700" aria-hidden="true" />
                  <span className="text-sm font-semibold text-slate-900">
                    {uploadingResume ? 'Uploading resume...' : 'Choose a file to upload'}
                  </span>
                  <span className="text-xs text-slate-500">
                    Supports PDF, DOC, DOCX, or TXT up to 2 MB
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    disabled={uploadingResume}
                    onChange={handleResumeUpload}
                    className="sr-only"
                  />
                </label>
              </section>
            )}

            {/* Tab 4: Edit Profile */}
            {activeTab === 'profile' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-lg font-bold text-slate-900 mb-5">
                  Candidate Profile Information
                </h2>

                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="seeker-name" className="block text-sm font-medium text-slate-800">
                        Full Name
                      </label>
                      <input
                        id="seeker-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="seeker-headline" className="block text-sm font-medium text-slate-800">
                        Professional Headline
                      </label>
                      <input
                        id="seeker-headline"
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="e.g. Full-Stack Developer"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="seeker-location" className="block text-sm font-medium text-slate-800">
                        Location
                      </label>
                      <input
                        id="seeker-location"
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="City, State or Remote"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="seeker-phone" className="block text-sm font-medium text-slate-800">
                        Phone Number
                      </label>
                      <input
                        id="seeker-phone"
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="seeker-exp" className="block text-sm font-medium text-slate-800">
                        Experience Level
                      </label>
                      <select
                        id="seeker-exp"
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="Entry Level">Entry Level</option>
                        <option value="1-3 Years">1-3 Years</option>
                        <option value="3-5 Years">3-5 Years</option>
                        <option value="5+ Years">5+ Years</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="seeker-skills" className="block text-sm font-medium text-slate-800">
                        Skills (comma-separated)
                      </label>
                      <input
                        id="seeker-skills"
                        type="text"
                        value={skillsText}
                        onChange={(e) => setSkillsText(e.target.value)}
                        placeholder="React, TypeScript, SQL"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="seeker-bio" className="block text-sm font-medium text-slate-800">
                      About / Summary
                    </label>
                    <textarea
                      id="seeker-bio"
                      rows={4}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingProfile ? 'Saving...' : 'Save Profile Changes'}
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
