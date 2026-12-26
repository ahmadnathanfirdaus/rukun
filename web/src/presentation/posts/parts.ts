import { lazyComposable } from "compose-typescript";
import { ErrorNotice } from "../shared/states.ts";
import { FirstPhoto } from "./card/media-grid.ts";
import { CommentsPlaceholder } from "./comments/comments-placeholder.ts";
import type { ComposerProps } from "./composer/composer.ts";
import type { PostMenuSheetProps } from "./card/post-menu-sheet.ts";
import { PlayMark } from "./media/play-mark.ts";
import { lazyDialog } from "./shared/lazy-dialog.ts";
import type { StoryComposerProps } from "./stories/story-composer.ts";
import type { StoryViewerProps } from "./stories/story-viewer.ts";
import type { MediaViewerProps } from "./viewer/media-viewer.ts";
import type { PostDialogsProps } from "./viewer/post-dialogs.ts";
import { VideoPlaceholder } from "./viewer/video-placeholder.ts";

/**
 * Everything that is not needed to read the first posts. Each part is a download of its own that starts when it is
 * shown, or a little earlier with preloadOnIntent().
 */
export const Composer = lazyDialog<ComposerProps>(() => import("./composer/composer.ts").then((m) => m.Composer));
export const WriteButton = lazyComposable(() => import("./composer/write-button.ts").then((m) => m.WriteButton), { error: () => {} });
export const StoryComposer = lazyDialog<StoryComposerProps>(() => import("./stories/story-composer.ts").then((m) => m.StoryComposer));
export const StoryViewer = lazyDialog<StoryViewerProps>(() => import("./stories/story-viewer.ts").then((m) => m.StoryViewer));
export const MediaViewer = lazyDialog<MediaViewerProps>(() => import("./viewer/media-viewer.ts").then((m) => m.MediaViewer));
/** Editing, sharing, and deleting a post, and the names behind its reactions. */
export const PostDialogs = lazyDialog<PostDialogsProps>(() => import("./viewer/post-dialogs.ts").then((m) => m.PostDialogs));

export const CommentSection = lazyComposable(() => import("./comments/comment-section.ts").then((m) => m.CommentSection), {
  placeholder: () => CommentsPlaceholder(), error: (_, retry) => ErrorNotice(retry),
});
/** For posts with several photos, on phones. */
export const PhotoPager = lazyComposable(() => import("./card/photo-pager.ts").then((m) => m.PhotoPager), {
  placeholder: (shown) => FirstPhoto(shown), error: (_, retry) => ErrorNotice(retry),
});
/** The menu of a post: below its button, or from below on phones. */
export const PostDropdown = lazyDialog<PostMenuSheetProps>(() => import("./card/post-dropdown.ts").then((m) => m.PostDropdown));
export const PostMenuSheet = lazyDialog<PostMenuSheetProps>(() => import("./card/post-menu-sheet.ts").then((m) => m.PostMenuSheet));
/** The picture of the video is below both of them, so there is always something to see. */
export const FeedPlayer = lazyComposable(() => import("./media/feed-players.ts").then((m) => m.FeedPlayer), {
  placeholder: () => PlayMark(), error: (_, retry) => PlayMark(retry),
});
/** Most posts have photos only, so the viewer does not bring the player along. */
export const ViewerVideo = lazyComposable(() => import("./viewer/viewer-video.ts").then((m) => m.ViewerVideo), {
  placeholder: (item) => VideoPlaceholder(item), error: (_, retry) => ErrorNotice(retry),
});
export const MovingTile = lazyComposable(() => import("./media/feed-players.ts").then((m) => m.MovingTile), { error: () => {} });
