/**
 * Framework-agnostic Alerts API handlers ensuring:
 * 1. Email & email_verified ALWAYS come from the verified Firebase ID token, never the request body.
 * 2. Mismatched body.email is rejected with HTTP 400.
 * 3. Unverified accounts NEVER receive saved preferences, unsubscribe links, direct unsubscribe,
 *    or any hint about whether a subscription already exists (identical responses).
 * 4. Cross-instance DB-backed rate limits & consent checks remain enforced.
 * 5. Zero email addresses logged anywhere.
 */

import { hashPrivacyKey } from './alertsToken.mjs';

const UNVERIFIED_PENDING_RESPONSE = {
  ok: true,
  activated: false,
  pendingConfirmation: true,
  message:
    'Check your inbox to confirm. No changes or daily digests happen until you click the confirmation button.',
};

function sanitizePrefs(body) {
  const region =
    body?.region === 'global' || body?.region === 'Global' ? 'Global' : 'India';
  const level = String(body?.level || 'Interns & 0–1 yr').trim().slice(0, 60);
  const batch = String(body?.batch || '').trim().slice(0, 10) || null;
  const city = String(body?.city || '').trim().slice(0, 60) || null;
  const workMode = String(body?.workMode || 'All').trim().slice(0, 30);
  const skills = (
    Array.isArray(body?.skills) ? body.skills : String(body?.skills || '').split(',')
  )
    .map((s) => String(s || '').trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 15);

  return { region, level, batch, city, workMode, skills };
}

function toPublicSubscription(sub) {
  if (!sub) return null;
  return {
    active: Boolean(sub.active),
    confirmed: Boolean(sub.confirmed),
    region: sub.region || 'India',
    level: sub.level || 'Interns & 0–1 yr',
    batch: sub.batch || '',
    skills: Array.isArray(sub.skills) ? sub.skills : [],
    city: sub.city || '',
    workMode: sub.workMode || 'All',
  };
}

