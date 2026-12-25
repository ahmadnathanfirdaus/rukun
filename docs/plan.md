# Rukun: rules and API

Rukun is a sample social network with a layout and style like Facebook, built with compose-typescript. The name and logo are our own; do not use Facebook's brand, logo, or text.

## Who owns what

The app was built by several agents at once, each in its own folders. The same split still helps when working in parallel.

| Part | Folders |
|---|---|
| A. Accounts API | `api/src/contexts/{accounts,friends,search}` |
| B. Posts API | `api/src/contexts/{posts,comments,reactions,stories}`, `media` except `media/generated` |
| C. Communication and community API | `api/src/contexts/{messages,notifications,groups,events,marketplace}` |
| D. Dummy data and pictures | `api/seed`, `api/src/contexts/media/generated` |
| E. Web posts | context `posts`; pages `index`, `saved`, `posts/[id]` |
| F. Web people | contexts `people`, `search`; pages `[username]`, `friends`, `search`, `settings` |
| G. Web messages | contexts `messages`, `notifications`; pages `messages/*`, `notifications` |
| H. Web community | context `communities`; pages `groups/*`, `events/*`, `marketplace/*` |
| Coordinator | the shell, sign-in, `shared`, the contract, merging |

A "context" on the web means folders of the same name in `src/domain`, `src/data`, `src/presentation`, and `src/resources`, one file `src/di/<context>.ts`, and `tests/<context>*.test.ts`. In the API the tests are `tests/<context>.test.ts`.

## Rules for parallel work

- Read `CLAUDE.md` and `README.md` here and in compose-typescript.
- Do not change files outside your own folders. When the contract falls short, say so in the final report and take a path that still fits the current contract.
- Others write at the same time. Ignore type errors in their folders.
- Do not start servers on fixed ports, use a browser, use `git`, or install packages. API tests use `tests/support.ts`; web tests use `tests/support.ts` with fake repositories.

### API

- Each context exports `create<Context>Module(deps)` from `module.ts`, which returns its routes. Inside: `handler` → `service` → `repository`; SQL only in repositories.
- Every route needs signing in, unless wrapped in `open()`.
- The rule for who may see a post is only in `shared/visibility.ts`. A hidden post is answered with 404, not 403.
- Avoid one query per row. Load many people at once with `loadPeople`.
- Tell other contexts through `deps.events`, not by calling them. The events are listed in `shared/app-events.ts`.
- Lists use a cursor (`shared/http/cursor.ts`); input is checked with `shared/validation.ts`.

### Web

- `domain` may only import types from `rukun-contract`. `presentation` takes repositories from `di` only in page files and seams (`seams.ts`, `post-feed.ts`, `friend-button.ts`, and the parts of a seam that are downloaded later: `connected-search-field.ts`, `profile-editor.ts`, `messages/parts/`, `notifications/parts/`).
- Screen state lives in a ViewModel. Long lists use a `Pager` with `PagedItems`.
- Buttons that change something show the result at once and roll back when the server fails, with a short message.
- Use the existing `Card`, `Avatar`, `ActionButton`, `RoundButton`, `EmptyState`, `ErrorNotice`, `Icons`, and `Type`. Colors only from `Colors` and `Tones`, so dark mode stays right.
- Every screen has a loading, an empty, and a failed state, fits a width of 360px, and works from the keyboard. Icon buttons need a name.
- Interface text goes in `resources/<context>/values/strings.json` and `values-en/strings.json`, with a `strings.ts` like the one in `resources/common`.
- Wrap lists rendered in a `for` loop with `key()`.

## API

`?cursor=` and `?limit=` work wherever a `Page` is returned. Types are in `rukun-contract`.

