// Thin API layer: JWT stored in localStorage, one automatic refresh on 401.
const BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
const KEY = "rt_auth";

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (a) => { try { a ? localStorage.setItem(KEY, JSON.stringify(a)) : localStorage.removeItem(KEY); } catch { /* private mode */ } };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

function message(data) {
  if (!data) return "Request failed";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  return Object.entries(data).map(([k, v]) => `${k}: ${[].concat(v).join(" ")}`).join(" | ");
}

async function raw(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("Cannot reach the server", 0);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(message(data), res.status);
  return data;
}

async function refresh() {
  const a = read();
  if (!a.refresh) return false;
  try {
    const d = await raw("/auth/token/refresh/", { method: "POST", body: { refresh: a.refresh } });
    write({ ...a, access: d.access });
    return true;
  } catch { write(null); return false; }
}

async function call(path, opts = {}) {
  const a = read();
  try {
    return await raw(path, { ...opts, token: a.access });
  } catch (e) {
    if (e.status === 401 && a.access) {
      if (await refresh()) return raw(path, { ...opts, token: read().access });
      return raw(path, opts); // stale login: retry as a guest so public pages keep working
    }
    throw e;
  }
}

export const api = {
  async login(username, password) {
    const d = await raw("/auth/token/", { method: "POST", body: { username, password } });
    write({ access: d.access, refresh: d.refresh });
    return call("/me/");
  },
  logout: () => write(null),
  async restore() {
    if (!read().access) return null;
    try { return await call("/me/"); } catch { write(null); return null; }
  },
  register: (payload) => raw("/auth/register/", { method: "POST", body: payload }),
  shops: () => call("/shops/"),
  shop: (id) => call(`/shops/${id}/`),
  setStock: (id, item, quantity) => call(`/shops/${id}/stock/${item}/`, { method: "PATCH", body: { quantity } }),
  setLevel: (id, level) => call(`/shops/${id}/queue/`, { method: "PATCH", body: { level } }),
  callNext: (id) => call(`/shops/${id}/queue/call-next/`, { method: "POST" }),
  resetQueue: (id) => call(`/shops/${id}/queue/reset/`, { method: "POST" }),
  takeToken: (id) => call(`/shops/${id}/token/`, { method: "POST" }),
  toggleAlert: (id, item) => call(`/shops/${id}/alerts/`, { method: "POST", body: { item } }),
  myTokens: () => call("/me/tokens/"),
  myAlerts: () => call("/me/alerts/"),
  complain: (shop, text) => call("/complaints/", { method: "POST", body: { shop, text } }),
};
