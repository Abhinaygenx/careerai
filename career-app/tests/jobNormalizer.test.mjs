import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanJobTitle,
  cleanLocation,
  inferOpportunityKind,
  extractExperience,
  extractBatches,
  extractWorkMode,
  extractEmploymentType,
  extractExplicitDeadline,
  isIndiaLocation,
  isIndiaOnlyLocation,
  isIndiaEligibleRemote,
  pickTopIndiaEntryRolesForSsr,
  prioritizeRolesForSsr,
  trimRoleForSsr,
  classifyApplyLink,
  extractSkills,
  matchesJobSearch,
  rankAndSpreadRoles,
  normalizeJobRecord,
  computeListingAgeAndFlags,
  detectRepost,
  getSourceBoardKey,
  isDefinitiveDeadStatus,
  isClosedJobResponse,
  mergeRowsPreservingFailedBoards,
  evaluateEligibility,
  migrateTrackerMap,
  NOT_DISCLOSED,
  NOT_SPECIFIED,
} from '../src/lib/jobNormalizer.mjs';
import { signUnsubscribeToken, verifyUnsubscribeToken } from '../src/lib/alertsToken.mjs';

test('Required title #1: Senior Internal Audit Analyst', () => {
  const row = normalizeJobRecord({
    id: 'gh-mongodb-1',
    title: 'Senior Internal Audit Analyst',
    company: 'MongoDB',
    location: 'Gurugram, India',
    url: 'https://boards.greenhouse.io/mongodb/jobs/123',
    source: 'Greenhouse',
    description: '<p>We are looking for a Senior Internal Audit Analyst with 5+ years of SOX audit experience.</p>',
  }, '2026-12-26T12:00:00.000Z');

  assert.equal(row.title, 'Senior Internal Audit Analyst');
  assert.equal(row.opportunityType, 'Job');
  assert.notEqual(row.opportunityType, 'Internship');
  assert.equal(row.experienceLevel, '3+ yrs');
  assert.deepEqual(row.batches, []);
  assert.equal(row.stipend, NOT_DISCLOSED);
  assert.equal(row.deadline, null);
  assert.equal(row.isDeadlineEstimated, false);
  assert.equal(row.workMode, NOT_SPECIFIED);
  assert.equal(row.raw.title, 'Senior Internal Audit Analyst');
  assert.equal(row.lastVerifiedAt, '2026-12-26T12:00:00.000Z');
});

test('Required title #2: Head of Global Marketing_MPIN', () => {
  const row = normalizeJobRecord({
    id: 'sr-bosch-1',
    title: 'Head of Global Marketing_MPIN',
    company: 'Bosch',
    location: 'bengaluru, , India',
    employmentType: 'Full-time',
    url: 'https://jobs.smartrecruiters.com/BoschGroup/123',
    source: 'SmartRecruiters',
  });

  assert.equal(row.title, 'Head of Global Marketing');
  assert.equal(row.raw.title, 'Head of Global Marketing_MPIN');
  assert.equal(row.location, 'Bengaluru, India');
  assert.equal(row.raw.location, 'bengaluru, , India');
  assert.equal(row.opportunityType, 'Job');
  assert.equal(row.experienceLevel, '3+ yrs');
  assert.deepEqual(row.batches, []);
  assert.equal(row.employmentType, 'Full-time');
  assert.equal(row.workMode, NOT_SPECIFIED);
  assert.notEqual(row.workMode, 'Full-Time');
});

test('Required title #3: BGSW_SAP_Sr.MM_Consultant', () => {
  const row = normalizeJobRecord({
    id: 'sr-bosch-2',
    title: 'BGSW_SAP_Sr.MM_Consultant',
    company: 'Bosch',
    location: 'bengaluru, , India',
    url: 'https://jobs.smartrecruiters.com/BoschGroup/456',
    source: 'SmartRecruiters',
  });

  assert.equal(row.title, 'SAP Sr. MM Consultant');
  assert.equal(row.raw.title, 'BGSW_SAP_Sr.MM_Consultant');
  assert.equal(row.location, 'Bengaluru, India');
  assert.equal(row.raw.location, 'bengaluru, , India');
  assert.equal(row.opportunityType, 'Job');
  assert.equal(row.experienceLevel, '3+ yrs');
  assert.deepEqual(row.batches, []);
  assert.equal(row.workMode, NOT_SPECIFIED);
  assert.equal(row.stipend, NOT_DISCLOSED);
});

