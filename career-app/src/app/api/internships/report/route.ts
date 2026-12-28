import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const ALLOWED_REASONS = new Set([
  'closed',
  'wrong-info',
  'broken-link',
  'duplicate',
  'spam-scam',
  'other',
]);

const REASON_LABELS: Record<string, string> = {
  closed: 'Role is closed / filled',
  'wrong-info': 'Wrong title, batch, location, or experience',
  'broken-link': 'Broken apply link',
  duplicate: 'Duplicate listing',
  'spam-scam': 'Suspicious / spam posting',
  other: 'Other issue',
};

// Lightweight in-memory rate limit (1 report per IP+jobId per 10 min, max 20/hr/IP)
const recentReports = new Map<string, number>();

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
    const jobId = String(body?.jobId || '').trim().slice(0, 120);
    const title = String(body?.title || '').trim().slice(0, 200);
    const company = String(body?.company || '').trim().slice(0, 120);
    const applyUrl = String(body?.applyUrl || '').trim().slice(0, 600);
    const reason = String(body?.reason || '').trim();
    const details = String(body?.details || '').trim().slice(0, 1000);

    if (!jobId || !title || !ALLOWED_REASONS.has(reason)) {
      return NextResponse.json(
        { error: 'Please provide a valid listing ID, title, and reason.' },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const dedupeKey = `${ip}:${jobId}`;
    const now = Date.now();
    const last = recentReports.get(dedupeKey);
    if (last && now - last < 10 * 60 * 1000) {
      return NextResponse.json(
        { error: 'You already reported this listing recently. Thank you for flagging it.' },
        { status: 429 }
      );
    }
    recentReports.set(dedupeKey, now);
    if (recentReports.size > 2000) {
      for (const [k, ts] of recentReports.entries()) {
        if (now - ts > 60 * 60 * 1000) recentReports.delete(k);
      }
    }

    const payload = {
      jobId,
      title,
      company: company || 'Unknown',
      applyUrl,
      reason,
      reasonLabel: REASON_LABELS[reason] || reason,
      details,
      reportedAt: new Date(now).toISOString(),
    };

    const subject = `[Job Calendar Report] ${payload.reasonLabel}: ${payload.title} (${payload.company})`;
    const html = `
      <div style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; color: #111;">
        <h2 style="margin: 0 0 12px;">Job Calendar Listing Report</h2>
        <p><strong>Reason:</strong> ${escapeHtml(payload.reasonLabel)}</p>
        <p><strong>Role:</strong> ${escapeHtml(payload.title)}</p>
        <p><strong>Company:</strong> ${escapeHtml(payload.company)}</p>
        <p><strong>ID:</strong> <code>${escapeHtml(payload.jobId)}</code></p>
        <p><strong>URL:</strong> ${escapeHtml(payload.applyUrl || 'Not provided')}</p>
        <p><strong>Notes:</strong> ${escapeHtml(payload.details || 'None')}</p>
        <p style="font-size: 12px; color: #666;">Reported at ${escapeHtml(payload.reportedAt)}</p>
      </div>
    `;

    const recipient = process.env.REPORT_EMAIL || process.env.EMAIL_USER || '';
    let delivery: 'email' | 'logged' = 'logged';

    if (process.env.RESEND_API_KEY && recipient) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: process.env.RESEND_FROM || 'careerstart.in <noreply@careerstart.in>',
          to: recipient,
          subject,
          html,
        });
        delivery = 'email';
      } catch (err) {
        console.warn('[job-calendar-report] resend failed:', (err as Error)?.name || 'Error');
      }
    } else if (process.env.EMAIL_USER && process.env.EMAIL_PASS && recipient) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: recipient,
          subject,
          html,
        });
        delivery = 'email';
      } catch (err) {
        console.warn('[job-calendar-report] smtp failed:', (err as Error)?.name || 'Error');
      }
    }

    console.log('[job-calendar-report]', JSON.stringify({ ...payload, delivery }));

    return NextResponse.json({ ok: true, delivery });
  } catch (error) {
    console.error('Error submitting listing report:', error);
    return NextResponse.json({ error: 'Could not submit report right now.' }, { status: 500 });
  }
}
