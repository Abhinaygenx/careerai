'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bookmark,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  LayoutList,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { BatchYear, ExperienceLevel, Internship, OpportunityKind } from '@/lib/internships';
import FilterDropdown, { DropdownOption } from './FilterDropdown';
import styles from './JobCalendar.module.css';

type SavedStatus = 'Saved' | 'Applied' | 'Interview';
type KindFilter = 'All' | 'Job' | 'Internship' | 'New Grad' | 'Saved';
type CategoryFilter = 'All' | 'Tech' | 'Finance' | 'Design' | 'Marketing';
type WorkModeFilter = 'All' | 'Remote' | 'Hybrid' | 'In-Office' | 'Full-Time';
type WindowFilter = 'All' | 'today' | '3d' | '7d';
type SortOption = 'live-first' | 'date' | 'remote-first' | 'company';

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
}

const SAVED_STORAGE_KEY = 'cs_job_calendar_saved_v1';
const PREFILL_STORAGE_KEY = 'cs_job_search_prefill';

const DIRECT_ATS_SOURCES = new Set(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters']);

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
  initialCompanyCount,
  initialTotalCount,
  initialDirectAtsCount,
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
  const [companyCount, setCompanyCount] = useState<number>(initialCompanyCount ?? 75);
  const [snapshotHydrated, setSnapshotHydrated] = useState<boolean>(false);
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
    if (b === '2025' || b === '2026' || b === '2027' || b === '2028') return b;
    return 'All';
  });
  const [expFilter, setExpFilter] = useState<'All' | ExperienceLevel>(() => {
    const e = searchParams.get('exp');
    if (e === 'fresher') return 'Fresher / 0–1 yr';
    if (e === '1-3') return '1–3 yrs';
    if (e === '3+') return '3+ yrs';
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
  const [sortBy, setSortBy] = useState<SortOption>('live-first');

  // Filters
  const [workModeFilter, setWorkModeFilter] = useState<WorkModeFilter>(() => {
    const m = searchParams.get('mode');
    if (m === 'Remote' || m === 'Hybrid' || m === 'In-Office' || m === 'Full-Time') return m;
    return 'All';
  });
  const [windowFilter, setWindowFilter] = useState<WindowFilter>('All');

  const [visibleCount, setVisibleCount] = useState(40);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Saved bookmarks + status
  const [savedMap, setSavedMap] = useState<Record<string, SavedStatus>>({});

  // Google Calendar OAuth sync state
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [syncedIds, setSyncedIds] = useState<string[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Calendar day modal
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [modalSearch, setModalSearch] = useState('');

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

  // Load saved items & OAuth token
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) setSavedMap(JSON.parse(raw));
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

  const persistSaved = (next: Record<string, SavedStatus>) => {
    setSavedMap(next);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleToggleSave = (item: Internship) => {
    const next = { ...savedMap };
    if (!next[item.id]) {
      next[item.id] = 'Saved';
      showToast(`Saved ${item.company}`, 'success');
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

  // Hydrate full CDN snapshot on mount so search/filters cover ALL 1,900+ India / 3,500+ Global roles instantaneously
  const loadSnapshotFromCdn = async (india: boolean, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [listRes, metaRes] = await Promise.all([
        fetch(india ? '/data/jobs-india.json' : '/data/jobs-global.json'),
        fetch('/data/jobs-meta.json').catch(() => null),
      ]);
      if (!listRes.ok) throw new Error('Snapshot missing');
      const fullList = (await listRes.json()) as Internship[];
      if (Array.isArray(fullList) && fullList.length > 0) {
        setItems(fullList);
        setLiveCount(fullList.filter((i) => i.sourceBadge === 'Live').length);
        setSources(Array.from(new Set(fullList.map((i) => i.source || 'Official Portal'))));
        setSnapshotHydrated(true);
        if (metaRes && metaRes.ok) {
          const meta = await metaRes.json();
          if (meta?.syncedAt) setSyncedAt(meta.syncedAt);
          if (typeof meta?.companyCount === 'number') setCompanyCount(meta.companyCount);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshotFromCdn(isIndiaMode, true);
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
    fetchMonth(next, isIndiaMode);
  };

  const handleShareView = async () => {
    const params = new URLSearchParams();
    params.set('month', formatMonthParam(currentDate));
    if (!isIndiaMode) params.set('india', 'false');
    if (kindFilter !== 'All') {
      params.set('type', kindFilter === 'New Grad' ? 'new-grad' : kindFilter.toLowerCase());
    }
    if (batchFilter !== 'All') params.set('batch', batchFilter);
    if (expFilter !== 'All') {
      params.set('exp', expFilter === 'Fresher / 0–1 yr' ? 'fresher' : expFilter === '1–3 yrs' ? '1-3' : '3+');
    }
    if (categoryFilter !== 'All') params.set('cat', categoryFilter);
    if (locationFilter !== 'All') params.set('loc', locationFilter);
    if (sourceFilter !== 'All') params.set('src', sourceFilter);
    if (workModeFilter !== 'All') params.set('mode', workModeFilter);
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

  const clearAllFilters = () => {
    setKindFilter('All');
    setBatchFilter('All');
    setExpFilter('All');
    setCategoryFilter('All');
    setWorkModeFilter('All');
    setWindowFilter('All');
    setLocationFilter('All');
    setSourceFilter('All');
    setSearchQuery('');
    setVisibleCount(40);
  };

  // Auto-hide entries whose day/deadline has already ended in the user's local timezone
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
    const countMode = (m: string) => activeItems.filter((i) => i.workMode === m).length;
    return [
      { value: 'All', label: 'All Work Modes', count: activeItems.length },
      { value: 'Remote', label: 'Remote', count: countMode('Remote') },
      { value: 'Hybrid', label: 'Hybrid', count: countMode('Hybrid') },
      { value: 'In-Office', label: 'In-Office', count: countMode('In-Office') },
      { value: 'Full-Time', label: 'Full-Time', count: countMode('Full-Time') },
    ];
  }, [activeItems]);

  const sortOptions: DropdownOption[] = [
    { value: 'live-first', label: 'Direct & Live First' },
    { value: 'date', label: 'By Date' },
    { value: 'remote-first', label: 'Remote First' },
    { value: 'company', label: 'Company A–Z' },
  ];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeItems.filter((item) => {
      const kind: OpportunityKind = item.opportunityType || 'Internship';
      if (kindFilter === 'Saved' && !savedMap[item.id]) return false;
      if (kindFilter !== 'All' && kindFilter !== 'Saved' && kind !== kindFilter) return false;
      if (batchFilter !== 'All' && !item.batches?.includes(batchFilter)) return false;
      if (expFilter !== 'All' && item.experienceLevel !== expFilter) return false;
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
      if (workModeFilter !== 'All' && item.workMode !== workModeFilter) return false;
      if (windowFilter !== 'All') {
        const nowLocal = new Date();
        const todayStart = new Date(nowLocal.getFullYear(), nowLocal.getMonth(), nowLocal.getDate()).getTime();
        const d = new Date(item.deadline);
        const dayDiff = Math.round(
          (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - todayStart) / 86400000
        );
        if (windowFilter === 'today' && dayDiff !== 0) return false;
        if (windowFilter === '3d' && dayDiff > 3) return false;
        if (windowFilter === '7d' && dayDiff > 7) return false;
      }
      if (q) {
        const hay = `${item.title} ${item.company} ${item.location || ''} ${item.source || ''} ${item.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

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
  }, [
    activeItems,
    kindFilter,
    batchFilter,
    expFilter,
    categoryFilter,
    locationFilter,
    sourceFilter,
    workModeFilter,
    windowFilter,
    searchQuery,
    sortBy,
    savedMap,
  ]);

  // Keep selected item in sync with filtered list
  const selectedIndex = useMemo(() => {
    if (filteredItems.length === 0) return -1;
    const idx = selectedId ? filteredItems.findIndex((i) => i.id === selectedId) : -1;
    return idx >= 0 ? idx : 0;
  }, [filteredItems, selectedId]);

  const selectedItem = selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  // Keyboard shortcuts: Escape closes modals, Up/Down cycles selected row in Board View
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDay(null);
        setMobileDrawerOpen(false);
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
    return list.filter((i) => `${i.title} ${i.company} ${i.location || ''}`.toLowerCase().includes(q));
  }, [selectedDay, itemsByDay, modalSearch]);

  const renderDetailsContent = (item: Internship) => {
    const kind: OpportunityKind = item.opportunityType || 'Internship';
    const isDirect = Boolean(item.source && DIRECT_ATS_SOURCES.has(item.source));
    const status = savedMap[item.id];
    const isSynced = syncedIds.includes(item.id);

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
            : 'Rolling / official career portal listing. Confirm exact closing date directly on the employer site.'}
        </div>

        <div className={styles.metaTable}>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Type</span>
            <span className={styles.metaVal}>{kind}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Experience</span>
            <span className={styles.metaVal}>{item.experienceLevel || 'Not stated'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Batch</span>
            <span className={styles.metaVal}>
              {item.batches && item.batches.length > 0 ? item.batches.join(', ') : 'All batches'}
            </span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Category</span>
            <span className={styles.metaVal}>{item.type}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Location</span>
            <span className={styles.metaVal}>{item.location || (isIndiaMode ? 'India' : 'Global')}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Work Mode</span>
            <span className={styles.metaVal}>{item.workMode || 'See posting'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Pay</span>
            <span className={styles.metaVal}>{item.stipend}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Source</span>
            <span className={styles.metaVal}>{item.source || 'Official Portal'}</span>
          </div>
          <div className={styles.metaLine}>
            <span className={styles.metaKey}>Target Date</span>
            <span className={styles.metaVal}>
              {formatShortDate(item.deadline)}
              {item.isDeadlineEstimated ? ' (rolling)' : ''}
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
              className={`${styles.secBtn} ${status ? styles.secBtnSaved : ''}`}
              onClick={() => (status ? handleCycleStatus(item) : handleToggleSave(item))}
            >
              <Bookmark size={13} fill={status ? 'currentColor' : 'none'} />
              {status ? `${status}` : 'Save'}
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
        </div>
      </>
    );
  };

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
          {/* Left Rail: Filters */}
          <aside className={styles.filtersRail}>
            <div className={styles.paneHeader}>
              <span>Filters</span>
              <button type="button" className={styles.clearBtn} onClick={clearAllFilters}>
                Reset
              </button>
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
                      {k === 'Job' ? 'Full-time' : k}
                    </button>
                  ))}
                </div>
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
                    ['All', 'Any'],
                    ['Fresher / 0–1 yr', 'Entry'],
                    ['1–3 yrs', '1–3y'],
                    ['3+ yrs', 'Senior'],
                  ] as ['All' | ExperienceLevel, string][]).map(([val, label]) => (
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
                <span className={styles.filterLabel}>Deadline Window</span>
                <div className={styles.segmentedWrap}>
                  {([
                    ['All', 'Any'],
                    ['today', 'Today'],
                    ['3d', '3 Days'],
                    ['7d', 'This Week'],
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
          </aside>

          {/* Center Column: Role Feed */}
          <div className={styles.feedColumn}>
            <div className={styles.paneHeader}>
              <span>{filteredItems.length} Roles</span>
              <div style={{ width: '165px' }}>
                <FilterDropdown
                  value={sortBy}
                  onChange={(v) => setSortBy(v as SortOption)}
                  options={sortOptions}
                  ariaLabel="Sort roles"
                />
              </div>
            </div>

            <div className={styles.searchBarRow}>
              <div className={styles.searchWrap}>
                <Search size={14} className={styles.searchIcon} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="Search by role, company, location, or ATS source..."
                  className={styles.searchInput}
                />
              </div>
            </div>

            <div className={styles.feedScroll}>
              {loading ? (
                <div className={styles.emptyState}>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Loading {isIndiaMode ? 'India' : 'Global'} openings...
                  </p>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    Syncing direct ATS boards and live feeds
                  </p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className={styles.emptyState}>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    No matching roles
                  </p>
                  <p style={{ fontSize: '13px', marginBottom: '14px' }}>
                    Try resetting filters or switching India / Global.
                  </p>
                  <button type="button" className={styles.actionBtn} onClick={clearAllFilters}>
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  {filteredItems.slice(0, visibleCount).map((item) => {
                    const kind: OpportunityKind = item.opportunityType || 'Internship';
                    const isSelected = selectedItem?.id === item.id;
                    const isDirect = Boolean(item.source && DIRECT_ATS_SOURCES.has(item.source));
                    const status = savedMap[item.id];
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
                            {item.company} · {item.location || (isIndiaMode ? 'India' : 'Global')}
                          </div>
                          <div className={styles.rowBadges}>
                            <span className={`${styles.tag} ${getTagClass(kind)}`}>{kind}</span>
                            {isDirect && (
                              <span className={`${styles.tag} ${styles.tagDirect}`}>{item.source}</span>
                            )}
                            {item.batches && item.batches.length > 0 && (
                              <span className={styles.tag}>
                                Batch {item.batches.length === 1 ? item.batches[0] : `${item.batches[0]}–${item.batches[item.batches.length - 1]}`}
                              </span>
                            )}
                            {status && <span className={`${styles.tag} ${styles.tagInternship}`}>{status}</span>}
                          </div>
                        </div>
                        <div className={styles.rowRight}>
                          <span>{formatShortDate(item.deadline)}</span>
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
                  fetchMonth(next, isIndiaMode);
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
              <span style={{ opacity: 0.7 }}>· {filteredItems.length} open</span>
            </div>
          </div>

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
              {selectedDayItems.map((item) => (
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
                      {item.company} · {item.location || (isIndiaMode ? 'India' : 'Global')}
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

      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === 'success' ? styles.toastSuccess : toast.type === 'error' ? styles.toastError : ''
          }`}
          role="status"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
