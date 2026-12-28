import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CalendarClient from './CalendarClient';
import { getCalendarFeed } from '@/lib/internships';
import { isAlertsProductionReady } from '@/lib/alertsConfig.mjs';
import { prioritizeRolesForSsr } from '@/lib/jobNormalizer.mjs';
import { Suspense } from 'react';

export const revalidate = 300; // Re-read fresh snapshot at most every 5 min

interface PageProps {
  searchParams: Promise<{ month?: string; india?: string }>;
}

const DIRECT_ATS = new Set(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters']);

export default async function JobCalendarPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = resolvedParams.month || defaultMonth;
  const isIndia = resolvedParams.india !== 'false';

  const feed = await getCalendarFeed(month, isIndia);
  const directAtsTotal = feed.items.filter((i) => i.source && DIRECT_ATS.has(i.source)).length;
  // Prioritize Internships, New Grad, and Fresher roles (plus non-senior "Not specified") in SSR
  // so active roles like "Product Management Intern" are always included on initial load.
  const ssrItems = prioritizeRolesForSsr(feed.items, 350);
  const initialAlertsAvailable = isAlertsProductionReady(process.env).ready;

  return (
    <>
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '100vh' }}>
        <Suspense
          fallback={
            <div className="container py-12 text-center text-[var(--text-muted)]">
              Loading Job Calendar...
            </div>
          }
        >
          <CalendarClient
            initialInternships={ssrItems}
            initialMonth={month}
            isIndia={isIndia}
            initialSyncedAt={feed.syncedAt}
            initialLiveCount={feed.liveCount}
            initialSources={feed.sources}
            initialCompanyCount={feed.companyCount}
            initialTotalCount={feed.totalCount ?? feed.items.length}
            initialDirectAtsCount={directAtsTotal}
            initialAlertsAvailable={initialAlertsAvailable}
          />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
