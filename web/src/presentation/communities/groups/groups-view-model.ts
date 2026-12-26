import { Pager, ViewModel, mutableStateOf, type PagingSource, type State, type FormState } from "compose-typescript";
import type { Group, GroupSummary, NewGroup } from "rukun-contract";
import { OnlyAdminError, isMember, membershipAfterJoining, validateNewGroup, withMembership, type GroupRepository } from "../../../domain/communities/groups/group.ts";
import { createDomainForm } from "../domain-form.ts";
import type { Notify } from "../notices.ts";
import { OptimisticUpdates } from "../optimistic-updates.ts";

const EMPTY: NewGroup = { name: "", description: "", isPrivate: false, category: "" };

/** The category comes along, because a list of another category has to start empty. */
interface Discovered {
  category: string | null;
  groups: Pager<GroupSummary>;
}

/** Own groups, groups to discover, and the form for a new one. */
export class GroupsViewModel extends ViewModel {
  readonly mine: Pager<GroupSummary>;
  readonly creating = mutableStateOf(false);
  readonly form: FormState<NewGroup>;
  private readonly found;
  private readonly membership: OptimisticUpdates<GroupSummary, "join" | "leave">;

  constructor(
    private readonly groups: GroupRepository,
    category: string | null,
    notify: Notify,
    onCreated: (group: Group) => void,
  ) {
    super();
    this.mine = new Pager({ scope: this.viewModelScope, source: (cursor, signal) => groups.mine(cursor, signal), itemKey: (g) => g.id });
    this.found = mutableStateOf(this.discoverIn(category));
    this.form = createDomainForm<NewGroup, Group>(this.viewModelScope, {
      initial: EMPTY,
      fields: ["name", "category", "description"],
      validate: validateNewGroup,
      save: (group) => groups.create({ ...group, name: group.name.trim(), description: group.description.trim() }),
      onSaved: onCreated,
    });
    this.membership = new OptimisticUpdates({
      preview: (group, change) => withMembership(group, change === "join" ? membershipAfterJoining(group) : "none"),
      send: async (group, change) => withMembership(group, await groups[change](group.slug)),
      show: (group) => this.showGroup(group),
      onFailed: (error) => notify(error instanceof OnlyAdminError ? "group_only_admin" : "action_failed"),
    });
  }

  get discover(): State<Discovered> { return this.found; }

  /** Follows the category in the address. */
  showCategory(category: string | null): void {
    if (category !== this.found.value.category) this.found.value = this.discoverIn(category);
  }

  join(group: GroupSummary): void {
    this.membership.apply(group, "join");
  }
  leave(group: GroupSummary): void {
    this.membership.apply(group, "leave");
  }

  startCreating(): void {
    this.form.reset();
    this.creating.value = true;
  }

  private discoverIn(category: string | null): Discovered {
    const source: PagingSource<GroupSummary> = (cursor, signal) => this.groups.discover(category, cursor, signal);
    return { category, groups: new Pager({ scope: this.viewModelScope, source, itemKey: (g) => g.id }) };
  }
  private showGroup(group: GroupSummary): void {
    this.found.value.groups.update(group.id, () => group);
    if (isMember(group.membership)) this.mine.prepend(group);
    else this.mine.remove(group.id);
  }
}
