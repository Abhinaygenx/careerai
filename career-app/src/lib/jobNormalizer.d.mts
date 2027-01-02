export type OpportunityKind = 'Internship' | 'Job' | 'New Grad';
export type WorkMode = 'Remote' | 'Hybrid' | 'On-site' | 'Not specified';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship' | 'Not specified';
export type ExperienceLevel = 'Fresher / 0–1 yr' | '1–3 yrs' | '3+ yrs' | 'Not specified';
export type BatchYear = '2024' | '2025' | '2026' | '2027' | '2028' | '2029' | '2030';

export interface RawSourceFields {
  title: string;
  location: string;
  workMode: string | null;
  employmentType: string | null;
  deadline: string | null;
  stipend: string | null;
}

export type LinkKind = 'Employer site' | 'Aggregator' | 'External link';

export interface NormalizedJob {
  id: string;
  title: string;
  company: string;
  type: 'Tech' | 'Finance' | 'Design' | 'Marketing';
  opportunityType: OpportunityKind;
  employmentType: EmploymentType;
  workMode: WorkMode;
  location: string;
  stipend: string;
  duration: string;
  applyUrl: string;
  linkKind?: LinkKind;
  skills?: string[];
  source: string;
  sourceBadge: 'Live' | 'Rolling' | 'Portal';
  postedAt: string | null;
  firstSeenAt: string;
  lastVerifiedAt: string;
  linkCheckedAt?: string | null;
  repostedAt?: string | null;
  repostCount?: number;
  deadline: string | null;
  isDeadlineEstimated: boolean;
  batches: BatchYear[];
  experienceLevel: ExperienceLevel;
  experienceDetail: string;
  raw: RawSourceFields;
}

export interface ListingAgeFlags {
  ageDays: number | null;
  ageLabel: string;
  isStale: boolean;
  isVeryOld: boolean;
  isReposted: boolean;
  statusNote: string | null;
}

export type TrackerStatus = 'Saved' | 'Applied' | 'Test' | 'Interview' | 'Offer' | 'Rejected';

export interface TrackerEntry {
  status: TrackerStatus;
  updatedAt: string;
  followUpDate?: string;
  note?: string;
  title?: string;
  company?: string;
  applyUrl?: string;
}

export interface EligibilityProfile {
  batch?: string;
  degree?: string;
  skills?: string[] | string;
  city?: string;
}

export interface EligibilityReason {
  key: 'batch' | 'city' | 'degree' | 'skills';
  status: 'match' | 'unclear' | 'mismatch';
  text: string;
}

export interface EligibilityResult {
  verdict: 'none' | 'likely-match' | 'unclear' | 'unlikely';
  reasons: EligibilityReason[];
}

export const NOT_SPECIFIED: 'Not specified';
export const NOT_DISCLOSED: 'Not disclosed';

