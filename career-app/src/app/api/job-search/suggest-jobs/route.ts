import { NextRequest, NextResponse } from 'next/server';
import { executeGeminiJson } from '@/lib/gemini';
import { CandidateProfile } from '@/lib/jobSearch/types';

export const runtime = 'nodejs';

export interface SuggestedRole {
  id: string;
  company: string;
  role: string;
  location: string;
  salary: string;
  matchScore: number;
  source: 'live' | 'ai-suggested';
  whyMatch: string;
  skills: string[];
  description: string;
  applyLinks: {
    linkedin: string;
    indeed: string;
    naukri: string;
  };
  url?: string;
}

const AUTO_APPLY_URL = process.env.AUTO_APPLY_SERVICE_URL || 'http://localhost:5000';

function buildSearchLinks(role: string, location: string) {
  const q = encodeURIComponent(role);
  const loc = encodeURIComponent(location || 'India');
  return {
    linkedin: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${loc}`,
    indeed: `https://in.indeed.com/jobs?q=${q}&l=${loc}`,
    naukri: `https://www.naukri.com/${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-jobs`,
  };
}

async function tryLiveScraper(role: string, location: string, resumeText: string): Promise<SuggestedRole[] | null> {
  try {
    const params = new URLSearchParams({
      search_term: role,
      location: location || 'India',
      results_wanted: '6',
      resume_text: resumeText.slice(0, 3000),
      platforms: 'indeed,glassdoor,google',
    });
    const res = await fetch(`${AUTO_APPLY_URL.replace(/\/$/, '')}/api/discover?${params}`, {
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data?.jobs) || data.jobs.length === 0) return null;

    return data.jobs.slice(0, 6).map((j: Record<string, unknown>, idx: number) => {
      const rTitle = String(j.position || role);
      const loc = String(j.location || location || 'India');
      return {
        id: `live-${idx}-${Date.now()}`,
        company: String(j.company || 'Employer'),
        role: rTitle,
        location: loc,
        salary: String(j.salary || 'Not listed'),
        matchScore: Number(j.matchScore) || 75,
        source: 'live',
        whyMatch: `Matched from live listings using your ${role} profile.`,
        skills: Array.isArray(j.skills) ? j.skills.slice(0, 5).map(String) : [],
        description: String(j.description || `${rTitle} role at ${String(j.company || 'Employer')}`),
        applyLinks: buildSearchLinks(rTitle, loc),
        url: typeof j.url === 'string' ? j.url : undefined,
      };
    });
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = body.profile as CandidateProfile | undefined;

    if (!profile) {
      return NextResponse.json({ error: 'Candidate profile is required.' }, { status: 400 });
    }

    const primaryRole = profile.targetRoles?.[0] || profile.headline || 'Software Engineer';
    const location = profile.location || profile.targetLocations?.[0] || 'India';

    // 1. Try live job scraper microservice first (fast 3.5s cap)
    const liveJobs = await tryLiveScraper(primaryRole, location, profile.rawResumeText || '');
    if (liveJobs && liveJobs.length > 0) {
      return NextResponse.json({
        mode: 'live',
        query: primaryRole,
        suggestions: liveJobs,
      });
    }

    // 2. Fast Gemini-matched role suggestions tailored precisely to the user's OCR profile
    const prompt = `Suggest 5 realistic, well-matched job openings/role profiles that fit this candidate's actual background and location.
Include a detailed, realistic job description for each so the user can immediately evaluate fit and tailor their resume, plus direct real job-search terms.

Return ONLY valid JSON:
{
  "suggestions": [
    {
      "company": "Real well-known hiring company or representative team in this market",
      "role": "Exact realistic job title",
      "location": "City or Remote",
      "salary": "Realistic range for market or 'Competitive'",
      "matchScore": 84,
      "whyMatch": "1 concise sentence citing specific skills/experience from the candidate profile",
      "skills": ["4-6 key skills for this role"],
      "description": "Concise 5-7 sentence job description including responsibilities, required skills, and nice-to-haves."
    }
  ]
}

CANDIDATE PROFILE:
${JSON.stringify({
  headline: profile.headline,
  location,
  workAuthorization: profile.workAuthorization,
  targetRoles: profile.targetRoles,
  primarySkills: profile.primarySkills,
  secondarySkills: profile.secondarySkills,
  toolsAndCloud: profile.toolsAndCloud,
  experience: profile.experience.map((e) => ({ role: e.role, company: e.company, duration: e.duration })),
  education: profile.education.map((e) => e.degree),
})}`;

    const data = await executeGeminiJson<{ suggestions: Array<Omit<SuggestedRole, 'id' | 'source' | 'applyLinks'>> }>({
      prompt,
      systemInstruction:
        'You are a practical career matching engine. Match roles honestly to the candidate profile skills and seniority.',
      temperature: 0.4,
    });

    const suggestions: SuggestedRole[] = (data.suggestions || []).slice(0, 5).map((s, idx) => ({
      id: `sug-${idx}-${Date.now()}`,
      company: s.company || 'Hiring Team',
      role: s.role || primaryRole,
      location: s.location || location,
      salary: s.salary || 'Competitive',
      matchScore: Math.min(98, Math.max(45, Number(s.matchScore) || 75)),
      source: 'ai-suggested',
      whyMatch: s.whyMatch || '',
      skills: Array.isArray(s.skills) ? s.skills.slice(0, 6) : [],
      description: s.description || '',
      applyLinks: buildSearchLinks(s.role || primaryRole, s.location || location),
    }));

    return NextResponse.json({
      mode: 'ai-suggested',
      query: primaryRole,
      suggestions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to suggest roles';
    console.error('[job-search/suggest-jobs]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

