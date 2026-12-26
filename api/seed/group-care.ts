import type { Database } from "bun:sqlite";
import type { GroupAccent, GroupLogKind, ReportReason, ReportStatus } from "rukun-contract";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR } from "./clock.ts";
import type { Group } from "./groups.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import type { Post } from "./posts.ts";
import { REPORT_NOTES } from "./text/reports.ts";

const ACCENTS: readonly GroupAccent[] = ["teal", "green", "orange", "red", "purple", "blue"];
/** The groups that the demo user looks after always look different from Rukun itself. */
const DEMO_ACCENTS: Record<string, GroupAccent> = { "Klub Baca Sabtu Sore": "purple", "Warga Dago Bersatu": "green" };
const DEMO_OPEN = 9;
const DEMO_CLOSED = 14;

/** Colors, reports, and the log of what admins decided. */
export const seedGroupCare = (db: Database, random: Random, now: number, people: Person[], groups: Group[], posts: Post[]): void => {
  const paint = db.prepare("UPDATE groups SET accent = ? WHERE id = ?");
  const report = inserter(db, "post_reports", ["group_id", "post_id", "author_id", "reporter_id", "excerpt", "reason", "note", "status", "created_at", "handled_by", "handled_at"]);
  const log = inserter(db, "group_log", ["group_id", "kind", "actor_id", "subject_id", "created_at"]);
  const textOf = db.prepare<{ text: string }, [number]>("SELECT text FROM posts WHERE id = ?");
  const adminsOf = db.prepare<{ id: number }, [number]>("SELECT user_id AS id FROM group_members WHERE group_id = ? AND role = 'admin' ORDER BY joined_at");
  const postsOf = Map.groupBy(posts.filter((p) => p.group), (p) => p.group!.id);

  for (const group of groups) {
    const accent = DEMO_ACCENTS[group.idea.name] ?? (random.chance(0.6) ? random.pick(ACCENTS) : null);
    paint.run(accent, group.id);

    const admins = adminsOf.all(group.id).map((r) => r.id);
    const isDemoGroup = admins.includes(DEMO_ID);
    const lines: [kind: GroupLogKind, actor: number, subject: number | null, at: number][] = [["created", admins[0], null, group.joinedAt.get(admins[0])!]];
    if (admins[1]) lines.push(["admin_added", admins[0], admins[1], Math.max(group.joinedAt.get(admins[1])!, group.joinedAt.get(admins[0])!) + HOUR]);

    // The newest first: what is still open came in lately.
    const reportable = (postsOf.get(group.id) ?? []).filter((p) => p.author.id !== DEMO_ID && p.at < now - 2 * HOUR).toReversed();
    const [open, closed] = isDemoGroup ? [DEMO_OPEN, DEMO_CLOSED] : [random.int(0, 2), random.int(0, 4)];
    reportable.slice(0, open + closed).forEach((post, i) => {
      const reporter = random.pick(group.members.filter((m) => m !== post.author && m.id !== DEMO_ID));
      const reason: ReportReason = random.weighted([["off_topic", 34], ["spam", 28], ["false_info", 18], ["unkind", 12], ["other", 8]]);
      const at = Math.min(now - HOUR / 2, Math.floor(post.at + random.between(0.5, 20) * HOUR));
      // A decision to remove would have deleted the post, so these were all kept.
      const status: ReportStatus = i < open ? "open" : "kept";
      const handledBy = status === "open" ? null : random.pick(admins);
      const handledAt = handledBy === null ? null : Math.min(now - HOUR / 4, at + random.int(1, 30) * HOUR);
      const note = reason === "other" || random.chance(0.45) ? random.pick(REPORT_NOTES[reason]) : "";
      report(group.id, post.id, post.author.id, reporter.id, [...textOf.get(post.id)!.text.replace(/\s+/g, " ")].slice(0, 200).join(""), reason, note, status, at, handledBy, handledAt);
      if (handledBy !== null) lines.push(["post_kept", handledBy, post.author.id, handledAt!]);
    });
    const newest = [...group.joinedAt].sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (group.isPrivate) for (const [id, at] of newest) if (!admins.includes(id)) lines.push(["request_approved", random.pick(admins), id, at]);
    if (accent) lines.push(["details_changed", random.pick(admins), null, Math.floor(now - random.between(3, 200) * DAY)]);
    // Whoever decides has to be in the group by then.
    for (const [kind, actor, subject, at] of lines.sort((a, b) => a[3] - b[3])) if (at >= group.joinedAt.get(actor)!) log(group.id, kind, actor, subject, at);
  }
};
