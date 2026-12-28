/**
 * Safe same-site return-path utilities to prevent open redirects across
 * email login, signup, Google popup/redirect, and email verification flows.
 */

export const DEFAULT_AUTH_REDIRECT = '/dashboard';
export const RETURN_PATH_STORAGE_KEY = 'cs_auth_return_path_v1';

const AUTH_LOOP_PATHS = new Set(['/login', '/login/', '/signup', '/signup/']);

/**
 * Accepts only same-site relative paths starting with a single '/'.
 * Rejects protocol-relative URLs ('//...'), absolute schemes, backslashes,
 * control characters, CR/LF, and auth loop pages.
 */
export function sanitizeReturnPath(raw, fallback = DEFAULT_AUTH_REDIRECT) {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.includes('\\')) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;

  // Reject scheme-like prefixes right after leading slash (e.g. '/javascript:...' or '/https://...')
  const beforeQuery = trimmed.split(/[?#]/, 1)[0];
  if (beforeQuery.includes(':')) return fallback;

  let parsed;
  try {
    parsed = new URL(trimmed, 'https://careerstart.in');
  } catch {
    return fallback;
  }

  if (parsed.origin !== 'https://careerstart.in') return fallback;
  if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) return fallback;
  if (AUTH_LOOP_PATHS.has(parsed.pathname.toLowerCase())) return fallback;

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * Build a /login or /signup URL carrying a safe ?next=<returnPath>.
 */
export function buildAuthUrl(mode, returnPath, extraParams = {}) {
  const base = mode === 'signup' ? '/signup' : '/login';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(extraParams || {})) {
    if (v !== undefined && v !== null && String(v) !== '') {
      params.set(k, String(v));
    }
  }
  const safe = sanitizeReturnPath(returnPath, '');
  if (safe) {
    params.set('next', safe);
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

/**
 * Returns true only when Firebase's authDomain matches the active hostname directly,
 * ensuring signInWithRedirect isn't broken by cross-origin third-party storage partitioning.
 */
export function isAuthDomainSameOrigin(authDomain, currentHostname) {
  if (!authDomain || !currentHostname) return false;
  const ad = String(authDomain).trim().toLowerCase();
  const host = String(currentHostname).trim().toLowerCase();
  if (!ad || !host) return false;
  if (ad === host) return true;
  if (ad.endsWith('.firebaseapp.com') || ad.endsWith('.web.app')) return false;
  return false;
}

export function persistReturnPath(rawPath) {
  if (typeof window === 'undefined') return;
  const safe = sanitizeReturnPath(rawPath, '');
  try {
    if (safe) {
      window.sessionStorage.setItem(RETURN_PATH_STORAGE_KEY, safe);
    } else {
      window.sessionStorage.removeItem(RETURN_PATH_STORAGE_KEY);
    }
  } catch {
    // sessionStorage unavailable (private browsing restrictions)
  }
}

export function readPersistedReturnPath() {
  if (typeof window === 'undefined') return '';
  try {
    return sanitizeReturnPath(window.sessionStorage.getItem(RETURN_PATH_STORAGE_KEY) || '', '');
  } catch {
    return '';
  }
}

export function clearPersistedReturnPath() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RETURN_PATH_STORAGE_KEY);
  } catch {
    // ignore
  }
}
