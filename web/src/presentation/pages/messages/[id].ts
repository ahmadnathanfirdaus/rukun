import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { findFriends } from "../../../di/find-friends.ts";
import { messageStore } from "../../../di/messages.ts";
import { getString } from "../../../resources/messages/strings.ts";
import { MessagesScreen } from "../../messages/messages-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const ConversationPage = ({ params }: PageProps) => {
  MessagesScreen({ store: messageStore, conversationId: Number(params.id) || 0, findFriends });
};
export default ConversationPage;
