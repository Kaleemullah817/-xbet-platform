let userToken = null;
let adminToken = null;

const get = (k) => {
  try { return sessionStorage.getItem(k); } catch { return null; }
};
const set = (k, v) => {
  try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch {}
};

export const setUserToken = (t) => { userToken = t; set('xbet_token', t); };
export const setAdminToken = (t) => { adminToken = t; set('xbet_admin_token', t); };
export const getUserToken = () => userToken || get('xbet_token');
export const getAdminToken = () => adminToken || get('xbet_admin_token');
export const clearTokens = () => { userToken = null; adminToken = null; set('xbet_token', null); set('xbet_admin_token', null); };

export function authHeaders(admin = false) {
  const t = admin ? getAdminToken() : getUserToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export async function api(path, { method = 'GET', body, admin = false } = {}) {
  const headers = { ...authHeaders(admin) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
