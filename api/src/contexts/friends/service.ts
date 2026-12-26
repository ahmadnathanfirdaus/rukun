import type { FriendCode, FriendRequest, Page, PersonCard, Relationship, UserSummary } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { toUserSummary } from "../../shared/people.ts";
import { createFriendCode, parseFriendCode } from "./friend-code.ts";
import type { LoadCards } from "./person-cards.ts";
import type { FriendRepository, RankedRow } from "./repository.ts";

const ONLINE_LIMIT = 30;

interface Dependencies {
  repository: FriendRepository;
  loadCards: LoadCards;
  events: AppEvents;
  now: () => number;
}

export const createFriendService = ({ repository, loadCards, events, now }: Dependencies) => {
  const cursorOf = (row: RankedRow): Cursor => ({ at: row.rank, id: row.id });
  const toCards = (rows: RankedRow[], limit: number, viewerId: number): Page<PersonCard> =>
    toPage(rows, limit, cursorOf, (visible) => loadCards(visible.map((r) => r.id), viewerId));
  const friendsOf = (userId: number, viewerId: number, search: string, cursor: Cursor | null, limit: number) =>
    toCards(repository.friendsOf(userId, search, cursor, limit + 1), limit, viewerId);
  const requireOther = (viewerId: number, userId: number): void => {
    if (viewerId === userId) throw new ValidationFailed({ userId: "invalid" });
    if (!repository.exists(userId)) throw new NotFound();
  };

  const renewCode = (userId: number): FriendCode => {
    let code = createFriendCode();
    while (!repository.setCode(userId, code)) code = createFriendCode();
    return { code };
  };

  return {
    friendsOf,
    /** Made on first use, so nobody has a code who never asked for one. */
    code: (viewerId: number): FriendCode => {
      const code = repository.codeOf(viewerId);
      return code ? { code } : renewCode(viewerId);
    },
    renewCode,
    /** A code that is not one, and one that nobody has, look the same from outside. */
    byCode: (viewerId: number, text: string): PersonCard => {
      const code = parseFriendCode(text);
      const userId = code && repository.idOfCode(code);
      if (!userId) throw new NotFound();
      return loadCards([userId], viewerId)[0];
    },
    friendsOfUsername: (username: string, viewerId: number, search: string, cursor: Cursor | null, limit: number): Page<PersonCard> => {
      const userId = repository.idOf(username.toLowerCase());
      if (!userId) throw new NotFound();
      return friendsOf(userId, viewerId, search, cursor, limit);
    },
    suggestions: (viewerId: number, cursor: Cursor | null, limit: number): Page<PersonCard> =>
      toCards(repository.suggestions(viewerId, cursor, limit + 1), limit, viewerId),
    requests: (viewerId: number, cursor: Cursor | null, limit: number): Page<FriendRequest> =>
      toPage(repository.incomingRequests(viewerId, cursor, limit + 1), limit, cursorOf, (rows) => {
        const cards = new Map(loadCards(rows.map((r) => r.id), viewerId).map((card) => [card.id, card]));
        return rows.map((r) => ({ person: cards.get(r.id)!, sentAt: new Date(r.rank).toISOString() }));
      }),
    online: (viewerId: number): UserSummary[] =>
      repository.recentlyActive(viewerId, ONLINE_LIMIT).map((row) => toUserSummary(row, now())),

    /** Sends a request, or accepts the one that is already waiting. Repeating it changes nothing. */
    connect: (viewerId: number, userId: number): Relationship => {
      requireOther(viewerId, userId);
      const current = repository.find(viewerId, userId);
      if (!current) {
        repository.request(viewerId, userId, now());
        events.emit({ type: "friend.requested", actorId: viewerId, userId });
        return "request_sent";
      }
      if (current.accepted_at !== null) return "friends";
      if (current.requested_by === viewerId) return "request_sent";
      repository.accept(viewerId, userId, now());
      events.emit({ type: "friend.accepted", actorId: viewerId, userId });
      return "friends";
    },
    /** Withdraws or declines a request, or ends the friendship. */
    disconnect: (viewerId: number, userId: number): Relationship => {
      requireOther(viewerId, userId);
      if (repository.remove(viewerId, userId)) events.emit({ type: "friend.removed", actorId: viewerId, userId });
      return "none";
    },
  };
};
export type FriendService = ReturnType<typeof createFriendService>;
