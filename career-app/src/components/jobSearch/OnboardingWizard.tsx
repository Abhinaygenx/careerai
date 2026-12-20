'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileUp,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Globe2,
  Briefcase,
  UserRound,
  ScanText,
  Languages,
  SkipForward,
  CheckCircle2,
  Link2,
  FileText,
  Mic2,
  TrendingUp,
  LayoutDashboard,
  Download,
  Copy,
  Trash2,
  Plus,
  RotateCcw,
  Search,
  ExternalLink,
  Info,
  ArrowUp,
  Pencil,
  Check,
} from 'lucide-react';
import {
  ApplicationStatus,
  CandidateProfile,
  InterviewPrepPack,
  JobEvaluation,
  OcrMeta,
  PostingGuardResult,
  SourceHostResult,
  TailoredApplication,
  TrackedApplication,
  UpskillReport,
} from '@/lib/jobSearch/types';
import { buildOfflineHtmlReport, buildTrackerCsv } from '@/lib/jobSearch/reportHtml';
import type { SuggestedRole } from '@/app/api/job-search/suggest-jobs/route';
import ResumePreview from './ResumePreview';
import CoverLetterPreview from './CoverLetterPreview';
import styles from './OnboardingWizard.module.css';

interface JobSearchFlowProps {
  profile: CandidateProfile | null;
  ocrMeta: OcrMeta | null;
  isUploading: boolean;
  uploadError: string | null;
  trackedApps: TrackedApplication[];
  startOnDashboard?: boolean;
  onUploadFile: (file: File) => Promise<CandidateProfile | null>;
  onSaveProfile: (next: CandidateProfile) => void;
  onSaveTracked: (app: TrackedApplication) => void;
  onUpdateTracked: (id: string, patch: Partial<TrackedApplication>) => void;
  onDeleteTracked: (id: string) => void;
  onResetAll: () => void;
  onMarkFinished: () => void;
}

type StepKey =
  | 'upload'
  | 'contact'
  | 'workAuth'
  | 'languages'
  | 'targetRole'
  | 'jobInput'
  | 'jobResult'
  | 'interview'
  | 'upskill'
  | 'dashboard';

const STORAGE_SESSION = 'career_ai_job_search_session_v1';

const DEFAULT_STEPS: StepKey[] = [
  'upload',
  'workAuth',
  'languages',
  'targetRole',
  'jobInput',
  'jobResult',
  'interview',
  'upskill',
  'dashboard',
];

const STATUSES: ApplicationStatus[] = [
  'Drafted',
  'Active',
  'Interview',
  'Offer',
  'Hired',
  'Rejected/Closed',
];

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  Drafted: '#6b7280',
  Active: '#60a5fa',
  Interview: '#c4f82a',
  Offer: '#34d399',
  Hired: '#84cc16',
  'Rejected/Closed': '#f87171',
};

