import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { blogPosts } from './blogData';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Career Blog — ATS Score, Resume Tester & Interview Guides',
  description:
    'Actionable guides on free ATS score checking, resume testing, CV screening tools, formatting rules, and interview prep — written by Abhinay Kumar Yadav, founder of careerstart.in.',
  keywords:
    'resume tester guide, CV screening tool, ATS score checker tips, resume tips India, ATS resume format 2026, interview preparation, AI job search suite',
  openGraph: {
    title: 'Career Blog | careerstart.in',
    description:
      'Free guides on ATS scores, resume testing, CV screening tools, and interview preparation from careerstart.in.',
    url: `${siteUrl}/blog`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  alternates: { canonical: `${siteUrl}/blog` },
};

const categoryColors: Record<string, string> = {
  purple: '#8B7CF7',
  green: '#22C55E',
  blue: '#4DA3FF',
  orange: '#F97316',
};

export default function BlogPage() {
  const featured = blogPosts[0];
  const rest = blogPosts.slice(1);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Career Blog — careerstart.in',
        url: `${siteUrl}/blog`,
        description:
          'Career guides on ATS scoring, resume testing, CV screening tools, formatting, and AI job search workflows.',
        publisher: { '@type': 'Organization', name: 'careerstart.in', url: siteUrl },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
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
              Resources &amp; Guides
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
              Career Guides by <span style={{ color: 'var(--text-accent)' }}>careerstart.in</span>
            </h1>
            <p
              style={{
                fontSize: '16.5px',
                color: 'var(--text-secondary)',
                maxWidth: '580px',
                margin: '0 auto 28px',
                lineHeight: 1.65,
              }}
            >
              Practical guides on ATS optimization, resume testing, CV screening tools, and interview prep — authored by{' '}
              <Link href="/about" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                Abhinay Kumar Yadav
              </Link>
              .
            </p>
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
              Test Your Resume Free <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <div className="container" style={{ padding: '52px 24px 72px', maxWidth: '1120px' }}>
          {/* Featured Post */}
          <div style={{ marginBottom: '56px' }}>
            <p
              style={{
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: '16px',
              }}
            >
              Featured Article
            </p>
            <Link href={'/blog/' + featured.slug} style={{ textDecoration: 'none' }}>
              <article
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '32px',
                  background: 'var(--background-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: '20px',
                  padding: 'clamp(24px, 4vw, 40px)',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '9999px',
                      background: categoryColors[featured.categoryColor] + '20',
                      color: categoryColors[featured.categoryColor],
                      fontSize: '12px',
                      fontWeight: 600,
                      marginBottom: '16px',
                    }}
                  >
                    {featured.category}
                  </span>
                  <h2
                    style={{
                      fontSize: 'clamp(22px, 3vw, 28px)',
                      fontWeight: 600,
                      letterSpacing: '-0.02em',
                      lineHeight: 1.25,
                      color: 'var(--text-primary)',
                      marginBottom: '14px',
                    }}
                  >
                    {featured.title}
                  </h2>
                  <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '20px' }}>
                    {featured.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                    <span>{featured.author}</span>
                    <span>·</span>
                    <span>{featured.updatedAt || featured.publishedAt}</span>
                    <span>·</span>
                    <span>{featured.readTime} min read</span>
                  </div>
                </div>
                <div
                  style={{
                    background: 'linear-gradient(135deg, #111311 0%, #191d19 100%)',
                    border: '1px solid #2A2E2A',
                    borderRadius: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '190px',
                    padding: '28px',
                  }}
                >
                  <div style={{ textAlign: 'center', width: '100%', maxWidth: '240px' }}>
                    <div style={{ fontSize: '44px', fontWeight: 700, color: '#C4F82A', letterSpacing: '-0.03em', lineHeight: 1 }}>
                      85/100
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.72)', fontSize: '13.5px', marginTop: '8px' }}>
                      Target Resume &amp; ATS Score
                    </div>
                    <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '9999px', height: '6px', marginTop: '16px' }}>
                      <div style={{ width: '85%', background: '#C4F82A', borderRadius: '9999px', height: '6px' }} />
                    </div>
                  </div>
                </div>
              </article>
            </Link>
          </div>

          {/* All Other Posts */}
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: '20px',
              }}
            >
              All Articles ({blogPosts.length})
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '20px' }}>
              {rest.map((post) => (
                <Link key={post.slug} href={'/blog/' + post.slug} style={{ textDecoration: 'none' }}>
                  <article
                    style={{
                      background: 'var(--background-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      padding: '24px',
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
                        background: categoryColors[post.categoryColor] + '20',
                        color: categoryColors[post.categoryColor],
                        fontSize: '11px',
                        fontWeight: 600,
                        marginBottom: '14px',
                        width: 'fit-content',
                      }}
                    >
                      {post.category}
                    </span>
                    <h3
                      style={{
                        fontSize: '16.5px',
                        fontWeight: 600,
                        lineHeight: 1.35,
                        color: 'var(--text-primary)',
                        marginBottom: '10px',
                        flex: 1,
                      }}
                    >
                      {post.title}
                    </h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '18px' }}>
                      {post.description.slice(0, 125)}...
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        color: 'var(--text-muted)',
                        paddingTop: '14px',
                        borderTop: '1px solid var(--border-light)',
                      }}
                    >
                      <span>{post.readTime} min read</span>
                      <span style={{ color: 'var(--text-accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        Read <ArrowRight size={12} />
                      </span>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div
            style={{
              marginTop: '64px',
              textAlign: 'center',
              padding: '48px 28px',
              background: 'var(--background-secondary)',
              borderRadius: '20px',
              border: '1px solid var(--border)',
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
              Ready to Put These Guides to Work?
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '15px' }}>
              Score your resume free with our 5-layer ATS checker &amp; CV screening tool.
            </p>
            <Link
              href="/ats-checker"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--accent)',
                color: '#0F0F0F',
                padding: '13px 28px',
                borderRadius: '9999px',
                fontWeight: 600,
                fontSize: '14.5px',
                textDecoration: 'none',
              }}
            >
              Check Your ATS Score Free <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
