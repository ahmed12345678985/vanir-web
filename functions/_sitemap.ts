/**
 * Dynamic XML Sitemap & Sitemap Index Generator for Vanir Group (vanirgroup.com)
 * Merges core canonical routes (including /app/), curated priority SEO articles,
 * and all live published Firestore `blog_posts` (including AutoSEO webhook posts).
 */
import { PRIORITY_SEO_BLOG_POSTS } from "../shared/seo/priorityBlogPosts";

const SITE_URL = "https://vanirgroup.com";
const FIREBASE_PROJECT_ID = "gen-lang-client-0364375301";
const CORE_LASTMOD = "2026-12-05";

interface StaticRouteEntry {
  path: string;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  priority: string;
  lastmod?: string;
}

const CORE_ROUTES: StaticRouteEntry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/app/", changefreq: "weekly", priority: "0.95" },
  { path: "/destinations/egypt", changefreq: "weekly", priority: "0.95" },
  { path: "/private-jet", changefreq: "weekly", priority: "0.95" },
  { path: "/packages", changefreq: "weekly", priority: "0.9" },
  { path: "/destinations", changefreq: "weekly", priority: "0.9" },
  { path: "/tours", changefreq: "weekly", priority: "0.9" },
  { path: "/blog", changefreq: "daily", priority: "0.9" },
  { path: "/about", changefreq: "monthly", priority: "0.9" },
  { path: "/destinations/dubai", changefreq: "weekly", priority: "0.85" },
  { path: "/destinations/maldives", changefreq: "weekly", priority: "0.85" },
  { path: "/destinations/switzerland", changefreq: "weekly", priority: "0.85" },
  { path: "/destinations/greece", changefreq: "weekly", priority: "0.85" },
  { path: "/destinations/italy", changefreq: "weekly", priority: "0.85" },
  { path: "/hotels", changefreq: "weekly", priority: "0.85" },
  { path: "/villas", changefreq: "weekly", priority: "0.85" },
  { path: "/booking", changefreq: "weekly", priority: "0.85" },
  { path: "/reviews", changefreq: "weekly", priority: "0.85" },
  { path: "/offers", changefreq: "weekly", priority: "0.85" },
  { path: "/contact", changefreq: "monthly", priority: "0.85" },
  { path: "/day-trips", changefreq: "weekly", priority: "0.8" },
  { path: "/fast-track", changefreq: "monthly", priority: "0.8" },
  { path: "/visa", changefreq: "monthly", priority: "0.8" },
  { path: "/mice", changefreq: "monthly", priority: "0.8" },
  { path: "/flights-booking", changefreq: "weekly", priority: "0.8" },
  { path: "/hotels-booking", changefreq: "weekly", priority: "0.8" },
  { path: "/groups", changefreq: "monthly", priority: "0.8" },
  { path: "/news", changefreq: "daily", priority: "0.8" },
  { path: "/gallery", changefreq: "weekly", priority: "0.8" },
  { path: "/author/ahmed-roshdi", changefreq: "monthly", priority: "0.8" },
  { path: "/team", changefreq: "monthly", priority: "0.8" },
  { path: "/esim", changefreq: "monthly", priority: "0.75" },
  { path: "/insurance", changefreq: "monthly", priority: "0.75" },
  { path: "/affiliated", changefreq: "monthly", priority: "0.75" },
  { path: "/case-studies", changefreq: "monthly", priority: "0.75" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.5" },
  { path: "/terms-of-service", changefreq: "yearly", priority: "0.5" },
];

interface SitemapBlogEntry {
  slug: string;
  lastmod: string;
  lang: "en" | "ar" | "de";
  priority: string;
}

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isCleanEditorialTitle(title: string): boolean {
  const t = title.trim();
  if (t.length < 6) return false;
  if (/^(الكلمات المفتاحية|keywords|seo\s*:|test\s*:|draft\s*:)/i.test(t)) return false;
  if (!t.includes(" ") && /^[a-z0-9-]+$/i.test(t) && t.includes("-")) return false;
  return true;
}

function detectLang(title: string): "en" | "ar" | "de" {
  const arabicChars = (title.match(/[\u0600-\u06FF]/g) || []).length;
  if (arabicChars >= 8) return "ar";
  if (/[äöüßÄÖÜ]/.test(title) && /\b(und|für|oder|mit|der|die|das|wie|ihre|ein|eine)\b/i.test(title)) {
    return "de";
  }
  return "en";
}

function extractFsValue(field: any): any {
  if (!field || typeof field !== "object") return undefined;
  if ("stringValue" in field) return field.stringValue;
  if ("integerValue" in field) return Number(field.integerValue);
  if ("doubleValue" in field) return Number(field.doubleValue);
  if ("booleanValue" in field) return Boolean(field.booleanValue);
  if ("timestampValue" in field) return field.timestampValue;
  return undefined;
}

