import { Prisma, type PrismaClient } from "@prisma/client";
import { CURRENT_USER_ID } from "./constants";
import { ensureServerlessDbReady, prisma } from "./db";
import { parseInterests } from "./validation";
import type {
  CurrentUserSummary,
  MatchRecord,
  PublicProfile,
  SwipeActionType,
  SwipeResponse,
} from "@/types";

export class SwipeValidationError extends Error {
  readonly statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "SwipeValidationError";
  }
}

export class ProfileNotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message = "Profile not found") {
    super(message);
    this.name = "ProfileNotFoundError";
  }
}

export class DuplicateSwipeError extends Error {
  readonly statusCode = 409;
  constructor(message = "You have already swiped on this profile") {
    super(message);
    this.name = "DuplicateSwipeError";
  }
}

type ProfileRow = {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  interests: string;
};

function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photoUrl: row.photoUrl,
    bio: row.bio,
    city: row.city,
    interests: parseInterests(row.interests),
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function getCurrentUser(
  userId: string = CURRENT_USER_ID,
  db: PrismaClient = prisma
): Promise<CurrentUserSummary | null> {
  await ensureServerlessDbReady(db);
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      age: true,
      photoUrl: true,
      city: true,
    },
  });

  return user;
}

export async function getFeedProfiles(
  userId: string = CURRENT_USER_ID,
  db: PrismaClient = prisma
): Promise<PublicProfile[]> {
  await ensureServerlessDbReady(db);
  const profiles = await db.profile.findMany({
    where: {
      id: { not: userId },
      swipes: {
        none: {
          swiperId: userId,
        },
      },
    },
    select: {
      id: true,
      name: true,
      age: true,
      photoUrl: true,
      bio: true,
      city: true,
      interests: true,
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  return profiles.map(toPublicProfile);
}

export async function processSwipe(
  params: {
    userId?: string;
    profileId: string;
    action: SwipeActionType;
  },
  db: PrismaClient = prisma
): Promise<SwipeResponse> {
  await ensureServerlessDbReady(db);
  const userId = params.userId ?? CURRENT_USER_ID;
  const { profileId, action } = params;

  if (profileId === userId) {
    throw new SwipeValidationError("Cannot swipe on your own profile");
  }

  try {
    return await db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) {
        throw new SwipeValidationError("Active user session is invalid");
      }

      const profile = await tx.profile.findUnique({
        where: { id: profileId },
        select: {
          id: true,
          name: true,
          age: true,
          photoUrl: true,
          bio: true,
          city: true,
          interests: true,
        },
      });

      if (!profile) {
        throw new ProfileNotFoundError("Profile not found");
      }

      await tx.swipe.create({
        data: {
          swiperId: userId,
          swipedProfileId: profileId,
          action,
        },
      });

      if (action === "PASS") {
        return {
          success: true,
          matched: false,
        };
      }

      const incomingLike = await tx.incomingLike.findUnique({
        where: {
          fromProfileId_toUserId: {
            fromProfileId: profileId,
            toUserId: userId,
          },
        },
        select: { id: true },
      });

      if (!incomingLike) {
        return {
          success: true,
          matched: false,
        };
      }

      const match = await tx.match.upsert({
        where: {
          userId_matchedProfileId: {
            userId,
            matchedProfileId: profileId,
          },
        },
        update: {},
        create: {
          userId,
          matchedProfileId: profileId,
        },
        select: {
          id: true,
          createdAt: true,
        },
      });

      return {
        success: true,
        matched: true,
        match: {
          id: match.id,
          matchedAt: match.createdAt.toISOString(),
          profile: toPublicProfile(profile),
        },
      };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateSwipeError("You have already swiped on this profile");
    }
    throw error;
  }
}

export async function getMutualMatches(
  userId: string = CURRENT_USER_ID,
  db: PrismaClient = prisma
): Promise<MatchRecord[]> {
  await ensureServerlessDbReady(db);
  const matches = await db.match.findMany({
    where: {
      userId,
      matchedProfile: {
        swipes: {
          some: {
            swiperId: userId,
            action: "LIKE",
          },
        },
        incomingLikes: {
          some: {
            toUserId: userId,
          },
        },
      },
    },
    select: {
      id: true,
      createdAt: true,
      matchedProfile: {
        select: {
          id: true,
          name: true,
          age: true,
          photoUrl: true,
          bio: true,
          city: true,
          interests: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  return matches.map((match) => ({
    id: match.id,
    matchedAt: match.createdAt.toISOString(),
    profile: toPublicProfile(match.matchedProfile),
  }));
}

export async function loopDiscoveryQueue(
  userId: string = CURRENT_USER_ID,
  db: PrismaClient = prisma
): Promise<PublicProfile[]> {
  await ensureServerlessDbReady(db);

  await db.$transaction(async (tx) => {
    const existingMatches = await tx.match.findMany({
      where: { userId },
      select: { matchedProfileId: true },
    });
    const matchedIds = existingMatches.map((m) => m.matchedProfileId);

    await tx.swipe.deleteMany({
      where: {
        swiperId: userId,
        ...(matchedIds.length > 0
          ? { swipedProfileId: { notIn: matchedIds } }
          : {}),
      },
    });

    // If every single profile is already matched, allow full replay by clearing swipes
    const remainingCount = await tx.profile.count({
      where: {
        id: { not: userId },
        swipes: { none: { swiperId: userId } },
      },
    });
    if (remainingCount === 0) {
      await tx.match.deleteMany({ where: { userId } });
      await tx.swipe.deleteMany({ where: { swiperId: userId } });
    }
  });

  return getFeedProfiles(userId, db);
}
