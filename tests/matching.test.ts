import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { CURRENT_USER_ID } from "@/lib/constants";
import {
  DuplicateSwipeError,
  ProfileNotFoundError,
  SwipeValidationError,
  getFeedProfiles,
  getMutualMatches,
  processSwipe,
} from "@/lib/matching";
import {
  INCOMING_LIKE_PROFILE_IDS,
  SEED_PROFILES,
  seedDatabase,
} from "@/lib/seed";
import { createTestDb, type TestDbContext } from "./helpers/testDb";

describe("Matching & Discovery Service", () => {
  let ctx: TestDbContext;

  beforeAll(() => {
    ctx = createTestDb("matching-unit");
  });

  beforeEach(async () => {
    await seedDatabase(ctx.prisma, { reset: true });
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  describe("Feed queries", () => {
    it("initially returns all eligible seeded profiles (>= 30)", async () => {
      const feed = await getFeedProfiles(CURRENT_USER_ID, ctx.prisma);
      expect(feed.length).toBe(SEED_PROFILES.length);
      expect(feed.length).toBeGreaterThanOrEqual(30);
    });

    it("excludes previously liked profiles", async () => {
      await processSwipe(
        { profileId: "profile_01", action: "LIKE" },
        ctx.prisma
      );

      const feed = await getFeedProfiles(CURRENT_USER_ID, ctx.prisma);
      expect(feed).toHaveLength(SEED_PROFILES.length - 1);
      expect(feed.some((p) => p.id === "profile_01")).toBe(false);
    });

    it("excludes previously passed profiles", async () => {
      await processSwipe(
        { profileId: "profile_02", action: "PASS" },
        ctx.prisma
      );

      const feed = await getFeedProfiles(CURRENT_USER_ID, ctx.prisma);
      expect(feed).toHaveLength(SEED_PROFILES.length - 1);
      expect(feed.some((p) => p.id === "profile_02")).toBe(false);
    });

    it("returns an empty array when all profiles are exhausted", async () => {
      for (const profile of SEED_PROFILES) {
        await processSwipe(
          { profileId: profile.id, action: "PASS" },
          ctx.prisma
        );
      }

      const feed = await getFeedProfiles(CURRENT_USER_ID, ctx.prisma);
      expect(feed).toEqual([]);
    });

    it("does not expose incoming like information in feed profiles", async () => {
      const feed = await getFeedProfiles(CURRENT_USER_ID, ctx.prisma);
      for (const profile of feed) {
        expect(Object.keys(profile).sort()).toEqual([
          "age",
          "bio",
          "city",
          "id",
          "interests",
          "name",
          "photoUrl",
        ]);
        const serialized = JSON.stringify(profile);
        expect(serialized).not.toContain("incomingLike");
        expect(serialized).not.toContain("hasLiked");
        expect(serialized).not.toContain("likedMe");
      }
    });
  });

  describe("Swipe & Mutual Matching logic", () => {
    it("records a LIKE without creating a match when not mutual", async () => {
      const nonMutualId = "profile_01";
      expect(INCOMING_LIKE_PROFILE_IDS).not.toContain(nonMutualId);

      const result = await processSwipe(
        { profileId: nonMutualId, action: "LIKE" },
        ctx.prisma
      );

      expect(result).toEqual({ success: true, matched: false });

      const swipe = await ctx.prisma.swipe.findUnique({
        where: {
          swiperId_swipedProfileId: {
            swiperId: CURRENT_USER_ID,
            swipedProfileId: nonMutualId,
          },
        },
      });
      expect(swipe?.action).toBe("LIKE");

      const matches = await getMutualMatches(CURRENT_USER_ID, ctx.prisma);
      expect(matches).toEqual([]);
    });

    it("records a PASS and never creates a match, even if the other profile liked the user", async () => {
      const admirerId = INCOMING_LIKE_PROFILE_IDS[0];
      const result = await processSwipe(
        { profileId: admirerId, action: "PASS" },
        ctx.prisma
      );

      expect(result).toEqual({ success: true, matched: false });

      const swipe = await ctx.prisma.swipe.findUnique({
        where: {
          swiperId_swipedProfileId: {
            swiperId: CURRENT_USER_ID,
            swipedProfileId: admirerId,
          },
        },
      });
      expect(swipe?.action).toBe("PASS");

      const matches = await getMutualMatches(CURRENT_USER_ID, ctx.prisma);
      expect(matches).toEqual([]);
    });

    it("creates a mutual match when liking a profile that already liked the user", async () => {
      const admirerId = INCOMING_LIKE_PROFILE_IDS[0];
      const result = await processSwipe(
        { profileId: admirerId, action: "LIKE" },
        ctx.prisma
      );

      expect(result.success).toBe(true);
      expect(result.matched).toBe(true);
      expect(result.match?.profile.id).toBe(admirerId);

      const matches = await getMutualMatches(CURRENT_USER_ID, ctx.prisma);
      expect(matches).toHaveLength(1);
      expect(matches[0]?.profile.id).toBe(admirerId);
    });

    it("prevents duplicate swipes on the same profile", async () => {
      const targetId = INCOMING_LIKE_PROFILE_IDS[0];
      await processSwipe({ profileId: targetId, action: "LIKE" }, ctx.prisma);

      await expect(
        processSwipe({ profileId: targetId, action: "LIKE" }, ctx.prisma)
      ).rejects.toBeInstanceOf(DuplicateSwipeError);

      await expect(
        processSwipe({ profileId: targetId, action: "PASS" }, ctx.prisma)
      ).rejects.toBeInstanceOf(DuplicateSwipeError);

      const swipeCount = await ctx.prisma.swipe.count({
        where: { swiperId: CURRENT_USER_ID, swipedProfileId: targetId },
      });
      const matchCount = await ctx.prisma.match.count({
        where: { userId: CURRENT_USER_ID, matchedProfileId: targetId },
      });
      expect(swipeCount).toBe(1);
      expect(matchCount).toBe(1);
    });

    it("handles concurrent swipe requests safely without creating duplicate swipes or matches", async () => {
      const admirerId = INCOMING_LIKE_PROFILE_IDS[1];

      const outcomes = await Promise.allSettled([
        processSwipe({ profileId: admirerId, action: "LIKE" }, ctx.prisma),
        processSwipe({ profileId: admirerId, action: "LIKE" }, ctx.prisma),
      ]);

      const fulfilled = outcomes.filter((o) => o.status === "fulfilled");
      const rejected = outcomes.filter((o) => o.status === "rejected");

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0].status === "rejected" && rejected[0].reason).toBeInstanceOf(
        DuplicateSwipeError
      );

      const matchCount = await ctx.prisma.match.count({
        where: { userId: CURRENT_USER_ID, matchedProfileId: admirerId },
      });
      expect(matchCount).toBe(1);
    });

    it("rejects non-existent profile IDs and self-referential swipes", async () => {
      await expect(
        processSwipe(
          { profileId: "profile_does_not_exist", action: "LIKE" },
          ctx.prisma
        )
      ).rejects.toBeInstanceOf(ProfileNotFoundError);

      await expect(
        processSwipe(
          { profileId: CURRENT_USER_ID, action: "LIKE" },
          ctx.prisma
        )
      ).rejects.toBeInstanceOf(SwipeValidationError);
    });
  });

  describe("Matches & Persistence", () => {
    it("returns only mutual matches and never exposes non-mutual incoming likes", async () => {
      const incomingCount = await ctx.prisma.incomingLike.count();
      expect(incomingCount).toBeGreaterThanOrEqual(8);

      // Before user likes anyone back, matches must be completely empty
      expect(await getMutualMatches(CURRENT_USER_ID, ctx.prisma)).toEqual([]);

      // Like one non-mutual and two mutual profiles
      await processSwipe(
        { profileId: "profile_01", action: "LIKE" },
        ctx.prisma
      );
      await processSwipe(
        { profileId: INCOMING_LIKE_PROFILE_IDS[0], action: "LIKE" },
        ctx.prisma
      );
      await processSwipe(
        { profileId: INCOMING_LIKE_PROFILE_IDS[1], action: "LIKE" },
        ctx.prisma
      );

      const matches = await getMutualMatches(CURRENT_USER_ID, ctx.prisma);
      expect(matches).toHaveLength(2);
      const matchedIds = matches.map((m) => m.profile.id);
      expect(matchedIds).toContain(INCOMING_LIKE_PROFILE_IDS[0]);
      expect(matchedIds).toContain(INCOMING_LIKE_PROFILE_IDS[1]);
      expect(matchedIds).not.toContain("profile_01");
    });

    it("persists swipes and matches across database reconnection", async () => {
      const admirerId = INCOMING_LIKE_PROFILE_IDS[0];
      await processSwipe({ profileId: "profile_01", action: "PASS" }, ctx.prisma);
      await processSwipe({ profileId: admirerId, action: "LIKE" }, ctx.prisma);

      // Simulate application restart / fresh Prisma client connection
      const reconnectedClient = new PrismaClient({
        datasources: { db: { url: ctx.dbUrl } },
      });

      try {
        const feed = await getFeedProfiles(CURRENT_USER_ID, reconnectedClient);
        expect(feed.some((p) => p.id === "profile_01")).toBe(false);
        expect(feed.some((p) => p.id === admirerId)).toBe(false);

        const matches = await getMutualMatches(
          CURRENT_USER_ID,
          reconnectedClient
        );
        expect(matches).toHaveLength(1);
        expect(matches[0]?.profile.id).toBe(admirerId);
      } finally {
        await reconnectedClient.$disconnect();
      }
    });
  });
});
