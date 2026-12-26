import {
  Element, Grid, Icon, Image, Link, LocalRouter, Modifier, Pager, UiState, ViewModel, contextMenuItem, key, mutableStateOf, rememberElementRef, rememberLocale, rememberSaveable, rememberTreeState, rememberViewModel, type State, type TreeNode,
} from "compose-typescript";
import { Colors, ContextMenuArea, DropdownMenuItem, HorizontalDivider, Skeleton, Text, TreeView } from "compose-typescript/ui";
import type { Photo, PhotoMonth } from "rukun-contract";
import { byYear } from "../../domain/people/albums.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { Card } from "../shared/card.ts";
import { Icons } from "../shared/icons.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { saveUrl } from "../shared/save-url.ts";
import { isAtLeast } from "../shared/screen-width.ts";
import { EmptyState } from "../shared/states.ts";
import { messages } from "../shell/locals.ts";
import { Type } from "../theme/theme.ts";
import type { PhotoSource } from "./profile-view-model.ts";

const ALL = "all";

class PhotoAlbumsViewModel extends ViewModel {
  private readonly known = mutableStateOf<UiState<PhotoMonth[]>>(UiState.loading);
  private readonly albums = new Map<string, Pager<Photo>>();

  constructor(private readonly source: PhotoSource) {
    super();
    this.viewModelScope.launch(async (signal) => {
      // Without the months there is still the album with everything.
      const months = await source.months(signal).catch(() => []);
      if (!signal.aborted) this.known.value = UiState.success(months);
    });
  }
  get months(): State<UiState<PhotoMonth[]>> { return this.known; }

  /** Albums that were open stay, so going back to one shows it at once. */
  album(id: string): Pager<Photo> {
    let album = this.albums.get(id);
    if (!album) {
      const month = id === ALL ? null : id;
      album = new Pager({ scope: this.viewModelScope, itemKey: (photo) => photo.id, source: (cursor, signal) => this.source.photos(month, cursor, signal) });
      this.albums.set(id, album);
    }
    return album;
  }
}

/** All photos of a person, and those of every month below their year. */
export const PhotoAlbums = (source: PhotoSource) => {
  const vm = rememberViewModel(() => new PhotoAlbumsViewModel(source));
  const chosen = rememberSaveable(() => mutableStateOf(ALL));
  const months = vm.months.value;
  const photos = rememberElementRef();
  const choose = (id: string) => {
    chosen.value = id;
    // On phones the list of months would hide what was chosen in it.
    if (!isAtLeast("md")) photos.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  Card(() => {
    Text(stringResource("tab_photos"), { as: "h2", style: Type.section });
    Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "align-items": "start" }).md((m) => m.css({ "grid-template-columns": "220px minmax(0, 1fr)" })) }, () => {
      if (months.status === "success") Albums(months.data, chosen.value, choose);
      else Skeleton({ height: 120 });
      Element("div", { modifier: Modifier.ref(photos).css({ "scroll-margin-top": "calc(var(--k-top-bar-height, 0px) + 12px)", "min-width": "0" }) }, () => key(chosen.value, () => Photos(vm.album(chosen.value))));
    });
  });
};

const Albums = (months: readonly PhotoMonth[], chosen: string, onChoose: (id: string) => void) => {
  const locale = rememberLocale();
  const years = byYear(months);
  const state = rememberTreeState<number>({ initiallyExpanded: chosen === ALL ? [] : [chosen.slice(0, 4)] });
  const nameOf = (month: string) => new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(new Date(`${month}-01`));
  const nodes: TreeNode<number>[] = [
    { id: ALL, label: stringResource("albums_all"), data: years.reduce((sum, { count }) => sum + count, 0) },
    ...years.map(({ year, count, months: inYear }) => ({ id: year, label: year, data: count, children: inYear.map(({ month, count: number }) => ({ id: month, label: nameOf(month), data: number })) })),
  ];
  TreeView<number>({
    label: stringResource("albums"), nodes, state, selected: [chosen],
    // A year only opens and closes; its photos are in its months.
    onSelectedChange: ([id]) => { if (id && (id === ALL || id.includes("-"))) onChoose(id); },
    icon: (node) => Icon(node.children ? Icons.calendar : Icons.photo, { size: 18 }),
    trailing: ({ data }) => Text(String(data ?? 0), { style: Type.small, color: Colors.muted }),
  });
};

const COLUMNS = { base: 3, md: 4 };
const GAP = 6;
const square = Modifier.fillMaxWidth().height("auto").aspectRatio(1).background(Colors.surfaceVariant);

/** A right click or a long press has the same actions as the page of the post that a click leads to. */
const Photos = (pager: Pager<Photo>) => {
  const router = LocalRouter.current;
  const texts = { copied: stringResource("photo_link_copied"), failed: common("action_failed") };
  ContextMenuArea<Photo>({
    label: stringResource("photo_menu"), onlyItems: true, allowNative: ["fields"], modifier: Modifier.fillMaxWidth().borderRadius(8).clip(), menu: ({ item }) => PhotoItems(item, router, texts),
  }, () => PagedItems({
    pager, label: stringResource("tab_photos"), columns: COLUMNS, gap: GAP, loading: Skeletons,
    empty: () => EmptyState({ icon: "photo", title: stringResource("photos_empty") }),
  }, (photo) => {
    Link({
      href: `/posts/${photo.postId}`, contentDescription: photo.alt || stringResource("photo"),
      modifier: Modifier.css({ display: "block" }).focus((m) => m.css({ "outline-offset": "-3px" })).then(contextMenuItem(photo)),
    }, () => Image({ src: photo.url, contentDescription: "", width: 300, height: 300, contentScale: "cover", modifier: square }));
  }));
};

const PhotoItems = (photo: Photo, router: { href: (path: string) => string; navigate: (path: string) => unknown }, texts: { copied: string; failed: string }) => {
  const post = router.href(`/posts/${photo.postId}`);
  const copy = () => navigator.clipboard.writeText(new URL(post, location.origin).href).then(() => messages.show(texts.copied), () => messages.show(texts.failed));
  DropdownMenuItem({ onClick: () => router.navigate(post), leadingIcon: () => Icon(Icons.comment) }, () => Text(stringResource("photo_open_post")));
  HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });
  DropdownMenuItem({ onClick: () => saveUrl(photo.url), leadingIcon: () => Icon(Icons.photo) }, () => Text(stringResource("photo_save")));
  DropdownMenuItem({ onClick: () => void copy(), leadingIcon: () => Icon(Icons.copy) }, () => Text(stringResource("photo_copy_link")));
};

const Skeletons = () => Grid({ columns: COLUMNS, gap: GAP, modifier: Modifier.attr("role", "status").semantics(common("loading")) }, () => {
  for (let i = 0; i < 8; i++) key(i, () => Skeleton({ modifier: square }));
});
