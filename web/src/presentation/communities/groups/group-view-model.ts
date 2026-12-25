import { Pager, ViewModel, mutableStateOf, type PagingSource, type State } from "compose-typescript";
import type { Group, GroupMember, Post } from "rukun-contract";
import { OnlyAdminError, membershipAfterJoining, withMembership, type GroupRepository } from "../../../domain/communities/groups/group.ts";
import { Loaded } from "../loaded.ts";
import type { Notify } from "../notices.ts";
import { OptimisticUpdates } from "../optimistic-updates.ts";

const without = (people: GroupMember[], { person }: GroupMember) => people.filter((m) => m.person.id !== person.id);
/** Puts a request back in its old place: the longest waiting comes first. */
const withRequest = (requests: GroupMember[], request: GroupMember) =>
  [...without(requests, request), request].sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt));

/** One group page. The group is null when it does not exist. */
export class GroupViewModel extends ViewModel {
  readonly group: Loaded<Group | null>;
  readonly posts: PagingSource<Post>;
  private readonly people = mutableStateOf<Pager<GroupMember> | null>(null);
  private readonly waiting = mutableStateOf<Loaded<GroupMember[]> | null>(null);
  private readonly membership: OptimisticUpdates<Group, "join" | "leave">;

  constructor(private readonly groups: GroupRepository, private readonly slug: string, private readonly notify: Notify) {
    super();
    this.group = new Loaded(this.viewModelScope, (signal) => groups.find(slug, signal));
    this.posts = (cursor, signal) => groups.posts(slug, cursor, signal);
    this.membership = new OptimisticUpdates({
      preview: (group, change) => withMembership(group, change === "join" ? membershipAfterJoining(group) : "none"),
      send: async (group, change) => {
        const confirmed = withMembership(group, await groups[change](group.slug));
        this.people.value = null;
        this.waiting.value = null;
        return confirmed;
      },
      show: (group) => this.group.update(() => group),
      onFailed: (error) => notify(error instanceof OnlyAdminError ? "group_only_admin" : "action_failed"),
    });
  }

  /** Loaded when the list is opened for the first time, and again after joining or leaving. */
  get members(): State<Pager<GroupMember> | null> { return this.people; }
  loadMembers(): void {
    this.people.value ??= new Pager({
      scope: this.viewModelScope, source: (cursor, signal) => this.groups.members(this.slug, cursor, signal), itemKey: (m) => m.person.id,
    });
  }

  /** People asking to join, for admins of private groups. */
  get requests(): State<Loaded<GroupMember[]> | null> { return this.waiting; }
  loadRequests(): void {
    this.waiting.value ??= new Loaded(this.viewModelScope, (signal) => this.groups.requests(this.slug, signal));
  }

  approve(request: GroupMember): void {
    this.move(request, true);
    this.groups.approve(this.slug, request.person.id).catch(() => {
      this.move(request, false);
      this.notify("action_failed");
    });
  }
  decline(request: GroupMember): void {
    this.waiting.value?.update((all) => without(all, request));
    this.groups.decline(this.slug, request.person.id).catch(() => {
      this.waiting.value?.update((all) => withRequest(all, request));
      this.notify("action_failed");
    });
  }

  join(group: Group): void {
    this.membership.apply(group, "join");
  }
  leave(group: Group): void {
    this.membership.apply(group, "leave");
  }

  /** Moves someone from the requests to the members, or back when approving failed. */
  private move(request: GroupMember, approved: boolean): void {
    this.waiting.value?.update((all) => (approved ? without(all, request) : withRequest(all, request)));
    // At the start, where the admin sees it. On the next visit it is in its own place: at the end.
    if (approved) this.people.value?.prepend({ ...request, joinedAt: new Date().toISOString() });
    else this.people.value?.remove(request.person.id);
    this.group.update((group) => group && { ...group, memberCount: group.memberCount + (approved ? 1 : -1) });
  }
}
