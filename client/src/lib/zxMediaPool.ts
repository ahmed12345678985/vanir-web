// Auto-generated unique luxury travel & aviation image pool from zx
export const ZX_BLOG_IMAGES: string[] = [
  "/images/blog-zx/zx-01.jpeg",
  "/images/blog-zx/zx-02.jpg",
  "/images/blog-zx/zx-03.jpg",
  "/images/blog-zx/zx-04.jpg",
  "/images/blog-zx/zx-05.jpg",
  "/images/blog-zx/zx-06.jpg",
  "/images/blog-zx/zx-07.jpg",
  "/images/blog-zx/zx-08.jpg",
  "/images/blog-zx/zx-09.jpg",
  "/images/blog-zx/zx-10.jpg",
  "/images/blog-zx/zx-11.jpg",
  "/images/blog-zx/zx-12.jpg",
  "/images/blog-zx/zx-13.jpg",
  "/images/blog-zx/zx-14.jpg",
  "/images/blog-zx/zx-15.jpg",
  "/images/blog-zx/zx-16.jpg",
  "/images/blog-zx/zx-17.jpg",
  "/images/blog-zx/zx-18.jpg",
  "/images/blog-zx/zx-19.jpg",
  "/images/blog-zx/zx-20.jpg",
  "/images/blog-zx/zx-21.jpg",
  "/images/blog-zx/zx-22.jpg",
  "/images/blog-zx/zx-23.jpg",
  "/images/blog-zx/zx-24.jpg",
  "/images/blog-zx/zx-25.jpg",
  "/images/blog-zx/zx-26.jpg",
  "/images/blog-zx/zx-27.jpg",
  "/images/blog-zx/zx-28.jpg",
  "/images/blog-zx/zx-29.webp",
  "/images/blog-zx/zx-30.webp",
  "/images/blog-zx/zx-31.webp",
  "/images/blog-zx/zx-32.jpg",
  "/images/blog-zx/zx-33.jpg",
  "/images/blog-zx/zx-34.webp",
  "/images/blog-zx/zx-35.webp",
  "/images/blog-zx/zx-36.jpg",
  "/images/blog-zx/zx-37.jpg",
  "/images/blog-zx/zx-38.jpg",
  "/images/blog-zx/zx-39.jpg",
  "/images/blog-zx/zx-40.jpg",
  "/images/blog-zx/zx-41.jpg",
  "/images/blog-zx/zx-42.jpg",
  "/images/blog-zx/zx-43.jpg",
  "/images/blog-zx/zx-44.jpg",
  "/images/blog-zx/zx-45.jpg",
  "/images/blog-zx/zx-46.jpg",
  "/images/blog-zx/zx-47.jpg",
  "/images/blog-zx/zx-48.jpg",
  "/images/blog-zx/zx-49.jpg",
  "/images/blog-zx/zx-50.jpg",
  "/images/blog-zx/zx-51.jpg",
  "/images/blog-zx/zx-52.jpeg",
  "/images/blog-zx/zx-53.jpeg",
  "/images/blog-zx/zx-54.jpeg",
  "/images/blog-zx/zx-55.jpeg",
  "/images/blog-zx/zx-56.jpeg",
  "/images/blog-zx/zx-57.jpeg",
  "/images/blog-zx/zx-58.jpeg",
  "/images/blog-zx/zx-59.jpeg",
  "/images/blog-zx/zx-60.jpeg",
  "/images/blog-zx/zx-61.jpeg",
  "/images/blog-zx/zx-62.jpeg",
  "/images/blog-zx/zx-63.jpeg",
  "/images/blog-zx/zx-64.jpeg",
  "/images/blog-zx/zx-65.jpeg",
  "/images/blog-zx/zx-66.jpeg",
  "/images/blog-zx/zx-67.jpeg",
  "/images/blog-zx/zx-68.jpeg",
  "/images/blog-zx/zx-69.jpeg",
  "/images/blog-zx/zx-70.jpeg",
  "/images/blog-zx/zx-71.jpeg",
  "/images/blog-zx/zx-72.jpeg",
  "/images/blog-zx/zx-73.jpeg",
  "/images/blog-zx/zx-74.jpeg",
  "/images/blog-zx/zx-75.jpeg",
  "/images/blog-zx/zx-76.jpeg",
  "/images/blog-zx/zx-77.jpg",
  "/images/blog-zx/zx-78.jpg",
  "/images/blog-zx/zx-79.jpg",
  "/images/blog-zx/zx-80.jpg",
  "/images/blog-zx/zx-81.jpg",
  "/images/blog-zx/zx-82.jpg",
  "/images/blog-zx/zx-83.webp",
  "/images/blog-zx/zx-84.jpg",
  "/images/blog-zx/zx-85.jpeg",
  "/images/blog-zx/zx-86.jpg",
  "/images/blog-zx/zx-87.jpg",
  "/images/blog-zx/zx-88.jpg",
  "/images/blog-zx/zx-89.jpg",
  "/images/blog-zx/zx-90.jpg",
  "/images/blog-zx/zx-91.jpg",
  "/images/blog-zx/zx-92.jpg",
  "/images/blog-zx/zx-93.jpg",
  "/images/blog-zx/zx-94.jpg",
  "/images/blog-zx/zx-95.jpg",
];

export function deduplicateBlogPostImages<T extends { coverImageUrl?: string; title?: string; slug?: string }>(posts: T[]): T[] {
  const used = new Set<string>();
  let poolIdx = 0;

  const nextUniqueFromPool = (seedStr: string): string => {
    if (ZX_BLOG_IMAGES.length === 0) return "/images/The_Nile_River_at_Cairo.jpg";
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    for (let offset = 0; offset < ZX_BLOG_IMAGES.length; offset++) {
      const candidate = ZX_BLOG_IMAGES[(hash + offset + poolIdx) % ZX_BLOG_IMAGES.length];
      if (!used.has(candidate)) {
        used.add(candidate);
        poolIdx++;
        return candidate;
      }
    }
    const fallback = ZX_BLOG_IMAGES[poolIdx % ZX_BLOG_IMAGES.length];
    poolIdx++;
    return fallback;
  };

  return posts.map((post, idx) => {
    const raw = (post.coverImageUrl || "").trim();
    const isDefault =
      !raw ||
      raw === "/images/The_Nile_River_at_Cairo.jpg" ||
      raw === "/The_Nile_River_at_Cairo.jpg";

    if (!isDefault && !used.has(raw)) {
      used.add(raw);
      return post;
    }

    const assigned = nextUniqueFromPool(String(post.slug || post.title || idx));
    return { ...post, coverImageUrl: assigned };
  });
}
