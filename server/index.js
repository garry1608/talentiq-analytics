import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  checkDbHealth,
  closeDb,
  execute,
  getDbDriver,
  hashPassword,
  initDb,
  logAudit,
  queryAll,
  queryOne,
  resetAndSeed,
  upsertSetting,
} from './db.js';
import {
  authenticateUser,
  blockInReadOnlyDemo,
  registerUser,
  requireAuth,
  requireRole,
  sanitizeUser,
} from './auth.js';
import {
  computeOverviewAnalytics,
  computePredictiveAnalytics,
  computeSkillGapAnalytics,
  computeWorkforceAnalytics,
} from './analytics.js';
import { analyzeResumeText } from './resumeParser.js';
import { answerCopilotQuery } from './copilot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 5001);
const HOST = process.env.HOST || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// Trust Render's reverse proxy for accurate client IP & rate limiting
if (IS_PROD) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// Production CORS allowlist
const envOrigins = [
  ...(process.env.ALLOWED_ORIGINS || '').split(','),
  process.env.FRONTEND_URL || '',
]
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const devOrigins = ['http://localhost:5173', 'http://localhost:5001', 'http://127.0.0.1:5173', 'http://127.0.0.1:5001'];
const allowedOrigins = new Set([...envOrigins, ...(IS_PROD ? [] : devOrigins)]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin requests, server-to-server health checks, and curl
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(clean)) return callback(null, true);
      if (!IS_PROD && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(clean)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '5mb' }));

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

// Async handler wrapper so Express 4 catches rejected promises cleanly
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parseArr(str) {
  try {
    const v = JSON.parse(str || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const esc = (val) => {
    const s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

// Health Check (used by Render & monitoring)
app.get(
  '/api/health',
  wrap(async (_req, res) => {
    try {
      const dbHealth = await checkDbHealth();
      res.json({
        status: 'ok',
        service: 'TalentIQ Analytics API',
        environment: process.env.NODE_ENV || 'development',
        database: dbHealth,
        readOnlyDemo: process.env.READ_ONLY_DEMO === 'true',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({
        status: 'degraded',
        service: 'TalentIQ Analytics API',
        database: { status: 'disconnected', driver: getDbDriver(), error: err.message },
        timestamp: new Date().toISOString(),
      });
    }
  })
);

// Public demo landing stats (computed live from DB)
app.get(
  '/api/public/preview',
  wrap(async (_req, res) => {
    const overview = await computeOverviewAnalytics();
    res.json({
      kpis: overview.kpis,
      funnel: overview.funnel,
      monthlyTrends: overview.monthlyTrends.slice(6),
      skillDemand: overview.skillDemand.slice(0, 6),
      insight: overview.insight,
    });
  })
);

// Auth routes
app.post(
  '/api/auth/login',
  authLimiter,
  wrap(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const result = await authenticateUser(email, password);
    if (!result) return res.status(401).json({ error: 'Invalid email or password.' });
    await logAudit(result.user.name, 'Signed in', 'Auth', result.user.id, `Session opened for ${result.user.email}`);
    res.json(result);
  })
);

app.post(
  '/api/auth/register',
  authLimiter,
  wrap(async (req, res) => {
    const { name, email, password, title } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    try {
      const result = await registerUser({ name, email, password, title });
      await logAudit(result.user.name, 'Registered account', 'Auth', result.user.id, result.user.email);
      res.status(201).json(result);
    } catch (err) {
      res.status(409).json({ error: err.message });
    }
  })
);

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Analytics routes
app.get(
  '/api/analytics/overview',
  requireAuth,
  wrap(async (req, res) => {
    const { department, companyId, stage } = req.query;
    res.json(await computeOverviewAnalytics({ department, companyId, stage }));
  })
);

app.get(
  '/api/analytics/skill-gaps',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await computeSkillGapAnalytics());
  })
);

app.get(
  '/api/analytics/workforce',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await computeWorkforceAnalytics());
  })
);

app.get(
  '/api/analytics/predictive',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await computePredictiveAnalytics());
  })
);

