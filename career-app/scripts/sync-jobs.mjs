#!/usr/bin/env node
/**
 * Zero-dependency background job & internship snapshot sync for careerstart.in.
 * Polls 76 verified direct employer ATS boards (Greenhouse, Lever, Ashby, SmartRecruiters)
 * plus live remote & new-grad feeds. Uses the shared src/lib/jobNormalizer.mjs module so
 * sync and runtime logic never drift. Keeps raw source data separate from cleaned values.
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cleanApplyUrl,
  detectRepost,
  formatSalaryRange,
  getSourcePriority,
  isClosedJobResponse,
  isDefinitiveDeadStatus,
  isExplicitlyGlobalLocation,
  isIndiaEligibleRemote,
  isIndiaLocation,
  mergeRowsPreservingFailedBoards,
  normalizeJobRecord,
  normalizeTextForDedupe,
  NOT_SPECIFIED,
} from '../src/lib/jobNormalizer.mjs';
import {
  isProductionWriteBlocked,
  isSafeSnapshotWrite,
  writeFileAtomic,
} from '../src/lib/syncSafety.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROD_DATA_DIR = path.resolve(__dirname, '../public/data');
const DATA_DIR = process.env.JOBS_DATA_DIR
  ? path.resolve(process.env.JOBS_DATA_DIR)
  : DEFAULT_PROD_DATA_DIR;
const INDIA_OUT = path.join(DATA_DIR, 'jobs-india.json');
const GLOBAL_OUT = path.join(DATA_DIR, 'jobs-global.json');
const META_OUT = path.join(DATA_DIR, 'jobs-meta.json');
const CLOSED_OUT = path.join(DATA_DIR, 'jobs-closed.json');

const GLOBAL_MAX_ROWS = 4000;
const INDIA_MAX_ROWS = 4000;

const GREENHOUSE_BOARDS = [
  ['razorpaysoftwareprivatelimited', 'Razorpay'],
  ['stripe', 'Stripe'],
  ['databricks', 'Databricks'],
  ['cloudflare', 'Cloudflare'],
  ['mongodb', 'MongoDB'],
  ['rubrik', 'Rubrik'],
  ['twilio', 'Twilio'],
  ['elastic', 'Elastic'],
  ['canonical', 'Canonical'],
  ['gitlab', 'GitLab'],
  ['okta', 'Okta'],
  ['datadog', 'Datadog'],
  ['samsara', 'Samsara'],
  ['coinbase', 'Coinbase'],
  ['figma', 'Figma'],
  ['anthropic', 'Anthropic'],
  ['vercel', 'Vercel'],
  ['airbnb', 'Airbnb'],
  ['pinterest', 'Pinterest'],
  ['reddit', 'Reddit'],
  ['robinhood', 'Robinhood'],
  ['scaleai', 'Scale AI'],
  ['brex', 'Brex'],
  ['intercom', 'Intercom'],
  ['dropbox', 'Dropbox'],
  ['duolingo', 'Duolingo'],
  ['hubspotjobs', 'HubSpot'],
  ['squarespace', 'Squarespace'],
  ['algolia', 'Algolia'],
  ['airtable', 'Airtable'],
  ['affirm', 'Affirm'],
  ['asana', 'Asana'],
  ['carta', 'Carta'],
  ['chime', 'Chime'],
  ['contentful', 'Contentful'],
  ['discord', 'Discord'],
  ['earnin', 'EarnIn'],
  ['fastly', 'Fastly'],
  ['flexport', 'Flexport'],
  ['gusto', 'Gusto'],
  ['launchdarkly', 'LaunchDarkly'],
  ['mixpanel', 'Mixpanel'],
  ['newrelic', 'New Relic'],
  ['pagerduty', 'PagerDuty'],
  ['qualtrics', 'Qualtrics'],
  ['sofi', 'SoFi'],
  ['toast', 'Toast'],
  ['upwork', 'Upwork'],
  ['zscaler', 'Zscaler'],
];

const LEVER_BOARDS = [
  ['paytm', 'Paytm'],
  ['meesho', 'Meesho'],
  ['zeta', 'Zeta'],
  ['cred', 'CRED'],
  ['palantir', 'Palantir'],
  ['zoox', 'Zoox'],
  ['outreach', 'Outreach'],
];

const ASHBY_BOARDS = [
  ['openai', 'OpenAI'],
  ['cohere', 'Cohere'],
  ['langchain', 'LangChain'],
  ['supabase', 'Supabase'],
  ['modal', 'Modal'],
  ['elevenlabs', 'ElevenLabs'],
  ['notion', 'Notion'],
  ['ramp', 'Ramp'],
  ['linear', 'Linear'],
  ['vanta', 'Vanta'],
  ['harvey', 'Harvey'],
  ['resend', 'Resend'],
  ['posthog', 'PostHog'],
  ['zapier', 'Zapier'],
];

const SMARTRECRUITERS_BOARDS = [
  ['freshworks', 'Freshworks', 'Freshworks'],
  ['boschgroup', 'Bosch', 'BoschGroup'],
  ['eurofins', 'Eurofins', 'Eurofins'],
  ['deliveryhero', 'Delivery Hero', 'DeliveryHero'],
  ['wise', 'Wise', 'Wise'],
  ['servicetitan', 'ServiceTitan', 'ServiceTitan'],
];

function hashId(prefix, seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return `${prefix}-${Math.abs(hash)}`;
}

async function fetchJsonSafe(url, timeoutMs = 12000) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json', 'User-Agent': 'careerstart.in JobSync/1.0' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchTextSafe(url, timeoutMs = 10000) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'careerstart.in JobSync/1.0' },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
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

function parseSpeedyApplyMD(text, kind, batchHint) {
  if (!text) return [];
  const items = [];
  let inTable = false;
  for (const line of text.split('\n')) {
    if (line.includes('~~')) continue;
    if (line.trim().startsWith('|') && (line.includes('|---|') || line.includes('| --- |'))) {
      inTable = true;
      continue;
    }
    if (inTable && line.trim().startsWith('|')) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length < 5) continue;
      const companyMatch = parts[1].match(/<strong>(.*?)<\/strong>/) || parts[1].match(/\*\*(.*?)\*\*/);
      const company = (companyMatch ? companyMatch[1] : parts[1].replace(/<[^>]*>/g, '')).replace(/\*/g, '').trim();
      const title = parts[2].replace(/<[^>]*>/g, '').trim();
      const location = parts[3].replace(/<[^>]*>/g, '').trim();
      const urlMatch = parts[4].match(/href="([^"]+)"/) || parts[4].match(/\(([^)]+)\)/);
      const url = urlMatch ? urlMatch[1] : '';
      if (!company || !title || !url || !url.startsWith('http')) continue;
      items.push({
        id: hashId(`sa-${kind === 'Internship' ? 'int' : 'ng'}`, `${company}-${title}-${url}`),
        title,
        company,
        url: cleanApplyUrl(url),
        location,
        opportunityType: kind,
        employmentType: kind === 'Internship' ? 'Internship' : 'Full-time',
        source: 'SpeedyApply',
        sourceBadge: 'Rolling',
        batchHint,
      });
    } else if (inTable) {
      inTable = false;
    }
  }
  return items;
}

