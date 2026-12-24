import { ImageResponse } from 'next/og';

export const size = {
  width: 96,
  height: 96,
};
export const contentType = 'image/png';

export default function Icon() {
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
          borderRadius: 22,
          border: '4px solid rgba(196, 248, 42, 0.35)',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            fontSize: 48,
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
