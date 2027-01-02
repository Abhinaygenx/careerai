import fs from 'node:fs';
import path from 'node:path';
import { MetadataRoute } from 'next';
import { blogPosts } from './blog/blogData';
import { getSiteUrl } from '@/lib/siteConfig';

function getCalendarLastModified(): Date | undefined {
  try {
    const metaPath = path.join(process.cwd(), 'public', 'data', 'jobs-meta.json');
    const raw = fs.readFileSync(metaPath, 'utf8');
    const meta = JSON.parse(raw);
    if (meta?.syncedAt) {
      const parsed = new Date(meta.syncedAt);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  } catch {
    // Omit lastModified if snapshot metadata is unavailable
  }
  return undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const calendarLastMod = getCalendarLastModified();

  // Static page dates reflect the latest git commit touching each page file.
  // Unworking/mock tool routes (/resume-builder, /cover-letter, /auto-apply) are omitted.
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date('2026-09-01T14:37:47+05:30'),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/ats-checker`,
      lastModified: new Date('2026-12-28T20:33:58+05:30'),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/resume-score-checker`,
      lastModified: new Date('2026-12-24T23:54:25+05:30'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/free-ats-score`,
      lastModified: new Date('2026-12-24T23:54:25+05:30'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/job-search`,
      lastModified: new Date('2026-12-20T22:55:39+05:30'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/mock-interview`,
      lastModified: new Date('2026-12-20T22:55:39+05:30'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/internships`,
      lastModified: new Date('2026-12-24T21:39:08+05:30'),
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/internships/calendar`,
      ...(calendarLastMod ? { lastModified: calendarLastMod } : {}),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date('2026-12-21T21:46:54+05:30'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/resources`,
      lastModified: new Date('2026-12-24T21:39:08+05:30'),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date('2026-12-24T21:39:08+05:30'),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date('2026-12-28T20:58:54+05:30'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date('2026-09-01T15:10:40+05:30'),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];

  const blogRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.publishedAt),
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  return [...staticRoutes, ...blogRoutes];
}
