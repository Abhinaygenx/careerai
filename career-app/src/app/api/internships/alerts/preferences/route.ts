import { NextRequest, NextResponse } from 'next/server';
import { verifyAlertToken } from '@/lib/alertsToken.mjs';
import { getAlertsRuntime } from '@/lib/alertsRuntime';

export async function GET(request: NextRequest) {
  const runtime = getAlertsRuntime();
  if (!runtime.ready || !runtime.store) {
    return NextResponse.json({ error: 'Alerts are not available yet.' }, { status: 503 });
  }
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyAlertToken(token, { expectedPurpose: 'preferences' });
  if (!payload || !payload.subId) {
    return NextResponse.json({ error: 'Invalid preferences link.' }, { status: 401 });
  }
  const sub = await runtime.store.getSubscriptionById(payload.subId);
  if (!sub) {
    return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
  }
  // Never echo the email address back unnecessarily — only preference fields
  return NextResponse.json({
    ok: true,
    active: sub.active,
    confirmed: sub.confirmed,
    region: sub.region,
    level: sub.level,
    batch: sub.batch || '',
    skills: sub.skills || [],
    city: sub.city || '',
    workMode: sub.workMode || 'All',
  });
}

export async function POST(request: NextRequest) {
  const runtime = getAlertsRuntime();
  if (!runtime.ready || !runtime.store) {
    return NextResponse.json({ error: 'Alerts are not available yet.' }, { status: 503 });
  }
  try {
    const body = await request.json();
    const token = String(body?.token || request.nextUrl.searchParams.get('token') || '');
    const payload = verifyAlertToken(token, { expectedPurpose: 'preferences' });
    if (!payload || !payload.subId) {
      return NextResponse.json({ error: 'Invalid preferences link.' }, { status: 401 });
    }
    const skills = (Array.isArray(body?.skills) ? body.skills : String(body?.skills || '').split(','))
      .map((s: unknown) => String(s || '').trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 15);

    const updated = await runtime.store.updatePreferences(payload.subId, {
      region: body?.region === 'global' || body?.region === 'Global' ? 'Global' : 'India',
      level: String(body?.level || 'Interns & 0–1 yr').trim().slice(0, 60),
      batch: String(body?.batch || '').trim().slice(0, 10) || null,
      skills,
      city: String(body?.city || '').trim().slice(0, 60) || null,
      workMode: String(body?.workMode || 'All').trim().slice(0, 30),
    });
    if (!updated) {
      return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
    }
    console.log('[alerts-preferences-update]', JSON.stringify({ subId: updated.id, at: new Date().toISOString() }));
    return NextResponse.json({ ok: true, message: 'Preferences updated.' });
  } catch (err) {
    console.error('[alerts-preferences-error]', (err as Error)?.name || 'Error');
    return NextResponse.json({ error: 'Could not update preferences.' }, { status: 500 });
  }
}
