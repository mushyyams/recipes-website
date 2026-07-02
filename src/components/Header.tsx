import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { HeaderNavLinks } from "@/components/HeaderNavLinks";
import { getAuthUserProfile } from "@/lib/profiles";
import { siteConfig } from "@/lib/site";

export async function Header() {
  const authUser = await getAuthUserProfile();
  const displayName = authUser?.profile?.displayName ?? null;

  return (
    <header className="sticky top-0 z-50 border-b border-stone/60 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 lg:px-8">
        <Link href="/" className="group flex flex-col">
          <span className="font-display text-xl font-medium tracking-tight text-ink transition-colors group-hover:text-clay">
            {siteConfig.name}
          </span>
          <span className="hidden text-[11px] uppercase tracking-[0.2em] text-ink-muted sm:block">
            Recipe Journal
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <HeaderNavLinks />
          <AuthNav initialDisplayName={displayName} />
        </nav>
      </div>
    </header>
  );
}
