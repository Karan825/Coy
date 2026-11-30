import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { createTestDb, type TestDbContext } from "./helpers/testDb";
import { INCOMING_LIKE_PROFILE_IDS, seedDatabase } from "@/lib/seed";
import type { FeedResponse, MatchesResponse, SwipeResponse } from "@/types";

const dbHolder = vi.hoisted(() => ({
  client: null as PrismaClient | null,
}));

vi.mock("@/lib/db", () => ({
  get prisma() {
    if (!dbHolder.client) {
      throw new Error("Test Prisma client not initialized");
    }
    return dbHolder.client;
  },
  ensureServerlessDbReady: async () => {},
}));

import { GET as getFeed } from "@/app/api/feed/route";
import { POST as loopFeed } from "@/app/api/feed/loop/route";
import { POST as postSwipe } from "@/app/api/swipe/route";
import { GET as getMatches } from "@/app/api/matches/route";

describe("API Route Handlers", () => {
  let ctx: TestDbContext;

  beforeAll(() => {
    ctx = createTestDb("api-routes");
    dbHolder.client = ctx.prisma;
  });

  beforeEach(async () => {
    await seedDatabase(ctx.prisma, { reset: true });
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  it("GET /api/feed returns seeded profiles without private like fields", async () => {
    const res = await getFeed();
    expect(res.status).toBe(200);

    const data = (await res.json()) as FeedResponse;
    expect(data.profiles.length).toBeGreaterThanOrEqual(30);
    expect(JSON.stringify(data)).not.toContain("incomingLikes");
  });

  it("POST /api/swipe validates input with Zod and returns 400 on invalid action or payload", async () => {
    const badActionReq = new Request("http://localhost/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId: "profile_01", action: "SUPERLIKE" }),
    });
    const badActionRes = await postSwipe(badActionReq);
    expect(badActionRes.status).toBe(400);

    const badJsonReq = new Request("http://localhost/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{broken-json",
    });
    const badJsonRes = await postSwipe(badJsonReq);
    expect(badJsonRes.status).toBe(400);
  });

  it("POST /api/swipe returns 404 for unknown profileId", async () => {
    const req = new Request("http://localhost/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId: "unknown_999", action: "LIKE" }),
    });

    const res = await postSwipe(req);
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("Profile not found");
  });

  it("POST /api/swipe enforces privacy on non-mutual LIKE, PASS, and duplicate 409", async () => {
    // Non-mutual LIKE
    const likeRes = await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "profile_01", action: "LIKE" }),
      })
    );
    expect(likeRes.status).toBe(200);
    const likeData = (await likeRes.json()) as SwipeResponse;
    expect(likeData).toEqual({ success: true, matched: false });

    // Duplicate swipe returns 409 without leaking incoming likes
    const dupRes = await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "profile_01", action: "PASS" }),
      })
    );
    expect(dupRes.status).toBe(409);

    // PASS on an admirer returns matched: false and removes from feed
    const admirerId = INCOMING_LIKE_PROFILE_IDS[0];
    const passRes = await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: admirerId, action: "PASS" }),
      })
    );
    expect(passRes.status).toBe(200);
    expect(await passRes.json()).toEqual({ success: true, matched: false });

    // Matches endpoint still empty
    const matchesRes = await getMatches();
    expect(matchesRes.status).toBe(200);
    expect((await matchesRes.json()) as MatchesResponse).toEqual({ matches: [] });
  });

  it("POST /api/swipe creates a match on mutual LIKE and GET /api/matches returns it", async () => {
    const mutualId = INCOMING_LIKE_PROFILE_IDS[2];

    const swipeRes = await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: mutualId, action: "LIKE" }),
      })
    );
    expect(swipeRes.status).toBe(200);
    const swipeBody = (await swipeRes.json()) as SwipeResponse;
    expect(swipeBody.success).toBe(true);
    expect(swipeBody.matched).toBe(true);
    expect(swipeBody.match?.profile.id).toBe(mutualId);

    const matchesRes = await getMatches();
    expect(matchesRes.status).toBe(200);
    const matchesBody = (await matchesRes.json()) as MatchesResponse;
    expect(matchesBody.matches).toHaveLength(1);
    expect(matchesBody.matches[0]?.profile.id).toBe(mutualId);

    // Feed no longer includes matched profile
    const feedRes = await getFeed();
    const feedBody = (await feedRes.json()) as FeedResponse;
    expect(feedBody.profiles.some((p) => p.id === mutualId)).toBe(false);
  });

  it("POST /api/feed/loop re-queues non-matched profiles while preserving existing mutual matches", async () => {
    const mutualId = INCOMING_LIKE_PROFILE_IDS[0];
    await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "profile_01", action: "PASS" }),
      })
    );
    await postSwipe(
      new Request("http://localhost/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: mutualId, action: "LIKE" }),
      })
    );

    const loopRes = await loopFeed();
    expect(loopRes.status).toBe(200);
    const loopBody = (await loopRes.json()) as FeedResponse;
    expect(loopBody.profiles.some((p) => p.id === "profile_01")).toBe(true);
    expect(loopBody.profiles.some((p) => p.id === mutualId)).toBe(false);

    const matchesRes = await getMatches();
    const matchesBody = (await matchesRes.json()) as MatchesResponse;
    expect(matchesBody.matches).toHaveLength(1);
    expect(matchesBody.matches[0]?.profile.id).toBe(mutualId);
  });
});
