import { NextRequest, NextResponse } from 'next/server';
import { signAlertToken } from '@/lib/alertsToken.mjs';
import { getAlertsRuntime, sendAlertEmail } from '@/lib/alertsRuntime';
import { extractBearerToken, verifyFirebaseIdToken } from '@/lib/firebaseVerify.mjs';
import {
  handleAlertsDelete,
  handleAlertsGet,
  handleAlertsPost,
} from '@/lib/alertsHandler.mjs';
import { getAlertSiteUrl } from '@/lib/siteConfig';

async function verifyRequestAuth(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) return null;
  return verifyFirebaseIdToken(token);
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

function classifyAlertsError(err: unknown): { status: number; message: string; name: string; code: string | null } {
  const e = err as { name?: unknown; code?: unknown; message?: unknown } | null;
  const name = typeof e?.name === 'string' ? e.name : 'Error';
  const code = typeof e?.code === 'string' ? e.code : null;
  const msg = typeof e?.message === 'string' ? e.message : '';

  if (
    name === 'PrismaClientInitializationError' ||
    code === 'P1001' ||
    code === 'P1002' ||
    code === 'P1017'
  ) {
    return {
      status: 503,
      message: 'Alerts database is temporarily unreachable. Please try again shortly.',
      name,
      code,
    };
  }

  if (
    code === 'P2021' ||
    code === 'P2022' ||
    (name === 'TypeError' && /alert(Subscription|RateLimit)/i.test(msg))
  ) {
    return {
      status: 503,
      message: 'Alerts storage is still being initialized. Please refresh and try again shortly.',
      name,
      code,
    };
  }

  if (/ALERTS_SIGNING_SECRET/i.test(msg)) {
    return {
      status: 503,
      message: 'Alerts are temporarily misconfigured. Please try again later.',
      name,
      code,
    };
  }

  return {
    status: 500,
    message: 'Could not save your alert preferences right now. Please try again.',
    name,
    code,
  };
}

export async function GET(request: NextRequest) {
  try {
    const runtime = getAlertsRuntime();
    const authResult = await verifyRequestAuth(request);
    const siteUrl = getAlertSiteUrl(request.nextUrl.origin);
    const result = await handleAlertsGet({
      runtime,
      authResult,
      siteUrl,
      signToken: signAlertToken,
    });
    return NextResponse.json(result.body, {
      status: result.status,
      ...(result.headers ? { headers: result.headers } : {}),
    });
  } catch (err) {
    const info = classifyAlertsError(err);
    console.error('[alerts-get-error]', JSON.stringify({ name: info.name, code: info.code }));
    return NextResponse.json({ available: false, signedIn: false, error: info.message }, { status: info.status });
  }
}

export async function POST(request: NextRequest) {
  const runtime = getAlertsRuntime();
  if (!runtime.ready || !runtime.store) {
    return NextResponse.json(
      {
        available: false,
        error: 'Alerts are coming soon. Please check back once alerts are enabled.',
      },
      { status: 503 }
    );
  }

  try {
    const authResult = await verifyRequestAuth(request);
    const body = await request.json().catch(() => ({}));
    const siteUrl = getAlertSiteUrl(request.nextUrl.origin);

    const result = await handleAlertsPost({
      runtime,
      authResult,
      body,
      ip: getClientIp(request),
      siteUrl,
      sendEmail: sendAlertEmail,
      signToken: signAlertToken,
    });

    if (result.logSubId) {
      // Zero PII logged — only opaque subId
      console.log('[alerts-subscribe]', JSON.stringify({ subId: result.logSubId, at: new Date().toISOString() }));
    }

    return NextResponse.json(result.body, {
      status: result.status,
      ...(result.headers ? { headers: result.headers } : {}),
    });
  } catch (err) {
    const info = classifyAlertsError(err);
    // Log sanitized error class/code only — never emails, tokens, or connection strings
    console.error('[alerts-subscribe-error]', JSON.stringify({ name: info.name, code: info.code }));
    return NextResponse.json({ error: info.message }, { status: info.status });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const runtime = getAlertsRuntime();
    const authResult = await verifyRequestAuth(request);
    const result = await handleAlertsDelete({ runtime, authResult });
    if (result.logSubId) {
      console.log('[alerts-unsubscribe]', JSON.stringify({ subId: result.logSubId, at: new Date().toISOString() }));
    }
    return NextResponse.json(result.body, {
      status: result.status,
      ...(result.headers ? { headers: result.headers } : {}),
    });
  } catch (err) {
    const info = classifyAlertsError(err);
    console.error('[alerts-unsubscribe-error]', JSON.stringify({ name: info.name, code: info.code }));
    return NextResponse.json({ error: info.message }, { status: info.status });
  }
}
