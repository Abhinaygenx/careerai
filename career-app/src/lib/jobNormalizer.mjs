/**
 * Shared pure job normalization, classification, cleaning, and extraction module.
 * Used identically by scripts/sync-jobs.mjs, src/lib/internships.ts, and unit tests.
 * Zero external dependencies — never invents data; unknown values stay "Not specified" / "Not disclosed".
 */

export const NOT_SPECIFIED = 'Not specified';
export const NOT_DISCLOSED = 'Not disclosed';

const HTML_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&rsquo;': "'",
  '&lsquo;': "'",
  '&rdquo;': '"',
  '&ldquo;': '"',
  '&bull;': ' ',
};

export function stripHtml(input) {
  if (!input) return '';
  let text = String(input);
  // Decode double-encoded entities (common in Greenhouse API content)
  text = text.replace(/&amp;(lt|gt|quot|#39|apos|nbsp|ndash|mdash);/gi, '&$1;');
  text = text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  text = text.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/&[a-z]+;|&#\d+;/gi, (m) => HTML_ENTITIES[m.toLowerCase()] ?? ' ');
  return text.replace(/[ \t\r]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

export function cleanApplyUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    for (const k of [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'ref', 'referer', 'source', 'gh_src', 'lever-source', 'fbclid', 'gclid',
      'mc_cid', 'mc_eid',
    ]) {
      u.searchParams.delete(k);
    }
    return u.toString();
  } catch {
    return String(raw || '').trim();
  }
}

export function normalizeTextForDedupe(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|pvt|private|limited|technologies|tech|software|india)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function getSourcePriority(source) {
  if (
    source === 'Greenhouse' ||
    source === 'Lever' ||
    source === 'Ashby' ||
    source === 'SmartRecruiters'
  ) {
    return 0;
  }
  if (['Adzuna', 'Remotive', 'Jobicy', 'Himalayas', 'RemoteOK', 'Arbeitnow'].includes(source)) {
    return 1;
  }
  if (source === 'SimplifyJobs' || source === 'SpeedyApply') return 2;
  return 3;
}

const SENIORITY_RE =
  /(?:^|[\s,/\-–—_()[\]])(senior|sr\.?|staff|principal|lead|head|manager|mgr|director|vp|vice\s+president|chief|architect|distinguished|executive)(?=$|[\s,/\-–—_()[\].])/i;

const LEVEL_SENIOR_RE = /(?:^|[\s,/\-–—_()[\]])(iii|iv|v|l5|l6|l7|l8|e5|e6|ic5|ic6)(?=$|[\s,/\-–—_()[\]])/i;

const MANAGEMENT_TRAINEE_RE = /\b(management|graduate|engineer|executive|analyst|sales|operations)\s+trainee\b/i;

const INTERNSHIP_TITLE_RE =
  /\b(intern|interns|internship|co-op|coop|apprentice|apprenticeship|trainee|summer\s+analyst|winter\s+analyst)\b/i;

const NEW_GRAD_TITLE_RE =
  /\b(new\s+grad(?:uate)?|graduate\s+(?:engineer|program|programme|scheme|role|analyst|developer|software|data|scientist|associate)|entry[\s-]?level|fresher(?:s)?|early[\s-]?career|university\s+grad(?:uate)?|campus\s+(?:hire|hiring|drive|recruit(?:ment|ing))|junior\s+(?:developer|engineer|analyst|designer)|(?:sde|swe|software\s+engineer)\s*(?:i|1)\b)\b/i;

const INTERNSHIP_DESC_RE =
  /\b(this\s+(?:is\s+)?(?:a|an)\s+(?:\d+[\s-]?(?:week|month)\s+)?(?:paid\s+|unpaid\s+|summer\s+|winter\s+|full[\s-]?time\s+)?internship|as\s+(?:a|an)\s+[\w\s/-]{0,25}\bintern\b|currently\s+(?:enrolled|pursuing)\s+(?:a\s+)?(?:b\.?\s?tech|b\.?\s?e|bachelor|master|degree|undergraduate|m\.?\s?tech|bs|ms)|co-op\s+(?:position|program|student)|returning\s+to\s+(?:school|university|college))\b/i;

const TRUE_INTERN_TITLE_RE = /\b(intern|interns|internship|co-op|coop|summer\s+analyst|winter\s+analyst)\b/i;
const TRAINEE_APPRENTICE_TITLE_RE = /\b(trainee|apprentice|apprenticeship)\b/i;

const TRAINEE_EARLY_CAREER_DESC_RE =
  /\b(management\s+trainee|graduate\s+engineer\s+trainee|fresh(?:er|ers|\s+graduates?)\s+(?:can|are\s+welcome|encouraged|may)\s+apply|no\s+prior\s+(?:work\s+)?experience\s+required|0[\s–-]+1\s*(?:yrs?|years?)\s+(?:of\s+)?experience|early[\s-]?career\s+program|campus\s+recruitment)\b/i;

export function hasSeniorTitle(rawTitle) {
  const spaced = normalizeCodeSeparators(String(rawTitle || ''));
  return SENIORITY_RE.test(spaced) || LEVEL_SENIOR_RE.test(spaced);
}

function normalizeCodeSeparators(raw) {
  return String(raw || '')
    .replace(/_/g, ' ')
    .replace(/\b(Sr|Jr|Dr)\.(?=[A-Za-z])/g, '$1. ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cleans internal ATS codes, requisition suffixes, and underscore separators from job titles.
 * Always keep raw title separately in `row.raw.title`.
 */
export function cleanJobTitle(rawTitle) {
  let t = String(rawTitle || '').trim();
  if (!t) return NOT_SPECIFIED;

  // Decode stray HTML entities in titles
  t = t.replace(/&amp;/gi, '&').replace(/&nbsp;/gi, ' ');

  // Remove trailing internal country/entity/requisition suffixes like "_MPIN", "_BGSW", "_JR12345", "_R-12345"
  t = t.replace(/_+(?:MPIN|BGSW|IND|IN|APAC|EMEA|NAM|AMER|LATAM|ANZ|US|UK|DE|SG|GB|CA|FR|NL|PL|ES|IT|JP|AU|GLOBAL|HQ|CORP|EXT|INT|REQ[-_]?\d+|JR[-_]?\d+|R[-_]?\d+|\d{4,})$/i, '');

  // Remove leading internal business-unit code prefixes like "BGSW_", "RB_", "IN_"
  // Preserve real acronyms like "AI_Engineer" or "ML_Engineer" or "UI_UX" or "HR_Manager"
  const keepLeading = /^(AI|ML|UI|UX|QA|HR|IT|PR|VP|PM|SW|HW|BI|DB|SAP|SRE|DEV|OPS|SEC|FIN|IOS|SEO|SEM|CRM|ERP|AWS|GCP|SQL|API|SDK|NLP|LLM|R&D)$/i;
  t = t.replace(/^([A-Z]{2,6})_+(?=[A-Za-z])/, (match, code) => (keepLeading.test(code) ? `${code} ` : ''));

  // Replace remaining underscores with spaces
  t = t.replace(/_/g, ' ');

  // Insert space after abbreviated prefixes stuck to next token: "Sr.MM" -> "Sr. MM", "Jr.SWE" -> "Jr. SWE"
  t = t.replace(/\b(Sr|Jr|Dr)\.(?=[A-Za-z])/g, '$1. ');

  // Trim dangling separators / bracketed requisition numbers at the end e.g. " - JR12345" or " (REQ1234)"
  t = t.replace(/\s*[-–—|]\s*(?:REQ|JR|JOB)[-_]?\d+\s*$/i, '');
  t = t.replace(/\s*\((?:REQ|JR|R|JOB)[-_]?\d+\)\s*$/i, '');
  t = t.replace(/\s*[,;:\-–—/|]+\s*$/g, '');

  // Collapse whitespace
  t = t.replace(/\s+/g, ' ').trim();

  return t || String(rawTitle).trim();
}

const CITY_CANONICAL = [
  [/\bbangalore\b/gi, 'Bengaluru'],
  [/\bbengaluru\b/gi, 'Bengaluru'],
  [/\bgurgaon\b/gi, 'Gurugram'],
  [/\bgurugram\b/gi, 'Gurugram'],
  [/\btrivandrum\b/gi, 'Thiruvananthapuram'],
  [/\bthiruvananthapuram\b/gi, 'Thiruvananthapuram'],
  [/\bbombay\b/gi, 'Mumbai'],
  [/\bcalcutta\b/gi, 'Kolkata'],
  [/\bmadras\b/gi, 'Chennai'],
  [/\bbaroda\b/gi, 'Vadodara'],
  [/\bcochin\b/gi, 'Kochi'],
  [/\bmysore\b/gi, 'Mysuru'],
  [/\bmangalore\b/gi, 'Mangaluru'],
  [/\bhyderabad\b/gi, 'Hyderabad'],
  [/\bpune\b/gi, 'Pune'],
  [/\bnoida\b/gi, 'Noida'],
  [/\bchennai\b/gi, 'Chennai'],
  [/\bdelhi\b/gi, 'Delhi'],
  [/\bnew\s+delhi\b/gi, 'New Delhi'],
  [/\bkolkata\b/gi, 'Kolkata'],
  [/\bmumbai\b/gi, 'Mumbai'],
  [/\bahmedabad\b/gi, 'Ahmedabad'],
  [/\bjaipur\b/gi, 'Jaipur'],
  [/\bindore\b/gi, 'Indore'],
  [/\bchandigarh\b/gi, 'Chandigarh'],
  [/\bcoimbatore\b/gi, 'Coimbatore'],
  [/\bkochi\b/gi, 'Kochi'],
  [/\bpatna\b/gi, 'Patna'],
  [/\bnagpur\b/gi, 'Nagpur'],
  [/\bsurat\b/gi, 'Surat'],
  [/\bvadodara\b/gi, 'Vadodara'],
  [/\bbhubaneswar\b/gi, 'Bhubaneswar'],
  [/\bindia\b/gi, 'India'],
  [/\bkarnataka\b/gi, 'Karnataka'],
  [/\bmaharashtra\b/gi, 'Maharashtra'],
  [/\btelangana\b/gi, 'Telangana'],
  [/\btamil\s+nadu\b/gi, 'Tamil Nadu'],
  [/\bharyana\b/gi, 'Haryana'],
  [/\buttar\s+pradesh\b/gi, 'Uttar Pradesh'],
  [/\bwest\s+bengal\b/gi, 'West Bengal'],
  [/\bhosur\s+road\b/gi, 'Hosur Road'],
];

const REGION_ONLY_TOKENS = /^(in[\s-]?office|on[\s-]?site|onsite|hybrid|flexible|tbd|n\/a|none|null|undefined|-+)$/i;

function titleCaseIfAllLower(str) {
  if (!str) return str;
  // Only adjust strings that are entirely lowercase and have letters
  if (str === str.toLowerCase() && /[a-z]/.test(str)) {
    return str.replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return str;
}

/**
 * Cleans locations: removes double commas, normalizes Bangalore->Bengaluru & casing,
 * expands ", IN" / ", IND" to ", India", deduplicates repeated parts, and never invents "Global".
 */
export function cleanLocation(rawLocation) {
  let s = String(rawLocation || '').trim();
  if (!s || REGION_ONLY_TOKENS.test(s)) return NOT_SPECIFIED;

  // Replace repeated punctuation / empty comma segments
  s = s.replace(/\s*,\s*(?:,\s*)+/g, ', ');
  s = s.replace(/\s*;\s*(?:;\s*)+/g, '; ');
  s = s.replace(/\s{2,}/g, ' ');
  s = s.replace(/^[,;/\-\s]+|[,;/\-\s]+$/g, '');

  // If it's just "in-office" etc. after trimming
  if (!s || REGION_ONLY_TOKENS.test(s)) return NOT_SPECIFIED;

  // Normalize ", IND" unconditionally; ONLY expand ", IN" to ", India" when paired with an Indian city/state
  // (never turn US Indiana cities like "Lafayette, IN", "Jasper, IN", or "South Bend, IN, United States" into India!)
  s = s.replace(/,\s*IND\b/gi, ', India');
  const looksUsIndiana = /\b(united\s+states|u\.s\.a?\.?|usa|indiana|indianapolis|lafayette|west\s+lafayette|jasper|evansville|newburgh|fort\s+wayne|south\s+bend|bloomington|carmel|fishers|muncie|kokomo|elkhart|terre\s+haute)\b/i.test(s);
  const hasIndianPlaceWord = /\b(bengaluru|bangalore|mumbai|pune|hyderabad|noida|gurugram|gurgaon|chennai|delhi|ncr|kolkata|coimbatore|kochi|ahmedabad|jaipur|indore|patna|chandigarh|trivandrum|thiruvananthapuram|bhubaneswar|nagpur|vadodara|surat|mysuru|mysore|mangaluru|mangalore|karnataka|maharashtra|telangana|tamil\s+nadu|uttar\s+pradesh|haryana|west\s+bengal|kerala|gujarat|rajasthan|odisha|punjab|madhya\s+pradesh|assam|bihar|jharkhand|uttarakhand)\b/i.test(s);
  if (!looksUsIndiana && hasIndianPlaceWord) {
    if (/(?:,\s*|\s+-\s+)IN$/.test(s)) {
      s = s.replace(/(?:,\s*|\s+-\s+)IN$/, ', India');
    }
    s = s.replace(/,\s*IN,\s*/g, ', India, ');
  }

  // Canonicalize Indian cities/states & fix all-lowercase segments
  const semicolonParts = s.split(/\s*;\s*/).map((seg) => {
    const commaParts = seg
      .split(/\s*,\s*/)
      .map((p) => {
        let part = p.trim();
        if (!part || REGION_ONLY_TOKENS.test(part)) return '';
        part = titleCaseIfAllLower(part);
        for (const [re, replacement] of CITY_CANONICAL) {
          part = part.replace(re, replacement);
        }
        // Clean "Hosur Road Bengaluru" -> "Hosur Road, Bengaluru" if concatenated
        part = part.replace(/\b(Hosur Road)\s+(Bengaluru)\b/i, '$1, $2');
        return part;
      })
      .filter(Boolean);

    // Deduplicate consecutive or repeated identical tokens inside one location segment
    const seen = new Set();
    const deduped = [];
    for (const part of commaParts) {
      const k = part.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(part);
      }
    }
    return deduped.join(', ');
  }).filter(Boolean);

  // Deduplicate semicolon segments
  const seenSeg = new Set();
  const finalSegs = [];
  for (const seg of semicolonParts) {
    const k = seg.toLowerCase();
    if (!seenSeg.has(k)) {
      seenSeg.add(k);
      finalSegs.push(seg);
    }
  }

  let out = finalSegs.join('; ').trim();
  // Clean redundant "Remote (Remote)" or "Remote, Remote"
  out = out.replace(/\(remote\)\s*\(remote\)/gi, '(Remote)');
  out = out.replace(/\bRemote\s*\(Remote\)/gi, 'Remote');

  if (!out || REGION_ONLY_TOKENS.test(out)) return NOT_SPECIFIED;

  // Never turn "Remote - US" or ambiguous city strings into "Global"
  return out;
}

const US_INDIANA_ENTRY_RE =
  /\b(united\s+states|u\.s\.a?\.?|usa|indiana|indianapolis|lafayette|west\s+lafayette|jasper|evansville|newburgh|fort\s+wayne|south\s+bend|bloomington|carmel|fishers|muncie|kokomo|elkhart|terre\s+haute)\b/i;

const INDIA_PLACE_WORD_RE =
  /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|noida|gurugram|gurgaon|chennai|delhi|ncr|kolkata|coimbatore|kochi|ahmedabad|jaipur|indore|patna|chandigarh|trivandrum|thiruvananthapuram|bhubaneswar|nagpur|vadodara|surat|mysuru|mysore|mangaluru|mangalore|karnataka|maharashtra|telangana|tamil\s+nadu|uttar\s+pradesh|haryana|west\s+bengal)\b/i;

function isSingleIndiaLocationEntry(entry) {
  const raw = String(entry || '').trim();
  if (!raw) return false;
  const cleaned = raw
    .toLowerCase()
    .replace(/\b(in[\s-]?office|in[\s-]?person|sign[\s-]?in|log[\s-]?in|built[\s-]?in)\b/g, ' ');
  // Reject US/Indiana entries individually (strict word boundary ensures "indiana" never matches "india")
  if (US_INDIANA_ENTRY_RE.test(cleaned)) return false;
  if (INDIA_PLACE_WORD_RE.test(cleaned)) return true;
  // Match explicit ", IND" suffix only (bare ", IN" is ambiguous with Indiana, USA)
  return /(?:,\s*|-\s*|\(\s*)IND(?:\s|$|,|\))/.test(raw);
}

/**
 * Checks India eligibility PER location entry (split on ';', '|', '/', or newlines)
 * so "Remote, Canada; Remote, India; Remote, United States" returns true while
 * "South Bend, IN, United States", "Lafayette, IN", and "Indiana" return false.
 */
export function isIndiaLocation(loc) {
  const entries = String(loc || '').split(/[;|\n/]+/);
  return entries.some((entry) => isSingleIndiaLocationEntry(entry));
}

/**
 * Returns true only when every listed location entry resolves to India
 * (no non-India cities/countries mixed in).
 */
export function isIndiaOnlyLocation(loc) {
  const entries = String(loc || '')
    .split(/[;|\n/]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
  return entries.length > 0 && entries.every((entry) => isSingleIndiaLocationEntry(entry));
}

/**
 * Strips heavy/internal fields (such as raw source blobs and full skill arrays)
 * so SSR initial payloads stay compact while preserving fields needed for crawlable
 * role links and initial metadata.
 */
export function trimRoleForSsr(item) {
  if (!item || typeof item !== 'object') return item;
  return {
    id: item.id,
    title: item.title,
    company: item.company,
    type: item.type || 'Tech',
    stipend: item.stipend || NOT_DISCLOSED,
    duration: item.duration || NOT_DISCLOSED,
    location: item.location || NOT_SPECIFIED,
    applyUrl: item.applyUrl,
    linkKind: item.linkKind,
    opportunityType: item.opportunityType,
    experienceLevel: item.experienceLevel,
    workMode: item.workMode,
    batches: Array.isArray(item.batches) ? item.batches : undefined,
    source: item.source,
    postedAt: item.postedAt ?? null,
    lastVerifiedAt: item.lastVerifiedAt ?? null,
    linkCheckedAt: item.linkCheckedAt ?? null,
    deadline: item.deadline ?? null,
  };
}

/**
 * Selects up to `maxCount` non-senior India internship and fresher roles for SSR,
 * strictly ranking India-only locations first, then multi-location roles containing
 * India, then remote roles open to India. Applies newest-first + company spacing
 * inside each tier and trims each object for minimal initial payload size.
 */
export function pickTopIndiaEntryRolesForSsr(items, maxCount = 30) {
  if (!Array.isArray(items) || maxCount <= 0) return [];

  const validEntryRoles = items.filter((item) => {
    if (!item || typeof item !== 'object') return false;
    if (!/^https?:\/\//i.test(String(item.applyUrl || ''))) return false;
    if (hasSeniorTitle(item?.raw?.title || item?.title || '')) return false;

    const kind = item?.opportunityType || 'Job';
    const isEntry =
      kind === 'Internship' ||
      kind === 'New Grad' ||
      item?.experienceLevel === 'Fresher / 0–1 yr';
    if (!isEntry) return false;

    const loc = item?.location || '';
    return isIndiaLocation(loc) || isIndiaEligibleRemote(loc);
  });

  const indiaOnly = [];
  const indiaMulti = [];
  const remoteOpen = [];
  for (const item of validEntryRoles) {
    const loc = item?.location || '';
    if (isIndiaOnlyLocation(loc)) indiaOnly.push(item);
    else if (isIndiaLocation(loc)) indiaMulti.push(item);
    else remoteOpen.push(item);
  }

  const ranked = [
    ...rankAndSpreadRoles(indiaOnly),
    ...rankAndSpreadRoles(indiaMulti),
    ...rankAndSpreadRoles(remoteOpen),
  ];

  return ranked.slice(0, maxCount).map(trimRoleForSsr);
}

/**
 * Prioritizes Internships, New Grad, and Fresher (0–1 yr) roles before non-senior "Not specified"
 * and senior roles so SSR initial payloads always contain active student/fresher openings.
 */
export function prioritizeRolesForSsr(items, maxCount = 300) {
  if (!Array.isArray(items)) return [];
  const tier = (item) => {
    const kind = item?.opportunityType || 'Job';
    if (kind === 'Internship') return 0;
    if (kind === 'New Grad') return 1;
    if (item?.experienceLevel === 'Fresher / 0–1 yr') return 2;
    if (item?.experienceLevel === NOT_SPECIFIED && !hasSeniorTitle(item?.raw?.title || item?.title || '')) return 3;
    return 4;
  };
  const ranked = [...items].sort((a, b) => {
    const td = tier(a) - tier(b);
    if (td !== 0) return td;
    const ap = a?.postedAt ? new Date(a.postedAt).getTime() : 0;
    const bp = b?.postedAt ? new Date(b.postedAt).getTime() : 0;
    return bp - ap;
  });
  return ranked.slice(0, maxCount);
}

export function isExplicitlyGlobalLocation(loc) {
  const l = String(loc || '').toLowerCase();
  return /\b(worldwide|anywhere|all countries|global\s+remote|remote\s*[-–—(]?\s*global|work from anywhere)\b/.test(l)
    || /^(global|worldwide|anywhere)$/i.test(l.trim());
}

export function isIndiaEligibleRemote(loc, description = '') {
  const raw = String(loc || '');
  const l = raw.toLowerCase();
  if (isIndiaLocation(raw)) return true;
  if (!/\b(remote|worldwide|anywhere|global|wfh|distributed)\b/.test(l)) return false;
  if (isExplicitlyGlobalLocation(raw)) return true;
  if (/\b(apac|asia|south asia|all countries|international)\b/.test(l)) return true;

  const restricted =
    /\b(us|usa|u\.s\.|u\.s\.a\.|united states|us-remote|us only|canada|uk|united kingdom|europe|eu|emea|germany|france|spain|netherlands|poland|ireland|brazil|latam|latin america|mexico|americas|north america|australia|anz|california|texas|new york|nyc|seattle|london|berlin|dublin|toronto|tokyo|japan|singapore|israel|philippines|argentina|colombia|austria|switzerland|sweden|norway|denmark|finland|portugal|italy|belgium|czech|romania|hungary|ukraine)\b/;
  if (restricted.test(l)) return false;

  // For generic "Remote" labels, double-check description for explicit country-only restriction
  const desc = String(description || '').toLowerCase();
  if (desc && /\b(must be (?:located|based|authorized to work) in (?:the )?(?:us|usa|united states|canada|uk|eu|europe)|(?:us|usa|united states|canada|uk|eu|europe)\s+only|cannot sponsor|work authorization in (?:the )?(?:us|united states))\b/.test(desc)) {
    if (!/\b(india|worldwide|anywhere|apac)\b/.test(desc)) return false;
  }

  return /^remote(?:\s*\(remote\))?$/i.test(raw.trim());
}

export function getCategory(title, category = '') {
  const t = `${title} ${category}`.toLowerCase();
  if (/\b(design|designer|ui\/ux|ux|ui|product designer|graphic|brand designer|illustrator|motion|creative)\b/.test(t)) {
    return 'Design';
  }
  if (/\b(marketing|growth|seo|content|copywriter|social media|brand|communications|pr|demand gen|community)\b/.test(t)) {
    return 'Marketing';
  }
  if (/\b(finance|financial|accounting|accountant|audit|auditor|tax|actuary|quant|quantitative|trading|investment|banking|fp&a|treasury|controller|payroll|risk analyst)\b/.test(t)) {
    return 'Finance';
  }
  return 'Tech';
}

/**
 * Classifies opportunity kind using whole-word checks across title + description,
 * guarding Senior/Staff/Lead/Head/Manager/Director titles from false Internship tags.
 * Full-time Trainee/Apprentice roles belong in "New Grad" (Fresher jobs), not "Internship".
 */
export function inferOpportunityKind(title, description = '', fallback = 'Job', rawEmploymentType = '') {
  const cleanedTitle = normalizeCodeSeparators(title);
  const desc = stripHtml(description);
  const empLower = String(rawEmploymentType || '').toLowerCase();
  const isExplicitFullTime = /\b(full[\s-]?time|permanent|regular)\b/.test(empLower);
  const senior = hasSeniorTitle(cleanedTitle);
  const isMgmtTrainee = MANAGEMENT_TRAINEE_RE.test(cleanedTitle);

  if (isMgmtTrainee && !/\b(senior|sr\.?|staff|principal|director|head|vp|chief)\b/i.test(cleanedTitle)) {
    return 'New Grad';
  }

  if (senior) {
    // Only override a senior/manager title if the description unmistakably states it's a Management Trainee program
    if (/\bmanagement\s+trainee\b/i.test(desc)) {
      return 'New Grad';
    }
    return fallback === 'Internship' ? 'Job' : fallback;
  }

  if (TRUE_INTERN_TITLE_RE.test(cleanedTitle)) return 'Internship';
  if (TRAINEE_APPRENTICE_TITLE_RE.test(cleanedTitle)) {
    return isExplicitFullTime ? 'New Grad' : 'Internship';
  }
  if (NEW_GRAD_TITLE_RE.test(cleanedTitle)) return 'New Grad';

  if (desc && !isExplicitFullTime) {
    if (INTERNSHIP_DESC_RE.test(desc)) return 'Internship';
  }
  if (desc && TRAINEE_EARLY_CAREER_DESC_RE.test(desc)) return 'New Grad';

  return fallback;
}

/**
 * Extracts required experience bucket + optional verbatim range label from title + description.
 * Returns "Not specified" when unknown (never invents "1–3 yrs").
 */
export function extractExperience(title, description = '', kind = 'Job') {
  const cleanedTitle = normalizeCodeSeparators(title);
  const desc = stripHtml(description);
  const combined = `${cleanedTitle}\n${desc}`;
  const senior = hasSeniorTitle(cleanedTitle);
  const isMgmtTrainee = MANAGEMENT_TRAINEE_RE.test(cleanedTitle) || /\bmanagement\s+trainee\b/i.test(desc);

  // 1. Explicit year ranges in description (prefer real employer requirement)
  // e.g. "0-1 years", "0 to 2 years of experience", "3+ years experience", "minimum 5 years"
  const rangeMatch = combined.match(
    /\b(\d{1,2})\s*(?:\+|plus)?\s*(?:[-–—]|to)\s*(\d{1,2})\s*\+?\s*(?:yrs?|years?)\s+(?:of\s+)?(?:relevant\s+|professional\s+|industry\s+|hands[\s-]?on\s+|work\s+|software\s+|related\s+)?experience/i
  );
  if (rangeMatch) {
    const min = parseInt(rangeMatch[1], 10);
    const max = parseInt(rangeMatch[2], 10);
    if (min <= 25 && max <= 30 && max >= min) {
      if (min === 0 && max <= 1) return { level: 'Fresher / 0–1 yr', detail: `${min}–${max} yr` };
      if (min === 0 && max === 2) return { level: 'Fresher / 0–1 yr', detail: '0–2 yrs' };
      if (min < 3) return { level: '1–3 yrs', detail: `${min}–${max} yrs` };
      return { level: '3+ yrs', detail: `${min}–${max} yrs` };
    }
  }

  const singleMatch = combined.match(
    /\b(?:minimum(?:\s+of)?|at\s+least|min\.?)?\s*(\d{1,2})\s*\+\s*(?:yrs?|years?)(?:\s+(?:of\s+)?(?:[\w-]+\s+){0,2}experience)?/i
  ) || combined.match(
    /\b(?:minimum(?:\s+of)?|at\s+least|min\.?)\s*(\d{1,2})\s*(?:yrs?|years?)\s+(?:of\s+)?(?:[\w-]+\s+){0,2}experience/i
  );
  if (singleMatch) {
    const yrs = parseInt(singleMatch[1], 10);
    if (yrs >= 0 && yrs <= 25) {
      if (yrs <= 1 && !senior) return { level: 'Fresher / 0–1 yr', detail: yrs === 0 ? '0+ yrs' : '1+ yr' };
      if (yrs < 3 && !senior) return { level: '1–3 yrs', detail: `${yrs}+ yrs` };
      // Avoid contradictory "3+ yrs (2+ yrs)" when a senior role mentions a secondary skill requirement
      if (yrs < 3 && senior) return { level: '3+ yrs', detail: 'Senior role' };
      return { level: '3+ yrs', detail: `${yrs}+ yrs` };
    }
  }

  // 2. Explicit fresher / no-experience cues in description
  if (
    !senior &&
    /\b(no\s+prior\s+(?:work\s+)?experience|freshers?\s+(?:can\s+apply|welcome|are\s+welcome)|currently\s+(?:pursuing|enrolled)|final[\s-]?year\s+student|0\s*(?:yrs?|years?)\s+(?:of\s+)?experience)\b/i.test(desc)
  ) {
    return { level: 'Fresher / 0–1 yr', detail: 'Fresher / 0–1 yr' };
  }

  // 3. Senior / Management title guard
  if (senior && !isMgmtTrainee) {
    return { level: '3+ yrs', detail: 'Senior role' };
  }

  // 4. Verified Internship / New Grad / Management Trainee
  if (kind === 'Internship' || kind === 'New Grad' || isMgmtTrainee) {
    return { level: 'Fresher / 0–1 yr', detail: 'Fresher / 0–1 yr' };
  }

  // 5. Unknown — do NOT guess "1–3 yrs"
  return { level: NOT_SPECIFIED, detail: NOT_SPECIFIED };
}

/**
 * Extracts eligible graduating batches ONLY from explicit evidence.
 * Senior/Staff/Lead/Head/Manager/Director titles NEVER receive student batch tags
 * unless description clearly indicates trainee/graduating-batch eligibility.
 * Returns [] when unknown (UI displays "Not specified", never "All batches").
 */
export function extractBatches(title, description = '', kind = 'Job', sourceHint = '') {
  const cleanedTitle = normalizeCodeSeparators(title);
  const desc = stripHtml(description);
  const senior = hasSeniorTitle(cleanedTitle);
  const allowSeniorOverride =
    MANAGEMENT_TRAINEE_RE.test(cleanedTitle) ||
    /\bmanagement\s+trainee\b/i.test(desc) ||
    /\b(?:eligible\s+batch(?:es)?|graduating\s+batch|batch(?:es)?\s+of)\s*[:\-]?\s*(?:202[4-9]|2030)/i.test(desc);

  if (senior && !allowSeniorOverride) {
    return [];
  }

  const found = new Set();
  const VALID_YEAR = (y) => y >= 2024 && y <= 2030;

  const collectYears = (snippet) => {
    const matches = String(snippet || '').match(/\b(202[4-9]|2030)\b/g);
    if (!matches) return;
    for (const m of matches) {
      const y = parseInt(m, 10);
      if (VALID_YEAR(y)) found.add(String(y));
    }
  };

  // Explicit batch/graduation phrases in title + description
  const batchPhrasePatterns = [
    /\b(?:batch(?:es)?(?:\s+of)?|class\s+of|graduat(?:ing|ion|es?)(?:\s+in|\s+date|\s+year|\s+class)?|pass[\s-]?out(?:s)?(?:\s+of|\s+batch)?|cohort(?:\s+of)?|eligible\s+(?:years?|batch(?:es)?))\s*[:\-]?\s*((?:202[4-9]|2030)(?:\s*(?:,|\/|&|and|or|to|[-–—])\s*(?:202[4-9]|2030))*)/gi,
    /\b((?:202[4-9]|2030)(?:\s*(?:,|\/|&|and|or|to|[-–—])\s*(?:202[4-9]|2030))*)\s*(?:batch|graduates?|grads?|pass[\s-]?outs?|cohort)\b/gi,
  ];

  const textToScan = `${cleanedTitle}\n${desc}`;
  for (const re of batchPhrasePatterns) {
    let m;
    while ((m = re.exec(textToScan)) !== null) {
      // Expand ranges like "2026-2028"
      const group = m[1];
      const range = group.match(/\b(202[4-9]|2030)\s*(?:to|[-–—])\s*(202[4-9]|2030)\b/i);
      if (range) {
        const a = parseInt(range[1], 10);
        const b = parseInt(range[2], 10);
        if (b >= a && b - a <= 5) {
          for (let y = a; y <= b; y++) found.add(String(y));
        }
      } else {
        collectYears(group);
      }
    }
  }

  // Only inspect bare years in title/sourceHint for non-senior Internship / New Grad / curated college feeds
  if ((kind === 'Internship' || kind === 'New Grad') && !senior) {
    collectYears(sourceHint);
    // e.g. "Software Engineering Intern - Summer 2027"
    const seasonal = cleanedTitle.match(/\b(?:summer|winter|spring|fall|autumn|batch|intern|grad(?:uate)?|cohort)\s+(202[4-9]|2030)\b/i);
    if (seasonal) found.add(seasonal[1]);
  }

  // Restrict to supported student batch range and keep sorted ascending
  return Array.from(found)
    .filter((y) => y >= '2024' && y <= '2030')
    .sort();
}

/**
 * Separates Work Mode (Remote | Hybrid | On-site | Not specified)
 * strictly from Employment Type (Full-time | Part-time | Contract | Internship | Not specified).
 */
export function extractWorkMode({ rawWorkMode, rawLocation, title, description }) {
  const wm = String(rawWorkMode || '').toLowerCase();
  const loc = String(rawLocation || '').toLowerCase();
  const ttl = normalizeCodeSeparators(title).toLowerCase();
  const desc = stripHtml(description).toLowerCase();

  // Check explicit ATS workplaceType first (never treat "Full-Time" as a work mode!)
  if (wm && !/full[\s-]?time|part[\s-]?time|contract|permanent|internship/.test(wm)) {
    if (/\b(remote|wfh|work\s+from\s+home|distributed|anywhere)\b/.test(wm)) return 'Remote';
    if (/\bhybrid\b/.test(wm)) return 'Hybrid';
    if (/\b(on[\s-]?site|onsite|in[\s-]?office|in[\s-]?person|office)\b/.test(wm)) return 'On-site';
  }

  // Explicit signals in location or title
  if (/\bhybrid\b/.test(loc) || /\bhybrid\b/.test(ttl)) return 'Hybrid';
  if (/\b(remote|wfh|work\s+from\s+home|worldwide|anywhere)\b/.test(loc) || /\b(remote|wfh)\b/.test(ttl)) return 'Remote';
  if (/\b(on[\s-]?site|onsite|in[\s-]?office|in[\s-]?person)\b/.test(loc) || /\b(on[\s-]?site|onsite|in[\s-]?office)\b/.test(ttl)) {
    return 'On-site';
  }

  // Explicit signals in description
  if (desc) {
    if (/\b(hybrid\s+(?:role|position|model|work|schedule|environment)|(?:2|3|4)\s+days\s+(?:a|per)\s+week\s+in\s+(?:the\s+)?office|mix\s+of\s+remote\s+and\s+in[\s-]?office)\b/.test(desc)) {
      return 'Hybrid';
    }
    if (/\b(100%\s+remote|fully\s+remote|remote[\s-]first\s+company|this\s+(?:role|position)\s+is\s+(?:fully\s+)?remote|work\s+remotely\s+from\s+anywhere)\b/.test(desc)) {
      return 'Remote';
    }
    if (/\b(on[\s-]?site\s+(?:role|position|only)|fully\s+in[\s-]?office|5\s+days\s+(?:a|per)\s+week\s+in\s+(?:the\s+)?office|must\s+work\s+from\s+(?:our|the)\s+office)\b/.test(desc)) {
      return 'On-site';
    }
  }

  return NOT_SPECIFIED;
}

export function extractEmploymentType({ rawEmploymentType, opportunityType, title, description }) {
  const emp = String(rawEmploymentType || '').toLowerCase();
  const ttl = normalizeCodeSeparators(title).toLowerCase();
  const desc = stripHtml(description).toLowerCase();

  if (emp) {
    if (/intern|co-?op|trainee/.test(emp)) return 'Internship';
    if (/part[\s-]?time/.test(emp)) return 'Part-time';
    if (/contract|temp|freelance|fixed[\s-]?term|consultant/.test(emp)) return 'Contract';
    if (/full[\s-]?time|permanent|regular/.test(emp)) return 'Full-time';
  }

  if (opportunityType === 'Internship') return 'Internship';
  if (/\b(part[\s-]?time)\b/.test(ttl)) return 'Part-time';
  if (/\b(contract(?:or)?|\d+[\s-]?month\s+contract|fixed[\s-]?term|temp(?:orary)?|freelance)\b/.test(ttl)) {
    return 'Contract';
  }
  if (/\b(full[\s-]?time)\b/.test(ttl)) return 'Full-time';
  if (opportunityType === 'New Grad') return 'Full-time';

  if (desc) {
    if (/\b(this\s+is\s+a\s+part[\s-]?time|part[\s-]?time\s+(?:role|position|opportunity))\b/.test(desc)) return 'Part-time';
    if (/\b(this\s+is\s+a\s+(?:\d+[\s-]?month\s+)?contract|fixed[\s-]?term\s+contract|contract\s+(?:role|position))\b/.test(desc)) return 'Contract';
    if (/\b(this\s+is\s+a\s+full[\s-]?time|full[\s-]?time\s+(?:permanent|salaried|role|position|opportunity))\b/.test(desc)) return 'Full-time';
  }

  return NOT_SPECIFIED;
}

function toUtcDateIso(dateStr) {
  const s = String(dateStr || '').trim();
  if (!s) return null;
  // Already ISO date-only: YYYY-MM-DD
  const isoOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoOnly) {
    return `${isoOnly[1]}-${isoOnly[2]}-${isoOnly[3]}T00:00:00.000Z`;
  }
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  // If original string has no explicit time/timezone, pin calendar date to UTC midnight so IST/EST never shifts the day
  if (!/\d{1,2}:\d{2}/.test(s) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString();
  }
  return d.toISOString();
}

export function extractExplicitDeadline(rawDeadline, description = '') {
  if (rawDeadline) {
    const parsed = toUtcDateIso(rawDeadline);
    if (parsed) return parsed;
  }
  const desc = stripHtml(description);
  if (!desc) return null;

  const m = desc.match(
    /\b(?:application(?:s)?\s+deadline|apply\s+(?:by|before)|closes?\s+on|deadline\s+to\s+apply|last\s+date\s+to\s+apply)\s*[:\-]?\s*([A-Z][a-z]{2,8}\s+\d{1,2},?\s+202[5-9]|\d{1,2}\s+[A-Z][a-z]{2,8}\s+202[5-9]|202[5-9]-\d{2}-\d{2})/i
  );
  if (m) {
    return toUtcDateIso(m[1]);
  }
  return null;
}

export function formatSalaryRange(min, max, currency, period) {
  if (!min && !max) return '';
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const suffix = String(period || '').toLowerCase().includes('month') ? '/mo' : '/yr';
  if (min && max && max >= min) {
    return `${sym}${Math.round(min).toLocaleString()}–${Math.round(max).toLocaleString()}${suffix}`;
  }
  const single = min || max;
  return single ? `${sym}${Math.round(single).toLocaleString()}+${suffix}` : '';
}

/**
 * Full normalization pipeline for a raw listing object.
 * Keeps `raw` untouched while outputting cleaned, separated fields.
 */
export function normalizeJobRecord(input, nowIso = new Date().toISOString()) {
  const rawTitle = String(input.title || '').trim();
  const rawLocation = String(input.location || '').trim();
  const rawDescription = String(input.description || '');
  const rawDeadline = input.explicitDeadline || input.deadline || null;
  const rawWorkMode = input.workMode || null;
  const rawEmploymentType = input.employmentType || null;
  const rawStipend = input.stipend ? String(input.stipend).trim() : null;

  const cleanedTitle = cleanJobTitle(rawTitle);
  const cleanedLocation = cleanLocation(rawLocation);
  const opportunityType = inferOpportunityKind(
    rawTitle,
    rawDescription,
    input.opportunityType || 'Job',
    rawEmploymentType || ''
  );
  const experience = extractExperience(rawTitle, rawDescription, opportunityType);
  const batches = extractBatches(
    rawTitle,
    rawDescription,
    opportunityType,
    input.batchHint || ''
  );
  const workMode = extractWorkMode({
    rawWorkMode,
    rawLocation,
    title: rawTitle,
    description: rawDescription,
  });
  const employmentType = extractEmploymentType({
    rawEmploymentType,
    opportunityType,
    title: rawTitle,
    description: rawDescription,
  });
  const explicitDeadline = extractExplicitDeadline(rawDeadline, rawDescription);

  const postedAt = (() => {
    if (!input.postedAt) return null;
    const d = new Date(input.postedAt);
    return isNaN(d.getTime()) ? null : d.toISOString();
  })();

  const duration = input.duration
    ? String(input.duration).trim()
    : opportunityType === 'Internship'
    ? NOT_SPECIFIED
    : employmentType !== NOT_SPECIFIED
    ? employmentType
    : NOT_SPECIFIED;

  const applyUrl = cleanApplyUrl(input.url || input.applyUrl || '');
  const companyName = String(input.company || NOT_SPECIFIED).trim();
  const sourceName = input.source || 'Official Portal';
  const linkKind = classifyApplyLink(applyUrl, sourceName, companyName);
  const skills = extractSkills(rawTitle, rawDescription);

  return {
    id: input.id,
    title: cleanedTitle,
    company: companyName,
    type: getCategory(`${cleanedTitle} ${rawTitle}`, input.category || ''),
    opportunityType,
    employmentType,
    workMode,
    location: cleanedLocation,
    stipend: rawStipend || NOT_DISCLOSED,
    duration,
    applyUrl,
    linkKind,
    skills,
    source: sourceName,
    sourceBadge: input.sourceBadge || 'Live',
    postedAt,
    firstSeenAt: input.firstSeenAt || postedAt || nowIso,
    lastVerifiedAt: input.lastVerifiedAt || nowIso,
    linkCheckedAt: input.linkCheckedAt || null,
    repostedAt: input.repostedAt || null,
    repostCount: typeof input.repostCount === 'number' ? input.repostCount : 0,
    deadline: explicitDeadline,
    isDeadlineEstimated: false,
    batches,
    experienceLevel: experience.level,
    experienceDetail: experience.detail,
    raw: {
      title: rawTitle,
      location: rawLocation,
      workMode: rawWorkMode,
      employmentType: rawEmploymentType,
      deadline: rawDeadline ? String(rawDeadline) : null,
      stipend: rawStipend,
    },
  };
}

const AGGREGATOR_DOMAINS = [
  'remotive.com', 'jobicy.com', 'himalayas.app', 'remoteok.com', 'arbeitnow.com',
  'linkedin.com', 'indeed.com', 'glassdoor.com', 'naukri.com', 'internshala.com',
  'wellfound.com', 'unstop.com', 'github.com', 'ziprecruiter.com', 'monster.com',
  'foundit.in', 'shine.com',
];

const RECOGNISED_ATS_DOMAINS = [
  'greenhouse.io', 'lever.co', 'ashbyhq.com', 'smartrecruiters.com',
  'myworkdayjobs.com', 'myworkdaysite.com', 'icims.com', 'taleo.net',
  'successfactors.com', 'breezy.hr', 'workable.com', 'bamboohr.com',
  'recruitee.com', 'jobvite.com', 'avature.net', 'rippling.com',
  'eightfold.ai', 'brassring.com', 'oraclecloud.com', 'phenompeople.com',
  'teamtailor.com', 'pinpointhq.com', 'comeet.com', 'amazon.jobs',
  'metacareers.com', 'careers.google.com', 'jobs.apple.com',
];

const DIRECT_ATS_SOURCES_SET = new Set(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters']);

function matchesDomainList(hostname, list) {
  return list.some((d) => hostname === d || hostname.endsWith(`.${d}`));
}

/**
 * Labels apply links conservatively:
 * - "Aggregator" for known job-board aggregators
 * - "Employer site" ONLY for recognised ATS domains, direct company ATS feeds, or hosts matching the company name
 * - "External link" for all unrecognised third-party hosts
 */
export function classifyApplyLink(applyUrl, source = '', company = '') {
  let host = '';
  try {
    host = new URL(String(applyUrl || '')).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'External link';
  }
  if (!host) return 'External link';
  if (matchesDomainList(host, AGGREGATOR_DOMAINS)) return 'Aggregator';
  if (matchesDomainList(host, RECOGNISED_ATS_DOMAINS)) return 'Employer site';
  if (DIRECT_ATS_SOURCES_SET.has(String(source || ''))) return 'Employer site';

  // Match normalised company token (>=3 chars) against hostname label (e.g. "google" in "google.com")
  const compSlug = String(company || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const hostCore = host.replace(/\.[a-z]{2,}(?:\.[a-z]{2})?$/i, '').replace(/[^a-z0-9]/g, '');
  if (compSlug.length >= 3 && hostCore && (hostCore === compSlug || hostCore.includes(compSlug))) {
    return 'Employer site';
  }

  return 'External link';
}

const SKILL_PATTERNS = [
  ['Python', /\bpython\b/i],
  ['Java', /\bjava\b(?!\s*script)/i], // Never matches JavaScript!
  ['JavaScript', /\bjavascript\b/i],
  ['TypeScript', /\btypescript\b/i],
  ['C++', /(?:^|[^a-z0-9])c\+\+(?:$|[^a-z0-9])/i],
  ['C#', /(?:^|[^a-z0-9])c#(?:$|[^a-z0-9])/i],
  // Go & R strictly require explicit language/tech-list context — never ordinary words!
  ['Go', /(?:\bgolang\b|\bgo\s+(?:programming|language|developer|engineer|backend|services?)\b|(?:[,/•|(\n]\s*)Go(?=\s*[,/•|)\n]))/],
  ['R', /(?:\br\s+(?:programming|language|studio|shiny|packages?)\b|\brstudio\b|(?:[,/•|(\n]\s*)R(?=\s*[,/•|)\n]))/],
  ['Rust', /\brust\b/i],
  ['SQL', /\bsql\b/i],
  ['PostgreSQL', /\bpostgresql\b|\bpostgres\b/i],
  ['MySQL', /\bmysql\b/i],
  ['MongoDB', /\bmongodb\b/i],
  ['Redis', /\bredis\b/i],
  ['Kafka', /\bkafka\b/i],
  ['React', /\breact(?:\.js|js)?\b/i],
  ['Next.js', /\bnext\.?js\b/i],
  ['Node.js', /\bnode\.?js\b/i],
  ['Angular', /\bangular\b/i],
  ['Vue', /\bvue(?:\.js|js)?\b/i],
  ['Django', /\bdjango\b/i],
  ['Flask', /\bflask\b/i],
  ['FastAPI', /\bfastapi\b/i],
  ['Spring Boot', /\bspring\s+boot\b/i],
  ['GraphQL', /\bgraphql\b/i],
  ['REST API', /\brest\s+apis?\b|\brestful\b/i],
  ['AWS', /\baws\b|\bamazon\s+web\s+services\b/i],
  ['Azure', /\bazure\b/i],
  ['GCP', /\bgcp\b|\bgoogle\s+cloud\b/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/i],
  ['Terraform', /\bterraform\b/i],
  ['Linux', /\blinux\b/i],
  ['Git', /\bgit\b/i],
  ['PyTorch', /\bpytorch\b/i],
  ['TensorFlow', /\btensorflow\b/i],
  ['Machine Learning', /\bmachine\s+learning\b/i],
  ['Deep Learning', /\bdeep\s+learning\b/i],
  ['NLP', /\bnlp\b|\bnatural\s+language\s+processing\b/i],
  ['Pandas', /\bpandas\b/i],
  ['NumPy', /\bnumpy\b/i],
  ['Spark', /\bapache\s+spark\b|\bpyspark\b/i],
  ['Airflow', /\bairflow\b/i],
  ['Tableau', /\btableau\b/i],
  ['Power BI', /\bpower\s+bi\b/i],
  ['Excel', /\bexcel\b/i],
  ['Figma', /\bfigma\b/i],
  ['Flutter', /\bflutter\b/i],
  ['Kotlin', /\bkotlin\b/i],
  ['Swift', /\bswift\b/i],
  ['Android', /\bandroid\b/i],
  ['iOS', /\bios\b/],
  ['SAP', /\bsap\b/i],
  ['Salesforce', /\bsalesforce\b/i],
  ['Cybersecurity', /\bcybersecurity\b|\binfosec\b/i],
];

/**
 * Extracts explicitly mentioned whole-term skills from title + description.
 * Never invents skills; returns [] when none appear. Capped at 12 for lean JSON.
 */
export function extractSkills(title = '', description = '', maxSkills = 12) {
  const rawTitle = String(title || '');
  const desc = stripHtml(description);
  const text = `${rawTitle}\n${desc}`;
  if (!text.trim()) return [];
  const found = [];
  for (const [name, re] of SKILL_PATTERNS) {
    if (re.test(text)) {
      found.push(name);
      if (found.length >= maxSkills) break;
    }
  }
  return found;
}

/**
 * Checks whole-term match for a user skill/query token so "java" never matches "javascript",
 * and "go" / "r" / "c" never match inside ordinary English words.
 */
export function matchesWholeTerm(haystack, term) {
  const h = String(haystack || '');
  const t = String(term || '').trim();
  if (!h || !t) return false;
  if (t.toLowerCase() === 'java') {
    return /\bjava\b(?!\s*script)/i.test(h);
  }
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Case-sensitive exact boundary for 1-2 letter ambiguous terms ("Go", "R", "C") unless prefixed with boundary
  if (t.length <= 2 && /^[a-z]+$/i.test(t)) {
    return new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`).test(h);
  }
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(h);
}

/**
 * Unified search matcher across role title, company, extracted skills[], location, source, and category.
 * Whole-term semantics for ambiguous skill tokens ("java" ≠ "javascript", "go"/"r" safe).
 */
export function matchesJobSearch(job, rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return true;
  const skills = Array.isArray(job?.skills) ? job.skills : [];
  const titleCompanyLoc = `${job?.title || ''} ${job?.company || ''} ${job?.location || ''} ${job?.source || ''} ${job?.type || ''} ${job?.employmentType || ''} ${job?.workMode || ''}`;
  const lower = q.toLowerCase();

  // Exact whole-term match for ambiguous short skill terms
  if (lower === 'java' || lower === 'go' || lower === 'r' || lower === 'c') {
    if (skills.some((s) => s.toLowerCase() === lower)) return true;
    return matchesWholeTerm(job?.title || '', lower === 'go' ? 'Go' : lower === 'r' ? 'R' : lower === 'c' ? 'C' : 'java');
  }

  if (skills.some((s) => s.toLowerCase().includes(lower))) return true;
  return titleCompanyLoc.toLowerCase().includes(lower);
}

/**
 * Ranks India-based roles before worldwide/other remote, newest postedAt first (undated last),
 * and spreads consecutive same-company listings WITHOUT dropping or duplicating any role.
 */
export function rankAndSpreadRoles(items) {
  if (!Array.isArray(items) || items.length <= 1) return Array.isArray(items) ? [...items] : [];

  const sortedByTierAndDate = (arr) =>
    [...arr].sort((a, b) => {
      const ap = a?.postedAt ? new Date(a.postedAt).getTime() : 0;
      const bp = b?.postedAt ? new Date(b.postedAt).getTime() : 0;
      const aValid = !isNaN(ap) && ap > 0 ? ap : 0;
      const bValid = !isNaN(bp) && bp > 0 ? bp : 0;
      if (aValid !== bValid) return bValid - aValid;
      return String(a?.id || '').localeCompare(String(b?.id || ''));
    });

  const spreadNoDrop = (sorted) => {
    const remaining = [...sorted];
    const out = [];
    let lastCompany = '';
    while (remaining.length > 0) {
      let pickIdx = remaining.findIndex(
        (r) => String(r?.company || '').toLowerCase() !== lastCompany
      );
      if (pickIdx === -1) pickIdx = 0; // All remaining belong to same company — keep them, never drop!
      const [picked] = remaining.splice(pickIdx, 1);
      out.push(picked);
      lastCompany = String(picked?.company || '').toLowerCase();
    }
    return out;
  };

  const indiaTier = [];
  const remoteTier = [];
  for (const item of items) {
    if (isIndiaLocation(item?.location || '')) indiaTier.push(item);
    else remoteTier.push(item);
  }

  return [
    ...spreadNoDrop(sortedByTierAndDate(indiaTier)),
    ...spreadNoDrop(sortedByTierAndDate(remoteTier)),
  ];
}

/**
 * Derives a stable per-board/source key from row.id so a failed fetch for one
 * employer board preserves only that board's last-known-good listings.
 */
export function getSourceBoardKey(row) {
  const id = String(row?.id || '');
  const atsMatch = id.match(/^(gh|lv|ab|sr)-([a-z0-9_-]+?)-\d+$/i);
  if (atsMatch) return `${atsMatch[1].toLowerCase()}:${atsMatch[2].toLowerCase()}`;
  const prefix = id.split('-')[0].toLowerCase();
  if (prefix === 'rem' || prefix === 'jby' || prefix === 'him' || prefix === 'rok' || prefix === 'arb') return prefix;
  if (prefix === 'sa') return 'sa';
  if (prefix === 'simp') return 'simp';
  return String(row?.source || 'unknown').toLowerCase();
}

/**
 * Neutral age, stale, and repost indicators for UI trust badges.
 */
export function computeListingAgeAndFlags(row, nowMs = Date.now()) {
  const postedMs = row?.postedAt ? new Date(row.postedAt).getTime() : NaN;
  const ageDays = !isNaN(postedMs)
    ? Math.max(0, Math.floor((nowMs - postedMs) / 86400000))
    : null;

  let ageLabel = NOT_SPECIFIED;
  if (ageDays !== null) {
    if (ageDays === 0) ageLabel = 'Today';
    else if (ageDays === 1) ageLabel = '1d ago';
    else if (ageDays < 14) ageLabel = `${ageDays}d ago`;
    else if (ageDays < 60) ageLabel = `${Math.floor(ageDays / 7)}w ago`;
    else ageLabel = `${Math.floor(ageDays / 30)}mo ago`;
  }

  const isStale = ageDays !== null && ageDays >= 30;
  const isVeryOld = ageDays !== null && ageDays >= 60;
  const isReposted = Boolean(row?.repostedAt || (row?.repostCount && row.repostCount > 0));

  let statusNote = null;
  if (isVeryOld) statusNote = `Posted ${ageDays}d ago — confirm still open on employer site`;
  else if (isStale) statusNote = `Older listing (${ageDays}d old)`;
  else if (isReposted) statusNote = 'Reposted listing (seen with an earlier posting date)';

  return { ageDays, ageLabel, isStale, isVeryOld, isReposted, statusNote };
}

/**
 * Detects whether a listing appears to be a repost of a previously seen role.
 * Never alters original firstSeenAt; records repostedAt and increments repostCount.
 */
export function detectRepost(previousRow, nextRow) {
  if (!previousRow || !nextRow) return { repostedAt: null, repostCount: 0 };
  const prevCount = typeof previousRow.repostCount === 'number' ? previousRow.repostCount : 0;
  const prevRepostedAt = previousRow.repostedAt || null;

  const prevPostedMs = previousRow.postedAt ? new Date(previousRow.postedAt).getTime() : NaN;
  const nextPostedMs = nextRow.postedAt ? new Date(nextRow.postedAt).getTime() : NaN;

  // Same company+title with a different posting ID or postedAt jumped forward by >= 7 days
  const movedForward =
    !isNaN(prevPostedMs) && !isNaN(nextPostedMs) && nextPostedMs - prevPostedMs >= 7 * 86400000;
  const newIdSameRole =
    previousRow.id &&
    nextRow.id &&
    previousRow.id !== nextRow.id &&
    normalizeTextForDedupe(previousRow.company) === normalizeTextForDedupe(nextRow.company) &&
    normalizeTextForDedupe(previousRow.title) === normalizeTextForDedupe(nextRow.title);

  if (movedForward || newIdSameRole) {
    return {
      repostedAt: nextRow.postedAt || nextRow.lastVerifiedAt || new Date().toISOString(),
      repostCount: prevCount + 1,
    };
  }
  return { repostedAt: prevRepostedAt, repostCount: prevCount };
}

/**
 * Only HTTP 404/410 count as definitively dead. 403/429/5xx/timeouts are treated as inconclusive
 * so bot walls or transient outages never delete valid jobs.
 */
export function isDefinitiveDeadStatus(status) {
  return status === 404 || status === 410;
}

const CLOSED_URL_RE = /[?&](?:error=true|closed=true|expired=true)/i;
const CLOSED_BODY_RE =
  /\b(this\s+job\s+(?:is\s+no\s+longer\s+available|has\s+been\s+(?:closed|filled|removed)|posting\s+has\s+expired)|no\s+longer\s+accepting\s+applications|position\s+(?:has\s+been\s+filled|is\s+closed)|sorry,\s*(?:we\s+couldn['’]t\s+find|this\s+page\s+doesn['’]t\s+exist)|the\s+job\s+you\s+are\s+looking\s+for\s+(?:does\s+not\s+exist|is\s+no\s+longer\s+open))\b/i;

export function isClosedJobResponse(finalUrl, bodyText = '') {
  if (CLOSED_URL_RE.test(String(finalUrl || ''))) return true;
  if (bodyText && CLOSED_BODY_RE.test(stripHtml(bodyText).slice(0, 6000))) return true;
  return false;
}

/**
 * Merges freshly fetched rows with last-known-good rows from any failed boards/sources,
 * and filters out definitively closed listing IDs.
 */
export function mergeRowsPreservingFailedBoards({
  freshRows = [],
  previousRows = [],
  failedBoardKeys = new Set(),
  closedIds = new Set(),
}) {
  const failed = failedBoardKeys instanceof Set ? failedBoardKeys : new Set(failedBoardKeys);
  const closed = closedIds instanceof Set ? closedIds : new Set(closedIds);
  const out = [];
  const seenIds = new Set();
  let preservedCount = 0;

  for (const row of freshRows) {
    if (!row?.id || closed.has(row.id) || seenIds.has(row.id)) continue;
    seenIds.add(row.id);
    out.push(row);
  }

  for (const prev of previousRows) {
    if (!prev?.id || closed.has(prev.id) || seenIds.has(prev.id)) continue;
    const key = getSourceBoardKey(prev);
    if (failed.has(key)) {
      seenIds.add(prev.id);
      out.push(prev);
      preservedCount++;
    }
  }

  return { rows: out, preservedCount };
}

/**
 * Normalizes a degree string for coarse explicit title/domain checks.
 */
function normalizeDegreeText(val) {
  return String(val || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Evaluates "Am I eligible?" honestly across batch, degree, skills, and city.
 * Unknown employer fields are ALWAYS marked "unclear" (never guessed as match or mismatch).
 */
export function evaluateEligibility(job, profile) {
  const p = profile || {};
  const batch = String(p.batch || '').trim();
  const degree = String(p.degree || '').trim();
  const city = String(p.city || '').trim();
  const skills = Array.isArray(p.skills)
    ? p.skills.map((s) => String(s || '').trim()).filter(Boolean)
    : String(p.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  if (!batch && !degree && !city && skills.length === 0) {
    return { verdict: 'none', reasons: [] };
  }

  const reasons = [];

  // 1. Batch check
  if (batch) {
    const jobBatches = Array.isArray(job?.batches) ? job.batches : [];
    if (jobBatches.length === 0) {
      if (hasSeniorTitle(job?.raw?.title || job?.title || '')) {
        reasons.push({ key: 'batch', status: 'mismatch', text: 'Senior / experienced role (student batch not listed)' });
      } else {
        reasons.push({ key: 'batch', status: 'unclear', text: `Batch ${batch}: not specified by employer` });
      }
    } else if (jobBatches.includes(batch)) {
      reasons.push({ key: 'batch', status: 'match', text: `Batch ${batch} listed` });
    } else {
      reasons.push({ key: 'batch', status: 'mismatch', text: `Lists batch ${jobBatches.join(', ')} (not ${batch})` });
    }
  }

  // 2. City / Work Mode check
  if (city) {
    const cleanedUserCity = cleanLocation(city).toLowerCase();
    const cleanedJobLoc = cleanLocation(job?.location || '').toLowerCase();
    if (job?.workMode === 'Remote') {
      reasons.push({ key: 'city', status: 'match', text: 'Remote role' });
    } else if (!cleanedJobLoc || cleanedJobLoc === NOT_SPECIFIED.toLowerCase()) {
      reasons.push({ key: 'city', status: 'unclear', text: `City ${city}: location not specified` });
    } else if (cleanedJobLoc.includes(cleanedUserCity) || cleanedUserCity.includes(cleanedJobLoc)) {
      reasons.push({ key: 'city', status: 'match', text: `Location matches ${job.location}` });
    } else {
      reasons.push({ key: 'city', status: 'mismatch', text: `Located in ${job.location}` });
    }
  }

  // 3. Degree check (honest: only explicit degree cues in title/category)
  if (degree) {
    const userDeg = normalizeDegreeText(degree);
    const titleLower = String(job?.title || '').toLowerCase();
    const explicitMba = /\bmba\b/.test(titleLower);
    const explicitPhd = /\b(ph\.?\s?d|doctorate)\b/.test(titleLower);
    const explicitCa = /\b(chartered accountant|\bca\b)\b/.test(titleLower);

    if (explicitPhd && !/\b(phd|doctorate)\b/.test(userDeg)) {
      reasons.push({ key: 'degree', status: 'mismatch', text: 'Title asks for PhD / Doctorate' });
    } else if (explicitMba && !/\bmba\b/.test(userDeg)) {
      reasons.push({ key: 'degree', status: 'mismatch', text: 'Title asks for MBA' });
    } else if (explicitCa && !/\b(ca|chartered)\b/.test(userDeg)) {
      reasons.push({ key: 'degree', status: 'mismatch', text: 'Title asks for CA qualification' });
    } else if (
      (explicitPhd && /\b(phd|doctorate)\b/.test(userDeg)) ||
      (explicitMba && /\bmba\b/.test(userDeg)) ||
      (explicitCa && /\b(ca|chartered)\b/.test(userDeg))
    ) {
      reasons.push({ key: 'degree', status: 'match', text: `Degree matches (${degree})` });
    } else {
      reasons.push({ key: 'degree', status: 'unclear', text: 'Degree requirement not listed in summary — check posting' });
    }
  }

  // 4. Skills check (whole-term against job.skills[] + title; missing skills ALWAYS stay "unclear", never "mismatch"!)
  if (skills.length > 0) {
    const jobSkills = Array.isArray(job?.skills) ? job.skills : [];
    const matched = skills.filter((s) => {
      if (jobSkills.some((js) => js.toLowerCase() === s.toLowerCase())) return true;
      return matchesWholeTerm(job?.title || '', s);
    });
    if (matched.length > 0) {
      reasons.push({ key: 'skills', status: 'match', text: `Matches skill${matched.length > 1 ? 's' : ''}: ${matched.join(', ')}` });
    } else {
      reasons.push({ key: 'skills', status: 'unclear', text: 'Skills not confirmed in summary — check full JD' });
    }
  }

  const hasMismatch = reasons.some((r) => r.status === 'mismatch');
  const hasMatch = reasons.some((r) => r.status === 'match');
  const allMatch = reasons.length > 0 && reasons.every((r) => r.status === 'match');

  let verdict = 'unclear';
  if (hasMismatch) verdict = 'unlikely';
  else if (allMatch || (hasMatch && !hasMismatch)) verdict = 'likely-match';

  return { verdict, reasons };
}

/**
 * Safely migrates legacy saved tracker map (string status) into structured tracker entries.
 */
export function migrateTrackerMap(rawLegacy, rawV2) {
  const result = {};
  const allowed = new Set(['Saved', 'Applied', 'Test', 'Interview', 'Offer', 'Rejected']);
  if (rawLegacy && typeof rawLegacy === 'object') {
    for (const [id, status] of Object.entries(rawLegacy)) {
      if (typeof status === 'string' && allowed.has(status)) {
        result[id] = { status, updatedAt: new Date().toISOString() };
      }
    }
  }
  if (rawV2 && typeof rawV2 === 'object') {
    for (const [id, entry] of Object.entries(rawV2)) {
      if (entry && typeof entry === 'object' && allowed.has(entry.status)) {
        result[id] = {
          status: entry.status,
          updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
          followUpDate: typeof entry.followUpDate === 'string' ? entry.followUpDate : undefined,
          note: typeof entry.note === 'string' ? entry.note : undefined,
          title: typeof entry.title === 'string' ? entry.title : undefined,
          company: typeof entry.company === 'string' ? entry.company : undefined,
          applyUrl: typeof entry.applyUrl === 'string' ? entry.applyUrl : undefined,
        };
      }
    }
  }
  return result;
}
