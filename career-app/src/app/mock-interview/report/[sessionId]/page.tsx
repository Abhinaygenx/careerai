'use client';

import { useEffect, useState, use, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  ResponsiveContainer, Tooltip
} from 'recharts';
import styles from './report.module.css';

interface ScoreDimension {
  score: number;
  justification: string;
}

interface ScoreCard {
  scores: {
    communicationClarity: ScoreDimension;
    technicalAccuracy: ScoreDimension;
    problemSolvingApproach: ScoreDimension;
    domainKnowledge: ScoreDimension;
    confidenceDelivery: ScoreDimension;
    engagementCuriosity: ScoreDimension;
  };
  overallScore: number;
  verdict: 'STRONG_HIRE' | 'HIRE' | 'LEAN_HIRE' | 'NO_HIRE';
  verdictLabel: string;
  strengths: string[];
  improvements: Array<{ area: string; tip: string }>;
  practiceQuestions: Array<{ question: string; category: string; reason: string }>;
  highlights: Array<{ turn: number; note: string }>;
}

interface TranscriptTurn {
  role: 'ai' | 'user';
  content: string;
  timestamp: number;
}

const VERDICT_STYLES: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  STRONG_HIRE: { label: 'Strong Hire', color: '#10b981', bg: 'rgba(16,185,129,0.1)', icon: '🏆' },
  HIRE: { label: 'Hire', color: '#6c5ce7', bg: 'rgba(108,92,231,0.1)', icon: '✅' },
  LEAN_HIRE: { label: 'Lean Hire', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', icon: '⚠️' },
  NO_HIRE: { label: 'No Hire', color: '#ef4444', bg: 'rgba(239,68,68,0.1)', icon: '❌' },
};

const DIMENSION_LABELS: Record<string, string> = {
  communicationClarity: 'Communication',
  technicalAccuracy: 'Technical',
  problemSolvingApproach: 'Problem Solving',
  domainKnowledge: 'Domain Knowledge',
  confidenceDelivery: 'Confidence',
  engagementCuriosity: 'Engagement',
};

