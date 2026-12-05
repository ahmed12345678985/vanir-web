const SITE_URL = "https://vanirgroup.com";

function buildIndex(headOnly: boolean): Response {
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

export const onRequestGet: PagesFunction = async () => buildIndex(false);
export const onRequestHead: PagesFunction = async () => buildIndex(true);
