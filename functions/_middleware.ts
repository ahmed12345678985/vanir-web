import { PRIORITY_SEO_BLOG_POSTS } from "../shared/seo/priorityBlogPosts";
import { getSEOMetadata, normalizeRoute } from "../shared/seo/seoMatrix";

interface Env {}

const SITE_URL = "https://vanirgroup.com";
const FIREBASE_PROJECT_ID = "gen-lang-client-0364375301";
const FALLBACK_OG_IMAGE = `${SITE_URL}/images/blog-luxury/usa-great-pyramid-after-hours.jpg`;

const NOINDEX_PREFIXES = [
  "/admin",
  "/login",
  "/signup",
  "/sign-in",
  "/sign-up",
  "/register",
  "/profile",
  "/marketing",
  "/components",
  "/ai-dashboard",
  "/ai-image-generator",
];

const ROUTE_CANONICAL_ALIASES: Record<string, string> = {
  "/luxury/hotels": "/hotels",
  "/luxury/jets": "/private-jet",
  "/luxury/private-jet": "/private-jet",
  "/jets": "/private-jet",
  "/luxury/yachts": "/day-trips",
  "/luxury/day-trips": "/day-trips",
  "/yachts": "/day-trips",
  "/luxury/transfers": "/fast-track",
  "/transfers": "/fast-track",
  "/luxury/packages": "/packages",
  "/services/packages": "/packages",
  "/luxury/tours": "/tours",
  "/flights": "/flights-booking",
  "/airbnb": "/villas",
  "/travel-booking": "/booking",
  "/new-booking": "/booking",
};

const EXTRA_ROUTE_META: Record<
  string,
  { title: string; description: string; image?: string }
> = {
  "/villas": {
    title: "Luxury Villas & Private Estates | Vanir Group",
    description:
      "Rent vetted private villas, beachfront residences, and exclusive-use estates across Egypt, Dubai, the Maldives, and Europe with 24/7 VIP concierge.",
  },
  "/gallery": {
    title: "Luxury Fleet, Yachts & Destination Gallery | Vanir Group",
    description:
      "Explore curated photography of Vanir Group private jets, Nile Dahabiya yachts, 5-star Cairo sanctuaries, and bespoke Egypt & Dubai journeys.",
  },
};

function escapeAttr(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function trimDescription(raw: string, maxLen = 158): string {
  const clean = String(raw || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 90 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-\s]+$/, "") + "…";
}

function toAbsoluteImg(url?: string): string {
  let clean = String(url || "").trim();
  if (!clean || clean.startsWith("data:") || clean.includes("hero-egyptian.jpg")) {
    return FALLBACK_OG_IMAGE;
  }
  // Fix legacy root path that returns HTML fallback instead of JPEG
  if (clean === "/The_Nile_River_at_Cairo.jpg" || clean === `${SITE_URL}/The_Nile_River_at_Cairo.jpg`) {
    clean = `${SITE_URL}/images/The_Nile_River_at_Cairo.jpg`;
  }
  const abs = /^https?:\/\//i.test(clean)
    ? clean
    : clean.startsWith("/")
      ? `${SITE_URL}${clean}`
      : `${SITE_URL}/${clean}`;
  return /[^\x21-\x7E]/.test(abs) ? encodeURI(abs) : abs;
}

