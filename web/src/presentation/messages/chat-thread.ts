import { Pager, derivedStateOf, mutableStateOf, type State, type ViewModelScope } from "compose-typescript";
import type { AudioRecording } from "compose-typescript/audio";
import type { Message, Page } from "rukun-contract";
import type { MediaUploads } from "../../di/uploads.ts";
import type { DraftStorage } from "../../domain/messages/draft-storage.ts";
import { chatMessageOf, firstUnreadId, isEchoOf, mergeLatest, newestId, refreshed, type ChatMessage, type DeliveryState } from "../../domain/messages/message-log.ts";
import type { MessageRepository } from "../../domain/messages/message-repository.ts";
import { AttachmentDrafts } from "./attachments/attachment-drafts.ts";
import { AttachmentTransfer } from "./attachments/attachment-transfer.ts";
import { ChatAttachment } from "./attachments/chat-attachment.ts";
import type { FileTools } from "./attachments/file-tools.ts";

/** Someone who stops typing without sending disappears after this long. */
const TYPING_SHOWN_MS = 6000;
/** How often others hear that the viewer is typing. */
const TYPING_SENT_MS = 3000;

export type ThreadStatus = "loading" | "ready" | "error" | "missing";

/** What the store does for its threads. */
export interface ThreadContext {
  readonly scope: ViewModelScope;
  readonly repository: Pick<MessageRepository, "messages" | "send">;
  readonly drafts: DraftStorage;
  readonly tools: FileTools;
  uploads(): Promise<MediaUploads>;
  viewerId(): number;
  isConnected(): boolean;
  /** Newest message of the conversation, also when the messages themselves are not loaded yet. */
  latestIdOf(conversationId: number): number;
  /** false when the conversation does not exist. */
  prepare(conversationId: number): Promise<boolean>;
  /** The server stored a message of the viewer. */
  sent(message: Message): void;
  typing(conversationId: number): void;
}

/** crypto.randomUUID() is missing on plain http, such as a phone that opens the dev server. */
const newClientKey = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

/** Messages of one conversation, plus what the viewer is writing. Shared by the chat window and the full page. */
export class ChatThread {
  /** Newest first, as the server gives them. */
  readonly pager: Pager<Message>;
  readonly attachments: AttachmentDrafts;
  /** Oldest first; messages that are not sent yet come last. */
  readonly log: State<ChatMessage[]> = derivedStateOf(() => [
    ...[...this.pager.items].sort((a, b) => a.id - b.id).map((m) => this.viewOf(m)), ...this.unsent.value,
  ]);

  private readonly unsent = mutableStateOf<ChatMessage[]>([]);
  private readonly missing = mutableStateOf(false);
  private readonly writers = mutableStateOf<number[]>([]);
  private readonly firstNew = mutableStateOf<number | null>(null);
  private readonly text: { value: string };
  private readonly quotes = mutableStateOf(0);

  /** One view per message, so rows of unchanged messages are not drawn again. */
  private readonly views = new WeakMap<Message, ChatMessage>();
  /** Keys that messages of the viewer had before they got an id. */
  private readonly keys = new Map<number, string>();
  private readonly transfers = new Map<string, AttachmentTransfer>();
  private readonly writerTimers = new Map<number, ReturnType<typeof setTimeout>>();
  /** Messages leave one by one, so they arrive in the order they were written. */
  private queue: Promise<void> = Promise.resolve();
  private inFlight: string | null = null;
  private lastTypingSent = 0;
  private lastFocus = 0;

  /** One per place that shows the messages. Each tells whether it can really be seen. */
  private readonly viewers = new Set<() => boolean>();
  private olderCursor: string | null = null;
  /** Messages after this id may be missing. null while everything is up to date. */
  private completeUntil: number | null = null;

  constructor(readonly conversationId: number, private readonly context: ThreadContext) {
    this.text = mutableStateOf(context.drafts.load(conversationId));
    this.attachments = new AttachmentDrafts(context.tools);
    this.pager = new Pager({
      scope: context.scope, itemKey: (m) => m.id, autoStart: false,
      source: (cursor, signal) => (cursor === null ? this.fetchLatest(signal) : this.fetchOlder(cursor, signal)),
    });
  }

  get status(): ThreadStatus {
    if (this.missing.value) return "missing";
    if (this.pager.hasLoaded) return "ready";
    return this.pager.refreshState.status === "error" ? "error" : "loading";
  }
  /** Ids of the people who are typing. */
  get typing(): State<number[]> { return this.writers; }
  get draft(): State<string> { return this.text; }
  /** Id of the message with the line for new messages above it. */
  get unreadFrom(): State<number | null> { return this.firstNew; }
  /** The messages can be seen on the page. Whether someone looks at that page is another question. */
  get isOpen(): boolean { return [...this.viewers].some((isSeen) => isSeen()); }