export function stripHtml(input?: string | null): string;
export function cleanApplyUrl(raw?: string | null): string;
export function normalizeTextForDedupe(s?: string | null): string;
export function getSourcePriority(source?: string | null): number;
export function hasSeniorTitle(rawTitle?: string | null): boolean;
export function cleanJobTitle(rawTitle?: string | null): string;
export function cleanLocation(rawLocation?: string | null): string;
export function isIndiaLocation(loc?: string | null): boolean;
export function isIndiaOnlyLocation(loc?: string | null): boolean;
export function trimRoleForSsr<T extends { id: string; title: string; company: string; type: 'Tech' | 'Finance' | 'Design' | 'Marketing'; stipend: string; duration: string; location?: string; applyUrl: string; linkKind?: LinkKind; opportunityType?: OpportunityKind; experienceLevel?: ExperienceLevel; workMode?: WorkMode; batches?: BatchYear[]; source?: string; postedAt?: string | null; lastVerifiedAt?: string | null; linkCheckedAt?: string | null; deadline?: string | Date | null }>(item: T): T;
export function pickTopIndiaEntryRolesForSsr<T extends { id: string; title: string; company: string; type: 'Tech' | 'Finance' | 'Design' | 'Marketing'; stipend: string; duration: string; location?: string; applyUrl: string; linkKind?: LinkKind; opportunityType?: OpportunityKind; experienceLevel?: ExperienceLevel; workMode?: WorkMode; batches?: BatchYear[]; source?: string; postedAt?: string | null; lastVerifiedAt?: string | null; linkCheckedAt?: string | null; deadline?: string | Date | null; raw?: { title?: string } | null }>(items: T[], maxCount?: number): T[];
export function prioritizeRolesForSsr<T extends { opportunityType?: string; experienceLevel?: string; title?: string; postedAt?: string | null; raw?: { title?: string } | null }>(items: T[], maxCount?: number): T[];
export function isExplicitlyGlobalLocation(loc?: string | null): boolean;
export function isIndiaEligibleRemote(loc?: string | null, description?: string | null): boolean;
export function getCategory(title?: string | null, category?: string | null): 'Tech' | 'Finance' | 'Design' | 'Marketing';
export function inferOpportunityKind(title?: string | null, description?: string | null, fallback?: OpportunityKind, rawEmploymentType?: string | null): OpportunityKind;
export function classifyApplyLink(applyUrl?: string | null, source?: string | null, company?: string | null): LinkKind;
export function extractSkills(title?: string | null, description?: string | null, maxSkills?: number): string[];
export function matchesWholeTerm(haystack?: string | null, term?: string | null): boolean;
export function matchesJobSearch(job: { title?: string | null; company?: string | null; location?: string | null; source?: string | null; type?: string | null; employmentType?: string | null; workMode?: string | null; skills?: string[] | null }, rawQuery?: string | null): boolean;
export function rankAndSpreadRoles<T extends { id?: string; company?: string; location?: string; postedAt?: string | null }>(items: T[]): T[];
export function extractExperience(title?: string | null, description?: string | null, kind?: OpportunityKind): { level: ExperienceLevel; detail: string };
export function extractBatches(title?: string | null, description?: string | null, kind?: OpportunityKind, sourceHint?: string): BatchYear[];
export function extractWorkMode(input: { rawWorkMode?: string | null; rawLocation?: string | null; title?: string | null; description?: string | null }): WorkMode;
export function extractEmploymentType(input: { rawEmploymentType?: string | null; opportunityType?: OpportunityKind; title?: string | null; description?: string | null }): EmploymentType;
export function extractExplicitDeadline(rawDeadline?: string | null, description?: string | null): string | null;
export function formatSalaryRange(min?: number | null, max?: number | null, currency?: string | null, period?: string | null): string;
export function normalizeJobRecord(input: Record<string, unknown>, nowIso?: string): NormalizedJob;
export function getSourceBoardKey(row: { id?: string; source?: string }): string;
export function computeListingAgeAndFlags(row: { postedAt?: string | null; repostedAt?: string | null; repostCount?: number }, nowMs?: number): ListingAgeFlags;
export function detectRepost(previousRow?: NormalizedJob | null, nextRow?: Partial<NormalizedJob> | null): { repostedAt: string | null; repostCount: number };
export function isDefinitiveDeadStatus(status: number): boolean;
export function isClosedJobResponse(finalUrl?: string | null, bodyText?: string | null): boolean;
export function mergeRowsPreservingFailedBoards(input: { freshRows?: NormalizedJob[]; previousRows?: NormalizedJob[]; failedBoardKeys?: Set<string> | string[]; closedIds?: Set<string> | string[] }): { rows: NormalizedJob[]; preservedCount: number };
export function evaluateEligibility(job: { title?: string | null; type?: string | null; location?: string | null; workMode?: string | null; batches?: string[] | null; skills?: string[] | null; raw?: { title?: string | null } | null }, profile?: EligibilityProfile | null): EligibilityResult;
export function migrateTrackerMap(rawLegacy?: Record<string, unknown> | null, rawV2?: Record<string, unknown> | null): Record<string, TrackerEntry>;
