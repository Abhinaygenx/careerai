import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing your use of careerstart.in tools, resume checkers, and Job Calendar listings.',
  alternates: { canonical: `${siteUrl}/terms` },
};

export default function TermsPage() {
  return (
    <>
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '75vh', padding: '48px 20px 80px' }}>
        <article style={{ maxWidth: '760px', margin: '0 auto', lineHeight: 1.75, color: 'var(--text-secondary)' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Terms of Service
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '28px' }}>
            Last updated: December 26, 2026
          </p>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              1. Use of the Platform
            </h2>
            <p>
              careerstart.in provides resume analysis, interview preparation, and aggregated job and internship listings
              for informational purposes. Do not scrape, abuse, or attempt to disrupt the service or submit false listing
              reports.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              2. Job Listing Accuracy
            </h2>
            <p>
              We aggregate openings from public employer ATS boards and job feeds and label unknown fields as
              &quot;Not specified&quot; or &quot;Not disclosed.&quot; Always verify role availability, eligibility, compensation, and
              deadlines directly on the employer&apos;s official application page before applying.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              3. No Hiring Guarantee
            </h2>
            <p>
              careerstart.in is an independent toolset and is not affiliated with listed employers unless explicitly
              stated. Using our ATS checker or Job Calendar does not guarantee shortlisting or employment.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              4. Questions
            </h2>
            <p>
              Questions about these terms can be sent through our{' '}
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
