import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CalendarClient from './CalendarClient';
import { getCalendarFeed } from '@/lib/internships';
import { Suspense } from 'react';

export const revalidate = 0; // Force fresh SSR feed

interface PageProps {
  searchParams: Promise<{ month?: string; india?: string }>;
}

export default async function JobCalendarPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = resolvedParams.month || defaultMonth;
  const isIndia = resolvedParams.india !== 'false';

  const feed = await getCalendarFeed(month, isIndia);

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
            initialInternships={feed.items}
            initialMonth={month}
            isIndia={isIndia}
            initialSyncedAt={feed.syncedAt}
            initialLiveCount={feed.liveCount}
            initialSources={feed.sources}
          />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
