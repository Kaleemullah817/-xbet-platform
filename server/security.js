import crypto from 'crypto';

const ADMIN_PIN = process.env.ADMIN_PIN || '777888';
const SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL = 1000 * 60 * 60 * 24 * 7;

function sign(payload) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function issueToken(sub, role = 'user') {
  const body = Buffer.from(JSON.stringify({ sub, role, exp: Date.now() + TOKEN_TTL })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (sign(body) !== sig) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function checkPin(pin) {
  if (typeof pin !== 'string' || pin.length !== ADMIN_PIN.length) return false;
  return crypto.timingSafeEqual(Buffer.from(pin), Buffer.from(ADMIN_PIN));
}

export function bearer(req) {
  const h = req.headers['authorization'] || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

export function requireUser(req, res, next) {
  const data = verifyToken(bearer(req));
  if (!data || data.role !== 'user') return res.status(401).json({ error: 'Login required' });
  req.authUserId = data.sub;
  next();
}

export function requireAdmin(req, res, next) {
  const data = verifyToken(bearer(req));
  if (!data || data.role !== 'admin') return res.status(401).json({ error: 'Admin auth required' });
  next();
}

export function rateLimit({ windowMs = 60000, max = 30 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const rec = hits.get(key);
    if (!rec || now > rec.reset) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    if (++rec.count > max) return res.status(429).json({ error: 'Too many requests, slow down' });
    next();
  };
}

export const adminPin = ADMIN_PIN;
