#!/usr/bin/env node
/**
 * Daily Job Digest runner for careerstart.in.
 * - Uses atomic AlertDigestRun lock so overlapping runs NEVER send duplicates.
 * - Marks roles as sent ONLY after the email provider accepts the send.
 * - Never logs email addresses anywhere (prints opaque subId & counts only).
 * - Flags:
 *     --dry-run            Match against live snapshot using an isolated sample subscriber
 *                          (or active DB subscribers if DATABASE_URL is set) and print counts only.
 *     --test-to <email>    Send ONE test digest to the specified address using live jobs-india.json.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { hasEmailProvider, isAlertsProductionReady } from '../src/lib/alertsConfig.mjs';
import { createMemoryAlertStore, createPrismaAlertStore } from '../src/lib/alertsStore.mjs';
import { signAlertToken } from '../src/lib/alertsToken.mjs';
import { buildDailyDigest, renderDigestEmail } from '../src/lib/digestMatcher.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../public/data');
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerstart.in').replace(/\/$/, '');

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const testToIdx = args.indexOf('--test-to');
const testTo = testToIdx >= 0 ? String(args[testToIdx + 1] || '').trim() : null;

async function loadSnapshotJobs(region) {
  const file = path.join(DATA_DIR, region === 'Global' ? 'jobs-global.json' : 'jobs-india.json');
  const raw = await fs.readFile(file, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function sendViaProvider({ to, subject, html, text, unsubscribeUrl }) {
  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : {};

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const res = await resend.emails.send({
        from: process.env.RESEND_FROM || 'careerstart.in <alerts@careerstart.in>',
        to,
        subject,
        html,
        text,
        headers,
      });
      if (res?.error || !res?.data?.id) {
        return { accepted: false, provider: 'resend' };
      }
      return { accepted: true, provider: 'resend' };
    } catch {
      return { accepted: false, provider: 'resend' };
    }
  }

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
      const info = await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        html,
        text,
        headers,
      });
      return {
        accepted: Array.isArray(info?.accepted) && info.accepted.length > 0,
        provider: 'smtp',
      };
    } catch {
      return { accepted: false, provider: 'smtp' };
    }
  }

  return { accepted: false, provider: null };
}

async function main() {
  const runDate = new Date().toISOString().split('T')[0];
  const [indiaJobs, globalJobs] = await Promise.all([
    loadSnapshotJobs('India'),
    loadSnapshotJobs('Global'),
  ]);

  // Mode 1: Single test digest to user's own address
  if (testTo) {
    const emailCfg = hasEmailProvider(process.env);
    if (!emailCfg.ready) {
      console.error('Cannot send --test-to: missing RESEND_API_KEY (or EMAIL_USER + EMAIL_PASS).');
      process.exit(1);
    }
    const sampleSub = {
      id: 'test-sub',
      region: 'India',
      level: 'Interns & 0–1 yr',
      batch: '2027',
      skills: ['Python', 'React', 'SQL'],
      city: 'Bengaluru',
      workMode: 'All',
    };
    const digest = buildDailyDigest({ jobs: indiaJobs, subscriber: sampleSub, sentJobIds: new Set() });
    if (!digest.shouldSend) {
      console.log('Test digest produced 0 matches — nothing sent.');
      return;
    }
    const prefsUrl = `${SITE_URL}/internships/calendar`;
    const unsubUrl = `${SITE_URL}/internships/calendar`;
    const email = renderDigestEmail({ digest, siteUrl: SITE_URL, preferencesUrl: prefsUrl, unsubscribeUrl: unsubUrl, runDate });
    const result = await sendViaProvider({ to: testTo, ...email, unsubscribeUrl: unsubUrl });
    console.log(JSON.stringify({ mode: 'test-to', accepted: result.accepted, provider: result.provider, confirmedCount: digest.confirmed.length, checkCount: digest.checkEligibility.length }, null, 2));
    process.exit(result.accepted ? 0 : 1);
  }

  // Mode 2: Dry run (works locally WITHOUT DB or email keys!)
  if (isDryRun) {
    const mem = createMemoryAlertStore();
    const s1 = await mem.upsertPendingSubscription({
      email: 'dryrun-1@example.invalid',
      region: 'India',
      level: 'Interns & 0–1 yr',
      batch: '2027',
      skills: ['Python', 'SQL'],
      city: 'Bengaluru',
      workMode: 'All',
    });
    await mem.confirmSubscription(s1.id);
    const s2 = await mem.upsertPendingSubscription({
      email: 'dryrun-2@example.invalid',
      region: 'India',
      level: 'Interns & 0–1 yr',
      batch: '2028',
      skills: ['Rust'],
      city: 'Jaipur',
      workMode: 'On-site',
    });
    await mem.confirmSubscription(s2.id);

    const summary = [];
    for (const sub of await mem.listActiveConfirmedSubscribers()) {
      const pool = sub.region === 'Global' ? globalJobs : indiaJobs;
      const digest = buildDailyDigest({ jobs: pool, subscriber: sub, sentJobIds: await mem.getSentJobIds(sub.id) });
      summary.push({
        subId: sub.id,
        wouldSend: digest.shouldSend,
        confirmed: digest.confirmed.length,
        moreConfirmed: digest.moreConfirmedCount,
        checkEligibility: digest.checkEligibility.length,
        moreCheck: digest.moreCheckCount,
        sampleConfirmed: digest.confirmed.slice(0, 3).map((x) => `${x.job.company} — ${x.job.title}`),
        sampleCheck: digest.checkEligibility.slice(0, 3).map((x) => `${x.job.company} — ${x.job.title}`),
      });
    }
    console.log(JSON.stringify({ mode: 'dry-run', runDate, totalIndiaJobs: indiaJobs.length, summary }, null, 2));
    return;
  }

  // Mode 3: Production digest run
  const status = isAlertsProductionReady(process.env);
  if (!status.ready) {
    console.error(`Aborting daily digest: missing configuration (${status.missing.join(', ')}).`);
    process.exit(1);
  }

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const store = createPrismaAlertStore(prisma);

  try {
    const lock = await store.acquireDigestRunLock(runDate);
    if (!lock.acquired) {
      console.log(JSON.stringify({ runDate, skippedRun: true, reason: lock.reason }));
      return;
    }

    const completedToday = await store.getCompletedDeliverySubIds(runDate);
    const subscribers = await store.listActiveConfirmedSubscribers();
    let sentCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (const sub of subscribers) {
      // Partial-run retry: skip subscribers who already received or were skipped earlier today
      if (completedToday.has(sub.id)) {
        skippedCount++;
        continue;
      }

      const pool = sub.region === 'Global' ? globalJobs : indiaJobs;
      const sentIds = await store.getSentJobIds(sub.id);
      const digest = buildDailyDigest({ jobs: pool, subscriber: sub, sentJobIds: sentIds });
      if (!digest.shouldSend) {
        await store.recordDigestDelivery({ runDate, subscriptionId: sub.id, status: 'skipped' });
        skippedCount++;
        continue;
      }

      const prefsToken = signAlertToken({ subId: sub.id, purpose: 'preferences' });
      const unsubToken = signAlertToken({ subId: sub.id, purpose: 'unsubscribe' });
      const prefsUrl = `${SITE_URL}/internships/alerts/preferences?token=${encodeURIComponent(prefsToken)}`;
      const unsubUrl = `${SITE_URL}/api/internships/alerts/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
      const emailPayload = renderDigestEmail({ digest, siteUrl: SITE_URL, preferencesUrl: prefsUrl, unsubscribeUrl: unsubUrl, runDate });

      const result = await sendViaProvider({ to: sub.email, ...emailPayload, unsubscribeUrl: unsubUrl });
      // Mark roles sent ONLY after the email provider accepts the send!
      if (result.accepted) {
        await store.recordSentRoles(sub.id, digest.allIncludedJobIds, lock.run.id);
        await store.recordDigestDelivery({ runDate, subscriptionId: sub.id, status: 'sent' });
        sentCount++;
      } else {
        await store.recordDigestDelivery({ runDate, subscriptionId: sub.id, status: 'failed' });
        failedCount++;
      }
    }

    await store.finishDigestRun(runDate, {
      status: failedCount > 0 ? 'partial' : 'completed',
      sentCount,
      skippedCount,
      failedCount,
    });

    // Zero PII logged — counts only!
    console.log(JSON.stringify({ runDate, status: failedCount > 0 ? 'partial' : 'completed', sentCount, skippedCount, failedCount, totalSubscribers: subscribers.length }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[daily-digest] fatal:', err?.name || 'Error');
  process.exit(1);
});
