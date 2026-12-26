import { Arrangement, Column, Element, Grid, Image, Link, Modifier, key } from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { PersonCard } from "rukun-contract";
import { stringResource as common } from "../../resources/common/strings.ts";
import { PersonLink } from "../shared/avatar.ts";
import { Tones, Type } from "../theme/theme.ts";
import { FriendButton } from "./friend-button.ts";
import { MutualFriends } from "./mutual-friends.ts";

const tile = Modifier.fillMaxSize().background(Colors.surface).borderRadius(8).shadow(Tones.shadow);
const picture = Modifier.fillMaxWidth().aspectRatio(1).borderRadius("8px 8px 0 0").background(Colors.surfaceVariant);

/** Tall card with a large picture, for suggestions and requests. Fills its place in the grid, so neighbours are equally high. */
export const PersonTile = (person: PersonCard, note?: string) => {
  Column({ modifier: tile }, () => {
    Link({ href: `/${person.username}`, modifier: Modifier.fillMaxWidth().attr("tabindex", -1).attr("aria-hidden", "true") }, () => {
      Image({ src: person.avatarUrl, contentDescription: "", contentScale: "cover", width: 240, height: 240, modifier: picture.css({ height: "auto" }) });
    });
    Column({ modifier: Modifier.fillMaxWidth().weight(1).padding(12), verticalArrangement: Arrangement.spacedBy(6) }, () => {
      PersonLink(person);
      if (note) Text(note, { style: Type.small, color: Colors.muted });
      MutualFriends(person);
      Element("div", { modifier: Modifier.fillMaxWidth().css({ "margin-top": "auto" }).padding({ top: 6 }) }, () => FriendButton(person, { fill: true, menuAlign: "start" }));
    });
  });
};

/** As many columns as fit. */
export const TILE_COLUMNS = "repeat(auto-fill, minmax(min(100%, 200px), 1fr))";
export const TILE_GAP = 12;

export const TileSkeletons = (count = 8) => {
  Element("div", { modifier: Modifier.fillMaxWidth(), attrs: { role: "status", "aria-label": common("loading") } }, () => {
    Grid({ columns: TILE_COLUMNS, gap: TILE_GAP }, () => {
      for (let i = 0; i < count; i++) {
        key(i, () => Column({ modifier: tile.padding({ bottom: 12 }), verticalArrangement: Arrangement.spacedBy(10) }, () => {
          Skeleton({ modifier: picture.css({ height: "auto" }) });
          Skeleton({ width: "60%", height: 14, modifier: Modifier.margin({ left: 12 }) });
        }));
      }
    });
  });
};
