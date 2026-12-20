'use client';

import { useState } from 'react';
import { Printer, Mail, Phone, MapPin, Minus, Plus } from 'lucide-react';
import { CandidateProfile } from '@/lib/jobSearch/types';
import styles from './resumePreview.module.css';

interface CoverLetterPreviewProps {
  profile: CandidateProfile;
  company: string;
  role: string;
  subject: string;
  bodyText: string;
}

export default function CoverLetterPreview({
  profile,
  company,
  role,
  subject,
  bodyText,
}: CoverLetterPreviewProps) {
  const [zoom, setZoom] = useState(0.88);
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const blocks = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=850,height=1050');
    if (!win) return;
    const esc = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const htmlBlocks = blocks
      .map((b) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^[-•*]\s+/.test(l.trim()))) {
          return `<ul>${lines.map((l) => `<li>${esc(l.replace(/^[-•*]\s+/, '').trim())}</li>`).join('')}</ul>`;
        }
        return `<p>${esc(b).replace(/\n/g, '<br/>')}</p>`;
      })
      .join('');
    win.document.write(`<!doctype html><html><head><title>Cover Letter — ${esc(company)}</title>
      <style>
        @page{size:A4;margin:0;}
        body{font-family:Inter,Segoe UI,Arial,sans-serif;margin:0;color:#1f2937;}
        .hdr{background:#0d0d0d;color:#fff;padding:26px 44px;border-bottom:4px solid #C4F82A;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
        .bdy{padding:28px 44px;font-size:12.5px;line-height:1.6;}
        .sub{background:#f8f9fa;border-left:3px solid #C4F82A;padding:10px 14px;font-weight:700;margin:16px 0;}
        p{margin:0 0 12px;} ul{margin:0 0 12px;padding-left:20px;} li{margin-bottom:4px;}
      </style></head><body>
      <div class="hdr"><h1 style="margin:0;font-size:24px;">${esc(profile.fullName)}</h1>
        <div style="font-size:11px;margin-top:6px;opacity:.85;">${[profile.email, profile.phone, profile.location].filter(Boolean).map(esc).join(' · ')}</div></div>
      <div class="bdy">
        <div style="display:flex;justify-content:space-between;color:#64748b;font-size:11.5px;"><span>Hiring Team, ${esc(company)}</span><span>${esc(today)}</span></div>
        <div class="sub">${esc(subject || `Application for ${role}`)}</div>
        ${htmlBlocks}
      </div></body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 200);
  };

  return (
    <div className={styles.studio}>
      <div className={styles.toolbar}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
          Formatted A4 Letterhead Preview
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className={styles.zoomBar}>
            <button type="button" className={styles.zoomBtn} onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}>
              <Minus size={12} />
            </button>
            <span style={{ minWidth: 36, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <button type="button" className={styles.zoomBtn} onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}>
              <Plus size={12} />
            </button>
          </div>
          <button type="button" className={styles.printBtn} onClick={handlePrint}>
            <Printer size={13} /> Save PDF
          </button>
        </div>
      </div>

      <div className={styles.viewport}>
        <div style={{ height: Math.round(920 * zoom), display: 'flex', justifyContent: 'center' }}>
          <div className={styles.letterSheet} style={{ transform: `scale(${zoom})` }}>
            <div className={styles.letterAccent}>
              <h2 className={styles.modernName}>{profile.fullName || 'Your Name'}</h2>
              {profile.headline && <p className={styles.modernHeadline}>{profile.headline}</p>}
              <div className={styles.modernContact}>
                {profile.email && <span className={styles.contactSpan}><Mail size={10} /> {profile.email}</span>}
                {profile.phone && <span className={styles.contactSpan}><Phone size={10} /> {profile.phone}</span>}
                {profile.location && <span className={styles.contactSpan}><MapPin size={10} /> {profile.location}</span>}
              </div>
            </div>

            <div className={styles.letterBody}>
              <div className={styles.letterMeta}>
                <span>
                  <strong style={{ color: '#0f172a' }}>To:</strong> Hiring Team, {company}
                </span>
                <span>{today}</span>
              </div>

              <div className={styles.letterSubject}>
                {subject || `Application for ${role}`}
              </div>

              {blocks.map((block, idx) => {
                const lines = block.split('\n');
                if (lines.every((l) => /^[-•*]\s+/.test(l.trim()))) {
                  return (
                    <ul key={idx} className={styles.bullets} style={{ fontSize: 12.2, marginBottom: 14 }}>
                      {lines.map((l, j) => (
                        <li key={j} style={{ marginBottom: 5 }}>
                          {l.replace(/^[-•*]\s+/, '').trim()}
                        </li>
                      ))}
                    </ul>
                  );
                }
                return (
                  <p key={idx} className={styles.letterParagraph}>
                    {block}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

