import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  FileText,
  Mail,
  Mic2,
  Sparkles,
  Zap,
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { blogPosts } from '@/app/blog/blogData';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Career Resources — Free ATS Tools, Resume Guides & Templates',
  description:
    'Free career resources for Indian students and job seekers: ATS score checker, resume tester, CV screening guides, AI job search suite, mock interviews & internship calendar.',
  keywords:
    'career resources India, free resume tester, cv screening tool guide, ATS resume tips, interview preparation guide, career advice freshers, careerstart.in',
  openGraph: {
    title: 'Free Career Resources | careerstart.in',
    description:
      'Free tools, guides, and ATS resources for job seekers in India. Founded by Abhinay Kumar Yadav.',
    url: `${siteUrl}/resources`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  alternates: { canonical: `${siteUrl}/resources` },
};

const tools = [
  {
    icon: BarChart3,
    title: 'Free ATS Score Checker & Resume Tester',
    description:
      'Score your resume across 5 layers (Structure, Content, Keywords, Writing, Format) in 60 seconds with actionable fixes.',
    cta: 'Check ATS Score',
    href: '/ats-checker',
    badge: 'FREE',
    color: '#8B7CF7',
  },
  {
    icon: Sparkles,
    title: 'AI Job Search Suite',
    description:
      'Upload your resume with OCR, scan matching roles, evaluate job fit, generate tailored drafts, and track applications.',
    cta: 'Open Suite',
    href: '/job-search',
    badge: 'NEW',
    color: '#22C55E',
  },
  {
    icon: FileText,
    title: 'AI Resume Builder',
    description:
      'Build a clean, single-column, ATS-ready resume aligned directly to your target role and job description.',
    cta: 'Build Resume',
    href: '/resume-builder',
    badge: 'AI-POWERED',
    color: '#22C55E',
  },
  {
    icon: Mic2,
    title: 'AI Mock Interview',
    description:
      'Practice role-specific technical and behavioral interviews with structured feedback anytime.',
    cta: 'Start Practice',
    href: '/mock-interview',
    badge: 'AI-POWERED',
    color: '#4DA3FF',
  },
  {
    icon: Mail,
    title: 'AI Cover Letter Generator',
    description:
      'Generate concise, job-specific cover letters grounded in your real projects and experience.',
    cta: 'Create Letter',
    href: '/cover-letter',
    badge: 'AI-POWERED',
    color: '#F97316',
  },
  {
    icon: CalendarDays,
    title: 'CS Internships & Deadline Calendar',
    description:
      'Explore computer science internship tracks, official company career portals, and monthly India/global deadlines.',
    cta: 'Explore Internships',
    href: '/internships',
    badge: 'UPDATED DAILY',
    color: '#4DA3FF',
  },
  {
    icon: Zap,
    title: 'AI Auto Apply',
    description:
      'Streamline repetitive applications and keep your job pipeline organized in one place.',
    cta: 'Explore Auto Apply',
    href: '/auto-apply',
    badge: 'WORKFLOW',
    color: '#8B7CF7',
  },
];

const faqs = [
  {
    q: 'What is an ATS score and why does it matter?',
    a: 'An ATS (Applicant Tracking System) score is a numerical rating measuring how cleanly software parses your resume and how well it matches a job description. Scoring 75-85+ dramatically reduces preventable auto-rejections.',
  },
  {
    q: 'How do I test and score my resume for free?',
    a: "Upload your PDF or DOCX resume on careerstart.in/ats-checker. You will get an instant 5-layer score, missing keyword list, and format diagnostics in under 60 seconds.",
  },
  {
    q: 'Is careerstart.in also a CV screening tool?',
    a: 'Yes. It simulates both resume parsing tests and CV screening against job descriptions so candidates see what recruiters and automated filters see before submitting.',
  },
  {
    q: 'Who founded careerstart.in?',
    a: 'careerstart.in was founded by Abhinay Kumar Yadav to give students, freshers, and job seekers accessible, transparent AI career tools.',
  },
  {
    q: 'Does careerstart.in work for freshers and college students?',
    a: 'Yes. Freshers can score project-based resumes, track campus and off-campus deadlines in the Internship Calendar, and practice with AI mock interviews.',
  },
  {
    q: 'How is the AI Job Search Suite different from a plain resume builder?',
    a: 'It connects the whole workflow: OCR resume extraction, role suggestions, fit evaluation, grounded CV and cover-letter tailoring, interview prep, and an application tracker.',
  },
];

