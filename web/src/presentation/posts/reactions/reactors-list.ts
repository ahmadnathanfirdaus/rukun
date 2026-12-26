import { Alignment, Column, Element, Modifier, Row, key, rememberViewModel } from "compose-typescript";
import { Colors, Tabs, Text } from "compose-typescript/ui";
import type { Reactor } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as dialogString } from "../../../resources/posts/dialogs/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { ErrorNotice, RowSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { ReactionIcon } from "./reaction-icon.ts";
import { ReactorsViewModel, type ReactorTab } from "./reactors-view-model.ts";

/** Names behind the reactions of a post or comment. */
export const ReactorsList = (load: (signal: AbortSignal) => Promise<Reactor[]>) => {
  const vm = rememberViewModel(() => new ReactorsViewModel(load));
  const state = vm.people.value;
  Column({ modifier: Modifier.fillMaxWidth().heightIn({ min: 240 }) }, () => {
    if (state.status === "loading") RowSkeletons(4);
    else if (state.status === "error") ErrorNotice(() => vm.load());
    else if (!state.data.length) Text(dialogString("reactors_empty"), { style: Type.body, color: Colors.muted });
    else {
      const tabs: { id: ReactorTab; label: string }[] = [
        { id: "all", label: `${dialogString("reactors_all")} ${state.data.length}` },
        ...vm.kinds(state.data).map((kind) => ({
          id: kind, label: `${stringResource(`reaction_${kind}`)} ${state.data.filter((r) => r.kind === kind).length}`,
        })),
      ];
      Tabs({ label: dialogString("reactors_title"), tabs, selected: vm.tab.value, onSelect: (tab) => { vm.tab.value = tab; } }, (tab) => {
        People(state.data.filter((r) => tab === "all" || r.kind === tab));
      });
    }
  });
};

const People = (people: Reactor[]) => {
  Element("ul", { modifier: Modifier.fillMaxWidth().padding({ top: 12 }).css({ display: "grid", gap: "10px" }) }, () => {
    for (const { person, kind } of people) {
      key(person.id, () => Row({ as: "li", modifier: Modifier.css({ gap: "10px" }), verticalAlignment: Alignment.CenterVertically }, () => {
        AvatarLink(person, { size: 40, showOnline: true });
        Row({ modifier: Modifier.weight(1) }, () => PersonLink(person));
        ReactionIcon(kind, { size: 22, label: stringResource(`reaction_${kind}`) });
      }));
    }
  });
};