function ReportContent({ interviewId }: { interviewId: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const role = searchParams.get('role') || 'Software Engineer';
  const interviewType = searchParams.get('interviewType') || 'MIXED';
  const experienceLevel = searchParams.get('experienceLevel') || 'MID';
  const durationSeconds = parseInt(searchParams.get('durationSeconds') || '0');

  const [scoreCard, setScoreCard] = useState<ScoreCard | null>(null);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'transcript' | 'practice'>('overview');

  useEffect(() => {
    const storedTranscript = sessionStorage.getItem(`interview-transcript-${interviewId}`);
    const parsedTranscript: TranscriptTurn[] = storedTranscript ? JSON.parse(storedTranscript) : [];
    setTranscript(parsedTranscript);

    const generateReport = async () => {
      try {
        const res = await fetch('/api/mock-interview/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            interviewId,
            transcript: parsedTranscript,
            role,
            interviewType,
            experienceLevel,
            durationSeconds,
          }),
        });

        if (!res.ok) throw new Error('Failed to generate report');
        const data = await res.json();
        setScoreCard(data.scoreCard);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    generateReport();
  }, [interviewId, role, interviewType, experienceLevel, durationSeconds]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const radarData = scoreCard
    ? Object.entries(scoreCard.scores).map(([key, val]) => ({
        dimension: DIMENSION_LABELS[key] || key,
        score: val.score,
        fullMark: 10,
      }))
    : [];

  if (isLoading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loadingOrb}>
          <div className={styles.loadingRing} />
          <span>🤖</span>
        </div>
        <h2>Analyzing your interview...</h2>
        <p>Our AI is reviewing your answers across 6 dimensions</p>
        <div className={styles.loadingSteps}>
          {['Reviewing transcript', 'Scoring responses', 'Generating insights', 'Building your report'].map((s, i) => (
            <div key={i} className={styles.loadingStep} style={{ animationDelay: `${i * 0.5}s` }}>
              <span className={styles.loadingDot} />
              {s}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !scoreCard) {
    return (
      <div className={styles.errorScreen}>
        <span>⚠️</span>
        <h2>Could not generate report</h2>
        <p>{error || 'Something went wrong. Please try again.'}</p>
        <button onClick={() => router.push('/mock-interview')}>Start New Interview</button>
      </div>
    );
  }

  const verdict = VERDICT_STYLES[scoreCard.verdict];

  return (
    <div className={styles.reportPage}>
      {/* Header */}
      <div className={styles.reportHeader}>
        <Link href="/mock-interview" className={styles.backLink}>← New Interview</Link>
        <div className={styles.headerCenter}>
          <h1>{role} Interview Report</h1>
          <p>{interviewType.replace('_', ' ')} · {experienceLevel} · {formatDuration(durationSeconds)}</p>
        </div>
        <button className={styles.shareBtn} onClick={() => window.print()}>📥 Save PDF</button>
      </div>

      {/* Score Hero */}
      <div className={styles.scoreHero}>
        <div className={styles.scoreCircle}>
          <svg viewBox="0 0 120 120" className={styles.scoreSvg}>
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
            <circle
              cx="60" cy="60" r="52"
              fill="none"
              stroke={verdict.color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(scoreCard.overallScore / 100) * 327} 327`}
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dasharray 1s ease' }}
            />
          </svg>
          <div className={styles.scoreInner}>
            <span className={styles.scoreNum}>{scoreCard.overallScore}</span>
            <span className={styles.scoreMax}>/100</span>
          </div>
        </div>

        <div className={styles.verdictBadge} style={{ background: verdict.bg, color: verdict.color, borderColor: `${verdict.color}40` }}>
          <span>{verdict.icon}</span>
          <div>
            <strong>{verdict.label}</strong>
            <p>{scoreCard.verdictLabel}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {(['overview', 'transcript', 'practice'] as const).map((tab) => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab)}
            id={`tab-${tab}`}
          >
            {tab === 'overview' && '📊 Overview'}
            {tab === 'transcript' && '💬 Transcript'}
            {tab === 'practice' && '🎯 Practice Questions'}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ── */}
      {activeTab === 'overview' && (
        <div className={styles.overviewGrid}>
          {/* Radar Chart */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Performance Radar</h3>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="dimension" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#6c5ce7"
                  fill="#6c5ce7"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: 'white' }}
                  formatter={(v: any) => [`${v}/10`, 'Score']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Dimension Scores */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Dimension Breakdown</h3>
            <div className={styles.dimensionList}>
              {Object.entries(scoreCard.scores).map(([key, val]) => (
                <div key={key} className={styles.dimensionRow}>
                  <div className={styles.dimLabel}>
                    <span>{DIMENSION_LABELS[key]}</span>
                    <strong>{val.score}/10</strong>
                  </div>
                  <div className={styles.dimBar}>
                    <div
                      className={styles.dimFill}
                      style={{
                        width: `${val.score * 10}%`,
                        background: val.score >= 8 ? '#10b981' : val.score >= 6 ? '#6c5ce7' : val.score >= 4 ? '#f59e0b' : '#ef4444',
                      }}
                    />
                  </div>
                  <p className={styles.dimJustification}>{val.justification}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>💪 Strengths</h3>
            <ul className={styles.strengthsList}>
              {scoreCard.strengths.map((s, i) => (
                <li key={i} className={styles.strengthItem}>
                  <span className={styles.strengthCheck}>✓</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Improvements */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>🚀 Areas to Improve</h3>
            <div className={styles.improvementsList}>
              {scoreCard.improvements.map((imp, i) => (
                <div key={i} className={styles.improvementItem}>
                  <div className={styles.improvementArea}>
                    <span className={styles.impNum}>{i + 1}</span>
                    <strong>{imp.area}</strong>
                  </div>
                  <p className={styles.impTip}>{imp.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Transcript Tab ── */}
      {activeTab === 'transcript' && (
        <div className={styles.transcriptView}>
          {transcript.length === 0 ? (
            <div className={styles.emptyTranscript}>
              <span>💬</span>
              <p>Transcript not available for this session</p>
            </div>
          ) : (
            transcript
              .filter((t) => t.content.trim())
              .map((turn, i) => (
                <div key={i} className={`${styles.transcriptTurn} ${turn.role === 'ai' ? styles.aiTurn : styles.userTurn}`}>
                  <div className={styles.turnMeta}>
                    <span className={styles.turnRole}>
                      {turn.role === 'ai' ? '🤖 Interviewer' : '👤 You'}
                    </span>
                  </div>
                  <div className={styles.turnBubble}>
                    <p>{turn.content}</p>
                  </div>
                  {/* Check if this turn has a highlight */}
                  {scoreCard.highlights.find(h => h.turn === i) && (
                    <div className={styles.highlight}>
                      ⭐ {scoreCard.highlights.find(h => h.turn === i)?.note}
                    </div>
                  )}
                </div>
              ))
          )}
        </div>
      )}

      {/* ── Practice Questions Tab ── */}
      {activeTab === 'practice' && (
        <div className={styles.practiceView}>
          <p className={styles.practiceIntro}>
            Based on your interview performance, here are 3 targeted questions to practice:
          </p>
          <div className={styles.practiceList}>
            {scoreCard.practiceQuestions.map((pq, i) => (
              <div key={i} className={styles.practiceCard}>
                <div className={styles.practiceHeader}>
                  <span className={styles.practiceNum}>Q{i + 1}</span>
                  <span className={styles.practiceCat}>{pq.category}</span>
                </div>
                <p className={styles.practiceQuestion}>{pq.question}</p>
                <div className={styles.practiceReason}>
                  <span>💡</span>
                  <p>{pq.reason}</p>
                </div>
              </div>
            ))}
          </div>
          <div className={styles.practiceActions}>
            <Link href="/mock-interview" className={styles.practiceAgainBtn}>
              🎤 Practice These Questions Now
            </Link>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className={styles.reportCTA}>
        <Link href="/mock-interview" className={styles.ctaBtn}>
          🎤 Start Another Interview
        </Link>
      </div>
    </div>
  );
}

export default function ReportPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0f', color: 'white' }}>Loading...</div>}>
      <ReportContent interviewId={sessionId} />
    </Suspense>
  );
}
