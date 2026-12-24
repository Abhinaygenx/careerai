import { mockIndiaInternships } from './indiaInternships';

export type OpportunityKind = 'Internship' | 'Job' | 'New Grad';
export type SourceBadge = 'Live' | 'Rolling' | 'Portal';
export type ExperienceLevel = 'Fresher / 0–1 yr' | '1–3 yrs' | '3+ yrs';
export type BatchYear = '2025' | '2026' | '2027' | '2028';

export interface Internship {
  id: string;
  title: string;
  company: string;
  deadline: Date | string; // Handle both Date and JSON string serialization
  type: 'Tech' | 'Finance' | 'Design' | 'Marketing';
  stipend: string;
  duration: string;
  applyUrl: string;
  location?: string;
  workMode?: 'Remote' | 'Full-Time' | 'In-Office' | 'Hybrid';
  opportunityType?: OpportunityKind;
  source?: string;
  sourceBadge?: SourceBadge;
  postedAt?: string;
  isDeadlineEstimated?: boolean;
  batches?: BatchYear[];
  experienceLevel?: ExperienceLevel;
}

export interface CalendarFeedResult {
  items: Internship[];
  syncedAt: string;
  liveCount: number;
  jobCount: number;
  internshipCount: number;
  newGradCount: number;
  sources: string[];
  companyCount?: number;
  totalCount?: number;
}

export const mockInternships: Omit<Internship, 'deadline'>[] = [
  // Tech
  {
    id: 'mock-tech-1',
    title: 'Software Engineering Intern',
    company: 'Google',
    type: 'Tech',
    stipend: '$8,000/mo',
    duration: '3 Months',
    applyUrl: 'https://careers.google.com'
  },
  {
    id: 'mock-tech-2',
    title: 'Frontend Developer Intern',
    company: 'Meta',
    type: 'Tech',
    stipend: '$9,000/mo',
    duration: '2 Months',
    applyUrl: 'https://careers.meta.com'
  },
  {
    id: 'mock-tech-3',
    title: 'Data Science Intern',
    company: 'Microsoft',
    type: 'Tech',
    stipend: '$7,500/mo',
    duration: '6 Months',
    applyUrl: 'https://careers.microsoft.com'
  },
  {
    id: 'mock-tech-4',
    title: 'Backend Systems Intern',
    company: 'Amazon',
    type: 'Tech',
    stipend: '$7,000/mo',
    duration: '3 Months',
    applyUrl: 'https://amazon.jobs'
  },
  {
    id: 'mock-tech-5',
    title: 'Machine Learning Research Intern',
    company: 'OpenAI',
    type: 'Tech',
    stipend: '$12,000/mo',
    duration: '6 Months',
    applyUrl: 'https://openai.com/careers'
  },
  {
    id: 'mock-tech-6',
    title: 'Cybersecurity Intern',
    company: 'CrowdStrike',
    type: 'Tech',
    stipend: '$6,500/mo',
    duration: '3 Months',
    applyUrl: 'https://crowdstrike.jobs'
  },
  {
    id: 'mock-tech-7',
    title: 'Full Stack Web Intern',
    company: 'Vercel',
    type: 'Tech',
    stipend: '$8,500/mo',
    duration: '3 Months',
    applyUrl: 'https://vercel.com/careers'
  },
  {
    id: 'mock-tech-8',
    title: 'Android Developer Intern',
    company: 'Samsung',
    type: 'Tech',
    stipend: '$5,500/mo',
    duration: '4 Months',
    applyUrl: 'https://samsung.com/careers'
  },
  {
    id: 'mock-tech-9',
    title: 'DevOps & Cloud Intern',
    company: 'Red Hat',
    type: 'Tech',
    stipend: '$6,000/mo',
    duration: '3 Months',
    applyUrl: 'https://redhat.com/careers'
  },
  {
    id: 'mock-tech-10',
    title: 'Data Engineer Intern',
    company: 'Snowflake',
    type: 'Tech',
    stipend: '$8,500/mo',
    duration: '6 Months',
    applyUrl: 'https://snowflake.com/careers'
  },

  // Finance
  {
    id: 'mock-fin-1',
    title: 'Investment Banking Analyst Intern',
    company: 'Goldman Sachs',
    type: 'Finance',
    stipend: '$9,500/mo',
    duration: '2 Months',
    applyUrl: 'https://goldmansachs.com/careers'
  },
  {
    id: 'mock-fin-2',
    title: 'Financial Analyst Intern',
    company: 'J.P. Morgan',
    type: 'Finance',
    stipend: '$9,000/mo',
    duration: '3 Months',
    applyUrl: 'https://jpmorganchase.com/careers'
  },
  {
    id: 'mock-fin-3',
    title: 'Quantitative Trading Intern',
    company: 'Jane Street',
    type: 'Finance',
    stipend: '$16,000/mo',
    duration: '2 Months',
    applyUrl: 'https://janestreet.com/join-us'
  },
  {
    id: 'mock-fin-4',
    title: 'Corporate Treasury Intern',
    company: 'Citi',
    type: 'Finance',
    stipend: '$7,000/mo',
    duration: '3 Months',
    applyUrl: 'https://citigroup.com/careers'
  },
  {
    id: 'mock-fin-5',
    title: 'Audit & Assurance Intern',
    company: 'Deloitte',
    type: 'Finance',
    stipend: '$5,000/mo',
    duration: '2 Months',
    applyUrl: 'https://deloitte.com/careers'
  },
  {
    id: 'mock-fin-6',
    title: 'Wealth Management Intern',
    company: 'Morgan Stanley',
    type: 'Finance',
    stipend: '$8,000/mo',
    duration: '3 Months',
    applyUrl: 'https://morganstanley.com/careers'
  },
  {
    id: 'mock-fin-7',
    title: 'Risk Analyst Intern',
    company: 'Barclays',
    type: 'Finance',
    stipend: '$7,500/mo',
    duration: '3 Months',
    applyUrl: 'https://barclays.com/careers'
  },
  {
    id: 'mock-fin-8',
    title: 'Tax Advisory Intern',
    company: 'PwC',
    type: 'Finance',
    stipend: '$4,500/mo',
    duration: '2 Months',
    applyUrl: 'https://pwc.com/careers'
  },
  {
    id: 'mock-fin-9',
    title: 'Equity Research Intern',
    company: 'Fidelity',
    type: 'Finance',
    stipend: '$6,500/mo',
    duration: '3 Months',
    applyUrl: 'https://fidelity.com/careers'
  },
  {
    id: 'mock-fin-10',
    title: 'Private Equity Intern',
    company: 'Blackstone',
    type: 'Finance',
    stipend: '$12,000/mo',
    duration: '6 Months',
    applyUrl: 'https://blackstone.com/careers'
  },

  // Design
  {
    id: 'mock-des-1',
    title: 'Product Design Intern',
    company: 'Airbnb',
    type: 'Design',
    stipend: '$8,000/mo',
    duration: '3 Months',
    applyUrl: 'https://careers.airbnb.com'
  },
  {
    id: 'mock-des-2',
    title: 'UI/UX Design Intern',
    company: 'Figma',
    type: 'Design',
    stipend: '$9,000/mo',
    duration: '3 Months',
    applyUrl: 'https://figma.com/careers'
  },
  {
    id: 'mock-des-3',
    title: 'Brand Designer Intern',
    company: 'Nike',
    type: 'Design',
    stipend: '$5,500/mo',
    duration: '4 Months',
    applyUrl: 'https://jobs.nike.com'
  },
  {
    id: 'mock-des-4',
    title: 'Graphic Design Intern',
    company: 'Adobe',
    type: 'Design',
    stipend: '$6,500/mo',
    duration: '3 Months',
    applyUrl: 'https://adobe.com/careers'
  },
  {
    id: 'mock-des-5',
    title: 'Visual Designer Intern',
    company: 'Apple',
    type: 'Design',
    stipend: '$9,500/mo',
    duration: '6 Months',
    applyUrl: 'https://apple.com/jobs'
  },
  {
    id: 'mock-des-6',
    title: 'Motion Graphics Intern',
    company: 'Netflix',
    type: 'Design',
    stipend: '$10,000/mo',
    duration: '3 Months',
    applyUrl: 'https://jobs.netflix.com'
  },
  {
    id: 'mock-des-7',
    title: 'Interaction Designer Intern',
    company: 'Uber',
    type: 'Design',
    stipend: '$7,500/mo',
    duration: '3 Months',
    applyUrl: 'https://uber.com/careers'
  },
  {
    id: 'mock-des-8',
    title: 'UX Researcher Intern',
    company: 'Spotify',
    type: 'Design',
    stipend: '$7,500/mo',
    duration: '3 Months',
    applyUrl: 'https://spotify.com/careers'
  },
  {
    id: 'mock-des-9',
    title: 'Creative Design Intern',
    company: 'Disney',
    type: 'Design',
    stipend: '$4,500/mo',
    duration: '3 Months',
    applyUrl: 'https://disneycareers.com'
  },
  {
    id: 'mock-des-10',
    title: 'Industrial Design Intern',
    company: 'Tesla',
    type: 'Design',
    stipend: '$8,500/mo',
    duration: '6 Months',
    applyUrl: 'https://tesla.com/careers'
  },

  // Marketing
  {
    id: 'mock-mkt-1',
    title: 'Digital Marketing Intern',
    company: 'HubSpot',
    type: 'Marketing',
    stipend: '$5,000/mo',
    duration: '3 Months',
    applyUrl: 'https://careers.hubspot.com'
  },
  {
    id: 'mock-mkt-2',
    title: 'Social Media Intern',
    company: 'Duolingo',
    type: 'Marketing',
    stipend: '$4,500/mo',
    duration: '3 Months',
    applyUrl: 'https://careers.duolingo.com'
  },
  {
    id: 'mock-mkt-3',
    title: 'Growth Marketing Intern',
    company: 'Stripe',
    type: 'Marketing',
    stipend: '$8,500/mo',
    duration: '3 Months',
    applyUrl: 'https://stripe.com/careers'
  },
  {
    id: 'mock-mkt-4',
    title: 'Content Creator Intern',
    company: 'TikTok',
    type: 'Marketing',
    stipend: '$5,500/mo',
    duration: '2 Months',
    applyUrl: 'https://careers.tiktok.com'
  },
  {
    id: 'mock-mkt-5',
    title: 'Brand Marketing Intern',
    company: 'Coca-Cola',
    type: 'Marketing',
    stipend: '$3,500/mo',
    duration: '3 Months',
    applyUrl: 'https://coca-colacompany.com/careers'
  },
  {
    id: 'mock-mkt-6',
    title: 'SEO Specialist Intern',
    company: 'Canva',
    type: 'Marketing',
    stipend: '$6,000/mo',
    duration: '3 Months',
    applyUrl: 'https://canva.com/careers'
  },
  {
    id: 'mock-mkt-7',
    title: 'Product Marketing Intern',
    company: 'Salesforce',
    type: 'Marketing',
    stipend: '$7,500/mo',
    duration: '4 Months',
    applyUrl: 'https://salesforce.com/careers'
  },
  {
    id: 'mock-mkt-8',
    title: 'Public Relations Intern',
    company: 'Edelman',
    type: 'Marketing',
    stipend: '$3,000/mo',
    duration: '3 Months',
    applyUrl: 'https://edelman.com/careers'
  },
  {
    id: 'mock-mkt-9',
    title: 'Marketing Operations Intern',
    company: 'Marketo',
    type: 'Marketing',
    stipend: '$4,800/mo',
    duration: '3 Months',
    applyUrl: 'https://adobe.com/careers'
  },
  {
    id: 'mock-mkt-10',
    title: 'Events & Sponsorships Intern',
    company: 'Red Bull',
    type: 'Marketing',
    stipend: '$4,200/mo',
    duration: '3 Months',
    applyUrl: 'https://redbull.com/careers'
  }
];

