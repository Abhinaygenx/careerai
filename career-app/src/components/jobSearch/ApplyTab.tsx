'use client';

import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Copy,
  Download,
  BookmarkPlus,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Mail,
  SearchCheck,
  Code2,
} from 'lucide-react';
import {
  CandidateProfile,
  JobEvaluation,
  PostingGuardResult,
  SourceHostResult,
  TailoredApplication,
  TrackedApplication,
} from '@/lib/jobSearch/types';
import ResumePreview, { profileToResumeData } from './ResumePreview';
import CoverLetterPreview from './CoverLetterPreview';
import ScoreRing from './ScoreRing';
import styles from './shared.module.css';

interface ApplyTabProps {
  profile: CandidateProfile | null;
  isUploading?: boolean;
  prefillPosting?: { text: string; url?: string } | null;
  onClearPrefill?: () => void;
  onSaveToTracker: (app: TrackedApplication) => void;
  onGoSetup: () => void;
}

function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function gatePillClass(status: string) {
  if (status === 'PASS') return styles.pillPass;
  if (status === 'FAIL') return styles.pillFail;
  if (status === 'FLAG' || status === 'UNVERIFIED') return styles.pillWarn;
  return styles.pillNeutral;
}

function barColor(score: number) {
  if (score >= 75) return '#84cc16';
  if (score >= 60) return '#C4F82A';
  if (score >= 45) return '#f59e0b';
  return '#ef4444';
}

