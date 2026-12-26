import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How careerstart.in handles your account data, resume scans, browser storage, and external job board links.',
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
            Last updated: December 26, 2026
          </p>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              1. What We Collect
            </h2>
            <p>
              careerstart.in (founded by Abhinay Kumar Yadav) processes only the data needed to run the tools you use:
              account details if you sign in via Google/Firebase Authentication, resumes or text you explicitly submit
              for ATS scoring or job matching, and contact or listing-report messages you choose to send.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              2. Browser Local Storage
            </h2>
            <p>
              Job Calendar bookmarks, application statuses, and theme preferences are stored locally in your browser
              (`localStorage`). Clearing your browser storage removes these preferences immediately.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              3. External Employer Links
            </h2>
            <p>
              Job Calendar links directly to third-party employer career pages and ATS platforms (such as Greenhouse,
              Lever, Ashby, and SmartRecruiters). Once you leave careerstart.in, the employer&apos;s own privacy policy governs
              your application data.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              4. Contact &amp; Deletion Requests
            </h2>
            <p>
              If you would like to ask about your data or request deletion, reach out via our{' '}
              <Link href="/contact" style={{ color: 'var(--text-primary)', textDecoration: 'underline' }}>
                contact page
              </Link>.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
