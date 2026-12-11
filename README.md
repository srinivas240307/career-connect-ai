# CareerConnect — Job Portal Platform

A full-stack job portal built with **React**, **TypeScript**, **Tailwind CSS**, **Express.js**, and **MongoDB** (with automatic local file fallback for offline development).

## Project Structure

```text
├── api/
│   └── [...route].ts         # Vercel catch-all Serverless Function for /api/*
├── server/
│   ├── app.ts                # Shared Express app setup
│   ├── auth.ts               # scrypt password hashing, HMAC session tokens, role guards
│   ├── db.ts                 # MongoDB Atlas persistence + local/serverless fallback
│   └── routes.ts             # REST API routes (auth, jobs, applications, resumes)
├── src/
│   ├── components/           # Navbar, Footer, JobCard, ApplyModal, CompanyLogo, StatusLabel
│   ├── context/              # AuthContext
│   ├── pages/                # HomePage, JobsPage, JobDetailsPage, Dashboards, AuthPages
│   ├── services/             # Typed API client
│   ├── types/                # Shared TypeScript interfaces
│   └── utils/                # Job filters, validation, and unit tests
├── server.ts                 # Node/Express entry point for local & container hosting
├── vercel.json               # Vercel build, dist output, and /api + SPA rewrite rules
└── .github/workflows/ci.yml  # GitHub Actions CI (lint, unit tests, production build)
```

## Local Development

```bash
npm install
npm run dev
```

Run checks:

```bash
npm run lint
npm test
npm run build
```

## Deploying to GitHub & Vercel

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial CareerConnect release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. **Import into Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Vercel automatically uses `vercel.json` (`npm run build` -> `dist/` + `/api/*` serverless function).
3. **Configure Environment Variables in Vercel** *(recommended for production persistence)*:
   - `MONGODB_URI`: Your MongoDB Atlas connection string (e.g. `mongodb+srv://...`). In MongoDB Atlas **Network Access**, allow `0.0.0.0/0` so Vercel serverless functions can connect. Without `MONGODB_URI`, Vercel uses temporary `/tmp` storage that resets between cold starts.
   - `SESSION_SECRET`: A random 32+ character string so user sessions remain valid across serverless invocations.
4. Click **Deploy**.
