import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Target, Zap } from 'lucide-react';

export const ATS_CHECKER_FAQS = [
  {
    q: 'How do I check my ATS score for free?',
    a: "Upload your PDF or DOCX resume to careerstart.in's free ATS Score Checker above. In under 60 seconds you receive a detailed 5-layer score out of 100 covering Structure, Content Depth, Keywords, AI Writing Quality, and ATS Format Safety — with zero paywall to view your score.",
  },
  {
    q: 'Is careerstart.in really a free ATS score giver?',
    a: 'Yes. You can test and score your resume free, view missing keywords, inspect formatting warnings, and see exact priority fixes without entering a credit card.',
  },
  {
    q: 'What is the difference between an ATS score checker and a resume score checker?',
    a: 'An ATS score checker tests how Applicant Tracking Systems like Workday, Greenhouse, Lever, Taleo, and iCIMS parse your file and match job descriptions. A resume score checker also evaluates writing clarity, action verbs, and quantified impact. careerstart.in combines both in one 5-layer report.',
  },
  {
    q: 'What is a good ATS resume score?',
    a: 'Aim for 75–84 for strong competitiveness at startups and mid-size companies, and 85+ for high-volume MNC or product-company roles. Resumes scoring below 60 often lose callbacks due to missing keywords, vague bullets, or parsing errors.',
  },
  {
    q: 'Does it work for freshers, students, and experienced professionals?',
    a: 'Yes. It evaluates resumes across 14 industries including software engineering, data science, product management, finance, marketing, HR, and fresher/campus-placement profiles.',
  },
  {
    q: 'Should I upload a PDF or DOCX resume to check my ATS score?',
    a: 'Either a clean, text-selectable PDF or a DOCX file works reliably. Avoid scanned image PDFs, heavy multi-column layouts, nested tables, and skill rating bars that break text extraction.',
  },
];

const layers = [
  {
    code: 'L1',
    pts: '30 pts',
    title: 'Structural Integrity',
    desc: 'Checks contact details, standard headings, reverse-chronological date parsing, education, and summary completeness.',
  },
  {
    code: 'L2',
    pts: '25 pts',
    title: 'Content Depth & Impact',
    desc: 'Measures strong action verbs, active voice, bullet length, and quantified outcomes (%, revenue, latency, users).',
  },
  {
    code: 'L3',
    pts: '20 pts',
    title: 'Keyword Taxonomy & JD Match',
    desc: 'Uses industry skill taxonomies and TF-IDF cosine similarity against your pasted job description to catch missing terms.',
  },
  {
    code: 'L4',
    pts: '15 pts',
    title: 'AI Semantic Writing Quality',
    desc: 'Evaluates clarity, specificity, readability, and phrasing strength without inventing fake experience.',
  },
  {
    code: 'L5',
    pts: '10 pts',
    title: 'ATS Format Compatibility',
    desc: 'Flags tables, multi-column sidebars, bad encodings, headers/footers, and layout traps that drop parsing accuracy.',
  },
];

const benchmarks = [
  { range: '90 – 100', label: 'Exceptional', meaning: 'Strong keyword match, quantified bullets, and clean parsing across major ATS platforms.' },
  { range: '75 – 89', label: 'Strong / Interview-Ready', meaning: 'Competitive for most tech, analytics, business, and campus roles in India and globally.' },
  { range: '60 – 74', label: 'Average / Needs Polish', meaning: 'Likely missing role-specific keywords, summary clarity, or measurable bullet results.' },
  { range: 'Below 60', label: 'High Filter Risk', meaning: 'Frequent parsing blockers or low alignment — prioritize the top 3 fixes before applying.' },
];

