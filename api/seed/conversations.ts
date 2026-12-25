import type { Database } from "bun:sqlite";
import { photoPicture } from "../src/contexts/media/generated/pictures.ts";
import { PHOTO_SCENES, type PhotoScene } from "../src/contexts/media/generated/photos/scenes.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, hourOf, localTime, MINUTE, recently } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { slotsOf } from "./posts.ts";
import { divide, popularity } from "./spread.ts";
import { DIRECT_CHATS } from "./text/chats/direct.ts";
import { CHAT_NAMES, DEMO_CHAT_NAMES, GROUP_CHATS } from "./text/chats/group.ts";
import { fill } from "./text/spin.ts";

const MESSAGES = 20_000;
const DEMO_DIRECT = 27;
const DIRECT = 440;
const GROUPS = 30;
const DEMO_UNREAD = 7;

interface Line {
  /** Position of the speaker in the script. */
  speaker: number;
  text: string;
  photo: PhotoScene | null;
}
interface Script {
  lines: Line[];
  /** Someone in the script who has to be a parent or a student for it to make sense. */
  role: { speaker: number; fits: (p: Person) => boolean } | null;
}
const ROLES = { parent: (p: Person) => p.isParent, student: (p: Person) => p.isStudent };
/** "A (parent): ..." marks that role on the first line of the speaker. */
const roleOf = (lines: { speaker: number; role: string | undefined }[]): Script["role"] => {
  const marked = lines.find((line) => line.role);
  return marked ? { speaker: marked.speaker, fits: ROLES[marked.role as keyof typeof ROLES] ?? raise(marked.role!) } : null;
};
const parse = (script: string): Script => {
  const lines = script.split("\n").map((line) => {
    const [, letter, role, scene, text] = /^([A-D])(?: \((\w+)\))?: (?:\(photo: (\w+)\) )?(.+)$/.exec(line) ?? raise(line);
    if (scene && !PHOTO_SCENES.includes(scene as PhotoScene)) raise(line);
    return { speaker: letter.charCodeAt(0) - 65, role, text, photo: (scene as PhotoScene | undefined) ?? null };
  });
  return { role: roleOf(lines), lines };
};
const raise = (line: string): never => {
  throw new Error(`Could not read this line of a conversation: ${line}`);
};

interface Message {
  chat: Chat;
  sender: Person;
  text: string;
  mediaUrl: string | null;
  at: number;
  id: number;
}
interface Chat {
  members: Person[];
  name: string | null;
  isUnread: boolean;
  messages: Message[];
}

