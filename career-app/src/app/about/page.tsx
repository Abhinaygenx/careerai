import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  FileText,
  Mail,
  Mic2,
  ShieldCheck,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'About careerstart.in & Founder Abhinay Kumar Yadav',
  description:
    'Learn about careerstart.in (career start) and its founder Abhinay Kumar Yadav. Our mission is to give students, freshers, and job seekers in India free, transparent AI career tools.',
  keywords: [
    'Abhinay Kumar Yadav',
    'Abhinay Kumar Yadav careerstart',
    'careerstart.in founder',
    'career start',
    'about careerstart.in',
    'free ATS score checker India',
  ].join(', '),
  alternates: { canonical: `${siteUrl}/about` },
  openGraph: {
    title: 'About careerstart.in & Founder Abhinay Kumar Yadav',
    description:
      'Meet Abhinay Kumar Yadav, founder of careerstart.in — building accessible AI resume, ATS scoring, CV screening, and job search tools.',
    url: `${siteUrl}/about`,
    siteName: 'careerstart.in',
    type: 'profile',
    locale: 'en_IN',
  },
};

const tools = [
  {
    icon: BarChart3,
    title: 'ATS Score Checker & Resume Tester',
    desc: '5-layer CV screening covering structure, content depth, keyword alignment, writing clarity, and format compatibility.',
    href: '/ats-checker',
  },
  {
    icon: Sparkles,
    title: 'AI Job Search Suite',
    desc: 'Upload your resume once, get OCR extraction, job fit scoring, tailored drafts, interview prep, and an application tracker.',
    href: '/job-search',
  },
  {
    icon: FileText,
    title: 'AI Resume Builder',
    desc: 'Draft clean, ATS-ready resumes aligned directly to target roles and descriptions.',
    href: '/resume-builder',
  },
  {
    icon: Mic2,
    title: 'AI Mock Interviews',
    desc: 'Practice role-specific technical and behavioral interviews with structured feedback.',
    href: '/mock-interview',
  },
  {
    icon: Mail,
    title: 'AI Cover Letters',
    desc: 'Generate concise, tailored cover letters grounded in your actual skills and experience.',
    href: '/cover-letter',
  },
  {
    icon: CalendarDays,
    title: 'Internship Calendar',
    desc: 'Track upcoming internship openings and application deadlines in one organized view.',
    href: '/internships/calendar',
  },
];

