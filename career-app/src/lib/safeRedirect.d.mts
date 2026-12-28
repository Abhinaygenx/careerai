export const DEFAULT_AUTH_REDIRECT: string;
export const RETURN_PATH_STORAGE_KEY: string;
export function sanitizeReturnPath(raw: string | null | undefined, fallback?: string): string;
export function buildAuthUrl(
  mode: 'login' | 'signup',
  returnPath?: string | null,
  extraParams?: Record<string, string | number | boolean | null | undefined>
): string;
export function isAuthDomainSameOrigin(authDomain?: string | null, currentHostname?: string | null): boolean;
export function persistReturnPath(rawPath?: string | null): void;
export function readPersistedReturnPath(): string;
export function clearPersistedReturnPath(): void;
