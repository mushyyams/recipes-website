import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";
import {
  buildDraftImagePath,
  buildTikTokCachePath,
  uploadRecipeImage,
} from "@/lib/recipe-image-storage";

const TIKTOK_OEMBED_URL = "https://www.tiktok.com/oembed";
const RECIPE_IMAGES_DIR = path.join(process.cwd(), "public/images/recipes");

export type TikTokOEmbed = {
  title: string;
  author_name: string;
  author_url: string;
  thumbnail_url: string;
};

export type SaveCoverOptions = {
  slug?: string;
  videoId?: string | null;
  userId?: string | null;
};

export type SavedCoverResult = {
  imagePath: string;
  persisted: boolean;
  storagePath?: string;
};

export function isTikTokVideoUrl(input: string): boolean {
  try {
    const url = new URL(input.trim());
    const host = url.hostname.replace(/^www\./, "");
    return host === "tiktok.com" || host.endsWith(".tiktok.com");
  } catch {
    return false;
  }
}

export function extractTikTokVideoId(url: string): string | null {
  const match = url.trim().match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

export function buildTikTokCoverAltText(oembed: TikTokOEmbed): string {
  const title = oembed.title.trim();
  if (title) {
    return title.length > 140 ? `${title.slice(0, 137)}...` : title;
  }

  const author = oembed.author_name.trim();
  return author ? `Cover image from ${author}'s TikTok video` : "TikTok video cover image";
}

export async function fetchTikTokOEmbed(videoUrl: string): Promise<TikTokOEmbed> {
  const oembedUrl = `${TIKTOK_OEMBED_URL}?url=${encodeURIComponent(videoUrl.trim())}`;
  const response = await fetch(oembedUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; CommunityArchive/1.0)",
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Could not fetch TikTok video details. Check the link and try again.");
  }

  const data = (await response.json()) as Partial<TikTokOEmbed>;
  if (!data.thumbnail_url) {
    throw new Error("TikTok did not return a cover image for this video.");
  }

  return {
    title: data.title?.trim() ?? "",
    author_name: data.author_name?.trim() ?? "",
    author_url: data.author_url?.trim() ?? "",
    thumbnail_url: data.thumbnail_url,
  };
}

function extensionForContentType(contentType: string | null): string {
  const normalized = (contentType ?? "").toLowerCase();
  if (normalized.includes("png")) return ".png";
  if (normalized.includes("webp")) return ".webp";
  return ".jpg";
}

function buildCoverFileName(options: SaveCoverOptions, extension: string): string {
  if (options.videoId) return `tiktok-${options.videoId}${extension}`;
  if (options.slug) return `tiktok-${options.slug}${extension}`;
  return `tiktok-${randomBytes(4).toString("hex")}${extension}`;
}

async function downloadCoverBuffer(thumbnailUrl: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const imageResponse = await fetch(thumbnailUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; CommunityArchive/1.0)",
      Accept: "image/*",
    },
    cache: "no-store",
  });

  if (!imageResponse.ok) return null;

  const contentType = imageResponse.headers.get("content-type") ?? "image/jpeg";
  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  return { buffer, contentType };
}

export async function saveTikTokCoverImage(
  thumbnailUrl: string,
  options: SaveCoverOptions = {}
): Promise<SavedCoverResult> {
  const downloaded = await downloadCoverBuffer(thumbnailUrl);
  if (!downloaded) {
    return { imagePath: thumbnailUrl, persisted: false };
  }

  const extension = extensionForContentType(downloaded.contentType);
  const fileName = buildCoverFileName(options, extension);

  if (options.userId) {
    const storagePath = buildDraftImagePath(options.userId, fileName);
    const uploaded = await uploadRecipeImage(
      downloaded.buffer,
      storagePath,
      downloaded.contentType
    );
    if (uploaded.persisted) {
      return {
        imagePath: uploaded.url,
        persisted: true,
        storagePath: uploaded.path,
      };
    }
  }

  const cachePath = buildTikTokCachePath(fileName);
  const cached = await uploadRecipeImage(
    downloaded.buffer,
    cachePath,
    downloaded.contentType
  );
  if (cached.persisted) {
    return {
      imagePath: cached.url,
      persisted: true,
      storagePath: cached.path,
    };
  }

  const publicPath = `/images/recipes/${fileName}`;
  const filePath = path.join(RECIPE_IMAGES_DIR, fileName);

  try {
    fs.mkdirSync(RECIPE_IMAGES_DIR, { recursive: true });
    fs.writeFileSync(filePath, downloaded.buffer);
    return { imagePath: publicPath, persisted: true, storagePath: publicPath };
  } catch {
    return { imagePath: thumbnailUrl, persisted: false };
  }
}

export async function fetchTikTokCoverFromVideoUrl(
  videoUrl: string,
  options: { slug?: string; userId?: string | null } = {}
) {
  if (!isTikTokVideoUrl(videoUrl)) {
    throw new Error("Enter a valid TikTok video link first.");
  }

  const oembed = await fetchTikTokOEmbed(videoUrl);
  const videoId = extractTikTokVideoId(videoUrl);
  const saved = await saveTikTokCoverImage(oembed.thumbnail_url, {
    slug: options.slug?.trim() || undefined,
    videoId,
    userId: options.userId ?? null,
  });

  return {
    image: saved.imagePath,
    imageAlt: buildTikTokCoverAltText(oembed),
    persisted: saved.persisted,
    storagePath: saved.storagePath,
    title: oembed.title,
    authorName: oembed.author_name,
  };
}
