"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  AlertCircle,
  Heart,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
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

const SWIPE_OFFSET_THRESHOLD = 95;
const SWIPE_VELOCITY_THRESHOLD = 460;

export function SwipeDeck({ currentUser }: SwipeDeckProps) {
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [matchCount, setMatchCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeMatch, setActiveMatch] = useState<SwipeMatchSummary | null>(null);
  const [lastFeedback, setLastFeedback] = useState<SwipeActionType | null>(
    null
  );

  const inFlightRef = useRef(false);

  // Core horizontal motion value driving coupled deck physics
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-13, 0, 13]);
  const arcY = useTransform(x, [-280, 0, 280], [18, 0, 18]);
  const cardOpacity = useTransform(
    x,
    [-440, -280, 0, 280, 440],
    [0.15, 1, 1, 1, 0.15]
  );

  // Stamp & ambient directional tint transforms
  const likeOpacity = useTransform(x, [18, 92], [0, 1]);
  const passOpacity = useTransform(x, [-92, -18], [1, 0]);
  const likeTintOpacity = useTransform(x, [0, 150], [0, 0.12]);
  const passTintOpacity = useTransform(x, [-150, 0], [0.12, 0]);

  // Real-time background card parallax: 2nd card rises smoothly as top card moves
  const nextScale = useTransform(x, [-200, 0, 200], [1, 0.945, 1]);
  const nextY = useTransform(x, [-200, 0, 200], [0, 12, 0]);
  const nextOpacity = useTransform(x, [-200, 0, 200], [1, 0.72, 1]);

  // Coupled action button emphasis while dragging
  const likeBtnScale = useTransform(x, [0, 130], [1, 1.13]);
  const passBtnScale = useTransform(x, [-130, 0], [1.13, 1]);
  const likeBtnOpacity = useTransform(x, [-130, 0], [0.45, 1]);
  const passBtnOpacity = useTransform(x, [0, 130], [1, 0.45]);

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
      setProfiles(feedData.profiles);

      if (matchesRes.ok) {
        const matchesData = (await matchesRes.json()) as MatchesResponse;
        setMatchCount(matchesData.matches.length);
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
  }, []);

  useEffect(() => {
    void fetchDiscoveryState();
  }, [fetchDiscoveryState]);

  const activeProfile = profiles[0] ?? null;
  const nextProfile = profiles[1] ?? null;
  const thirdProfile = profiles[2] ?? null;

  const commitSwipe = useCallback(
    async (action: SwipeActionType, releaseVelocity = 0) => {
      if (!activeProfile || inFlightRef.current || activeMatch) {
        return;
      }

      inFlightRef.current = true;
      setIsProcessing(true);
      setActionError(null);
      setLastFeedback(action);

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(action === "LIKE" ? 14 : 8);
      }

      const targetX = action === "LIKE" ? 480 : -480;
      const animation = animate(x, targetX, {
        type: "spring",
        stiffness: 260,
        damping: 25,
        velocity: releaseVelocity,
      });

      try {
        const [response] = await Promise.all([
          fetch("/api/swipe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              profileId: activeProfile.id,
              action,
            }),
          }),
          animation.finished,
        ]);

        if (response.status === 409) {
          x.set(0);
          setProfiles((prev) =>
            prev.filter((item) => item.id !== activeProfile.id)
          );
          setActionError("This profile was already reviewed. Loading next.");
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

        x.set(0);
        setProfiles((prev) =>
          prev.filter((item) => item.id !== activeProfile.id)
        );

        if (result.matched && result.match) {
          setMatchCount((count) => count + 1);
          setActiveMatch(result.match);
        }
      } catch (error) {
        await animate(x, 0, {
          type: "spring",
          stiffness: 380,
          damping: 30,
        });
        setActionError(
          error instanceof Error
            ? error.message
            : "Network error. Please try again."
        );
      } finally {
        inFlightRef.current = false;
        setIsProcessing(false);
        setLastFeedback(null);
      }
    },
    [activeMatch, activeProfile, x]
  );

  // Desktop keyboard shortcuts: Left Arrow = Pass, Right Arrow = Like
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!activeProfile || isProcessing || activeMatch || isLoading) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void commitSwipe("PASS");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        void commitSwipe("LIKE");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeMatch, activeProfile, commitSwipe, isLoading, isProcessing]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (inFlightRef.current || !activeProfile) {
      return;
    }

    if (
      info.offset.x > SWIPE_OFFSET_THRESHOLD ||
      info.velocity.x > SWIPE_VELOCITY_THRESHOLD
    ) {
      void commitSwipe("LIKE", info.velocity.x);
      return;
    }

    if (
      info.offset.x < -SWIPE_OFFSET_THRESHOLD ||
      info.velocity.x < -SWIPE_VELOCITY_THRESHOLD
    ) {
      void commitSwipe("PASS", info.velocity.x);
      return;
    }

    animate(x, 0, {
      type: "spring",
      stiffness: 440,
      damping: 32,
      velocity: info.velocity.x,
    });
  };

  return (
    <AppShell matchCount={matchCount}>
      <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col items-center justify-center">
        {/* Symmetric Top Context Row */}
        <div className="mb-2.5 flex w-full items-center justify-between px-0.5">
          <h1 className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
            Discover
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(22,20,26,0.03)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-like)]" />
            Private until mutual
          </span>
        </div>

        {/* Inline Error Feedback */}
        {actionError && (
          <div
            role="alert"
            className="mb-2.5 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#f5c7ce] bg-[#fdecef] px-3.5 py-2 text-xs font-medium text-[#9f1d32]"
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
        {isLoading && (
          <div
            className="w-full overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-white shadow-sm"
            aria-label="Loading profiles"
          >
            <div className="h-[clamp(225px,37dvh,325px)] w-full animate-pulse bg-[#eee8e0]" />
            <div className="space-y-2.5 p-5">
              <div className="h-6 w-36 animate-pulse rounded-lg bg-[#eee8e0]" />
              <div className="h-4 w-full animate-pulse rounded-md bg-[#f3eee7]" />
              <div className="h-4 w-4/5 animate-pulse rounded-md bg-[#f3eee7]" />
              <div className="flex gap-1.5 pt-1">
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#f3eee7]" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-[#f3eee7]" />
              </div>
            </div>
          </div>
        )}

        {/* Initial Load Error */}
        {!isLoading && loadError && (
          <div className="flex w-full flex-col items-center rounded-[26px] border border-[var(--border-hairline)] bg-white px-6 py-12 text-center shadow-sm">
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

        {/* Empty Feed State */}
        {!isLoading && !loadError && !activeProfile && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex w-full flex-col items-center rounded-[26px] border border-[var(--border-hairline)] bg-white px-6 py-14 text-center shadow-[0_14px_40px_-14px_rgba(22,20,26,0.08)]"
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--accent-like)]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              You&apos;re all caught up
            </h2>
            <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              You&apos;ve seen everyone in your discovery queue for now. Check
              back later or browse your mutual matches.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/matches">
                <Button variant="coral">
                  <Heart className="h-4 w-4 fill-white" />
                  View Matches{matchCount > 0 ? ` (${matchCount})` : ""}
                </Button>
              </Link>
              <Button
                type="button"
                variant="secondary"
                onClick={() => void fetchDiscoveryState()}
              >
                <RotateCcw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </motion.div>
        )}

        {/* Active Card Stack */}
        {!isLoading && !loadError && activeProfile && (
          <>
            <div className="relative w-full">
              {/* 3rd Card Subtle Depth Layer */}
              {thirdProfile && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-y-5 scale-[0.895] opacity-35"
                >
                  <ProfileCard profile={thirdProfile} isBackground />
                </div>
              )}

              {/* 2nd Card Coupled Parallax Preview */}
              {nextProfile && (
                <motion.div
                  aria-hidden="true"
                  style={{
                    scale: nextScale,
                    y: nextY,
                    opacity: nextOpacity,
                  }}
                  className="pointer-events-none absolute inset-0 will-change-transform"
                >
                  <ProfileCard profile={nextProfile} isBackground />
                </motion.div>
              )}

              {/* Active Interactive Top Card */}
              <motion.div
                key={activeProfile.id}
                style={{
                  x,
                  y: arcY,
                  rotate,
                  opacity: cardOpacity,
                }}
                initial={false}
                animate={{ scale: 1, opacity: 1 }}
                drag={isProcessing || Boolean(activeMatch) ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.88}
                dragMomentum={false}
                onDragEnd={handleDragEnd}
                whileDrag={{ cursor: "grabbing", scale: 1.015 }}
                className="relative z-10 cursor-grab touch-pan-y will-change-transform"
              >
                <ProfileCard
                  profile={activeProfile}
                  likeOpacity={likeOpacity}
                  passOpacity={passOpacity}
                  likeTintOpacity={likeTintOpacity}
                  passTintOpacity={passTintOpacity}
                />
              </motion.div>
            </div>

            {/* Symmetric Action Controls (Coupled to Drag Physics) */}
            <div className="mt-4 flex items-center justify-center gap-8">
              <motion.button
                type="button"
                aria-label={`Pass on ${activeProfile.name}`}
                disabled={isProcessing || Boolean(activeMatch)}
                onClick={() => void commitSwipe("PASS")}
                style={{ scale: passBtnScale, opacity: passBtnOpacity }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                animate={
                  lastFeedback === "PASS" ? { scale: [1, 1.12, 1] } : undefined
                }
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white text-[#4b5563] shadow-[0_8px_22px_-6px_rgba(22,20,26,0.12)] transition-colors hover:border-[#b9d8c7] hover:bg-[var(--accent-pass-soft)] hover:text-[var(--accent-pass)] disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="h-6 w-6" strokeWidth={2.4} />
              </motion.button>

              <motion.button
                type="button"
                aria-label={`Like ${activeProfile.name}`}
                disabled={isProcessing || Boolean(activeMatch)}
                onClick={() => void commitSwipe("LIKE")}
                style={{ scale: likeBtnScale, opacity: likeBtnOpacity }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                animate={
                  lastFeedback === "LIKE" ? { scale: [1, 1.12, 1] } : undefined
                }
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-like)] text-white shadow-[0_10px_24px_-6px_rgba(232,74,95,0.48)] transition-colors hover:bg-[var(--accent-like-hover)] disabled:pointer-events-none disabled:opacity-50"
              >
                <Heart className="h-6 w-6 fill-white" strokeWidth={2.2} />
              </motion.button>
            </div>

            {/* Subtle Desktop Keyboard & Mobile Gesture Hint */}
            <p className="mt-2.5 hidden text-[11.5px] text-[var(--text-secondary)] md:block">
              Use{" "}
              <kbd className="rounded border border-[var(--border-hairline)] bg-white px-1.5 py-0.5 font-mono text-[10.5px]">
                ←
              </kbd>{" "}
              to pass or{" "}
              <kbd className="rounded border border-[var(--border-hairline)] bg-white px-1.5 py-0.5 font-mono text-[10.5px]">
                →
              </kbd>{" "}
              to like
            </p>
            <p className="mt-2 text-[11.5px] text-[var(--text-secondary)] md:hidden">
              Swipe left to pass · Swipe right to like
            </p>
          </>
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
