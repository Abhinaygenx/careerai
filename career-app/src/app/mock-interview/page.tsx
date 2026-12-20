'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import styles from './page.module.css';

// ── Types ──────────────────────────────────────────────────────────────────────
interface InterviewConfig {
  role: string;
  customRole: string;
  company: string;
  companyType: string;
  experienceLevel: string;
  interviewType: string;
  durationMinutes: number;
  resumeSummary: string;
  githubUrl: string;
}

// ── Data ───────────────────────────────────────────────────────────────────────
const ROLES = [
  { id: 'Software Engineer', icon: '💻', desc: 'Full-stack, Backend, Frontend, Mobile' },
  { id: 'Data Scientist', icon: '📊', desc: 'ML, Analytics, AI/ML Engineering' },
  { id: 'Product Manager', icon: '🎯', desc: 'APM, PM, Senior PM, CPO track' },
  { id: 'DevOps / SRE', icon: '⚙️', desc: 'Cloud, Infrastructure, Platform Engineering' },
  { id: 'UI/UX Designer', icon: '🎨', desc: 'Product Design, UX Research, Visual Design' },
  { id: 'Business Analyst', icon: '📋', desc: 'BA, Systems Analyst, Functional Consultant' },
  { id: 'Marketing', icon: '📣', desc: 'Digital, Brand, Growth, Content' },
  { id: 'Finance / Analyst', icon: '💰', desc: 'Investment Banking, Equity Research, FP&A' },
  { id: 'HR / People Ops', icon: '🤝', desc: 'Recruiter, HRBP, L&D, Talent' },
  { id: 'Custom Role', icon: '✏️', desc: 'Enter any role not listed above' },
];

const COMPANY_TYPES = [
  { id: 'FAANG', label: 'FAANG / Big Tech', icon: '🏢', desc: 'Google, Meta, Amazon, Microsoft, Apple', color: '#6366f1' },
  { id: 'STARTUP', label: 'Startup', icon: '🚀', desc: 'Zomato, CRED, Zepto, Meesho, Razorpay', color: '#10b981' },
  { id: 'PRODUCT', label: 'Product Company', icon: '📦', desc: 'PhonePe, Flipkart, Ola, Swiggy', color: '#f59e0b' },
  { id: 'MNC', label: 'MNC / Global', icon: '🌍', desc: 'Oracle, SAP, Accenture, Deloitte', color: '#3b82f6' },
  { id: 'IT_SERVICES', label: 'IT Services', icon: '🖥️', desc: 'TCS, Infosys, Wipro, HCL, Cognizant', color: '#8b5cf6' },
  { id: 'PSU', label: 'PSU / Government', icon: '🏛️', desc: 'ISRO, DRDO, BSNL, NTPC, BHEL', color: '#ec4899' },
];

const EXPERIENCE_LEVELS = [
  { id: 'FRESHER', label: 'Fresher', years: '0-1 yr', icon: '🌱' },
  { id: 'JUNIOR', label: 'Junior', years: '1-3 yrs', icon: '🌿' },
  { id: 'MID', label: 'Mid-Level', years: '3-6 yrs', icon: '🌳' },
  { id: 'SENIOR', label: 'Senior', years: '6-12 yrs', icon: '🏆' },
  { id: 'STAFF', label: 'Staff / Principal', years: '12+ yrs', icon: '⭐' },
];

const INTERVIEW_TYPES = [
  { id: 'TECHNICAL', label: 'Technical', icon: '💻', desc: 'DSA, coding, concepts, architecture' },
  { id: 'HR', label: 'HR / Behavioral', icon: '🤝', desc: 'STAR questions, culture fit, career goals' },
  { id: 'SYSTEM_DESIGN', label: 'System Design', icon: '🏗️', desc: 'Scalability, architecture, databases' },
  { id: 'MIXED', label: 'Mixed Round', icon: '🎯', desc: 'Combination of technical + behavioral' },
  { id: 'CAMPUS', label: 'Campus Placement', icon: '🎓', desc: 'Freshers: aptitude + tech + HR' },
];