// Global search
app.get(
  '/api/search',
  requireAuth,
  wrap(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json({ candidates: [], jobs: [], companies: [] });
    const like = `%${q}%`;
    const candidates = await queryAll(
      `SELECT id, name, "current_role", department FROM candidates WHERE LOWER(name) LIKE ? OR LOWER("current_role") LIKE ? OR LOWER(skills_json) LIKE ? LIMIT 5`,
      [like, like, like]
    );
    const jobs = await queryAll(
      `SELECT j.id, j.title, j.department, c.name as company_name FROM jobs j JOIN companies c ON c.id = j.company_id WHERE LOWER(j.title) LIKE ? OR LOWER(j.department) LIKE ? LIMIT 5`,
      [like, like]
    );
    const companies = await queryAll(
      `SELECT id, name, industry, location FROM companies WHERE LOWER(name) LIKE ? OR LOWER(industry) LIKE ? LIMIT 5`,
      [like, like]
    );
    res.json({ candidates, jobs, companies });
  })
);

// Companies CRUD
app.get(
  '/api/companies',
  requireAuth,
  wrap(async (_req, res) => {
    const rows = await queryAll(`
      SELECT c.*,
        (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id) as total_jobs,
        (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id AND j.status = 'Open') as open_jobs,
        (SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = c.id) as applications_count,
        (SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = c.id AND a.stage = 'Hired') as hires_count
      FROM companies c
      ORDER BY c.name ASC
    `);
    res.json(
      rows.map((r) => ({
        ...r,
        total_jobs: Number(r.total_jobs || 0),
        open_jobs: Number(r.open_jobs || 0),
        applications_count: Number(r.applications_count || 0),
        hires_count: Number(r.hires_count || 0),
      }))
    );
  })
);

app.post(
  '/api/companies',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  wrap(async (req, res) => {
    const { name, industry, location, size, website, contact_name, contact_email, status } = req.body || {};
    if (!name || !industry || !location) return res.status(400).json({ error: 'Name, industry, and location are required.' });
    try {
      const r = await execute(
        `INSERT INTO companies (name, industry, location, size, website, contact_name, contact_email, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name.trim(), industry.trim(), location.trim(), size || '100–250', website || '', contact_name || '', contact_email || '', status || 'Active', new Date().toISOString()],
        { returnId: true }
      );
      const row = await queryOne('SELECT * FROM companies WHERE id = ?', [r.insertId]);
      await logAudit(req.user.name, 'Created company', 'Company', row.id, row.name);
      res.status(201).json(row);
    } catch (err) {
      res.status(400).json({ error: /UNIQUE|duplicate key/i.test(err.message) ? 'Company name already exists.' : err.message });
    }
  })
);

app.put(
  '/api/companies/:id',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM companies WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Company not found.' });
    const { name, industry, location, size, website, contact_name, contact_email, status } = req.body || {};
    await execute(
      `UPDATE companies SET name = ?, industry = ?, location = ?, size = ?, website = ?, contact_name = ?, contact_email = ?, status = ?
       WHERE id = ?`,
      [
        name ?? existing.name,
        industry ?? existing.industry,
        location ?? existing.location,
        size ?? existing.size,
        website ?? existing.website,
        contact_name ?? existing.contact_name,
        contact_email ?? existing.contact_email,
        status ?? existing.status,
        id,
      ]
    );
    const row = await queryOne('SELECT * FROM companies WHERE id = ?', [id]);
    await logAudit(req.user.name, 'Updated company', 'Company', id, row.name);
    res.json(row);
  })
);

app.delete(
  '/api/companies/:id',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT name FROM companies WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Company not found.' });
    await execute('DELETE FROM companies WHERE id = ?', [id]);
    await logAudit(req.user.name, 'Deleted company', 'Company', id, existing.name);
    res.json({ deleted: true });
  })
);

// Jobs CRUD
app.get(
  '/api/jobs',
  requireAuth,
  wrap(async (_req, res) => {
    const rows = await queryAll(`
      SELECT j.*, c.name as company_name,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) as applicants_count,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.stage = 'Hired') as hired_count
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      ORDER BY j.posted_at DESC, j.id DESC
    `);
    res.json(
      rows.map((r) => ({
        ...r,
        required_skills: parseArr(r.required_skills_json),
        applicants_count: Number(r.applicants_count || 0),
        hired_count: Number(r.hired_count || 0),
      }))
    );
  })
);

app.post(
  '/api/jobs',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  wrap(async (req, res) => {
    const { title, company_id, department, location, employment_type, experience_min, experience_max, salary_min, salary_max, required_skills, openings, status, eligibility, description } = req.body || {};
    if (!title || !company_id || !department) return res.status(400).json({ error: 'Title, company, and department are required.' });
    const skillsArr = Array.isArray(required_skills)
      ? required_skills
      : String(required_skills || '').split(',').map((s) => s.trim()).filter(Boolean);
    const r = await execute(
      `INSERT INTO jobs (title, company_id, department, location, employment_type, experience_min, experience_max, salary_min, salary_max, required_skills_json, openings, status, eligibility, description, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        Number(company_id),
        department,
        location || 'Remote (US)',
        employment_type || 'Full-time',
        Number(experience_min || 0),
        Number(experience_max || 5),
        Number(salary_min || 100000),
        Number(salary_max || 140000),
        JSON.stringify(skillsArr),
        Number(openings || 1),
        status || 'Open',
        eligibility || '',
        description || '',
        new Date().toISOString().slice(0, 10),
      ],
      { returnId: true }
    );
    const row = await queryOne(`SELECT j.*, c.name as company_name FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?`, [r.insertId]);
    await logAudit(req.user.name, 'Created job', 'Job', row.id, `${row.title} at ${row.company_name}`);
    res.status(201).json({ ...row, required_skills: parseArr(row.required_skills_json) });
  })
);

