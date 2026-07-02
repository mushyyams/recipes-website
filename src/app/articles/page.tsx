import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import { getAllArticleCategories, getAllArticles } from "@/lib/articles";
import { absoluteUrl } from "@/lib/site";

export const metadata = {
  title: "Articles",
  description:
    "Long-form writing from the kitchen — techniques, guides, essays, and behind-the-scenes notes.",
  alternates: {
    canonical: absoluteUrl("/articles"),
  },
};

export default function ArticlesPage() {
  const articles = getAllArticles();
  const categories = getAllArticleCategories();

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
      <header className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-sage">
          The journal
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
          Articles
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">
          Techniques, guides, essays, and the stories behind what we cook.
        </p>
      </header>

      {categories.length > 1 && (
        <div className="mt-10 flex flex-wrap gap-2">
          {categories.map((category) => (
            <span
              key={category}
              className="rounded-full border border-stone-dark px-4 py-1.5 text-sm text-ink-muted"
            >
              {category}
            </span>
          ))}
        </div>
      )}

      {articles.length === 0 ? (
        <p className="mt-12 text-ink-muted">No articles published yet.</p>
      ) : (
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      )}

      <div className="mt-16 border-t border-stone pt-8">
        <Link
          href="/recipes"
          className="text-sm font-medium text-clay hover:underline"
        >
          Browse recipes →
        </Link>
      </div>
    </div>
  );
}
