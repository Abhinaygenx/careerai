import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Job Calendar 2026–2027 — Live Jobs, Internships & New Grad Roles',
  description:
    'Track live jobs, internships, and new-grad roles in India and globally on the careerstart.in Job Calendar. Filter by Remote/Tech/Finance/Design, save openings, download .ics reminders & tailor your resume in one click.',
  keywords: [
    'job calendar',
    'job and internship calendar',
    'live jobs and internships India',
    'internship opportunities for computer science students',
    'new grad jobs India',
    'remote tech jobs calendar',
    'internship calendar 2026',
    'careerstart.in job calendar',
  ].join(', '),
  alternates: {
    canonical: `${siteUrl}/internships/calendar`,
  },
  openGraph: {
    title: 'Job Calendar 2026–2027 — Jobs, Internships & New Grad | careerstart.in',
    description:
      'Interactive calendar & list tracker for live jobs, internships, and new-grad roles in India and globally with .ics reminders and AI CV tailoring.',
    url: `${siteUrl}/internships/calendar`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Job Calendar 2026–2027 | careerstart.in',
    description:
      'Track live jobs, internships & new-grad openings with filters, bookmarks, .ics downloads & AI CV tailoring.',
  },
};

const calendarJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'careerstart.in Job Calendar 2026–2027',
      alternateName: 'Internship Calendar',
      url: `${siteUrl}/internships/calendar`,
      description:
        'Interactive calendar and list view tracking live jobs, internships, and new-grad opportunities across tech, finance, design, and marketing in India and globally.',
      isPartOf: { '@id': `${siteUrl}/#website` },
      publisher: { '@id': `${siteUrl}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Internships & Jobs', item: `${siteUrl}/internships` },
        { '@type': 'ListItem', position: 3, name: 'Job Calendar', item: `${siteUrl}/internships/calendar` },
      ],
    },
  ],
};

export default function JobCalendarLayout({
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
