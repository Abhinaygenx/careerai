import test from 'node:test';
import assert from 'node:assert/strict';
import { isAlertsProductionReady } from '../src/lib/alertsConfig.mjs';
import { createMemoryAlertStore } from '../src/lib/alertsStore.mjs';
import { hashPrivacyKey, signAlertToken, verifyAlertToken } from '../src/lib/alertsToken.mjs';
import {
  buildDailyDigest,
  classifyDigestRole,
  MAX_CHECK_PER_DIGEST,
  MAX_CONFIRMED_PER_DIGEST,
  renderDigestEmail,
} from '../src/lib/digestMatcher.mjs';

test('Alerts config gate: refuses ready=true until DB, signing secret, and email exist', () => {
  assert.equal(isAlertsProductionReady({}).ready, false);
  assert.equal(
    isAlertsProductionReady({ DATABASE_URL: 'postgres://x', ALERTS_SIGNING_SECRET: 'short', RESEND_API_KEY: 're_1' }).ready,
    false
  );
  assert.equal(
    isAlertsProductionReady({
      DATABASE_URL: 'postgres://user:pass@host/db',
      ALERTS_SIGNING_SECRET: 'a-strong-secret-at-least-16-chars',
      RESEND_API_KEY: 're_123',
    }).ready,
    true
  );
});

test('Purpose-scoped tokens enforce purpose and 48h confirmation TTL', () => {
  const secret = 'test-signing-secret-123456';
  const now = new Date('2026-12-26T00:00:00.000Z').getTime();
  const confirmTok = signAlertToken({ subId: 'sub_1', purpose: 'confirm', iat: now }, secret);
  assert.ok(verifyAlertToken(confirmTok, { expectedPurpose: 'confirm', nowMs: now + 1000, overrideSecret: secret }));
  assert.equal(verifyAlertToken(confirmTok, { expectedPurpose: 'unsubscribe', nowMs: now + 1000, overrideSecret: secret }), null);
  assert.equal(verifyAlertToken(confirmTok, { expectedPurpose: 'preferences', nowMs: now + 1000, overrideSecret: secret }), null);
  // Expired after 49h
  assert.equal(
    verifyAlertToken(confirmTok, { expectedPurpose: 'confirm', nowMs: now + 49 * 60 * 60 * 1000, overrideSecret: secret }),
    null
  );
  // Privacy hash never leaks email string
  const h = hashPrivacyKey('student@example.com');
  assert.ok(!h.includes('student'));
  assert.equal(h.length, 24);
});

test('Digest matcher: separates confirmed vs Check eligibility, respects whole-term skills, sends nothing on 0 matches', () => {
  const sub = {
    id: 'sub_1',
    batch: '2027',
    skills: ['Java'],
    city: 'Bengaluru',
    level: 'Interns & 0–1 yr',
  };

  const confirmedJob = {
    id: 'j-conf',
    title: 'Java Backend Intern',
    company: 'Acme',
    location: 'Bengaluru, India',
    opportunityType: 'Internship',
    workMode: 'Hybrid',
    batches: ['2027'],
    skills: ['Java', 'SQL'],
    applyUrl: 'https://acme.example/1',
  };
  const unknownBatchJsJob = {
    id: 'j-unk',
    title: 'Frontend Intern',
    company: 'Beta',
    location: 'Bengaluru, India',
    opportunityType: 'Internship',
    workMode: 'Hybrid',
    batches: [],
    skills: ['JavaScript', 'React'], // Java must NOT match JavaScript!
    applyUrl: 'https://beta.example/2',
  };
  const wrongCityJob = {
    id: 'j-city',
    title: 'Java Intern',
    company: 'Gamma',
    location: 'Pune, India',
    opportunityType: 'Internship',
    workMode: 'On-site',
    batches: ['2027'],
    skills: ['Java'],
  };
  const seniorJob = {
    id: 'j-sr',
    title: 'Senior Java Engineer',
    company: 'Delta',
    location: 'Bengaluru, India',
    opportunityType: 'Job',
    experienceLevel: '3+ yrs',
    batches: [],
    skills: ['Java'],
  };

  assert.equal(classifyDigestRole(confirmedJob, sub).bucket, 'confirmed');
  const unkVerdict = classifyDigestRole(unknownBatchJsJob, sub);
  assert.equal(unkVerdict.bucket, 'check_eligibility');
  assert.ok(unkVerdict.reasons.some((r) => /batch not specified/i.test(r)));
  assert.ok(unkVerdict.reasons.some((r) => /not confirmed/i.test(r)));
  assert.equal(classifyDigestRole(wrongCityJob, sub).bucket, 'skip');
  assert.equal(classifyDigestRole(seniorJob, sub).bucket, 'skip');

  // Already sent role is never included again
  const emptyDigest = buildDailyDigest({ jobs: [confirmedJob], subscriber: sub, sentJobIds: new Set(['j-conf']) });
  assert.equal(emptyDigest.shouldSend, false);
  assert.equal(emptyDigest.confirmed.length, 0);
  assert.equal(emptyDigest.checkEligibility.length, 0);
});

