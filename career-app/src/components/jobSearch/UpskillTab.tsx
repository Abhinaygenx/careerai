'use client';

import { useState } from 'react';
import { TrendingUp, Sparkles, ExternalLink } from 'lucide-react';
import { CandidateProfile, RankedJobItem, TrackedApplication, UpskillReport } from '@/lib/jobSearch/types';
import styles from './shared.module.css';

interface UpskillTabProps {
  profile: CandidateProfile | null;
  trackedApps: TrackedApplication[];
  rankedJobs: RankedJobItem[];
  onGoSetup: () => void;
}

function priorityPill(priority: string) {
  if (priority === 'Critical') return styles.pillFail;
  if (priority === 'High') return styles.pillWarn;
  if (priority === 'Medium') return styles.pillPurple;
  return styles.pillNeutral;
}

export default function UpskillTab({ profile, trackedApps, rankedJobs, onGoSetup }: UpskillTabProps) {
  const [mode, setMode] = useState<'aggregate' | 'targeted'>(
    trackedApps.length > 0 || rankedJobs.length > 0 ? 'aggregate' : 'targeted'
  );
  const [postingText, setPostingText] = useState('');
  const [report, setReport] = useState<UpskillReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!profile) {
      setError('Complete Setup first so we can diff gaps against your real skills.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/job-search/upskill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, postingText, profile, trackedApps, rankedJobs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upskill analysis failed');
      setReport(data.report);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!profile && (
        <div className={`${styles.alert} ${styles.alertWarning}`}>
          Complete Setup first to generate your skill-gap heatmap.{' '}
          <button type="button" className={styles.btnSecondary} onClick={onGoSetup}>Open Setup</button>
        </div>
      )}

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>
          <TrendingUp size={18} /> Skill Gap Heatmap &amp; Learning Plan (<code>/upskill</code>)
        </h2>
        <p className={styles.cardDesc}>
          Compares your profile against tracked &amp; ranked jobs (weighted by <code>(100 - fitScore) / 100</code>, excluding vetoed roles) or a single dream posting to prioritize what to learn next.
        </p>

        <div className={styles.subTabBar} style={{ marginTop: 14 }}>
          <button
            type="button"
            className={`${styles.subTab} ${mode === 'aggregate' ? styles.subTabActive : ''}`}
            onClick={() => setMode('aggregate')}
          >
            Aggregate Mode ({trackedApps.length} tracked, {rankedJobs.length} ranked)
          </button>
          <button
            type="button"
            className={`${styles.subTab} ${mode === 'targeted' ? styles.subTabActive : ''}`}
            onClick={() => setMode('targeted')}
          >
            Targeted Mode (Single Job Posting)
          </button>
        </div>

        {mode === 'targeted' && (
          <div className={styles.field}>
            <label className={styles.label}>Target Job Description</label>
            <textarea
              className={styles.textarea}
              style={{ minHeight: 130 }}
              placeholder="Paste the job posting you want to prepare for..."
              value={postingText}
              onChange={(e) => setPostingText(e.target.value)}
            />
          </div>
        )}

        {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

        <button type="button" className={styles.btnPrimary} disabled={loading || !profile} onClick={handleAnalyze}>
          {loading ? <span className={styles.spinner} /> : <Sparkles size={15} />}
          {loading ? 'Building Skill Gap Heatmap...' : 'Generate Heatmap & Plan'}
        </button>
      </div>

      {report && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Skill Gap Heatmap ({report.gaps.length} gaps)</h3>
              <p className={styles.cardDesc}>
                Analyzed {report.analyzedCount} job(s)
                {report.skippedVetoedCount > 0 ? ` · ${report.skippedVetoedCount} vetoed role(s) excluded` : ''}
              </p>
            </div>
          </div>

          {report.summary && (
            <div className={`${styles.alert} ${styles.alertInfo}`}>
              <strong>Highest-ROI Focus:</strong> {report.summary}
            </div>
          )}

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Skill / Area</th>
                  <th>Type</th>
                  <th>Theme</th>
                  <th>Est. Time</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {report.gaps.map((g, i) => (
                  <tr key={i}>
                    <td><span className={`${styles.pill} ${priorityPill(g.priority)}`}>{g.priority}</span></td>
                    <td><strong>{g.skill}</strong></td>
                    <td><span className={styles.chip}>{g.type}</span></td>
                    <td>{g.theme}</td>
                    <td>{g.estimatedHours}</td>
                    <td className={styles.muted}>{g.gapSource}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 style={{ margin: '20px 0 10px' }}>Tailored Study Direction</h4>
          {report.gaps.map((g, i) => (
            <div
              key={i}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 14,
                marginBottom: 10,
                background: 'var(--background-secondary)',
              }}
            >
              <div className={styles.btnRow} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>{g.skill} <span className={styles.muted}>({g.theme} · {g.estimatedHours})</span></strong>
                <span className={`${styles.pill} ${priorityPill(g.priority)}`}>{g.priority}</span>
              </div>
              <p style={{ fontSize: 13.5, margin: '0 0 8px' }}>{g.studyDirection}</p>
              {g.recommendedResources?.length > 0 && (
                <ul className={styles.list}>
                  {g.recommendedResources.map((r, j) => (
                    <li key={j}>
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(r.searchQuery || r.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--text-accent)', fontWeight: 600 }}
                      >
                        {r.title} <ExternalLink size={11} style={{ display: 'inline' }} />
                      </a>{' '}
                      <span className={styles.muted}>[{r.type}] — {r.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

