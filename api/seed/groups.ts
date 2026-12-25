import type { Database } from "bun:sqlite";
import { groupUrl } from "../src/contexts/media/generated/pictures.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, recently } from "./clock.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { DEMO_GROUPS, GROUP_IDEAS, type GroupIdea } from "./text/groups.ts";

export interface Group {
  id: number;
  idea: GroupIdea;
  isPrivate: boolean;
  /** Without people who are still waiting to be let in. */
  members: Person[];
  joinedAt: Map<number, number>;
}

export const seedGroups = (db: Database, random: Random, now: number, people: Person[]): Group[] => {
  const insertGroup = inserter(db, "groups", ["id", "slug", "name", "description", "cover_url", "is_private", "category", "created_at"]);
  const insertMember = inserter(db, "group_members", ["group_id", "user_id", "role", "joined_at"]);
  const ideas = random.shuffle(Object.entries(GROUP_IDEAS).flatMap(([category, list]) => list.map((idea) => ({ category, idea }))));
  const demo = people[DEMO_ID - 1];

  return ideas.map(({ category, idea }, index): Group => {
    const id = index + 1;
    const isAdmin = (DEMO_GROUPS.admin as readonly string[]).includes(idea.name);
    const hasDemo = isAdmin || (DEMO_GROUPS.member as readonly string[]).includes(idea.name);
    const createdAt = Math.floor(now - random.between(400, 1100) * DAY);
    insertGroup(id, idea.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), idea.name, idea.description, groupUrl(idea.theme, index), idea.isPrivate ? 1 : 0, category, createdAt);

    const size = Math.round(22 + random.next() ** 2 * 170);
    const interest = (p: Person) => (0.25 + idea.topics.filter((t) => p.interests.has(t)).length * 1.6) * (idea.city ? (p.city.name === idea.city ? 14 : 0.25) : 1);
    const ranked = people.filter((p) => p !== demo).map((p) => ({ p, order: -Math.log(1 - random.next()) / interest(p) })).sort((a, b) => a.order - b.order).map(({ p }) => p);
    const members = [...(hasDemo ? [demo] : []), ...ranked.slice(0, size)];
    const [founder, second] = isAdmin ? [demo, ranked[0]] : [ranked[0], ranked[1]];

    const joinedAt = new Map<number, number>();
    for (const member of members) {
      const from = Math.max(createdAt, member.joinedAt);
      const at = member === founder ? from : Math.floor(from + random.next() ** 1.6 * (now - DAY - from));
      joinedAt.set(member.id, at);
      insertMember(id, member.id, member === founder || member === second ? "admin" : "member", at);
    }
    if (idea.isPrivate) for (const p of ranked.slice(size, size + random.int(2, 6))) insertMember(id, p.id, "requested", recently(random, now, 12 * DAY, 1.5));
    return { id, idea, isPrivate: Boolean(idea.isPrivate), members, joinedAt };
  });
};
