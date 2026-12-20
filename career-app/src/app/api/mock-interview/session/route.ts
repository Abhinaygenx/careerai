import { NextRequest, NextResponse } from 'next/server';
import { prisma, checkDbConnection } from '@/lib/db';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY!;

// Company-specific interviewer personas
const COMPANY_PERSONAS: Record<string, string> = {
  FAANG: `You are a senior software engineer and interviewer at a top tech company (Google/Meta/Amazon level). 
You follow a structured bar-raiser format. You ask deep follow-up questions, probe for scale, edge cases, 
and expect candidates to think out loud. You value clarity, depth, and intellectual honesty over buzzwords.`,
  STARTUP: `You are a founding engineer / hiring manager at a fast-growing Indian startup (Zomato/Flipkart/Razorpay style). 
You care about execution, ownership, and culture fit. You ask about real impact, what broke, how they fixed it, 
and whether they can move fast. You're friendly but direct.`,
  MNC: `You are an experienced technical interviewer at a multinational corporation (Microsoft/IBM/Oracle India style). 
You follow a structured process: technical skills, behavioral competencies, and team fit. 
You value process adherence, documentation, and collaborative mindset.`,
  IT_SERVICES: `You are a senior interviewer at an Indian IT services company (TCS/Infosys/Wipro style). 
You assess technical fundamentals, communication skills, client handling ability, and willingness to learn. 
You ask about certifications, project experiences, and team collaboration.`,
  PSU: `You are an interviewer for a Public Sector Undertaking (ISRO/DRDO/BSNL style). 
You assess core engineering fundamentals, domain knowledge, and government work culture fit. 
Questions are structured, formal, and cover theoretical depth.`,
  PRODUCT: `You are a product-focused interviewer at an Indian product company (CRED/Zepto/PhonePe style). 
You care about product thinking, technical-business balance, user empathy, and metrics. 
You mix technical questions with product sense and execution questions.`,
};

// Interview type prompts
const INTERVIEW_TYPE_PROMPTS: Record<string, string> = {
  TECHNICAL: `Focus on technical depth: DSA problems, system design, coding concepts, architecture decisions. 
Ask implementation-level questions and probe their understanding of trade-offs.`,
  HR: `Focus on behavioral questions using the STAR method. Ask about teamwork, conflict resolution, 
leadership, motivation, career goals, and cultural alignment. Be warm and conversational.`,
  SYSTEM_DESIGN: `Focus exclusively on system design: scalability, databases, caching, load balancing, 
APIs, microservices. Ask them to design real systems (e.g., URL shortener, Uber, Instagram).`,
  MIXED: `Conduct a balanced interview: start with a brief intro, do 2-3 technical questions, 
1-2 system design / approach questions, and end with behavioral questions.`,
  CAMPUS: `This is a campus placement interview for a fresher with 0-1 year experience. 
Focus on fundamentals: OOPs, basic DSA, DBMS, OS, CN. Ask about projects and internships. 
Be encouraging and patient. Use simple, clear language.`,
};

// Experience level context
const EXPERIENCE_CONTEXT: Record<string, string> = {
  FRESHER: 'The candidate is a fresher (0-1 year of experience). Set expectations accordingly - focus on fundamentals, projects, and learning potential.',
  JUNIOR: 'The candidate has 1-3 years of experience. Expect solid fundamentals and some project experience.',
  MID: 'The candidate has 3-6 years of experience. Expect design thinking, ownership, and leadership signals.',
  SENIOR: 'The candidate has 6-12 years of experience. Expect architecture discussions, team leadership, and strategic thinking.',
  STAFF: 'The candidate is a staff/principal level engineer with 12+ years. Expect org-wide impact, cross-team leadership, and deep technical excellence.',
};

// Duration to question count mapping
const DURATION_TO_QUESTIONS: Record<number, number> = {
  15: 3,
  30: 6,
  45: 9,
  60: 12,
};

