'use client';

import { useState, useRef } from 'react';
import {
  Upload,
  RotateCcw,
  CheckCircle2,
  ScanText,
  FileText,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { CandidateProfile, OcrMeta } from '@/lib/jobSearch/types';
import styles from './shared.module.css';

export interface UploadedResumePreview {
  url: string;
  type: 'pdf' | 'image';
  name: string;
}

interface SetupTabProps {
  profile: CandidateProfile | null;
  uploadedPreview: UploadedResumePreview | null;
  ocrMeta: OcrMeta | null;
  isUploading: boolean;
  uploadError: string | null;
  uploadSuccess: string | null;
  onUploadFile: (file: File) => void;
  onResetAll: () => void;
  onGoApply: () => void;
}

export default function SetupTab({
  profile,
  uploadedPreview,
  ocrMeta,
  isUploading,
  uploadError,
  uploadSuccess,
  onUploadFile,
  onResetAll,
  onGoApply,
}: SetupTabProps) {
  const [confirmReset, setConfirmReset] = useState('');
  const [showResetBox, setShowResetBox] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.splitWorkspace}>
      {/* LEFT COLUMN: Clean Resume Upload + OCR Status */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>
              <ScanText size={19} style={{ color: 'var(--text-accent)' }} /> Upload Your Resume
            </h2>
            <p className={styles.cardDesc}>
              Upload a PDF, image scan (PNG/JPG/WEBP), DOCX, or TXT. OCR extracts your details automatically in seconds and powers the rest of the suite.
            </p>
          </div>
          {(profile || uploadedPreview) && (
            <button
              type="button"
              className={styles.btnDanger}
              onClick={() => setShowResetBox((v) => !v)}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        {showResetBox && (
          <div className={`${styles.alert} ${styles.alertWarning}`}>
            Type <code>RESET</code> to clear your uploaded resume, profile, ranked jobs, and tracker.
            <div className={styles.btnRow} style={{ marginTop: 10 }}>
              <input
                className={styles.input}
                style={{ maxWidth: 160 }}
                placeholder="Type RESET"
                value={confirmReset}
                onChange={(e) => setConfirmReset(e.target.value)}
              />
              <button
                type="button"
                className={styles.btnDanger}
                disabled={confirmReset !== 'RESET'}
                onClick={() => {
                  onResetAll();
                  setConfirmReset('');
                  setShowResetBox(false);
                }}
              >
                Confirm Wipe
              </button>
            </div>
          </div>
        )}

        {uploadError && <div className={`${styles.alert} ${styles.alertError}`}>{uploadError}</div>}
        {uploadSuccess && (
          <div className={`${styles.alert} ${styles.alertSuccess}`}>
            <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} />
            {uploadSuccess}
          </div>
        )}

        <div
          className={styles.dropzone}
          onClick={() => !isUploading && fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (isUploading) return;
            const f = e.dataTransfer.files?.[0];
            if (f) onUploadFile(f);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && !isUploading && fileRef.current?.click()}
        >
          <div className={styles.dropIcon}>
            {isUploading ? (
              <span className={styles.spinner} style={{ width: 22, height: 22 }} />
            ) : (
              <Upload size={24} />
            )}
          </div>
          <strong style={{ fontSize: 15.5, display: 'block', marginBottom: 6 }}>
            {isUploading
              ? 'Extracting details with OCR...'
              : uploadedPreview
                ? uploadedPreview.name
                : 'Drop your resume or click to browse'}
          </strong>
          <div className={styles.muted}>
            {isUploading
              ? 'PaddleOCR / Vision OCR running (~2–5s)'
              : 'PDF, PNG, JPG, JPEG, WEBP, DOCX, TXT · Max 10 MB'}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt,.md"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {ocrMeta && (
          <div className={styles.chipRow} style={{ marginTop: 16 }}>
            <span className={`${styles.pill} ${styles.pillPurple}`}>
              <ScanText size={12} /> {ocrMeta.label}
            </span>
            <span className={`${styles.pill} ${styles.pillNeutral}`}>
              {ocrMeta.charCount.toLocaleString()} chars
            </span>
            {typeof ocrMeta.confidence === 'number' && ocrMeta.confidence > 0 && (
              <span className={`${styles.pill} ${styles.pillPass}`}>
                {Math.round(ocrMeta.confidence * 100)}% confidence
              </span>
            )}
            {ocrMeta.pages && (
              <span className={`${styles.pill} ${styles.pillNeutral}`}>
                {ocrMeta.pages} page(s)
              </span>
            )}
          </div>
        )}

        {profile && (
          <div
            className={styles.dimItem}
            style={{
              marginTop: 18,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 14 }}>
                <Sparkles size={15} style={{ color: 'var(--text-accent)' }} />
                {profile.fullName || 'Resume Ready'}
              </div>
              <div className={styles.muted} style={{ marginTop: 2 }}>
                {profile.experience.length} role(s) · {profile.primarySkills.length + profile.toolsAndCloud.length} skill(s) · {profile.education.length} education
              </div>
            </div>
            <button type="button" className={styles.btnAccent} onClick={onGoApply}>
              Evaluate &amp; Apply <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Pure Uploaded File Preview (old styled preview removed!) */}
      <div className={styles.stickyPanel}>
        <div className={styles.uploadPreviewCard}>
          <div className={styles.uploadPreviewBar}>
            <div className={styles.uploadFileMeta}>
              <FileText size={16} style={{ color: 'var(--text-accent)', flexShrink: 0 }} />
              <span className={styles.uploadFileName}>
                {uploadedPreview ? uploadedPreview.name : 'Uploaded Resume Preview'}
              </span>
            </div>
            {uploadedPreview && (
              <a
                href={uploadedPreview.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnSecondary}
                style={{ padding: '6px 12px', fontSize: 12 }}
              >
                <ExternalLink size={12} /> Open
              </a>
            )}
          </div>

          {uploadedPreview ? (
            <div className={styles.uploadCanvas}>
              {uploadedPreview.type === 'pdf' ? (
                <iframe
                  src={`${uploadedPreview.url}#toolbar=0&navpanes=0&view=FitH`}
                  title={uploadedPreview.name}
                  className={styles.rawDocFrame}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={uploadedPreview.url}
                  alt={uploadedPreview.name}
                  className={styles.rawDocImage}
                />
              )}
            </div>
          ) : profile?.rawResumeText ? (
            <div className={styles.uploadCanvas}>
              <div className={styles.docPreview} style={{ maxHeight: 680 }}>
                {profile.rawResumeText}
              </div>
            </div>
          ) : (
            <div className={styles.emptyPreview}>
              <div className={styles.dropIcon} style={{ marginBottom: 14 }}>
                <FileText size={24} />
              </div>
              <strong style={{ fontSize: 15, display: 'block', marginBottom: 6, color: 'var(--text-primary)' }}>
                No resume uploaded yet
              </strong>
              <p className={styles.muted} style={{ maxWidth: 300, margin: '0 auto' }}>
                Drop your PDF or resume image on the left to see the exact file displayed right here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
