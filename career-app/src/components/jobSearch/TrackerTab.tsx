'use client';

import { useState } from 'react';
import { BarChart3, Download, Trash2, Clock } from 'lucide-react';
import { buildOfflineHtmlReport, buildTrackerCsv } from '@/lib/jobSearch/reportHtml';
import { ApplicationStatus, CandidateProfile, TrackedApplication } from '@/lib/jobSearch/types';
import styles from './shared.module.css';

interface TrackerTabProps {
  profile: CandidateProfile | null;
  trackedApps: TrackedApplication[];
  onUpdateApp: (id: string, patch: Partial<TrackedApplication>) => void;
  onDeleteApp: (id: string) => void;
}

const STATUSES: ApplicationStatus[] = [
  'Drafted',
  'Active',
  'Interview',
  'Offer',
  'Hired',
  'Rejected/Closed',
];

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  Drafted: '#6B7280',
  Active: '#4DA3FF',
  Interview: '#8B7CF7',
  Offer: '#10B981',
  Hired: '#84CC16',
  'Rejected/Closed': '#EF4444',
};

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TrackerTab({ profile, trackedApps, onUpdateApp, onDeleteApp }: TrackerTabProps) {
  const [filterStatus, setFilterStatus] = useState<'ALL' | ApplicationStatus>('ALL');

  const counts: Record<ApplicationStatus, number> = {
    Drafted: 0,
    Active: 0,
    Interview: 0,
    Offer: 0,
    Hired: 0,
    'Rejected/Closed': 0,
  };
  for (const a of trackedApps) counts[a.status] = (counts[a.status] || 0) + 1;

  const sent = trackedApps.filter((a) => a.status !== 'Drafted');
  const progressed = sent.filter((a) => ['Interview', 'Offer', 'Hired'].includes(a.status)).length;
  const progressRate = sent.length ? `${Math.round((progressed / sent.length) * 100)}%` : '—';
  const rejectionRate = sent.length
    ? `${Math.round((counts['Rejected/Closed'] / sent.length) * 100)}%`
    : '—';

  const now = Date.now();
  const quietFollowUps = trackedApps.filter((a) => {
    if (a.status !== 'Active') return false;
    const days = (now - new Date(a.date).getTime()) / (1000 * 60 * 60 * 24);
    return days >= 10;
  });

  const visibleApps =
    filterStatus === 'ALL' ? trackedApps : trackedApps.filter((a) => a.status === filterStatus);

  const total = trackedApps.length || 1;

  return (
    <div>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Sent</div><div className={styles.kpiValue}>{sent.length}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Active</div><div className={styles.kpiValue}>{counts.Active}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Interview</div><div className={styles.kpiValue}>{counts.Interview}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Offer</div><div className={styles.kpiValue}>{counts.Offer}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Hired</div><div className={styles.kpiValue}>{counts.Hired}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Closed</div><div className={styles.kpiValue}>{counts['Rejected/Closed']}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Drafted</div><div className={styles.kpiValue}>{counts.Drafted}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Past CV Screen</div><div className={styles.kpiValue}>{progressRate}</div></div>
        <div className={styles.kpiCard}><div className={styles.kpiLabel}>Rejection Rate</div><div className={styles.kpiValue}>{rejectionRate}</div></div>
      </div>

      {quietFollowUps.length > 0 && (
        <div className={`${styles.alert} ${styles.alertWarning}`}>
          <Clock size={14} style={{ display: 'inline', marginRight: 6 }} />
          <strong>Follow-up due ({quietFollowUps.length}):</strong>{' '}
          {quietFollowUps.map((a) => `${a.role} @ ${a.company}`).join(', ')} — open for 10+ days.
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>
              <BarChart3 size={18} /> Pipeline Dashboard &amp; Outcome Tracker (<code>/outcome</code> &amp; <code>/html-report</code>)
            </h2>
            <p className={styles.cardDesc}>
              Track every evaluated &amp; tailored application, export CSV, or download a self-contained offline HTML dashboard.
            </p>
          </div>
          <div className={styles.btnRow}>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={trackedApps.length === 0}
              onClick={() => downloadBlob('job_search_tracker.csv', buildTrackerCsv(trackedApps), 'text/csv;charset=utf-8')}
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() =>
                downloadBlob(
                  'application-dashboard.html',
                  buildOfflineHtmlReport(trackedApps, profile?.fullName || ''),
                  'text/html;charset=utf-8'
                )
              }
            >
              <Download size={14} /> Offline HTML Report
            </button>
          </div>
        </div>

        <div className={styles.stackBar}>
          {STATUSES.filter((s) => counts[s] > 0).map((s) => (
            <div
              key={s}
              style={{ width: `${(counts[s] / total) * 100}%`, background: STATUS_COLORS[s] }}
              title={`${s}: ${counts[s]}`}
            />
          ))}
        </div>

        <div className={styles.subTabBar}>
          <button
            type="button"
            className={`${styles.subTab} ${filterStatus === 'ALL' ? styles.subTabActive : ''}`}
            onClick={() => setFilterStatus('ALL')}
          >
            All ({trackedApps.length})
          </button>
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`${styles.subTab} ${filterStatus === s ? styles.subTabActive : ''}`}
              onClick={() => setFilterStatus(s)}
            >
              {s} ({counts[s]})
            </button>
          ))}
        </div>

        {visibleApps.length === 0 ? (
          <p className={styles.muted}>No applications in this view yet. Evaluate a job in the Apply tab and click &ldquo;Save to Tracker&rdquo;.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Company &amp; Role</th>
                  <th>Fit</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibleApps.map((app) => (
                  <tr key={app.id}>
                    <td>{app.date}</td>
                    <td>
                      <strong>{app.company}</strong>
                      <div className={styles.muted}>{app.role}{app.location ? ` · ${app.location}` : ''}</div>
                    </td>
                    <td>
                      <strong>{app.fitScore}/100</strong>
                      <div className={styles.muted}>{app.verdict}</div>
                    </td>
                    <td>
                      <select
                        className={styles.select}
                        style={{ minWidth: 138, padding: '6px 8px' }}
                        value={app.status}
                        onChange={(e) =>
                          onUpdateApp(app.id, {
                            status: e.target.value as ApplicationStatus,
                            lastUpdated: new Date().toISOString(),
                          })
                        }
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ minWidth: 220 }}>
                      <input
                        className={styles.input}
                        style={{ padding: '6px 8px' }}
                        value={app.notes}
                        onChange={(e) => onUpdateApp(app.id, { notes: e.target.value })}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        style={{ padding: '6px 9px' }}
                        onClick={() => onDeleteApp(app.id)}
                        title="Remove application"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