async function loadPreviousState() {
  const byId = new Map();
  const byRoleKey = new Map();
  const indiaRows = [];
  const globalRows = [];
  const closedIds = new Set();

  for (const [file, target] of [
    [INDIA_OUT, indiaRows],
    [GLOBAL_OUT, globalRows],
  ]) {
    try {
      const raw = await fs.readFile(file, 'utf8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const row of arr) {
          if (!row?.id) continue;
          target.push(row);
          if (!byId.has(row.id)) byId.set(row.id, row);
          const rk = `${normalizeTextForDedupe(row.company)}::${normalizeTextForDedupe(row.title)}`;
          if (rk !== '::' && !byRoleKey.has(rk)) byRoleKey.set(rk, row);
        }
      }
    } catch {
      // first run or unreadable previous snapshot
    }
  }

  try {
    const rawClosed = await fs.readFile(CLOSED_OUT, 'utf8');
    const parsed = JSON.parse(rawClosed);
    if (Array.isArray(parsed?.closedIds)) {
      for (const id of parsed.closedIds) closedIds.add(String(id));
    }
  } catch {
    // no dead-link history yet
  }

  return { byId, byRoleKey, indiaRows, globalRows, closedIds };
}

function buildLeverDescription(j) {
  const parts = [];
  if (j?.descriptionPlain) parts.push(String(j.descriptionPlain));
  if (Array.isArray(j?.lists)) {
    for (const l of j.lists) {
      if (l?.text) parts.push(String(l.text));
      if (l?.content) parts.push(String(l.content));
    }
  }
  if (j?.additionalPlain) parts.push(String(j.additionalPlain));
  return parts.join('\n');
}

