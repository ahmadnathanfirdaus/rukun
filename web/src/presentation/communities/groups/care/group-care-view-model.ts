import { Pager, ViewModel, mutableStateListOf, mutableStateOf, type Job, type PagingSource, type State } from "compose-typescript";
import type { Group, GroupLogEntry, ManagedMember, NumberedPage, PostReport } from "rukun-contract";
import {
  ReportClosedError, VIEW_NAME_LIMIT, groupChanges, type GroupCareRepository, type MembersQuery, type SavedView, type SavedViewStorage,
} from "../../../../domain/communities/groups/group-care.ts";
import type { GroupRepository } from "../../../../domain/communities/groups/group.ts";
import type { FieldErrors } from "../../../../domain/communities/save-result.ts";
import { Loaded } from "../../loaded.ts";
import type { Notify } from "../../notices.ts";

export interface GroupCareOptions {
  slug: string;
  groups: Pick<GroupRepository, "find">;
  care: GroupCareRepository;
  views: SavedViewStorage;
  notify: Notify;
}
/** Members by id, or everybody who matches the search and the filters, also on pages that were never loaded. */
export type ChosenMembers = readonly number[] | "all";
/** The most the server puts on one page. */
const LARGEST_PAGE = 100;
export type MembersStatus = "loading" | "ready" | "failed";
export type Details = Pick<Group, "name" | "description" | "accent">;

/** The page for people who look after a group. The group is null for everybody else. */
export class GroupCareViewModel extends ViewModel {
  readonly group: Loaded<Group | null>;
  readonly openReports: Pager<PostReport>;
  readonly closedReports: Pager<PostReport>;
  readonly log: Pager<GroupLogEntry>;
  /** On the tab, so it is known before that tab is opened. */
  readonly reportCount = mutableStateOf(0);
  readonly savedViews;
  /** The report whose decision is on its way. */
  readonly deciding = mutableStateOf<number | null>(null);
  readonly isChangingMembers = mutableStateOf(false);
  private readonly membersPage = mutableStateOf<NumberedPage<ManagedMember> | null>(null);
  private readonly membersPhase = mutableStateOf<MembersStatus>("loading");
  private query: MembersQuery | null = null;
  private request: Job | null = null;

  constructor(private readonly options: GroupCareOptions) {
    super();
    const { slug, groups, care, views } = options;
    this.group = new Loaded(this.viewModelScope, async (signal) => {
      const group = await groups.find(slug, signal);
      return group?.membership === "admin" ? group : null;
    });
    const reports = (isOpen: boolean): Pager<PostReport> => new Pager({
      scope: this.viewModelScope, itemKey: (r) => r.id, autoStart: false, source: ((cursor, signal) => care.reports(slug, isOpen, cursor, signal)) as PagingSource<PostReport>,
    });
    this.openReports = reports(true);
    this.closedReports = reports(false);
    this.log = new Pager({ scope: this.viewModelScope, itemKey: (entry) => entry.id, autoStart: false, source: (cursor, signal) => care.log(slug, cursor, signal) });
    this.savedViews = mutableStateListOf<SavedView>(...views.read());
    this.countReports();
  }

  get members(): State<NumberedPage<ManagedMember> | null> { return this.membersPage; }
  get membersStatus(): State<MembersStatus> { return this.membersPhase; }

  /** Follows what the table says about its order, its page, and its filters. */
  showMembers(query: MembersQuery): void {
    this.query = query;
    this.loadMembers();
  }
  loadMembers(): void {
    const { query } = this;
    if (!query) return;
    this.request?.cancel();
    this.membersPhase.value = "loading";
    this.request = this.viewModelScope.launch(async (signal) => {
      try {
        const page = await this.options.care.members(this.options.slug, query, signal);
        if (signal.aborted) return;
        this.membersPage.value = page;
        this.membersPhase.value = "ready";
      } catch {
        if (signal.aborted) return;
        this.membersPage.value = null;
        this.membersPhase.value = "failed";
      }
    });
  }
  setAdmin(chosen: ChosenMembers, isAdmin: boolean, onDone?: () => void): void {
    this.changeMembers(async (signal) => {
      const ids = await this.idsOf(chosen, signal);
      const changed = await this.options.care.setAdmin(this.options.slug, ids, isAdmin);
      this.options.notify(changed.ids.length ? (isAdmin ? "members_now_admins" : "members_no_admins") : "members_unchanged");
    }, onDone);
  }
  removeMembers(chosen: ChosenMembers, onDone?: () => void): void {
    this.changeMembers(async (signal) => {
      const ids = await this.idsOf(chosen, signal);
      const changed = await this.options.care.removeMembers(this.options.slug, ids);
      this.group.update((group) => group && { ...group, memberCount: group.memberCount - changed.ids.length });
      this.options.notify(changed.ids.length ? "members_removed" : "members_unchanged");
    }, onDone);
  }

