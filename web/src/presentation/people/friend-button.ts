import type { PersonCard } from "rukun-contract";
import { relationships } from "../../di/people.ts";
import { FriendControls, type FriendControlsProps } from "./friend-controls.ts";

/** Adds, accepts, or manages a friendship, and remembers the new state itself. Owned by the people feature. */
export const FriendButton = (person: PersonCard, p: FriendControlsProps = {}) => FriendControls(person, relationships, p);
