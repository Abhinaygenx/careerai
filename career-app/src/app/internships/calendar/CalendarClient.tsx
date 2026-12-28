'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { buildAuthUrl, persistReturnPath } from '@/lib/safeRedirect.mjs';
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Bookmark,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Flag,
  HelpCircle,
  LayoutList,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { BatchYear, EmploymentType, ExperienceLevel, Internship, OpportunityKind, WorkMode } from '@/lib/internships';
import {
  classifyApplyLink,
  computeListingAgeAndFlags,
  evaluateEligibility,
  hasSeniorTitle,
  matchesJobSearch,
  migrateTrackerMap,
  rankAndSpreadRoles,
} from '@/lib/jobNormalizer.mjs';
import type { TrackerEntry, TrackerStatus } from '@/lib/jobNormalizer.mjs';
import { fetchSnapshotWithTimeout } from '@/lib/snapshotLoader.mjs';
import FilterDropdown, { DropdownOption, MultiFilterDropdown } from './FilterDropdown';
import styles from './JobCalendar.module.css';

type PrimaryTab = 'internships' | 'fresher' | 'unspecified' | 'all';
type KindFilter = 'All' | 'Job' | 'Internship' | 'New Grad' | 'Saved';
type TrackerSubFilter = 'All' | TrackerStatus | 'due';
type CategoryFilter = 'All' | 'Tech' | 'Finance' | 'Design' | 'Marketing';
type WorkModeFilter = 'All' | WorkMode;
type EmploymentTypeFilter = 'All' | EmploymentType;
type ExpFilter = 'All' | 'entry' | ExperienceLevel;
type WindowFilter = 'All' | 'today' | '3d' | '7d' | '30d' | 'has-deadline';
type SortOption = 'best' | 'live-first' | 'newest' | 'deadline' | 'remote-first' | 'company';

const TRACKER_STATUSES: TrackerStatus[] = ['Saved', 'Applied', 'Test', 'Interview', 'Offer', 'Rejected'];

interface CalendarClientProps {
  initialInternships: Internship[];
  initialMonth: string;
  isIndia: boolean;
  initialSyncedAt?: string;
  initialLiveCount?: number;
  initialSources?: string[];
  initialCompanyCount?: number;
  initialTotalCount?: number;
  initialDirectAtsCount?: number;
  initialAlertsAvailable?: boolean;
}

const SAVED_STORAGE_KEY = 'cs_job_calendar_saved_v1';
const TRACKER_V2_KEY = 'cs_job_tracker_v2';
const ELIGIBILITY_KEY = 'cs_job_eligibility_v1';
const PREFILL_STORAGE_KEY = 'cs_job_search_prefill';

const DIRECT_ATS_SOURCES = new Set(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters']);

const DEGREE_OPTIONS: DropdownOption[] = [
  { value: '', label: 'Any degree' },
  { value: 'B.Tech CS', label: 'B.Tech CS / CSE' },
  { value: 'B.Tech / B.E.', label: 'B.Tech / B.E. (IT / ECE / All)' },
  { value: 'BCA', label: 'BCA' },
  { value: 'MCA', label: 'MCA' },
  { value: 'B.Sc CS', label: 'B.Sc CS / IT' },
  { value: 'M.Sc CS', label: 'M.Sc CS / Data Science' },
  { value: 'M.Tech', label: 'M.Tech' },
  { value: 'MBA', label: 'MBA' },
  { value: 'BBA', label: 'BBA' },
  { value: 'B.Com', label: 'B.Com' },
  { value: 'CA / CFA', label: 'CA / CFA' },
  { value: 'B.Des', label: 'B.Des / Design' },
  { value: 'Any Graduate', label: 'Other / Any Graduate' },
];

const SKILL_OPTIONS: DropdownOption[] = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'C++', 'Go',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka',
  'React', 'Next.js', 'Node.js', 'Angular', 'Vue', 'Django',
  'Flask', 'FastAPI', 'Spring Boot', 'GraphQL', 'REST API',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform',
  'Linux', 'Git', 'PyTorch', 'TensorFlow', 'Machine Learning',
  'Deep Learning', 'NLP', 'Pandas', 'NumPy', 'Spark', 'Airflow',
  'Tableau', 'Power BI', 'Excel', 'Figma', 'Flutter', 'Kotlin',
  'Swift', 'Android', 'iOS', 'SAP', 'Salesforce', 'Cybersecurity',
].map((skill) => ({ value: skill, label: skill }));

function formatIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function escapeIcsText(val: string): string {
  return (val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function hasRealDeadline(item: Internship): boolean {
  return Boolean(item.deadline && !item.isDeadlineEstimated && !isNaN(new Date(item.deadline).getTime()));
}

function getCalendarEventDate(item: Internship): { date: Date; kind: 'Deadline' | 'Posted' } | null {
  if (hasRealDeadline(item)) {
    return { date: new Date(item.deadline as string), kind: 'Deadline' };
  }
  if (item.postedAt) {
    const p = new Date(item.postedAt);
    if (!isNaN(p.getTime())) return { date: p, kind: 'Posted' };
  }
  return null;
}

function downloadFollowUpIcs(item: Internship, entry: TrackerEntry) {
  if (!entry.followUpDate) return;
  const start = new Date(`${entry.followUpDate}T00:00:00.000Z`);
  if (isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const uid = `followup-${item.id}@careerstart.in`;
  const nowStamp = `${formatIcsDate(new Date())}T000000Z`;
  const desc = [
    `Status: ${entry.status}`,
    entry.note ? `Note: ${entry.note}` : null,
    `Apply link: ${item.applyUrl}`,
    'Follow-up reminder from careerstart.in Job Calendar',
  ]
    .filter(Boolean)
    .join('\n');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//careerstart.in//Job Calendar Follow-Up//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${formatIcsDate(start)}`,
    `DTEND;VALUE=DATE:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(`Follow up (${entry.status}): ${item.title} - ${item.company}`)}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    `URL:${item.applyUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `followup-${item.company.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function isFollowUpDue(dateStr?: string): boolean {
  if (!dateStr) return false;
  const todayStr = new Date().toISOString().split('T')[0];
  return dateStr <= todayStr;
}

function downloadIcsFile(item: Internship) {
  const realDeadline = hasRealDeadline(item);
  const start = realDeadline
    ? new Date(item.deadline as string)
    : item.postedAt && !isNaN(new Date(item.postedAt).getTime())
      ? new Date(item.postedAt)
      : new Date();
  const validStart = isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + 24 * 60 * 60 * 1000);
  const uid = `${item.id}@careerstart.in`;
  const nowStamp = `${formatIcsDate(new Date())}T000000Z`;
  const summaryLabel = realDeadline
    ? `Deadline: ${item.title} - ${item.company}`
    : `Check posting (no deadline listed): ${item.title} - ${item.company}`;
  const description = [
    `Role: ${item.title} at ${item.company}`,
    `Category: ${item.opportunityType || 'Job'} (${item.type})`,
    `Employment Type: ${item.employmentType || 'Not specified'}`,
    `Work Mode: ${item.workMode || 'Not specified'}`,
    `Location: ${item.location || 'Not specified'}`,
    `Pay: ${item.stipend || 'Not disclosed'}`,
    `Deadline: ${realDeadline ? formatShortDate(item.deadline as string) : 'Not disclosed by source'}`,
    `Posted on: ${item.postedAt ? formatShortDate(item.postedAt) : 'Posting date unknown'}`,
    `Last verified: ${item.lastVerifiedAt ? formatShortDate(item.lastVerifiedAt) : 'Not specified'}`,
    `Apply: ${item.applyUrl}`,
    'Tracked on careerstart.in Job Calendar',
  ].join('\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//careerstart.in//Job Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${formatIcsDate(validStart)}`,
    `DTEND;VALUE=DATE:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(summaryLabel)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${item.applyUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${item.company.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${item.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getInitials(company: string): string {
  const parts = (company || 'CS').trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

function getTagClass(kind?: OpportunityKind): string {
  if (kind === 'Job') return styles.tagJob;
  if (kind === 'New Grad') return styles.tagNewGrad;
  return styles.tagInternship;
}

function getChipClass(kind?: OpportunityKind): string {
  if (kind === 'Job') return styles.chipJob;
  if (kind === 'New Grad') return styles.chipNewGrad;
  return styles.chipInternship;
}

function formatShortDate(iso?: string | Date | null): string {
  if (!iso) return 'Not specified';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Not specified';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatCompactDate(iso?: string | Date | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatSyncedTime(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Just now';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function CalendarClient({
  initialInternships,
  initialMonth,
  isIndia,
  initialSyncedAt,
  initialLiveCount,
  initialSources,
  initialCompanyCount,
  initialTotalCount,
  initialDirectAtsCount,
  initialAlertsAvailable = false,
}: CalendarClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading, sendVerificationEmail, refreshUser } = useAuth();

  const [isIndiaMode, setIsIndiaMode] = useState(isIndia);
  const [items, setItems] = useState<Internship[]>(initialInternships);
  const [syncedAt, setSyncedAt] = useState<string | undefined>(initialSyncedAt);
  const [liveCount, setLiveCount] = useState<number>(
    initialLiveCount ?? initialInternships.filter((i) => i.sourceBadge === 'Live').length
  );
  const [companyCount, setCompanyCount] = useState<number>(initialCompanyCount ?? 75);
  const [snapshotHydrated, setSnapshotHydrated] = useState<boolean>(false);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>(initialSources ?? []);
  const [loading, setLoading] = useState(false);

  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const [y, m] = initialMonth.split('-');
    return new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  });

  // View Mode: 3-column Master-Detail Board (default) | Month Calendar Grid
  const [viewMode, setViewMode] = useState<'board' | 'calendar'>(() => {
    const v = searchParams.get('view');
    if (v === 'calendar') return 'calendar';
    return 'board';
  });

  // Primary default view tabs — opens on Internships by default ("All" must NOT be the default tab)
  const [activeTab, setActiveTab] = useState<PrimaryTab>(() => {
    const tab = searchParams.get('tab');
    if (tab === 'fresher') return 'fresher';
    if (tab === 'unspecified') return 'unspecified';
    if (tab === 'all') return 'all';
    return 'internships';
  });

  // Filters
  const [kindFilter, setKindFilter] = useState<KindFilter>(() => {
    const t = searchParams.get('type');
    if (t === 'job') return 'Job';
    if (t === 'internship') return 'Internship';
    if (t === 'new-grad') return 'New Grad';
    if (t === 'saved') return 'Saved';
    return 'All';
  });
  const [batchFilter, setBatchFilter] = useState<'All' | BatchYear>(() => {
    const b = searchParams.get('batch');
    if (b === '2024' || b === '2025' || b === '2026' || b === '2027' || b === '2028' || b === '2029' || b === '2030') return b;
    return 'All';
  });
  // Secondary rail experience filter (defaults to All so the top primary tab controls Internships / Fresher / Unspecified)
  const [expFilter, setExpFilter] = useState<ExpFilter>(() => {
    const e = searchParams.get('exp');
    if (e === 'entry' || e === 'fresher') return 'entry';
    if (e === '1-3') return '1–3 yrs';
    if (e === '3+') return '3+ yrs';
    if (e === 'unspecified') return 'Not specified';
    return 'All';
  });
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(() => {
    const c = searchParams.get('cat');
    if (c === 'Tech' || c === 'Finance' || c === 'Design' || c === 'Marketing') return c;
    return 'All';
  });
  const [locationFilter, setLocationFilter] = useState<string>(() => searchParams.get('loc') || 'All');
  const [sourceFilter, setSourceFilter] = useState<string>(() => searchParams.get('src') || 'All');
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>('best');

  // Separated Work Mode & Employment Type filters
  const [workModeFilter, setWorkModeFilter] = useState<WorkModeFilter>(() => {
    const m = searchParams.get('mode');
    if (m === 'Remote' || m === 'Hybrid' || m === 'On-site' || m === 'Not specified') return m;
    return 'All';
  });
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState<EmploymentTypeFilter>(() => {
    const emp = searchParams.get('emp');
    if (emp === 'Full-time' || emp === 'Part-time' || emp === 'Contract' || emp === 'Internship' || emp === 'Not specified') return emp;
    return 'All';
  });
  const [windowFilter, setWindowFilter] = useState<WindowFilter>('All');

  const [visibleCount, setVisibleCount] = useState(40);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState(false);
  const [filtersAppliedFlash, setFiltersAppliedFlash] = useState(false);
  const feedScrollRef = useRef<HTMLDivElement>(null);
  const appliedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Structured application tracker (Saved | Applied | Test | Interview | Offer | Rejected) + reminders
  const [trackerMap, setTrackerMap] = useState<Record<string, TrackerEntry>>({});
  const [trackerSubFilter, setTrackerSubFilter] = useState<TrackerSubFilter>('All');

  // "Am I eligible?" profile filter
  const [eligOpen, setEligOpen] = useState(false);
  const [eligBatch, setEligBatch] = useState('');
  const [eligDegree, setEligDegree] = useState('');
  const [eligSkills, setEligSkills] = useState('');
  const [eligCity, setEligCity] = useState('');
  const [hideUnlikely, setHideUnlikely] = useState(false);

  // Opt-in Daily Digest modal — button shows immediately from SSR config; never auto-opens on normal visits
  const [alertsAvailable, setAlertsAvailable] = useState<boolean>(Boolean(initialAlertsAvailable));
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [alertRegion, setAlertRegion] = useState<'India' | 'Global'>(isIndia ? 'India' : 'Global');
  const [alertLevel, setAlertLevel] = useState<string>('Interns & 0–1 yr');
  const [alertBatch, setAlertBatch] = useState<string>('');
  const [alertWorkMode, setAlertWorkMode] = useState<string>('All');
  const [alertConsent, setAlertConsent] = useState(false);
  const [alertLoadingPrefs, setAlertLoadingPrefs] = useState(false);
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertUnsubscribing, setAlertUnsubscribing] = useState(false);
  const [alertHasActiveSub, setAlertHasActiveSub] = useState(false);
  const [alertUnsubUrl, setAlertUnsubUrl] = useState<string | null>(null);
  const [alertResendingVerify, setAlertResendingVerify] = useState(false);
  const [alertResult, setAlertResult] = useState<{ ok: boolean; message: string } | null>(null);
  const restoredOpenAlertsRef = useRef(false);
  const pendingAlertsTapRef = useRef(false);

  // Google Calendar OAuth sync state
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [syncedIds, setSyncedIds] = useState<string[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Calendar day modal
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [modalSearch, setModalSearch] = useState('');

  // Report listing modal
  const [reportingItem, setReportingItem] = useState<Internship | null>(null);
  const [reportReason, setReportReason] = useState<string>('closed');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ text, type });
  };

  useEffect(() => {
    document.documentElement.classList.add('job-calendar-scroll');
    return () => {
      document.documentElement.classList.remove('job-calendar-scroll');
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Load tracker (with legacy migration), eligibility profile & OAuth token
  useEffect(() => {
    try {
      const legacyRaw = localStorage.getItem(SAVED_STORAGE_KEY);
      const v2Raw = localStorage.getItem(TRACKER_V2_KEY);
      const migrated = migrateTrackerMap(
        legacyRaw ? JSON.parse(legacyRaw) : null,
        v2Raw ? JSON.parse(v2Raw) : null
      );
      setTrackerMap(migrated);
      if (Object.keys(migrated).length > 0 && !v2Raw) {
        localStorage.setItem(TRACKER_V2_KEY, JSON.stringify(migrated));
      }
      const eligRaw = localStorage.getItem(ELIGIBILITY_KEY);
      if (eligRaw) {
        const ep = JSON.parse(eligRaw);
        if (typeof ep?.batch === 'string') setEligBatch(ep.batch);
        if (typeof ep?.degree === 'string') setEligDegree(ep.degree);
        if (typeof ep?.skills === 'string') setEligSkills(ep.skills);
        if (typeof ep?.city === 'string') setEligCity(ep.city);
        if (typeof ep?.hideUnlikely === 'boolean') setHideUnlikely(ep.hideUnlikely);
      }
      const added = localStorage.getItem('calendar_added_events');
      if (added) setSyncedIds(JSON.parse(added));
    } catch {
      // ignore
    }
    const token = searchParams.get('accessToken');
    if (token) {
      setAccessToken(token);
      localStorage.setItem('google_calendar_token', token);
      showToast('Google Calendar connected!', 'success');
      const cleaned = new URLSearchParams(searchParams.toString());
      cleaned.delete('accessToken');
      window.history.replaceState({}, '', cleaned.toString() ? `${pathname}?${cleaned.toString()}` : pathname);
    } else {
      const savedToken = localStorage.getItem('google_calendar_token');
      if (savedToken) setAccessToken(savedToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setIsIndiaMode(isIndia);
    setItems(initialInternships);
    if (initialSyncedAt) setSyncedAt(initialSyncedAt);
    if (typeof initialLiveCount === 'number') setLiveCount(initialLiveCount);
    if (initialSources) setSources(initialSources);
  }, [initialInternships, isIndia, initialSyncedAt, initialLiveCount, initialSources]);

  const persistTracker = (next: Record<string, TrackerEntry>) => {
    setTrackerMap(next);
    try {
      localStorage.setItem(TRACKER_V2_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        ELIGIBILITY_KEY,
        JSON.stringify({ batch: eligBatch, degree: eligDegree, skills: eligSkills, city: eligCity, hideUnlikely })
      );
    } catch {
      // ignore
    }
  }, [eligBatch, eligDegree, eligSkills, eligCity, hideUnlikely]);

  const handleToggleSave = (item: Internship) => {
    const next = { ...trackerMap };
    if (!next[item.id]) {
      next[item.id] = {
        status: 'Saved',
        updatedAt: new Date().toISOString(),
        title: item.title,
        company: item.company,
        applyUrl: item.applyUrl,
      };
      showToast(`Saved ${item.company}`, 'success');
    } else {
      delete next[item.id];
      showToast('Removed from tracker', 'info');
    }
    persistTracker(next);
  };

  const handleUpdateTracker = (item: Internship, patch: Partial<TrackerEntry>) => {
    const existing = trackerMap[item.id];
    const nextEntry: TrackerEntry = {
      status: existing?.status || 'Saved',
      updatedAt: new Date().toISOString(),
      followUpDate: existing?.followUpDate,
      note: existing?.note,
      title: item.title,
      company: item.company,
      applyUrl: item.applyUrl,
      ...patch,
    };
    persistTracker({ ...trackerMap, [item.id]: nextEntry });
  };

  const eligibilityProfile = useMemo(
    () => ({ batch: eligBatch, degree: eligDegree, skills: eligSkills, city: eligCity }),
    [eligBatch, eligDegree, eligSkills, eligCity]
  );

  const hasEligibilityProfile = Boolean(eligBatch || eligDegree.trim() || eligSkills.trim() || eligCity.trim());

  const dueReminderCount = useMemo(
    () => Object.values(trackerMap).filter((t) => isFollowUpDue(t.followUpDate)).length,
    [trackerMap]
  );

  const handleTailorCv = (item: Internship) => {
    try {
      localStorage.setItem(
        PREFILL_STORAGE_KEY,
        JSON.stringify({
          title: item.title,
          company: item.company,
          url: item.applyUrl,
          location: item.location || '',
          type: item.opportunityType || 'Job',
        })
      );
    } catch {
      // ignore
    }
    router.push('/job-search');
  };

  const formatMonthParam = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

  const handleGoogleSync = async (item: Internship) => {
    if (!accessToken) {
      window.location.href = `/api/auth/google?month=${formatMonthParam(currentDate)}&india=${isIndiaMode}`;
      return;
    }
    setSyncingId(item.id);
    try {
      const res = await fetch('/api/calendar/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ internship: item, accessToken }),
      });
      if (!res.ok) throw new Error('Sync failed');
      const next = [...new Set([...syncedIds, item.id])];
      setSyncedIds(next);
      localStorage.setItem('calendar_added_events', JSON.stringify(next));
      showToast(`Added ${item.company} to Google Calendar`, 'success');
    } catch {
      showToast('Reconnect Google Calendar to sync.', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  // Hydrate full CDN snapshot on mount with AbortController timeout and honest error/Retry state
  const loadSnapshotFromCdn = async (india: boolean, silent = false) => {
    if (!silent) setLoading(true);
    setSnapshotError(null);
    const listUrl = india ? '/data/jobs-india.json' : '/data/jobs-global.json';
    try {
      const [listResult, metaRes] = await Promise.all([
        fetchSnapshotWithTimeout<Internship>(listUrl, { timeoutMs: 12000 }),
        fetch('/data/jobs-meta.json').catch(() => null),
      ]);
      if (!listResult.ok) {
        setSnapshotError(listResult.error);
        return false;
      }
      const fullList = listResult.data;
      setItems(fullList);
      setLiveCount(fullList.filter((i) => i.sourceBadge === 'Live').length);
      setSources(Array.from(new Set(fullList.map((i) => i.source || 'Official Portal'))));
      setSnapshotHydrated(true);
      setSnapshotError(null);
      if (metaRes && metaRes.ok) {
        const meta = await metaRes.json();
        if (meta?.syncedAt) setSyncedAt(meta.syncedAt);
        if (typeof meta?.companyCount === 'number') setCompanyCount(meta.companyCount);
      }
      return true;
    } catch {
      setSnapshotError('Could not load the full job list. Please check your connection and retry.');
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshotFromCdn(isIndiaMode, true);
    fetch('/api/internships/alerts')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.available === 'boolean') setAlertsAvailable(d.available);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchMonth = async (targetDate: Date, india: boolean, forceRefresh = false) => {
    const now = new Date();
    const isCurrentMonthTarget =
      targetDate.getFullYear() === now.getFullYear() && targetDate.getMonth() === now.getMonth();

    // Instant CDN load for current month (unless user explicitly clicked Refresh)
    if (!forceRefresh && isCurrentMonthTarget) {
      const ok = await loadSnapshotFromCdn(india, false);
      if (ok) return;
    }

    setLoading(true);
    const m = formatMonthParam(targetDate);
    try {
      const res = await fetch(
        `/api/internships?month=${m}&india=${india}&meta=1${forceRefresh ? '&refresh=1' : ''}`,
        { cache: 'no-store' }
      );
      if (!res.ok) throw new Error('Feed error');
      const data = await res.json();
      const nextItems = Array.isArray(data) ? data : data.items || [];
      setItems(nextItems);
      setSyncedAt(data.syncedAt || new Date().toISOString());
      setLiveCount(
        typeof data.liveCount === 'number'
          ? data.liveCount
          : nextItems.filter((i: Internship) => i.sourceBadge === 'Live').length
      );
      if (typeof data.companyCount === 'number') setCompanyCount(data.companyCount);
      if (Array.isArray(data.sources)) setSources(data.sources);
      setSnapshotHydrated(true);
      setVisibleCount(40);
      showToast(`Synced ${nextItems.length.toLocaleString()} roles`, 'success');
    } catch {
      showToast('Could not refresh feed right now.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegionChange = (india: boolean) => {
    if (india === isIndiaMode) return;
    setIsIndiaMode(india);
    setLocationFilter('All');
    setSourceFilter('All');
    setSelectedId(null);
    setSelectedDay(null);
    setVisibleCount(40);
    // Keep URL in sync so refresh/share preserves exact region
    const nextParams = new URLSearchParams(searchParams.toString());
    if (india) {
      nextParams.delete('india');
    } else {
      nextParams.set('india', 'false');
    }
    nextParams.delete('loc');
    nextParams.delete('src');
    const qs = nextParams.toString();
    window.history.replaceState({}, '', qs ? `${pathname}?${qs}` : pathname);
    fetchMonth(currentDate, india);
  };

  const handleMonthShift = (delta: number) => {
    const next = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
    setCurrentDate(next);
    setSelectedDay(null);
    setWindowFilter('All');
    if (!snapshotHydrated) {
      fetchMonth(next, isIndiaMode);
    }
  };

  const buildCalendarUrl = useCallback(
    (includeOpenAlerts = false) => {
      const params = new URLSearchParams();
      params.set('month', formatMonthParam(currentDate));
      params.set('tab', activeTab);
      if (!isIndiaMode) params.set('india', 'false');
      if (kindFilter !== 'All') {
        params.set('type', kindFilter === 'New Grad' ? 'new-grad' : kindFilter.toLowerCase());
      }
      if (batchFilter !== 'All') params.set('batch', batchFilter);
      if (expFilter !== 'All') {
        params.set(
          'exp',
          expFilter === 'entry'
            ? 'entry'
            : expFilter === 'Fresher / 0–1 yr'
              ? 'fresher'
              : expFilter === '1–3 yrs'
                ? '1-3'
                : expFilter === '3+ yrs'
                  ? '3+'
                  : 'unspecified'
        );
      }
      if (categoryFilter !== 'All') params.set('cat', categoryFilter);
      if (locationFilter !== 'All') params.set('loc', locationFilter);
      if (sourceFilter !== 'All') params.set('src', sourceFilter);
      if (workModeFilter !== 'All') params.set('mode', workModeFilter);
      if (employmentTypeFilter !== 'All') params.set('emp', employmentTypeFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      params.set('view', viewMode);
      if (includeOpenAlerts) params.set('openAlerts', '1');
      const qs = params.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [
      currentDate,
      activeTab,
      isIndiaMode,
      kindFilter,
      batchFilter,
      expFilter,
      categoryFilter,
      locationFilter,
      sourceFilter,
      workModeFilter,
      employmentTypeFilter,
      searchQuery,
      viewMode,
      pathname,
    ]
  );

  const handleShareView = async () => {
    const shareUrl = `${window.location.origin}${buildCalendarUrl(false)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable Job Calendar link copied!', 'success');
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  const clearAllFilters = () => {
    setActiveTab('internships');
    setKindFilter('All');
    setBatchFilter('All');
    setExpFilter('All');
    setCategoryFilter('All');
    setWorkModeFilter('All');
    setEmploymentTypeFilter('All');
    setWindowFilter('All');
    setLocationFilter('All');
    setSourceFilter('All');
    setSearchQuery('');
    setHideUnlikely(false);
    setVisibleCount(40);
  };

  // Only hide entries whose REAL employer deadline has already ended
  const activeItems = useMemo(() => {
    const nowLocal = new Date();
    const startOfTodayLocal = new Date(
      nowLocal.getFullYear(),
      nowLocal.getMonth(),
      nowLocal.getDate()
    ).getTime();
    return items.filter((item) => {
      if (hasRealDeadline(item)) {
        const d = new Date(item.deadline as string);
        const itemDayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        if (itemDayStart < startOfTodayLocal) return false;
      }
      return true;
    });
  }, [items]);

  const directAtsCount = useMemo(
    () => activeItems.filter((i) => i.source && DIRECT_ATS_SOURCES.has(i.source)).length,
    [activeItems]
  );

  const categoryOptions: DropdownOption[] = useMemo(() => {
    const countCat = (c: string) => activeItems.filter((i) => i.type === c).length;
    return [
      { value: 'All', label: 'All Categories', count: activeItems.length },
      { value: 'Tech', label: 'Tech', count: countCat('Tech') },
      { value: 'Finance', label: 'Finance', count: countCat('Finance') },
      { value: 'Design', label: 'Design', count: countCat('Design') },
      { value: 'Marketing', label: 'Marketing', count: countCat('Marketing') },
    ];
  }, [activeItems]);

  const extractPrimaryLocation = (raw?: string): string => {
    if (!raw) return '';
    const trimmed = raw.trim();
    if (/^remote/i.test(trimmed) || /worldwide|anywhere/i.test(trimmed)) return 'Remote';
    return trimmed.split(/[,;/]/)[0].trim();
  };

  const locationOptions: DropdownOption[] = useMemo(() => {
    const map = new Map<string, number>();
    activeItems.forEach((i) => {
      const clean = extractPrimaryLocation(i.location);
      if (clean && clean.length <= 28) map.set(clean, (map.get(clean) || 0) + 1);
    });
    return [
      { value: 'All', label: 'All Locations', count: activeItems.length },
      ...Array.from(map.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([loc, count]) => ({ value: loc, label: loc, count })),
    ];
  }, [activeItems]);

  const sourceOptions: DropdownOption[] = useMemo(() => {
    const map = new Map<string, number>();
    activeItems.forEach((i) => {
      const s = i.source || 'Official Portal';
      map.set(s, (map.get(s) || 0) + 1);
    });
    return [
      { value: 'All', label: 'All Sources', count: activeItems.length },
      ...Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([src, count]) => ({ value: src, label: src, count })),
    ];
  }, [activeItems]);

  const workModeOptions: DropdownOption[] = useMemo(() => {
    const countMode = (m: string) => activeItems.filter((i) => (i.workMode || 'Not specified') === m).length;
    return [
      { value: 'All', label: 'All Work Modes', count: activeItems.length },
      { value: 'Remote', label: 'Remote', count: countMode('Remote') },
      { value: 'Hybrid', label: 'Hybrid', count: countMode('Hybrid') },
      { value: 'On-site', label: 'On-site', count: countMode('On-site') },
      { value: 'Not specified', label: 'Not specified', count: countMode('Not specified') },
    ];
  }, [activeItems]);

  const employmentTypeOptions: DropdownOption[] = useMemo(() => {
    const countEmp = (e: string) => activeItems.filter((i) => (i.employmentType || 'Not specified') === e).length;
    return [
      { value: 'All', label: 'All Employment Types', count: activeItems.length },
      { value: 'Internship', label: 'Internship', count: countEmp('Internship') },
      { value: 'Full-time', label: 'Full-time', count: countEmp('Full-time') },
      { value: 'Part-time', label: 'Part-time', count: countEmp('Part-time') },
      { value: 'Contract', label: 'Contract', count: countEmp('Contract') },
      { value: 'Not specified', label: 'Not specified', count: countEmp('Not specified') },
    ];
  }, [activeItems]);

  const sortOptions: DropdownOption[] = [
    { value: 'best', label: 'India first' },
    { value: 'newest', label: 'Newest Posted' },
    { value: 'live-first', label: 'Direct ATS First' },
    { value: 'deadline', label: 'Deadline First' },
    { value: 'remote-first', label: 'Remote First' },
    { value: 'company', label: 'Company A–Z' },
  ];

  // Shared filter pass (search across role/company/skills + all rail filters) so tab counts stay accurate
  const baseFilteredItems = useMemo(() => {
    const q = searchQuery.trim();
    return activeItems.filter((item) => {
      const kind: OpportunityKind = item.opportunityType || 'Job';
      const tracked = trackerMap[item.id];
      if (kindFilter === 'Saved') {
        if (!tracked) return false;
        if (trackerSubFilter === 'due' && !isFollowUpDue(tracked.followUpDate)) return false;
        if (trackerSubFilter !== 'All' && trackerSubFilter !== 'due' && tracked.status !== trackerSubFilter) return false;
      } else if (kindFilter !== 'All' && kind !== kindFilter) {
        return false;
      }
      if (batchFilter !== 'All' && !item.batches?.includes(batchFilter)) return false;
      if (expFilter === 'entry') {
        const isEntry =
          kind === 'Internship' ||
          kind === 'New Grad' ||
          item.experienceLevel === 'Fresher / 0–1 yr';
        if (!isEntry) return false;
      } else if (expFilter !== 'All' && (item.experienceLevel || 'Not specified') !== expFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && item.type !== categoryFilter) return false;
      if (locationFilter !== 'All') {
        const primary = extractPrimaryLocation(item.location).toLowerCase();
        const full = (item.location || '').toLowerCase();
        const needle = locationFilter.toLowerCase();
        if (needle === 'remote') {
          if (item.workMode !== 'Remote' && !full.includes('remote')) return false;
        } else if (primary !== needle && !full.includes(needle)) {
          return false;
        }
      }
      if (sourceFilter !== 'All' && (item.source || 'Official Portal') !== sourceFilter) return false;
      if (workModeFilter !== 'All' && (item.workMode || 'Not specified') !== workModeFilter) return false;
      if (employmentTypeFilter !== 'All' && (item.employmentType || 'Not specified') !== employmentTypeFilter) return false;
      if (hideUnlikely && hasEligibilityProfile) {
        const elig = evaluateEligibility(item, eligibilityProfile);
        if (elig.verdict === 'unlikely') return false;
      }
      if (windowFilter === 'has-deadline') {
        if (!hasRealDeadline(item)) return false;
      } else if (windowFilter !== 'All') {
        if (!item.postedAt) return false;
        const posted = new Date(item.postedAt);
        if (isNaN(posted.getTime())) return false;
        const ageDays = (Date.now() - posted.getTime()) / 86400000;
        if (windowFilter === 'today' && ageDays > 1) return false;
        if (windowFilter === '3d' && ageDays > 3) return false;
        if (windowFilter === '7d' && ageDays > 7) return false;
        if (windowFilter === '30d' && ageDays > 30) return false;
      }
      if (q && !matchesJobSearch(item, q)) return false;
      return true;
    });
  }, [
    activeItems,
    kindFilter,
    trackerSubFilter,
    batchFilter,
    expFilter,
    categoryFilter,
    locationFilter,
    sourceFilter,
    workModeFilter,
    employmentTypeFilter,
    windowFilter,
    searchQuery,
    trackerMap,
    hideUnlikely,
    hasEligibilityProfile,
    eligibilityProfile,
  ]);

  const tabBuckets = useMemo(() => {
    const internships: Internship[] = [];
    const fresher: Internship[] = [];
    const unspecified: Internship[] = [];
    for (const item of baseFilteredItems) {
      const kind: OpportunityKind = item.opportunityType || 'Job';
      if (kind === 'Internship') {
        internships.push(item);
      } else if (kind === 'New Grad' || item.experienceLevel === 'Fresher / 0–1 yr') {
        fresher.push(item);
      } else if (
        (item.experienceLevel || 'Not specified') === 'Not specified' &&
        !hasSeniorTitle(item.raw?.title || item.title)
      ) {
        unspecified.push(item);
      }
    }
    return { internships, fresher, unspecified, all: baseFilteredItems };
  }, [baseFilteredItems]);

  const filteredItems = useMemo(() => {
    // When user clicks Saved/Tracker in left rail, show all tracked roles regardless of top tab
    const rawList =
      kindFilter === 'Saved'
        ? baseFilteredItems
        : activeTab === 'internships'
          ? tabBuckets.internships
          : activeTab === 'fresher'
            ? tabBuckets.fresher
            : activeTab === 'unspecified'
              ? tabBuckets.unspecified
              : tabBuckets.all;

    if (sortBy === 'best') {
      return rankAndSpreadRoles(rawList);
    }

    const list = [...rawList];
    const rank = (item: Internship) => {
      if (item.source && DIRECT_ATS_SOURCES.has(item.source)) return 0;
      if (item.sourceBadge === 'Live') return 1;
      if (item.sourceBadge === 'Rolling') return 2;
      return 3;
    };

    list.sort((a, b) => {
      if (sortBy === 'live-first') {
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
      } else if (sortBy === 'deadline') {
        const ad = hasRealDeadline(a) ? new Date(a.deadline as string).getTime() : Number.MAX_SAFE_INTEGER;
        const bd = hasRealDeadline(b) ? new Date(b.deadline as string).getTime() : Number.MAX_SAFE_INTEGER;
        if (ad !== bd) return ad - bd;
      } else if (sortBy === 'remote-first') {
        const ar = a.workMode === 'Remote' ? 0 : 1;
        const br = b.workMode === 'Remote' ? 0 : 1;
        if (ar !== br) return ar - br;
      } else if (sortBy === 'company') {
        return a.company.localeCompare(b.company);
      }
      const ap = a.postedAt ? new Date(a.postedAt).getTime() : 0;
      const bp = b.postedAt ? new Date(b.postedAt).getTime() : 0;
      return bp - ap;
    });

    return list;
  }, [baseFilteredItems, tabBuckets, activeTab, kindFilter, sortBy]);

  // Keep secondary list empty now that "Experience not specified" is its own first-class tab with live count
  const unspecifiedSecondaryItems: Internship[] = [];

  const combinedFeedItems = useMemo(
    () => (expFilter === 'entry' ? [...filteredItems, ...unspecifiedSecondaryItems] : filteredItems),
    [expFilter, filteredItems, unspecifiedSecondaryItems]
  );

  // Keep selected item in sync with filtered list (+ secondary section)
  const selectedIndex = useMemo(() => {
    if (combinedFeedItems.length === 0) return -1;
    const idx = selectedId ? combinedFeedItems.findIndex((i) => i.id === selectedId) : -1;
    return idx >= 0 ? idx : 0;
  }, [combinedFeedItems, selectedId]);

  const selectedItem = selectedIndex >= 0 ? combinedFeedItems[selectedIndex] : null;

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingItem) return;
    setReportSubmitting(true);
    try {
      const res = await fetch('/api/internships/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: reportingItem.id,
          title: reportingItem.title,
          company: reportingItem.company,
          applyUrl: reportingItem.applyUrl,
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || 'Could not submit report.', 'error');
        return;
      }
      setReportingItem(null);
      setReportReason('closed');
      setReportDetails('');
      showToast('Thanks — report recorded for review.', 'success');
    } catch {
      showToast('Network error while submitting report.', 'error');
    } finally {
      setReportSubmitting(false);
    }
  };

  const prefillAlertFormFromFilters = useCallback(() => {
    setAlertRegion(isIndiaMode ? 'India' : 'Global');
    setAlertLevel(expFilter === 'entry' ? 'Interns & 0–1 yr' : expFilter === 'All' ? 'Interns & 0–1 yr' : expFilter);
    setAlertBatch(eligBatch || (batchFilter !== 'All' ? batchFilter : ''));
    setAlertWorkMode(workModeFilter);
    setAlertHasActiveSub(false);
    setAlertUnsubUrl(null);
    setAlertResult(null);
  }, [isIndiaMode, expFilter, eligBatch, batchFilter, workModeFilter]);

  const loadSignedInAlertPrefs = useCallback(async () => {
    if (!user) return;
    setAlertLoadingPrefs(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/internships/alerts', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json().catch(() => null);
      if (!data) return;
      if (typeof data.available === 'boolean') setAlertsAvailable(data.available);
      // Server returns saved preferences & unsubscribeUrl ONLY when email_verified is true
      if (data.emailVerified && data.subscription) {
        const sub = data.subscription;
        setAlertRegion(sub.region === 'Global' ? 'Global' : 'India');
        setAlertLevel(sub.level || 'Interns & 0–1 yr');
        setAlertBatch(sub.batch || '');
        setAlertWorkMode(sub.workMode || 'All');
        setAlertHasActiveSub(Boolean(sub.active));
        setAlertUnsubUrl(typeof data.unsubscribeUrl === 'string' ? data.unsubscribeUrl : null);
        setAlertConsent(Boolean(sub.active));
      } else {
        setAlertHasActiveSub(false);
        setAlertUnsubUrl(null);
      }
    } catch {
      // Keep prefilled defaults on transient error
    } finally {
      setAlertLoadingPrefs(false);
    }
  }, [user]);

  const openAlertsFlow = useCallback(() => {
    if (!alertsAvailable) return;
    if (authLoading) {
      // Queue tap so slow mobile Firebase auth never silently drops the Alerts redirect
      pendingAlertsTapRef.current = true;
      showToast('Checking your sign-in status...', 'info');
      return;
    }
    if (!user) {
      const returnUrl = buildCalendarUrl(true);
      persistReturnPath(returnUrl);
      router.push(buildAuthUrl('login', returnUrl));
      return;
    }
    prefillAlertFormFromFilters();
    setAlertsModalOpen(true);
    if (user.emailVerified) {
      void loadSignedInAlertPrefs();
    }
  }, [alertsAvailable, authLoading, user, buildCalendarUrl, router, prefillAlertFormFromFilters, loadSignedInAlertPrefs]);

  // Execute any queued Alerts tap as soon as authLoading resolves
  useEffect(() => {
    if (authLoading || !pendingAlertsTapRef.current) return;
    pendingAlertsTapRef.current = false;
    if (!alertsAvailable) return;
    if (!user) {
      const returnUrl = buildCalendarUrl(true);
      persistReturnPath(returnUrl);
      router.push(buildAuthUrl('login', returnUrl));
      return;
    }
    prefillAlertFormFromFilters();
    setAlertsModalOpen(true);
    if (user.emailVerified) {
      void loadSignedInAlertPrefs();
    }
  }, [authLoading, user, alertsAvailable, buildCalendarUrl, router, prefillAlertFormFromFilters, loadSignedInAlertPrefs]);

  // Restore openAlerts=1 ONLY once after returning from sign-in; never auto-open on a normal visit
  useEffect(() => {
    if (searchParams.get('openAlerts') !== '1') return;
    if (restoredOpenAlertsRef.current) return;
    if (authLoading) return;

    restoredOpenAlertsRef.current = true;
    const cleaned = new URLSearchParams(searchParams.toString());
    cleaned.delete('openAlerts');
    window.history.replaceState({}, '', cleaned.toString() ? `${pathname}?${cleaned.toString()}` : pathname);

    if (!alertsAvailable || !user) return;
    prefillAlertFormFromFilters();
    setAlertsModalOpen(true);
    if (user.emailVerified) {
      void loadSignedInAlertPrefs();
    }
  }, [searchParams, authLoading, user, alertsAvailable, pathname, prefillAlertFormFromFilters, loadSignedInAlertPrefs]);

  const handleSubmitAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAlertsFlow();
      return;
    }
    setAlertSubmitting(true);
    setAlertResult(null);
    try {
      const idToken = await user.getIdToken();
      // NEVER send email from client state — server reads it strictly from the verified Firebase ID token
      const res = await fetch('/api/internships/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          consent: alertConsent,
          region: alertRegion === 'Global' ? 'global' : 'india',
          level: alertLevel,
          batch: alertBatch.trim(),
          workMode: alertWorkMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAlertResult({ ok: false, message: data?.error || 'Could not save alert.' });
        return;
      }
      if (data?.activated) {
        setAlertHasActiveSub(true);
        if (typeof data.unsubscribeUrl === 'string') setAlertUnsubUrl(data.unsubscribeUrl);
        setAlertResult({
          ok: true,
          message: data?.message || 'Daily job alerts are active for your verified account.',
        });
        showToast('Job alerts saved and active', 'success');
      } else {
        setAlertResult({
          ok: true,
          message:
            data?.message ||
            'Check your inbox to confirm. No changes or daily digests happen until you click the confirmation button.',
        });
        showToast('Confirmation email sent — verify your inbox', 'success');
      }
    } catch {
      setAlertResult({ ok: false, message: 'Network error. Please try again.' });
    } finally {
      setAlertSubmitting(false);
    }
  };

  const handleUnsubscribeAlerts = async () => {
    if (!user || !user.emailVerified) return;
    setAlertUnsubscribing(true);
    setAlertResult(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/internships/alerts', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAlertResult({ ok: false, message: data?.error || 'Could not unsubscribe right now.' });
        return;
      }
      setAlertHasActiveSub(false);
      setAlertUnsubUrl(null);
      setAlertConsent(false);
      setAlertResult({ ok: true, message: 'Job alerts have been turned off for your account.' });
      showToast('Unsubscribed from job alerts', 'info');
    } catch {
      setAlertResult({ ok: false, message: 'Network error. Please try again.' });
    } finally {
      setAlertUnsubscribing(false);
    }
  };

  const handleResendAccountVerification = async () => {
    setAlertResendingVerify(true);
    try {
      await sendVerificationEmail(buildCalendarUrl(true));
      setAlertResult({
        ok: true,
        message: 'Verification email sent. Open the link in your inbox, then click Refresh status below.',
      });
    } catch {
      setAlertResult({ ok: false, message: 'Could not send verification email right now.' });
    } finally {
      setAlertResendingVerify(false);
    }
  };

  const handleRefreshAccountVerification = async () => {
    const refreshed = await refreshUser();
    if (refreshed?.emailVerified) {
      setAlertResult({ ok: true, message: 'Email verified! Loading your saved preferences...' });
      await loadSignedInAlertPrefs();
    } else {
      setAlertResult({ ok: false, message: 'Email is not verified yet. Please click the link in your inbox.' });
    }
  };

  // Keyboard shortcuts: Escape closes modals, Up/Down cycles selected row in Board View
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDay(null);
        setMobileDrawerOpen(false);
        setFiltersDrawerOpen(false);
        setReportingItem(null);
        setAlertsModalOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (viewMode !== 'board' || tag === 'INPUT' || tag === 'TEXTAREA' || filteredItems.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = Math.min(filteredItems.length - 1, selectedIndex + 1);
        setSelectedId(filteredItems[nextIdx].id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = Math.max(0, selectedIndex - 1);
        setSelectedId(filteredItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, filteredItems, selectedIndex]);

  // Calendar grid helpers
  const year = currentDate.getFullYear();
  const monthIdx = currentDate.getMonth();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIdx;

  const itemsByDay = useMemo(() => {
    const map: Record<number, Array<{ item: Internship; dateKind: 'Deadline' | 'Posted' }>> = {};
    for (const item of filteredItems) {
      const ev = getCalendarEventDate(item);
      if (!ev) continue;
      const d = ev.date;
      if (d.getFullYear() === year && d.getMonth() === monthIdx) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push({ item, dateKind: ev.kind });
      }
    }
    return map;
  }, [filteredItems, year, monthIdx]);

  const calendarMonthStats = useMemo(() => {
    const datedInMonth = Object.values(itemsByDay).reduce((sum, arr) => sum + arr.length, 0);
    const undatedCount = filteredItems.filter((item) => !getCalendarEventDate(item)).length;

    const findBestMonth = (list: Internship[]) => {
      const counts = new Map<string, { year: number; monthIdx: number; count: number }>();
      for (const item of list) {
        const ev = getCalendarEventDate(item);
        if (!ev) continue;
        const y = ev.date.getFullYear();
        const m = ev.date.getMonth();
        const key = `${y}-${String(m + 1).padStart(2, '0')}`;
        const prev = counts.get(key);
        if (prev) prev.count += 1;
        else counts.set(key, { year: y, monthIdx: m, count: 1 });
      }
      // Prefer the most recent month that has roles
      const entries = Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
      return entries[0]?.[1] || null;
    };

    const bestFiltered = datedInMonth === 0 ? findBestMonth(filteredItems) : null;
    const bestAll = datedInMonth === 0 && !bestFiltered ? findBestMonth(activeItems) : null;

    return { datedInMonth, undatedCount, bestFiltered, bestAll };
  }, [itemsByDay, filteredItems, activeItems]);

  const selectedDayItems = useMemo(() => {
    if (selectedDay === null) return [];
    const list = itemsByDay[selectedDay] || [];
    const q = modalSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(({ item: i }) => `${i.title} ${i.company} ${i.location || ''}`.toLowerCase().includes(q));
  }, [selectedDay, itemsByDay, modalSearch]);

  const renderDetailsContent = (item: Internship) => {
    const kind: OpportunityKind = item.opportunityType || 'Job';
    const isDirect = Boolean(item.source && DIRECT_ATS_SOURCES.has(item.source));
    const tracked = trackerMap[item.id];
    const isSynced = syncedIds.includes(item.id);
    const realDeadline = hasRealDeadline(item);
    const ageFlags = computeListingAgeAndFlags(item);
    const elig = hasEligibilityProfile ? evaluateEligibility(item, eligibilityProfile) : null;

    return (
      <>
        <div className={styles.detailsHead}>
          <div className={`${styles.monogram} ${styles.monogramLg}`}>{getInitials(item.company)}</div>
          <div style={{ minWidth: 0 }}>
            <h2 className={styles.detailsTitle}>{item.title}</h2>
            <div className={styles.detailsCompany}>{item.company}</div>
          </div>
        </div>

        <div className={styles.calloutBox}>
          {isDirect
            ? `Direct official ATS listing via ${item.source}. Apply straight on ${item.company}'s careers page — zero middlemen or duplicate redirects.`
            : item.sourceBadge === 'Live'
              ? `Live opening pulled directly from ${item.source}. Apply early as active listings close once filled.`
              : 'Official career portal listing. Confirm exact requirements and closing date directly on the employer site.'}
        </div>

        {ageFlags.statusNote && (
          <div className={styles.neutralNotice} role="note">
            {ageFlags.statusNote}
          </div>
        )}

        {elig && elig.verdict !== 'none' && (
          <div className={styles.eligCard} role="region" aria-label="Eligibility check">
            <div className={styles.eligCardHead}>
              <span className={styles.filterLabel}>Am I eligible?</span>
              <span
                className={`${styles.tag} ${elig.verdict === 'likely-match'
                  ? styles.eligMatch
                  : elig.verdict === 'unlikely'
                    ? styles.eligMismatch
                    : styles.tagNeutralFlag
                  }`}
              >
                {elig.verdict === 'likely-match'
                  ? 'Looks like a match'
                  : elig.verdict === 'unlikely'
                    ? 'Likely mismatch'
                    : 'Needs check'}
              </span>
            </div>
            <ul className={styles.eligReasonList}>
              {elig.reasons.map((r) => (
                <li key={r.key} className={styles.eligReasonItem}>
                  {r.status === 'match' ? (
                    <CheckCircle2 size={13} className={styles.eligIconMatch} />
                  ) : r.status === 'mismatch' ? (
                    <AlertCircle size={13} className={styles.eligIconMismatch} />
                  ) : (
                    <HelpCircle size={13} className={styles.eligIconUnclear} />
                  )}
                  <span>{r.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.metaTable}>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Category</span>
            <span className={styles.metaVal}>{kind} · {item.type}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Employment Type</span>
            <span className={styles.metaVal}>{item.employmentType || 'Not specified'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Work Mode</span>
            <span className={styles.metaVal}>{item.workMode || 'Not specified'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Experience</span>
            <span className={styles.metaVal}>
              {item.experienceDetail && item.experienceDetail !== item.experienceLevel
                ? `${item.experienceLevel} (${item.experienceDetail})`
                : item.experienceLevel || 'Not specified'}
            </span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Batch</span>
            <span className={styles.metaVal}>
              {item.batches && item.batches.length > 0 ? item.batches.join(', ') : 'Not specified'}
            </span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Location</span>
            <span className={styles.metaVal}>{item.location || 'Not specified'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Pay</span>
            <span className={styles.metaVal}>{item.stipend || 'Not disclosed'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Source</span>
            <span className={styles.metaVal}>{item.source || 'Official Portal'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Source link</span>
            <span className={styles.metaVal}>
              {item.linkKind || classifyApplyLink(item.applyUrl, item.source, item.company)}
            </span>
          </div>
          {item.skills && item.skills.length > 0 && (
            <div className={styles.metaLine}>
              <span className={styles.metaKey}>Skills listed</span>
              <span className={styles.metaVal}>{item.skills.join(', ')}</span>
            </div>
          )}
          {realDeadline && (
            <div className={styles.metaLine}>
              <span className={styles.metaKey}>Deadline</span>
              <span className={styles.metaVal}>{formatShortDate(item.deadline)}</span>
            </div>
          )}
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Posted on</span>
            <span className={styles.metaVal}>
              {item.postedAt ? (
                <>
                  {formatShortDate(item.postedAt)}
                  {ageFlags.ageDays !== null ? ` (${ageFlags.ageLabel})` : ''}
                </>
              ) : (
                'Posting date unknown'
              )}
            </span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>
              {item.linkCheckedAt ? 'Verified' : 'Seen in feed'}
            </span>
            <span className={styles.metaVal}>
              {formatShortDate(item.linkCheckedAt || item.lastVerifiedAt)}
            </span>
          </div>
        </div>

        <div className={styles.detailsActions}>
          <a
            href={item.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.applyCta}
          >
            Apply on Official Site <ExternalLink size={14} />
          </a>

          <div className={styles.secondaryActionsGrid}>
            <button
              type="button"
              className={`${styles.secBtn} ${tracked ? styles.secBtnSaved : ''}`}
              onClick={() => handleToggleSave(item)}
            >
              <Bookmark size={13} fill={tracked ? 'currentColor' : 'none'} />
              {tracked ? 'Remove' : 'Track Role'}
            </button>
            <button type="button" className={styles.secBtn} onClick={() => handleTailorCv(item)}>
              <Sparkles size={13} /> Tailor CV
            </button>
            <button
              type="button"
              className={styles.secBtn}
              onClick={() => {
                downloadIcsFile(item);
                showToast('Downloaded .ics invite', 'success');
              }}
            >
              <Download size={13} /> .ics Invite
            </button>
            <button
              type="button"
              className={styles.secBtn}
              onClick={() => handleGoogleSync(item)}
              disabled={syncingId === item.id || isSynced}
            >
              {isSynced ? <Check size={13} /> : <CalendarPlus size={13} />}
              {syncingId === item.id ? 'Syncing...' : isSynced ? 'Synced' : 'Google Cal'}
            </button>
          </div>

          {tracked && (
            <div className={styles.trackerBox}>
              <div className={styles.trackerRow}>
                <label className={styles.trackerField}>
                  <span className={styles.filterLabel}>Status</span>
                  <FilterDropdown
                    value={tracked.status}
                    onChange={(v) => handleUpdateTracker(item, { status: v as TrackerStatus })}
                    options={TRACKER_STATUSES.map((st) => ({ value: st, label: st }))}
                    ariaLabel="Application status"
                  />
                </label>
                <label className={styles.trackerField}>
                  <span className={styles.filterLabel}>Follow-up date</span>
                  <input
                    type="date"
                    value={tracked.followUpDate || ''}
                    onChange={(e) => handleUpdateTracker(item, { followUpDate: e.target.value || undefined })}
                    className={styles.reportSelect}
                    aria-label="Follow-up reminder date"
                  />
                </label>
              </div>
              <input
                type="text"
                value={tracked.note || ''}
                onChange={(e) => handleUpdateTracker(item, { note: e.target.value })}
                placeholder="Quick note (e.g. referral asked, OA link)..."
                className={styles.reportTextarea}
                aria-label="Application note"
              />
              {tracked.followUpDate && (
                <button
                  type="button"
                  className={styles.secBtn}
                  onClick={() => {
                    downloadFollowUpIcs(item, tracked);
                    showToast('Downloaded follow-up reminder (.ics)', 'success');
                  }}
                >
                  <Download size={12} /> Follow-up Reminder (.ics)
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            className={styles.reportLinkBtn}
            onClick={() => {
              setReportingItem(item);
              setReportReason('closed');
              setReportDetails('');
            }}
          >
            <Flag size={12} /> Report this listing
          </button>
        </div>
      </>
    );
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (kindFilter !== 'All') count++;
    if (batchFilter !== 'All') count++;
    if (expFilter !== 'All') count++;
    if (categoryFilter !== 'All') count++;
    if (workModeFilter !== 'All') count++;
    if (employmentTypeFilter !== 'All') count++;
    if (windowFilter !== 'All') count++;
    if (locationFilter !== 'All') count++;
    if (sourceFilter !== 'All') count++;
    if (hasEligibilityProfile) count++;
    return count;
  }, [
    kindFilter,
    batchFilter,
    expFilter,
    categoryFilter,
    workModeFilter,
    employmentTypeFilter,
    windowFilter,
    locationFilter,
    sourceFilter,
    hasEligibilityProfile,
  ]);

  const handleApplyFilters = () => {
    setVisibleCount(40);
    setFiltersDrawerOpen(false);
    setFiltersAppliedFlash(true);
    if (appliedTimerRef.current) clearTimeout(appliedTimerRef.current);
    appliedTimerRef.current = setTimeout(() => setFiltersAppliedFlash(false), 2200);
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const label = `${filteredItems.length.toLocaleString()} ${filteredItems.length === 1 ? 'role' : 'roles'}`;
    showToast(
      activeFiltersCount > 0
        ? `Filters applied — showing ${label}`
        : `Showing all ${label}`,
      'success'
    );
  };

  useEffect(() => {
    return () => {
      if (appliedTimerRef.current) clearTimeout(appliedTimerRef.current);
    };
  }, []);

  return (
    <div className={styles.page}>
      {/* Editorial Top Header */}
      <header className={styles.heroBar}>
        <div className={styles.heroLeft}>
          <div className={styles.breadcrumb}>
            <span className={styles.liveDot} />
            <span>/ job-calendar</span>
            <span>·</span>
            <span>Synced {formatSyncedTime(syncedAt)}</span>
          </div>
          <h1 className={styles.heroTitle}>
            Jobs &amp; Internships, <span className={styles.heroTitleAccent}>updated live.</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Deduplicated openings synced automatically from <strong>{companyCount} employer ATS boards</strong>{' '}
            (Greenhouse, Lever, Ashby &amp; SmartRecruiters) plus live remote &amp; new-grad feeds. Clean official links only.
          </p>
        </div>

        <div className={styles.heroRight}>
          <div className={styles.kpiCluster}>
            <div className={styles.kpiBox}>
              <span className={styles.kpiLabel}>Open Roles</span>
              <span className={styles.kpiValue}>
                {(snapshotHydrated ? activeItems.length : Math.max(activeItems.length, initialTotalCount ?? 0)).toLocaleString()}
              </span>
            </div>
            <div className={styles.kpiBox}>
              <span className={styles.kpiLabel}>Direct ATS</span>
              <span className={`${styles.kpiValue} ${styles.kpiValueAccent}`}>
                {(snapshotHydrated ? directAtsCount : Math.max(directAtsCount, initialDirectAtsCount ?? 0)).toLocaleString()}
              </span>
            </div>
            <div className={styles.kpiBox}>
              <span className={styles.kpiLabel}>Companies</span>
              <span className={styles.kpiValue}>{companyCount}</span>
            </div>
          </div>

          <div className={styles.topActions}>
            <div className={styles.regionToggle}>
              <button
                type="button"
                className={`${styles.regionBtn} ${isIndiaMode ? styles.regionBtnActive : ''}`}
                onClick={() => handleRegionChange(true)}
              >
                India
              </button>
              <button
                type="button"
                className={`${styles.regionBtn} ${!isIndiaMode ? styles.regionBtnActive : ''}`}
                onClick={() => handleRegionChange(false)}
              >
                Global
              </button>
            </div>

            <div className={styles.viewSwitch}>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'board' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('board')}
              >
                <LayoutList size={13} /> Board
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'calendar' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('calendar')}
              >
                <CalendarIcon size={13} /> Calendar
              </button>
            </div>

            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => fetchMonth(currentDate, isIndiaMode, true)}
              disabled={loading}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              type="button"
              className={`${styles.alertsBtn} ${!alertsAvailable ? styles.alertsBtnComingSoon : ''}`}
              disabled={!alertsAvailable}
              title={alertsAvailable ? 'Get daily matching job alerts by email' : 'Email alerts are coming soon'}
              onClick={openAlertsFlow}
            >
              <Bell size={13} /> {alertsAvailable ? 'Alerts' : 'Alerts coming soon'}
            </button>
            <button type="button" className={styles.actionBtn} onClick={handleShareView}>
              <Share2 size={13} /> Share
            </button>
            <Link href="/ats-checker" className={styles.actionBtn}>
              ATS Score
            </Link>
          </div>
        </div>
      </header>

      {/* Main View */}
      {viewMode === 'board' ? (
        <section className={styles.workspace}>
          {filtersDrawerOpen && (
            <div
              className={styles.filtersBackdrop}
              onClick={() => setFiltersDrawerOpen(false)}
              aria-hidden="true"
            />
          )}
          {/* Left Rail: Filters (inline on desktop, collapsible slide-over drawer on mobile) */}
          <aside
            className={`${styles.filtersRail} ${filtersDrawerOpen ? styles.filtersRailOpen : ''}`}
            aria-label="Job filters"
          >
            <div className={styles.paneHeader}>
              <span>Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <button type="button" className={styles.clearBtn} onClick={clearAllFilters}>
                  Reset
                </button>
                <button
                  type="button"
                  className={styles.filtersCloseBtn}
                  onClick={() => setFiltersDrawerOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className={styles.filterBody}>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Type</span>
                <div className={styles.segmentedWrap}>
                  {(['All', 'Job', 'Internship', 'New Grad', 'Saved'] as KindFilter[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`${styles.pillBtn} ${kindFilter === k ? styles.pillBtnActive : ''}`}
                      onClick={() => {
                        setKindFilter(k);
                        setVisibleCount(40);
                      }}
                    >
                      {k === 'Job'
                        ? 'Full-time'
                        : k === 'Saved'
                          ? `Tracker (${Object.keys(trackerMap).length})${dueReminderCount > 0 ? ` · ${dueReminderCount} due` : ''}`
                          : k}
                    </button>
                  ))}
                </div>
                {kindFilter === 'Saved' && (
                  <div className={styles.segmentedWrap} style={{ marginTop: '6px' }}>
                    {(['All', ...TRACKER_STATUSES, 'due'] as TrackerSubFilter[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`${styles.pillBtn} ${trackerSubFilter === st ? styles.pillBtnActive : ''}`}
                        onClick={() => setTrackerSubFilter(st)}
                      >
                        {st === 'due' ? `Due (${dueReminderCount})` : st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.filterGroup}>
                <button
                  type="button"
                  className={styles.eligToggleBtn}
                  onClick={() => setEligOpen((o) => !o)}
                  aria-expanded={eligOpen}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <UserCheck size={13} /> Am I eligible?
                  </span>
                  <span style={{ fontSize: '10.5px', opacity: 0.75 }}>
                    {hasEligibilityProfile ? 'Active' : eligOpen ? 'Hide' : 'Check'}
                  </span>
                </button>
                {eligOpen && (
                  <div className={styles.eligPanel}>
                    <FilterDropdown
                      value={eligBatch}
                      onChange={setEligBatch}
                      options={[
                        { value: '', label: 'Any batch' },
                        ...['2024', '2025', '2026', '2027', '2028', '2029', '2030'].map((yr) => ({
                          value: yr,
                          label: `Batch ${yr}`,
                        })),
                      ]}
                      placeholder="Any batch"
                      ariaLabel="Your graduation batch"
                    />
                    <FilterDropdown
                      value={eligDegree}
                      onChange={setEligDegree}
                      options={DEGREE_OPTIONS}
                      placeholder="Any degree"
                      ariaLabel="Your degree"
                      searchable
                      searchPlaceholder="Search degree..."
                    />
                    <MultiFilterDropdown
                      values={eligSkills.split(',').map((s) => s.trim()).filter(Boolean)}
                      onChange={(vals) => setEligSkills(vals.join(', '))}
                      options={SKILL_OPTIONS}
                      placeholder="Any skills"
                      ariaLabel="Your skills"
                      searchPlaceholder="Search skills..."
                    />
                    <FilterDropdown
                      value={eligCity}
                      onChange={setEligCity}
                      options={[
                        { value: '', label: 'Any city' },
                        ...locationOptions
                          .filter((o) => o.value !== 'All')
                          .map((o) => ({ value: o.value, label: o.label, count: o.count })),
                      ]}
                      placeholder="Any city"
                      ariaLabel="Your city"
                      searchable
                      searchPlaceholder="Search city..."
                    />
                    <label className={styles.eligCheckRow}>
                      <input
                        type="checkbox"
                        checked={hideUnlikely}
                        onChange={(e) => setHideUnlikely(e.target.checked)}
                      />
                      <span>Hide unlikely matches</span>
                    </label>
                    {hasEligibilityProfile && (
                      <button
                        type="button"
                        className={styles.clearBtn}
                        style={{ alignSelf: 'flex-start' }}
                        onClick={() => {
                          setEligBatch('');
                          setEligDegree('');
                          setEligSkills('');
                          setEligCity('');
                          setHideUnlikely(false);
                        }}
                      >
                        Clear profile
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Batch</span>
                <div className={styles.batchGrid}>
                  {(['2025', '2026', '2027', '2028'] as BatchYear[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      className={`${styles.batchChip} ${batchFilter === b ? styles.batchChipActive : ''}`}
                      onClick={() => setBatchFilter(batchFilter === b ? 'All' : b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Level</span>
                <div className={styles.segmentedWrap}>
                  {([
                    ['entry', 'Interns & 0–1 yr'],
                    ['All', 'Any Level'],
                    ['1–3 yrs', '1–3y'],
                    ['3+ yrs', 'Senior'],
                    ['Not specified', 'Not specified'],
                  ] as [ExpFilter, string][]).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`${styles.pillBtn} ${expFilter === val ? styles.pillBtnActive : ''}`}
                      onClick={() => setExpFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Posted Window</span>
                <div className={styles.segmentedWrap}>
                  {([
                    ['All', 'Any'],
                    ['today', '24h'],
                    ['3d', '3 Days'],
                    ['7d', '7 Days'],
                    ['30d', '30 Days'],
                    ['has-deadline', 'Has deadline'],
                  ] as [WindowFilter, string][]).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`${styles.pillBtn} ${windowFilter === val ? styles.pillBtnActive : ''}`}
                      onClick={() => setWindowFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Employment Type</span>
                <FilterDropdown
                  value={employmentTypeFilter}
                  onChange={(v) => setEmploymentTypeFilter(v as EmploymentTypeFilter)}
                  options={employmentTypeOptions}
                  ariaLabel="Filter by employment type"
                />
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Work Mode</span>
                <FilterDropdown
                  value={workModeFilter}
                  onChange={(v) => setWorkModeFilter(v as WorkModeFilter)}
                  options={workModeOptions}
                  ariaLabel="Filter by work mode"
                />
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Category</span>
                <FilterDropdown
                  value={categoryFilter}
                  onChange={(v) => setCategoryFilter(v as CategoryFilter)}
                  options={categoryOptions}
                  ariaLabel="Filter by category"
                />
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Location</span>
                <FilterDropdown
                  value={locationFilter}
                  onChange={setLocationFilter}
                  options={locationOptions}
                  ariaLabel="Filter by location"
                  searchable
                  searchPlaceholder="Search city..."
                />
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Source</span>
                <FilterDropdown
                  value={sourceFilter}
                  onChange={setSourceFilter}
                  options={sourceOptions}
                  ariaLabel="Filter by source"
                  searchable
                  searchPlaceholder="Search source..."
                />
              </div>
            </div>

            <div className={styles.filtersMobileFooter}>
              <button
                type="button"
                className={`${styles.applyCta} ${filtersAppliedFlash ? styles.applyFiltersBtnConfirmed : ''}`}
                onClick={handleApplyFilters}
              >
                {filtersAppliedFlash ? (
                  <>
                    <Check size={15} /> Applied · {filteredItems.length.toLocaleString()} {filteredItems.length === 1 ? 'Role' : 'Roles'}
                  </>
                ) : (
                  <>
                    Apply Filters ({filteredItems.length.toLocaleString()})
                  </>
                )}
              </button>
            </div>
          </aside>

          {/* Center Column: Role Feed */}
          <div className={styles.feedColumn}>
            <div className={styles.paneHeader}>
              <span>
                {snapshotError && !snapshotHydrated
                  ? 'Load failed'
                  : loading || !snapshotHydrated
                    ? 'Loading roles...'
                    : `${filteredItems.length} ${filteredItems.length === 1 ? 'Role' : 'Roles'}`}
              </span>
              <div style={{ width: '165px' }}>
                <FilterDropdown
                  value={sortBy}
                  onChange={(v) => setSortBy(v as SortOption)}
                  options={sortOptions}
                  ariaLabel="Sort roles"
                />
              </div>
            </div>

            <div className={styles.primaryTabBar} role="tablist" aria-label="Job categories">
              {([
                ['internships', 'Internships', tabBuckets.internships.length],
                ['fresher', 'Fresher jobs', tabBuckets.fresher.length],
                ['unspecified', 'Experience not specified', tabBuckets.unspecified.length],
                ['all', 'All', tabBuckets.all.length],
              ] as [PrimaryTab, string, number][]).map(([key, label, count]) => {
                const isActive = kindFilter !== 'Saved' && activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.primaryTabBtn} ${isActive ? styles.primaryTabBtnActive : ''}`}
                    onClick={() => {
                      if (kindFilter === 'Saved') setKindFilter('All');
                      setActiveTab(key);
                      setVisibleCount(40);
                    }}
                  >
                    <span>{label}</span>
                    <span className={styles.primaryTabCount}>
                      {loading || !snapshotHydrated ? '–' : count.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className={styles.searchBarRow}>
              <button
                type="button"
                className={styles.mobileFiltersBtn}
                onClick={() => setFiltersDrawerOpen(true)}
                aria-expanded={filtersDrawerOpen}
                aria-label="Open filters"
              >
                <SlidersHorizontal size={15} />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className={styles.mobileFiltersBadge}>{activeFiltersCount}</span>
                )}
              </button>
              <div className={styles.searchWrap}>
                <Search size={14} className={styles.searchIcon} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="Search role, company, or skill (e.g. React, Python, SQL)..."
                  className={styles.searchInput}
                  aria-label="Search by role, company, or skill"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className={styles.searchClearBtn}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div ref={feedScrollRef} className={styles.feedScroll}>
              {snapshotError && !snapshotHydrated ? (
                <div className={styles.emptyState} role="alert">
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Could not load job listings
                  </p>
                  <p style={{ fontSize: '13px', marginBottom: '14px', color: 'var(--text-secondary)' }}>
                    {snapshotError}
                  </p>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => loadSnapshotFromCdn(isIndiaMode, false)}
                    disabled={loading}
                  >
                    <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Retry
                  </button>
                </div>
              ) : loading || !snapshotHydrated ? (
                <div className={styles.emptyState}>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Loading {isIndiaMode ? 'India' : 'Global'} openings...
                  </p>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    Fetching full verified snapshot before displaying counts
                  </p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className={styles.emptyState}>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    No matching roles in this tab
                  </p>
                  <p style={{ fontSize: '13px', marginBottom: '14px' }}>
                    {searchQuery.trim()
                      ? `Nothing matched "${searchQuery.trim()}" with the current filters.`
                      : 'Try switching tabs or resetting filters to see more open roles.'}
                  </p>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button type="button" className={styles.actionBtn} onClick={clearAllFilters}>
                      Reset filters
                    </button>
                    {activeTab !== 'fresher' && tabBuckets.fresher.length > 0 && (
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => {
                          setKindFilter('All');
                          setActiveTab('fresher');
                        }}
                      >
                        Fresher jobs ({tabBuckets.fresher.length})
                      </button>
                    )}
                    {activeTab !== 'all' && tabBuckets.all.length > 0 && (
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => {
                          setKindFilter('All');
                          setActiveTab('all');
                        }}
                      >
                        All ({tabBuckets.all.length})
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {filteredItems.length > 0 && filteredItems.length < 10 && (
                    <div className={styles.widenBanner}>
                      <span>
                        Only {filteredItems.length} {filteredItems.length === 1 ? 'role' : 'roles'} match your current filters.
                      </span>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => {
                          if (expFilter !== 'All') setExpFilter('All');
                          else clearAllFilters();
                        }}
                      >
                        Widen filters
                      </button>
                    </div>
                  )}
                  {filteredItems.slice(0, visibleCount).map((item) => {
                    const kind: OpportunityKind = item.opportunityType || 'Internship';
                    const isSelected = selectedItem?.id === item.id;
                    const isDirect = Boolean(item.source && DIRECT_ATS_SOURCES.has(item.source));
                    const tracked = trackerMap[item.id];
                    const ageFlags = computeListingAgeAndFlags(item);
                    const rowElig = hasEligibilityProfile ? evaluateEligibility(item, eligibilityProfile) : null;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        className={`${styles.feedRow} ${isSelected ? styles.feedRowActive : ''}`}
                        onClick={() => {
                          setSelectedId(item.id);
                          if (typeof window !== 'undefined' && window.innerWidth <= 1120) {
                            setMobileDrawerOpen(true);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(item.id);
                            if (typeof window !== 'undefined' && window.innerWidth <= 1120) {
                              setMobileDrawerOpen(true);
                            }
                          }
                        }}
                      >
                        <div className={styles.monogram}>{getInitials(item.company)}</div>
                        <div className={styles.rowMain}>
                          <div className={styles.rowTitleLine}>
                            <span className={styles.rowTitle}>{item.title}</span>
                            {isDirect && <span className={styles.verifiedDot} title={`Direct ${item.source} ATS`} />}
                          </div>
                          <div className={styles.rowMeta}>
                            {item.company} · {item.location || 'Not specified'}
                          </div>
                          <div className={styles.rowBadges}>
                            {item.batches && item.batches.length > 0 && (
                              <span className={styles.tag}>
                                Batch {item.batches.length === 1 ? item.batches[0] : `${item.batches[0]}–${item.batches[item.batches.length - 1]}`}
                              </span>
                            )}
                            {item.workMode && item.workMode !== 'Not specified' && (
                              <span className={styles.tag}>{item.workMode}</span>
                            )}
                            {item.stipend && item.stipend !== 'Not disclosed' && (
                              <span className={`${styles.tag} ${styles.tagPay}`}>{item.stipend}</span>
                            )}
                            <span
                              className={`${styles.tag} ${(item.linkKind || classifyApplyLink(item.applyUrl, item.source, item.company)) === 'Employer site'
                                ? styles.tagDirect
                                : styles.tagNeutralFlag
                                }`}
                            >
                              {item.linkKind || classifyApplyLink(item.applyUrl, item.source, item.company)}
                            </span>
                            <span className={`${styles.tag} ${styles.tagNeutralFlag}`}>
                              {item.linkCheckedAt
                                ? `Verified ${formatCompactDate(item.linkCheckedAt)}`
                                : `Seen in feed ${formatCompactDate(item.lastVerifiedAt)}`}
                            </span>
                            {ageFlags.isReposted && (
                              <span className={`${styles.tag} ${styles.tagNeutralFlag}`} title="Seen before with an earlier posting date">
                                Reposted
                              </span>
                            )}
                            {ageFlags.isStale && (
                              <span className={`${styles.tag} ${styles.tagNeutralFlag}`} title={ageFlags.statusNote || 'Older listing'}>
                                {ageFlags.ageLabel}
                              </span>
                            )}
                            {rowElig && rowElig.verdict !== 'none' && (
                              <span
                                className={`${styles.tag} ${rowElig.verdict === 'likely-match'
                                  ? styles.eligMatch
                                  : rowElig.verdict === 'unlikely'
                                    ? styles.eligMismatch
                                    : styles.tagNeutralFlag
                                  }`}
                              >
                                {rowElig.verdict === 'likely-match'
                                  ? 'Match'
                                  : rowElig.verdict === 'unlikely'
                                    ? 'Unlikely'
                                    : 'Check'}
                              </span>
                            )}
                            {tracked && (
                              <span className={`${styles.tag} ${styles.tagInternship}`}>
                                {tracked.status}
                                {isFollowUpDue(tracked.followUpDate) ? ' · Due' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className={styles.rowRight}>
                          <span
                            title={
                              hasRealDeadline(item)
                                ? 'Source deadline'
                                : item.postedAt
                                  ? `Posted ${ageFlags.ageLabel}`
                                  : 'Posting date unknown'
                            }
                          >
                            {hasRealDeadline(item)
                              ? `Due ${formatCompactDate(item.deadline)}`
                              : ageFlags.ageDays !== null
                                ? ageFlags.ageLabel
                                : 'Date unknown'}
                          </span>
                          <a
                            href={item.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.rowArrowLink}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Open ${item.title} at ${item.company}`}
                            title="Open official posting"
                          >
                            <ArrowUpRight size={14} />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                  {filteredItems.length > visibleCount && (
                    <div className={styles.loadMoreWrap}>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => setVisibleCount((c) => c + 40)}
                      >
                        Load more ({filteredItems.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}

                  {expFilter === 'entry' && unspecifiedSecondaryItems.length > 0 && (
                    <>
                      <div className={styles.sectionDividerHead} role="region" aria-label="Experience not specified roles">
                        <span className={styles.sectionDividerTitle}>
                          Experience not specified — check role details ({unspecifiedSecondaryItems.length})
                        </span>
                        <span className={styles.sectionDividerSub}>
                          These non-senior roles don&apos;t list required years of experience in the source posting. They are not labelled as fresher roles.
                        </span>
                      </div>
                      {unspecifiedSecondaryItems.slice(0, 40).map((item) => {
                        const isSelected = selectedItem?.id === item.id;
                        const isDirect = Boolean(item.source && DIRECT_ATS_SOURCES.has(item.source));
                        const ageFlags = computeListingAgeAndFlags(item);
                        return (
                          <div
                            key={`unspec-${item.id}`}
                            role="button"
                            tabIndex={0}
                            className={`${styles.feedRow} ${isSelected ? styles.feedRowActive : ''}`}
                            onClick={() => {
                              setSelectedId(item.id);
                              if (typeof window !== 'undefined' && window.innerWidth <= 1120) {
                                setMobileDrawerOpen(true);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedId(item.id);
                                if (typeof window !== 'undefined' && window.innerWidth <= 1120) {
                                  setMobileDrawerOpen(true);
                                }
                              }
                            }}
                          >
                            <div className={styles.monogram}>{getInitials(item.company)}</div>
                            <div className={styles.rowMain}>
                              <div className={styles.rowTitleLine}>
                                <span className={styles.rowTitle}>{item.title}</span>
                                {isDirect && <span className={styles.verifiedDot} title={`Direct ${item.source} ATS`} />}
                              </div>
                              <div className={styles.rowMeta}>
                                {item.company} · {item.location || 'Not specified'}
                              </div>
                              <div className={styles.rowBadges}>
                                <span className={`${styles.tag} ${styles.tagNeutralFlag}`}>Exp: Not specified</span>
                                {item.workMode && item.workMode !== 'Not specified' && (
                                  <span className={styles.tag}>{item.workMode}</span>
                                )}
                                {isDirect && (
                                  <span className={`${styles.tag} ${styles.tagDirect}`}>{item.source}</span>
                                )}
                              </div>
                            </div>
                            <div className={styles.rowRight}>
                              <span title={item.postedAt ? `Posted ${ageFlags.ageLabel}` : 'Posting date unknown'}>
                                {ageFlags.ageDays !== null ? ageFlags.ageLabel : 'Date unknown'}
                              </span>
                              <a
                                href={item.applyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.rowArrowLink}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Open ${item.title} at ${item.company}`}
                                title="Open official posting"
                              >
                                <ArrowUpRight size={14} />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                      {unspecifiedSecondaryItems.length > 40 && (
                        <div className={styles.loadMoreWrap}>
                          <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setExpFilter('Not specified')}
                          >
                            View all {unspecifiedSecondaryItems.length} unspecified-experience roles
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Details Inspector */}
          <aside className={styles.detailsPane}>
            <div className={styles.paneHeader}>
              <span>Details</span>
              {selectedItem && (
                <div className={styles.navCounter}>
                  <span>
                    {selectedIndex + 1} / {filteredItems.length}
                  </span>
                  <button
                    type="button"
                    className={styles.miniNavBtn}
                    disabled={selectedIndex <= 0}
                    onClick={() => setSelectedId(filteredItems[selectedIndex - 1].id)}
                    aria-label="Previous role"
                  >
                    <ChevronLeft size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.miniNavBtn}
                    disabled={selectedIndex >= filteredItems.length - 1}
                    onClick={() => setSelectedId(filteredItems[selectedIndex + 1].id)}
                    aria-label="Next role"
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
            <div className={styles.detailsBody}>
              {selectedItem ? (
                renderDetailsContent(selectedItem)
              ) : (
                <div className={styles.emptyState}>Select any role from the list to inspect details.</div>
              )}
            </div>
          </aside>
        </section>
      ) : (
        /* Full Interactive Month Calendar View (Kept 100%) */
        <section className={styles.calendarShell}>
          <div className={styles.primaryTabBar} role="tablist" aria-label="Job categories" style={{ paddingBottom: '10px', borderBottom: '1px solid var(--border-light)' }}>
            {([
              ['internships', 'Internships', tabBuckets.internships.length],
              ['fresher', 'Fresher jobs', tabBuckets.fresher.length],
              ['unspecified', 'Experience not specified', tabBuckets.unspecified.length],
              ['all', 'All', tabBuckets.all.length],
            ] as [PrimaryTab, string, number][]).map(([key, label, count]) => {
              const isActive = kindFilter !== 'Saved' && activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`${styles.primaryTabBtn} ${isActive ? styles.primaryTabBtnActive : ''}`}
                  onClick={() => {
                    if (kindFilter === 'Saved') setKindFilter('All');
                    setActiveTab(key);
                    setSelectedDay(null);
                  }}
                >
                  <span>{label}</span>
                  <span className={styles.primaryTabCount}>
                    {loading || !snapshotHydrated ? '–' : count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.monthBar}>
            <div className={styles.monthNavBtns}>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => handleMonthShift(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={15} />
              </button>
              <span className={styles.monthTitle}>
                {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => handleMonthShift(1)}
                aria-label="Next month"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => {
                  const now = new Date();
                  const next = new Date(now.getFullYear(), now.getMonth(), 1);
                  setCurrentDate(next);
                  setSelectedDay(null);
                  if (!snapshotHydrated) {
                    fetchMonth(next, isIndiaMode);
                  }
                }}
              >
                Today
              </button>
            </div>
            <div className={styles.calLegend}>
              <span className={styles.legendItem}>
                <span className={styles.legendDot} style={{ background: '#3b82f6' }} /> Full-time
              </span>
              <span className={styles.legendItem}>
                <span className={styles.legendDot} style={{ background: '#84cc16' }} /> Internship
              </span>
              <span className={styles.legendItem}>
                <span className={styles.legendDot} style={{ background: '#8b5cf6' }} /> New Grad
              </span>
              <span style={{ opacity: 0.75 }}>
                · {calendarMonthStats.datedInMonth.toLocaleString()} in this month
                {calendarMonthStats.undatedCount > 0 ? ` · ${calendarMonthStats.undatedCount.toLocaleString()} undated` : ''}
              </span>
            </div>
          </div>

          {snapshotHydrated && calendarMonthStats.datedInMonth === 0 && (
            <div
              className={styles.widenBanner}
              role="status"
              style={{ margin: '10px 14px 4px', justifyContent: 'space-between' }}
            >
              <span>
                No roles have a posted date or deadline in{' '}
                <strong>{currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong>
                {activeTab !== 'all' ? ' for this tab' : ''}.
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {calendarMonthStats.bestFiltered && (
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => {
                      const target = calendarMonthStats.bestFiltered!;
                      setCurrentDate(new Date(target.year, target.monthIdx, 1));
                      setSelectedDay(null);
                    }}
                  >
                    Jump to{' '}
                    {new Date(
                      calendarMonthStats.bestFiltered.year,
                      calendarMonthStats.bestFiltered.monthIdx,
                      1
                    ).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}{' '}
                    ({calendarMonthStats.bestFiltered.count})
                  </button>
                )}
                {!calendarMonthStats.bestFiltered && calendarMonthStats.bestAll && (
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => {
                      const target = calendarMonthStats.bestAll!;
                      setActiveTab('all');
                      setCurrentDate(new Date(target.year, target.monthIdx, 1));
                      setSelectedDay(null);
                    }}
                  >
                    Show All in{' '}
                    {new Date(
                      calendarMonthStats.bestAll.year,
                      calendarMonthStats.bestAll.monthIdx,
                      1
                    ).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}{' '}
                    ({calendarMonthStats.bestAll.count})
                  </button>
                )}
                {activeTab !== 'all' && (
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => {
                      setActiveTab('all');
                      setSelectedDay(null);
                    }}
                  >
                    View All ({tabBuckets.all.length.toLocaleString()})
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={styles.weekdayRow}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className={styles.weekdayCell}>{d}</div>
            ))}
          </div>
          <div className={styles.daysGrid}>
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className={`${styles.dayCell} ${styles.dayCellEmpty}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const list = itemsByDay[day] || [];
              const isToday = isCurrentMonth && today.getDate() === day;
              return (
                <button
                  key={day}
                  type="button"
                  className={`${styles.dayCell} ${isToday ? styles.dayCellToday : ''}`}
                  onClick={() => {
                    if (list.length > 0) {
                      setSelectedDay(day);
                      setModalSearch('');
                    }
                  }}
                >
                  <div className={styles.dayHeader}>
                    <span className={isToday ? styles.dayNumToday : styles.dayNum}>{day}</span>
                    {list.length > 0 && <span className={styles.dayCount}>{list.length}</span>}
                  </div>
                  {list.slice(0, 3).map(({ item: op, dateKind }) => (
                    <div key={op.id} className={`${styles.chip} ${getChipClass(op.opportunityType)}`}>
                      {dateKind === 'Deadline' ? 'Due · ' : 'Posted · '}
                      {op.company} · {op.title}
                    </div>
                  ))}
                  {list.length > 3 && <span className={styles.moreChip}>+{list.length - 3} more</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile / Tablet Details Drawer */}
      {mobileDrawerOpen && selectedItem && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div className={styles.modalPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                ROLE DETAILS
              </span>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close details"
              >
                <X size={15} /> Close
              </button>
            </div>
            <div className={styles.modalBody}>{renderDetailsContent(selectedItem)}</div>
          </div>
        </div>
      )}

      {/* Calendar Day Modal */}
      {selectedDay !== null && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedDay(null)}
        >
          <div className={styles.modalPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 style={{ fontSize: '17px', fontWeight: 600, margin: 0 }}>
                  {currentDate.toLocaleDateString('en-US', { month: 'long' })} {selectedDay}, {year}
                </h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                  {selectedDayItems.length} open roles
                </p>
              </div>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setSelectedDay(null)}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.searchWrap}>
                <Search size={14} className={styles.searchIcon} />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Filter roles on this day..."
                  className={styles.searchInput}
                />
              </div>
              {selectedDayItems.map(({ item, dateKind }) => (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  className={styles.feedRow}
                  style={{ border: '1px solid var(--border)', borderRadius: '10px' }}
                  onClick={() => {
                    setSelectedId(item.id);
                    setSelectedDay(null);
                    setViewMode('board');
                    if (typeof window !== 'undefined' && window.innerWidth <= 1120) {
                      setMobileDrawerOpen(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(item.id);
                      setSelectedDay(null);
                      setViewMode('board');
                    }
                  }}
                >
                  <div className={styles.monogram}>{getInitials(item.company)}</div>
                  <div className={styles.rowMain}>
                    <div className={styles.rowTitle}>{item.title}</div>
                    <div className={styles.rowMeta}>
                      {dateKind === 'Deadline' ? 'Deadline' : 'Posted'} · {item.company} · {item.location || 'Not specified'}
                    </div>
                  </div>
                  <a
                    href={item.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.rowArrowLink}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Open ${item.title} at ${item.company}`}
                    title="Open official posting"
                  >
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportingItem && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Report this listing"
          onClick={() => setReportingItem(null)}
        >
          <div className={styles.modalPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Report this listing</h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                  {reportingItem.title} · {reportingItem.company}
                </p>
              </div>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setReportingItem(null)}
                aria-label="Close report dialog"
              >
                <X size={15} />
              </button>
            </div>
            <form className={styles.modalBody} onSubmit={handleSubmitReport}>
              <div className={styles.filterGroup} style={{ gap: '6px' }}>
                <span className={styles.filterLabel}>Reason</span>
                <FilterDropdown
                  value={reportReason}
                  onChange={setReportReason}
                  options={[
                    { value: 'closed', label: 'Role is closed / filled' },
                    { value: 'wrong-info', label: 'Wrong title, batch, location, or experience' },
                    { value: 'broken-link', label: 'Broken apply link' },
                    { value: 'duplicate', label: 'Duplicate listing' },
                    { value: 'spam-scam', label: 'Suspicious / spam posting' },
                    { value: 'other', label: 'Other issue' },
                  ]}
                  ariaLabel="Report reason"
                />
              </div>

              <label className={styles.filterGroup} style={{ gap: '6px' }}>
                <span className={styles.filterLabel}>Details (optional)</span>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share what looks wrong so we can verify faster..."
                  rows={3}
                  maxLength={1000}
                  className={styles.reportTextarea}
                />
              </label>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => setReportingItem(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.applyCta}
                  style={{ width: 'auto', padding: '8px 16px' }}
                  disabled={reportSubmitting}
                >
                  {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Opt-in Job Alerts Modal (signed-in users only; never opens on a normal visit) */}
      {alertsModalOpen && user && alertsAvailable && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Job Calendar Email Alerts"
          onClick={() => setAlertsModalOpen(false)}
        >
          <div className={`${styles.modalPanel} ${styles.alertsModalPanel}`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Daily Job Alerts</h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                  Zero emails on days with no matches · unsubscribe anytime
                </p>
              </div>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setAlertsModalOpen(false)}
                aria-label="Close alerts dialog"
              >
                <X size={15} />
              </button>
            </div>
            <form className={styles.alertsModalForm} onSubmit={handleSubmitAlerts}>
              <div className={`${styles.modalBody} ${styles.alertsModalBody}`}>
              <label className={styles.filterGroup} style={{ gap: '6px' }}>
                <span className={styles.filterLabel} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span>Account email (read-only)</span>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      padding: '2px 7px',
                      borderRadius: '999px',
                      border: user.emailVerified ? '1px solid rgba(132, 204, 22, 0.45)' : '1px solid rgba(251, 191, 36, 0.45)',
                      color: user.emailVerified ? '#84cc16' : '#fbbf24',
                    }}
                  >
                    {user.emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </span>
                <input
                  type="email"
                  value={user.email || ''}
                  readOnly
                  aria-readonly="true"
                  className={styles.alertsFieldInput}
                  style={{ opacity: 0.8, cursor: 'not-allowed' }}
                />
              </label>

              {!user.emailVerified && (
                <div className={styles.neutralNotice} style={{ marginBottom: 0 }}>
                  Your account email is not verified yet. Submitting will send a confirmation link to your inbox before activating alerts (we never change or reveal existing settings until confirmed).
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={handleResendAccountVerification}
                      disabled={alertResendingVerify}
                    >
                      {alertResendingVerify ? 'Sending...' : 'Send verification email'}
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={handleRefreshAccountVerification}
                    >
                      Refresh status
                    </button>
                  </div>
                </div>
              )}

              {alertLoadingPrefs && (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Loading saved preferences...</p>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div className={styles.filterGroup} style={{ gap: '6px' }}>
                  <span className={styles.filterLabel}>Region</span>
                  <FilterDropdown
                    value={alertRegion}
                    onChange={(v) => setAlertRegion(v === 'Global' ? 'Global' : 'India')}
                    ariaLabel="Alert region"
                    variant="field"
                    options={[
                      { value: 'India', label: 'India & remote open to India' },
                      { value: 'Global', label: 'Global' },
                    ]}
                  />
                </div>

                <div className={styles.filterGroup} style={{ gap: '6px' }}>
                  <span className={styles.filterLabel}>Level</span>
                  <FilterDropdown
                    value={alertLevel}
                    onChange={setAlertLevel}
                    ariaLabel="Alert experience level"
                    variant="field"
                    options={[
                      { value: 'Interns & 0–1 yr', label: 'Interns & 0–1 yr' },
                      { value: '1–3 yrs', label: '1–3 yrs' },
                      { value: '3+ yrs', label: '3+ yrs' },
                      { value: 'All', label: 'All levels' },
                    ]}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <label className={styles.filterGroup} style={{ gap: '6px' }}>
                  <span className={styles.filterLabel}>Batch</span>
                  <input
                    type="text"
                    value={alertBatch}
                    onChange={(e) => setAlertBatch(e.target.value)}
                    placeholder="e.g. 2027"
                    className={styles.alertsFieldInput}
                  />
                </label>

                <div className={styles.filterGroup} style={{ gap: '6px' }}>
                  <span className={styles.filterLabel}>Work mode</span>
                  <FilterDropdown
                    value={alertWorkMode}
                    onChange={setAlertWorkMode}
                    ariaLabel="Alert work mode"
                    variant="field"
                    options={[
                      { value: 'All', label: 'Any' },
                      { value: 'Remote', label: 'Remote' },
                      { value: 'Hybrid', label: 'Hybrid' },
                      { value: 'On-site', label: 'On-site' },
                    ]}
                  />
                </div>
              </div>

              <label className={styles.eligCheckRow}>
                <input
                  type="checkbox"
                  checked={alertConsent}
                  onChange={(e) => setAlertConsent(e.target.checked)}
                  required
                />
                <span>
                  I opt in to Daily Job Digest emails and agree to the{' '}
                  <Link href="/privacy" style={{ textDecoration: 'underline', color: 'var(--text-primary)' }}>
                    Privacy Policy
                  </Link>
                  . Every email includes preferences and one-click unsubscribe.
                </span>
              </label>

              {alertResult && (
                <div
                  className={styles.neutralNotice}
                  role="status"
                  style={{
                    marginBottom: 0,
                    borderColor: alertResult.ok ? 'rgba(132, 204, 22, 0.45)' : 'rgba(239, 68, 68, 0.45)',
                  }}
                >
                  <div>{alertResult.message}</div>
                </div>
              )}
              </div>

              <div className={styles.alertsModalFooter}>
                <div className={styles.alertsFooterLeft}>
                  {user.emailVerified && alertHasActiveSub && (
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={handleUnsubscribeAlerts}
                      disabled={alertUnsubscribing}
                      style={{ color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.35)' }}
                    >
                      {alertUnsubscribing ? 'Unsubscribing...' : 'Unsubscribe'}
                    </button>
                  )}
                  {user.emailVerified && alertHasActiveSub && alertUnsubUrl && (
                    <a
                      href={alertUnsubUrl}
                      style={{ marginLeft: '6px', fontSize: '11.5px', color: 'var(--text-muted)', textDecoration: 'underline' }}
                    >
                      Direct link
                    </a>
                  )}
                </div>
                <div className={styles.alertsFooterRight}>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => setAlertsModalOpen(false)}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className={styles.applyCta}
                    style={{ width: 'auto', padding: '0 16px' }}
                    disabled={alertSubmitting}
                  >
                    {alertSubmitting
                      ? 'Saving...'
                      : user.emailVerified && alertHasActiveSub
                        ? 'Update alerts'
                        : user.emailVerified
                          ? 'Activate alerts'
                          : 'Send confirmation email'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`${styles.toast} ${toast.type === 'success' ? styles.toastSuccess : toast.type === 'error' ? styles.toastError : ''
            }`}
          role="status"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
