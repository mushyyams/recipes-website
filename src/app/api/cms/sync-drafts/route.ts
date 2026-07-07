import { NextResponse } from "next/server";
import { syncCmsDrafts } from "../../../../../scripts/sync-cms-drafts.mjs";

export const dynamic = "force-dynamic";

export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ skipped: true, reason: "production" });
  }

  try {
    const result = syncCmsDrafts();
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Draft sync failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
