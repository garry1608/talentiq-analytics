import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'talentiq.db');
const PG_MIGRATION_PATH = path.join(__dirname, 'migrations', '001_initial_schema.sql');

const { Pool } = pg;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createRng(seed = 42026) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const USE_POSTGRES = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
let pgPool = null;
let sqliteDb = null;
let initialized = false;

export function getDbDriver() {
  return USE_POSTGRES ? 'postgres' : 'sqlite';
}

function toPgParams(sql) {
  let idx = 0;
  let inSingle = false;
  let out = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      idx += 1;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

async function ensureConnection() {
  if (USE_POSTGRES) {
    if (!pgPool) {
      const connectionString = process.env.DATABASE_URL.trim();
      const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
      pgPool = new Pool({
        connectionString,
        ssl: isLocal ? false : { rejectUnauthorized: false },
        max: Number(process.env.PG_POOL_MAX || 8),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
    }
    return pgPool;
  }

  if (!sqliteDb) {
    const { DatabaseSync } = await import('node:sqlite');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    sqliteDb = new DatabaseSync(DB_PATH);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

export async function queryAll(sql, params = []) {
  const conn = await ensureConnection();
  if (USE_POSTGRES) {
    const res = await conn.query(toPgParams(sql), params);
    return res.rows;
  }
  return conn.prepare(sql).all(...params);
}

export async function queryOne(sql, params = []) {
  const rows = await queryAll(sql, params);
  return rows[0] || null;
}

export async function execute(sql, params = [], { returnId = false } = {}) {
  const conn = await ensureConnection();
  if (USE_POSTGRES) {
    let text = toPgParams(sql);
    if (returnId && !/\bRETURNING\b/i.test(text)) {
      text = `${text.trim().replace(/;$/, '')} RETURNING id`;
    }
    const res = await conn.query(text, params);
    return {
      changes: res.rowCount ?? 0,
      insertId: returnId ? res.rows[0]?.id ?? null : null,
    };
  }
  const info = conn.prepare(sql).run(...params);
  return {
    changes: Number(info.changes ?? 0),
    insertId: returnId ? Number(info.lastInsertRowid ?? 0) : null,
  };
}

export async function checkDbHealth() {
  const start = Date.now();
  await queryOne('SELECT 1 AS ok');
  return {
    driver: getDbDriver(),
    latencyMs: Date.now() - start,
    status: 'connected',
  };
}

export async function upsertSetting(key, value) {
  if (USE_POSTGRES) {
    await execute(
      `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, String(value)]
    );
  } else {
    await execute(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, [key, String(value)]);
  }
}

export async function runMigrations() {
  const conn = await ensureConnection();
  if (USE_POSTGRES) {
    const ddl = fs.readFileSync(PG_MIGRATION_PATH, 'utf8');
    await conn.query(ddl);
  } else {
    initSqliteSchema(conn);
  }
}

function initSqliteSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Analyst',
      title TEXT NOT NULL DEFAULT '',
      avatar_initials TEXT NOT NULL DEFAULT 'TI',
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      industry TEXT NOT NULL,
      location TEXT NOT NULL,
      size TEXT NOT NULL,
      website TEXT DEFAULT '',
      contact_name TEXT DEFAULT '',
      contact_email TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      company_id INTEGER NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL,
      employment_type TEXT NOT NULL DEFAULT 'Full-time',
      experience_min INTEGER NOT NULL DEFAULT 0,
      experience_max INTEGER NOT NULL DEFAULT 5,
      salary_min INTEGER NOT NULL,
      salary_max INTEGER NOT NULL,
      required_skills_json TEXT NOT NULL DEFAULT '[]',
      openings INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'Open',
      eligibility TEXT DEFAULT '',
      description TEXT DEFAULT '',
      posted_at TEXT NOT NULL,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      location TEXT NOT NULL,
      "current_role" TEXT DEFAULT '',
      department TEXT NOT NULL,
      experience_years REAL NOT NULL DEFAULT 0,
      education TEXT DEFAULT '',
      skills_json TEXT NOT NULL DEFAULT '[]',
      resume_text TEXT DEFAULT '',
      source TEXT NOT NULL DEFAULT 'Direct',
      expected_salary INTEGER NOT NULL DEFAULT 95000,
      rating REAL NOT NULL DEFAULT 4.0,
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidate_id INTEGER NOT NULL,
      job_id INTEGER NOT NULL,
      stage TEXT NOT NULL DEFAULT 'Applied',
      match_score INTEGER NOT NULL DEFAULT 70,
      applied_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      offered_salary INTEGER,
      time_to_hire_days INTEGER,
      notes TEXT DEFAULT '',
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'System',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_name TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS import_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      target_type TEXT NOT NULL,
      total_rows INTEGER NOT NULL,
      imported_rows INTEGER NOT NULL,
      failed_rows INTEGER NOT NULL,
      status TEXT NOT NULL,
      uploaded_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS report_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_name TEXT NOT NULL,
      format TEXT NOT NULL,
      filters_json TEXT NOT NULL DEFAULT '{}',
      row_count INTEGER NOT NULL DEFAULT 0,
      generated_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export async function initDb() {
  if (initialized) return;
  await runMigrations();
  if (process.env.AUTO_SEED_DEMO !== 'false') {
    await seedIfEmpty();
  }
  initialized = true;
}

export async function seedIfEmpty() {
  const userRow = await queryOne('SELECT COUNT(*) as cnt FROM users');
  if (Number(userRow?.cnt || 0) === 0) {
    const adminPass = process.env.DEMO_ADMIN_PASSWORD || 'TalentIQ@2026';
    const recruiterPass = process.env.DEMO_RECRUITER_PASSWORD || 'Recruit@2026';
    const analystPass = process.env.DEMO_ANALYST_PASSWORD || 'Analyst@2026';

    const insUserSql = `
      INSERT INTO users (name, email, password_hash, role, title, avatar_initials, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await execute(insUserSql, ['Elena Vance', 'admin@talentiq.io', hashPassword(adminPass), 'Admin', 'VP of Talent Strategy', 'EV', 'Active', '2026-01-05T09:00:00Z']);
    await execute(insUserSql, ['Marcus Sterling', 'recruiter@talentiq.io', hashPassword(recruiterPass), 'Recruiter', 'Lead Technical Recruiter', 'MS', 'Active', '2026-01-12T10:30:00Z']);
    await execute(insUserSql, ['Priya Nair', 'analyst@talentiq.io', hashPassword(analystPass), 'Analyst', 'Workforce Analytics Lead', 'PN', 'Active', '2026-01-20T14:15:00Z']);
    await execute(insUserSql, ['Julian Mercer', 'julian@talentiq.io', hashPassword('Viewer@2026'), 'Analyst', 'People Operations Specialist', 'JM', 'Active', '2026-03-04T11:00:00Z']);
  }

  const companyRow = await queryOne('SELECT COUNT(*) as cnt FROM companies');
  if (Number(companyRow?.cnt || 0) === 0) {
    await seedDomainData();
  }
}

export async function resetAndSeed() {
  if (USE_POSTGRES) {
    const conn = await ensureConnection();
    await conn.query(`
      TRUNCATE TABLE applications, jobs, candidates, companies, notifications, audit_logs, import_history, report_history, settings
      RESTART IDENTITY CASCADE;
    `);
  } else {
    const db = await ensureConnection();
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DELETE FROM applications;
      DELETE FROM jobs;
      DELETE FROM candidates;
      DELETE FROM companies;
      DELETE FROM notifications;
      DELETE FROM audit_logs;
      DELETE FROM import_history;
      DELETE FROM report_history;
      DELETE FROM settings;
      DELETE FROM sqlite_sequence WHERE name IN ('applications','jobs','candidates','companies','notifications','audit_logs','import_history','report_history');
      PRAGMA foreign_keys = ON;
    `);
  }
  await seedDomainData();
}

async function seedDomainData() {
  const rng = createRng(20261225);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  const companies = [
    ['Kestrel Cloud Systems', 'Cloud Infrastructure', 'San Francisco, CA', '500–1,000', 'kestrelcloud.example', 'Hannah Cho', 'h.cho@kestrelcloud.example', 'Active', '2026-01-08T09:00:00Z'],
    ['Alderbrook Financial', 'Fintech', 'New York, NY', '1,000–2,500', 'alderbrook.example', 'David Park', 'd.park@alderbrook.example', 'Active', '2026-01-15T09:00:00Z'],
    ['Helios BioLabs', 'Biotechnology', 'Boston, MA', '250–500', 'heliosbio.example', 'Dr. Amara Osei', 'a.osei@heliosbio.example', 'Active', '2026-02-01T09:00:00Z'],
    ['Verve Industrial AI', 'Manufacturing AI', 'Austin, TX', '250–500', 'verveai.example', 'Lukas Weber', 'l.weber@verveai.example', 'Active', '2026-02-10T09:00:00Z'],
    ['Northstar Grid Energy', 'Clean Energy', 'Denver, CO', '500–1,000', 'northstargrid.example', 'Rachel Lind', 'r.lind@northstargrid.example', 'Active', '2026-02-22T09:00:00Z'],
    ['Cinder Design Co.', 'Digital Product', 'Chicago, IL', '100–250', 'cinderdesign.example', 'Sofia Morales', 's.morales@cinderdesign.example', 'Active', '2026-03-03T09:00:00Z'],
    ['Meridian Commerce', 'Enterprise SaaS', 'Seattle, WA', '1,000–2,500', 'meridiancommerce.example', 'Owen Grant', 'o.grant@meridiancommerce.example', 'Active', '2026-03-14T09:00:00Z'],
    ['Bramble Health', 'Digital Health', 'Remote (US)', '100–250', 'bramblehealth.example', 'Nadia Haddad', 'n.haddad@bramblehealth.example', 'Hiring Paused', '2026-04-02T09:00:00Z'],
  ];

  const companyIds = [];
  for (const c of companies) {
    const r = await execute(
      `INSERT INTO companies (name, industry, location, size, website, contact_name, contact_email, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c,
      { returnId: true }
    );
    companyIds.push(r.insertId);
  }

  const jobs = [
    ['Senior Backend Engineer', 0, 'Engineering', 'San Francisco, CA', 'Full-time', 5, 9, 155000, 190000, ['TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'], 3, 'Open', 'B.S. in CS or equivalent; 5+ yrs distributed systems', 'Architect resilient control-plane APIs and event pipelines for multi-region cloud workloads.', '2026-01-20'],
    ['Staff Frontend Architect', 0, 'Engineering', 'Remote (US)', 'Full-time', 7, 12, 175000, 215000, ['React', 'TypeScript', 'GraphQL', 'Design Systems', 'Testing'], 2, 'Open', '7+ yrs frontend architecture; accessible UI systems', 'Lead the design-system engineering practice and performance strategy across core consoles.', '2026-02-05'],
    ['Machine Learning Engineer', 3, 'Data & AI', 'Austin, TX', 'Full-time', 3, 7, 145000, 185000, ['Python', 'PyTorch', 'SQL', 'MLOps', 'Docker'], 3, 'Open', 'M.S. or equivalent production ML experience', 'Build predictive maintenance and anomaly-detection models deployed at industrial edge sites.', '2026-02-14'],
    ['Principal Data Scientist', 1, 'Data & AI', 'New York, NY', 'Full-time', 6, 10, 170000, 220000, ['Python', 'SQL', 'Forecasting', 'Statistics', 'Snowflake'], 2, 'Open', 'Strong econometric or statistical modeling track record', 'Shape credit risk, retention, and workforce forecasting models for executive leadership.', '2026-02-28'],
    ['Analytics Engineer', 6, 'Data & AI', 'Seattle, WA', 'Full-time', 2, 5, 118000, 148000, ['SQL', 'dbt', 'Python', 'Snowflake', 'Tableau'], 2, 'Open', '2+ yrs modern data warehouse modeling', 'Own semantic layers and recruitment/revenue metric governance across BI workspaces.', '2026-03-11'],
    ['Product Manager, Platform', 6, 'Product', 'Seattle, WA', 'Full-time', 4, 8, 140000, 172000, ['Product Strategy', 'SQL', 'A/B Testing', 'Roadmapping', 'Stakeholder Mgmt'], 2, 'Open', '4+ yrs B2B SaaS product management', 'Define roadmap priorities for enterprise workflow automation and reporting modules.', '2026-03-19'],
    ['Senior Product Designer', 5, 'Design', 'Chicago, IL', 'Full-time', 4, 8, 128000, 158000, ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility'], 2, 'Open', 'Portfolio demonstrating complex SaaS product craft', 'Craft calm, editorial-grade interfaces for analytical workflows and executive reporting.', '2026-04-02'],
    ['UX Researcher', 5, 'Design', 'Remote (US)', 'Full-time', 3, 6, 108000, 134000, ['User Research', 'Usability Testing', 'Statistics', 'Workshop Facilitation'], 1, 'Open', '3+ yrs mixed-methods product research', 'Lead discovery interviews and longitudinal usability benchmarks across product squads.', '2026-04-16'],
    ['Cloud Infrastructure Engineer', 4, 'Engineering', 'Denver, CO', 'Full-time', 3, 7, 132000, 162000, ['AWS', 'Terraform', 'Kubernetes', 'Docker', 'Python'], 2, 'Open', 'IaC and Kubernetes production operations', 'Maintain high-availability telemetry ingestion pipelines for distributed grid assets.', '2026-05-01'],
    ['Quantitative Risk Analyst', 1, 'Finance', 'New York, NY', 'Full-time', 2, 5, 115000, 148000, ['SQL', 'Python', 'Financial Modeling', 'Statistics', 'Excel'], 2, 'Open', 'Degree in Finance, Math, Economics, or related', 'Develop scenario models for capital allocation, compensation planning, and liquidity risk.', '2026-05-14'],
    ['FP&A Manager', 4, 'Finance', 'Denver, CO', 'Full-time', 5, 9, 135000, 165000, ['Financial Modeling', 'Forecasting', 'Excel', 'SQL', 'Stakeholder Mgmt'], 1, 'Open', '5+ yrs corporate FP&A; SaaS or energy preferred', 'Partner with engineering and operations leaders on headcount plans and quarterly variance.', '2026-06-03'],
    ['Operations Program Manager', 2, 'Operations', 'Boston, MA', 'Full-time', 4, 8, 112000, 138000, ['Program Mgmt', 'SQL', 'Process Design', 'Stakeholder Mgmt', 'Tableau'], 2, 'Open', '4+ yrs cross-functional operations leadership', 'Coordinate laboratory scaling, vendor SLAs, and onboarding readiness across teams.', '2026-06-18'],
    ['Bioinformatics Software Engineer', 2, 'Engineering', 'Boston, MA', 'Full-time', 3, 6, 134000, 168000, ['Python', 'SQL', 'Docker', 'AWS', 'Data Pipelines'], 2, 'Open', 'Experience with large-scale scientific datasets', 'Develop reproducible assay ingestion workflows and interactive genomic QC tools.', '2026-07-04'],
    ['AI Governance Specialist', 3, 'Operations', 'Austin, TX', 'Full-time', 3, 7, 122000, 152000, ['MLOps', 'Compliance', 'Risk Assessment', 'Python', 'Stakeholder Mgmt'], 1, 'Open', 'Familiarity with model audit frameworks', 'Establish evaluation benchmarks, bias audits, and deployment sign-off standards.', '2026-07-22'],
    ['Growth Product Analyst', 1, 'Product', 'Remote (US)', 'Full-time', 2, 4, 98000, 124000, ['SQL', 'A/B Testing', 'Tableau', 'Python', 'Product Strategy'], 1, 'Closed', '2+ yrs product/funnel experimentation', 'Analyze onboarding conversion cohorts and optimize customer activation pathways.', '2026-03-01'],
    ['Full-Stack Engineer', 7, 'Engineering', 'Remote (US)', 'Full-time', 2, 5, 118000, 146000, ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'], 1, 'Paused', '3+ yrs full-stack web applications', 'Maintain clinician scheduling workflows and secure patient intake portals.', '2026-04-28'],
    ['Workforce Planning Lead', 6, 'Operations', 'Seattle, WA', 'Full-time', 5, 9, 130000, 160000, ['Forecasting', 'SQL', 'Excel', 'Stakeholder Mgmt', 'Tableau'], 1, 'Open', '5+ yrs strategic workforce or talent analytics', 'Align multi-quarter headcount demand with internal mobility and external hiring funnels.', '2026-08-09'],
    ['Design Systems Engineer', 5, 'Design', 'Chicago, IL', 'Contract', 3, 6, 122000, 150000, ['React', 'TypeScript', 'Design Systems', 'Figma', 'Accessibility'], 1, 'Open', 'Bridge design craft and component engineering', 'Build token-driven component libraries and automated visual regression pipelines.', '2026-09-02'],
  ];

  for (const j of jobs) {
    await execute(
      `INSERT INTO jobs (title, company_id, department, location, employment_type, experience_min, experience_max, salary_min, salary_max, required_skills_json, openings, status, eligibility, description, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [j[0], companyIds[j[1]], j[2], j[3], j[4], j[5], j[6], j[7], j[8], JSON.stringify(j[9]), j[10], j[11], j[12], j[13], j[14]]
    );
  }

  const deptSkills = {
    Engineering: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS', 'Docker', 'Kubernetes', 'Terraform', 'GraphQL', 'Python', 'Testing', 'Data Pipelines', 'Design Systems'],
    'Data & AI': ['Python', 'SQL', 'PyTorch', 'MLOps', 'Forecasting', 'Statistics', 'Snowflake', 'dbt', 'Tableau', 'Docker', 'Data Pipelines'],
    Product: ['Product Strategy', 'SQL', 'A/B Testing', 'Roadmapping', 'Stakeholder Mgmt', 'Tableau', 'User Research'],
    Design: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility', 'Usability Testing', 'React', 'TypeScript'],
    Operations: ['Program Mgmt', 'SQL', 'Process Design', 'Stakeholder Mgmt', 'Tableau', 'Compliance', 'Risk Assessment', 'Forecasting', 'Excel'],
    Finance: ['Financial Modeling', 'SQL', 'Python', 'Statistics', 'Excel', 'Forecasting', 'Stakeholder Mgmt'],
  };

  const candidatesSeed = [
    ['Maya Patel', 'Engineering', 'San Francisco, CA', 'Senior Software Engineer', 6.5, 'M.S. Computer Science', 'Referral', 172000],
    ['Liam O’Connor', 'Engineering', 'Remote (US)', 'Frontend Lead', 8.0, 'B.S. Software Engineering', 'LinkedIn', 188000],
    ['Sora Takahashi', 'Data & AI', 'Austin, TX', 'ML Engineer', 4.5, 'M.S. Machine Learning', 'GitHub', 158000],
    ['Aarav Kulkarni', 'Data & AI', 'New York, NY', 'Data Scientist', 6.0, 'M.S. Data Science', 'Direct', 178000],
    ['Clara Lindholm', 'Design', 'Chicago, IL', 'Senior Product Designer', 5.5, 'B.F.A. Interaction Design', 'Referral', 142000],
    ['Daniel Brooks', 'Engineering', 'Denver, CO', 'Site Reliability Engineer', 5.0, 'B.S. Computer Engineering', 'LinkedIn', 146000],
    ['Zara Al-Mansoor', 'Product', 'Seattle, WA', 'Product Manager', 5.5, 'MBA / B.S. CS', 'Referral', 156000],
    ['Ethan Chen', 'Data & AI', 'Seattle, WA', 'Analytics Engineer', 3.5, 'B.S. Statistics', 'Direct', 130000],
    ['Hannah Bergstrom', 'Finance', 'New York, NY', 'Senior Financial Analyst', 4.0, 'B.S. Finance', 'Agency', 129000],
    ['Mateo Silva', 'Operations', 'Boston, MA', 'Program Manager', 6.0, 'M.S. Industrial Eng.', 'LinkedIn', 126000],
    ['Ananya Rao', 'Engineering', 'Boston, MA', 'Bioinformatics Developer', 4.0, 'M.S. Bioinformatics', 'Campus', 148000],
    ['Noah Fitzgerald', 'Design', 'Remote (US)', 'UX Researcher', 4.2, 'M.S. HCI', 'Direct', 118000],
    ['Freya Lindqvist', 'Finance', 'Denver, CO', 'FP&A Lead', 7.0, 'MBA Finance', 'Referral', 149000],
    ['Kieran Walsh', 'Operations', 'Austin, TX', 'AI Compliance Analyst', 4.8, 'J.D. / B.S. Info Systems', 'LinkedIn', 135000],
    ['Mei-Ling Zhou', 'Engineering', 'San Francisco, CA', 'Backend Engineer', 5.2, 'B.S. Computer Science', 'GitHub', 164000],
    ['Omar Farooq', 'Data & AI', 'Remote (US)', 'Senior Data Engineer', 6.8, 'M.S. Computer Science', 'Referral', 168000],
    ['Isabelle Laurent', 'Design', 'Chicago, IL', 'Design Systems Engineer', 4.6, 'B.S. Computer Science', 'GitHub', 136000],
    ['Lucas Meyer', 'Engineering', 'Denver, CO', 'Cloud Engineer', 4.2, 'B.S. Information Tech', 'Direct', 140000],
    ['Rohan Deshmukh', 'Data & AI', 'Austin, TX', 'Applied Scientist', 5.4, 'Ph.D. Physics', 'Campus', 169000],
    ['Camila Herrera', 'Product', 'Remote (US)', 'Product Analyst', 3.0, 'B.S. Economics', 'LinkedIn', 110000],
    ['Sebastian Holm', 'Engineering', 'Seattle, WA', 'Full-Stack Developer', 4.0, 'B.S. Computer Science', 'Direct', 134000],
    ['Aisha Mensah', 'Operations', 'Seattle, WA', 'Workforce Analyst', 5.8, 'M.S. People Analytics', 'Referral', 142000],
    ['Gabriel Costa', 'Engineering', 'San Francisco, CA', 'Staff Platform Engineer', 9.0, 'M.S. Distributed Systems', 'Referral', 198000],
    ['Tessa Novak', 'Design', 'Chicago, IL', 'Product Designer', 3.4, 'B.A. Graphic Design', 'LinkedIn', 114000],
    ['Vikram Joshi', 'Data & AI', 'New York, NY', 'Quantitative Analyst', 4.1, 'M.S. Financial Eng.', 'Direct', 152000],
    ['Elena Popescu', 'Operations', 'Boston, MA', 'Operations Lead', 7.2, 'MBA Operations', 'Agency', 138000],
    ['Samuel Kim', 'Engineering', 'Remote (US)', 'Frontend Engineer', 3.8, 'B.S. Computer Science', 'GitHub', 138000],
    ['Nora Gallagher', 'Finance', 'New York, NY', 'Risk Modeling Analyst', 3.2, 'B.S. Mathematics', 'Campus', 121000],
    ['Tariq Hassan', 'Data & AI', 'Austin, TX', 'MLOps Specialist', 5.0, 'M.S. Computer Eng.', 'LinkedIn', 155000],
    ['Sophie Becker', 'Product', 'Seattle, WA', 'Senior PM', 6.4, 'B.S. Industrial Design', 'Referral', 162000],
    ['Arjun Mehta', 'Engineering', 'Boston, MA', 'Backend Developer', 3.5, 'B.S. Computer Science', 'Campus', 128000],
    ['Chloe Dubois', 'Design', 'Remote (US)', 'Senior UX Researcher', 6.1, 'Ph.D. Cognitive Psych', 'Referral', 132000],
    ['Owen Kowalski', 'Finance', 'Denver, CO', 'Corporate Finance Mgr', 6.0, 'M.S. Accounting', 'Agency', 145000],
    ['Leila Darwish', 'Operations', 'Austin, TX', 'Governance Specialist', 4.2, 'M.S. Cybersecurity', 'Direct', 131000],
    ['Benji Carter', 'Engineering', 'San Francisco, CA', 'TypeScript Engineer', 4.7, 'B.S. Computer Science', 'GitHub', 158000],
    ['Priyanka Verma', 'Data & AI', 'Seattle, WA', 'BI & dbt Engineer', 4.3, 'M.S. Analytics', 'LinkedIn', 136000],
    ['Jonas Richter', 'Engineering', 'Denver, CO', 'DevOps Architect', 7.4, 'B.S. Systems Eng.', 'Referral', 166000],
    ['Mina Alvarez', 'Product', 'New York, NY', 'Technical PM', 4.9, 'B.S. CS', 'Direct', 144000],
    ['Felix Andersen', 'Design', 'Chicago, IL', 'Visual Systems Designer', 5.0, 'B.F.A. Design', 'LinkedIn', 134000],
    ['Grace Okonkwo', 'Operations', 'Seattle, WA', 'HRIS & Planning Lead', 6.5, 'M.S. Org. Psychology', 'Referral', 148000],
    ['Ravi Subramanian', 'Data & AI', 'New York, NY', 'Forecasting Scientist', 7.5, 'Ph.D. Statistics', 'Direct', 194000],
    ['Amelie Girard', 'Finance', 'New York, NY', 'Finance Analyst', 2.8, 'B.S. Economics', 'Campus', 109000],
    ['Caleb Foster', 'Engineering', 'Remote (US)', 'React Engineer', 5.1, 'B.S. Web Engineering', 'LinkedIn', 152000],
    ['Yuki Watanabe', 'Data & AI', 'Boston, MA', 'Computational Biologist', 4.8, 'Ph.D. Comp. Biology', 'Campus', 156000],
    ['Iris Lind', 'Operations', 'Boston, MA', 'Supply Ops Manager', 5.3, 'B.S. Supply Chain', 'Agency', 124000],
    ['Theo Marchand', 'Engineering', 'San Francisco, CA', 'API Engineer', 3.9, 'B.S. Computer Science', 'Direct', 145000],
    ['Sienna Brooks', 'Design', 'Chicago, IL', 'Design Technologist', 4.0, 'B.S. HCI', 'GitHub', 131000],
    ['Dev Malhotra', 'Product', 'Seattle, WA', 'Growth Analyst', 2.6, 'B.S. Data Science', 'Campus', 104000],
  ];

  const candidateRows = [];
  for (let idx = 0; idx < candidatesSeed.length; idx++) {
    const [name, dept, location, role, exp, edu, source, salary] = candidatesSeed[idx];
    const slug = name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.+|\.+$/g, '');
    const email = `${slug}@talentmail.example`;
    const phone = `+1 (${210 + (idx % 70)}) 555-${String(1040 + idx * 17).slice(0, 4)}`;
    const pool = deptSkills[dept];
    const numSkills = 4 + Math.floor(rng() * 3);
    const chosen = new Set();
    while (chosen.size < Math.min(numSkills, pool.length)) {
      chosen.add(pool[Math.floor(rng() * pool.length)]);
    }
    const skills = Array.from(chosen);
    const rating = Number((3.4 + rng() * 1.5).toFixed(1));
    const month = 1 + Math.floor((idx / candidatesSeed.length) * 11);
    const day = 2 + (idx * 7) % 24;
    const createdAt = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T10:00:00Z`;
    const resumeText = `${name} — ${role}\nLocation: ${location}\nEducation: ${edu}\nExperience: ${exp} years\nCore Skills: ${skills.join(', ')}\n\nSummary: Results-driven ${role.toLowerCase()} with ${exp} years delivering measurable outcomes across ${dept.toLowerCase()} initiatives. Experienced with ${skills.slice(0, 3).join(', ')} and cross-functional stakeholder alignment.`;
    const status = idx % 13 === 0 ? 'Archived' : idx % 5 === 0 ? 'Interviewing' : 'Active';
    const r = await execute(
      `INSERT INTO candidates (name, email, phone, location, "current_role", department, experience_years, education, skills_json, resume_text, source, expected_salary, rating, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, phone, location, role, dept, exp, edu, JSON.stringify(skills), resumeText, source, salary, rating, status, createdAt],
      { returnId: true }
    );
    candidateRows.push({ id: r.insertId, dept, exp, skills, salary });
  }

  const jobRows = await queryAll('SELECT id, department, required_skills_json, salary_min, salary_max FROM jobs');
  const stageWeights = [
    ...Array(14).fill('Applied'),
    ...Array(14).fill('Screening'),
    ...Array(15).fill('Interview'),
    ...Array(9).fill('Offer'),
    ...Array(16).fill('Hired'),
    ...Array(10).fill('Rejected'),
  ];
  const notePool = [
    'Strong technical depth during initial portfolio walkthrough.',
    'Aligned closely with hiring manager expectations on system design.',
    'Awaiting final compensation band approval from finance.',
    'Excellent communication; minor gap in cloud infrastructure tooling.',
    'Referred by internal team lead; fast-tracked to panel review.',
    'Panel recommended moving forward with structured case exercise.',
    'Candidate requested remote-first flexibility during offer discussion.',
  ];

  const usedPairs = new Set();
  for (let i = 0; i < 84; i++) {
    const cand = candidateRows[i % candidateRows.length];
    const deptJobs = jobRows.filter((j) => j.department === cand.dept);
    const job = deptJobs.length > 0 && rng() > 0.15 ? pick(deptJobs) : pick(jobRows);
    const pairKey = `${cand.id}-${job.id}`;
    if (usedPairs.has(pairKey)) continue;
    usedPairs.add(pairKey);

    const reqSkills = JSON.parse(job.required_skills_json);
    const overlap = reqSkills.filter((s) => cand.skills.includes(s)).length;
    const rawScore = 46 + (overlap / Math.max(1, reqSkills.length)) * 42 + (rng() * 14 - 4);
    const matchScore = Math.max(38, Math.min(98, Math.round(rawScore)));
    const stage = i < stageWeights.length ? stageWeights[i] : pick(stageWeights);
    const month = 1 + (i % 12);
    const day = 1 + ((i * 5) % 25);
    const appliedAt = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const updDay = Math.min(28, day + 3 + Math.floor(rng() * 8));
    const updatedAt = `2026-${String(month).padStart(2, '0')}-${String(updDay).padStart(2, '0')}`;
    const offeredSalary = stage === 'Offer' || stage === 'Hired'
      ? Math.round((job.salary_min + (job.salary_max - job.salary_min) * (0.35 + rng() * 0.55)) / 500) * 500
      : null;
    const timeToHire = stage === 'Hired'
      ? Math.round(18 + (job.department === 'Engineering' || job.department === 'Data & AI' ? 12 : 4) + rng() * 18)
      : null;

    await execute(
      `INSERT INTO applications (candidate_id, job_id, stage, match_score, applied_at, updated_at, offered_salary, time_to_hire_days, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cand.id, job.id, stage, matchScore, appliedAt, updatedAt, offeredSalary, timeToHire, pick(notePool)]
    );
  }

  const notifSql = `INSERT INTO notifications (title, message, category, is_read, created_at) VALUES (?, ?, ?, ?, ?)`;
  await execute(notifSql, ['Pipeline velocity alert', 'Data & AI time-to-hire averaged 36 days this quarter, 6 days above the portfolio median.', 'Analytics', 0, '2026-12-24T15:30:00Z']);
  await execute(notifSql, ['Offer awaiting signature', 'Maya Patel received an offer for Senior Backend Engineer at Kestrel Cloud Systems.', 'Pipeline', 0, '2026-12-23T11:10:00Z']);
  await execute(notifSql, ['Skill gap report ready', 'Q4 skill demand-versus-supply assessment identified shortages in MLOps and Terraform.', 'Intelligence', 0, '2026-12-21T09:45:00Z']);
  await execute(notifSql, ['CSV batch import completed', 'Imported 48 candidate profiles with zero schema validation errors.', 'Data', 1, '2026-12-18T16:20:00Z']);
  await execute(notifSql, ['Model refresh complete', 'Predictive hiring models were recalibrated on the latest application cohort.', 'ML', 1, '2026-12-15T08:00:00Z']);

  const auditSql = `INSERT INTO audit_logs (user_name, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)`;
  await execute(auditSql, ['Elena Vance', 'Moved stage to Offer', 'Application', 'APP-041', 'Senior Backend Engineer — offered $176,500', '2026-12-23T11:12:00Z']);
  await execute(auditSql, ['Priya Nair', 'Generated report', 'Report', 'RPT-108', 'Executive Recruitment Summary (CSV)', '2026-12-22T14:40:00Z']);
  await execute(auditSql, ['Marcus Sterling', 'Created job posting', 'Job', 'JOB-018', 'Design Systems Engineer at Cinder Design Co.', '2026-12-20T10:15:00Z']);
  await execute(auditSql, ['Elena Vance', 'Updated settings', 'System', 'CFG-001', 'Target time-to-hire SLA set to 30 days', '2026-12-18T09:05:00Z']);
  await execute(auditSql, ['Priya Nair', 'Imported dataset', 'Import', 'IMP-003', 'q4_candidates_batch.csv — 48 rows validated', '2026-12-16T16:18:00Z']);

  const impSql = `INSERT INTO import_history (filename, target_type, total_rows, imported_rows, failed_rows, status, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
  await execute(impSql, ['q4_engineering_candidates.csv', 'candidates', 24, 24, 0, 'Completed', 'Marcus Sterling', '2026-12-12T13:22:00Z']);
  await execute(impSql, ['partner_companies_2026.csv', 'companies', 8, 8, 0, 'Completed', 'Elena Vance', '2026-11-28T09:10:00Z']);
  await execute(impSql, ['open_reqs_autumn.csv', 'jobs', 12, 11, 1, 'Partial', 'Priya Nair', '2026-10-19T15:05:00Z']);

  const rptSql = `INSERT INTO report_history (report_name, format, filters_json, row_count, generated_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`;
  await execute(rptSql, ['Executive Recruitment Summary', 'CSV', '{"period":"2026"}', 81, 'Priya Nair', '2026-12-22T14:40:00Z']);
  await execute(rptSql, ['Skill Gap Matrix Export', 'JSON', '{"scope":"all_departments"}', 37, 'Elena Vance', '2026-12-14T11:30:00Z']);
  await execute(rptSql, ['Candidate Pipeline Roster', 'CSV', '{"stage":"Offer,Hired"}', 25, 'Marcus Sterling', '2026-12-03T16:15:00Z']);

  await upsertSetting('org_name', 'TalentIQ Analytics');
  await upsertSetting('target_time_to_hire', '30');
  await upsertSetting('target_offer_acceptance', '72');
  await upsertSetting('default_currency', 'USD');
  await upsertSetting('fiscal_year', '2026');
  await upsertSetting('synthetic_notice', 'true');
}

export async function logAudit(userName, action, entityType, entityId = '', details = '') {
  try {
    await execute(
      `INSERT INTO audit_logs (user_name, action, entity_type, entity_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userName || 'System', action, entityType, String(entityId), details, new Date().toISOString()]
    );
  } catch {
    // Non-blocking audit log write
  }
}

export async function closeDb() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}
