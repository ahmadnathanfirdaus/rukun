import { lazyComposable } from "compose-typescript";
import { RowSkeletons } from "../shared/states.ts";

const loadCards = () => import("./home-seams.ts");
/** The feed is what people come for, so a side card whose code did not arrive is simply not there. */
const error = () => {};

/** Groups of the viewer, listed under the shortcuts of the home page. Owned by the communities feature. */
export const GroupShortcuts = lazyComposable(() => loadCards().then((m) => m.GroupShortcuts), { placeholder: () => RowSkeletons(2), error });
/** Next events above the contacts on the home page. */
export const UpcomingEvents = lazyComposable(() => loadCards().then((m) => m.UpcomingEvents), { error });
