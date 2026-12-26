# Rukun roadmap

What was built on top of the framework, in order, and what is left. The plan of the framework itself is in its own repository. `[x]` means done.

## Phase 1. The app

- [x] Accounts, friends, search, posts, comments, reactions, stories, messages, notifications, groups, events, and marketplace. Who built what is in [plan.md](plan.md).

## Phase 2. Backend for media, push, and tables

- [x] The contract for resumable uploads, new media kinds, and push subscriptions
- [x] Resumable uploads
- [x] Video, audio, and file attachments, with type checks on the server
- [x] Partial answers (`Range`), so videos can be seeked
- [x] Push subscriptions per device; sending uses the crypto built into Bun
- [x] Files are cleaned up when their post is deleted
- [x] Numbered pages, sorting, and filters for one's own listings

## Phase 3. The components of the framework

The coordinator replaced the shell and `presentation/shared` before the four lanes started, because all of them use those.

| Lane | Features | What goes in |
|---|---|---|
| Posts | feed, stories, photo viewer | `InfiniteList`, photo compression, `ImageViewer`, video posts, reaction animation, saved drafts |
| People | profile, friends, search, settings | `ImageCropper`, `SearchBar`, filter chips, a permissions page in settings |
| Messages | chat, notifications | voice messages, file attachments, upload progress, system notifications |
| Community | groups, events, marketplace | `AlertDialog`, a paged table of one's own listings, location, price formatting |

**Status:** built and checked in a desktop browser. Recording, the camera, and exchanging recordings between browsers still need real devices, see [device-checks.md](device-checks.md).

Cancelling an event, filtering listings by condition, and paging friend requests and search results had no address in the API yet. They came in phase 4.

**Done when:**
- `Card`, buttons, badges, and page frame come from the framework and look the same as before.
- A 12 MB phone photo is sent at the size the person chose.
- Video and voice messages recorded in one browser play in another, Safari included.

## Phase 4. Lists, dates, transitions, and push

| Lane | What goes in |
|---|---|
| Posts | the feed on `LazyColumn`, a photo transition into the viewer |
| People | the friends list on `LazyVerticalGrid`, pull to refresh |
| Messages | chat history on `LazyColumn`, swipe to delete, push |
| Community | event dates, `DataTable` for one's own listings, reordering listing photos |

**Status:** built. Checked with two people at once, one in Chromium and one in WebKit: feed, viewer, composer, chat with voice messages, marketplace, events, groups, friends, and search, at 1280 and 360 px.

- The first JavaScript is 102.5 KB on a phone, so 4.5 KB above the goal. What is left is needed to show the first post. Loading only the words of the active language would save another 2 to 3 KB, and needs support in the framework.
- The picture of a person does not fly from a list into the profile: the profile has no picture until the server answers.
- Push is tested up to a fake push service, and in Chromium with a message sent by its own tools. A real push service needs a real address on the internet.

**Done when:** the first JavaScript is below 98 KB (gzip), and a new message shows up as a notification while its tab is closed.

## Phase 5. Online

- [x] Tests on GitHub, against the current `main` of the framework
- [x] A review of security and accessibility. What the owner has to set up is in the [README](../README.md)
- [ ] Blocking people, reporting outside of groups, confirming an email address, and a way back in after forgetting the password
- [ ] Captions for videos that people upload
- [ ] Tried on real hosting

## Phase 6. Compose UI

Most components and the basic API of the framework, each where it helps somebody. The count, and why some are missing, is in [components.md](components.md).

- [x] Friends by code: a QR code of one's own, scanning, and typing the code
- [x] Several photos in a post: a pager on phones, tiles on wider screens
- [x] Phones: a navigation bar, one main button per page, and menus from below
- [x] A page for the admins of a group: members in a table with saved views, reports, a history, and a color for the group
- [x] Offers for things on sale, with their steps and a review of the seller
- [x] Forms with errors at the field, in steps when they are long, and a question before changes are lost
- [x] Group chats, quoting a message, and menus on messages and photos
- [x] Events: people one brings along, all events between two dates, and a file for the calendar
- [x] Photos of a profile by year and month, interests, help pages, quiet hours, and the size of the text
- [x] One broken post no longer takes the feed with it, and the data layer writes a log
- [ ] Scanning the code of a real phone with a real phone, see [device-checks.md](device-checks.md)

## Phase 7. English by default

- [x] English at `/`, Indonesian at `/id`, and the choice is remembered on the device
- [x] Push messages in the language of each browser
- [x] Dummy data in English, with about a fifth of the posts and comments in Indonesian

## Measurements

| When | Composables rerun by one reaction | JavaScript (gzip) |
|---|---|---|
| Before the framework grew | 77 | 98.5 KB |
| Framework: core | 58 | 111.7 KB |
| Framework: network and devices | 58 | 114.0 KB |
| Framework: interface | 58 | 122.8 KB |
| Phase 3 here | 18 | 234.9 KB in one file; code splitting came later |
| Framework: heavy components | 18 | 202.5 KB for the home page, of which 154.3 KB is the start file |
| Phase 4 here | 18 | 102.5 KB until the first post shows on a phone, 121.1 KB with the side columns of a desktop |
| After the accessibility fixes | 18 | 107.4 KB until the first post shows on a phone |
| Framework: Compose UI | 18 | 121.9 KB on a phone, 140.5 KB with the side columns |
| Phase 6 here | 18 | 135.1 KB on a phone, of which 5 KB is the pager for photos, and 150.0 KB with the side columns |

The first number is guarded by `web/tests/recomposition.test.ts`: a feed of ten posts, one click on Like.
