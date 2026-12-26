import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchSnapshotWithTimeout } from '../src/lib/snapshotLoader.mjs';

test('fetchSnapshotWithTimeout: returns parsed array on success', async () => {
  const res = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 500,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => [{ id: 'j1', title: 'Product Management Intern' }],
    }),
  });
  assert.equal(res.ok, true);
  assert.equal(res.data.length, 1);
  assert.equal(res.data[0].id, 'j1');
});

test('fetchSnapshotWithTimeout: reports HTTP errors cleanly', async () => {
  const res = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 500,
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => [] }),
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'http');
  assert.match(res.error, /503/);
});

test('fetchSnapshotWithTimeout: rejects invalid JSON and empty arrays', async () => {
  const badJson = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 500,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => { throw new SyntaxError('Unexpected end of JSON'); },
    }),
  });
  assert.equal(badJson.ok, false);
  assert.equal(badJson.reason, 'invalid-json');

  const empty = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 500,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => [] }),
  });
  assert.equal(empty.ok, false);
  assert.equal(empty.reason, 'empty');
});

test('fetchSnapshotWithTimeout: aborts slow requests on timeout and succeeds on retry', async () => {
  let attempts = 0;
  const mockFetch = async (_url, { signal }) => {
    attempts++;
    if (attempts === 1) {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const err = new Error('The operation was aborted.');
          err.name = 'AbortError';
          reject(err);
        });
      });
    }
    return {
      ok: true,
      status: 200,
      json: async () => [{ id: 'j2', title: 'SWE Intern' }],
    };
  };

  const first = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 40,
    fetchImpl: mockFetch,
  });
  assert.equal(first.ok, false);
  assert.equal(first.reason, 'timeout');
  assert.match(first.error, /timed out/i);

  const retry = await fetchSnapshotWithTimeout('https://example.test/jobs.json', {
    timeoutMs: 500,
    fetchImpl: mockFetch,
  });
  assert.equal(retry.ok, true);
  assert.equal(retry.data[0].id, 'j2');
  assert.equal(attempts, 2);
});
