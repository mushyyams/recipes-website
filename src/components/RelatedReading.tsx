import Image from "next/image";
import Link from "next/link";
import type { ArticleMeta } from "@/lib/articles";

type RelatedReadingProps = {
  articles: ArticleMeta[];
};

export function RelatedReading({ articles }: RelatedReadingProps) {
  if (articles.length === 0) return null;

  return (
    <section className="mt-16 border-t border-stone pt-12">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
        Related reading
      </p>
      <h2 className="mt-2 font-display text-2xl font-medium text-ink">
        From the journal
      </h2>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {articles.map((article) => (
          <Link
            key={article.slug}
            href={`/articles/${article.slug}`}
            className="group flex gap-4 rounded-[1.25rem] border border-stone bg-cream p-4 transition-shadow hover:shadow-md hover:shadow-stone-dark/20"
          >
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-parchment">
              <Image
                src={article.image}
                alt={article.imageAlt}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="80px"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.15em] text-ink-muted">
                {article.category}
              </p>
              <p className="mt-1 font-display text-lg font-medium leading-snug text-ink transition-colors group-hover:text-clay">
                {article.title}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                {article.excerpt}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
