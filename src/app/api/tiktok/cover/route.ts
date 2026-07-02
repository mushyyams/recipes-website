import { NextResponse } from "next/server";
import { createSupabaseAuthServerClient } from "@/lib/supabase/server";
import { fetchTikTokCoverFromVideoUrl } from "@/lib/tiktok-oembed";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = body as { url?: string; slug?: string };
  const url = input.url?.trim() ?? "";

  if (!url) {
    return NextResponse.json({ error: "A TikTok video URL is required." }, { status: 400 });
  }

  const authClient = await createSupabaseAuthServerClient();
  let userId: string | null = null;

  if (authClient) {
    const {
      data: { user },
    } = await authClient.auth.getUser();
    userId = user?.id ?? null;
  }

  try {
    const cover = await fetchTikTokCoverFromVideoUrl(url, {
      slug: input.slug,
      userId,
    });
    return NextResponse.json(cover);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not fetch the TikTok cover image.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
