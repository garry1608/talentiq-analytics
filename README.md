<p align="center">
  <img src="docs/assets/banner.svg" alt="TalentIQ Analytics — Intelligent Recruitment and Workforce Analytics System" width="100%" />
</p>

<h1 align="center">TalentIQ Analytics</h1>

<p align="center">
  <strong>Intelligent Recruitment &amp; Workforce Analytics System</strong><br />
  <em>Hire intelligently. Grow confidently.</em>
</p>

<p align="center">
  <a href="https://talentiq-analytics.vercel.app/" target="_blank">
    <img src="https://img.shields.io/badge/View%20Live%20Demo-24543A?style=for-the-badge&logo=vercel&logoColor=F6F5F0" alt="View Live Demo" />
  </a>
  <a href="https://talentiq-analytics-api.onrender.com/api/health" target="_blank">
    <img src="https://img.shields.io/badge/API%20Health-252628?style=for-the-badge&logo=render&logoColor=83BD99" alt="API Health" />
  </a>
  <a href="https://github.com/garry1608/talentiq-analytics" target="_blank">
    <img src="https://img.shields.io/badge/Source%20Code-1C1D1F?style=for-the-badge&logo=github&logoColor=F6F5F0" alt="GitHub Repository" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-252628?style=flat-square&logo=react&logoColor=83BD99" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-252628?style=flat-square&logo=typescript&logoColor=83BD99" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Vite-6.0-252628?style=flat-square&logo=vite&logoColor=83BD99" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-3.4-252628?style=flat-square&logo=tailwindcss&logoColor=83BD99" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-252628?style=flat-square&logo=nodedotjs&logoColor=83BD99" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4.21-252628?style=flat-square&logo=express&logoColor=F6F5F0" alt="Express 4" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon%20(AWS%20SG)-252628?style=flat-square&logo=postgresql&logoColor=83BD99" alt="Neon PostgreSQL" />
  <img src="https://img.shields.io/badge/Deployed-Vercel%20%2B%20Render-24543A?style=flat-square" alt="Vercel and Render" />
</p>

---

## Live Deployment