| Address | Answer | Part |
|---|---|---|
| `GET /api/me` | `Me` | A |
| `POST /api/session` (`Credentials`), `POST /api/session/demo`, `POST /api/accounts` (`Registration`) | `Me`, plus a cookie | A |
| `DELETE /api/session` | 200 | A |
| `PUT /api/me/password` `{ current, next }` | 200 | A |
| `PATCH /api/me/profile` (`ProfileUpdate`) | `Profile` | A |
| `GET /api/users/:username` | `Profile` | A |
| `GET /api/users/:username/friends?query=` | `Page<PersonCard>` | A |
| `GET /api/users/:username/photos` | `Page<Photo>` | A |
| `GET /api/friends?query=`, `GET /api/friends/suggestions` | `Page<PersonCard>` | A |
| `GET /api/friends/requests` | `Page<FriendRequest>`, newest first. `UnreadCounts.friendRequests` has the number of all of them | A |
| `GET /api/friends/online` | `UserSummary[]`, online first, at most 30 | A |
| `PUT /api/friends/:userId` (send or accept), `DELETE` (cancel, decline, or unfriend) | `{ relationship }` | A |
| `GET /api/search?q=` | `SearchResults`: the start of each kind, as a `Page` whose cursor continues below | A |
| `GET /api/search/people?q=`, `/groups?q=`, `/posts?q=` | `Page<PersonCard>`, `Page<GroupSummary>`, `Page<Post>` | A |
| `GET /api/search/suggestions?q=` | `{ people: PersonCard[]; groups: GroupSummary[] }` | A |
| `GET /api/feed`, `GET /api/saved` | `Page<Post>` | B |
| `GET /api/users/:username/posts`, `GET /api/groups/:slug/posts` | `Page<Post>` | B |
| `POST /api/posts` (`NewPost`) | 201 `Post` | B |
| `GET`, `PATCH` (`PostUpdate`), `DELETE /api/posts/:id` | `Post` | B |
| `PUT`, `DELETE /api/posts/:id/saved` | `{ isSaved }` | B |
| `GET /api/posts/:id/comments?parentId=`, `POST` (`NewComment`) | `Page<Comment>`, 201 `Comment` | B |
| `DELETE /api/comments/:id` | 200 | B |
| `PUT` `{ kind }`, `DELETE /api/posts/:id/reaction` and `/api/comments/:id/reaction` | `ReactionSummary` | B |
| `GET /api/posts/:id/reactions?kind=`, `GET /api/comments/:id/reactions?kind=` | `Reactor[]`, at most 100 | B |
| `GET /api/stories`, `POST` (`NewStory`) | `StoryTray[]` (own first, then unseen), 201 `Story` | B |
| `PUT /api/stories/:id/seen`, `DELETE /api/stories/:id` | 200 | B |
| `POST /api/media` (form: `file`, `alt`) | 201 `MediaItem` | B |
| `POST /api/uploads` (`NewUpload`) | 201 `UploadSession`; 429 with too many unfinished uploads, 413 `{ error: "storage_full" }` | Phase 2 |
| `GET /api/uploads/:id` | `UploadSession`, 404 once expired. Still there after completing, with all bytes received | Phase 2 |
| `PUT /api/uploads/:id?offset=` (raw body, one part) | `UploadSession`; 409 with `UploadSession` when the offset is wrong or another request is writing | Phase 2 |
| `POST /api/uploads/:id/complete` (`UploadCompletion`) | 201 `MediaItem`, the same one when repeated; 409 with `UploadSession` when bytes are missing; 422 `{ file }` when the content is refused, which ends the session. For audio, `waveform` (at most 64 numbers from 0 to 1) comes back in `MediaItem` | Phase 2, 4 |
| `DELETE /api/uploads/:id` | 200 | Phase 2 |
| `GET /api/push/key` | `{ publicKey }` | Phase 2 |
| `PUT /api/push/subscription` (`PushSubscriptionInput`), `DELETE` `{ endpoint }` | 200. Belongs to the session, so send it again after every sign-in | Phase 2 |
| `GET /api/listings/mine?page=&pageSize=&sort=&direction=&query=&status=all\|available\|sold` | `NumberedPage<ListingSummary>`; `page` from 1, `pageSize` at most 100, `sort` is `created`, `price`, or `title` | Phase 2 |
| `GET`, `HEAD /media/uploads/:file` | the file, with `Range` support. Documents are always downloads | B |
| `GET /media/generated/:kind/:seed` | SVG | D |
| `GET /api/conversations`, `POST` `{ userId }` | `Page<Conversation>`, `Conversation` | C |
| `GET /api/conversations/:id` | `Conversation` | C |
| `GET /api/conversations/:id/messages` (newest first), `POST` (`NewMessage`) | `Page<Message>`, 201 `Message`, the first one when `clientKey` repeats | C |
| `PUT /api/conversations/:id/read` | 200 | C |
| `PUT`, `DELETE /api/conversations/:id/hidden` | 200. Off the list and the badge of the viewer until the next message, and back. Nothing counts as read, and nobody else notices | Phase 4 |
| `GET /api/notifications` | `Page<Notification>` | C |
| `PUT /api/notifications/read`, `PUT /api/notifications/:id/read` | 200 | C |
| `PUT`, `DELETE /api/notifications/:id/dismissed` | 200. Removes the line with everything it stands for ("Ani and 2 others"), and brings back exactly that. Something new about the same thing starts a new line | Phase 4 |
| `GET /api/counts` | `UnreadCounts` | C |
| `GET /api/groups?filter=mine\|discover&category=`, `POST` (`NewGroup`) | `Page<GroupSummary>`, 201 `Group` | C |
| `GET /api/groups/:slug` | `Group` | C |
| `GET /api/groups/:slug/members` | `Page<GroupMember>`, admins first, then whoever joined earliest | C |
| `PUT`, `DELETE /api/groups/:slug/membership` | `{ membership }` | C |
| `GET /api/groups/:slug/requests`, `PUT` (approve), `DELETE /api/groups/:slug/requests/:userId` (decline), admins only | `GroupMember[]`, 200 | C |
| `GET /api/events?filter=upcoming\|mine\|past`, `POST` (`NewEvent`) | `Page<EventSummary>`, 201 `EventDetail` | C |
| `GET /api/events/calendar?from=&to=` (moments with a time zone, at most 62 days apart) | `EventSummary[]` that start in between, at most 300 | Phase 4 |
| `GET /api/events/:id` | `EventDetail` | C |
| `PUT /api/events/:id/response` `{ response }` | `EventSummary`; 409 `{ error: "event_cancelled" }` once it was called off | C |
| `PUT /api/events/:id/cancellation` | `EventDetail`, for the host only and for good; 409 `{ error: "event_over" }` when it is too late. Everyone who answered gets an `event_cancelled` notification, once | Phase 4 |
| `GET /api/listings?category=&condition=new,like_new&query=&minPrice=&maxPrice=&mine=1`, `POST` (`NewListing`) | `Page<ListingSummary>`, 201 `Listing` | C |
| `GET`, `PATCH` `{ isSold }`, `DELETE /api/listings/:id` | `Listing` | C |
| `PATCH` `{ isSold }`, `DELETE /api/listings?ids=3,8` (at most 100) | `ChangedListings`. All of them have to be the viewer's, otherwise 403 and nothing changes; ids that are gone already are left out | Phase 4 |

