'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import styles from './JobCalendar.module.css';

export interface DropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  ariaLabel: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  variant?: 'compact' | 'field';
}

export default function FilterDropdown({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  searchable = false,
  searchPlaceholder = 'Filter options...',
  variant = 'compact',
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    if (!open && wrapRef.current && typeof window !== 'undefined') {
      const rect = wrapRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 270 && rect.top > 260);
    }
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);

  const visibleOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div ref={wrapRef} className={styles.dropdownWrap}>
      <button
        type="button"
        className={`${styles.dropdownTrigger} ${variant === 'field' ? styles.dropdownTriggerField : ''} ${open ? styles.dropdownTriggerOpen : ''}`}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={styles.dropdownTriggerLabel}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`${styles.dropdownChevron} ${open ? styles.dropdownChevronOpen : ''}`}
        />
      </button>

      {open && (
        <div
          className={`${styles.dropdownMenu} ${variant === 'field' ? styles.dropdownMenuField : ''} ${openUp ? styles.dropdownMenuUp : ''}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {searchable && (
            <div className={styles.dropdownSearchWrap}>
              <Search size={13} className={styles.dropdownSearchIcon} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className={styles.dropdownSearchInput}
                autoFocus
              />
            </div>
          )}
          <div className={styles.dropdownList}>
            {visibleOptions.length === 0 ? (
              <div className={styles.dropdownEmpty}>No matches</div>
            ) : (
              visibleOptions.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`${styles.dropdownOption} ${isActive ? styles.dropdownOptionActive : ''}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    <span className={styles.dropdownOptionText}>{opt.label}</span>
                    <span className={styles.dropdownOptionMeta}>
                      {typeof opt.count === 'number' && (
                        <span className={styles.dropdownOptionCount}>{opt.count}</span>
                      )}
                      {isActive && <Check size={13} className={styles.dropdownCheck} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface MultiFilterDropdownProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: DropdownOption[];
  placeholder?: string;
  ariaLabel: string;
  searchPlaceholder?: string;
  variant?: 'compact' | 'field';
}

export function MultiFilterDropdown({
  values,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  searchPlaceholder = 'Search skills...',
  variant = 'compact',
}: MultiFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    if (!open && wrapRef.current && typeof window !== 'undefined') {
      const rect = wrapRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 270 && rect.top > 260);
    }
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const selectedSet = useMemo(
    () => new Set(values.map((v) => v.toLowerCase())),
    [values]
  );

  const visibleOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const triggerLabel =
    values.length === 0
      ? placeholder
      : values.length <= 2
        ? values.join(', ')
        : `${values.length} skills selected`;

  const toggleOption = (val: string) => {
    if (selectedSet.has(val.toLowerCase())) {
      onChange(values.filter((v) => v.toLowerCase() !== val.toLowerCase()));
    } else {
      onChange([...values, val]);
    }
  };

  return (
    <div ref={wrapRef} className={styles.dropdownWrap}>
      <button
        type="button"
        className={`${styles.dropdownTrigger} ${variant === 'field' ? styles.dropdownTriggerField : ''} ${open ? styles.dropdownTriggerOpen : ''}`}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={styles.dropdownTriggerLabel}>{triggerLabel}</span>
        <ChevronDown
          size={14}
          className={`${styles.dropdownChevron} ${open ? styles.dropdownChevronOpen : ''}`}
        />
      </button>

      {open && (
        <div
          className={`${styles.dropdownMenu} ${variant === 'field' ? styles.dropdownMenuField : ''} ${openUp ? styles.dropdownMenuUp : ''}`}
          role="listbox"
          aria-multiselectable="true"
          aria-label={ariaLabel}
        >
          <div className={styles.dropdownSearchWrap}>
            <Search size={13} className={styles.dropdownSearchIcon} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className={styles.dropdownSearchInput}
              autoFocus
            />
          </div>
          <div className={styles.dropdownList}>
            {values.length > 0 && (
              <button
                type="button"
                className={styles.dropdownOption}
                style={{ color: 'var(--text-accent)', fontWeight: 600 }}
                onClick={() => onChange([])}
              >
                <span className={styles.dropdownOptionText}>Clear selected ({values.length})</span>
              </button>
            )}
            {visibleOptions.length === 0 ? (
              <div className={styles.dropdownEmpty}>No matches</div>
            ) : (
              visibleOptions.map((opt) => {
                const isActive = selectedSet.has(opt.value.toLowerCase());
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`${styles.dropdownOption} ${isActive ? styles.dropdownOptionActive : ''}`}
                    onClick={() => toggleOption(opt.value)}
                  >
                    <span className={styles.dropdownOptionText}>{opt.label}</span>
                    <span className={styles.dropdownOptionMeta}>
                      {isActive && <Check size={13} className={styles.dropdownCheck} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
