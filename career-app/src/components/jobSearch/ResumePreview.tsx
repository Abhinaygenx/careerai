'use client';

import { useState, useRef } from 'react';
import { Printer, Mail, Phone, MapPin, Globe, Minus, Plus } from 'lucide-react';
import { CandidateProfile, TailoredResumeData } from '@/lib/jobSearch/types';
import styles from './resumePreview.module.css';

export type ResumeTemplateId = 'modern' | 'executive' | 'minimal';

interface ResumePreviewProps {
  data: TailoredResumeData;
  initialTemplate?: ResumeTemplateId;
  compact?: boolean;
}

export function profileToResumeData(profile: CandidateProfile): TailoredResumeData {
  const skills: { category: string; items: string[] }[] = [];
  if (profile.primarySkills.length) skills.push({ category: 'Core Skills', items: profile.primarySkills });
  if (profile.secondarySkills.length) skills.push({ category: 'Additional Skills', items: profile.secondarySkills });
  if (profile.toolsAndCloud.length) skills.push({ category: 'Tools & Cloud', items: profile.toolsAndCloud });

  return {
    fullName: profile.fullName || 'Your Name',
    headline: profile.headline || '',
    email: profile.email || '',
    phone: profile.phone || '',
    location: profile.location || '',
    linkedinUrl: profile.linkedinUrl || '',
    githubUrl: profile.githubUrl || '',
    portfolioUrl: profile.portfolioUrl || '',
    summary: profile.summary || '',
    skills,
    experience: profile.experience.map((e) => ({
      role: e.role,
      company: e.company,
      duration: e.duration,
      location: e.location,
      bullets: e.highlights || [],
    })),
    projects: profile.projects || [],
    education: profile.education || [],
    certifications: profile.certifications || [],
    languages: profile.languages || [],
  };
}