test('Required title #4: Product Management Intern', () => {
  const withoutBatchDesc = normalizeJobRecord({
    id: 'gh-rubrik-1',
    title: 'Product Management Intern',
    company: 'Rubrik',
    location: 'Bangalore',
    url: 'https://boards.greenhouse.io/rubrik/jobs/789',
    source: 'Greenhouse',
    description: '<p>Join our Product team in Bangalore for a 12-week summer internship.</p>',
  });

  assert.equal(withoutBatchDesc.title, 'Product Management Intern');
  assert.equal(withoutBatchDesc.opportunityType, 'Internship');
  assert.equal(withoutBatchDesc.employmentType, 'Internship');
  assert.equal(withoutBatchDesc.experienceLevel, 'Fresher / 0–1 yr');
  assert.equal(withoutBatchDesc.location, 'Bengaluru');
  assert.equal(withoutBatchDesc.raw.location, 'Bangalore');
  assert.deepEqual(withoutBatchDesc.batches, []); // Do NOT invent default batches
  assert.equal(withoutBatchDesc.stipend, NOT_DISCLOSED);
  assert.equal(withoutBatchDesc.deadline, null);

  const withBatchDesc = normalizeJobRecord({
    id: 'gh-rubrik-2',
    title: 'Product Management Intern',
    company: 'Rubrik',
    location: 'Bangalore, Karnataka, India',
    url: 'https://boards.greenhouse.io/rubrik/jobs/790',
    source: 'Greenhouse',
    description: '<p>Eligible for students graduating in 2027 or 2028. Hybrid role (3 days a week in office).</p>',
  });

  assert.deepEqual(withBatchDesc.batches, ['2027', '2028']);
  assert.equal(withBatchDesc.location, 'Bengaluru, Karnataka, India');
  assert.equal(withBatchDesc.workMode, 'Hybrid');
});

test('False-positive regressions: Internal / International / Program Manager / Senior year', () => {
  assert.equal(inferOpportunityKind('Internal Audit Manager'), 'Job');
  assert.equal(inferOpportunityKind('Senior Product Manager - International'), 'Job');
  assert.equal(inferOpportunityKind('Manager, Internal Audit, Risk Management & Investigations'), 'Job');
  assert.equal(inferOpportunityKind('Intern Program Manager (12 month contract)'), 'Job');
  assert.equal(
    extractEmploymentType({ title: 'Intern Program Manager (12 month contract)', opportunityType: 'Job' }),
    'Contract'
  );
  assert.deepEqual(
    extractBatches('Senior Territory Account Executive, iGaming (ASEAN) - 2027', '', 'Job'),
    []
  );
  assert.deepEqual(extractBatches('Staff Software Engineer', 'We plan to double headcount in 2027.', 'Job'), []);
});

test('Management Trainee overrides senior/manager block when explicitly stated', () => {
  const kind = inferOpportunityKind('Management Trainee - Operations', 'Campus hiring for graduating batch of 2026.', 'Job');
  assert.equal(kind, 'New Grad');
  const exp = extractExperience('Management Trainee - Operations', 'Freshers can apply.', kind);
  assert.equal(exp.level, 'Fresher / 0–1 yr');
  const batches = extractBatches('Management Trainee - Operations', 'Batch of 2026 and 2027 graduates eligible.', kind);
  assert.deepEqual(batches, ['2026', '2027']);

  // Description-only Management Trainee mention overrides even "Manager" title
  assert.equal(
    inferOpportunityKind('Manager - Operations Program', 'This is our flagship Management Trainee program for 2026.', 'Job'),
    'New Grad'
  );
  assert.deepEqual(
    extractBatches('Manager - Operations Program', 'Management Trainee program. Eligible batch: 2026.', 'New Grad'),
    ['2026']
  );
});

