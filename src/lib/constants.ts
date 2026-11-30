export const CURRENT_USER_ID = "user_coy_demo";

export const DEFAULT_USER_PROFILE = {
  id: CURRENT_USER_ID,
  name: "Karan",
  age: 22,
  photoUrl: "/profiles/me.jpg",
  bio: "Product-minded engineer who loves indie coffee shops, late-night playlists, and weekend coastal drives.",
  city: "Bangalore",
} as const;
