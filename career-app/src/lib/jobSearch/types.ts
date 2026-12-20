export type LanguageEntry = {
  language: string;
  level: string;
};

export type ExperienceEntry = {
  role: string;
  company: string;
  duration: string;
  location?: string;
  highlights: string[];
};

export type EducationEntry = {
  degree: string;
  institution: string;
  year: string;
  details?: string;
};

export type ProjectEntry = {
  name: string;
  description: string;
  techStack: string[];
  link?: string;
};

export interface CandidateProfile {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  headline: string;
  summary: string;
  workAuthorization: string; // e.g., "India: Citizen (no sponsorship needed)"
  permitLimits: string; // e.g., "" or "UK: 20 hrs/week term-time until 2027-06"
  languages: LanguageEntry[];
  primarySkills: string[];
  secondarySkills: string[];
  toolsAndCloud: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  careerGoals: string[];
  energizingTasks: string[];
  drainingTasks: string[];
  dealBreakers: string[];
  targetRoles: string[];
  targetLocations: string[];
  rawResumeText: string;
  updatedAt: string;
}

export interface PostingGuardFindings {
  hiddenBlocksRemoved: number;
  hiddenBlockExcerpts: string[];
  invisibleCharsRemoved: Record<string, number>;
  invisibleTextDecoded: string[];
  instructionShapedLines: string[];
  hiddenUrls: string[];
  mixedScriptWords: string[];
}

export interface PostingGuardResult {
  verdict: 'clean' | 'warning' | 'refused';
  summary: string;
  cleanedText: string;
  findings: PostingGuardFindings;
}

export interface SourceHostResult {
  category: 'portal_board' | 'official_ats' | 'unverified' | 'pasted_text';
  hostname: string;
  label: string;
  warning: boolean;
  message: string;
}

export interface ParsedPostingMeta {
  company: string;
  role: string;
  location: string;
  deadline: string;
  language: string;
  jobId: string;
  sourceUrl: string;
}

export interface GateCheck {
  status: 'PASS' | 'FLAG' | 'FAIL' | 'UNVERIFIED' | 'SKIPPED';
  note: string;
  quotedSource?: string;
}

export interface DimensionScore {
  score: number;
  note: string;
}

export interface JobEvaluation {
  company: string;
  role: string;
  location: string;
  deadline: string;
  language: string;
  eligibilityGate: GateCheck;
  permitTimingGate: GateCheck;
  languageGate: GateCheck;
  dimensions: {
    technicalSkills: DimensionScore;
    experienceMatch: DimensionScore;
    behavioralFit: DimensionScore;
    careerAlignment: DimensionScore;
    location: { status: 'PASS' | 'FAIL' | 'FLAG'; note: string };
  };
  overallScore: number;
  verdict: 'Strong Fit' | 'Good Fit' | 'Moderate Fit' | 'Weak Fit' | 'Poor Fit' | 'Vetoed';
  keyStrengths: string[];
  gapsToAddress: string[];
  requiredKeywords: string[];
  preferredKeywords: string[];
  recommendation: string;
  suggestCallingEmployer: boolean;
  suggestedCallQuestions: string[];
}

export interface EchoTrapItem {
  trap: 'Echo word' | 'Phrase lift' | 'Website echo';
  draftText: string;
  postingText: string;
  suggestedRewrite: string;
  status: 'rewritten' | 'your_call';
}

export interface GroundingIssue {
  document: 'cv' | 'cover_letter';
  claim: string;
  issue: string;
  resolution: string;
}

export interface ReviewerEdit {
  file: 'cv' | 'cover_letter';
  reason: 'grounding' | 'echo_trap' | 'clarity' | 'keyword' | 'tone';
  summary: string;
}

export interface OcrMeta {
  engine: 'pdf-text' | 'docx-text' | 'plain-text' | 'paddleocr' | 'gemini-vision-ocr';
  label: string;
  confidence?: number;
  pages?: number;
  charCount: number;
  fileName?: string;
  fileType?: string;
}

export interface TailoredResumeData {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  summary: string;
  skills: { category: string; items: string[] }[];
  experience: { role: string; company: string; duration: string; location?: string; bullets: string[] }[];
  projects: { name: string; description: string; techStack: string[]; link?: string }[];
  education: EducationEntry[];
  certifications: string[];
  languages: LanguageEntry[];
}

export interface TailoredApplication {
  cvMarkdown: string;
  cvLatex: string;
  structuredResume: TailoredResumeData;
  coverLetterSubject: string;
  coverLetterText: string;
  coverLetterLatex: string;
  reviewerNotes: string[];
  editsApplied: ReviewerEdit[];
  echoTraps: EchoTrapItem[];
  groundingIssues: GroundingIssue[];
  stretchFlags: string[];
  styleViolationsFixed: string[];
  atsCheck: AtsCheckResult;
  generatedAt: string;
}

export interface AtsCheckResult {
  score: number;
  contactChecks: {
    name: boolean;
    email: boolean;
    phone: boolean;
    location: boolean;
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  preferredMatched: string[];
  preferredMissing: string[];
  notes: string[];
}

export interface RankedJobItem {
  id: string;
  company: string;
  role: string;
  location: string;
  deadline: string;
  url?: string;
  rawText: string;
  overallScore: number;
  verdict: JobEvaluation['verdict'];
  eligibilityStatus: GateCheck['status'];
  languageStatus: GateCheck['status'];
  locationStatus: 'PASS' | 'FAIL' | 'FLAG';
  vetoed: boolean;
  vetoReason?: string;
  strengths: string[];
  gaps: string[];
  urgencyFlag?: string;
}

export interface StarExample {
  question: string;
  category: 'Behavioral' | 'Technical' | 'Role-Specific' | 'Culture' | 'Gap Bridge';
  situation: string;
  task: string;
  action: string;
  result: string;
  isGapBridge: boolean;
}

export interface InterviewPrepPack {
  company: string;
  role: string;
  stage: string;
  roleFocus: string;
  companyTalkingPoints: string[];
  starExamples: StarExample[];
  technicalTopics: string[];
  gapBridges: { gap: string; honestBridge: string }[];
  questionsToAsk: string[];
  redFlagsToWatch: string[];
}

export interface SkillGapEntry {
  skill: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  type: 'hard' | 'domain' | 'soft' | 'tooling' | 'credential';
  gapSource: string;
  weightScore: number;
  studyDirection: string;
  estimatedHours: string;
  theme: string;
  recommendedResources: { title: string; type: string; reason: string; searchQuery: string }[];
}

export interface UpskillReport {
  mode: 'targeted' | 'aggregate';
  targetLabel: string;
  analyzedCount: number;
  skippedVetoedCount: number;
  gaps: SkillGapEntry[];
  summary: string;
  generatedAt: string;
}

export type ApplicationStatus =
  | 'Drafted'
  | 'Active'
  | 'Interview'
  | 'Offer'
  | 'Hired'
  | 'Rejected/Closed';

export interface TrackedApplication {
  id: string;
  date: string; // YYYY-MM-DD
  company: string;
  role: string;
  location: string;
  sector?: string;
  channel: string;
  status: ApplicationStatus;
  fitScore: number;
  verdict: string;
  deadline?: string;
  sourceUrl?: string;
  notes: string;
  lastUpdated: string; // ISO date
  followUpDraft?: string;
  gaps?: string[];
  postingSnippet?: string;
  cvMarkdown?: string;
  coverLetterText?: string;
}

