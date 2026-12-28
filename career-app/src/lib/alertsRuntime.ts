import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { isAlertsProductionReady } from './alertsConfig.mjs';
import { createPrismaAlertStore } from './alertsStore.mjs';
import { getPrismaClient } from './prisma';

export function getAlertsRuntime() {
  const status = isAlertsProductionReady(process.env);
  if (!status.ready) {
    return { ready: false as const, store: null, provider: null };
  }
  return {
    ready: true as const,
    store: createPrismaAlertStore(getPrismaClient()),
    provider: status.emailProvider,
  };
}

/**
 * Sends an email via Resend or SMTP.
 * NEVER logs recipient email addresses or raw provider errors containing PII.
 */
export async function sendAlertEmail(input: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  unsubscribeUrl?: string;
}): Promise<{ accepted: boolean; provider: 'resend' | 'smtp' | null }> {
  const headers: Record<string, string> = input.unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${input.unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : {};

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const res = await resend.emails.send({
        from: process.env.RESEND_FROM || 'careerstart.in <alerts@careerstart.in>',
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        headers,
      });
      if (res?.error || !res?.data?.id) {
        console.warn('[alerts-email] resend rejected', res?.error?.name || 'unknown');
        return { accepted: false, provider: 'resend' };
      }
      return { accepted: true, provider: 'resend' };
    } catch (err) {
      console.warn('[alerts-email] resend error', (err as Error)?.name || 'Error');
      return { accepted: false, provider: 'resend' };
    }
  }

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
      const info = await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        headers,
      });
      const accepted = Array.isArray(info?.accepted) && info.accepted.length > 0;
      return { accepted, provider: 'smtp' };
    } catch (err) {
      console.warn('[alerts-email] smtp error', (err as Error)?.name || 'Error');
      return { accepted: false, provider: 'smtp' };
    }
  }

  return { accepted: false, provider: null };
}
