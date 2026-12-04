const AUTOSEO_JSON_FEED_URL =
  "https://getautoseo.com/feeds/113717/NskYfQ7fG028MHIuratz523RzTAgDuLMu_T6vahL_4s.json";

function slugify(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0621-\u064A-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

function stripHtml(html: string): string {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function onRequestGet(): Promise<Response> {
  const corsHeaders: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
  };

  try {
    const upstream = await fetch(AUTOSEO_JSON_FEED_URL, {
      headers: {
        Accept: "application/feed+json, application/json, text/plain;q=0.8",
        "User-Agent": "VANIR-Group-Blog-Sync/1.0",
      },
    });

    const rawText = await upstream.text();
    if (!upstream.ok || !rawText.trim().startsWith("{")) {
      return new Response(
        JSON.stringify({
          posts: [],
          source: "autoseo",
          status: rawText.trim().slice(0, 120) || `upstream_${upstream.status}`,
        }),
        { status: 200, headers: corsHeaders },
      );
    }

    const parsed = JSON.parse(rawText);
    const items = Array.isArray(parsed?.items)
      ? parsed.items
      : Array.isArray(parsed?.posts)
      ? parsed.posts
      : [];

    const posts = items
      .filter((item: any) => item && (item.title || item.content_html || item.content_text))
      .map((item: any, idx: number) => {
        const title = String(item.title || "VANIR Luxury Travel Editorial").trim();
        const urlSlug =
          typeof item.url === "string"
            ? item.url.replace(/\/+$/, "").split("/").pop() || ""
            : "";
        const slug =
          slugify(item.slug || urlSlug || title) || `autoseo-article-${idx + 1}`;
        const content = String(
          item.content_html || item.content_markdown || item.content_text || item.summary || "",
        ).trim();
        const plain = stripHtml(content);
        const excerpt = String(
          item.summary || item.excerpt || (plain ? `${plain.slice(0, 175)}...` : ""),
        ).trim();
        const coverImageUrl =
          item.image ||
          item.banner_image ||
          item.coverImageUrl ||
          "/images/blog-hotels-10/01-luxury-hotel-lobby.jpg";
        const tags = Array.isArray(item.tags) && item.tags.length > 0
          ? item.tags.map((t: any) => String(t).trim()).filter(Boolean)
          : ["Luxury Travel", "VANIR"];
        const authorName =
          item.authors?.[0]?.name ||
          item.author?.name ||
          item.authorName ||
          "VANIR Editorial Desk";
        const wordCount = plain ? plain.split(/\s+/).length : 600;
        const readingTime = Math.max(3, Math.round(wordCount / 220));
        const createdAt =
          item.date_published || item.published_at || item.createdAt || new Date().toISOString();

        return {
          id: `autoseo_${item.id || slug}`,
          slug,
          title,
          excerpt,
          content,
          coverImageUrl,
          category: tags[0] || "Luxury Travel",
          tags,
          authorName,
          status: "published" as const,
          metaTitle: `${title} | VANIR GROUP`,
          metaDescription: excerpt.slice(0, 158),
          readingTime,
          createdAt,
          updatedAt: item.date_modified || createdAt,
        };
      });

    return new Response(
      JSON.stringify({
        posts,
        count: posts.length,
        source: "autoseo",
        status: "ok",
      }),
      { status: 200, headers: corsHeaders },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        posts: [],
        source: "autoseo",
        status: "error",
        message: err?.message || "Failed to fetch AutoSEO feed",
      }),
      { status: 200, headers: corsHeaders },
    );
  }
}
