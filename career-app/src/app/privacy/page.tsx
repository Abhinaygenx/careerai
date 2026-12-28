import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How careerstart.in handles your account data, Daily Job Alerts, resume scans, browser storage, and external job board links.',
  alternates: { canonical: `${siteUrl}/privacy` },
};

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '75vh', padding: '48px 20px 80px' }}>
        <article style={{ maxWidth: '760px', margin: '0 auto', lineHeight: 1.75, color: 'var(--text-secondary)' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Privacy Policy
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '28px' }}>
            Last updated: December 28, 2026
          </p>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              1. What We Collect &amp; Process
            </h2>
            <p>
              careerstart.in (founded by Abhinay Kumar Yadav) processes account details when you sign in via
              Google/Firebase Authentication, resumes (including contact details), job details, and interview responses
              you submit to our AI features, contact or listing-report messages you send, meeting notes and interview
              sessions if you use those features, and — if you opt in — your Daily Job Alerts subscription data
              described below.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              2. Services That Receive Your Data
            </h2>
            <ul style={{ paddingLeft: '22px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Google Gemini API:</strong> Used by the{' '}
                <strong>AI Job Search Suite</strong> (CV parsing including raw PDF/image Vision OCR, job evaluation,
                ranking, suggestions, upskilling, interview prep, and tailored application drafts) and{' '}
                <strong>Mock Interviews</strong> (session setup, chat responses, and feedback). Resumes (including
                contact details such as email, phone number, and links), job details, and interview responses you submit
                to these features are sent to Google Gemini. On Google Gemini&apos;s free tier, Google may use submitted
                content to improve its products, and human reviewers may read it.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Firebase Authentication (Google):</strong> Handles
                sign-in, email verification, and issues ID tokens verified on our server using Google&apos;s public
                certificates.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Neon (PostgreSQL):</strong> Hosts our database storing
                Daily Job Alerts subscriptions, preferences, sent-role logs, delivery records, hashed rate-limit
                identifiers, and data for the meetings and mock-interview tools.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Vercel:</strong> Hosts the website and serverless API
                routes that process requests across the app (including alerts signup, confirmation, preference updates,
                and unsubscribe).
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Email provider:</strong> Gmail SMTP is currently used
                to deliver Daily Job Alert confirmation and digest emails, contact messages, and listing reports. Our
                codebase also supports Resend for alerts and listing reports if enabled in the future.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>GitHub Actions:</strong> Runs the daily scheduled
                digest job (04:00 UTC / 09:30 AM IST) to match active, confirmed subscribers against open listings and
                send digest emails.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Google Calendar API (optional):</strong> Accessed only
                if you explicitly choose to connect Google Calendar and add a job event.
              </li>
            </ul>
            <p style={{ marginTop: '12px' }}>
              We do not currently install third-party analytics or ad-tracking scripts (such as Vercel Web Analytics,
              Google Analytics, PostHog, Hotjar, Clarity, or Sentry) in the app code.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              3. Daily Job Alerts (Email Digest)
            </h2>
            <p style={{ marginBottom: '12px' }}>
              When you sign in and opt in to Daily Job Alerts on the Job Calendar, we store the following in our
              PostgreSQL database:
            </p>
            <ul style={{ paddingLeft: '22px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Account email &amp; status:</strong> Your email address
                taken strictly from your verified Firebase ID token, whether it is confirmed/active, and timestamps for
                consent (<code style={{ fontSize: '13px' }}>consentedAt</code>), confirmation (
                <code style={{ fontSize: '13px' }}>confirmedAt</code>), unsubscribe (
                <code style={{ fontSize: '13px' }}>unsubscribedAt</code>), creation, and updates.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Alert preferences:</strong> Region, experience level,
                graduation batch, and work mode. Our database and API also support{' '}
                <code style={{ fontSize: '13px' }}>skills</code> and <code style={{ fontSize: '13px' }}>city</code>{' '}
                fields (though those two inputs are not currently shown in the Alerts form), and temporary{' '}
                <code style={{ fontSize: '13px' }}>pendingPrefs</code> if an unverified account submits changes before
                confirming. Your <strong>degree</strong> selection is <em>not</em> stored in the alerts database — it
                stays only in your browser&apos;s <code style={{ fontSize: '13px' }}>localStorage</code> for the
                &ldquo;Am I eligible?&rdquo; filter.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Sent-role &amp; delivery logs:</strong> IDs of job
                listings sent to your subscription, which section they appeared in, digest run dates, and delivery
                status (<code style={{ fontSize: '13px' }}>sent</code>,{' '}
                <code style={{ fontSize: '13px' }}>skipped</code>, or <code style={{ fontSize: '13px' }}>failed</code>).
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Hashed rate-limit identifiers:</strong> One-way SHA-256
                hashed identifiers derived from your IP address and email address (along with a request counter and
                window expiry) used to enforce rate limits without storing raw IP addresses in the rate-limit table.
              </li>
            </ul>
            <p style={{ marginBottom: '12px' }}>
              <strong style={{ color: 'var(--text-primary)' }}>Why we store this:</strong> To confirm your email
              ownership (unverified accounts must press a confirmation button sent by email before activating or
              updating live settings; verified accounts activate immediately after consent), match open roles to your
              preferences, avoid sending the same role twice, prevent duplicate sends during retries, and enforce rate
              limits. Application logs record only opaque subscription IDs and error types — never email addresses.
            </p>
            <p style={{ marginBottom: '12px' }}>
              <strong style={{ color: 'var(--text-primary)' }}>How long it is kept:</strong> We do not currently run an
              automated purge job. Alert subscription records, sent-role logs, delivery logs, and unconfirmed pending
              preferences remain in the database until you request deletion (or we remove them manually). Confirmation
              links expire after 48 hours. Rate-limit counters reset after their window expires (1 minute or 1 hour),
              though expired rows are not currently purged automatically.
            </p>
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>How to unsubscribe (not the same as deletion):</strong>{' '}
              You can stop digest emails anytime via the <strong>Unsubscribe</strong> button in the Alerts modal (when
              signed in with a verified email) or the one-click unsubscribe link included in every email. Unsubscribing
              marks your subscription inactive (<code style={{ fontSize: '13px' }}>active = false</code>) and records{' '}
              <code style={{ fontSize: '13px' }}>unsubscribedAt</code> — it stops future emails, but it does{' '}
              <strong>not</strong> delete your record, preferences, or sent-role log from our database.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              4. Browser Local Storage
            </h2>
            <p>
              Job Calendar bookmarks, application statuses, your &ldquo;Am I eligible?&rdquo; profile (including degree,
              batch, skills, and city), and theme preferences are stored locally in your browser (
              <code style={{ fontSize: '13px' }}>localStorage</code>). Clearing your browser storage removes these local
              preferences immediately.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              5. External Employer Links
            </h2>
            <p>
              Job Calendar links directly to third-party employer career pages and ATS platforms (such as Greenhouse,
              Lever, Ashby, and SmartRecruiters). Once you leave careerstart.in, the employer&apos;s own privacy policy
              governs your application data.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              6. Deletion Requests &amp; Contact
            </h2>
            <p>
              There is currently no self-service delete button inside the app. To request permanent deletion of your
              Daily Job Alerts subscription (which also cascades to delete your sent-role and delivery logs) or ask any
              privacy question, email{' '}
              <a
                href="mailto:abhinaykumar5432@gmail.com"
                style={{ color: 'var(--text-primary)', textDecoration: 'underline' }}
              >
                abhinaykumar5432@gmail.com
              </a>{' '}
              or reach out through our{' '}
              <Link href="/contact" style={{ color: 'var(--text-primary)', textDecoration: 'underline' }}>
                contact page
              </Link>
              . We will respond as soon as we can.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