app.put(
  '/api/jobs/:id',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM jobs WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Job not found.' });
    const b = req.body || {};
    const skillsJson =
      b.required_skills !== undefined
        ? JSON.stringify(
            Array.isArray(b.required_skills)
              ? b.required_skills
              : String(b.required_skills).split(',').map((s) => s.trim()).filter(Boolean)
          )
        : existing.required_skills_json;
    await execute(
      `UPDATE jobs SET title=?, company_id=?, department=?, location=?, employment_type=?, experience_min=?, experience_max=?, salary_min=?, salary_max=?, required_skills_json=?, openings=?, status=?, eligibility=?, description=?
       WHERE id=?`,
      [
        b.title ?? existing.title,
        b.company_id !== undefined ? Number(b.company_id) : existing.company_id,
        b.department ?? existing.department,
        b.location ?? existing.location,
        b.employment_type ?? existing.employment_type,
        b.experience_min !== undefined ? Number(b.experience_min) : existing.experience_min,
        b.experience_max !== undefined ? Number(b.experience_max) : existing.experience_max,
        b.salary_min !== undefined ? Number(b.salary_min) : existing.salary_min,
        b.salary_max !== undefined ? Number(b.salary_max) : existing.salary_max,
        skillsJson,
        b.openings !== undefined ? Number(b.openings) : existing.openings,
        b.status ?? existing.status,
        b.eligibility ?? existing.eligibility,
        b.description ?? existing.description,
        id,
      ]
    );
    const row = await queryOne(`SELECT j.*, c.name as company_name FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?`, [id]);
    await logAudit(req.user.name, 'Updated job', 'Job', id, row.title);
    res.json({ ...row, required_skills: parseArr(row.required_skills_json) });
  })
);

app.delete(
  '/api/jobs/:id',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT title FROM jobs WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Job not found.' });
    await execute('DELETE FROM jobs WHERE id = ?', [id]);
    await logAudit(req.user.name, 'Deleted job', 'Job', id, existing.title);
    res.json({ deleted: true });
  })
);

// Candidates CRUD
app.get(
  '/api/candidates',
  requireAuth,
  wrap(async (_req, res) => {
    const rows = await queryAll(`
      SELECT c.*,
        (SELECT a.stage FROM applications a WHERE a.candidate_id = c.id ORDER BY a.updated_at DESC LIMIT 1) as latest_stage,
        (SELECT a.match_score FROM applications a WHERE a.candidate_id = c.id ORDER BY a.match_score DESC LIMIT 1) as best_match,
        (SELECT COUNT(*) FROM applications a WHERE a.candidate_id = c.id) as applications_count
      FROM candidates c
      ORDER BY c.id DESC
    `);
    res.json(
      rows.map((r) => ({
        ...r,
        skills: parseArr(r.skills_json),
        rating: Number(r.rating || 4),
        experience_years: Number(r.experience_years || 0),
        expected_salary: Number(r.expected_salary || 0),
        applications_count: Number(r.applications_count || 0),
      }))
    );
  })
);

