import type { Credentials, Me, Page, Photo, PhotoMonth, Profile, ProfileUpdate } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import type { LoadCards } from "../friends/person-cards.ts";
import { hashPassword, verifyPassword } from "./passwords.ts";
import type { AccountRepository, AccountRow } from "./repository.ts";
import { pickUsername, usernameBase } from "./usernames.ts";
import type { NewAccount } from "./validation.ts";

export const DEMO_EMAIL = "demo@rukun.test";

/** Whoever asks for their own account is online by definition. */
const toMe = (row: AccountRow): Me => ({
  id: row.id, username: row.username, name: row.name, avatarUrl: row.avatar_url, isOnline: true, email: row.email, coverUrl: row.cover_url,
});

interface Dependencies {
  repository: AccountRepository;
  loadCards: LoadCards;
  events: AppEvents;
  now: () => number;
}

export const createAccountService = ({ repository, loadCards, events, now }: Dependencies) => {
  const me = (id: number): Me => {
    const row = repository.find(id);
    if (!row) throw new NotFound();
    return toMe(row);
  };
  const idOf = (username: string): number => {
    const id = repository.idOf(username.toLowerCase());
    if (!id) throw new NotFound();
    return id;
  };
  const profileOf = (id: number, viewerId: number): Profile => {
    const row = repository.profile(id);
    const [card] = loadCards([id], viewerId);
    if (!row || !card) throw new NotFound();
    const isClose = card.relationship === "self" || card.relationship === "friends";
    return {
      ...card,
      coverUrl: row.cover_url, bio: row.bio, work: row.work, education: row.education, city: row.city, hometown: row.hometown,
      birthday: isClose ? row.birthday : null,
      joinedAt: new Date(row.created_at).toISOString(),
      friendCount: row.friend_count,
      interests: repository.interests(id),
    };
  };

  return {
    me,
    signIn: async ({ email, password }: Credentials): Promise<Me> => {
      const row = repository.findByEmail(email);
      const matches = await verifyPassword(password, row?.password_hash ?? null);
      // The password may have been changed while this one was checked, which signs out everybody who knows only the old one.
      if (!matches || repository.find(row!.id)?.password_hash !== row!.password_hash) throw new ValidationFailed({ password: "wrong" });
      return toMe(row!);
    },
    signInAsDemo: (): Me => {
      const row = repository.findByEmail(DEMO_EMAIL);
      if (!row) throw new NotFound();
      return toMe(row);
    },
    /** Nothing is awaited after the hash, so two registrations cannot claim the same email or username. */
    register: async ({ password, ...account }: NewAccount): Promise<Me> => {
      const passwordHash = await hashPassword(password);
      if (repository.findByEmail(account.email)) throw new ValidationFailed({ email: "taken" });
      const base = usernameBase(account.name);
      const username = pickUsername(base, repository.usernamesLike(base));
      return me(repository.create({ ...account, username, passwordHash, createdAt: now() }));
    },
    changePassword: async (id: number, { current, next }: { current: string; next: string }): Promise<void> => {
      const row = repository.find(id);
      if (!row) throw new NotFound();
      if (!(await verifyPassword(current, row.password_hash))) throw new ValidationFailed({ current: "wrong" });
      repository.setPassword(id, await hashPassword(next));
    },

    profile: (username: string, viewerId: number): Profile => profileOf(idOf(username), viewerId),
    updateProfile: (id: number, update: ProfileUpdate): Profile => {
      const before = me(id);
      const replaced: string[] = [];
      for (const field of ["avatarUrl", "coverUrl"] as const) {
        const url = update[field];
        if (!url || url === before[field]) continue;
        // Someone else's file could disappear, or stay around because of this profile after its owner deleted it.
        if (url.startsWith("/media/uploads/") && !repository.isOwnPicture(id, url)) throw new ValidationFailed({ [field]: "invalid" });
        replaced.push(before[field]);
      }
      repository.updateProfile(id, update);
      if (replaced.length) events.emit({ type: "media.released", urls: replaced });
      return profileOf(id, id);
    },
    photos: (username: string, viewerId: number, month: string | null, cursor: Cursor | null, limit: number): Page<Photo> =>
      toPage(
        repository.photos(idOf(username), viewerId, month, cursor, limit + 1), limit,
        (row) => ({ at: row.created_at, id: row.rank }),
        (rows) => rows.map((r) => ({ id: r.id, postId: r.post_id, url: r.url, alt: r.alt, createdAt: new Date(r.created_at).toISOString() })),
      ),
    photoMonths: (username: string, viewerId: number): PhotoMonth[] => repository.photoMonths(idOf(username), viewerId),
  };
};
export type AccountService = ReturnType<typeof createAccountService>;
