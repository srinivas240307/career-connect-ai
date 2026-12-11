import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';
import type { Application, Job, PublicUser } from '../src/types/index.js';
import { hashPassword } from './auth.js';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface PasswordResetEntry {
  email: string;
  token: string;
  expiresAt: number;
}

export interface DatabaseSchema {
  users: StoredUser[];
  jobs: Job[];
  applications: Application[];
  passwordResets: PasswordResetEntry[];
}

// On Vercel, process.cwd() is read-only; fall back to os.tmpdir() when VERCEL=1
const BASE_DATA_DIR = process.env.VERCEL
  ? path.resolve(os.tmpdir(), 'careerconnect-data')
  : path.resolve(process.cwd(), 'data');

const DB_FILE = path.resolve(BASE_DATA_DIR, 'careerconnect.json');
export const RESUMES_DIR = path.resolve(BASE_DATA_DIR, 'resumes');

const globalForMongo = globalThis as unknown as {
  __careerConnectMongoPromise?: Promise<MongoClient>;
  __careerConnectSeedPromise?: Promise<void>;
  __careerConnectSeeded?: boolean;
};

function ensureStorageDirectories(): void {
  if (!fs.existsSync(BASE_DATA_DIR)) {
    fs.mkdirSync(BASE_DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(RESUMES_DIR)) {
    fs.mkdirSync(RESUMES_DIR, { recursive: true });
  }
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _omit, ...publicUser } = user;
  return publicUser;
}

/**
 * Safely resolves a resume file path inside RESUMES_DIR, preventing directory traversal.
 */