function getCategory(item: any): 'Tech' | 'Finance' | 'Design' | 'Marketing' {
  const cat = item.category ? String(item.category).toLowerCase() : '';
  const title = item.title ? String(item.title).toLowerCase() : '';
  
  // 1. Direct Category Maps
  if (cat.includes('quant') || cat.includes('finance') || cat.includes('trading')) {
    return 'Finance';
  }
  if (cat.includes('design') || cat.includes('ui') || cat.includes('ux') || cat.includes('graphic') || cat.includes('creative')) {
    return 'Design';
  }
  if (cat.includes('marketing') || cat.includes('growth') || cat.includes('sales') || cat.includes('social')) {
    return 'Marketing';
  }
  
  // 2. Regex word boundaries on Title
  // Design keywords
  if (/\b(design|designer|ui|ux|graphic|creative|illustrator|figma|motion)\b/i.test(title)) {
    return 'Design';
  }
  
  // Finance keywords
  if (/\b(finance|financial|investment|bank|banking|quant|quantitative|trading|trader|portfolio|accounting|audit|tax|equity|treasury)\b/i.test(title)) {
    return 'Finance';
  }
  
  // Marketing keywords
  if (/\b(marketing|growth|seo|sales|social|content|brand|branding|advertising|ads|pr|public relations)\b/i.test(title)) {
    // Exclude social worker or engineering ads
    if (!title.includes('worker') && !title.includes('engineer') && !title.includes('developer') && !title.includes('software')) {
      return 'Marketing';
    }
  }

  // 3. Fallback direct category maps for Tech
  if (cat.includes('software') || cat.includes('hardware') || cat.includes('data') || cat.includes('ai') || cat.includes('ml') || cat.includes('product') || cat.includes('cyber') || cat.includes('security')) {
    return 'Tech';
  }
  
  return 'Tech';
}

function getDeterministicValues(id: string, isIndiaMode: boolean = false): { 
  day: number; 
  stipend: string; 
  duration: string;
  workMode: 'Remote' | 'Full-Time' | 'In-Office' | 'Hybrid';
  location: string;
} {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);
  const day = (absHash % 28) + 1;
  
  let stipend = 'Unpaid';
  if (isIndiaMode) {
    const stipends = ['₹20,000/mo', '₹30,000/mo', '₹40,000/mo', '₹50,000/mo', '₹60,000/mo', '₹75,000/mo', '₹85,000/mo', '₹1,00,000/mo', 'Unpaid'];
    stipend = stipends[absHash % stipends.length];
  } else {
    const stipends = ['$3,000/mo', '$4,000/mo', '$5,000/mo', '$6,000/mo', '$7,000/mo', '$8,500/mo', '$10,000/mo', '$12,000/mo', 'Unpaid'];
    stipend = stipends[absHash % stipends.length];
  }

  const durations = ['2 Months', '3 Months', '4 Months', '6 Months'];
  const duration = durations[absHash % durations.length];

  const modes: ('Remote' | 'Full-Time' | 'In-Office' | 'Hybrid')[] = ['Remote', 'Full-Time', 'In-Office', 'Hybrid'];
  const workMode = modes[absHash % modes.length];

  let location = 'Remote';
  if (workMode === 'Remote') {
    location = isIndiaMode ? 'Remote (India)' : 'Remote (Global)';
  } else if (isIndiaMode) {
    const indiaCities = [
      'Bengaluru, KA',
      'Hyderabad, TS',
      'Mumbai, MH',
      'Pune, MH',
      'Gurugram, HR',
      'Noida, UP',
      'Delhi, NCR',
      'Chennai, TN'
    ];
    location = indiaCities[absHash % indiaCities.length];
  } else {
    const globalCities = [
      'San Francisco, CA',
      'New York, NY',
      'Seattle, WA',
      'Austin, TX',
      'Boston, MA',
      'London, UK',
      'Toronto, ON',
      'Chicago, IL'
    ];
    location = globalCities[absHash % globalCities.length];
  }

  return { day, stipend, duration, workMode, location };
}