function escapeHtml(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRetryWait(retryAfterMs) {
  const sec = Math.max(1, Math.ceil(Number(retryAfterMs || 0) / 1000));
  if (sec < 60) {
    return `${sec} ${sec === 1 ? 'second' : 'seconds'}`;
  }
  const mins = Math.ceil(sec / 60);
  if (mins < 60) {
    return `${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
  }
  const hours = Math.ceil(mins / 60);
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

async function refundHourlyAllowances(store, hourlyBuckets) {
  if (!store || typeof store.refundRateLimit !== 'function') return;
  await Promise.allSettled(
    hourlyBuckets.map((b) =>
      store.refundRateLimit({ key: b.key, windowStartMs: b.windowStartMs })
    )
  );
}

export async function handleAlertsGet({ runtime, authResult, siteUrl, signToken, nowMs = Date.now() }) {
  if (!runtime?.ready || !runtime?.store) {
    return { status: 200, body: { available: false, signedIn: false } };
  }

  if (!authResult || !authResult.valid) {
    return { status: 200, body: { available: true, signedIn: false } };
  }

  // Requirement #1: Unverified users MUST get the exact same response whether or not a subscription exists!
  if (!authResult.emailVerified) {
    return {
      status: 200,
      body: {
        available: true,
        signedIn: true,
        email: authResult.email,
        emailVerified: false,
      },
    };
  }

  const sub = await runtime.store.getSubscriptionByEmail(authResult.email);
  const unsubToken =
    sub && sub.active
      ? signToken({ subId: sub.id, purpose: 'unsubscribe', iat: nowMs })
      : null;
  const unsubscribeUrl = unsubToken
    ? `${siteUrl.replace(/\/$/, '')}/api/internships/alerts/unsubscribe?token=${encodeURIComponent(unsubToken)}`
    : null;

  return {
    status: 200,
    body: {
      available: true,
      signedIn: true,
      email: authResult.email,
      emailVerified: true,
      subscription: toPublicSubscription(sub),
      unsubscribeUrl,
    },
  };
}

export async function handleAlertsPost({
  runtime,
  authResult,
  body,
  ip = 'unknown',
  siteUrl,
  sendEmail,
  signToken,
  nowMs = Date.now(),
}) {
  if (!runtime?.ready || !runtime?.store) {
    return {
      status: 503,
      body: {
        available: false,
        error: 'Alerts are coming soon. Please check back once alerts are enabled.',
      },
    };
  }

  if (!authResult || !authResult.valid) {
    if (authResult?.reason === 'certs-unavailable') {
      return {
        status: 503,
        body: { error: 'Sign-in verification is temporarily unavailable. Please try again in a moment.' },
      };
    }
    if (authResult?.reason === 'missing-project-id') {
      return {
        status: 503,
        body: { error: 'Sign-in verification is not configured on this server yet.' },
      };
    }
    if (authResult?.reason === 'token-expired') {
      return {
        status: 401,
        body: { error: 'Your sign-in session expired. Please sign in again and retry.' },
      };
    }
    return {
      status: 401,
      body: { error: 'Please sign in to manage job alerts.' },
    };
  }

  // Requirement #2: Reject mismatched body.email with 400 and NEVER read email from the body!
  const rawBodyEmail = body?.email;
  if (rawBodyEmail !== undefined && rawBodyEmail !== null && String(rawBodyEmail).trim() !== '') {
    const normalizedBodyEmail = String(rawBodyEmail).trim().toLowerCase();
    if (normalizedBodyEmail !== authResult.email) {
      return {
        status: 400,
        body: { error: 'Email mismatch: alerts can only be configured for your signed-in account email.' },
      };
    }
  }

  if (body?.consent !== true) {
    return {
      status: 400,
      body: { error: 'Please confirm that you want to receive daily job alert emails.' },
    };
  }

  // Always derive identity & hashes strictly from the verified Firebase token email
  const accountEmail = authResult.email;
  const emailHash = hashPrivacyKey(accountEmail);
  const ipHash = hashPrivacyKey(String(ip || 'unknown'));

  const pairKey = `pair:${ipHash}:${emailHash}`;
  const ipKey = `ip:${ipHash}`;
  const emailKey = `email:${emailHash}`;

  const [rlPair, rlIp, rlEmail] = await Promise.all([
    runtime.store.checkAndConsumeRateLimit({
      key: pairKey,
      limit: 1,
      windowMs: 60 * 1000,
      nowMs,
    }),
    runtime.store.checkAndConsumeRateLimit({
      key: ipKey,
      limit: 5,
      windowMs: 60 * 60 * 1000,
      nowMs,
    }),
    runtime.store.checkAndConsumeRateLimit({
      key: emailKey,
      limit: 3,
      windowMs: 60 * 60 * 1000,
      nowMs,
    }),
  ]);

  if (!rlPair.allowed || !rlIp.allowed || !rlEmail.allowed) {
    // Refund any hourly bucket that WAS incremented by this rejected request so blocked retries don't burn allowance
    const consumedHourly = [];
    if (rlIp.allowed) consumedHourly.push({ key: ipKey, windowStartMs: rlIp.windowStartMs });
    if (rlEmail.allowed) consumedHourly.push({ key: emailKey, windowStartMs: rlEmail.windowStartMs });
    if (consumedHourly.length > 0) {
      await refundHourlyAllowances(runtime.store, consumedHourly);
    }

    const waitCandidates = [
      !rlPair.allowed ? rlPair.retryAfterMs || 0 : 0,
      !rlIp.allowed ? rlIp.retryAfterMs || 0 : 0,
      !rlEmail.allowed ? rlEmail.retryAfterMs || 0 : 0,
    ];
    const retryAfterMs = Math.max(1000, ...waitCandidates);
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
    const waitLabel = formatRetryWait(retryAfterMs);

    return {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSeconds) },
      body: {
        error: `Too many alert requests. Please wait ${waitLabel} before trying again.`,
        retryAfterSeconds,
      },
    };
  }

  // Hourly buckets to refund if a server-side failure (DB error or email outage) occurs.
  // The 60s burst guard (`pairKey`) is intentionally NOT refunded to protect against abuse/retry storms.
  const hourlyBuckets = [
    { key: ipKey, windowStartMs: rlIp.windowStartMs },
    { key: emailKey, windowStartMs: rlEmail.windowStartMs },
  ];

  const prefs = sanitizePrefs(body);
  const cleanSiteUrl = siteUrl.replace(/\/$/, '');

  // Verified account email -> activate / update immediately after consent
  if (authResult.emailVerified) {
    let sub;
    try {
      sub = await runtime.store.upsertVerifiedSubscription({
        email: accountEmail,
        ...prefs,
      });
    } catch (err) {
      await refundHourlyAllowances(runtime.store, hourlyBuckets);
      throw err;
    }
    const unsubToken = signToken({ subId: sub.id, purpose: 'unsubscribe', iat: nowMs });
    const unsubscribeUrl = `${cleanSiteUrl}/api/internships/alerts/unsubscribe?token=${encodeURIComponent(unsubToken)}`;

    return {
      status: 200,
      logSubId: sub.id,
      body: {
        ok: true,
        activated: true,
        pendingConfirmation: false,
        message: 'Daily job alerts are active for your verified account.',
        subscription: toPublicSubscription(sub),
        unsubscribeUrl,
      },
    };
  }

  // Unverified account email -> require double opt-in confirmation email;
  // NEVER reveal whether a subscription already existed!
  let sub;
  try {
    sub = await runtime.store.upsertPendingSubscription({
      email: accountEmail,
      ...prefs,
    });
  } catch (err) {
    await refundHourlyAllowances(runtime.store, hourlyBuckets);
    throw err;
  }

  const confirmToken = signToken({ subId: sub.id, purpose: 'confirm', iat: nowMs });
  const unsubToken = signToken({ subId: sub.id, purpose: 'unsubscribe', iat: nowMs });
  const confirmUrl = `${cleanSiteUrl}/api/internships/alerts/confirm?token=${encodeURIComponent(confirmToken)}`;
  const unsubUrl = `${cleanSiteUrl}/api/internships/alerts/unsubscribe?token=${encodeURIComponent(unsubToken)}`;

  const prefLines = [
    `Region: ${prefs.region}`,
    `Level: ${prefs.level}`,
    prefs.batch ? `Batch: ${prefs.batch}` : null,
    prefs.skills.length > 0 ? `Skills: ${prefs.skills.join(', ')}` : null,
    prefs.city ? `City: ${prefs.city}` : null,
    prefs.workMode !== 'All' ? `Work Mode: ${prefs.workMode}` : null,
  ].filter(Boolean);

  let sent;
  try {
    sent = await sendEmail({
      to: accountEmail,
      subject: 'Confirm your careerstart.in Daily Job Digest',
      unsubscribeUrl: unsubUrl,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#111;line-height:1.55;">
          <h2 style="margin:0 0 10px;">Confirm your email alerts</h2>
          <p style="margin:0 0 12px;">Open the link below and click the confirmation button. No changes or digests happen until you confirm.</p>
          <p style="margin:0 0 18px;">
            <a href="${confirmUrl}" style="display:inline-block;padding:11px 18px;background:#111;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">
              Review &amp; confirm alerts
            </a>
          </p>
          <p style="font-size:13px;color:#374151;margin:0 0 6px;"><strong>Requested preferences:</strong></p>
          <ul style="margin:0 0 16px;padding-left:20px;font-size:13px;color:#374151;">
            ${prefLines.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
          </ul>
          <p style="font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:12px;">
            If you did not request this, you can safely ignore this email — your settings will not change.<br />
            Link expires in 48 hours. <a href="${unsubUrl}" style="color:#111;">Unsubscribe</a>
          </p>
        </div>
      `,
      text: [
        'Confirm your careerstart.in Daily Job Digest (link opens a confirmation button):',
        confirmUrl,
        '',
        'No changes or digests happen until you confirm. Link expires in 48 hours.',
        ...prefLines,
        '',
        `Unsubscribe: ${unsubUrl}`,
      ].join('\n'),
    });
  } catch {
    sent = { accepted: false };
  }

  if (!sent?.accepted) {
    // Email provider outage must NOT burn the user's hourly allowance
    await refundHourlyAllowances(runtime.store, hourlyBuckets);
    return {
      status: 502,
      body: { error: 'Could not send the confirmation email right now. Please try again in a few minutes.' },
    };
  }

  return {
    status: 200,
    logSubId: sub.id,
    body: { ...UNVERIFIED_PENDING_RESPONSE },
  };
}

export async function handleAlertsDelete({ runtime, authResult }) {
  if (!runtime?.ready || !runtime?.store) {
    return { status: 503, body: { error: 'Alerts are coming soon.' } };
  }
  if (!authResult || !authResult.valid) {
    return { status: 401, body: { error: 'Please sign in to unsubscribe.' } };
  }
  // Requirement #1: Only verified accounts may directly unsubscribe or infer subscription state
  if (!authResult.emailVerified) {
    return {
      status: 403,
      body: { error: 'Verify your account email first, or use the unsubscribe link sent to your inbox.' },
    };
  }

  const sub = await runtime.store.getSubscriptionByEmail(authResult.email);
  if (sub && sub.active) {
    await runtime.store.unsubscribe(sub.id);
    return { status: 200, logSubId: sub.id, body: { ok: true, unsubscribed: true } };
  }
  return { status: 200, body: { ok: true, unsubscribed: true } };
}
