import type { AlertStore } from './alertsStore.mjs';
import type { AlertTokenPurpose } from './alertsToken.mjs';
import type { FirebaseVerifyResult } from './firebaseVerify.mjs';

export interface AlertsHandlerResponse {
  status: number;
  logSubId?: string;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}

export function formatRetryWait(retryAfterMs: number): string;

export interface AlertsRuntimeLike {
  ready: boolean;
  store: AlertStore | null;
}

export type AlertTokenSigner = (payload: {
  subId: string;
  purpose: AlertTokenPurpose;
  iat?: number;
}) => string;

export function handleAlertsGet(input: {
  runtime: AlertsRuntimeLike;
  authResult: FirebaseVerifyResult | null;
  siteUrl: string;
  signToken: AlertTokenSigner;
  nowMs?: number;
}): Promise<AlertsHandlerResponse>;

export function handleAlertsPost(input: {
  runtime: AlertsRuntimeLike;
  authResult: FirebaseVerifyResult | null;
  body: Record<string, unknown> | null | undefined;
  ip?: string;
  siteUrl: string;
  sendEmail: (msg: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    unsubscribeUrl?: string;
  }) => Promise<{ accepted: boolean }>;
  signToken: AlertTokenSigner;
  nowMs?: number;
}): Promise<AlertsHandlerResponse>;

export function handleAlertsDelete(input: {
  runtime: AlertsRuntimeLike;
  authResult: FirebaseVerifyResult | null;
}): Promise<AlertsHandlerResponse>;