test('Description-based experience, work mode, employment type, and explicit deadline extraction', () => {
  const desc = 'Minimum 0-1 years of experience. This is a fully remote full-time role. Application deadline: March 15, 2027.';
  assert.equal(extractExperience('Software Engineer', desc, 'Job').level, 'Fresher / 0–1 yr');
  assert.equal(extractWorkMode({ rawLocation: 'India', title: 'Software Engineer', description: desc }), 'Remote');
  assert.equal(extractEmploymentType({ title: 'Software Engineer', description: desc }), 'Full-time');
  const dl = extractExplicitDeadline(null, desc);
  assert.ok(dl && dl.startsWith('2027-03-15'));

  // Unknown description/title stays "Not specified" (never invents 1-3 yrs)
  assert.equal(extractExperience('Software Engineer', '', 'Job').level, NOT_SPECIFIED);
  assert.equal(extractWorkMode({ rawWorkMode: 'Full-Time', rawLocation: 'Mumbai, India', title: 'Software Engineer' }), NOT_SPECIFIED);
});

test('Title and location cleaning + India eligibility rules', () => {
  assert.equal(cleanJobTitle('HR Service Delivery Specialist_MPIN'), 'HR Service Delivery Specialist');
  assert.equal(cleanLocation('hosur road bangalore, , India'), 'Hosur Road, Bengaluru, India');
  assert.equal(cleanLocation('Bangalore, IND'), 'Bengaluru, India');
  assert.equal(cleanLocation(''), NOT_SPECIFIED);
  assert.equal(cleanLocation('In-Office'), NOT_SPECIFIED);
  assert.equal(cleanLocation('Remote, Remote'), 'Remote');

  assert.equal(isIndiaLocation('Bengaluru, India'), true);
  assert.equal(isIndiaLocation('Indianapolis, IN, USA'), false);
  assert.equal(isIndiaLocation('Indiana'), false);
  assert.equal(isIndiaLocation('Indiana, USA'), false);
  assert.equal(isIndiaLocation('Lafayette, IN'), false);
  assert.equal(isIndiaLocation('Jasper, IN'), false);
  assert.equal(isIndiaLocation('South Bend, IN, United States'), false);
  assert.equal(isIndiaLocation('West Lafayette, IN'), false);
  // Multi-location entries checked independently — India MUST pass even alongside Canada/US!
  assert.equal(isIndiaLocation('Remote, Canada; Remote, India; Remote, United States'), true);
  assert.equal(isIndiaLocation('New York, US; Bengaluru, India'), true);
  assert.equal(isIndiaLocation('New York, US; South Bend, IN, United States'), false);
  assert.equal(cleanLocation('Lafayette, IN'), 'Lafayette, IN');
  assert.equal(cleanLocation('South Bend, IN, United States'), 'South Bend, IN, United States');
  assert.equal(cleanLocation('Bengaluru, IN'), 'Bengaluru, India');
  // SpeedyApply ambiguous "Global" role has workMode='Not specified', so must NOT be treated as remote India-eligible
  const ambigGlobal = normalizeJobRecord({
    id: 'sa-int-global',
    title: 'Software Engineering Intern',
    company: 'GE Vernova',
    location: 'Global',
    source: 'SpeedyApply',
    opportunityType: 'Internship',
  });
  assert.equal(ambigGlobal.workMode, NOT_SPECIFIED);
  assert.equal(isIndiaEligibleRemote('Remote - US only'), false);
  assert.equal(isIndiaEligibleRemote('Remote (EMEA)'), false);
  assert.equal(isIndiaEligibleRemote('Remote (Worldwide)'), true);
  assert.equal(isIndiaEligibleRemote('Remote - APAC'), true);
  assert.equal(isIndiaEligibleRemote('Bengaluru, India'), true);
  assert.equal(isIndiaEligibleRemote('Remote', 'Must be authorized to work in the United States only.'), false);
  assert.equal(isIndiaEligibleRemote('Not specified'), false);
});

test('Phase 2: Senior experienceDetail consistency (no "3+ yrs (2+ yrs)")', () => {
  const exp = extractExperience(
    'Senior Internal Audit Analyst',
    'We seek a candidate with 2+ years of SOX audit tool familiarity.',
    'Job'
  );
  assert.equal(exp.level, '3+ yrs');
  assert.equal(exp.detail, 'Senior role');
});

