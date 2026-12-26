import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'Refund and cancellation policy for careerstart.in.',
  alternates: { canonical: `${siteUrl}/refund` },
};

export default function RefundPage() {
  return (
    <>
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '75vh', padding: '48px 20px 80px' }}>
        <article style={{ maxWidth: '760px', margin: '0 auto', lineHeight: 1.75, color: 'var(--text-secondary)' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Refund Policy
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '28px' }}>
            Last updated: December 26, 2026
          </p>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              1. Free Tools
            </h2>
            <p>
              Core tools including the Job Calendar and free ATS score checker are available at no charge and require no
              payment details to browse.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              2. Billing Support
            </h2>
            <p>
              If you ever encounter a duplicate charge, failed payment, or billing question on a paid plan, reach out
              within 7 days via our{' '}
              <Link href="/contact" style={{ color: 'var(--text-primary)', textDecoration: 'underline' }}>
                contact page
              </Link>{' '}
              with your transaction reference so we can review and resolve it promptly.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
