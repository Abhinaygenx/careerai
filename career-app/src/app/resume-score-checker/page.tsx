import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BarChart3, CheckCircle2, FileCheck2, Target } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Resume Score Checker — Score Your Resume Free Out of 100 (2026)',
  description:
    'Instant resume score checker by careerstart.in. Score your resume free across structure, impact metrics, keywords, writing clarity & ATS formatting — no signup paywall.',
  keywords: [
    'resume score checker',
    'score resume',
    'resume score',
    'free resume score checker',
    'resume tester',
    'check resume score online',
    'ATS resume score India',
  ].join(', '),
  alternates: { canonical: `${siteUrl}/resume-score-checker` },
  openGraph: {
    title: 'Resume Score Checker — Score Your Resume Free | careerstart.in',
    description:
      'Test and score your resume out of 100 in 60 seconds with 5-layer diagnostics and actionable fixes.',
    url: `${siteUrl}/resume-score-checker`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
};

const faqs = [
  {
    q: 'How does the resume score checker grade my CV out of 100?',
    a: 'It combines 5 weighted layers: Structural Integrity (30 pts), Content Depth & Metrics (25 pts), Industry Keywords & JD Match (20 pts), AI Semantic Writing (15 pts), and ATS Format Compatibility (10 pts).',
  },
  {
    q: 'How can I raise my resume score from 55 to 80+ quickly?',
    a: 'Add measurable outcomes (%, latency, users, revenue) to your top bullets, mirror exact required skill phrases from the target job description, remove multi-column tables, and include a concise 2–3 line professional summary.',
  },
  {
    q: 'Is this resume score checker free for students and freshers?',
    a: 'Yes. Students, freshers, and experienced candidates can scan PDF or DOCX resumes free on careerstart.in.',
  },
];

export default function ResumeScoreCheckerPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'careerstart.in Resume Score Checker',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: `${siteUrl}/resume-score-checker`,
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
          { '@type': 'ListItem', position: 2, name: 'Resume Score Checker', item: `${siteUrl}/resume-score-checker` },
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
              Free Tool · Instant 5-Layer Analysis
            </span>
            <h1 style={{ fontSize: 'clamp(30px, 4.5vw, 48px)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.12, color: 'var(--text-primary)', marginBottom: '16px' }}>
              Resume Score Checker — Score Your Resume Free Out of 100
            </h1>
            <p style={{ fontSize: '16.5px', lineHeight: 1.7, color: 'var(--text-secondary)', marginBottom: '28px' }}>
              Stop guessing whether your resume passes recruiter screening. Upload your PDF or DOCX to get an exact resume score, keyword gap breakdown, and prioritized fixes in 60 seconds.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/ats-checker" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--accent)', color: '#0F0F0F', padding: '13px 28px', borderRadius: '9999px', fontWeight: 600, fontSize: '14.5px', textDecoration: 'none' }}>
                Score My Resume Free <ArrowRight size={15} />
              </Link>
              <Link href="/job-search" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-primary)', padding: '13px 24px', borderRadius: '9999px', fontWeight: 500, fontSize: '14px', textDecoration: 'none' }}>
                Open AI Job Search Suite
              </Link>
            </div>
          </div>
        </section>

        <div style={{ maxWidth: '980px', margin: '0 auto', padding: '56px 24px 80px' }}>
          <section style={{ marginBottom: '56px' }}>
            <h2 style={{ fontSize: '26px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '18px' }}>
              What Our Resume Score Checker Evaluates
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {[
                { icon: FileCheck2, title: 'Structure & Parsing (30 pts)', text: 'Checks contact fields, standard headings, dates, education, and summary completeness.' },
                { icon: BarChart3, title: 'Impact & Metrics (25 pts)', text: 'Rewards quantified wins (%, $, latency, users) and crisp active-voice bullets.' },
                { icon: Target, title: 'Keywords & Format (45 pts)', text: 'Evaluates job-description keyword match, writing quality, and ATS layout safety.' },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} style={{ background: 'var(--background-secondary)', border: '1px solid var(--border)', borderRadius: '14px', padding: '22px' }}>
                    <Icon size={20} style={{ color: 'var(--text-accent)', marginBottom: '10px' }} />
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>{card.title}</h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{card.text}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section style={{ marginBottom: '56px' }}>
            <h2 style={{ fontSize: '26px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '18px' }}>
              Before vs. After Example (How Bullet Fixes Lift Your Score)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div style={{ background: 'var(--background-secondary)', border: '1px solid var(--border)', borderRadius: '14px', padding: '22px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#ef4444', marginBottom: '8px' }}>LOW-SCORING BULLET</div>
                <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  &ldquo;Worked on backend APIs and helped improve database queries for the dashboard app.&rdquo;
                </p>
              </div>
              <div style={{ background: 'var(--background-secondary)', border: '1px solid rgba(132, 204, 22, 0.45)', borderRadius: '14px', padding: '22px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-accent)', marginBottom: '8px' }}>HIGH-SCORING BULLET</div>
                <p style={{ fontSize: '14.5px', color: 'var(--text-primary)', lineHeight: 1.65 }}>
                  &ldquo;Optimized PostgreSQL indexing and Node.js REST APIs, cutting dashboard p95 latency by 42% for 12,000+ monthly active users.&rdquo;
                </p>
              </div>
            </div>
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
