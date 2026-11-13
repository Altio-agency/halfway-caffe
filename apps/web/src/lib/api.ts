// Tiny fetch wrapper. In production the site and the API share one origin, so the base is empty.
// In development set NEXT_PUBLIC_API_URL=http://localhost:4000 (see apps/web/.env.example).
export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public extra: Record<string, unknown> = {}) { super(message); }
}

let csrf = '';
export const setCsrf = (t: string) => { csrf = t; };

async function request<T>(method: string, path: string, body?: unknown, opts: { admin?: boolean; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/${opts.admin ? 'admin' : 'public'}${path}`, { method, headers, credentials: 'include', body: opts.form ?? (body !== undefined ? JSON.stringify(body) : undefined), cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'offline', 'Cannot reach the server');
  }
  const text = await res.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const e = (json as { error?: { code?: string; message?: string } & Record<string, unknown> } | null)?.error;
    const { code, message, ...extra } = e ?? {};
    throw new ApiError(res.status, String(code ?? 'error'), String(message ?? res.statusText), extra);
  }
  return json as T;
}

export const api = {
  get: <T,>(p: string) => request<T>('GET', p),
  post: <T,>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
};
export const admin = {
  get: <T,>(p: string) => request<T>('GET', p, undefined, { admin: true }),
  post: <T,>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}, { admin: true }),
  put: <T,>(p: string, b: unknown) => request<T>('PUT', p, b, { admin: true }),
  patch: <T,>(p: string, b: unknown) => request<T>('PATCH', p, b, { admin: true }),
  del: <T,>(p: string) => request<T>('DELETE', p, undefined, { admin: true }),
  upload: <T,>(p: string, form: FormData) => request<T>('POST', p, undefined, { admin: true, form }),
};

/** Friendly text for an API error, in the visitor's language where we have it. */
export function errText(e: unknown, fallback: string) {
  if (e instanceof ApiError) {
    if (e.code === 'offline') return fallback;
    if (e.status === 429) return e.message;
    return e.message || fallback;
  }
  return fallback;
}
