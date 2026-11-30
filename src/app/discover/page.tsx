import { SwipeDeck } from "@/components/discover/SwipeDeck";
import { DEFAULT_USER_PROFILE } from "@/lib/constants";
import { getCurrentUser } from "@/lib/matching";
import type { CurrentUserSummary } from "@/types";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  let currentUser: CurrentUserSummary = {
    id: DEFAULT_USER_PROFILE.id,
    name: DEFAULT_USER_PROFILE.name,
    age: DEFAULT_USER_PROFILE.age,
    photoUrl: DEFAULT_USER_PROFILE.photoUrl,
    city: DEFAULT_USER_PROFILE.city,
  };

  try {
    const dbUser = await getCurrentUser();
    if (dbUser) {
      currentUser = dbUser;
    }
  } catch {
    // Fallback to default public display summary if DB is not yet migrated
  }

  return <SwipeDeck currentUser={currentUser} />;
}