test('Phase 2: Neutral age, stale, and repost detection', () => {
  const now = new Date('2026-12-26T12:00:00.000Z').getTime();
  assert.equal(computeListingAgeAndFlags({ postedAt: '2026-12-26T08:00:00.000Z' }, now).ageLabel, 'Today');
  const five = computeListingAgeAndFlags({ postedAt: '2026-12-21T12:00:00.000Z' }, now);
  assert.equal(five.ageLabel, '5d ago');
  assert.equal(five.isStale, false);
  const stale = computeListingAgeAndFlags({ postedAt: '2026-11-20T12:00:00.000Z' }, now);
  assert.equal(stale.isStale, true);
  assert.equal(stale.isVeryOld, false);
  const old = computeListingAgeAndFlags({ postedAt: '2026-10-01T12:00:00.000Z' }, now);
  assert.equal(old.isVeryOld, true);
  assert.ok(old.statusNote && old.statusNote.includes('confirm still open'));
  assert.equal(computeListingAgeAndFlags({ postedAt: null }, now).ageLabel, NOT_SPECIFIED);

  const repost = detectRepost(
    { id: 'gh-acme-1', company: 'Acme', title: 'Backend Intern', postedAt: '2026-11-01T00:00:00.000Z', repostCount: 0 },
    { id: 'gh-acme-2', company: 'Acme', title: 'Backend Intern', postedAt: '2026-12-10T00:00:00.000Z' }
  );
  assert.equal(repost.repostCount, 1);
  assert.equal(repost.repostedAt, '2026-12-10T00:00:00.000Z');
});

test('Phase 2: Dead-link detection & failed-source preservation', () => {
  assert.equal(isDefinitiveDeadStatus(404), true);
  assert.equal(isDefinitiveDeadStatus(410), true);
  assert.equal(isDefinitiveDeadStatus(403), false);
  assert.equal(isDefinitiveDeadStatus(429), false);
  assert.equal(isDefinitiveDeadStatus(500), false);

  assert.equal(isClosedJobResponse('https://boards.greenhouse.io/acme/jobs?error=true', ''), true);
  assert.equal(isClosedJobResponse('https://jobs.lever.co/acme/123', '<p>This job is no longer available.</p>'), true);
  assert.equal(isClosedJobResponse('https://jobs.lever.co/acme/123', '<p>Apply now for this role.</p>'), false);

  const prev = [
    { id: 'gh-stripe-10', source: 'Greenhouse', title: 'SWE', company: 'Stripe' },
    { id: 'lv-paytm-20', source: 'Lever', title: 'PM Intern', company: 'Paytm' },
    { id: 'gh-stripe-99', source: 'Greenhouse', title: 'Closed Role', company: 'Stripe' },
  ];
  assert.equal(getSourceBoardKey(prev[0]), 'gh:stripe');
  assert.equal(getSourceBoardKey(prev[1]), 'lv:paytm');

  const fresh = [{ id: 'lv-paytm-21', source: 'Lever', title: 'SDE Intern', company: 'Paytm' }];
  const merged = mergeRowsPreservingFailedBoards({
    freshRows: fresh,
    previousRows: prev,
    failedBoardKeys: new Set(['gh:stripe']),
    closedIds: new Set(['gh-stripe-99']),
  });
  assert.equal(merged.preservedCount, 1);
  assert.deepEqual(
    merged.rows.map((r) => r.id),
    ['lv-paytm-21', 'gh-stripe-10']
  );
});

