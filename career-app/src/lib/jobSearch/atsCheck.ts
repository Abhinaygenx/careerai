import { AtsCheckResult, CandidateProfile } from './types';

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ');
}

function keywordPresent(haystack: string, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return false;
  if (kw.length <= 2) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9+#])${escaped}(?:$|[^a-z0-9+#])`, 'i').test(haystack);
  }
  return haystack.includes(kw);
}

export function runAtsCheck(
  cvText: string,
  profile: CandidateProfile,
  requiredKeywords: string[],
  preferredKeywords: string[]
): AtsCheckResult {
  const lowerCv = normalize(cvText);

  const contactChecks = {
    name: Boolean(profile.fullName && lowerCv.includes(profile.fullName.trim().toLowerCase())),
    email: Boolean(profile.email && lowerCv.includes(profile.email.trim().toLowerCase())),
    phone: Boolean(
      profile.phone &&
        lowerCv.replace(/[^0-9]/g, '').includes(profile.phone.replace(/[^0-9]/g, '').slice(-7))
    ),
    location: Boolean(
      profile.location &&
        lowerCv.includes(profile.location.split(',')[0].trim().toLowerCase())
    ),
  };

  const uniqueRequired = Array.from(new Set(requiredKeywords.map((k) => k.trim()).filter(Boolean)));
  const uniquePreferred = Array.from(new Set(preferredKeywords.map((k) => k.trim()).filter(Boolean)));

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const kw of uniqueRequired) {
    if (keywordPresent(lowerCv, kw)) matchedKeywords.push(kw);
    else missingKeywords.push(kw);
  }

  const preferredMatched: string[] = [];
  const preferredMissing: string[] = [];
  for (const kw of uniquePreferred) {
    if (keywordPresent(lowerCv, kw)) preferredMatched.push(kw);
    else preferredMissing.push(kw);
  }

  const reqRatio = uniqueRequired.length > 0 ? matchedKeywords.length / uniqueRequired.length : 1;
  const prefRatio = uniquePreferred.length > 0 ? preferredMatched.length / uniquePreferred.length : 1;
  const contactScore =
    [contactChecks.name, contactChecks.email, contactChecks.phone, contactChecks.location].filter(Boolean)
      .length / 4;

  const score = Math.round((reqRatio * 0.65 + prefRatio * 0.2 + contactScore * 0.15) * 100);

  const notes: string[] = [];
  if (!contactChecks.email && profile.email) {
    notes.push('Email address is missing from the literal CV text layer.');
  }
  if (!contactChecks.phone && profile.phone) {
    notes.push('Phone number is missing from the literal CV text layer.');
  }
  if (missingKeywords.length > 0) {
    notes.push(
      `Honesty rule: ${missingKeywords.length} required keyword(s) are not present in your CV. Only add them if genuinely supported by your profile.`
    );
  }
  if (uniqueRequired.length > 0 && missingKeywords.length === 0) {
    notes.push('All extracted required keywords appear literally in your tailored CV.');
  }

  return {
    score,
    contactChecks,
    matchedKeywords,
    missingKeywords,
    preferredMatched,
    preferredMissing,
    notes,
  };
}

