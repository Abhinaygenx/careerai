export function hasEmailProvider(env?: Record<string, string | undefined>): {
  ready: boolean;
  provider: 'resend' | 'smtp' | null;
};

export function isAlertsProductionReady(env?: Record<string, string | undefined>): {
  ready: boolean;
  emailProvider: 'resend' | 'smtp' | null;
  missing: string[];
};
