/**
 * Single source of truth for whether Job Calendar Daily Digest Alerts
 * have working storage, signing secret, and email delivery configured.
 * Never returns ready=true unless ALL three are present.
 */

export function hasEmailProvider(env = process.env) {
  const hasResend = Boolean(env.RESEND_API_KEY && String(env.RESEND_API_KEY).trim());
  const hasSmtp = Boolean(
    env.EMAIL_USER &&
      String(env.EMAIL_USER).trim() &&
      env.EMAIL_PASS &&
      String(env.EMAIL_PASS).trim()
  );
  return { ready: hasResend || hasSmtp, provider: hasResend ? 'resend' : hasSmtp ? 'smtp' : null };
}

export function isAlertsProductionReady(env = process.env) {
  const missing = [];
  if (!env.DATABASE_URL || !String(env.DATABASE_URL).trim()) missing.push('DATABASE_URL');
  if (!env.ALERTS_SIGNING_SECRET || String(env.ALERTS_SIGNING_SECRET).trim().length < 16) {
    missing.push('ALERTS_SIGNING_SECRET');
  }
  const email = hasEmailProvider(env);
  if (!email.ready) missing.push('RESEND_API_KEY (or EMAIL_USER + EMAIL_PASS)');

  return {
    ready: missing.length === 0,
    emailProvider: email.provider,
    missing,
  };
}
