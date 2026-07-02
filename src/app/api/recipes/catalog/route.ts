import { NextResponse } from "next/server";
import { getAllRecipes } from "@/lib/recipes";

export function GET() {
  const recipes = getAllRecipes().map((recipe) => ({
    slug: recipe.slug,
    title: recipe.title,
  }));

  return NextResponse.json({ recipes });
}
