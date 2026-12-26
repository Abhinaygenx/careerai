import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { signUnsubscribeToken } from '@/lib/alertsToken.mjs';
import { getSiteUrl } from '@/lib/siteConfig';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const recentSubmits = new Map<string, number>();

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase().slice(0, 160);
    const consent = body?.consent === true;
    const region = body?.region === 'global' ? 'Global' : 'India';
    const level = String(body?.level || 'Interns & 0–1 yr').trim().slice(0, 60);
    const batch = String(body?.batch || '').trim().slice(0, 10);
    const city = String(body?.city || '').trim().slice(0, 60);
    const workMode = String(body?.workMode || 'All').trim().slice(0, 30);

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json(
        { error: 'Please confirm that you want to receive job alert emails.' },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const rlKey = `${ip}:${email}`;
    const now = Date.now();
    const prev = recentSubmits.get(rlKey);
    if (prev && now - prev < 60 * 1000) {
      return NextResponse.json(
        { error: 'Please wait a moment before updating your alert again.' },
        { status: 429 }
      );
    }
    recentSubmits.set(rlKey, now);

    const subId = crypto.randomBytes(8).toString('hex');
    const token = signUnsubscribeToken({ email, subId, iat: now });
    const siteUrl = getSiteUrl().replace(/\/$/, '');
    const unsubscribeUrl = `${siteUrl}/api/internships/alerts/unsubscribe?token=${encodeURIComponent(token)}`;

    const prefs = [
      `Region: ${region}`,
      `Level: ${level}`,
      batch ? `Batch: ${batch}` : null,
      city ? `City: ${city}` : null,
      workMode && workMode !== 'All' ? `Work Mode: ${workMode}` : null,
    ].filter(Boolean) as string[];

    const subject = 'Confirm your careerstart.in Job Calendar alerts';
    const html = `
      <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; color: #111; line-height: 1.55;">
        <h2 style="margin: 0 0 12px;">You&apos;re opted in to Job Calendar alerts</h2>
        <p style="margin: 0 0 12px;">We recorded your alert request on <strong>careerstart.in</strong> with these preferences:</p>
        <ul style="margin: 0 0 16px; padding-left: 20px;">
          ${prefs.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
        </ul>
        <p style="margin: 0 0 20px;">
          <a href="${siteUrl}/internships/calendar" style="display:inline-block;padding:10px 16px;background:#111;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">
            Open Job Calendar
          </a>
        </p>
        <p style="font-size: 12px; color: #555; border-top: 1px solid #e5e7eb; padding-top: 12px;">
          Changed your mind? <a href="${unsubscribeUrl}" style="color: #111;">Unsubscribe in one click</a>.
        </p>
      </div>
    `;

    let delivery: 'email' | 'pending-config' = 'pending-config';

    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: process.env.RESEND_FROM || 'careerstart.in <alerts@careerstart.in>',
          to: email,
          subject,
          html,
          headers: {
            'List-Unsubscribe': `<${unsubscribeUrl}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        });
        delivery = 'email';
      } catch (err) {
        console.warn('Alert confirmation email via Resend failed:', err);
      }
    } else if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: email,
          subject,
          html,
          headers: {
            'List-Unsubscribe': `<${unsubscribeUrl}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        });
        delivery = 'email';
      } catch (err) {
        console.warn('Alert confirmation email via SMTP failed:', err);
      }
    }

    console.log(
      '[job-calendar-alert-subscribe]',
      JSON.stringify({ subId, region, level, batch, city, workMode, delivery, at: new Date(now).toISOString() })
    );

    return NextResponse.json({
      ok: true,
      subId,
      delivery,
      unsubscribePath: `/api/internships/alerts/unsubscribe?token=${encodeURIComponent(token)}`,
      message:
        delivery === 'email'
          ? 'Confirmation email sent with a one-click unsubscribe link.'
          : 'Alert preferences saved (email delivery activates once SMTP/Resend keys are set on the server). You can unsubscribe anytime with one click.',
    });
  } catch (error) {
    console.error('Error subscribing to job alerts:', error);
    return NextResponse.json({ error: 'Could not save alert right now.' }, { status: 500 });
  }
}