const DURATIONS = [15, 30, 45, 60];

// ── Main Component ─────────────────────────────────────────────────────────────
export default function MockInterviewPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isStarting, setIsStarting] = useState(false);
  const [config, setConfig] = useState<InterviewConfig>({
    role: '',
    customRole: '',
    company: '',
    companyType: 'FAANG',
    experienceLevel: 'JUNIOR',
    interviewType: 'MIXED',
    durationMinutes: 30,
    resumeSummary: '',
    githubUrl: '',
  });

  const update = (key: keyof InterviewConfig, value: string | number) =>
    setConfig((prev) => ({ ...prev, [key]: value }));

  const finalRole = config.role === 'Custom Role' ? config.customRole : config.role;

  const handleStartInterview = async () => {
    if (!finalRole) return;
    setIsStarting(true);

    try {
      const res = await fetch('/api/mock-interview/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'guest', // TODO: get from auth context
          role: finalRole,
          companyType: config.companyType,
          company: config.company,
          experienceLevel: config.experienceLevel,
          interviewType: config.interviewType,
          durationMinutes: config.durationMinutes,
          resumeSummary: config.resumeSummary || undefined,
          githubUrl: config.githubUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create session');

      // Navigate to interview room with session data
      const params = new URLSearchParams({
        interviewId: data.interviewId,
        provider: data.provider || 'gemini',
        greeting: data.greeting || '',
        ephemeralKey: data.ephemeralKey || '',
        sessionId: data.sessionId || '',
        role: finalRole,
        interviewType: config.interviewType,
        experienceLevel: config.experienceLevel,
        durationMinutes: String(config.durationMinutes),
      });

      router.push(`/mock-interview/room?${params.toString()}`);
    } catch (err: any) {
      alert(err.message || 'Something went wrong. Please try again.');
      setIsStarting(false);
    }
  };

  return (
    <>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          {/* Hero */}
          <div className={styles.hero}>
            <span className={styles.badge}>🎤 AI Mock Interview</span>
            <h1 className={styles.title}>
              Practice Like It's <span className={styles.highlight}>Real</span>
            </h1>
            <p className={styles.subtitle}>
              Voice-powered AI interviews tailored to your role, company, and experience — with instant feedback.
            </p>

            {/* Step indicators */}
            <div className={styles.stepIndicators}>
              {(['Role', 'Configure', 'Context', 'Ready'] as const).map((label, i) => (
                <div key={i} className={`${styles.stepDot} ${step > i + 1 ? styles.stepDone : ''} ${step === i + 1 ? styles.stepActive : ''}`}>
                  <div className={styles.dotCircle}>
                    {step > i + 1 ? '✓' : i + 1}
                  </div>
                  <span className={styles.dotLabel}>{label}</span>
                </div>
              ))}
              <div className={styles.stepLine} />
            </div>
          </div>

          {/* ── Step 1: Role Selection ── */}
          {step === 1 && (
            <div className={styles.stepContent}>
              <h2 className={styles.stepTitle}>What role are you interviewing for?</h2>
              <div className={styles.rolesGrid}>
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    className={`${styles.roleCard} ${config.role === role.id ? styles.roleCardActive : ''}`}
                    onClick={() => update('role', role.id)}
                  >
                    <span className={styles.roleIcon}>{role.icon}</span>
                    <span className={styles.roleName}>{role.id}</span>
                    <span className={styles.roleDesc}>{role.desc}</span>
                  </button>
                ))}
              </div>
              {config.role === 'Custom Role' && (
                <input
                  className={styles.customRoleInput}
                  placeholder="e.g. Embedded Systems Engineer, Quantitative Analyst..."
                  value={config.customRole}
                  onChange={(e) => update('customRole', e.target.value)}
                  autoFocus
                />
              )}
              <div className={styles.stepActions}>
                <button
                  className={styles.primaryBtn}
                  disabled={!config.role || (config.role === 'Custom Role' && !config.customRole)}
                  onClick={() => setStep(2)}
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 2: Configure Interview ── */}
          {step === 2 && (
            <div className={styles.stepContent}>
              <h2 className={styles.stepTitle}>Configure your interview</h2>

              {/* Company Type */}
              <div className={styles.section}>
                <h3 className={styles.sectionLabel}>Target Company Type</h3>
                <div className={styles.companyGrid}>
                  {COMPANY_TYPES.map((ct) => (
                    <button
                      key={ct.id}
                      className={`${styles.companyCard} ${config.companyType === ct.id ? styles.companyCardActive : ''}`}
                      style={{ '--accent': ct.color } as React.CSSProperties}
                      onClick={() => update('companyType', ct.id)}
                    >
                      <span className={styles.companyIcon}>{ct.icon}</span>
                      <div>
                        <span className={styles.companyLabel}>{ct.label}</span>
                        <span className={styles.companyDesc}>{ct.desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
                <input
                  className={styles.companyInput}
                  placeholder="Specific company name (optional) — e.g. Razorpay, Google India"
                  value={config.company}
                  onChange={(e) => update('company', e.target.value)}
                />
              </div>

              {/* Experience Level */}
              <div className={styles.section}>
                <h3 className={styles.sectionLabel}>Your Experience Level</h3>
                <div className={styles.expGrid}>
                  {EXPERIENCE_LEVELS.map((el) => (
                    <button
                      key={el.id}
                      className={`${styles.expCard} ${config.experienceLevel === el.id ? styles.expCardActive : ''}`}
                      onClick={() => update('experienceLevel', el.id)}
                    >
                      <span className={styles.expIcon}>{el.icon}</span>
                      <span className={styles.expLabel}>{el.label}</span>
                      <span className={styles.expYears}>{el.years}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interview Type */}
              <div className={styles.section}>
                <h3 className={styles.sectionLabel}>Interview Type</h3>
                <div className={styles.typeGrid}>
                  {INTERVIEW_TYPES.map((it) => (
                    <button
                      key={it.id}
                      className={`${styles.typeCard} ${config.interviewType === it.id ? styles.typeCardActive : ''}`}
                      onClick={() => update('interviewType', it.id)}
                    >
                      <span className={styles.typeIcon}>{it.icon}</span>
                      <span className={styles.typeLabel}>{it.label}</span>
                      <span className={styles.typeDesc}>{it.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className={styles.section}>
                <h3 className={styles.sectionLabel}>Duration</h3>
                <div className={styles.durationRow}>
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      className={`${styles.durationBtn} ${config.durationMinutes === d ? styles.durationBtnActive : ''}`}
                      onClick={() => update('durationMinutes', d)}
                    >
                      {d} min
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.stepActions}>
                <button className={styles.secondaryBtn} onClick={() => setStep(1)}>← Back</button>
                <button className={styles.primaryBtn} onClick={() => setStep(3)}>Continue →</button>
              </div>
            </div>
          )}

          {/* ── Step 3: Context / Resume ── */}
          {step === 3 && (
            <div className={styles.stepContent}>
              <h2 className={styles.stepTitle}>Help the AI know you better</h2>
              <p className={styles.stepSubtitle}>This step is optional but makes questions 10× more relevant</p>

              <div className={styles.contextCards}>
                <div className={styles.contextCard}>
                  <div className={styles.contextCardHeader}>
                    <span className={styles.contextIcon}>📄</span>
                    <div>
                      <h4>Resume Summary</h4>
                      <p>Paste a brief summary of your experience, skills, and projects</p>
                    </div>
                    <span className={styles.optionalBadge}>Optional</span>
                  </div>
                  <textarea
                    className={styles.resumeTextarea}
                    placeholder="e.g. 3 years experience at Zomato as backend engineer. Built payment reconciliation system handling ₹50Cr/day. Technologies: Go, PostgreSQL, Redis, Kafka. Led team of 4. B.Tech CSE from IIT Delhi..."
                    value={config.resumeSummary}
                    onChange={(e) => update('resumeSummary', e.target.value)}
                    rows={5}
                  />
                </div>

                <div className={styles.contextCard}>
                  <div className={styles.contextCardHeader}>
                    <span className={styles.contextIcon}>🐙</span>
                    <div>
                      <h4>GitHub Profile</h4>
                      <p>AI will reference your public projects and contributions</p>
                    </div>
                    <span className={styles.optionalBadge}>Optional</span>
                  </div>
                  <input
                    className={styles.urlInput}
                    placeholder="https://github.com/username"
                    value={config.githubUrl}
                    onChange={(e) => update('githubUrl', e.target.value)}
                    type="url"
                  />
                </div>
              </div>

              <div className={styles.stepActions}>
                <button className={styles.secondaryBtn} onClick={() => setStep(2)}>← Back</button>
                <button className={styles.primaryBtn} onClick={() => setStep(4)}>Continue →</button>
              </div>
            </div>
          )}

          {/* ── Step 4: Ready Screen ── */}
          {step === 4 && (
            <div className={styles.stepContent}>
              <div className={styles.readyScreen}>
                <div className={styles.readyOrb}>
                  <div className={styles.orbRing} />
                  <div className={styles.orbRing} style={{ animationDelay: '-0.5s' }} />
                  <div className={styles.orbRing} style={{ animationDelay: '-1s' }} />
                  <span className={styles.orbIcon}>🎤</span>
                </div>

                <h2 className={styles.readyTitle}>Your interview is ready</h2>

                <div className={styles.summaryCard}>
                  <div className={styles.summaryRow}>
                    <span>Role</span>
                    <strong>{finalRole}</strong>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Company Type</span>
                    <strong>{COMPANY_TYPES.find((c) => c.id === config.companyType)?.label}</strong>
                  </div>
                  {config.company && (
                    <div className={styles.summaryRow}>
                      <span>Company</span>
                      <strong>{config.company}</strong>
                    </div>
                  )}
                  <div className={styles.summaryRow}>
                    <span>Experience</span>
                    <strong>{EXPERIENCE_LEVELS.find((e) => e.id === config.experienceLevel)?.label}</strong>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Interview Type</span>
                    <strong>{INTERVIEW_TYPES.find((t) => t.id === config.interviewType)?.label}</strong>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Duration</span>
                    <strong>{config.durationMinutes} minutes</strong>
                  </div>
                  {config.resumeSummary && (
                    <div className={styles.summaryRow}>
                      <span>Context</span>
                      <strong>✅ Resume added</strong>
                    </div>
                  )}
                </div>

                <div className={styles.tipsBox}>
                  <h4>📋 Before you start</h4>
                  <ul>
                    <li>Find a quiet room with minimal background noise</li>
                    <li>Use a headset or headphones for best experience</li>
                    <li>Allow microphone access when prompted</li>
                    <li>Speak clearly at a comfortable pace</li>
                    <li>You can mute yourself if you need to think</li>
                  </ul>
                </div>

                <div className={styles.readyActions}>
                  <button className={styles.secondaryBtn} onClick={() => setStep(3)}>← Edit</button>
                  <button
                    className={`${styles.startBtn} ${isStarting ? styles.startBtnLoading : ''}`}
                    onClick={handleStartInterview}
                    disabled={isStarting}
                    id="start-interview-btn"
                  >
                    {isStarting ? (
                      <>
                        <span className={styles.spinner} />
                        Setting up your interview...
                      </>
                    ) : (
                      <>🎤 Start Interview</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
