"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Flame, Heart, Home } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  matchCount?: number;
  lockViewport?: boolean;
}

const PRIMARY_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Flame },
] as const;

export function AppShell({
  children,
  matchCount = 0,
  lockViewport = false,
}: AppShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip",
        lockViewport ? "h-dvh overflow-hidden" : "min-h-dvh"
      )}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--border-hairline)]/80 bg-[var(--bg-canvas)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6 md:grid md:grid-cols-3">
          {/* Left: Wordmark */}
          <div className="flex items-center justify-self-start">
            <Link
              href="/"
              className="group font-display inline-flex items-baseline gap-0.5 text-[26px] font-extrabold tracking-tight text-[var(--text-primary)] transition-opacity hover:opacity-85"
              aria-label="Coy Home"
            >
              coy
              <span
                className="inline-block h-2 w-2 rounded-full bg-[var(--accent-like)] transition-transform duration-200 group-hover:scale-125"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Center: Desktop Primary Navigation Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center rounded-full border border-[var(--border-hairline)] bg-white/95 p-1 shadow-[0_2px_10px_rgba(22,20,26,0.04)] md:flex"
          >
            {PRIMARY_TABS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors",
                    active
                      ? "text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 440,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-[var(--text-primary)] shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className="relative z-10 h-3.5 w-3.5"
                    strokeWidth={2.2}
                  />
                  <span className="relative z-10">{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Matches Link */}
          <div className="flex items-center justify-self-end">
            <Link
              href="/matches"
              aria-current={isActive("/matches") ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-all",
                isActive("/matches")
                  ? "border-[var(--accent-like)]/40 bg-[var(--accent-like-soft)] text-[var(--accent-like-hover)] shadow-xs"
                  : "border-[var(--border-hairline)] bg-white text-[var(--text-primary)] shadow-[0_2px_10px_rgba(22,20,26,0.04)] hover:bg-[var(--bg-subtle)]"
              )}
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5",
                  isActive("/matches")
                    ? "fill-[var(--accent-like)] text-[var(--accent-like)]"
                    : "text-[var(--accent-like)]"
                )}
                strokeWidth={2.3}
              />
              <span>Matches</span>
              {matchCount > 0 && (
                <span
                  aria-label={`${matchCount} mutual matches`}
                  className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--accent-like)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
                >
                  {matchCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6",
          lockViewport
            ? "min-h-0 overflow-hidden pb-[74px] pt-2 md:pb-4 md:pt-3"
            : "pb-24 pt-5 md:pb-8 md:pt-6"
        )}
      >
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)]/90 bg-white/95 px-4 pb-[calc(8px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
          {[
            ...PRIMARY_TABS,
            { href: "/matches", label: "Matches", icon: Heart },
          ].map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            const isMatches = href === "/matches";
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1 text-[11px] font-semibold transition-colors",
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                )}
              >
                <span className="relative inline-flex h-8 w-12 items-center justify-center rounded-full">
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 440,
                        damping: 34,
                      }}
                      className={cn(
                        "absolute inset-0 rounded-full",
                        isMatches
                          ? "bg-[var(--accent-like-soft)]"
                          : "bg-[var(--text-primary)]"
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-4 w-4 transition-colors",
                      active &&
                        (isMatches
                          ? "fill-[var(--accent-like)] text-[var(--accent-like)]"
                          : "text-white")
                    )}
                    strokeWidth={2.2}
                  />
                  {isMatches && matchCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 z-20 inline-flex min-w-4 items-center justify-center rounded-full bg-[var(--accent-like)] px-1 text-[10px] font-bold leading-4 text-white">
                      {matchCount}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
