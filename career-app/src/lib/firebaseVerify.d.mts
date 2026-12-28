export type VerifiedFirebaseUser = {
  valid: true;
  uid: string;
  email: string;
  emailVerified: boolean;
};

export type FailedFirebaseVerification = {
  valid: false;
  reason: string;
};

export type FirebaseVerifyResult = VerifiedFirebaseUser | FailedFirebaseVerification;

export function extractBearerToken(authHeader?: string | null): string | null;

export function verifyFirebaseIdToken(
  idToken?: string | null,
  options?: {
    projectId?: string;
    nowMs?: number;
    fetchCerts?: (forceRefresh?: boolean) => Promise<Record<string, string>>;
  }
): Promise<FirebaseVerifyResult>;