async function main() {
  const startMs = Date.now();
  const nowIso = new Date().toISOString();
  const prev = await loadPreviousState();
  const allRaw = [];
  const activeCompanies = new Set();
  const failedBoardKeys = new Set();

  // Check production write guard before spending time fetching
  const writeGuard = isProductionWriteBlocked({
    dataDir: DATA_DIR,
    defaultProdDir: DEFAULT_PROD_DATA_DIR,
  });
  if (writeGuard.blocked) {
    console.error(`Refusing to run sync-jobs: ${writeGuard.reason}`);
    process.exit(1);
  }

  // 1. Greenhouse (49 boards — `?content=true` fetches descriptions in 1 call per board)
  const ghResults = await mapWithConcurrency(GREENHOUSE_BOARDS, 8, async ([slug, company]) => {
    const data = await fetchJsonSafe(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`, 15000);
    if (!Array.isArray(data?.jobs)) {
      failedBoardKeys.add(`gh:${slug.toLowerCase()}`);
      return [];
    }
    activeCompanies.add(company);
    return data.jobs
      .filter((j) => j?.title && j?.absolute_url)
      .map((j) => {
        const metaType = Array.isArray(j.metadata)
          ? j.metadata.find((m) => /employment|job\s*type|commitment/i.test(String(m?.name || '')))?.value
          : undefined;
        return {
          id: hashId(`gh-${slug}`, String(j.id || j.absolute_url)),
          title: String(j.title).trim(),
          company,
          url: cleanApplyUrl(j.absolute_url),
          location: String(j.location?.name || '').trim(),
          employmentType: typeof metaType === 'string' ? metaType : undefined,
          description: String(j.content || ''),
          opportunityType: 'Job',
          source: 'Greenhouse',
          sourceBadge: 'Live',
          postedAt: j.first_published || j.updated_at || undefined,
          explicitDeadline: j.application_deadline || undefined,
        };
      });
  });
  for (const list of ghResults) allRaw.push(...list);

  // 2. Lever (7 boards — retry transient timeouts on Paytm/others)
  const lvResults = await mapWithConcurrency(LEVER_BOARDS, 4, async ([slug, company]) => {
    const url = `https://api.lever.co/v0/postings/${slug}?mode=json`;
    let data = await fetchJsonSafe(url, 15000);
    if (!Array.isArray(data)) {
      data = await fetchJsonSafe(url, 22000);
    }
    if (!Array.isArray(data)) {
      failedBoardKeys.add(`lv:${slug.toLowerCase()}`);
      return [];
    }
    activeCompanies.add(company);
    return data
      .filter((j) => j?.text && (j?.hostedUrl || j?.applyUrl))
      .map((j) => {
        const work = String(j.workplaceType || '').trim();
        return {
          id: hashId(`lv-${slug}`, String(j.id || j.hostedUrl)),
          title: String(j.text).trim(),
          company,
          category: String(j.categories?.department || j.categories?.team || ''),
          url: cleanApplyUrl(j.hostedUrl || j.applyUrl),
          location: String(j.categories?.location || '').trim(),
          workMode: work || undefined,
          employmentType: String(j.categories?.commitment || '').trim() || undefined,
          description: buildLeverDescription(j),
          opportunityType: 'Job',
          source: 'Lever',
          sourceBadge: 'Live',
          postedAt: typeof j.createdAt === 'number' ? new Date(j.createdAt).toISOString() : undefined,
        };
      });
  });
  for (const list of lvResults) allRaw.push(...list);

  // 3. Ashby (14 boards — already includes descriptionPlain + employmentType + workplaceType)
  const abResults = await mapWithConcurrency(ASHBY_BOARDS, 7, async ([slug, company]) => {
    const data = await fetchJsonSafe(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, 12000);
    if (!Array.isArray(data?.jobs)) {
      failedBoardKeys.add(`ab:${slug.toLowerCase()}`);
      return [];
    }
    activeCompanies.add(company);
    return data.jobs
      .filter((j) => j?.isListed !== false && j?.title && (j?.jobUrl || j?.applyUrl))
      .map((j) => {
        const baseLoc = String(j.location || '').trim();
        const sec = Array.isArray(j.secondaryLocations)
          ? j.secondaryLocations.map((s) => s?.location).filter(Boolean).slice(0, 2).join('; ')
          : '';
        const fullLoc = sec && !baseLoc.includes(sec)
          ? [baseLoc, sec].filter(Boolean).join('; ')
          : baseLoc;
        const work = j.isRemote ? 'Remote' : String(j.workplaceType || '').trim() || undefined;
        return {
          id: hashId(`ab-${slug}`, String(j.id || j.jobUrl)),
          title: String(j.title).trim(),
          company,
          category: String(j.department || j.team || ''),
          url: cleanApplyUrl(j.jobUrl || j.applyUrl),
          location: fullLoc,
          workMode: work,
          employmentType: String(j.employmentType || '').trim() || undefined,
          description: String(j.descriptionPlain || j.descriptionHtml || ''),
          opportunityType: 'Job',
          source: 'Ashby',
          sourceBadge: 'Live',
          postedAt: j.publishedAt || undefined,
        };
      });
  });
  for (const list of abResults) allRaw.push(...list);

  // 4. SmartRecruiters (list endpoint provides typeOfEmployment, experienceLevel, remote/hybrid flags)
  const srResults = await mapWithConcurrency(SMARTRECRUITERS_BOARDS, 4, async ([slug, company, idPrefix]) => {
    const pages = await Promise.all([
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=0&country=in`, 10000),
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=100&country=in`, 10000),
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=0`, 10000),
    ]);
    const anySucceeded = pages.some((p) => Array.isArray(p?.content));
    if (!anySucceeded) {
      failedBoardKeys.add(`sr:${slug.toLowerCase()}`);
      return [];
    }
    const rawItems = pages.flatMap((p) => (Array.isArray(p?.content) ? p.content : []));
    if (rawItems.length === 0) return [];
    activeCompanies.add(company);
    return rawItems
      .filter((j) => j?.name && j?.id)
      .map((j) => {
        const fullLoc = String(
          j.location?.fullLocation || [j.location?.city, j.location?.country].filter(Boolean).join(', ')
        ).trim();
        const work = j.location?.remote
          ? 'Remote'
          : j.location?.hybrid
          ? 'Hybrid'
          : undefined;
        const empType = String(j.typeOfEmployment?.label || '').trim() || undefined;
        const expLabel = String(j.experienceLevel?.label || '').trim();
        const compId = j.company?.identifier || idPrefix;
        return {
          id: hashId(`sr-${slug}`, String(j.id)),
          title: String(j.name).trim(),
          company,
          category: String(j.function?.label || j.department?.label || ''),
          url: `https://jobs.smartrecruiters.com/${compId}/${j.id}`,
          location: fullLoc,
          workMode: work,
          employmentType: empType,
          description: expLabel && !/not\s*applicable/i.test(expLabel) ? `Experience level: ${expLabel}` : '',
          srSlug: slug,
          srPostingId: String(j.id),
          opportunityType: 'Job',
          source: 'SmartRecruiters',
          sourceBadge: 'Live',
          postedAt: j.releasedDate || undefined,
        };
      });
  });
  for (const list of srResults) allRaw.push(...list);

  // 5. Public Live Remote Feeds + SpeedyApply + SimplifyJobs
  const [remotive, jobicy, himalayas, remoteOk, arbeitnow, saSweInt, saAiInt, saSweNg, saAiNg, simp27, simp26, simpNg] =
    await Promise.all([
      fetchJsonSafe('https://remotive.com/api/remote-jobs?limit=60'),
      fetchJsonSafe('https://jobicy.com/api/v2/remote-jobs?count=50'),
      fetchJsonSafe('https://himalayas.app/jobs/api?limit=50'),
      fetchJsonSafe('https://remoteok.com/api'),
      fetchJsonSafe('https://www.arbeitnow.com/api/job-board-api'),
      fetchTextSafe('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/INTERN_INTL.md'),
      fetchTextSafe('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/INTERN_INTL.md'),
      fetchTextSafe('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchTextSafe('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json', 12000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/.github/scripts/listings.json', 12000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json', 12000),
    ]);

  if (!Array.isArray(remotive?.jobs)) failedBoardKeys.add('rem');
  if (!Array.isArray(jobicy?.jobs)) failedBoardKeys.add('jby');
  if (!Array.isArray(himalayas?.jobs)) failedBoardKeys.add('him');
  if (!Array.isArray(remoteOk)) failedBoardKeys.add('rok');
  if (!Array.isArray(arbeitnow?.data)) failedBoardKeys.add('arb');
  if (!saSweInt && !saAiInt && !saSweNg && !saAiNg) failedBoardKeys.add('sa');
  if (!Array.isArray(simp27) && !Array.isArray(simp26) && !Array.isArray(simpNg)) failedBoardKeys.add('simp');

  if (Array.isArray(remotive?.jobs)) {
    for (const j of remotive.jobs) {
      if (!j?.title || !j?.url) continue;
      allRaw.push({
        id: hashId('rem', String(j.id || j.url)),
        title: String(j.title).trim(),
        company: String(j.company_name || 'Remote Team').trim(),
        category: String(j.category || ''),
        url: cleanApplyUrl(j.url),
        location: String(j.candidate_required_location || '').trim(),
        workMode: 'Remote',
        employmentType: String(j.job_type || '').replace(/_/g, ' ').trim() || undefined,
        stipend: j.salary ? String(j.salary).trim() : '',
        description: String(j.description || ''),
        opportunityType: 'Job',
        source: 'Remotive',
        sourceBadge: 'Live',
        postedAt: j.publication_date || undefined,
      });
    }
  }

  if (Array.isArray(jobicy?.jobs)) {
    for (const j of jobicy.jobs) {
      if (!j?.jobTitle || !j?.url) continue;
      const empTypes = Array.isArray(j.jobType) ? j.jobType.join(', ') : String(j.jobType || '');
      const lvl = String(j.jobLevel || '');
      const fb = /intern/i.test(lvl) ? 'Internship' : /entry|junior|grad/i.test(lvl) ? 'New Grad' : 'Job';
      allRaw.push({
        id: hashId('jby', String(j.id || j.url)),
        title: String(j.jobTitle).trim(),
        company: String(j.companyName || 'Remote Team').trim(),
        category: Array.isArray(j.jobIndustry) ? j.jobIndustry.join(' ') : String(j.jobIndustry || ''),
        url: cleanApplyUrl(j.url),
        location: String(j.jobGeo || '').trim(),
        workMode: 'Remote',
        employmentType: empTypes || undefined,
        description: String(j.jobDescription || j.jobExcerpt || ''),
        opportunityType: fb,
        source: 'Jobicy',
        sourceBadge: 'Live',
        postedAt: j.pubDate || undefined,
        explicitDeadline: j.expiryDate || undefined,
      });
    }
  }

  if (Array.isArray(himalayas?.jobs)) {
    for (const j of himalayas.jobs) {
      if (!j?.title || !(j?.applicationLink || j?.guid)) continue;
      const locs = Array.isArray(j.locationRestrictions) && j.locationRestrictions.length > 0
        ? j.locationRestrictions.slice(0, 3).join('; ')
        : '';
      const sen = Array.isArray(j.seniority) ? j.seniority.join(' ') : '';
      const fb = /intern/i.test(sen) ? 'Internship' : /entry|junior|grad/i.test(sen) ? 'New Grad' : 'Job';
      allRaw.push({
        id: hashId('him', String(j.guid || j.applicationLink)),
        title: String(j.title).trim(),
        company: String(j.companyName || 'Remote Company').trim(),
        category: Array.isArray(j.categories) ? j.categories.join(' ') : '',
        url: cleanApplyUrl(j.applicationLink || j.guid),
        location: locs || 'Worldwide',
        workMode: 'Remote',
        employmentType: String(j.employmentType || '').trim() || undefined,
        stipend: formatSalaryRange(j.minSalary, j.maxSalary, j.currency, j.salaryPeriod),
        description: String(j.description || j.excerpt || ''),
        opportunityType: fb,
        source: 'Himalayas',
        sourceBadge: 'Live',
        postedAt: typeof j.pubDate === 'number' ? new Date(j.pubDate * 1000).toISOString() : j.pubDate || undefined,
        explicitDeadline: typeof j.expiryDate === 'number' ? new Date(j.expiryDate * 1000).toISOString() : j.expiryDate || undefined,
      });
    }
  }

  if (Array.isArray(remoteOk)) {
    for (const j of remoteOk.slice(1, 70)) {
      if (!j?.position || !(j?.apply_url || j?.url)) continue;
      allRaw.push({
        id: hashId('rok', String(j.id || j.slug || j.url)),
        title: String(j.position).trim(),
        company: String(j.company || 'Remote Team').trim(),
        category: Array.isArray(j.tags) ? j.tags.join(' ') : '',
        url: cleanApplyUrl(j.apply_url || j.url),
        location: String(j.location || '').trim(),
        workMode: 'Remote',
        stipend: formatSalaryRange(j.salary_min, j.salary_max, 'USD', 'year'),
        description: String(j.description || ''),
        opportunityType: 'Job',
        source: 'RemoteOK',
        sourceBadge: 'Live',
        postedAt: j.date || undefined,
      });
    }
  }

  if (Array.isArray(arbeitnow?.data)) {
    for (const j of arbeitnow.data.slice(0, 60)) {
      if (!j?.title || !j?.url) continue;
      allRaw.push({
        id: hashId('arb', String(j.slug || j.url)),
        title: String(j.title).trim(),
        company: String(j.company_name || 'Hiring Team').trim(),
        category: Array.isArray(j.tags) ? j.tags.join(' ') : '',
        url: cleanApplyUrl(j.url),
        location: String(j.location || '').trim(),
        workMode: j.remote ? 'Remote' : undefined,
        employmentType: Array.isArray(j.job_types) ? j.job_types.join(', ') : undefined,
        description: String(j.description || ''),
        opportunityType: 'Job',
        source: 'Arbeitnow',
        sourceBadge: 'Live',
        postedAt: typeof j.created_at === 'number' ? new Date(j.created_at * 1000).toISOString() : undefined,
      });
    }
  }

  allRaw.push(
    ...parseSpeedyApplyMD(saSweInt, 'Internship', '2026 2027 2028'),
    ...parseSpeedyApplyMD(saAiInt, 'Internship', '2026 2027 2028'),
    ...parseSpeedyApplyMD(saSweNg, 'New Grad', '2025 2026'),
    ...parseSpeedyApplyMD(saAiNg, 'New Grad', '2025 2026')
  );

  const addSimplifyList = (arr, kind, tag, batchHint) => {
    if (!Array.isArray(arr)) return;
    const active = arr.filter((i) => i?.active === true && i?.url);
    for (const item of active.slice(-450)) {
      const locs = Array.isArray(item.locations) ? item.locations.join('; ') : '';
      allRaw.push({
        id: hashId(`simp-${tag}`, `${item.company_name || item.company}-${item.title}-${item.url}`),
        title: String(item.title || '').trim(),
        company: String(item.company_name || item.company || '').trim(),
        url: cleanApplyUrl(item.url),
        location: locs,
        opportunityType: kind,
        employmentType: kind === 'Internship' ? 'Internship' : 'Full-time',
        source: 'SimplifyJobs',
        sourceBadge: 'Rolling',
        batchHint,
        postedAt: typeof item.date_posted === 'number'
          ? new Date(item.date_posted * 1000).toISOString()
          : item.date_posted || undefined,
      });
    }
  };
  addSimplifyList(simp27, 'Internship', '27', '2027 2028');
  addSimplifyList(simp26, 'Internship', '26', '2026 2027');
  addSimplifyList(simpNg, 'New Grad', 'ng', '2025 2026');

  // Deduplicate cleanly (Direct ATS > Live API > GitHub curated)
  const dedupe = new Map();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  for (const raw of allRaw) {
    if (!raw?.title || !raw?.url || !raw?.company) continue;
    const key = `${normalizeTextForDedupe(raw.company)}::${normalizeTextForDedupe(raw.title)}`;
    const existing = dedupe.get(key);
    if (!existing || getSourcePriority(raw.source) < getSourcePriority(existing.source)) {
      dedupe.set(key, raw);
    }
  }

  const freshIndiaRows = [];
  const freshGlobalRows = [];
  const srNeedsDetail = [];

  for (const raw of dedupe.values()) {
    const prevById = prev.byId.get(raw.id);
    const rk = `${normalizeTextForDedupe(raw.company)}::${normalizeTextForDedupe(raw.title)}`;
    const prevMatch = prevById || prev.byRoleKey.get(rk);

    const normalized = normalizeJobRecord(
      {
        ...raw,
        firstSeenAt: prevMatch?.firstSeenAt || prevMatch?.postedAt || undefined,
        postedAt: raw.postedAt || prevById?.postedAt || undefined,
        linkCheckedAt: prevById?.linkCheckedAt || null,
      },
      nowIso
    );

    const repost = detectRepost(prevMatch, normalized);
    normalized.repostedAt = repost.repostedAt;
    normalized.repostCount = repost.repostCount;

    // Drop listings whose REAL employer deadline has already passed
    if (normalized.deadline) {
      const exp = new Date(normalized.deadline);
      if (!isNaN(exp.getTime()) && exp < startOfToday) continue;
    }

    // Skip listings previously confirmed definitively dead/closed
    if (prev.closedIds.has(normalized.id)) continue;

    // Check India eligibility per location entry (so "Remote, Canada; Remote, India; Remote, United States" passes!)
    const isIndia = isIndiaLocation(normalized.raw.location || normalized.location);
    const isOpenRemote =
      normalized.workMode === 'Remote' &&
      isIndiaEligibleRemote(normalized.raw.location || normalized.location, raw.description || '');

    if (isIndia || isOpenRemote) {
      freshIndiaRows.push(normalized);
      if (
        raw.source === 'SmartRecruiters' &&
        raw.srSlug &&
        raw.srPostingId &&
        normalized.experienceLevel === NOT_SPECIFIED
      ) {
        srNeedsDetail.push({ raw, normalized, index: freshIndiaRows.length - 1 });
      }
    }
    if (!isIndia || isExplicitlyGlobalLocation(normalized.raw.location)) {
      // Exclude completely unspecified locations from labeling as global
      if (normalized.location !== NOT_SPECIFIED || normalized.workMode === 'Remote') {
        freshGlobalRows.push(normalized);
      }
    }
  }

  // Condition 6: Enrich SmartRecruiters "Not specified" experience India roles using per-job detail endpoint
  let srEnrichedCount = 0;
  let srDetailAttempted = srNeedsDetail.length;
  if (srNeedsDetail.length > 0) {
    await mapWithConcurrency(srNeedsDetail, 8, async ({ raw, normalized, index }) => {
      const detail = await fetchJsonSafe(
        `https://api.smartrecruiters.com/v1/companies/${raw.srSlug}/postings/${raw.srPostingId}`,
        8000
      );
      if (!detail?.jobAd?.sections) return;
      const secs = detail.jobAd.sections;
      const combinedDesc = [
        raw.description || '',
        secs.jobDescription?.text || '',
        secs.qualifications?.text || '',
        secs.additionalInformation?.text || '',
      ]
        .filter(Boolean)
        .join('\n');
      if (!combinedDesc.trim()) return;
      const updated = normalizeJobRecord(
        {
          ...raw,
          description: combinedDesc,
          firstSeenAt: normalized.firstSeenAt,
          postedAt: raw.postedAt || normalized.postedAt || undefined,
          linkCheckedAt: normalized.linkCheckedAt || null,
        },
        nowIso
      );
      updated.repostedAt = normalized.repostedAt;
      updated.repostCount = normalized.repostCount;
      if (updated.experienceLevel !== NOT_SPECIFIED) srEnrichedCount++;
      freshIndiaRows[index] = updated;
    });
  }

  // Failed source fetches must NOT delete last-known-good jobs!
  const mergedIndia = mergeRowsPreservingFailedBoards({
    freshRows: freshIndiaRows,
    previousRows: prev.indiaRows,
    failedBoardKeys,
    closedIds: prev.closedIds,
  });
  const mergedGlobal = mergeRowsPreservingFailedBoards({
    freshRows: freshGlobalRows,
    previousRows: prev.globalRows,
    failedBoardKeys,
    closedIds: prev.closedIds,
  });

  // Condition 2: If lv:paytm STILL failed AND no previous Paytm rows exist, restore from 3ef7271
  // keeping the original lastVerifiedAt date and dropping any role whose official link is closed.
  let paytmFallbackUsed = false;
  let paytmFallbackKept = 0;
  let paytmFallbackDropped = 0;
  const hasPaytm = mergedIndia.rows.some((r) => r.company === 'Paytm');
  if (failedBoardKeys.has('lv:paytm') && !hasPaytm) {
    try {
      const oldMeta = JSON.parse(
        execSync('git show 3ef7271:career-app/public/data/jobs-meta.json', {
          encoding: 'utf8',
          maxBuffer: 10 * 1024 * 1024,
        })
      );
      const oldIndia = JSON.parse(
        execSync('git show 3ef7271:career-app/public/data/jobs-india.json', {
          encoding: 'utf8',
          maxBuffer: 50 * 1024 * 1024,
        })
      );
      const oldSyncedAt = oldMeta?.syncedAt || '2026-12-26T12:01:00.000Z';
      const oldPaytm = oldIndia.filter((r) => r.company === 'Paytm' && r.applyUrl);
      if (oldPaytm.length > 0) {
        paytmFallbackUsed = true;
        const checked = await mapWithConcurrency(oldPaytm, 10, async (r) => {
          try {
            const res = await fetch(r.applyUrl, {
              method: 'HEAD',
              redirect: 'follow',
              signal: AbortSignal.timeout(6000),
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; careerstart-linkcheck/1.0)' },
            });
            if (isDefinitiveDeadStatus(res.status) || isClosedJobResponse(res.url, '')) {
              return null;
            }
            if (res.status === 405 || res.status === 403 || res.status === 400) {
              const g = await fetch(r.applyUrl, {
                method: 'GET',
                redirect: 'follow',
                signal: AbortSignal.timeout(6000),
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; careerstart-linkcheck/1.0)' },
              });
              if (isDefinitiveDeadStatus(g.status) || isClosedJobResponse(g.url, await g.text())) {
                return null;
              }
            }
          } catch {
            // Inconclusive timeout — keep with old lastVerifiedAt
          }
          return normalizeJobRecord(
            {
              id: r.id,
              title: r.title,
              company: r.company,
              location: r.location,
              url: r.applyUrl,
              workMode: r.workMode === 'Full-Time' ? undefined : r.workMode,
              stipend: r.stipend && r.stipend !== 'Not disclosed' ? r.stipend : undefined,
              source: r.source || 'Lever',
              sourceBadge: r.sourceBadge || 'Live',
              postedAt: r.postedAt || null,
              firstSeenAt: r.postedAt || oldSyncedAt,
              lastVerifiedAt: oldSyncedAt, // KEEP old "Last verified" date honestly!
              opportunityType: r.opportunityType || 'Job',
            },
            oldSyncedAt
          );
        });
        for (const item of checked) {
          if (item && !prev.closedIds.has(item.id)) {
            mergedIndia.rows.push(item);
            paytmFallbackKept++;
          } else {
            paytmFallbackDropped++;
          }
        }
      }
    } catch (err) {
      console.warn('Could not load Paytm fallback from 3ef7271:', err?.message || err);
    }
  }

  const indiaRows = mergedIndia.rows;
  const globalRows = mergedGlobal.rows;

  // Sort freshest & direct ATS first
  const sortFn = (a, b) => {
    const pa = getSourcePriority(a.source);
    const pb = getSourcePriority(b.source);
    if (pa !== pb) return pa - pb;
    const at = a.postedAt ? new Date(a.postedAt).getTime() : 0;
    const bt = b.postedAt ? new Date(b.postedAt).getTime() : 0;
    return bt - at;
  };
  indiaRows.sort(sortFn);
  globalRows.sort(sortFn);

  const trimmedIndia = indiaRows.slice(0, INDIA_MAX_ROWS);
  const trimmedGlobal = globalRows.slice(0, GLOBAL_MAX_ROWS);

  // Condition 1: Reject empty writes or sharp unexpected drops BEFORE writing any file
  const allowLargeDrop = process.env.ALLOW_LARGE_DROP === '1';
  const indiaSafety = isSafeSnapshotWrite({
    nextCount: trimmedIndia.length,
    prevCount: prev.indiaRows.length,
    failedBoardCount: failedBoardKeys.size,
    allowLargeDrop,
  });
  const globalSafety = isSafeSnapshotWrite({
    nextCount: trimmedGlobal.length,
    prevCount: prev.globalRows.length,
    failedBoardCount: failedBoardKeys.size,
    allowLargeDrop,
  });
  if (!indiaSafety.ok) {
    console.error(`Aborting snapshot write (India): ${indiaSafety.reason}. Previous files untouched.`);
    process.exit(1);
  }
  if (!globalSafety.ok) {
    console.error(`Aborting snapshot write (Global): ${globalSafety.reason}. Previous files untouched.`);
    process.exit(1);
  }

  const countSources = (arr) => {
    const map = {};
    for (const r of arr) map[r.source] = (map[r.source] || 0) + 1;
    return map;
  };

  const directSources = new Set(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters']);
  const meta = {
    syncedAt: nowIso,
    totalIndia: trimmedIndia.length,
    totalGlobal: trimmedGlobal.length,
    directAtsIndia: trimmedIndia.filter((r) => directSources.has(r.source)).length,
    directAtsGlobal: trimmedGlobal.filter((r) => directSources.has(r.source)).length,
    companyCount: activeCompanies.size,
    sourcesIndia: countSources(trimmedIndia),
    sourcesGlobal: countSources(trimmedGlobal),
    failedSources: Array.from(failedBoardKeys).sort(),
    preservedFromLastRun: {
      india: mergedIndia.preservedCount,
      global: mergedGlobal.preservedCount,
    },
    smartRecruitersDetail: {
      attempted: srDetailAttempted,
      enrichedExperience: srEnrichedCount,
    },
    paytmFallback: paytmFallbackUsed
      ? { used: true, kept: paytmFallbackKept, droppedClosed: paytmFallbackDropped }
      : { used: false },
    repostedCount: trimmedIndia.filter((r) => r.repostCount > 0).length,
    durationMs: Date.now() - startMs,
    schemaVersion: 2,
  };

  // Atomic writes (temp file + fsync + rename) so previous files are never corrupted
  await writeFileAtomic(INDIA_OUT, JSON.stringify(trimmedIndia));
  await writeFileAtomic(GLOBAL_OUT, JSON.stringify(trimmedGlobal));
  await writeFileAtomic(META_OUT, JSON.stringify(meta, null, 2));

  console.log('Sync complete:', JSON.stringify(meta, null, 2));
}

main().catch((err) => {
  console.error('sync-jobs failed:', err);
  process.exit(1);
});
