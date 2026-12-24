import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Code2,
  Cpu,
  ExternalLink,
  Globe2,
  Mic2,
  Sparkles,
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { mockIndiaInternships } from '@/lib/indiaInternships';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Internship Opportunities for Computer Science Students (2026–2027)',
  description:
    'Explore Computer Science, software engineering, AI/ML, and data science internship opportunities in India and remote on careerstart.in. Track deadlines, compare tracks, browse official career portals & check your ATS score free.',
  keywords: [
    'internship opportunities for computer science students',
    'computer science internships India',
    'CS internships 2026',
    'CS internships 2027',
    'software engineering internship India',
    'AI ML internship India',
    'off-campus internships CS',
    'careerstart.in internships',
  ].join(', '),
  alternates: { canonical: `${siteUrl}/internships` },
  openGraph: {
    title: 'Internship Opportunities for Computer Science Students (2026–2027) | careerstart.in',
    description:
      'CS & tech internship tracks, India & remote company career portals, deadline calendar, and free ATS resume preparation on careerstart.in.',
    url: `${siteUrl}/internships`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CS Internship Opportunities in India (2026–2027) | careerstart.in',
    description:
      'Browse CS internship tracks, track deadlines, and prepare your ATS-ready resume free on careerstart.in.',
  },
};

const csTracks = [
  {
    track: 'Software Engineering (SWE)',
    skills: 'DSA, C++/Java/Python, Git, REST APIs, System Basics',
    duration: '2–6 Months',
    focus: 'Product companies, SaaS startups & MNC tech centers',
  },
  {
    track: 'Frontend / Full-Stack Web',
    skills: 'JavaScript, TypeScript, React, Next.js, Node.js, SQL',
    duration: '2–6 Months',
    focus: 'Web apps, dashboards, startups & remote teams',
  },
  {
    track: 'Backend, Cloud & DevOps',
    skills: 'Python/Go/Node, PostgreSQL, Redis, Docker, AWS/GCP',
    duration: '3–6 Months',
    focus: 'Platform engineering, APIs & distributed systems',
  },
  {
    track: 'AI / ML & Data Science',
    skills: 'Python, Pandas, Scikit-learn, PyTorch, SQL, LLMs',
    duration: '3–6 Months',
    focus: 'Applied ML, analytics, RAG & research teams',
  },
  {
    track: 'Cybersecurity & QA Automation',
    skills: 'Linux, Networking, OWASP, Playwright/Selenium, CI',
    duration: '2–4 Months',
    focus: 'Security ops, AppSec & automated test engineering',
  },
];

const faqs = [
  {
    q: 'Where can computer science students find internship opportunities on careerstart.in?',
    a: 'Use this Computer Science Internships hub to compare tracks and visit official company career portals, then open the careerstart.in Internship Calendar (/internships/calendar) to track monthly India and global tech deadlines.',
  },
  {
    q: 'When should CS students apply for 2026–2027 software engineering internships?',
    a: 'Product companies and MNCs often open summer internship applications 6 to 9 months in advance (August–November), while Indian startups and remote teams hire year-round on rolling schedules.',
  },
  {
    q: 'Is careerstart.in related to SAS CareerStart?',
    a: 'No. careerstart.in is an independent Indian AI career platform founded by Abhinay Kumar Yadav, offering a free ATS score checker, resume tester, CV screening tool, AI job search suite, mock interviews, and internship tracking.',
  },
  {
    q: 'What ATS score should a CS student aim for before applying to internships?',
    a: 'Aim for 75–85+ on the careerstart.in ATS Score Checker. Highlight 2–3 deployed projects with concrete tech stacks and measurable outcomes rather than generic coursework descriptions.',
  },
];