  /** Answers every report about the same post, so all of them leave the list. */
  decide(report: PostReport, decision: "kept" | "removed"): void {
    if (this.deciding.value !== null) return;
    this.deciding.value = report.id;
    this.viewModelScope.launch(async (signal) => {
      try {
        await this.options.care.decide(this.options.slug, report.id, decision);
        if (signal.aborted) return;
        for (const other of this.openReports.items.filter((r) => r.postId === report.postId)) this.openReports.remove(other.id);
        this.options.notify(decision === "kept" ? "report_kept" : "report_removed");
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ReportClosedError) this.openReports.remove(report.id);
        this.options.notify(error instanceof ReportClosedError ? "report_was_closed" : "action_failed");
      } finally {
        if (!signal.aborted) this.deciding.value = null;
      }
      this.countReports();
      if (this.closedReports.hasLoaded) this.closedReports.refresh();
      if (this.log.hasLoaded) this.log.refresh();
    });
  }

  /** Resolves to what the server did not accept, or to null once it is saved. */
  async saveDetails(next: Details): Promise<FieldErrors | "unavailable" | null> {
    const state = this.group.state.value;
    const group = state.status === "success" ? state.data : null;
    if (!group) return "unavailable";
    const saved = await this.options.care.update(this.options.slug, groupChanges(group, next)).catch(() => ({ outcome: "unavailable" as const }));
    if (saved.outcome === "invalid") return saved.errors;
    if (saved.outcome === "unavailable") return "unavailable";
    this.group.update((now) => now && { ...now, ...next, name: next.name.trim(), description: next.description.trim() });
    if (this.log.hasLoaded) this.log.refresh();
    return null;
  }

  saveView(name: string, view: unknown): void {
    const label = name.trim().slice(0, VIEW_NAME_LIMIT);
    if (!label) return;
    const at = this.savedViews.findIndex((saved) => saved.name.toLowerCase() === label.toLowerCase());
    // The same name means the same view, arranged better.
    if (at >= 0) this.savedViews[at] = { ...this.savedViews[at]!, view };
    else this.savedViews.push({ id: crypto.randomUUID(), name: label, view });
    this.options.views.write(this.savedViews);
  }
  removeView(id: string): void {
    const at = this.savedViews.findIndex((saved) => saved.id === id);
    if (at < 0) return;
    this.savedViews.splice(at, 1);
    this.options.views.write(this.savedViews);
  }

  private async idsOf(chosen: ChosenMembers, signal: AbortSignal): Promise<readonly number[]> {
    if (chosen !== "all") return chosen;
    const ids = new Set<number>();
    for (let page = 1, last = 1; page <= last; page++) {
      const { items, totalItems } = await this.options.care.members(this.options.slug, { ...this.query!, page, pageSize: LARGEST_PAGE }, signal);
      for (const { person } of items) ids.add(person.id);
      last = Math.ceil(totalItems / LARGEST_PAGE);
    }
    return [...ids];
  }
  private countReports(): void {
    this.viewModelScope.launch(async (signal) => {
      const count = await this.options.care.openReports(this.options.slug, signal).catch(() => 0);
      if (!signal.aborted) this.reportCount.value = count;
    });
  }
  private changeMembers(action: (signal: AbortSignal) => Promise<void>, onDone?: () => void): void {
    if (this.isChangingMembers.value) return;
    this.isChangingMembers.value = true;
    this.viewModelScope.launch(async (signal) => {
      await action(signal).then(onDone, () => this.options.notify("action_failed"));
      if (signal.aborted) return;
      this.isChangingMembers.value = false;
      this.loadMembers();
      if (this.log.hasLoaded) this.log.refresh();
    });
  }
}
