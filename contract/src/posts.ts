import type { UserSummary } from "./people.ts";

export type Audience = "public" | "friends" | "only_me";
export type ReactionKind = "like" | "love" | "care" | "haha" | "wow" | "sad" | "angry";
/** Colored backgrounds for short text posts. */
export type PostBackground = "sunset" | "ocean" | "forest" | "berry" | "night" | "citrus";
export type Feeling = "happy" | "loved" | "grateful" | "tired" | "excited" | "sad" | "hungry" | "proud";

export type MediaKind = "image" | "video" | "audio" | "file";
export interface MediaItem {
  id: number;
  kind: MediaKind;
  url: string;
  /** 0 for audio and files. */
  width: number;
  height: number;
  alt: string;
  /** Still picture of a video. */
  posterUrl?: string | null;
  /** Video and audio. */
  durationMs?: number | null;
  /** Audio: how loud each part is, 0 to 1. Draws the sound without loading the file. */
  waveform?: number[];
  sizeBytes?: number;
  /** Original name, for downloads. */
  fileName?: string | null;
  mimeType?: string;
}
export interface ReactionSummary {
  total: number;
  /** The most used kinds, at most three. */
  top: ReactionKind[];
  mine: ReactionKind | null;
}

export interface Post {
  id: number;
  author: UserSummary;
  audience: Audience;
  text: string;
  background: PostBackground | null;
  feeling: Feeling | null;
  location: string | null;
  media: MediaItem[];
  /** Set when posted inside a group. */
  group: { slug: string; name: string } | null;
  /** The original of a shared post. Never nested deeper than one level. "unavailable" when hidden or deleted. */
  shared: Post | "unavailable" | null;
  createdAt: string;
  editedAt: string | null;
  reactions: ReactionSummary;
  commentCount: number;
  shareCount: number;
  isSaved: boolean;
  /** true when the viewer wrote it, and may edit it. */
  isMine: boolean;
  /** The author, and admins of the group it was posted in. */
  canDelete: boolean;
}

export interface NewPost {
  text: string;
  audience: Audience;
  background?: PostBackground | null;
  feeling?: Feeling | null;
  location?: string | null;
  /** Ids of pictures and videos, returned by POST /api/media or by completing an upload. */
  mediaIds?: number[];
  groupSlug?: string | null;
  sharedPostId?: number | null;
}
export interface PostUpdate {
  text?: string;
  audience?: Audience;
}

export interface Comment {
  id: number;
  postId: number;
  /** Replies point to a top-level comment; there is one level of nesting. */
  parentId: number | null;
  author: UserSummary;
  text: string;
  createdAt: string;
  reactions: ReactionSummary;
  replyCount: number;
  canDelete: boolean;
}
export interface NewComment {
  text: string;
  parentId?: number | null;
}
export interface Reactor {
  person: UserSummary;
  kind: ReactionKind;
}

export interface Story {
  id: number;
  /** Address of a picture. Videos are only in `media`. */
  mediaUrl: string | null;
  /** Missing for pictures that were not uploaded. */
  media?: MediaItem | null;
  text: string | null;
  background: PostBackground | null;
  createdAt: string;
  isSeen: boolean;
}
/** All active stories of one person. */
export interface StoryTray {
  author: UserSummary;
  stories: Story[];
  allSeen: boolean;
}
export interface NewStory {
  text?: string | null;
  background?: PostBackground | null;
  mediaId?: number | null;
}
