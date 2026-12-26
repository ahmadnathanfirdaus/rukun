import { Pager, UiState, mutableStateOf, type State } from "compose-typescript";
import type { Conversation, Message, Page, UserSummary } from "rukun-contract";
import type { MediaUploads } from "../../di/uploads.ts";
import { reachesKnown, reconcile, withMessage } from "../../domain/messages/conversation-list.ts";
import type { DraftStorage } from "../../domain/messages/draft-storage.ts";
import type { MessageRepository } from "../../domain/messages/message-repository.ts";
import { LiveStore, type LiveEvents } from "../notifications/live-store.ts";
import type { UnreadCountsStore } from "../notifications/unread-counts-store.ts";
import type { FileTools } from "./attachments/file-tools.ts";
import { ChatThread, type ThreadContext } from "./chat-thread.ts";

export interface MessageStoreConfig {
  live: LiveEvents;
  repository: MessageRepository;
  counts: UnreadCountsStore;
  viewerId: () => number;
  drafts: DraftStorage;
  /** Called for the first file, when it is known who is signed in. */
  createUploads: () => Promise<MediaUploads>;
  tools: FileTools;
}

/** Everything about messages for as long as the tab is open: the menu, the chat windows, and the full page all read this. */
export class MessageStore extends LiveStore {
  private readonly known = mutableStateOf<Conversation[]>([]);
  private readonly friends = mutableStateOf<UiState<UserSummary[]> | null>(null);
  private readonly threads = new Map<number, ChatThread>();
  private readonly context: ThreadContext;
  private readonly repository: MessageRepository;
  private readonly viewerId: () => number;
  /** How to put back the chats that were hidden here. */
  private readonly hidden = new Map<number, () => void>();
  private uploads: Promise<MediaUploads> | null = null;
  private listCursor: string | null = null;

  /** Where the list on the messages page was scrolled to. */
  listScroll = 0;

  /** Chats in which something was said, latest first. Only their ids: conversation() has the latest state of each. */
  readonly list: Pager<number>;
  readonly counts: UnreadCountsStore;

  constructor({ live, repository, counts, viewerId, drafts, tools, createUploads }: MessageStoreConfig) {
    super(live);
    this.repository = repository;
    this.viewerId = viewerId;
    this.counts = counts;
    this.list = new Pager({
      scope: this.viewModelScope, itemKey: (id) => id, autoStart: false, source: (cursor, signal) => this.fetchList(cursor, signal),
    });
    this.context = {
      scope: this.viewModelScope,
      repository, viewerId, drafts, tools,
      uploads: () => (this.uploads ??= createUploads().catch((error) => {
        this.uploads = null; // The code did not arrive. The next file tries again.
        throw error;
      })),
      isConnected: () => live.isConnected.value,
      latestIdOf: (id) => this.conversation(id)?.lastMessage?.id ?? 0,
      prepare: async (id) => Boolean(await this.find(id)),
      sent: (message) => void this.place(message),
      typing: (conversationId) => live.send({ type: "message.typing", conversationId }),
    };
    live.on("message.new", ({ message }) => {
      this.threads.get(message.conversationId)?.receive(message);
      void this.place(message);
    });
    live.on("message.read", ({ conversationId, readerId }) => this.seenBy(conversationId, readerId));
    live.on("message.typing", ({ conversationId, userId }) => this.threads.get(conversationId)?.someoneTypes(userId));
    live.on("presence", ({ userId, isOnline }) => this.setPresence(userId, isOnline));
  }
  protected override onCleared(): void {
    void this.uploads?.then(({ manager }) => manager.dispose(), () => {});
  }

  /** null until openContacts() is called. */
  get contacts(): State<UiState<UserSummary[]> | null> { return this.friends; }

  openList(): void {
    if (!this.isListOpen) this.list.refresh();
  }
  private get isListOpen(): boolean {
    return this.list.hasLoaded || this.list.refreshState.status !== "idle";
  }
  private async fetchList(cursor: string | null, signal: AbortSignal): Promise<Page<number>> {
    const page = await this.repository.conversations(cursor, signal);
    const ids = page.items.map((c) => c.id);
    if (signal.aborted) return { items: ids, nextCursor: null };
    const reaches = reachesKnown(page.items, new Map(this.known.value.map((c) => [c.id, c])));
    this.learn(page.items);
    // Chats further down keep their place after a reconnect, and with them whoever was looking there.
    if (cursor === null && page.nextCursor !== null && this.list.hasLoaded && reaches) {
      return { items: [...ids, ...this.list.items.filter((id) => !ids.includes(id))], nextCursor: this.listCursor };
    }
    this.listCursor = page.nextCursor;
    return { items: ids, nextCursor: page.nextCursor };
  }

  /** The messages of this chat are on the page. */
  isOpen(conversationId: number): boolean {
    return this.threads.get(conversationId)?.isOpen ?? false;
  }
  conversation(id: number): Conversation | undefined {
    return this.known.value.find((c) => c.id === id);
  }
  /** The same, fetched when this tab has not seen it yet. */
  async find(id: number): Promise<Conversation | null> {
    return this.conversation(id) ?? this.fetchConversation(id);
  }
  thread(id: number): ChatThread {
    let thread = this.threads.get(id);
    if (!thread) this.threads.set(id, (thread = new ChatThread(id, this.context)));
    return thread;
  }

  /** The chat with one person, created on the server when needed. */
  async findOrStart(userId: number): Promise<Conversation> {
    const existing = this.known.value.find((c) => !c.isGroup && c.others[0]?.id === userId);
    if (existing) return existing;
    const conversation = await this.repository.startWith(userId);
    this.learn([conversation]);
    return conversation;
  }

