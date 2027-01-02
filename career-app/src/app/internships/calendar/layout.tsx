import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    absolute: 'Job Calendar 2027: Internships & Fresher Jobs in India',
  },
  description:
    'Find internships and fresher jobs in India for upcoming batches. Filter by batch and city, and apply through the linked employer or source site.',
  keywords: [
    'job calendar 2027',
    'internships in India',
    'fresher jobs in India',
    'job and internship calendar',
    'new grad jobs India',
    'careerstart.in job calendar',
  ].join(', '),
  alternates: {
    canonical: `${siteUrl}/internships/calendar`,
  },
  openGraph: {
    title: 'Job Calendar 2027: Internships & Fresher Jobs in India',
    description:
      'Find internships and fresher jobs in India for upcoming batches. Filter by batch and city, and apply through the linked employer or source site.',
    url: `${siteUrl}/internships/calendar`,
    siteName: 'careerstart.in',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Job Calendar 2027: Internships & Fresher Jobs in India',
    description:
      'Find internships and fresher jobs in India for upcoming batches. Filter by batch and city, and apply through the linked employer or source site.',
  },
};

const calendarJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'Job Calendar 2027 for Internships and Fresher Jobs',
      alternateName: 'Internship Calendar',
      url: `${siteUrl}/internships/calendar`,
      description:
        'Find internships and fresher jobs in India for upcoming batches. Filter by batch and city, and apply through the linked employer or source site.',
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
