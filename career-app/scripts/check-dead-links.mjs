#!/usr/bin/env node
/**
 * Daily closed/dead listing checker for careerstart.in Job Calendar.
 * Sends polite HEAD (falling back to GET on 403/405) requests to active postings.
 * Only hides listings with definitive closed signals (HTTP 404/410 or explicit ATS closed text).
 * Transient errors (timeouts, 429, 5xx, bot walls) never delete valid listings.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isClosedJobResponse, isDefinitiveDeadStatus } from '../src/lib/jobNormalizer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../public/data');
const INDIA_OUT = path.join(DATA_DIR, 'jobs-india.json');
const GLOBAL_OUT = path.join(DATA_DIR, 'jobs-global.json');
const META_OUT = path.join(DATA_DIR, 'jobs-meta.json');
const CLOSED_OUT = path.join(DATA_DIR, 'jobs-closed.json');

const CONCURRENCY = 12;
const TIMEOUT_MS = 8000;
const MAX_CHECK_PER_RUN = parseInt(process.env.DEAD_LINK_LIMIT || '1500', 10);

async function probeUrl(url) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; careerstart-linkcheck/1.0; +https://careerstart.in)',
    Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
  };
  try {
    const headRes = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers,
    });
    if (isDefinitiveDeadStatus(headRes.status)) return { dead: true, reason: `HTTP ${headRes.status}` };
    if (isClosedJobResponse(headRes.url, '')) return { dead: true, reason: 'closed-redirect' };
    if (headRes.status === 405 || headRes.status === 403 || headRes.status === 400) {
      const getRes = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers,
      });
      if (isDefinitiveDeadStatus(getRes.status)) return { dead: true, reason: `HTTP ${getRes.status}` };
      if (isClosedJobResponse(getRes.url, '')) return { dead: true, reason: 'closed-redirect' };
      const text = await getRes.text();
      if (isClosedJobResponse(getRes.url, text)) return { dead: true, reason: 'closed-body' };
      return { dead: false, verifiedLive: getRes.status >= 200 && getRes.status < 400 };
    }
    return { dead: false, verifiedLive: headRes.status >= 200 && headRes.status < 400 };
  } catch {
    // Transient timeout / DNS / network error — NEVER remove valid jobs
    return { dead: false, inconclusive: true, verifiedLive: false };
  }
}

async function mapWithConcurrency(list, limit, fn) {
  const out = new Array(list.length);
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, async () => {
      while (cursor < list.length) {
        const idx = cursor++;
        out[idx] = await fn(list[idx]);
      }
    })
  );
  return out;
}

async function main() {
  const startedAt = new Date().toISOString();
  const [rawIndia, rawGlobal, rawMeta, rawClosed] = await Promise.all([
    fs.readFile(INDIA_OUT, 'utf8'),
    fs.readFile(GLOBAL_OUT, 'utf8'),
    fs.readFile(META_OUT, 'utf8').catch(() => '{}'),
    fs.readFile(CLOSED_OUT, 'utf8').catch(() => '{}'),
  ]);

  const indiaRows = JSON.parse(rawIndia);
  const globalRows = JSON.parse(rawGlobal);
  const meta = JSON.parse(rawMeta || '{}');
  const prevClosed = JSON.parse(rawClosed || '{}');
  const closedSet = new Set(Array.isArray(prevClosed?.closedIds) ? prevClosed.closedIds : []);

  // Prioritize all India rows first (students/freshers), then newest non-India rows up to limit
  const toCheckMap = new Map();
  for (const row of indiaRows) {
    if (row?.id && row?.applyUrl && toCheckMap.size < MAX_CHECK_PER_RUN) {
      toCheckMap.set(row.id, row);
    }
  }
  for (const row of globalRows) {
    if (row?.id && row?.applyUrl && !toCheckMap.has(row.id) && toCheckMap.size < MAX_CHECK_PER_RUN) {
      toCheckMap.set(row.id, row);
    }
  }

  const targets = Array.from(toCheckMap.values());
  let removedNow = 0;
  let inconclusive = 0;
  let verifiedNow = 0;
  const newlyClosed = [];
  const verifiedLiveIds = new Set();

  await mapWithConcurrency(targets, CONCURRENCY, async (row) => {
    const result = await probeUrl(row.applyUrl);
    if (result.dead) {
      closedSet.add(row.id);
      newlyClosed.push({ id: row.id, title: row.title, company: row.company, reason: result.reason });
      removedNow++;
    } else if (result.inconclusive) {
      inconclusive++;
    } else if (result.verifiedLive) {
      verifiedLiveIds.add(row.id);
      verifiedNow++;
    }
  });

  const stampVerified = (r) =>
    verifiedLiveIds.has(r.id) ? { ...r, linkCheckedAt: startedAt } : r;
  const nextIndia = indiaRows.filter((r) => !closedSet.has(r.id)).map(stampVerified);
  const nextGlobal = globalRows.filter((r) => !closedSet.has(r.id)).map(stampVerified);

  // Keep closedIds bounded to last 5,000 entries
  const boundedClosedIds = Array.from(closedSet).slice(-5000);
  const nextMeta = {
    ...meta,
    totalIndia: nextIndia.length,
    totalGlobal: nextGlobal.length,
    deadLinksCheckedAt: startedAt,
    deadLinksCheckedCount: targets.length,
    deadLinksRemoved: removedNow,
    deadLinksVerifiedLive: verifiedNow,
    deadLinksInconclusive: inconclusive,
  };

  await Promise.all([
    fs.writeFile(INDIA_OUT, JSON.stringify(nextIndia)),
    fs.writeFile(GLOBAL_OUT, JSON.stringify(nextGlobal)),
    fs.writeFile(META_OUT, JSON.stringify(nextMeta, null, 2)),
    fs.writeFile(
      CLOSED_OUT,
      JSON.stringify({ updatedAt: startedAt, closedIds: boundedClosedIds }, null, 2)
    ),
  ]);

  console.log(
    JSON.stringify(
      {
        checked: targets.length,
        removedNow,
        inconclusive,
        totalClosedTracked: boundedClosedIds.length,
        sampleClosed: newlyClosed.slice(0, 10),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('check-dead-links failed:', err);
  process.exit(1);
});