| Resource | URL | Notes |
|---|---|---|
| **Live Application (Frontend)** | [https://talentiq-analytics.vercel.app/](https://talentiq-analytics.vercel.app/) | React 18 SPA hosted on Vercel with SPA rewrites and security headers |
| **Backend API (Production)** | [https://talentiq-analytics-api.onrender.com](https://talentiq-analytics-api.onrender.com) | Node.js / Express REST API hosted on Render (`singapore` region) |
| **API Health Endpoint** | [https://talentiq-analytics-api.onrender.com/api/health](https://talentiq-analytics-api.onrender.com/api/health) | Returns live service status, active DB driver, and query latency |
| **Public Preview Endpoint** | [https://talentiq-analytics-api.onrender.com/api/public/preview](https://talentiq-analytics-api.onrender.com/api/public/preview) | Unauthenticated aggregate preview KPIs and charts for the landing page |
| **GitHub Repository** | [https://github.com/garry1608/talentiq-analytics](https://github.com/garry1608/talentiq-analytics) | Full-stack source code, SQL migration, and Render/Vercel blueprints |

> **Cold-start note:** The backend runs on Render's free tier, which spins down after ~15 minutes of inactivity. The very first request after an idle period may take 30–50 seconds to wake the service and Neon PostgreSQL compute.
>
> **API documentation:** OpenAPI/Swagger UI is not publicly mounted on the backend; the complete verified endpoint reference is documented in [API Documentation](#api-documentation) below.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Key Features](#key-features)
- [Module-Wise Functionality](#module-wise-functionality)
- [Data Analytics Capabilities](#data-analytics-capabilities)
- [Machine Learning & Scoring Methodology](#machine-learning--scoring-methodology)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Architecture & ER Diagram](#database-architecture--er-diagram)
- [Recruitment Workflow](#recruitment-workflow)
- [Application Screenshots](#application-screenshots)
- [Project Directory Structure](#project-directory-structure)
- [Local Installation](#local-installation)
- [Environment Variable Configuration](#environment-variable-configuration)
- [API Documentation](#api-documentation)
- [Cloud Deployment Architecture](#cloud-deployment-architecture)
- [Testing & Validation](#testing--validation)
- [Security & Data Privacy](#security--data-privacy)
- [Project Limitations](#project-limitations)
- [Future Enhancements](#future-enhancements)
- [Academic Information](#academic-information)
- [Developer Information](#developer-information)

---

## Project Overview

**TalentIQ Analytics** is a full-stack recruitment intelligence and workforce analytics platform built as a **B.Tech Computer Science and Engineering (Data Analytics) Minor Project**, demonstrating the end-to-end application of competencies from the **IBM Data Analyst Professional Certificate**.

The platform unifies operational hiring workflows (candidates, partner companies, job requisitions, and pipeline stage tracking) with descriptive, diagnostic, and predictive analytics — including skill-gap heatmaps, compensation benchmarks, transparent regression forecasting, in-memory resume parsing with job matching, and a live SQL-grounded conversational analytics interface (**TalentIQ Copilot**).

Designed with an **Ellipsus-inspired editorial interface** pairing warm ivory (`#F6F5F0`), deep charcoal (`#252628`), serif display typography (`Cormorant Garamond`), crisp sans-serif UI (`Inter`), tabular numerals, hairline `1px` borders, and restrained sage-green accents (`#83BD99` / `#24543A`), the application prioritizes clarity, calm reading density, and analytical credibility in both light and dark modes.

---

## Problem Statement

Modern recruitment teams often operate across fragmented spreadsheets, disconnected applicant tracking tables, and static monthly slide decks. This fragmentation creates four recurring bottlenecks:

1. **Limited pipeline visibility:** Hiring leads cannot filter conversion velocity, time-to-hire, or offer acceptance across departments, partner firms, and stages in real time.
2. **Unquantified skill shortages:** Requisition demands and available candidate competencies are rarely compared quantitatively across departments.
3. **Manual resume screening:** Matching unstructured resume text against multiple open roles is time-consuming and inconsistent.
4. **Delayed, intuition-driven forecasting:** Recruiting volume projections and offer-acceptance risk are seldom grounded in live cohort metrics with transparent assumptions.

---

## Project Objectives

- Build a **centralized, relational recruitment database** backed by **Neon PostgreSQL** in production and **SQLite** locally via a single async database adapter.
- Deliver **live, filterable executive and departmental analytics** (KPIs, funnel conversion, sourcing channel effectiveness, compensation distributions, and cycle velocity).
- Quantify **skill demand versus candidate supply** across departments using coverage ratios and severity tiers (`Critical`, `Tight`, `Healthy`).
- Implement **transparent, auditable statistical models** (OLS regression, linear time-to-hire estimation, and weighted offer-acceptance scoring) with explicit synthetic-data disclaimers.
- Provide **in-memory resume intelligence** that extracts structured fields and ranks open requisitions by fit score without ephemeral server-disk storage.
- Offer **SQL-grounded conversational analytics** (**TalentIQ Copilot**) that queries the active database directly rather than hallucinating metrics.
- Enforce **production security controls** (scrypt password hashing, HMAC-SHA256 JWT sessions, RBAC, CORS allowlisting, Helmet headers, rate limiting, and read-only demo protection).
- Deploy cleanly using **free-tier cloud infrastructure** (GitHub + Neon PostgreSQL AWS Singapore + Render Singapore + Vercel).

---

## Key Features

- **14 authenticated workspaces** plus a live-data public landing page and editorial authentication screen.
- **Dual-driver database layer** (`server/db.js`): seamlessly switches between **Neon PostgreSQL** (`pg`) when `DATABASE_URL` is configured and zero-config **SQLite** (`node:sqlite`) locally.
- **Idempotent migrations & seeding:** `CREATE TABLE IF NOT EXISTS` DDL and safe-append demo seeding (`npm run db:migrate`, `npm run db:seed`) that never overwrite existing records.
- **Global search, notifications, and audit trail:** instant search across candidates, jobs, and companies; unread notification tracking; immutable action logging.
- **CSV batch import & live report exports:** validated client-side CSV preview with duplicate skipping on commit, plus server-generated **CSV** and **JSON** report downloads streamed directly in memory.
- **Role-Based Access Control (RBAC):** `Admin`, `Recruiter`, and `Analyst` roles with server-side route enforcement and an optional `READ_ONLY_DEMO=true` guard for safe public demos.
- **Editorial Light & Dark Themes:** full semantic CSS variable system (`src/index.css`) with theme-aware Recharts palettes and `prefers-reduced-motion` compliance.

---

## Module-Wise Functionality

| Module | Route | Core Capabilities |
|---|---|---|
| **Public Landing Page** | `/` | Editorial showcase with live aggregate preview charts and KPIs from `GET /api/public/preview` |
| **Authentication** | `/login` | Sign in, new Analyst registration, password visibility toggle, and one-click seeded demo account selector |
| **Executive Dashboard** | `/app/dashboard` | Filterable KPI cards with sparklines (Department, Partner Company, Stage), dynamic narrative insight banner, Hiring Trends area chart, Application Statuses chart, Funnel bar chart, Department & Company charts |
| **TalentIQ Copilot** | `/app/copilot` | Conversational interface returning live SQL-grounded prose, metric cards, structured tables, and active database attribution across skill gaps, funnel, salaries, sourcing, forecasts, and departments |
| **Candidate Management** | `/app/candidates` | Searchable, filterable, paginated talent directory; detail drawer with parsed skills/resume preview; full create/edit/delete CRUD (RBAC & read-only guarded) |
| **Company Management** | `/app/companies` | Partner organization registry with live correlated subqueries for total jobs, open jobs, application counts, and completed hires |
| **Job Requisitions** | `/app/jobs` | Requisition lifecycle tracking (`Open`, `Paused`, `Closed`), salary bands, experience ranges, required skill tags, applicant and hire counts |
| **Recruitment Pipeline** | `/app/pipeline` | Stage-grouped Kanban board (`Applied`, `Screening`, `Interview`, `Offer`, `Hired`, `Rejected`) with one-click stage transitions, match scores, and notes |
| **Recruitment Analytics** | `/app/analytics` | Sourcing channel effectiveness (hire rate vs. average match), time-to-hire by department, monthly conversion trajectory, and department performance ledger |
| **Skill Gap Matrix** | `/app/skill-gaps` | Top-12 demand vs. supply bar chart, Department × Skill coverage ratio heatmap, severity badges (`Critical`, `Tight`, `Healthy`), and actionable recommendations |
| **Workforce Analytics** | `/app/workforce` | Talent pool vs. open seats by department, experience tenure bands, compensation benchmark table, and geographic hub distribution |
| **Predictive Analytics** | `/app/predictive` | 3 live statistical models, 6-month OLS forecast chart with residual band, feature importance bar chart, active Offer/Interview acceptance propensity table, and synthetic dataset notice |
| **Resume Intelligence** | `/app/resumes` | Paste or upload `.txt`/`.md`/`.csv` resume text; extracts name, email, phone, experience, education, and catalog skills in memory; ranks top 6 open requisitions with matched/missing skill chips; one-click save as candidate |
| **Reports Centre** | `/app/reports` | On-demand CSV or JSON exports across 5 report definitions (with department filter) and persistent `report_history` audit table |
| **Data Management** | `/app/data` | Drag-and-drop CSV upload for Candidates or Companies, downloadable sample templates, client-side validation preview, duplicate-safe batch commit (`ON CONFLICT DO NOTHING`), and `import_history` log |
| **Administration** | `/app/admin` | Tabbed governance console for Workspace Members, Notifications, Audit Logs, System Settings (SLA targets, org name, fiscal year, theme), and seeded dataset reset |

---

## Data Analytics Capabilities

All metrics are computed server-side in [`server/analytics.js`](server/analytics.js) directly from live SQL queries:

| Analytical Layer | Metrics & Outputs |
|---|---|
| **Descriptive** | Total candidates, open requisitions, partner companies, application throughput, hired count, average match score, offer acceptance rate, median/average time-to-hire |
| **Diagnostic** | Stage-by-stage funnel conversion (`Applied → Screening → Interview → Offer → Hired`), department performance matrix, company-level hiring comparison, sourcing channel ROI (`hireRate` vs. `avgMatch`) |
| **Capability / Skill Intelligence** | Active seat demand (`SUM(openings)`) vs. non-archived candidate supply per skill, coverage score, gap deficit (`demand - supply`), and Department × Skill ratio heatmap |
| **Workforce Composition** | Experience bands (`0–2`, `3–4`, `5–6`, `7+` yrs), expected salary distribution buckets (`$95k–115k` through `$175k+`), departmental averages, and geographic hub concentration |
| **Narrative Insight Synthesis** | Dynamic executive commentary highlighting the leading department by volume, strongest conversion channel, tightest skill bottleneck, and cycle-time median |

---

## Machine Learning & Scoring Methodology

Rather than shipping opaque black-box artifacts or heavy Python runtimes, TalentIQ Analytics executes **lightweight, fully transparent statistical models in Node.js** directly over live database query results:

### 1. Pipeline Volume Forecaster — Ordinary Least Squares (OLS) Regression
- **Input:** Monthly application counts across months `x = 1 … 12` (2026 cohort).
- **Method:** Closed-form OLS linear regression computing slope $m$, intercept $b$, coefficient of determination $R^2$, and root mean squared error $\text{RMSE}$.
- **Output:** H2 2026 actuals alongside H1 2027 (`Jan 27 – Jun 27`) projections with an uncertainty band ($\hat{y} \pm \max(1.5, \text{RMSE})$).

### 2. Time-to-Hire Estimator — Linear Fit
- **Input:** Closed `Hired` applications with recorded `time_to_hire_days` mapped against candidate-role `match_score`.
- **Method:** OLS linear fit quantifying RMSE in days across the completed-hire sample.

### 3. Offer Acceptance Scorer — Weighted Logistic Heuristic
- **Input:** Active candidates in `Interview` or `Offer` stage.
- **Signals & Weights** (displayed in the Feature Importance chart):

| Feature | Weight | Signal Direction |
|---|---|---|
| Skill Match Score | 38% | Strong positive |
| Compensation Alignment | 26% | Positive |
| Sourcing Channel (Referral / GitHub / Direct) | 16% | Positive |
| Pipeline Stage Momentum (`Offer` boost) | 12% | Moderate |
| Department Demand Ratio | 8% | Contextual |

- **Output:** Clamped acceptance probability (`18%–96%`) mapped to risk tiers: `Low Risk` (`≥72%`), `Moderate` (`52%–71%`), and `At Risk` (`<52%`).

### 4. Resume-to-Job Fit Matcher (`server/resumeParser.js`)
- Matches extracted text against a curated 39-skill catalog (with alias normalization for terms such as `postgres`, `stakeholder`, `a/b`, and `machine learning`).
- Scores every `Open` requisition as:

$$\text{Fit Score} = \min\!\left(99,\ \text{round}\!\left(\text{skillRatio} \times 78 + \text{expFit} \times 22\right)\right)$$

> **Transparency note:** All predictive figures are computed live from the seeded **synthetic 2026 demonstration dataset** (`48` candidates, `81` applications) and include a prominent disclaimer banner inside the UI. They demonstrate analytical methodology rather than audited enterprise forecasts.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `18.3`, TypeScript `5.7`, Vite `6.0`, React Router `6.28`, Tailwind CSS `3.4` |
| **Data Visualization** | Recharts `2.15` (Area, Bar, Line, Pie/Donut, Composed charts), custom CSS heatmaps, inline SVG sparklines |
| **Icons & Typography** | Lucide React `0.468`, Cormorant Garamond (editorial serif), Inter (UI sans-serif with `tabular-nums`) |
| **Backend API** | Node.js (`≥20`), Express `4.21`, ES Modules |
| **Database Layer** | Neon PostgreSQL `18.7` (`pg` `8.23.1`) in production; built-in SQLite (`node:sqlite`) for zero-config local dev |
| **Security & Middleware** | `helmet` `9.0`, `cors` `2.8.6`, `express-rate-limit` `8.7`, `dotenv` `18.0`, Node `crypto` (`scrypt` + HMAC-SHA256 JWT) |
| **Cloud & DevOps** | Vercel (Frontend SPA), Render (Node Web Service, `singapore` region), Neon (Serverless Postgres, AWS `ap-southeast-1`), GitHub |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Client Tier (Browser)"]
        UI["React 18 + Vite SPA<br/>(Ellipsus Editorial Theme)"]
        Charts["Recharts & SVG<br/>Visualizations"]
        UI --> Charts
    end

    subgraph API["Application Tier (Node.js + Express 4)"]
        SEC["Helmet · CORS Allowlist<br/>Rate Limiter · Auth / RBAC"]
        REST["REST API Endpoints<br/>(/api/*)"]
        ENG["Analytics & OLS Models<br/>(server/analytics.js)"]
        NLP["In-Memory Resume Parser<br/>(server/resumeParser.js)"]
        COP["TalentIQ Copilot<br/>(server/copilot.js)"]
        DBX["Dual-Driver DB Adapter<br/>(server/db.js)"]

        SEC --> REST
        REST --> ENG
        REST --> NLP
        REST --> COP
        REST --> DBX
        ENG --> DBX
        NLP --> DBX
        COP --> DBX
    end

    subgraph Data["Data Tier"]
        PG["Neon PostgreSQL 18<br/>(Production — AWS Singapore)"]
        SQ["Local SQLite<br/>(node:sqlite — Local Dev)"]
    end

    UI -- "HTTPS JSON + Bearer JWT" --> SEC
    DBX -- "pg Pool + SSL" --> PG
    DBX -. "Fallback if DATABASE_URL empty" .-> SQ
```

---

## Database Architecture & ER Diagram

The schema is defined idempotently in [`server/migrations/001_initial_schema.sql`](server/migrations/001_initial_schema.sql) for PostgreSQL (with `current_role` double-quoted as `"current_role"` for PostgreSQL reserved-keyword compatibility) and mirrored in `server/db.js` for SQLite.

**10 tables** and **6 performance indexes** (`idx_jobs_company_id`, `idx_jobs_department`, `idx_candidates_department`, `idx_applications_candidate_id`, `idx_applications_job_id`, `idx_applications_stage`):

```mermaid
erDiagram
    COMPANIES ||--o{ JOBS : "posts"
    JOBS ||--o{ APPLICATIONS : "receives"
    CANDIDATES ||--o{ APPLICATIONS : "submits"

    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role
        text title
        text avatar_initials
        text status
        timestamptz created_at
    }

    COMPANIES {
        int id PK
        text name UK
        text industry
        text location
        text size
        text website
        text contact_name
        text contact_email
        text status
        timestamptz created_at
    }

    JOBS {
        int id PK
        text title
        int company_id FK
        text department
        text location
        text employment_type
        int experience_min
        int experience_max
        int salary_min
        int salary_max
        text required_skills_json
        int openings
        text status
        text eligibility
        text description
        text posted_at
    }

    CANDIDATES {
        int id PK
        text name
        text email UK
        text phone
        text location
        text current_role
        text department
        double experience_years
        text education
        text skills_json
        text resume_text
        text source
        int expected_salary
        double rating
        text status
        timestamptz created_at
    }

    APPLICATIONS {
        int id PK
        int candidate_id FK
        int job_id FK
        text stage
        int match_score
        text applied_at
        text updated_at
        int offered_salary
        int time_to_hire_days
        text notes
    }

    NOTIFICATIONS {
        int id PK
        text title
        text message
        text category
        int is_read
        timestamptz created_at
    }

    AUDIT_LOGS {
        int id PK
        text user_name
        text action
        text entity_type
        text entity_id
        text details
        timestamptz created_at
    }

    IMPORT_HISTORY {
        int id PK
        text filename
        text target_type
        int total_rows
        int imported_rows
        int failed_rows
        text status
        text uploaded_by
        timestamptz created_at
    }

    REPORT_HISTORY {
        int id PK
        text report_name
        text format
        text filters_json
        int row_count
        text generated_by
        timestamptz created_at
    }

    SETTINGS {
        text key PK
        text value
    }
```

---

## Recruitment Workflow

```mermaid
flowchart LR
    A["Partner Company<br/>& Job Requisition"] --> B["Candidate Intake<br/>(Form · CSV · Resume Parser)"]
    B --> C["Applied"]
    C --> D["Screening"]
    D --> E["Interview"]
    E --> F["Offer"]
    F --> G["Hired"]
    D -.-> X["Rejected"]
    E -.-> X
    F -.-> X

    G --> H["Analytics Engine<br/>(KPIs · TTH · Skill Gaps · OLS)"]
    H --> I["TalentIQ Copilot<br/>& CSV/JSON Reports"]
```

---

## Application Screenshots

> *All screenshots below were captured directly from the running production build (`dist/`) at 2× resolution (`1440×900` logical viewport) using the seeded **synthetic 2026 demonstration dataset** via the local SQLite adapter. No real or private candidate information is shown.*

### Landing Page & Authentication

| Landing Page | Login Page |
|---|---|
| ![Landing Page](docs/screenshots/01-landing.png) | ![Login Page](docs/screenshots/02-login.png) |

### Core Workspace & Pipeline

| Executive Dashboard (Light Mode) | Executive Dashboard (Dark Mode) |
|---|---|
| ![Executive Dashboard](docs/screenshots/03-dashboard.png) | ![Executive Dashboard Dark Mode](docs/screenshots/13-dark-mode.png) |

| Candidate Management | Recruitment Pipeline Board |
|---|---|
| ![Candidate Management](docs/screenshots/04-candidates.png) | ![Recruitment Pipeline](docs/screenshots/05-pipeline.png) |

### Analytics, Forecasting & Intelligence

| Recruitment Analytics | Skill Gap Analytics |
|---|---|
| ![Recruitment Analytics](docs/screenshots/06-recruitment-analytics.png) | ![Skill Gap Analytics](docs/screenshots/07-skill-gaps.png) |

| Workforce Analytics | Predictive Analytics |
|---|---|
| ![Workforce Analytics](docs/screenshots/08-workforce-analytics.png) | ![Predictive Analytics](docs/screenshots/09-predictive-analytics.png) |

### AI-Assisted Tools & Reporting

| Resume Intelligence | TalentIQ Copilot |
|---|---|
| ![Resume Intelligence](docs/screenshots/10-resume-intelligence.png) | ![TalentIQ Copilot](docs/screenshots/11-copilot.png) |

| Reports Centre |
|---|
| ![Reports Centre](docs/screenshots/12-reports.png) |

---

## Project Directory Structure

```text
talentiq-analytics/
├── docs/
│   ├── assets/
│   │   └── banner.svg                # Editorial charcoal/ivory/sage SVG banner
│   └── screenshots/                  # 13 real UI captures (2x PNG)
├── server/
│   ├── migrations/
│   │   └── 001_initial_schema.sql    # Idempotent Neon PostgreSQL DDL + 6 indexes
│   ├── analytics.js                  # SQL KPIs, funnel, skill gaps, workforce & OLS models
│   ├── auth.js                       # scrypt hashing, HMAC-SHA256 JWT, RBAC & demo guard
│   ├── copilot.js                    # Live DB-grounded conversational analytics engine
│   ├── db.js                         # Dual-driver async adapter (PostgreSQL / SQLite)
│   ├── dev.js                        # Concurrent local API + Vite dev launcher
│   ├── index.js                      # Express REST API, security middleware & SPA fallback
│   ├── migrate.js                    # CLI schema migration (`npm run db:migrate`)
│   ├── resumeParser.js               # In-memory skill extraction & job fit scorer
│   └── seed.js                       # Idempotent synthetic data seeder (`npm run db:seed`)
├── src/
│   ├── components/
│   │   ├── layout/AppShell.tsx       # Collapsible sidebar, global search, notifications, theme toggle
│   │   ├── ui/                       # Badge, Button, Card, ChartCard, Input, Modal, Pagination, States, Tabs
│   │   └── Brand.tsx                 # BrandMark & BrandWordmark components
│   ├── lib/                          # api.ts, auth.tsx, theme.tsx, toast.tsx, utils.ts
│   ├── pages/                        # 16 route pages (Landing, Auth + 14 workspace modules)
│   ├── App.tsx                       # Router & ProtectedRoute setup
│   ├── index.css                     # Ellipsus-inspired light/dark CSS tokens
│   ├── main.tsx                      # React entry point
│   ├── types.ts                      # Shared TypeScript interfaces
│   └── vite-env.d.ts                 # Vite env type declarations
├── .env.example                      # Safe environment variable template
├── .gitignore                        # Excludes .env*, data/*.db*, dist/, node_modules/
├── DEPLOYMENT_GUIDE.md               # Step-by-step Neon + Render + Vercel guide
├── DESIGN_SYSTEM.md                  # Color, typography & spacing token reference
├── index.html
├── package.json
├── postcss.config.js
├── render.yaml                       # Render Blueprint (Node web service, singapore)
├── tailwind.config.js
├── tsconfig.json
├── vercel.json                       # Vercel Vite build, SPA rewrites & security headers
└── vite.config.ts
```

---

## Local Installation

### Prerequisites
- **Node.js** `>= 20.0.0` (tested on Node `24.13.1`)
- **npm** `>= 10`
- *(Optional)* A **Neon PostgreSQL** connection string (leave `DATABASE_URL` empty to use built-in local SQLite automatically)

### Setup Steps

```bash
# 1. Clone the repository
git clone https://github.com/garry1608/talentiq-analytics.git
cd talentiq-analytics

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env
# (On Windows PowerShell: Copy-Item .env.example .env)

# 4. Run idempotent migrations & seed synthetic 2026 demo data
npm run db:migrate
npm run db:seed

# 5. Start full-stack dev environment (Express API on :5001 + Vite client on :5173)
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` requests to `http://localhost:5001`.

### Available Scripts

| Command | Action |
|---|---|
| `npm run dev` | Starts both Express API (`:5001`) and Vite dev server (`:5173`) |
| `npm run dev:client` | Starts only the Vite frontend dev server |
| `npm run dev:server` | Starts only the Node/Express API server |
| `npm run build` | Builds optimized production bundle into `dist/` |
| `npm run start` | Runs the production Express server (serves `dist/` if present) |
| `npm run db:migrate` | Runs idempotent schema migration on the configured database |
| `npm run db:seed` | Seeds synthetic demo data only when `users`/`companies` are empty |
| `npm run typecheck` | Runs strict TypeScript checking (`tsc --noEmit`) |

### Seeded Demonstration Accounts (Synthetic Data Only)

> Override these defaults via `DEMO_ADMIN_PASSWORD`, `DEMO_RECRUITER_PASSWORD`, and `DEMO_ANALYST_PASSWORD` before sharing a private instance.

| Role | Email | Default Password |
|---|---|---|
| **Admin** | `admin@talentiq.io` | `TalentIQ@2026` |
| **Recruiter** | `recruiter@talentiq.io` | `Recruit@2026` |
| **Analyst** | `analyst@talentiq.io` | `Analyst@2026` |

---

## Environment Variable Configuration

Copy [`.env.example`](.env.example) to `.env` for local overrides. **Never commit `.env` or real credentials to Git.**

```env
# ---------- Backend (Local / Render) ----------
NODE_ENV=development
HOST=0.0.0.0
PORT=5001

# Leave blank locally to use SQLite; set Neon PostgreSQL URL in production
DATABASE_URL=postgresql://<user>:<password>@<neon-host>/neondb?sslmode=verify-full
PG_POOL_MAX=8

# Strong random signing secrets (required in production)
JWT_SECRET_KEY=<generate-a-64-char-random-secret>
SECRET_KEY=<generate-a-64-char-random-secret>

# Exact deployed Vercel frontend URL(s), no trailing slash
FRONTEND_URL=https://your-app.vercel.app
ALLOWED_ORIGINS=https://your-app.vercel.app

# Demo & Safety Controls
AUTO_SEED_DEMO=true
READ_ONLY_DEMO=false

# Optional: override seeded demo passwords on initial seed
DEMO_ADMIN_PASSWORD=your-demo-admin-password
DEMO_RECRUITER_PASSWORD=your-demo-recruiter-password
DEMO_ANALYST_PASSWORD=your-demo-analyst-password

# ---------- Frontend (Vercel Build-Time Env Variable) ----------
# Leave empty locally so Vite proxies /api to http://localhost:5001
VITE_API_BASE_URL=
```

---

## API Documentation

Base URL (production): `https://talentiq-analytics-api.onrender.com`

### Public & Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API status, active DB driver (`postgres`/`sqlite`), latency ms, read-only mode |
| `GET` | `/api/public/preview` | Public | Aggregate KPIs, funnel, recent trends, top skills, and dynamic insight |

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticates user and returns `{ user, token }` |
| `POST` | `/api/auth/register` | Public (rate-limited) | Registers a new `Analyst` account and returns `{ user, token }` |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current authenticated user profile |

### Analytics & Search

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/analytics/overview` | Bearer JWT | Dashboard analytics; supports `?department=&companyId=&stage=` |
| `GET` | `/api/analytics/skill-gaps` | Bearer JWT | Demand vs. supply summary, Department × Skill heatmap, recommendations |
| `GET` | `/api/analytics/workforce` | Bearer JWT | Headcount pool, experience bands, compensation & location breakdown |
| `GET` | `/api/analytics/predictive` | Bearer JWT | OLS forecast, time-to-hire RMSE, acceptance propensity, feature weights |
| `GET` | `/api/search?q=` | Bearer JWT | Cross-entity search across candidates, jobs, and companies (limit 5 each) |

### Core Recruitment CRUD

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/companies` | Bearer JWT | Lists companies with live job, application, and hire aggregates |
| `POST` / `PUT` | `/api/companies`, `/api/companies/:id` | Admin, Recruiter | Creates or updates a partner company |
| `DELETE` | `/api/companies/:id` | Admin, Recruiter* | Deletes a company (`*`blocked when `READ_ONLY_DEMO=true`) |
| `GET` | `/api/jobs` | Bearer JWT | Lists requisitions with parsed skill arrays, applicant & hire counts |
| `POST` / `PUT` | `/api/jobs`, `/api/jobs/:id` | Admin, Recruiter | Creates or updates a job requisition |
| `DELETE` | `/api/jobs/:id` | Admin, Recruiter* | Deletes a job requisition (`*`blocked when `READ_ONLY_DEMO=true`) |
| `GET` | `/api/candidates` | Bearer JWT | Lists candidates with latest stage, best match, and application count |
| `POST` / `PUT` | `/api/candidates`, `/api/candidates/:id` | Bearer JWT | Creates or updates a candidate profile |
| `DELETE` | `/api/candidates/:id` | Admin, Recruiter* | Deletes a candidate (`*`blocked when `READ_ONLY_DEMO=true`) |
| `GET` | `/api/applications` | Bearer JWT | Lists applications joined with candidate, job, and company metadata |
| `POST` / `PUT` | `/api/applications`, `/api/applications/:id` | Bearer JWT | Creates application or updates stage, notes, salary, time-to-hire |

### Intelligence, Reports, Imports & Administration

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/resumes/analyze` | Bearer JWT | In-memory text parsing (max 50k chars) + open-job fit ranking |
| `POST` | `/api/copilot/ask` | Bearer JWT | Returns SQL-grounded answer, metrics, and summary table |
| `GET` | `/api/reports/history` | Bearer JWT | Lists generated report export metadata |
| `POST` | `/api/reports/export` | Bearer JWT | Generates live `CSV` or `JSON` report (`summary`, `candidates`, `skill-gaps`, `companies`, `predictive`) |
| `GET` | `/api/imports/history` | Bearer JWT | Lists CSV import audit records |
| `POST` | `/api/imports/commit` | Admin, Recruiter* | Commits validated CSV batch (max 500 rows; skips duplicates; `*`read-only blocked) |
| `GET` | `/api/admin/users` | Admin, Recruiter, Analyst | Lists workspace users (password hashes stripped) |
| `POST` | `/api/admin/users` | Admin* | Creates a workspace user (`*`blocked when `READ_ONLY_DEMO=true`) |
| `GET` / `PUT` | `/api/notifications`, `/:id/read`, `/read-all` | Bearer JWT | Fetches notifications and marks items as read |
| `GET` | `/api/admin/audit-logs` | Bearer JWT | Returns latest 100 audit log entries |
| `GET` | `/api/admin/settings` | Bearer JWT | Returns workspace key-value configuration |
| `PUT` | `/api/admin/settings` | Admin* | Updates workspace settings (`*`blocked when `READ_ONLY_DEMO=true`) |
| `POST` | `/api/admin/reset-demo-data` | Admin* | Truncates and re-seeds domain tables (`*`blocked when `READ_ONLY_DEMO=true`) |

---

## Cloud Deployment Architecture

```mermaid
flowchart TD
    User["User Browser<br/>(Desktop / Mobile)"]
    GH["GitHub Repository<br/>(garry1608/talentiq-analytics)"]
    Vercel["Vercel Edge Network<br/>(talentiq-analytics.vercel.app)<br/>Vite Static Build + SPA Rewrites"]
    Render["Render Web Service<br/>(talentiq-analytics-api.onrender.com)<br/>Region: singapore · Free Tier · Auto-Deploy"]
    Neon["Neon Serverless PostgreSQL 18<br/>Region: AWS Singapore (ap-southeast-1)<br/>SSL Pooled Connection · 10 Tables + 6 Indexes"]

    User -- "HTTPS" --> Vercel
    User -- "API Requests (CORS + JWT)" --> Render
    Render -- "pg Pool (TLS)" --> Neon
    GH -. "Auto Deploy (Frontend)" .-> Vercel
    GH -. "Auto Deploy (Backend Blueprint)" .-> Render
```

Key deployment decisions:
- **Region co-location:** Both Render (`render.yaml` → `region: singapore`) and Neon PostgreSQL (`ap-southeast-1`) are deployed in Singapore to minimize query round-trip latency.
- **Zero ephemeral disk dependency:** Resumes are parsed in memory and stored as text in PostgreSQL; CSV/JSON reports are generated on the fly and streamed directly to the client.
- **Detailed setup:** See [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) for step-by-step instructions.

---

## Testing & Validation

The following checks were executed and verified prior to production deployment:

| Validation Area | Command / Check | Verified Result |
|---|---|---|
| **PostgreSQL Connectivity** | `server/db.js` `checkDbHealth()` | Connected to Neon PostgreSQL `18.7` (`101 ms` warm health latency) |
| **Schema Migration** | `npm run db:migrate` | Passed — created 10 tables and 6 custom indexes cleanly (after fixing `"current_role"` quoting) |
| **Idempotent Seeding** | `npm run db:seed` × 2 | Passed — row counts unchanged across repeated runs (`users: 4`, `companies: 8`, `jobs: 18`, `candidates: 48`, `applications: 81`, `notifications: 5`, `audit_logs: 5`, `import_history: 3`, `report_history: 3`, `settings: 6`) |
| **Live API Verification** | Automated HTTP suite | **35 / 35 checks passed** — health, public preview, all 4 demo logins, invalid password (`401`), RBAC (`403`), all analytics routes, CRUD roundtrip on candidates, Resume Intelligence, Copilot (`Neon PostgreSQL`), CSV export, and admin endpoints |
| **Frontend Typecheck** | `npm run typecheck` | Passed (`tsc --noEmit` — 0 errors) |
| **Production Build** | `npm run build` | Passed (`vite build` — `dist/` generated cleanly) |
| **Backend Syntax** | `node --check` | Passed across `server/db.js`, `server/index.js`, `server/migrate.js`, `server/seed.js` |
| **Git Secret Hygiene** | `git check-ignore`, `git log` | Verified `.env`, `data/`, `dist/` excluded; zero secrets committed to Git history |

---

## Security & Data Privacy

- **Password Hashing:** Per-user random 16-byte salt with `crypto.scryptSync` (64-byte derived key) and constant-time comparison via `crypto.timingSafeEqual`.
- **Stateless Auth Tokens:** Custom HMAC-SHA256 signed JWTs with 7-day expiry and `timingSafeEqual` signature validation.
- **Role-Based Access Control:** Write/delete/admin endpoints strictly enforce `Admin` and `Recruiter` roles server-side.
- **Public Demo Protection:** `READ_ONLY_DEMO=true` blocks destructive endpoints (`DELETE`, batch CSV import, user creation, settings modification, demo reset) on the deployed public showcase.
- **HTTP Hardening:** `helmet` security headers, strict production CORS allowlist (`FRONTEND_URL` / `ALLOWED_ORIGINS`), `express-rate-limit` (`60 req / 15 min` on auth routes), `trust proxy` behind Render, and redacted error messages in production.
- **Credential Hygiene:** `.env` files, private databases, and secrets are excluded via `.gitignore`; `DATABASE_URL` and JWT secrets live solely in cloud environment dashboards.
- **Synthetic Data Disclosure:** Every person, company, salary, and application in the demonstration dataset is 100% synthetic (no real PII).

---

## Project Limitations

- **Synthetic dataset scale:** The seeded cohort contains 48 candidates and 81 applications across 8 companies — ideal for methodology demonstration, but statistical confidence intervals (e.g., OLS $R^2$) reflect small-sample variance.
- **Plain-text resume parsing:** Resume Intelligence currently supports pasted text and `.txt`/`.md`/`.csv` files using regex and catalog matching rather than binary PDF/DOCX extraction or vector embeddings.
- **Rule-grounded Copilot:** TalentIQ Copilot uses deterministic intent routing mapped to live SQL queries (ensuring zero hallucinated metrics), rather than open-ended LLM text generation.
- **Free-tier hosting behavior:** Render free web services sleep after ~15 minutes of inactivity, and Neon free compute auto-suspends when idle.
- **Minor UI microcopy:** A few frontend badge/caption labels still reference `"SQLite"` even when connected to Neon PostgreSQL; backend API responses and Copilot source notes dynamically report the active driver.

---

## Future Enhancements

- Native **PDF and DOCX** resume parsing with cloud object storage (Cloudflare R2 / AWS S3) for binary uploads.
- Semantic **embedding-based candidate-job matching** and explainable SHAP-style feature attributions on larger datasets.
- Optional **Gemini API** integration (`GEMINI_API_KEY` slot already reserved in `.env.example`) for richer natural-language executive summaries grounded in SQL tool outputs.
- **Code-splitting** via dynamic imports to reduce the main Vite JS bundle size below 500 kB.
- Automated **CI/CD test suite** (GitHub Actions running `typecheck`, `build`, and API integration checks on pull requests).
- **Dynamic DB driver badge** across all frontend headers (mirroring `GET /api/health` and Copilot).
- **Swagger / OpenAPI 3.0** interactive specification mounted at `/api/docs`.

---

## Academic Information

| Detail | Value |
|---|---|
| **Project Type** | B.Tech CSE Specialization Minor Project |
| **Specialization** | Data Analytics |
| **Institution** | Annasaheb Dange College of Engineering and Technology, Ashta |
| **Graduation Batch** | 2027 |
| **Applied Certification** | IBM Data Analyst Professional Certificate |

---

## Developer Information

**Gayatri Vijay Pujari**
- B.Tech Computer Science and Engineering (Data Analytics), Class of 2027
- Annasaheb Dange College of Engineering and Technology, Ashta
- IBM Data Analyst Professional Certificate
- GitHub: [https://github.com/garry1608](https://github.com/garry1608)

---

<p align="center">
  <sub>Built with focus, editorial restraint, and live SQL analytics · TalentIQ Analytics</sub>
</p>