function computeStepsForProfile(p: CandidateProfile): StepKey[] {
  const list: StepKey[] = ['upload'];
  if (!p.fullName || !p.email || !p.location) list.push('contact');
  if (!p.workAuthorization) list.push('workAuth');
  if (!p.languages || p.languages.length === 0) list.push('languages');
  list.push('targetRole', 'jobInput', 'jobResult', 'interview', 'upskill', 'dashboard');
  return list;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function OnboardingWizard({
  profile,
  ocrMeta,
  isUploading,
  uploadError,
  trackedApps,
  startOnDashboard = false,
  onUploadFile,
  onSaveProfile,
  onSaveTracked,
  onUpdateTracked,
  onDeleteTracked,
  onResetAll,
  onMarkFinished,
}: JobSearchFlowProps) {
  // Frozen step sequence so Back / Continue NEVER shift or reveal surprise steps!
  const [steps, setSteps] = useState<StepKey[]>(() =>
    profile ? computeStepsForProfile(profile) : DEFAULT_STEPS
  );
  const [stepIdx, setStepIdx] = useState(startOnDashboard ? 99 : 0);
  const [direction, setDirection] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  // Apply sleek dark scrollbar to <html> while /job-search is mounted (allows smooth vertical scrolling!)
  useEffect(() => {
    document.documentElement.classList.add('job-search-dark-scroll');
    return () => {
      document.documentElement.classList.remove('job-search-dark-scroll');
    };
  }, []);

  // Track window scroll for floating Back-to-Top button
  const [showScrollTop, setShowScrollTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 220);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Drafts & session state (persisted to localStorage so all entered info is saved!)
  const [contactDraft, setContactDraft] = useState({
    fullName: profile?.fullName || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    location: profile?.location || '',
  });
  const [selectedLangs, setSelectedLangs] = useState<string[]>(
    profile?.languages?.map((l) => l.language) || ['English']
  );
  const [roleDraft, setRoleDraft] = useState('');

  // Job evaluation, auto-scan suggestions & tailoring state
  const [jobTextInput, setJobTextInput] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [cleanedPosting, setCleanedPosting] = useState('');
  const [guard, setGuard] = useState<PostingGuardResult | null>(null);
  const [hostCheck, setHostCheck] = useState<SourceHostResult | null>(null);
  const [evaluation, setEvaluation] = useState<JobEvaluation | null>(null);
  const [application, setApplication] = useState<TailoredApplication | null>(null);
  const [resultView, setResultView] = useState<'fit' | 'resume' | 'cover' | 'audit'>('fit');

  const [suggestedRoles, setSuggestedRoles] = useState<SuggestedRole[]>([]);
  const [suggestMode, setSuggestMode] = useState<'live' | 'ai-suggested' | null>(null);
  const [showSavedInfo, setShowSavedInfo] = useState(true);
  const [editingInfo, setEditingInfo] = useState(false);
  const [dashFilter, setDashFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [dashSearch, setDashSearch] = useState('');

  // Interview & upskill state
  const [stageChoice, setStageChoice] = useState('Technical Round');
  const [prepPack, setPrepPack] = useState<InterviewPrepPack | null>(null);
  const [upskillReport, setUpskillReport] = useState<UpskillReport | null>(null);

  // UI feedback
  const [busy, setBusy] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [sessionLoaded, setSessionLoaded] = useState(false);

  // Restore saved session state once on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION);
      if (raw) {
        const s = JSON.parse(raw);
        if (Array.isArray(s.steps) && s.steps.length > 0) setSteps(s.steps);
        if (!startOnDashboard && typeof s.stepIdx === 'number') setStepIdx(s.stepIdx);
        if (s.jobTextInput) setJobTextInput(s.jobTextInput);
        if (s.sourceUrl) setSourceUrl(s.sourceUrl);
        if (s.cleanedPosting) setCleanedPosting(s.cleanedPosting);
        if (s.guard) setGuard(s.guard);
        if (s.hostCheck) setHostCheck(s.hostCheck);
        if (s.evaluation) setEvaluation(s.evaluation);
        if (s.application) setApplication(s.application);
        if (s.prepPack) setPrepPack(s.prepPack);
        if (s.upskillReport) setUpskillReport(s.upskillReport);
        if (Array.isArray(s.suggestedRoles)) setSuggestedRoles(s.suggestedRoles);
        if (s.suggestMode) setSuggestMode(s.suggestMode);
      }
    } catch {
      // Ignore corrupt session
    } finally {
      setSessionLoaded(true);
    }
  }, [startOnDashboard]);

  // Persist every detail automatically whenever it changes
  useEffect(() => {
    if (!sessionLoaded) return;
    try {
      localStorage.setItem(
        STORAGE_SESSION,
        JSON.stringify({
          steps,
          stepIdx: Math.min(stepIdx, steps.length - 1),
          jobTextInput,
          sourceUrl,
          cleanedPosting,
          guard,
          hostCheck,
          evaluation,
          application,
          prepPack,
          upskillReport,
          suggestedRoles,
          suggestMode,
        })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [
    sessionLoaded,
    steps,
    stepIdx,
    jobTextInput,
    sourceUrl,
    cleanedPosting,
    guard,
    hostCheck,
    evaluation,
    application,
    prepPack,
    upskillReport,
    suggestedRoles,
    suggestMode,
  ]);

  const safeIdx = Math.min(stepIdx, steps.length - 1);
  const currentStep = steps[safeIdx];

  const jumpTo = (target: StepKey, dir = 1) => {
    setStepError(null);
    setDirection(dir);
    const idx = steps.indexOf(target);
    if (idx >= 0) setStepIdx(idx);
    if (target === 'dashboard') onMarkFinished();
  };

  const goNext = () => {
    setStepError(null);
    setDirection(1);
    const next = Math.min(safeIdx + 1, steps.length - 1);
    setStepIdx(next);
    if (steps[next] === 'dashboard') onMarkFinished();
  };

  const goBack = () => {
    if (safeIdx === 0) return;
    setStepError(null);
    setDirection(-1);
    setStepIdx(safeIdx - 1);
  };

  const handleFileChange = async (file: File) => {
    setStepError(null);
    const extracted = await onUploadFile(file);
    if (extracted) {
      // Freeze the step sequence right here ONCE based on what OCR found
      const lockedSteps = computeStepsForProfile(extracted);
      setSteps(lockedSteps);
      setContactDraft({
        fullName: extracted.fullName || '',
        email: extracted.email || '',
        phone: extracted.phone || '',
        location: extracted.location || '',
      });
      setSelectedLangs(
        extracted.languages?.length ? extracted.languages.map((l) => l.language) : ['English']
      );
      setSuggestedRoles([]);
      setDirection(1);
      setTimeout(() => setStepIdx(1), 450);
    }
  };

  const handleSaveContact = () => {
    if (profile) {
      onSaveProfile({
        ...profile,
        fullName: contactDraft.fullName.trim() || profile.fullName,
        email: contactDraft.email.trim() || profile.email,
        phone: contactDraft.phone.trim() || profile.phone,
        location: contactDraft.location.trim() || profile.location,
        updatedAt: new Date().toISOString(),
      });
    }
    goNext();
  };

  const handlePickAuth = (value: string) => {
    if (profile) {
      onSaveProfile({ ...profile, workAuthorization: value, updatedAt: new Date().toISOString() });
    }
    goNext();
  };

  const handleSaveLangs = () => {
    if (profile) {
      onSaveProfile({
        ...profile,
        languages: selectedLangs.map((language) => ({ language, level: 'Working / Fluent' })),
        updatedAt: new Date().toISOString(),
      });
    }
    goNext();
  };

  const handlePickRole = (role: string) => {
    if (profile && role.trim()) {
      onSaveProfile({
        ...profile,
        targetRoles: Array.from(new Set([role.trim(), ...profile.targetRoles])).slice(0, 5),
        updatedAt: new Date().toISOString(),
      });
    }
    goNext();
  };

  const handleAutoSuggestJobs = async () => {
    if (!profile) {
      setStepError('Upload your resume in Step 1 first so we can match roles to you.');
      return;
    }
    setBusy('Scanning matching roles for your profile...');
    setStepError(null);
    try {
      const res = await fetch('/api/job-search/suggest-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not suggest roles');
      setSuggestedRoles(data.suggestions || []);
      setSuggestMode(data.mode || 'ai-suggested');
    } catch (err: unknown) {
      setStepError(err instanceof Error ? err.message : 'Auto-scan failed');
    } finally {
      setBusy(null);
    }
  };

  const evaluateRawPosting = async (rawInput: string, urlHint = '') => {
    if (!profile) {
      setStepError('Please upload your resume in Step 1 first.');
      return;
    }
    if (!rawInput.trim()) {
      setStepError('Paste a job URL or description, or click "Find roles for me".');
      return;
    }

    setBusy('Scanning posting & evaluating fit...');
    setStepError(null);
    setEvaluation(null);
    setApplication(null);
    setSavedNotice(false);

    try {
      const fRes = await fetch('/api/job-search/fetch-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: rawInput }),
      });
      const fData = await fRes.json();
      if (fData.hostCheck) setHostCheck(fData.hostCheck);
      if (fData.guard) setGuard(fData.guard);
      if (!fRes.ok) throw new Error(fData.error || 'Could not fetch URL. Paste the job description instead.');

      const clean = fData.guard?.cleanedText || '';
      setCleanedPosting(clean);
      setSourceUrl(fData.sourceUrl || urlHint);
      setJobTextInput(rawInput);

      const eRes = await fetch('/api/job-search/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, postingText: clean }),
      });
      const eData = await eRes.json();
      if (!eRes.ok) throw new Error(eData.error || 'Evaluation failed');

      setEvaluation(eData.evaluation);
      setResultView('fit');
      jumpTo('jobResult', 1);
    } catch (err: unknown) {
      setStepError(err instanceof Error ? err.message : 'Failed to evaluate posting');
    } finally {
      setBusy(null);
    }
  };

  const handleUseSuggestion = async (s: SuggestedRole) => {
    const combined = `${s.role} at ${s.company}\nLocation: ${s.location}\nSalary: ${s.salary}\nKey Skills: ${s.skills.join(', ')}\n\n${s.description}`;
    await evaluateRawPosting(combined, s.url || s.applyLinks.linkedin);
  };

  const handleGenerateTailored = async () => {
    if (!profile || !evaluation || !cleanedPosting) return;
    setBusy('Drafting, reviewing & ATS-checking resume...');
    setStepError(null);
    try {
      const res = await fetch('/api/job-search/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, evaluation, postingText: cleanedPosting }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Drafting failed');
      setApplication(data.application);
      setResultView('resume');
    } catch (err: unknown) {
      setStepError(err instanceof Error ? err.message : 'Tailoring failed');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveToTracker = () => {
    if (!evaluation) return;
    const slug = `${evaluation.company}-${evaluation.role}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    onSaveTracked({
      id: `${slug}-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      company: evaluation.company || 'Company',
      role: evaluation.role || 'Role',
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
      postingSnippet: cleanedPosting.slice(0, 2000),
      cvMarkdown: application?.cvMarkdown,
      coverLetterText: application?.coverLetterText,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleBuildPrep = async () => {
    if (!profile) return;
    setBusy('Building interview prep pack...');
    setStepError(null);
    try {
      const res = await fetch('/api/job-search/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          company: evaluation?.company || '',
          role: evaluation?.role || profile.targetRoles?.[0] || 'Target Role',
          stage: stageChoice,
          postingText: cleanedPosting,
          submittedCv: application?.cvMarkdown || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate prep pack');
      setPrepPack(data.prepPack);
    } catch (err: unknown) {
      setStepError(err instanceof Error ? err.message : 'Prep generation failed');
    } finally {
      setBusy(null);
    }
  };

  const handleBuildUpskill = async () => {
    if (!profile) return;
    setBusy('Analyzing skill gaps...');
    setStepError(null);
    try {
      const mode = cleanedPosting.length >= 40 ? 'targeted' : 'aggregate';
      const res = await fetch('/api/job-search/upskill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, postingText: cleanedPosting, profile, trackedApps, rankedJobs: [] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate upskill plan');
      setUpskillReport(data.report);
    } catch (err: unknown) {
      setStepError(err instanceof Error ? err.message : 'Upskill analysis failed');
    } finally {
      setBusy(null);
    }
  };

  const handleFullReset = () => {
    if (!window.confirm('Reset your saved profile, session, and tracked applications?')) return;
    localStorage.removeItem(STORAGE_SESSION);
    setSteps(DEFAULT_STEPS);
    setStepIdx(0);
    setJobTextInput('');
    setSourceUrl('');
    setCleanedPosting('');
    setGuard(null);
    setHostCheck(null);
    setEvaluation(null);
    setApplication(null);
    setPrepPack(null);
    setUpskillReport(null);
    setSuggestedRoles([]);
    setSuggestMode(null);
    setContactDraft({ fullName: '', email: '', phone: '', location: '' });
    onResetAll();
  };

  const cardSizeClass =
    currentStep === 'dashboard' || currentStep === 'jobResult' || currentStep === 'interview' || currentStep === 'upskill'
      ? styles.cardWide
      : currentStep === 'jobInput'
        ? styles.cardMedium
        : '';

  const variants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 24 : -24 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -24 : 24 }),
  };

  // Dashboard metrics
  const counts: Record<ApplicationStatus, number> = {
    Drafted: 0, Active: 0, Interview: 0, Offer: 0, Hired: 0, 'Rejected/Closed': 0,
  };
  for (const a of trackedApps) counts[a.status] = (counts[a.status] || 0) + 1;
  const sentCount = trackedApps.filter((a) => a.status !== 'Drafted').length;
  const progressed = trackedApps.filter((a) => ['Interview', 'Offer', 'Hired'].includes(a.status)).length;
  const progressPct = sentCount ? `${Math.round((progressed / sentCount) * 100)}%` : '—';
  const totalBar = trackedApps.length || 1;

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredApps = trackedApps.filter((a) => {
    if (dashFilter !== 'ALL' && a.status !== dashFilter) return false;
    if (dashSearch.trim()) {
      const q = dashSearch.toLowerCase().trim();
      return (
        a.company.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const isDashboard = currentStep === 'dashboard';

  return (
    <div className={`${styles.stage} ${isDashboard ? styles.stageDashboard : ''}`}>
      <div className={styles.rayWrap}>
        <div className={styles.ray} />
      </div>

      {isDashboard ? (
        <div className={styles.dashStack}>
          {/* Sticky quick-jump & actions bar */}
          <div className={styles.dashNav}>
            <div className={styles.dashNavLinks}>
              <button type="button" className={styles.dashNavBtn} onClick={() => scrollToSection('dash-overview')}>Overview</button>
              <button type="button" className={styles.dashNavBtn} onClick={() => scrollToSection('dash-info')}>Saved info</button>
              <button type="button" className={styles.dashNavBtn} onClick={() => scrollToSection('dash-apps')}>Applications</button>
              <button type="button" className={styles.dashNavBtn} onClick={() => scrollToSection('dash-roles')}>Suggested roles</button>
            </div>
            <div className={styles.btnRow}>
              <button type="button" className={styles.btnPrimary} onClick={() => jumpTo('jobInput', -1)}>
                <Plus size={14} /> Find / evaluate job
              </button>
              <button type="button" className={styles.btnGhost} onClick={() => jumpTo('upload', -1)}>
                <RotateCcw size={13} /> Resume
              </button>
            </div>
          </div>

          {/* Section 1: Overview & Interactive KPI Filters */}
          <section id="dash-overview" className={styles.dashSection}>
            <div className={styles.dashTop}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className={styles.iconBadge} style={{ width: 42, height: 42, margin: 0, borderRadius: 12 }}>
                  <LayoutDashboard size={19} />
                </div>
                <div>
                  <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Application dashboard</h1>
                  <div className={styles.muted}>
                    {profile?.fullName ? `${profile.fullName} · ` : ''}{trackedApps.length} tracked application(s) · click any stat to filter
                  </div>
                </div>
              </div>
              <div className={styles.btnRow}>
                <button type="button" className={styles.btnGhost} onClick={() => jumpTo('interview', -1)}>
                  <Mic2 size={13} /> Interview prep
                </button>
                <button type="button" className={styles.btnGhost} onClick={() => jumpTo('upskill', -1)}>
                  <TrendingUp size={13} /> Skill plan
                </button>
                <button
                  type="button"
                  className={styles.btnGhost}
                  disabled={trackedApps.length === 0}
                  onClick={() => downloadBlob('job_search_tracker.csv', buildTrackerCsv(trackedApps), 'text/csv;charset=utf-8')}
                >
                  <Download size={13} /> CSV
                </button>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => downloadBlob('application-dashboard.html', buildOfflineHtmlReport(trackedApps, profile?.fullName || ''), 'text/html;charset=utf-8')}
                >
                  <Download size={13} /> Report
                </button>
              </div>
            </div>

            <div className={styles.kpiGrid}>
              <button
                type="button"
                className={`${styles.kpi} ${styles.kpiInteractive} ${dashFilter === 'ALL' ? styles.kpiActive : ''}`}
                onClick={() => { setDashFilter('ALL'); scrollToSection('dash-apps'); }}
              >
                <div className={styles.kpiLabel}>Total</div>
                <div className={styles.kpiVal}>{trackedApps.length}</div>
              </button>
              <button
                type="button"
                className={`${styles.kpi} ${styles.kpiInteractive} ${dashFilter === 'Active' ? styles.kpiActive : ''}`}
                onClick={() => { setDashFilter('Active'); scrollToSection('dash-apps'); }}
              >
                <div className={styles.kpiLabel}>Active</div>
                <div className={styles.kpiVal}>{counts.Active}</div>
              </button>
              <button
                type="button"
                className={`${styles.kpi} ${styles.kpiInteractive} ${dashFilter === 'Interview' ? styles.kpiActive : ''}`}
                onClick={() => { setDashFilter('Interview'); scrollToSection('dash-apps'); }}
              >
                <div className={styles.kpiLabel}>Interviews</div>
                <div className={styles.kpiVal}>{counts.Interview}</div>
              </button>
              <button
                type="button"
                className={`${styles.kpi} ${styles.kpiInteractive} ${dashFilter === 'Offer' ? styles.kpiActive : ''}`}
                onClick={() => { setDashFilter('Offer'); scrollToSection('dash-apps'); }}
              >
                <div className={styles.kpiLabel}>Offers</div>
                <div className={styles.kpiVal}>{counts.Offer}</div>
              </button>
              <div className={styles.kpi}>
                <div className={styles.kpiLabel}>Past screen</div>
                <div className={styles.kpiVal}>{progressPct}</div>
              </div>
            </div>

            <div className={styles.stackBar}>
              {STATUSES.filter((s) => counts[s] > 0).map((s) => (
                <div key={s} style={{ width: `${(counts[s] / totalBar) * 100}%`, background: STATUS_COLORS[s] }} title={`${s}: ${counts[s]}`} />
              ))}
            </div>
          </section>

          {/* Section 2: Balanced 3-Column Saved Info (zero email overflow!) + Inline Edit */}
          {profile && (
            <section id="dash-info" className={styles.dashSection}>
              <div className={styles.sectionHeadingRow}>
                <h2 className={styles.sectionTitle}><Info size={16} style={{ color: '#c4f82a' }} /> Saved profile info</h2>
                <div className={styles.btnRow}>
                  <button type="button" className={styles.btnGhost} onClick={() => setShowSavedInfo((v) => !v)}>
                    {showSavedInfo ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => {
                      if (editingInfo) {
                        onSaveProfile({
                          ...profile,
                          fullName: contactDraft.fullName.trim() || profile.fullName,
                          email: contactDraft.email.trim() || profile.email,
                          location: contactDraft.location.trim() || profile.location,
                          updatedAt: new Date().toISOString(),
                        });
                      } else {
                        setContactDraft({
                          fullName: profile.fullName || '',
                          email: profile.email || '',
                          phone: profile.phone || '',
                          location: profile.location || '',
                        });
                      }
                      setEditingInfo((v) => !v);
                    }}
                  >
                    {editingInfo ? <><Check size={13} /> Done</> : <><Pencil size={13} /> Edit</>}
                  </button>
                </div>
              </div>

              {showSavedInfo && (
                <>
                  <div className={styles.savedInfoGrid}>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Name</div>
                      {editingInfo ? (
                        <input className={styles.input} style={{ padding: '6px 8px' }} value={contactDraft.fullName} onChange={(e) => setContactDraft((d) => ({ ...d, fullName: e.target.value }))} />
                      ) : (profile.fullName || '—')}
                    </div>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Email</div>
                      {editingInfo ? (
                        <input className={styles.input} style={{ padding: '6px 8px' }} value={contactDraft.email} onChange={(e) => setContactDraft((d) => ({ ...d, email: e.target.value }))} />
                      ) : (profile.email || '—')}
                    </div>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Location</div>
                      {editingInfo ? (
                        <input className={styles.input} style={{ padding: '6px 8px' }} value={contactDraft.location} onChange={(e) => setContactDraft((d) => ({ ...d, location: e.target.value }))} />
                      ) : (profile.location || '—')}
                    </div>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Work authorization</div>
                      {profile.workAuthorization || '—'}
                    </div>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Languages</div>
                      {profile.languages?.length ? profile.languages.map((l) => l.language).join(', ') : '—'}
                    </div>
                    <div className={styles.savedInfoItem}>
                      <div className={styles.savedInfoKey}>Target roles</div>
                      {profile.targetRoles?.length ? profile.targetRoles.join(', ') : '—'}
                    </div>
                  </div>

                  {(profile.primarySkills.length > 0 || profile.toolsAndCloud.length > 0) && (
                    <div style={{ marginTop: 14 }}>
                      <div className={styles.savedInfoKey} style={{ marginBottom: 7 }}>Extracted skills</div>
                      <div className={styles.btnRow}>
                        {Array.from(new Set([...profile.primarySkills, ...profile.toolsAndCloud])).slice(0, 18).map((sk) => (
                          <span key={sk} className={styles.skillChip}>{sk}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* Section 3: Interactive Applications Table with Search & Status Filter */}
          <section id="dash-apps" className={styles.dashSection}>
            <div className={styles.sectionHeadingRow}>
              <h2 className={styles.sectionTitle}>
                <FileText size={16} style={{ color: '#c4f82a' }} /> Applications ({filteredApps.length})
              </h2>
              <div className={styles.btnRow}>
                <input
                  className={styles.searchInput}
                  placeholder="Search company, role, location..."
                  value={dashSearch}
                  onChange={(e) => setDashSearch(e.target.value)}
                />
                {dashFilter !== 'ALL' && (
                  <button type="button" className={styles.btnGhost} onClick={() => setDashFilter('ALL')}>
                    Clear filter ({dashFilter})
                  </button>
                )}
              </div>
            </div>

            {filteredApps.length === 0 ? (
              <div className={styles.infoBox} style={{ textAlign: 'center', padding: 26 }}>
                {trackedApps.length === 0 ? (
                  <>No applications saved yet. Scroll down to scan matching roles or click <strong>Find / evaluate job</strong>.</>
                ) : (
                  <>No applications match your current filter.</>
                )}
              </div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>Date</th><th>Company</th><th>Role</th><th>Fit</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {filteredApps.map((app) => (
                      <tr key={app.id}>
                        <td className={styles.muted}>{app.date}</td>
                        <td style={{ fontWeight: 500 }}>{app.company}</td>
                        <td>{app.role}</td>
                        <td><span className={`${styles.pill} ${app.fitScore >= 60 ? styles.pillPass : styles.pillWarn}`}>{app.fitScore}/100</span></td>
                        <td>
                          <select
                            className={styles.select}
                            style={{ padding: '6px 9px', minWidth: 132 }}
                            value={app.status}
                            onChange={(e) => onUpdateTracked(app.id, { status: e.target.value as ApplicationStatus, lastUpdated: new Date().toISOString() })}
                          >
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                        <td>
                          <button type="button" className={styles.btnDanger} onClick={() => onDeleteTracked(app.id)} title="Delete">
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Section 4: Interactive Suggested Roles Scanner */}
          <section id="dash-roles" className={styles.dashSection}>
            <div className={styles.sectionHeadingRow}>
              <div>
                <h2 className={styles.sectionTitle}><Search size={16} style={{ color: '#c4f82a' }} /> Matching role suggestions</h2>
                <div className={styles.muted} style={{ marginTop: 2 }}>
                  {suggestMode === 'live' ? 'Live scraped roles' : 'Matched automatically from your saved profile'}
                </div>
              </div>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={Boolean(busy) || !profile}
                onClick={handleAutoSuggestJobs}
              >
                {busy && busy.includes('Scanning matching') ? <span className={styles.spinner} /> : <Search size={14} />}
                {suggestedRoles.length > 0 ? 'Refresh roles' : 'Scan matching roles'}
              </button>
            </div>

            {stepError && <div className={styles.errorBox}>{stepError}</div>}

            {suggestedRoles.length === 0 ? (
              <div className={styles.infoBox} style={{ textAlign: 'center', padding: 26 }}>
                Click <strong>Scan matching roles</strong> to discover roles matched to {profile?.targetRoles?.[0] || 'your profile'} with direct LinkedIn, Indeed &amp; Naukri links.
              </div>
            ) : (
              <div className={styles.grid2}>
                {suggestedRoles.map((s) => (
                  <div key={s.id} className={styles.suggestionCard}>
                    <div className={styles.suggestionTop}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: '#f9fafb' }}>{s.role}</div>
                        <div className={styles.muted}>{s.company} · {s.location} · {s.salary}</div>
                      </div>
                      <span className={`${styles.pill} ${s.matchScore >= 75 ? styles.pillPass : styles.pillMuted}`}>
                        {s.matchScore}% match
                      </span>
                    </div>
                    <div style={{ fontSize: 12.2, color: '#d1d5db' }}>{s.whyMatch}</div>
                    <div className={styles.btnRow} style={{ justifyContent: 'space-between', marginTop: 4 }}>
                      <div className={styles.btnRow}>
                        <a href={s.applyLinks.linkedin} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>LinkedIn <ExternalLink size={10} /></a>
                        <a href={s.applyLinks.indeed} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>Indeed <ExternalLink size={10} /></a>
                        <a href={s.applyLinks.naukri} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>Naukri <ExternalLink size={10} /></a>
                      </div>
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        disabled={Boolean(busy)}
                        onClick={() => handleUseSuggestion(s)}
                      >
                        Evaluate &amp; tailor <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className={styles.btnGhost} onClick={handleFullReset}>
                Reset all data
              </button>
            </div>
          </section>
        </div>
      ) : (
      <motion.div
        className={`${styles.card} ${cardSizeClass}`}
        layout
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={styles.progressBar} role="progressbar" aria-valuenow={safeIdx + 1} aria-valuemax={steps.length}>
          {steps.map((s, idx) => (
            <div
              key={`${s}-${idx}`}
              className={`${styles.progressSeg} ${
                idx < safeIdx ? styles.progressSegDone : idx === safeIdx ? styles.progressSegActive : ''
              }`}
            >
              {idx === safeIdx && (
                <motion.div
                  className={styles.progressSegFill}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{ transformOrigin: 'left' }}
                />
              )}
            </div>
          ))}
        </div>

        <div className={`${styles.bodyArea} ${currentStep === 'jobResult' || suggestedRoles.length > 0 ? styles.bodyTop : ''}`}>
          <AnimatePresence mode="wait" custom={direction}>
            {/* ── 1. UPLOAD RESUME ── */}
            {currentStep === 'upload' && (
              <motion.div key="upload" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><ScanText size={26} /></div>
                <h1 className={styles.heading}>Upload your resume</h1>
                <p className={styles.subheading}>
                  OCR extracts your details automatically and saves everything for the next steps.
                </p>

                {uploadError && <div className={styles.errorBox}>{uploadError}</div>}

                <div
                  className={styles.dropBox}
                  onClick={() => !isUploading && fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (isUploading) return;
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileChange(f);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && !isUploading && fileRef.current?.click()}
                >
                  {isUploading && (
                    <motion.div
                      className={styles.scanLaser}
                      initial={{ top: '6%' }}
                      animate={{ top: ['6%', '92%', '6%'] }}
                      transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <FileUp size={30} style={{ color: '#c4f82a', marginBottom: 12 }} />
                  <div style={{ fontSize: 14.5, fontWeight: 500, marginBottom: 4 }}>
                    {isUploading ? 'Scanning resume with OCR...' : 'Click or drop your resume here'}
                  </div>
                  <div className={styles.muted}>PDF, PNG, JPG, WEBP, DOCX, or TXT</div>
                  {ocrMeta && !isUploading && (
                    <span className={styles.statusPill}>
                      <CheckCircle2 size={12} /> {ocrMeta.label} · {ocrMeta.charCount} chars saved
                    </span>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt,.md"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileChange(f);
                      e.target.value = '';
                    }}
                  />
                </div>
              </motion.div>
            )}

            {/* ── 2. MISSING CONTACT INFO ── */}
            {currentStep === 'contact' && (
              <motion.div key="contact" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><UserRound size={26} /></div>
                <h2 className={styles.heading}>Complete missing details</h2>
                <p className={styles.subheading}>Fill in anything OCR couldn&apos;t read. All fields are saved automatically.</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                  <div>
                    <label className={styles.label}>Full name</label>
                    <input className={styles.input} value={contactDraft.fullName} onChange={(e) => setContactDraft((d) => ({ ...d, fullName: e.target.value }))} placeholder="Your name" />
                  </div>
                  <div>
                    <label className={styles.label}>Email address</label>
                    <input className={styles.input} value={contactDraft.email} onChange={(e) => setContactDraft((d) => ({ ...d, email: e.target.value }))} placeholder="you@example.com" />
                  </div>
                  <div>
                    <label className={styles.label}>Location</label>
                    <input className={styles.input} value={contactDraft.location} onChange={(e) => setContactDraft((d) => ({ ...d, location: e.target.value }))} placeholder="City, Country" />
                  </div>
                  <button type="button" className={styles.btnPrimary} style={{ width: '100%', marginTop: 4 }} onClick={handleSaveContact}>
                    Save &amp; continue <ArrowRight size={15} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── 3. WORK AUTHORIZATION ── */}
            {currentStep === 'workAuth' && (
              <motion.div key="workAuth" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><ShieldCheck size={26} /></div>
                <h2 className={styles.heading}>Work authorization</h2>
                <p className={styles.subheading}>Saved to your profile to check visa or citizenship rules automatically.</p>
                <div className={styles.optionList}>
                  {[
                    { title: 'India: Citizen / Resident', desc: 'Authorized to work in India without sponsorship', value: 'India: Citizen (no sponsorship needed)' },
                    { title: 'Remote worldwide', desc: 'Open to global remote or contractor roles', value: 'Remote / International eligible' },
                    { title: 'Need visa sponsorship', desc: 'Flag roles that do not sponsor visas', value: 'Requires visa sponsorship' },
                  ].map((opt) => (
                    <button key={opt.title} type="button" className={styles.optionRow} onClick={() => handlePickAuth(opt.value)}>
                      <span className={styles.optionIcon}><Globe2 size={17} /></span>
                      <span className={styles.optionText}>
                        <div className={styles.optionTitle}>{opt.title}</div>
                        <div className={styles.optionDesc}>{opt.desc}</div>
                      </span>
                      <span className={styles.optionArrow}><ArrowRight size={14} /></span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── 4. LANGUAGES ── */}
            {currentStep === 'languages' && (
              <motion.div key="languages" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><Languages size={26} /></div>
                <h2 className={styles.heading}>Languages you work in</h2>
                <p className={styles.subheading}>Select every language you work in comfortably.</p>
                <div className={styles.chipGroup} style={{ marginBottom: 20 }}>
                  {['English', 'Hindi', 'Spanish', 'German', 'French', 'Japanese', 'Tamil', 'Telugu'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={`${styles.chip} ${selectedLangs.includes(lang) ? styles.chipActive : ''}`}
                      onClick={() => setSelectedLangs((p) => (p.includes(lang) ? p.filter((x) => x !== lang) : [...p, lang]))}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                <button type="button" className={styles.btnPrimary} style={{ width: '100%' }} onClick={handleSaveLangs}>
                  Save &amp; continue <ArrowRight size={15} />
                </button>
              </motion.div>
            )}

            {/* ── 5. TARGET ROLE ── */}
            {currentStep === 'targetRole' && (
              <motion.div key="targetRole" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><Briefcase size={26} /></div>
                <h2 className={styles.heading}>Choose your target role</h2>
                <p className={styles.subheading}>Used for automatic job matching, scoring, and tailored drafts.</p>
                <div className={styles.optionList} style={{ marginBottom: 12 }}>
                  {(profile?.targetRoles?.length ? profile.targetRoles.slice(0, 3) : ['Software Engineer', 'Full-Stack Developer', 'AI / ML Engineer']).map((role) => (
                    <button key={role} type="button" className={styles.optionRow} onClick={() => handlePickRole(role)}>
                      <span className={styles.optionIcon}><Briefcase size={16} /></span>
                      <span className={styles.optionText}>
                        <div className={styles.optionTitle}>{role}</div>
                        <div className={styles.optionDesc}>Matched from your profile</div>
                      </span>
                      <span className={styles.optionArrow}><ArrowRight size={14} /></span>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className={styles.input}
                    placeholder="Or enter another role title"
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && roleDraft.trim() && handlePickRole(roleDraft)}
                  />
                  <button type="button" className={styles.btnPrimary} disabled={!roleDraft.trim()} onClick={() => handlePickRole(roleDraft)}>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── 6. ADD A JOB OR AUTO-SCAN & SUGGEST ROLES ── */}
            {currentStep === 'jobInput' && (
              <motion.div key="jobInput" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><Link2 size={26} /></div>
                <h2 className={styles.heading}>Add a job or scan roles</h2>
                <p className={styles.subheading}>
                  Paste a posting URL or description, or let us scan and suggest matching roles from your profile.
                </p>

                {stepError && <div className={styles.errorBox}>{stepError}</div>}

                <textarea
                  className={styles.textarea}
                  style={{ minHeight: 110 }}
                  placeholder="https://boards.greenhouse.io/company/jobs/12345  or paste the full job description..."
                  value={jobTextInput}
                  onChange={(e) => setJobTextInput(e.target.value)}
                />

                <div className={styles.btnRow} style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    style={{ flex: 1 }}
                    disabled={Boolean(busy)}
                    onClick={() => evaluateRawPosting(jobTextInput)}
                  >
                    {busy && !busy.includes('Scanning matching') ? <span className={styles.spinner} /> : <ShieldCheck size={15} />}
                    {busy && !busy.includes('Scanning matching') ? busy : 'Evaluate posting'}
                  </button>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    style={{ flex: 1, justifyContent: 'center' }}
                    disabled={Boolean(busy)}
                    onClick={handleAutoSuggestJobs}
                  >
                    {busy && busy.includes('Scanning matching') ? <span className={styles.spinner} /> : <Search size={14} />}
                    No job? Find roles for me
                  </button>
                </div>

                {suggestedRoles.length > 0 && (
                  <div style={{ marginTop: 18 }}>
                    <div className={styles.muted} style={{ marginBottom: 8 }}>
                      {suggestMode === 'live' ? 'Live scraped roles' : 'Suggested roles matched to your resume'} ({suggestedRoles.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {suggestedRoles.map((s) => (
                        <div key={s.id} className={styles.suggestionCard}>
                          <div className={styles.suggestionTop}>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#f9fafb' }}>
                                {s.role}
                              </div>
                              <div className={styles.muted}>
                                {s.company} · {s.location} · {s.salary}
                              </div>
                            </div>
                            <span className={`${styles.pill} ${s.matchScore >= 75 ? styles.pillPass : styles.pillMuted}`}>
                              {s.matchScore}% match
                            </span>
                          </div>
                          <div style={{ fontSize: 12.2, color: '#d1d5db' }}>{s.whyMatch}</div>
                          <div className={styles.btnRow} style={{ justifyContent: 'space-between', marginTop: 4 }}>
                            <div className={styles.btnRow}>
                              <a href={s.applyLinks.linkedin} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                                LinkedIn <ExternalLink size={10} />
                              </a>
                              <a href={s.applyLinks.indeed} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                                Indeed <ExternalLink size={10} />
                              </a>
                              <a href={s.applyLinks.naukri} target="_blank" rel="noopener noreferrer" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                                Naukri <ExternalLink size={10} />
                              </a>
                            </div>
                            <button
                              type="button"
                              className={styles.btnPrimary}
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              disabled={Boolean(busy)}
                              onClick={() => handleUseSuggestion(s)}
                            >
                              Evaluate &amp; tailor <ArrowRight size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── 7. FIT RESULT + TAILORED RESUME & COVER LETTER ── */}
            {currentStep === 'jobResult' && (
              <motion.div key="jobResult" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                {!evaluation ? (
                  <div style={{ textAlign: 'center', padding: '44px 16px' }}>
                    <div className={styles.iconBadge}><FileText size={26} /></div>
                    <h2 className={styles.heading}>No job evaluated yet</h2>
                    <p className={styles.subheading}>Go back to add a posting or pick a suggested role.</p>
                  </div>
                ) : (
                  <>
                    <div className={styles.dashTop}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
                          {evaluation.role} at {evaluation.company}
                        </h2>
                        <div className={styles.muted} style={{ marginTop: 3 }}>
                          {evaluation.location || 'Location unspecified'} · {guard?.summary || 'Checked'}
                        </div>
                      </div>
                      <div className={styles.btnRow}>
                        <span className={`${styles.pill} ${evaluation.overallScore >= 60 ? styles.pillPass : styles.pillWarn}`}>
                          Fit: {evaluation.overallScore}/100 ({evaluation.verdict})
                        </span>
                        <button type="button" className={styles.btnGhost} onClick={handleSaveToTracker}>
                          {savedNotice ? 'Saved' : 'Save to tracker'}
                        </button>
                      </div>
                    </div>

                    {stepError && <div className={styles.errorBox}>{stepError}</div>}

                    <div className={styles.subTabs}>
                      <button type="button" className={`${styles.subTab} ${resultView === 'fit' ? styles.subTabActive : ''}`} onClick={() => setResultView('fit')}>Fit Breakdown</button>
                      <button type="button" className={`${styles.subTab} ${resultView === 'resume' ? styles.subTabActive : ''}`} disabled={!application} onClick={() => setResultView('resume')}>Tailored Resume</button>
                      <button type="button" className={`${styles.subTab} ${resultView === 'cover' ? styles.subTabActive : ''}`} disabled={!application} onClick={() => setResultView('cover')}>Cover Letter</button>
                      <button type="button" className={`${styles.subTab} ${resultView === 'audit' ? styles.subTabActive : ''}`} disabled={!application} onClick={() => setResultView('audit')}>Audit &amp; ATS</button>
                    </div>

                    {resultView === 'fit' && (
                      <>
                        <div className={styles.btnRow} style={{ marginBottom: 14 }}>
                          <span className={`${styles.pill} ${evaluation.eligibilityGate.status === 'FAIL' ? styles.pillFail : styles.pillPass}`}>Eligibility: {evaluation.eligibilityGate.status}</span>
                          <span className={`${styles.pill} ${evaluation.languageGate.status === 'FAIL' ? styles.pillFail : styles.pillMuted}`}>Language: {evaluation.languageGate.status}</span>
                          <span className={`${styles.pill} ${evaluation.dimensions.location.status === 'FAIL' ? styles.pillFail : styles.pillMuted}`}>Location: {evaluation.dimensions.location.status}</span>
                          {hostCheck && <span className={`${styles.pill} ${hostCheck.warning ? styles.pillWarn : styles.pillMuted}`}>{hostCheck.label}</span>}
                        </div>

                        <div className={styles.grid2}>
                          <div className={styles.panel}>
                            {[
                              { l: 'Technical skills', s: evaluation.dimensions.technicalSkills.score },
                              { l: 'Experience match', s: evaluation.dimensions.experienceMatch.score },
                              { l: 'Behavioral fit', s: evaluation.dimensions.behavioralFit.score },
                              { l: 'Career alignment', s: evaluation.dimensions.careerAlignment.score },
                            ].map((d) => (
                              <div key={d.l} className={styles.dimRow}>
                                <div className={styles.dimTop}><span>{d.l}</span><span>{d.s}/100</span></div>
                                <div className={styles.barTrack}><div className={styles.barFill} style={{ width: `${d.s}%` }} /></div>
                              </div>
                            ))}
                          </div>
                          <div className={styles.panel}>
                            <div style={{ fontSize: 12.5, fontWeight: 500, color: '#f9fafb' }}>Strengths</div>
                            <ul className={styles.list}>{evaluation.keyStrengths.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ul>
                            <div style={{ fontSize: 12.5, fontWeight: 500, color: '#f9fafb', marginTop: 10 }}>Gaps</div>
                            <ul className={styles.list}>{evaluation.gapsToAddress.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ul>
                          </div>
                        </div>

                        <div className={styles.btnRow} style={{ marginTop: 14 }}>
                          <button type="button" className={styles.btnPrimary} disabled={Boolean(busy)} onClick={handleGenerateTailored}>
                            {busy ? <span className={styles.spinner} /> : <FileText size={15} />}
                            {busy || (application ? 'Regenerate tailored resume & letter' : 'Generate tailored resume & cover letter')}
                          </button>
                        </div>
                      </>
                    )}

                    {resultView === 'resume' && application?.structuredResume && (
                      <ResumePreview data={application.structuredResume} compact />
                    )}

                    {resultView === 'cover' && application && profile && (
                      <CoverLetterPreview
                        profile={profile}
                        company={evaluation.company}
                        role={evaluation.role}
                        subject={application.coverLetterSubject}
                        bodyText={application.coverLetterText}
                      />
                    )}

                    {resultView === 'audit' && application && (
                      <div className={styles.grid2}>
                        <div className={styles.panel}>
                          <div style={{ fontWeight: 500, marginBottom: 8 }}>ATS Coverage: {application.atsCheck.score}%</div>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>Matched keywords</div>
                          <div className={styles.btnRow}>{application.atsCheck.matchedKeywords.map((k) => <span key={k} className={`${styles.pill} ${styles.pillPass}`}>{k}</span>)}</div>
                          <div className={styles.muted} style={{ margin: '10px 0 6px' }}>Missing / honest gaps</div>
                          <div className={styles.btnRow}>{application.atsCheck.missingKeywords.map((k) => <span key={k} className={`${styles.pill} ${styles.pillFail}`}>{k}</span>)}</div>
                        </div>
                        <div className={styles.panel}>
                          <div style={{ fontWeight: 500, marginBottom: 8 }}>Reviewer audit</div>
                          <ul className={styles.list}>
                            {application.reviewerNotes.map((n, i) => <li key={i}>{n}</li>)}
                            {application.echoTraps.length === 0 && <li>No echo-trap phrases detected.</li>}
                            {application.groundingIssues.length === 0 && <li>All claims matched your profile.</li>}
                          </ul>
                          <div className={styles.btnRow} style={{ marginTop: 12 }}>
                            <button
                              type="button"
                              className={styles.btnGhost}
                              onClick={() => {
                                navigator.clipboard.writeText(application.cvMarkdown);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1800);
                              }}
                            >
                              <Copy size={13} /> {copied ? 'Copied' : 'Copy CV text'}
                            </button>
                            <button
                              type="button"
                              className={styles.btnGhost}
                              onClick={() => downloadBlob(`cv-${evaluation.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.tex`, application.cvLatex, 'text/plain')}
                            >
                              <Download size={13} /> LaTeX (.tex)
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            )}

            {/* ── 8. INTERVIEW PREP ── */}
            {currentStep === 'interview' && (
              <motion.div key="interview" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><Mic2 size={26} /></div>
                <h2 className={styles.heading}>Interview prep</h2>
                <p className={styles.subheading}>
                  Generate grounded STAR answers for {evaluation?.role || profile?.targetRoles?.[0] || 'your target role'}.
                </p>
                {stepError && <div className={styles.errorBox}>{stepError}</div>}
                <div className={styles.btnRow} style={{ justifyContent: 'center', marginBottom: 14 }}>
                  <select className={styles.select} style={{ maxWidth: 230 }} value={stageChoice} onChange={(e) => setStageChoice(e.target.value)}>
                    <option>HR / Recruiter Screen</option>
                    <option>Technical Round</option>
                    <option>System Design</option>
                    <option>Hiring Manager</option>
                    <option>Final Panel</option>
                  </select>
                  <button type="button" className={styles.btnPrimary} disabled={Boolean(busy)} onClick={handleBuildPrep}>
                    {busy ? <span className={styles.spinner} /> : <Mic2 size={15} />}
                    {busy ? 'Generating...' : 'Generate prep pack'}
                  </button>
                </div>
                {prepPack && (
                  <div className={styles.docBox}>
                    {prepPack.roleFocus}
                    {'\n\n'}
                    {prepPack.starExamples.slice(0, 4).map((s, i) => `Q${i + 1}: ${s.question}\n- Situation: ${s.situation}\n- Action: ${s.action}\n- Result: ${s.result}`).join('\n\n')}
                    {prepPack.questionsToAsk.length > 0 && `\n\nQuestions to ask:\n${prepPack.questionsToAsk.map((q) => `- ${q}`).join('\n')}`}
                  </div>
                )}
              </motion.div>
            )}

            {/* ── 9. UPSKILL PLAN ── */}
            {currentStep === 'upskill' && (
              <motion.div key="upskill" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.22 }}>
                <div className={styles.iconBadge}><TrendingUp size={26} /></div>
                <h2 className={styles.heading}>Skill gaps &amp; learning plan</h2>
                <p className={styles.subheading}>
                  Find the highest-priority skills to close based on {cleanedPosting ? 'this job posting' : 'your tracked jobs'}.
                </p>
                {stepError && <div className={styles.errorBox}>{stepError}</div>}
                <div style={{ textAlign: 'center', marginBottom: 14 }}>
                  <button type="button" className={styles.btnPrimary} disabled={Boolean(busy)} onClick={handleBuildUpskill}>
                    {busy ? <span className={styles.spinner} /> : <TrendingUp size={15} />}
                    {busy ? 'Analyzing gaps...' : 'Build skill plan'}
                  </button>
                </div>
                {upskillReport && (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead><tr><th>Priority</th><th>Skill</th><th>Time</th><th>Direction</th></tr></thead>
                      <tbody>
                        {upskillReport.gaps.slice(0, 6).map((g, i) => (
                          <tr key={i}>
                            <td><span className={`${styles.pill} ${g.priority === 'Critical' ? styles.pillFail : g.priority === 'High' ? styles.pillWarn : styles.pillMuted}`}>{g.priority}</span></td>
                            <td>{g.skill}</td>
                            <td>{g.estimatedHours}</td>
                            <td className={styles.muted}>{g.studyDirection}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── 10. FINAL DASHBOARD RENDERED ABOVE IN MULTI-SECTION SCROLL VIEW ── */}
          </AnimatePresence>
        </div>

        <div className={styles.footerBar}>
          <button type="button" className={styles.btnGhost} disabled={safeIdx === 0 || isUploading || Boolean(busy)} onClick={goBack}>
            <ArrowLeft size={14} /> Back
          </button>
          <div className={styles.btnRow}>
            {currentStep === 'jobResult' && evaluation && (
              <button type="button" className={styles.btnPrimary} onClick={goNext}>
                Continue <ArrowRight size={14} />
              </button>
            )}
            {(currentStep === 'interview' || currentStep === 'upskill') && (
              <button type="button" className={styles.btnPrimary} onClick={goNext}>
                {currentStep === 'upskill' ? 'Open dashboard' : 'Continue'} <ArrowRight size={14} />
              </button>
            )}
            <button type="button" className={styles.btnGhost} disabled={isUploading || Boolean(busy)} onClick={goNext}>
              <SkipForward size={13} /> Skip
            </button>
          </div>
        </div>
      </motion.div>
      )}

      {/* Smooth floating Scroll-to-Top button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            className={styles.scrollTopBtn}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            initial={{ opacity: 0, scale: 0.85, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 8 }}
            transition={{ duration: 0.18 }}
            title="Scroll to top"
            aria-label="Scroll to top"
          >
            <ArrowUp size={17} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