test('Phase 3: Eligibility filter gives honest match / unclear / mismatch reasons', () => {
  const internJob = {
    title: 'Product Management Intern',
    type: 'Tech',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    batches: ['2027'],
  };
  const match = evaluateEligibility(internJob, {
    batch: '2027',
    city: 'Bangalore',
    degree: 'B.Tech CS',
    skills: ['Product', 'SQL'],
  });
  assert.equal(match.verdict, 'likely-match');
  assert.equal(match.reasons.find((r) => r.key === 'batch')?.status, 'match');
  assert.equal(match.reasons.find((r) => r.key === 'city')?.status, 'match');
  assert.equal(match.reasons.find((r) => r.key === 'degree')?.status, 'unclear');
  assert.equal(match.reasons.find((r) => r.key === 'skills')?.status, 'match');

  const wrongBatch = evaluateEligibility(internJob, { batch: '2025', city: 'Pune' });
  assert.equal(wrongBatch.verdict, 'unlikely');
  assert.equal(wrongBatch.reasons.find((r) => r.key === 'batch')?.status, 'mismatch');
  assert.equal(wrongBatch.reasons.find((r) => r.key === 'city')?.status, 'mismatch');

  const remoteUnspecified = {
    title: 'Software Engineer Intern',
    type: 'Tech',
    location: 'Remote',
    workMode: 'Remote',
    batches: [],
  };
  const res = evaluateEligibility(remoteUnspecified, { batch: '2027', city: 'Jaipur', skills: ['Python'] });
  assert.equal(res.verdict, 'likely-match');
  assert.equal(res.reasons.find((r) => r.key === 'city')?.status, 'match');
  assert.equal(res.reasons.find((r) => r.key === 'batch')?.status, 'unclear');
  assert.equal(res.reasons.find((r) => r.key === 'skills')?.status, 'unclear');

  const mbaRole = { title: 'MBA Strategy Analyst', type: 'Finance', location: 'Mumbai', workMode: 'On-site', batches: [] };
  assert.equal(
    evaluateEligibility(mbaRole, { degree: 'B.Tech' }).reasons.find((r) => r.key === 'degree')?.status,
    'mismatch'
  );
});

test('Phase 3: Legacy tracker migration preserves saved statuses', () => {
  const migrated = migrateTrackerMap(
    { 'gh-1': 'Saved', 'gh-2': 'Interview', 'bad': 'Invalid' },
    { 'gh-2': { status: 'Offer', updatedAt: '2026-12-26T00:00:00.000Z', followUpDate: '2026-12-30' } }
  );
  assert.equal(migrated['gh-1']?.status, 'Saved');
  assert.equal(migrated['gh-2']?.status, 'Offer');
  assert.equal(migrated['gh-2']?.followUpDate, '2026-12-30');
  assert.equal(migrated['bad'], undefined);
});

test('Phase 3: Alert unsubscribe HMAC tokens verify and reject tampering', () => {
  const token = signUnsubscribeToken({ email: 'Student@Example.com', subId: 'sub-123' }, 'unit-test-secret');
  const verified = verifyUnsubscribeToken(token, 'unit-test-secret');
  assert.ok(verified);
  assert.equal(verified.email, 'student@example.com');
  assert.equal(verified.subId, 'sub-123');
  assert.equal(verifyUnsubscribeToken(token, 'wrong-secret'), null);
  assert.equal(verifyUnsubscribeToken(`${token}x`, 'unit-test-secret'), null);
});

test('SSR prioritization keeps Internships & Product Management Intern ahead of senior roles', () => {
  const rows = [
    ...Array.from({ length: 160 }, (_, i) => ({
      id: `sr-${i}`,
      title: `Senior Engineer ${i}`,
      opportunityType: 'Job',
      experienceLevel: '3+ yrs',
      postedAt: '2026-12-26T00:00:00.000Z',
    })),
    {
      id: 'unspec-1',
      title: 'SAP Consultant',
      opportunityType: 'Job',
      experienceLevel: 'Not specified',
      postedAt: '2026-12-20T00:00:00.000Z',
    },
    {
      id: 'pm-intern',
      title: 'Product Management Intern',
      opportunityType: 'Internship',
      experienceLevel: 'Fresher / 0–1 yr',
      postedAt: '2026-11-04T00:00:00.000Z',
    },
  ];
  const ssr = prioritizeRolesForSsr(rows, 50);
  assert.equal(ssr[0].id, 'pm-intern');
  assert.equal(ssr[1].id, 'unspec-1');
  assert.equal(ssr.length, 50);
});

