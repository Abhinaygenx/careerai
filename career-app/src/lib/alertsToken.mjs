import crypto from 'node:crypto';

const DEFAULT_CONFIRM_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

function getSecret(overrideSecret) {
  if (overrideSecret) return overrideSecret;
  const envSecret = process.env.ALERTS_SIGNING_SECRET || process.env.NEXTAUTH_SECRET;
  if (envSecret && envSecret.trim().length >= 16) return envSecret.trim();
  // Fail closed in production so tokens can never be forged with a fallback secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ALERTS_SIGNING_SECRET is not configured');
  }
  return 'dev-only-alerts-secret-change-in-prod';
}

/**
 * Signs a purpose-scoped HMAC-SHA256 token ("confirm" | "preferences" | "unsubscribe").
 */
export function signAlertToken(payload, overrideSecret) {
  const purpose = String(payload.purpose || 'unsubscribe');
  const iat = typeof payload.iat === 'number' ? payload.iat : Date.now();
  const body = {
    subId: String(payload.subId || ''),
    purpose,
    iat,
    ...(payload.exp ? { exp: payload.exp } : purpose === 'confirm' ? { exp: iat + DEFAULT_CONFIRM_TTL_MS } : {}),
    // Keep email optional inside token payload only when needed by legacy unsubscribe tokens
    ...(payload.email ? { email: String(payload.email).trim().toLowerCase() } : {}),
  };
  const data = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret(overrideSecret))
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

/**
 * Verifies signature, expiration, and expected purpose using constant-time comparison.
 */
export function verifyAlertToken(token, { expectedPurpose = null, nowMs = Date.now(), overrideSecret = null } = {}) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  let secret;
  try {
    secret = getSecret(overrideSecret);
  } catch {
    return null;
  }
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp === 'number' && nowMs > parsed.exp) return null;
    if (expectedPurpose) {
      const tokenPurpose = parsed.purpose || 'unsubscribe';
      if (tokenPurpose !== expectedPurpose) return null;
    }
    if (!parsed.subId && !parsed.email) return null;
    return {
      subId: String(parsed.subId || ''),
      email: parsed.email ? String(parsed.email).toLowerCase() : undefined,
      purpose: parsed.purpose || 'unsubscribe',
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

// Backwards-compatible wrappers for existing tests & callers
export function signUnsubscribeToken(payload, overrideSecret) {
  return signAlertToken({ ...payload, purpose: 'unsubscribe' }, overrideSecret);
}

export function verifyUnsubscribeToken(token, overrideSecret) {
  const res = verifyAlertToken(token, { expectedPurpose: 'unsubscribe', overrideSecret });
  if (!res || (!res.email && !res.subId)) return null;
  return res;
}

/**
 * One-way SHA-256 hash used for rate-limit keys so raw emails / IPs are never logged or kept in memory.
 */
export function hashPrivacyKey(value) {
  return crypto.createHash('sha256').update(String(value || '').trim().toLowerCase()).digest('hex').slice(0, 24);
}