export default function AboutPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        name: 'About careerstart.in',
        url: `${siteUrl}/about`,
        description:
          'About careerstart.in and its founder Abhinay Kumar Yadav — mission, platform tools, and career resources.',
        mainEntity: { '@id': `${siteUrl}/#founder` },
      },
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#founder`,
        name: 'Abhinay Kumar Yadav',
        jobTitle: 'Founder',
        description:
          'Founder of careerstart.in, an AI-powered career platform helping students, freshers, and professionals pass ATS screening and prepare for interviews.',
        url: `${siteUrl}/about`,
        worksFor: {
          '@type': 'Organization',
          name: 'careerstart.in',
          url: siteUrl,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'About', item: `${siteUrl}/about` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '100vh', paddingTop: '62px' }}>
        {/* Hero */}
        <section
          style={{
            padding: '72px 0 56px',
            background: 'var(--background-secondary)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="container" style={{ maxWidth: '880px', textAlign: 'center' }}>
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
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'inline-block',
                }}
              />
              About careerstart.in
            </span>
            <h1
              style={{
                fontSize: 'clamp(32px, 4.5vw, 48px)',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.12,
                color: 'var(--text-primary)',
                marginBottom: '18px',
              }}
            >
              Built to Help Candidates Beat Silent Resume Filtering
            </h1>
            <p
              style={{
                fontSize: '17px',
                lineHeight: 1.7,
                color: 'var(--text-secondary)',
                maxWidth: '660px',
                margin: '0 auto',
              }}
            >
              careerstart.in (also known as career start) is an AI-powered career platform built in India
              to give students, freshers, and professionals fast, practical tools — from free ATS
              score checking and CV screening to tailored job search workflows and interview practice.
            </p>
          </div>
        </section>

        <div className="container" style={{ maxWidth: '960px', padding: '56px 24px 80px' }}>
          {/* Founder Spotlight */}
          <section
            style={{
              background: 'var(--background-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '20px',
              padding: 'clamp(28px, 4vw, 44px)',
              marginBottom: '56px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '32px',
              alignItems: 'center',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-accent)',
                  marginBottom: '18px',
                }}
              >
                <User size={14} strokeWidth={2} />
                Founder &amp; Creator
              </div>
              <h2
                style={{
                  fontSize: 'clamp(26px, 3.5vw, 34px)',
                  fontWeight: 600,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                  marginBottom: '8px',
                }}
              >
                Abhinay Kumar Yadav
              </h2>
              <p
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'var(--text-muted)',
                  marginBottom: '18px',
                }}
              >
                Founder, careerstart.in
              </p>
              <p
                style={{
                  fontSize: '15px',
                  lineHeight: 1.75,
                  color: 'var(--text-secondary)',
                  marginBottom: '14px',
                }}
              >
                Abhinay Kumar Yadav founded careerstart.in to solve a frustrating problem facing
                millions of capable applicants: strong candidates getting filtered out by automated
                screening before a recruiter ever sees their work.
              </p>
              <p
                style={{
                  fontSize: '15px',
                  lineHeight: 1.75,
                  color: 'var(--text-secondary)',
                }}
              >
                Instead of opaque paywalls or bloated advice, careerstart.in focuses on clear
                diagnostics — showing candidates their exact ATS score, missing job keywords,
                formatting bottlenecks, and actionable next steps grounded in their real experience.
                careerstart.in is an independent Indian platform and is not affiliated with SAS CareerStart.
              </p>
            </div>

            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    color: '#0F0F0F',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  AK
                </div>
                <div>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Abhinay Kumar Yadav
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Founder · careerstart.in
                  </div>
                </div>
              </div>

              <div style={{ height: '1px', background: 'var(--border)' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <Target size={16} style={{ color: 'var(--text-accent)', marginTop: '3px', flexShrink: 0 }} />
                  <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    Practical, outcome-first career tools designed for students, freshers, and working professionals.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--text-accent)', marginTop: '3px', flexShrink: 0 }} />
                  <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    Grounded AI workflows — tailored suggestions stay anchored to your actual resume facts.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <BookOpen size={16} style={{ color: 'var(--text-accent)', marginTop: '3px', flexShrink: 0 }} />
                  <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    Free educational guides authored and reviewed to help decode ATS screening transparently.
                  </span>
                </div>
              </div>

              <Link
                href="/contact"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '4px',
                  padding: '10px 18px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border)',
                  background: 'var(--background-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                Get in touch <ArrowRight size={14} />
              </Link>
            </div>
          </section>

          {/* Platform Tools */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ marginBottom: '28px' }}>
              <p
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  marginBottom: '8px',
                }}
              >
                Platform
              </p>
              <h2
                style={{
                  fontSize: 'clamp(24px, 3vw, 32px)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                }}
              >
                What You Can Use on careerstart.in
              </h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px',
              }}
            >
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    style={{
                      textDecoration: 'none',
                      background: 'var(--background-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '14px',
                      padding: '22px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-accent)',
                      }}
                    >
                      <Icon size={18} strokeWidth={1.75} />
                    </div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {tool.title}
                    </h3>
                    <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: 'var(--text-secondary)', flex: 1 }}>
                      {tool.desc}
                    </p>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: 'var(--text-accent)',
                        marginTop: '4px',
                      }}
                    >
                      Explore <ArrowRight size={13} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* CTA */}
          <section
            style={{
              textAlign: 'center',
              padding: '48px 28px',
              borderRadius: '20px',
              border: '1px solid var(--border)',
              background: 'var(--background-secondary)',
            }}
          >
            <h2
              style={{
                fontSize: 'clamp(22px, 3vw, 28px)',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
                marginBottom: '10px',
              }}
            >
              Test Your Resume for Free
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: 'var(--text-secondary)',
                maxWidth: '480px',
                margin: '0 auto 24px',
                lineHeight: 1.65,
              }}
            >
              Get your ATS score, keyword gaps, and formatting report in under 60 seconds.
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
                Check ATS Score Free <ArrowRight size={15} />
              </Link>
              <Link
                href="/blog"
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
                Read Career Guides
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
