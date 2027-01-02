import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CalendarClient from './CalendarClient';
import { getCalendarFeed } from '@/lib/internships';
import { isAlertsProductionReady } from '@/lib/alertsConfig.mjs';
import {
  classifyApplyLink,
  pickTopIndiaEntryRolesForSsr,
  prioritizeRolesForSsr,
  trimRoleForSsr,
} from '@/lib/jobNormalizer.mjs';
import { Suspense } from 'react';
import styles from './SsrRoleLinks.module.css';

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
  // Server-render only the first 30 trimmed roles (India internship & fresher roles,
  // India-only first) to keep the initial HTML/RSC payload lean while CalendarClient
  // hydrates the full snapshot, filters, and counts on mount.
  const ssrItems = isIndia
    ? pickTopIndiaEntryRolesForSsr(feed.items, 30)
    : prioritizeRolesForSsr(feed.items, 30).map(trimRoleForSsr);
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

        {ssrItems.length > 0 && (
          <section className={styles.section} aria-labelledby="ssr-role-directory-heading">
            <div className={styles.header}>
              <h2 id="ssr-role-directory-heading" className={styles.heading}>
                {isIndia
                  ? `Top ${ssrItems.length} Open India Internships & Fresher Roles`
                  : `Top ${ssrItems.length} Open Internships & Fresher Roles`}
              </h2>
              <p className={styles.subtitle}>
                {isIndia
                  ? 'India-only roles are listed first. Use the filters above to narrow by batch, city, work mode, or category.'
                  : 'Use the filters above to narrow by batch, city, work mode, or category.'}
              </p>
            </div>
            <ol className={styles.list}>
              {ssrItems.map((role) => {
                const linkLabel =
                  role.linkKind || classifyApplyLink(role.applyUrl, role.source, role.company);
                const batchLabel =
                  Array.isArray(role.batches) && role.batches.length > 0
                    ? role.batches.length === 1
                      ? `Batch ${role.batches[0]}`
                      : `Batch ${role.batches[0]}–${role.batches[role.batches.length - 1]}`
                    : null;

                return (
                  <li key={role.id} className={styles.card}>
                    <a
                      href={role.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.roleLink}
                    >
                      {role.title}
                    </a>
                    <div className={styles.meta}>
                      {role.company} · {role.location || 'Not specified'}
                    </div>
                    <div className={styles.tags}>
                      {role.opportunityType && (
                        <span className={styles.tag}>{role.opportunityType}</span>
                      )}
                      {batchLabel && <span className={styles.tag}>{batchLabel}</span>}
                      {role.workMode && role.workMode !== 'Not specified' && (
                        <span className={styles.tag}>{role.workMode}</span>
                      )}
                      {role.stipend && role.stipend !== 'Not disclosed' && (
                        <span className={styles.tag}>{role.stipend}</span>
                      )}
                      <span className={styles.tag}>{linkLabel}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
