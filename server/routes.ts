import crypto from 'node:crypto';
import path from 'node:path';
import { Router, type NextFunction, type RequestHandler, type Response } from 'express';
import type {
  Application,
  ApplicationStatus,
  EnrichedApplication,
  ExperienceLevel,
  Job,
  JobCategory,
  JobType,
  PlatformStats,
  UserRole,
} from '../src/types/index.js';
import { filterJobs, sortJobsForListing, summarizeCompanies } from '../src/utils/jobFilters.js';
import {
  isSafeHttpUrl,
  isValidEmail,
  validateJobPostingForm,
  validateLoginForm,
  validateRegistrationForm,
} from '../src/utils/validation.js';
import {
  clearSessionCookie,
  hashPassword,
  requireAuth,
  requireRole,
  resolveAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.js';
import {
  getStorageDiagnostics,
  readDb,
  readResumeFile,
  saveResumeFile,
  toPublicUser,
  writeDb,
} from './db.js';

const ALLOWED_JOB_TYPES: JobType[] = ['Full-Time', 'Part-Time', 'Internship'];
const ALLOWED_CATEGORIES: JobCategory[] = [
  'Engineering',
  'Product & Design',
  'Data & AI',
  'Marketing',
  'Finance',
  'Operations',
];
const ALLOWED_EXPERIENCE: ExperienceLevel[] = ['Entry Level', '1-3 Years', '3-5 Years', '5+ Years'];
const ALLOWED_STATUSES: ApplicationStatus[] = ['Pending', 'Shortlisted', 'Rejected'];
const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2MB

function toLogoKey(companyName: string): string {
  const lower = companyName.toLowerCase();
  if (lower.includes('northstar')) return 'northstar';
  if (lower.includes('brightleaf')) return 'brightleaf';
  if (lower.includes('verve')) return 'verve';
  if (lower.includes('meridian')) return 'meridian';
  if (lower.includes('cobalt')) return 'cobalt';
  return 'default';
}

function parseLines(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

function parseCommaList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function contentTypeForFile(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.doc') return 'application/msword';
  if (ext === '.docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return 'text/plain; charset=utf-8';
}

function asyncHandler(
  fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res: Response) => {
    const diag = getStorageDiagnostics();
    res.json({
      ok: true,
      service: 'CareerConnect API',
      ...diag,
    });
  });

  // ---------------------------------------------------------------------------
  // Authentication Routes
  // ---------------------------------------------------------------------------

  router.get(
    '/auth/me',
    asyncHandler(async (req, res) => {
      const session = resolveAuth(req);
      if (!session) {
        res.json({ user: null });
        return;
      }
      const db = await readDb();
      const user = db.users.find((u) => u.id === session.userId);
      if (!user) {
        res.json({ user: null });
        return;
      }
      res.json({ user: toPublicUser(user) });
    })
  );

  router.post(
    '/auth/register',
    asyncHandler(async (req, res) => {
      const { name, email, password, confirmPassword, role, companyName, location } = req.body ?? {};
      const normalizedRole: UserRole = role === 'recruiter' ? 'recruiter' : 'seeker';

      const validation = validateRegistrationForm({
        name: typeof name === 'string' ? name : '',
        email: typeof email === 'string' ? email : '',
        password: typeof password === 'string' ? password : '',
        confirmPassword: typeof confirmPassword === 'string' ? confirmPassword : String(password ?? ''),
        role: normalizedRole,
        companyName: typeof companyName === 'string' ? companyName : '',
      });

      if (!validation.valid) {
        const firstError = Object.values(validation.errors)[0] || 'Invalid registration data.';
        res.status(400).json({ error: firstError, errors: validation.errors });
        return;
      }

      const db = await readDb();
      const cleanEmail = String(email).trim().toLowerCase();
      const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const newUser = {
        id: `user-${crypto.randomUUID()}`,
        name: String(name).trim(),
        email: cleanEmail,
        passwordHash: hashPassword(String(password)),
        role: normalizedRole,
        location: typeof location === 'string' ? location.trim() : '',
        headline:
          normalizedRole === 'seeker' ? 'Aspiring Professional' : `Recruiter at ${String(companyName).trim()}`,
        skills: [],
        experienceYears: normalizedRole === 'seeker' ? 'Entry Level' : undefined,
        bio: '',
        companyName: normalizedRole === 'recruiter' ? String(companyName).trim() : undefined,
        companyIndustry: normalizedRole === 'recruiter' ? 'Technology & Services' : undefined,
        companySize: normalizedRole === 'recruiter' ? '50-200 employees' : undefined,
        companyWebsite: '',
        companyDescription: '',
        savedJobIds: [],
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      await writeDb(db);

      const token = signSessionToken(newUser.id, newUser.role);
      setSessionCookie(res, token);
      res.status(201).json({ user: toPublicUser(newUser), token });
    })
  );

  router.post(
    '/auth/login',
    asyncHandler(async (req, res) => {
      const { email, password } = req.body ?? {};
      const emailStr = typeof email === 'string' ? email : '';
      const passwordStr = typeof password === 'string' ? password : '';

      const validation = validateLoginForm(emailStr, passwordStr);
      if (!validation.valid) {
        const firstError = Object.values(validation.errors)[0] || 'Invalid credentials.';
        res.status(400).json({ error: firstError, errors: validation.errors });
        return;
      }

      const db = await readDb();
      const user = db.users.find((u) => u.email.toLowerCase() === emailStr.trim().toLowerCase());
      if (!user || !verifyPassword(passwordStr, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signSessionToken(user.id, user.role);
      setSessionCookie(res, token);
      res.json({ user: toPublicUser(user), token });
    })
  );

  router.post('/auth/logout', (_req, res: Response) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.post(
    '/auth/forgot-password',
    asyncHandler(async (req, res) => {
      const { email } = req.body ?? {};
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!isValidEmail(cleanEmail)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }

      const db = await readDb();
      const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user) {
        res.json({
          message: 'If an account matches that email, a reset verification code has been generated.',
        });
        return;
      }

      const resetToken = crypto.randomInt(100000, 999999).toString();
      db.passwordResets = db.passwordResets.filter(
        (entry) => entry.email !== cleanEmail && entry.expiresAt > Date.now()
      );
      db.passwordResets.push({
        email: cleanEmail,
        token: resetToken,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });
      await writeDb(db);

      res.json({
        message: 'Verification code generated. Use it below to set a new password.',
        demoResetCode: resetToken,
      });
    })
  );

  router.post(
    '/auth/reset-password',
    asyncHandler(async (req, res) => {
      const { email, resetCode, newPassword } = req.body ?? {};
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const code = typeof resetCode === 'string' ? resetCode.trim() : '';
      const nextPass = typeof newPassword === 'string' ? newPassword : '';

      if (!isValidEmail(cleanEmail) || !code || nextPass.length < 8) {
        res.status(400).json({
          error: 'Provide a valid email, the 6-digit verification code, and a password of at least 8 characters.',
        });
        return;
      }

      const db = await readDb();
      const entry = db.passwordResets.find(
        (item) => item.email === cleanEmail && item.token === code && item.expiresAt > Date.now()
      );
      if (!entry) {
        res.status(400).json({ error: 'Invalid or expired verification code.' });
        return;
      }

      const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      user.passwordHash = hashPassword(nextPass);
      db.passwordResets = db.passwordResets.filter((item) => item.email !== cleanEmail);
      await writeDb(db);

      res.json({ message: 'Password updated successfully. You can now sign in.' });
    })
  );

  // ---------------------------------------------------------------------------
  // Public Jobs, Companies & Statistics Routes
  // ---------------------------------------------------------------------------

  router.get(
    '/jobs',
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const filtered = filterJobs(db.jobs, {
        query: typeof req.query.q === 'string' ? req.query.q : undefined,
        skillsQuery: typeof req.query.skills === 'string' ? req.query.skills : undefined,
        location: typeof req.query.location === 'string' ? req.query.location : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        jobType: typeof req.query.jobType === 'string' ? req.query.jobType : undefined,
        experience: typeof req.query.experience === 'string' ? req.query.experience : undefined,
      });

      const sorted = sortJobsForListing(filtered);
      const companies = summarizeCompanies(db.jobs);
      const seekersCount = db.users.filter((u) => u.role === 'seeker').length;

      const stats: PlatformStats = {
        totalJobs: db.jobs.length,
        totalCompanies: companies.length,
        totalCandidates: Math.max(seekersCount, 1240 + seekersCount),
        totalApplications: db.applications.length,
      };

      res.json({
        jobs: sorted,
        companies,
        stats,
      });
    })
  );

  router.get(
    '/jobs/:id',
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const job = db.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job opening not found.' });
        return;
      }
      res.json({ job });
    })
  );

  // ---------------------------------------------------------------------------
  // Profile & Resume Management (Authenticated)
  // ---------------------------------------------------------------------------

  router.put(
    '/profile',
    requireAuth,
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const user = db.users.find((u) => u.id === req.auth?.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const body = req.body ?? {};
      if (typeof body.name === 'string' && body.name.trim().length >= 2) {
        user.name = body.name.trim();
      }
      if (typeof body.phone === 'string') {
        user.phone = body.phone.trim();
      }
      if (typeof body.location === 'string') {
        user.location = body.location.trim();
      }
      if (typeof body.headline === 'string') {
        user.headline = body.headline.trim();
      }
      if (typeof body.bio === 'string') {
        user.bio = body.bio.trim();
      }
      if (body.skills !== undefined) {
        user.skills = parseCommaList(body.skills);
      }
      if (typeof body.experienceYears === 'string') {
        user.experienceYears = body.experienceYears.trim();
      }

      if (user.role === 'recruiter') {
        if (typeof body.companyName === 'string' && body.companyName.trim().length >= 2) {
          user.companyName = body.companyName.trim();
        }
        if (typeof body.companyWebsite === 'string') {
          if (!isSafeHttpUrl(body.companyWebsite)) {
            res.status(400).json({ error: 'Company website must start with http:// or https://.' });
            return;
          }
          user.companyWebsite = body.companyWebsite.trim();
        }
        if (typeof body.companyIndustry === 'string') {
          user.companyIndustry = body.companyIndustry.trim();
        }
        if (typeof body.companySize === 'string') {
          user.companySize = body.companySize.trim();
        }
        if (typeof body.companyDescription === 'string') {
          user.companyDescription = body.companyDescription.trim();
        }
      }

      await writeDb(db);
      res.json({ user: toPublicUser(user) });
    })
  );

  router.post(
    '/seeker/resume',
    requireRole('seeker'),
    asyncHandler(async (req, res) => {
      const { fileName, fileBase64 } = req.body ?? {};
      if (typeof fileName !== 'string' || typeof fileBase64 !== 'string' || !fileBase64.trim()) {
        res.status(400).json({ error: 'Please select a valid resume file to upload.' });
        return;
      }

      const base64Body = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
      const buffer = Buffer.from(base64Body, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_RESUME_BYTES) {
        res.status(400).json({ error: 'Resume file must be non-empty and under 2 MB.' });
        return;
      }

      const db = await readDb();
      const user = db.users.find((u) => u.id === req.auth?.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const saved = await saveResumeFile(fileName, buffer);
      user.resumeName = saved.cleanName;
      user.resumeFileId = saved.fileId;
      await writeDb(db);

      res.json({
        user: toPublicUser(user),
        resumeName: saved.cleanName,
        resumeFileId: saved.fileId,
      });
    })
  );

  router.get(
    '/seeker/resume/download',
    requireRole('seeker'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const user = db.users.find((u) => u.id === req.auth?.userId);
      if (!user || !user.resumeFileId) {
        res.status(404).json({ error: 'No resume uploaded yet.' });
        return;
      }
      const buffer = await readResumeFile(user.resumeFileId);
      if (!buffer) {
        res.status(404).json({ error: 'Resume file not found on server.' });
        return;
      }
      const downloadName = path.basename(user.resumeName || 'resume.pdf').replace(/["\r\n]/g, '');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', contentTypeForFile(downloadName));
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.send(buffer);
    })
  );

  // ---------------------------------------------------------------------------
  // Job Seeker Actions: Save Jobs, Apply, View Applications
  // ---------------------------------------------------------------------------

  router.post(
    '/seeker/saved-jobs/:jobId',
    requireRole('seeker'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const user = db.users.find((u) => u.id === req.auth?.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const jobId = String(req.params.jobId);
      const jobExists = db.jobs.some((j) => j.id === jobId);
      if (!jobExists) {
        res.status(404).json({ error: 'Job opening not found.' });
        return;
      }

      const idx = user.savedJobIds.indexOf(jobId);
      let saved = false;
      if (idx >= 0) {
        user.savedJobIds.splice(idx, 1);
      } else {
        user.savedJobIds.push(jobId);
        saved = true;
      }
      await writeDb(db);
      res.json({ saved, savedJobIds: user.savedJobIds });
    })
  );

  router.get(
    '/seeker/applications',
    requireRole('seeker'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const myApps = db.applications
        .filter((a) => a.seekerId === req.auth?.userId)
        .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());

      const enriched: EnrichedApplication[] = myApps.map((app) => {
        const job = db.jobs.find((j) => j.id === app.jobId);
        return {
          ...app,
          jobTitle: job?.title ?? 'Position Closed',
          companyName: job?.companyName ?? 'Employer',
          jobLocation: job?.location ?? 'N/A',
          jobSalary: job?.salary ?? 'N/A',
          jobType: job?.jobType ?? 'Full-Time',
        };
      });

      res.json({ applications: enriched });
    })
  );

  router.post(
    '/jobs/:id/apply',
    requireRole('seeker'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const job = db.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job opening not found.' });
        return;
      }

      const user = db.users.find((u) => u.id === req.auth?.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const alreadyApplied = db.applications.some(
        (a) => a.jobId === job.id && a.seekerId === user.id
      );
      if (alreadyApplied) {
        res.status(409).json({ error: 'You have already applied for this position.' });
        return;
      }

      const { coverNote, resumeName, resumeBase64 } = req.body ?? {};
      let finalResumeName = user.resumeName || '';
      let finalResumeFileId = user.resumeFileId || '';

      if (typeof resumeName === 'string' && typeof resumeBase64 === 'string' && resumeBase64.trim()) {
        const base64Body = resumeBase64.includes(',') ? resumeBase64.split(',')[1] : resumeBase64;
        const buffer = Buffer.from(base64Body, 'base64');
        if (buffer.length === 0 || buffer.length > MAX_RESUME_BYTES) {
          res.status(400).json({ error: 'Uploaded resume must be non-empty and under 2 MB.' });
          return;
        }
        const saved = await saveResumeFile(resumeName, buffer);
        finalResumeName = saved.cleanName;
        finalResumeFileId = saved.fileId;
        user.resumeName = saved.cleanName;
        user.resumeFileId = saved.fileId;
      }

      if (!finalResumeFileId) {
        res.status(400).json({
          error: 'Please upload a resume file (PDF, DOCX, or TXT) to submit your application.',
        });
        return;
      }

      const application: Application = {
        id: `app-${crypto.randomUUID()}`,
        jobId: job.id,
        seekerId: user.id,
        seekerName: user.name,
        seekerEmail: user.email,
        seekerHeadline: user.headline || 'Candidate',
        seekerLocation: user.location || 'Not specified',
        coverNote: typeof coverNote === 'string' ? coverNote.trim() : '',
        resumeName: finalResumeName,
        resumeFileId: finalResumeFileId,
        status: 'Pending',
        appliedAt: new Date().toISOString(),
      };

      db.applications.push(application);
      await writeDb(db);

      res.status(201).json({ application, user: toPublicUser(user) });
    })
  );

  // ---------------------------------------------------------------------------
  // Recruiter Job Management & Applicant Tracking
  // ---------------------------------------------------------------------------

  router.get(
    '/recruiter/jobs',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const myJobs = db.jobs
        .filter((j) => j.recruiterId === req.auth?.userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const jobsWithCounts = myJobs.map((job) => ({
        ...job,
        applicantCount: db.applications.filter((a) => a.jobId === job.id).length,
      }));

      res.json({ jobs: jobsWithCounts });
    })
  );

  router.post(
    '/jobs',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const recruiter = db.users.find((u) => u.id === req.auth?.userId);
      if (!recruiter) {
        res.status(404).json({ error: 'Recruiter account not found.' });
        return;
      }

      const body = req.body ?? {};
      const companyName =
        typeof body.companyName === 'string' && body.companyName.trim()
          ? body.companyName.trim()
          : recruiter.companyName || '';

      const validation = validateJobPostingForm({
        title: typeof body.title === 'string' ? body.title : '',
        companyName,
        location: typeof body.location === 'string' ? body.location : '',
        salary: typeof body.salary === 'string' ? body.salary : '',
        skills: Array.isArray(body.skills) ? body.skills.join(',') : String(body.skills ?? ''),
        description: typeof body.description === 'string' ? body.description : '',
      });

      if (!validation.valid) {
        const firstError = Object.values(validation.errors)[0] || 'Invalid job posting fields.';
        res.status(400).json({ error: firstError, errors: validation.errors });
        return;
      }

      const jobType: JobType = ALLOWED_JOB_TYPES.includes(body.jobType) ? body.jobType : 'Full-Time';
      const category: JobCategory = ALLOWED_CATEGORIES.includes(body.category)
        ? body.category
        : 'Engineering';
      const experience: ExperienceLevel = ALLOWED_EXPERIENCE.includes(body.experience)
        ? body.experience
        : '1-3 Years';

      const newJob: Job = {
        id: `job-${crypto.randomUUID()}`,
        recruiterId: recruiter.id,
        title: String(body.title).trim(),
        companyName,
        companyLogoKey: toLogoKey(companyName),
        companyIndustry:
          typeof body.companyIndustry === 'string' && body.companyIndustry.trim()
            ? body.companyIndustry.trim()
            : recruiter.companyIndustry || 'Technology',
        companySize:
          typeof body.companySize === 'string' && body.companySize.trim()
            ? body.companySize.trim()
            : recruiter.companySize || '50-200 employees',
        companyWebsite:
          typeof body.companyWebsite === 'string' && isSafeHttpUrl(body.companyWebsite)
            ? body.companyWebsite.trim()
            : recruiter.companyWebsite || '',
        companyDescription:
          typeof body.companyDescription === 'string' && body.companyDescription.trim()
            ? body.companyDescription.trim()
            : recruiter.companyDescription || `${companyName} is hiring on CareerConnect.`,
        location: String(body.location).trim(),
        salary: String(body.salary).trim(),
        jobType,
        category,
        experience,
        skills: parseCommaList(body.skills),
        description: String(body.description).trim(),
        responsibilities: parseLines(body.responsibilities),
        qualifications: parseLines(body.qualifications),
        featured: Boolean(body.featured),
        createdAt: new Date().toISOString(),
      };

      db.jobs.unshift(newJob);
      await writeDb(db);
      res.status(201).json({ job: newJob });
    })
  );

  router.put(
    '/jobs/:id',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const job = db.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job opening not found.' });
        return;
      }
      if (job.recruiterId !== req.auth?.userId) {
        res.status(403).json({ error: 'You can only edit jobs posted by your account.' });
        return;
      }

      const body = req.body ?? {};
      const validation = validateJobPostingForm({
        title: typeof body.title === 'string' ? body.title : job.title,
        companyName: typeof body.companyName === 'string' ? body.companyName : job.companyName,
        location: typeof body.location === 'string' ? body.location : job.location,
        salary: typeof body.salary === 'string' ? body.salary : job.salary,
        skills:
          body.skills !== undefined
            ? Array.isArray(body.skills)
              ? body.skills.join(',')
              : String(body.skills)
            : job.skills.join(','),
        description: typeof body.description === 'string' ? body.description : job.description,
      });

      if (!validation.valid) {
        const firstError = Object.values(validation.errors)[0] || 'Invalid job fields.';
        res.status(400).json({ error: firstError, errors: validation.errors });
        return;
      }

      if (typeof body.title === 'string') job.title = body.title.trim();
      if (typeof body.companyName === 'string') {
        job.companyName = body.companyName.trim();
        job.companyLogoKey = toLogoKey(job.companyName);
      }
      if (typeof body.location === 'string') job.location = body.location.trim();
      if (typeof body.salary === 'string') job.salary = body.salary.trim();
      if (ALLOWED_JOB_TYPES.includes(body.jobType)) job.jobType = body.jobType;
      if (ALLOWED_CATEGORIES.includes(body.category)) job.category = body.category;
      if (ALLOWED_EXPERIENCE.includes(body.experience)) job.experience = body.experience;
      if (body.skills !== undefined) job.skills = parseCommaList(body.skills);
      if (typeof body.description === 'string') job.description = body.description.trim();
      if (body.responsibilities !== undefined) job.responsibilities = parseLines(body.responsibilities);
      if (body.qualifications !== undefined) job.qualifications = parseLines(body.qualifications);
      if (typeof body.featured === 'boolean') job.featured = body.featured;

      await writeDb(db);
      res.json({ job });
    })
  );

  router.delete(
    '/jobs/:id',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const job = db.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job opening not found.' });
        return;
      }
      if (job.recruiterId !== req.auth?.userId) {
        res.status(403).json({ error: 'You can only delete jobs posted by your account.' });
        return;
      }

      db.jobs = db.jobs.filter((j) => j.id !== job.id);
      db.applications = db.applications.filter((a) => a.jobId !== job.id);
      await writeDb(db);

      res.json({ ok: true });
    })
  );

  router.get(
    '/recruiter/applicants',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const myJobIds = new Set(
        db.jobs.filter((j) => j.recruiterId === req.auth?.userId).map((j) => j.id)
      );
      const jobFilter = typeof req.query.jobId === 'string' ? req.query.jobId : '';

      const applicants: EnrichedApplication[] = db.applications
        .filter((a) => myJobIds.has(a.jobId) && (!jobFilter || a.jobId === jobFilter))
        .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
        .map((app) => {
          const job = db.jobs.find((j) => j.id === app.jobId);
          return {
            ...app,
            jobTitle: job?.title ?? 'Job',
            companyName: job?.companyName ?? '',
            jobLocation: job?.location ?? '',
            jobSalary: job?.salary ?? '',
            jobType: job?.jobType ?? 'Full-Time',
          };
        });

      res.json({ applicants });
    })
  );

  router.patch(
    '/applications/:id/status',
    requireRole('recruiter'),
    asyncHandler(async (req, res) => {
      const { status } = req.body ?? {};
      if (!ALLOWED_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Status must be Pending, Shortlisted, or Rejected.' });
        return;
      }

      const db = await readDb();
      const application = db.applications.find((a) => a.id === req.params.id);
      if (!application) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const job = db.jobs.find((j) => j.id === application.jobId);
      if (!job || job.recruiterId !== req.auth?.userId) {
        res.status(403).json({ error: 'You can only update applications for your own job postings.' });
        return;
      }

      application.status = status;
      await writeDb(db);
      res.json({ application });
    })
  );

  router.get(
    '/applications/:id/resume',
    requireAuth,
    asyncHandler(async (req, res) => {
      const db = await readDb();
      const application = db.applications.find((a) => a.id === req.params.id);
      if (!application) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const job = db.jobs.find((j) => j.id === application.jobId);
      const isOwnerSeeker = application.seekerId === req.auth?.userId;
      const isOwnerRecruiter = job?.recruiterId === req.auth?.userId;
      if (!isOwnerSeeker && !isOwnerRecruiter) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const buffer = await readResumeFile(application.resumeFileId);
      if (!buffer) {
        res.status(404).json({ error: 'Resume file is not available.' });
        return;
      }

      const downloadName = path
        .basename(application.resumeName || 'candidate_resume.pdf')
        .replace(/["\r\n]/g, '');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', contentTypeForFile(downloadName));
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.send(buffer);
    })
  );

  return router;
}
