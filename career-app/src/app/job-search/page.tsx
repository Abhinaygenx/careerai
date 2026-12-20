'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/layout/Header';
import OnboardingWizard from '@/components/jobSearch/OnboardingWizard';
import { CandidateProfile, OcrMeta, TrackedApplication } from '@/lib/jobSearch/types';

const STORAGE_PROFILE = 'career_ai_job_search_profile_v1';
const STORAGE_TRACKER = 'career_ai_job_search_tracker_v1';
const STORAGE_ONBOARDED = 'career_ai_job_search_onboarded_v1';

export default function JobSearchPage() {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [ocrMeta, setOcrMeta] = useState<OcrMeta | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [trackedApps, setTrackedApps] = useState<TrackedApplication[]>([]);
  const [startOnDashboard, setStartOnDashboard] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const p = localStorage.getItem(STORAGE_PROFILE);
      const done = localStorage.getItem(STORAGE_ONBOARDED) === 'true';
      if (p) {
        setProfile(JSON.parse(p));
        if (done) setStartOnDashboard(true);
      }
      const t = localStorage.getItem(STORAGE_TRACKER);
      if (t) setTrackedApps(JSON.parse(t));
    } catch {
      // Ignore invalid localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  const handleSaveProfile = useCallback((next: CandidateProfile) => {
    setProfile(next);
    localStorage.setItem(STORAGE_PROFILE, JSON.stringify(next));
  }, []);

  const handleUploadFile = useCallback(
    async (file: File): Promise<CandidateProfile | null> => {
      setIsUploading(true);
      setUploadError(null);
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('forceOcr', 'true');
        const res = await fetch('/api/job-search/parse-cv', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to extract resume');

        handleSaveProfile(data.profile);
        if (data.ocrMeta) setOcrMeta(data.ocrMeta);
        localStorage.setItem('career_ai_resume_text', data.rawResumeText || '');
        return data.profile as CandidateProfile;
      } catch (err: unknown) {
        setUploadError(err instanceof Error ? err.message : 'OCR extraction failed');
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [handleSaveProfile]
  );

  const handleSaveTracked = useCallback((app: TrackedApplication) => {
    setTrackedApps((prev) => {
      const next = [app, ...prev];
      localStorage.setItem(STORAGE_TRACKER, JSON.stringify(next));
      return next;
    });
  }, []);

  const handleUpdateTracked = useCallback((id: string, patch: Partial<TrackedApplication>) => {
    setTrackedApps((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, ...patch } : a));
      localStorage.setItem(STORAGE_TRACKER, JSON.stringify(next));
      return next;
    });
  }, []);

  const handleDeleteTracked = useCallback((id: string) => {
    setTrackedApps((prev) => {
      const next = prev.filter((a) => a.id !== id);
      localStorage.setItem(STORAGE_TRACKER, JSON.stringify(next));
      return next;
    });
  }, []);

  const handleMarkFinished = useCallback(() => {
    localStorage.setItem(STORAGE_ONBOARDED, 'true');
  }, []);

  const handleResetAll = useCallback(() => {
    setProfile(null);
    setOcrMeta(null);
    setUploadError(null);
    setTrackedApps([]);
    setStartOnDashboard(false);
    localStorage.removeItem(STORAGE_PROFILE);
    localStorage.removeItem(STORAGE_TRACKER);
    localStorage.removeItem(STORAGE_ONBOARDED);
    localStorage.removeItem('career_ai_job_search_ranked_v1');
    localStorage.removeItem('career_ai_resume_text');
  }, []);

  return (
    <>
      <Header />
      {hydrated ? (
        <OnboardingWizard
          profile={profile}
          ocrMeta={ocrMeta}
          isUploading={isUploading}
          uploadError={uploadError}
          trackedApps={trackedApps}
          startOnDashboard={startOnDashboard}
          onUploadFile={handleUploadFile}
          onSaveProfile={handleSaveProfile}
          onSaveTracked={handleSaveTracked}
          onUpdateTracked={handleUpdateTracked}
          onDeleteTracked={handleDeleteTracked}
          onResetAll={handleResetAll}
          onMarkFinished={handleMarkFinished}
        />
      ) : (
        <div style={{ minHeight: '100vh', background: '#0a0b0a' }} />
      )}
    </>
  );
}
