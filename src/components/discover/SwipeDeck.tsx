"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "framer-motion";
import {
  AlertCircle,
  Heart,
  MapPin,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "./ProfileCard";
import { MatchCelebrationModal } from "./MatchCelebrationModal";
import type {
  CurrentUserSummary,
  FeedResponse,
  MatchesResponse,
  PublicProfile,
  SwipeActionType,
  SwipeMatchSummary,
  SwipeResponse,
} from "@/types";

interface SwipeDeckProps {
  currentUser: CurrentUserSummary;
}

const SWIPE_OFFSET_THRESHOLD = 80;
const SWIPE_VELOCITY_THRESHOLD = 360;

interface StackCardItemProps {
  profile: PublicProfile;
  stackIndex: number;
  totalVisible: number;
  isTop: boolean;
  isFlipped: boolean;
  isModalOpen: boolean;
  sharedDragX: MotionValue<number>;
  onFlipChange: (flipped: boolean) => void;
  onSwipe: (
    profile: PublicProfile,
    action: SwipeActionType,
    velocity: number
  ) => void;
}

function StackCardItem({
  profile,
  stackIndex,
  totalVisible,
  isTop,
  isFlipped,
  isModalOpen,
  sharedDragX,
  onFlipChange,
  onSwipe,
}: StackCardItemProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [16, 82], [0, 1]);
  const passOpacity = useTransform(x, [-82, -16], [1, 0]);
  const likeTintOpacity = useTransform(x, [0, 140], [0, 0.12]);
  const passTintOpacity = useTransform(x, [-140, 0], [0.12, 0]);

  useMotionValueEvent(x, "change", (latest) => {
    if (isTop) {
      sharedDragX.set(latest);
    }
  });

  useEffect(() => {
    if (isTop) {
      sharedDragX.set(x.get());
    }
  }, [isTop, sharedDragX, x]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!isTop || isFlipped || isModalOpen) {
      return;
    }

    if (
      info.offset.x > SWIPE_OFFSET_THRESHOLD ||
      info.velocity.x > SWIPE_VELOCITY_THRESHOLD
    ) {
      onSwipe(profile, "LIKE", info.velocity.x);
      return;
    }

    if (
      info.offset.x < -SWIPE_OFFSET_THRESHOLD ||
      info.velocity.x < -SWIPE_VELOCITY_THRESHOLD
    ) {
      onSwipe(profile, "PASS", info.velocity.x);
      return;
    }

    sharedDragX.set(0);
  };

  // Pure 2D layered stack with opaque cards (opacity: 1) so images never bleed through or superimpose
  const targetScale = 1 - stackIndex * 0.045;
  const targetY = stackIndex * 11;

  const cardVariants = {
    enter: {
      scale: 0.9,
      y: 28,
      opacity: 1,
    },
    stack: {
      scale: targetScale,
      y: targetY,
      opacity: 1,
    },
    exit: (meta?: { dir: 1 | -1; velocity: number }) => {
      const dir = meta?.dir ?? 1;
      return {
        x: dir * 460,
        y: 20,
        rotate: dir * 16,
        opacity: 0,
        zIndex: 50,
        transition: {
          x: {
            type: "spring" as const,
            stiffness: 360,
            damping: 32,
            velocity: meta?.velocity ?? 0,
          },
          y: {
            type: "spring" as const,
            stiffness: 360,
            damping: 32,
          },
          rotate: {
            type: "spring" as const,
            stiffness: 360,
            damping: 32,
          },
          opacity: { duration: 0.14, delay: 0.12 },
        },
      };
    },
  };

  return (
    <motion.div
      style={{
        x,
        rotate,
        zIndex: (totalVisible - stackIndex) * 10,
        isolation: "isolate",
      }}
      variants={cardVariants}
      initial="enter"
      animate="stack"
      exit="exit"
      transition={{
        type: "spring",
        stiffness: 340,
        damping: 28,
      }}
      drag={isTop && !isFlipped && !isModalOpen ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.78}
      dragMomentum={false}
      onDragEnd={isTop ? handleDragEnd : undefined}
      whileDrag={isTop ? { scale: 1.03, cursor: "grabbing" } : undefined}
      className={`absolute inset-0 will-change-transform ${
        isTop
          ? isFlipped
            ? "pointer-events-auto"
            : "cursor-grab touch-pan-y pointer-events-auto"
          : "pointer-events-none"
      }`}
    >
      <ProfileCard
        profile={profile}
        isBackground={!isTop}
        isFlipped={isTop ? isFlipped : false}
        onFlipChange={isTop ? onFlipChange : undefined}
        likeOpacity={isTop ? likeOpacity : undefined}
        passOpacity={isTop ? passOpacity : undefined}
        likeTintOpacity={isTop ? likeTintOpacity : undefined}
        passTintOpacity={isTop ? passTintOpacity : undefined}
      />
    </motion.div>
  );
}

