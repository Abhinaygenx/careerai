import { SourceHostResult } from './types';

const OFFICIAL_ATS_DOMAINS = [
  'greenhouse.io',
  'lever.co',
  'myworkdayjobs.com',
  'workday.com',
  'ashbyhq.com',
  'smartrecruiters.com',
  'workable.com',
  'icims.com',
  'bamboohr.com',
  'taleo.net',
];

const KNOWN_PORTAL_DOMAINS = [
  'linkedin.com',
  'indeed.com',
  'indeed.co.in',
  'glassdoor.com',
  'glassdoor.co.in',
  'naukri.com',
  'internshala.com',
  'wellfound.com',
  'ziprecruiter.com',
  'ycombinator.com',
  'workatastartup.com',
  'freehire.me',
  'jobindex.dk',
];

function matchesDomainApex(hostname: string, apex: string): boolean {
  return hostname === apex || hostname.endsWith(`.${apex}`);
}

export function verifySourceHost(rawUrl?: string | null): SourceHostResult {
  if (!rawUrl || !rawUrl.trim()) {
    return {
      category: 'pasted_text',
      hostname: '',
      label: 'Pasted posting',
      warning: false,
      message: 'Posting pasted manually — integrity gate still scanned it for hidden instructions.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {
      category: 'unverified',
      hostname: rawUrl.trim(),
      label: 'Invalid URL',
      warning: true,
      message: 'Could not parse source URL. Verify the employer link before applying.',
    };
  }

  // Reject userinfo spoofing tricks like https://greenhouse.io@evil.com/
  if (parsed.username || parsed.password) {
    return {
      category: 'unverified',
      hostname: parsed.hostname.toLowerCase(),
      label: '⚠ Suspicious URL (userinfo present)',
      warning: true,
      message: `URL contains embedded credentials/userinfo before host "${parsed.hostname}". Verify legitimacy carefully.`,
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');

  for (const apex of OFFICIAL_ATS_DOMAINS) {
    if (matchesDomainApex(host, apex)) {
      return {
        category: 'official_ats',
        hostname: host,
        label: `Official ATS (${apex})`,
        warning: false,
        message: `Verified official ATS domain: ${host}.`,
      };
    }
  }

  for (const apex of KNOWN_PORTAL_DOMAINS) {
    if (matchesDomainApex(host, apex)) {
      return {
        category: 'portal_board',
        hostname: host,
        label: `Job board (${apex})`,
        warning: false,
        message: `Known job portal: ${host}. Prefer checking the employer's own careers page for requisition ID & grade.`,
      };
    }
  }

  return {
    category: 'unverified',
    hostname: host,
    label: `⚠ Unverified host: ${host}`,
    warning: true,
    message: `${host} is not a known ATS apex or major job board. Confirm the employer and link are legitimate before submitting personal data.`,
  };
}

/**
 * Validates that a URL is safe to fetch from the server (SSRF protection).
 */
export function isSafePublicUrl(rawUrl: string): { ok: boolean; reason?: string; parsed?: URL } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http:// and https:// URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URLs with embedded credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  const blockedExact = ['localhost', '0.0.0.0', '::1', 'metadata.google.internal'];
  if (blockedExact.includes(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, reason: 'Local or internal hostnames are not allowed.' };
  }

  // Block private IPv4 ranges
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return { ok: false, reason: 'Private IP addresses are not allowed.' };
    }
  }

  return { ok: true, parsed };
}

