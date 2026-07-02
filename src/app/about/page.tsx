import Image from "next/image";
import Link from "next/link";
import { OrganicBlob } from "@/components/OrganicBlob";
import { absoluteUrl, siteConfig } from "@/lib/site";

export const metadata = {
  title: "About",
  description: `About ${siteConfig.name} — a recipe journal for food creators and their viewers.`,
  alternates: {
    canonical: absoluteUrl("/about"),
  },
};

export default function AboutPage() {
  return (
    <div className="relative overflow-hidden">
      <OrganicBlob
        className="blob-drift pointer-events-none absolute -right-40 top-20 h-[400px] w-[400px] opacity-30"
        variant="primary"
      />

      <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-sage">
              About
            </p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
              Who me?
            </h1>
            <div className="mt-8 space-y-5 text-base leading-relaxed text-ink-muted">
              <p>
                Hi, I&apos;m Harrison. I built this site for food creators who
                want a proper place to write their recipes down.
              </p>
              <p>
                Every recipe page credits its creator and can link back to their
                original video.
              </p>
              <p>
                Browse what&apos;s here, submit your own, or fork a recipe and
                make it yours.
              </p>
            </div>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/recipes"
                className="rounded-full bg-clay px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-clay-light"
              >
                Browse recipes
              </Link>
              <Link
                href="/submit"
                className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-clay"
              >
                Submit a recipe
              </Link>
            </div>

            <p className="mt-8 text-sm text-ink-muted">
              Find me on{" "}
              <a
                href={siteConfig.social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-clay hover:underline"
              >
                TikTok
              </a>{" "}
              and{" "}
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-clay hover:underline"
              >
                Instagram
              </a>
              .
            </p>
          </div>

          <div className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-parchment">
              <Image
                src="/images/about-author.png"
                alt={`${siteConfig.author} smiling outdoors`}
                fill
                className="object-cover object-top"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