  /** Call while the messages are on screen; the returned function ends that. */
  open(isSeen: () => boolean = () => true): () => void {
    this.viewers.add(isSeen);
    if (this.missing.value || this.completeUntil !== null) this.pager.refresh();
    else if (!this.pager.hasLoaded) {
      if (this.pager.refreshState.status !== "loading") this.pager.refresh();
    } else if (!this.context.isConnected()) this.catchUp();
    return () => {
      this.viewers.delete(isSeen);
      if (!this.viewers.size) this.firstNew.value = null;
    };
  }
  /** Someone comes back to messages they have not seen. The line stays until they answer or leave. */
  markUnread(count: number): void {
    this.firstNew.value = firstUnreadId(this.pager.items, this.context.viewerId(), count);
  }
  /** Something may have been missed. Loads it now when someone is looking, otherwise the next time it opens. */
  catchUp(): void {
    if (!this.pager.hasLoaded) {
      if (this.viewers.size && this.status === "error") this.pager.refresh();
      return;
    }
    this.completeUntil ??= newestId(this.pager.items);
    if (this.viewers.size) this.pager.refresh();
  }

  private async fetchLatest(signal: AbortSignal): Promise<Page<Message>> {
    const isFirst = !this.pager.hasLoaded || this.missing.value;
    if (isFirst) {
      const exists = await this.context.prepare(this.conversationId);
      if (!signal.aborted) this.missing.value = !exists;
      if (!exists) return { items: [], nextCursor: null };
    }
    const page = await this.context.repository.messages(this.conversationId, null, signal);
    if (signal.aborted) return page;
    const { olderCursor, completeUntil } = this;
    const merged = isFirst ? page : mergeLatest(page, { messages: this.pager.items, olderCursor, completeUntil });
    this.completeUntil = null;
    this.olderCursor = merged.nextCursor;
    this.recognize(merged.items);
    return merged;
  }
  private async fetchOlder(cursor: string, signal: AbortSignal): Promise<Page<Message>> {
    const page = await this.context.repository.messages(this.conversationId, cursor, signal);
    if (!signal.aborted) this.olderCursor = page.nextCursor;
    return page;
  }
  private viewOf(message: Message): ChatMessage {
    let view = this.views.get(message);
    if (!view) this.views.set(message, (view = chatMessageOf(message, this.keys.get(message.id))));
    return view;
  }

  /** true once per request. A window that comes back after visiting another page does not grab the focus again. */
  takeFocus(request: number): boolean {
    if (request <= this.lastFocus) return false;
    this.lastFocus = request;
    return true;
  }

  edit(text: string): void {
    this.setDraft(text);
    if (!text.trim() || Date.now() - this.lastTypingSent < TYPING_SENT_MS) return;
    this.lastTypingSent = Date.now();
    this.context.typing(this.conversationId);
  }
  /** A draft to begin with, for somebody who has not written anything yet. */
  suggest(text: string): void {
    if (!this.draft.value.trim()) this.setDraft(text);
  }
  /** Puts the words of somebody in front of an answer. */
  quote(text: string): void {
    const quoted = text.split("\n").map((line) => `> ${line}`).join("\n");
    this.setDraft(`${quoted}\n${this.draft.value}`);
    this.quotes.value++;
  }
  /** Goes up with every quote, so the field takes the focus. */
  get quoteCount(): State<number> { return this.quotes; }
  private setDraft(text: string): void {
    this.text.value = text;
    this.context.drafts.save(this.conversationId, text);
  }

  /** Sends the draft and empties the field. Each file becomes a message of its own; the words go with the last one. */
  submit(): void {
    const text = this.text.value.trim();
    const quality = this.attachments.quality.value;
    const files = this.attachments.take();
    if (!text && !files.length) return;
    this.setDraft("");
    if (!files.length) return this.write(text);
    let before = Promise.resolve();
    files.forEach((attachment, i) => {
      const transfer = new AttachmentTransfer({ attachment, quality, uploads: this.context.uploads, tools: this.context.tools });
      before = this.deliver(this.show(i === files.length - 1 ? text : "", transfer), before);
    });
  }
  /** Shows a message at once and sends it in the background. */
  write(text: string): void {
    void this.deliver(this.show(text));
  }
  sendVoice({ file, durationMs, waveform }: AudioRecording): void {
    const attachment = new ChatAttachment(0, file, { durationMs, waveform });
    const transfer = new AttachmentTransfer({ attachment, quality: "high", uploads: this.context.uploads, tools: this.context.tools });
    void this.deliver(this.show("", transfer));
  }
  /** Tries a failed message again, under the same key, so the server recognizes one that did arrive. */
  resend(key: string): void {
    if (this.find(key)?.state !== "failed") return;
    this.setState(key, "sending");
    void this.deliver(key);
  }
  /** Gives up on a message that failed or whose file is still on its way. */
  discard(key: string): void {
    const written = this.find(key);
    const transfer = this.transfers.get(key);
    if (!written || (written.state !== "failed" && !transfer)) return;
    transfer?.cancel();
    this.remove(key);
    // The file was the reason to stop, not the words that went with it.
    if (written.text && transfer && !this.text.value) this.setDraft(written.text);
  }
  /** The file of a message that is still on its way. */
  transferOf(key: string): AttachmentTransfer | undefined {
    return this.transfers.get(key);
  }

