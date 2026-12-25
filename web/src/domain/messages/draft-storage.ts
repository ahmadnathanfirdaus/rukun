/** What someone was writing in each conversation, kept for as long as the tab. */
export interface DraftStorage {
  /** "" when there is nothing. */
  load(conversationId: number): string;
  save(conversationId: number, text: string): void;
}
