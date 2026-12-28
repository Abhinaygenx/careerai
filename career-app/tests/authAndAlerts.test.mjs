import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_AUTH_REDIRECT,
  buildAuthUrl,
  isAuthDomainSameOrigin,
  sanitizeReturnPath,
} from '../src/lib/safeRedirect.mjs';
import { extractBearerToken, verifyFirebaseIdToken } from '../src/lib/firebaseVerify.mjs';
import { createMemoryAlertStore } from '../src/lib/alertsStore.mjs';
import {
  formatRetryWait,
  handleAlertsDelete,
  handleAlertsGet,
  handleAlertsPost,
} from '../src/lib/alertsHandler.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ID = 'career-test-project';
const TEST_KID = 'test-kid-1';

// Generate an ephemeral RSA keypair for deterministic RS256 Firebase ID token tests
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const PUBLIC_PEM = publicKey.export({ type: 'spki', format: 'pem' }).toString();

function b64u(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function makeSignedToken(claimsOverrides = {}, headerOverrides = {}, signerKey = privateKey) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid: TEST_KID, ...headerOverrides };
  const payload = {
    aud: PROJECT_ID,
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    sub: 'uid_abc123',
    email: 'Student@Example.com',
    email_verified: true,
    iat: nowSec - 10,
    auth_time: nowSec - 10,
    exp: nowSec + 3600,
    ...claimsOverrides,
  };
  const h = b64u(JSON.stringify(header));
  const p = b64u(JSON.stringify(payload));
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${h}.${p}`), signerKey);
  return `${h}.${p}.${b64u(sig)}`;
}

const fakeFetchCerts = async () => ({ [TEST_KID]: PUBLIC_PEM });
const fakeSignToken = ({ subId, purpose }) => `signed_${purpose}_${subId}`;

test('safeRedirect allows same-site relative paths with filters and tabs', () => {
  assert.equal(
    sanitizeReturnPath('/internships/calendar?tab=fresher&loc=Bengaluru&openAlerts=1'),
    '/internships/calendar?tab=fresher&loc=Bengaluru&openAlerts=1'
  );
  assert.equal(
    sanitizeReturnPath('/ats-checker?mode=pro#results'),
    '/ats-checker?mode=pro#results'
  );
  const loginUrl = buildAuthUrl('login', '/internships/calendar?tab=fresher&openAlerts=1');
  assert.ok(loginUrl.startsWith('/login?next='));
  const parsed = new URL(loginUrl, 'https://careerstart.in');
  assert.equal(
    parsed.searchParams.get('next'),
    '/internships/calendar?tab=fresher&openAlerts=1'
  );
});

test('safeRedirect rejects open redirects and auth loops', () => {
  const bad = [
    '',
    null,
    undefined,
    '//evil.com',
    '//evil.com/path',
    'https://evil.com',
    'http://evil.com/login',
    'javascript:alert(1)',
    '/https://evil.com',
    '/javascript:alert(1)',
    '/\\evil.com',
    '\\\\evil.com',
    '/internships\r\nSet-Cookie: a=1',
    '/login',
    '/login?next=/dashboard',
    '/signup',
    '/signup/',
  ];
  for (const input of bad) {
    assert.equal(sanitizeReturnPath(input), DEFAULT_AUTH_REDIRECT, `should reject ${String(input)}`);
  }
});

test('isAuthDomainSameOrigin rejects cross-origin firebaseapp.com / web.app domains', () => {
  assert.equal(isAuthDomainSameOrigin('careerstart-demo.firebaseapp.com', 'careerstart.in'), false);
  assert.equal(isAuthDomainSameOrigin('careerstart-demo.web.app', 'localhost'), false);
  assert.equal(isAuthDomainSameOrigin('auth.careerstart.in', 'careerstart.in'), false);
  assert.equal(isAuthDomainSameOrigin('careerstart.in', 'careerstart.in'), true);
});

test('verifyFirebaseIdToken validates RS256 token and rejects tampered/invalid tokens', async () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('Basic xyz'), null);

  const validToken = makeSignedToken();
  const ok = await verifyFirebaseIdToken(validToken, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts });
  assert.equal(ok.valid, true);
  assert.equal(ok.email, 'student@example.com');
  assert.equal(ok.emailVerified, true);

  const otherKey = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  const badSig = makeSignedToken({}, {}, otherKey);
  assert.equal((await verifyFirebaseIdToken(badSig, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const wrongAud = makeSignedToken({ aud: 'other-project' });
  assert.equal((await verifyFirebaseIdToken(wrongAud, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const wrongIss = makeSignedToken({ iss: 'https://evil.example.com' });
  assert.equal((await verifyFirebaseIdToken(wrongIss, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const expired = makeSignedToken({ exp: Math.floor(Date.now() / 1000) - 5 });
  assert.equal((await verifyFirebaseIdToken(expired, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const noAlg = makeSignedToken({}, { alg: 'none' });
  assert.equal((await verifyFirebaseIdToken(noAlg, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const unknownKid = makeSignedToken({}, { kid: 'missing-kid' });
  assert.equal((await verifyFirebaseIdToken(unknownKid, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);

  const noEmail = makeSignedToken({ email: '' });
  assert.equal((await verifyFirebaseIdToken(noEmail, { projectId: PROJECT_ID, fetchCerts: fakeFetchCerts })).valid, false);
});

test('Alerts handlers enforce unavailable (503) and signed-out (401) states', async () => {
  const getUnavail = await handleAlertsGet({
    runtime: { ready: false, store: null },
    authResult: null,
    siteUrl: 'https://careerstart.in',
    signToken: fakeSignToken,
  });
  assert.deepEqual(getUnavail.body, { available: false, signedIn: false });

  const postUnavail = await handleAlertsPost({
    runtime: { ready: false, store: null },
    authResult: null,
    body: { consent: true },
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
  });
  assert.equal(postUnavail.status, 503);

  const store = createMemoryAlertStore();
  const runtime = { ready: true, store };
  const getOut = await handleAlertsGet({
    runtime,
    authResult: null,
    siteUrl: 'https://careerstart.in',
    signToken: fakeSignToken,
  });
  assert.deepEqual(getOut.body, { available: true, signedIn: false });

  const postOut = await handleAlertsPost({
    runtime,
    authResult: null,
    body: { consent: true },
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
  });
  assert.equal(postOut.status, 401);

  const delOut = await handleAlertsDelete({ runtime, authResult: null });
  assert.equal(delOut.status, 401);
});

test('Forged body.email mismatch is rejected with 400 and never stored or emailed', async () => {
  const store = createMemoryAlertStore();
  const runtime = { ready: true, store };
  let emailSentCount = 0;

  const res = await handleAlertsPost({
    runtime,
    authResult: { valid: true, uid: 'u1', email: 'alice@example.com', emailVerified: true },
    body: { email: 'victim@example.com', consent: true, skills: 'Python' },
    ip: '1.2.3.4',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => {
      emailSentCount++;
      return { accepted: true };
    },
    signToken: fakeSignToken,
  });

  assert.equal(res.status, 400);
  assert.equal(emailSentCount, 0);
  assert.equal(await store.getSubscriptionByEmail('victim@example.com'), null);
  assert.equal(await store.getSubscriptionByEmail('alice@example.com'), null);
});

test('Verified account activates immediately, loads saved prefs, updates, rate-limits, and unsubscribes', async () => {
  const store = createMemoryAlertStore();
  const runtime = { ready: true, store };
  const auth = { valid: true, uid: 'u2', email: 'verified@example.com', emailVerified: true };
  const now = 1_700_000_000_000;

  const created = await handleAlertsPost({
    runtime,
    authResult: auth,
    body: {
      consent: true,
      region: 'india',
      level: 'Interns & 0–1 yr',
      batch: '2027',
      skills: 'Python, React',
      city: 'Bengaluru',
      workMode: 'Remote',
    },
    ip: '1.1.1.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: now,
  });

  assert.equal(created.status, 200);
  assert.equal(created.body.activated, true);
  assert.equal(created.body.subscription.active, true);
  assert.ok(typeof created.body.unsubscribeUrl === 'string' && created.body.unsubscribeUrl.includes('/unsubscribe?token='));

  // Immediate repeat hits pair rate limit (429)
  const limited = await handleAlertsPost({
    runtime,
    authResult: auth,
    body: { consent: true, skills: 'SQL' },
    ip: '1.1.1.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: now + 5_000,
  });
  assert.equal(limited.status, 429);

  // GET returns saved preferences and unsubscribe link for verified owner
  const loaded = await handleAlertsGet({
    runtime,
    authResult: auth,
    siteUrl: 'https://careerstart.in',
    signToken: fakeSignToken,
    nowMs: now + 61_000,
  });
  assert.equal(loaded.body.emailVerified, true);
  assert.deepEqual(loaded.body.subscription.skills, ['Python', 'React']);
  assert.equal(loaded.body.subscription.city, 'Bengaluru');
  assert.ok(loaded.body.unsubscribeUrl);

  // After rate window, updating prefs works cleanly
  const updated = await handleAlertsPost({
    runtime,
    authResult: auth,
    body: { consent: true, city: 'Hyderabad', skills: 'TypeScript', workMode: 'Hybrid' },
    ip: '1.1.1.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: now + 65_000,
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.subscription.city, 'Hyderabad');
  assert.deepEqual(updated.body.subscription.skills, ['TypeScript']);

  // Direct unsubscribe works for verified owner
  const unsub = await handleAlertsDelete({ runtime, authResult: auth });
  assert.equal(unsub.status, 200);
  const afterUnsub = await store.getSubscriptionByEmail('verified@example.com');
  assert.equal(afterUnsub.active, false);
});

test('Unverified account gets IDENTICAL responses whether or not a subscription exists (no enumeration)', async () => {
  const storeA = createMemoryAlertStore(); // NO existing subscription
  const storeB = createMemoryAlertStore(); // HAS an active confirmed subscription

  await storeB.upsertVerifiedSubscription({
    email: 'owner@example.com',
    region: 'India',
    level: 'Interns & 0–1 yr',
    batch: '2026',
    skills: ['Go', 'Docker'],
    city: 'Mumbai',
    workMode: 'On-site',
  });

  const unverifiedAuth = { valid: true, uid: 'u3', email: 'owner@example.com', emailVerified: false };
  const now = 1_700_000_000_000;

  // GET must be byte-for-byte identical with no saved prefs or unsubscribeUrl
  const getA = await handleAlertsGet({
    runtime: { ready: true, store: storeA },
    authResult: unverifiedAuth,
    siteUrl: 'https://careerstart.in',
    signToken: fakeSignToken,
    nowMs: now,
  });
  const getB = await handleAlertsGet({
    runtime: { ready: true, store: storeB },
    authResult: unverifiedAuth,
    siteUrl: 'https://careerstart.in',
    signToken: fakeSignToken,
    nowMs: now,
  });
  assert.deepEqual(getA, getB);
  assert.equal('subscription' in getB.body, false);
  assert.equal('unsubscribeUrl' in getB.body, false);

  // POST must be byte-for-byte identical, require confirmation email, and leave existing live prefs untouched
  const sentTo = [];
  const sendEmail = async (msg) => {
    sentTo.push(msg.to);
    return { accepted: true };
  };

  const postA = await handleAlertsPost({
    runtime: { ready: true, store: storeA },
    authResult: unverifiedAuth,
    body: { consent: true, city: 'Delhi', skills: 'Rust' },
    ip: '9.9.9.9',
    siteUrl: 'https://careerstart.in',
    sendEmail,
    signToken: fakeSignToken,
    nowMs: now,
  });
  const postB = await handleAlertsPost({
    runtime: { ready: true, store: storeB },
    authResult: unverifiedAuth,
    body: { consent: true, city: 'Delhi', skills: 'Rust' },
    ip: '9.9.9.9',
    siteUrl: 'https://careerstart.in',
    sendEmail,
    signToken: fakeSignToken,
    nowMs: now,
  });

  assert.equal(postA.status, 200);
  assert.equal(postB.status, 200);
  assert.deepEqual(postA.body, postB.body);
  assert.equal(postA.body.activated, false);
  assert.equal(postA.body.pendingConfirmation, true);
  assert.equal('subscription' in postB.body, false);
  assert.equal('unsubscribeUrl' in postB.body, false);
  assert.deepEqual(sentTo, ['owner@example.com', 'owner@example.com']);

  // New unverified account stays inactive/unconfirmed
  const recA = await storeA.getSubscriptionByEmail('owner@example.com');
  assert.equal(recA.active, false);
  assert.equal(recA.confirmed, false);

  // Existing subscription's live prefs stay UNTOUCHED until POST confirm
  const recB = await storeB.getSubscriptionByEmail('owner@example.com');
  assert.equal(recB.city, 'Mumbai');
  assert.deepEqual(recB.skills, ['Go', 'Docker']);
  assert.equal(recB.pendingPrefs.city, 'Delhi');

  // DELETE must be identically rejected with 403 and must NOT unsubscribe existing subscription
  const delA = await handleAlertsDelete({ runtime: { ready: true, store: storeA }, authResult: unverifiedAuth });
  const delB = await handleAlertsDelete({ runtime: { ready: true, store: storeB }, authResult: unverifiedAuth });
  assert.equal(delA.status, 403);
  assert.deepEqual(delA, delB);
  assert.equal((await storeB.getSubscriptionByEmail('owner@example.com')).active, true);
});

test('Alerts handlers distinguish expired token (401) and certs-unavailable (503)', async () => {
  const store = createMemoryAlertStore();
  const runtime = { ready: true, store };

  const expired = await handleAlertsPost({
    runtime,
    authResult: { valid: false, reason: 'token-expired' },
    body: { consent: true },
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
  });
  assert.equal(expired.status, 401);
  assert.match(expired.body.error, /expired/i);

  const certsDown = await handleAlertsPost({
    runtime,
    authResult: { valid: false, reason: 'certs-unavailable' },
    body: { consent: true },
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
  });
  assert.equal(certsDown.status, 503);
  assert.match(certsDown.body.error, /temporarily unavailable/i);
});

test('Rate limiting shows Retry-After + wait duration, and server failures refund hourly allowance without dropping burst protection', async () => {
  assert.equal(formatRetryWait(1000), '1 second');
  assert.equal(formatRetryWait(45_000), '45 seconds');
  assert.equal(formatRetryWait(60_000), '1 minute');
  assert.equal(formatRetryWait(12 * 60_000), '12 minutes');
  assert.equal(formatRetryWait(3600_000), '1 hour');

  const store = createMemoryAlertStore();
  const runtime = { ready: true, store };
  const unverified = { valid: true, uid: 'u-rl', email: 'retryuser@example.com', emailVerified: false };
  const t0 = 1_700_000_000_000;

  // 1) Email provider rejects (502) -> hourly quota must be refunded, 60s burst guard still active
  const failReject = await handleAlertsPost({
    runtime,
    authResult: unverified,
    body: { consent: true },
    ip: '10.0.0.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: false }),
    signToken: fakeSignToken,
    nowMs: t0,
  });
  assert.equal(failReject.status, 502);

  // Immediate retry at +5s hits the 60s burst guard with Retry-After: 55
  const burstBlocked = await handleAlertsPost({
    runtime,
    authResult: unverified,
    body: { consent: true },
    ip: '10.0.0.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: t0 + 5_000,
  });
  assert.equal(burstBlocked.status, 429);
  assert.equal(burstBlocked.headers['Retry-After'], '55');
  assert.equal(burstBlocked.body.retryAfterSeconds, 55);
  assert.match(burstBlocked.body.error, /55 seconds/);

  // 2) Email provider throws (502) after burst window -> still refunded
  const failThrow = await handleAlertsPost({
    runtime,
    authResult: unverified,
    body: { consent: true },
    ip: '10.0.0.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => {
      throw new Error('SMTP down');
    },
    signToken: fakeSignToken,
    nowMs: t0 + 61_000,
  });
  assert.equal(failThrow.status, 502);

  // 3) User still has their FULL 3/hr email allowance after the two server failures!
  for (let i = 0; i < 3; i++) {
    const ok = await handleAlertsPost({
      runtime,
      authResult: unverified,
      body: { consent: true },
      ip: '10.0.0.1',
      siteUrl: 'https://careerstart.in',
      sendEmail: async () => ({ accepted: true }),
      signToken: fakeSignToken,
      nowMs: t0 + (2 + i) * 65_000,
    });
    assert.equal(ok.status, 200, `attempt ${i + 1} should still be allowed`);
  }

  // 4) 4th genuine request in the same hour hits hourly email cap with minute wait time
  const hourlyBlocked = await handleAlertsPost({
    runtime,
    authResult: unverified,
    body: { consent: true },
    ip: '10.0.0.1',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: t0 + 5 * 65_000,
  });
  assert.equal(hourlyBlocked.status, 429);
  assert.ok(Number(hourlyBlocked.headers['Retry-After']) > 3000);
  assert.match(hourlyBlocked.body.error, /minute|hour/);
});

test('DB write failure refunds hourly allowance while keeping 60s burst guard', async () => {
  const baseStore = createMemoryAlertStore();
  let failWrites = true;
  const flakyStore = {
    ...baseStore,
    async upsertVerifiedSubscription(data) {
      if (failWrites) throw new Error('DB blip');
      return baseStore.upsertVerifiedSubscription(data);
    },
  };
  const runtime = { ready: true, store: flakyStore };
  const auth = { valid: true, uid: 'u-db', email: 'dbuser@example.com', emailVerified: true };
  const t0 = 1_700_000_000_000;

  await assert.rejects(
    () =>
      handleAlertsPost({
        runtime,
        authResult: auth,
        body: { consent: true },
        ip: '10.0.0.2',
        siteUrl: 'https://careerstart.in',
        sendEmail: async () => ({ accepted: true }),
        signToken: fakeSignToken,
        nowMs: t0,
      }),
    /DB blip/
  );

  // Immediate retry still blocked by 60s burst guard
  const burst = await handleAlertsPost({
    runtime,
    authResult: auth,
    body: { consent: true },
    ip: '10.0.0.2',
    siteUrl: 'https://careerstart.in',
    sendEmail: async () => ({ accepted: true }),
    signToken: fakeSignToken,
    nowMs: t0 + 10_000,
  });
  assert.equal(burst.status, 429);
  assert.equal(burst.headers['Retry-After'], '50');

  // After DB recovers, all 3 hourly slots are still available
  failWrites = false;
  for (let i = 0; i < 3; i++) {
    const ok = await handleAlertsPost({
      runtime,
      authResult: auth,
      body: { consent: true },
      ip: '10.0.0.2',
      siteUrl: 'https://careerstart.in',
      sendEmail: async () => ({ accepted: true }),
      signToken: fakeSignToken,
      nowMs: t0 + (1 + i) * 65_000,
    });
    assert.equal(ok.status, 200);
  }
});

test('refundRateLimit ignores stale windowStartMs after window reset', async () => {
  const store = createMemoryAlertStore();
  const r1 = await store.checkAndConsumeRateLimit({ key: 'k1', limit: 3, windowMs: 1000, nowMs: 100 });
  const r2 = await store.checkAndConsumeRateLimit({ key: 'k1', limit: 3, windowMs: 1000, nowMs: 2000 });
  const stale = await store.refundRateLimit({ key: 'k1', windowStartMs: r1.windowStartMs });
  assert.equal(stale.refunded, false);
  const current = await store.refundRateLimit({ key: 'k1', windowStartMs: r2.windowStartMs });
  assert.equal(current.refunded, true);
  assert.equal(current.count, 0);
});

test('siteConfig keeps production alert links on https://careerstart.in and allows localhost only in dev', async () => {
  const src = await fs.readFile(path.resolve(__dirname, '../src/lib/siteConfig.ts'), 'utf8');
  assert.match(src, /export function getAlertSiteUrl/);
  assert.match(src, /process\.env\.NODE_ENV === 'production'/);
  assert.match(src, /return CANONICAL_SITE_URL/);
});
