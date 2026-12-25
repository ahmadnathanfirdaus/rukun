/** Times are ISO strings, ids are numbers. */
export interface Page<T> {
  items: T[];
  /** Pass back as ?cursor= for the next page. null on the last page. */
  nextCursor: string | null;
}

export interface UserSummary {
  id: number;
  /** Address of the profile: /{username} */
  username: string;
  name: string;
  avatarUrl: string;
  isOnline: boolean;
}

/** How the viewer relates to someone else. */
export type Relationship = "self" | "none" | "friends" | "request_sent" | "request_received";

export interface PersonCard extends UserSummary {
  relationship: Relationship;
  mutualFriendCount: number;
  /** Up to three avatars of mutual friends. */
  mutualAvatars: string[];
}

export interface Profile extends PersonCard {
  coverUrl: string;
  bio: string;
  work: string | null;
  education: string | null;
  city: string | null;
  hometown: string | null;
  birthday: string | null;
  joinedAt: string;
  friendCount: number;
}
export interface ProfileUpdate {
  name?: string;
  bio?: string;
  work?: string | null;
  education?: string | null;
  city?: string | null;
  hometown?: string | null;
  avatarUrl?: string;
  coverUrl?: string;
}
export interface Photo {
  id: number;
  postId: number;
  url: string;
  alt: string;
}

/** The signed-in user. */
export interface Me extends UserSummary {
  email: string;
  coverUrl: string;
}
export interface Credentials {
  email: string;
  password: string;
}
export interface Registration extends Credentials {
  firstName: string;
  lastName: string;
  /** ISO date. */
  birthday: string;
}

export interface FriendRequest {
  person: PersonCard;
  sentAt: string;
}

/** The start of each kind of result. More comes from /api/search/people, /groups, and /posts, with the cursors in here. */
export interface SearchResults {
  people: Page<PersonCard>;
  groups: Page<import("./communities.ts").GroupSummary>;
  posts: Page<import("./posts.ts").Post>;
}

/** Body of every 422 response: a code for each invalid field. */
export interface ValidationErrors {
  error: "invalid";
  fields: Record<string, "required" | "invalid" | "too_long" | "too_short" | "taken" | "wrong">;
}
