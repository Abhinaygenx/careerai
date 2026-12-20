import { NextRequest, NextResponse } from 'next/server';
import { executeGeminiJson } from '@/lib/gemini';
import { runPostingGuard } from '@/lib/jobSearch/postingGuard';
import { CandidateProfile, InterviewPrepPack } from '@/lib/jobSearch/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = body.profile as CandidateProfile | undefined;
    const company = String(body.company || '').trim();
    const role = String(body.role || '').trim();
    const stage = String(body.stage || 'Technical').trim();
    const postingText = String(body.postingText || '').trim();
    const submittedCv = String(body.submittedCv || '').trim();

    if (!profile) {
      return NextResponse.json({ error: 'Candidate profile is required.' }, { status: 400 });
    }
    if (!role) {
      return NextResponse.json({ error: 'Role title is required.' }, { status: 400 });
    }

    const safePosting = postingText ? runPostingGuard(postingText, 'text').cleanedText.slice(0, 8000) : '';

    const prompt = `Build a stage-specific Interview Prep Pack following the ai-job-search /interview workflow (07-interview-prep.md).

GROUNDING RULE:
Every STAR example MUST be grounded ONLY in the candidate's real experience, projects, or education below. NEVER invent fake employers, projects, or metrics. For gaps, write an honest bridge answer ("I haven't used X in production yet; here is how I handled adjacent Y and how I ramp up quickly").

Return ONLY valid JSON:
{
  "company": "",
  "role": "",
  "stage": "",
  "roleFocus": "1-2 sentences on what interviewers test at this specific stage",
  "companyTalkingPoints": ["3-4 grounded points to connect to the company/role"],
  "starExamples": [
    {
      "question": "",
      "category": "Behavioral|Technical|Role-Specific|Culture|Gap Bridge",
      "situation": "",
      "task": "",
      "action": "",
      "result": "",
      "isGapBridge": false
    }
  ],
  "technicalTopics": ["5-8 specific topics to revise for this role & stage"],
  "gapBridges": [{ "gap": "", "honestBridge": "" }],
  "questionsToAsk": ["4-5 smart, substantive questions for the interviewer"],
  "redFlagsToWatch": ["2-3 warning signs to listen for during the interview"]
}

STAGE: ${stage}
COMPANY: ${company || 'Target Company'}
ROLE: ${role}

<CANDIDATE_PROFILE>
${JSON.stringify({
  headline: profile.headline,
  experience: profile.experience,
  projects: profile.projects,
  primarySkills: profile.primarySkills,
  secondarySkills: profile.secondarySkills,
  education: profile.education,
})}
</CANDIDATE_PROFILE>

${submittedCv ? `<SUBMITTED_CV>\n${submittedCv.slice(0, 4000)}\n</SUBMITTED_CV>` : ''}
${safePosting ? `<JOB_POSTING>\n${safePosting}\n</JOB_POSTING>` : ''}`;

    const prepPack = await executeGeminiJson<InterviewPrepPack>({
      prompt,
      systemInstruction:
        'You are an expert technical and behavioral interview coach. Ground all STAR stories in real facts and give honest bridge answers for gaps.',
      temperature: 0.35,
    });

    return NextResponse.json({ prepPack });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate interview prep pack';
    console.error('[job-search/interview-prep]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