export default function ResourcesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Resources', item: `${siteUrl}/resources` },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '100vh', paddingTop: '62px' }}>
        {/* Hero */}
        <section
          style={{
            padding: '64px 0 48px',
            background: 'var(--background-secondary)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="container" style={{ textAlign: 'center', maxWidth: '760px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: '14px',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
              Free Career Resources
            </span>
            <h1
              style={{
                fontSize: 'clamp(30px, 4.5vw, 46px)',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.12,
                color: 'var(--text-primary)',
                marginBottom: '16px',
              }}
            >
              Everything You Need to <span style={{ color: 'var(--text-accent)' }}>Land Your Next Role</span>
            </h1>
            <p style={{ fontSize: '16.5px', color: 'var(--text-secondary)', maxWidth: '580px', margin: '0 auto', lineHeight: 1.65 }}>
              Free ATS tools, CV screening guides, and interview prep curated by{' '}
              <Link href="/about" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                Abhinay Kumar Yadav
              </Link>
              , founder of careerstart.in.
            </p>
          </div>
        </section>

        <div className="container" style={{ padding: '56px 24px 72px', maxWidth: '1120px' }}>
          {/* Tools Section */}
          <section style={{ marginBottom: '68px' }}>
            <div style={{ marginBottom: '26px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                AI-Powered Tools
              </p>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 30px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Platform Tools
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div
                    key={tool.href}
                    style={{
                      background: 'var(--background-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: tool.color,
                        }}
                      >
                        <Icon size={18} strokeWidth={1.75} />
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          padding: '3px 9px',
                          borderRadius: '9999px',
                          background: tool.color + '1f',
                          color: tool.color,
                        }}
                      >
                        {tool.badge}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{tool.title}</h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, flex: 1 }}>
                      {tool.description}
                    </p>
                    <Link
                      href={tool.href}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: 'var(--accent)',
                        color: '#0F0F0F',
                        padding: '9px 18px',
                        borderRadius: '9999px',
                        fontWeight: 600,
                        fontSize: '13px',
                        textDecoration: 'none',
                        width: 'fit-content',
                        marginTop: '4px',
                      }}
                    >
                      {tool.cta} <ArrowRight size={13} />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>

          {/* All Guides Section (Internal Link Hub) */}
          <section style={{ marginBottom: '68px' }}>
            <div style={{ marginBottom: '26px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Expert Guides
              </p>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 30px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Career Guides &amp; Articles ({blogPosts.length})
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '18px' }}>
              {blogPosts.map((guide) => (
                <Link key={guide.slug} href={`/blog/${guide.slug}`} style={{ textDecoration: 'none' }}>
                  <article
                    style={{
                      background: 'var(--background-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '14px',
                      padding: '22px',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        background: 'var(--background-tertiary)',
                        color: 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: 600,
                        marginBottom: '12px',
                        width: 'fit-content',
                      }}
                    >
                      {guide.category}
                    </span>
                    <h3 style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: '8px', flex: 1 }}>
                      {guide.title}
                    </h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
                      {guide.description.slice(0, 120)}...
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{guide.readTime} min read</span>
                      <span style={{ color: 'var(--text-accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        Read guide <ArrowRight size={12} />
                      </span>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </section>

          {/* FAQ Section */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ marginBottom: '26px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Common Questions
              </p>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 30px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Frequently Asked Questions
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '14px' }}>
              {faqs.map((faq, i) => (
                <details
                  key={i}
                  style={{
                    background: 'var(--background-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '14px',
                    padding: '20px 22px',
                    cursor: 'pointer',
                  }}
                >
                  <summary style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer', listStyle: 'none', lineHeight: 1.4 }}>
                    {faq.q}
                  </summary>
                  <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* CTA */}
          <div
            style={{
              textAlign: 'center',
              padding: '48px 28px',
              background: 'var(--background-secondary)',
              borderRadius: '20px',
              border: '1px solid var(--border)',
            }}
          >
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)', marginBottom: '10px' }}>
              Start With Your Free ATS Score
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '15.5px', maxWidth: '480px', margin: '0 auto 24px' }}>
              Find out why applications get filtered out — and fix it in minutes.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                href="/ats-checker"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent)',
                  color: '#0F0F0F',
                  padding: '12px 26px',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '14px',
                  textDecoration: 'none',
                }}
              >
                Check My ATS Score Free <ArrowRight size={15} />
              </Link>
              <Link
                href="/about"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-primary)',
                  padding: '12px 24px',
                  borderRadius: '9999px',
                  fontWeight: 500,
                  fontSize: '14px',
                  textDecoration: 'none',
                }}
              >
                About &amp; Founder
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
