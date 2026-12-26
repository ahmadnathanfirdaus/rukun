/** Short messages at the bottom of the screen. di/posts.ts turns them into text in the current language. */
export type Notice =
  | "action_failed" | "notice_deleted" | "notice_edited" | "notice_shared" | "notice_saved" | "notice_unsaved" | "notice_story_added"
  | "link_copied" | "notice_reported";
export type Notify = (notice: Notice) => void;
