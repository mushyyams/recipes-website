import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleRelatedRecipes } from "@/components/ArticleRelatedRecipes";
import { getAllArticles, getArticleBySlug } from "@/lib/articles";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 30;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return {};

  const articleUrl = absoluteUrl(`/articles/${slug}`);

  return {
    title: article.title,
    description: article.excerpt,
    alternates: {
      canonical: articleUrl,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      url: articleUrl,
      publishedTime: article.publishedAt,
      authors: [article.author],
      images: [{ url: article.image, alt: article.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
      images: [article.image],
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const formattedDate = new Date(article.publishedAt).toLocaleDateString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric" }
  );

  return (
    <article>
      <div className="relative aspect-[16/9] w-full max-h-[75vh] overflow-hidden bg-parchment md:aspect-[21/9]">
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          className="object-cover"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-ink/10 to-transparent" />
      </div>

      <div className="mx-auto max-w-3xl px-6 lg:px-8">
        <header className="pt-12 md:pt-16">
          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.15em] text-ink-muted">
            <span>{article.category}</span>
            <span className="h-1 w-1 rounded-full bg-clay" />
            <time dateTime={article.publishedAt}>{formattedDate}</time>
          </div>

          <h1 className="mt-5 font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink md:text-5xl lg:text-[3.25rem]">
            {article.title}
          </h1>

          <p className="mt-6 text-xl leading-relaxed text-ink-muted md:text-2xl md:leading-relaxed">
            {article.excerpt}
          </p>

          <div className="mt-8 flex items-center gap-4 border-b border-stone pb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/20 font-display text-sm font-medium text-sage">
              {article.author.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium text-ink">{article.author}</p>
              <p className="text-xs text-ink-muted">Author</p>
            </div>
          </div>
        </header>

        <div className="py-12 md:py-16">
          <ArticleBody blocks={article.blocks} />
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-stone pt-8">
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-parchment px-3 py-1 text-xs text-ink-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <ArticleRelatedRecipes slugs={article.relatedRecipes} />
      </div>

      <div className="mt-16 border-t border-stone bg-parchment py-12">
        <div className="mx-auto max-w-3xl px-6 lg:px-8">
          <Link
            href="/articles"
            className="text-sm font-medium text-clay hover:underline"
          >
            ← Back to all articles
          </Link>
        </div>
      </div>
    </article>
  );
}
