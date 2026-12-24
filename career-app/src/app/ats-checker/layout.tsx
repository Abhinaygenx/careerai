import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';
import AtsSeoSection, { ATS_CHECKER_FAQS } from '@/components/seo/AtsSeoSection';
import Footer from '@/components/layout/Footer';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Free ATS Score Checker, Resume Tester & CV Screening Tool (2026)',
  description:
    'Check your ATS score free in 60 seconds with careerstart.in. Instant resume score checker, free ATS score giver & CV screening tool — check keyword match, fix formatting errors & boost callbacks.',
  keywords: [
    'ATS score checker',
    'free ATS score checker',
    'free ats score giver',
    'resume score checker',
    'resume tester',
    'score resume',
    'resume score',
    'check ATS score',
    'ATS score',
    'cv screening tool',
    'resume screening tool',
    'free resume checker online',
    'ATS scanner India',
  ].join(', '),
  alternates: {
    canonical: `${siteUrl}/ats-checker`,
  },
  openGraph: {
    title: 'Free ATS Score Checker, Resume Tester & CV Screening Tool | careerstart.in',
    description:
      'Test your resume against Workday, Greenhouse, Lever & Taleo in 60 seconds. Check your ATS score free with 5-layer analysis.',
    url: `${siteUrl}/ats-checker`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free ATS Score Checker & Resume Score Checker | careerstart.in',
    description:
      'Get your free ATS score in 60 seconds. 5-layer resume analysis, keyword gap check & format compatibility report.',
  },
};

const atsCheckerJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'careerstart.in Free ATS Score Checker & Resume Score Checker',
      alternateName: ['Free ATS Score Giver', 'Resume Tester', 'Free CV Screening Tool'],
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${siteUrl}/ats-checker`,
      description:
        'Free 5-layer ATS score checker, resume score checker, and CV screening tool analyzing structure, content depth, keyword matching, AI writing quality, and formatting compatibility.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      author: {
        '@type': 'Person',
        name: 'Abhinay Kumar Yadav',
        url: `${siteUrl}/about`,
      },
      publisher: {
        '@type': 'Organization',
        name: 'careerstart.in',
        url: siteUrl,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'ATS Score Checker', item: `${siteUrl}/ats-checker` },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: ATS_CHECKER_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    },
  ],
};

export default function ATSCheckerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(atsCheckerJsonLd) }}
      />
      {children}
      <AtsSeoSection />
      <Footer />
    </>
  );
}
