/**
 * Data-protection helpers for job snapshot sync.
 * Ensures tests/sandbox runs never touch production JSON files, writes are atomic,
 * and failed fetches or sharp unexpected count drops preserve the previous snapshot.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

export function isProductionWriteBlocked({ dataDir, defaultProdDir, env = process.env }) {
  if (env.JOBS_DRY_RUN === '1' || env.JOBS_DRY_RUN === 'true') return { blocked: true, reason: 'JOBS_DRY_RUN is enabled' };
  const resolvedTarget = path.resolve(String(dataDir || ''));
  const resolvedProd = path.resolve(String(defaultProdDir || ''));
  if (resolvedTarget === resolvedProd && env.NODE_ENV === 'test') {
    return { blocked: true, reason: 'Refusing to write to production jobs directory during NODE_ENV=test' };
  }
  return { blocked: false, reason: null };
}

export function isSafeSnapshotWrite({
  nextCount,
  prevCount = 0,
  failedBoardCount = 0,
  maxDropRatio = 0.35,
  allowLargeDrop = false,
}) {
  if (typeof nextCount !== 'number' || nextCount <= 0) {
    return { ok: false, reason: 'next snapshot is empty (0 rows)' };
  }
  if (allowLargeDrop) return { ok: true, reason: null };

  if (prevCount >= 50) {
    const dropRatio = (prevCount - nextCount) / prevCount;
    if (dropRatio > maxDropRatio) {
      return {
        ok: false,
        reason: `count dropped sharply from ${prevCount} to ${nextCount} (-${Math.round(dropRatio * 100)}%, limit ${Math.round(maxDropRatio * 100)}%)`,
      };
    }
    // Be extra conservative when sources failed and total count still fell > 15%
    if (failedBoardCount > 0 && dropRatio > 0.15) {
      return {
        ok: false,
        reason: `${failedBoardCount} source(s) failed and count fell from ${prevCount} to ${nextCount} (-${Math.round(dropRatio * 100)}%)`,
      };
    }
  }
  return { ok: true, reason: null };
}

/**
 * Atomically writes content to targetPath via a temp file in the same directory + rename.
 * If writing fails midway, the previous targetPath remains completely intact.
 */
export async function writeFileAtomic(targetPath, content) {
  const dir = path.dirname(targetPath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = path.join(dir, `.${path.basename(targetPath)}.tmp.${process.pid}.${Date.now()}`);
  let handle;
  try {
    handle = await fs.open(tmpPath, 'w');
    await handle.writeFile(content, 'utf8');
    await handle.sync();
    await handle.close();
    handle = null;
    await fs.rename(tmpPath, targetPath);
  } catch (err) {
    if (handle) {
      try { await handle.close(); } catch { /* ignore */ }
    }
    try { await fs.unlink(tmpPath); } catch { /* ignore */ }
    throw err;
  }
}
