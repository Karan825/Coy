import { NextResponse } from "next/server";
import { getMutualMatches } from "@/lib/matching";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const matches = await getMutualMatches();
    return NextResponse.json({ matches }, { status: 200 });
  } catch (error) {
    console.error("GET /api/matches error:", error);
    return NextResponse.json(
      { error: "Unable to load matches right now" },
      { status: 500 }
    );
  }
}