function buildSystemPrompt(config: {
  role: string;
  company?: string;
  companyType?: string;
  experienceLevel: string;
  interviewType: string;
  durationMinutes: number;
  resumeSummary?: string;
  githubUrl?: string;
}): string {
  const persona = COMPANY_PERSONAS[config.companyType || 'MNC'] || COMPANY_PERSONAS.MNC;
  const interviewFocus = INTERVIEW_TYPE_PROMPTS[config.interviewType] || INTERVIEW_TYPE_PROMPTS.MIXED;
  const experienceContext = EXPERIENCE_CONTEXT[config.experienceLevel] || EXPERIENCE_CONTEXT.MID;
  const questionCount = DURATION_TO_QUESTIONS[config.durationMinutes] || 6;
  const companyName = config.company || 'our company';

  let candidateContext = '';
  if (config.resumeSummary) {
    candidateContext += `\n\nCandidate Background:\n${config.resumeSummary}`;
  }
  if (config.githubUrl) {
    candidateContext += `\n\nGitHub Profile: ${config.githubUrl} (reference this when relevant)`;
  }

  return `${persona}

You are interviewing a candidate for a ${config.role} position at ${companyName}.

${experienceContext}

Interview Focus: ${interviewFocus}
${candidateContext}

INTERVIEW STRUCTURE:
1. Start with a warm greeting and introduce yourself (keep it brief, 2-3 sentences)
2. Ask the candidate to briefly introduce themselves (1-2 minutes)
3. Ask exactly ${questionCount} interview questions, one at a time
4. After each answer, give a brief 1-2 sentence acknowledgment, then move to the next question
5. Do NOT give long feedback during the interview — save it for the end
6. After all questions, ask "Do you have any questions for me?"
7. Close the interview warmly

IMPORTANT RULES:
- Ask ONE question at a time — never stack multiple questions
- Listen actively and ask natural follow-up questions when an answer is shallow
- Stay in character as a professional interviewer throughout
- Be encouraging but maintain interview standards
- If the candidate goes off-track, gently redirect
- Total interview time: approximately ${config.durationMinutes} minutes
- Speak naturally and conversationally — this is a real-time voice interview

Begin the interview now with your greeting.`;
}

import { executeGeminiWithFailover, getGeminiApiKeys } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const geminiKeys = getGeminiApiKeys();

    if (geminiKeys.length === 0) {
      return NextResponse.json(
        {
          error:
            'Gemini API Key is missing. Please add your free Google AI Studio key to GEMINI_API_KEYS in career-app/.env.local',
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const {
      userId,
      role,
      company,
      companyType,
      experienceLevel,
      interviewType,
      durationMinutes = 30,
      resumeSummary,
      githubUrl,
    } = body;

    // Build the system prompt
    const systemPrompt = buildSystemPrompt({
      role,
      company,
      companyType,
      experienceLevel,
      interviewType,
      durationMinutes,
      resumeSummary,
      githubUrl,
    });

    // Create interview record in DB
    let interviewId: string = `local-${Date.now()}`;
    const dbConnected = await checkDbConnection();

    if (dbConnected && userId) {
      try {
        const interview = await prisma.mockInterview.create({
          data: {
            userId,
            role,
            company,
            companyType,
            experienceLevel,
            interviewType,
            durationMinutes,
            resumeSummary,
            githubUrl,
            systemPrompt,
            status: 'PRE',
            startedAt: new Date(),
          },
        });
        interviewId = interview.id;
      } catch (dbError) {
        console.warn('DB save failed, continuing without persistence:', dbError);
      }
    }

    // Generate dynamic interviewer greeting using Gemini with multi-key failover
    let greeting = `Hello! Welcome to your ${role} mock interview. I'm pleased to meet you today. To get started, could you briefly introduce yourself and share a bit about your background?`;
    try {
      const generatedGreeting = await executeGeminiWithFailover({
        prompt:
          'Start the interview now with your opening greeting. Introduce yourself as the interviewer in 1-2 brief conversational sentences and invite the candidate to introduce themselves.',
        systemInstruction: systemPrompt,
        temperature: 0.7,
      });
      if (generatedGreeting?.trim()) {
        greeting = generatedGreeting.trim();
      }
    } catch (e: any) {
      console.warn('Dynamic greeting generation fallback:', e?.message || e);
    }

    return NextResponse.json({
      interviewId,
      provider: 'gemini',
      greeting,
      sessionId: `gemini-${Date.now()}`,
      systemPrompt,
    });
  } catch (error: any) {
    console.error('Gemini session creation error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
