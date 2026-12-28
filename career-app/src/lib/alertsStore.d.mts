export interface StoredAlertSubscription {
  id: string;
  email: string;
  confirmed: boolean;
  confirmedAt: string | Date | null;
  active: boolean;
  unsubscribedAt: string | Date | null;
  region: string;
  level: string;
  batch: string | null;
  skills: string[];
  city: string | null;
  workMode: string;
  pendingPrefs?: Record<string, unknown> | null;
  pendingPrefsAt?: string | Date | null;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs?: number;
  windowStartMs?: number;
}

export interface AlertStore {
  upsertPendingSubscription(data: Partial<StoredAlertSubscription> & { email: string }): Promise<StoredAlertSubscription>;
  upsertVerifiedSubscription(data: Partial<StoredAlertSubscription> & { email: string }): Promise<StoredAlertSubscription>;
  confirmSubscription(subId: string): Promise<StoredAlertSubscription | null>;
  getSubscriptionById(subId: string): Promise<StoredAlertSubscription | null>;
  getSubscriptionByEmail(email: string): Promise<StoredAlertSubscription | null>;
  updatePreferences(subId: string, patch: Partial<StoredAlertSubscription>): Promise<StoredAlertSubscription | null>;
  unsubscribe(subId: string): Promise<StoredAlertSubscription | null>;
  listActiveConfirmedSubscribers(): Promise<StoredAlertSubscription[]>;
  getSentJobIds(subId: string): Promise<Set<string>>;
  recordSentRoles(subId: string, items: Array<{ jobId: string; section: string }>, runId: string): Promise<{ recorded: number; runId: string }>;
  getCompletedDeliverySubIds(runDate: string): Promise<Set<string>>;
  recordDigestDelivery(input: { runDate: string; subscriptionId: string; status: 'sent' | 'skipped' | 'failed' }): Promise<unknown>;
  acquireDigestRunLock(runDate: string, nowMs?: number): Promise<{ acquired: boolean; reason?: string; run: unknown }>;
  finishDigestRun(runDate: string, stats: { status: string; sentCount?: number; skippedCount?: number; failedCount?: number }): Promise<unknown>;
  checkAndConsumeRateLimit(input: { key: string; limit: number; windowMs: number; nowMs?: number }): Promise<RateLimitResult>;
  refundRateLimit(input: { key: string; windowStartMs?: number }): Promise<{ refunded: boolean; count?: number }>;
}

export function createMemoryAlertStore(): AlertStore;
export function createPrismaAlertStore(prisma: unknown): AlertStore;
