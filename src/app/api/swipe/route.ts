import { NextResponse } from "next/server";
import {
  DuplicateSwipeError,
  ProfileNotFoundError,
  SwipeValidationError,
  processSwipe,
} from "@/lib/matching";
import { swipeRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = swipeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid swipe request payload",
      },
      { status: 400 }
    );
  }

  try {
    const result = await processSwipe({
      profileId: parsed.data.profileId,
      action: parsed.data.action,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof SwipeValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ProfileNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof DuplicateSwipeError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("POST /api/swipe error:", error);
    return NextResponse.json(
      { error: "Unable to process swipe right now" },
      { status: 500 }
    );
  }
}
