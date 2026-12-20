import { NextRequest, NextResponse } from 'next/server';
import { prisma, checkDbConnection } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!userId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 });
    }

    const dbConnected = await checkDbConnection();
    if (!dbConnected) {
      return NextResponse.json({ interviews: [], message: 'DB not connected' });
    }

    const interviews = await prisma.mockInterview.findMany({
      where: { userId, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        role: true,
        company: true,
        companyType: true,
        interviewType: true,
        experienceLevel: true,
        durationMinutes: true,
        durationSeconds: true,
        scoreCard: true,
        createdAt: true,
        completedAt: true,
      },
    });

    return NextResponse.json({ interviews });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { interviewId, transcript } = body;

    const dbConnected = await checkDbConnection();
    if (!dbConnected || !interviewId || interviewId.startsWith('local-')) {
      return NextResponse.json({ success: false, message: 'DB not connected or local session' });
    }

    await prisma.mockInterview.update({
      where: { id: interviewId },
      data: {
        transcript: transcript,
        status: 'ACTIVE',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
