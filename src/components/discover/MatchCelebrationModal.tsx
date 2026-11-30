"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CurrentUserSummary, SwipeMatchSummary } from "@/types";

interface MatchCelebrationModalProps {
  match: SwipeMatchSummary | null;
  currentUser: CurrentUserSummary;
  onContinue: () => void;
}

const CELEBRATION_DOTS = [
  { x: -120, y: -90, delay: 0.05, color: "#E84A5F", size: 10 },
  { x: 115, y: -85, delay: 0.1, color: "#FFE1CF", size: 12 },
  { x: -145, y: 10, delay: 0.14, color: "#E7E0FF", size: 9 },
  { x: 140, y: 20, delay: 0.08, color: "#F8B4BE", size: 11 },
  { x: -85, y: 115, delay: 0.18, color: "#CBF4E0", size: 9 },
  { x: 90, y: 110, delay: 0.12, color: "#E84A5F", size: 8 },
];

export function MatchCelebrationModal({
  match,
  currentUser,
  onContinue,
}: MatchCelebrationModalProps) {
  useEffect(() => {
    if (!match) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onContinue();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [match, onContinue]);

  return (
    <AnimatePresence>
      {match && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-celebration-heading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16141a]/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            className="relative w-full max-w-sm overflow-hidden rounded-[28px] border border-[var(--border-hairline)] bg-white p-7 text-center shadow-[0_28px_70px_-15px_rgba(22,20,26,0.32)]"
          >
            {/* Subtle radial celebration dots */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              aria-hidden="true"
            >
              {CELEBRATION_DOTS.map((dot, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{
                    opacity: [0, 0.9, 0],
                    scale: [0.4, 1.1, 0.8],
                    x: dot.x,
                    y: dot.y,
                  }}
                  transition={{
                    duration: 1.4,
                    delay: dot.delay,
                    ease: "easeOut",
                  }}
                  style={{
                    width: dot.size,
                    height: dot.size,
                    backgroundColor: dot.color,
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-like-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-like-hover)]">
                <Sparkles className="h-3.5 w-3.5" />
                Mutual match
              </div>

              {/* Dual Avatar Pair */}
              <div className="relative mb-6 flex items-center justify-center">
                <motion.div
                  initial={{ x: 18, opacity: 0, rotate: 0 }}
                  animate={{ x: 0, opacity: 1, rotate: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-[var(--bg-subtle)] shadow-md"
                >
                  <img
                    src={currentUser.photoUrl}
                    alt={currentUser.name}
                    className="h-full w-full object-cover object-top"
                  />
                </motion.div>

                <motion.div
                  initial={{ x: -18, opacity: 0, rotate: 0 }}
                  animate={{ x: 0, opacity: 1, rotate: 6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="-ml-5 h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-[var(--bg-subtle)] shadow-md"
                >
                  <img
                    src={match.profile.photoUrl}
                    alt={match.profile.name}
                    className="h-full w-full object-cover object-top"
                  />
                </motion.div>

                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 18,
                    delay: 0.14,
                  }}
                  className="absolute -bottom-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[var(--accent-like)] text-white shadow-sm"
                  aria-hidden="true"
                >
                  <Heart className="h-4 w-4 fill-white" />
                </motion.div>
              </div>

              <h2
                id="match-celebration-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]"
              >
                It&apos;s a match!
              </h2>
              <p className="mt-2 max-w-[26ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                You and{" "}
                <span className="font-semibold text-[var(--text-primary)]">
                  {match.profile.name}
                </span>{" "}
                liked each other. Only mutual interest is ever revealed.
              </p>

              <div className="mt-7 flex w-full flex-col gap-2.5">
                <Button
                  type="button"
                  variant="coral"
                  size="lg"
                  onClick={onContinue}
                  className="w-full"
                >
                  Continue Discovering
                </Button>
                <Link
                  href="/matches"
                  className="inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  View in Matches
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
