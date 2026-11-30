"use client";

import { motion, type MotionValue } from "framer-motion";
import { ArrowLeft, MapPin, MoreHorizontal, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PublicProfile } from "@/types";

interface ProfileCardProps {
  profile: PublicProfile;
  isFlipped?: boolean;
  onFlipChange?: (flipped: boolean) => void;
  likeOpacity?: MotionValue<number>;
  passOpacity?: MotionValue<number>;
  likeTintOpacity?: MotionValue<number>;
  passTintOpacity?: MotionValue<number>;
  isBackground?: boolean;
}

export function ProfileCard({
  profile,
  isFlipped = false,
  onFlipChange,
  likeOpacity,
  passOpacity,
  likeTintOpacity,
  passTintOpacity,
  isBackground = false,
}: ProfileCardProps) {
  return (
    <div
      style={{ height: "clamp(420px, 64dvh, 535px)" }}
      className="perspective-1000 w-full select-none"
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="preserve-3d relative h-full w-full"
      >
        {/* FRONT FACE: Photo + Crisp Info Footer */}
        <article
          aria-label={`${profile.name}, ${profile.age}`}
          aria-hidden={isFlipped}
          className="backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-white shadow-[0_24px_56px_-16px_rgba(22,20,26,0.16),0_4px_14px_-2px_rgba(22,20,26,0.05)]"
        >
          {/* Hero Portrait */}
          <div className="relative min-h-0 flex-1 w-full overflow-hidden bg-[#ece6dd]">
            <img
              src={profile.photoUrl}
              alt={`${profile.name}'s profile photo`}
              draggable={false}
              className="block h-full w-full object-cover object-top"
            />

            {/* Subtle bottom vignette */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/28 via-black/8 to-transparent"
              aria-hidden="true"
            />

            {/* Directional Ambient Glow Wash during drag */}
            {!isBackground && likeTintOpacity && (
              <motion.div
                style={{ opacity: likeTintOpacity }}
                className="pointer-events-none absolute inset-0 bg-[var(--accent-like)]"
                aria-hidden="true"
              />
            )}
            {!isBackground && passTintOpacity && (
              <motion.div
                style={{ opacity: passTintOpacity }}
                className="pointer-events-none absolute inset-0 bg-[var(--accent-pass)]"
                aria-hidden="true"
              />
            )}

            {/* Drag / Swipe Stamps */}
            {!isBackground && likeOpacity && (
              <motion.div
                style={{ opacity: likeOpacity }}
                className="pointer-events-none absolute left-4 top-4 -rotate-12 rounded-xl border-2 border-[var(--accent-like)] bg-white/95 px-3 py-1 shadow-md backdrop-blur-xs"
                aria-hidden="true"
              >
                <span className="font-display text-base font-extrabold tracking-wider text-[var(--accent-like)]">
                  LIKE
                </span>
              </motion.div>
            )}

            {!isBackground && passOpacity && (
              <motion.div
                style={{ opacity: passOpacity }}
                className="pointer-events-none absolute right-4 top-4 rotate-12 rounded-xl border-2 border-[var(--accent-pass)] bg-white/95 px-3 py-1 shadow-md backdrop-blur-xs"
                aria-hidden="true"
              >
                <span className="font-display text-base font-extrabold tracking-wider text-[var(--accent-pass)]">
                  PASS
                </span>
              </motion.div>
            )}

            {/* Three-Dot Flip Button on Image */}
            {!isBackground && onFlipChange && (
              <button
                type="button"
                aria-label={`View ${profile.name}'s full bio and interests`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onFlipChange(true);
                }}
                className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/45 text-white shadow-md backdrop-blur-md transition-all hover:scale-105 hover:bg-black/65 active:scale-95"
              >
                <MoreHorizontal className="h-4.5 w-4.5" strokeWidth={2.3} />
              </button>
            )}
          </div>

          {/* Crisp White Card Footer */}
          <div className="flex shrink-0 flex-col gap-2 bg-white px-5 py-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display truncate text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
                {profile.name}
                <span className="ml-1.5 font-medium text-[var(--text-secondary)]">
                  {profile.age}
                </span>
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--text-secondary)]">
                <MapPin className="h-3 w-3 shrink-0" />
                {profile.city}
              </span>
            </div>

            <p className="line-clamp-1 text-[13px] text-[#46414f]">
              {profile.bio}
            </p>

            {profile.interests.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Interests">
                {profile.interests.slice(0, 3).map((interest) => (
                  <Badge key={interest} className="px-2.5 py-0.5 text-[11px]">
                    {interest}
                  </Badge>
                ))}
                {profile.interests.length > 3 && onFlipChange && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onFlipChange(true);
                    }}
                    className="cursor-pointer rounded-full border border-[#ebe4dc] bg-[#faf7f3] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[#f1ebe2]"
                  >
                    +{profile.interests.length - 3} more
                  </button>
                )}
              </div>
            )}
          </div>
        </article>

        {/* BACK FACE: Flipped 180deg Description & Interests + Return Button */}
        {!isBackground && (
          <div
            aria-hidden={!isFlipped}
            style={{ transform: "rotateY(180deg)" }}
            className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-white p-6 shadow-[0_24px_56px_-16px_rgba(22,20,26,0.16),0_4px_14px_-2px_rgba(22,20,26,0.05)]"
          >
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
              {/* Header with mini portrait */}
              <div className="flex items-center gap-3.5 border-b border-[#f1ebe2] pb-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  <img
                    src={profile.photoUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display truncate text-xl font-bold tracking-tight text-[var(--text-primary)]">
                    {profile.name}, {profile.age}
                  </h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {profile.city}
                  </p>
                </div>
              </div>

              {/* Bio Section */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  About {profile.name}
                </p>
                <p className="text-[15px] leading-relaxed text-[#25212b]">
                  {profile.bio}
                </p>
              </div>

              {/* All Interests */}
              {profile.interests.length > 0 && (
                <div className="space-y-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-like)]" />
                    Interests
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {profile.interests.map((interest) => (
                      <Badge
                        key={interest}
                        className="px-3 py-1 text-xs font-medium"
                      >
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Return Button */}
            <div className="mt-4 shrink-0 border-t border-[#f1ebe2] pt-4">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onFlipChange?.(false);
                }}
                className="w-full"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to photo
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