function detectLang(title: string): "en" | "ar" | "de" {
  const arabicChars = (title.match(/[\u0600-\u06FF]/g) || []).length;
  if (arabicChars >= 8) return "ar";
  if (/[äöüßÄÖÜ]/.test(title) && /\b(und|für|oder|mit|der|die|das|wie|ihre|ein|eine)\b/i.test(title)) {
    return "de";
  }
  return "en";
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

interface PageMeta {
  title: string;
  description: string;
  image: string;
  canonical: string;
  ogType: "website" | "article";
  lang: "en" | "ar" | "de";
  publishedAt?: string;
  updatedAt?: string;
  authorName?: string;
}

function applyEdgeMeta(html: string, meta: PageMeta): string {
  const safeTitle = escapeAttr(meta.title);
  const safeDesc = escapeAttr(trimDescription(meta.description, 158));
  const safeImg = escapeAttr(meta.image);
  const safeCanon = escapeAttr(meta.canonical);
  const ogLocale =
    meta.lang === "ar" ? "ar_EG" : meta.lang === "de" ? "de_DE" : "en_US";

  let out = html
    .replace(/<title[^>]*>[\s\S]*?<\/title>/i, () => `<title data-rh="true">${safeTitle}</title>`)
    .replace(
      /<meta[^>]*name=["']description["'][^>]*>/i,
      () => `<meta data-rh="true" name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:title["'][^>]*>/i,
      () => `<meta data-rh="true" property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:description["'][^>]*>/i,
      () => `<meta data-rh="true" property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:type["'][^>]*>/i,
      () => `<meta data-rh="true" property="og:type" content="${meta.ogType}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:image["'][^>]*>/i,
      () => `<meta data-rh="true" property="og:image" content="${safeImg}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:url["'][^>]*>/i,
      () => `<meta data-rh="true" property="og:url" content="${safeCanon}" />`
    )
    .replace(
      /<meta[^>]*property=["']og:locale["'][^>]*>/i,
      () => `<meta property="og:locale" content="${ogLocale}" />`
    )
    .replace(
      /<meta[^>]*name=["']twitter:title["'][^>]*>/i,
      () => `<meta data-rh="true" name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta[^>]*name=["']twitter:description["'][^>]*>/i,
      () => `<meta data-rh="true" name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta[^>]*name=["']twitter:image["'][^>]*>/i,
      () => `<meta data-rh="true" name="twitter:image" content="${safeImg}" />`
    )
    .replace(
      /<link[^>]*rel=["']canonical["'][^>]*>/i,
      () => `<link data-rh="true" rel="canonical" href="${safeCanon}" />`
    )
    .replace(
      /<link[^>]*hreflang=["']x-default["'][^>]*>/i,
      () => `<link data-rh="true" rel="alternate" hreflang="x-default" href="${safeCanon}" />`
    )
    .replace(
      /<link[^>]*hreflang=["']en["'][^>]*>/i,
      () => `<link data-rh="true" rel="alternate" hreflang="${meta.lang}" href="${safeCanon}" />`
    );

  if (meta.ogType === "article") {
    const blogSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: meta.title,
      description: trimDescription(meta.description, 158),
      image: [meta.image],
      url: meta.canonical,
      inLanguage: meta.lang,
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": meta.canonical,
      },
      author: {
        "@type": "Person",
        name: meta.authorName || "Ahmed Roshdi",
        url: `${SITE_URL}/author/ahmed-roshdi`,
      },
      publisher: {
        "@type": "Organization",
        name: "VANIR GROUP",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/logo-vanir-v2.png`,
        },
      },
    };
    if (meta.publishedAt) blogSchema.datePublished = meta.publishedAt;
    if (meta.updatedAt) blogSchema.dateModified = meta.updatedAt;

    const ldScript = `    <script type="application/ld+json">${safeJsonLd(blogSchema)}</script>\n  </head>`;
    out = out.replace(/<\/head>/i, () => ldScript);
  }

  return out;
}

async function lookupBlogPostMeta(slug: string): Promise<Omit<PageMeta, "canonical" | "ogType"> | null> {
  // 1. Fast path: Priority editorial blog posts
  const priority = PRIORITY_SEO_BLOG_POSTS.find(
    (p) => p.slug === slug || p.slug === decodeURIComponent(slug)
  );
  if (priority) {
    const title = priority.metaTitle || priority.title;
    return {
      title,
      description: priority.metaDescription || priority.excerpt || priority.title,
      image: toAbsoluteImg(priority.coverImageUrl),
      lang: detectLang(priority.title || title),
      publishedAt: priority.publishedAt || priority.createdAt,
      updatedAt: priority.updatedAt || priority.publishedAt,
      authorName: priority.authorName || "Ahmed Roshdi, Founder & CEO",
    };
  }

  // 2. Live Firestore lookup for dynamic blog posts (including AutoSEO articles)
  try {
    const queryUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    let res: Response;
    try {
      res = await fetch(queryUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "blog_posts" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "slug" },
                op: "EQUAL",
                value: { stringValue: slug },
              },
            },
            limit: 1,
          },
        }),
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return null;
    const rows: any[] = await res.json();
    const doc = rows?.[0]?.document;
    const fields = doc?.fields;
    if (!fields) return null;
    const getStr = (k: string) =>
      String(fields?.[k]?.stringValue || fields?.[k]?.timestampValue || "").trim();
    const rawTitle = getStr("title");
    const title = getStr("metaTitle") || rawTitle;
    if (!title) return null;
    let desc = getStr("metaDescription") || getStr("excerpt") || title;
    if (desc.startsWith("{") || desc.includes('"excerpt"')) {
      const m = desc.match(/"excerpt"\s*:\s*"((?:[^"\\]|\\.)*)"/i);
      desc = m?.[1] ? m[1].replace(/\\n/g, " ").replace(/\\"/g, '"') : title;
    }
    const img = getStr("coverImageUrl") || getStr("coverImage") || getStr("imageUrl");
    return {
      title,
      description: desc,
      image: toAbsoluteImg(img),
      lang: detectLang(rawTitle || title, slug),
      publishedAt: getStr("publishedAt") || getStr("createdAt") || doc?.createTime,
      updatedAt: getStr("updatedAt") || getStr("publishedAt") || doc?.updateTime,
      authorName: getStr("authorName") || "Vanir Group Editorial",
    };
  } catch {
    return null;
  }
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);

  // 301 Redirect www.vanirgroup.com -> vanirgroup.com
  if (url.hostname === "www.vanirgroup.com") {
    url.hostname = "vanirgroup.com";
    return Response.redirect(url.toString(), 301);
  }

  // Dedicated subdomain app.vanirgroup.com -> serve the VANIR Mobile App Showcase & Download page
  if (url.hostname === "app.vanirgroup.com" && (url.pathname === "/" || url.pathname === "")) {
    const appUrl = new URL("/app/index.html", url.origin);
    return (context.env as any).ASSETS.fetch(new Request(appUrl.toString(), context.request));
  }

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const pathname = url.pathname;
  const normalized = normalizeRoute(pathname);

  // Mark private/auth/admin/utility SPA pages as noindex at the HTTP header level
  if (NOINDEX_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  // Leave homepage (/) and standalone /app/ showcase HTML untouched
  if (normalized === "/" || normalized === "/app" || pathname.startsWith("/app/")) {
    return response;
  }

  // Skip paths that look like static file requests falling back to SPA shell
  if (/\.[a-z0-9]{2,5}$/i.test(normalized)) {
    return response;
  }

  // 1. Dynamic per-article SEO, Open Graph, Twitter Card & BlogPosting JSON-LD for /blog/:slug
  if (normalized.startsWith("/blog/")) {
    const rawSlug = normalized.slice("/blog/".length);
    let decodedSlug = rawSlug;
    try {
      decodedSlug = decodeURIComponent(rawSlug);
    } catch {}

    const meta = await lookupBlogPostMeta(decodedSlug);
    if (meta) {
      const html = await response.text();
      const canonical = `${SITE_URL}/blog/${encodeURIComponent(decodedSlug)}`;
      const updated = applyEdgeMeta(html, {
        ...meta,
        canonical,
        ogType: "article",
      });
      const headers = new Headers(response.headers);
      headers.delete("content-length");
      headers.set("cache-control", "public, max-age=120, s-maxage=300");
      return new Response(updated, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return response;
  }

  // 2. Edge SEO & self-referencing canonical injection for core/service/destination routes & aliases
  const canonicalPath = ROUTE_CANONICAL_ALIASES[normalized] || normalized;
  const extraMeta = EXTRA_ROUTE_META[canonicalPath];
  const matrixMeta = extraMeta ? null : getSEOMetadata(canonicalPath);

  if (extraMeta) {
    const html = await response.text();
    const updated = applyEdgeMeta(html, {
      title: extraMeta.title,
      description: extraMeta.description,
      image: toAbsoluteImg(extraMeta.image),
      canonical: `${SITE_URL}${canonicalPath}`,
      ogType: "website",
      lang: "en",
    });
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "public, max-age=180, s-maxage=600");
    return new Response(updated, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (matrixMeta && matrixMeta.route !== "/") {
    const firstImage = matrixMeta.images?.[0]?.src;
    const html = await response.text();
    const updated = applyEdgeMeta(html, {
      title: matrixMeta.metaTitle,
      description: matrixMeta.metaDescription,
      image: toAbsoluteImg(firstImage),
      canonical: `${SITE_URL}${matrixMeta.route}`,
      ogType: "website",
      lang: "en",
    });
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "public, max-age=180, s-maxage=600");
    return new Response(updated, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
};
