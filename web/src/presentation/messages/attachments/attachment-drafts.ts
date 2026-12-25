import { mutableStateOf, type State } from "compose-typescript";
import { checkFile, type PickedFiles, type PickProblem, type RejectedFile } from "compose-typescript/files";
import type { ImagePresetName } from "compose-typescript/image";
import type { MediaKind } from "rukun-contract";
import { ATTACHMENT_ACCEPT, MAX_ATTACHMENTS, MAX_BYTES, attachmentKind } from "../../../domain/messages/attachment-rules.ts";
import { savedPhotoQuality } from "../../shared/photo-quality.ts";
import { ChatAttachment } from "./chat-attachment.ts";
import type { FileTools } from "./file-tools.ts";

export interface RejectedAttachment {
  name: string;
  reason: PickProblem;
  kind: MediaKind;
}

/** Files that were chosen for the next message and not sent yet. */
export class AttachmentDrafts {
  private readonly chosen = mutableStateOf<readonly ChatAttachment[]>([]);
  private readonly refused = mutableStateOf<readonly RejectedAttachment[]>([]);
  private readonly photoQuality = mutableStateOf<ImagePresetName>("high");
  private nextId = 1;

  constructor(private readonly tools: FileTools) {}

  get items(): State<readonly ChatAttachment[]> { return this.chosen; }
  /** What could not be added last time, to tell the person about. */
  get rejected(): State<readonly RejectedAttachment[]> { return this.refused; }
  get quality(): State<ImagePresetName> { return this.photoQuality; }

  add({ files, rejected }: PickedFiles): void {
    if (!this.chosen.value.length) this.photoQuality.value = savedPhotoQuality();
    const problems: RejectedFile[] = [...rejected];
    const added: ChatAttachment[] = [];
    for (const file of files) {
      const kind = attachmentKind(file);
      // Pictures are made smaller first, so their size says nothing yet.
      const reason = checkFile(file, { accept: ATTACHMENT_ACCEPT, maxBytes: kind === "image" ? undefined : MAX_BYTES[kind] });
      if (reason) problems.push({ file, reason });
      else if (this.chosen.value.length + added.length >= MAX_ATTACHMENTS) problems.push({ file, reason: "count" });
      else added.push(new ChatAttachment(this.nextId++, file, this.tools));
    }
    this.refused.value = problems.map(({ file, reason }) => ({ name: file.name, reason, kind: attachmentKind(file) }));
    if (added.length) this.chosen.value = [...this.chosen.value, ...added];
  }
  chooseQuality(quality: ImagePresetName): void {
    this.photoQuality.value = quality;
  }
  remove(attachment: ChatAttachment): void {
    attachment.dispose();
    this.chosen.value = this.chosen.value.filter((a) => a !== attachment);
  }
  dismissRejected(): void {
    this.refused.value = [];
  }
  /** Empties the list. Whoever takes the files also disposes of them. */
  take(): readonly ChatAttachment[] {
    const taken = this.chosen.value;
    this.chosen.value = [];
    this.refused.value = [];
    return taken;
  }
}
