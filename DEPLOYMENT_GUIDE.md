# TalentIQ Analytics — Production Deployment Guide

Complete step-by-step guide to deploy **TalentIQ Analytics** using free-tier-compatible infrastructure: **GitHub + Neon PostgreSQL + Render + Vercel**.

---

## 1. Actual Project Architecture

> **Stack note:** This repository runs a **React 18 + Vite 6 + TypeScript + Tailwind CSS** frontend paired with a **Node.js + Express 4** backend (`server/index.js`) and a dual-driver database layer (`server/db.js`) supporting **Neon PostgreSQL** (`pg`) in production and **SQLite** (`node:sqlite`) locally. No FastAPI service or paid Python hosting is required.

```text
GitHub Repository
 ├── src/                         → Deployed to Vercel (Static SPA + vercel.json rewrites)
 │    └── src/lib/api.ts          → Calls VITE_API_BASE_URL (Render API URL)
 └── server/                      → Deployed to Render (Web Service, Node >= 20)
      ├── index.js                → Express REST API, CORS, Helmet, Rate Limiting, /api/health
      ├── db.js                   → Dual PostgreSQL (Neon) / SQLite (local) async adapter
      ├── migrations/
      │    └── 001_initial_schema.sql  → Idempotent Neon PostgreSQL schema + indexes
      ├── migrate.js              → CLI schema migration script (`npm run db:migrate`)
      ├── seed.js                 → Idempotent demo data seeder (`npm run db:seed`)
      ├── auth.js                 → scrypt hashing, HMAC JWT tokens, RBAC & read-only guard
      ├── analytics.js            → SQL KPIs, funnel, skill gaps, OLS & heuristic ML models
      ├── resumeParser.js         → In-memory resume text parsing & open-job skill matching
      └── copilot.js              → Live DB-grounded conversational analytics engine
```

### Persistent File Storage Strategy
- **Resumes:** Parsed completely in memory and stored as text (`candidates.resume_text`) in Neon PostgreSQL — no ephemeral Render disk files are created.
- **Reports (CSV / JSON):** Generated on demand in memory and streamed directly to the browser; export metadata persists in `report_history`.
- **ML Models:** Lightweight OLS linear regression and heuristic scoring run directly on query results inside Node.js — zero large serialized model artifacts and zero expensive startup retraining.
- **Optional Future Binary Storage:** If you later add raw PDF/DOCX binary uploads, configure Cloudflare R2 (10 GB free) or AWS S3 with server-side presigned URLs rather than Render's ephemeral disk.

---

## 2. Prepare & Push to GitHub

The repository already includes a production [`.gitignore`](.gitignore) excluding `node_modules/`, `dist/`, `.env*`, `data/*.db*`, `uploads/`, logs, and credential files.

Run from the project root:

```powershell
# 1. Initialize Git repository
git init

# 2. Verify only safe source/config files are staged (NO .env, NO data/*.db)
git status

# 3. Stage & commit
git add .
git commit -m "Prepare TalentIQ Analytics for Neon, Render, and Vercel deployment"

# 4. Create an empty GitHub repository named `talentiq-analytics`, then connect & push
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/talentiq-analytics.git
git push -u origin main
```

**Secret check:** Before pushing, confirm no `.env` file or real password is committed (`git status --ignored` should show `.env` and `data/*.db` as ignored).

---

## 3. Set Up Neon PostgreSQL (Database)