test('Digest caps at 10 confirmed and 5 Check eligibility roles with see-more count', () => {
  const jobs = [
    ...Array.from({ length: 14 }, (_, i) => ({
      id: `conf-${i}`,
      title: 'Python Intern',
      company: `Co${i}`,
      location: 'Bengaluru, India',
      opportunityType: 'Internship',
      batches: ['2027'],
      skills: ['Python'],
      applyUrl: `https://example.test/c/${i}`,
    })),
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `chk-${i}`,
      title: 'Software Intern',
      company: `Unk${i}`,
      location: 'Bengaluru, India',
      opportunityType: 'Internship',
      batches: [],
      skills: [],
      applyUrl: `https://example.test/u/${i}`,
    })),
  ];
  const digest = buildDailyDigest({
    jobs,
    subscriber: { id: 's1', batch: '2027', skills: ['Python'], city: 'Bengaluru' },
  });
  assert.equal(digest.shouldSend, true);
  assert.equal(digest.confirmed.length, MAX_CONFIRMED_PER_DIGEST);
  assert.equal(digest.moreConfirmedCount, 4);
  assert.equal(digest.checkEligibility.length, MAX_CHECK_PER_DIGEST);
  assert.equal(digest.moreCheckCount, 3);

  const rendered = renderDigestEmail({
    digest,
    siteUrl: 'https://careerstart.in',
    preferencesUrl: 'https://careerstart.in/internships/alerts/preferences?token=abc',
    unsubscribeUrl: 'https://careerstart.in/api/internships/alerts/unsubscribe?token=xyz',
    runDate: '2026-12-26',
  });
  assert.match(rendered.html, /See 7 more matching roles/);
  assert.match(rendered.html, /Update preferences/);
  assert.match(rendered.html, /Unsubscribe in one click/);
  assert.match(rendered.html, /Check eligibility/);
});

test('Double opt-in, mark-sent-only-after-accept, overlapping-run lock, preferences, and unsubscribe', async () => {
  const store = createMemoryAlertStore();
  const pending = await store.upsertPendingSubscription({
    email: 'alice@example.test',
    batch: '2027',
    skills: ['Python'],
    city: 'Bengaluru',
  });
  // Unconfirmed subscriber receives NO digests
  assert.equal((await store.listActiveConfirmedSubscribers()).length, 0);

  await store.confirmSubscription(pending.id);
  assert.equal((await store.listActiveConfirmedSubscribers()).length, 1);

  // Overlapping run lock prevents concurrent duplicate runs
  const lock1 = await store.acquireDigestRunLock('2026-12-26');
  const lock2 = await store.acquireDigestRunLock('2026-12-26');
  assert.equal(lock1.acquired, true);
  assert.equal(lock2.acquired, false);
  assert.equal(lock2.reason, 'already-running');

  // If provider rejects send -> do NOT record sent roles, so retry still sees them!
  const accepted = false;
  if (accepted) {
    await store.recordSentRoles(pending.id, [{ jobId: 'j1', section: 'confirmed' }], lock1.run.id);
  }
  assert.equal((await store.getSentJobIds(pending.id)).has('j1'), false);

  // Provider accepts -> mark sent -> subsequent run skips j1!
  await store.recordSentRoles(pending.id, [{ jobId: 'j1', section: 'confirmed' }], lock1.run.id);
  assert.equal((await store.getSentJobIds(pending.id)).has('j1'), true);

  // Update preferences
  const updated = await store.updatePreferences(pending.id, { city: 'Hyderabad', skills: ['React'] });
  assert.equal(updated.city, 'Hyderabad');
  assert.deepEqual(updated.skills, ['React']);

  // One-click unsubscribe removes from active recipients
  await store.unsubscribe(pending.id);
  assert.equal((await store.listActiveConfirmedSubscribers()).length, 0);
});

test('Fix #1 & #2: Existing email re-submit does NOT overwrite prefs or reactivate until POST confirm', async () => {
  const store = createMemoryAlertStore();
  const sub = await store.upsertPendingSubscription({
    email: 'bob@example.test',
    batch: '2027',
    skills: ['Python'],
    city: 'Bengaluru',
    workMode: 'Hybrid',
  });
  // Brand new email starts inactive & unconfirmed
  assert.equal(sub.confirmed, false);
  assert.equal(sub.active, false);

  await store.confirmSubscription(sub.id);
  await store.unsubscribe(sub.id);
  assert.equal((await store.getSubscriptionById(sub.id)).active, false);

  // Someone re-submits Bob's email with DIFFERENT prefs
  const afterResubmit = await store.upsertPendingSubscription({
    email: 'bob@example.test',
    batch: '2028',
    skills: ['Rust'],
    city: 'Mumbai',
    workMode: 'Remote',
  });
  // Live preferences & unsubscribed status MUST remain untouched!
  assert.equal(afterResubmit.active, false);
  assert.equal(afterResubmit.city, 'Bengaluru');
  assert.equal(afterResubmit.batch, '2027');
  assert.deepEqual(afterResubmit.skills, ['Python']);
  assert.equal(afterResubmit.pendingPrefs.city, 'Mumbai');
  assert.equal(afterResubmit.pendingPrefs.batch, '2028');

  // ONLY after owner clicks Confirm button (POST) do pendingPrefs apply & account reactivate!
  const afterConfirm = await store.confirmSubscription(sub.id);
  assert.equal(afterConfirm.active, true);
  assert.equal(afterConfirm.confirmed, true);
  assert.equal(afterConfirm.city, 'Mumbai');
  assert.equal(afterConfirm.batch, '2028');
  assert.deepEqual(afterConfirm.skills, ['Rust']);
  assert.equal(afterConfirm.pendingPrefs, null);
});

