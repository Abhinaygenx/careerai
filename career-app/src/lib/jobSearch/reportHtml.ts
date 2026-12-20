import { ApplicationStatus, TrackedApplication } from './types';

const STATUS_ORDER: ApplicationStatus[] = [
  'Drafted',
  'Active',
  'Interview',
  'Offer',
  'Hired',
  'Rejected/Closed',
];

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  Drafted: '#6B7280',
  Active: '#4DA3FF',
  Interview: '#8B7CF7',
  Offer: '#10B981',
  Hired: '#84CC16',
  'Rejected/Closed': '#EF4444',
};

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildTrackerCsv(apps: TrackedApplication[]): string {
  const headers = [
    'date',
    'company',
    'role',
    'location',
    'channel',
    'status',
    'fit_score',
    'verdict',
    'deadline',
    'source_url',
    'notes',
  ];
  const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = apps.map((a) =>
    [
      a.date,
      a.company,
      a.role,
      a.location,
      a.channel,
      a.status,
      a.fitScore,
      a.verdict,
      a.deadline || '',
      a.sourceUrl || '',
      a.notes || '',
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildOfflineHtmlReport(apps: TrackedApplication[], candidateName: string): string {
  const counts: Record<ApplicationStatus, number> = {
    Drafted: 0,
    Active: 0,
    Interview: 0,
    Offer: 0,
    Hired: 0,
    'Rejected/Closed': 0,
  };
  for (const a of apps) counts[a.status] = (counts[a.status] || 0) + 1;

  const sent = apps.filter((a) => a.status !== 'Drafted');
  const progressed = sent.filter((a) => ['Interview', 'Offer', 'Hired'].includes(a.status)).length;
  const rejected = counts['Rejected/Closed'];
  const progressRate = sent.length ? `${Math.round((progressed / sent.length) * 100)}%` : '—';
  const rejectionRate = sent.length ? `${Math.round((rejected / sent.length) * 100)}%` : '—';

  const total = apps.length || 1;
  const stackSegs = STATUS_ORDER.filter((s) => counts[s] > 0)
    .map(
      (s) =>
        `<span style="width:${((counts[s] / total) * 100).toFixed(2)}%;background:${STATUS_COLORS[s]}" title="${esc(s)}: ${counts[s]}"></span>`
    )
    .join('');

  const legend = STATUS_ORDER.filter((s) => counts[s] > 0)
    .map(
      (s) =>
        `<li><span class="sw" style="background:${STATUS_COLORS[s]}"></span>${esc(s)} <strong>${counts[s]}</strong> <span class="muted">${Math.round((counts[s] / total) * 100)}%</span></li>`
    )
    .join('');

  const tableRows = apps
    .map(
      (a) => `<tr>
        <td>${esc(a.date)}</td>
        <td><strong>${esc(a.company)}</strong></td>
        <td>${esc(a.role)}</td>
        <td>${esc(a.location)}</td>
        <td><span class="pill" style="background:${STATUS_COLORS[a.status]}22;color:${STATUS_COLORS[a.status]}">${esc(a.status)}</span></td>
        <td>${esc(a.fitScore)}/100</td>
        <td>${esc(a.deadline || '—')}</td>
        <td>${esc(a.notes || '—')}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Job Search Dashboard — ${esc(candidateName || 'careerstart.in')}</title>
<style>
  :root { --bg:#f8f9fa; --card:#fff; --text:#0f0f0f; --muted:#6b7280; --border:#e5e7eb; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#0f0f0f; --card:#161616; --text:#f9fafb; --muted:#9ca3af; --border:#2d2d2d; }
  }
  * { box-sizing:border-box; }
  body { margin:0; padding:32px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; background:var(--bg); color:var(--text); }
  .wrap { max-width:1100px; margin:0 auto; }
  h1 { margin:0 0 6px; font-size:26px; }
  .sub { color:var(--muted); margin-bottom:24px; font-size:14px; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:12px; margin-bottom:20px; }
  .kpi { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:14px 16px; }
  .kpi .lbl { color:var(--muted); font-size:12px; }
  .kpi .num { font-size:24px; font-weight:700; margin-top:4px; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:20px; margin-bottom:20px; }
  .stack { display:flex; height:18px; border-radius:999px; overflow:hidden; background:var(--border); margin:12px 0; }
  .stack span { display:block; height:100%; }
  .legend { list-style:none; padding:0; margin:12px 0 0; display:flex; flex-wrap:wrap; gap:14px; font-size:13px; }
  .legend li { display:flex; align-items:center; gap:6px; }
  .sw { width:10px; height:10px; border-radius:3px; display:inline-block; }
  .muted { color:var(--muted); }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:10px 8px; border-bottom:1px solid var(--border); }
  th { color:var(--muted); font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:0.04em; }
  .pill { padding:3px 9px; border-radius:999px; font-weight:600; font-size:12px; white-space:nowrap; }
  .table-wrap { overflow-x:auto; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Job Search Pipeline Dashboard</h1>
  <div class="sub">Generated offline by careerstart.in AI Job Search${candidateName ? ` for ${esc(candidateName)}` : ''} on ${esc(new Date().toISOString().slice(0, 10))}</div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Sent</div><div class="num">${sent.length}</div></div>
    <div class="kpi"><div class="lbl">Active</div><div class="num">${counts.Active}</div></div>
    <div class="kpi"><div class="lbl">Interview</div><div class="num">${counts.Interview}</div></div>
    <div class="kpi"><div class="lbl">Offer</div><div class="num">${counts.Offer}</div></div>
    <div class="kpi"><div class="lbl">Hired</div><div class="num">${counts.Hired}</div></div>
    <div class="kpi"><div class="lbl">Closed</div><div class="num">${rejected}</div></div>
    <div class="kpi"><div class="lbl">Drafted</div><div class="num">${counts.Drafted}</div></div>
    <div class="kpi"><div class="lbl">Past CV screen</div><div class="num">${progressRate}</div></div>
    <div class="kpi"><div class="lbl">Rejection rate</div><div class="num">${rejectionRate}</div></div>
  </div>
  <div class="card">
    <strong>Status Mix</strong>
    <div class="stack">${stackSegs}</div>
    <ul class="legend">${legend || '<li class="muted">No applications yet.</li>'}</ul>
  </div>
  <div class="card table-wrap">
    <strong>Applications (${apps.length})</strong>
    <table>
      <thead><tr><th>Date</th><th>Company</th><th>Role</th><th>Location</th><th>Status</th><th>Fit</th><th>Deadline</th><th>Notes</th></tr></thead>
      <tbody>${tableRows || '<tr><td colspan="8" class="muted">No tracked applications yet.</td></tr>'}</tbody>
    </table>
  </div>
</div>
</body>
</html>`;
}

