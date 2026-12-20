import { NextRequest, NextResponse } from 'next/server';
import { executeGeminiJson, executeGeminiVisionOcr } from '@/lib/gemini';
import { CandidateProfile, OcrMeta } from '@/lib/jobSearch/types';

export const runtime = 'nodejs';

const PADDLE_OCR_BASE =
  process.env.PADDLE_OCR_SERVICE_URL ||
  process.env.PYTHON_SERVICE_URL ||
  'http://localhost:8000';

const IMAGE_EXTS: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  const PDFParser = (await import('pdf2json')).default;
  return new Promise((resolve, reject) => {
    const parser = new PDFParser(null, true);
    parser.on('pdfParser_dataError', (errData: unknown) => {
      reject(errData instanceof Error ? errData : new Error('Failed to parse PDF file'));
    });
    parser.on('pdfParser_dataReady', () => {
      try {
        resolve(parser.getRawTextContent() || '');
      } catch (e) {
        reject(e);
      }
    });
    parser.parseBuffer(buffer);
  });
}

async function extractTextFromDocxBuffer(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value || '';
}

async function tryPaddleOcr(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{ text: string; confidence?: number; pages?: number } | null> {
  const base = PADDLE_OCR_BASE.replace(/\/$/, '');
  // Fast 1.2s health check so we never hang when PaddleOCR isn't running
  try {
    const health = await fetch(`${base}/health`, { signal: AbortSignal.timeout(1200) });
    if (!health.ok) return null;
    const hData = await health.json();
    if (!hData?.paddleocr) return null;
  } catch {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const form = new FormData();
    const uint8 = new Uint8Array(buffer);
    form.append('file', new Blob([uint8], { type: mimeType }), fileName);

    const res = await fetch(`${base}/ocr`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.text || String(data.text).trim().length < 25) return null;
    return {
      text: String(data.text),
      confidence: typeof data.confidence === 'number' ? data.confidence : undefined,
      pages: typeof data.page_count === 'number' ? data.page_count : undefined,
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    let rawText = '';
    let ocrMeta: OcrMeta = {
      engine: 'plain-text',
      label: 'Plain Text',
      charCount: 0,
    };

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const fallbackText = String(formData.get('resumeText') || '');
      const forceOcr = String(formData.get('forceOcr') || 'false') === 'true';

      if (file && file.size > 0) {
        if (file.size > 10 * 1024 * 1024) {
          return NextResponse.json({ error: 'File must be smaller than 10 MB.' }, { status: 400 });
        }
        const arrayBuf = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuf);
        const fileName = file.name || 'resume';
        const lower = fileName.toLowerCase();
        const imgExt = Object.keys(IMAGE_EXTS).find((ext) => lower.endsWith(ext));

        if (imgExt) {
          // Image resume -> PaddleOCR first, then Gemini Vision OCR fallback
          const mimeType = IMAGE_EXTS[imgExt];
          const paddle = await tryPaddleOcr(buffer, fileName, mimeType);
          if (paddle) {
            rawText = paddle.text;
            ocrMeta = {
              engine: 'paddleocr',
              label: 'PaddleOCR',
              confidence: paddle.confidence,
              pages: paddle.pages || 1,
              charCount: rawText.length,
              fileName,
              fileType: mimeType,
            };
          } else {
            rawText = await executeGeminiVisionOcr({
              base64Data: buffer.toString('base64'),
              mimeType,
            });
            ocrMeta = {
              engine: 'gemini-vision-ocr',
              label: 'Vision OCR (Gemini)',
              pages: 1,
              charCount: rawText.length,
              fileName,
              fileType: mimeType,
            };
          }
        } else if (lower.endsWith('.pdf')) {
          let pdfLayerText = '';
          try {
            pdfLayerText = (await extractTextFromPdfBuffer(buffer)).trim();
          } catch {
            pdfLayerText = '';
          }

          // OCR-first for scanned/complex PDFs or when forceOcr is enabled:
          // 1) PaddleOCR microservice (when running)
          // 2) Gemini Vision OCR fallback (with pdf-text fallback if Vision OCR errors)
          if (forceOcr || pdfLayerText.length < 150) {
            const paddle = await tryPaddleOcr(buffer, fileName, 'application/pdf');
            if (paddle) {
              rawText = paddle.text;
              ocrMeta = {
                engine: 'paddleocr',
                label: 'PaddleOCR',
                confidence: paddle.confidence,
                pages: paddle.pages,
                charCount: rawText.length,
                fileName,
                fileType: 'application/pdf',
              };
            } else {
              try {
                rawText = await executeGeminiVisionOcr({
                  base64Data: buffer.toString('base64'),
                  mimeType: 'application/pdf',
                });
                ocrMeta = {
                  engine: 'gemini-vision-ocr',
                  label: 'Vision OCR (Gemini)',
                  charCount: rawText.length,
                  fileName,
                  fileType: 'application/pdf',
                };
              } catch (ocrErr) {
                if (pdfLayerText.length >= 40) {
                  rawText = pdfLayerText;
                  ocrMeta = {
                    engine: 'pdf-text',
                    label: 'PDF Text Layer (OCR fallback)',
                    charCount: rawText.length,
                    fileName,
                    fileType: 'application/pdf',
                  };
                } else {
                  throw ocrErr;
                }
              }
            }
          } else {
            rawText = pdfLayerText;
            ocrMeta = {
              engine: 'pdf-text',
              label: 'PDF Text Layer',
              charCount: rawText.length,
              fileName,
              fileType: 'application/pdf',
            };
          }
        } else if (lower.endsWith('.docx')) {
          rawText = await extractTextFromDocxBuffer(buffer);
          ocrMeta = {
            engine: 'docx-text',
            label: 'DOCX Parser',
            charCount: rawText.length,
            fileName,
            fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          };
        } else if (lower.endsWith('.txt') || lower.endsWith('.md')) {
          rawText = buffer.toString('utf-8');
          ocrMeta = {
            engine: 'plain-text',
            label: 'Plain Text',
            charCount: rawText.length,
            fileName,
            fileType: 'text/plain',
          };
        } else {
          return NextResponse.json(
            { error: 'Unsupported format. Upload PDF, DOCX, PNG, JPG, WEBP, TXT, or MD.' },
            { status: 400 }
          );
        }
      } else {
        rawText = fallbackText;
        ocrMeta = {
          engine: 'plain-text',
          label: 'Plain Text',
          charCount: rawText.length,
        };
      }
    } else {
      const body = await req.json();
      rawText = String(body.resumeText || '');
      ocrMeta = {
        engine: 'plain-text',
        label: 'Plain Text',
        charCount: rawText.length,
      };
    }

    rawText = rawText.replace(/\r\n/g, '\n').trim();
    ocrMeta.charCount = rawText.length;

    if (rawText.length < 40) {
      return NextResponse.json(
        { error: 'Could not extract enough readable text (need at least 40 characters).' },
        { status: 400 }
      );
    }

    const prompt = `Extract a clean, factual CandidateProfile JSON object from the resume text below.
CRITICAL GROUNDING RULES:
- Extract ONLY facts present in the resume text. NEVER invent employers, metrics, degrees, skills, dates, or languages.
- Leave missing string fields as "" and missing arrays as [].
- Do NOT infer work authorization unless explicitly stated in the resume (otherwise leave "").
- Return ONLY valid JSON matching this exact schema:
{
  "fullName": "",
  "email": "",
  "phone": "",
  "location": "",
  "linkedinUrl": "",
  "githubUrl": "",
  "portfolioUrl": "",
  "headline": "concise role headline derived from resume",
  "summary": "2-3 sentence factual summary derived from resume",
  "workAuthorization": "",
  "permitLimits": "",
  "languages": [{ "language": "English", "level": "Professional" }],
  "primarySkills": ["core skills mentioned prominently"],
  "secondarySkills": ["other technical/domain skills mentioned"],
  "toolsAndCloud": ["platforms, tools, frameworks, cloud services"],
  "experience": [{ "role": "", "company": "", "duration": "", "location": "", "highlights": [""] }],
  "education": [{ "degree": "", "institution": "", "year": "", "details": "" }],
  "projects": [{ "name": "", "description": "", "techStack": [""], "link": "" }],
  "certifications": [],
  "careerGoals": [],
  "energizingTasks": [],
  "drainingTasks": [],
  "dealBreakers": [],
  "targetRoles": ["2-4 natural target role titles based on this background"],
  "targetLocations": ["city/country inferred from location or empty"]
}

RESUME TEXT:
${rawText.slice(0, 18000)}`;

    const parsed = await executeGeminiJson<Partial<CandidateProfile>>({
      prompt,
      systemInstruction:
        'You are a strict resume parser for a career assistant. Never fabricate or extrapolate facts.',
      temperature: 0.1,
    });

    const profile: CandidateProfile = {
      fullName: parsed.fullName || '',
      email: parsed.email || '',
      phone: parsed.phone || '',
      location: parsed.location || '',
      linkedinUrl: parsed.linkedinUrl || '',
      githubUrl: parsed.githubUrl || '',
      portfolioUrl: parsed.portfolioUrl || '',
      headline: parsed.headline || '',
      summary: parsed.summary || '',
      workAuthorization: parsed.workAuthorization || '',
      permitLimits: parsed.permitLimits || '',
      languages: Array.isArray(parsed.languages) ? parsed.languages : [],
      primarySkills: Array.isArray(parsed.primarySkills) ? parsed.primarySkills : [],
      secondarySkills: Array.isArray(parsed.secondarySkills) ? parsed.secondarySkills : [],
      toolsAndCloud: Array.isArray(parsed.toolsAndCloud) ? parsed.toolsAndCloud : [],
      experience: Array.isArray(parsed.experience) ? parsed.experience : [],
      education: Array.isArray(parsed.education) ? parsed.education : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
      careerGoals: Array.isArray(parsed.careerGoals) ? parsed.careerGoals : [],
      energizingTasks: Array.isArray(parsed.energizingTasks) ? parsed.energizingTasks : [],
      drainingTasks: Array.isArray(parsed.drainingTasks) ? parsed.drainingTasks : [],
      dealBreakers: Array.isArray(parsed.dealBreakers) ? parsed.dealBreakers : [],
      targetRoles: Array.isArray(parsed.targetRoles) ? parsed.targetRoles : [],
      targetLocations: Array.isArray(parsed.targetLocations) ? parsed.targetLocations : [],
      rawResumeText: rawText.slice(0, 20000),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ profile, rawResumeText: profile.rawResumeText, ocrMeta });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to parse CV';
    console.error('[job-search/parse-cv]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
