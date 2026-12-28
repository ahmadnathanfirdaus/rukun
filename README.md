# Rukun

A sample social network built with [compose-typescript](https://github.com/ahmadnathanfirdaus/compose-typescript), and the place where new framework features are tried out.

![The feed: stories at the top, a post with a drawing of a mountain, and friends who are online on the right](docs/pictures/feed.webp)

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
bun run seed        # replaces everything in the local database with fresh dummy data
bun run test
bun run typecheck
bun scripts/count-components.ts   # which parts of the framework are used
```

With Docker you need neither Bun nor the framework, which then comes from npm:

```bash
docker compose up --build     # the app on http://localhost:8201
docker compose down --volumes # stops it, and deletes its database
```

This is for trying it out. It fills the database with dummy people, whose password is in this repository, so the port is only open to your own computer.

## What is inside

The layout and style follow Facebook, but the name and logo are our own. It has a feed, seven reactions, comments, stories, profiles, friends, realtime chat and notifications, groups, events, a marketplace, search, and dark mode. The app is in English at `/` and in Indonesian at `/id`. Friends find each other with a QR code, buyers make offers and rate the seller, and the admins of a group have a page for members and reports.

The first `bun run dev` fills the database with dummy data (never in production). `bun run seed` does it again: 600 people, 6,000 posts, 45,000 comments, 180,000 reactions, and 20,000 messages. The people live in Indonesia and write in English, and about a fifth of the posts and comments are in Indonesian. The server draws the pictures, so nothing is downloaded.

Seeding **replaces the content of the local database**: everything in it is deleted first, also what you wrote yourself. Files in the upload folder stay, but nothing uses them any more. To keep your data, set `RUKUN_DATABASE` and `RUKUN_UPLOADS` to other places while seeding. A database from before the texts were in English keeps its old texts until you seed again. Run it again before a demo, because stories disappear after 24 hours.

Sign in with the demo button on the sign-in page. The account is in `api/seed/demo-account.ts`. The button is off when `NODE_ENV=production`.

```text
api/src/
  shared/       http, realtime, database, the rule for who may see a post
  contexts/     accounts, friends, posts, comments, reactions, stories, media,
                messages, notifications, groups, group-care, events, marketplace, search
api/seed/       the dummy data; its texts are in text/, the Indonesian ones in text/indonesian.json
web/src/
  domain/ data/ presentation/ di/ resources/     each layer is split by feature
```

| Environment | Purpose |
|---|---|
| `RUKUN_PORT`, `RUKUN_DATABASE`, `RUKUN_UPLOADS` | port, database file, upload folder |
| `RUKUN_ORIGIN` | public address of the site, such as `https://rukun.example`. Passkeys are checked against it; without it, the browser says it |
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
