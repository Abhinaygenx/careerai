'use client';

import { useState } from 'react';
import { ListOrdered, Plus, Trash2, ArrowRight, Sparkles } from 'lucide-react';
import { CandidateProfile, RankedJobItem } from '@/lib/jobSearch/types';
import styles from './shared.module.css';

interface RankTabProps {
  profile: CandidateProfile | null;
  rankedJobs: RankedJobItem[];
  onSaveRanked: (items: RankedJobItem[]) => void;
  onOpenInApply: (text: string, url?: string) => void;
  onGoSetup: () => void;
}

interface DraftJob {
  id: string;
  title: string;
  company: string;
  url: string;
  text: string;
}

export default function RankTab({
  profile,
  rankedJobs,
  onSaveRanked,
  onOpenInApply,
  onGoSetup,
}: RankTabProps) {
  const [drafts, setDrafts] = useState<DraftJob[]>([
    { id: 'draft-1', title: '', company: '', url: '', text: '' },
    { id: 'draft-2', title: '', company: '', url: '', text: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addSlot = () => {
    if (drafts.length >= 10) return;
    setDrafts((prev) => [...prev, { id: `draft-${Date.now()}`, title: '', company: '', url: '', text: '' }]);
  };

  const removeSlot = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const updateSlot = (id: string, field: keyof DraftJob, value: string) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
  };

  const handleRank = async () => {
    if (!profile) {
      setError('Complete Setup first so we can rank against your profile.');
      return;
    }
    const valid = drafts.filter((d) => d.text.trim().length >= 30);
    if (valid.length === 0) {
      setError('Paste full or partial job descriptions (at least 30 characters each) into 1 or more slots.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/job-search/rank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, jobs: valid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ranking failed');
      onSaveRanked(data.ranked || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ranking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!profile && (
        <div className={`${styles.alert} ${styles.alertWarning}`}>
          Complete Setup first to rank jobs.{' '}
          <button type="button" className={styles.btnSecondary} onClick={onGoSetup}>Open Setup</button>
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>
              <ListOrdered size={18} /> Batch Job Ranker (<code>/rank</code>)
            </h2>
            <p className={styles.cardDesc}>
              Paste up to 10 job descriptions to batch-score them with Eligibility, Language &amp; Location vetoes and get a prioritized shortlist. Gaps are saved for <code>/upskill</code>.
            </p>
          </div>
          <button type="button" className={styles.btnSecondary} onClick={addSlot} disabled={drafts.length >= 10}>
            <Plus size={14} /> Add Job Slot ({drafts.length}/10)
          </button>
        </div>

        {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

        {drafts.map((slot, idx) => (
          <div
            key={slot.id}
            style={{
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 14,
              marginBottom: 12,
              background: 'var(--background-secondary)',
            }}
          >
            <div className={styles.cardHeader} style={{ marginBottom: 10 }}>
              <strong>Job #{idx + 1}</strong>
              {drafts.length > 1 && (
                <button type="button" className={styles.btnDanger} onClick={() => removeSlot(slot.id)} style={{ padding: '4px 10px' }}>
                  <Trash2 size={13} />
                </button>
              )}
            </div>
            <div className={styles.grid3}>
              <input
                className={styles.input}
                placeholder="Role title (optional)"
                value={slot.title}
                onChange={(e) => updateSlot(slot.id, 'title', e.target.value)}
              />
              <input
                className={styles.input}
                placeholder="Company (optional)"
                value={slot.company}
                onChange={(e) => updateSlot(slot.id, 'company', e.target.value)}
              />
              <input
                className={styles.input}
                placeholder="Posting URL (optional)"
                value={slot.url}
                onChange={(e) => updateSlot(slot.id, 'url', e.target.value)}
              />
            </div>
            <textarea
              className={styles.textarea}
              style={{ marginTop: 10, minHeight: 88 }}
              placeholder="Paste the job description here..."
              value={slot.text}
              onChange={(e) => updateSlot(slot.id, 'text', e.target.value)}
            />
          </div>
        ))}

        <button type="button" className={styles.btnPrimary} disabled={loading || !profile} onClick={handleRank}>
          {loading ? <span className={styles.spinner} /> : <Sparkles size={15} />}
          {loading ? 'Batch Scoring Shortlist...' : 'Rank All Jobs'}
        </button>
      </div>

      {rankedJobs.length > 0 && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Ranked Shortlist ({rankedJobs.length})</h3>
            <span className={styles.muted}>Sorted by non-vetoed fit score descending</span>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Role / Company</th>
                  <th>Score</th>
                  <th>Gates</th>
                  <th>Strengths &amp; Gaps</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rankedJobs.map((job, idx) => (
                  <tr key={job.id}>
                    <td><strong>{idx + 1}</strong></td>
                    <td>
                      <strong>{job.role || 'Role'}</strong>
                      <div className={styles.muted}>{job.company}{job.location ? ` · ${job.location}` : ''}</div>
                      {job.urgencyFlag && (
                        <span className={`${styles.pill} ${styles.pillWarn}`} style={{ marginTop: 4 }}>{job.urgencyFlag}</span>
                      )}
                    </td>
                    <td>
                      <strong>{job.overallScore}/100</strong>
                      <div>
                        <span
                          className={`${styles.pill} ${
                            job.vetoed
                              ? styles.pillFail
                              : job.overallScore >= 75
                                ? styles.pillPass
                                : job.overallScore >= 60
                                  ? styles.pillPurple
                                  : styles.pillWarn
                          }`}
                        >
                          {job.verdict}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span className={styles.muted}>Elig: <strong>{job.eligibilityStatus}</strong></span>
                        <span className={styles.muted}>Lang: <strong>{job.languageStatus}</strong></span>
                        <span className={styles.muted}>Loc: <strong>{job.locationStatus}</strong></span>
                      </div>
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      {job.vetoed && job.vetoReason && (
                        <div className={`${styles.alert} ${styles.alertError}`} style={{ padding: '6px 8px', marginBottom: 6 }}>
                          Veto: {job.vetoReason}
                        </div>
                      )}
                      {job.strengths?.length > 0 && (
                        <div className={styles.muted}><strong>+:</strong> {job.strengths.join('; ')}</div>
                      )}
                      {job.gaps?.length > 0 && (
                        <div className={styles.muted}><strong>Gap:</strong> {job.gaps.join('; ')}</div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => onOpenInApply(job.rawText, job.url)}
                      >
                        Apply <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