test('Internship audit regressions: Stripe coordinator & full-time trainees/apprentices excluded from Internships', () => {
  // Stripe full-time role that mentions managing an internship program must NOT be Internship
  assert.equal(
    inferOpportunityKind(
      'People Support Associate (Recruitment Coordination)',
      'Create and project manage a meaningful internship program for our global intern community.',
      'Job',
      'Full-time'
    ),
    'Job'
  );
  // Full-time Trainee / Apprentice belongs in New Grad (Fresher jobs), not Internship
  assert.equal(inferOpportunityKind('HR Trainee – Recruitment & HR Operations', '', 'Job', 'Full-time'), 'New Grad');
  assert.equal(inferOpportunityKind('Data Engineer Apprentice', '', 'Job', 'Full-time'), 'New Grad');
  // Real student intern stays Internship
  assert.equal(inferOpportunityKind('Product Management Intern', 'Join us for a 12-week internship.', 'Job', ''), 'Internship');
  // Senior Internal Audit Analyst stays Job
  assert.equal(inferOpportunityKind('Senior Internal Audit Analyst', '', 'Job', 'Full-time'), 'Job');
});

test('Link classification: Employer site only for recognised ATS/employer, Aggregator, or External link', () => {
  assert.equal(classifyApplyLink('https://boards.greenhouse.io/rubrik/jobs/1', 'Greenhouse', 'Rubrik'), 'Employer site');
  assert.equal(classifyApplyLink('https://kla.wd1.myworkdayjobs.com/en-US/Search/job/123', 'SpeedyApply', 'KLA'), 'Employer site');
  assert.equal(classifyApplyLink('https://www.google.com/about/careers/jobs/1', 'SpeedyApply', 'Google'), 'Employer site');
  assert.equal(classifyApplyLink('https://remotive.com/remote-jobs/123', 'Remotive', 'Acme'), 'Aggregator');
  assert.equal(classifyApplyLink('https://remoteok.com/remote-jobs/123', 'RemoteOK', 'Acme'), 'Aggregator');
  assert.equal(classifyApplyLink('https://random-startup-portal.example.org/apply/99', 'SpeedyApply', 'Acme Corp'), 'External link');
});

test('Whole-term skill extraction & search (Java != JavaScript, no ordinary go/R matches)', () => {
  const jsSkills = extractSkills('Frontend Developer', 'Build UIs with JavaScript, React, and you will go far. R is mentioned here? No.');
  assert.ok(jsSkills.includes('JavaScript'));
  assert.ok(jsSkills.includes('React'));
  assert.ok(!jsSkills.includes('Java'));
  assert.ok(!jsSkills.includes('Go'));
  assert.ok(!jsSkills.includes('R'));

  const goRSkills = extractSkills('Backend Engineer', 'Tech stack: Python, Go, R, PostgreSQL.');
  assert.ok(goRSkills.includes('Python'));
  assert.ok(goRSkills.includes('Go'));
  assert.ok(goRSkills.includes('R'));
  assert.ok(goRSkills.includes('PostgreSQL'));

  const jsJob = { title: 'Frontend Developer', company: 'Acme', skills: ['JavaScript', 'React'], location: 'Bengaluru' };
  const javaJob = { title: 'Backend Engineer', company: 'Beta', skills: ['Java', 'SQL'], location: 'Pune' };
  assert.equal(matchesJobSearch(jsJob, 'java'), false);
  assert.equal(matchesJobSearch(javaJob, 'java'), true);
  assert.equal(matchesJobSearch(jsJob, 'javascript'), true);
  assert.equal(matchesJobSearch(jsJob, 'react'), true);
  assert.equal(matchesJobSearch(jsJob, 'acme'), true);
  assert.equal(matchesJobSearch(jsJob, 'go'), false);

  // Missing skills NEVER produce "unlikely" / "mismatch"
  const elig = evaluateEligibility(
    { title: 'Software Engineer Intern', type: 'Tech', location: 'Bengaluru', workMode: 'Hybrid', batches: ['2027'], skills: [] },
    { batch: '2027', skills: ['Rust', 'Kubernetes'] }
  );
  assert.notEqual(elig.verdict, 'unlikely');
  assert.equal(elig.reasons.find((r) => r.key === 'skills')?.status, 'unclear');
});

