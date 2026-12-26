import { NextRequest, NextResponse } from 'next/server';
import { verifyUnsubscribeToken } from '@/lib/alertsToken.mjs';
import { getAlertsRuntime } from '@/lib/alertsRuntime';

function renderHtml(title: string, message: string, ok: boolean) {
  const badgeColor = ok ? '#15803d' : '#b91c1c';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title} · careerstart.in</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0b0c0e; color: #f3f4f6; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
      .card { max-width: 440px; width: 100%; background: #14161a; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 28px; text-align: center; }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: ${badgeColor}22; color: ${badgeColor}; margin-bottom: 12px; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #9ca3af; line-height: 1.55; margin: 0 0 20px; }
      a { display: inline-block; padding: 9px 16px; border-radius: 8px; background: #c4f82a; color: #0f0f0f; font-weight: 600; text-decoration: none; font-size: 13px; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="badge">${ok ? 'Unsubscribed' : 'Invalid Link'}</div>
      <h1>${title}</h1>
      <p>${message}</p>
      <a href="/internships/calendar">Back to Job Calendar</a>
    </main>
  </body>
</html>`;
}

async function handleUnsubscribe(token: string | null) {
  const payload = verifyUnsubscribeToken(token);
  if (!payload || !payload.subId) return { ok: false as const, status: 400 };
  const runtime = getAlertsRuntime();
  if (runtime.ready && runtime.store) {
    await runtime.store.unsubscribe(payload.subId);
  }
  // Never log email addresses — only opaque subId
  console.log('[alerts-unsubscribe]', JSON.stringify({ subId: payload.subId, at: new Date().toISOString() }));
  return { ok: true as const, status: 200 };
}

export async function GET(request: NextRequest) {
  const res = await handleUnsubscribe(request.nextUrl.searchParams.get('token'));
  if (!res.ok) {
    return new NextResponse(
      renderHtml(
        'Could not verify unsubscribe link',
        'This link is invalid or has been modified. Please use the latest unsubscribe link from your email.',
        false
      ),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
  return new NextResponse(
    renderHtml(
      'You are unsubscribed',
      'Job Calendar email alerts have been turned off for this subscription. You will not receive further digests unless you opt in again.',
      true
    ),
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

// RFC 8058 One-Click Unsubscribe support for Gmail / email clients
export async function POST(request: NextRequest) {
  const res = await handleUnsubscribe(request.nextUrl.searchParams.get('token'));
  if (!res.ok) {
    return NextResponse.json({ error: 'Invalid unsubscribe token' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, unsubscribed: true });
}
