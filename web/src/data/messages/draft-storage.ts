import type { DraftStorage } from "../../domain/messages/draft-storage.ts";

/** Separate per person, and gone with the tab: unsent words do not belong on a shared computer. */
export const createDraftStorage = (userId: () => number): DraftStorage => {
  const key = (conversationId: number) => `rukun-draft:${userId()}:${conversationId}`;
  return {
    load: (conversationId) => {
      try {
        return sessionStorage.getItem(key(conversationId)) ?? "";
      } catch {
        return ""; // blocked storage only means that drafts are not kept
      }
    },
    save: (conversationId, text) => {
      try {
        if (text) sessionStorage.setItem(key(conversationId), text);
        else sessionStorage.removeItem(key(conversationId));
      } catch {
        // Full or blocked. Writing still works.
      }
    },
  };
};
