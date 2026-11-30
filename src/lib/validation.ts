import { z } from "zod";

export const swipeRequestSchema = z.object({
  profileId: z
    .string({ message: "profileId must be a string" })
    .trim()
    .min(1, "profileId is required")
    .max(100, "profileId is invalid"),
  action: z.enum(["LIKE", "PASS"], {
    message: "action must be LIKE or PASS",
  }),
});

export type SwipeRequestInput = z.infer<typeof swipeRequestSchema>;

export function parseInterests(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}
