import { Column, Modifier, Row, Arrangement, rememberFormState, Form, Rules } from "compose-typescript";
import { Button, Colors, RadioGroup, Text, TextArea } from "compose-typescript/ui";
import type { ReportReason } from "rukun-contract";
import { REPORT_NOTE_LIMIT, REPORT_REASONS } from "../../../domain/posts/report.ts";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { Type } from "../../theme/theme.ts";
import { DialogHeader } from "../shared/dialog-header.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

/** Tells the admins of the group about a post. The author never learns who it was. */
export const ReportPost = (entry: PostEntry, overlays: PostOverlays) => {
  const [required, failed] = [stringResource("report_reason_required"), commonString("action_failed")];
  const close = () => overlays.close();
  const { posts, notify } = overlays.services;
  const form = rememberFormState<{ reason: ReportReason | ""; note: string }>({
    initial: { reason: "", note: "" },
    rules: { reason: Rules.required(required) },
    onSubmit: async ({ reason, note }) => {
      try {
        await posts.report(entry.id, { reason: reason as ReportReason, note: note.trim() });
      } catch {
        return { errors: { "": failed } };
      }
      notify("notice_reported");
      close();
      return undefined;
    },
  });
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    DialogHeader(stringResource("report_title"), close);
    Form({ state: form, label: stringResource("report_title"), modifier: Modifier.fillMaxWidth() }, () => Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      Text(stringResource("report_body", entry.content.value.group?.name ?? ""), { as: "p", style: Type.body, color: Colors.muted });
      RadioGroup({ label: stringResource("report_reason"), required: true, options: REPORT_REASONS.map((value) => ({ value, label: stringResource(`report_${value}`) })), ...form.field("reason") });
      TextArea({ label: stringResource("report_note"), rows: 3, maxLength: REPORT_NOTE_LIMIT, ...form.field("note") });
      if (form.error) Text(form.error, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
      Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
        Button({ variant: "text", onClick: close }, () => Text(commonString("cancel")));
        Button({ type: "submit", loading: form.isSubmitting, loadingLabel: commonString("loading") }, () => Text(stringResource("report_send")));
      });
    }));
  });
};
