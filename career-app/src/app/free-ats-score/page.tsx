import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Free ATS Score Online — Instant Free ATS Score Checker & Giver (2026)',
  description:
    'Get a free ATS score online in seconds with careerstart.in — a transparent, zero-paywall free ATS score checker and giver built for students, freshers, and professionals in India.',
  keywords: [
    'free ats score',
    'free ats score giver',
    'free ats score checker',
    'free ats score checker online',
    'get ats score free',
    'check ats score free India',
    'free resume ATS check',
  ].join(', '),
  alternates: { canonical: `${siteUrl}/free-ats-score` },
  openGraph: {
    title: 'Free ATS Score Online — Instant Checker & Giver | careerstart.in',
    description:
      'Upload your PDF or DOCX resume and get a genuine 5-layer ATS score free in under 60 seconds.',
    url: `${siteUrl}/free-ats-score`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
};

const faqs = [
  {
    q: 'Do I have to pay to see my ATS score on careerstart.in?',
    a: 'No. careerstart.in gives you your full 5-layer ATS score, missing keyword list, formatting checks, and priority fix suggestions free without a credit card.',
  },
  {
    q: 'How accurate is a free ATS score checker?',
    a: 'Our scanner checks structural parsing, date formats, action verbs, quantification, industry keyword taxonomy, TF-IDF cosine similarity against your job description, and Workday/Greenhouse/Lever/Taleo/iCIMS layout risks.',
  },
  {
    q: 'Who built careerstart.in?',
    a: 'careerstart.in was founded by Abhinay Kumar Yadav in India to give job seekers accessible, transparent career tools.',
  },
];

export default function FreeAtsScorePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'careerstart.in Free ATS Score Checker',
        alternateName: ['Free ATS Score Giver', 'Free ATS Score Online'],
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: `${siteUrl}/free-ats-score`,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        author: { '@type': 'Person', name: 'Abhinay Kumar Yadav', url: `${siteUrl}/about` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Free ATS Score', item: `${siteUrl}/free-ats-score` },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '100vh', paddingTop: '62px' }}>
        <section style={{ padding: '72px 24px 56px', background: 'var(--background-secondary)', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
          <div style={{ maxWidth: '780px', margin: '0 auto' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-accent)', marginBottom: '14px' }}>
              <ShieldCheck size={14} /> Free · No Credit Card Needed
            </span>
            <h1 style={{ fontSize: 'clamp(30px, 4.5vw, 48px)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.12, color: 'var(--text-primary)', marginBottom: '16px' }}>
              Get Your Free ATS Score Online in 60 Seconds
            </h1>
            <p style={{ fontSize: '16.5px', lineHeight: 1.7, color: 'var(--text-secondary)', marginBottom: '28px' }}>
              Looking for a reliable free ATS score giver? Upload your resume once to see your real score, missing keywords, and exact ATS compatibility warnings across Workday, Greenhouse, Lever, and Taleo.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/ats-checker" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--accent)', color: '#0F0F0F', padding: '13px 28px', borderRadius: '9999px', fontWeight: 600, fontSize: '14.5px', textDecoration: 'none' }}>
                Check Free ATS Score Now <ArrowRight size={15} />
              </Link>
              <Link href="/internships/calendar" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-primary)', padding: '13px 24px', borderRadius: '9999px', fontWeight: 500, fontSize: '14px', textDecoration: 'none' }}>
                Explore Job Calendar
              </Link>
            </div>
          </div>
        </section>

        <div style={{ maxWidth: '940px', margin: '0 auto', padding: '56px 24px 80px' }}>
          <section style={{ marginBottom: '52px' }}>
            <h2 style={{ fontSize: '26px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
              Why Most &ldquo;Free&rdquo; ATS Checkers Fail Job Seekers
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.75, color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Many websites advertise a free ATS score, wait until you upload your resume, and then blur out the missing keywords and formatting errors behind a subscription wall. careerstart.in unlocks your 5-layer breakdown, priority fixes, keyword gaps, and ATS compatibility matrix right away so you can improve your resume before applying.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              {[
                'Full 5-layer score breakdown (L1–L5)',
                'Exact missing job-description keywords',
                'Workday, Greenhouse, Lever & Taleo check',
                'Live built-in resume editor & re-scan hints',
              ].map((item) => (
                <li key={item} style={{ background: 'var(--background-secondary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px 16px', fontSize: '14px', color: 'var(--text-primary)', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--text-accent)', flexShrink: 0 }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '18px' }}>Frequently Asked Questions</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              {faqs.map((faq) => (
                <details key={faq.q} style={{ background: 'var(--background-secondary)', border: '1px solid var(--border)', borderRadius: '14px', padding: '20px' }}>
                  <summary style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer', listStyle: 'none', display: 'flex', gap: '8px' }}>
                    <CheckCircle2 size={16} style={{ color: 'var(--text-accent)', marginTop: '3px', flexShrink: 0 }} />
                    <span>{faq.q}</span>
                  </summary>
                  <p style={{ marginTop: '10px', paddingLeft: '24px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{faq.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
