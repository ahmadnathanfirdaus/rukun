# What Rukun uses of the framework

Counted by `bun scripts/count-components.ts`, which reads the exports of the package and the imports in `web/src`. `--check` fails when a component is missing here without a reason, and `--json` lists every name with the files that use it.

| | Before this phase | Now |
|---|---|---|
| Components of Compose UI | 66 of 136 (49%) | 120 of 136 (88%) |
| Public names of the framework itself | 125 of 485 (26%) | 159 of 486 (33%) |

A component is here because somebody who uses Rukun needs it at that place. Raising the number is no reason to add one.

## Components that are not used

| Component | Why not |
|---|---|
| `BottomAppBar` | Phones have the `NavigationBar` with a `FloatingActionButton`. Two bars at the bottom leave little room for the feed. |
| `BottomSheetScaffold` | Nothing in Rukun stays half open next to the page. Menus and offers use `ModalBottomSheet`. |
| `CodeBlock` | Nobody shares code here. |
| `DatePickerDialog` | A birthday and the start of an event are typed or picked in a field (`DatePickerField`, `DateTimePickerField`). |
| `DismissibleNavigationDrawer` | The navigation is a bar, a rail, or tabs, and the drawer of phones covers the page (`ModalNavigationDrawer`). |
| `Divider` | `HorizontalDivider` and `VerticalDivider` say which way the line goes. |
| `DropdownMenuCheckboxItem` | Whatever can be switched on in several ways at once is a chip or a switch, where the choice stays visible. |
| `MultipleDatePicker` | An event has one date. Repeating events do not exist. |
| `NavigationSuiteScaffold` | The shell has tabs in the header on wide screens, which the suite does not offer, so it puts `NavigationBar` and `NavigationRail` together itself. |
| `Pagination` | `DataTable` brings its own. Everything else loads further while scrolling. |
| `QrScanner` | Scanning happens in `QrScannerDialog`, so the camera is only on while that is open. |
| `SeekBar` | `AudioPlayer` and `VideoPlayer` bring it. |
| `TimePicker` | A time is part of `DateTimePickerField` and `TimePickerField`. |
| `UploadList` | Photos of a post and of a listing can be reordered, so the rows are `UploadItem` inside a `ReorderableColumn`. |
| `VerticalSlider` | Nothing here is set up and down. |
| `WaveformBar` | `AudioPlayer` draws the waveform of voice messages. |

## Where the basic API is

| Part | A good place to read it |
|---|---|
| State and view models | `presentation/communities/groups/care/group-care-view-model.ts` |
| Effects | `presentation/people/code/friend-code-screen.ts` |
| `CompositionLocal` | `presentation/shell/locals.ts` |
| `rememberSaveable`, `retain` | `presentation/pages/marketplace/index.ts`, `presentation/people/retained-view-model.ts` |
| Animation | `presentation/posts/reactions/`, and the photo that flies into `presentation/posts/viewer/media-viewer.ts` |
| Gestures | `presentation/notifications/swipe-row.ts`, `presentation/posts/card/photo-pager.ts` |
| Lazy lists and paging | `presentation/posts/feed/feed-list.ts`, `presentation/messages/message-log-view.ts` |
| Forms | `presentation/shared/form-steps.ts`, `presentation/communities/domain-form.ts` |
| Themes | `presentation/theme/`, and a color per group in `theme/group-theme.ts` |
| Your own modifiers | `presentation/theme/modifier.ts` |
| Errors | one `ErrorBoundary` per post in `presentation/posts/feed/feed-list.ts` |
| Log | `data/network/request-log.ts` |
| Device | camera and vibration in `presentation/people/code/add-by-code.ts`, network in `presentation/shell/offline-notice.ts` |
| Loading on demand | `presentation/posts/parts.ts` |

Most of the names that are not used are the `Basic…` parts for a design system of one's own, the finer pieces of animation and dates, and helpers for things that Rukun does not have, such as recording the screen.
