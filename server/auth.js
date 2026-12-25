import crypto from 'node:crypto';
import { execute, queryOne, verifyPassword, hashPassword } from './db.js';

const IS_PROD = process.env.NODE_ENV === 'production';
const CONFIGURED_SECRET =
  process.env.JWT_SECRET_KEY ||
  process.env.SECRET_KEY ||
  process.env.TALENTIQ_SECRET ||
  '';

if (IS_PROD && !CONFIGURED_SECRET) {
  console.error('[auth] WARNING: JWT_SECRET_KEY / SECRET_KEY is not set in production. Generating ephemeral runtime secret.');
}

const TOKEN_SECRET = CONFIGURED_SECRET || (IS_PROD ? crypto.randomBytes(32).toString('hex') : 'talentiq-dev-secret-local-only');

function base64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    })
  );
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto
      .createHmac('sha256', TOKEN_SECRET)
      .update(`${header}.${body}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    title: row.title,
    avatar_initials: row.avatar_initials,
    status: row.status,
    created_at: row.created_at,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }
    const user = await queryOne('SELECT * FROM users WHERE id = ?', [payload.sub]);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Insufficient permissions. Requires role: ${roles.join(' or ')}.` });
    }
    next();
  };
}

export function blockInReadOnlyDemo(_req, res, next) {
  if (process.env.READ_ONLY_DEMO === 'true') {
    return res.status(403).json({
      error: 'Destructive modifications are disabled in the public demonstration environment.',
    });
  }
  next();
}

export async function authenticateUser(email, password) {
  const row = await queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [String(email || '').trim()]);
  if (!row || !verifyPassword(String(password || ''), row.password_hash)) {
    return null;
  }
  const user = sanitizeUser(row);
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  return { user, token };
}

export async function registerUser({ name, email, password, title }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const existing = await queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }
  const cleanName = String(name || '').trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] || 'T') + (parts[1]?.[0] || parts[0]?.[1] || 'Q')).toUpperCase();
  const createdAt = new Date().toISOString();
  const r = await execute(
    `INSERT INTO users (name, email, password_hash, role, title, avatar_initials, status, created_at)
     VALUES (?, ?, ?, 'Analyst', ?, ?, 'Active', ?)`,
    [cleanName, cleanEmail, hashPassword(password), title || 'Talent Analyst', initials, createdAt],
    { returnId: true }
  );
  const row = await queryOne('SELECT * FROM users WHERE id = ?', [r.insertId]);
  const user = sanitizeUser(row);
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  return { user, token };
}
