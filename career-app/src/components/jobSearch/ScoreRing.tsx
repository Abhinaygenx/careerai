'use client';

interface ScoreRingProps {
  score: number;
  label?: string;
  size?: number;
}

export default function ScoreRing({ score, label, size = 86 }: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score || 0)));
  const stroke = 8;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (clamped / 100) * circ;

  const color =
    clamped >= 75 ? '#84cc16' : clamped >= 60 ? '#C4F82A' : clamped >= 45 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: size * 0.27, fontWeight: 800, color, lineHeight: 1 }}>
            {clamped}
          </span>
          <span style={{ fontSize: 9.5, color: 'var(--text-muted)', fontWeight: 600 }}>/100</span>
        </div>
      </div>
      {label && (
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</span>
      )}
    </div>
  );
}

