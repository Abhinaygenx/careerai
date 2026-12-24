#!/usr/bin/env node
/**
 * Zero-dependency background job & internship snapshot sync for careerstart.in.
 * Polls 76 verified direct employer ATS boards (Greenhouse, Lever, Ashby, SmartRecruiters)
 * plus live remote & new-grad feeds, deduplicates cleanly, preserves firstSeenAt timestamps,
 * drops closed roles automatically, and writes compact CDN-ready snapshots under public/data/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../public/data');
const INDIA_OUT = path.join(DATA_DIR, 'jobs-india.json');
const GLOBAL_OUT = path.join(DATA_DIR, 'jobs-global.json');
const META_OUT = path.join(DATA_DIR, 'jobs-meta.json');

const GLOBAL_MAX_ROWS = 3500;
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

function cleanApplyUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    for (const k of [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'ref', 'referer', 'source', 'gh_src', 'lever-source', 'fbclid', 'gclid',
      'mc_cid', 'mc_eid',
    ]) {
      u.searchParams.delete(k);
    }
    return u.toString();
  } catch {
    return String(raw || '').trim();
  }
}

function normalizeTextForDedupe(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|pvt|private|limited|technologies|tech|software|india)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getSourcePriority(source) {
  if (source === 'Greenhouse' || source === 'Lever' || source === 'Ashby' || source === 'SmartRecruiters') {
    return 0;
  }
  if (['Remotive', 'Jobicy', 'Himalayas', 'RemoteOK', 'Arbeitnow'].includes(source)) return 1;
  return 2;
}

function isIndiaLocation(loc) {
  const cleaned = String(loc || '')
    .toLowerCase()
    .replace(/\b(in[\s-]?office|in[\s-]?person|sign[\s-]?in|log[\s-]?in|built[\s-]?in)\b/g, ' ');
  if (/\b(indianapolis|indiana)\b/.test(cleaned)) return false;
  const kw = [
    'india', 'bengaluru', 'bangalore', 'mumbai', 'pune', 'hyderabad',
    'noida', 'gurugram', 'gurgaon', 'chennai', 'delhi', 'ncr', 'kolkata',
    'coimbatore', 'kochi', 'ahmedabad', 'jaipur', 'indore', 'patna',
    'chandigarh', 'trivandrum', 'thiruvananthapuram', 'bhubaneswar',
    'nagpur', 'vadodara', 'surat', 'karnataka', 'maharashtra', 'telangana',
    'tamil nadu', 'uttar pradesh', 'haryana', 'west bengal',
  ];
  if (kw.some((k) => cleaned.includes(k))) return true;
  return /(?:,\s*|-\s*|\(\s*)IN(?:\s|$|,|\))/.test(String(loc || ''));
}

function isIndiaEligibleRemote(loc) {
  const raw = String(loc || '');
  const l = raw.toLowerCase();
  if (isIndiaLocation(raw)) return true;
  if (!/\b(remote|worldwide|anywhere|global|wfh|distributed)\b/.test(l)) return false;
  if (/\b(worldwide|anywhere|global|apac|asia|south asia|all countries|international)\b/.test(l)) {
    return true;
  }
  const restricted = /\b(us|usa|u\.s\.|united states|us-remote|canada|uk|united kingdom|europe|eu|emea|germany|france|spain|netherlands|poland|ireland|brazil|latam|latin america|mexico|americas|north america|australia|anz|california|texas|new york|nyc|seattle|london|berlin|dublin|toronto|tokyo|japan|singapore|israel)\b/;
  if (restricted.test(l)) return false;
  return /^remote(?:\s*\(remote\))?$/i.test(raw.trim());
}

function getCategory(title, category = '') {
  const t = `${title} ${category}`.toLowerCase();
  if (/(design|ui\/ux|\bux\b|\bui\b|product designer|graphic|brand designer|illustrator|motion|creative)/.test(t)) {
    return 'Design';
  }
  if (/(marketing|growth|seo|content|copywriter|social media|brand|communications|pr\b|demand gen|community)/.test(t)) {
    return 'Marketing';
  }
  if (/(finance|accounting|audit|tax|actuary|quant|trading|investment|banking|fp&a|treasury|controller|payroll|risk analyst)/.test(t)) {
    return 'Finance';
  }
  return 'Tech';
}

function inferOpportunityKind(title, fallback = 'Job') {
  const t = String(title || '').toLowerCase();
  if (/(intern|co-op|coop|trainee|apprentice)/.test(t)) return 'Internship';
  if (/(new grad|graduate|entry[\s-]?level|fresher|early career|university|campus|sde[\s-]?1\b|0[\s-]*1\s*y)/.test(t)) {
    return 'New Grad';
  }
  return fallback;
}

function inferExperienceLevel(title, kind) {
  const t = String(title || '').toLowerCase();
  if (
    kind === 'Internship' ||
    kind === 'New Grad' ||
    /\b(intern|co-op|coop|trainee|apprentice|fresher|new grad|graduate|entry[\s-]?level|early career|university)\b/.test(t)
  ) {
    return 'Fresher / 0–1 yr';
  }
  if (/\b(senior|sr\.?|staff|principal|lead|architect|manager|director|head of|vp|distinguished|iii|iv|l5|l6)\b/.test(t)) {
    return '3+ yrs';
  }
  return '1–3 yrs';
}

function inferBatches(title, kind, sourceHint = '') {
  const text = `${title} ${sourceHint}`.toLowerCase();
  const found = new Set();
  for (const yr of ['2025', '2026', '2027', '2028']) {
    if (text.includes(yr)) found.add(yr);
  }
  if (found.size > 0) return Array.from(found).sort();
  if (kind === 'Internship') return ['2026', '2027', '2028'];
  if (kind === 'New Grad') return ['2025', '2026'];
  return [];
}

function formatSalaryRange(min, max, currency, period) {
  if (!min && !max) return '';
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const suffix = String(period || '').toLowerCase().includes('month') ? '/mo' : '/yr';
  if (min && max && max >= min) {
    return `${sym}${Math.round(min).toLocaleString()}–${Math.round(max).toLocaleString()}${suffix}`;
  }
  const single = min || max;
  return single ? `${sym}${Math.round(single).toLocaleString()}+${suffix}` : '';
}

function sanitizeLocation(raw, fallback) {
  const s = String(raw || '').trim();
  if (!s || /^(in[\s-]?office|hybrid|onsite|on-site)$/i.test(s)) return fallback;
  return s;
}

async function fetchJsonSafe(url, timeoutMs = 8000) {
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

async function fetchTextSafe(url, timeoutMs = 8000) {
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
        type: getCategory(title),
        url: cleanApplyUrl(url),
        location: location || 'Global',
        opportunityType: kind,
        duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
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

async function loadPreviousFirstSeen() {
  const map = new Map();
  for (const file of [INDIA_OUT, GLOBAL_OUT]) {
    try {
      const raw = await fs.readFile(file, 'utf8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const row of arr) {
          if (row?.id && row?.postedAt) map.set(row.id, row.postedAt);
        }
      }
    } catch {
      // first run
    }
  }
  return map;
}

async function main() {
  const startMs = Date.now();
  const nowIso = new Date().toISOString();
  const prevFirstSeen = await loadPreviousFirstSeen();
  const allRaw = [];
  const activeCompanies = new Set();

  // 1. Greenhouse (49 boards — ALL open roles, NO per-company cap!)
  const ghResults = await mapWithConcurrency(GREENHOUSE_BOARDS, 10, async ([slug, company]) => {
    const data = await fetchJsonSafe(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`, 8000);
    if (!Array.isArray(data?.jobs)) return [];
    activeCompanies.add(company);
    return data.jobs
      .filter((j) => j?.title && j?.absolute_url)
      .map((j) => {
        const title = String(j.title).trim();
        const kind = inferOpportunityKind(title, 'Job');
        const loc = sanitizeLocation(j.location?.name, 'Global');
        return {
          id: hashId(`gh-${slug}`, String(j.id || j.absolute_url)),
          title,
          company,
          type: getCategory(title),
          url: cleanApplyUrl(j.absolute_url),
          location: loc,
          duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
          opportunityType: kind,
          source: 'Greenhouse',
          sourceBadge: 'Live',
          postedAt: j.first_published || j.updated_at || undefined,
          explicitDeadline: j.application_deadline || undefined,
        };
      });
  });
  for (const list of ghResults) allRaw.push(...list);

  // 2. Lever (7 boards — ALL open roles!)
  const lvResults = await mapWithConcurrency(LEVER_BOARDS, 5, async ([slug, company]) => {
    const data = await fetchJsonSafe(`https://api.lever.co/v0/postings/${slug}?mode=json`, 9000);
    if (!Array.isArray(data)) return [];
    activeCompanies.add(company);
    return data
      .filter((j) => j?.text && (j?.hostedUrl || j?.applyUrl))
      .map((j) => {
        const title = String(j.text).trim();
        const kind = inferOpportunityKind(title, 'Job');
        const loc = sanitizeLocation(j.categories?.location, 'Global');
        const work = String(j.workplaceType || '').toLowerCase();
        return {
          id: hashId(`lv-${slug}`, String(j.id || j.hostedUrl)),
          title,
          company,
          type: getCategory(title, String(j.categories?.department || j.categories?.team || '')),
          url: cleanApplyUrl(j.hostedUrl || j.applyUrl),
          location: loc,
          workMode: work.includes('remote') ? 'Remote' : work.includes('hybrid') ? 'Hybrid' : undefined,
          duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
          opportunityType: kind,
          source: 'Lever',
          sourceBadge: 'Live',
          postedAt: typeof j.createdAt === 'number' ? new Date(j.createdAt).toISOString() : undefined,
        };
      });
  });
  for (const list of lvResults) allRaw.push(...list);

  // 3. Ashby (14 boards — ALL open roles!)
  const abResults = await mapWithConcurrency(ASHBY_BOARDS, 7, async ([slug, company]) => {
    const data = await fetchJsonSafe(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, 8000);
    if (!Array.isArray(data?.jobs)) return [];
    activeCompanies.add(company);
    return data.jobs
      .filter((j) => j?.isListed !== false && j?.title && (j?.jobUrl || j?.applyUrl))
      .map((j) => {
        const title = String(j.title).trim();
        const kind = inferOpportunityKind(title, 'Job');
        const baseLoc = sanitizeLocation(j.location, j.isRemote ? 'Remote' : 'Global');
        const sec = Array.isArray(j.secondaryLocations)
          ? j.secondaryLocations.map((s) => s?.location).filter(Boolean).slice(0, 2).join(', ')
          : '';
        const fullLoc = sec && !baseLoc.includes(sec) ? `${baseLoc}; ${sec}` : baseLoc;
        const wp = String(j.workplaceType || '').toLowerCase();
        return {
          id: hashId(`ab-${slug}`, String(j.id || j.jobUrl)),
          title,
          company,
          type: getCategory(title, String(j.department || j.team || '')),
          url: cleanApplyUrl(j.jobUrl || j.applyUrl),
          location: j.isRemote && !/remote/i.test(fullLoc) ? `${fullLoc} (Remote)` : fullLoc,
          workMode: j.isRemote || wp.includes('remote') ? 'Remote' : wp.includes('hybrid') ? 'Hybrid' : undefined,
          duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
          opportunityType: kind,
          source: 'Ashby',
          sourceBadge: 'Live',
          postedAt: j.publishedAt || undefined,
        };
      });
  });
  for (const list of abResults) allRaw.push(...list);

  // 4. SmartRecruiters (6 major India/global boards — paginate up to 300/company for India + latest)
  const srResults = await mapWithConcurrency(SMARTRECRUITERS_BOARDS, 4, async ([slug, company, idPrefix]) => {
    const pages = await Promise.all([
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=0&country=in`, 8000),
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=100&country=in`, 8000),
      fetchJsonSafe(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=0`, 8000),
    ]);
    const rawItems = pages.flatMap((p) => (Array.isArray(p?.content) ? p.content : []));
    if (rawItems.length === 0) return [];
    activeCompanies.add(company);
    return rawItems
      .filter((j) => j?.name && j?.id)
      .map((j) => {
        const title = String(j.name).trim();
        const kind = inferOpportunityKind(title, 'Job');
        const fullLoc = sanitizeLocation(
          j.location?.fullLocation || [j.location?.city, j.location?.country].filter(Boolean).join(', '),
          'Global'
        );
        const isRemote = Boolean(j.location?.remote);
        const isHybrid = Boolean(j.location?.hybrid);
        const compId = j.company?.identifier || idPrefix;
        return {
          id: hashId(`sr-${slug}`, String(j.id)),
          title,
          company,
          type: getCategory(title, String(j.function?.label || j.department?.label || '')),
          url: `https://jobs.smartrecruiters.com/${compId}/${j.id}`,
          location: isRemote && !/remote/i.test(fullLoc) ? `${fullLoc} (Remote)` : fullLoc,
          workMode: isRemote ? 'Remote' : isHybrid ? 'Hybrid' : undefined,
          duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
          opportunityType: kind,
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

  if (Array.isArray(remotive?.jobs)) {
    for (const j of remotive.jobs) {
      if (!j?.title || !j?.url) continue;
      const title = String(j.title).trim();
      const loc = String(j.candidate_required_location || 'Worldwide');
      const kind = inferOpportunityKind(title, 'Job');
      allRaw.push({
        id: hashId('rem', String(j.id || j.url)),
        title,
        company: String(j.company_name || 'Remote Team').trim(),
        type: getCategory(title, String(j.category || '')),
        url: cleanApplyUrl(j.url),
        location: /remote/i.test(loc) ? loc : `${loc} (Remote)`,
        workMode: 'Remote',
        stipend: j.salary ? String(j.salary).trim() : '',
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: kind,
        source: 'Remotive',
        sourceBadge: 'Live',
        postedAt: j.publication_date || undefined,
      });
    }
  }

  if (Array.isArray(jobicy?.jobs)) {
    for (const j of jobicy.jobs) {
      if (!j?.jobTitle || !j?.url) continue;
      const title = String(j.jobTitle).trim();
      const geo = String(j.jobGeo || 'Remote');
      const fb = /entry|junior|intern|grad/i.test(String(j.jobLevel || '')) ? 'New Grad' : 'Job';
      const kind = inferOpportunityKind(title, fb);
      allRaw.push({
        id: hashId('jby', String(j.id || j.url)),
        title,
        company: String(j.companyName || 'Remote Team').trim(),
        type: getCategory(title, Array.isArray(j.jobIndustry) ? j.jobIndustry.join(' ') : String(j.jobIndustry || '')),
        url: cleanApplyUrl(j.url),
        location: /remote/i.test(geo) ? geo : `${geo} (Remote)`,
        workMode: 'Remote',
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: kind,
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
      const title = String(j.title).trim();
      const locs = Array.isArray(j.locationRestrictions) && j.locationRestrictions.length > 0
        ? j.locationRestrictions.slice(0, 2).join(', ')
        : 'Worldwide';
      const sen = Array.isArray(j.seniority) ? j.seniority.join(' ') : '';
      const fb = /intern/i.test(sen) ? 'Internship' : /entry|junior|grad/i.test(sen) ? 'New Grad' : 'Job';
      const kind = inferOpportunityKind(title, fb);
      allRaw.push({
        id: hashId('him', String(j.guid || j.applicationLink)),
        title,
        company: String(j.companyName || 'Remote Company').trim(),
        type: getCategory(title, Array.isArray(j.categories) ? j.categories.join(' ') : ''),
        url: cleanApplyUrl(j.applicationLink || j.guid),
        location: /remote/i.test(locs) ? locs : `${locs} (Remote)`,
        workMode: 'Remote',
        stipend: formatSalaryRange(j.minSalary, j.maxSalary, j.currency, j.salaryPeriod),
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: kind,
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
      const title = String(j.position).trim();
      const loc = String(j.location || 'Worldwide').trim();
      const kind = inferOpportunityKind(title, 'Job');
      allRaw.push({
        id: hashId('rok', String(j.id || j.slug || j.url)),
        title,
        company: String(j.company || 'Remote Team').trim(),
        type: getCategory(title, Array.isArray(j.tags) ? j.tags.join(' ') : ''),
        url: cleanApplyUrl(j.apply_url || j.url),
        location: /remote/i.test(loc) ? loc : `${loc} (Remote)`,
        workMode: 'Remote',
        stipend: formatSalaryRange(j.salary_min, j.salary_max, 'USD', 'year'),
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: kind,
        source: 'RemoteOK',
        sourceBadge: 'Live',
        postedAt: j.date || undefined,
      });
    }
  }

  if (Array.isArray(arbeitnow?.data)) {
    for (const j of arbeitnow.data.slice(0, 60)) {
      if (!j?.title || !j?.url) continue;
      const title = String(j.title).trim();
      const loc = sanitizeLocation(j.location, j.remote ? 'Remote (Global)' : 'Global');
      const kind = inferOpportunityKind(title, 'Job');
      allRaw.push({
        id: hashId('arb', String(j.slug || j.url)),
        title,
        company: String(j.company_name || 'Hiring Team').trim(),
        type: getCategory(title, Array.isArray(j.tags) ? j.tags.join(' ') : ''),
        url: cleanApplyUrl(j.url),
        location: j.remote && !/remote/i.test(loc) ? `${loc} (Remote)` : loc,
        workMode: j.remote ? 'Remote' : undefined,
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: kind,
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
      const locs = Array.isArray(item.locations) ? item.locations.join(', ') : 'Global';
      allRaw.push({
        id: hashId(`simp-${tag}`, `${item.company_name || item.company}-${item.title}-${item.url}`),
        title: String(item.title || '').trim(),
        company: String(item.company_name || item.company || '').trim(),
        type: getCategory(String(item.title || '')),
        url: cleanApplyUrl(item.url),
        location: locs,
        opportunityType: kind,
        duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
        source: 'SimplifyJobs',
        sourceBadge: 'Rolling',
        batchHint,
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
    // Drop expired explicit deadlines
    if (raw.explicitDeadline) {
      const exp = new Date(raw.explicitDeadline);
      if (!isNaN(exp.getTime()) && exp < startOfToday) continue;
    }
    const key = `${normalizeTextForDedupe(raw.company)}::${normalizeTextForDedupe(raw.title)}`;
    const existing = dedupe.get(key);
    if (!existing || getSourcePriority(raw.source) < getSourcePriority(existing.source)) {
      dedupe.set(key, raw);
    }
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);

  const finalize = (raw) => {
    const id = raw.id;
    const kind = raw.opportunityType || inferOpportunityKind(raw.title, 'Job');
    const expLevel = inferExperienceLevel(raw.title, kind);
    const batches = inferBatches(raw.title, kind, raw.batchHint || '');
    const postedAt = raw.postedAt || prevFirstSeen.get(id) || nowIso;
    const rawLoc = String(raw.location || 'Global');
    const workMode =
      raw.workMode ||
      (/remote/i.test(rawLoc)
        ? 'Remote'
        : /hybrid/i.test(rawLoc)
        ? 'Hybrid'
        : kind === 'Job' || kind === 'New Grad'
        ? 'Full-Time'
        : 'In-Office');

    // Place open roles on today..endOfMonth deterministically (explicit future deadline if inside current month)
    let deadlineIso;
    let isDeadlineEstimated = true;
    if (raw.explicitDeadline) {
      const exp = new Date(raw.explicitDeadline);
      if (!isNaN(exp.getTime()) && exp >= startOfToday) {
        deadlineIso = exp.toISOString();
        isDeadlineEstimated = false;
      }
    }
    if (!deadlineIso) {
      let h = 0;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
      const offset = Math.abs(h) % remainingDays;
      deadlineIso = new Date(year, month, now.getDate() + offset).toISOString();
    }

    const row = {
      id,
      title: raw.title,
      company: raw.company,
      deadline: deadlineIso,
      type: raw.type || 'Tech',
      stipend: raw.stipend || 'Not disclosed',
      duration: raw.duration || (kind === 'Internship' ? '3–6 Months' : 'Full-Time'),
      applyUrl: raw.url,
      location: rawLoc,
      workMode,
      opportunityType: kind,
      source: raw.source,
      sourceBadge: raw.sourceBadge || 'Live',
      postedAt,
      isDeadlineEstimated,
      batches,
      experienceLevel: expLevel,
    };
    return row;
  };

  const indiaRows = [];
  const globalRows = [];
  for (const raw of dedupe.values()) {
    const row = finalize(raw);
    const loc = row.location;
    if (isIndiaLocation(loc) || isIndiaEligibleRemote(loc)) {
      indiaRows.push(row);
    }
    if (!isIndiaLocation(loc) || /\b(worldwide|global|anywhere)\b/i.test(loc)) {
      globalRows.push(row);
    }
  }

  // Sort freshest & direct ATS first
  const sortFn = (a, b) => {
    const pa = getSourcePriority(a.source);
    const pb = getSourcePriority(b.source);
    if (pa !== pb) return pa - pb;
    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  };
  indiaRows.sort(sortFn);
  globalRows.sort(sortFn);

  const trimmedIndia = indiaRows.slice(0, INDIA_MAX_ROWS);
  const trimmedGlobal = globalRows.slice(0, GLOBAL_MAX_ROWS);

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
    durationMs: Date.now() - startMs,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await Promise.all([
    fs.writeFile(INDIA_OUT, JSON.stringify(trimmedIndia)),
    fs.writeFile(GLOBAL_OUT, JSON.stringify(trimmedGlobal)),
    fs.writeFile(META_OUT, JSON.stringify(meta, null, 2)),
  ]);

  console.log('Sync complete:', JSON.stringify(meta, null, 2));
}

main().catch((err) => {
  console.error('sync-jobs failed:', err);
  process.exit(1);
});
