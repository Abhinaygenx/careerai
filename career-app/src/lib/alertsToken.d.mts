export interface UnsubscribeTokenPayload {
  email: string;
  subId: string;
  iat?: number;
}

export function signUnsubscribeToken(payload: UnsubscribeTokenPayload, overrideSecret?: string): string;
export function verifyUnsubscribeToken(token?: string | null, overrideSecret?: string): Required<UnsubscribeTokenPayload> | null;
