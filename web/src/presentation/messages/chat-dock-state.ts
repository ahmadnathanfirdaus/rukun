import { mutableStateOf, type State } from "compose-typescript";

export const MAX_WINDOWS = 3;

export interface OpenChat {
  conversationId: number;
  isMinimized: boolean;
  /** A new number each time the viewer asks for this chat, so the text field takes the focus again. */
  focusRequest: number;
}
/** What rows need to open a chat. */
export interface ChatOpener {
  open(conversationId: number): void;
  /** Downloads what a chat window needs. Call it when a click becomes likely. */
  prepare(): void;
}
/** Waits until ChatDock decides between a window and the full page. */
export type ChatRequest = { type: "open"; conversationId: number } | { type: "failed" };

/** Which chat windows are open. */
export class ChatDockState implements ChatOpener {
  private readonly windows = mutableStateOf<OpenChat[]>([]);
  private readonly waiting = mutableStateOf<ChatRequest | null>(null);
  private readonly starting = new Set<number>();
  private nextFocus = 1;

  /** `startWith` finds or starts the chat with one person, and gives its id. `text` is a draft to begin with. */
  constructor(private readonly startWith: (userId: number, text?: string) => Promise<number>, private readonly download: () => Promise<unknown> = async () => {}) {}

  readonly prepare = (): void => void this.download().catch(() => {}); // Opening tries again, and tells when it fails.

  /** Newest first. */
  get chats(): State<OpenChat[]> { return this.windows; }
  get request(): State<ChatRequest | null> { return this.waiting; }

  async openWith(userId: number, text?: string): Promise<void> {
    if (this.starting.has(userId)) return;
    this.starting.add(userId);
    this.prepare();
    try {
      this.open(await this.startWith(userId, text));
    } catch {
      this.waiting.value = { type: "failed" };
    } finally {
      this.starting.delete(userId);
    }
  }
  open(conversationId: number): void {
    this.waiting.value = { type: "open", conversationId };
  }
  requestHandled(): void {
    this.waiting.value = null;
  }

  /** Opens a window, or brings back the one that is already there. The oldest window makes room for a new one. */
  show(conversationId: number): void {
    const focusRequest = this.nextFocus++;
    const existing = this.windows.value.find((c) => c.conversationId === conversationId);
    this.windows.value = existing
      ? this.windows.value.map((c) => (c === existing ? { ...c, isMinimized: false, focusRequest } : c))
      : [{ conversationId, isMinimized: false, focusRequest }, ...this.windows.value].slice(0, MAX_WINDOWS);
  }
  minimize(conversationId: number): void {
    this.windows.value = this.windows.value.map((c) => (c.conversationId === conversationId ? { ...c, isMinimized: true } : c));
  }
  close(conversationId: number): void {
    this.windows.value = this.windows.value.filter((c) => c.conversationId !== conversationId);
  }
}