export default function ResumePreview({
  data,
  initialTemplate = 'modern',
  compact = false,
}: ResumePreviewProps) {
  const [template, setTemplate] = useState<ResumeTemplateId>(initialTemplate);
  const [zoom, setZoom] = useState(compact ? 0.72 : 0.88);
  const sheetRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const el = sheetRef.current;
    if (!el) return;
    const win = window.open('', '_blank', 'width=900,height=1100');
    if (!win) return;

    const templateCss =
      template === 'executive'
        ? `body{font-family:Georgia,'Times New Roman',serif;color:#111827;margin:14mm;}
           .hdr{text-align:center;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:14px;}
           h1{font-size:24px;text-transform:uppercase;letter-spacing:.04em;margin:0;}
           h2{font-size:11px;text-transform:uppercase;letter-spacing:.1em;border-bottom:1px solid #9ca3af;padding-bottom:2px;margin:14px 0 6px;}`
        : template === 'minimal'
          ? `body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;margin:12mm;}
             .hdr{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1.5px solid #0f172a;padding-bottom:8px;margin-bottom:12px;}
             h1{font-size:22px;margin:0;letter-spacing:-.02em;}
             h2{font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;border-bottom:1px solid #cbd5e1;padding-bottom:2px;margin:12px 0 6px;}`
          : `body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#18181b;margin:0;}
             .hdr{background:#0d0d0d;color:#fff;padding:24px 36px;border-bottom:4px solid #C4F82A;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
             .bdy{padding:18px 36px;}
             h1{font-size:24px;margin:0;}
             h2{font-size:10.5px;text-transform:uppercase;letter-spacing:.12em;color:#0f0f0f;border-bottom:1.5px solid #C4F82A;padding-bottom:3px;margin:14px 0 7px;}`;

    const esc = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const contactLine = [data.email, data.phone, data.location, data.linkedinUrl, data.githubUrl]
      .filter(Boolean)
      .map(esc)
      .join(' · ');

    const bodyHtml = `
      ${data.summary ? `<h2>Profile</h2><p style="font-size:11px;line-height:1.48;margin:0;">${esc(data.summary)}</p>` : ''}
      ${
        data.skills.length
          ? `<h2>Core Skills</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;font-size:10.8px;">${data.skills
              .map((s) => `<div><strong>${esc(s.category)}:</strong> ${esc(s.items.join(', '))}</div>`)
              .join('')}</div>`
          : ''
      }
      ${
        data.experience.length
          ? `<h2>Experience</h2>${data.experience
              .map(
                (e) => `<div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;">
                    <div><strong>${esc(e.role)}</strong> · <span style="color:#4b5563;font-weight:600;">${esc(e.company)}</span></div>
                    <div style="font-size:10.5px;color:#64748b;">${esc(e.duration)}</div>
                  </div>
                  <ul style="margin:3px 0 0;padding-left:16px;font-size:10.8px;line-height:1.4;">${(e.bullets || [])
                    .map((b) => `<li>${esc(b)}</li>`)
                    .join('')}</ul>
                </div>`
              )
              .join('')}`
          : ''
      }
      ${
        data.projects.length
          ? `<h2>Projects</h2>${data.projects
              .map(
                (p) => `<div style="margin-bottom:7px;font-size:10.8px;">
                  <strong>${esc(p.name)}</strong>${p.techStack?.length ? ` <span style="color:#64748b;">(${esc(p.techStack.join(', '))})</span>` : ''}: ${esc(p.description)}
                </div>`
              )
              .join('')}`
          : ''
      }
      ${
        data.education.length
          ? `<h2>Education</h2>${data.education
              .map(
                (ed) => `<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
                  <div><strong>${esc(ed.degree)}</strong>, ${esc(ed.institution)}${ed.details ? ` — ${esc(ed.details)}` : ''}</div>
                  <div style="color:#64748b;">${esc(ed.year)}</div>
                </div>`
              )
              .join('')}`
          : ''
      }
      ${
        data.certifications.length
          ? `<h2>Certifications</h2><p style="font-size:10.8px;margin:0;">${data.certifications.map(esc).join(' · ')}</p>`
          : ''
      }
      ${
        data.languages.length
          ? `<h2>Languages</h2><p style="font-size:10.8px;margin:0;">${data.languages.map((l) => `${esc(l.language)} (${esc(l.level)})`).join(' · ')}</p>`
          : ''
      }
    `;

    win.document.write(`<!doctype html><html><head><title>${esc(data.fullName)} — Resume</title>
      <style>
        @page { size: A4; margin: ${template === 'modern' ? '0' : '10mm'}; }
        ${templateCss}
      </style></head><body>
      <div class="hdr">
        <h1>${esc(data.fullName)}</h1>
        ${data.headline ? `<div style="font-size:12px;margin:3px 0 6px;opacity:.9;">${esc(data.headline)}</div>` : ''}
        <div style="font-size:10.5px;opacity:.85;">${contactLine}</div>
      </div>
      <div class="bdy">${bodyHtml}</div>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 200);
  };

  const contacts = [
    data.email && { icon: <Mail size={10} />, text: data.email },
    data.phone && { icon: <Phone size={10} />, text: data.phone },
    data.location && { icon: <MapPin size={10} />, text: data.location },
    data.linkedinUrl && { icon: <Globe size={10} />, text: data.linkedinUrl.replace(/^https?:\/\/(www\.)?/i, '') },
    data.githubUrl && { icon: <Globe size={10} />, text: data.githubUrl.replace(/^https?:\/\/(www\.)?/i, '') },
  ].filter(Boolean) as { icon: React.ReactNode; text: string }[];

  const sectionTitleClass =
    template === 'executive'
      ? styles.execSectionTitle
      : template === 'minimal'
        ? styles.minSectionTitle
        : styles.modernSectionTitle;

  const renderSections = () => (
    <>
      {data.summary && (
        <section className={styles.modernSection}>
          <h3 className={sectionTitleClass}>Profile</h3>
          <p className={styles.summaryText}>{data.summary}</p>
        </section>
      )}

      {data.skills.length > 0 && (
        <section className={styles.modernSection}>
          <h3 className={sectionTitleClass}>Core Skills</h3>
          <div className={styles.skillsBento}>
            {data.skills.map((group, idx) => (
              <div key={idx} className={styles.skillBox}>
                <div className={styles.skillGroupLabel}>{group.category}</div>
                {template === 'modern' ? (
                  <div className={styles.tagRow}>
                    {group.items.map((item, j) => (
                      <span key={j} className={styles.tag}>{item}</span>
                    ))}
                  </div>
                ) : (
                  <div className={styles.skillGroupItems}>{group.items.join(', ')}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {data.experience.length > 0 && (
        <section className={styles.modernSection}>
          <h3 className={sectionTitleClass}>Experience</h3>
          <div className={template === 'modern' ? styles.timelineList : undefined}>
            {data.experience.map((exp, idx) => (
              <div key={idx} className={template === 'modern' ? styles.timelineItem : styles.expItem}>
                <div className={styles.expTop}>
                  <div>
                    <span className={styles.expRole}>{exp.role}</span>{' '}
                    <span className={styles.expCompany}>· {exp.company}</span>
                  </div>
                  <span className={styles.expDate}>
                    {exp.duration}
                    {exp.location ? ` | ${exp.location}` : ''}
                  </span>
                </div>
                {exp.bullets?.length > 0 && (
                  <ul className={styles.bullets}>
                    {exp.bullets.map((b, j) => (
                      <li key={j}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {data.projects.length > 0 && (
        <section className={styles.modernSection}>
          <h3 className={sectionTitleClass}>Selected Projects</h3>
          <div className={template === 'modern' ? styles.projGrid : undefined}>
            {data.projects.map((p, idx) => (
              <div key={idx} className={styles.projCard}>
                <div className={styles.expTop} style={{ marginBottom: 3 }}>
                  <span className={styles.expRole} style={{ fontSize: 11.8 }}>{p.name}</span>
                </div>
                <p className={styles.summaryText} style={{ fontSize: 10.6 }}>{p.description}</p>
                {p.techStack?.length > 0 && (
                  <div className={styles.tagRow} style={{ marginTop: 5 }}>
                    {p.techStack.slice(0, 5).map((t, j) => (
                      <span key={j} className={styles.tag}>{t}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {data.education.length > 0 && (
        <section className={styles.modernSection}>
          <h3 className={sectionTitleClass}>Education</h3>
          {data.education.map((edu, idx) => (
            <div key={idx} className={styles.eduRow}>
              <div>
                <div className={styles.eduDegree}>{edu.degree}</div>
                <div className={styles.eduInst}>
                  {edu.institution}
                  {edu.details ? ` — ${edu.details}` : ''}
                </div>
              </div>
              <span className={styles.expDate}>{edu.year}</span>
            </div>
          ))}
        </section>
      )}

      {(data.certifications.length > 0 || data.languages.length > 0) && (
        <div className={styles.skillsBento}>
          {data.certifications.length > 0 && (
            <section className={styles.modernSection}>
              <h3 className={sectionTitleClass}>Certifications</h3>
              <div className={styles.skillBox}>
                <div className={styles.skillGroupItems}>{data.certifications.join(' · ')}</div>
              </div>
            </section>
          )}
          {data.languages.length > 0 && (
            <section className={styles.modernSection}>
              <h3 className={sectionTitleClass}>Languages</h3>
              <div className={styles.skillBox}>
                <div className={styles.skillGroupItems}>
                  {data.languages.map((l) => `${l.language} (${l.level})`).join(' · ')}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );

  const scaledHeight = Math.round(980 * zoom);

  return (
    <div className={styles.studio}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.windowDots} aria-hidden="true">
            <span className={styles.dotRed} />
            <span className={styles.dotYellow} />
            <span className={styles.dotGreen} />
          </div>
          <div className={styles.templatePills} role="group" aria-label="Resume Template">
            {(['modern', 'executive', 'minimal'] as ResumeTemplateId[]).map((id) => (
              <button
                key={id}
                type="button"
                className={`${styles.templateBtn} ${template === id ? styles.templateBtnActive : ''}`}
                onClick={() => setTemplate(id)}
              >
                {id === 'modern' ? 'Modern' : id === 'executive' ? 'Executive' : 'Minimal'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className={styles.zoomBar}>
            <button
              type="button"
              className={styles.zoomBtn}
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              title="Zoom out"
            >
              <Minus size={12} />
            </button>
            <span style={{ minWidth: 36, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className={styles.zoomBtn}
              onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
              title="Zoom in"
            >
              <Plus size={12} />
            </button>
          </div>
          <button type="button" className={styles.printBtn} onClick={handlePrint}>
            <Printer size={13} /> Save PDF
          </button>
        </div>
      </div>

      <div className={styles.viewport} style={{ maxHeight: compact ? 620 : 780 }}>
        <div style={{ height: scaledHeight, display: 'flex', justifyContent: 'center' }}>
          <div
            ref={sheetRef}
            className={`${styles.sheet} ${
              template === 'executive'
                ? styles.tplExecutive
                : template === 'minimal'
                  ? styles.tplMinimal
                  : styles.tplModern
            }`}
            style={{ transform: `scale(${zoom})` }}
          >
            {template === 'modern' && (
              <>
                <header className={styles.modernHeader}>
                  <h2 className={styles.modernName}>{data.fullName || 'Your Name'}</h2>
                  {data.headline && <p className={styles.modernHeadline}>{data.headline}</p>}
                  <div className={styles.modernContact}>
                    {contacts.map((c, i) => (
                      <span key={i} className={styles.contactPill}>{c.icon} {c.text}</span>
                    ))}
                  </div>
                </header>
                <div className={styles.modernBody}>{renderSections()}</div>
              </>
            )}

            {template === 'executive' && (
              <>
                <header className={styles.execHeader}>
                  <h2 className={styles.execName}>{data.fullName || 'Your Name'}</h2>
                  {data.headline && <p className={styles.execHeadline}>{data.headline}</p>}
                  <div className={styles.execContact}>
                    {contacts.map((c, i) => (
                      <span key={i}>{c.text}</span>
                    ))}
                  </div>
                </header>
                {renderSections()}
              </>
            )}

            {template === 'minimal' && (
              <>
                <header className={styles.minHeader}>
                  <div>
                    <h2 className={styles.minName}>{data.fullName || 'Your Name'}</h2>
                    {data.headline && <p className={styles.minHeadline}>{data.headline}</p>}
                  </div>
                  <div className={styles.minContact}>
                    {contacts.map((c, i) => (
                      <div key={i}>{c.text}</div>
                    ))}
                  </div>
                </header>
                {renderSections()}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