app.post(
  '/api/candidates',
  requireAuth,
  wrap(async (req, res) => {
    const b = req.body || {};
    if (!b.name || !b.email || !b.department) {
      return res.status(400).json({ error: 'Name, email, and department are required.' });
    }
    const skillsArr = Array.isArray(b.skills)
      ? b.skills
      : String(b.skills || '').split(',').map((s) => s.trim()).filter(Boolean);
    try {
      const r = await execute(
        `INSERT INTO candidates (name, email, phone, location, "current_role", department, experience_years, education, skills_json, resume_text, source, expected_salary, rating, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.name.trim(),
          b.email.trim().toLowerCase(),
          b.phone || '',
          b.location || 'Remote (US)',
          b.current_role || '',
          b.department,
          Number(b.experience_years || 0),
          b.education || '',
          JSON.stringify(skillsArr),
          String(b.resume_text || '').slice(0, 50000),
          b.source || 'Direct',
          Number(b.expected_salary || 110000),
          Number(b.rating || 4.0),
          b.status || 'Active',
          new Date().toISOString(),
        ],
        { returnId: true }
      );
      const row = await queryOne('SELECT * FROM candidates WHERE id = ?', [r.insertId]);
      await logAudit(req.user.name, 'Added candidate', 'Candidate', row.id, row.name);
      res.status(201).json({ ...row, skills: parseArr(row.skills_json) });
    } catch (err) {
      res.status(400).json({ error: /UNIQUE|duplicate key/i.test(err.message) ? 'Candidate email already exists.' : err.message });
    }
  })
);

app.put(
  '/api/candidates/:id',
  requireAuth,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const ex = await queryOne('SELECT * FROM candidates WHERE id = ?', [id]);
    if (!ex) return res.status(404).json({ error: 'Candidate not found.' });
    const b = req.body || {};
    const skillsJson =
      b.skills !== undefined
        ? JSON.stringify(Array.isArray(b.skills) ? b.skills : String(b.skills).split(',').map((s) => s.trim()).filter(Boolean))
        : ex.skills_json;
    await execute(
      `UPDATE candidates SET name=?, email=?, phone=?, location=?, "current_role"=?, department=?, experience_years=?, education=?, skills_json=?, resume_text=?, source=?, expected_salary=?, rating=?, status=?
       WHERE id=?`,
      [
        b.name ?? ex.name,
        b.email ?? ex.email,
        b.phone ?? ex.phone,
        b.location ?? ex.location,
        b.current_role ?? ex.current_role,
        b.department ?? ex.department,
        b.experience_years !== undefined ? Number(b.experience_years) : ex.experience_years,
        b.education ?? ex.education,
        skillsJson,
        b.resume_text !== undefined ? String(b.resume_text).slice(0, 50000) : ex.resume_text,
        b.source ?? ex.source,
        b.expected_salary !== undefined ? Number(b.expected_salary) : ex.expected_salary,
        b.rating !== undefined ? Number(b.rating) : ex.rating,
        b.status ?? ex.status,
        id,
      ]
    );
    const row = await queryOne('SELECT * FROM candidates WHERE id = ?', [id]);
    await logAudit(req.user.name, 'Updated candidate', 'Candidate', id, row.name);
    res.json({ ...row, skills: parseArr(row.skills_json) });
  })
);

app.delete(
  '/api/candidates/:id',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const ex = await queryOne('SELECT name FROM candidates WHERE id = ?', [id]);
    if (!ex) return res.status(404).json({ error: 'Candidate not found.' });
    await execute('DELETE FROM candidates WHERE id = ?', [id]);
    await logAudit(req.user.name, 'Deleted candidate', 'Candidate', id, ex.name);
    res.json({ deleted: true });
  })
);

// Applications / Pipeline CRUD
app.get(
  '/api/applications',
  requireAuth,
  wrap(async (_req, res) => {
    const rows = await queryAll(`
      SELECT a.*, cand.name as candidate_name, cand.email as candidate_email, cand."current_role",
             cand.experience_years, cand.source, cand.skills_json as candidate_skills_json,
             j.title as job_title, j.department, j.company_id, c.name as company_name
      FROM applications a
      JOIN candidates cand ON cand.id = a.candidate_id
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      ORDER BY a.updated_at DESC, a.id DESC
    `);
    res.json(rows.map((r) => ({ ...r, candidate_skills: parseArr(r.candidate_skills_json) })));
  })
);

app.post(
  '/api/applications',
  requireAuth,
  wrap(async (req, res) => {
    const { candidate_id, job_id, stage, match_score, notes } = req.body || {};
    if (!candidate_id || !job_id) return res.status(400).json({ error: 'Candidate and job are required.' });
    const today = new Date().toISOString().slice(0, 10);
    const r = await execute(
      `INSERT INTO applications (candidate_id, job_id, stage, match_score, applied_at, updated_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [Number(candidate_id), Number(job_id), stage || 'Applied', Number(match_score || 72), today, today, notes || ''],
      { returnId: true }
    );
    await logAudit(req.user.name, 'Created application', 'Application', r.insertId, `Stage: ${stage || 'Applied'}`);
    res.status(201).json({ id: r.insertId });
  })
);

app.put(
  '/api/applications/:id',
  requireAuth,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const ex = await queryOne('SELECT * FROM applications WHERE id = ?', [id]);
    if (!ex) return res.status(404).json({ error: 'Application not found.' });
    const { stage, notes, offered_salary, time_to_hire_days } = req.body || {};
    const nextStage = stage ?? ex.stage;
    const nextTth = nextStage === 'Hired' && !ex.time_to_hire_days ? (time_to_hire_days ?? 26) : (time_to_hire_days ?? ex.time_to_hire_days);
    await execute(
      `UPDATE applications SET stage=?, notes=?, offered_salary=?, time_to_hire_days=?, updated_at=?
       WHERE id=?`,
      [nextStage, notes ?? ex.notes, offered_salary ?? ex.offered_salary, nextTth, new Date().toISOString().slice(0, 10), id]
    );
    if (stage && stage !== ex.stage) {
      await logAudit(req.user.name, `Moved stage to ${stage}`, 'Application', id, `Changed from ${ex.stage} to ${stage}`);
    }
    const updated = await queryOne('SELECT * FROM applications WHERE id = ?', [id]);
    res.json(updated);
  })
);

