import { chatDock } from "../../../di/chat-dock.ts";
import { messageStore } from "../../../di/messages.ts";
import { Contacts } from "../contacts.ts";

/** A seam like seams.ts. Downloaded once the column is on the screen. */
const ContactsPart = () => Contacts({ store: messageStore, dock: chatDock });
export default ContactsPart;