export function resolveSafeResumePath(fileId: string): string | null {
  const safeBase = path.basename(fileId).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeBase || safeBase !== fileId) {
    return null;
  }
  const resolved = path.resolve(RESUMES_DIR, safeBase);
  if (!resolved.startsWith(RESUMES_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function buildDemoResumeContent(): string {
  return [
    'ALEX CHEN — PRODUCT & FRONTEND ENGINEER',
    'Location: San Francisco, CA | Email: alex.chen@careerconnect.demo',
    '',
    'SUMMARY',
    'Full-stack product engineer with 4+ years building accessible web platforms with React, TypeScript, and Node.js.',
    '',
    'EXPERIENCE',
    'Frontend Engineer, Harborline Systems (2023 - Present)',
    '- Architected real-time analytics dashboards reducing query latency by 38%.',
    '- Led component accessibility overhaul achieving WCAG AA compliance across 40+ screens.',
    '',
    'SKILLS',
    'React, TypeScript, Tailwind CSS, Node.js, Express, PostgreSQL, Figma',
  ].join('\n');
}

function buildSeedDatabase(): { schema: DatabaseSchema; demoResumeFileId: string; demoResumeBuffer: Buffer } {
  const demoResumeFileId = 'seed_alex_chen_resume.txt';
  const demoResumeBuffer = Buffer.from(buildDemoResumeContent(), 'utf8');
  const demoPassHash = hashPassword('DemoPass123!');

  const users: StoredUser[] = [
    {
      id: 'seeker-demo-1',
      name: 'Alex Chen',
      email: 'alex.chen@careerconnect.demo',
      passwordHash: demoPassHash,
      role: 'seeker',
      avatarUrl: '/src/assets/images/avatar_seeker_demo_1796997219322.jpg',
      phone: '+1 (415) 555-0192',
      location: 'San Francisco, CA',
      headline: 'Senior Frontend & Product Engineer',
      skills: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS', 'System Design'],
      experienceYears: '3-5 Years',
      bio: 'Product-focused frontend engineer passionate about clean developer interfaces, accessible workflows, and fast web performance.',
      resumeName: 'Alex_Chen_Resume.txt',
      resumeFileId: demoResumeFileId,
      savedJobIds: ['job-2', 'job-4'],
      createdAt: '2026-11-15T09:00:00.000Z',
    },
    {
      id: 'recruiter-demo-1',
      name: 'Sarah Miller',
      email: 'sarah.miller@careerconnect.demo',
      passwordHash: demoPassHash,
      role: 'recruiter',
      avatarUrl: '/src/assets/images/avatar_recruiter_demo_1796997219809.jpg',
      phone: '+1 (415) 555-0148',
      location: 'San Francisco, CA',
      skills: ['Technical Recruiting', 'Engineering Hiring', 'Talent Strategy'],
      bio: 'Director of Talent Acquisition partnering with engineering and design teams to hire high-impact builders.',
      companyName: 'Northstar Cloud',
      companyWebsite: 'https://northstarcloud.example.com',
      companyIndustry: 'Cloud Infrastructure',
      companySize: '250-500 employees',
      companyDescription:
        'Northstar Cloud builds distributed observability and deployment tooling trusted by modern software teams.',
      savedJobIds: [],
      createdAt: '2026-11-10T09:00:00.000Z',
    },
    {
      id: 'recruiter-demo-2',
      name: 'David Patel',
      email: 'david.patel@brightleaf.demo',
      passwordHash: demoPassHash,
      role: 'recruiter',
      location: 'Boston, MA',
      skills: ['Healthcare Recruiting', 'Product Hiring'],
      companyName: 'Brightleaf Health',
      companyWebsite: 'https://brightleaf.example.com',
      companyIndustry: 'Digital Health',
      companySize: '100-250 employees',
      companyDescription:
        'Brightleaf Health connects patients and clinics with streamlined preventive care workflows.',
      savedJobIds: [],
      createdAt: '2026-11-12T09:00:00.000Z',
    },
  ];

  const jobs: Job[] = [
    {
      id: 'job-1',
      recruiterId: 'recruiter-demo-1',
      title: 'Senior Frontend Engineer',
      companyName: 'Northstar Cloud',
      companyLogoKey: 'northstar',
      companyIndustry: 'Cloud Infrastructure',
      companySize: '250-500 employees',
      companyWebsite: 'https://northstarcloud.example.com',
      companyDescription:
        'Northstar Cloud builds distributed observability and deployment tooling trusted by modern software teams.',
      location: 'San Francisco, CA (Hybrid)',
      salary: '$148,000 - $178,000',
      jobType: 'Full-Time',
      category: 'Engineering',
      experience: '3-5 Years',
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'GraphQL', 'Testing'],
      description:
        'Join our core web platform team to architect responsive telemetry explorers, deployment pipelines, and collaborative developer workspaces used by thousands of engineers daily.',
      responsibilities: [
        'Lead frontend architecture for Northstar Cloud deployment and observability dashboards.',
        'Partner with product designers and backend engineers to ship accessible, sub-100ms UI interactions.',
        'Mentor junior engineers through code reviews, design docs, and pairing sessions.',
      ],
      qualifications: [
        '3+ years of production experience building complex web applications with React and TypeScript.',
        'Strong command of semantic HTML, CSS architecture, and web accessibility standards.',
        'Experience profiling browser rendering performance and state synchronization.',
      ],
      featured: true,
      createdAt: '2026-12-09T14:00:00.000Z',
    },
    {
      id: 'job-2',
      recruiterId: 'recruiter-demo-1',
      title: 'Backend Node.js Platform Engineer',
      companyName: 'Northstar Cloud',
      companyLogoKey: 'northstar',
      companyIndustry: 'Cloud Infrastructure',
      companySize: '250-500 employees',
      companyWebsite: 'https://northstarcloud.example.com',
      companyDescription:
        'Northstar Cloud builds distributed observability and deployment tooling trusted by modern software teams.',
      location: 'Remote (US)',
      salary: '$140,000 - $168,000',
      jobType: 'Full-Time',
      category: 'Engineering',
      experience: '3-5 Years',
      skills: ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'Docker'],
      description:
        'Design resilient API gateways, job ingestion pipelines, and multi-tenant authentication services powering Northstar Cloud workspaces.',
      responsibilities: [
        'Build and scale high-throughput Express and TypeScript REST APIs.',
        'Optimize database schemas, indexing strategies, and caching layers.',
        'Improve observability, automated integration testing, and zero-downtime releases.',
      ],
      qualifications: [
        '3+ years building backend services in Node.js or Go.',
        'Deep understanding of relational and document databases, caching, and API security.',
        'Experience operating containerized services in production.',
      ],
      featured: true,
      createdAt: '2026-12-10T10:30:00.000Z',
    },
    {
      id: 'job-3',
      recruiterId: 'recruiter-demo-2',
      title: 'Lead Product Designer',
      companyName: 'Brightleaf Health',
      companyLogoKey: 'brightleaf',
      companyIndustry: 'Digital Health',
      companySize: '100-250 employees',
      companyWebsite: 'https://brightleaf.example.com',
      companyDescription:
        'Brightleaf Health connects patients and clinics with streamlined preventive care workflows.',
      location: 'Boston, MA (Hybrid)',
      salary: '$132,000 - $156,000',
      jobType: 'Full-Time',
      category: 'Product & Design',
      experience: '5+ Years',
      skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
      description:
        'Shape intuitive clinical scheduling and patient intake experiences across web and mobile, working closely with clinicians and engineers.',
      responsibilities: [
        'Own end-to-end UX design from discovery interviews to high-fidelity design system specs.',
        'Conduct usability testing sessions with patients and care coordinators.',
        'Maintain Brightleaf accessible component library in Figma.',
      ],
      qualifications: [
        '5+ years designing B2B or healthcare SaaS products.',
        'Portfolio demonstrating clear problem-solving, typography, and accessible workflows.',
      ],
      featured: true,
      createdAt: '2026-12-08T11:00:00.000Z',
    },
    {
      id: 'job-4',
      recruiterId: 'recruiter-demo-2',
      title: 'Applied Machine Learning Engineer',
      companyName: 'Verve Analytics',
      companyLogoKey: 'verve',
      companyIndustry: 'Enterprise AI',
      companySize: '50-150 employees',
      companyWebsite: 'https://verveanalytics.example.com',
      companyDescription:
        'Verve Analytics transforms supply-chain and forecasting data into clear operational decisions.',
      location: 'New York, NY',
      salary: '$155,000 - $185,000',
      jobType: 'Full-Time',
      category: 'Data & AI',
      experience: '3-5 Years',
      skills: ['Python', 'PyTorch', 'SQL', 'MLOps', 'Forecasting'],
      description:
        'Develop demand-forecasting models and evaluation pipelines that help logistics leaders reduce inventory waste across global warehouses.',
      responsibilities: [
        'Train, evaluate, and deploy time-series forecasting models into production.',
        'Build automated data validation and drift monitoring pipelines.',
        'Collaborate with product teams to surface confidence intervals clearly in the UI.',
      ],
      qualifications: [
        'MS or BS in Computer Science, Statistics, or related quantitative field.',
        'Strong Python, SQL, and production ML deployment experience.',
      ],
      featured: true,
      createdAt: '2026-12-07T09:15:00.000Z',
    },
    {
      id: 'job-5',
      recruiterId: 'recruiter-demo-1',
      title: 'Software Engineering Intern (Summer)',
      companyName: 'Northstar Cloud',
      companyLogoKey: 'northstar',
      companyIndustry: 'Cloud Infrastructure',
      companySize: '250-500 employees',
      companyWebsite: 'https://northstarcloud.example.com',
      companyDescription:
        'Northstar Cloud builds distributed observability and deployment tooling trusted by modern software teams.',
      location: 'San Francisco, CA',
      salary: '$42 / hour',
      jobType: 'Internship',
      category: 'Engineering',
      experience: 'Entry Level',
      skills: ['JavaScript', 'React', 'Node.js', 'Git'],
      description:
        '12-week paid engineering internship working side-by-side with senior mentors on real customer-facing features in our core platform.',
      responsibilities: [
        'Ship a scoped full-stack feature from technical proposal to production release.',
        'Write unit and integration tests and participate in weekly engineering demos.',
      ],
      qualifications: [
        'Currently pursuing a BS/MS in Computer Science or equivalent hands-on coding portfolio.',
        'Familiarity with JavaScript/TypeScript and web fundamentals.',
      ],
      featured: false,
      createdAt: '2026-12-10T16:00:00.000Z',
    },
    {
      id: 'job-6',
      recruiterId: 'recruiter-demo-2',
      title: 'Growth Marketing Specialist',
      companyName: 'Meridian Commerce',
      companyLogoKey: 'meridian',
      companyIndustry: 'FinTech & Commerce',
      companySize: '500+ employees',
      companyWebsite: 'https://meridian.example.com',
      companyDescription:
        'Meridian Commerce provides cross-border checkout and treasury infrastructure for growing brands.',
      location: 'Austin, TX (Remote Friendly)',
      salary: '$82,000 - $98,000',
      jobType: 'Full-Time',
      category: 'Marketing',
      experience: '1-3 Years',
      skills: ['SEO', 'Content Strategy', 'HubSpot', 'Analytics'],
      description:
        'Drive B2B acquisition programs, product launch campaigns, and lifecycle email journeys for mid-market merchants.',
      responsibilities: [
        'Plan and execute multi-channel demand generation campaigns across search and content.',
        'Analyze funnel conversion rates and partner with sales on lead quality.',
      ],
      qualifications: [
        '2+ years in B2B SaaS growth or lifecycle marketing.',
        'Strong analytical writing and attribution reporting skills.',
      ],
      featured: false,
      createdAt: '2026-12-06T12:00:00.000Z',
    },
    {
      id: 'job-7',
      recruiterId: 'recruiter-demo-2',
      title: 'Financial Analyst — FP&A',
      companyName: 'Meridian Commerce',
      companyLogoKey: 'meridian',
      companyIndustry: 'FinTech & Commerce',
      companySize: '500+ employees',
      companyWebsite: 'https://meridian.example.com',
      companyDescription:
        'Meridian Commerce provides cross-border checkout and treasury infrastructure for growing brands.',
      location: 'Chicago, IL',
      salary: '$90,000 - $112,000',
      jobType: 'Full-Time',
      category: 'Finance',
      experience: '1-3 Years',
      skills: ['Financial Modeling', 'Excel', 'SQL', 'Forecasting'],
      description:
        'Support quarterly financial planning, SaaS unit economics modeling, and executive board reporting.',
      responsibilities: [
        'Build driver-based revenue and headcount forecasts with department leads.',
        'Automate monthly variance reporting using SQL and BI dashboards.',
      ],
      qualifications: [
        'Bachelor’s degree in Finance, Economics, or Accounting.',
        '1-3 years of FP&A, investment banking, or corporate finance experience.',
      ],
      featured: false,
      createdAt: '2026-12-05T10:00:00.000Z',
    },
    {
      id: 'job-8',
      recruiterId: 'recruiter-demo-1',
      title: 'UI/UX Design Intern',
      companyName: 'Brightleaf Health',
      companyLogoKey: 'brightleaf',
      companyIndustry: 'Digital Health',
      companySize: '100-250 employees',
      companyWebsite: 'https://brightleaf.example.com',
      companyDescription:
        'Brightleaf Health connects patients and clinics with streamlined preventive care workflows.',
      location: 'Remote',
      salary: '$30 / hour',
      jobType: 'Internship',
      category: 'Product & Design',
      experience: 'Entry Level',
      skills: ['Figma', 'Wireframing', 'Accessibility', 'Prototyping'],
      description:
        'Collaborate with our product design team to craft clean patient onboarding screens, interactive prototypes, and accessible UI patterns.',
      responsibilities: [
        'Create wireframes and interactive prototypes in Figma for user testing.',
        'Audit existing product flows for mobile usability and color contrast.',
      ],
      qualifications: [
        'Design coursework or portfolio showcasing web or mobile UI projects.',
        'Eagerness to learn component systems and user research methods.',
      ],
      featured: false,
      createdAt: '2026-12-04T15:20:00.000Z',
    },
    {
      id: 'job-9',
      recruiterId: 'recruiter-demo-2',
      title: 'Part-Time Data Operations Associate',
      companyName: 'Verve Analytics',
      companyLogoKey: 'verve',
      companyIndustry: 'Enterprise AI',
      companySize: '50-150 employees',
      companyWebsite: 'https://verveanalytics.example.com',
      companyDescription:
        'Verve Analytics transforms supply-chain and forecasting data into clear operational decisions.',
      location: 'Remote (Part-Time)',
      salary: '$38 / hour',
      jobType: 'Part-Time',
      category: 'Operations',
      experience: '1-3 Years',
      skills: ['SQL', 'Data QA', 'Spreadsheets', 'Documentation'],
      description:
        'Flexible 20-hour/week role auditing incoming enterprise catalog datasets, flagging anomalies, and improving data onboarding runbooks.',
      responsibilities: [
        'Validate daily customer data feeds and troubleshoot schema mismatches.',
        'Document standard operating procedures for data quality checks.',
      ],
      qualifications: [
        'Comfortable writing intermediate SQL queries and working with CSV/JSON datasets.',
        'Strong attention to detail and clear written communication.',
      ],
      featured: false,
      createdAt: '2026-12-03T11:45:00.000Z',
    },
    {
      id: 'job-10',
      recruiterId: 'recruiter-demo-1',
      title: 'Junior Full-Stack Developer',
      companyName: 'Cobalt Harbor Labs',
      companyLogoKey: 'cobalt',
      companyIndustry: 'Developer Tools',
      companySize: '25-50 employees',
      companyWebsite: 'https://cobaltharbor.example.com',
      companyDescription:
        'Cobalt Harbor Labs builds collaborative documentation and API testing tools for engineering teams.',
      location: 'Seattle, WA (Hybrid)',
      salary: '$98,000 - $118,000',
      jobType: 'Full-Time',
      category: 'Engineering',
      experience: 'Entry Level',
      skills: ['React', 'Express', 'MongoDB', 'TypeScript'],
      description:
        'Great opportunity for an early-career developer to build full-stack TypeScript features across our React frontend and Express API.',
      responsibilities: [
        'Implement REST endpoints, MongoDB/document queries, and responsive React views.',
        'Participate in sprint planning and ship weekly product improvements.',
      ],
      qualifications: [
        '0-2 years of experience or strong full-stack personal/academic projects.',
        'Solid grasp of HTML, CSS, JavaScript, and Express.js.',
      ],
      featured: false,
      createdAt: '2026-12-11T08:00:00.000Z',
    },
  ];

  const applications: Application[] = [
    {
      id: 'app-seed-1',
      jobId: 'job-1',
      seekerId: 'seeker-demo-1',
      seekerName: 'Alex Chen',
      seekerEmail: 'alex.chen@careerconnect.demo',
      seekerHeadline: 'Senior Frontend & Product Engineer',
      seekerLocation: 'San Francisco, CA',
      coverNote:
        'Excited to bring 4+ years of React, TypeScript, and WCAG-accessible dashboard experience to Northstar Cloud.',
      resumeName: 'Alex_Chen_Resume.txt',
      resumeFileId: demoResumeFileId,
      status: 'Shortlisted',
      appliedAt: '2026-12-10T11:20:00.000Z',
    },
    {
      id: 'app-seed-2',
      jobId: 'job-3',
      seekerId: 'seeker-demo-1',
      seekerName: 'Alex Chen',
      seekerEmail: 'alex.chen@careerconnect.demo',
      seekerHeadline: 'Senior Frontend & Product Engineer',
      seekerLocation: 'San Francisco, CA',
      coverNote:
        'I have collaborated closely with clinical product teams on design systems and accessible intake flows.',
      resumeName: 'Alex_Chen_Resume.txt',
      resumeFileId: demoResumeFileId,
      status: 'Pending',
      appliedAt: '2026-12-11T09:15:00.000Z',
    },
  ];

  return {
    schema: {
      users,
      jobs,
      applications,
      passwordResets: [],
    },
    demoResumeFileId,
    demoResumeBuffer,
  };
}

