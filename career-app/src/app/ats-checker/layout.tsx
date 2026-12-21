import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Free ATS Score Checker, Resume Tester & CV Screening Tool (2026)',
  description:
    'Score your resume free in 60 seconds with careerstart.in. Instant ATS score checker, resume tester & CV screening tool — check keyword match, fix formatting errors & boost interview callbacks.',
  keywords: [
    'ATS score checker',
    'free ATS score checker',
    'resume tester',
    'score resume',
    'resume score',
    'check ATS score',
    'ATS score',
    'cv screening tool',
    'resume screening tool',
    'free resume checker online',
    'applicant tracking system check',
    'ATS scanner India',
  ].join(', '),
  alternates: {
    canonical: `${siteUrl}/ats-checker`,
  },
  openGraph: {
    title: 'Free ATS Score Checker, Resume Tester & CV Screening Tool | careerstart.in',
    description:
      'Test your resume against applicant tracking systems in 60 seconds. Check your ATS score, match job descriptions & fix missing keywords free.',
    url: `${siteUrl}/ats-checker`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free ATS Score Checker & Resume Tester | careerstart.in',
    description:
      'Score your resume in 60 seconds. Free CV screening tool with 5-layer ATS analysis and keyword gap check.',
  },
};

const atsCheckerJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'careerstart.in ATS Score Checker & Resume Tester',
      alternateName: ['Free CV Screening Tool', 'Resume Screening Tool', 'ATS Resume Score Checker'],
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${siteUrl}/ats-checker`,
      description:
        'Free 5-layer ATS score checker, resume tester, and CV screening tool analyzing structure, content depth, keyword matching, AI writing quality, and formatting compatibility.',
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
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How do I check my ATS score for free?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: "Upload your PDF or DOCX resume to careerstart.in's free ATS Score Checker and resume tester. In seconds, you receive a 5-layer score out of 100 covering Structure, Content, Keywords, Writing, and Format.",
          },
        },
        {
          '@type': 'Question',
          name: 'What is the difference between a resume tester and a CV screening tool?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Both evaluate how Applicant Tracking Systems parse and rank your resume. A resume tester focuses on formatting and readability errors, while a CV screening tool compares your skills and keywords directly against job descriptions.',
          },
        },
        {
          '@type': 'Question',
          name: 'What is a good ATS resume score?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Aim for an ATS score of 75 to 85+ for most roles in India and 85+ for highly competitive MNC or product-company roles. Scores below 60 often get filtered out before reaching recruiters.',
          },
        },
      ],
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
    </>
  );
}