test('Ranking: India before remote, newest first, company spacing never drops or duplicates roles', () => {
  const input = [
    { id: 'r1', company: 'RemoteCo', location: 'Worldwide', postedAt: '2026-12-25T00:00:00.000Z' },
    { id: 'a1', company: 'Amazon', location: 'Bengaluru, India', postedAt: '2026-12-24T00:00:00.000Z' },
    { id: 'a2', company: 'Amazon', location: 'Bengaluru, India', postedAt: '2026-12-23T00:00:00.000Z' },
    { id: 'a3', company: 'Amazon', location: 'Bengaluru, India', postedAt: '2026-12-22T00:00:00.000Z' },
    { id: 'g1', company: 'Google', location: 'Hyderabad, India', postedAt: '2026-12-21T00:00:00.000Z' },
    { id: 'u1', company: 'UndatedCo', location: 'Pune, India', postedAt: null },
  ];
  const ranked = rankAndSpreadRoles(input);
  // No drops or duplicates
  assert.equal(ranked.length, input.length);
  assert.deepEqual(ranked.map((x) => x.id).sort(), input.map((x) => x.id).sort());
  // India roles ALWAYS before worldwide remote
  assert.equal(ranked[ranked.length - 1].id, 'r1');
  // Amazon run broken up by Google before repeating
  assert.equal(ranked[0].id, 'a1');
  assert.equal(ranked[1].id, 'g1');
  // Undated India role stays after dated India roles, still before remote
  assert.ok(ranked.findIndex((x) => x.id === 'u1') < ranked.findIndex((x) => x.id === 'r1'));
});

test('SSR India entry picker ranks India-only first, then multi-India, then remote, and trims heavy fields', () => {
  assert.equal(isIndiaOnlyLocation('Bengaluru, India'), true);
  assert.equal(isIndiaOnlyLocation('Mumbai / Delhi, India'), true);
  assert.equal(isIndiaOnlyLocation('Bengaluru, India; London, UK'), false);
  assert.equal(isIndiaOnlyLocation('Indiana, USA'), false);
  assert.equal(isIndiaOnlyLocation('Remote'), false);

  const sample = [
    {
      id: 'remote-1',
      title: 'Software Intern (Remote)',
      company: 'RemoteCo',
      location: 'Remote',
      applyUrl: 'https://example.com/remote-1',
      opportunityType: 'Internship',
      experienceLevel: 'Fresher / 0–1 yr',
      postedAt: '2026-12-28T00:00:00.000Z',
      skills: ['React', 'TypeScript'],
      raw: { description: 'huge raw blob' },
    },
    {
      id: 'multi-1',
      title: 'New Grad Engineer',
      company: 'MultiCo',
      location: 'Bengaluru, India; San Francisco, USA',
      applyUrl: 'https://example.com/multi-1',
      opportunityType: 'New Grad',
      experienceLevel: 'Fresher / 0–1 yr',
      postedAt: '2026-12-20T00:00:00.000Z',
      skills: ['Python'],
      raw: { description: 'huge raw blob' },
    },
    {
      id: 'india-1',
      title: 'Product Management Intern',
      company: 'IndiaCo',
      location: 'Bengaluru, India',
      applyUrl: 'https://example.com/india-1',
      opportunityType: 'Internship',
      experienceLevel: 'Fresher / 0–1 yr',
      postedAt: '2026-12-01T00:00:00.000Z',
      skills: ['SQL'],
      raw: { description: 'huge raw blob' },
    },
    {
      id: 'senior-1',
      title: 'Senior Software Engineer',
      company: 'IndiaCo',
      location: 'Bengaluru, India',
      applyUrl: 'https://example.com/senior-1',
      opportunityType: 'Job',
      experienceLevel: 'Senior',
      postedAt: '2026-12-29T00:00:00.000Z',
    },
    {
      id: 'bad-url',
      title: 'Design Intern',
      company: 'BadCo',
      location: 'Pune, India',
      applyUrl: 'javascript:alert(1)',
      opportunityType: 'Internship',
      experienceLevel: 'Fresher / 0–1 yr',
    },
  ];

  const picked = pickTopIndiaEntryRolesForSsr(sample, 30);
  assert.deepEqual(picked.map((r) => r.id), ['india-1', 'multi-1', 'remote-1']);
  for (const r of picked) {
    assert.equal('raw' in r, false, 'SSR role must not contain raw blob');
    assert.equal('skills' in r, false, 'SSR role must not contain skills array');
  }
  const trimmed = trimRoleForSsr(sample[0]);
  assert.equal('raw' in trimmed, false);
  assert.equal('skills' in trimmed, false);
  assert.equal(trimmed.applyUrl, 'https://example.com/remote-1');
});
