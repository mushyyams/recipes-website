import Link from "next/link";
import { RecipeSubmissionForm } from "@/components/RecipeSubmissionForm";
import { getAuthUserProfile } from "@/lib/profiles";

export const metadata = {
  title: "Submit a recipe",
  description:
    "Share your recipe with the community. Submissions are reviewed before publishing.",
};

export default async function SubmitRecipePage() {
  const authUser = await getAuthUserProfile();

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 lg:px-8 lg:py-24">
      <Link
        href="/recipes"
        className="text-sm font-medium text-clay hover:underline"
      >
        ← Browse recipes
      </Link>

      <header className="mt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
          Community submission
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink">
          Add your recipe
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">
          Made a cooking video? Write the full recipe here so viewers can cook
          along — and link straight back to your TikTok or video.
        </p>
        {!authUser ? (
          <p className="mt-4 text-sm text-ink-muted">
            <Link href="/auth/sign-up?next=/submit" className="font-medium text-clay hover:underline">
              Create an account
            </Link>{" "}
            to save TikTok covers to your draft folder and keep submissions linked
            to your profile.
          </p>
        ) : null}
      </header>

      <div className="mt-10">
        <RecipeSubmissionForm
          defaultAuthorName={authUser?.profile?.displayName ?? ""}
          isSignedIn={Boolean(authUser)}
        />
      </div>
    </div>
  );
}
