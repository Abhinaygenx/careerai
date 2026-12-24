import { NextResponse } from 'next/server';
import { getCalendarFeed } from '@/lib/internships';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const monthParam = searchParams.get('month');
  const isIndia = searchParams.get('india') !== 'false';
  const includeMeta = searchParams.get('meta') === '1';
  const forceRefresh = searchParams.get('refresh') === '1';

  try {
    const feed = await getCalendarFeed(monthParam, isIndia, forceRefresh);
    if (includeMeta) {
      return NextResponse.json(feed);
    }
    return NextResponse.json(feed.items);
  } catch (error) {
    console.error('Error fetching job calendar feed:', error);
    return NextResponse.json({ error: 'Failed to fetch opportunities' }, { status: 500 });
  }
}