async function fetchAndParseMD(url: string): Promise<any[]> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url}: ${res.status}`);
    }
    const text = await res.text();
    const lines = text.split('\n');
    const listings = [];
    
    // We search for major Indian IT hubs and country India
    const indiaKeywords = [
      'india', 'bengaluru', 'bangalore', 'mumbai', 'pune', 'hyderabad', 
      'noida', 'gurugram', 'gurgaon', 'chennai', 'delhi', 'kolkata', 
      'coimbatore', 'kochi', 'ahmedabad'
    ];
    
    let inTable = false;
    for (const line of lines) {
      // Strikethrough means closed / dropped
      if (line.includes('~~')) {
        continue;
      }
      
      if (line.trim().startsWith('|') && (line.includes('|---|') || line.includes('| --- |'))) {
        inTable = true;
        continue;
      }
      if (inTable && line.trim().startsWith('|')) {
        const parts = line.split('|').map(p => p.trim());
        if (parts.length >= 6) {
          const companyHtml = parts[1];
          const position = parts[2];
          const location = parts[3];
          const postingHtml = parts[4];
          
          // Extract company name
          let company = '';
          const companyMatch = companyHtml.match(/<strong>(.*?)<\/strong>/) || companyHtml.match(/\*\*(.*?)\*\*/);
          if (companyMatch) {
            company = companyMatch[1];
          } else {
            company = companyHtml.replace(/<[^>]*>/g, '').replace(/\*/g, '').trim();
          }
          
          // Extract apply URL
          let applyUrl = '';
          const urlMatch = postingHtml.match(/href="([^"]+)"/) || postingHtml.match(/\(([^)]+)\)/);
          if (urlMatch) {
            applyUrl = urlMatch[1];
          } else {
            applyUrl = postingHtml.replace(/<[^>]*>/g, '').trim();
          }
          
          // Check if India
          const locLower = location.toLowerCase();
          const isIndia = indiaKeywords.some(kw => locLower.includes(kw));
          
          if (isIndia && company && position && applyUrl) {
            listings.push({
              company,
              position,
              location,
              applyUrl
            });
          }
        }
      } else {
        inTable = false;
      }
    }
    return listings;
  } catch (error) {
    console.error(`Error parsing markdown from ${url}:`, error);
    return [];
  }
}

function hashId(prefix: string, seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return `${prefix}-${Math.abs(hash)}`;
}

function inferOpportunityKind(title: string, fallback: OpportunityKind = 'Internship'): OpportunityKind {
  const t = title.toLowerCase();
  if (t.includes('intern') || t.includes('co-op') || t.includes('coop') || t.includes('trainee')) {
    return 'Internship';
  }
  if (
    t.includes('new grad') ||
    t.includes('graduate') ||
    t.includes('entry level') ||
    t.includes('entry-level') ||
    t.includes('fresher') ||
    t.includes('junior') ||
    t.includes('associate') ||
    t.includes('0-1') ||
    t.includes('0-2')
  ) {
    return 'New Grad';
  }
  return fallback;
}

function isIndiaLocation(loc: string): boolean {
  const cleaned = (loc || '')
    .toLowerCase()
    .replace(/\b(in[\s-]?office|in[\s-]?person|sign[\s-]?in|log[\s-]?in|built[\s-]?in)\b/g, ' ');
  if (/\b(indianapolis|indiana)\b/.test(cleaned)) return false;
  const indiaKeywords = [
    'india', 'bengaluru', 'bangalore', 'mumbai', 'pune', 'hyderabad',
    'noida', 'gurugram', 'gurgaon', 'chennai', 'delhi', 'ncr', 'kolkata',
    'coimbatore', 'kochi', 'ahmedabad', 'jaipur', 'indore', 'patna',
    'chandigarh', 'trivandrum', 'thiruvananthapuram', 'bhubaneswar',
    'nagpur', 'vadodara', 'surat', 'karnataka', 'maharashtra', 'telangana',
    'tamil nadu', 'uttar pradesh', 'haryana', 'west bengal',
  ];
  if (indiaKeywords.some((kw) => cleaned.includes(kw))) return true;
  // Match explicit uppercase country code suffix like "Bengaluru, IN" or "Remote - IN"
  return /(?:,\s*|-\s*|\(\s*)IN(?:\s|$|,|\))/.test(loc || '');
}

function isIndiaEligibleRemote(loc: string): boolean {
  const raw = loc || '';
  const l = raw.toLowerCase();
  if (isIndiaLocation(raw)) return true;
  if (!/\b(remote|worldwide|anywhere|global|wfh|distributed)\b/.test(l)) return false;
  // Explicitly open worldwide / APAC / Asia
  if (/\b(worldwide|anywhere|global|apac|asia|south asia|all countries|international)\b/.test(l)) {
    return true;
  }
  // Reject region-locked remote roles (US-Remote, Remote - USA, EMEA, UK, Canada, etc.)
  const restricted = /\b(us|usa|u\.s\.|united states|us-remote|canada|uk|united kingdom|europe|eu|emea|germany|france|spain|netherlands|poland|ireland|brazil|latam|latin america|mexico|americas|north america|australia|anz|california|texas|new york|nyc|seattle|london|berlin|dublin|toronto|tokyo|japan|singapore|israel)\b/;
  if (restricted.test(l)) return false;
  // Plain generic "Remote" (no country restriction)
  return /^remote(?:\s*\(remote\))?$/i.test(raw.trim());
}

async function fetchJsonSafe(url: string, timeoutMs = 5500): Promise<any | null> {
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'careerstart.in JobCalendar/1.0',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function formatSalaryRange(min?: number | null, max?: number | null, currency?: string, period?: string): string {
  if (!min && !max) return '';
  const sym =
    currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const suffix = period?.toLowerCase().includes('month') ? '/mo' : '/yr';
  if (min && max && max >= min) {
    return `${sym}${Math.round(min).toLocaleString()}–${Math.round(max).toLocaleString()}${suffix}`;
  }
  const single = min || max;
  return single ? `${sym}${Math.round(single).toLocaleString()}+${suffix}` : '';
}

async function fetchJobicyListings(): Promise<any[]> {
  const data = await fetchJsonSafe('https://jobicy.com/api/v2/remote-jobs?count=40', 5000);
  if (!Array.isArray(data?.jobs)) return [];
  return data.jobs
    .filter((j: any) => j?.jobTitle && j?.url)
    .map((j: any) => {
      const title = String(j.jobTitle).trim();
      const geo = String(j.jobGeo || 'Remote');
      const level = String(j.jobLevel || '');
      const fallbackKind: OpportunityKind =
        /entry|junior|intern|graduate/i.test(level) ? 'New Grad' : 'Job';
      return {
        id: hashId('jby', String(j.id || j.url)),
        title,
        company: String(j.companyName || 'Remote Team').trim(),
        type: getCategory({
          title,
          category: Array.isArray(j.jobIndustry) ? j.jobIndustry.join(' ') : String(j.jobIndustry || ''),
        }),
        url: String(j.url),
        location: geo.toLowerCase().includes('remote') ? geo : `${geo} (Remote)`,
        workMode: 'Remote' as const,
        duration: inferOpportunityKind(title, fallbackKind) === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(title, fallbackKind),
        source: 'Jobicy',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: j.pubDate || undefined,
        explicitDeadline: j.expiryDate || undefined,
      };
    });
}

async function fetchHimalayasListings(): Promise<any[]> {
  const data = await fetchJsonSafe('https://himalayas.app/jobs/api?limit=40', 5000);
  if (!Array.isArray(data?.jobs)) return [];
  return data.jobs
    .filter((j: any) => j?.title && (j?.applicationLink || j?.guid))
    .map((j: any) => {
      const title = String(j.title).trim();
      const locs = Array.isArray(j.locationRestrictions) && j.locationRestrictions.length > 0
        ? j.locationRestrictions.slice(0, 2).join(', ')
        : 'Worldwide';
      const seniority = Array.isArray(j.seniority) ? j.seniority.join(' ') : '';
      const fallbackKind: OpportunityKind = /intern/i.test(seniority)
        ? 'Internship'
        : /entry|junior|grad/i.test(seniority)
        ? 'New Grad'
        : 'Job';
      const stipend = formatSalaryRange(j.minSalary, j.maxSalary, j.currency, j.salaryPeriod);
      const postedIso =
        typeof j.pubDate === 'number'
          ? new Date(j.pubDate * 1000).toISOString()
          : typeof j.pubDate === 'string'
          ? j.pubDate
          : undefined;
      const expiryIso =
        typeof j.expiryDate === 'number'
          ? new Date(j.expiryDate * 1000).toISOString()
          : typeof j.expiryDate === 'string'
          ? j.expiryDate
          : undefined;
      return {
        id: hashId('him', String(j.guid || j.applicationLink)),
        title,
        company: String(j.companyName || 'Remote Company').trim(),
        type: getCategory({
          title,
          category: Array.isArray(j.categories) ? j.categories.join(' ') : '',
        }),
        url: String(j.applicationLink || j.guid),
        location: locs.toLowerCase().includes('remote') ? locs : `${locs} (Remote)`,
        workMode: 'Remote' as const,
        stipend,
        duration: inferOpportunityKind(title, fallbackKind) === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(title, fallbackKind),
        source: 'Himalayas',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: postedIso,
        explicitDeadline: expiryIso,
      };
    });
}

async function fetchRemoteOkListings(): Promise<any[]> {
  const data = await fetchJsonSafe('https://remoteok.com/api', 5000);
  if (!Array.isArray(data)) return [];
  return data
    .slice(1, 45)
    .filter((j: any) => j?.position && (j?.apply_url || j?.url))
    .map((j: any) => {
      const title = String(j.position).trim();
      const loc = String(j.location || 'Worldwide').trim();
      const stipend = formatSalaryRange(j.salary_min, j.salary_max, 'USD', 'year');
      return {
        id: hashId('rok', String(j.id || j.slug || j.url)),
        title,
        company: String(j.company || 'Remote Team').trim(),
        type: getCategory({
          title,
          category: Array.isArray(j.tags) ? j.tags.join(' ') : '',
        }),
        url: String(j.apply_url || j.url),
        location: loc.toLowerCase().includes('remote') ? loc : `${loc} (Remote)`,
        workMode: 'Remote' as const,
        stipend,
        duration: inferOpportunityKind(title, 'Job') === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(title, 'Job'),
        source: 'RemoteOK',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: j.date || undefined,
      };
    });
}

const GREENHOUSE_BOARDS: { slug: string; company: string; indiaHub?: boolean }[] = [
  { slug: 'razorpaysoftwareprivatelimited', company: 'Razorpay', indiaHub: true },
  { slug: 'stripe', company: 'Stripe', indiaHub: true },
  { slug: 'databricks', company: 'Databricks', indiaHub: true },
  { slug: 'cloudflare', company: 'Cloudflare', indiaHub: true },
  { slug: 'mongodb', company: 'MongoDB', indiaHub: true },
  { slug: 'rubrik', company: 'Rubrik', indiaHub: true },
  { slug: 'twilio', company: 'Twilio', indiaHub: true },
  { slug: 'elastic', company: 'Elastic', indiaHub: true },
  { slug: 'canonical', company: 'Canonical', indiaHub: true },
  { slug: 'gitlab', company: 'GitLab', indiaHub: true },
  { slug: 'okta', company: 'Okta', indiaHub: true },
  { slug: 'datadog', company: 'Datadog', indiaHub: true },
  { slug: 'samsara', company: 'Samsara', indiaHub: true },
  { slug: 'coinbase', company: 'Coinbase', indiaHub: true },
  { slug: 'figma', company: 'Figma' },
  { slug: 'anthropic', company: 'Anthropic' },
  { slug: 'vercel', company: 'Vercel' },
  { slug: 'airbnb', company: 'Airbnb', indiaHub: true },
  { slug: 'pinterest', company: 'Pinterest' },
  { slug: 'reddit', company: 'Reddit' },
  { slug: 'robinhood', company: 'Robinhood' },
  { slug: 'scaleai', company: 'Scale AI' },
  { slug: 'brex', company: 'Brex' },
  { slug: 'intercom', company: 'Intercom' },
  { slug: 'dropbox', company: 'Dropbox' },
  { slug: 'duolingo', company: 'Duolingo' },
  { slug: 'hubspotjobs', company: 'HubSpot' },
  { slug: 'squarespace', company: 'Squarespace' },
  { slug: 'algolia', company: 'Algolia' },
  { slug: 'airtable', company: 'Airtable' },
];

const LEVER_BOARDS: { slug: string; company: string; indiaHub?: boolean }[] = [
  { slug: 'paytm', company: 'Paytm', indiaHub: true },
  { slug: 'meesho', company: 'Meesho', indiaHub: true },
  { slug: 'zeta', company: 'Zeta', indiaHub: true },
  { slug: 'cred', company: 'CRED', indiaHub: true },
  { slug: 'palantir', company: 'Palantir' },
  { slug: 'zoox', company: 'Zoox' },
  { slug: 'outreach', company: 'Outreach' },
];

const ASHBY_BOARDS: { slug: string; company: string; indiaHub?: boolean }[] = [
  { slug: 'openai', company: 'OpenAI' },
  { slug: 'cohere', company: 'Cohere' },
  { slug: 'langchain', company: 'LangChain' },
  { slug: 'supabase', company: 'Supabase', indiaHub: true },
  { slug: 'modal', company: 'Modal' },
  { slug: 'elevenlabs', company: 'ElevenLabs' },
  { slug: 'notion', company: 'Notion' },
  { slug: 'ramp', company: 'Ramp' },
  { slug: 'linear', company: 'Linear' },
  { slug: 'vanta', company: 'Vanta' },
  { slug: 'harvey', company: 'Harvey' },
  { slug: 'resend', company: 'Resend', indiaHub: true },
  { slug: 'posthog', company: 'PostHog', indiaHub: true },
  { slug: 'zapier', company: 'Zapier', indiaHub: true },
];

function cleanApplyUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    const dropKeys = [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'ref', 'referer', 'source', 'gh_src', 'lever-source', 'fbclid', 'gclid',
      'mc_cid', 'mc_eid',
    ];
    for (const k of dropKeys) u.searchParams.delete(k);
    return u.toString();
  } catch {
    return (raw || '').trim();
  }
}

function normalizeTextForDedupe(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|pvt|private|limited|technologies|tech|software|india)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getSourcePriority(source?: string): number {
  if (
    source === 'Greenhouse' ||
    source === 'Lever' ||
    source === 'Ashby' ||
    source === 'SmartRecruiters'
  ) {
    return 0;
  }
  if (
    source === 'Adzuna' ||
    source === 'Remotive' ||
    source === 'Jobicy' ||
    source === 'Himalayas' ||
    source === 'RemoteOK' ||
    source === 'Arbeitnow'
  ) {
    return 1;
  }
  if (source === 'SimplifyJobs' || source === 'SpeedyApply') return 2;
  return 3;
}

function inferExperienceLevel(title: string, kind: OpportunityKind): ExperienceLevel {
  const t = (title || '').toLowerCase();
  if (
    kind === 'Internship' ||
    kind === 'New Grad' ||
    /\b(intern|co-op|coop|trainee|apprentice|fresher|new grad|graduate|entry[\s-]?level|early career|0[\s-]*1\s*y|university)\b/.test(t)
  ) {
    return 'Fresher / 0–1 yr';
  }
  if (
    /\b(senior|sr\.?|staff|principal|lead|architect|manager|director|head of|vp|distinguished|iii|iv|l5|l6)\b/.test(t)
  ) {
    return '3+ yrs';
  }
  return '1–3 yrs';
}

function inferBatches(title: string, kind: OpportunityKind, sourceHint = ''): BatchYear[] {
  const text = `${title} ${sourceHint}`.toLowerCase();
  const found = new Set<BatchYear>();
  if (text.includes('2025')) found.add('2025');
  if (text.includes('2026')) found.add('2026');
  if (text.includes('2027')) found.add('2027');
  if (text.includes('2028')) found.add('2028');
  if (found.size > 0) return Array.from(found).sort();
  if (kind === 'Internship') return ['2026', '2027', '2028'];
  if (kind === 'New Grad') return ['2025', '2026'];
  return [];
}

async function mapWithConcurrency<T, R>(
  list: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const out: R[] = new Array(list.length);
  let cursor = 0;
  async function worker() {
    while (cursor < list.length) {
      const idx = cursor++;
      out[idx] = await fn(list[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, () => worker()));
  return out;
}

async function fetchGreenhouseBoards(isIndiaMode: boolean): Promise<any[]> {
  const targetBoards = isIndiaMode
    ? GREENHOUSE_BOARDS.filter((b) => b.indiaHub)
    : GREENHOUSE_BOARDS;
  const results = await mapWithConcurrency(targetBoards, 8, async (b) => {
    const data = await fetchJsonSafe(
      `https://boards-api.greenhouse.io/v1/boards/${b.slug}/jobs`,
      4200
    );
    if (!Array.isArray(data?.jobs)) return [];
    const jobs = data.jobs.filter((j: any) => {
      if (!j?.title || !j?.absolute_url) return false;
      const locName = String(j.location?.name || '');
      if (isIndiaMode) {
        return isIndiaLocation(locName) || isIndiaEligibleRemote(locName);
      }
      return !isIndiaLocation(locName) || /\b(worldwide|global|anywhere)\b/i.test(locName);
    });
    jobs.sort((a: any, bItem: any) => {
      const aBoost = /intern|new grad|graduate|early career|fresher|university/i.test(a.title) ? 0 : 1;
      const bBoost = /intern|new grad|graduate|early career|fresher|university/i.test(bItem.title) ? 0 : 1;
      if (aBoost !== bBoost) return aBoost - bBoost;
      return new Date(bItem.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
    });
    return jobs.slice(0, 18).map((j: any) => {
      const title = String(j.title).trim();
      const loc = String(j.location?.name || (isIndiaMode ? 'India' : 'Global'));
      const kind = inferOpportunityKind(title, 'Job');
      return {
        id: hashId(`gh-${b.slug}`, String(j.id || j.absolute_url)),
        title,
        company: b.company,
        type: getCategory({ title, category: '' }),
        url: cleanApplyUrl(String(j.absolute_url)),
        location: loc,
        duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
        opportunityType: kind,
        source: 'Greenhouse',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: j.first_published || j.updated_at || undefined,
        explicitDeadline: j.application_deadline || undefined,
      };
    });
  });
  return results.flat();
}

