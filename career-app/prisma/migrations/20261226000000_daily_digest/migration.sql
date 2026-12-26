-- Additive migration for Job Calendar Daily Digest (zero destructive changes)
-- Review carefully before running: npx prisma migrate deploy

CREATE TABLE "AlertSubscription" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "confirmedAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT false,
    "unsubscribedAt" TIMESTAMP(3),
    "region" TEXT NOT NULL DEFAULT 'India',
    "level" TEXT NOT NULL DEFAULT 'Interns & 0–1 yr',
    "batch" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "city" TEXT,
    "workMode" TEXT NOT NULL DEFAULT 'All',
    "pendingPrefs" JSONB,
    "pendingPrefsAt" TIMESTAMP(3),
    "consentedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlertSubscription_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AlertSentLog" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertSentLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AlertDigestRun" (
    "id" TEXT NOT NULL,
    "runDate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'running',
    "lockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "skippedCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AlertDigestRun_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AlertDigestDelivery" (
    "id" TEXT NOT NULL,
    "runDate" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertDigestDelivery_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AlertRateLimit" (
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlertRateLimit_pkey" PRIMARY KEY ("key")
);

CREATE UNIQUE INDEX "AlertSubscription_email_key" ON "AlertSubscription"("email");
CREATE INDEX "AlertSubscription_active_confirmed_idx" ON "AlertSubscription"("active", "confirmed");

CREATE UNIQUE INDEX "AlertSentLog_subscriptionId_jobId_key" ON "AlertSentLog"("subscriptionId", "jobId");
CREATE INDEX "AlertSentLog_subscriptionId_idx" ON "AlertSentLog"("subscriptionId");
CREATE INDEX "AlertSentLog_runId_idx" ON "AlertSentLog"("runId");

CREATE UNIQUE INDEX "AlertDigestRun_runDate_key" ON "AlertDigestRun"("runDate");

CREATE UNIQUE INDEX "AlertDigestDelivery_runDate_subscriptionId_key" ON "AlertDigestDelivery"("runDate", "subscriptionId");
CREATE INDEX "AlertDigestDelivery_runDate_status_idx" ON "AlertDigestDelivery"("runDate", "status");

CREATE INDEX "AlertRateLimit_expiresAt_idx" ON "AlertRateLimit"("expiresAt");

ALTER TABLE "AlertSentLog"
    ADD CONSTRAINT "AlertSentLog_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "AlertSubscription"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AlertDigestDelivery"
    ADD CONSTRAINT "AlertDigestDelivery_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "AlertSubscription"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
