"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  Flame,
  Heart,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMatchTimestamp } from "@/lib/utils";
import type { MatchRecord, MatchesResponse } from "@/types";

export function MatchesView() {
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMatches = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/matches", { cache: "no-store" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error || "Unable to fetch matches.");
      }
      const data = (await response.json()) as MatchesResponse;
      setMatches(data.matches);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong loading your matches."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  return (
    <AppShell matchCount={matches.length}>
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Matches
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              People who liked you back. Non-mutual likes are never shown.
            </p>
          </div>
          {matches.length > 0 && (
            <Badge variant="coral" className="px-3.5 py-1.5 text-xs font-semibold">
              {matches.length} {matches.length === 1 ? "match" : "matches"}
            </Badge>
          )}
        </div>

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className="flex items-center gap-4 rounded-3xl border border-[var(--border-hairline)] bg-white p-4"
              >
                <div className="h-20 w-20 shrink-0 animate-pulse rounded-2xl bg-[#eee8e0]" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 w-28 animate-pulse rounded bg-[#eee8e0]" />
                  <div className="h-4 w-20 animate-pulse rounded bg-[#f3eee7]" />
                  <div className="h-3 w-24 animate-pulse rounded bg-[#f3eee7]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="flex flex-col items-center rounded-3xl border border-[var(--border-hairline)] bg-white px-6 py-12 text-center shadow-xs">
            <AlertCircle className="mb-3 h-7 w-7 text-[var(--accent-like)]" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Could not load matches
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{error}</p>
            <Button
              type="button"
              onClick={() => void loadMatches()}
              className="mt-5"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && matches.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center rounded-[28px] border border-[var(--border-hairline)] bg-white px-6 py-16 text-center shadow-[0_14px_40px_-14px_rgba(22,20,26,0.06)]"
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-like-soft)] text-[var(--accent-like)]">
              <Heart className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              No mutual matches yet
            </h2>
            <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              When you and someone else both swipe right on each other,
              they&apos;ll appear right here.
            </p>
            <Link href="/discover" className="mt-7">
              <Button variant="coral" size="lg">
                <Flame className="h-4 w-4" />
                Start Discovering
              </Button>
            </Link>
          </motion.div>
        )}

        {/* Matches Grid */}
        {!isLoading && !error && matches.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {matches.map((match, idx) => (
              <motion.article
                key={match.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-hairline)] bg-white p-4 shadow-[0_8px_24px_-10px_rgba(22,20,26,0.07)] transition-shadow hover:shadow-[0_14px_30px_-12px_rgba(22,20,26,0.12)]"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-[var(--bg-subtle)]">
                    <img
                      src={match.profile.photoUrl}
                      alt={match.profile.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <h2 className="font-display truncate text-lg font-bold text-[var(--text-primary)]">
                        {match.profile.name}
                      </h2>
                      <span className="text-sm font-medium text-[var(--text-secondary)]">
                        {match.profile.age}
                      </span>
                    </div>
                    <p className="flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{match.profile.city}</span>
                    </p>
                    <p className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-[#46424e]">
                      {match.profile.bio}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#f2ede6] pt-3">
                  <div className="flex flex-wrap gap-1">
                    {match.profile.interests.slice(0, 2).map((interest) => (
                      <Badge key={interest} className="px-2.5 py-0.5 text-[11px]">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]">
                    <Calendar className="h-3 w-3" />
                    {formatMatchTimestamp(match.matchedAt)}
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