function getMongoUri(): string {
  const raw = (process.env.MONGODB_URI || '').trim().replace(/^["']|["']$/g, '');
  if (!raw || raw === 'undefined' || raw === 'null' || raw.startsWith('MY_')) {
    return '';
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(raw)) {
    return '';
  }
  return raw;
}

export function getStorageDiagnostics(): {
  storage: 'mongodb' | 'ephemeral-tmp' | 'local-json';
  mongoSchemeValid: boolean;
  isLocalMongoTarget: boolean;
} {
  const raw = (process.env.MONGODB_URI || '').trim().replace(/^["']|["']$/g, '');
  const validUri = getMongoUri();
  const isLocalMongoTarget = Boolean(
    validUri && /^mongodb:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::|\/|$)/i.test(validUri)
  );
  return {
    storage: validUri ? 'mongodb' : process.env.VERCEL ? 'ephemeral-tmp' : 'local-json',
    mongoSchemeValid: Boolean(!raw || validUri),
    isLocalMongoTarget,
  };
}

async function getMongoDb(): Promise<Db | null> {
  const uri = getMongoUri();
  if (!uri) return null;

  if (!globalForMongo.__careerConnectMongoPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 5,
    });
    globalForMongo.__careerConnectMongoPromise = client.connect().catch((err) => {
      globalForMongo.__careerConnectMongoPromise = undefined;
      throw err;
    });
  }
  const client = await globalForMongo.__careerConnectMongoPromise;
  const db = client.db();

  if (!globalForMongo.__careerConnectSeeded) {
    if (!globalForMongo.__careerConnectSeedPromise) {
      globalForMongo.__careerConnectSeedPromise = (async () => {
        const usersCount = await db.collection('users').countDocuments();
        const jobsCount = await db.collection('jobs').countDocuments();
        if (usersCount === 0 && jobsCount === 0) {
          const seeded = buildSeedDatabase();
          if (seeded.schema.users.length > 0) {
            await db.collection('users').insertMany(seeded.schema.users.map((u) => ({ ...u })));
          }
          if (seeded.schema.jobs.length > 0) {
            await db.collection('jobs').insertMany(seeded.schema.jobs.map((j) => ({ ...j })));
          }
          if (seeded.schema.applications.length > 0) {
            await db.collection('applications').insertMany(seeded.schema.applications.map((a) => ({ ...a })));
          }
          await db.collection('resumes').updateOne(
            { fileId: seeded.demoResumeFileId },
            {
              $set: {
                fileId: seeded.demoResumeFileId,
                fileName: 'Alex_Chen_Resume.txt',
                contentBase64: seeded.demoResumeBuffer.toString('base64'),
                createdAt: new Date().toISOString(),
              },
            },
            { upsert: true }
          );
        }
        globalForMongo.__careerConnectSeeded = true;
      })().catch((err) => {
        globalForMongo.__careerConnectSeedPromise = undefined;
        throw err;
      });
    }
    await globalForMongo.__careerConnectSeedPromise;
  }

  return db;
}

export async function getOrCreateMongoSessionSecret(): Promise<string | null> {
  const mongoDb = await getMongoDb();
  if (!mongoDb) return null;

  const col = mongoDb.collection<{ key: string; value: string; createdAt: string }>('system_config');
  const existing = await col.findOne({ key: 'session_secret' }, { projection: { _id: 0, value: 1 } });
  if (existing?.value && existing.value.length >= 16) {
    return existing.value;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  const updated = await col.findOneAndUpdate(
    { key: 'session_secret' },
    {
      $setOnInsert: {
        key: 'session_secret',
        value: generated,
        createdAt: new Date().toISOString(),
      },
    },
    { upsert: true, returnDocument: 'after', projection: { _id: 0, value: 1 } }
  );

  return updated?.value || generated;
}

function readLocalDb(): DatabaseSchema {
  ensureStorageDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = buildSeedDatabase();
    const demoResumePath = resolveSafeResumePath(seeded.demoResumeFileId);
    if (demoResumePath) {
      fs.writeFileSync(demoResumePath, seeded.demoResumeBuffer);
    }
    writeLocalDb(seeded.schema);
    return seeded.schema;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
    };
  } catch {
    const seeded = buildSeedDatabase();
    const demoResumePath = resolveSafeResumePath(seeded.demoResumeFileId);
    if (demoResumePath) {
      fs.writeFileSync(demoResumePath, seeded.demoResumeBuffer);
    }
    writeLocalDb(seeded.schema);
    return seeded.schema;
  }
}

