export function isProductionWriteBlocked(input: {
  dataDir: string;
  defaultProdDir: string;
  env?: Record<string, string | undefined>;
}): { blocked: boolean; reason: string | null };

export function isSafeSnapshotWrite(input: {
  nextCount: number;
  prevCount?: number;
  failedBoardCount?: number;
  maxDropRatio?: number;
  allowLargeDrop?: boolean;
}): { ok: boolean; reason: string | null };

export function writeFileAtomic(targetPath: string, content: string): Promise<void>;
