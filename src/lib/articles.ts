import fs from "fs";
import path from "path";
import matter from "gray-matter";
import {
  articleReferencesRecipe,
  parseArticleBlocks,
  type ArticleBlock,
} from "@/lib/article-blocks";
import type { ArticleCategory } from "@/lib/article-meta";

const ARTICLES_DIR = path.join(process.cwd(), "content/articles");

export type ArticleMeta = {
  slug: string;
  title: string;
  excerpt: string;
  category: ArticleCategory;
  tags: string[];
  author: string;
  publishedAt: string;
  image: string;
  imageAlt: string;
  featured: boolean;
  draft: boolean;
  relatedRecipes: string[];
};

export type Article = ArticleMeta & {
  body: string;
  blocks: ArticleBlock[];
};

function normalizeRelatedRecipes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && "slug" in item) {
        return String((item as { slug: string }).slug).trim();
      }
      return "";
    })
    .filter(Boolean);
}

function parseArticleFile(filename: string): Article {
  const slug = filename.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(ARTICLES_DIR, filename), "utf-8");
  const { data, content } = matter(raw);
  const body = content.trim();

  return {
    slug: data.slug || slug,
    title: data.title,
    excerpt: data.excerpt,
    category: data.category,
    tags: data.tags ?? [],
    author: data.author,
    publishedAt: data.publishedAt,
    image: data.image,
    imageAlt: data.imageAlt,
    featured: data.featured ?? false,
    draft: data.draft === true,
    relatedRecipes: normalizeRelatedRecipes(data.relatedRecipes),
    body,
    blocks: parseArticleBlocks(body),
  };
}

function readArticleFiles(): string[] {
  if (!fs.existsSync(ARTICLES_DIR)) return [];
  return fs.readdirSync(ARTICLES_DIR).filter((file) => file.endsWith(".md"));
}

export function getAllArticles(): Article[] {
  return readArticleFiles()
    .map(parseArticleFile)
    .filter((article) => !article.draft)
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
}

export function getArticleBySlug(slug: string): Article | undefined {
  const filePath = path.join(ARTICLES_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) {
    const match = readArticleFiles().find((file) => {
      const article = parseArticleFile(file);
      return article.slug === slug;
    });
    if (!match) return undefined;
    const article = parseArticleFile(match);
    if (article.draft) return undefined;
    return article;
  }

  const article = parseArticleFile(`${slug}.md`);
  if (article.draft) return undefined;
  return article;
}

export function getFeaturedArticles(): Article[] {
  return getAllArticles().filter((article) => article.featured);
}

export function getHomepageArticles(limit = 3): Article[] {
  return [...getAllArticles()]
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    })
    .slice(0, limit);
}

export function getArticlesReferencingRecipe(recipeSlug: string): ArticleMeta[] {
  return getAllArticles().filter((article) =>
    articleReferencesRecipe(article.blocks, article.relatedRecipes, recipeSlug)
  );
}

export function getAllArticleCategories(): ArticleCategory[] {
  const categories = getAllArticles().map((article) => article.category);
  return [...new Set(categories)];
}
