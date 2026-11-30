"use client";

import { useState } from "react";
import { AnimatePresence, motion, type MotionValue } from "framer-motion";
import { MapPin, MoreHorizontal, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PublicProfile } from "@/types";

interface ProfileCardProps {
  profile: PublicProfile;
  likeOpacity?: MotionValue<number>;
  passOpacity?: MotionValue<number>;
  likeTintOpacity?: MotionValue<number>;
  passTintOpacity?: MotionValue<number>;
  isBackground?: boolean;
}

export function ProfileCard({
  profile,
  likeOpacity,
  passOpacity,
  likeTintOpacity,
  passTintOpacity,
  isBackground = false,
}: ProfileCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <article
      aria-label={`${profile.name}, ${profile.age}`}
      className="relative flex w-full flex-col overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-white shadow-[0_24px_56px_-16px_rgba(22,20,26,0.14),0_4px_14px_-2px_rgba(22,20,26,0.05)] select-none"
    >
      {/* Portrait Container with explicit cross-browser height so photos never collapse */}
      <div
        style={{ height: "clamp(260px, 48dvh, 410px)" }}
        className="relative w-full shrink-0 overflow-hidden bg-[#ece6dd]"
      >
        <img
          src={profile.photoUrl}
          alt={`${profile.name}'s profile photo`}
          draggable={false}
          className="block h-full w-full object-cover object-top"
        />

        {/* Subtle bottom vignette */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 via-black/10 to-transparent"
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

        {/* Three-Dot Description Button on Image */}
        {!isBackground && (
          <button
            type="button"
            aria-label={
              showDetails
                ? `Hide ${profile.name}'s description`
                : `Show ${profile.name}'s full description`
            }
            aria-expanded={showDetails}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShowDetails((prev) => !prev);
            }}
            className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/40 text-white shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-black/60 active:scale-95"
          >
            {showDetails ? (
              <X className="h-4 w-4" strokeWidth={2.3} />
            ) : (
              <MoreHorizontal className="h-4.5 w-4.5" strokeWidth={2.3} />
            )}
          </button>
        )}

        {/* Expandable Description Sheet inside Image */}
        <AnimatePresence>
          {!isBackground && showDetails && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-x-3 bottom-3 z-20 rounded-2xl border border-white/60 bg-white/95 p-4 text-left shadow-xl backdrop-blur-md"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                  About {profile.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-like)]" />
                  Mutual-only privacy
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#2f2b36]">
                {profile.bio}
              </p>
              {profile.interests.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {profile.interests.map((interest) => (
                    <Badge key={interest} className="px-2.5 py-0.5 text-[11px]">
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Compact Symmetric Card Footer */}
      <div className="flex flex-col gap-2 bg-white px-5 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display truncate text-[21px] font-bold tracking-tight text-[var(--text-primary)]">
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

        <p className="line-clamp-1 text-[13px] text-[#46414f]">{profile.bio}</p>

        {profile.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Interests">
            {profile.interests.slice(0, 3).map((interest) => (
              <Badge key={interest} className="px-2.5 py-0.5 text-[11px]">
                {interest}
              </Badge>
            ))}
            {profile.interests.length > 3 && !showDetails && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDetails(true);
                }}
                className="cursor-pointer rounded-full border border-[#ebe4dc] bg-[#faf7f3] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[#f2ece4]"
              >
                +{profile.interests.length - 3} more
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
