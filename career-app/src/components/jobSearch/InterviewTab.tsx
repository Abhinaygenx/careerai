'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mic2, Sparkles } from 'lucide-react';
import { CandidateProfile, InterviewPrepPack, TrackedApplication } from '@/lib/jobSearch/types';
import styles from './shared.module.css';

interface InterviewTabProps {
  profile: CandidateProfile | null;
  trackedApps: TrackedApplication[];
  onGoSetup: () => void;
}

const STAGES = ['HR / Recruiter Screen', 'Technical Round', 'System Design', 'Hiring Manager', 'Final Panel'];

export default function InterviewTab({ profile, trackedApps, onGoSetup }: InterviewTabProps) {
  const [selectedAppId, setSelectedAppId] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [stage, setStage] = useState(STAGES[1]);
  const [postingText, setPostingText] = useState('');
  const [submittedCv, setSubmittedCv] = useState('');
  const [prepPack, setPrepPack] = useState<InterviewPrepPack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectTracked = (id: string) => {
    setSelectedAppId(id);
    const app = trackedApps.find((a) => a.id === id);
    if (!app) return;
    setCompany(app.company);
    setRole(app.role);
    setPostingText(app.postingSnippet || '');
    setSubmittedCv(app.cvMarkdown || '');
  };

  const handleGenerate = async () => {
    if (!profile) {
      setError('Complete Setup first so STAR stories are grounded in your real experience.');
      return;
    }
    if (!role.trim()) {
      setError('Enter the role title.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/job-search/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, company, role, stage, postingText, submittedCv }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to build prep pack');
      setPrepPack(data.prepPack);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!profile && (
        <div className={`${styles.alert} ${styles.alertWarning}`}>
          Complete Setup first to generate grounded STAR examples.{' '}
          <button type="button" className={styles.btnSecondary} onClick={onGoSetup}>Open Setup</button>
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>
              <Mic2 size={18} /> Interview Prep Pack (<code>/interview</code>)
            </h2>
            <p className={styles.cardDesc}>
              Generate a stage-specific prep pack mapped to your real STAR examples and honest bridge answers for gaps — never invented experience.
            </p>
          </div>
          <Link href="/mock-interview" className={styles.btnSecondary}>
            Open Live AI Mock Interview →
          </Link>
        </div>

        {trackedApps.length > 0 && (
          <div className={styles.field}>
            <label className={styles.label}>Load from Tracked Applications (optional)</label>
            <select
              className={styles.select}
              value={selectedAppId}
              onChange={(e) => handleSelectTracked(e.target.value)}
            >
              <option value="">— Select an application or fill manually —</option>
              {trackedApps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.role} @ {a.company} ({a.status}, {a.fitScore}/100)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={styles.grid3}>
          <div className={styles.field}>
            <label className={styles.label}>Company</label>
            <input className={styles.input} placeholder="e.g. Razorpay" value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Role Title</label>
            <input className={styles.input} placeholder="e.g. Backend Engineer" value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Interview Stage</label>
            <select className={styles.select} value={stage} onChange={(e) => setStage(e.target.value)}>
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Job Description Snippet (optional, improves targeting)</label>
          <textarea
            className={styles.textarea}
            style={{ minHeight: 90 }}
            value={postingText}
            onChange={(e) => setPostingText(e.target.value)}
            placeholder="Paste key responsibilities and requirements..."
          />
        </div>

        {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

        <button type="button" className={styles.btnPrimary} disabled={loading || !profile} onClick={handleGenerate}>
          {loading ? <span className={styles.spinner} /> : <Sparkles size={15} />}
          {loading ? 'Generating Prep Pack...' : 'Generate Stage Prep Pack'}
        </button>
      </div>

      {prepPack && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>
                {prepPack.role} @ {prepPack.company} — {prepPack.stage}
              </h3>
              <p className={styles.cardDesc}>{prepPack.roleFocus}</p>
            </div>
          </div>

          <div className={styles.grid2}>
            <div>
              <strong>Key Technical Topics to Revise</strong>
              <div className={styles.chipRow} style={{ marginTop: 8 }}>
                {prepPack.technicalTopics.map((t, i) => (
                  <span key={i} className={styles.chip}>{t}</span>
                ))}
              </div>
            </div>
            <div>
              <strong>Company Talking Points</strong>
              <ul className={styles.list}>
                {prepPack.companyTalkingPoints.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          </div>

          <h4 style={{ margin: '18px 0 10px' }}>Grounded STAR Examples</h4>
          {prepPack.starExamples.map((star, i) => (
            <div key={i} className={styles.card} style={{ padding: 14, marginBottom: 12, background: 'var(--background-secondary)' }}>
              <div className={styles.btnRow} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>Q{i + 1}: {star.question}</strong>
                <span className={`${styles.pill} ${star.isGapBridge ? styles.pillWarn : styles.pillPurple}`}>
                  {star.category}
                </span>
              </div>
              <div className={styles.starGrid}>
                <div className={styles.starBox}><strong>S (Situation):</strong> {star.situation}</div>
                <div className={styles.starBox}><strong>T (Task):</strong> {star.task}</div>
                <div className={styles.starBox}><strong>A (Action):</strong> {star.action}</div>
                <div className={styles.starBox}><strong>R (Result):</strong> {star.result}</div>
              </div>
            </div>
          ))}

          {prepPack.gapBridges.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h4>Honest Gap Bridges</h4>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>Gap</th><th>Honest Bridge Answer</th></tr></thead>
                  <tbody>
                    {prepPack.gapBridges.map((g, i) => (
                      <tr key={i}><td><strong>{g.gap}</strong></td><td>{g.honestBridge}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className={styles.grid2} style={{ marginTop: 16 }}>
            <div>
              <strong>Smart Questions to Ask</strong>
              <ul className={styles.list}>
                {prepPack.questionsToAsk.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
            <div>
              <strong>Red Flags to Watch For</strong>
              <ul className={styles.list}>
                {prepPack.redFlagsToWatch.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