async function fetchLeverBoards(isIndiaMode: boolean): Promise<any[]> {
  const targetBoards = isIndiaMode
    ? LEVER_BOARDS.filter((b) => b.indiaHub)
    : LEVER_BOARDS;
  const results = await mapWithConcurrency(targetBoards, 6, async (b) => {
    const data = await fetchJsonSafe(
      `https://api.lever.co/v0/postings/${b.slug}?mode=json`,
      4500
    );
    if (!Array.isArray(data)) return [];
    const jobs = data.filter((j: any) => {
      if (!j?.text || !(j?.hostedUrl || j?.applyUrl)) return false;
      const locName = String(j.categories?.location || '');
      const work = String(j.workplaceType || '');
      if (isIndiaMode) {
        return (
          isIndiaLocation(locName) ||
          (work.toLowerCase().includes('remote') && isIndiaEligibleRemote(locName || 'Remote')) ||
          isIndiaEligibleRemote(locName)
        );
      }
      return !isIndiaLocation(locName) || /\b(worldwide|global|anywhere)\b/i.test(locName);
    });
    jobs.sort((a: any, bItem: any) => {
      const aBoost = /intern|new grad|graduate|fresher|trainee|sde[\s-]?1/i.test(a.text) ? 0 : 1;
      const bBoost = /intern|new grad|graduate|fresher|trainee|sde[\s-]?1/i.test(bItem.text) ? 0 : 1;
      if (aBoost !== bBoost) return aBoost - bBoost;
      return (bItem.createdAt || 0) - (a.createdAt || 0);
    });
    return jobs.slice(0, 18).map((j: any) => {
      const title = String(j.text).trim();
      const loc = String(j.categories?.location || (isIndiaMode ? 'India' : 'Global'));
      const dept = String(j.categories?.department || j.categories?.team || '');
      const work = String(j.workplaceType || '').toLowerCase();
      const kind = inferOpportunityKind(title, 'Job');
      return {
        id: hashId(`lv-${b.slug}`, String(j.id || j.hostedUrl)),
        title,
        company: b.company,
        type: getCategory({ title, category: dept }),
        url: cleanApplyUrl(String(j.hostedUrl || j.applyUrl)),
        location: loc,
        workMode: work.includes('remote')
          ? ('Remote' as const)
          : work.includes('hybrid')
          ? ('Hybrid' as const)
          : undefined,
        duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
        opportunityType: kind,
        source: 'Lever',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: typeof j.createdAt === 'number' ? new Date(j.createdAt).toISOString() : undefined,
      };
    });
  });
  return results.flat();
}

