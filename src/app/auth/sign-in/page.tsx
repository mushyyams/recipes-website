import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export const metadata = {
  title: "Sign in",
  description: "Sign in to save recipes, drafts, and TikTok cover photos to your account.",
};

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-16 lg:px-8 lg:py-24">
      <Link href="/" className="text-sm font-medium text-clay hover:underline">
        ← Home
      </Link>

      <header className="mt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-sage">
          Welcome back
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink">
          Sign in
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          Access your creator account, save TikTok covers to your draft folder,
          and submit recipes under your name.
        </p>
      </header>

      <div className="mt-10 rounded-[1.5rem] border border-stone bg-parchment/40 p-6">
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading...</p>}>
          <AuthForm mode="sign-in" />
        </Suspense>
      </div>
    </div>
  );
}
