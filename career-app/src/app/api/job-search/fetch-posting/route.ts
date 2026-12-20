import { NextRequest, NextResponse } from 'next/server';
import { runPostingGuard } from '@/lib/jobSearch/postingGuard';
import { isSafePublicUrl, verifySourceHost } from '@/lib/jobSearch/sourceHost';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = String(body.input || '').trim();

    if (!input) {
      return NextResponse.json({ error: 'Please paste a job posting URL or description.' }, { status: 400 });
    }

    const looksLikeUrl = /^https?:\/\/\S+$/i.test(input);

    if (!looksLikeUrl) {
      const guard = runPostingGuard(input, 'text');
      const hostCheck = verifySourceHost(null);
      return NextResponse.json({
        sourceType: 'text',
        sourceUrl: '',
        hostCheck,
        guard,
      });
    }

    const safe = isSafePublicUrl(input);
    if (!safe.ok || !safe.parsed) {
      return NextResponse.json(
        { error: safe.reason || 'URL is not allowed.' },
        { status: 400 }
      );
    }

    const hostCheck = verifySourceHost(input);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(safe.parsed.toString(), {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timer);

      if (!res.ok) {
        return NextResponse.json(
          {
            error: `Job board returned HTTP ${res.status}. Many portals block automated fetches — please copy and paste the full job description text directly.`,
            hostCheck,
            needsPaste: true,
          },
          { status: 422 }
        );
      }

      const contentType = res.headers.get('content-type') || '';
      const rawBody = await res.text();
      const mode = contentType.includes('text/html') ? 'html' : 'text';
      const guard = runPostingGuard(rawBody.slice(0, 250000), mode);

      if (guard.verdict === 'refused' || guard.cleanedText.length < 120) {
        return NextResponse.json(
          {
            error:
              'Could not extract readable job text from that URL (it may require login or JavaScript rendering). Please paste the job description text directly.',
            hostCheck,
            guard,
            needsPaste: true,
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        sourceType: 'url',
        sourceUrl: input,
        hostCheck,
        guard: {
          ...guard,
          cleanedText: guard.cleanedText.slice(0, 18000),
        },
      });
    } catch (fetchErr: unknown) {
      clearTimeout(timer);
      const isTimeout = fetchErr instanceof Error && fetchErr.name === 'AbortError';
      return NextResponse.json(
        {
          error: isTimeout
            ? 'Fetching the job posting timed out. Please paste the full job description text directly.'
            : 'Unable to fetch that URL directly. Please paste the full job description text instead.',
          hostCheck,
          needsPaste: true,
        },
        { status: 422 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to inspect posting';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

