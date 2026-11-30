import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { getMutualMatches } from "@/lib/matching";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let matchCount = 0;
  try {
    const matches = await getMutualMatches();
    matchCount = matches.length;
  } catch {
    matchCount = 0;
  }

  return (
    <AppShell matchCount={matchCount}>
      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="max-w-sm space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            Home
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            A quiet place to start.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            This screen is intentionally minimal. Head over to Discover to
            browse profiles.
          </p>
          <div className="pt-2">
            <Link href="/discover">
              <Button variant="coral" size="lg">
                Go to Discover
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