function writeLocalDb(data: DatabaseSchema): void {
  ensureStorageDirectories();
  const tempPath = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}

export async function readDb(): Promise<DatabaseSchema> {
  const mongoDb = await getMongoDb();
  if (!mongoDb) {
    return readLocalDb();
  }

  const [users, jobs, applications, passwordResets] = await Promise.all([
    mongoDb.collection<StoredUser>('users').find({}, { projection: { _id: 0 } }).toArray(),
    mongoDb.collection<Job>('jobs').find({}, { projection: { _id: 0 } }).toArray(),
    mongoDb.collection<Application>('applications').find({}, { projection: { _id: 0 } }).toArray(),
    mongoDb
      .collection<PasswordResetEntry>('password_resets')
      .find({}, { projection: { _id: 0 } })
      .toArray(),
  ]);

  return { users, jobs, applications, passwordResets };
}

async function syncCollectionById<T extends { id: string }>(
  mongoDb: Db,
  collectionName: string,
  items: T[]
): Promise<void> {
  const col = mongoDb.collection<T>(collectionName);
  if (items.length > 0) {
    await col.bulkWrite(
      items.map((item) => ({
        replaceOne: {
          filter: { id: item.id } as never,
          replacement: { ...item },
          upsert: true,
        },
      }))
    );
  }
  const activeIds = items.map((item) => item.id);
  await col.deleteMany({ id: { $nin: activeIds } } as never);
}

