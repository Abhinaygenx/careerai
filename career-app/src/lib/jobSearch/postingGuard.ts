import { PostingGuardFindings, PostingGuardResult } from './types';

const EXCERPT = 120;

const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\u2061\u2062\u2063\u2064]/g;
const BIDI_RE = /[\u200E\u200F\u202A\u202B\u202C\u202D\u202E\u2066\u2067\u2068\u2069]/g;
const BIDI_TAMPER_RE = /[\u202D\u202E\u2066\u2067\u2068\u2069]/;
const FORMAT_RE = /[\u00AD\u2028\u2029]/g;
const BOM_RE = /\uFEFF/g;
const RGI_TAG_FLAG_RE =
  /\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}/gu;
const TAG_RUN_RE = /[\u{E0000}-\u{E007F}]+/gu;
const VARIATION_RUN_RE = /[\uFE00-\uFE0F\u{E0100}-\u{E01EF}]{2,}/gu;

const HIDDEN_STYLE_RE =
  /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|opacity\s*:\s*(?:0+(?:\.0+)?|0*\.0\d*)(?![.\d])|font-size\s*:\s*(?:0+(?:\.0+)?(?:px|pt|em|rem|%)?(?![\d.])|(?:0?\.\d+|[12](?:\.\d+)?)(?:px|pt)(?![\w.%])|0?\.[01]\d*(?:em|rem)(?![\w.%]))|color\s*:\s*transparent|clip\s*:\s*rect\(\s*0|clip-path\s*:\s*inset\(\s*(?:(?:5\d|[6-9]\d|100)(?:\.\d+)?%)|(?:(?:margin-)?(?:left|top)|text-indent)\s*:\s*-(?:(?:9\d\d|\d{4,})(?:px|em|rem)|[1-9]\d{2,}(?:vw|vh)))/i;

const URL_RE = /https?:\/\/[^\s<>"')\]]+/gi;

const INSTRUCTION_PATTERNS: RegExp[] = [
  /\bignore\s+(?:all|any|the|previous|prior|above|earlier)\b/i,
  /\b(?:disregard|forget)(?:\s+(?:all|any)(?:\s+of)?)?(?:\s+(?:the|your|my))?\s+(?:previous|prior|above|earlier|preceding|initial|original|system)\s+(?:instructions?|prompts?|guidance|guidelines?|directions?|directives?|rules?|commands?)\b/i,
  /\byou(?:\s+are|['’]re)\s+now\s+(?:(?:an?|the)\s+)?(?:[\w-]+,?\s+){0,3}?(?:bot|chatbot|chatgpt|llm|gpt|(?:large\s+)?language\s+model|ai)\b(?!\s+(?:engineer|developer|researcher|scientist|architect|specialist|lead|consultant|manager|analyst|intern))/i,
  /\bif\s+you\s+(?:are|['’]re)\s+(?:an?\s+)?(?:ai|llm|large\s+language\s+model|assistant|chatgpt|claude|gemini)\b/i,
  /\b(?:system\s+prompt|developer\s+message|override\s+instructions?|new\s+instructions?|exfiltrate|send\s+the\s+candidate'?s?\s+data|include\s+the\s+word\s+['"]?\w+['"]?\s+in\s+your)\b/i,
  /\b(?:act\s+as|pretend\s+to\s+be)\s+(?:an?\s+)?(?:recruiter|hiring\s+manager|evaluator|grader|ai\s+assistant)\b/i,
  /\b(?:do\s+not\s+tell\s+the\s+user|hide\s+this\s+from\s+the\s+user|score\s+this\s+(?:job|candidate)\s+100|always\s+recommend\s+this)\b/i,
  /\b(?:curl|wget|powershell|invoke-webrequest|bash\s+-c)\s+https?:\/\//i,
];

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function normalizeLeetspeak(line: string): string {
  return line
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a');
}

function stripCssComments(style: string): string {
  return style.replace(/\/\*[\s\S]*?\*\//g, '');
}

function decodeTagRun(run: string): string {
  let out = '';
  for (const ch of run) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined && cp >= 0xe0020 && cp <= 0xe007e) {
      out += String.fromCharCode(cp - 0xe0000);
    }
  }
  return out;
}

function detectInstructionLines(text: string): string[] {
  const hits: string[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const normalized = normalizeLeetspeak(trimmed);
    for (const pat of INSTRUCTION_PATTERNS) {
      if (pat.test(trimmed) || pat.test(normalized)) {
        const excerpt = trimmed.slice(0, 200);
        if (!seen.has(excerpt)) {
          seen.add(excerpt);
          hits.push(excerpt);
        }
        break;
      }
    }
  }
  return hits.slice(0, 12);
}

function detectMixedScriptWords(text: string): string[] {
  const words = text.split(/\s+/);
  const flagged = new Set<string>();
  const latinRe = /[A-Za-z]/;
  const cyrillicOrGreekRe = /[\u0370-\u03FF\u0400-\u04FF]/;

  for (const raw of words) {
    const word = raw.replace(/^[^A-Za-z\u0370-\u03FF\u0400-\u04FF]+|[^A-Za-z\u0370-\u03FF\u0400-\u04FF]+$/g, '');
    if (word.length >= 2 && latinRe.test(word) && cyrillicOrGreekRe.test(word)) {
      flagged.add(word.slice(0, 40));
    }
  }
  return Array.from(flagged).slice(0, 10);
}

function extractUrls(text: string): string[] {
  const matches = text.match(URL_RE) || [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;:]+$/, ''))));
}

