/**
 * Zero-dependency server-side Firebase ID Token verifier using Node crypto
 * and Google's public securetoken x509 certificates.
 * - Never trusts client-supplied emails or claims.
 * - Enforces RS256 signature, exp, iat, aud (projectId), iss, sub, and email format.
 */

import crypto from 'node:crypto';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLOCK_SKEW_SEC = 60;

let cachedCerts = null; // Record<kid, pem>
let cachedExpiresAtMs = 0;

function decodeBase64UrlToBuffer(input) {
  const padded = String(input).replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

function parseJsonSegment(segment) {
  try {
    return JSON.parse(decodeBase64UrlToBuffer(segment).toString('utf8'));
  } catch {
    return null;
  }
}

function parseMaxAgeMs(cacheControlHeader) {
  if (!cacheControlHeader) return 60 * 60 * 1000;
  const match = String(cacheControlHeader).match(/max-age=(\d+)/i);
  if (!match) return 60 * 60 * 1000;
  const sec = Number(match[1]);
  return Number.isFinite(sec) && sec > 0 ? sec * 1000 : 60 * 60 * 1000;
}

async function fetchGoogleSecureTokenCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedExpiresAtMs) {
    return cachedCerts;
  }
  const res = await fetch(GOOGLE_CERTS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certs (HTTP ${res.status})`);
  }
  const json = await res.json();
  if (!json || typeof json !== 'object') {
    throw new Error('Invalid Firebase public certs payload');
  }
  cachedCerts = json;
  cachedExpiresAtMs = now + parseMaxAgeMs(res.headers.get('cache-control'));
  return cachedCerts;
}

export function extractBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  const match = trimmed.match(/^Bearer\s+(.+)$/i);
  return match && match[1] ? match[1].trim() : null;
}

export async function verifyFirebaseIdToken(idToken, options = {}) {
  const projectId = String(
    options.projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || ''
  ).trim();
  const nowMs = typeof options.nowMs === 'number' ? options.nowMs : Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const fetchCerts = options.fetchCerts || fetchGoogleSecureTokenCerts;

  if (!projectId) {
    return { valid: false, reason: 'missing-project-id' };
  }
  if (!idToken || typeof idToken !== 'string') {
    return { valid: false, reason: 'missing-token' };
  }

  const parts = idToken.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { valid: false, reason: 'malformed-token' };
  }

  const header = parseJsonSegment(parts[0]);
  const payload = parseJsonSegment(parts[1]);
  if (!header || !payload || typeof header !== 'object' || typeof payload !== 'object') {
    return { valid: false, reason: 'invalid-json' };
  }

  if (header.alg !== 'RS256') {
    return { valid: false, reason: 'invalid-alg' };
  }
  if (!header.kid || typeof header.kid !== 'string') {
    return { valid: false, reason: 'missing-kid' };
  }

  // Load certificates (force-refresh once if kid rotated)
  let certs;
  try {
    certs = await fetchCerts(false);
    if (!certs[header.kid] && !options.fetchCerts) {
      certs = await fetchCerts(true);
    }
  } catch {
    return { valid: false, reason: 'certs-unavailable' };
  }

  const certPem = certs?.[header.kid];
  if (!certPem || typeof certPem !== 'string') {
    return { valid: false, reason: 'unknown-kid' };
  }

  // Verify RS256 cryptographic signature
  let sigValid = false;
  try {
    const signedData = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
    const signature = decodeBase64UrlToBuffer(parts[2]);
    sigValid = crypto.verify('RSA-SHA256', signedData, certPem, signature);
  } catch {
    sigValid = false;
  }
  if (!sigValid) {
    return { valid: false, reason: 'invalid-signature' };
  }

  // Validate Firebase ID token claims
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId) {
    return { valid: false, reason: 'invalid-audience' };
  }
  if (payload.iss !== expectedIssuer) {
    return { valid: false, reason: 'invalid-issuer' };
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) {
    return { valid: false, reason: 'invalid-subject' };
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { valid: false, reason: 'token-expired' };
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + CLOCK_SKEW_SEC) {
    return { valid: false, reason: 'invalid-iat' };
  }
  if (payload.auth_time !== undefined && (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + CLOCK_SKEW_SEC)) {
    return { valid: false, reason: 'invalid-auth-time' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email)) {
    return { valid: false, reason: 'missing-email' };
  }

  return {
    valid: true,
    uid: payload.sub,
    email,
    emailVerified: payload.email_verified === true,
  };
}
