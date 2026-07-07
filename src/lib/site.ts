const defaultSiteUrl = "https://recipes-website-psi.vercel.app";

export const siteConfig = {
  name: "Community Archive",
  tagline: "Full recipes for creators who film in the kitchen",
  description:
    "Browse community recipes or add your own. Want to change an existing recipe? Add a fork — your version will be saved as a sub recipe of the original.",
  author: "Harrison Chen",
  social: {
    tiktok: "https://tiktok.com/@mushyyams",
    instagram: "https://instagram.com/mushyyams",
  },
};

/** Canonical production URL — set NEXT_PUBLIC_SITE_URL in Vercel when you add a custom domain. */
export function getSiteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? defaultSiteUrl;
  return url.replace(/\/$/, "");
}

export function absoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}
