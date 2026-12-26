'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import FilterDropdown from '../../calendar/FilterDropdown';

export default function PreferencesClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [active, setActive] = useState(true);

  const [region, setRegion] = useState('India');
  const [level, setLevel] = useState('Interns & 0–1 yr');
  const [batch, setBatch] = useState('');
  const [workMode, setWorkMode] = useState('All');

  useEffect(() => {
    if (!token) {
      setError('Missing preferences token. Use the link from your confirmation or digest email.');
      setLoading(false);
      return;
    }
    fetch(`/api/internships/alerts/preferences?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Could not load preferences.');
        setActive(Boolean(data.active));
        setRegion(data.region || 'India');
        setLevel(data.level || 'Interns & 0–1 yr');
        setBatch(data.batch || '');
        setWorkMode(data.workMode || 'All');
      })
      .catch((err) => setError(err?.message || 'Could not load preferences.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/internships/alerts/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, region, level, batch, workMode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not save preferences.');
      setMessage('Preferences saved.');
    } catch (err) {
      setError((err as Error)?.message || 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '38px',
    padding: '0 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    background: 'var(--surface-secondary)',
    color: 'var(--text-primary)',
    fontSize: '13px',
  };

  const labelStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
  };

  return (
    <section
      style={{
        maxWidth: '480px',
        margin: '0 auto',
        padding: '24px',
        borderRadius: '16px',
        border: '1px solid var(--border)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      <h1 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>
        Daily Digest Preferences
      </h1>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 20px' }}>
        Update what goes into your daily digest. No email is ever sent on days with zero matches.
      </p>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading...</p>
      ) : error && !message && !active ? (
        <p style={{ color: '#f87171', fontSize: '14px' }}>{error}</p>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!active && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.4)', fontSize: '13px', color: 'var(--text-secondary)' }}>
              This subscription is currently unsubscribed. Re-subscribe from the Job Calendar to resume digests.
            </div>
          )}

          <div style={labelStyle}>
            <span>Region</span>
            <FilterDropdown
              value={region}
              onChange={setRegion}
              ariaLabel="Digest region"
              variant="field"
              options={[
                { value: 'India', label: 'India & remote open to India' },
                { value: 'Global', label: 'Global' },
              ]}
            />
          </div>

          <div style={labelStyle}>
            <span>Level</span>
            <FilterDropdown
              value={level}
              onChange={setLevel}
              ariaLabel="Digest experience level"
              variant="field"
              options={[
                { value: 'Interns & 0–1 yr', label: 'Interns & 0–1 yr' },
                { value: '1–3 yrs', label: '1–3 yrs' },
                { value: '3+ yrs', label: '3+ yrs' },
                { value: 'All', label: 'All levels' },
              ]}
            />
          </div>

          <label style={labelStyle}>
            <span>Batch</span>
            <input value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="e.g. 2027" style={inputStyle} />
          </label>

          <div style={labelStyle}>
            <span>Work mode</span>
            <FilterDropdown
              value={workMode}
              onChange={setWorkMode}
              ariaLabel="Digest work mode"
              variant="field"
              options={[
                { value: 'All', label: 'Any' },
                { value: 'Remote', label: 'Remote' },
                { value: 'Hybrid', label: 'Hybrid' },
                { value: 'On-site', label: 'On-site' },
              ]}
            />
          </div>

          {error && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>}
          {message && <p style={{ color: '#84cc16', fontSize: '13px', margin: 0 }}>{message}</p>}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', flexWrap: 'wrap', marginTop: '6px' }}>
            <Link
              href="/internships/calendar"
              style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid var(--border)', color: 'var(--text-primary)', textDecoration: 'none', fontSize: '13px' }}
            >
              Back to Calendar
            </Link>
            <button
              type="submit"
              disabled={saving}
              style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#c4f82a', color: '#0f0f0f', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
            >
              {saving ? 'Saving...' : 'Save preferences'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
