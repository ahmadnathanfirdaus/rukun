import { Alignment, Element, Modifier, Row, mutableStateOf, remember, rememberSaveable } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { rememberFilePicker, type PickedFiles } from "compose-typescript/files";
import { MEDIA_CHOICE } from "../../../domain/posts/media.ts";
import { EMPTY_DRAFT, type PostDraft } from "../../../domain/posts/post-draft.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Avatar } from "../../shared/avatar.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { PageAction } from "../../shell/page-action.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Tones, Type } from "../../theme/theme.ts";
import { Composer, WriteButton } from "../parts.ts";
import { pill } from "../shared/look.ts";
import { preloadOnIntent } from "../../shared/on-demand.ts";
import type { PostServices } from "../store/post-overlays.ts";
import { onInView } from "../shared/on-seen.ts";

const composerIntent = preloadOnIntent(Composer);

/** Entrance to the composer on top of a feed. */
export const ComposerCard = (services: PostServices, groupSlug?: string) => {
  const me = rememberMe();
  // Named after the person, so nobody finds the draft of someone else who used this tab before.
  const draft = rememberSaveable(() => mutableStateOf<PostDraft>(EMPTY_DRAFT), { key: `post-draft:${me.id}:${groupSlug ?? ""}` });
  /** What the composer was opened with. null while it is closed. */
  const opened = remember(() => mutableStateOf<{ picked: PickedFiles | null } | null>(null));
  const open = () => { opened.value = { picked: null }; };
  const picker = rememberFilePicker({
    // Opens right away, which browsers only allow in answer to a click. The composer is downloaded meanwhile.
    ...MEDIA_CHOICE, multiple: true, onPick: (picked) => { opened.value = { picked }; },
  });
  const prompt = stringResource("composer_prompt", me.name.split(" ")[0]);

  const isInView = remember(() => mutableStateOf(true));
  if (!isInView.value) PageAction(() => WriteButton(open));

  Card(() => {
    Row({ modifier: Modifier.fillMaxWidth().css({ gap: "8px" }), verticalAlignment: Alignment.CenterVertically }, () => {
      Avatar(me);
      Element("button", {
        modifier: pill.weight(1).color(Colors.muted).css({ cursor: "pointer", "text-align": "start" }).hover((m) => m.background(Tones.hover)).then(composerIntent),
        attrs: { type: "button", "aria-haspopup": "dialog" },
        on: { click: open },
      }, () => Text(draft.value.text.trim() || prompt, { style: Type.body, maxLines: 1 }));
    });
    // Side by side while both fit, also with large text.
    const half = Modifier.weight(1).css({ "min-width": "max-content" }).then(composerIntent);
    Row({ modifier: Modifier.fillMaxWidth().css({ gap: "8px" }), wrap: true }, () => {
      ActionButton({ label: stringResource("composer_photo"), icon: Icons.photo, onClick: picker.open, modifier: half });
      ActionButton({ label: stringResource("composer_feeling"), icon: Icons.smile, onClick: open, modifier: half });
    });
  }, Modifier.then(onInView((now) => { isInView.value = now; })));

  Composer({ open: opened.value !== null, onClose: () => { opened.value = null; }, services, groupSlug, draft, picked: opened.value?.picked ?? null });
};
