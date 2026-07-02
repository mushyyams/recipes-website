import { NextResponse } from "next/server";
import { createSupabaseAuthServerClient } from "@/lib/supabase/server";
import {
  saveRecipeCoverImage,
  validateRecipeImageFile,
} from "@/lib/recipe-image-storage";

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  const file = formData.get("file");
  const slug = formData.get("slug");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }

  const validationError = validateRecipeImageFile(file);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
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
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveRecipeCoverImage(buffer, file.type, {
      userId,
      slug: typeof slug === "string" ? slug : undefined,
      originalName: file.name,
    });

    if (!saved.image) {
      return NextResponse.json(
        { error: "Could not save the uploaded image." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      image: saved.image,
      persisted: saved.persisted,
      storagePath: saved.storagePath,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not upload the image. Please try again." },
      { status: 500 }
    );
  }
}
