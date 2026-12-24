'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Bookmark,
  Briefcase,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  List,
  MapPin,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { Internship, OpportunityKind } from '@/lib/internships';
import FilterDropdown, { DropdownOption } from './FilterDropdown';
import styles from './JobCalendar.module.css';

type SavedStatus = 'Saved' | 'Applied' | 'Interview';
type KindFilter = 'All' | 'Job' | 'Internship' | 'New Grad' | 'Saved';
type CategoryFilter = 'All' | 'Tech' | 'Finance' | 'Design' | 'Marketing';
type WorkModeFilter = 'All' | 'Remote' | 'Hybrid' | 'In-Office' | 'Full-Time';
type SortOption = 'date' | 'live-first' | 'remote-first' | 'company';

interface CalendarClientProps {
  initialInternships: Internship[];
  initialMonth: string; // YYYY-MM
  isIndia: boolean;
  initialSyncedAt?: string;
  initialLiveCount?: number;
  initialSources?: string[];
}

const SAVED_STORAGE_KEY = 'cs_job_calendar_saved_v1';
const PREFILL_STORAGE_KEY = 'cs_job_search_prefill';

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

function downloadIcsFile(item: Internship) {
  const start = new Date(item.deadline);
  const validStart = isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + 24 * 60 * 60 * 1000);
  const uid = `${item.id}@careerstart.in`;
  const nowStamp = `${formatIcsDate(new Date())}T000000Z`;
  const description = [
    `Role: ${item.title} at ${item.company}`,
    `Type: ${item.opportunityType || 'Internship'} (${item.type})`,
    `Location: ${item.location || 'See posting'}`,
    `Compensation: ${item.stipend}`,
    `Apply: ${item.applyUrl}`,
    `Tracked on careerstart.in Job Calendar`,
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
    `SUMMARY:${escapeIcsText(`Apply: ${item.title} - ${item.company}`)}`,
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

function getKindClass(kind?: OpportunityKind): string {
  if (kind === 'Job') return styles.badgeJob;
  if (kind === 'New Grad') return styles.badgeNewGrad;
  return styles.badgeInternship;
}

function getChipClass(kind?: OpportunityKind): string {
  if (kind === 'Job') return styles.chipJob;
  if (kind === 'New Grad') return styles.chipNewGrad;
  return styles.chipInternship;
}

function formatShortDate(iso: string | Date): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Rolling';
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
}: CalendarClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [isIndiaMode, setIsIndiaMode] = useState(isIndia);
  const [items, setItems] = useState<Internship[]>(initialInternships);
  const [syncedAt, setSyncedAt] = useState<string | undefined>(initialSyncedAt);
  const [liveCount, setLiveCount] = useState<number>(
    initialLiveCount ?? initialInternships.filter((i) => i.sourceBadge === 'Live').length
  );
  const [sources, setSources] = useState<string[]>(initialSources ?? []);
  const [loading, setLoading] = useState(false);

  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const [y, m] = initialMonth.split('-');
    return new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  });

  // Interactive filters (initialized from URL params for shareable links!)
  const [kindFilter, setKindFilter] = useState<KindFilter>(() => {
    const t = searchParams.get('type');
    if (t === 'job') return 'Job';
    if (t === 'internship') return 'Internship';
    if (t === 'new-grad') return 'New Grad';
    if (t === 'saved') return 'Saved';
    return 'All';
  });
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(() => {
    const c = searchParams.get('cat');
    if (c === 'Tech' || c === 'Finance' || c === 'Design' || c === 'Marketing') return c;
    return 'All';
  });
  const [workModeFilter, setWorkModeFilter] = useState<WorkModeFilter>(() => {
    const m = searchParams.get('mode');
    if (m === 'Remote' || m === 'Hybrid' || m === 'In-Office' || m === 'Full-Time') return m;
    return 'All';
  });
  const [locationFilter, setLocationFilter] = useState<string>(() => searchParams.get('loc') || 'All');
  const [sourceFilter, setSourceFilter] = useState<string>(() => searchParams.get('src') || 'All');
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>('live-first');
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>(() => {
    const v = searchParams.get('view');
    if (v === 'list' || v === 'calendar') return v;
    return 'calendar';
  });
  const [visibleCount, setVisibleCount] = useState(24);

  // Saved bookmarks + status
  const [savedMap, setSavedMap] = useState<Record<string, SavedStatus>>({});

  // Google Calendar OAuth sync state
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [syncedIds, setSyncedIds] = useState<string[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Day modal
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [modalSearch, setModalSearch] = useState('');

  // Toast
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ text, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Default to list view on mobile screens when no explicit ?view= param
  useEffect(() => {
    if (!searchParams.get('view') && typeof window !== 'undefined' && window.innerWidth < 768) {
      setViewMode('list');
    }
  }, [searchParams]);

  // Load saved items & OAuth token from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) setSavedMap(JSON.parse(raw));
      const added = localStorage.getItem('calendar_added_events');
      if (added) setSyncedIds(JSON.parse(added));
    } catch {
      // ignore storage errors
    }

    const token = searchParams.get('accessToken');
    const oauthError = searchParams.get('error');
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
    if (oauthError) {
      showToast(`Google connection failed: ${oauthError}`, 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync SSR props if route changes
  useEffect(() => {
    setIsIndiaMode(isIndia);
    setItems(initialInternships);
    if (initialSyncedAt) setSyncedAt(initialSyncedAt);
    if (typeof initialLiveCount === 'number') setLiveCount(initialLiveCount);
    if (initialSources) setSources(initialSources);
  }, [initialInternships, isIndia, initialSyncedAt, initialLiveCount, initialSources]);

  // Escape closes modal
  useEffect(() => {
    if (selectedDay === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDay(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDay]);

  const persistSaved = (next: Record<string, SavedStatus>) => {
    setSavedMap(next);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleToggleSave = (item: Internship) => {
    const current = savedMap[item.id];
    const next = { ...savedMap };
    if (!current) {
      next[item.id] = 'Saved';
      showToast(`Saved ${item.company} — ${item.title}`, 'success');
    } else {
      delete next[item.id];
      showToast('Removed from saved', 'info');
    }
    persistSaved(next);
  };

  const handleCycleStatus = (item: Internship) => {
    const order: SavedStatus[] = ['Saved', 'Applied', 'Interview'];
    const current = savedMap[item.id];
    const nextStatus = current ? order[(order.indexOf(current) + 1) % order.length] : 'Saved';
    persistSaved({ ...savedMap, [item.id]: nextStatus });
    showToast(`Marked as ${nextStatus}`, 'success');
  };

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
      if (!res.ok) throw new Error('Calendar sync failed');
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

  const formatMonthParam = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

  const fetchMonth = async (targetDate: Date, india: boolean, forceRefresh = false) => {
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
      if (Array.isArray(data.sources)) setSources(data.sources);
      setVisibleCount(24);
      showToast(`Synced ${nextItems.length} opportunities`, 'success');
    } catch {
      showToast('Could not refresh live feed right now.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegionChange = (india: boolean) => {
    if (india === isIndiaMode) return;
    setIsIndiaMode(india);
    setLocationFilter('All');
    fetchMonth(currentDate, india);
  };

  const handleMonthShift = (delta: number) => {
    const next = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
    setCurrentDate(next);
    setSelectedDay(null);
    fetchMonth(next, isIndiaMode);
  };

  const handleJumpToday = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), 1);
    setCurrentDate(next);
    setSelectedDay(null);
    fetchMonth(next, isIndiaMode);
  };

  const handleShareView = async () => {
    const params = new URLSearchParams();
    params.set('month', formatMonthParam(currentDate));
    if (!isIndiaMode) params.set('india', 'false');
    if (kindFilter !== 'All') {
      params.set(
        'type',
        kindFilter === 'New Grad' ? 'new-grad' : kindFilter.toLowerCase()
      );
    }
    if (categoryFilter !== 'All') params.set('cat', categoryFilter);
    if (workModeFilter !== 'All') params.set('mode', workModeFilter);
    if (locationFilter !== 'All') params.set('loc', locationFilter);
    if (sourceFilter !== 'All') params.set('src', sourceFilter);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    params.set('view', viewMode);
    const shareUrl = `${window.location.origin}${pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable Job Calendar link copied!', 'success');
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  const activeItems = useMemo(() => {
    const nowLocal = new Date();
    const startOfTodayLocal = new Date(
      nowLocal.getFullYear(),
      nowLocal.getMonth(),
      nowLocal.getDate()
    ).getTime();
    return items.filter((item) => {
      const d = new Date(item.deadline);
      if (!isNaN(d.getTime())) {
        const itemDayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        if (itemDayStart < startOfTodayLocal) return false;
      }
      return true;
    });
  }, [items]);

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

  const workModeOptions: DropdownOption[] = useMemo(() => {
    const countMode = (m: string) => activeItems.filter((i) => i.workMode === m).length;
    return [
      { value: 'All', label: 'All Work Modes', count: activeItems.length },
      { value: 'Remote', label: 'Remote', count: countMode('Remote') },
      { value: 'Hybrid', label: 'Hybrid', count: countMode('Hybrid') },
      { value: 'In-Office', label: 'In-Office', count: countMode('In-Office') },
      { value: 'Full-Time', label: 'Full-Time', count: countMode('Full-Time') },
    ];
  }, [activeItems]);

  const locationOptions: DropdownOption[] = useMemo(() => {
    const countsByLoc = new Map<string, number>();
    activeItems.forEach((i) => {
      if (i.location) {
        const clean = i.location.split(',')[0].trim();
        if (clean) countsByLoc.set(clean, (countsByLoc.get(clean) || 0) + 1);
      }
    });
    const sorted = Array.from(countsByLoc.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return [
      { value: 'All', label: 'All Locations', count: activeItems.length },
      ...sorted.map(([loc, count]) => ({ value: loc, label: loc, count })),
    ];
  }, [activeItems]);

  const sourceOptions: DropdownOption[] = useMemo(() => {
    const countsBySrc = new Map<string, number>();
    activeItems.forEach((i) => {
      const s = i.source || 'Official Portal';
      countsBySrc.set(s, (countsBySrc.get(s) || 0) + 1);
    });
    const sorted = Array.from(countsBySrc.entries()).sort((a, b) => b[1] - a[1]);
    return [
      { value: 'All', label: 'All Sources', count: activeItems.length },
      ...sorted.map(([src, count]) => ({ value: src, label: src, count })),
    ];
  }, [activeItems]);

  const sortOptions: DropdownOption[] = [
    { value: 'live-first', label: 'Live First' },
    { value: 'date', label: 'By Date' },
    { value: 'remote-first', label: 'Remote First' },
    { value: 'company', label: 'Company A–Z' },
  ];

  const counts = useMemo(() => {
    const job = activeItems.filter((i) => i.opportunityType === 'Job').length;
    const intern = activeItems.filter((i) => (i.opportunityType || 'Internship') === 'Internship').length;
    const newGrad = activeItems.filter((i) => i.opportunityType === 'New Grad').length;
    const saved = activeItems.filter((i) => Boolean(savedMap[i.id])).length;
    return { all: activeItems.length, job, intern, newGrad, saved };
  }, [activeItems, savedMap]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeItems.filter((item) => {
      const kind: OpportunityKind = item.opportunityType || 'Internship';
      if (kindFilter === 'Saved' && !savedMap[item.id]) return false;
      if (kindFilter !== 'All' && kindFilter !== 'Saved' && kind !== kindFilter) return false;
      if (categoryFilter !== 'All' && item.type !== categoryFilter) return false;
      if (workModeFilter !== 'All' && item.workMode !== workModeFilter) return false;
      if (
        locationFilter !== 'All' &&
        !(item.location || '').toLowerCase().includes(locationFilter.toLowerCase())
      ) {
        return false;
      }
      if (sourceFilter !== 'All' && (item.source || 'Official Portal') !== sourceFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.company} ${item.location || ''} ${item.source || ''} ${item.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rankBadge = (b?: string) => (b === 'Live' ? 0 : b === 'Rolling' ? 1 : 2);
    list.sort((a, b) => {
      if (sortBy === 'live-first') {
        const diff = rankBadge(a.sourceBadge) - rankBadge(b.sourceBadge);
        if (diff !== 0) return diff;
      } else if (sortBy === 'remote-first') {
        const ar = a.workMode === 'Remote' ? 0 : 1;
        const br = b.workMode === 'Remote' ? 0 : 1;
        if (ar !== br) return ar - br;
      } else if (sortBy === 'company') {
        return a.company.localeCompare(b.company);
      }
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
    return list;
  }, [activeItems, kindFilter, categoryFilter, workModeFilter, locationFilter, sourceFilter, searchQuery, sortBy, savedMap]);

  const remoteCount = useMemo(
    () => filteredItems.filter((i) => i.workMode === 'Remote').length,
    [filteredItems]
  );

  // Calendar grid helpers
  const year = currentDate.getFullYear();
  const monthIdx = currentDate.getMonth();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIdx;

  const itemsByDay = useMemo(() => {
    const map: Record<number, Internship[]> = {};
    for (const item of filteredItems) {
      const d = new Date(item.deadline);
      if (!isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === monthIdx) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(item);
      }
    }
    return map;
  }, [filteredItems, year, monthIdx]);

  const selectedDayItems = useMemo(() => {
    if (selectedDay === null) return [];
    const list = itemsByDay[selectedDay] || [];
    const q = modalSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((i) =>
      `${i.title} ${i.company} ${i.location || ''}`.toLowerCase().includes(q)
    );
  }, [selectedDay, itemsByDay, modalSearch]);

  const renderCard = (item: Internship) => {
    const kind: OpportunityKind = item.opportunityType || 'Internship';
    const status = savedMap[item.id];
    const isSynced = syncedIds.includes(item.id);
    return (
      <article key={item.id} className={styles.card}>
        <div className={styles.cardTop}>
          <div style={{ minWidth: 0 }}>
            <div className={styles.cardCompany}>{item.company}</div>
            <h3 className={styles.cardTitle}>{item.title}</h3>
          </div>
          <button
            type="button"
            className={`${styles.cardBtn} ${status ? styles.cardBtnSaved : ''}`}
            onClick={() => handleToggleSave(item)}
            aria-label={status ? 'Remove bookmark' : 'Bookmark role'}
            title={status ? 'Remove bookmark' : 'Save role'}
          >
            <Bookmark size={13} fill={status ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className={styles.badgesRow}>
          <span className={`${styles.badge} ${getKindClass(kind)}`}>{kind}</span>
          <span className={styles.badge}>{item.type}</span>
          {item.workMode && <span className={styles.badge}>{item.workMode}</span>}
          <span className={`${styles.badge} ${item.sourceBadge === 'Live' ? styles.badgeLive : ''}`}>
            {item.sourceBadge === 'Live' ? 'Live' : item.sourceBadge === 'Rolling' ? 'Rolling' : 'Portal'}
            {item.source && item.source !== 'Official Portal' ? ` · ${item.source}` : ''}
          </span>
          {status && (
            <button
              type="button"
              className={`${styles.badge} ${styles.cardBtnSaved}`}
              onClick={() => handleCycleStatus(item)}
              title="Click to update status"
              style={{ cursor: 'pointer' }}
            >
              {status}
            </button>
          )}
        </div>

        <div className={styles.metaRow}>
          <span className={styles.metaItem}>
            <MapPin size={13} /> {item.location || (isIndiaMode ? 'India' : 'Global')}
          </span>
          <span className={styles.metaItem}>
            <Briefcase size={13} /> {item.stipend}
          </span>
          <span className={styles.metaItem}>
            <Clock size={13} /> {formatShortDate(item.deadline)}
          </span>
        </div>

        <div className={styles.cardActions}>
          <a
            href={item.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.cardBtn} ${styles.cardBtnPrimary}`}
          >
            Apply <ExternalLink size={12} />
          </a>
          <button type="button" className={styles.cardBtn} onClick={() => handleTailorCv(item)}>
            <Sparkles size={12} /> Tailor CV
          </button>
          <button
            type="button"
            className={styles.cardBtn}
            onClick={() => {
              downloadIcsFile(item);
              showToast('Downloaded .ics calendar invite', 'success');
            }}
            title="Download .ics for Apple/Outlook/Google Calendar"
          >
            <Download size={12} /> .ics
          </button>
          <button
            type="button"
            className={styles.cardBtn}
            onClick={() => handleGoogleSync(item)}
            disabled={syncingId === item.id || isSynced}
            title={isSynced ? 'Synced to Google Calendar' : 'Add to Google Calendar'}
          >
            {isSynced ? <Check size={12} /> : <CalendarPlus size={12} />}
            {syncingId === item.id ? '...' : isSynced ? 'Synced' : 'GCal'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <section className={styles.headerCard}>
        <div className={styles.titleBlock}>
          <div className={styles.eyebrowRow}>
            <span className={styles.livePill}>
              <span className={styles.liveDot} />
              {liveCount > 0 ? `${liveCount} Live Listings` : 'Curated & Rolling Feed'}
            </span>
            <span className={styles.syncedText}>
              Synced {formatSyncedTime(syncedAt)}
              {sources.length > 0
                ? ` · ${sources.slice(0, 4).join(', ')}${sources.length > 4 ? ` +${sources.length - 4} more` : ''}`
                : ''}
            </span>
          </div>
          <h1 className={styles.title}>Job Calendar</h1>
          <p className={styles.subtitle}>
            Jobs, internships &amp; new-grad roles in one interactive tracker — save openings, download .ics reminders, or tailor your resume in one click.
          </p>
        </div>

        <div className={styles.headerActions}>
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
          <button
            type="button"
            className={styles.iconActionBtn}
            onClick={() => fetchMonth(currentDate, isIndiaMode, true)}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" className={styles.iconActionBtn} onClick={handleShareView}>
            <Share2 size={14} /> Share
          </button>
          <Link href="/ats-checker" className={styles.primaryBtn}>
            Check ATS Score
          </Link>
        </div>
      </section>

      {/* Stats Strip */}
      <section className={styles.statsStrip}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Matching Roles</span>
          <span className={styles.statValue}>{filteredItems.length}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Live API Listings</span>
          <span className={styles.statValue}>{liveCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Remote Friendly</span>
          <span className={styles.statValue}>{remoteCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Saved / Applied</span>
          <span className={styles.statValue}>{counts.saved}</span>
        </div>
      </section>

      {/* Toolbar */}
      <section className={styles.toolbar}>
        <div className={styles.toolbarTop}>
          <div className={styles.kindTabs}>
            {([
              ['All', counts.all, 'All'],
              ['Job', counts.job, 'Jobs'],
              ['Internship', counts.intern, 'Internships'],
              ['New Grad', counts.newGrad, 'New Grad'],
              ['Saved', counts.saved, 'Saved'],
            ] as [KindFilter, number, string][]).map(([key, count, label]) => (
              <button
                key={key}
                type="button"
                className={`${styles.kindTab} ${kindFilter === key ? styles.kindTabActive : ''}`}
                onClick={() => {
                  setKindFilter(key);
                  setVisibleCount(24);
                }}
              >
                {label} <span className={styles.tabCount}>({count})</span>
              </button>
            ))}
          </div>

          <div className={styles.viewToggle}>
            <button
              type="button"
              className={`${styles.viewBtn} ${viewMode === 'calendar' ? styles.viewBtnActive : ''}`}
              onClick={() => setViewMode('calendar')}
            >
              <CalendarIcon size={14} /> Calendar
            </button>
            <button
              type="button"
              className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={14} /> List
            </button>
          </div>
        </div>

        <div className={styles.toolbarControls}>
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Search role, company, city or source..."
              className={styles.searchInput}
            />
          </div>

          <FilterDropdown
            value={categoryFilter}
            onChange={(v) => {
              setCategoryFilter(v as CategoryFilter);
              setVisibleCount(24);
            }}
            options={categoryOptions}
            ariaLabel="Filter by category"
          />

          <FilterDropdown
            value={workModeFilter}
            onChange={(v) => {
              setWorkModeFilter(v as WorkModeFilter);
              setVisibleCount(24);
            }}
            options={workModeOptions}
            ariaLabel="Filter by work mode"
          />

          <FilterDropdown
            value={locationFilter}
            onChange={(v) => {
              setLocationFilter(v);
              setVisibleCount(24);
            }}
            options={locationOptions}
            ariaLabel="Filter by location"
            searchable
            searchPlaceholder="Search city or country..."
          />

          <FilterDropdown
            value={sourceFilter}
            onChange={(v) => {
              setSourceFilter(v);
              setVisibleCount(24);
            }}
            options={sourceOptions}
            ariaLabel="Filter by source"
            searchable
            searchPlaceholder="Search source..."
          />

          <FilterDropdown
            value={sortBy}
            onChange={(v) => setSortBy(v as SortOption)}
            options={sortOptions}
            ariaLabel="Sort listings"
          />
        </div>
      </section>

      {/* Month Nav */}
      <div className={styles.monthBar}>
        <div className={styles.monthNavBtns}>
          <button type="button" className={styles.iconActionBtn} onClick={() => handleMonthShift(-1)} aria-label="Previous month">
            <ChevronLeft size={15} />
          </button>
          <span className={styles.monthTitle}>
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button type="button" className={styles.iconActionBtn} onClick={() => handleMonthShift(1)} aria-label="Next month">
            <ChevronRight size={15} />
          </button>
          <button type="button" className={styles.iconActionBtn} onClick={handleJumpToday}>
            Today
          </button>
        </div>
        <span className={styles.estimateNote}>
          Rolling &amp; portal listings show suggested apply dates — verify exact closing dates on each employer site.
        </span>
      </div>

      {/* Main Content: Calendar Grid OR List View */}
      {viewMode === 'calendar' ? (
        <div className={styles.calendarCard}>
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
              const cellDate = new Date(year, monthIdx, day);
              const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
              const isPastDay = cellDate < todayStart;
              const list = isPastDay ? [] : itemsByDay[day] || [];
              const isToday = isCurrentMonth && today.getDate() === day;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={isPastDay}
                  className={`${styles.dayCell} ${isToday ? styles.dayCellToday : ''} ${isPastDay ? styles.dayCellPast : ''}`}
                  onClick={() => {
                    if (!isPastDay && list.length > 0) {
                      setSelectedDay(day);
                      setModalSearch('');
                    }
                  }}
                >
                  <div className={styles.dayHeader}>
                    <span className={isToday ? styles.dayNumToday : styles.dayNum}>{day}</span>
                    {list.length > 0 && <span className={styles.dayCount}>{list.length}</span>}
                  </div>
                  {list.slice(0, 3).map((op) => (
                    <div key={op.id} className={`${styles.chip} ${getChipClass(op.opportunityType)}`}>
                      {op.company} · {op.title}
                    </div>
                  ))}
                  {list.length > 3 && (
                    <span className={styles.moreChip}>+{list.length - 3} more</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className={styles.emptyState}>
          <p style={{ fontSize: '15px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-primary)' }}>
            No matching opportunities found
          </p>
          <p style={{ fontSize: '13.5px', marginBottom: '16px' }}>
            Try clearing a filter or switching between India and Global.
          </p>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              setKindFilter('All');
              setCategoryFilter('All');
              setWorkModeFilter('All');
              setLocationFilter('All');
              setSourceFilter('All');
              setSearchQuery('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className={styles.listGrid}>
            {filteredItems.slice(0, visibleCount).map((item) => renderCard(item))}
          </div>
          {filteredItems.length > visibleCount && (
            <div className={styles.loadMoreWrap}>
              <button
                type="button"
                className={styles.iconActionBtn}
                onClick={() => setVisibleCount((c) => c + 24)}
              >
                Load more ({filteredItems.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* Day Detail Modal */}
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
                <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>
                  {currentDate.toLocaleDateString('en-US', { month: 'long' })} {selectedDay}, {year}
                </h2>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                  {selectedDayItems.length} opportunities scheduled
                </p>
              </div>
              <button
                type="button"
                className={styles.iconActionBtn}
                onClick={() => setSelectedDay(null)}
                aria-label="Close modal"
              >
                <X size={16} />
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
              {selectedDayItems.map((item) => renderCard(item))}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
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
