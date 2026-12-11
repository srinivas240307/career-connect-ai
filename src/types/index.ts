export type UserRole = 'seeker' | 'recruiter';

export type JobType = 'Full-Time' | 'Part-Time' | 'Internship';

export type JobCategory =
  | 'Engineering'
  | 'Product & Design'
  | 'Data & AI'
  | 'Marketing'
  | 'Finance'
  | 'Operations';

export type ExperienceLevel =
  | 'Entry Level'
  | '1-3 Years'
  | '3-5 Years'
  | '5+ Years';

export type ApplicationStatus = 'Pending' | 'Shortlisted' | 'Rejected';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  location?: string;
  headline?: string;
  skills: string[];
  experienceYears?: string;
  bio?: string;
  resumeName?: string;
  resumeFileId?: string;
  companyName?: string;
  companyWebsite?: string;
  companyIndustry?: string;
  companySize?: string;
  companyDescription?: string;
  savedJobIds: string[];
  createdAt: string;
}

export interface Job {
  id: string;
  recruiterId: string;
  title: string;
  companyName: string;
  companyLogoKey: string;
  companyIndustry: string;
  companySize: string;
  companyWebsite: string;
  companyDescription: string;
  location: string;
  salary: string;
  jobType: JobType;
  category: JobCategory;
  experience: ExperienceLevel;
  skills: string[];
  description: string;
  responsibilities: string[];
  qualifications: string[];
  featured: boolean;
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  seekerId: string;
  seekerName: string;
  seekerEmail: string;
  seekerHeadline: string;
  seekerLocation: string;
  coverNote: string;
  resumeName: string;
  resumeFileId: string;
  status: ApplicationStatus;
  appliedAt: string;
}

export interface EnrichedApplication extends Application {
  jobTitle: string;
  companyName: string;
  jobLocation: string;
  jobSalary: string;
  jobType: JobType;
}

export interface PlatformStats {
  totalJobs: number;
  totalCompanies: number;
  totalCandidates: number;
  totalApplications: number;
}

export interface JobFilterCriteria {
  query?: string;
  skillsQuery?: string;
  location?: string;
  category?: string;
  jobType?: string;
  experience?: string;
}

export interface CompanySummary {
  name: string;
  logoKey: string;
  industry: string;
  size: string;
  location: string;
  openRoles: number;
}
