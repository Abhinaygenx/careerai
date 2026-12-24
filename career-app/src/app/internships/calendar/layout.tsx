import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Internship Calendar 2026–2027 — Computer Science & Tech Deadlines',
  description:
    'Track Computer Science, software engineering, AI/ML, and off-campus internship deadlines in India and globally on careerstart.in. Direct company career links, durations & calendar sync.',
  keywords: [
    'internship opportunities for computer science students',
    'computer science internships India',
    'internship calendar 2026',
    'internship calendar 2027',
    'tech internships India',
    'software engineering internship deadlines',
    'off-campus internships India',
    'careerstart.in internships',
  ].join(', '),
  alternates: {
    canonical: `${siteUrl}/internships/calendar`,
  },
  openGraph: {
    title: 'Internship Calendar 2026–2027 — CS & Tech Deadlines | careerstart.in',
    description:
      'Track Computer Science, SWE, AI/ML & off-campus internship deadlines in India and globally with direct career portal links.',
    url: `${siteUrl}/internships/calendar`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Internship Calendar 2026–2027 | careerstart.in',
    description:
      'Track upcoming CS & tech internship deadlines in India and globally on careerstart.in.',
  },
};

const calendarJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'careerstart.in Internship Calendar 2026–2027',
      url: `${siteUrl}/internships/calendar`,
      description:
        'Monthly calendar tracking computer science, software engineering, data science, finance, design, and marketing internship deadlines with official application links.',
      isPartOf: { '@id': `${siteUrl}/#website` },
      publisher: { '@id': `${siteUrl}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Internships', item: `${siteUrl}/internships` },
        { '@type': 'ListItem', position: 3, name: 'Calendar', item: `${siteUrl}/internships/calendar` },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Where can computer science students track internship deadlines in India?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Computer science students can browse upcoming software engineering, AI/ML, frontend, backend, and data science internship deadlines on the careerstart.in Internship Calendar and CS Internships hub with direct official company career links.',
          },
        },
        {
          '@type': 'Question',
          name: 'How should CS students prepare before applying to tech internships?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Test your resume on careerstart.in/ats-checker to aim for an 80+ ATS score, tailor role bullets in the AI Job Search Suite, and rehearse technical and behavioral rounds in AI Mock Interviews.',
          },
        },
      ],
    },
  ],
};

export default function InternshipCalendarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(calendarJsonLd) }}
      />
      {children}
    </>
  );
}
