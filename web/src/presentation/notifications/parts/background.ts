import type { State } from "compose-typescript";
import { alerts, notifications, push, tabTurn } from "../../../di/alerts.ts";
import { messageStore } from "../../../di/messages.ts";
import { background, unreadCounts } from "../../../di/notifications.ts";
import { rememberMe } from "../../shell/locals.ts";
import { BackgroundWork } from "../background-work.ts";

/** A seam like seams.ts. Downloaded once the page has come to rest, or with the first news. */
const Background = ({ popup }: { popup: State<boolean> }) =>
  BackgroundWork({ tasks: background, chats: messageStore, store: notifications, counts: unreadCounts, alerts, push, turn: tabTurn, popup, userId: rememberMe().id });
export default Background;
