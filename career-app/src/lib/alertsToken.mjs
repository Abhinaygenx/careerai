import crypto from 'node:crypto';

function getSecret(overrideSecret) {
  return (
    overrideSecret ||
    process.env.ALERTS_SIGNING_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'dev-only-alerts-secret-change-in-prod'
  );
}

export function signUnsubscribeToken(payload, overrideSecret) {
  const data = Buffer.from(
    JSON.stringify({
      email: String(payload.email || '').trim().toLowerCase(),
      subId: String(payload.subId || ''),
      iat: typeof payload.iat === 'number' ? payload.iat : Date.now(),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret(overrideSecret))
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifyUnsubscribeToken(token, overrideSecret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getSecret(overrideSecret))
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed?.email || typeof parsed.email !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}