// Resume Intelligence (in-memory parsing; zero ephemeral disk storage)
app.post(
  '/api/resumes/analyze',
  requireAuth,
  wrap(async (req, res) => {
    const { text } = req.body || {};
    if (!text || String(text).trim().length < 20) {
      return res.status(400).json({ error: 'Please provide at least 20 characters of resume text.' });
    }
    if (String(text).length > 50000) {
      return res.status(400).json({ error: 'Resume text exceeds maximum allowed length (50,000 characters).' });
    }
    const analysis = await analyzeResumeText(text);
    await logAudit(req.user.name, 'Analyzed resume', 'Resume', analysis.extracted.name, `${analysis.extracted.skills.length} skills extracted`);
    res.json(analysis);
  })
);

// Copilot
app.post(
  '/api/copilot/ask',
  requireAuth,
  wrap(async (req, res) => {
    const { question, history } = req.body || {};
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Please enter an analytics question.' });
    }
    const response = await answerCopilotQuery(question, {
      history: Array.isArray(history) ? history : [],
      userName: req.user?.name || '',
    });
    res.json(response);
  })
);

// Reports export (streamed directly; metadata stored in DB)
app.get(
  '/api/reports/history',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await queryAll('SELECT * FROM report_history ORDER BY id DESC'));
  })
);

