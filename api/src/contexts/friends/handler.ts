import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, type Routes } from "../../shared/http/endpoint.ts";
import { readQuery } from "../search/like.ts";
import type { FriendService } from "./service.ts";

const PAGE_SIZE = 20;

const paging = (query: URLSearchParams) => [parseCursor(query.get("cursor")), parseLimit(query.get("limit"), PAGE_SIZE)] as const;

interface Limits {
  requests: (key: string) => void;
  /** Without it, somebody could try codes until one fits. */
  codes: (key: string) => void;
}

export const friendRoutes = (service: FriendService, limits: Limits): Routes => ({
  "GET /api/friends": ({ viewerId, query }) => service.friendsOf(viewerId, viewerId, readQuery(query.get("query")), ...paging(query)),
  "GET /api/friends/suggestions": ({ viewerId, query }) => service.suggestions(viewerId, ...paging(query)),
  "GET /api/friends/requests": ({ viewerId, query }) => service.requests(viewerId, ...paging(query)),
  "GET /api/friends/online": ({ viewerId }) => service.online(viewerId),
  "GET /api/me/friend-code": ({ viewerId }) => service.code(viewerId),
  "POST /api/me/friend-code": ({ viewerId }) => {
    limits.codes(String(viewerId));
    return service.renewCode(viewerId);
  },
  "GET /api/friend-codes/:code": ({ viewerId, params }) => {
    limits.codes(String(viewerId));
    return service.byCode(viewerId, params.code);
  },
  "GET /api/users/:username/friends": ({ params, viewerId, query }) =>
    service.friendsOfUsername(params.username, viewerId, readQuery(query.get("query")), ...paging(query)),
  "PUT /api/friends/:userId": ({ viewerId, params }) => {
    // Asking and taking it back in a loop would send a notification each time.
    limits.requests(String(viewerId));
    return { relationship: service.connect(viewerId, idParam(params, "userId")) };
  },
  "DELETE /api/friends/:userId": ({ viewerId, params }) => ({ relationship: service.disconnect(viewerId, idParam(params, "userId")) }),
});