export const seedConversations = (db: Database, random: Random, now: number, people: Person[], friends: Friendships): void => {
  const [direct, group] = [DIRECT_CHATS.map(parse), GROUP_CHATS.map(parse)];
  const demo = people[DEMO_ID - 1];
  const friendsOf = (p: Person) => friends.of.get(p.id)!.map((id) => people[id - 1]);

  const chats: Chat[] = [];
  const open = (members: Person[], name: string | null, isUnread: boolean) => chats.push({ members, name, isUnread, messages: [] });
  random.sample(friendsOf(demo), DEMO_DIRECT).forEach((friend, i) => open([demo, friend], null, i < DEMO_UNREAD - 1));
  DEMO_CHAT_NAMES.forEach((name, i) => open([demo, ...random.sample(friendsOf(demo), random.int(4, 7))], name, i === 0));
  const pairs = new Set<string>();
  while (pairs.size < DIRECT) {
    const a = random.pick(people);
    const b = random.pick(friendsOf(a));
    const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
    if (a === demo || b === demo || pairs.has(key)) continue;
    pairs.add(key);
    open([a, b], null, random.chance(0.2));
  }
  while (chats.length < DEMO_DIRECT + DEMO_CHAT_NAMES.length + DIRECT + GROUPS) {
    const host = random.pick(people);
    const guests = random.sample(friendsOf(host).filter((p) => p !== demo), random.int(3, 8));
    if (host !== demo && guests.length >= 3) open([host, ...guests], random.pick(CHAT_NAMES), random.chance(0.3));
  }

  const isDemoChat = (c: Chat) => c.members[0] === demo;
  const lengths = divide(MESSAGES, chats.map((c) => popularity(random, 0.7) * (isDemoChat(c) ? 1.6 : 1)), chats.map((c) => (c.name ? 80 : 190))).map((n) => Math.max(1, n));
  chats.forEach((chat, i) => write(random, now, chat, chat.name ? group : direct, lengths[i], isDemoChat(chat), people, friends));
  const messages = chats.flatMap((c) => c.messages).sort((a, b) => a.at - b.at);
  messages.forEach((m, i) => (m.id = i + 1));

  const insertChat = inserter(db, "conversations", ["id", "direct_key", "name", "created_at"]);
  const insertMessage = inserter(db, "messages", ["id", "conversation_id", "sender_id", "text", "media_url", "created_at"]);
  const insertMember = inserter(db, "conversation_members", ["conversation_id", "user_id", "last_read_message_id"]);
  const ids = new Map<Chat, number>();
  chats.sort((a, b) => a.messages[0].at - b.messages[0].at).forEach((chat, index) => {
    ids.set(chat, index + 1);
    const [a, b] = chat.members.map((m) => m.id).sort((x, y) => x - y);
    insertChat(index + 1, chat.name ? null : `${a}:${b}`, chat.name, chat.messages[0].at);
  });
  for (const m of messages) insertMessage(m.id, ids.get(m.chat)!, m.sender.id, m.text, m.mediaUrl, m.at);

  for (const chat of chats) {
    const last = chat.messages.at(-1)!;
    // Up to three messages at the end may still be waiting to be read.
    const reader = chat.name ? chat.members[0] : chat.members.find((m) => m !== last.sender)!;
    let firstUnread = chat.messages.length;
    while (firstUnread > 1 && chat.messages.length - firstUnread < 3 && chat.messages[firstUnread - 1].sender !== reader) firstUnread--;
    for (const member of chat.members) insertMember(ids.get(chat)!, member.id, chat.isUnread && member === reader ? (chat.messages[firstUnread - 1]?.id ?? 0) : last.id);
  }
};

/** Fills a chat from the end backwards: the latest subject is complete, the oldest one may be cut off at its start. */
const write = (random: Random, now: number, chat: Chat, scripts: Script[], length: number, isDemoChat: boolean, people: Person[], friends: Friendships): void => {
  const subjects = random.shuffle(scripts.filter(({ role }) => !role || chat.members.some(role.fits)));
  let start = chat.isUnread ? recently(random, now, (isDemoChat ? 9 : 30) * HOUR, 1) : recently(random, now, (isDemoChat ? 25 : 60) * DAY, 1.8);

  for (let round = 0; chat.messages.length < length; round++) {
    const { lines, role } = subjects[round % subjects.length];
    const speakers = random.sample(chat.members, chat.members.length);
    const swap = (i: number, j: number) => ([speakers[i], speakers[j]] = [speakers[j], speakers[i]]);
    if (role) swap(role.speaker, speakers.findIndex(role.fits));
    const lastSpeaker = lines.at(-1)!.speaker;
    // The demo user gets the last word only where nothing is waiting to be read.
    if (round === 0 && chat.isUnread && isDemoChat && speakers[lastSpeaker] === chat.members[0]) swap(lastSpeaker, (lastSpeaker + 1) % speakers.length);

    const gaps = lines.map(() => (random.chance(0.07) ? random.int(8, 40) * MINUTE : random.int(9, 150) * 1000));
    const duration = gaps.reduce((a, b) => a + b, 0);
    let at = Math.min(start, now - 20_000) - duration;
    const slots = slotsOf(random, speakers[0], start, people, friends);
    // Friends of either side make sense in the chat, the two of them do not.
    if (chat.members.some((m) => m.firstName === slots.friend)) slots.friend = "Rini";
    const batch = lines.map((line, i): Message => {
      at += gaps[i];
      return { id: 0, chat, sender: speakers[line.speaker], text: fill(line.text, random, slots), mediaUrl: line.photo && photoPicture(line.photo, random.int(0, 9999)).url, at };
    });
    chat.messages.unshift(...batch.slice(Math.max(0, batch.length - (length - chat.messages.length))));

    start = chat.messages[0].at - Math.floor(random.between(0.4, 9) * DAY);
    if (hourOf(start) < 7) start = localTime(start, 0, random.between(8, 21));
    // Moving to a later hour must not run into the subject that follows.
    start = Math.min(start, chat.messages[0].at - 2 * HOUR);
  }
};