  receive(message: Message): void {
    this.stopTyping(message.senderId);
    this.recognize([message]);
    this.put(message);
  }
  private put(message: Message): void {
    const known = this.pager.items.find((m) => m.id === message.id);
    if (known) this.pager.update(message.id, () => refreshed(known, message));
    else this.pager.prepend(message);
  }
  /** Everyone else has read what the viewer sent so far. */
  seen(): void {
    const viewer = this.context.viewerId();
    for (const m of this.pager.items) if (m.senderId === viewer && !m.isRead) this.pager.update(m.id, (x) => ({ ...x, isRead: true }));
  }
  someoneTypes(userId: number): void {
    if (userId === this.context.viewerId()) return;
    clearTimeout(this.writerTimers.get(userId));
    this.writerTimers.set(userId, setTimeout(() => this.stopTyping(userId), TYPING_SHOWN_MS));
    if (!this.writers.value.includes(userId)) this.writers.value = [...this.writers.value, userId];
  }

  private stopTyping(userId: number): void {
    clearTimeout(this.writerTimers.get(userId));
    this.writerTimers.delete(userId);
    if (this.writers.value.includes(userId)) this.writers.value = this.writers.value.filter((id) => id !== userId);
  }

  private find(key: string): ChatMessage | undefined {
    return this.unsent.value.find((m) => m.key === key);
  }
  private change(key: string, change: Partial<ChatMessage>): void {
    this.unsent.value = this.unsent.value.map((m) => (m.key === key ? { ...m, ...change } : m));
  }
  private setState(key: string, state: DeliveryState): void {
    this.change(key, { state });
  }
  private remove(key: string): void {
    this.unsent.value = this.unsent.value.filter((m) => m.key !== key);
    this.transfers.get(key)?.attachment.dispose();
    this.transfers.delete(key);
  }
  /**
   * What the server sends may be the copy of something that is not marked as sent yet: the message that is on its way
   * right now, or one that failed only because its answer got lost.
   */
  private recognize(messages: readonly Message[]): void {
    const viewer = this.context.viewerId();
    for (const message of messages) {
      if (message.senderId !== viewer || this.pager.items.some((m) => m.id === message.id)) continue;
      const copies = this.unsent.value.filter((m) => isEchoOf(m, message));
      const written = copies.find((m) => m.key === this.inFlight) ?? copies.find((m) => m.state === "failed");
      if (written) this.settle(written.key, message.id);
    }
  }
  private settle(key: string, id: number): void {
    if (!this.keys.has(id)) this.keys.set(id, key);
    this.remove(key);
  }

  private show(text: string, transfer?: AttachmentTransfer): string {
    const key = newClientKey();
    this.lastTypingSent = 0;
    this.firstNew.value = null;
    if (transfer) this.transfers.set(key, transfer);
    this.unsent.value = [...this.unsent.value, {
      key, id: null, senderId: this.context.viewerId(), text, media: transfer?.attachment.media ?? null,
      createdAt: new Date().toISOString(), isRead: false, state: "sending",
      after: Math.max(newestId(this.pager.items), this.context.latestIdOf(this.conversationId)),
    }];
    return key;
  }

  /** Files travel next to each other and do not hold up words. Those chosen together still arrive in their order. */
  private async deliver(key: string, before?: Promise<void>): Promise<void> {
    const transfer = this.transfers.get(key);
    if (transfer) {
      void transfer.attachment.details.then(() => {
        const media = this.find(key)?.media;
        if (media) this.change(key, { media: { ...transfer.attachment.media, id: media.id } });
      });
      try {
        const { id } = await transfer.run();
        const media = this.find(key)?.media;
        if (media) this.change(key, { media: { ...media, id } });
      } catch {
        if (!transfer.isCancelled) this.setState(key, "failed");
        return;
      }
    }
    await before;
    this.queue = this.queue.then(() => this.send(key));
    return this.queue;
  }
  private async send(key: string): Promise<void> {
    const written = this.find(key);
    if (written?.state !== "sending") return;
    const { text, media } = written;
    this.inFlight = key;
    try {
      const message = await this.context.repository.send(this.conversationId, { text, clientKey: key, ...(media?.id && { mediaId: media.id }) });
      if (this.find(key)) this.settle(key, message.id);
      this.put(message);
      this.context.sent(message);
    } catch {
      // Does nothing when its echo proved that it did arrive.
      this.setState(key, "failed");
    } finally {
      this.inFlight = null;
    }
  }
}
