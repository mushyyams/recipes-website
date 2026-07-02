import Image from "next/image";
import Link from "next/link";
import { getRecipeBySlug } from "@/lib/recipes";

type ArticleRelatedRecipesProps = {
  slugs: string[];
};

export function ArticleRelatedRecipes({ slugs }: ArticleRelatedRecipesProps) {
  const recipes = slugs
    .map((slug) => getRecipeBySlug(slug))
    .filter((recipe) => recipe !== undefined);

  if (recipes.length === 0) return null;

  return (
    <section className="mt-20 border-t border-stone pt-12">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
        In the kitchen
      </p>
      <h2 className="mt-2 font-display text-2xl font-medium text-ink">
        Related recipes
      </h2>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {recipes.map((recipe) => (
          <Link
            key={recipe.slug}
            href={`/recipes/${recipe.slug}`}
            className="group grid overflow-hidden rounded-[1.25rem] border border-stone bg-parchment transition-shadow hover:shadow-md hover:shadow-stone-dark/20 sm:grid-cols-[120px_1fr]"
          >
            <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-[100px]">
              <Image
                src={recipe.image}
                alt={recipe.imageAlt}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="120px"
              />
            </div>
            <div className="flex flex-col justify-center p-4">
              <p className="text-xs uppercase tracking-[0.15em] text-ink-muted">
                {recipe.category}
              </p>
              <p className="mt-1 font-display text-lg font-medium text-ink transition-colors group-hover:text-clay">
                {recipe.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
