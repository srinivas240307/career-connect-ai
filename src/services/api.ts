import type {
  Application,
  ApplicationStatus,
  CompanySummary,
  EnrichedApplication,
  Job,
  JobFilterCriteria,
  PlatformStats,
  PublicUser,
  UserRole,
} from '../types/index';

// Hold Bearer token in React/JS memory rather than localStorage/sessionStorage
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  async getMe(): Promise<{ user: PublicUser | null }> {
    return request('/api/auth/me');
  },

  async login(email: string, password: string): Promise<{ user: PublicUser; token: string }> {
    const data = await request<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    return data;
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
    companyName?: string;
    location?: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const data = await request<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async forgotPassword(email: string): Promise<{ message: string; demoResetCode?: string }> {
    return request('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(payload: {
    email: string;
    resetCode: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    return request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getJobs(criteria: JobFilterCriteria = {}): Promise<{
    jobs: Job[];
    companies: CompanySummary[];
    stats: PlatformStats;
  }> {
    const params = new URLSearchParams();
    if (criteria.query) params.set('q', criteria.query);
    if (criteria.skillsQuery) params.set('skills', criteria.skillsQuery);
    if (criteria.location) params.set('location', criteria.location);
    if (criteria.category && criteria.category !== 'All') params.set('category', criteria.category);
    if (criteria.jobType && criteria.jobType !== 'All') params.set('jobType', criteria.jobType);
    if (criteria.experience && criteria.experience !== 'All') {
      params.set('experience', criteria.experience);
    }
    const qs = params.toString();
    return request(`/api/jobs${qs ? `?${qs}` : ''}`);
  },

  async getJobById(id: string): Promise<{ job: Job }> {
    return request(`/api/jobs/${encodeURIComponent(id)}`);
  },

  async updateProfile(payload: Record<string, unknown>): Promise<{ user: PublicUser }> {
    return request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async uploadResume(fileName: string, fileBase64: string): Promise<{
    user: PublicUser;
    resumeName: string;
  }> {
    return request('/api/seeker/resume', {
      method: 'POST',
      body: JSON.stringify({ fileName, fileBase64 }),
    });
  },

  async toggleSaveJob(jobId: string): Promise<{ saved: boolean; savedJobIds: string[] }> {
    return request(`/api/seeker/saved-jobs/${encodeURIComponent(jobId)}`, {
      method: 'POST',
    });
  },

  async applyToJob(
    jobId: string,
    payload: { coverNote: string; resumeName?: string; resumeBase64?: string }
  ): Promise<{ application: Application; user: PublicUser }> {
    return request(`/api/jobs/${encodeURIComponent(jobId)}/apply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getSeekerApplications(): Promise<{ applications: EnrichedApplication[] }> {
    return request('/api/seeker/applications');
  },

  async getRecruiterJobs(): Promise<{ jobs: Array<Job & { applicantCount: number }> }> {
    return request('/api/recruiter/jobs');
  },

  async createJob(payload: Record<string, unknown>): Promise<{ job: Job }> {
    return request('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateJob(jobId: string, payload: Record<string, unknown>): Promise<{ job: Job }> {
    return request(`/api/jobs/${encodeURIComponent(jobId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteJob(jobId: string): Promise<{ ok: boolean }> {
    return request(`/api/jobs/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });
  },

  async getRecruiterApplicants(jobId?: string): Promise<{ applicants: EnrichedApplication[] }> {
    const qs = jobId ? `?jobId=${encodeURIComponent(jobId)}` : '';
    return request(`/api/recruiter/applicants${qs}`);
  },

  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<{ application: Application }> {
    return request(`/api/applications/${encodeURIComponent(applicationId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async downloadFile(url: string, fallbackFilename: string): Promise<void> {
    const headers = new Headers();
    if (inMemoryToken) {
      headers.set('Authorization', `Bearer ${inMemoryToken}`);
    }
    const res = await fetch(url, { headers, credentials: 'include' });
    if (!res.ok) {
      throw new Error('Unable to download resume file.');
    }
    const blob = await res.blob();
    const disposition = res.headers.get('content-disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || fallbackFilename;

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  },
};