async function fetchAshbyBoards(isIndiaMode: boolean): Promise<any[]> {
  const targetBoards = isIndiaMode
    ? ASHBY_BOARDS.filter((b) => b.indiaHub)
    : ASHBY_BOARDS;
  const results = await mapWithConcurrency(targetBoards, 7, async (b) => {
    const data = await fetchJsonSafe(
      `https://api.ashbyhq.com/posting-api/job-board/${b.slug}`,
      4200
    );
    if (!Array.isArray(data?.jobs)) return [];
    const jobs = data.jobs.filter((j: any) => {
      if (j?.isListed === false || !j?.title || !(j?.jobUrl || j?.applyUrl)) return false;
      const locName = String(j.location || '');
      const sec = Array.isArray(j.secondaryLocations)
        ? j.secondaryLocations.map((s: any) => s?.location || '').join(', ')
        : '';
      const combinedLoc = `${locName} ${sec}`;
      if (isIndiaMode) {
        return (
          isIndiaLocation(combinedLoc) ||
          (Boolean(j.isRemote) && isIndiaEligibleRemote(combinedLoc || 'Remote')) ||
          isIndiaEligibleRemote(combinedLoc)
        );
      }
      return !isIndiaLocation(combinedLoc) || /\b(worldwide|global|anywhere)\b/i.test(combinedLoc);
    });
    jobs.sort((a: any, bItem: any) => {
      const aBoost = /intern|new grad|graduate|early career/i.test(a.title) ? 0 : 1;
      const bBoost = /intern|new grad|graduate|early career/i.test(bItem.title) ? 0 : 1;
      if (aBoost !== bBoost) return aBoost - bBoost;
      return new Date(bItem.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime();
    });
    return jobs.slice(0, 12).map((j: any) => {
      const title = String(j.title).trim();
      const loc = String(j.location || (j.isRemote ? 'Remote' : isIndiaMode ? 'India' : 'Global'));
      const kind = inferOpportunityKind(title, 'Job');
      const wp = String(j.workplaceType || '').toLowerCase();
      return {
        id: hashId(`ab-${b.slug}`, String(j.id || j.jobUrl)),
        title,
        company: b.company,
        type: getCategory({ title, category: String(j.department || j.team || '') }),
        url: cleanApplyUrl(String(j.jobUrl || j.applyUrl)),
        location: j.isRemote && !/remote/i.test(loc) ? `${loc} (Remote)` : loc,
        workMode: j.isRemote || wp.includes('remote')
          ? ('Remote' as const)
          : wp.includes('hybrid')
          ? ('Hybrid' as const)
          : undefined,
        duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
        opportunityType: kind,
        source: 'Ashby',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: j.publishedAt || undefined,
      };
    });
  });
  return results.flat();
}

// Fast 5-minute in-memory cache so switching tabs/months stays snappy
const feedCache = new Map<string, { ts: number; data: CalendarFeedResult }>();
const FEED_CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchAdzunaListings(isIndiaMode: boolean): Promise<any[]> {
  const appId = process.env.ADZUNA_APP_ID?.trim();
  const appKey = process.env.ADZUNA_APP_KEY?.trim();
  if (!appId || !appKey) return [];

  const country = isIndiaMode ? 'in' : 'us';
  const queries = isIndiaMode
    ? ['software engineer', 'internship', 'analyst']
    : ['software engineer', 'internship', 'data analyst'];

  const results = await Promise.all(
    queries.map((q) =>
      fetchJsonSafe(
        `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${encodeURIComponent(
          appId
        )}&app_key=${encodeURIComponent(appKey)}&results_per_page=15&what=${encodeURIComponent(
          q
        )}&content-type=application/json`,
        4500
      )
    )
  );

  const items: any[] = [];
  for (const data of results) {
    if (!Array.isArray(data?.results)) continue;
    for (const r of data.results) {
      if (!r?.title || !r?.redirect_url) continue;
      const salaryMin = typeof r.salary_min === 'number' ? Math.round(r.salary_min) : null;
      const salaryMax = typeof r.salary_max === 'number' ? Math.round(r.salary_max) : null;
      const currency = isIndiaMode ? '₹' : '$';
      const stipend =
        salaryMin && salaryMax
          ? `${currency}${salaryMin.toLocaleString()}–${salaryMax.toLocaleString()}/yr`
          : salaryMin
          ? `${currency}${salaryMin.toLocaleString()}+/yr`
          : '';
      items.push({
        id: hashId(isIndiaMode ? 'adz-in' : 'adz-gl', String(r.id || r.redirect_url)),
        title: String(r.title).trim(),
        company: String(r.company?.display_name || 'Hiring Company').trim(),
        type: getCategory({ title: r.title, category: r.category?.label || '' }),
        url: String(r.redirect_url),
        location: String(r.location?.display_name || (isIndiaMode ? 'India' : 'Global')),
        stipend,
        duration: inferOpportunityKind(String(r.title), 'Job') === 'Internship' ? '2–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(String(r.title), 'Job'),
        source: 'Adzuna',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: r.created || undefined,
      });
    }
  }
  return items;
}

async function fetchRemotiveListings(): Promise<any[]> {
  const data = await fetchJsonSafe('https://remotive.com/api/remote-jobs?limit=35', 4500);
  if (!Array.isArray(data?.jobs)) return [];
  return data.jobs
    .filter((j: any) => j?.title && j?.url)
    .map((j: any) => {
      const title = String(j.title).trim();
      const loc = String(j.candidate_required_location || 'Remote');
      return {
        id: hashId('rem', String(j.id || j.url)),
        title,
        company: String(j.company_name || 'Remote Team').trim(),
        type: getCategory({ title, category: String(j.category || '') }),
        url: String(j.url),
        location: loc.toLowerCase().includes('remote') ? loc : `${loc} (Remote)`,
        workMode: 'Remote' as const,
        stipend: j.salary ? String(j.salary).trim() : '',
        duration: inferOpportunityKind(title, 'Job') === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(title, 'Job'),
        source: 'Remotive',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: j.publication_date || undefined,
      };
    });
}

async function fetchArbeitnowListings(): Promise<any[]> {
  const data = await fetchJsonSafe('https://www.arbeitnow.com/api/job-board-api', 4500);
  if (!Array.isArray(data?.data)) return [];
  return data.data
    .slice(0, 35)
    .filter((j: any) => j?.title && j?.url)
    .map((j: any) => {
      const title = String(j.title).trim();
      const remote = Boolean(j.remote);
      const loc = String(j.location || (remote ? 'Remote (Global)' : 'Global'));
      const postedIso =
        typeof j.created_at === 'number'
          ? new Date(j.created_at * 1000).toISOString()
          : undefined;
      return {
        id: hashId('arb', String(j.slug || j.url)),
        title,
        company: String(j.company_name || 'Hiring Team').trim(),
        type: getCategory({ title, category: Array.isArray(j.tags) ? j.tags.join(' ') : '' }),
        url: String(j.url),
        location: remote && !loc.toLowerCase().includes('remote') ? `${loc} (Remote)` : loc,
        workMode: remote ? ('Remote' as const) : undefined,
        duration: inferOpportunityKind(title, 'Job') === 'Internship' ? '3–6 Months' : 'Full-Time',
        opportunityType: inferOpportunityKind(title, 'Job'),
        source: 'Arbeitnow',
        sourceBadge: 'Live' as SourceBadge,
        postedAt: postedIso,
      };
    });
}

// Fast in-memory snapshot reader (reads pre-synced CDN JSON from public/data/ in <5ms)
const snapshotMemCache = new Map<string, { mtimeMs: number; data: Internship[]; meta: any }>();

async function readSnapshotFeed(
  targetYear: number,
  targetMonth: number,
  isIndiaMode: boolean
): Promise<CalendarFeedResult | null> {
  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const dataDir = path.join(process.cwd(), 'public', 'data');
    const dataFile = path.join(dataDir, isIndiaMode ? 'jobs-india.json' : 'jobs-global.json');
    const metaFile = path.join(dataDir, 'jobs-meta.json');

    const stat = await fs.stat(dataFile);
    const cacheKey = isIndiaMode ? 'in' : 'gl';
    let entry = snapshotMemCache.get(cacheKey);
    if (!entry || entry.mtimeMs !== stat.mtimeMs) {
      const [rawData, rawMeta] = await Promise.all([
        fs.readFile(dataFile, 'utf8'),
        fs.readFile(metaFile, 'utf8').catch(() => '{}'),
      ]);
      const parsedData = JSON.parse(rawData);
      if (!Array.isArray(parsedData) || parsedData.length === 0) return null;
      entry = {
        mtimeMs: stat.mtimeMs,
        data: parsedData,
        meta: JSON.parse(rawMeta || '{}'),
      };
      snapshotMemCache.set(cacheKey, entry);
    }

    const now = new Date();
    const isPastMonth =
      targetYear < now.getFullYear() ||
      (targetYear === now.getFullYear() && targetMonth < now.getMonth() + 1);
    if (isPastMonth) {
      return {
        items: [],
        syncedAt: entry.meta?.syncedAt || new Date().toISOString(),
        liveCount: 0,
        jobCount: 0,
        internshipCount: 0,
        newGradCount: 0,
        sources: Object.keys(isIndiaMode ? entry.meta?.sourcesIndia || {} : entry.meta?.sourcesGlobal || {}),
        companyCount: entry.meta?.companyCount || 0,
        totalCount: 0,
      };
    }

    const isCurrentMonth = targetYear === now.getFullYear() && targetMonth === now.getMonth() + 1;
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    const remainingDays = isCurrentMonth ? Math.max(1, daysInMonth - now.getDate() + 1) : daysInMonth;

    // For future months, remap estimated dates cleanly across that month
    const items: Internship[] = isCurrentMonth
      ? entry.data
      : entry.data.map((row) => {
          if (!row.isDeadlineEstimated) return row;
          let h = 0;
          for (let i = 0; i < row.id.length; i++) h = (h * 31 + row.id.charCodeAt(i)) | 0;
          const dayNum = (Math.abs(h) % remainingDays) + 1;
          return {
            ...row,
            deadline: new Date(targetYear, targetMonth - 1, dayNum).toISOString(),
          };
        });

    const sourceCounts = isIndiaMode ? entry.meta?.sourcesIndia || {} : entry.meta?.sourcesGlobal || {};
    return {
      items,
      syncedAt: entry.meta?.syncedAt || new Date().toISOString(),
      liveCount: items.filter((i) => i.sourceBadge === 'Live').length,
      jobCount: items.filter((i) => i.opportunityType === 'Job').length,
      internshipCount: items.filter((i) => i.opportunityType === 'Internship').length,
      newGradCount: items.filter((i) => i.opportunityType === 'New Grad').length,
      sources: Object.keys(sourceCounts).length > 0 ? Object.keys(sourceCounts) : Array.from(new Set(items.map((i) => i.source || 'Official Portal'))),
      companyCount: entry.meta?.companyCount || 75,
      totalCount: items.length,
    };
  } catch {
    return null;
  }
}

