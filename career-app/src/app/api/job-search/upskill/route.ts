import { NextRequest, NextResponse } from 'next/server';
import { executeGeminiJson } from '@/lib/gemini';
import { runPostingGuard } from '@/lib/jobSearch/postingGuard';
import { CandidateProfile, RankedJobItem, SkillGapEntry, TrackedApplication, UpskillReport } from '@/lib/jobSearch/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = body.profile as CandidateProfile | undefined;
    const mode = (body.mode === 'targeted' ? 'targeted' : 'aggregate') as 'targeted' | 'aggregate';
    const targetPostingText = String(body.postingText || '').trim();
    const trackedApps = (body.trackedApps || []) as TrackedApplication[];
    const rankedJobs = (body.rankedJobs || []) as RankedJobItem[];

    if (!profile) {
      return NextResponse.json({ error: 'Candidate profile is required.' }, { status: 400 });
    }

    const candidateSkills = new Set(
      [...profile.primarySkills, ...profile.secondarySkills, ...profile.toolsAndCloud]
        .map((s) => s.toLowerCase().trim())
        .filter(Boolean)
    );

    let sourceSummary = '';
    let analyzedCount = 0;
    let skippedVetoedCount = 0;
    let targetLabel = 'Tracked & Ranked Jobs';

    if (mode === 'targeted') {
      if (targetPostingText.length < 40) {
        return NextResponse.json({ error: 'Paste a job description for targeted upskill analysis.' }, { status: 400 });
      }
      const clean = runPostingGuard(targetPostingText, 'text').cleanedText.slice(0, 10000);
      sourceSummary = `SINGLE TARGET JOB POSTING:\n${clean}`;
      analyzedCount = 1;
      targetLabel = 'Target Job Posting';
    } else {
      // Aggregate mode: merge trackedApps + rankedJobs with score >= 45 & no veto
      const keptRanked = rankedJobs.filter((r) => {
        if (r.vetoed) {
          skippedVetoedCount++;
          return false;
        }
        return r.overallScore >= 45 && (r.gaps?.length || 0) > 0;
      });

      const mergedMap = new Map<string, { role: string; company: string; score: number; weight: number; gaps: string[]; source: string }>();

      for (const r of keptRanked) {
        const key = `${r.company.toLowerCase().trim()}::${r.role.toLowerCase().trim()}`;
        const weight = Number(((100 - Math.min(100, Math.max(0, r.overallScore))) / 100).toFixed(2));
        mergedMap.set(key, {
          role: r.role,
          company: r.company,
          score: r.overallScore,
          weight,
          gaps: r.gaps || [],
          source: 'recorded gap (ranked)',
        });
      }

      for (const a of trackedApps) {
        const key = `${a.company.toLowerCase().trim()}::${a.role.toLowerCase().trim()}`;
        const weight = Number(((100 - Math.min(100, Math.max(0, a.fitScore))) / 100).toFixed(2));
        const existing = mergedMap.get(key);
        if (existing) {
          // Prefer tracker fitScore weight, keep recorded gaps
          existing.score = a.fitScore;
          existing.weight = weight;
          if ((a.gaps?.length || 0) > 0) existing.gaps = a.gaps!;
          existing.source = 'recorded gap (tracked)';
        } else {
          mergedMap.set(key, {
            role: a.role,
            company: a.company,
            score: a.fitScore,
            weight,
            gaps: a.gaps || [],
            source: (a.gaps?.length || 0) > 0 ? 'recorded gap (tracked)' : 'inferred from role',
          });
        }
      }

      const items = Array.from(mergedMap.values());
      if (items.length === 0) {
        return NextResponse.json(
          { error: 'No tracked applications or ranked jobs (score >= 45) found yet. Rank or track a job first, or switch to Targeted mode.' },
          { status: 400 }
        );
      }

      analyzedCount = items.length;
      sourceSummary = `AGGREGATE JOBS (${items.length} jobs, weighted by (100 - fitScore)/100):\n${JSON.stringify(items)}`;
    }

    const prompt = `Run the ai-job-search /upskill workflow (Pass 1 hard-skill diff + Pass 2 LLM synthesis).

Exclude skills the candidate already has: ${Array.from(candidateSkills).join(', ')}.

Produce a prioritized Skill Gap Heatmap combining:
- hard: explicit technical/programming/framework gaps
- domain: industry/domain knowledge gaps
- soft: leadership/stakeholder/way-of-working gaps
- tooling: cloud/CI-CD/MLOps/process gaps
- credential: certifications mentioned or strongly valued

Assign priority:
- Critical: appears most often or core required gap
- High: significant recurring or important gap
- Medium: secondary/preferred gap
- Low: nice-to-have

Group by logical "theme" (e.g., Cloud & Infrastructure, System Design, AI/ML, Domain Knowledge, Soft Skills, Certifications).
For each gap, provide tailored "studyDirection" explaining what the candidate can SKIP based on what they already know, and where to START, plus realistic "estimatedHours" (e.g. "~20h", "~40h").

Return ONLY valid JSON:
{
  "summary": "2-3 sentence executive summary of the highest-ROI learning focus",
  "gaps": [
    {
      "skill": "",
      "priority": "Critical|High|Medium|Low",
      "type": "hard|domain|soft|tooling|credential",
      "gapSource": "e.g. 2 jobs (score 0.65) or required or LLM synthesis",
      "weightScore": 0.5,
      "studyDirection": "",
      "estimatedHours": "~20h",
      "theme": "",
      "recommendedResources": [
        { "title": "", "type": "Docs|Course|Book|Hands-on Lab", "reason": "", "searchQuery": "clean search query to find it" }
      ]
    }
  ]
}

<CANDIDATE_PROFILE>
${JSON.stringify({
  headline: profile.headline,
  primarySkills: profile.primarySkills,
  secondarySkills: profile.secondarySkills,
  toolsAndCloud: profile.toolsAndCloud,
  experience: profile.experience.map((e) => ({ role: e.role, company: e.company, highlights: e.highlights.slice(0, 2) })),
  certifications: profile.certifications,
})}
</CANDIDATE_PROFILE>

<SOURCE_DATA>
${sourceSummary}
</SOURCE_DATA>`;

    const llmResult = await executeGeminiJson<{ summary: string; gaps: SkillGapEntry[] }>({
      prompt,
      systemInstruction:
        'You are a pragmatic career advisor building a high-ROI skill-gap roadmap. Never fabricate URLs; provide clean search queries instead.',
      temperature: 0.3,
    });

    const report: UpskillReport = {
      mode,
      targetLabel,
      analyzedCount,
      skippedVetoedCount,
      gaps: Array.isArray(llmResult.gaps) ? llmResult.gaps : [],
      summary: llmResult.summary || '',
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ report });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to run upskill analysis';
    console.error('[job-search/upskill]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

