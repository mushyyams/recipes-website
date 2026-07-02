export const ARTICLE_CATEGORIES = [
  "Technique",
  "Guide",
  "Essay",
  "Behind the scenes",
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyArticleTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isValidArticleSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}
