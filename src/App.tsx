import { useCallback, useEffect, useState } from 'react';
import { ApplyModal } from './components/ApplyModal';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPages } from './pages/AuthPages';
import { HomePage } from './pages/HomePage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { JobsPage } from './pages/JobsPage';
import { RecruiterDashboard } from './pages/RecruiterDashboard';
import { SeekerDashboard } from './pages/SeekerDashboard';
import { api } from './services/api';
import type { CompanySummary, Job, PlatformStats } from './types/index';

function CareerConnectShell() {
  const { user, toggleSaveJob } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [authNotice, setAuthNotice] = useState<string | undefined>(undefined);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [stats, setStats] = useState<PlatformStats>({
    totalJobs: 0,
    totalCompanies: 0,
    totalCandidates: 0,
    totalApplications: 0,
  });
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [applyTargetJob, setApplyTargetJob] = useState<Job | null>(null);
  const [applicationRefreshKey, setApplicationRefreshKey] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadJobsData = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await api.getJobs();
      setJobs(res.jobs);
      setCompanies(res.companies);
      setStats(res.stats);
    } catch {
      // Keep previous list if transient error
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    void loadJobsData();
  }, [loadJobsData]);

  useEffect(() => {
    if (user?.role === 'seeker') {
      api
        .getSeekerApplications()
        .then((res) => setAppliedJobIds(res.applications.map((a) => a.jobId)))
        .catch(() => setAppliedJobIds([]));
    } else {
      setAppliedJobIds([]);
    }
  }, [user, applicationRefreshKey]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    setAuthNotice(undefined);
    setRoute(nextRoute);
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleApplyClick = (job: Job) => {
    if (!user) {
      setAuthNotice(`Sign in as a Job Seeker to apply for "${job.title}".`);
      setRoute({ page: 'login' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (user.role !== 'seeker') {
      setToastMessage('Switch to a Job Seeker account to submit job applications.');
      return;
    }
    setApplyTargetJob(job);
  };

  const handleToggleSaveClick = async (jobId: string) => {
    if (!user) {
      setAuthNotice('Sign in as a Job Seeker to bookmark jobs.');
      setRoute({ page: 'login' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (user.role !== 'seeker') {
      setToastMessage('Only Job Seeker accounts can bookmark jobs.');
      return;
    }
    try {
      const saved = await toggleSaveJob(jobId);
      setToastMessage(saved ? 'Job saved to your dashboard.' : 'Job removed from saved list.');
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Unable to update saved jobs.');
    }
  };

  const handleApplicationSuccess = (jobId: string) => {
    setAppliedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]));
    setApplicationRefreshKey((k) => k + 1);
    void loadJobsData();
    setToastMessage('Application submitted successfully.');
  };

  const savedJobIds = user?.savedJobIds ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar currentPage={route.page} onNavigate={navigate} />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium border border-slate-700"
        >
          {toastMessage}
        </div>
      )}

      <div className="flex-1">
        {route.page === 'home' && (
          <HomePage
            jobs={jobs}
            loading={loadingJobs}
            companies={companies}
            stats={stats}
            savedJobIds={savedJobIds}
            appliedJobIds={appliedJobIds}
            onNavigate={navigate}
            onApply={handleApplyClick}
            onToggleSave={handleToggleSaveClick}
          />
        )}

        {route.page === 'jobs' && (
          <JobsPage
            key={`${route.query || ''}-${route.skills || ''}-${route.location || ''}-${route.category || ''}`}
            jobs={jobs}
            loading={loadingJobs}
            initialFilters={{
              query: route.query,
              skills: route.skills,
              location: route.location,
              category: route.category,
            }}
            savedJobIds={savedJobIds}
            appliedJobIds={appliedJobIds}
            onNavigate={navigate}
            onApply={handleApplyClick}
            onToggleSave={handleToggleSaveClick}
          />
        )}

        {route.page === 'job-details' && (
          <JobDetailsPage
            job={jobs.find((j) => j.id === route.jobId)}
            isSaved={savedJobIds.includes(route.jobId)}
            hasApplied={appliedJobIds.includes(route.jobId)}
            onNavigate={navigate}
            onApply={handleApplyClick}
            onToggleSave={handleToggleSaveClick}
          />
        )}

        {route.page === 'seeker-dashboard' && (
          <SeekerDashboard
            jobs={jobs}
            onNavigate={navigate}
            onApply={handleApplyClick}
            onToggleSave={handleToggleSaveClick}
            applicationRefreshKey={applicationRefreshKey}
          />
        )}

        {route.page === 'recruiter-dashboard' && (
          <RecruiterDashboard onNavigate={navigate} onJobsChanged={loadJobsData} />
        )}

        {(route.page === 'login' || route.page === 'register' || route.page === 'forgot-password') && (
          <AuthPages
            mode={route.page}
            defaultRole={route.page === 'register' ? route.defaultRole : 'seeker'}
            notice={authNotice}
            onNavigate={navigate}
          />
        )}
      </div>

      <Footer onNavigate={navigate} />

      <ApplyModal
        job={applyTargetJob}
        onClose={() => setApplyTargetJob(null)}
        onApplied={handleApplicationSuccess}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CareerConnectShell />
    </AuthProvider>
  );
}
