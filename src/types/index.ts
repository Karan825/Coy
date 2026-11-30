export type SwipeActionType = "LIKE" | "PASS";

export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  interests: string[];
}

export interface CurrentUserSummary {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  city: string;
}

export interface FeedResponse {
  profiles: PublicProfile[];
}

export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  interests: string[];
}

export interface MatchRecord {
  id: string;
  matchedAt: string;
  profile: MatchProfile;
}

export interface MatchesResponse {
  matches: MatchRecord[];
}

export interface SwipeMatchSummary {
  id: string;
  matchedAt: string;
  profile: MatchProfile;
}

export interface SwipeResponse {
  success: true;
  matched: boolean;
  match?: SwipeMatchSummary;
}

export interface ApiErrorResponse {
  error: string;
}