## Realtime

The browser opens `/ws`. The server sends `ServerEvent`; the browser only sends `ClientEvent`. Part C sends messages, notifications, unread counts (`counts`), and presence to friends who are connected.

The browser sends `visibility` when its page is hidden or shown. A person with at least one visible tab gets no push messages. A new connection counts as visible, so a page that reconnects while hidden has to say so again.

## Push messages

Messages and notifications go to every subscribed browser of people without a visible tab. The text is in Indonesian, encrypted for that browser, and read from the database only when it is sent, so anything deleted, hidden, or read meanwhile stays out. Sending happens after the answer; a failure is only logged. A subscription disappears with its session, or when the push service answers 404 or 410. `badgeCount` is what the receiver has unread: notifications and conversations together.

In the browser:

- `web/src/worker.ts` is the service worker. What it stores is in the `pwa` option of `web/vite.config.ts`: the files of the app and the generated pictures, never answers of the API or uploaded files.
- `BackgroundTasks` (`presentation/notifications/`) keeps news that arrives before the code for announcing it was downloaded. That code comes once the page is at rest, or with the first news.
- A page that has been hidden for three seconds leaves announcing to push messages when this browser is subscribed. Otherwise it shows notifications itself, under the same tags as the server.
- `forgetDevice()` in `di/notifications.ts` ends the subscription and clears what is stored. Call it before the session ends. The browser remembers whose subscription it was, and that person gets it back at the next sign-in.