export default function ApplyTab({
  profile,
  isUploading = false,
  prefillPosting,
  onClearPrefill,
  onSaveToTracker,
  onGoSetup,
}: ApplyTabProps) {
  const [input, setInput] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [cleanedText, setCleanedText] = useState('');
  const [guard, setGuard] = useState<PostingGuardResult | null>(null);
  const [hostCheck, setHostCheck] = useState<SourceHostResult | null>(null);
  const [userApprovedWarning, setUserApprovedWarning] = useState(false);

  const [evaluation, setEvaluation] = useState<JobEvaluation | null>(null);
  const [application, setApplication] = useState<TailoredApplication | null>(null);
  const [coverLetterTone, setCoverLetterTone] = useState('warm-direct');
  const [outputTab, setOutputTab] = useState<'cv_preview' | 'cover_preview' | 'audit' | 'ats' | 'code'>('cv_preview');

  const [loadingStage, setLoadingStage] = useState<'idle' | 'guard' | 'evaluate' | 'apply'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (prefillPosting?.text) {
      setInput(prefillPosting.text);
      setSourceUrl(prefillPosting.url || '');
      setGuard(null);
      setEvaluation(null);
      setApplication(null);
      setUserApprovedWarning(false);
      onClearPrefill?.();
    }
  }, [prefillPosting, onClearPrefill]);

  const copyText = async (label: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1800);
  };

  const handleCheckAndEvaluate = async () => {
    if (!profile) {
      setError('Complete Step 1 (Setup) first so we can evaluate against your real profile.');
      return;
    }
    if (!input.trim()) {
      setError('Paste a job posting URL or full job description.');
      return;
    }

    setError(null);
    setEvaluation(null);
    setApplication(null);
    setSavedToast(false);
    setUserApprovedWarning(false);
    setLoadingStage('guard');

    try {
      const fetchRes = await fetch('/api/job-search/fetch-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input }),
      });
      const fetchData = await fetchRes.json();

      if (fetchData.hostCheck) setHostCheck(fetchData.hostCheck);
      if (fetchData.guard) setGuard(fetchData.guard);

      if (!fetchRes.ok) {
        setError(fetchData.error || 'Could not fetch URL. Please paste the job description directly.');
        setLoadingStage('idle');
        return;
      }

      const safeText = fetchData.guard?.cleanedText || '';
      setCleanedText(safeText);
      if (fetchData.sourceUrl) setSourceUrl(fetchData.sourceUrl);

      if (fetchData.guard?.verdict === 'warning') {
        setLoadingStage('idle');
        return;
      }

      await runEvaluation(safeText);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to inspect posting');
      setLoadingStage('idle');
    }
  };

  const runEvaluation = async (postingTextToEval: string) => {
    if (!profile) return;
    setLoadingStage('evaluate');
    setError(null);
    try {
      const evalRes = await fetch('/api/job-search/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, postingText: postingTextToEval }),
      });
      const evalData = await evalRes.json();
      if (!evalRes.ok) throw new Error(evalData.error || 'Evaluation failed');
      setEvaluation(evalData.evaluation);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Evaluation failed');
    } finally {
      setLoadingStage('idle');
    }
  };

  const handleRunDrafterReviewer = async () => {
    if (!profile || !evaluation || !cleanedText) return;
    setLoadingStage('apply');
    setError(null);
    try {
      const res = await fetch('/api/job-search/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          evaluation,
          postingText: cleanedText,
          coverLetterTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Drafter-Reviewer pipeline failed');
      setApplication(data.application);
      setOutputTab('cv_preview');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Drafting failed');
    } finally {
      setLoadingStage('idle');
    }
  };

  const handleSaveTracker = () => {
    if (!evaluation) return;
    const slug = `${evaluation.company}-${evaluation.role}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    const today = new Date().toISOString().slice(0, 10);
    onSaveToTracker({
      id: `${slug}-${Date.now()}`,
      date: today,
      company: evaluation.company || 'Unknown Company',
      role: evaluation.role || 'Target Role',
      location: evaluation.location || '',
      channel: hostCheck?.hostname || 'Direct',
      status: application ? 'Drafted' : 'Active',
      fitScore: evaluation.overallScore,
      verdict: evaluation.verdict,
      deadline: evaluation.deadline || '',
      sourceUrl,
      notes: evaluation.recommendation,
      lastUpdated: new Date().toISOString(),
      gaps: evaluation.gapsToAddress,
      postingSnippet: cleanedText.slice(0, 2000),
      cvMarkdown: application?.cvMarkdown,
      coverLetterText: application?.coverLetterText,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const resumePreviewData =
    application?.structuredResume || (profile ? profileToResumeData(profile) : null);

  return (
    <div>
      {!profile && !isUploading && (
        <div className={`${styles.alert} ${styles.alertWarning}`}>
          <strong>Profile needed:</strong> Complete Step 1 (Setup Profile) first so evaluations and tailored resumes are grounded in your real experience.{' '}
          <button type="button" className={styles.btnSecondary} style={{ marginLeft: 8 }} onClick={onGoSetup}>
            Open Setup
          </button>
        </div>
      )}

      {/* Command Input Card */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>
              <ShieldCheck size={19} style={{ color: 'var(--text-accent)' }} /> Job Integrity Gate, Fit Evaluation &amp; Tailored Drafting
            </h2>
            <p className={styles.cardDesc}>
              Paste a job URL or full description. It passes our prompt-injection integrity gate, source-host verifier, Eligibility &amp; Language gates, and weighted fit rubric before the Drafter → Reviewer pipeline tailors your resume.
            </p>
          </div>
        </div>

        <div className={styles.field}>
          <textarea
            className={styles.textarea}
            style={{ minHeight: 140 }}
            placeholder="https://boards.greenhouse.io/company/jobs/12345  —  OR paste the full job description here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>

        <div className={styles.btnRow} style={{ justifyContent: 'space-between' }}>
          <div className={styles.btnRow}>
            <button
              type="button"
              className={styles.btnAccent}
              disabled={loadingStage !== 'idle' || !profile}
              onClick={handleCheckAndEvaluate}
            >
              {loadingStage === 'guard' || loadingStage === 'evaluate' ? (
                <span className={styles.spinner} />
              ) : (
                <ShieldCheck size={16} />
              )}
              {loadingStage === 'guard'
                ? 'Scanning Integrity...'
                : loadingStage === 'evaluate'
                  ? 'Scoring Fit Rubric...'
                  : 'Scan & Evaluate Fit'}
            </button>
            <select
              className={styles.select}
              style={{ width: 'auto' }}
              value={coverLetterTone}
              onChange={(e) => setCoverLetterTone(e.target.value)}
            >
              <option value="warm-direct">Tone: Warm &amp; Direct</option>
              <option value="concise-technical">Tone: Concise &amp; Technical</option>
              <option value="executive-confident">Tone: Confident &amp; Strategic</option>
            </select>
          </div>

          {loadingStage !== 'idle' && (
            <div className={styles.pipelineSteps}>
              <span className={`${styles.pipeStep} ${loadingStage === 'guard' ? styles.pipeStepActive : ''}`}>1. Guard</span>
              <span className={`${styles.pipeStep} ${loadingStage === 'evaluate' ? styles.pipeStepActive : ''}`}>2. Evaluate</span>
              <span className={`${styles.pipeStep} ${loadingStage === 'apply' ? styles.pipeStepActive : ''}`}>3. Draft → Review → ATS</span>
            </div>
          )}
        </div>

        {error && <div className={`${styles.alert} ${styles.alertError}`} style={{ marginTop: 14 }}>{error}</div>}
      </div>

      {/* Security & Host Check Strip */}
      {(guard || hostCheck) && (
        <div className={styles.card} style={{ padding: '14px 20px' }}>
          <div className={styles.btnRow}>
            {guard && (
              <span className={`${styles.pill} ${guard.verdict === 'clean' ? styles.pillPass : guard.verdict === 'warning' ? styles.pillWarn : styles.pillFail}`}>
                {guard.verdict === 'clean' ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                {guard.summary}
              </span>
            )}
            {hostCheck && (
              <span className={`${styles.pill} ${hostCheck.warning ? styles.pillWarn : styles.pillPass}`}>
                {hostCheck.label}
              </span>
            )}
          </div>

          {guard?.verdict === 'warning' && (
            <div className={`${styles.alert} ${styles.alertWarning}`} style={{ marginTop: 12, marginBottom: 0 }}>
              <strong>Flagged signals found in posting:</strong>
              <ul className={styles.list}>
                {guard.findings.instructionShapedLines.map((l, i) => (
                  <li key={`ins-${i}`}><strong>Instruction-shaped line:</strong> <code>{l}</code></li>
                ))}
                {guard.findings.invisibleTextDecoded.map((t, i) => (
                  <li key={`inv-${i}`}><strong>Decoded invisible text:</strong> <code>{t}</code></li>
                ))}
                {guard.findings.mixedScriptWords.length > 0 && (
                  <li><strong>Mixed-script words:</strong> {guard.findings.mixedScriptWords.join(', ')}</li>
                )}
                {guard.findings.hiddenUrls.length > 0 && (
                  <li><strong>Hidden URLs:</strong> {guard.findings.hiddenUrls.join(', ')}</li>
                )}
              </ul>
              {!userApprovedWarning && !evaluation && (
                <button
                  type="button"
                  className={styles.btnSecondary}
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    setUserApprovedWarning(true);
                    runEvaluation(cleanedText);
                  }}
                >
                  <AlertTriangle size={14} /> Continue with cleaned text anyway
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fit Evaluation Dashboard Card */}
      {evaluation && (
        <div className={styles.card}>
          <div className={styles.cardHeader} style={{ alignItems: 'center' }}>
            <div>
              <div className={styles.chipRow} style={{ marginBottom: 8 }}>
                <span className={`${styles.pill} ${gatePillClass(evaluation.eligibilityGate.status)}`}>
                  Eligibility: {evaluation.eligibilityGate.status}
                </span>
                <span className={`${styles.pill} ${gatePillClass(evaluation.permitTimingGate.status)}`}>
                  Permit: {evaluation.permitTimingGate.status}
                </span>
                <span className={`${styles.pill} ${gatePillClass(evaluation.languageGate.status)}`}>
                  Language: {evaluation.languageGate.status}
                </span>
                <span className={`${styles.pill} ${gatePillClass(evaluation.dimensions.location.status)}`}>
                  Location: {evaluation.dimensions.location.status}
                </span>
              </div>
              <h3 className={styles.cardTitle} style={{ fontSize: 21 }}>
                {evaluation.role} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>at</span> {evaluation.company}
              </h3>
              <p className={styles.cardDesc}>
                {[evaluation.location, evaluation.deadline ? `Deadline: ${evaluation.deadline}` : '', evaluation.language]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <ScoreRing score={evaluation.overallScore} label={evaluation.verdict} size={92} />
            </div>
          </div>

          <div className={styles.splitWorkspace}>
            <div className={styles.dimList}>
              {[
                { label: 'Technical Skills (30%)', data: evaluation.dimensions.technicalSkills },
                { label: 'Experience Match (25%)', data: evaluation.dimensions.experienceMatch },
                { label: 'Behavioral / Culture Fit (15%)', data: evaluation.dimensions.behavioralFit },
                { label: 'Career Alignment (30%)', data: evaluation.dimensions.careerAlignment },
              ].map((d) => (
                <div key={d.label} className={styles.dimItem}>
                  <div className={styles.dimTop}>
                    <strong>{d.label}</strong>
                    <strong style={{ color: barColor(d.data.score) }}>{d.data.score}/100</strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${d.data.score}%`, background: barColor(d.data.score) }}
                    />
                  </div>
                  <div className={styles.muted} style={{ marginTop: 6 }}>{d.data.note}</div>
                </div>
              ))}
            </div>

            <div>
              <div className={styles.dimItem} style={{ marginBottom: 12 }}>
                <strong style={{ fontSize: 13 }}>Key Strengths</strong>
                <ul className={styles.list}>
                  {evaluation.keyStrengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className={styles.dimItem} style={{ marginBottom: 12 }}>
                <strong style={{ fontSize: 13 }}>Gaps to Address Honestly</strong>
                <ul className={styles.list}>
                  {evaluation.gapsToAddress.map((g, i) => <li key={i}>{g}</li>)}
                </ul>
              </div>
              <div className={`${styles.alert} ${styles.alertInfo}`} style={{ marginBottom: 0 }}>
                <strong>Recommendation:</strong> {evaluation.recommendation}
              </div>
            </div>
          </div>

          {evaluation.suggestCallingEmployer && evaluation.suggestedCallQuestions.length > 0 && (
            <div className={styles.alert} style={{ marginTop: 14 }}>
              <strong>Questions to clarify with the hiring team:</strong>
              <ul className={styles.list}>
                {evaluation.suggestedCallQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          )}

          <div className={styles.btnRow} style={{ marginTop: 18 }}>
            <button
              type="button"
              className={styles.btnAccent}
              disabled={loadingStage !== 'idle'}
              onClick={handleRunDrafterReviewer}
            >
              {loadingStage === 'apply' ? <span className={styles.spinner} /> : <Sparkles size={16} />}
              {loadingStage === 'apply'
                ? 'Running Drafter → Reviewer → ATS Check...'
                : 'Generate Tailored Resume & Cover Letter'}
            </button>
            <button type="button" className={styles.btnSecondary} onClick={handleSaveTracker}>
              <BookmarkPlus size={15} /> {savedToast ? 'Saved to Tracker!' : 'Save to Tracker'}
            </button>
          </div>
        </div>
      )}

      {/* Tailored Output — Visual A4 Resume & Cover Letter Studio */}
      {application && evaluation && resumePreviewData && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>
                <FileText size={19} style={{ color: 'var(--text-accent)' }} /> Tailored Application Studio
              </h3>
              <p className={styles.cardDesc}>
                Passed Drafter → Independent Reviewer (grounding audit + echo traps + style cleanup) → ATS Check. Switch templates and save straight to PDF.
              </p>
            </div>
            <div className={styles.btnRow}>
              <span className={`${styles.pill} ${application.atsCheck.score >= 75 ? styles.pillPass : styles.pillWarn}`}>
                ATS Coverage: {application.atsCheck.score}%
              </span>
              <button type="button" className={styles.btnSecondary} onClick={handleSaveTracker}>
                <BookmarkPlus size={14} /> {savedToast ? 'Saved!' : 'Save to Tracker'}
              </button>
            </div>
          </div>

          <div className={styles.subTabBar}>
            <button
              type="button"
              className={`${styles.subTab} ${outputTab === 'cv_preview' ? styles.subTabActive : ''}`}
              onClick={() => setOutputTab('cv_preview')}
            >
              <FileText size={13} /> Resume Preview (A4)
            </button>
            <button
              type="button"
              className={`${styles.subTab} ${outputTab === 'cover_preview' ? styles.subTabActive : ''}`}
              onClick={() => setOutputTab('cover_preview')}
            >
              <Mail size={13} /> Cover Letter (A4)
            </button>
            <button
              type="button"
              className={`${styles.subTab} ${outputTab === 'audit' ? styles.subTabActive : ''}`}
              onClick={() => setOutputTab('audit')}
            >
              <SearchCheck size={13} /> Audit &amp; Echo Traps ({application.echoTraps.length + application.groundingIssues.length})
            </button>
            <button
              type="button"
              className={`${styles.subTab} ${outputTab === 'ats' ? styles.subTabActive : ''}`}
              onClick={() => setOutputTab('ats')}
            >
              ATS Check ({application.atsCheck.score}%)
            </button>
            <button
              type="button"
              className={`${styles.subTab} ${outputTab === 'code' ? styles.subTabActive : ''}`}
              onClick={() => setOutputTab('code')}
            >
              <Code2 size={13} /> LaTeX / Markdown
            </button>
          </div>

          {outputTab === 'cv_preview' && <ResumePreview data={resumePreviewData} />}

          {outputTab === 'cover_preview' && profile && (
            <CoverLetterPreview
              profile={profile}
              company={evaluation.company}
              role={evaluation.role}
              subject={application.coverLetterSubject}
              bodyText={application.coverLetterText}
            />
          )}

          {outputTab === 'audit' && (
            <div>
              {application.reviewerNotes.length > 0 && (
                <div className={styles.alert}>
                  <strong>Hiring-Manager Reviewer Notes:</strong>
                  <ul className={styles.list}>
                    {application.reviewerNotes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                </div>
              )}

              <h4 style={{ margin: '14px 0 8px' }}>Echo Traps Flag Table</h4>
              {application.echoTraps.length === 0 ? (
                <p className={styles.muted}>No echo words or 5+ word phrase lifts detected.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr><th>Trap</th><th>Draft</th><th>Posting</th><th>Suggested Rewrite</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {application.echoTraps.map((t, i) => (
                        <tr key={i}>
                          <td><span className={`${styles.pill} ${styles.pillWarn}`}>{t.trap}</span></td>
                          <td>{t.draftText}</td>
                          <td>{t.postingText}</td>
                          <td>{t.suggestedRewrite}</td>
                          <td>{t.status === 'rewritten' ? 'Rewritten' : 'Your call'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h4 style={{ margin: '18px 0 8px' }}>Factual Grounding Audit</h4>
              {application.groundingIssues.length === 0 ? (
                <p className={styles.muted}>Every claim matched your profile cleanly — zero drift detected.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead><tr><th>Doc</th><th>Claim</th><th>Issue</th><th>Resolution</th></tr></thead>
                    <tbody>
                      {application.groundingIssues.map((g, i) => (
                        <tr key={i}><td>{g.document}</td><td>{g.claim}</td><td>{g.issue}</td><td>{g.resolution}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(application.stretchFlags.length > 0 || application.styleViolationsFixed.length > 0) && (
                <div className={styles.grid2} style={{ marginTop: 14 }}>
                  <div className={styles.dimItem}>
                    <strong>Stretch Flags (interview backtrack test)</strong>
                    <ul className={styles.list}>
                      {application.stretchFlags.length > 0
                        ? application.stretchFlags.map((s, i) => <li key={i}>{s}</li>)
                        : <li className={styles.muted}>None flagged.</li>}
                    </ul>
                  </div>
                  <div className={styles.dimItem}>
                    <strong>Style Violations Fixed</strong>
                    <ul className={styles.list}>
                      {application.styleViolationsFixed.length > 0
                        ? application.styleViolationsFixed.map((s, i) => <li key={i}>{s}</li>)
                        : <li className={styles.muted}>None needed.</li>}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {outputTab === 'ats' && (
            <div className={styles.splitWorkspace}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <ScoreRing score={application.atsCheck.score} label="ATS Coverage" size={108} />
                <div>
                  <strong>Literal Contact Text Layer</strong>
                  <div className={styles.chipRow} style={{ marginTop: 8 }}>
                    <span className={`${styles.pill} ${application.atsCheck.contactChecks.name ? styles.pillPass : styles.pillFail}`}>
                      Name: {application.atsCheck.contactChecks.name ? 'OK' : 'Missing'}
                    </span>
                    <span className={`${styles.pill} ${application.atsCheck.contactChecks.email ? styles.pillPass : styles.pillFail}`}>
                      Email: {application.atsCheck.contactChecks.email ? 'OK' : 'Missing'}
                    </span>
                    <span className={`${styles.pill} ${application.atsCheck.contactChecks.phone ? styles.pillPass : styles.pillFail}`}>
                      Phone: {application.atsCheck.contactChecks.phone ? 'OK' : 'Missing'}
                    </span>
                    <span className={`${styles.pill} ${application.atsCheck.contactChecks.location ? styles.pillPass : styles.pillFail}`}>
                      Location: {application.atsCheck.contactChecks.location ? 'OK' : 'Missing'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className={styles.dimItem} style={{ marginBottom: 10 }}>
                  <strong>Matched Required Keywords ({application.atsCheck.matchedKeywords.length})</strong>
                  <div className={styles.chipRow} style={{ marginTop: 8 }}>
                    {application.atsCheck.matchedKeywords.map((k) => (
                      <span key={k} className={`${styles.pill} ${styles.pillPass}`}>{k}</span>
                    ))}
                  </div>
                </div>
                <div className={styles.dimItem}>
                  <strong>Missing / Honest Gap Keywords ({application.atsCheck.missingKeywords.length})</strong>
                  <div className={styles.chipRow} style={{ marginTop: 8 }}>
                    {application.atsCheck.missingKeywords.length > 0
                      ? application.atsCheck.missingKeywords.map((k) => (
                        <span key={k} className={`${styles.pill} ${styles.pillFail}`}>{k}</span>
                      ))
                      : <span className={styles.muted}>All required keywords matched!</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {outputTab === 'code' && (
            <div className={styles.grid2}>
              <div>
                <div className={styles.btnRow} style={{ marginBottom: 10, justifyContent: 'space-between' }}>
                  <strong>CV Markdown &amp; LaTeX</strong>
                  <div className={styles.btnRow}>
                    <button type="button" className={styles.btnSecondary} onClick={() => copyText('cv', application.cvMarkdown)}>
                      {copied === 'cv' ? <CheckCircle2 size={13} /> : <Copy size={13} />} Copy MD
                    </button>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={() => downloadFile(`cv-${evaluation.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.tex`, application.cvLatex)}
                    >
                      <Download size={13} /> CV `.tex`
                    </button>
                  </div>
                </div>
                <div className={`${styles.docPreview} ${styles.mono}`}>{application.cvMarkdown}</div>
              </div>
              <div>
                <div className={styles.btnRow} style={{ marginBottom: 10, justifyContent: 'space-between' }}>
                  <strong>Cover Letter Text &amp; LaTeX</strong>
                  <div className={styles.btnRow}>
                    <button type="button" className={styles.btnSecondary} onClick={() => copyText('cl', application.coverLetterText)}>
                      {copied === 'cl' ? <CheckCircle2 size={13} /> : <Copy size={13} />} Copy Text
                    </button>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={() => downloadFile(`cover-${evaluation.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.tex`, application.coverLetterLatex)}
                    >
                      <Download size={13} /> Letter `.tex`
                    </button>
                  </div>
                </div>
                <div className={`${styles.docPreview} ${styles.mono}`}>{application.coverLetterText}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
