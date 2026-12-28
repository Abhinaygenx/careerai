/**
 * Pure Daily Digest matcher & email renderer.
 * - Matches ONLY new, unsent roles against batch, skills (whole-term), and city.
 * - Never treats unknown batch or skills as a confirmed match — puts them in a
 *   separate clearly labelled "Check eligibility" section with explicit notes.
 * - Caps: 10 confirmed + 5 "Check eligibility", with a link to see more.
 * - Returns shouldSend=false when both sections are empty (send nothing!).
 */

import { cleanLocation, hasSeniorTitle, matchesWholeTerm, NOT_SPECIFIED } from './jobNormalizer.mjs';

export const MAX_CONFIRMED_PER_DIGEST = 10;
export const MAX_CHECK_PER_DIGEST = 5;

function escapeHtml(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeSkillsList(skills) {
  const arr = Array.isArray(skills) ? skills : String(skills || '').split(',');
  const out = [];
  const seen = new Set();
  for (const s of arr) {
    const clean = String(s || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Evaluates a single job against a subscriber's saved preferences.
 * Returns { bucket: 'confirmed' | 'check_eligibility' | 'skip', reasons: string[] }.
 */
export function classifyDigestRole(job, sub) {
  if (!job?.id) return { bucket: 'skip', reasons: [] };

  const batch = String(sub?.batch || '').trim();
  const city = String(sub?.city || '').trim();
  const skills = normalizeSkillsList(sub?.skills);
  const workModePref = String(sub?.workMode || 'All').trim();
  const levelPref = String(sub?.level || '').trim();

  // Work mode filter when user explicitly selected one
  if (workModePref && workModePref !== 'All' && (job.workMode || NOT_SPECIFIED) !== workModePref) {
    return { bucket: 'skip', reasons: [] };
  }

  // Strictly enforce level preference so "Check eligibility" never pulls in mid/senior or unspecified-level jobs
  const kind = job.opportunityType || 'Job';
  if (/intern|fresher|entry|0[–-]1/i.test(levelPref)) {
    if (hasSeniorTitle(job.raw?.title || job.title || '')) return { bucket: 'skip', reasons: [] };
    const isEntry = kind === 'Internship' || kind === 'New Grad' || job.experienceLevel === 'Fresher / 0–1 yr';
    if (!isEntry) return { bucket: 'skip', reasons: [] };
  } else if (levelPref === '1–3 yrs' || levelPref === '3+ yrs' || levelPref === 'Not specified') {
    if ((job.experienceLevel || NOT_SPECIFIED) !== levelPref) return { bucket: 'skip', reasons: [] };
  }

  const unknowns = [];
  const matches = [];

  // 1. Batch check
  if (batch) {
    const jobBatches = Array.isArray(job.batches) ? job.batches : [];
    if (jobBatches.length === 0) {
      if (hasSeniorTitle(job.raw?.title || job.title || '')) {
        return { bucket: 'skip', reasons: [] };
      }
      unknowns.push(`Batch not specified by employer (you selected ${batch})`);
    } else if (jobBatches.includes(batch)) {
      matches.push(`Batch ${batch}`);
    } else {
      return { bucket: 'skip', reasons: [] };
    }
  }

  // 2. City check (remote always satisfies city!)
  if (city) {
    const userCity = cleanLocation(city).toLowerCase();
    const jobLoc = cleanLocation(job.location || '').toLowerCase();
    if (job.workMode === 'Remote') {
      matches.push('Remote');
    } else if (!jobLoc || jobLoc === NOT_SPECIFIED.toLowerCase()) {
      unknowns.push(`Location not specified (you selected ${city})`);
    } else if (jobLoc.includes(userCity) || userCity.includes(jobLoc)) {
      matches.push(job.location);
    } else {
      return { bucket: 'skip', reasons: [] };
    }
  }

  // 3. Whole-term skill check (never invents skills; Java != JavaScript; no ordinary go/R)
  if (skills.length > 0) {
    const jobSkills = Array.isArray(job.skills) ? job.skills : [];
    const matched = skills.filter((s) => {
      if (jobSkills.some((js) => String(js).toLowerCase() === s.toLowerCase())) return true;
      return matchesWholeTerm(job.title || '', s);
    });
    if (matched.length > 0) {
      matches.push(`Skills: ${matched.join(', ')}`);
    } else if (jobSkills.length === 0) {
      unknowns.push('Skills not listed in summary — check posting');
    } else {
      // Employer listed other skills, didn't confirm user's — keep in Check eligibility, NEVER reject harshly
      unknowns.push(`Requested skills not confirmed (${skills.slice(0, 3).join(', ')})`);
    }
  }

  if (unknowns.length === 0) {
    return { bucket: 'confirmed', reasons: matches };
  }
  return { bucket: 'check_eligibility', reasons: [...matches, ...unknowns] };
}

/**
 * Builds the capped daily digest payload for one subscriber, excluding already-sent job IDs.
 */
export function buildDailyDigest({ jobs = [], subscriber, sentJobIds = new Set() }) {
  const sent = sentJobIds instanceof Set ? sentJobIds : new Set(sentJobIds);
  const confirmedAll = [];
  const checkAll = [];

  for (const job of jobs) {
    if (!job?.id || sent.has(job.id)) continue;
    const verdict = classifyDigestRole(job, subscriber);
    if (verdict.bucket === 'confirmed') {
      confirmedAll.push({ job, reasons: verdict.reasons });
    } else if (verdict.bucket === 'check_eligibility') {
      checkAll.push({ job, reasons: verdict.reasons });
    }
  }

  const confirmed = confirmedAll.slice(0, MAX_CONFIRMED_PER_DIGEST);
  const checkEligibility = checkAll.slice(0, MAX_CHECK_PER_DIGEST);
  const shouldSend = confirmed.length > 0 || checkEligibility.length > 0;

  return {
    shouldSend,
    confirmed,
    checkEligibility,
    totalConfirmedMatches: confirmedAll.length,
    totalCheckMatches: checkAll.length,
    moreConfirmedCount: Math.max(0, confirmedAll.length - confirmed.length),
    moreCheckCount: Math.max(0, checkAll.length - checkEligibility.length),
    allIncludedJobIds: [
      ...confirmed.map((x) => ({ jobId: x.job.id, section: 'confirmed' })),
      ...checkEligibility.map((x) => ({ jobId: x.job.id, section: 'check_eligibility' })),
    ],
  };
}

function renderRoleItemHtml({ job, reasons }) {
  const payLine = job.stipend && job.stipend !== 'Not disclosed' ? ` · ${escapeHtml(job.stipend)}` : '';
  const modeLine = job.workMode && job.workMode !== NOT_SPECIFIED ? ` · ${escapeHtml(job.workMode)}` : '';
  const linkLabel = job.linkKind ? escapeHtml(job.linkKind) : 'External link';
  return `
    <li style="padding:12px 0;border-bottom:1px solid #e5e7eb;list-style:none;">
      <div style="font-size:15px;font-weight:600;color:#111;">
        <a href="${escapeHtml(job.applyUrl)}" style="color:#111;text-decoration:none;">${escapeHtml(job.title)}</a>
      </div>
      <div style="font-size:13px;color:#4b5563;margin-top:2px;">
        ${escapeHtml(job.company)} · ${escapeHtml(job.location || NOT_SPECIFIED)}${modeLine}${payLine} · ${linkLabel}
      </div>
      ${reasons.length > 0 ? `<div style="font-size:12px;color:#6b7280;margin-top:4px;">${reasons.map(escapeHtml).join(' · ')}</div>` : ''}
    </li>
  `;
}

export function renderDigestEmail({
  digest,
  siteUrl,
  preferencesUrl,
  unsubscribeUrl,
  runDate,
}) {
  const baseUrl = String(siteUrl || 'https://careerstart.in').replace(/\/$/, '');
  const totalShown = digest.confirmed.length + digest.checkEligibility.length;
  const subject = `${totalShown} new role${totalShown === 1 ? '' : 's'} on careerstart.in (${runDate})`;

  const confirmedBlock =
    digest.confirmed.length > 0
      ? `<h2 style="font-size:15px;margin:18px 0 6px;color:#111;">Confirmed matches (${digest.confirmed.length}${digest.moreConfirmedCount > 0 ? ` of ${digest.totalConfirmedMatches}` : ''})</h2>
         <ul style="margin:0;padding:0;">${digest.confirmed.map(renderRoleItemHtml).join('')}</ul>`
      : '';

  const checkBlock =
    digest.checkEligibility.length > 0
      ? `<h2 style="font-size:15px;margin:22px 0 4px;color:#111;">Check eligibility (${digest.checkEligibility.length}${digest.moreCheckCount > 0 ? ` of ${digest.totalCheckMatches}` : ''})</h2>
         <p style="font-size:12px;color:#6b7280;margin:0 0 8px;">Some details (like batch or skills) were not listed by the employer, so verify before applying.</p>
         <ul style="margin:0;padding:0;">${digest.checkEligibility.map(renderRoleItemHtml).join('')}</ul>`
      : '';

  const extraCount = digest.moreConfirmedCount + digest.moreCheckCount;
  const seeMoreBlock =
    extraCount > 0
      ? `<p style="margin:16px 0 0;font-size:13px;"><a href="${baseUrl}/internships/calendar" style="color:#111;font-weight:600;">See ${extraCount} more matching role${extraCount === 1 ? '' : 's'} on Job Calendar →</a></p>`
      : `<p style="margin:16px 0 0;font-size:13px;"><a href="${baseUrl}/internships/calendar" style="color:#111;font-weight:600;">Browse Job Calendar →</a></p>`;

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:580px;margin:0 auto;padding:20px;color:#111;line-height:1.5;">
      <div style="font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.06em;">careerstart.in · Daily Job Digest</div>
      <h1 style="font-size:20px;margin:6px 0 10px;">New matching openings (${escapeHtml(runDate)})</h1>
      ${confirmedBlock}
      ${checkBlock}
      ${seeMoreBlock}
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 12px;" />
      <p style="font-size:12px;color:#6b7280;margin:0;">
        <a href="${escapeHtml(preferencesUrl)}" style="color:#111;">Update preferences</a> ·
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#111;">Unsubscribe in one click</a>
      </p>
    </div>
  `;

  const lines = [`careerstart.in Daily Job Digest (${runDate})`, ''];
  if (digest.confirmed.length > 0) {
    lines.push(`CONFIRMED MATCHES (${digest.confirmed.length}):`);
    for (const { job, reasons } of digest.confirmed) {
      lines.push(`- ${job.title} — ${job.company} (${job.location || NOT_SPECIFIED}) ${job.applyUrl}`);
      if (reasons.length > 0) lines.push(`  ${reasons.join(' | ')}`);
    }
    lines.push('');
  }
  if (digest.checkEligibility.length > 0) {
    lines.push(`CHECK ELIGIBILITY (${digest.checkEligibility.length}) — batch/skills not confirmed by employer:`);
    for (const { job, reasons } of digest.checkEligibility) {
      lines.push(`- ${job.title} — ${job.company} (${job.location || NOT_SPECIFIED}) ${job.applyUrl}`);
      if (reasons.length > 0) lines.push(`  ${reasons.join(' | ')}`);
    }
    lines.push('');
  }
  if (extraCount > 0) {
    lines.push(`See ${extraCount} more: ${baseUrl}/internships/calendar`);
  }
  lines.push(`Update preferences: ${preferencesUrl}`);
  lines.push(`Unsubscribe: ${unsubscribeUrl}`);

  return { subject, html, text: lines.join('\n') };
}
