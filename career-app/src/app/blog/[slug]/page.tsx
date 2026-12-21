import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { blogPosts, getBlogPost, getRelatedPosts } from '../blogData';
import { getSiteUrl } from '@/lib/siteConfig';

interface Props {
  params: Promise<{ slug: string }>;
}

const siteUrl = getSiteUrl();

export async function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords.join(', '),
    authors: [{ name: post.author, url: `${siteUrl}/about` }],
    openGraph: {
      title: `${post.title} | careerstart.in`,
      description: post.description,
      url: `${siteUrl}/blog/${post.slug}`,
      siteName: 'careerstart.in',
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: [post.author],
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
    },
    alternates: { canonical: `${siteUrl}/blog/${post.slug}` },
  };
}

const categoryColors: Record<string, string> = {
  purple: '#8B7CF7',
  green: '#22C55E',
  blue: '#4DA3FF',
  orange: '#F97316',
};

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = getRelatedPosts(post.relatedSlugs);
  const modifiedDate = post.updatedAt || post.publishedAt;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        datePublished: post.publishedAt,
        dateModified: modifiedDate,
        author: {
          '@type': 'Person',
          name: post.author,
          jobTitle: 'Founder',
          url: `${siteUrl}/about`,
        },
        publisher: {
          '@type': 'Organization',
          name: 'careerstart.in',
          url: siteUrl,
        },
        mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
        url: `${siteUrl}/blog/${post.slug}`,
        keywords: post.keywords.join(', '),
        inLanguage: 'en-IN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: `${siteUrl}/blog/${post.slug}` },
        ],
      },
    ],
  };

  const faqSections = post.content.filter((s) => s.type === 'faq' && s.faqs);
  const allFaqs = faqSections.flatMap((s) => s.faqs!);
  const faqJsonLd =
    allFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: allFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.q,
            acceptedAnswer: { '@type': 'Answer', text: faq.a },
          })),
        }
      : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '100vh', paddingTop: '62px' }}>
        {/* Article Header */}
        <section
          style={{
            padding: '56px 0 40px',
            background: 'var(--background-secondary)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="container" style={{ maxWidth: '760px' }}>
            <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Link
                href="/blog"
                style={{
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <ArrowLeft size={14} /> Blog
              </Link>
              <span style={{ color: 'var(--border)' }}>/</span>
              <span
                style={{
                  display: 'inline-block',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  background: categoryColors[post.categoryColor] + '20',
                  color: categoryColors[post.categoryColor],
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              >
                {post.category}
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 40px)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
                color: 'var(--text-primary)',
                marginBottom: '18px',
              }}
            >
              {post.title}
            </h1>

            <p style={{ fontSize: '17px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '24px' }}>
              {post.description}
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                fontSize: '13px',
                color: 'var(--text-muted)',
                paddingTop: '18px',
                borderTop: '1px solid var(--border)',
                flexWrap: 'wrap',
              }}
            >
              <Link href="/about" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#0F0F0F',
                  }}
                >
                  AK
                </div>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{post.author}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{post.authorRole}</div>
                </div>
              </Link>
              <span>·</span>
              <span>Updated {modifiedDate}</span>
              <span>·</span>
              <span>{post.readTime} min read</span>
            </div>
          </div>
        </section>

        {/* Article Body */}
        <div className="container" style={{ maxWidth: '760px', padding: '44px 24px 64px' }}>
          <article>
            {post.content.map((section, i) => {
              switch (section.type) {
                case 'intro':
                  return (
                    <p
                      key={i}
                      style={{
                        fontSize: '17.5px',
                        lineHeight: 1.8,
                        color: 'var(--text-secondary)',
                        marginBottom: '32px',
                        borderLeft: '3px solid var(--accent)',
                        paddingLeft: '20px',
                      }}
                    >
                      {section.text}
                    </p>
                  );
                case 'h2':
                  return (
                    <h2
                      key={i}
                      style={{
                        fontSize: '24px',
                        fontWeight: 600,
                        letterSpacing: '-0.02em',
                        color: 'var(--text-primary)',
                        marginTop: '44px',
                        marginBottom: '14px',
                        lineHeight: 1.25,
                      }}
                    >
                      {section.text}
                    </h2>
                  );
                case 'h3':
                  return (
                    <h3
                      key={i}
                      style={{
                        fontSize: '19px',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        marginTop: '28px',
                        marginBottom: '10px',
                      }}
                    >
                      {section.text}
                    </h3>
                  );
                case 'p':
                  return (
                    <p
                      key={i}
                      style={{ fontSize: '15.5px', lineHeight: 1.8, color: 'var(--text-secondary)', marginBottom: '18px' }}
                    >
                      {section.text}
                    </p>
                  );
                case 'ul':
                  return (
                    <ul key={i} style={{ marginBottom: '22px', paddingLeft: '0', listStyle: 'none' }}>
                      {section.items?.map((item, j) => (
                        <li
                          key={j}
                          style={{
                            display: 'flex',
                            gap: '12px',
                            fontSize: '15px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.7,
                            marginBottom: '10px',
                          }}
                        >
                          <span style={{ color: 'var(--text-accent)', flexShrink: 0, marginTop: '2px', fontWeight: 700 }}>
                            •
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  );
                case 'ol':
                  return (
                    <ol key={i} style={{ marginBottom: '22px', paddingLeft: '0', listStyle: 'none' }}>
                      {section.items?.map((item, j) => (
                        <li
                          key={j}
                          style={{
                            display: 'flex',
                            gap: '14px',
                            fontSize: '15px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.7,
                            marginBottom: '14px',
                            alignItems: 'flex-start',
                          }}
                        >
                          <span
                            style={{
                              minWidth: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: 'var(--accent)',
                              color: '#0F0F0F',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {j + 1}
                          </span>
                          <span style={{ paddingTop: '2px' }}>{item}</span>
                        </li>
                      ))}
                    </ol>
                  );
                case 'callout':
                  return (
                    <div
                      key={i}
                      style={{
                        background: 'var(--background-secondary)',
                        border: '1px solid var(--border)',
                        borderLeft: '3px solid var(--accent)',
                        borderRadius: '10px',
                        padding: '18px 22px',
                        margin: '28px 0',
                        fontSize: '14.5px',
                        lineHeight: 1.7,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {section.text}
                    </div>
                  );
                case 'cta':
                  return (
                    <div
                      key={i}
                      style={{
                        margin: '36px 0',
                        textAlign: 'center',
                        padding: '32px 24px',
                        background: 'var(--background-secondary)',
                        borderRadius: '16px',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <Link
                        href={section.ctaHref || '/ats-checker'}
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
                        {section.text} <ArrowRight size={15} />
                      </Link>
                    </div>
                  );
                case 'faq':
                  return (
                    <div key={i} style={{ marginTop: '44px' }}>
                      <h2
                        style={{
                          fontSize: '22px',
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          color: 'var(--text-primary)',
                          marginBottom: '20px',
                        }}
                      >
                        Frequently Asked Questions
                      </h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {section.faqs?.map((faq, j) => (
                          <details
                            key={j}
                            style={{
                              background: 'var(--background-secondary)',
                              border: '1px solid var(--border)',
                              borderRadius: '12px',
                              padding: '18px 22px',
                            }}
                          >
                            <summary
                              style={{
                                fontSize: '15.5px',
                                fontWeight: 500,
                                color: 'var(--text-primary)',
                                cursor: 'pointer',
                                listStyle: 'none',
                              }}
                            >
                              {faq.q}
                            </summary>
                            <p
                              style={{
                                marginTop: '12px',
                                fontSize: '14.5px',
                                color: 'var(--text-secondary)',
                                lineHeight: 1.7,
                              }}
                            >
                              {faq.a}
                            </p>
                          </details>
                        ))}
                      </div>
                    </div>
                  );
                default:
                  return null;
              }
            })}
          </article>

          {/* Author / Founder E-E-A-T Card */}
          <div
            style={{
              marginTop: '52px',
              padding: '24px',
              borderRadius: '16px',
              background: 'var(--background-secondary)',
              border: '1px solid var(--border)',
              display: 'flex',
              gap: '16px',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'var(--accent)',
                color: '#0F0F0F',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '15px',
                flexShrink: 0,
              }}
            >
              AK
            </div>
            <div style={{ flex: 1, minWidth: '220px' }}>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                Written by {post.author}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                {post.authorRole}
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: '10px' }}>
                Abhinay Kumar Yadav founded careerstart.in to help students, freshers, and job seekers decode
                ATS screening, score their resumes accurately, and prepare smarter for interviews.
              </p>
              <Link
                href="/about"
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--text-accent)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                More about the founder <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* Related Posts */}
          {related.length > 0 && (
            <div style={{ marginTop: '56px', paddingTop: '36px', borderTop: '1px solid var(--border)' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '20px' }}>
                Related Articles
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                {related.map((rel) => (
                  <Link key={rel.slug} href={`/blog/${rel.slug}`} style={{ textDecoration: 'none' }}>
                    <div
                      style={{
                        background: 'var(--background-secondary)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        padding: '18px',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          background: categoryColors[rel.categoryColor] + '20',
                          color: categoryColors[rel.categoryColor],
                          fontSize: '11px',
                          fontWeight: 600,
                          marginBottom: '10px',
                          width: 'fit-content',
                        }}
                      >
                        {rel.category}
                      </span>
                      <p
                        style={{
                          fontSize: '14px',
                          fontWeight: 500,
                          color: 'var(--text-primary)',
                          lineHeight: 1.4,
                          marginBottom: '10px',
                          flex: 1,
                        }}
                      >
                        {rel.title}
                      </p>
                      <span
                        style={{
                          fontSize: '12px',
                          color: 'var(--text-accent)',
                          fontWeight: 500,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        Read article <ArrowRight size={12} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Bottom CTA */}
          <div
            style={{
              marginTop: '56px',
              textAlign: 'center',
              padding: '44px 28px',
              background: 'var(--background-secondary)',
              borderRadius: '20px',
              border: '1px solid var(--border)',
            }}
          >
            <h2
              style={{
                fontSize: '24px',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
                marginBottom: '10px',
              }}
            >
              Put This Into Practice
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '22px', fontSize: '15px' }}>
              Test and score your resume for free — takes 60 seconds.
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
              Check My ATS Score Free <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
