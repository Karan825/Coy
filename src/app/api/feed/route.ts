import { NextResponse } from "next/server";
import { getFeedProfiles } from "@/lib/matching";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profiles = await getFeedProfiles();
    return NextResponse.json({ profiles }, { status: 200 });
  } catch (error) {
    console.error("GET /api/feed error:", error);
    return NextResponse.json(
      { error: "Unable to load discovery feed right now" },
      { status: 500 }
    );
  }
}
