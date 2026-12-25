import type { FriendRequest, Page, PersonCard, Photo, Post, Profile, ProfileUpdate, Relationship, ValidationErrors } from "rukun-contract";

export type FieldErrors = ValidationErrors["fields"];
export type SaveProfileResult = { outcome: "ok"; profile: Profile } | { outcome: "invalid"; errors: FieldErrors };

export interface PageRequest {
  cursor: string | null;
  signal?: AbortSignal;
}
export interface PeopleQuery extends PageRequest {
  /** Part of a name; empty for everyone. */
  query?: string;
}

export interface PeopleRepository {
  /** null when nobody has this username. */
  profile(username: string, signal?: AbortSignal): Promise<Profile | null>;
  friendsOf(username: string, request: PeopleQuery): Promise<Page<PersonCard>>;
  photosOf(username: string, request: PageRequest): Promise<Page<Photo>>;
  postsOf(username: string, request: PageRequest): Promise<Page<Post>>;
  updateProfile(change: ProfileUpdate): Promise<SaveProfileResult>;

  friends(request: PeopleQuery): Promise<Page<PersonCard>>;
  suggestions(request: PageRequest): Promise<Page<PersonCard>>;
  /** Waiting for an answer of the viewer, newest first. */
  requests(request: PageRequest): Promise<Page<FriendRequest>>;
  /** Sends a request, or accepts the one that is waiting. */
  connect(userId: number): Promise<Relationship>;
  /** Cancels, declines, or unfriends, whichever applies. */
  disconnect(userId: number): Promise<Relationship>;
}
