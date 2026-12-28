export const MAX_CONFIRMED_PER_DIGEST: number;
export const MAX_CHECK_PER_DIGEST: number;

export interface DigestSubscriber {
  id: string;
  email: string;
  confirmed?: boolean;
  active?: boolean;
  batch?: string | null;
  skills?: string[];
  city?: string | null;
  region?: string;
  level?: string;
  workMode?: string;
}

export interface DigestRoleMatch<T = Record<string, unknown>> {
  job: T;
  reasons: string[];
}

export interface DailyDigestPayload<T = Record<string, unknown>> {
  shouldSend: boolean;
  confirmed: DigestRoleMatch<T>[];
  checkEligibility: DigestRoleMatch<T>[];
  totalConfirmedMatches: number;
  totalCheckMatches: number;
  moreConfirmedCount: number;
  moreCheckCount: number;
  allIncludedJobIds: Array<{ jobId: string; section: 'confirmed' | 'check_eligibility' }>;
}

export function classifyDigestRole(
  job: Record<string, unknown>,
  sub: Partial<DigestSubscriber>
): { bucket: 'confirmed' | 'check_eligibility' | 'skip'; reasons: string[] };

export function buildDailyDigest<T extends { id: string }>(input: {
  jobs: T[];
  subscriber: Partial<DigestSubscriber>;
  sentJobIds?: Set<string> | string[];
}): DailyDigestPayload<T>;

export function renderDigestEmail(input: {
  digest: DailyDigestPayload;
  siteUrl: string;
  preferencesUrl: string;
  unsubscribeUrl: string;
  runDate: string;
}): { subject: string; html: string; text: string };