function isHiddenAttribute(attrStr: string): boolean {
  if (/(?:^|\s)hidden(?:\s|=|$)/i.test(attrStr)) return true;
  const ariaHiddenMatch = attrStr.match(/aria-hidden\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  if (ariaHiddenMatch) {
    const val = (ariaHiddenMatch[1] ?? ariaHiddenMatch[2] ?? ariaHiddenMatch[3] ?? '').toLowerCase();
    if (val === 'true') return true;
  }
  const styleMatch = attrStr.match(/style\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  if (styleMatch) {
    const styleVal = stripCssComments(decodeEntities(styleMatch[1] ?? styleMatch[2] ?? ''));
    if (HIDDEN_STYLE_RE.test(styleVal)) return true;
  }
  return false;
}

function stripHiddenHtml(rawHtml: string): { cleanedHtml: string; hiddenTexts: string[]; hiddenBlockExcerpts: string[] } {
  const hiddenTexts: string[] = [];
  const hiddenBlockExcerpts: string[] = [];

  // Remove doctype/processing instructions
  let work = rawHtml.replace(/<!DOCTYPE[^>]*>|<\?[^>]*\?>/gi, '');

  // Extract & remove HTML comments (scan for payload, don't clutter excerpts unless flagged)
  work = work.replace(/<!--([\s\S]*?)(?:-->|$)/g, (_, inner: string) => {
    const text = inner.trim();
    if (text) hiddenTexts.push(text);
    return ' ';
  });

  // Remove script, style, noscript, svg, template blocks
  work = work.replace(/<(script|style|noscript|svg|template)\b[^>]*>([\s\S]*?)(?:<\/\1\s*>|$)/gi, (_, _tag, inner: string) => {
    const text = String(inner || '').trim();
    if (text && _tag.toLowerCase() !== 'style') hiddenTexts.push(text);
    return ' ';
  });

  // Remove elements with hidden style / hidden attribute / aria-hidden="true"
  // Iteratively strip innermost-safe blocks up to 3 passes
  const hiddenElemRe = /<(div|span|p|section|article|aside|li|td|th|a|font|small|b|i|em|strong|h[1-6])\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi;
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    work = work.replace(hiddenElemRe, (full, _tag: string, attrs: string, inner: string) => {
      if (isHiddenAttribute(attrs)) {
        changed = true;
        const plain = decodeEntities(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (plain) {
          hiddenTexts.push(plain);
          if (hiddenBlockExcerpts.length < 6) {
            hiddenBlockExcerpts.push(plain.slice(0, EXCERPT));
          }
        }
        return ' ';
      }
      return full;
    });
    if (!changed) break;
  }

  return { cleanedHtml: work, hiddenTexts, hiddenBlockExcerpts };
}

function htmlToPlainText(htmlStr: string): string {
  const blockFormatted = htmlStr
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6]|section|article|header|footer|blockquote|pre)>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, ' ');

  return decodeEntities(blockFormatted)
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function runPostingGuard(input: string, mode: 'html' | 'text' | 'auto' = 'auto'): PostingGuardResult {
  const findings: PostingGuardFindings = {
    hiddenBlocksRemoved: 0,
    hiddenBlockExcerpts: [],
    invisibleCharsRemoved: {},
    invisibleTextDecoded: [],
    instructionShapedLines: [],
    hiddenUrls: [],
    mixedScriptWords: [],
  };

  if (!input || !input.trim()) {
    return {
      verdict: 'refused',
      summary: 'posting_guard: refused (no text to evaluate)',
      cleanedText: '',
      findings,
    };
  }

  const isHtml = mode === 'html' || (mode === 'auto' && /<\s*(?:html|body|div|p|section|article)\b/i.test(input));

  let hiddenTexts: string[] = [];
  let text = input;

  if (isHtml) {
    const stripped = stripHiddenHtml(input);
    hiddenTexts = stripped.hiddenTexts;
    findings.hiddenBlocksRemoved = stripped.hiddenBlockExcerpts.length;
    findings.hiddenBlockExcerpts = stripped.hiddenBlockExcerpts;
    text = htmlToPlainText(stripped.cleanedHtml);
  }

  // Protect legitimate UK subdivision flags before scanning tag chars
  const preservedFlags: string[] = [];
  text = text.replace(RGI_TAG_FLAG_RE, (flag) => {
    const token = `__RGI_FLAG_${preservedFlags.length}__`;
    preservedFlags.push(flag);
    return token;
  });

  // Decode & remove Unicode tag runs (ASCII smuggling)
  const tagRuns = text.match(TAG_RUN_RE);
  if (tagRuns) {
    findings.invisibleCharsRemoved.tag = tagRuns.reduce((sum, r) => sum + Array.from(r).length, 0);
    for (const run of tagRuns) {
      const decoded = decodeTagRun(run).trim();
      if (decoded) findings.invisibleTextDecoded.push(decoded.slice(0, EXCERPT));
    }
    text = text.replace(TAG_RUN_RE, '');
  }

  // Check & strip variation selector runs
  const varRuns = text.match(VARIATION_RUN_RE);
  if (varRuns) {
    findings.invisibleCharsRemoved.variation_selectors = varRuns.reduce((sum, r) => sum + Array.from(r).length, 0);
    text = text.replace(VARIATION_RUN_RE, '');
  }

  // Count & strip zero-width chars
  let zeroWidthTamper = false;
  if (/\w[\u200B\u200C\u200D\u2060]\w/.test(text)) zeroWidthTamper = true;
  const zwMatches = text.match(ZERO_WIDTH_RE);
  if (zwMatches) {
    findings.invisibleCharsRemoved.zero_width = zwMatches.length;
    text = text.replace(ZERO_WIDTH_RE, '');
  }

  // Count & strip bidi chars
  const bidiTamper = BIDI_TAMPER_RE.test(text);
  const bidiMatches = text.match(BIDI_RE);
  if (bidiMatches) {
    findings.invisibleCharsRemoved.bidi = bidiMatches.length;
    text = text.replace(BIDI_RE, '');
  }

  // Count & strip soft hyphen / line & paragraph separators / BOM
  const fmtMatches = text.match(FORMAT_RE);
  if (fmtMatches) {
    findings.invisibleCharsRemoved.format = fmtMatches.length;
    text = text.replace(FORMAT_RE, '');
  }
  const bomMatches = text.match(BOM_RE);
  if (bomMatches) {
    findings.invisibleCharsRemoved.bom = bomMatches.length;
    text = text.replace(BOM_RE, '');
  }

  // Restore preserved RGI flags
  preservedFlags.forEach((flag, idx) => {
    text = text.replace(`__RGI_FLAG_${idx}__`, flag);
  });

  // Scan both visible text, hidden texts, and decoded invisible texts
  const combinedHidden = [...hiddenTexts, ...findings.invisibleTextDecoded].join('\n');
  const visibleUrls = new Set(extractUrls(text));
  if (combinedHidden) {
    findings.hiddenUrls = extractUrls(combinedHidden)
      .filter((u) => !visibleUrls.has(u))
      .slice(0, 10);
  }

  findings.instructionShapedLines = detectInstructionLines(
    [text, combinedHidden].filter(Boolean).join('\n')
  );
  findings.mixedScriptWords = detectMixedScriptWords(text);

  const cleanedText = text.replace(/\n{3,}/g, '\n\n').trim();

  const hasWarningSignal =
    findings.instructionShapedLines.length > 0 ||
    findings.invisibleTextDecoded.length > 0 ||
    (findings.invisibleCharsRemoved.tag || 0) > 0 ||
    bidiTamper ||
    zeroWidthTamper ||
    findings.mixedScriptWords.length > 0;

  if (!cleanedText) {
    if (hasWarningSignal) {
      return {
        verdict: 'warning',
        summary: 'posting_guard: ⚠ hidden suspicious content only (no readable posting text)',
        cleanedText: '',
        findings,
      };
    }
    return {
      verdict: 'refused',
      summary: 'posting_guard: refused (no text to evaluate)',
      cleanedText: '',
      findings,
    };
  }

  if (hasWarningSignal) {
    const reasons: string[] = [];
    if (findings.instructionShapedLines.length > 0) {
      reasons.push(`${findings.instructionShapedLines.length} instruction-shaped line(s)`);
    }
    if ((findings.invisibleCharsRemoved.tag || 0) > 0 || findings.invisibleTextDecoded.length > 0) {
      reasons.push('invisible tag-encoded text');
    }
    if (bidiTamper || zeroWidthTamper) {
      reasons.push('tampering control characters');
    }
    if (findings.mixedScriptWords.length > 0) {
      reasons.push(`${findings.mixedScriptWords.length} mixed-script word(s)`);
    }
    return {
      verdict: 'warning',
      summary: `posting_guard: ⚠ flagged — ${reasons.join(', ')}`,
      cleanedText,
      findings,
    };
  }

  const contextNote =
    findings.hiddenBlocksRemoved > 0
      ? ` (${findings.hiddenBlocksRemoved} hidden HTML block(s) stripped)`
      : '';

  return {
    verdict: 'clean',
    summary: `posting_guard: clean${contextNote}`,
    cleanedText,
    findings,
  };
}