app.post(
  '/api/reports/export',
  requireAuth,
  wrap(async (req, res) => {
    const { reportKey, format = 'CSV', department } = req.body || {};
    let rows = [];
    let reportName = 'Executive Recruitment Summary';

    if (reportKey === 'candidates') {
      reportName = 'Candidate Pipeline Roster';
      rows = await queryAll('SELECT id, name, email, department, "current_role", experience_years, location, source, expected_salary, rating, status FROM candidates');
      if (department && department !== 'All') rows = rows.filter((r) => r.department === department);
    } else if (reportKey === 'skill-gaps') {
      reportName = 'Skill Gap Assessment';
      rows = (await computeSkillGapAnalytics()).skillsSummary;
    } else if (reportKey === 'companies') {
      reportName = 'Partner Company Performance';
      rows = await queryAll(`
        SELECT c.name, c.industry, c.location, c.size, c.status,
          (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id) as jobs_total,
          (SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = c.id AND a.stage = 'Hired') as hires
        FROM companies c
      `);
    } else if (reportKey === 'predictive') {
      reportName = 'Offer Acceptance Forecast';
      rows = (await computePredictiveAnalytics()).acceptancePredictions;
    } else {
      reportName = 'Executive Recruitment Summary';
      rows = await queryAll(`
        SELECT a.id, cand.name as candidate, j.title as role, j.department, c.name as company, a.stage, a.match_score, a.applied_at, a.offered_salary, a.time_to_hire_days
        FROM applications a
        JOIN candidates cand ON cand.id = a.candidate_id
        JOIN jobs j ON j.id = a.job_id
        JOIN companies c ON c.id = j.company_id
      `);
      if (department && department !== 'All') rows = rows.filter((r) => r.department === department);
    }

    await execute(
      `INSERT INTO report_history (report_name, format, filters_json, row_count, generated_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [reportName, format, JSON.stringify({ department: department || 'All' }), rows.length, req.user.name, new Date().toISOString()]
    );

    await logAudit(req.user.name, 'Exported report', 'Report', reportKey || 'summary', `${reportName} (${format}, ${rows.length} rows)`);

    const content = format === 'JSON' ? JSON.stringify({ report: reportName, generatedAt: new Date().toISOString(), rows }, null, 2) : toCsv(rows);
    const ext = format === 'JSON' ? 'json' : 'csv';
    const filename = `${reportName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${ext}`;
    res.json({ filename, format, content, rowCount: rows.length, mime: format === 'JSON' ? 'application/json' : 'text/csv' });
  })
);

// Data import history & bulk import
app.get(
  '/api/imports/history',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await queryAll('SELECT * FROM import_history ORDER BY id DESC'));
  })
);

app.post(
  '/api/imports/commit',
  requireAuth,
  requireRole('Admin', 'Recruiter'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    const { filename, targetType, rows } = req.body || {};
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ error: 'No validated rows provided for import.' });
    }
    if (rows.length > 500) {
      return res.status(400).json({ error: 'Batch import is limited to 500 rows per upload.' });
    }
    let imported = 0;
    let failed = 0;
    const isPg = getDbDriver() === 'postgres';

    if (targetType === 'companies') {
      const sql = isPg
        ? `INSERT INTO companies (name, industry, location, size, status, created_at) VALUES (?, ?, ?, ?, 'Active', ?) ON CONFLICT (name) DO NOTHING`
        : `INSERT OR IGNORE INTO companies (name, industry, location, size, status, created_at) VALUES (?, ?, ?, ?, 'Active', ?)`;
      for (const r of rows) {
        if (!r.name || !r.industry) { failed++; continue; }
        const out = await execute(sql, [String(r.name).trim(), String(r.industry).trim(), String(r.location || 'Remote (US)').trim(), String(r.size || '100–250'), new Date().toISOString()]);
        if (out.changes > 0) imported++; else failed++;
      }
    } else {
      const sql = isPg
        ? `INSERT INTO candidates (name, email, location, "current_role", department, experience_years, skills_json, source, expected_salary, rating, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.0, 'Active', ?) ON CONFLICT (email) DO NOTHING`
        : `INSERT OR IGNORE INTO candidates (name, email, location, "current_role", department, experience_years, skills_json, source, expected_salary, rating, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.0, 'Active', ?)`;
      for (const r of rows) {
        if (!r.name || !r.email) { failed++; continue; }
        const skills = String(r.skills || '').split(/[;|,]/).map((s) => s.trim()).filter(Boolean);
        const out = await execute(sql, [
          String(r.name).trim(),
          String(r.email).trim().toLowerCase(),
          String(r.location || 'Remote (US)').trim(),
          String(r.current_role || 'Specialist').trim(),
          String(r.department || 'Engineering').trim(),
          Number(r.experience_years || 2),
          JSON.stringify(skills),
          String(r.source || 'Direct').trim(),
          Number(r.expected_salary || 110000),
          new Date().toISOString(),
        ]);
        if (out.changes > 0) imported++; else failed++;
      }
    }

    const status = failed === 0 ? 'Completed' : imported > 0 ? 'Partial' : 'Failed';
    await execute(
      `INSERT INTO import_history (filename, target_type, total_rows, imported_rows, failed_rows, status, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [String(filename || 'upload.csv').slice(0, 120), targetType || 'candidates', rows.length, imported, failed, status, req.user.name, new Date().toISOString()]
    );

    await logAudit(req.user.name, 'Imported CSV data', 'Import', filename || 'upload.csv', `${imported} imported, ${failed} skipped`);
    res.json({ total: rows.length, imported, failed, status });
  })
);

// Administration routes (RBAC enforced)
app.get(
  '/api/admin/users',
  requireAuth,
  requireRole('Admin', 'Recruiter', 'Analyst'),
  wrap(async (_req, res) => {
    const rows = await queryAll('SELECT * FROM users ORDER BY id ASC');
    res.json(rows.map(sanitizeUser));
  })
);

app.post(
  '/api/admin/users',
  requireAuth,
  requireRole('Admin'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    const { name, email, role, title, password } = req.body || {};
    if (!name || !email) return res.status(400).json({ error: 'Name and email are required.' });
    const parts = String(name).trim().split(/\s+/);
    const initials = ((parts[0]?.[0] || 'T') + (parts[1]?.[0] || parts[0]?.[1] || 'Q')).toUpperCase();
    try {
      const r = await execute(
        `INSERT INTO users (name, email, password_hash, role, title, avatar_initials, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Active', ?)`,
        [name.trim(), email.trim().toLowerCase(), hashPassword(password || 'TalentIQ@2026'), role || 'Analyst', title || 'Team Member', initials, new Date().toISOString()],
        { returnId: true }
      );
      const user = sanitizeUser(await queryOne('SELECT * FROM users WHERE id = ?', [r.insertId]));
      await logAudit(req.user.name, 'Added user', 'User', user.id, `${user.email} (${user.role})`);
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ error: /UNIQUE|duplicate key/i.test(err.message) ? 'User email already exists.' : err.message });
    }
  })
);

