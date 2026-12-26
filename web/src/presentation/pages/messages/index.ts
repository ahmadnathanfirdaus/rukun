import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { findFriends } from "../../../di/find-friends.ts";
import { messageStore } from "../../../di/messages.ts";
import { getString } from "../../../resources/messages/strings.ts";
import { MessagesScreen } from "../../messages/messages-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const MessagesPage = (_p: PageProps) => {
  MessagesScreen({ store: messageStore, conversationId: null, findFriends });
};
export default MessagesPage;
