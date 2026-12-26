import type { FindFriends } from "../presentation/messages/new-group.ts";
import { people } from "./people.ts";

/** For starting a chat with several of them. Apart from messages.ts, which comes along with every page. */
export const findFriends: FindFriends = (query, cursor, signal) => people.friends({ query, cursor, signal });
