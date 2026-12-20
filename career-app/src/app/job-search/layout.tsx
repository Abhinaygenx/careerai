import { Metadata } from 'next';
import { getSiteUrl } from '@/lib/siteConfig';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'AI Job Search Suite — Evaluate, Tailor, Rank & Track | careerstart.in',
  description:
    'Run the full ai-job-search workflow directly in your browser: security-gated job evaluation, Drafter-Reviewer tailored CV & cover letter generation, ATS check, batch ranking, STAR interview prep, upskill heatmap, and offline application tracker.',
  keywords:
    'AI job search, tailored resume, cover letter drafter reviewer, job fit evaluation, ATS keyword check, echo trap detector, skill gap heatmap, STAR interview prep',
  alternates: {
    canonical: `${siteUrl}/job-search`,
  },
  openGraph: {
    title: 'AI Job Search Suite — Evaluate, Tailor, Rank & Track | careerstart.in',
    description:
      'Security-gated job evaluation, Drafter-Reviewer CV tailoring, batch ranking, interview prep, upskill heatmap, and pipeline tracker.',
    url: `${siteUrl}/job-search`,
    siteName: 'careerstart.in',
    type: 'website',
  },
};

export default function JobSearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

