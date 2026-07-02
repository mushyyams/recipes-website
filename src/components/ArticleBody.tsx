import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ArticleBlock } from "@/lib/article-blocks";
import { getRecipeBySlug } from "@/lib/recipes";

type ArticleBodyProps = {
  blocks: ArticleBlock[];
};

function RecipeEmbedCard({ slug }: { slug: string }) {
  const recipe = getRecipeBySlug(slug);
  if (!recipe) {
    return (
      <div className="rounded-[1.5rem] border border-stone bg-parchment px-6 py-5 text-sm text-ink-muted">
        Recipe not found: {slug}
      </div>
    );
  }

  return (
    <Link
      href={`/recipes/${recipe.slug}`}
      className="group grid overflow-hidden rounded-[1.5rem] border border-stone bg-parchment transition-shadow hover:shadow-md hover:shadow-stone-dark/20 sm:grid-cols-[140px_1fr]"
    >
      <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-[120px]">
        <Image
          src={recipe.image}
          alt={recipe.imageAlt}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="140px"
        />
      </div>
      <div className="flex flex-col justify-center p-5">
        <p className="text-xs uppercase tracking-[0.15em] text-ink-muted">
          {recipe.category}
        </p>
        <p className="mt-1 font-display text-lg font-medium text-ink transition-colors group-hover:text-clay">
          {recipe.title}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
          {recipe.excerpt}
        </p>
        <span className="mt-3 text-sm font-medium text-clay">
          View recipe →
        </span>
      </div>
    </Link>
  );
}

export function ArticleBody({ blocks }: ArticleBodyProps) {
  if (blocks.length === 0) return null;

  return (
    <div className="prose-article">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading":
            if (block.level === 2) {
              return <h2 key={index}>{block.text}</h2>;
            }
            return <h3 key={index}>{block.text}</h3>;

          case "paragraph":
            return (
              <ReactMarkdown key={index} remarkPlugins={[remarkGfm]}>
                {block.text}
              </ReactMarkdown>
            );

          case "image":
            return (
              <figure key={index} className="article-figure">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-parchment">
                  <Image
                    src={block.src}
                    alt={block.alt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 672px"
                  />
                </div>
                {block.alt ? (
                  <figcaption className="article-figcaption">{block.alt}</figcaption>
                ) : null}
              </figure>
            );

          case "pullquote":
            return (
              <blockquote key={index} className="article-pullquote">
                <p>{block.text}</p>
                {block.attribution ? (
                  <footer>— {block.attribution}</footer>
                ) : null}
              </blockquote>
            );

          case "list":
            if (block.ordered) {
              return (
                <ol key={index}>
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            );

          case "divider":
            return <hr key={index} className="article-divider" />;

          case "recipe-embed":
            return (
              <div key={index} className="article-embed">
                <RecipeEmbedCard slug={block.slug} />
              </div>
            );
        }
      })}
    </div>
  );
}
