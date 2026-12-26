/**
 * Pluggable storage layer for Daily Digest subscriptions, sent logs, rate limits, and run locks.
 * - `createMemoryAlertStore()`: isolated in-memory adapter for unit tests & dry runs (never touches DB or git).
 * - `createPrismaAlertStore(prisma)`: production Postgres adapter using the additive Prisma models.
 */

import crypto from 'node:crypto';

const STALE_LOCK_MS = 2 * 60 * 60 * 1000; // 2 hours

function extractPrefs(data) {
  return {
    region: data.region || 'India',
    level: data.level || 'Interns & 0–1 yr',
    batch: data.batch || null,
    skills: Array.isArray(data.skills) ? data.skills : [],
    city: data.city || null,
    workMode: data.workMode || 'All',
  };
}

export function createMemoryAlertStore() {
  const subs = new Map(); // id -> record
  const subsByEmail = new Map(); // email -> id
  const sent = new Map(); // subId -> Set<jobId>
  const runs = new Map(); // runDate -> run
  const deliveries = new Map(); // runDate -> Map<subId, status>
  const rateLimits = new Map(); // key -> { windowStart, count, expiresAt }

  return {
    async upsertPendingSubscription(data) {
      const email = String(data.email).trim().toLowerCase();
      const existingId = subsByEmail.get(email);
      const now = new Date().toISOString();
      const prefs = extractPrefs(data);

      // Existing email: NEVER overwrite live preferences, active, or unsubscribedAt until owner confirms!
      if (existingId) {
        const existing = subs.get(existingId);
        const updated = {
          ...existing,
          pendingPrefs: prefs,
          pendingPrefsAt: now,
          updatedAt: now,
        };
        subs.set(existingId, updated);
        return updated;
      }

      // New email: inactive & unconfirmed until POST button confirmation
      const id = `sub_${crypto.randomBytes(8).toString('hex')}`;
      const created = {
        id,
        email,
        confirmed: false,
        confirmedAt: null,
        active: false,
        unsubscribedAt: null,
        ...prefs,
        pendingPrefs: null,
        pendingPrefsAt: null,
        consentedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      subs.set(id, created);
      subsByEmail.set(email, id);
      return created;
    },

    async confirmSubscription(subId) {
      const s = subs.get(subId);
      if (!s) return null;
      const now = new Date().toISOString();
      const promoted = s.pendingPrefs ? extractPrefs({ ...s, ...s.pendingPrefs }) : {};
      const updated = {
        ...s,
        ...promoted,
        confirmed: true,
        confirmedAt: now,
        active: true,
        unsubscribedAt: null,
        pendingPrefs: null,
        pendingPrefsAt: null,
        updatedAt: now,
      };
      subs.set(subId, updated);
      return updated;
    },

    async getSubscriptionById(subId) {
      return subs.get(subId) || null;
    },

    async getSubscriptionByEmail(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return null;
      const id = subsByEmail.get(normalized);
      return id ? subs.get(id) || null : null;
    },

    async upsertVerifiedSubscription(data) {
      const email = String(data.email).trim().toLowerCase();
      const existingId = subsByEmail.get(email);
      const now = new Date().toISOString();
      const prefs = extractPrefs(data);
      if (existingId) {
        const existing = subs.get(existingId);
        const updated = {
          ...existing,
          ...prefs,
          confirmed: true,
          confirmedAt: existing.confirmedAt || now,
          active: true,
          unsubscribedAt: null,
          pendingPrefs: null,
          pendingPrefsAt: null,
          consentedAt: now,
          updatedAt: now,
        };
        subs.set(existingId, updated);
        return updated;
      }
      const id = `sub_${crypto.randomBytes(8).toString('hex')}`;
      const created = {
        id,
        email,
        confirmed: true,
        confirmedAt: now,
        active: true,
        unsubscribedAt: null,
        ...prefs,
        pendingPrefs: null,
        pendingPrefsAt: null,
        consentedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      subs.set(id, created);
      subsByEmail.set(email, id);
      return created;
    },

    async updatePreferences(subId, patch) {
      const s = subs.get(subId);
      if (!s) return null;
      const updated = {
        ...s,
        region: patch.region ?? s.region,
        level: patch.level ?? s.level,
        batch: patch.batch !== undefined ? (patch.batch || null) : s.batch,
        skills: Array.isArray(patch.skills) ? patch.skills : s.skills,
        city: patch.city !== undefined ? (patch.city || null) : s.city,
        workMode: patch.workMode ?? s.workMode,
        updatedAt: new Date().toISOString(),
      };
      subs.set(subId, updated);
      return updated;
    },

    async unsubscribe(subId) {
      const s = subs.get(subId);
      if (!s) return null;
      const now = new Date().toISOString();
      const updated = {
        ...s,
        active: false,
        unsubscribedAt: now,
        updatedAt: now,
      };
      subs.set(subId, updated);
      return updated;
    },

    async listActiveConfirmedSubscribers() {
      return Array.from(subs.values()).filter((s) => s.active && s.confirmed);
    },

    async getSentJobIds(subId) {
      return new Set(sent.get(subId) || []);
    },

    async recordSentRoles(subId, items, runId) {
      if (!sent.has(subId)) sent.set(subId, new Set());
      const set = sent.get(subId);
      for (const item of items) {
        if (item?.jobId) set.add(item.jobId);
      }
      return { recorded: items.length, runId };
    },

    async getCompletedDeliverySubIds(runDate) {
      const map = deliveries.get(runDate);
      const out = new Set();
      if (!map) return out;
      for (const [subId, status] of map.entries()) {
        if (status === 'sent' || status === 'skipped') out.add(subId);
      }
      return out;
    },

    async recordDigestDelivery({ runDate, subscriptionId, status }) {
      if (!deliveries.has(runDate)) deliveries.set(runDate, new Map());
      deliveries.get(runDate).set(subscriptionId, status);
      return { runDate, subscriptionId, status };
    },

    async acquireDigestRunLock(runDate, nowMs = Date.now()) {
      const existing = runs.get(runDate);
      if (existing) {
        if (existing.status === 'completed') return { acquired: false, reason: 'already-completed', run: existing };
        const age = nowMs - new Date(existing.lockedAt).getTime();
        if (existing.status === 'running' && age < STALE_LOCK_MS) {
          return { acquired: false, reason: 'already-running', run: existing };
        }
        // Allow reclaiming lock on 'partial', 'failed', or stale 'running' so failed recipients get retried!
      }
      const run = {
        id: existing?.id || `run_${crypto.randomBytes(6).toString('hex')}`,
        runDate,
        status: 'running',
        lockedAt: new Date(nowMs).toISOString(),
        completedAt: null,
        sentCount: existing?.sentCount || 0,
        skippedCount: existing?.skippedCount || 0,
        failedCount: existing?.failedCount || 0,
      };
      runs.set(runDate, run);
      return { acquired: true, run };
    },

    async finishDigestRun(runDate, stats) {
      const existing = runs.get(runDate);
      if (!existing) return null;
      const updated = { ...existing, ...stats, completedAt: new Date().toISOString() };
      runs.set(runDate, updated);
      return updated;
    },

    async checkAndConsumeRateLimit({ key, limit, windowMs, nowMs = Date.now() }) {
      const entry = rateLimits.get(key);
      if (!entry || nowMs >= entry.expiresAt) {
        rateLimits.set(key, { windowStart: nowMs, count: 1, expiresAt: nowMs + windowMs });
        return { allowed: true, remaining: Math.max(0, limit - 1), windowStartMs: nowMs };
      }
      if (entry.count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterMs: Math.max(0, entry.expiresAt - nowMs),
          windowStartMs: entry.windowStart,
        };
      }
      entry.count += 1;
      return { allowed: true, remaining: Math.max(0, limit - entry.count), windowStartMs: entry.windowStart };
    },

    async refundRateLimit({ key, windowStartMs }) {
      const entry = rateLimits.get(key);
      if (!entry) return { refunded: false };
      if (windowStartMs !== undefined && entry.windowStart !== windowStartMs) {
        return { refunded: false };
      }
      if (entry.count <= 0) return { refunded: false };
      entry.count -= 1;
      return { refunded: true, count: entry.count };
    },
  };
}

export function createPrismaAlertStore(prisma) {
  return {
    async upsertPendingSubscription(data) {
      const email = String(data.email).trim().toLowerCase();
      const prefs = extractPrefs(data);
      const existing = await prisma.alertSubscription.findUnique({ where: { email } });
      if (existing) {
        // NEVER overwrite live preferences, active, or unsubscribedAt until owner confirms via POST!
        return prisma.alertSubscription.update({
          where: { email },
          data: {
            pendingPrefs: prefs,
            pendingPrefsAt: new Date(),
          },
        });
      }
      return prisma.alertSubscription.create({
        data: {
          email,
          confirmed: false,
          active: false,
          ...prefs,
          pendingPrefs: null,
          pendingPrefsAt: null,
        },
      });
    },

    async confirmSubscription(subId) {
      try {
        const existing = await prisma.alertSubscription.findUnique({ where: { id: subId } });
        if (!existing) return null;
        const promoted =
          existing.pendingPrefs && typeof existing.pendingPrefs === 'object'
            ? extractPrefs({ ...existing, ...existing.pendingPrefs })
            : {};
        return await prisma.alertSubscription.update({
          where: { id: subId },
          data: {
            ...promoted,
            confirmed: true,
            confirmedAt: new Date(),
            active: true,
            unsubscribedAt: null,
            pendingPrefs: null,
            pendingPrefsAt: null,
          },
        });
      } catch {
        return null;
      }
    },

    async getSubscriptionById(subId) {
      return prisma.alertSubscription.findUnique({ where: { id: subId } });
    },

    async getSubscriptionByEmail(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return null;
      return prisma.alertSubscription.findUnique({ where: { email: normalized } });
    },

    async upsertVerifiedSubscription(data) {
      const email = String(data.email).trim().toLowerCase();
      const prefs = extractPrefs(data);
      const now = new Date();
      return prisma.alertSubscription.upsert({
        where: { email },
        create: {
          email,
          confirmed: true,
          confirmedAt: now,
          active: true,
          unsubscribedAt: null,
          ...prefs,
          pendingPrefs: null,
          pendingPrefsAt: null,
          consentedAt: now,
        },
        update: {
          ...prefs,
          confirmed: true,
          confirmedAt: now,
          active: true,
          unsubscribedAt: null,
          pendingPrefs: null,
          pendingPrefsAt: null,
          consentedAt: now,
        },
      });
    },

    async updatePreferences(subId, patch) {
      try {
        return await prisma.alertSubscription.update({
          where: { id: subId },
          data: {
            ...(patch.region !== undefined ? { region: patch.region } : {}),
            ...(patch.level !== undefined ? { level: patch.level } : {}),
            ...(patch.batch !== undefined ? { batch: patch.batch || null } : {}),
            ...(Array.isArray(patch.skills) ? { skills: patch.skills } : {}),
            ...(patch.city !== undefined ? { city: patch.city || null } : {}),
            ...(patch.workMode !== undefined ? { workMode: patch.workMode } : {}),
          },
        });
      } catch {
        return null;
      }
    },

    async unsubscribe(subId) {
      try {
        return await prisma.alertSubscription.update({
          where: { id: subId },
          data: { active: false, unsubscribedAt: new Date() },
        });
      } catch {
        return null;
      }
    },

    async listActiveConfirmedSubscribers() {
      return prisma.alertSubscription.findMany({
        where: { active: true, confirmed: true },
      });
    },

    async getSentJobIds(subId) {
      const rows = await prisma.alertSentLog.findMany({
        where: { subscriptionId: subId },
        select: { jobId: true },
      });
      return new Set(rows.map((r) => r.jobId));
    },

    async recordSentRoles(subId, items, runId) {
      if (!items || items.length === 0) return { recorded: 0, runId };
      const res = await prisma.alertSentLog.createMany({
        data: items.map((item) => ({
          subscriptionId: subId,
          jobId: item.jobId,
          section: item.section,
          runId,
        })),
        skipDuplicates: true,
      });
      return { recorded: res.count, runId };
    },

    async getCompletedDeliverySubIds(runDate) {
      const rows = await prisma.alertDigestDelivery.findMany({
        where: { runDate, status: { in: ['sent', 'skipped'] } },
        select: { subscriptionId: true },
      });
      return new Set(rows.map((r) => r.subscriptionId));
    },

    async recordDigestDelivery({ runDate, subscriptionId, status }) {
      return prisma.alertDigestDelivery.upsert({
        where: { runDate_subscriptionId: { runDate, subscriptionId } },
        create: { runDate, subscriptionId, status, attemptedAt: new Date() },
        update: { status, attemptedAt: new Date() },
      });
    },

    async acquireDigestRunLock(runDate, nowMs = Date.now()) {
      try {
        const created = await prisma.alertDigestRun.create({
          data: { runDate, status: 'running', lockedAt: new Date(nowMs) },
        });
        return { acquired: true, run: created };
      } catch {
        const existing = await prisma.alertDigestRun.findUnique({ where: { runDate } });
        if (!existing) return { acquired: false, reason: 'lock-error', run: null };
        if (existing.status === 'completed') return { acquired: false, reason: 'already-completed', run: existing };
        const age = nowMs - new Date(existing.lockedAt).getTime();
        if (existing.status === 'running' && age < STALE_LOCK_MS) {
          return { acquired: false, reason: 'already-running', run: existing };
        }
        // Allow reclaiming lock for 'partial', 'failed', or stale 'running'
        const reclaimed = await prisma.alertDigestRun.update({
          where: { runDate },
          data: { status: 'running', lockedAt: new Date(nowMs) },
        });
        return { acquired: true, run: reclaimed };
      }
    },

    async finishDigestRun(runDate, stats) {
      return prisma.alertDigestRun.update({
        where: { runDate },
        data: { ...stats, completedAt: new Date() },
      });
    },

    async checkAndConsumeRateLimit({ key, limit, windowMs, nowMs = Date.now() }) {
      return prisma.$transaction(async (tx) => {
        const existing = await tx.alertRateLimit.findUnique({ where: { key } });
        const now = new Date(nowMs);
        const expiresAt = new Date(nowMs + windowMs);
        if (!existing || nowMs >= new Date(existing.expiresAt).getTime()) {
          await tx.alertRateLimit.upsert({
            where: { key },
            create: { key, windowStart: now, count: 1, expiresAt },
            update: { windowStart: now, count: 1, expiresAt },
          });
          return { allowed: true, remaining: Math.max(0, limit - 1), windowStartMs: nowMs };
        }
        const existingStartMs = new Date(existing.windowStart).getTime();
        if (existing.count >= limit) {
          return {
            allowed: false,
            remaining: 0,
            retryAfterMs: Math.max(0, new Date(existing.expiresAt).getTime() - nowMs),
            windowStartMs: existingStartMs,
          };
        }
        const updated = await tx.alertRateLimit.update({
          where: { key },
          data: { count: { increment: 1 } },
        });
        return { allowed: true, remaining: Math.max(0, limit - updated.count), windowStartMs: existingStartMs };
      });
    },

    async refundRateLimit({ key, windowStartMs }) {
      return prisma.$transaction(async (tx) => {
        const existing = await tx.alertRateLimit.findUnique({ where: { key } });
        if (!existing) return { refunded: false };
        if (windowStartMs !== undefined && new Date(existing.windowStart).getTime() !== windowStartMs) {
          return { refunded: false };
        }
        if (existing.count <= 0) return { refunded: false };
        const updated = await tx.alertRateLimit.update({
          where: { key },
          data: { count: { decrement: 1 } },
        });
        return { refunded: true, count: updated.count };
      });
    },
  };
}