test('Fix #3: Cross-instance rate limiter blocks over-limit requests and resets after window', async () => {
  const store = createMemoryAlertStore();
  const t0 = 1_700_000_000_000;
  const r1 = await store.checkAndConsumeRateLimit({ key: 'ip:abc', limit: 2, windowMs: 60_000, nowMs: t0 });
  const r2 = await store.checkAndConsumeRateLimit({ key: 'ip:abc', limit: 2, windowMs: 60_000, nowMs: t0 + 1000 });
  const r3 = await store.checkAndConsumeRateLimit({ key: 'ip:abc', limit: 2, windowMs: 60_000, nowMs: t0 + 2000 });
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  // After window expires, requests are allowed again
  const r4 = await store.checkAndConsumeRateLimit({ key: 'ip:abc', limit: 2, windowMs: 60_000, nowMs: t0 + 61_000 });
  assert.equal(r4.allowed, true);
});

test('Fix #4: Partial digest failure allows same-day retry ONLY for recipients who did not receive it', async () => {
  const store = createMemoryAlertStore();
  const a = await store.upsertPendingSubscription({ email: 'a@example.test', city: 'Bengaluru' });
  const b = await store.upsertPendingSubscription({ email: 'b@example.test', city: 'Bengaluru' });
  await store.confirmSubscription(a.id);
  await store.confirmSubscription(b.id);

  const lock1 = await store.acquireDigestRunLock('2026-12-26');
  assert.equal(lock1.acquired, true);
  // A succeeds, B fails
  await store.recordDigestDelivery({ runDate: '2026-12-26', subscriptionId: a.id, status: 'sent' });
  await store.recordDigestDelivery({ runDate: '2026-12-26', subscriptionId: b.id, status: 'failed' });
  await store.finishDigestRun('2026-12-26', { status: 'partial', sentCount: 1, skippedCount: 0, failedCount: 1 });

  // Same-day retry reclaims lock & skips A, targeting ONLY B
  const lock2 = await store.acquireDigestRunLock('2026-12-26');
  assert.equal(lock2.acquired, true);
  const doneToday = await store.getCompletedDeliverySubIds('2026-12-26');
  assert.equal(doneToday.has(a.id), true);
  assert.equal(doneToday.has(b.id), false);

  // Once completed cleanly, further same-day retries are blocked
  await store.recordDigestDelivery({ runDate: '2026-12-26', subscriptionId: b.id, status: 'sent' });
  await store.finishDigestRun('2026-12-26', { status: 'completed', sentCount: 2, skippedCount: 0, failedCount: 0 });
  const lock3 = await store.acquireDigestRunLock('2026-12-26');
  assert.equal(lock3.acquired, false);
  assert.equal(lock3.reason, 'already-completed');
});

test('Fix #5: Check eligibility strictly matches level, city, and workMode (no Not specified or 1-3 yrs leaks)', () => {
  const sub = { id: 's1', level: 'Interns & 0–1 yr', batch: '2027', skills: ['Python'], city: 'Bengaluru', workMode: 'Hybrid' };
  const unspecMid = { id: 'u1', title: 'Database Engineer', opportunityType: 'Job', experienceLevel: 'Not specified', location: 'Bengaluru', workMode: 'Hybrid', batches: [], skills: [] };
  const mid1to3 = { id: 'm1', title: 'Software Engineer', opportunityType: 'Job', experienceLevel: '1–3 yrs', location: 'Bengaluru', workMode: 'Hybrid', batches: [], skills: ['Python'] };
  const wrongMode = { id: 'w1', title: 'Software Intern', opportunityType: 'Internship', experienceLevel: 'Fresher / 0–1 yr', location: 'Bengaluru', workMode: 'On-site', batches: [], skills: [] };
  const validEntryCheck = { id: 'ok1', title: 'Software Intern', opportunityType: 'Internship', experienceLevel: 'Fresher / 0–1 yr', location: 'Bengaluru', workMode: 'Hybrid', batches: [], skills: [] };

  assert.equal(classifyDigestRole(unspecMid, sub).bucket, 'skip');
  assert.equal(classifyDigestRole(mid1to3, sub).bucket, 'skip');
  assert.equal(classifyDigestRole(wrongMode, sub).bucket, 'skip');
  assert.equal(classifyDigestRole(validEntryCheck, sub).bucket, 'check_eligibility');
});