1. Sign up / log in at [https://neon.tech](https://neon.tech) (Free tier).
2. Click **New Project**:
   - Name: `talentiq-analytics`
   - Region: pick the region closest to your Render service (e.g., `AWS US West 2 (Oregon)`).
   - PostgreSQL version: `16` or `17`.
3. From **Connection Details**, copy the **pooled** PostgreSQL connection string (ends with `?sslmode=require`):
   ```text
   postgresql://neondb_owner:<PASSWORD>@<HOST>-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require
   ```
4. **Run Migrations & Seed Demo Data (optional locally, or automatic on Render boot):**
   ```powershell
   $env:DATABASE_URL="postgresql://neondb_owner:<PASSWORD>@<HOST>/neondb?sslmode=require"
   npm run db:migrate
   npm run db:seed
   ```
   - `db:migrate` runs `server/migrations/001_initial_schema.sql` using `CREATE TABLE IF NOT EXISTS` (safe to re-run).
   - `db:seed` inserts the synthetic 2026 demonstration dataset **only when `users` / `companies` tables are empty** — it never overwrites existing production records.

---

## 4. Deploy Backend to Render

A ready-to-use [`render.yaml`](render.yaml) Blueprint is included in the repository root.

### Option A — Render Blueprint (Fastest)
1. Log in at [https://render.com](https://render.com).
2. Click **New → Blueprint** and connect your `talentiq-analytics` GitHub repo.
3. Render reads `render.yaml` and prompts you for the `sync: false` variables:
   - `DATABASE_URL` → your Neon connection string
   - `FRONTEND_URL` → your Vercel URL (fill in after Step 5, e.g., `https://talentiq-analytics.vercel.app`)
   - `ALLOWED_ORIGINS` → same Vercel URL (comma-separated if multiple)
   - `GEMINI_API_KEY` → optional (leave blank; Copilot works without it)
4. Click **Apply**. Render auto-generates strong `JWT_SECRET_KEY` and `SECRET_KEY` values.

### Option B — Manual Web Service Setup
- **Root Directory:** *(leave blank — repo root)*
- **Runtime:** `Node`
- **Build Command:** `npm install --omit=dev`
- **Start Command:** `node server/index.js`
- **Health Check Path:** `/api/health`
- **Plan:** `Free`
- **Server Binding:** Automatically binds to `0.0.0.0:$PORT` (via `process.env.PORT`).

### Verify Backend Health
Open `https://<your-render-service>.onrender.com/api/health`. Expected response:
```json
{
  "status": "ok",
  "service": "TalentIQ Analytics API",
  "environment": "production",
  "database": {
    "driver": "postgres",
    "latencyMs": 24,
    "status": "connected"
  },
  "readOnlyDemo": true
}
```

---

## 5. Deploy Frontend to Vercel

[`vercel.json`](vercel.json) is already configured for Vite builds, SPA client-side route rewrites (`/login`, `/app/*` work on hard refresh), long-lived `/assets/*` caching, and security headers.

1. Log in at [https://vercel.com](https://vercel.com).
2. Click **Add New → Project** and import your `talentiq-analytics` GitHub repository.
3. Confirm settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** *(leave blank — repo root)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variable**:
   - Name: `VITE_API_BASE_URL`
   - Value: `https://<your-render-service>.onrender.com` *(NO trailing slash)*
5. Click **Deploy**.
6. **Important:** After Vercel assigns your live URL (e.g., `https://talentiq-analytics.vercel.app`), return to **Render → Environment** and set:
   - `FRONTEND_URL=https://talentiq-analytics.vercel.app`
   - `ALLOWED_ORIGINS=https://talentiq-analytics.vercel.app`
   Trigger a Render redeploy (or it restarts automatically on env save) so CORS allows your Vercel origin.

---

## 6. Environment Variables Reference

See [`.env.example`](.env.example) for the complete annotated template.

| Variable | Where | Required | Description |
|---|---|---|---|
| `DATABASE_URL` | Render | Yes (Prod) | Neon PostgreSQL URL (`sslmode=require`). Blank locally → uses SQLite. |
| `JWT_SECRET_KEY` | Render | Yes (Prod) | Strong random HMAC signing secret for auth tokens. |
| `SECRET_KEY` | Render | Fallback | Secondary secret alias if `JWT_SECRET_KEY` is omitted. |
| `FRONTEND_URL` | Render | Yes (Prod) | Primary Vercel frontend URL for CORS allowlist. |
| `ALLOWED_ORIGINS` | Render | Yes (Prod) | Comma-separated allowed CORS origins (no trailing slash). |
| `AUTO_SEED_DEMO` | Render | Optional | Default `true`. Seeds synthetic data only if tables are empty. |
| `READ_ONLY_DEMO` | Render | Recommended | Set `true` on public demos to block `DELETE`, batch import, user creation, settings & dataset reset. |
| `DEMO_ADMIN_PASSWORD` | Render | Optional | Overrides default seeded Admin password on first seed. |
| `DEMO_RECRUITER_PASSWORD` | Render | Optional | Overrides default seeded Recruiter password on first seed. |
| `DEMO_ANALYST_PASSWORD` | Render | Optional | Overrides default seeded Analyst password on first seed. |
| `PG_POOL_MAX` | Render | Optional | Max PostgreSQL pool size (default `8`). |
| `GEMINI_API_KEY` | Render | Optional | Reserved for optional external LLM extension; not required. |
| `VITE_API_BASE_URL` | Vercel | Yes (Prod) | Deployed Render backend base URL (`https://...onrender.com`). Leave empty locally. |

---

## 7. Production Security & Demo Accounts

- **HTTPS:** Provided automatically by Vercel and Render.
- **CORS:** Strictly restricted in production (`NODE_ENV=production`) to origins listed in `FRONTEND_URL` / `ALLOWED_ORIGINS`.
- **Headers & Rate Limiting:** `helmet` security headers enabled; `/api/auth/login` and `/api/auth/register` are rate-limited (60 requests / 15 min per IP).
- **RBAC:**
  - `POST/PUT/DELETE /api/companies`, `POST/PUT/DELETE /api/jobs`, `DELETE /api/candidates`, `POST /api/imports/commit` require `Admin` or `Recruiter`.
  - `POST /api/admin/users`, `PUT /api/admin/settings`, `POST /api/admin/reset-demo-data` require `Admin`.
- **Public Demo Protection:** Setting `READ_ONLY_DEMO=true` on Render blocks destructive operations (`DELETE`, batch CSV import, user creation, settings changes, demo reset) while keeping dashboards, analytics, Resume Intelligence, Copilot, reports export, and read browsing fully interactive.
- **Seeded Demonstration Accounts** (synthetic data only — override passwords via env vars before sharing publicly):
  - `admin@talentiq.io` / `TalentIQ@2026` (Admin)
  - `recruiter@talentiq.io` / `Recruit@2026` (Recruiter)
  - `analyst@talentiq.io` / `Analyst@2026` (Analyst)

---

## 8. Post-Deployment Verification Checklist

- [ ] `GET https://<render>/api/health` returns `status: "ok"` and `database.driver: "postgres"`
- [ ] Landing page loads cleanly on Vercel with live preview charts from Render
- [ ] Hard-refreshing `/login`, `/app/dashboard`, `/app/resumes`, and `/app/copilot` does **not** return 404
- [ ] Sign in succeeds with seeded account and persists on refresh
- [ ] Executive Dashboard KPIs, filters, charts, and Dark/Light toggle work
- [ ] Candidates, Companies, Jobs, and Pipeline Kanban load from Neon PostgreSQL
- [ ] Skill Gap Matrix, Workforce Analytics, and Predictive Models render accurately
- [ ] Resume Intelligence extracts skills and matches open requisitions
- [ ] TalentIQ Copilot returns SQL-grounded answers noting `Neon PostgreSQL`
- [ ] Reports Centre downloads CSV and JSON files successfully
- [ ] Zero CORS or mixed-content errors in browser DevTools Console

---

## 9. Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| CORS error in browser Console | `FRONTEND_URL` / `ALLOWED_ORIGINS` missing or has trailing slash | Set exact Vercel URL (e.g., `https://app.vercel.app`) in Render env vars without `/` at the end. |
| 404 on refreshing `/app/dashboard` | SPA rewrite missing | Confirm `vercel.json` is at the repository root and committed to GitHub. |
| First request takes ~30–50s | Render Free Tier cold start | Normal behavior after 15 min of inactivity; refresh once warmed up. |
| `503 degraded` on `/api/health` | Invalid `DATABASE_URL` or missing SSL param | Verify Neon connection string ends with `?sslmode=require` and DB is awake. |
| `403 Destructive changes are disabled` | `READ_ONLY_DEMO=true` active | Expected protection on public demos; set `READ_ONLY_DEMO=false` only for private deployments. |

---

## 10. Free-Tier Limitations

- **Render Free Web Service:** Spins down after ~15 minutes of inactivity (~30–50s wake latency on first request); 750 free instance hours/month; ephemeral local filesystem (mitigated because all persistent data lives in Neon PostgreSQL).
- **Neon Free PostgreSQL:** 0.5 GB storage and compute autosuspend after idle periods (wakes automatically on connection); pool size kept low (`PG_POOL_MAX=8`).
- **Vercel Hobby:** Free HTTPS, global CDN, and automatic previews for personal/academic projects (commercial usage requires Pro).
