import { NextRequest, NextResponse } from 'next/server';
import { prisma, checkDbConnection } from '@/lib/db';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY!;

interface TranscriptTurn {
  role: 'ai' | 'user';
  content: string;
  timestamp?: number;
}

const SCORING_PROMPT = (
  role: string,
  interviewType: string,
  experienceLevel: string,
  transcript: TranscriptTurn[]
) => {
  const transcriptText = transcript
    .map((t) => `${t.role === 'ai' ? 'INTERVIEWER' : 'CANDIDATE'}: ${t.content}`)
    .join('\n\n');

  return `You are an expert interview evaluator. Analyze this ${interviewType} interview for a ${role} position (${experienceLevel} level candidate) and provide a comprehensive evaluation.

TRANSCRIPT:
---
${transcriptText}
---

Evaluate the candidate on these 6 dimensions (score 0-10 each):

1. **Communication Clarity** — Is their speech clear, structured, and concise? Do they use simple language to explain complex ideas?
2. **Technical Accuracy** — Are their technical answers correct? Do they understand underlying concepts?
3. **Problem-Solving Approach** — Do they think structured (STAR method for behavioral, systematic for technical)? Do they clarify before answering?
4. **Domain Knowledge** — How deep is their role-specific expertise? Do they demonstrate hands-on experience?
5. **Confidence & Delivery** — Are they composed? Do they handle tough questions well? Is their pacing good?
6. **Engagement & Curiosity** — Do they ask good questions at the end? Are they curious and enthusiastic?

Respond ONLY with valid JSON in this exact format:
{
  "scores": {
    "communicationClarity": { "score": 7, "justification": "..." },
    "technicalAccuracy": { "score": 8, "justification": "..." },
    "problemSolvingApproach": { "score": 6, "justification": "..." },
    "domainKnowledge": { "score": 7, "justification": "..." },
    "confidenceDelivery": { "score": 8, "justification": "..." },
    "engagementCuriosity": { "score": 5, "justification": "..." }
  },
  "overallScore": 68,
  "verdict": "HIRE",
  "verdictLabel": "Good candidate — recommend for next round",
  "strengths": [
    "Strong system design thinking with clear trade-off analysis",
    "Excellent communication — explains complex concepts simply",
    "Shows real ownership and impact in past projects"
  ],
  "improvements": [
    {
      "area": "DSA fundamentals",
      "tip": "Practice time complexity analysis for tree traversal problems on LeetCode medium"
    },
    {
      "area": "Behavioral structure",
      "tip": "Use the STAR method more consistently — currently answers lack clear 'Result' quantification"
    },
    {
      "area": "Asking questions",
      "tip": "Prepare 3-5 thoughtful questions about team culture, tech stack, and growth opportunities"
    }
  ],
  "practiceQuestions": [
    {
      "question": "Design a rate limiter for a payment API handling 10M requests/day",
      "category": "System Design",
      "reason": "Based on your system design answer, practice more on distributed rate limiting patterns"
    },
    {
      "question": "Tell me about a time you had to make a difficult technical decision under time pressure",
      "category": "Behavioral",
      "reason": "Your behavioral answers lacked specific metrics and outcomes"
    },
    {
      "question": "Implement LRU cache with O(1) get and put operations",
      "category": "DSA",
      "reason": "Core data structure question common in your target companies"
    }
  ],
  "highlights": [
    { "turn": 3, "note": "Excellent answer — clearly explained trade-offs between SQL and NoSQL" },
    { "turn": 7, "note": "Good recovery when pressed on scalability — showed depth of knowledge" }
  ]
}

Verdict options: "STRONG_HIRE" (85+), "HIRE" (65-84), "LEAN_HIRE" (50-64), "NO_HIRE" (<50)
Overall score is a weighted average (Technical+Domain = 40%, Communication+ProblemSolving = 35%, Confidence+Engagement = 25%)`;
};

import { executeGeminiJson, getGeminiApiKeys } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const geminiKeys = getGeminiApiKeys();

    if (geminiKeys.length === 0) {
      return NextResponse.json(
        { error: 'Gemini API key missing. Please add GEMINI_API_KEYS to career-app/.env.local' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { interviewId, transcript, role, interviewType, experienceLevel, durationSeconds } = body;

    if (!transcript || !Array.isArray(transcript) || transcript.length === 0) {
      return NextResponse.json({ error: 'No transcript provided' }, { status: 400 });
    }

    // Score using Gemini Free Tier with automatic key rotation & failover
    const scoreCard = await executeGeminiJson({
      prompt: SCORING_PROMPT(role, interviewType, experienceLevel, transcript),
      systemInstruction:
        'You are an expert interview evaluator. Evaluate the candidate carefully and respond ONLY with valid JSON in the requested format without markdown code blocks.',
      temperature: 0.2,
    });

    // Save results to DB
    const dbConnected = await checkDbConnection();
    if (dbConnected && interviewId && !interviewId.startsWith('local-')) {
      try {
        await prisma.mockInterview.update({
          where: { id: interviewId },
          data: {
            status: 'COMPLETED',
            transcript: transcript,
            scoreCard: scoreCard,
            practiceQuestions: scoreCard.practiceQuestions,
            durationSeconds: durationSeconds || null,
            completedAt: new Date(),
          },
        });
      } catch (dbError) {
        console.warn('DB update failed:', dbError);
      }
    }

    return NextResponse.json({ scoreCard, interviewId });
  } catch (error: any) {
    console.error('Feedback generation error:', error);
    return NextResponse.json({ error: error.message || 'Scoring failed' }, { status: 500 });
  }
}
