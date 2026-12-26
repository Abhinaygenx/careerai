import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  isProductionWriteBlocked,
  isSafeSnapshotWrite,
  writeFileAtomic,
} from '../src/lib/syncSafety.mjs';

test('Sync safety: blocks production writes in NODE_ENV=test and dry-run mode', () => {
  const prodDir = path.resolve('/repo/career-app/public/data');
  assert.equal(
    isProductionWriteBlocked({ dataDir: prodDir, defaultProdDir: prodDir, env: { NODE_ENV: 'test' } }).blocked,
    true
  );
  assert.equal(
    isProductionWriteBlocked({ dataDir: os.tmpdir(), defaultProdDir: prodDir, env: { NODE_ENV: 'test' } }).blocked,
    false
  );
  assert.equal(
    isProductionWriteBlocked({ dataDir: os.tmpdir(), defaultProdDir: prodDir, env: { JOBS_DRY_RUN: '1' } }).blocked,
    true
  );
});

test('Sync safety: rejects empty writes and sharp count drops', () => {
  assert.equal(isSafeSnapshotWrite({ nextCount: 0, prevCount: 1200 }).ok, false);
  assert.equal(isSafeSnapshotWrite({ nextCount: 500, prevCount: 1258 }).ok, false);
  assert.equal(isSafeSnapshotWrite({ nextCount: 1000, prevCount: 1258, failedBoardCount: 2 }).ok, false);
  assert.equal(isSafeSnapshotWrite({ nextCount: 1240, prevCount: 1258, failedBoardCount: 0 }).ok, true);
  assert.equal(isSafeSnapshotWrite({ nextCount: 1220, prevCount: 1258, failedBoardCount: 1 }).ok, true);
  assert.equal(
    isSafeSnapshotWrite({ nextCount: 500, prevCount: 1258, allowLargeDrop: true }).ok,
    true
  );
});

test('Sync safety: atomic write writes cleanly in temp dir and leaves no temp file', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cs-sync-test-'));
  try {
    const target = path.join(tmpDir, 'jobs-test.json');
    await writeFileAtomic(target, JSON.stringify([{ id: 'old-1' }]));
    await writeFileAtomic(target, JSON.stringify([{ id: 'new-1' }, { id: 'new-2' }]));
    const parsed = JSON.parse(await fs.readFile(target, 'utf8'));
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].id, 'new-1');
    const files = await fs.readdir(tmpDir);
    assert.deepEqual(files, ['jobs-test.json']);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
