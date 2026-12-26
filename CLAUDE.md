# Rukun

A sample social network on top of compose-typescript, and the place to try new framework features. `api/` (Bun, SQLite, WebSocket), `web/` (compose-typescript), `contract/` (shared types).

Use bun. Before calling a change done: `bun run typecheck && bun run test && bun run build`.

## Code style

- Prefer arrow functions, also for composables.
- Names, comments, error messages, constants, tests, and documentation in English. Nothing in the code is in Indonesian.
- Interface text in `strings.json`, in both languages: English in `values/`, which is the default, and Indonesian in `values-id/`. The texts of push messages are in `api/src/contexts/push/` in the same way.
- One file per topic, no catch-all `utils` files.
- Avoid new dependencies.

## Rules

- API types live only in `contract`. Change them there first, then the API and the web app, and update the list of addresses in `docs/plan.md`.
- Only `api/src/shared/visibility.ts` decides who may see a post. Something hidden is answered with 404.
- API contexts tell each other things through `shared/app-events.ts`, not by calling each other.
- API: one folder per context in `api/src/contexts/`, with `handler` → `service` → `repository`. SQL only in repositories.
- Web: `domain` only imports types from `rukun-contract`, `data` only knows `domain`, and `presentation` takes repositories from `di` only in pages and seams.
- Web features only meet at the seams: `seams.ts`, `post-feed.ts`, `friend-button.ts`, `profile-editor.ts`, `connected-search-field.ts`, and the `parts/` folders of messages and notifications.
- What is not visible right after opening a page is a download of its own: `lazyComposable()`, with `preloadOnIntent()` from `shared/on-demand.ts` on the button that opens it. Import a file of Rukun there, not `compose-typescript/video` or `compose-typescript/image` directly, or the page is split into dozens of files.
- Files are uploaded through `createMediaUploads(purpose)` in `di/uploads.ts`: in parts, with progress, and continuing after a lost connection. Photos go through `preparePhoto()` first, which removes location data.
- Use what Compose UI has before drawing something here. `bun scripts/count-components.ts --check` fails when a component is neither used nor explained in `docs/components.md`.
- Import `Modifier` from `presentation/theme/modifier.ts` for looks that repeat (`plainLink()`, `titleLink()`, `quietRow()`).
- Forms: `FormDialog` or `FormSteps` with `rememberFormState`, and the rules of the domain through `rulesFrom()`. The server checks everything again.
- Do not use Facebook's brand, logo, or text.
- The dummy data is in English, with about a fifth of the posts and comments in Indonesian, from `api/seed/text/indonesian.json`. A test counts them. Names of people, places, and dishes may be Indonesian.
- `bun run seed` replaces the content of the local database. Never run it to try something out: set `RUKUN_DATABASE` and `RUKUN_UPLOADS` to a temporary folder first.
- Tests use the English interface. The few that check Indonesian are in `web/tests/languages.test.ts` and take the words from the string files.

- A new table or column that refers to an uploaded file has to be added to `IS_USED` in `api/src/contexts/media/repository.ts`. Otherwise the cleanup deletes files that are still shown.

## Known pitfalls

- `stringResource()` only works while composing. In event handlers use `getString(locale, ...)`, and in ViewModels `getString(pageLanguage(), ...)`.
- Give Playwright's WebKit `serviceWorkers: "block"`. Otherwise the page stops at `pushManager.getSubscription()`.
- The dev server only finds a new page file after a restart.
- `PostFeed` reads its source once. Wrap it in `key()` when the source can change.
- An API test measures how long seeding takes, so it can fail on a busy computer. Run it again on its own.
