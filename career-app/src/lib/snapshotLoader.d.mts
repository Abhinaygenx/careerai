export type SnapshotLoadResult<T = unknown> =
  | { ok: true; data: T[] }
  | { ok: false; reason: 'http' | 'invalid-json' | 'empty' | 'timeout' | 'network'; error: string };

export function fetchSnapshotWithTimeout<T = unknown>(
  url: string,
  options?: { timeoutMs?: number; fetchImpl?: typeof fetch }
): Promise<SnapshotLoadResult<T>>;