export default function InternshipsHubPage() {
  const seenCompanies = new Set<string>();
  const curatedTechPortals = mockIndiaInternships
    .filter((item) => item.type === 'Tech')
    .filter((item) => {
      if (seenCompanies.has(item.company)) return false;
      seenCompanies.add(item.company);
      return true;
    })
    .slice(0, 12);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Internship Opportunities for Computer Science Students (2026–2027)',
        url: `${siteUrl}/internships`,
        description:
          'Guide and directory for computer science internship opportunities in India and globally, paired with the careerstart.in deadline calendar and free ATS preparation tools.',
        isPartOf: { '@id': `${siteUrl}/#website` },
        publisher: { '@id': `${siteUrl}/#organization` },
      },
      {
        '@type': 'ItemList',
        name: 'Computer Science Internship Tracks',
        itemListElement: csTracks.map((t, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: t.track,
          description: `${t.skills} (${t.duration}) — ${t.focus}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Internships', item: `${siteUrl}/internships` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a },
        })),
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
            padding: '64px 0 52px',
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
              careerstart.in · Computer Science Internships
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
              Internship Opportunities for Computer Science Students (2026–2027)
            </h1>
            <p
              style={{
                fontSize: '16.5px',
                lineHeight: 1.7,
                color: 'var(--text-secondary)',
                maxWidth: '680px',
                margin: '0 auto 28px',
              }}
            >
              Find software engineering, full-stack, backend, cloud, and AI/ML internship tracks
              across India and remote teams. Track deadlines inside the{' '}
              <strong>careerstart.in Internship Calendar</strong> and verify your resume before you apply.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                href="/internships/calendar?india=true"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent)',
                  color: '#0F0F0F',
                  padding: '12px 24px',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '14px',
                  textDecoration: 'none',
                }}
              >
                <CalendarDays size={16} /> Open India Internship Calendar
              </Link>
              <Link
                href="/internships/calendar"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-primary)',
                  padding: '12px 22px',
                  borderRadius: '9999px',
                  fontWeight: 500,
                  fontSize: '14px',
                  textDecoration: 'none',
                }}
              >
                <Globe2 size={16} /> Global Calendar
              </Link>
            </div>
          </div>
        </section>

        <div className="container" style={{ maxWidth: '1080px', padding: '52px 24px 76px' }}>
          {/* Direct Answer Summary Box (AI Overview friendly) */}
          <section
            style={{
              background: 'var(--background-secondary)',
              border: '1px solid var(--border)',
              borderLeft: '3px solid var(--accent)',
              borderRadius: '14px',
              padding: '22px 26px',
              marginBottom: '48px',
            }}
          >
            <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Quick Summary: How to Land a CS Internship via careerstart.in
            </h2>
            <p style={{ fontSize: '14.5px', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              Computer science students can explore curated tech internship tracks below, jump
              directly to official company career portals, monitor monthly deadlines on the{' '}
              <Link href="/internships/calendar" style={{ color: 'var(--text-accent)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                Internship Calendar
              </Link>
              , score their resume free on the{' '}
              <Link href="/ats-checker" style={{ color: 'var(--text-accent)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                ATS Score Checker
              </Link>
              , and tailor applications inside the{' '}
              <Link href="/job-search" style={{ color: 'var(--text-accent)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                AI Job Search Suite
              </Link>
              . careerstart.in is an independent Indian career platform founded by{' '}
              <Link href="/about" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                Abhinay Kumar Yadav
              </Link>
              .
            </p>
          </section>

          {/* CS Tracks Table */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ marginBottom: '22px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Role Guide
              </p>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Top Computer Science Internship Tracks
              </h2>
            </div>

            <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '14px', background: 'var(--background-secondary)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '640px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '14px 18px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Track</th>
                    <th style={{ padding: '14px 18px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Core Skills Expected</th>
                    <th style={{ padding: '14px 18px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Typical Duration</th>
                    <th style={{ padding: '14px 18px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Where to Target</th>
                  </tr>
                </thead>
                <tbody>
                  {csTracks.map((row, idx) => (
                    <tr
                      key={row.track}
                      style={{
                        borderBottom: idx === csTracks.length - 1 ? 'none' : '1px solid var(--border-light)',
                      }}
                    >
                      <td style={{ padding: '15px 18px', fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>{row.track}</td>
                      <td style={{ padding: '15px 18px', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{row.skills}</td>
                      <td style={{ padding: '15px 18px', fontSize: '13.5px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{row.duration}</td>
                      <td style={{ padding: '15px 18px', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{row.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Curated Official Company Career Portals */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
              <div>
                <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Official Career Portals
                </p>
                <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                  Sample Tech Internship Portals (India)
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Reference directory linking directly to official company careers pages. Verify live openings and deadlines on each employer&apos;s site.
                </p>
              </div>
              <Link
                href="/internships/calendar?india=true"
                style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-accent)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                View full calendar <ArrowRight size={14} />
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
              {curatedTechPortals.map((item) => (
                <a
                  key={item.id}
                  href={item.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: 'none',
                    background: 'var(--background-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '14px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {item.company}
                    </span>
                    <ExternalLink size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: 'auto', paddingTop: '6px' }}>
                    Duration: {item.duration}
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* Preparation Toolkit */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ marginBottom: '22px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Before You Apply
              </p>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                4-Step CS Internship Prep Toolkit
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
              {[
                { icon: BarChart3, title: '1. Score Your Resume', desc: 'Test formatting and keywords on the free ATS Score Checker.', href: '/ats-checker', cta: 'Check ATS Score' },
                { icon: Sparkles, title: '2. Tailor With AI', desc: 'Match real projects to each JD inside the AI Job Search Suite.', href: '/job-search', cta: 'Open Suite' },
                { icon: Mic2, title: '3. Practice Interviews', desc: 'Run DSA, system & HR practice rounds with AI Mock Interviews.', href: '/mock-interview', cta: 'Start Practice' },
                { icon: Code2, title: '4. Read CS Guides', desc: 'Follow our 2026–2027 off-campus CS internship roadmap.', href: '/blog/computer-science-internships-india-2026', cta: 'Read Roadmap' },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <Link
                    key={step.href}
                    href={step.href}
                    style={{
                      textDecoration: 'none',
                      background: 'var(--background-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '14px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <Icon size={18} style={{ color: 'var(--text-accent)' }} strokeWidth={1.75} />
                    <h3 style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--text-primary)' }}>{step.title}</h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55, flex: 1 }}>{step.desc}</p>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-accent)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {step.cta} <ArrowRight size={12} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Related Guides */}
          <section style={{ marginBottom: '56px' }}>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', padding: '20px 24px', borderRadius: '14px', background: 'var(--background-secondary)', border: '1px solid var(--border)' }}>
              <Cpu size={16} style={{ color: 'var(--text-accent)' }} />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>Recommended guides:</span>
              {[
                { label: 'CS Internships India 2026–2027', href: '/blog/computer-science-internships-india-2026' },
                { label: 'Off-Campus Roadmap', href: '/blog/off-campus-internship-application-roadmap' },
                { label: 'ATS Score Guide for Freshers', href: '/blog/check-ats-score-freshers-india' },
                { label: 'Resume Tester Guide', href: '/blog/free-resume-tester-online' },
              ].map((g) => (
                <Link
                  key={g.href}
                  href={g.href}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    padding: '6px 13px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border)',
                    background: 'var(--surface)',
                  }}
                >
                  {g.label}
                </Link>
              ))}
            </div>
          </section>

          {/* FAQs */}
          <section>
            <div style={{ marginBottom: '22px' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                FAQ
              </p>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Frequently Asked Questions
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '14px' }}>
              {faqs.map((faq) => (
                <details
                  key={faq.q}
                  style={{
                    background: 'var(--background-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '14px',
                    padding: '20px 22px',
                    cursor: 'pointer',
                  }}
                >
                  <summary style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', listStyle: 'none', lineHeight: 1.4, display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <CheckCircle2 size={16} style={{ color: 'var(--text-accent)', marginTop: '3px', flexShrink: 0 }} />
                    <span>{faq.q}</span>
                  </summary>
                  <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.7, paddingLeft: '24px' }}>
                    {faq.a}
                  </p>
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
