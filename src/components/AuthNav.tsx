"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthNavProps = {
  initialDisplayName?: string | null;
};

export function AuthNav({ initialDisplayName }: AuthNavProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [displayName, setDisplayName] = useState(initialDisplayName ?? null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDisplayName(initialDisplayName ?? null);
  }, [initialDisplayName]);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;

    let supabase;
    try {
      supabase = createSupabaseBrowserClient();
    } catch {
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setDisplayName(null);
        setMenuOpen(false);
        return;
      }

      const name = session.user.user_metadata?.display_name;
      setDisplayName(typeof name === "string" && name.trim() ? name.trim() : null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      setDisplayName(null);
      setMenuOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (displayName) {
    const initial = displayName.charAt(0).toUpperCase();

    return (
      <div ref={menuRef} className="relative ml-1">
        <button
          type="button"
          aria-label="Open profile menu"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-sage/20 font-display text-sm font-medium text-sage transition-colors hover:bg-sage/30"
        >
          {initial}
        </button>

        {menuOpen ? (
          <div
            role="menu"
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 min-w-[10rem] overflow-hidden rounded-2xl border border-stone bg-cream py-1 shadow-lg shadow-stone-dark/20"
          >
            <p className="border-b border-stone px-4 py-2.5 text-sm font-medium text-ink">
              {displayName}
            </p>
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              disabled={loading}
              className="block w-full px-4 py-2.5 text-left text-sm text-ink-muted transition-colors hover:bg-parchment hover:text-ink disabled:opacity-60"
            >
              {loading ? "Signing out..." : "Sign out"}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Link
      href="/auth/sign-in"
      className="ml-1 rounded-full px-4 py-2 text-sm text-ink-muted transition-colors hover:bg-parchment hover:text-ink"
    >
      Sign in
    </Link>
  );
}
