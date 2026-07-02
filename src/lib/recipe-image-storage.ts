import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const RECIPE_IMAGES_BUCKET = "recipe-images";

export function getRecipeImagePublicUrl(storagePath: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }

  const normalizedPath = storagePath.replace(/^\/+/, "");
  return `${baseUrl}/storage/v1/object/public/${RECIPE_IMAGES_BUCKET}/${normalizedPath}`;
}

export function buildDraftImagePath(userId: string, fileName: string): string {
  return `drafts/${userId}/${fileName}`;
}

export function buildTikTokCachePath(fileName: string): string {
  return `tiktok/${fileName}`;
}

export function buildPublishedRecipeImagePath(slug: string, fileName: string): string {
  return `recipes/${slug}/${fileName}`;
}

export function buildUploadImagePath(slug: string | undefined, fileName: string): string {
  if (slug) {
    return `uploads/${slug}/${fileName}`;
  }
  return `uploads/anonymous/${fileName}`;
}

const RECIPE_IMAGES_DIR = path.join(process.cwd(), "public/images/recipes");
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function extensionForContentType(contentType: string): string {
  const normalized = contentType.toLowerCase();
  if (normalized.includes("png")) return ".png";
  if (normalized.includes("webp")) return ".webp";
  return ".jpg";
}

export function sanitizeUploadFileName(
  originalName: string | undefined,
  contentType: string,
  prefix = "cover"
): string {
  const extensionFromName = originalName?.match(/(\.[a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  const extension = extensionFromName || extensionForContentType(contentType);
  return `${prefix}-${randomBytes(4).toString("hex")}${extension}`;
}

export function validateRecipeImageFile(file: Pick<File, "size" | "type">): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Please upload a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  return null;
}

export async function uploadRecipeImage(
  buffer: Buffer,
  storagePath: string,
  contentType: string
): Promise<{ url: string; path: string; persisted: boolean }> {
  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return { url: "", path: storagePath, persisted: false };
  }

  const { error } = await supabase.storage
    .from(RECIPE_IMAGES_BUCKET)
    .upload(storagePath, buffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    return { url: "", path: storagePath, persisted: false };
  }

  return {
    url: getRecipeImagePublicUrl(storagePath),
    path: storagePath,
    persisted: true,
  };
}

/** Copies a draft image into the public recipes folder when a submission is approved. */
export async function promoteDraftImageToRecipe(
  draftUrl: string,
  slug: string,
  fileName: string
): Promise<string | null> {
  const supabase = createSupabaseServiceClient();
  if (!supabase) return null;

  try {
    const response = await fetch(draftUrl);
    if (!response.ok) return null;

    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    const publishedPath = buildPublishedRecipeImagePath(slug, fileName);
    const uploaded = await uploadRecipeImage(buffer, publishedPath, contentType);
    return uploaded.persisted ? uploaded.url : null;
  } catch {
    return null;
  }
}

export async function saveRecipeCoverImage(
  buffer: Buffer,
  contentType: string,
  options: { userId?: string | null; slug?: string; originalName?: string } = {}
): Promise<{ image: string; persisted: boolean; storagePath?: string }> {
  const fileName = sanitizeUploadFileName(options.originalName, contentType);
  const slug = options.slug?.trim() || undefined;
  const storagePath = options.userId
    ? `uploads/${options.userId}/${fileName}`
    : buildUploadImagePath(slug, fileName);

  const uploaded = await uploadRecipeImage(buffer, storagePath, contentType);
  if (uploaded.persisted) {
    return {
      image: uploaded.url,
      persisted: true,
      storagePath: uploaded.path,
    };
  }

  const publicPath = `/images/recipes/${fileName}`;
  const filePath = path.join(RECIPE_IMAGES_DIR, fileName);

  try {
    fs.mkdirSync(RECIPE_IMAGES_DIR, { recursive: true });
    fs.writeFileSync(filePath, buffer);
    return { image: publicPath, persisted: true, storagePath: publicPath };
  } catch {
    return { image: "", persisted: false, storagePath };
  }
}