  /** Shows up in the lists of the others with its first message. */
  async startGroup(userIds: readonly number[], name: string): Promise<Conversation> {
    const conversation = await this.repository.startGroup(userIds, name);
    this.learn([conversation]);
    if (this.isListOpen) this.list.prepend(conversation.id);
    return conversation;
  }

  markRead(id: number): void {
    const conversation = this.conversation(id);
    if (!conversation?.unreadCount) return;
    this.change(id, (c) => ({ ...c, unreadCount: 0 }));
    // The badge counts chats, not messages, and only those on the list.
    if (!conversation.isHidden) this.changeUnread(-1);
    this.viewModelScope.launch(async () => {
      try {
        await this.repository.markRead(id);
        this.counts.confirm();
      } catch {
        this.counts.refresh(); // The next reconnect also brings back the mark in the list.
      }
    });
  }

  /**
   * Takes a chat off the list, until something new is said or show() brings it back. Resolves to false when the server
   * refused and it is there again.
   */
  async hide(id: number): Promise<boolean> {
    const conversation = this.conversation(id);
    if (!conversation || conversation.isHidden) return true;
    this.change(id, (c) => ({ ...c, isHidden: true }));
    this.hidden.set(id, this.list.remove(id));
    if (conversation.unreadCount) this.changeUnread(-1);
    return this.confirmHidden(id, true);
  }
  async show(id: number): Promise<boolean> {
    this.putBack(id);
    return this.confirmHidden(id, false);
  }
  private putBack(id: number): void {
    const conversation = this.conversation(id);
    // A new message was faster.
    if (!conversation?.isHidden) return;
    this.change(id, (c) => ({ ...c, isHidden: false }));
    this.hidden.get(id)?.();
    this.hidden.delete(id);
    if (conversation.unreadCount) this.changeUnread(1);
  }
  private async confirmHidden(id: number, isHidden: boolean): Promise<boolean> {
    try {
      await this.repository.setHidden(id, isHidden);
      this.counts.confirm();
      return true;
    } catch {
      if (isHidden) this.putBack(id);
      this.counts.refresh();
      return false;
    }
  }
  private changeUnread(by: 1 | -1): void {
    this.counts.change({ messages: Math.max(0, this.counts.current.value.messages + by) });
  }

  openContacts(): void {
    if (!this.friends.value) this.loadContacts();
  }
  loadContacts(): void {
    if (this.friends.value?.status !== "success") this.friends.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        this.friends.value = UiState.success(await this.repository.contacts(signal));
      } catch (error) {
        if (this.friends.value?.status !== "success") this.friends.value = UiState.error(error);
      }
    });
  }

  protected override refresh(): void {
    if (this.isListOpen) this.list.refresh();
    if (this.friends.value) this.loadContacts();
    for (const thread of this.threads.values()) thread.catchUp();
  }

  private async fetchConversation(id: number): Promise<Conversation | null> {
    const conversation = await this.repository.conversation(id);
    if (conversation) this.learn([conversation]);
    return conversation;
  }
  private learn(fetched: Conversation[]): void {
    const byId = new Map(this.known.value.map((c) => [c.id, c]));
    for (const c of fetched) byId.set(c.id, byId.has(c.id) ? reconcile(byId.get(c.id)!, c) : c);
    this.known.value = [...byId.values()];
  }
  private change(id: number, change: (c: Conversation) => Conversation): void {
    this.known.value = this.known.value.map((c) => (c.id === id ? change(c) : c));
  }

  /** Moves the conversation of a new message to the top. */
  private async place(message: Message): Promise<void> {
    const id = message.conversationId;
    const before = this.conversation(id);
    if (!before) {
      // Nobody looks at the list yet, and it is loaded once someone does.
      if (this.isListOpen && (await this.fetchConversation(id).catch(() => null))) this.list.prepend(id);
      return;
    }
    const after = withMessage(before, message, this.viewerId());
    if (after === before) return;
    this.change(id, () => after);
    this.list.prepend(id);
  }
  private seenBy(conversationId: number, readerId: number): void {
    if (readerId === this.viewerId()) {
      this.change(conversationId, (c) => (c.unreadCount ? { ...c, unreadCount: 0 } : c)); // read in another tab
      return;
    }
    const thread = this.threads.get(conversationId);
    // In a group one reader is not everyone, and only the server knows when the last one has seen it.
    if (this.conversation(conversationId)?.isGroup) thread?.catchUp();
    else thread?.seen();
  }
  private setPresence(userId: number, isOnline: boolean): void {
    const update = <T extends UserSummary>(people: T[]): T[] =>
      people.some((p) => p.id === userId && p.isOnline !== isOnline)
        ? people.map((p) => (p.id === userId ? { ...p, isOnline } : p))
        : people;

    if (this.known.value.some((c) => update(c.others) !== c.others)) {
      this.known.value = this.known.value.map((c) => {
        const others = update(c.others);
        return others === c.others ? c : { ...c, others };
      });
    }
    const { value } = this.friends;
    if (value?.status !== "success") return;
    if (!value.data.some((p) => p.id === userId)) {
      if (isOnline) this.loadContacts(); // a friend beyond the ones that were listed
      return;
    }
    const people = update(value.data);
    if (people !== value.data) {
      this.friends.value = UiState.success([...people.filter((p) => p.isOnline), ...people.filter((p) => !p.isOnline)]);
    }
  }
}