export default function AtsSeoSection() {
  return (
    <section
      aria-label="About the Free ATS Score Checker"
      style={{
        background: '#0a0b0a',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        color: '#e5e7eb',
        padding: '64px 20px 80px',
        fontFamily: 'var(--font-body)',
      }}
    >
      <div style={{ maxWidth: '1020px', margin: '0 auto' }}>
        {/* Intro */}
        <div style={{ maxWidth: '760px', marginBottom: '48px' }}>
          <p
            style={{
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#c4f82a',
              marginBottom: '10px',
            }}
          >
            Free ATS Score Checker &amp; Resume Tester
          </p>
          <h2
            style={{
              fontSize: 'clamp(24px, 3.2vw, 34px)',
              fontWeight: 600,
              letterSpacing: '-0.025em',
              lineHeight: 1.2,
              color: '#f9fafb',
              marginBottom: '14px',
            }}
          >
            Score Your Resume Free Across 5 Real Screening Layers
          </h2>
          <p style={{ fontSize: '15px', lineHeight: 1.75, color: '#9ca3af' }}>
            Most free resume checkers only count keywords or lock useful feedback behind a paywall.
            careerstart.in gives you a transparent 5-layer resume score out of 100 — simulating how
            modern Applicant Tracking Systems like <strong style={{ color: '#e5e7eb' }}>Workday</strong>,{' '}
            <strong style={{ color: '#e5e7eb' }}>Greenhouse</strong>,{' '}
            <strong style={{ color: '#e5e7eb' }}>Lever</strong>,{' '}
            <strong style={{ color: '#e5e7eb' }}>Taleo</strong>, and{' '}
            <strong style={{ color: '#e5e7eb' }}>iCIMS</strong> read, parse, and rank your CV.
          </p>
        </div>

        {/* 5 Layers Grid */}
        <div style={{ marginBottom: '56px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f9fafb', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} style={{ color: '#c4f82a' }} /> How Your Resume Score Is Calculated (100 Points)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            {layers.map((l) => (
              <div
                key={l.code}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: '14px',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#c4f82a' }}>{l.code}</span>
                  <span style={{ fontSize: '11.5px', color: '#9ca3af', padding: '2px 8px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {l.pts}
                  </span>
                </div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#f3f4f6', marginBottom: '6px' }}>{l.title}</div>
                <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: '#9ca3af', margin: 0 }}>{l.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3-Step Workflow */}
        <div style={{ marginBottom: '56px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f9fafb', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={18} style={{ color: '#c4f82a' }} /> How to Get Your Free ATS Score in 3 Steps
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            {[
              { step: '01', title: 'Upload Your Resume', text: 'Drop a PDF or DOCX resume (up to 15 MB) into the free scanner above.' },
              { step: '02', title: 'Add Target Job Description', text: 'Optionally paste a job description to unlock exact TF-IDF keyword gap scoring.' },
              { step: '03', title: 'Fix & Re-Score', text: 'Use the Priority Fixes list and built-in Live Editor to push your score above 80.' },
            ].map((item) => (
              <div
                key={item.step}
                style={{
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '14px',
                  padding: '20px',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#c4f82a', marginBottom: '8px' }}>STEP {item.step}</div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#f3f4f6', marginBottom: '6px' }}>{item.title}</div>
                <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: '#9ca3af', margin: 0 }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Score Benchmark Table */}
        <div style={{ marginBottom: '56px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f9fafb', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={18} style={{ color: '#c4f82a' }} /> What Is a Good ATS Score in 2026?
          </h3>
          <div style={{ overflowX: 'auto', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', background: 'rgba(255,255,255,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '520px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th style={{ padding: '13px 16px', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Score Range</th>
                  <th style={{ padding: '13px 16px', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rating</th>
                  <th style={{ padding: '13px 16px', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>What It Means</th>
                </tr>
              </thead>
              <tbody>
                {benchmarks.map((b, idx) => (
                  <tr key={b.range} style={{ borderBottom: idx === benchmarks.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 600, color: '#c4f82a', whiteSpace: 'nowrap' }}>{b.range}</td>
                    <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 500, color: '#f3f4f6', whiteSpace: 'nowrap' }}>{b.label}</td>
                    <td style={{ padding: '13px 16px', fontSize: '13.5px', color: '#9ca3af', lineHeight: 1.55 }}>{b.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visible FAQs matching JSON-LD FAQPage */}
        <div style={{ marginBottom: '52px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f9fafb', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} style={{ color: '#c4f82a' }} /> Frequently Asked Questions
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '12px' }}>
            {ATS_CHECKER_FAQS.map((faq) => (
              <details
                key={faq.q}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: '12px',
                  padding: '16px 18px',
                }}
              >
                <summary
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 500,
                    color: '#f3f4f6',
                    cursor: 'pointer',
                    listStyle: 'none',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    lineHeight: 1.4,
                  }}
                >
                  <CheckCircle2 size={15} style={{ color: '#c4f82a', marginTop: '3px', flexShrink: 0 }} />
                  <span>{faq.q}</span>
                </summary>
                <p style={{ margin: '10px 0 0', paddingLeft: '23px', fontSize: '13.5px', lineHeight: 1.65, color: '#9ca3af' }}>
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        {/* Internal Links Hub */}
        <div
          style={{
            padding: '22px 24px',
            borderRadius: '14px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.09)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#f3f4f6', marginRight: '4px' }}>
            More free tools &amp; guides:
          </span>
          {[
            { label: 'Resume Score Checker', href: '/resume-score-checker' },
            { label: 'Free ATS Score Online', href: '/free-ats-score' },
            { label: 'AI Job Search Suite', href: '/job-search' },
            { label: 'Job Calendar', href: '/internships/calendar' },
            { label: 'CS Internships Hub', href: '/internships' },
            { label: 'ATS Format 2026', href: '/blog/ats-friendly-resume-format-2026' },
            { label: 'CV Screening Guide', href: '/blog/cv-screening-tool-guide' },
            { label: 'About & Founder', href: '/about' },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12.5px',
                color: '#d1d5db',
                textDecoration: 'none',
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(255,255,255,0.025)',
              }}
            >
              {link.label} <ArrowRight size={11} />
            </Link>
          ))}
        </div>

        <p style={{ marginTop: '18px', fontSize: '12px', color: '#6b7280' }}>
          Built by{' '}
          <Link href="/about" style={{ color: '#9ca3af', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            Abhinay Kumar Yadav
          </Link>
          , founder of careerstart.in — independent Indian AI career platform.
        </p>
      </div>
    </section>
  );
}