function toIsoDate(val: any, fallback = CORE_LASTMOD): string {
  if (typeof val === "number" && Number.isFinite(val)) {
    const ms = val > 1e12 ? val : val * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (typeof val === "string" && val.trim()) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 1e9) {
      const d = new Date(num > 1e12 ? num : num * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  }
  return fallback;
}

async function fetchFirestoreBlogEntries(): Promise<SitemapBlogEntry[]> {
  const entries: SitemapBlogEntry[] = [];
  const base =
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/blog_posts` +
    `?pageSize=200&mask.fieldPaths=slug&mask.fieldPaths=status&mask.fieldPaths=title` +
    `&mask.fieldPaths=updatedAt&mask.fieldPaths=publishedAt&mask.fieldPaths=createdAt`;

  let pageToken: string | undefined;
  try {
    for (let page = 0; page < 10; page++) {
      const url = pageToken ? `${base}&pageToken=${encodeURIComponent(pageToken)}` : base;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      let res: Response;
      try {
        res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) break;
      const data: any = await res.json();
      const docs: any[] = Array.isArray(data?.documents) ? data.documents : [];
      for (const doc of docs) {
        const f = doc?.fields || {};
        const status = String(extractFsValue(f.status) || "published").toLowerCase();
        if (status !== "published") continue;
        const slug = String(extractFsValue(f.slug) || "").trim().replace(/^\/+|\/+$/g, "");
        const title = String(extractFsValue(f.title) || "").trim();
        if (!slug || !title || !isCleanEditorialTitle(title)) continue;
        const lastmod = toIsoDate(
          extractFsValue(f.updatedAt) ||
            extractFsValue(f.publishedAt) ||
            extractFsValue(f.createdAt) ||
            doc?.updateTime ||
            doc?.createTime
        );
        entries.push({
          slug,
          lastmod,
          lang: detectLang(title),
          priority: "0.8",
        });
      }
      pageToken = typeof data?.nextPageToken === "string" && data.nextPageToken ? data.nextPageToken : undefined;
      if (!pageToken) break;
    }
  } catch {
    // Graceful fallback: curated PRIORITY_SEO_BLOG_POSTS still served
  }
  return entries;
}

function renderUrlXml(
  loc: string,
  lastmod: string,
  changefreq: string,
  priority: string,
  lang: "en" | "ar" | "de" = "en"
): string {
  const safeLoc = escapeXml(loc);
  return `  <url>
    <loc>${safeLoc}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${safeLoc}" />
    <xhtml:link rel="alternate" hreflang="${lang}" href="${safeLoc}" />
  </url>`;
}

export async function buildSitemapResponse(headOnly = false): Promise<Response> {
  const firestorePosts = await fetchFirestoreBlogEntries();
  const blogMap = new Map<string, SitemapBlogEntry>();

  for (const p of PRIORITY_SEO_BLOG_POSTS) {
    if (p.status !== "published" || !p.slug) continue;
    const cleanSlug = String(p.slug).trim().replace(/^\/+|\/+$/g, "");
    if (!cleanSlug) continue;
    blogMap.set(cleanSlug, {
      slug: cleanSlug,
      lastmod: toIsoDate(p.updatedAt || p.publishedAt || p.createdAt),
      lang: detectLang(p.title || ""),
      priority: "0.85",
    });
  }

  for (const p of firestorePosts) {
    const existing = blogMap.get(p.slug);
    if (existing) {
      blogMap.set(p.slug, {
        ...existing,
        lastmod: p.lastmod > existing.lastmod ? p.lastmod : existing.lastmod,
        lang: p.lang,
      });
    } else {
      blogMap.set(p.slug, p);
    }
  }

  const coreXml = CORE_ROUTES.map((r) =>
    renderUrlXml(`${SITE_URL}${r.path}`, r.lastmod || CORE_LASTMOD, r.changefreq, r.priority, "en")
  );

  const blogEntries = Array.from(blogMap.values()).sort((a, b) =>
    b.lastmod.localeCompare(a.lastmod) || a.slug.localeCompare(b.slug)
  );

  const blogXml = blogEntries.map((post) =>
    renderUrlXml(
      `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
      post.lastmod,
      "weekly",
      post.priority,
      post.lang
    )
  );

  const totalUrls = coreXml.length + blogXml.length;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${coreXml.join("\n")}
${blogXml.join("\n")}
</urlset>
`;

  return new Response(headOnly ? null : xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=600",
      "X-Vanir-Sitemap": `dynamic; urls=${totalUrls}`,
    },
  });
}

export function buildSitemapIndexResponse(headOnly = false): Response {
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE_URL}/sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>
`;

  return new Response(headOnly ? null : xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=1800",
      "X-Vanir-Sitemap": "dynamic-index",
    },
  });
}