app.get(
  '/api/notifications',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await queryAll('SELECT * FROM notifications ORDER BY id DESC'));
  })
);

app.put(
  '/api/notifications/read-all',
  requireAuth,
  wrap(async (_req, res) => {
    await execute('UPDATE notifications SET is_read = 1');
    res.json({ ok: true });
  })
);

app.put(
  '/api/notifications/:id/read',
  requireAuth,
  wrap(async (req, res) => {
    await execute('UPDATE notifications SET is_read = 1 WHERE id = ?', [Number(req.params.id)]);
    res.json({ ok: true });
  })
);

app.get(
  '/api/admin/audit-logs',
  requireAuth,
  wrap(async (_req, res) => {
    res.json(await queryAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100'));
  })
);

app.get(
  '/api/admin/settings',
  requireAuth,
  wrap(async (_req, res) => {
    const rows = await queryAll('SELECT key, value FROM settings');
    const map = {};
    for (const r of rows) map[r.key] = r.value;
    res.json(map);
  })
);

app.put(
  '/api/admin/settings',
  requireAuth,
  requireRole('Admin'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    for (const [k, v] of Object.entries(req.body || {})) {
      await upsertSetting(k, String(v));
    }
    await logAudit(req.user.name, 'Updated system settings', 'Settings', 'global', Object.keys(req.body || {}).join(', '));
    res.json({ saved: true });
  })
);

app.post(
  '/api/admin/reset-demo-data',
  requireAuth,
  requireRole('Admin'),
  blockInReadOnlyDemo,
  wrap(async (req, res) => {
    await resetAndSeed();
    await logAudit(req.user.name, 'Reset demo dataset', 'System', 'db', `Restored seeded ${getDbDriver()} records`);
    res.json({ reset: true });
  })
);

// Serve static frontend build if present (local full-stack single-server mode)
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Global error handler (never leaks stack traces in production)
app.use((err, _req, res, _next) => {
  console.error('[api error]', err.message);
  if (err.message?.includes('CORS policy')) {
    return res.status(403).json({ error: err.message });
  }
  res.status(500).json({ error: IS_PROD ? 'Internal server error' : err.message });
});

async function start() {
  await initDb();
  const server = app.listen(PORT, HOST, () => {
    console.log(`TalentIQ Analytics API running on http://${HOST}:${PORT} (driver: ${getDbDriver()})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[startup] Failed to start TalentIQ API:', err);
  process.exit(1);
});