export async function getCalendarFeed(
  monthParam?: string | null,
  isIndiaMode: boolean = true,
  forceRefresh: boolean = false
): Promise<CalendarFeedResult> {
  const now = new Date();
  let targetYear = now.getFullYear();
  let targetMonth = now.getMonth() + 1;

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split('-');
    targetYear = parseInt(y, 10);
    targetMonth = parseInt(m, 10);
  }

  // Serve pre-synced massive snapshot in <5ms whenever available (unless explicit ?refresh=1)
  if (!forceRefresh) {
    const snap = await readSnapshotFeed(targetYear, targetMonth, isIndiaMode);
    if (snap) return snap;
  }

  const cacheKey = `${targetYear}-${String(targetMonth).padStart(2, '0')}:${isIndiaMode ? 'in' : 'gl'}`;
  if (!forceRefresh) {
    const cached = feedCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const dedupeMap = new Map<string, any>();
  const usedSources = new Set<string>();

  const addListing = (raw: any) => {
    if (!raw?.url || !raw?.title) return;
    const cleanedUrl = cleanApplyUrl(String(raw.url));
    const companyNorm = normalizeTextForDedupe(String(raw.company_name || raw.company || ''));
    const titleNorm = normalizeTextForDedupe(String(raw.title || ''));
    const dedupeKey = companyNorm && titleNorm ? `${companyNorm}::${titleNorm}` : cleanedUrl;
    const candidate = {
      ...raw,
      url: cleanedUrl,
      id: raw.id || hashId('op', `${companyNorm}-${titleNorm}-${cleanedUrl}`),
    };
    const existing = dedupeMap.get(dedupeKey);
    if (!existing) {
      dedupeMap.set(dedupeKey, candidate);
      if (candidate.source) usedSources.add(candidate.source);
      return;
    }
    // Keep the higher-authority source (direct ATS > live API > GitHub > portal)
    if (getSourcePriority(candidate.source) < getSourcePriority(existing.source)) {
      dedupeMap.set(dedupeKey, candidate);
      if (candidate.source) usedSources.add(candidate.source);
    }
  };

  try {
    const [
      greenhouseItems,
      leverItems,
      ashbyItems,
      adzunaItems,
      remotiveItems,
      arbeitnowItems,
      jobicyItems,
      himalayasItems,
      remoteOkItems,
      sweInterns,
      aiInterns,
      sweNewGrad,
      aiNewGrad,
      simplify2027,
      simplify2026,
      simplifyNewGrad,
    ] = await Promise.all([
      fetchGreenhouseBoards(isIndiaMode),
      fetchLeverBoards(isIndiaMode),
      fetchAshbyBoards(isIndiaMode),
      fetchAdzunaListings(isIndiaMode),
      fetchRemotiveListings(),
      fetchArbeitnowListings(),
      fetchJobicyListings(),
      fetchHimalayasListings(),
      fetchRemoteOkListings(),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/INTERN_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/INTERN_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json', 6000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/.github/scripts/listings.json', 6000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json', 6000),
    ]);

    const matchesRegionRemote = (loc: string) => isIndiaEligibleRemote(loc);

    // 1. Direct official employer ATS boards (Greenhouse + Lever + Ashby)
    for (const item of [...greenhouseItems, ...leverItems, ...ashbyItems]) addListing(item);

    // 2. Live Adzuna jobs/internships (when configured)
    for (const item of adzunaItems) addListing(item);

    // 3. Live remote feeds (Remotive, Jobicy, Himalayas, RemoteOK, Arbeitnow)
    for (const item of [...remotiveItems, ...jobicyItems, ...himalayasItems, ...remoteOkItems]) {
      if (!isIndiaMode || matchesRegionRemote(item.location)) {
        addListing(item);
      }
    }
    for (const item of arbeitnowItems) {
      if (isIndiaMode) {
        if (isIndiaLocation(item.location) || isIndiaEligibleRemote(item.location)) {
          addListing(item);
        }
      } else if (!isIndiaLocation(item.location)) {
        addListing(item);
      }
    }

    // 4. SpeedyApply Internships & New Grad (SWE + AI)
    for (const item of [...sweInterns, ...aiInterns]) {
      addListing({
        id: hashId('sa-int', `${item.company}-${item.position}-${item.applyUrl}`),
        title: item.position,
        company: item.company,
        type: getCategory({ title: item.position, category: '' }),
        url: item.applyUrl,
        location: item.location,
        opportunityType: 'Internship' as OpportunityKind,
        duration: '2–6 Months',
        source: 'SpeedyApply',
        sourceBadge: 'Rolling' as SourceBadge,
        batchHint: '2026 2027 2028',
      });
    }
    for (const item of [...sweNewGrad, ...aiNewGrad]) {
      addListing({
        id: hashId('sa-ng', `${item.company}-${item.position}-${item.applyUrl}`),
        title: item.position,
        company: item.company,
        type: getCategory({ title: item.position, category: '' }),
        url: item.applyUrl,
        location: item.location,
        opportunityType: 'New Grad' as OpportunityKind,
        duration: 'Full-Time',
        source: 'SpeedyApply',
        sourceBadge: 'Rolling' as SourceBadge,
        batchHint: '2025 2026',
      });
    }

    // 5. SimplifyJobs (Summer 2027 + Summer 2026 Internships + New Grad Positions)
    const addSimplify = (rawArr: any, kind: OpportunityKind, tag: string, batchHint: string) => {
      if (!Array.isArray(rawArr)) return;
      const active = rawArr.filter((i: any) => i?.active === true && i?.url);
      let added = 0;
      for (const item of active) {
        if (added >= 85) break;
        const locs = Array.isArray(item.locations) ? item.locations.join(', ') : '';
        const matchesIndia = isIndiaLocation(locs);
        if ((isIndiaMode && matchesIndia) || (!isIndiaMode && !matchesIndia)) {
          addListing({
            id: hashId(`simp-${tag}`, `${item.company_name || item.company}-${item.title}-${item.url}`),
            title: item.title,
            company: item.company_name || item.company,
            type: getCategory(item),
            url: item.url,
            location: locs || (isIndiaMode ? 'India' : 'Global'),
            opportunityType: kind,
            duration: kind === 'Internship' ? '3–6 Months' : 'Full-Time',
            source: 'SimplifyJobs',
            sourceBadge: 'Rolling' as SourceBadge,
            batchHint,
          });
          added++;
        }
      }
    };
    addSimplify(simplify2027, 'Internship', '27', '2027 2028');
    addSimplify(simplify2026, 'Internship', '26', '2026 2027');
    addSimplify(simplifyNewGrad, 'New Grad', 'ng', '2025 2026');
  } catch (error) {
    console.warn('Real-time job calendar feed warning:', error);
  }

  // Group live listings by category and pad sparse categories with Official Portals
  const categories: ('Tech' | 'Finance' | 'Design' | 'Marketing')[] = [
    'Tech',
    'Finance',
    'Design',
    'Marketing',
  ];
  const groups: Record<'Tech' | 'Finance' | 'Design' | 'Marketing', any[]> = {
    Tech: [],
    Finance: [],
    Design: [],
    Marketing: [],
  };

  for (const item of Array.from(dedupeMap.values())) {
    const cat = (item.type || 'Tech') as 'Tech' | 'Finance' | 'Design' | 'Marketing';
    if (groups[cat]) groups[cat].push(item);
  }

  const combined: any[] = [];
  for (const category of categories) {
    const liveItems = groups[category];
    const mockSource = isIndiaMode ? mockIndiaInternships : mockInternships;
    const categoryPortals = mockSource
      .filter((m) => m.type === category)
      .map((m) => ({
        ...m,
        opportunityType: inferOpportunityKind(m.title, 'Internship'),
        source: 'Official Portal',
        sourceBadge: 'Portal' as SourceBadge,
      }));

    // Fair round-robin interleave across sources so Greenhouse never crowds out Lever/Ashby/Remote/Simplify/SpeedyApply
    const bySource = new Map<string, any[]>();
    for (const it of liveItems) {
      const s = it.source || 'Other';
      if (!bySource.has(s)) bySource.set(s, []);
      bySource.get(s)!.push(it);
    }
    const sourceQueues = Array.from(bySource.entries())
      .sort((a, b) => getSourcePriority(a[0]) - getSourcePriority(b[0]))
      .map(([, arr]) => arr);

    const interleaved: any[] = [];
    let round = 0;
    while (interleaved.length < 200) {
      let addedInRound = 0;
      for (const q of sourceQueues) {
        if (round < q.length && interleaved.length < 200) {
          interleaved.push(q[round]);
          addedInRound++;
        }
      }
      if (addedInRound === 0) break;
      round++;
    }

    const targetMin = 18;
    if (interleaved.length < targetMin) {
      interleaved.push(...categoryPortals.slice(0, targetMin - interleaved.length));
    }
    if (interleaved.length === 0) {
      interleaved.push(...categoryPortals.slice(0, 15));
    }
    combined.push(...interleaved);
  }

  const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isPastMonth =
    targetYear < now.getFullYear() ||
    (targetYear === now.getFullYear() && targetMonth < now.getMonth() + 1);
  const isCurrentMonth =
    targetYear === now.getFullYear() && targetMonth === now.getMonth() + 1;

  // Past months have no active upcoming deadlines left
  if (isPastMonth) {
    const emptyResult: CalendarFeedResult = {
      items: [],
      syncedAt: new Date().toISOString(),
      liveCount: 0,
      jobCount: 0,
      internshipCount: 0,
      newGradCount: 0,
      sources: Array.from(usedSources),
    };
    feedCache.set(cacheKey, { ts: Date.now(), data: emptyResult });
    return emptyResult;
  }

  const remainingDaysCount = isCurrentMonth ? Math.max(1, daysInMonth - now.getDate() + 1) : daysInMonth;

  const items: Internship[] = combined
    .map((item: any): Internship | null => {
      const id = item.id || hashId('op', `${item.company}-${item.title}`);
      const title = item.title || 'Open Position';
      const company = item.company_name || item.company || 'Hiring Company';
      const type = (item.type || getCategory(item)) as Internship['type'];
      const applyUrl = item.url || item.applyUrl;
      const det = getDeterministicValues(id, isIndiaMode);

      const stipend = item.stipend && String(item.stipend).trim() ? String(item.stipend).trim() : det.stipend;
      const duration = item.duration || det.duration;

      let isDeadlineEstimated = true;
      let deadlineDate: Date;

      if (item.explicitDeadline) {
        const exp = new Date(item.explicitDeadline);
        if (!isNaN(exp.getTime())) {
          // Drop listings whose explicit employer deadline has already passed
          const expStartOfDay = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate());
          if (expStartOfDay < startOfToday) {
            return null;
          }
          if (exp.getFullYear() === targetYear && exp.getMonth() + 1 === targetMonth) {
            deadlineDate = exp;
            isDeadlineEstimated = false;
          } else {
            // Place active future-deadline roles into upcoming remaining days of target month
            const offset = Math.abs(det.day) % remainingDaysCount;
            const dayNum = isCurrentMonth ? now.getDate() + offset : Math.min(Math.max(1, det.day), daysInMonth);
            deadlineDate = new Date(targetYear, targetMonth - 1, dayNum);
          }
        } else {
          const offset = Math.abs(det.day) % remainingDaysCount;
          const dayNum = isCurrentMonth ? now.getDate() + offset : Math.min(Math.max(1, det.day), daysInMonth);
          deadlineDate = new Date(targetYear, targetMonth - 1, dayNum);
        }
      } else {
        // Schedule active rolling/live/portal roles strictly on today or upcoming days (never past days)
        const offset = Math.abs(det.day) % remainingDaysCount;
        const dayNum = isCurrentMonth ? now.getDate() + offset : Math.min(Math.max(1, det.day), daysInMonth);
        deadlineDate = new Date(targetYear, targetMonth - 1, dayNum);
      }

      const rawLocClean =
        item.location && typeof item.location === 'string' && item.location.trim().length > 0
          ? item.location.trim()
          : det.location;
      const rawLoc = /^(in[\s-]?office|hybrid|onsite|on-site)$/i.test(rawLocClean)
        ? det.location
        : rawLocClean;

      const locLower = rawLoc.toLowerCase();
      const titleLower = title.toLowerCase();
      let workMode = item.workMode;
      if (!workMode) {
        if (locLower.includes('remote') || titleLower.includes('remote') || locLower.includes('anywhere')) {
          workMode = 'Remote';
        } else if (locLower.includes('hybrid') || titleLower.includes('hybrid')) {
          workMode = 'Hybrid';
        } else if (item.opportunityType === 'Job' || item.opportunityType === 'New Grad') {
          workMode = 'Full-Time';
        } else {
          workMode = det.workMode;
        }
      }

      const location =
        workMode === 'Remote' && !locLower.includes('remote')
          ? isIndiaMode
            ? 'Remote (India)'
            : 'Remote (Global)'
          : rawLoc;

      const sourceBadge: SourceBadge = item.sourceBadge || 'Portal';
      const opportunityType: OpportunityKind = item.opportunityType || inferOpportunityKind(title, 'Internship');
      const experienceLevel: ExperienceLevel = inferExperienceLevel(title, opportunityType);
      const batches: BatchYear[] = inferBatches(title, opportunityType, String(item.batchHint || ''));

      return {
        id,
        title,
        company,
        deadline: deadlineDate.toISOString(),
        type,
        stipend,
        duration,
        applyUrl: cleanApplyUrl(applyUrl),
        location,
        workMode,
        opportunityType,
        source: item.source || 'Official Portal',
        sourceBadge,
        postedAt: item.postedAt,
        isDeadlineEstimated,
        batches,
        experienceLevel,
      };
    })
    .filter((entry): entry is Internship => entry !== null);

  items.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const liveCount = items.filter((i) => i.sourceBadge === 'Live').length;
  const jobCount = items.filter((i) => i.opportunityType === 'Job').length;
  const internshipCount = items.filter((i) => i.opportunityType === 'Internship').length;
  const newGradCount = items.filter((i) => i.opportunityType === 'New Grad').length;

  const result: CalendarFeedResult = {
    items,
    syncedAt: new Date().toISOString(),
    liveCount,
    jobCount,
    internshipCount,
    newGradCount,
    sources: Array.from(usedSources),
  };

  feedCache.set(cacheKey, { ts: Date.now(), data: result });
  return result;
}

export async function getInternshipsForMonth(
  monthParam?: string | null,
  isIndiaMode: boolean = false
): Promise<Internship[]> {
  const feed = await getCalendarFeed(monthParam, isIndiaMode);
  return feed.items;
}
