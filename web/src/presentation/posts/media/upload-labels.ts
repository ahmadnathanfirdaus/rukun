import type { UploadLabels } from "compose-typescript/ui/files";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";

const statusOf = (error: Error | null): unknown => (error as { status?: unknown } | null)?.status;

/** Something the person can act on, for every way in which the server says no. */
const failureText = (error: Error | null, file: File): string => {
  const status = statusOf(error);
  if (status === 413) return stringResource("media_problem_storage");
  if (status === 422) return stringResource("media_problem_type", file.name);
  return commonString("upload_failed");
};

export const rememberUploadLabels = (): UploadLabels => ({
  waiting: commonString("upload_waiting"), offline: stringResource("media_offline"), paused: commonString("upload_paused"),
  done: stringResource("media_done"), cancelled: commonString("upload_cancel"),
  failed: failureText,
  remaining: (seconds) => (seconds < 60 ? stringResource("media_seconds_left", seconds) : stringResource("media_minutes_left", Math.ceil(seconds / 60))),
  pause: (name) => stringResource("media_pause", name), resume: (name) => stringResource("media_resume", name),
  retry: (name) => stringResource("media_retry", name), cancel: (name) => stringResource("media_cancel", name),
  remove: (name) => stringResource("media_remove", name),
});
