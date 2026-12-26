export type AlertTokenPurpose = 'confirm' | 'preferences' | 'unsubscribe';

export interface AlertTokenPayload {
  subId: string;
  purpose?: AlertTokenPurpose;
  email?: string;
  iat?: number;
  exp?: number;
}

export interface UnsubscribeTokenPayload {
  email: string;
  subId: string;
  iat?: number;
}

export function signAlertToken(payload: AlertTokenPayload, overrideSecret?: string): string;
export function verifyAlertToken(
  token?: string | null,
  options?: { expectedPurpose?: AlertTokenPurpose | null; nowMs?: number; overrideSecret?: string | null }
): Required<Pick<AlertTokenPayload, 'subId' | 'purpose'>> & { email?: string; iat?: number; exp?: number } | null;
export function signUnsubscribeToken(payload: UnsubscribeTokenPayload, overrideSecret?: string): string;
export function verifyUnsubscribeToken(
  token?: string | null,
  overrideSecret?: string
): { subId: string; email?: string; purpose: AlertTokenPurpose; iat?: number; exp?: number } | null;
export function hashPrivacyKey(value: string): string;
