'use client';

import Link from 'next/link';
import { blogPosts } from '@/app/blog/blogData';

const categoryColors: Record<string, string> = {
  purple: '#8B7CF7',
  green: '#22C55E',
  blue: '#4DA3FF',
  orange: '#F97316',
};

export default function BlogSection() {
  const featured = blogPosts.slice(0, 3);

  return (
    <section style={{ padding: '76px 0', background: 'var(--background)', borderTop: '1px solid var(--border)' }}>
      <div className="container">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginBottom: '36px',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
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
                marginBottom: '10px',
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
              Resources &amp; Blog
            </span>
            <h2
              style={{
                fontSize: 'clamp(24px, 3.5vw, 34px)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                lineHeight: 1.18,
                color: 'var(--text-primary)',
                marginBottom: '10px',
              }}
            >
              Career Guides &amp; Resume Optimization
            </h2>
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)', maxWidth: '500px', lineHeight: 1.6 }}>
              Free guides on ATS scoring, resume testing, CV screening tools, and interview prep — written by{' '}
              <Link href="/about" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                Abhinay Kumar Yadav
              </Link>
              .
            </p>
          </div>
          <Link
            href="/blog"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              padding: '9px 20px',
              borderRadius: '9999px',
              fontWeight: 500,
              fontSize: '13px',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            View All {blogPosts.length} Articles
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '20px' }}>
          {featured.map((post) => (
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
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: categoryColors[post.categoryColor],
                  }}
                />
                <div style={{ marginTop: '6px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      background: categoryColors[post.categoryColor] + '18',
                      color: categoryColors[post.categoryColor],
                      fontSize: '11px',
                      fontWeight: 600,
                      marginBottom: '12px',
                    }}
                  >
                    {post.category}
                  </span>
                  <h3
                    style={{
                      fontSize: '16.5px',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      lineHeight: 1.35,
                      marginBottom: '10px',
                    }}
                  >
                    {post.title}
                  </h3>
                  <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '18px' }}>
                    {post.description.length > 118 ? post.description.slice(0, 118) + '...' : post.description}
                  </p>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 'auto',
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border-light)',
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>{post.readTime} min read</span>
                  <span style={{ color: 'var(--text-accent)', fontWeight: 600, fontSize: '12.5px' }}>Read guide</span>
                </div>
              </article>
            </Link>
          ))}
        </div>

        <div
          style={{
            marginTop: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            padding: '18px 20px',
            background: 'var(--background-secondary)',
            borderRadius: '14px',
            border: '1px solid var(--border)',
          }}
        >
          <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Quick links:</span>
          {[
            { label: 'Free ATS Checker', href: '/ats-checker' },
            { label: 'AI Job Search Suite', href: '/job-search' },
            { label: 'ATS Format 2026', href: '/blog/ats-friendly-resume-format-2026' },
            { label: 'All Resources', href: '/resources' },
            { label: 'About & Founder', href: '/about' },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                fontSize: '12.5px',
                fontWeight: 500,
                color: 'var(--text-primary)',
                textDecoration: 'none',
                padding: '6px 13px',
                borderRadius: '9999px',
                border: '1px solid var(--border)',
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
