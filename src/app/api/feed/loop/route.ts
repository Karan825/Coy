import { NextResponse } from "next/server";
import { loopDiscoveryQueue } from "@/lib/matching";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const profiles = await loopDiscoveryQueue();
    return NextResponse.json({ profiles }, { status: 200 });
  } catch (error) {
    console.error("POST /api/feed/loop error:", error);
    return NextResponse.json(
      { error: "Unable to reload discovery queue right now" },
      { status: 500 }
    );
  }
}
