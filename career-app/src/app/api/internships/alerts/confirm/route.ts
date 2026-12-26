import { NextRequest, NextResponse } from 'next/server';
import { signAlertToken, verifyAlertToken } from '@/lib/alertsToken.mjs';
import { getAlertsRuntime } from '@/lib/alertsRuntime';

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderResultHtml(title: string, message: string, ok: boolean, prefsUrl?: string) {
  const badgeColor = ok ? '#15803d' : '#b91c1c';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)} · careerstart.in</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0b0c0e; color: #f3f4f6; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
      .card { max-width: 440px; width: 100%; background: #14161a; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 28px; text-align: center; }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: ${badgeColor}22; color: ${badgeColor}; margin-bottom: 12px; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #9ca3af; line-height: 1.55; margin: 0 0 20px; }
      .actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
      a { display: inline-block; padding: 9px 16px; border-radius: 8px; font-weight: 600; text-decoration: none; font-size: 13px; }
      .primary { background: #c4f82a; color: #0f0f0f; }
      .secondary { border: 1px solid rgba(255,255,255,0.16); color: #e5e7eb; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="badge">${ok ? 'Confirmed' : 'Invalid / Expired'}</div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <div class="actions">
        ${prefsUrl ? `<a class="secondary" href="${escapeHtml(prefsUrl)}">Manage preferences</a>` : ''}
        <a class="primary" href="/internships/calendar">Back to Job Calendar</a>
      </div>
    </main>
  </body>
</html>`;
}

function renderConfirmButtonHtml(token: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Confirm Email Alerts · careerstart.in</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0b0c0e; color: #f3f4f6; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
      .card { max-width: 440px; width: 100%; background: #14161a; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 28px; text-align: center; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #9ca3af; line-height: 1.55; margin: 0 0 22px; }
      button { display: inline-block; width: 100%; padding: 11px 18px; border-radius: 9px; border: none; background: #c4f82a; color: #0f0f0f; font-weight: 700; font-size: 14px; cursor: pointer; }
      .cancel { display: inline-block; margin-top: 12px; font-size: 12.5px; color: #9ca3af; text-decoration: underline; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Confirm Daily Job Digest</h1>
      <p>Press the button below to confirm your email address and apply your alert preferences. Visiting this link alone does not make any changes.</p>
      <form method="POST" action="/api/internships/alerts/confirm">
        <input type="hidden" name="token" value="${escapeHtml(token)}" />
        <button type="submit">Confirm email alerts</button>
      </form>
      <a class="cancel" href="/internships/calendar">Cancel and return to Job Calendar</a>
    </main>
  </body>
</html>`;
}

/**
 * GET NEVER mutates DB state (protects against Outlook Safe Links / Gmail prefetch / link scanners).
 */
export async function GET(request: NextRequest) {
  const runtime = getAlertsRuntime();
  if (!runtime.ready || !runtime.store) {
    return new NextResponse(
      renderResultHtml('Alerts unavailable', 'Email alerts are not configured on this server yet.', false),
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyAlertToken(token, { expectedPurpose: 'confirm' });
  if (!payload || !payload.subId || !token) {
    return new NextResponse(
      renderResultHtml(
        'Link invalid or expired',
        'This confirmation link has expired or been modified. Please subscribe again on the Job Calendar.',
        false
      ),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  return new NextResponse(renderConfirmButtonHtml(token), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/**
 * POST confirms the subscription and promotes any pendingPrefs atomically.
 */
export async function POST(request: NextRequest) {
  const runtime = getAlertsRuntime();
  if (!runtime.ready || !runtime.store) {
    return new NextResponse(
      renderResultHtml('Alerts unavailable', 'Email alerts are not configured on this server yet.', false),
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  let token = request.nextUrl.searchParams.get('token') || '';
  if (!token) {
    const ct = request.headers.get('content-type') || '';
    try {
      if (ct.includes('application/json')) {
        const body = await request.json();
        token = String(body?.token || '');
      } else {
        const form = await request.formData();
        token = String(form.get('token') || '');
      }
    } catch {
      token = '';
    }
  }

  const payload = verifyAlertToken(token, { expectedPurpose: 'confirm' });
  if (!payload || !payload.subId) {
    return new NextResponse(
      renderResultHtml(
        'Link invalid or expired',
        'This confirmation link has expired or been modified. Please subscribe again on the Job Calendar.',
        false
      ),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const confirmed = await runtime.store.confirmSubscription(payload.subId);
  if (!confirmed) {
    return new NextResponse(
      renderResultHtml('Subscription not found', 'Please subscribe again on the Job Calendar.', false),
      { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const prefsToken = signAlertToken({ subId: confirmed.id, purpose: 'preferences' });
  const prefsUrl = `/internships/alerts/preferences?token=${encodeURIComponent(prefsToken)}`;
  console.log('[alerts-confirm]', JSON.stringify({ subId: confirmed.id, at: new Date().toISOString() }));

  return new NextResponse(
    renderResultHtml(
      'Email alerts confirmed',
      'Your email address and alert preferences are now active. Zero emails are sent on days with no matches.',
      true,
      prefsUrl
    ),
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
