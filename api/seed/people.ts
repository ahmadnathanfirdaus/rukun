import type { Database } from "bun:sqlite";
import { LOOKS } from "../src/contexts/media/generated/avatar.ts";
import { avatarUrl, coverUrl } from "../src/contexts/media/generated/pictures.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, localTime, MINUTE, recently } from "./clock.ts";
import { DEMO_ACCOUNT } from "./demo-account.ts";
import { inserter } from "./insert.ts";
import { popularity } from "./spread.ts";
import { AVOIDED_NAMES, LAST_NAMES, MEN, MENS_LAST_NAMES, WOMEN, WOMENS_LAST_NAMES } from "./text/names.ts";
import { BIOS, CITIES, DEMO_BIO, EMPLOYERS, HIGH_SCHOOLS, HOMETOWNS, OWN_BUSINESSES, STUDENT, UNIVERSITIES, type City } from "./text/places.ts";
import { fill } from "./text/spin.ts";
import { TOPIC_IDS, type TopicId } from "./text/topics/index.ts";

export interface Person {
  id: number;
  name: string;
  firstName: string;
  city: City;
  hometown: string;
  age: number;
  isStudent: boolean;
  isParent: boolean;
  /** Without the employer. */
  role: string;
  employer: string | null;
  highSchool: string;
  university: string | null;
  interests: Set<TopicId>;
  /** How many friends they tend to have, and how often they post. Around 1. */
  sociability: number;
  activity: number;
  joinedAt: number;
}
export const DEMO_ID = 1;

const DEMO_PROFILE = {
  age: 29, city: CITIES[0], hometown: "Garut", role: "Web developer", employer: "Kreasi Kode Nusantara", highSchool: "Tunas Bangsa High School Bandung", university: "Nusa Cendekia University",
  bio: DEMO_BIO, interests: ["reading", "gadgets", "coffee", "commuting", "gardening", "photography", "cats"] as TopicId[],
};

const createNamer = (random: Random) => {
  const taken = new Set([DEMO_ACCOUNT.name]);
  return (isWoman: boolean): { name: string; firstName: string } => {
    for (;;) {
      const firstName = random.pick(isWoman ? WOMEN : MEN);
      const lastName = random.pick(LAST_NAMES);
      const name = `${firstName} ${lastName}`;
      if (taken.has(name) || AVOIDED_NAMES.has(name) || (isWoman ? MENS_LAST_NAMES : WOMENS_LAST_NAMES).has(lastName)) continue;
      taken.add(name);
      return { name, firstName };
    }
  };
};

const PEOPLE = 600;

export const seedPeople = (db: Database, random: Random, now: number): Person[] => {
  const insert = inserter(db, "users", ["id", "username", "email", "password_hash", "name", "avatar_url", "cover_url", "bio", "work", "education", "city", "hometown", "birthday", "created_at", "last_seen_at"]);
  // Nobody knows the value behind this hash, so only the demo account can sign in.
  const lockedHash = Bun.password.hashSync(crypto.randomUUID());
  const demoHash = Bun.password.hashSync(DEMO_ACCOUNT.password);
  const nextName = createNamer(random);
  const cities = CITIES.map((c) => [c, c.weight] as const);
  const thisYear = new Date(now).getUTCFullYear();

  return Array.from({ length: PEOPLE }, (_, index): Person => {
    const id = index + 1;
    const isDemo = id === DEMO_ID;
    const look = isDemo ? "man" : random.weighted([[LOOKS[0], 50], [LOOKS[1], 25], [LOOKS[2], 25]]);
    const { name, firstName } = isDemo ? { name: DEMO_ACCOUNT.name, firstName: "Raka" } : nextName(look !== "man");
    const city = isDemo ? DEMO_PROFILE.city : random.weighted(cities);
    const age = isDemo ? DEMO_PROFILE.age : Math.round(18 + random.next() ** 1.7 * 47);
    const isStudent = !isDemo && age <= 22 && random.chance(0.75);
    const place = { city: city.name };
    const ownBusiness = !isDemo && !isStudent && random.chance(0.22);
    const job = random.pick(EMPLOYERS);
    const employer = isDemo ? DEMO_PROFILE.employer : isStudent || ownBusiness ? null : fill(job.name, random, { ...place });
    const role = isDemo ? DEMO_PROFILE.role : isStudent ? STUDENT : ownBusiness ? random.pick(OWN_BUSINESSES) : random.pick(job.roles);
    const university = isDemo ? DEMO_PROFILE.university : isStudent || random.chance(0.5) ? random.pick(UNIVERSITIES) : null;
    const highSchool = isDemo ? DEMO_PROFILE.highSchool : fill(random.pick(HIGH_SCHOOLS), random, { ...place });
    const hometown = isDemo ? DEMO_PROFILE.hometown : random.pick(HOMETOWNS);
    const joinedAt = Math.floor(now - random.between(380, 1300) * DAY);

    // A few of the first people have their birthday today, so the demo user gets birthday notices.
    const birthDate = new Date(localTime(now, 0, 12));
    const birthday = id % 100 === 7 ? `${thisYear - age}-${birthDate.toISOString().slice(5, 10)}` : `${thisYear - age - 1}-${String(random.int(1, 12)).padStart(2, "0")}-${String(random.int(1, 28)).padStart(2, "0")}`;
    const lastSeen = random.chance(0.14) ? now - random.int(0, 3 * MINUTE) : recently(random, now, 20 * DAY, 3.5);
    const bio = fill(isDemo ? DEMO_PROFILE.bio : random.pick(BIOS), random, { ...place, hometown: hometown });
    const covers = isDemo ? 0 : random.int(0, 5000);

    insert(
      id, isDemo ? DEMO_ACCOUNT.username : name.toLowerCase().replace(/ /g, "."), isDemo ? DEMO_ACCOUNT.email : `${name.toLowerCase().replace(/ /g, ".")}@example.test`, isDemo ? demoHash : lockedHash,
      name, avatarUrl(look, isDemo ? 9 : id), coverUrl(covers), bio,
      isDemo || random.chance(0.86) ? (employer ? `${role} at ${employer}` : role) : null, isDemo || random.chance(0.8) ? (university ?? highSchool) : null, city.name, isDemo || random.chance(0.85) ? hometown : null, birthday, joinedAt, isDemo ? now - HOUR : lastSeen,
    );
    return {
      id, name, firstName, city, hometown, age, isStudent, role, employer, highSchool, university, joinedAt,
      isParent: !isDemo && age >= 27 && random.chance(0.65),
      interests: new Set(isDemo ? DEMO_PROFILE.interests : random.sample(TOPIC_IDS, 6)),
      sociability: popularity(random, 0.38), activity: popularity(random, 0.75),
    };
  });
};
