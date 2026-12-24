import { mockIndiaInternships } from './indiaInternships';

export type OpportunityKind = 'Internship' | 'Job' | 'New Grad';
export type SourceBadge = 'Live' | 'Rolling' | 'Portal';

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
}

export interface CalendarFeedResult {
  items: Internship[];
  syncedAt: string;
  liveCount: number;
  jobCount: number;
  internshipCount: number;
  newGradCount: number;
  sources: string[];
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
  const l = (loc || '').toLowerCase();
  if (l.includes('indianapolis') || l.includes('indiana')) return false;
  const indiaKeywords = [
    'india', 'bengaluru', 'bangalore', 'mumbai', 'pune', 'hyderabad',
    'noida', 'gurugram', 'gurgaon', 'chennai', 'delhi', 'kolkata',
    'coimbatore', 'kochi', 'ahmedabad', 'jaipur', 'indore', 'patna',
  ];
  if (indiaKeywords.some((kw) => l.includes(kw))) return true;
  return /\b(in)\b/i.test(l) && !/\b(indianapolis|indiana|in, usa|usa|united states)\b/i.test(l);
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

const GREENHOUSE_BOARDS: { slug: string; company: string }[] = [
  { slug: 'stripe', company: 'Stripe' },
  { slug: 'databricks', company: 'Databricks' },
  { slug: 'razorpaysoftwareprivatelimited', company: 'Razorpay' },
  { slug: 'cloudflare', company: 'Cloudflare' },
  { slug: 'figma', company: 'Figma' },
  { slug: 'coinbase', company: 'Coinbase' },
];

async function fetchGreenhouseBoards(isIndiaMode: boolean): Promise<any[]> {
  const results = await Promise.all(
    GREENHOUSE_BOARDS.map(async (b) => {
      const data = await fetchJsonSafe(
        `https://boards-api.greenhouse.io/v1/boards/${b.slug}/jobs`,
        4500
      );
      if (!Array.isArray(data?.jobs)) return [];
      const jobs = data.jobs.filter((j: any) => {
        if (!j?.title || !j?.absolute_url) return false;
        const locName = String(j.location?.name || '');
        if (isIndiaMode) {
          return isIndiaLocation(locName) || /remote/i.test(locName);
        }
        return true;
      });
      // Prioritize Intern / New Grad / Fresh roles, then recent updates
      jobs.sort((a: any, bItem: any) => {
        const aBoost = /intern|new grad|graduate|early career/i.test(a.title) ? 0 : 1;
        const bBoost = /intern|new grad|graduate|early career/i.test(bItem.title) ? 0 : 1;
        if (aBoost !== bBoost) return aBoost - bBoost;
        return new Date(bItem.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
      });
      return jobs.slice(0, 12).map((j: any) => {
        const title = String(j.title).trim();
        const loc = String(j.location?.name || (isIndiaMode ? 'India' : 'Global'));
        const kind = inferOpportunityKind(title, 'Job');
        return {
          id: hashId(`gh-${b.slug}`, String(j.id || j.absolute_url)),
          title,
          company: b.company,
          type: getCategory({ title, category: '' }),
          url: String(j.absolute_url),
          location: loc,
          duration: kind === 'Internship' ? '2–6 Months' : 'Full-Time',
          opportunityType: kind,
          source: 'Greenhouse',
          sourceBadge: 'Live' as SourceBadge,
          postedAt: j.first_published || j.updated_at || undefined,
          explicitDeadline: j.application_deadline || undefined,
        };
      });
    })
  );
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

export async function getCalendarFeed(
  monthParam?: string | null,
  isIndiaMode: boolean = false,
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

  const cacheKey = `${targetYear}-${String(targetMonth).padStart(2, '0')}:${isIndiaMode ? 'in' : 'gl'}`;
  if (!forceRefresh) {
    const cached = feedCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const uniqueListingsMap = new Map<string, any>();
  const usedSources = new Set<string>();

  const addListing = (raw: any) => {
    if (!raw?.url || !raw?.title) return;
    const key = raw.id || hashId('op', `${raw.company}-${raw.title}-${raw.url}`);
    if (!uniqueListingsMap.has(key)) {
      uniqueListingsMap.set(key, { ...raw, id: key });
      if (raw.source) usedSources.add(raw.source);
    }
  };

  try {
    const [
      adzunaItems,
      remotiveItems,
      arbeitnowItems,
      jobicyItems,
      himalayasItems,
      remoteOkItems,
      greenhouseItems,
      sweInterns,
      aiInterns,
      sweNewGrad,
      aiNewGrad,
      simplify2027,
      simplify2026,
      simplifyNewGrad,
    ] = await Promise.all([
      fetchAdzunaListings(isIndiaMode),
      fetchRemotiveListings(),
      fetchArbeitnowListings(),
      fetchJobicyListings(),
      fetchHimalayasListings(),
      fetchRemoteOkListings(),
      fetchGreenhouseBoards(isIndiaMode),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/INTERN_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/INTERN_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchAndParseMD('https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/NEW_GRAD_INTL.md'),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json', 6000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/.github/scripts/listings.json', 6000),
      fetchJsonSafe('https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json', 6000),
    ]);

    const matchesRegionRemote = (loc: string) => {
      const l = (loc || '').toLowerCase();
      return (
        isIndiaLocation(l) ||
        l.includes('worldwide') ||
        l.includes('anywhere') ||
        l.includes('apac') ||
        l.includes('asia') ||
        l === 'remote'
      );
    };

    // 1. Live direct employer ATS boards (Greenhouse: Stripe, Databricks, Razorpay, Cloudflare, Figma, Coinbase)
    for (const item of greenhouseItems) addListing(item);

    // 2. Live Adzuna jobs/internships (when configured)
    for (const item of adzunaItems) addListing(item);

    // 3. Live remote feeds (Remotive, Jobicy, Himalayas, RemoteOK, Arbeitnow)
    for (const item of [...remotiveItems, ...jobicyItems, ...himalayasItems, ...remoteOkItems]) {
      if (!isIndiaMode || matchesRegionRemote(item.location)) {
        addListing(item);
      }
    }
    for (const item of arbeitnowItems) {
      if (!isIndiaMode || isIndiaLocation(item.location) || item.workMode === 'Remote') {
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
      });
    }

    // 5. SimplifyJobs (Summer 2027 + Summer 2026 Internships + New Grad Positions)
    const addSimplify = (rawArr: any, kind: OpportunityKind, tag: string) => {
      if (!Array.isArray(rawArr)) return;
      const active = rawArr.filter((i: any) => i?.active === true && i?.url);
      let added = 0;
      // Scan from newest entries first if dated
      for (const item of active) {
        if (added >= 60) break;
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
          });
          added++;
        }
      }
    };
    addSimplify(simplify2027, 'Internship', '27');
    addSimplify(simplify2026, 'Internship', '26');
    addSimplify(simplifyNewGrad, 'New Grad', 'ng');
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

  for (const item of Array.from(uniqueListingsMap.values())) {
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

    // Keep rich mix across Job, Internship, and New Grad up to 75 per category
    const capped = liveItems.slice(0, 75);
    const targetMin = 18;
    if (capped.length < targetMin) {
      capped.push(...categoryPortals.slice(0, targetMin - capped.length));
    }
    if (capped.length === 0) {
      capped.push(...categoryPortals.slice(0, 15));
    }
    combined.push(...capped);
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

      const rawLoc =
        item.location && typeof item.location === 'string' && item.location.trim().length > 0
          ? item.location.trim()
          : det.location;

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

      return {
        id,
        title,
        company,
        deadline: deadlineDate.toISOString(),
        type,
        stipend,
        duration,
        applyUrl,
        location,
        workMode,
        opportunityType,
        source: item.source || 'Official Portal',
        sourceBadge,
        postedAt: item.postedAt,
        isDeadlineEstimated,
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
