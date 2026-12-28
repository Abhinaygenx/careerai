import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function hasRequiredDelegates(client: PrismaClient | undefined): client is PrismaClient {
  if (!client) return false;
  const c = client as unknown as Record<string, unknown>;
  return typeof c.alertSubscription === 'object' && typeof c.alertRateLimit === 'object';
}

export function getPrismaClient(): PrismaClient {
  if (!hasRequiredDelegates(globalForPrisma.prisma)) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}
