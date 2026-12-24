import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0C0D0C',
          borderRadius: 40,
          border: '6px solid rgba(196, 248, 42, 0.35)',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            fontSize: 92,
            fontWeight: 800,
            letterSpacing: '-0.05em',
            lineHeight: 1,
          }}
        >
          <span style={{ color: '#FFFFFF' }}>c</span>
          <span style={{ color: '#C4F82A' }}>s</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
