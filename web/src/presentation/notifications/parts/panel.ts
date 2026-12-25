import type { MutableState } from "compose-typescript";
import { alerts, notifications } from "../../../di/alerts.ts";
import { NotificationsPanel } from "../notifications-panel.ts";

/** A seam like seams.ts. Downloaded when someone is about to open the menu. */
const Panel = ({ popup }: { popup: MutableState<boolean> }) => NotificationsPanel({ store: notifications, alerts, popup });
export default Panel;