export async function writeDb(data: DatabaseSchema): Promise<void> {
  const mongoDb = await getMongoDb();
  if (!mongoDb) {
    writeLocalDb(data);
    return;
  }

  await Promise.all([
    syncCollectionById(mongoDb, 'users', data.users),
    syncCollectionById(mongoDb, 'jobs', data.jobs),
    syncCollectionById(mongoDb, 'applications', data.applications),
    (async () => {
      const resetsCol = mongoDb.collection<PasswordResetEntry>('password_resets');
      await resetsCol.deleteMany({});
      if (data.passwordResets.length > 0) {
        await resetsCol.insertMany(data.passwordResets.map((r) => ({ ...r })));
      }
    })(),
  ]);
}

export async function saveResumeFile(
  originalName: string,
  contentBuffer: Buffer
): Promise<{ fileId: string; cleanName: string }> {
  const baseName = path.basename(originalName || 'resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = path.extname(baseName).toLowerCase();
  const allowedExt = ['.pdf', '.doc', '.docx', '.txt'].includes(ext) ? ext : '.pdf';
  const cleanName = baseName.endsWith(allowedExt) ? baseName : `${baseName}${allowedExt}`;
  const fileId = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${allowedExt}`;

  const mongoDb = await getMongoDb();
  if (mongoDb) {
    await mongoDb.collection('resumes').updateOne(
      { fileId },
      {
        $set: {
          fileId,
          fileName: cleanName,
          contentBase64: contentBuffer.toString('base64'),
          createdAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
    return { fileId, cleanName };
  }

  ensureStorageDirectories();
  const targetPath = resolveSafeResumePath(fileId);
  if (!targetPath) {
    throw new Error('Invalid resume file path.');
  }
  fs.writeFileSync(targetPath, contentBuffer);
  return { fileId, cleanName };
}

export async function readResumeFile(fileId: string): Promise<Buffer | null> {
  const safeBase = path.basename(fileId).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeBase || safeBase !== fileId) {
    return null;
  }

  const mongoDb = await getMongoDb();
  if (mongoDb) {
    const doc = await mongoDb
      .collection<{ fileId: string; contentBase64: string }>('resumes')
      .findOne({ fileId: safeBase }, { projection: { _id: 0 } });
    if (!doc?.contentBase64) return null;
    return Buffer.from(doc.contentBase64, 'base64');
  }

  const targetPath = resolveSafeResumePath(safeBase);
  if (!targetPath || !fs.existsSync(targetPath)) {
    return null;
  }
  return fs.readFileSync(targetPath);
}
