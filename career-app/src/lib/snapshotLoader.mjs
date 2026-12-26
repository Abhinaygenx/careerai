/**
 * Safe CDN snapshot loader with AbortController timeout and honest error reporting.
 * Unit-testable with custom fetchImpl so timeout, HTTP error, malformed JSON, and retry
 * paths can all be verified directly without touching production files.
 */

export async function fetchSnapshotWithTimeout(
  url,
  { timeoutMs = 12000, fetchImpl = fetch } = {}
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    if (!res || !res.ok) {
      const status = res?.status ? ` (HTTP ${res.status})` : '';
      return {
        ok: false,
        reason: 'http',
        error: `Could not load full job listings${status}. Please try again.`,
      };
    }
    let data;
    try {
      data = await res.json();
    } catch {
      return {
        ok: false,
        reason: 'invalid-json',
        error: 'Job listings data arrived incomplete or corrupted. Please retry.',
      };
    }
    if (!Array.isArray(data) || data.length === 0) {
      return {
        ok: false,
        reason: 'empty',
        error: 'No job listings were returned by the feed. Please retry.',
      };
    }
    return { ok: true, data };
  } catch (err) {
    const isAbort =
      err?.name === 'AbortError' ||
      String(err?.message || '').toLowerCase().includes('abort');
    if (isAbort) {
      return {
        ok: false,
        reason: 'timeout',
        error: `Loading the full job list timed out after ${Math.round(timeoutMs / 1000)}s. Check your connection and retry.`,
      };
    }
    return {
      ok: false,
      reason: 'network',
      error: 'Network error while loading the full job list. Please check your connection and retry.',
    };
  } finally {
    clearTimeout(timer);
  }
}