export function SwipeDeck({ currentUser }: SwipeDeckProps) {
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [matchCount, setMatchCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLooping, setIsLooping] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loopNotice, setLoopNotice] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeMatch, setActiveMatch] = useState<SwipeMatchSummary | null>(null);

  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const exitCustomRef = useRef<{ dir: 1 | -1; velocity: number }>({
    dir: 1,
    velocity: 0,
  });

  const sharedDragX = useMotionValue(0);
  const likeBtnScale = useTransform(sharedDragX, [0, 120], [1, 1.14]);
  const passBtnScale = useTransform(sharedDragX, [-120, 0], [1.14, 1]);
  const likeBtnOpacity = useTransform(sharedDragX, [-120, 0], [0.45, 1]);
  const passBtnOpacity = useTransform(sharedDragX, [0, 120], [1, 0.45]);

  const triggerQueueLoop = useCallback(async () => {
    setIsLooping(true);
    try {
      const res = await fetch("/api/feed/loop", {
        method: "POST",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not loop discovery queue.");
      }
      const data = (await res.json()) as FeedResponse;
      setProfiles(data.profiles);
      setIsFlipped(false);
      sharedDragX.set(0);
      setLoopNotice("Starting a fresh loop through profiles");

      const matchesRes = await fetch("/api/matches", { cache: "no-store" });
      if (matchesRes.ok) {
        const matchesData = (await matchesRes.json()) as MatchesResponse;
        setMatchCount(matchesData.matches.length);
      }
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to reload discovery queue."
      );
    } finally {
      setIsLooping(false);
    }
  }, [sharedDragX]);

  const fetchDiscoveryState = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [feedRes, matchesRes] = await Promise.all([
        fetch("/api/feed", { cache: "no-store" }),
        fetch("/api/matches", { cache: "no-store" }),
      ]);

      if (!feedRes.ok) {
        const errBody = (await feedRes.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || "Failed to load discovery feed.");
      }

      const feedData = (await feedRes.json()) as FeedResponse;

      if (matchesRes.ok) {
        const matchesData = (await matchesRes.json()) as MatchesResponse;
        setMatchCount(matchesData.matches.length);
      }

      if (feedData.profiles.length === 0) {
        await triggerQueueLoop();
      } else {
        setProfiles(feedData.profiles);
      }
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading profiles."
      );
    } finally {
      setIsLoading(false);
    }
  }, [triggerQueueLoop]);

  useEffect(() => {
    void fetchDiscoveryState();
  }, [fetchDiscoveryState]);

  useEffect(() => {
    if (!loopNotice) return;
    const timer = window.setTimeout(() => setLoopNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [loopNotice]);

  const activeProfile = profiles[0] ?? null;

  const commitSwipe = useCallback(
    async (
      targetProfile: PublicProfile,
      action: SwipeActionType,
      releaseVelocity = 0
    ) => {
      if (activeMatch || inFlightIdsRef.current.has(targetProfile.id)) {
        return;
      }

      const dir: 1 | -1 = action === "LIKE" ? 1 : -1;
      inFlightIdsRef.current.add(targetProfile.id);
      exitCustomRef.current = { dir, velocity: releaseVelocity };
      setActionError(null);
      setIsFlipped(false);
      sharedDragX.set(0);

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(action === "LIKE" ? 12 : 7);
      }

      const remainingCount = profiles.filter(
        (item) => item.id !== targetProfile.id
      ).length;

      setProfiles((prev) =>
        prev.filter((item) => item.id !== targetProfile.id)
      );

      try {
        const response = await fetch("/api/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profileId: targetProfile.id,
            action,
          }),
        });

        if (response.status === 409) {
          if (remainingCount === 0) {
            await triggerQueueLoop();
          }
          return;
        }

        if (!response.ok) {
          const errData = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(
            errData.error || "Could not record your response. Please try again."
          );
        }

        const result = (await response.json()) as SwipeResponse;

        if (result.matched && result.match) {
          setMatchCount((count) => count + 1);
          setActiveMatch(result.match);
        }

        if (remainingCount === 0) {
          await triggerQueueLoop();
        }
      } catch (error) {
        setProfiles((prev) => {
          if (prev.some((p) => p.id === targetProfile.id)) return prev;
          return [targetProfile, ...prev];
        });
        setActionError(
          error instanceof Error
            ? error.message
            : "Network error. Please try again."
        );
      } finally {
        inFlightIdsRef.current.delete(targetProfile.id);
      }
    },
    [activeMatch, profiles, sharedDragX, triggerQueueLoop]
  );

  // Desktop keyboard shortcuts: Left Arrow = Pass, Right Arrow = Like, Escape = Unflip
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key === "Escape" && isFlipped) {
        setIsFlipped(false);
        return;
      }
      if (!activeProfile || activeMatch || isLoading || isFlipped) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void commitSwipe(activeProfile, "PASS");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        void commitSwipe(activeProfile, "LIKE");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeMatch, activeProfile, commitSwipe, isFlipped, isLoading]);

  const visibleStack = profiles.slice(0, 3);

  return (
    <AppShell matchCount={matchCount} lockViewport>
      <div className="mx-auto flex h-full w-full max-w-4xl flex-1 flex-col items-center justify-center overflow-hidden">
        {/* Loop Notice Pill */}
        {loopNotice && (
          <div
            role="status"
            className="mb-2.5 flex items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-white px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--accent-like)]" />
            {loopNotice}
          </div>
        )}

        {/* Inline Error Feedback */}
        {actionError && (
          <div
            role="alert"
            className="mb-2.5 flex w-full max-w-[360px] items-center justify-between gap-2 rounded-2xl border border-[#f5c7ce] bg-[#fdecef] px-3.5 py-2 text-xs font-medium text-[#9f1d32]"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {actionError}
            </span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="rounded-full p-1 hover:bg-black/5"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {(isLoading || isLooping) && (
          <div className="flex w-full max-w-[350px] flex-col gap-4">
            <div
              style={{ height: "clamp(340px, 54dvh, 445px)" }}
              className="w-full animate-pulse rounded-[28px] border border-[var(--border-hairline)] bg-[#ebe4da]"
              aria-label="Loading profiles"
            />
            <div className="h-14 w-full animate-pulse rounded-2xl border border-[var(--border-hairline)] bg-white" />
          </div>
        )}

        {/* Initial Load Error */}
        {!isLoading && !isLooping && loadError && (
          <div className="flex w-full max-w-[350px] flex-col items-center rounded-[28px] border border-[var(--border-hairline)] bg-white px-6 py-12 text-center shadow-sm">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#fdecef] text-[var(--accent-like)]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Unable to load feed
            </h2>
            <p className="mt-1.5 max-w-[28ch] text-sm text-[var(--text-secondary)]">
              {loadError}
            </p>
            <Button
              type="button"
              onClick={() => void fetchDiscoveryState()}
              className="mt-5"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </div>
        )}

        {/* Active Card Stage */}
        {!isLoading && !isLooping && !loadError && activeProfile && (
          <div className="flex w-full flex-col items-center">
            {/* Row: [Pass] [Framed Photo Stack] [Like] */}
            <div className="flex w-full items-center justify-center md:gap-9 lg:gap-12">
              {/* Desktop Left Pass Button */}
              <div className="hidden flex-col items-center gap-2 md:flex">
                <motion.button
                  type="button"
                  aria-label={`Pass on ${activeProfile.name}`}
                  disabled={Boolean(activeMatch)}
                  onClick={() => void commitSwipe(activeProfile, "PASS")}
                  style={{ scale: passBtnScale, opacity: passBtnOpacity }}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.91 }}
                  className="flex h-15 w-15 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white text-[#4b5563] shadow-[0_10px_28px_-6px_rgba(22,20,26,0.14)] transition-colors hover:border-[#b9d8c7] hover:bg-[var(--accent-pass-soft)] hover:text-[var(--accent-pass)] disabled:pointer-events-none disabled:opacity-50"
                >
                  <X className="h-6.5 w-6.5" strokeWidth={2.4} />
                </motion.button>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Pass{" "}
                  <kbd className="ml-0.5 rounded border border-[var(--border-hairline)] bg-white px-1 py-0.2 font-mono text-[10px]">
                    ←
                  </kbd>
                </span>
              </div>

              {/* Clean Photo Card Stack */}
              <div
                style={{ height: "clamp(340px, 54dvh, 445px)" }}
                className="relative w-full max-w-[350px] shrink-0"
              >
                <AnimatePresence
                  initial={false}
                  custom={exitCustomRef.current}
                >
                  {visibleStack
                    .slice()
                    .reverse()
                    .map((profile) => {
                      const stackIndex = visibleStack.findIndex(
                        (p) => p.id === profile.id
                      );
                      return (
                        <StackCardItem
                          key={profile.id}
                          profile={profile}
                          stackIndex={stackIndex}
                          totalVisible={visibleStack.length}
                          isTop={stackIndex === 0}
                          isFlipped={isFlipped}
                          isModalOpen={Boolean(activeMatch)}
                          sharedDragX={sharedDragX}
                          onFlipChange={setIsFlipped}
                          onSwipe={commitSwipe}
                        />
                      );
                    })}
                </AnimatePresence>
              </div>

              {/* Desktop Right Like Button */}
              <div className="hidden flex-col items-center gap-2 md:flex">
                <motion.button
                  type="button"
                  aria-label={`Like ${activeProfile.name}`}
                  disabled={Boolean(activeMatch)}
                  onClick={() => void commitSwipe(activeProfile, "LIKE")}
                  style={{ scale: likeBtnScale, opacity: likeBtnOpacity }}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.91 }}
                  className="flex h-15 w-15 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-like)] text-white shadow-[0_12px_28px_-6px_rgba(232,74,95,0.5)] transition-colors hover:bg-[var(--accent-like-hover)] disabled:pointer-events-none disabled:opacity-50"
                >
                  <Heart className="h-6.5 w-6.5 fill-white" strokeWidth={2.2} />
                </motion.button>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Like{" "}
                  <kbd className="ml-0.5 rounded border border-[var(--border-hairline)] bg-white px-1 py-0.2 font-mono text-[10px]">
                    →
                  </kbd>
                </span>
              </div>
            </div>

            {/* Detached Floating Name & Location Plate below the Photo (never attached to the photo) */}
            <div className="mt-5 w-full max-w-[350px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeProfile.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-white px-5 py-3 shadow-[0_10px_28px_-10px_rgba(22,20,26,0.09)]"
                >
                  <div className="min-w-0">
                    <h2 className="font-display truncate text-[20px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
                      {activeProfile.name}
                      <span className="ml-1.5 font-medium text-[var(--text-secondary)]">
                        {activeProfile.age}
                      </span>
                    </h2>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-like)]" />
                    {activeProfile.city}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Mobile Action Controls directly below Name & Location plate */}
            <div className="mt-3.5 flex items-center justify-center gap-8 md:hidden">
              <motion.button
                type="button"
                aria-label={`Pass on ${activeProfile.name}`}
                disabled={Boolean(activeMatch)}
                onClick={() => void commitSwipe(activeProfile, "PASS")}
                style={{ scale: passBtnScale, opacity: passBtnOpacity }}
                whileTap={{ scale: 0.91 }}
                className="flex h-13 w-13 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white text-[#4b5563] shadow-[0_8px_22px_-6px_rgba(22,20,26,0.12)] transition-colors active:bg-[var(--accent-pass-soft)] disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="h-6 w-6" strokeWidth={2.4} />
              </motion.button>

              <motion.button
                type="button"
                aria-label={`Like ${activeProfile.name}`}
                disabled={Boolean(activeMatch)}
                onClick={() => void commitSwipe(activeProfile, "LIKE")}
                style={{ scale: likeBtnScale, opacity: likeBtnOpacity }}
                whileTap={{ scale: 0.91 }}
                className="flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-like)] text-white shadow-[0_10px_24px_-6px_rgba(232,74,95,0.48)] transition-colors active:bg-[var(--accent-like-hover)] disabled:pointer-events-none disabled:opacity-50"
              >
                <Heart className="h-6 w-6 fill-white" strokeWidth={2.2} />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Match Celebration Overlay */}
      <MatchCelebrationModal
        match={activeMatch}
        currentUser={currentUser}
        onContinue={() => setActiveMatch(null)}
      />
    </AppShell>
  );
}