## Uploaded files

- `api/src/contexts/media/uploads/purposes.ts` says which kinds fit where: posts and stories take pictures and videos, messages take everything, the rest takes pictures. Sizes are settings.
- The type is decided by content, never by name. Pages, SVG, XML, scripts, and programs are refused. The accepted types are in `media/content/file-types.ts`.
- Pictures, MP4, MOV, M4A, WebM, and Matroska lose their place, camera, and time. Not covered: ID3 tags of MP3 files, properties of documents, and notes inside the video stream itself.
- A waveform is kept as one byte per bar (`media.waveform`, migration 0003), so it is rounded to hundredths. It is only a drawing sent by the browser; the server does not compare it with the sound.
- A file is deleted when nothing shows it any more: right after deleting what showed it, or after a day when it was never used. **A new table or column that shows files must be added to `IS_USED` in `media/repository.ts`**, and whoever deletes such a row emits `media.released`.

## Events and listings

- An event can do without an end (`endsAt: null`). `events.ends_at` then says when it counts as over, four hours after the start, and `is_open_ended` is 1. `EventDetail.overAt` holds that moment in both cases.
- A cancelled event stays in every list, marked with `isCancelled`. Its answers stay too, but no new ones are taken.
- The marketplace builds its query from the filters that are used. `listings_newest` then gives the newest first without sorting, whatever else is asked for.

## Settings of the API

| Environment | Default | Purpose |
|---|---|---|
| `RUKUN_MAX_IMAGE_MB`, `RUKUN_MAX_VIDEO_MB`, `RUKUN_MAX_AUDIO_MB`, `RUKUN_MAX_FILE_MB` | 10, 200, 25, 25 | largest file of each kind |
| `RUKUN_UPLOAD_CHUNK_MB` | 4 | largest part of an upload |
| `RUKUN_OPEN_UPLOADS`, `RUKUN_OPEN_UPLOADS_MB` | 20, 600 | unfinished uploads per person, number and total size |
| `RUKUN_USER_STORAGE_MB` | 5120 | everything one person has stored |
| `RUKUN_VAPID_FILE` | `vapid.json` next to the database | where the push keys are kept. Made on first use; losing it ends every subscription |
| `RUKUN_VAPID_PUBLIC_KEY`, `RUKUN_VAPID_PRIVATE_KEY` | | push keys in base64url, instead of the file |
| `RUKUN_VAPID_SUBJECT` | `mailto:admin@example.com` | how push services reach you. Set your own in production |
| `RUKUN_PUSH_HOSTS` | Google, Mozilla, Apple, Microsoft | push services the server may contact, separated by commas; `*.example.com` covers subdomains |

## Pictures

The dummy data downloads nothing. The server draws the pictures from a seed number: `/media/generated/{avatar|cover|photo|group|event|listing}/{seed}.svg`. Sizes: avatar 400×400; cover, group, and event 1200×450; photo 1200×900 or 900×1200 (even seeds are landscape, odd ones portrait); listing 900×900.
