# Rukun

A sample social network built with [compose-typescript](https://github.com/ahmadnathanfirdaus/compose-typescript), and the place where new framework features are tried out.

## Running it

You need Bun 1.3+ and Node 22.12+. The app uses the framework from a folder next to it, so that both can change together. Register that folder once:

```bash
git clone https://github.com/ahmadnathanfirdaus/compose-typescript.git
cd compose-typescript && bun install && bun link
```

Then, here:

```bash
bun install
bun run dev         # API on :8788 and the app on :5174
bun run build       # output in web/dist
bun run preview     # the build on :4174
bun run seed        # start over with fresh dummy data
bun run test
bun run typecheck
bun scripts/count-components.ts   # which parts of the framework are used
```

## What is inside

The layout and style follow Facebook, but the name and logo are our own. It has a feed, seven reactions, comments, stories, profiles, friends, realtime chat and notifications, groups, events, a marketplace, search, two languages, and dark mode. Friends find each other with a QR code, buyers make offers and rate the seller, and the admins of a group have a page for members and reports.

The first `bun run dev` fills the database with dummy data (never in production). `bun run seed` does it again: 600 people, 6,000 posts, 45,000 comments, 180,000 reactions, and 20,000 messages. The server draws the pictures, so nothing is downloaded. Seeding **deletes what was in the Rukun database**. Run it again before a demo, because stories disappear after 24 hours.

Sign in with the demo button on the sign-in page. The account is in `api/seed/demo-account.ts`. The button is off when `NODE_ENV=production`.

```text
api/src/
  shared/       http, realtime, database, the rule for who may see a post
  contexts/     accounts, friends, posts, comments, reactions, stories, media,
                messages, notifications, groups, group-care, events, marketplace, search
web/src/
  domain/ data/ presentation/ di/ resources/     each layer is split by feature
```

| Environment | Purpose |
|---|---|
| `RUKUN_PORT`, `RUKUN_DATABASE`, `RUKUN_UPLOADS` | port, database file, upload folder |
| `RUKUN_DEMO_LOGIN` | `1` turns the demo account on, `0` turns it off |
| `RUKUN_TRUST_PROXY` | `1` reads visitor addresses from the proxy. Only safe when every request passes through it |

Settings for upload limits and push notifications (`RUKUN_MAX_*`, `RUKUN_VAPID_*`, `RUKUN_PUSH_HOSTS`) are described in [docs/plan.md](docs/plan.md). Set `RUKUN_VAPID_SUBJECT` before using push in production.

It uses 120 of the 136 components of Compose UI. Which ones are missing and why, and where to read an example of each part of the framework, is in [docs/components.md](docs/components.md).

API addresses and code rules are in [docs/plan.md](docs/plan.md), what is done and what is left in [docs/roadmap.md](docs/roadmap.md), and what to try on a phone in [docs/device-checks.md](docs/device-checks.md).

## Before going online

- Set `NODE_ENV=production`. Without it, an empty database is filled with dummy people whose password is in this repository, anyone can enter as the demo person, and cookies also travel without HTTPS.
- Behind a proxy, set `RUKUN_TRUST_PROXY=1`, and make sure nobody can reach the API directly. Otherwise all visitors share one limit for signing in.
- Let the proxy send HTTPS with HSTS, a `Content-Security-Policy`, and `frame-ancestors`.
- Keep the data folder to the user that runs the API (`umask 077`), and back up the database, the uploads, and `vapid.json`. With another key, every push subscription is lost.
- Set `RUKUN_VAPID_SUBJECT` to an address where push services can reach you.

Not built yet: blocking people, reporting anything outside of groups, checking that an email address belongs to someone, and a new password by email.

The tests on GitHub run against the current `main` of the framework.
