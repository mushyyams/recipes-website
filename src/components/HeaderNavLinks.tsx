"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  { href: "/recipes", label: "Recipes" },
  { href: "/articles", label: "Articles" },
  { href: "/about", label: "About" },
];

export function HeaderNavLinks() {
  const pathname = usePathname();

  return (
    <>
      {navLinks.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== "/" && pathname.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-full px-4 py-2 text-sm transition-colors ${
              isActive
                ? "bg-parchment text-ink"
                : "text-ink-muted hover:bg-parchment hover:text-ink"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
      <Link
        href="/submit"
        className={`rounded-full px-4 py-2 text-sm transition-colors ${
          pathname.startsWith("/submit")
            ? "bg-parchment text-ink"
            : "text-ink-muted hover:bg-parchment hover:text-ink"
        }`}
      >
        Add a recipe
      </Link>
    </>
  );
}
