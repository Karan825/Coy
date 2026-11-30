"use client";

import { MapPin } from "lucide-react";
import { motion, type MotionValue } from "framer-motion";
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
  return (
    <article
      aria-label={`${profile.name}, ${profile.age}`}
      className="relative flex w-full flex-col overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-white shadow-[0_22px_50px_-15px_rgba(22,20,26,0.13),0_4px_14px_-2px_rgba(22,20,26,0.05)] select-none"
    >
      {/* Portrait Container — clamped to viewport height so desktop & mobile require zero vertical scroll */}
      <div className="relative h-[clamp(225px,37dvh,325px)] w-full shrink-0 overflow-hidden bg-[var(--bg-subtle)]">
        <img
          src={profile.photoUrl}
          alt={`${profile.name}'s profile photo`}
          draggable={false}
          className="h-full w-full object-cover object-top"
        />

        {/* Subtle bottom edge blend */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/15 to-transparent"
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
      </div>

      {/* Card Body */}
      <div className="flex flex-col justify-between gap-2.5 px-5 py-4">
        <div className="space-y-1.5">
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

          <p className="line-clamp-2 min-h-[42px] text-[13.5px] leading-[1.52] text-[#3a3642]">
            {profile.bio}
          </p>
        </div>

        {/* Interests */}
        {profile.interests.length > 0 && (
          <div
            className="flex flex-wrap gap-1.5 pt-0.5"
            aria-label="Interests"
          >
            {profile.interests.slice(0, 4).map((interest) => (
              <Badge key={interest} className="px-2.5 py-0.5 text-[11.5px]">
                {interest}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
